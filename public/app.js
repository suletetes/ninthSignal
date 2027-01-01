import {skinByName} from '/skins.js';

const $ = id => document.getElementById(id);
const SYMBOLS = ['△', '○', '□'];
const spectator = location.pathname === '/spectator';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const skin = skinByName(new URLSearchParams(location.search).get('skin'));
// R21 study condition B: identical puzzle and style, but progress is presented as
// independent tokens instead of a narrowing solution space. Presentation only.
const baseline = new URLSearchParams(location.search).get('baseline') === '1';

let state = null;
let session = null;
let busy = false;
let handoffActive = false;
let finaleRendered = false;
let timerHandle = null;
let handoffHandle = null;
let finaleIdleHandle = null;
let sequenceTimers = [];
let lastRenew = 0;
let soundOn = localStorage.getItem('ninth-sound') === 'on';
let audio = null;

async function api(path, body) {
  if (window.ninthWeb) return window.ninthWeb(path, body);
  const options = body === undefined ? {} : {
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'X-CSRF': state?.csrf ?? ''},
    body: JSON.stringify(body),
  };
  const response = await fetch('/api/' + path, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error ?? 'Request failed'), {code: data.code, status: response.status});
  return data;
}

function notice(message, error = false) {
  const feedback = $('feedback');
  if (window.ninthWeb) {
    const anchor = session ? $('choices') : state?.complete ? $('chain') : $('start');
    anchor.after(feedback);
  }
  feedback.textContent = message;
  feedback.hidden = !message;
  feedback.classList.toggle('error', error);
  if (window.ninthWeb && message) feedback.scrollIntoView({block:'nearest'});
}

function tone(frequency = 660, duration = 0.18, type = 'sine') {
  if (!soundOn) return;
  try {
    audio ??= new AudioContext();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.06, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  } catch { /* sound is optional */ }
}

function renderMute() {
  const button = $('mute');
  button.setAttribute('aria-pressed', String(soundOn));
  button.setAttribute('aria-label', soundOn ? 'Sound: on. Mute.' : 'Sound: off. Enable sound.');
  button.textContent = soundOn ? '♪ on' : '♪ off';
}

function guarded(fn) {
  return async (...args) => {
    if (busy) return;
    busy = true;
    try {
      await fn(...args);
    } catch (error) {
      notice(error.message, true);
      if (error.status === 410) {
        session = null;
        stopTimers();
        await refresh().catch(() => {});
      }
    } finally {
      busy = false;
    }
  };
}

// ---------- rendering ----------
function renderNetwork() {
  const version = state.version;
  const points = Array.from({length: 9}, (_, i) => [
    180 + 105 * Math.cos(i * 2 * Math.PI / 9 - Math.PI / 2),
    150 + 105 * Math.sin(i * 2 * Math.PI / 9 - Math.PI / 2),
  ]);
  const parts = points.map(([x, y], i) => {
    const accepted = i < version;
    const current = i === version;
    const symbol = accepted ? SYMBOLS[state.symbols[i]] : String(i + 1).padStart(2, '0');
    return `<line x1="180" y1="150" x2="${x}" y2="${y}" stroke="${accepted ? skin.network.accepted : skin.network.pending}" opacity="${accepted ? 0.65 : 0.5}" stroke-dasharray="${accepted ? 'none' : '3 6'}"/>
      <g class="node"><circle cx="${x}" cy="${y}" r="20" fill="${accepted ? skin.network.acceptedFill : skin.network.idleFill}" stroke="${accepted ? skin.network.accepted : current ? skin.network.current : skin.network.idle}" stroke-width="${current ? 2 : 1}"/>
      <text x="${x}" y="${y + 5}" text-anchor="middle" fill="${accepted ? skin.network.accepted : skin.network.text}" font-size="13" font-family="monospace">${symbol}</text></g>`;
  }).join('');
  $('nodes').innerHTML = `<svg viewBox="0 0 360 300" role="img" aria-label="${version} of nine signals verified">
    <circle cx="180" cy="150" r="105" fill="none" stroke="#293b4b" stroke-dasharray="2 7"/>${parts}
    <circle cx="180" cy="150" r="47" fill="${skin.network.coreFill}" stroke="${skin.network.core}"/>
    <text x="180" y="146" text-anchor="middle" fill="${skin.network.core}" font-size="12" letter-spacing="2">${state.complete ? 'RESTORED' : 'CORE'}</text>
    <text x="180" y="166" text-anchor="middle" fill="#a0b2c3" font-size="11">${version} / 09</text></svg>`;
}

function nodeLabel(graph, node) {
  if (node === 0) return 'IN';
  const exit = graph.exits.indexOf(node);
  return exit >= 0 ? 'ABC'[exit] : String(node + 1);
}

function renderGraph(graph) {
  const position = i => [40 + (i % 4) * 80, 40 + Math.floor(i / 4) * 80];
  const edges = graph.edges.map(([a, b]) => {
    const [x, y] = position(a), [u, v] = position(b);
    const dx = u - x, dy = v - y;
    const length = Math.hypot(dx, dy) || 1;
    return `<line x1="${x + dx / length * 20}" y1="${y + dy / length * 20}" x2="${u - dx / length * 22}" y2="${v - dy / length * 22}" stroke="${skin.graph.edge}" stroke-width="3" marker-end="url(#arrow)"/>`;
  }).join('');
  const nodes = Array.from({length: 16}, (_, i) => {
    const [x, y] = position(i);
    return `<g class="node" id="grid-${i}"><circle cx="${x}" cy="${y}" r="15" fill="${skin.graph.nodeFill}" stroke="${skin.graph.nodeStroke}"/><text x="${x}" y="${y + 5}" text-anchor="middle" fill="${skin.graph.text}" font-size="12">${nodeLabel(graph, i)}</text></g>`;
  }).join('');
  $('graph').innerHTML = `<svg viewBox="0 0 320 320" role="img" aria-label="Directed signal network. Source IN. Exits A, B and C."><defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6" fill="${skin.graph.edge}"/></marker></defs>${edges}${nodes}</svg>`;
  $('edges').textContent = `Directed links: ${graph.edges.map(([a, b]) => `${nodeLabel(graph, a)} to ${nodeLabel(graph, b)}`).join('; ')}. Source IN. Exits ${graph.exits.map((node, i) => `${'ABC'[i]} at node ${node + 1}`).join(', ')}.`;
}

function render() {
  if (!state) return;
  document.body.classList.toggle('spectator', spectator);
  document.body.classList.toggle('complete', state.complete);
  document.body.classList.toggle('playing', !!session);
  document.body.classList.toggle('finale-mode', state.complete && !handoffActive);
  document.body.classList.toggle('handoff', handoffActive);

  $('mode').textContent = state.mode.toUpperCase() + (state.paused ? ' / PAUSED' : '');
  $('mission').textContent = state.id ? state.id.slice(0, 8).toUpperCase() : '—';
  $('count').textContent = `${String(state.version).padStart(2, '0')} / 09`;
  $('possibilities-label').textContent = baseline ? 'TOKENS COLLECTED' : 'POSSIBLE STATES';
  $('possibilities').textContent = baseline ? String(state.version) : (3 ** (9 - state.version)).toLocaleString();
  $('meter').value = state.version;
  $('progress').textContent = state.complete ? 'COLLECTIVE MISSION RESTORED' : `SIGNAL ${String(state.version + 1).padStart(2, '0')} AWAITING CONTRIBUTION`;

  const start = $('start');
  start.hidden = spectator || !!session;
  start.disabled = state.paused;
  start.textContent = state.complete ? 'Mission complete · Begin new mission ↗' : state.activeSession ? 'Resume your signal ↗' : 'Contribute your signal ↗';
  $('standby').hidden = !!session || handoffActive;

  $('play').hidden = !session;
  $('finale').hidden = !(state.complete && !handoffActive);
  $('handoff').hidden = !handoffActive;

  renderNetwork();
  if (state.complete && !handoffActive) renderFinale();
}

// ---------- finale ----------
function clearSequence() {
  sequenceTimers.forEach(clearTimeout);
  sequenceTimers = [];
}

function playSequence() {
  clearSequence();
  const cells = [...$('chain').children];
  cells.forEach(cell => cell.classList.remove('lit'));
  document.querySelectorAll('#nodes .node').forEach(node => node.classList.remove('pulse'));
  if (reducedMotion.matches) {
    cells.forEach(cell => cell.classList.add('lit'));
    return;
  }
  cells.forEach((cell, i) => {
    sequenceTimers.push(setTimeout(() => {
      cell.classList.add('lit');
      document.querySelectorAll('#nodes .node')[i]?.classList.add('pulse');
    }, 350 + i * 380));
  });
}

function resetFinaleIdle() {
  clearTimeout(finaleIdleHandle);
  if (spectator || window.ninthWeb) return;
  finaleIdleHandle = setTimeout(() => ackAndHandoff(), 30_000);
}

function renderFinale() {
  if (finaleRendered) return;
  finaleRendered = true;
  $('chain').innerHTML = state.symbols.map((symbol, i) => `<div class="symbol"><span>${SYMBOLS[symbol]}</span><small>${String(i + 1).padStart(2, '0')}</small></div>`).join('');
  playSequence();
  resetFinaleIdle();
}

async function ackAndHandoff() {
  if (busy || !state?.complete) return;
  busy = true;
  try {
    clearTimeout(finaleIdleHandle);
    state = await api('finale/ack', window.ninthWeb ? {id: state.id} : {});
    session = null;
    finaleRendered = false;
    handoffActive = true;
    notice('');
    render();
    clearTimeout(handoffHandle);
    handoffHandle = setTimeout(async () => {
      handoffActive = false;
      await refresh().catch(() => {});
      $('start').focus();
    }, 8000);
  } catch (error) {
    notice(error.message, true);
  } finally {
    busy = false;
  }
}

// ---------- session ----------
function stopTimers() {
  clearInterval(timerHandle);
  timerHandle = null;
  $('timer').textContent = '';
  $('timer').classList.remove('warn');
}

function startTimers() {
  stopTimers();
  lastRenew = Date.now();
  const tick = () => {
    if (!session) return;
    const remaining = session.expiresAt - Date.now();
    const seconds = Math.max(0, Math.ceil(remaining / 1000));
    $('timer').textContent = remaining <= 15_000
      ? `Session expires in ${seconds}s · interact to continue`
      : `Session expires in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')} · any action renews it`;
    $('timer').classList.toggle('warn', remaining <= 15_000);
    if (remaining <= 0) {
      session = null;
      stopTimers();
      notice('Session expired. Your progress is safe; start again when ready.', true);
      refresh().catch(() => {});
    }
  };
  tick();
  timerHandle = setInterval(tick, 1000);
}

async function renew() {
  if (!session) return;
  const now = Date.now();
  if (now - lastRenew < 30_000) return;
  lastRenew = now;
  try {
    const data = await api('heartbeat', {session: session.session});
    session.expiresAt = data.expiresAt;
  } catch { /* the countdown handles expiry */ }
}

async function refresh() {
  state = await api('state');
  if (window.ninthWeb && session && session.session !== state.activeSession) {
    session = null;
    stopTimers();
  }
  if (!state.complete) finaleRendered = false;
  render();
}

const start = async () => {
  if (state.complete) return ackAndHandoff();
  const data = await api('session', {});
  session = data;
  if (window.ninthWeb) notice('');
  renderGraph(data.graph);
  render();
  startTimers();
  $('choices').firstElementChild?.focus();
};

const answer = async choice => {
  const data = await api('answer', {session: session.session, version: session.version, choice, key: crypto.randomUUID()});
  if (!data.accepted) {
    $('hint').classList.add('recommended');
    tone(220, 0.2, 'square');
    notice('Not connected. Follow the arrows from IN and try again.', true);
    return;
  }
  tone(880, 0.18);
  session = null;
  stopTimers();
  $('hint').classList.remove('recommended');
  state = (await api('state'));
  render();
  notice(baseline
    ? `Verified. Token ${state.version} added to the shared progress.`
    : `Verified. ${data.certificate.before.toLocaleString()} → ${data.certificate.after.toLocaleString()} possibilities remain.`);
  if (state.complete) $('finale-title').focus();
  else $('start').focus();
};

const hint = async () => {
  const data = await api('hint', {session: session.session});
  $('hint').classList.remove('recommended');
  if (data.guided && data.route) notice(`Guided route: ${data.route.map(node => nodeLabel(session.graph, node)).join(' → ')}.`);
  else notice(`Trace the edge from ${nodeLabel(session.graph, data.edge[0])} to ${nodeLabel(session.graph, data.edge[1])}.`);
};

const quit = async () => {
  await api('quit', {session: session.session});
  session = null;
  if (window.ninthWeb) notice('');
  stopTimers();
  await refresh();
  $('start').focus();
};

// ---------- wiring ----------
$('mute').onclick = () => {
  soundOn = !soundOn;
  localStorage.setItem('ninth-sound', soundOn ? 'on' : 'off');
  renderMute();
  if (soundOn) tone(880, 0.12);
};

$('start').onclick = guarded(start);
$('hint').onclick = guarded(hint);
$('quit').onclick = guarded(quit);
$('continue').onclick = () => ackAndHandoff();
$('replay').onclick = () => { resetFinaleIdle(); playSequence(); };
$('skip').onclick = () => {
  clearSequence();
  [...$('chain').children].forEach(cell => cell.classList.add('lit'));
  resetFinaleIdle();
};

$('choices').replaceChildren(...['A', 'B', 'C'].map((label, choice) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = `Exit ${label}`;
  button.setAttribute('aria-label', `Choose exit ${label}`);
  button.onclick = guarded(() => answer(choice));
  return button;
}));

document.addEventListener('pointerdown', renew, true);
document.addEventListener('keydown', renew, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !spectator) refresh().catch(() => {}); });

renderMute();
try {
  await refresh();
} catch {
  notice(window.ninthWeb ? 'Local storage unavailable. Allow site storage and reload.' : 'Connection unavailable. Start the local server and reload.', true);
}
if (spectator) setInterval(() => refresh().catch(() => notice('Connection interrupted.', true)), 1000);
