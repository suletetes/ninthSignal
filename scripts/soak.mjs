// Simulated-load soak. NOT a human study.
// Usage:
//   node scripts/soak.mjs                     2 minute run (default)
//   SOAK_MS=43200000 node scripts/soak.mjs    12 hour run (the formal gate)
//   SOAK_INTERVAL_MS=20000 adds an idle gap between missions (realistic kiosk pace,
//   keeps the database small for multi-hour runs).
// Prints a JSON summary with request counts, p95 latency, RSS and database size.
import {startServer} from '../server.mjs';
import {reachable} from '../engine.mjs';
import {mkdtempSync, statSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const duration = Number(process.env.SOAK_MS ?? 120_000);
const interval = Number(process.env.SOAK_INTERVAL_MS ?? 0);
const dataDir = mkdtempSync(join(tmpdir(), 'ninth-soak-'));
const app = await startServer({dataDir, port: 0, operatorPassword: 'soak-password'});

const latencies = [];
let accepted = 0, rejected = 0, hints = 0, errors = 0, missions = 0;
const rssStart = process.memoryUsage().rss;

async function call(path, {method = 'GET', body, csrf} = {}) {
  const started = performance.now();
  const headers = {};
  if (body !== undefined) { headers['Content-Type'] = 'application/json'; headers.Origin = app.url; }
  if (csrf) headers['X-CSRF'] = csrf;
  const response = await fetch(app.url + path, {method, headers, body: body === undefined ? undefined : JSON.stringify(body)});
  latencies.push(performance.now() - started);
  const json = await response.json().catch(() => null);
  if (response.status >= 500) errors++;
  return {status: response.status, json};
}

const end = Date.now() + duration;
while (Date.now() < end) {
  for (let slot = 0; slot < 9; slot++) {
    const state = (await call('/api/state')).json;
    const session = (await call('/api/session', {method: 'POST', body: {}, csrf: state.csrf})).json;
    if (!session?.graph) { errors++; break; }
    const choice = reachable(session.graph)[0];
    if (slot % 3 === 1) {
      const wrong = (await call('/api/answer', {method: 'POST', csrf: state.csrf, body: {session: session.session, version: session.version, choice: (choice + 1) % 3, key: crypto.randomUUID()}})).json;
      if (wrong?.accepted === false) rejected++;
    }
    if (slot % 4 === 2) {
      const hint = await call('/api/hint', {method: 'POST', csrf: state.csrf, body: {session: session.session}});
      if (hint.status === 200) hints++;
    }
    const answer = (await call('/api/answer', {method: 'POST', csrf: state.csrf, body: {session: session.session, version: session.version, choice, key: crypto.randomUUID()}})).json;
    if (answer?.accepted) accepted++;
    else errors++;
  }
  const finalState = (await call('/api/state')).json;
  if (finalState.complete) {
    const ack = await call('/api/finale/ack', {method: 'POST', body: {}, csrf: finalState.csrf});
    if (ack.status === 200) missions++;
  }
  if (interval > 0 && Date.now() < end) await new Promise(resolve => setTimeout(resolve, interval));
}

latencies.sort((a, b) => a - b);
const p95 = latencies[Math.floor(latencies.length * 0.95)] ?? 0;
const rssEnd = process.memoryUsage().rss;
const walPath = app.dbPath + '-wal';
const dbBytes = statSync(app.dbPath).size + (existsSync(walPath) ? statSync(walPath).size : 0);
const summary = {
  simulatedLoad: true,
  note: 'SIMULATED LOAD - NOT A HUMAN STUDY',
  durationMs: duration,
  requests: latencies.length,
  accepted, rejected, hints, missions, errors,
  p95Ms: Number(p95.toFixed(2)),
  p50Ms: Number((latencies[Math.floor(latencies.length / 2)] ?? 0).toFixed(2)),
  rssStartMB: Number((rssStart / 1048576).toFixed(1)),
  rssEndMB: Number((rssEnd / 1048576).toFixed(1)),
  dbBytes,
};
console.log(JSON.stringify(summary, null, 2));
await app.close();
