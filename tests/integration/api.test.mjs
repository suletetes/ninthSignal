import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {existsSync} from 'node:fs';
import {join} from 'node:path';
import {launch, rawRequest, delay, openSession, contribute, completeMission, solve} from './helpers.mjs';

test('nine traced contributions reach the finale and ack archives the mission', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  let state = await ctx.state();
  for (let slot = 0; slot < 9; slot++) {
    const {session} = await openSession(ctx);
    assert.equal(session.version, slot);
    const choice = solve(session.graph);
    const answer = await ctx.call('/api/answer', {
      method: 'POST', csrf: state.csrf,
      body: {session: session.session, version: slot, choice, key: crypto.randomUUID()},
    });
    assert.equal(answer.status, 200);
    assert.equal(answer.json.accepted, true);
    assert.equal(answer.json.certificate.before, 3 ** (9 - slot));
    assert.equal(answer.json.certificate.after, 3 ** (8 - slot));
    state = await ctx.state();
    assert.equal(state.version, slot + 1);
  }
  assert.equal(state.complete, true);
  assert.deepEqual(state.symbols.length, 9);

  const blocked = await ctx.call('/api/session', {method: 'POST', body: {}, csrf: state.csrf});
  assert.equal(blocked.status, 409);
  assert.equal(blocked.json.error, 'finale');

  const ack = await ctx.call('/api/finale/ack', {method: 'POST', body: {}, csrf: state.csrf});
  assert.equal(ack.status, 200);
  assert.equal(ack.json.complete, false);
  assert.equal(ack.json.version, 0);
  assert.notEqual(ack.json.id, state.id);

  const secondAck = await ctx.call('/api/finale/ack', {method: 'POST', body: {}, csrf: state.csrf});
  assert.equal(secondAck.status, 409);

  const {cookie} = await ctx.login();
  const exported = await ctx.call('/api/operator/export', {cookie});
  assert.equal(exported.status, 200);
  assert.equal(exported.json.archive.length, 1);
  assert.equal(exported.json.archive[0].id, state.id);
  assert.equal(exported.json.archive[0].mission.symbols.length, 9);
});

test('answer retries are idempotent and stale versions are rejected', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  const {state, session} = await openSession(ctx);
  const choice = solve(session.graph);
  const key = crypto.randomUUID();
  const body = {session: session.session, version: 0, choice, key};
  const first = await ctx.call('/api/answer', {method: 'POST', csrf: state.csrf, body});
  assert.equal(first.status, 200);
  const replay = await ctx.call('/api/answer', {method: 'POST', csrf: state.csrf, body});
  assert.equal(replay.status, 200);
  assert.deepEqual(replay.json.certificate, first.json.certificate);
  assert.equal((await ctx.state()).version, 1); // no double count

  const reused = await ctx.call('/api/answer', {method: 'POST', csrf: state.csrf, body: {...body, choice: (choice + 1) % 3}});
  assert.equal(reused.status, 409);
  assert.equal(reused.json.error, 'key reused');

  const staleSession = await openSession(ctx);
  const stale = await ctx.call('/api/answer', {
    method: 'POST', csrf: state.csrf,
    body: {session: staleSession.session.session, version: 0, choice: solve(staleSession.session.graph), key: crypto.randomUUID()},
  });
  assert.equal(stale.status, 409);
  assert.equal(stale.json.error, 'stale version');
});

test('wrong answers never change the mission and hints escalate to guided assist', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  const {state, session} = await openSession(ctx);
  const correct = solve(session.graph);
  const wrong = (correct + 1) % 3;
  const first = await ctx.call('/api/answer', {
    method: 'POST', csrf: state.csrf,
    body: {session: session.session, version: 0, choice: wrong, key: crypto.randomUUID()},
  });
  assert.equal(first.status, 200);
  assert.equal(first.json.accepted, false);
  assert.equal(first.json.attempts, 1);
  assert.equal((await ctx.state()).version, 0);

  const hint = await ctx.call('/api/hint', {method: 'POST', csrf: state.csrf, body: {session: session.session}});
  assert.equal(hint.status, 200);
  assert.equal(hint.json.guided, false);
  assert.equal(hint.json.route, null);
  assert.equal(hint.json.edge.length, 2);

  const second = await ctx.call('/api/answer', {
    method: 'POST', csrf: state.csrf,
    body: {session: session.session, version: 0, choice: wrong, key: crypto.randomUUID()},
  });
  assert.equal(second.json.attempts, 2);
  const guided = await ctx.call('/api/hint', {method: 'POST', csrf: state.csrf, body: {session: session.session}});
  assert.equal(guided.json.guided, true);
  assert.ok(Array.isArray(guided.json.route) && guided.json.route.length >= 2);
  assert.equal(guided.json.route[0], 0);

  // assisted contribution is still accepted, and tagged in the certificate
  const accepted = await ctx.call('/api/answer', {
    method: 'POST', csrf: state.csrf,
    body: {session: session.session, version: 0, choice: correct, key: crypto.randomUUID()},
  });
  assert.equal(accepted.json.accepted, true);
  assert.equal(accepted.json.certificate.assisted, true);
});

test('sessions expire after idling, can be quit, and the next player starts clean', async t => {
  const ctx = await launch({sessionIdleMs: 250});
  t.after(() => ctx.app.close());
  const {state, session} = await openSession(ctx);
  await delay(400);
  const heartbeat = await ctx.call('/api/heartbeat', {method: 'POST', csrf: state.csrf, body: {session: session.session}});
  assert.equal(heartbeat.status, 410);
  assert.equal((await ctx.state()).activeSession, null);

  const next = await openSession(ctx);
  assert.equal(next.session.version, 0);
  assert.equal(next.session.resumed, false);
  const quit = await ctx.call('/api/quit', {method: 'POST', csrf: state.csrf, body: {session: next.session.session}});
  assert.equal(quit.status, 200);
  const afterQuit = await ctx.call('/api/answer', {
    method: 'POST', csrf: state.csrf,
    body: {session: next.session.session, version: 0, choice: 0, key: crypto.randomUUID()},
  });
  assert.equal(afterQuit.status, 410);
});

test('creating a session while one is active resumes it instead of opening a second', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  const first = await openSession(ctx);
  const second = await openSession(ctx);
  assert.equal(second.session.session, first.session.session);
  assert.equal(second.session.resumed, true);
});

test('pause blocks writes, freezes the expiry clock and resume shifts the deadline', async t => {
  const ctx = await launch({sessionIdleMs: 800});
  t.after(() => ctx.app.close());
  const {state, session} = await openSession(ctx);
  const {cookie} = await ctx.login();
  const paused = await ctx.call('/api/operator/pause', {method: 'POST', body: {}, cookie});
  assert.equal(paused.status, 200);
  assert.equal(paused.json.paused, true);
  const blocked = await ctx.call('/api/session', {method: 'POST', body: {}, csrf: state.csrf});
  assert.equal(blocked.status, 503);
  assert.equal(blocked.json.code, 'PAUSED');
  await delay(500);
  await ctx.call('/api/operator/resume', {method: 'POST', body: {}, cookie});
  const heartbeat = await ctx.call('/api/heartbeat', {method: 'POST', csrf: state.csrf, body: {session: session.session}});
  assert.equal(heartbeat.status, 200);
  assert.ok(heartbeat.json.expiresAt > session.expiresAt, 'deadline must be shifted by the pause duration');
});

test('host, origin and CSRF are enforced on mutations', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  const state = await ctx.state();
  const foreignHost = await rawRequest(ctx.app, {host: 'evil.example'});
  assert.equal(foreignHost.status, 403);
  const noCsrf = await ctx.call('/api/session', {method: 'POST', body: {}});
  assert.equal(noCsrf.status, 403);
  const badCsrf = await ctx.call('/api/session', {method: 'POST', body: {}, csrf: 'nope'});
  assert.equal(badCsrf.status, 403);
  const foreignOrigin = await ctx.call('/api/session', {method: 'POST', body: {}, csrf: state.csrf, headers: {Origin: 'http://evil.example'}});
  assert.equal(foreignOrigin.status, 403);
  const allowed = await ctx.call('/api/session', {method: 'POST', body: {}, csrf: state.csrf});
  assert.equal(allowed.status, 200);
});

test('operator login is rate-limited and the cookie gates operator routes', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  const unauthorized = await ctx.call('/api/operator/status');
  assert.equal(unauthorized.status, 401);
  for (let i = 0; i < 5; i++) {
    const bad = await ctx.call('/api/operator/login', {method: 'POST', body: {password: 'wrong'}});
    assert.equal(bad.status, 401);
  }
  const limited = await ctx.call('/api/operator/login', {method: 'POST', body: {password: 'test-password'}});
  assert.equal(limited.status, 429);
});

test('operator cookie authorizes status, pause and logout', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  const {cookie} = await ctx.login();
  const status = await ctx.call('/api/operator/status', {cookie});
  assert.equal(status.status, 200);
  assert.equal(status.json.mode, 'practice');
  assert.equal(status.json.reconcile.ok, true);
  const logout = await ctx.call('/api/operator/logout', {method: 'POST', body: {}, cookie});
  assert.equal(logout.status, 200);
  const after = await ctx.call('/api/operator/status', {cookie});
  assert.equal(after.status, 401);
});

test('payload limit, invalid JSON, bad input and unknown routes return stable errors', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  const state = await ctx.state();
  const huge = await ctx.call('/api/session', {method: 'POST', csrf: state.csrf, body: {x: 'a'.repeat(17000)}});
  assert.equal(huge.status, 413);
  const malformed = await fetch(ctx.app.url + '/api/session', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Origin: ctx.app.url, 'X-CSRF': state.csrf},
    body: '{not json',
  });
  assert.equal(malformed.status, 400);
  const session = await openSession(ctx);
  const invalid = await ctx.call('/api/answer', {
    method: 'POST', csrf: state.csrf,
    body: {session: session.session.session, version: 0, choice: 9, key: crypto.randomUUID()},
  });
  assert.equal(invalid.status, 400);
  const put = await ctx.call('/api/session', {method: 'PUT'});
  assert.equal(put.status, 405);
  const unknown = await ctx.call('/api/nope', {method: 'POST', body: {}, csrf: state.csrf});
  assert.equal(unknown.status, 404);
});

test('public surfaces never leak the mission seed or private session details', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  await openSession(ctx); // an active session must stay private from the spectator
  const db = new DatabaseSync(ctx.app.dbPath, {readOnly: true});
  const {seed} = JSON.parse(db.prepare('SELECT body FROM state WHERE id=1').get().body);
  db.close();
  const state = await ctx.call('/api/state');
  assert.equal(state.text.includes(seed), false);
  assert.equal('seed' in state.json, false);
  const spectator = await ctx.call('/api/spectator');
  assert.equal(spectator.text.includes(seed), false);
  assert.equal('csrf' in spectator.json, false);
  assert.equal('activeSession' in spectator.json, false);
  const exported = await ctx.call('/api/operator/export');
  assert.equal(exported.status, 401);
});

test('practice and live modes use separate stores', async t => {
  const practice = await launch({mode: 'practice'});
  await contribute(practice);
  assert.equal((await practice.state()).version, 1);
  await practice.app.close();
  const live = await launch({mode: 'live', dataDir: practice.dataDir});
  t.after(() => live.app.close());
  assert.equal((await live.state()).version, 0);
  assert.ok(existsSync(join(practice.dataDir, 'practice.sqlite')));
  assert.ok(existsSync(join(practice.dataDir, 'live.sqlite')));
});

test('the normative /api/session/:id route shape is accepted', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  const state = await ctx.state();
  const session = await ctx.call('/api/session', {method: 'POST', body: {}, csrf: state.csrf});
  const id = session.json.session;
  const heartbeat = await ctx.call(`/api/session/${id}/heartbeat`, {method: 'POST', body: {}, csrf: state.csrf});
  assert.equal(heartbeat.status, 200);
  const answer = await ctx.call(`/api/session/${id}/answer`, {
    method: 'POST', csrf: state.csrf,
    body: {version: 0, choice: solve(session.json.graph), key: crypto.randomUUID()},
  });
  assert.equal(answer.status, 200);
  assert.equal(answer.json.accepted, true);
});

test('restart preserves accepted state and replays prior receipts', async t => {
  const first = await launch();
  const {state, session} = await openSession(first);
  const choice = solve(session.graph);
  const key = crypto.randomUUID();
  const body = {session: session.session, version: 0, choice, key};
  const accepted = await first.call('/api/answer', {method: 'POST', csrf: state.csrf, body});
  assert.equal(accepted.json.accepted, true);
  await first.app.close();

  const second = await launch({dataDir: first.dataDir});
  t.after(() => second.app.close());
  const restored = await second.state();
  assert.equal(restored.version, 1);
  const replay = await second.call('/api/answer', {method: 'POST', csrf: restored.csrf, body});
  assert.equal(replay.status, 200);
  assert.deepEqual(replay.json.certificate, accepted.json.certificate);
});
