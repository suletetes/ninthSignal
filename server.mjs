import http from 'node:http';
import {DatabaseSync, backup} from 'node:sqlite';
import {randomUUID, randomBytes, createHash, timingSafeEqual} from 'node:crypto';
import {readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, copyFileSync, renameSync} from 'node:fs';
import {join, basename, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {puzzle, route, certificate, verifyCertificate, verifyChain, ENGINE_VERSION, SLOTS, hash} from './engine.mjs';

const DEFAULT_IDLE_MS = 120_000;
const PAYLOAD_LIMIT = 16_384;
const OPERATOR_TTL_MS = 8 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 60_000;
const LOGIN_MAX_ATTEMPTS = 5;

function fail(status, message) {
  throw Object.assign(new Error(message), {status, code: message.toUpperCase().replace(/[^A-Z0-9]+/g, '_')});
}

function sha256(value) {
  return createHash('sha256').update(value).digest();
}

function fileChecksum(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function validateMission(mission) {
  const bad = reason => { throw new Error(`state: ${reason}`); };
  if (!mission || typeof mission !== 'object') bad('not an object');
  if (mission.schema !== 2) bad('unknown schema');
  if (mission.engineVersion !== ENGINE_VERSION) bad('unknown engine version');
  if (typeof mission.id !== 'string' || !mission.id) bad('missing mission id');
  if (typeof mission.seed !== 'string' || !mission.seed) bad('missing seed');
  if (!Array.isArray(mission.symbols) || mission.symbols.length > SLOTS) bad('invalid symbols');
  if (mission.symbols.some(s => !Number.isInteger(s) || s < 0 || s > 2)) bad('invalid symbol value');
  if (!Array.isArray(mission.certificates) || mission.certificates.length !== mission.symbols.length) bad('certificate length mismatch');
  if (mission.session !== null && (typeof mission.session !== 'object' || typeof mission.session.id !== 'string' || !Number.isFinite(mission.session.last))) bad('invalid session');
  const chain = verifyChain(mission.certificates, {
    mission: mission.id, seed: mission.seed, symbols: mission.symbols,
    assisted: mission.certificates.map(c => c.assisted),
  });
  if (mission.certificates.length && !chain.ok) bad(`certificate chain: ${chain.reason}`);
}

export function startServer(options = {}) {
  const dataDir = resolve(options.dataDir ?? process.env.DATA_DIR ?? 'data');
  const mode = (options.mode ?? process.env.MODE) === 'live' ? 'live' : 'practice';
  const requestedPort = options.port ?? Number(process.env.PORT || 4173);
  const sessionIdleMs = Number(options.sessionIdleMs ?? process.env.SESSION_IDLE_MS ?? DEFAULT_IDLE_MS);
  const backupDir = join(dataDir, 'backups');
  mkdirSync(dataDir, {recursive: true});
  const dbPath = join(dataDir, `${mode}.sqlite`);

  // Operator password: explicit option, then environment, then a generated local file.
  let operatorPassword = options.operatorPassword ?? process.env.OPERATOR_PASSWORD;
  let generatedPassword = false;
  if (!operatorPassword) {
    const passwordFile = join(dataDir, 'operator-password.txt');
    if (existsSync(passwordFile)) operatorPassword = readFileSync(passwordFile, 'utf8').trim();
    else {
      operatorPassword = randomBytes(9).toString('base64url');
      writeFileSync(passwordFile, operatorPassword + '\n', {mode: 0o600});
      generatedPassword = true;
    }
  }
  const operatorHash = sha256(operatorPassword);

  let db = new DatabaseSync(dbPath);
  const openDatabase = () => {
    db.exec('PRAGMA journal_mode=WAL');
    db.exec('PRAGMA synchronous=FULL');
    db.exec('PRAGMA foreign_keys=ON');
    db.exec(`
      CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS receipts(key TEXT PRIMARY KEY, session TEXT NOT NULL, choice INTEGER NOT NULL, body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS contributions(mission TEXT NOT NULL, slot INTEGER NOT NULL, session TEXT NOT NULL, key TEXT NOT NULL, certificate TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(mission,slot));
      CREATE TABLE IF NOT EXISTS archive(id TEXT PRIMARY KEY, body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT NOT NULL, session_id TEXT, type TEXT NOT NULL, time TEXT NOT NULL, metadata TEXT NOT NULL DEFAULT '{}');
      CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `);
    const archiveColumns = db.prepare('PRAGMA table_info(archive)').all().map(c => c.name);
    if (!archiveColumns.includes('created_at')) db.exec('ALTER TABLE archive ADD COLUMN created_at TEXT');
  };
  openDatabase();

  const freshMission = () => ({
    schema: 2, engineVersion: ENGINE_VERSION,
    id: randomUUID(), seed: randomUUID(),
    symbols: [], certificates: [], session: null,
    createdAt: new Date().toISOString(),
  });

  let mission = null;
  let recovery = null;
  const loadMission = () => {
    const check = db.prepare('PRAGMA integrity_check').get();
    if (Object.values(check)[0] !== 'ok') throw new Error('integrity check failed');
    const row = db.prepare('SELECT body FROM state WHERE id=1').get();
    if (!row) return freshMission();
    const parsed = JSON.parse(row.body);
    validateMission(parsed);
    return parsed;
  };
  try {
    mission = loadMission();
  } catch (error) {
    recovery = error.message; // never silently reset corrupted state
  }
  const saveMission = () => db.prepare('INSERT OR REPLACE INTO state VALUES(1,?)').run(JSON.stringify(mission));
  if (mission) {
    if (!db.prepare('SELECT 1 FROM state WHERE id=1').get()) saveMission();
    if (!db.prepare("SELECT 1 FROM events WHERE type='mission_started' AND event_id=?").get(mission.id)) audit('mission_started', {mission: mission.id});
  }

  const metaGet = key => db.prepare('SELECT value FROM meta WHERE key=?').get(key)?.value ?? null;
  const metaSet = (key, value) => value === null
    ? db.prepare('DELETE FROM meta WHERE key=?').run(key)
    : db.prepare('INSERT OR REPLACE INTO meta VALUES(?,?)').run(key, String(value));
  let pausedAt = Number(metaGet('pausedAt')) || null;

  function audit(type, {session = null, ...metadata} = {}) {
    db.prepare('INSERT INTO events(event_id, session_id, type, time, metadata) VALUES(?,?,?,?,?)')
      .run(mission?.id ?? 'system', session, type, new Date().toISOString(), JSON.stringify(metadata));
  }

  function tx(fn) {
    const snapshot = mission ? JSON.stringify(mission) : null;
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      if (mission) saveMission();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      if (snapshot !== null) mission = JSON.parse(snapshot);
      throw error;
    }
  }

  function closeExpired(now = Date.now()) {
    if (!mission?.session || now - mission.session.last < sessionIdleMs) return false;
    const seconds = Math.round((mission.session.last - mission.session.startedAt) / 1000);
    audit('session_expired', {session: mission.session.id, seconds});
    mission.session = null;
    return true;
  }

  function publicSnapshot() {
    const now = Date.now();
    const active = mission?.session && now - mission.session.last < sessionIdleMs;
    return {
      id: mission?.id ?? null,
      version: mission?.symbols.length ?? 0,
      symbols: mission?.symbols ?? [],
      mode,
      engine: ENGINE_VERSION,
      complete: (mission?.symbols.length ?? 0) === SLOTS,
      paused: !!pausedAt,
      activeSession: active ? {id: mission.session.id, expiresAt: mission.session.last + sessionIdleMs} : null,
    };
  }

  function analytics() {
    const count = type => db.prepare('SELECT COUNT(*) AS c FROM events WHERE type=?').get(type).c;
    const seconds = db.prepare("SELECT metadata FROM events WHERE type IN ('session_quit','session_expired','answer_accepted')").all()
      .reduce((sum, row) => sum + (Number(JSON.parse(row.metadata).seconds) || 0), 0);
    return {
      started: count('session_started'),
      accepted: count('answer_accepted'),
      assisted: count('hint_used'),
      completed: count('finale_reached'),
      abandoned: count('session_quit') + count('session_expired'),
      rejected: count('answer_rejected'),
      missionsStarted: count('mission_started'),
      activeSeconds: seconds,
    };
  }

  function operatorStatus() {
    const analyticsCounts = analytics();
    const contributions = db.prepare('SELECT COUNT(*) AS c FROM contributions').get().c;
    return {
      mode, engine: ENGINE_VERSION, paused: !!pausedAt, pausedAt, recovery,
      mission: mission ? {id: mission.id, version: mission.symbols.length, complete: mission.symbols.length === SLOTS} : null,
      session: mission?.session ? {id: mission.session.id, last: mission.session.last, assisted: mission.session.assisted} : null,
      analytics: analyticsCounts,
      database: {
        contributions,
        receipts: db.prepare('SELECT COUNT(*) AS c FROM receipts').get().c,
        archive: db.prepare('SELECT COUNT(*) AS c FROM archive').get().c,
        events: db.prepare('SELECT COUNT(*) AS c FROM events').get().c,
      },
      reconcile: {acceptedEvents: analyticsCounts.accepted, contributions, ok: analyticsCounts.accepted === contributions},
      generatedPassword,
    };
  }

  function exportPayload() {
    const stateRow = db.prepare('SELECT body FROM state WHERE id=1').get();
    const data = {
      schema: 1, mode, engine: ENGINE_VERSION, exportedAt: new Date().toISOString(),
      state: mission ?? (stateRow ? JSON.parse(stateRow.body) : null),
      archive: db.prepare('SELECT id, body, created_at FROM archive ORDER BY rowid').all()
        .map(row => ({id: row.id, createdAt: row.created_at, mission: JSON.parse(row.body)})),
      events: db.prepare('SELECT event_id, session_id, type, time, metadata FROM events ORDER BY id').all(),
      contributions: db.prepare('SELECT mission, slot, session, certificate, created_at FROM contributions ORDER BY mission, slot').all(),
    };
    data.manifest = {version: 1, checksum: hash(data), time: data.exportedAt};
    return data;
  }

  function listBackups() {
    if (!existsSync(backupDir)) return [];
    return readdirSync(backupDir).filter(name => name.endsWith('.sqlite')).sort().reverse().map(name => {
      const manifestPath = join(backupDir, name + '.manifest.json');
      let manifest = null;
      if (existsSync(manifestPath)) { try { manifest = JSON.parse(readFileSync(manifestPath, 'utf8')); } catch { manifest = {invalid: true}; } }
      return {file: name, manifest};
    });
  }

  async function makeBackup() {
    const check = db.prepare('PRAGMA integrity_check').get();
    if (Object.values(check)[0] !== 'ok') fail(503, 'integrity check failed');
    mkdirSync(backupDir, {recursive: true});
    const name = `backup-${new Date().toISOString().replace(/[:.]/g, '-')}-${mode}.sqlite`;
    const file = join(backupDir, name);
    await backup(db, file);
    const checksum = fileChecksum(file);
    const manifest = {version: 1, checksum, time: new Date().toISOString(), mode, engine: ENGINE_VERSION};
    writeFileSync(file + '.manifest.json', JSON.stringify(manifest, null, 2));
    audit('backup_created', {file: name, checksum});
    return {file: name, manifest};
  }

  function restoreBackup(name) {
    if (!pausedAt && !recovery) fail(409, 'pause required');
    if (typeof name !== 'string' || basename(name) !== name || !/^[\w.-]+\.sqlite$/.test(name)) fail(400, 'invalid backup name');
    const source = join(backupDir, name);
    if (!existsSync(source)) fail(404, 'backup not found');
    const manifestPath = source + '.manifest.json';
    if (existsSync(manifestPath)) {
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
      if (manifest.checksum !== fileChecksum(source)) fail(400, 'backup checksum mismatch');
    }
    const probe = new DatabaseSync(source, {readOnly: true});
    try {
      const check = probe.prepare('PRAGMA integrity_check').get();
      if (Object.values(check)[0] !== 'ok') fail(400, 'backup failed integrity check');
      const row = probe.prepare('SELECT body FROM state WHERE id=1').get();
      if (!row) fail(400, 'backup has no state');
      const parsed = JSON.parse(row.body);
      validateMission(parsed);
    } finally {
      probe.close();
    }
    db.close();
    const previous = dbPath.replace(/\.sqlite$/, '') + `.prev-${Date.now()}.sqlite`;
    renameSync(dbPath, previous);
    for (const suffix of ['-wal', '-shm']) if (existsSync(dbPath + suffix)) renameSync(dbPath + suffix, previous + suffix);
    copyFileSync(source, dbPath);
    db = new DatabaseSync(dbPath);
    openDatabase();
    mission = loadMission();
    recovery = null;
    pausedAt = Date.now();
    metaSet('pausedAt', pausedAt); // stay paused after a restore
    audit('backup_restored', {file: name, previous: basename(previous)});
    return {restored: name, previous: basename(previous)};
  }

  const operatorTokens = new Map();
  const loginAttempts = new Map();

  const cookiesOf = req => Object.fromEntries((req.headers.cookie ?? '').split(';').map(s => s.trim()).filter(Boolean)
    .map(s => { const i = s.indexOf('='); return [s.slice(0, i), s.slice(i + 1)]; }));
  function operatorAuthorized(req) {
    const token = cookiesOf(req).ns_operator;
    if (!token) return false;
    const expires = operatorTokens.get(token);
    if (!expires || expires < Date.now()) { operatorTokens.delete(token); return false; }
    return true;
  }

  const staticFiles = {
    '/': ['index.html', 'text/html; charset=utf-8'],
    '/spectator': ['index.html', 'text/html; charset=utf-8'],
    '/operator': ['operator.html', 'text/html; charset=utf-8'],
    '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
    '/skins.js': ['skins.js', 'text/javascript; charset=utf-8'],
    '/operator.js': ['operator.js', 'text/javascript; charset=utf-8'],
    '/operator.css': ['operator.css', 'text/css; charset=utf-8'],
    '/style.css': ['style.css', 'text/css; charset=utf-8'],
    '/favicon.svg': ['favicon.svg', 'image/svg+xml'],
  };

  let origin = '';
  const csrf = randomUUID();
  const server = http.createServer(async (req, res) => {
    const send = (status, payload, headers = {}) => {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...headers,
      });
      res.end(JSON.stringify(payload));
    };
    try {
      const host = req.headers.host;
      if (!host || host !== `127.0.0.1:${server.address().port}`) return send(403, {error: 'forbidden host', code: 'FORBIDDEN'});
      const path = req.url.split('?')[0];

      if (req.method === 'GET') {
        if (path === '/api/state') {
          if (recovery) return send(503, {error: 'storage unavailable', code: 'RECOVERY', recovery});
          return send(200, {...publicSnapshot(), csrf});
        }
        if (path === '/api/spectator') {
          if (recovery) return send(503, {error: 'storage unavailable', code: 'RECOVERY'});
          const {activeSession, ...spectatorState} = publicSnapshot(); // no private session details
          return send(200, spectatorState);
        }
        if (path === '/api/operator/status') {
          if (!operatorAuthorized(req)) return send(401, {error: 'unauthorized', code: 'UNAUTHORIZED'});
          return send(200, operatorStatus());
        }
        if (path === '/api/operator/export') {
          if (!operatorAuthorized(req)) return send(401, {error: 'unauthorized', code: 'UNAUTHORIZED'});
          return send(200, exportPayload(), {'Content-Disposition': `attachment; filename="ninth-signal-${mode}-${Date.now()}.json"`});
        }
        if (path === '/api/operator/backups') {
          if (!operatorAuthorized(req)) return send(401, {error: 'unauthorized', code: 'UNAUTHORIZED'});
          return send(200, {backups: listBackups()});
        }
        if (!staticFiles[path]) return send(404, {error: 'not found', code: 'NOT_FOUND'});
        const [file, type] = staticFiles[path];
        res.writeHead(200, {
          'Content-Type': type,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
          'Content-Security-Policy': "default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self' data:",
        });
        return res.end(readFileSync(new URL('./public/' + file, import.meta.url)));
      }

      if (req.method !== 'POST') return send(405, {error: 'method not allowed', code: 'METHOD_NOT_ALLOWED'});
      if (req.headers.origin !== undefined && req.headers.origin !== origin) return send(403, {error: 'forbidden origin', code: 'FORBIDDEN'});
      const isOperatorRoute = path.startsWith('/api/operator/');
      if (!isOperatorRoute && req.headers['x-csrf'] !== csrf) return send(403, {error: 'forbidden', code: 'FORBIDDEN'});

      const declared = Number(req.headers['content-length'] ?? 0);
      if (declared > PAYLOAD_LIMIT) return send(413, {error: 'payload too large', code: 'PAYLOAD_TOO_LARGE'});
      let raw = '';
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > PAYLOAD_LIMIT) return send(413, {error: 'payload too large', code: 'PAYLOAD_TOO_LARGE'});
      }
      let body;
      try { body = JSON.parse(raw || '{}'); } catch { return send(400, {error: 'invalid JSON', code: 'INVALID_JSON'}); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return send(400, {error: 'invalid JSON object', code: 'INVALID_JSON'});
      // Accept the normative route shape /api/session/:id/{answer,hint,heartbeat,quit}
      // as well as the flat /api/<action> shape used by the seed client.
      const sessionRoute = path.match(/^\/api\/session\/([^/]+)\/(answer|hint|heartbeat|quit)$/);
      const routePath = sessionRoute ? '/api/' + sessionRoute[2] : path;
      if (sessionRoute && body.session === undefined) body.session = decodeURIComponent(sessionRoute[1]);

      if (path === '/api/operator/login') {
        const key = req.socket.remoteAddress ?? 'local';
        const now = Date.now();
        const attempts = (loginAttempts.get(key) ?? []).filter(t => now - t < LOGIN_WINDOW_MS);
        if (attempts.length >= LOGIN_MAX_ATTEMPTS) return send(429, {error: 'too many attempts', code: 'RATE_LIMITED'});
        attempts.push(now);
        loginAttempts.set(key, attempts);
        const candidate = typeof body.password === 'string' ? sha256(body.password) : null;
        if (!candidate || !timingSafeEqual(candidate, operatorHash)) return send(401, {error: 'unauthorized', code: 'UNAUTHORIZED'});
        const token = randomBytes(32).toString('hex');
        operatorTokens.set(token, now + OPERATOR_TTL_MS);
        return send(200, {ok: true}, {'Set-Cookie': `ns_operator=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${OPERATOR_TTL_MS / 1000}`});
      }

      if (isOperatorRoute && path !== '/api/operator/logout' && !operatorAuthorized(req)) {
        return send(401, {error: 'unauthorized', code: 'UNAUTHORIZED'});
      }
      if (path === '/api/operator/logout') {
        const token = cookiesOf(req).ns_operator;
        if (token) operatorTokens.delete(token);
        return send(200, {ok: true}, {'Set-Cookie': 'ns_operator=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'});
      }

      // ---- operator mutations ----
      if (path === '/api/operator/pause') {
        if (!pausedAt) { pausedAt = Date.now(); metaSet('pausedAt', pausedAt); audit('event_paused'); }
        return send(200, operatorStatus());
      }
      if (path === '/api/operator/resume') {
        if (pausedAt) {
          const delta = Date.now() - pausedAt;
          if (mission?.session) { mission.session.last += delta; saveMission(); } // freeze the expiry clock
          pausedAt = null;
          metaSet('pausedAt', null);
          audit('event_resumed', {pausedMs: delta});
        }
        return send(200, operatorStatus());
      }
      if (path === '/api/operator/backup') return send(200, await makeBackup());
      if (path === '/api/operator/restore') return send(200, restoreBackup(body.file));
      if (path === '/api/operator/new-event') {
        if (body.confirm !== true) return send(400, {error: 'confirmation required', code: 'CONFIRMATION_REQUIRED'});
        const previous = mission;
        const raw = db.prepare('SELECT body FROM state WHERE id=1').get()?.body;
        if (previous) db.prepare('INSERT OR REPLACE INTO archive(id, body, created_at) VALUES(?,?,?)').run(previous.id, JSON.stringify(previous), new Date().toISOString());
        else if (raw) db.prepare('INSERT OR REPLACE INTO archive(id, body, created_at) VALUES(?,?,?)').run(`corrupt-${Date.now()}`, raw, new Date().toISOString());
        audit('event_reset', {previous: previous?.id ?? null, complete: previous?.symbols.length === SLOTS});
        mission = freshMission();
        recovery = null;
        pausedAt = null;
        metaSet('pausedAt', null);
        saveMission();
        audit('mission_started', {mission: mission.id});
        return send(200, publicSnapshot());
      }
      if (path === '/api/operator/verify') {
        if (!mission) return send(404, {error: 'no mission', code: 'NOT_FOUND'});
        const cert = body.certificate;
        if (!cert || !Number.isInteger(cert.slot) || cert.slot >= mission.symbols.length) return send(400, {error: 'invalid certificate', code: 'INVALID_CERTIFICATE'});
        const stored = mission.certificates[cert.slot];
        const result = verifyCertificate(cert, {mission: mission.id, seed: mission.seed, symbols: mission.symbols, assisted: stored?.assisted});
        return send(200, result);
      }

      // ---- player mutations ----
      if (recovery) return send(503, {error: 'storage unavailable', code: 'RECOVERY'});
      if (pausedAt) return send(503, {error: 'paused', code: 'PAUSED'});
      if (!mission) return send(503, {error: 'storage unavailable', code: 'RECOVERY'});

      const result = tx(() => {
        const now = Date.now();
        if (path === '/api/finale/ack') {
          if (mission.symbols.length !== SLOTS) fail(409, 'not complete');
          db.prepare('INSERT INTO archive(id, body, created_at) VALUES(?,?,?)').run(mission.id, JSON.stringify(mission), new Date().toISOString());
          audit('finale_acked', {mission: mission.id});
          mission = freshMission();
          audit('mission_started', {mission: mission.id});
          return publicSnapshot();
        }
        if (path === '/api/session') {
          closeExpired(now);
          if (mission.symbols.length === SLOTS) fail(409, 'finale');
          const p = puzzle(mission.seed, mission.symbols.length);
          if (mission.session) {
            mission.session.last = now;
            return {session: mission.session.id, version: mission.symbols.length, graph: p.graph, expiresAt: now + sessionIdleMs, resumed: true};
          }
          mission.session = {id: randomUUID(), startedAt: now, last: now, assisted: false, wrong: 0, hints: 0};
          audit('session_started', {session: mission.session.id});
          return {session: mission.session.id, version: mission.symbols.length, graph: p.graph, expiresAt: now + sessionIdleMs, resumed: false};
        }

        if (routePath === '/api/answer') {
          if (typeof body.session !== 'string' || typeof body.key !== 'string' || !body.key || body.key.length > 100) fail(400, 'invalid answer');
          const prior = db.prepare('SELECT session, choice, body FROM receipts WHERE key=?').get(body.key);
          if (prior) {
            if (prior.session !== body.session || prior.choice !== body.choice) fail(409, 'key reused');
            return JSON.parse(prior.body);
          }
          closeExpired(now);
          if (!mission.session || mission.session.id !== body.session) fail(410, 'session expired');
          mission.session.last = now;
          if (body.version !== mission.symbols.length) fail(409, 'stale version');
          if (!Number.isInteger(body.choice) || body.choice < 0 || body.choice > 2) fail(400, 'invalid answer');
          const p = puzzle(mission.seed, mission.symbols.length);
          if (body.choice !== p.answer) {
            mission.session.wrong += 1;
            audit('answer_rejected', {session: body.session, slot: mission.symbols.length, choice: body.choice});
            return {accepted: false, attempts: mission.session.wrong};
          }
          const cert = certificate(mission, body.choice, p, mission.session.assisted);
          const sessionId = mission.session.id;
          const startedAt = mission.session.startedAt;
          const slot = mission.symbols.length;
          mission.symbols.push(body.choice);
          mission.certificates.push(cert);
          mission.session = null;
          try {
            db.prepare('INSERT INTO contributions(mission, slot, session, key, certificate, created_at) VALUES(?,?,?,?,?,?)')
              .run(mission.id, slot, sessionId, body.key, JSON.stringify(cert), new Date().toISOString());
          } catch {
            fail(409, 'stale version'); // uniqueness on mission+slot is the last line of defense
          }
          const response = {accepted: true, certificate: cert, state: publicSnapshot()};
          db.prepare('INSERT INTO receipts VALUES(?,?,?,?)').run(body.key, sessionId, body.choice, JSON.stringify(response));
          audit('answer_accepted', {session: sessionId, slot, assisted: cert.assisted, seconds: Math.round((now - startedAt) / 1000)});
          if (mission.symbols.length === SLOTS) audit('finale_reached', {mission: mission.id});
          return response;
        }

        closeExpired(now);
        if (!mission.session) fail(410, 'session expired');
        if (routePath === '/api/quit') {
          const seconds = Math.round((now - mission.session.startedAt) / 1000);
          audit('session_quit', {session: mission.session.id, seconds});
          mission.session = null;
          return publicSnapshot();
        }
        mission.session.last = now;
        if (routePath === '/api/heartbeat') return {ok: true, expiresAt: now + sessionIdleMs};
        const p = puzzle(mission.seed, mission.symbols.length);
        if (routePath === '/api/hint') {
          mission.session.assisted = true;
          mission.session.hints += 1;
          const guided = mission.session.wrong >= 2 || mission.session.hints >= 2;
          const path = route(p.graph);
          audit('hint_used', {session: mission.session.id, slot: mission.symbols.length, guided});
          return {edge: path.slice(0, 2), route: guided ? path : null, guided};
        }
        fail(404, 'unknown route');
      });
      send(200, result);
    } catch (error) {
      if (error.status) return send(error.status, {error: error.message, code: error.code});
      console.error(error); // full detail stays in the local log, never in the response
      return send(500, {error: 'storage or server error', code: 'INTERNAL'});
    }
  });

  return new Promise(resolvePromise => {
    server.listen(requestedPort, '127.0.0.1', () => {
      const port = server.address().port;
      origin = `http://127.0.0.1:${port}`;
      if (generatedPassword) console.log(`Operator password generated for ${mode} mode: ${operatorPassword} (also saved in ${join(dataDir, 'operator-password.txt')})`);
      resolvePromise({
        server, port, url: origin, mode, dataDir, dbPath,
        close: () => new Promise(done => {
          server.close(() => { try { db.close(); } catch { /* already closed */ } done(); });
          server.closeIdleConnections?.();
        }),
      });
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const started = await startServer();
  console.log(`Ninth Signal kiosk (${started.mode}): ${started.url}`);
}
