import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {launch, contribute, finishMission} from './helpers.mjs';

test('corrupt state enters recovery, is never silently reset, and a backup restores it', async t => {
  const first = await launch();
  await contribute(first);
  const {cookie} = await first.login();
  const backup = await first.call('/api/operator/backup', {method: 'POST', body: {}, cookie});
  assert.equal(backup.status, 200);
  const file = backup.json.file;
  assert.ok(existsSync(join(first.dataDir, 'backups', file)));
  assert.match(backup.json.manifest.checksum, /^[0-9a-f]{64}$/);
  await first.app.close();

  // Corrupt the persisted state behind the server's back.
  const db = new DatabaseSync(first.app.dbPath);
  db.prepare('UPDATE state SET body=? WHERE id=1').run('{corrupt');
  db.close();

  const second = await launch({dataDir: first.dataDir});
  t.after(() => second.app.close());
  const broken = await second.call('/api/state');
  assert.equal(broken.status, 503);
  assert.equal(broken.json.code, 'RECOVERY');
  // The corrupt row is preserved, not replaced by a fresh mission.
  const check = new DatabaseSync(first.app.dbPath, {readOnly: true});
  assert.equal(check.prepare('SELECT body FROM state WHERE id=1').get().body, '{corrupt');
  check.close();

  const login = await second.login();
  const restored = await second.call('/api/operator/restore', {method: 'POST', body: {file}, cookie: login.cookie});
  assert.equal(restored.status, 200);
  assert.equal(restored.json.restored, file);
  assert.ok(existsSync(join(first.dataDir, restored.json.previous)), 'previous database must be retained');

  const healthy = await second.call('/api/state');
  assert.equal(healthy.status, 200);
  assert.equal(healthy.json.version, 1);
  // Restore leaves the kiosk paused on purpose.
  const status = await second.call('/api/operator/status', {cookie: login.cookie});
  assert.equal(status.json.paused, true);
  const blocked = await second.call('/api/session', {method: 'POST', body: {}, csrf: healthy.json.csrf});
  assert.equal(blocked.status, 503);
  await second.call('/api/operator/resume', {method: 'POST', body: {}, cookie: login.cookie});
  const resumed = await second.call('/api/session', {method: 'POST', body: {}, csrf: healthy.json.csrf});
  assert.equal(resumed.status, 200);
});

test('restore requires pause, rejects path traversal and checksum mismatches', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  await contribute(ctx);
  const {cookie} = await ctx.login();
  const backup = await ctx.call('/api/operator/backup', {method: 'POST', body: {}, cookie});
  const file = backup.json.file;

  const notPaused = await ctx.call('/api/operator/restore', {method: 'POST', body: {file}, cookie});
  assert.equal(notPaused.status, 409);
  assert.equal(notPaused.json.code, 'PAUSE_REQUIRED');

  await ctx.call('/api/operator/pause', {method: 'POST', body: {}, cookie});
  const traversal = await ctx.call('/api/operator/restore', {method: 'POST', body: {file: '../' + file}, cookie});
  assert.equal(traversal.status, 400);
  const missing = await ctx.call('/api/operator/restore', {method: 'POST', body: {file: 'nope.sqlite'}, cookie});
  assert.equal(missing.status, 404);

  const manifestPath = join(ctx.dataDir, 'backups', file + '.manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  writeFileSync(manifestPath, JSON.stringify({...manifest, checksum: 'f'.repeat(64)}));
  const tampered = await ctx.call('/api/operator/restore', {method: 'POST', body: {file}, cookie});
  assert.equal(tampered.status, 400);
  assert.equal(tampered.json.error, 'backup checksum mismatch');
  writeFileSync(manifestPath, JSON.stringify(manifest));
  const ok = await ctx.call('/api/operator/restore', {method: 'POST', body: {file}, cookie});
  assert.equal(ok.status, 200);
});

test('new event requires confirmation and archives the previous mission', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  await contribute(ctx);
  await contribute(ctx);
  const old = await ctx.state();
  const {cookie} = await ctx.login();
  const denied = await ctx.call('/api/operator/new-event', {method: 'POST', body: {}, cookie});
  assert.equal(denied.status, 400);
  assert.equal(denied.json.code, 'CONFIRMATION_REQUIRED');
  const reset = await ctx.call('/api/operator/new-event', {method: 'POST', body: {confirm: true}, cookie});
  assert.equal(reset.status, 200);
  assert.equal(reset.json.version, 0);
  assert.notEqual(reset.json.id, old.id);
  const exported = await ctx.call('/api/operator/export', {cookie});
  assert.equal(exported.json.archive.length, 1);
  assert.equal(exported.json.archive[0].id, old.id);
  assert.equal(exported.json.archive[0].mission.symbols.length, 2);
});

test('analytics reconcile against the database and distinguish outcomes', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  for (let i = 0; i < 3; i++) await contribute(ctx);
  const {cookie} = await ctx.login();
  let status = await ctx.call('/api/operator/status', {cookie});
  assert.equal(status.json.analytics.accepted, 3);
  assert.equal(status.json.analytics.assisted, 0);
  assert.equal(status.json.analytics.completed, 0);
  assert.equal(status.json.database.contributions, 3);
  assert.equal(status.json.reconcile.ok, true);

  await finishMission(ctx); // six more
  status = await ctx.call('/api/operator/status', {cookie});
  assert.equal(status.json.analytics.accepted, 9);
  assert.equal(status.json.analytics.completed, 1);
  assert.equal(status.json.database.contributions, 9);
  assert.equal(status.json.reconcile.ok, true);
});

test('operator verifier independently recomputes certificates and rejects tampering', async t => {
  const ctx = await launch();
  t.after(() => ctx.app.close());
  const {state, session} = await openSessionSetup(ctx);
  const hint = await ctx.call('/api/hint', {method: 'POST', csrf: state.csrf, body: {session: session.session}});
  assert.equal(hint.status, 200);
  const {answer} = await contribute(ctx);
  assert.equal(answer.json.accepted, true);
  const certificate = answer.json.certificate;
  assert.equal(certificate.assisted, true);
  const {cookie} = await ctx.login();
  const verified = await ctx.call('/api/operator/verify', {method: 'POST', body: {certificate}, cookie});
  assert.deepEqual(verified.json, {ok: true, slot: 0});
  const tampered = {...certificate, answer: (certificate.answer + 1) % 3};
  const rejected = await ctx.call('/api/operator/verify', {method: 'POST', body: {certificate: tampered}, cookie});
  assert.equal(rejected.json.ok, false);
});

async function openSessionSetup(ctx) {
  const state = await ctx.state();
  const session = await ctx.call('/api/session', {method: 'POST', body: {}, csrf: state.csrf});
  return {state, session: session.json};
}
