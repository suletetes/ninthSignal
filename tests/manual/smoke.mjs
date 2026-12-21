// quick manual smoke test (not part of the suite)
import {startServer} from '../../server.mjs';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const dataDir = mkdtempSync(join(tmpdir(), 'ninth-smoke-'));
const app = await startServer({dataDir, port: 0, operatorPassword: 'secret-123', sessionIdleMs: 5000});
const base = app.url;
console.log('server at', base);

async function call(path, {method = 'GET', body, csrf, cookie} = {}) {
  const headers = {};
  if (body !== undefined) { headers['Content-Type'] = 'application/json'; headers.Origin = base; }
  if (csrf) headers['X-CSRF'] = csrf;
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(base + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
  const setCookie = res.headers.get('set-cookie');
  const json = await res.json().catch(() => null);
  return {status: res.status, json, setCookie};
}

let state = (await call('/api/state')).json;
console.log('state', state);

// operator auth
console.log('status unauth', (await call('/api/operator/status')).status);
const login = await call('/api/operator/login', {method: 'POST', body: {password: 'secret-123'}});
console.log('login', login.status, login.setCookie?.slice(0, 30));
const cookie = login.setCookie.split(';')[0];

// nine sessions
for (let slot = 0; slot < 9; slot++) {
  const session = await call('/api/session', {method: 'POST', body: {}, csrf: state.csrf});
  if (session.status !== 200) { console.log('session failed', session); break; }
  // brute-force choices A,B,C until accepted (we cannot know the server seed)
  for (let choice = 0; choice < 3; choice++) {
    const r = await call('/api/answer', {method: 'POST', csrf: state.csrf, body: {session: session.json.session, version: session.json.version, choice, key: crypto.randomUUID()}});
    if (r.json?.accepted) break;
  }
  state = (await call('/api/state')).json;
  console.log('slot', slot, 'version', state.version, 'complete', state.complete);
  if (!state.complete && state.version !== slot + 1) { console.log('UNEXPECTED', state); break; }
}

// idempotency + stale checks
const session = await call('/api/session', {method: 'POST', body: {}, csrf: state.csrf});
console.log('session while complete:', session.status, session.json.error);

// operator status
const status = await call('/api/operator/status', {cookie});
console.log('operator status:', JSON.stringify(status.json, null, 1).slice(0, 800));

// ack finale
const ack = await call('/api/finale/ack', {method: 'POST', body: {}, csrf: state.csrf});
console.log('ack', ack.status, 'new version', ack.json.version, 'complete', ack.json.complete);

// pause blocks writes
await call('/api/operator/pause', {method: 'POST', body: {}, cookie});
const blocked = await call('/api/session', {method: 'POST', body: {}, csrf: state.csrf});
console.log('paused session:', blocked.status, blocked.json);
await call('/api/operator/resume', {method: 'POST', body: {}, cookie});

// backup / export / restore
const backup = await call('/api/operator/backup', {method: 'POST', body: {}, cookie});
console.log('backup', backup.status, backup.json.file);
const exportData = await call('/api/operator/export', {cookie});
console.log('export', exportData.status, 'manifest', exportData.json.manifest);
const backups = await call('/api/operator/backups', {cookie});
console.log('backup list', backups.json.backups.map(b => b.file));
await call('/api/operator/pause', {method: 'POST', body: {}, cookie});
const restore = await call('/api/operator/restore', {method: 'POST', body: {file: backup.json.file}, cookie});
console.log('restore', restore.status, restore.json);

// new event
const reset = await call('/api/operator/new-event', {method: 'POST', body: {confirm: true}, cookie});
console.log('new-event', reset.status, 'version', reset.json.version);

await app.close();
console.log('OK');
