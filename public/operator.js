// Ninth Signal operator console.
// The page is served under a strict CSP, so all behaviour lives in this file.

const $ = id => document.getElementById(id);

const SLOTS = 9; // keep in sync with engine.mjs
const POLL_MS = 2000;

let csrf = null;
let authorized = false;
let busy = false;
let refreshing = false;
let pollTimer = null;
let lastStatus = null;
let backups = [];
let lineSticky = false;

function messageOf(error) {
  const message = error?.message || 'Request failed.';
  return error?.code && !message.includes(error.code) ? `${message} (${error.code})` : message;
}

async function api(path, {method = 'GET', body, csrf: includeCsrf = true} = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (includeCsrf && csrf) headers['X-CSRF'] = csrf;
  let response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    const error = new Error('Connection lost. Is the local server running?');
    error.code = 'NETWORK';
    throw error;
  }
  let data = null;
  try { data = await response.json(); } catch { /* non-JSON response */ }
  if (!response.ok) {
    const error = new Error(data?.error || `Request failed with status ${response.status}.`);
    error.status = response.status;
    error.code = data?.code;
    throw error;
  }
  if (data === null) {
    const error = new Error('The server returned an empty response.');
    error.status = response.status;
    throw error;
  }
  return data;
}

// The CSRF token is a nice-to-have for operator routes: the server does not
// require it there, and /api/state may be in recovery. Never block on it.
async function loadCsrf() {
  try {
    const state = await api('state', {csrf: false});
    if (typeof state.csrf === 'string') csrf = state.csrf;
    return true;
  } catch {
    return false;
  }
}

function setStatusLine(text, {error = false, sticky = false} = {}) {
  const line = $('status-line');
  line.textContent = text;
  line.classList.toggle('error', error);
  lineSticky = sticky;
}

function showError(text) {
  if (authorized) setStatusLine(text, {error: true});
  else $('login-error').textContent = text;
}

function setAuthorized(value, {focus = false} = {}) {
  authorized = value;
  $('login-panel').hidden = value;
  $('console').hidden = !value;
  if (value) {
    startPolling();
  } else {
    stopPolling();
    if (focus) $('password').focus();
  }
}

function startPolling() {
  if (pollTimer) return;
  pollTimer = setInterval(() => {
    if (!busy && !document.hidden && authorized) refreshStatus({quiet: true});
  }, POLL_MS);
}

function stopPolling() {
  clearInterval(pollTimer);
  pollTimer = null;
}

async function refreshStatus({quiet = false} = {}) {
  if (refreshing) return false;
  refreshing = true;
  try {
    const status = await api('operator/status');
    renderStatus(status);
    if (!authorized) setAuthorized(true, {focus: false});
    if (!lineSticky) setStatusLine('');
    return true;
  } catch (error) {
    if (error.status === 401) {
      if (authorized || !quiet) $('login-error').textContent = 'Session expired. Sign in again.';
      setAuthorized(false, {focus: !quiet});
    } else if (error.code === 'NETWORK') {
      showError('Connection lost. Waiting for the local server…');
    } else if (!quiet) {
      showError(messageOf(error));
    }
    return false;
  } finally {
    refreshing = false;
  }
}

// ---------- formatting ----------

const pad = value => String(value).padStart(2, '0');

function shortId(id) {
  return typeof id === 'string' && id ? id.slice(0, 8).toUpperCase() : '—';
}

function formatTime(ms) {
  return ms ? new Date(ms).toLocaleString() : '—';
}

function formatSeconds(total) {
  const seconds = Math.max(0, Math.round(Number(total) || 0));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${pad(seconds % 60)}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${pad(minutes % 60)}m`;
}

// ---------- rendering ----------

function renderStatus(status) {
  lastStatus = status;

  $('mode-badge').textContent = String(status.mode || 'practice').toUpperCase();
  $('mode-badge').classList.toggle('is-live', status.mode === 'live');

  $('pause-badge').textContent = status.paused ? 'PAUSED' : 'RUNNING';
  $('pause-badge').classList.toggle('is-paused', !!status.paused);
  $('pause-badge').classList.toggle('is-running', !status.paused);
  $('pause-toggle').textContent = status.paused ? 'Resume kiosk' : 'Pause kiosk';

  $('recovery-banner').hidden = !status.recovery;
  if (status.recovery) $('recovery-text').textContent = `The database could not be read: ${status.recovery}`;

  $('f-mode').textContent = String(status.mode || '—').toUpperCase();
  $('f-engine').textContent = status.engine || '—';
  $('f-paused').textContent = status.paused ? `PAUSED · ${formatTime(status.pausedAt)}` : 'RUNNING';
  $('f-password').textContent = status.generatedPassword
    ? 'Generated this run · data/operator-password.txt'
    : 'Configured · environment or password file';

  const mission = status.mission;
  $('f-mission').textContent = mission ? shortId(mission.id) : 'NO MISSION';
  $('f-progress').textContent = mission
    ? `${mission.version} / ${SLOTS}${mission.complete ? ' · COMPLETE' : ''}`
    : `0 / ${SLOTS}`;
  $('mission-meter').value = mission?.version ?? 0;
  $('mission-meter').textContent = `${mission?.version ?? 0} of ${SLOTS}`;

  $('f-session').textContent = status.session
    ? `${shortId(status.session.id)}${status.session.assisted ? ' · ASSISTED' : ''}`
    : 'NONE ACTIVE';

  const analytics = status.analytics || {};
  $('a-started').textContent = analytics.started ?? 0;
  $('a-accepted').textContent = analytics.accepted ?? 0;
  $('a-assisted').textContent = analytics.assisted ?? 0;
  $('a-completed').textContent = analytics.completed ?? 0;
  $('a-abandoned').textContent = analytics.abandoned ?? 0;
  $('a-rejected').textContent = analytics.rejected ?? 0;
  $('a-missions').textContent = analytics.missionsStarted ?? 0;
  $('a-seconds').textContent = formatSeconds(analytics.activeSeconds);
  $('a-seconds').title = `${analytics.activeSeconds ?? 0} seconds`;

  const database = status.database || {};
  $('d-contributions').textContent = database.contributions ?? 0;
  $('d-receipts').textContent = database.receipts ?? 0;
  $('d-archive').textContent = database.archive ?? 0;
  $('d-events').textContent = database.events ?? 0;

  const reconcile = status.reconcile || {};
  $('f-reconcile').textContent = reconcile.ok
    ? `OK · ${reconcile.acceptedEvents} accepted events match ${reconcile.contributions} contributions`
    : `WARN · ${reconcile.acceptedEvents} accepted events vs ${reconcile.contributions} contributions`;
  $('f-reconcile').className = `reconcile ${reconcile.ok ? 'ok' : 'warn'}`;

  updateRestoreControls();
}

function selectedBackup() {
  return backups.find(backup => backup.file === $('backup-select').value) ?? null;
}

function updateRestoreControls() {
  const canRestore = !!lastStatus && (lastStatus.paused || !!lastStatus.recovery);
  const hasSelection = !!$('backup-select').value;
  $('restore').disabled = busy || !canRestore || !hasSelection;
  $('restore-hint').textContent = canRestore
    ? 'The kiosk stays paused after a restore.'
    : 'Pause the kiosk (or enter recovery) to enable restore.';
  const backup = selectedBackup();
  $('backup-detail').textContent = backup
    ? backup.manifest
      ? `Manifest · ${backup.manifest.time ?? 'unknown time'} · sha256 ${backup.manifest.checksum ?? 'missing'}`
      : 'No manifest for this backup.'
    : '';
}

async function loadBackups() {
  const data = await api('operator/backups');
  backups = Array.isArray(data.backups) ? data.backups : [];
  const select = $('backup-select');
  const previous = select.value;
  select.replaceChildren();
  if (!backups.length) {
    select.add(new Option('No backups available', ''));
  } else {
    for (const backup of backups) {
      const label = backup.manifest?.time ? `${backup.file} · ${backup.manifest.time}` : backup.file;
      select.add(new Option(label, backup.file));
    }
    if (backups.some(backup => backup.file === previous)) select.value = previous;
  }
  updateRestoreControls();
}

// ---------- actions ----------

async function run(task) {
  if (busy) return;
  busy = true;
  try {
    await task();
  } catch (error) {
    showError(messageOf(error));
  } finally {
    busy = false;
    updateRestoreControls();
  }
}

$('login-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  busy = true;
  let signedIn = false;
  $('login-error').textContent = '';
  $('login-submit').disabled = true;
  try {
    await api('operator/login', {method: 'POST', body: {password: $('password').value}});
    $('password').value = '';
    signedIn = await refreshStatus({quiet: true});
  } catch (error) {
    $('login-error').textContent = error.status === 401
      ? 'Wrong password. Try again.'
      : error.status === 429
        ? 'Too many attempts. Wait a minute, then retry.'
        : messageOf(error);
    $('password').select();
  } finally {
    busy = false;
    $('login-submit').disabled = false;
    updateRestoreControls();
  }
  if (signedIn) loadBackups().catch(error => showError(messageOf(error)));
});

$('logout').addEventListener('click', () => run(async () => {
  try {
    await api('operator/logout', {method: 'POST', body: {}});
  } finally {
    lastStatus = null;
    backups = [];
    $('backup-select').replaceChildren();
    $('backup-result').textContent = '';
    $('login-error').textContent = '';
    setStatusLine('');
    setAuthorized(false, {focus: true});
  }
}));

$('pause-toggle').addEventListener('click', () => run(async () => {
  const target = lastStatus?.paused ? 'resume' : 'pause';
  const status = await api(`operator/${target}`, {method: 'POST', body: {}});
  renderStatus(status);
  setStatusLine(target === 'pause' ? 'Kiosk paused.' : 'Kiosk resumed.', {sticky: true});
}));

$('backup').addEventListener('click', () => run(async () => {
  const result = await api('operator/backup', {method: 'POST', body: {}});
  const checksum = result.manifest?.checksum ?? 'no checksum';
  $('backup-result').textContent = `Saved ${result.file} · sha256 ${checksum}`;
  setStatusLine('Backup created.', {sticky: true});
  await loadBackups();
}));

$('new-event').addEventListener('click', () => run(async () => {
  if (!confirm('Start a new event? The current mission is archived and the kiosk returns to a fresh mission.')) return;
  await api('operator/new-event', {method: 'POST', body: {confirm: true}});
  $('backup-result').textContent = '';
  setStatusLine('New event started. Previous mission archived.', {sticky: true});
  await refreshStatus({quiet: true});
}));

$('restore').addEventListener('click', () => run(async () => {
  const file = $('backup-select').value;
  if (!file) return;
  if (!confirm(`Restore ${file}? The current database is kept as a .prev file and the kiosk stays paused.`)) return;
  const result = await api('operator/restore', {method: 'POST', body: {file}});
  setStatusLine(`Restored ${result.restored}. Previous database saved as ${result.previous}. Kiosk is paused.`, {sticky: true});
  await loadCsrf(); // /api/state may be back now that recovery has cleared
  await refreshStatus({quiet: true});
  await loadBackups();
}));

$('refresh-backups').addEventListener('click', () => run(async () => {
  await loadBackups();
  setStatusLine('Backup list refreshed.', {sticky: true});
}));

$('backup-select').addEventListener('change', updateRestoreControls);

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && authorized) refreshStatus({quiet: true});
});

// ---------- boot ----------

loadCsrf();
refreshStatus({quiet: true}).then(ok => {
  if (ok) loadBackups().catch(error => showError(messageOf(error)));
});
