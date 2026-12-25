// Adversarial live-API suite. Launches the real server on an ephemeral localhost port
// and attacks it over HTTP: malformed payloads, injection strings, hostile headers,
// idempotency races, stale-version storms, session hijack attempts, operator brute force,
// path traversal and a high-concurrency mixed load.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import {startServer} from '../../server.mjs';
import {reachable} from '../../engine.mjs';

let app;
let base;
let csrf;

const call = async (path, {method = 'GET', body, headers = {}} = {}) => {
  const h = {...headers};
  if (body !== undefined && !('Content-Type' in h)) h['Content-Type'] = 'application/json';
  const res = await fetch(base + path, {method, headers: h, body});
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* raw */ }
  return {status: res.status, json, text, headers: res.headers};
};

const post = async (path, body, extraHeaders = {}) => call(path, {
  method: 'POST',
  body: JSON.stringify(body),
  headers: {'X-CSRF': csrf, Origin: base, ...extraHeaders},
});

const raw = (path, {method = 'GET', headers = {}, body} = {}) => new Promise((resolvePromise, reject) => {
  const req = http.request({host: '127.0.0.1', port: app.port, path, method, headers}, res => {
    let data = '';
    res.on('data', chunk => { data += chunk; });
    res.on('end', () => resolvePromise({status: res.statusCode, text: data}));
  });
  req.on('error', reject);
  if (body) req.write(body);
  req.end();
});

const open = async () => post('/api/session', {});
const resetMission = async () => {
  const login = await call('/api/operator/login', {method: 'POST', body: JSON.stringify({password: 'adversarial-password'})});
  const cookie = login.headers.get('set-cookie')?.split(';')[0];
  await call('/api/operator/new-event', {method: 'POST', headers: {Cookie: cookie}, body: JSON.stringify({confirm: true})});
  csrf = (await call('/api/state')).json.csrf;
};

test.before(async () => {
  app = await startServer({port: 0, operatorPassword: 'adversarial-password', sessionIdleMs: 120_000});
  base = app.url;
  csrf = (await call('/api/state')).json.csrf;
});
test.after(async () => { await app.close(); });

test('1. fuzz: hostile payloads never return 5xx or leak stack traces', {concurrency: 1}, async () => {
  const evil = [
    null, 42, 'string', [], true,
    {choice: -1}, {choice: 3}, {choice: 1.5}, {choice: '1'}, {choice: NaN},
    {version: -1}, {version: 999999}, {version: '0'},
    {session: null}, {session: 123}, {session: ''}, {session: '../etc/passwd'},
    {key: ''}, {key: 123}, {key: 'a'.repeat(500)},
    {choice: "'; DROP TABLE contributions;--", version: 0},
    {session: "x' OR '1'='1", key: "1' UNION SELECT body FROM state--"},
    {__proto__: {polluted: true}, constructor: {prototype: {polluted: true}}},
    {nested: {a: {b: {c: Array(20).fill('x')}}}},
  ];
  for (const payload of evil) {
    for (const path of ['/api/session', '/api/answer', '/api/hint', '/api/quit', '/api/heartbeat', '/api/finale/ack']) {
      const res = await post(path, payload);
      assert.ok(res.status < 500, `${path} ${JSON.stringify(payload)} -> ${res.status}`);
      assert.equal(res.text.includes('at '), false, 'must not leak a stack trace');
      assert.equal(res.text.includes('SQLITE'), false, 'must not leak sqlite errors');
    }
  }
});

test('2. hostile headers: Host, Origin, CSRF, content-length and HTTP verb smuggling', {concurrency: 1}, async () => {
  const badHost = await raw('/api/state', {headers: {Host: '127.0.0.1:9999'}});
  assert.equal(badHost.status, 403);
  // Node's http.request auto-fills Host when omitted; a raw TCP socket sends no Host at all.
  const missingHost = await new Promise((resolvePromise, reject) => {
    const socket = net.connect(app.port, '127.0.0.1', () => {
      socket.write('GET /api/state HTTP/1.1\r\nConnection: close\r\n\r\n');
    });
    let data = '';
    socket.on('data', chunk => { data += chunk; });
    socket.on('error', reject);
    socket.on('end', () => resolvePromise(Number(data.split(' ')[1])));
  });
  assert.ok(missingHost === 400 || missingHost === 403, 'missing Host is rejected');
  for (const origin of ['http://evil.example', 'https://127.0.0.1:4173', 'null', 'http://127.0.0.1:4173.evil.example']) {
    const res = await post('/api/session', {}, {Origin: origin});
    assert.equal(res.status, 403, `origin ${origin}`);
  }
  for (const csrfValue of ['', 'wrong', 'undefined', 'null']) {
    const res = await post('/api/session', {}, {'X-CSRF': csrfValue});
    assert.equal(res.status, 403);
  }
  // Lying Content-Length on a mutation
  const lie = await raw('/api/session', {
    method: 'POST',
    headers: {'Content-Length': '999999', 'X-CSRF': csrf, Origin: base, 'Content-Type': 'application/json'},
    body: '{}',
  });
  assert.ok(lie.status >= 400 && lie.status < 500);
  for (const method of ['PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
    const res = await call('/api/state', {method});
    assert.equal(res.status, 405);
  }
  // TRACE is forbidden by fetch/undici, so send it over a raw socket.
  const traceStatus = await new Promise((resolvePromise, reject) => {
    const socket = net.connect(app.port, '127.0.0.1', () => {
      socket.write(`TRACE /api/state HTTP/1.1\r\nHost: 127.0.0.1:${app.port}\r\nConnection: close\r\n\r\n`);
    });
    let data = '';
    socket.on('data', chunk => { data += chunk; });
    socket.on('error', reject);
    socket.on('end', () => resolvePromise(Number(data.split(' ')[1])));
  });
  assert.ok(traceStatus >= 400, `TRACE rejected with ${traceStatus}`);
});

test('3. raw body attacks: oversized, truncated, deeply nested and invalid JSON', {concurrency: 1}, async () => {
  const headers = {'X-CSRF': csrf, Origin: base, 'Content-Type': 'application/json'};
  const cases = [
    '{', '[]', 'null', 'undefined', '{"a":', '﻿{}', '﻿{}',
    '{"x":"' + 'A'.repeat(20_000) + '"}',
    '[' + '['.repeat(500) + ']'.repeat(500) + ']',
  ];
  for (const body of cases) {
    const result = await raw('/api/session', {method: 'POST', headers, body}).catch(error => {
      if (error.code === 'ECONNRESET' || error.code === 'EPIPE') return {status: 413, text: ''};
      throw error;
    });
    assert.ok(result.status >= 400 && result.status < 500, `body len=${body.length} -> ${result.status}`);
  }
});

test('4. path traversal and static file protection', {concurrency: 1}, async () => {
  const probes = [
    '/../server.mjs', '/../../server.mjs', '/%2e%2e/server.mjs',
    '/app.js%00.txt', '/data/practice.sqlite', '/data/operator-password.txt',
    '/admin_accessKeys_quran_islam.csv', '/api/../server.mjs', '/favicon.ico',
  ];
  for (const path of probes) {
    const res = await raw(path);
    assert.ok(res.status === 404 || res.status === 403, `${path} -> ${res.status}`);
    assert.equal(res.text.includes('Access key ID'), false);
    assert.equal(res.text.includes('import http'), false);
  }
  // CSP header must be present on served HTML
  const html = await call('/');
  assert.match(html.headers.get('content-security-policy') ?? '', /default-src 'self'/);
});

test('5. concurrency: 40 simultaneous answers with the same session and version commit exactly once', {concurrency: 1}, async () => {
  await resetMission();
  const session = (await open()).json;
  // Solve from the public graph using an independent BFS.
  const answer = reachable(session.graph)[0];
  const key = crypto.randomUUID();
  const requests = Array.from({length: 40}, () => post('/api/answer', {
    session: session.session, version: session.version, choice: answer, key,
  }));
  const responses = await Promise.all(requests);
  assert.equal(responses.filter(r => r.status === 200).length, 40, 'all replays return the committed receipt');
  assert.equal(responses.filter(r => r.status === 200 && r.json?.accepted).length, 40);
  assert.equal(new Set(responses.map(r => r.json?.certificate?.result)).size, 1, 'one unique certificate');
  const state = (await call('/api/state')).json;
  assert.equal(state.version, 1, 'version advanced exactly once');
  // A new session on the same slot must see version 1, not 0.
  assert.equal((await open()).json.version, 1);
});

test('6. concurrency: simultaneous answer attempts with distinct keys also commit once', {concurrency: 1}, async () => {
  await resetMission();
  const session = (await open()).json;
  const answer = reachable(session.graph)[0];
  const responses = await Promise.all(Array.from({length: 25}, () => post('/api/answer', {
    session: session.session, version: session.version, choice: answer, key: crypto.randomUUID(),
  })));
  const accepted = responses.filter(r => r.status === 200 && r.json?.accepted);
  assert.equal(accepted.length, 1, 'exactly one distinct key wins the slot');
  assert.equal(responses.filter(r => r.status === 410).length, 24, 'losers see session closed');
  assert.equal((await call('/api/state')).json.version, 1);
});

test('7. concurrency: simultaneous /api/session creations yield one active session', {concurrency: 1}, async () => {
  const responses = await Promise.all(Array.from({length: 30}, () => post('/api/session', {})));
  assert.equal(responses.filter(r => r.status === 200).length, 30);
  const ids = new Set(responses.map(r => r.json.session));
  assert.equal(ids.size, 1, 'all calls resume the same session');
});

test('8. session hijack and idempotency key theft are rejected', {concurrency: 1}, async () => {
  await resetMission();
  const s1 = (await open()).json;
  await post('/api/quit', {session: s1.session});
  const s2 = (await open()).json;
  assert.notEqual(s2.session, s1.session);
  // Old session id cannot answer in the new session's slot.
  const hijack = await post('/api/answer', {
    session: s1.session, version: s2.version, choice: reachable(s2.graph)[0], key: crypto.randomUUID(),
  });
  assert.equal(hijack.status, 410);
  // A receipt key issued in s2 cannot be replayed under a different session or choice.
  const answer = reachable(s2.graph)[0];
  const key = crypto.randomUUID();
  const original = await post('/api/answer', {session: s2.session, version: s2.version, choice: answer, key});
  assert.equal(original.status, 200);
  const stolen = await post('/api/answer', {session: s1.session, version: s2.version, choice: answer, key});
  assert.equal(stolen.status, 409);
  const changed = await post('/api/answer', {session: s2.session, version: s2.version, choice: (answer + 1) % 3, key});
  assert.equal(changed.status, 409);
});

test('9. operator auth: brute force, token forgery, logout and unauthorized mutations', {concurrency: 1}, async () => {
  // Isolated server so the rate-limit window is not consumed by earlier resetMission() logins.
  const isolated = await startServer({port: 0, operatorPassword: 'brute-force-password'});
  const isoBase = isolated.url;
  const isoCall = (path, {method = 'GET', headers = {}, body} = {}) => fetch(isoBase + path, {
    method, headers: body === undefined ? headers : {'Content-Type': 'application/json', ...headers}, body,
  });
  try {
    const routes = [
      ['/api/operator/status', 'GET'], ['/api/operator/export', 'GET'], ['/api/operator/backups', 'GET'],
      ['/api/operator/pause', 'POST'], ['/api/operator/resume', 'POST'],
      ['/api/operator/backup', 'POST'], ['/api/operator/restore', 'POST'],
      ['/api/operator/new-event', 'POST'], ['/api/operator/verify', 'POST'],
    ];
    for (const [path, method] of routes) {
      assert.equal((await isoCall(path, {method})).status, 401, `${path} unauthenticated`);
    }
    const forged = await isoCall('/api/operator/status', {headers: {Cookie: 'ns_operator=forged-token'}});
    assert.equal(forged.status, 401);
    for (let i = 0; i < 5; i++) {
      const bad = await isoCall('/api/operator/login', {method: 'POST', body: JSON.stringify({password: 'wrong'})});
      assert.equal(bad.status, 401);
    }
    const valid = await isoCall('/api/operator/login', {method: 'POST', body: JSON.stringify({password: 'brute-force-password'})});
    assert.equal(valid.status, 429, 'correct password is still rate-limited');
  } finally {
    await isolated.close();
  }
});

test('10. mixed high-concurrency load produces no 5xx and keeps analytics consistent', {concurrency: 1}, async () => {
  const authenticated = await (async () => {
    const login = await call('/api/operator/login', {method: 'POST', body: JSON.stringify({password: 'adversarial-password'})});
    return login.headers.get('set-cookie')?.split(';')[0] ?? '';
  })();
  // Browser-side clients can still read /api/state if they know our csrf from page load.
  const jobs = [];
  for (let i = 0; i < 200; i++) {
    const kind = i % 5;
    if (kind === 0) jobs.push(call('/api/state'));
    else if (kind === 1) jobs.push(call('/api/spectator'));
    else if (kind === 2) jobs.push(post('/api/session', {}));
    else if (kind === 3) jobs.push(post('/api/heartbeat', {session: crypto.randomUUID()}));
    else jobs.push(call('/api/operator/status', {headers: {Cookie: authenticated}}));
  }
  const responses = await Promise.all(jobs);
  assert.equal(responses.filter(r => r.status >= 500).length, 0);
  // Even under abuse the public state remains valid.
  const state = (await call('/api/state')).json;
  assert.ok(state.version >= 0 && state.version <= 9);
});
