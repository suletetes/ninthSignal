import {createHash} from 'node:crypto';

// Versioned pure puzzle engine. Deterministic: same (seed, slot) => same puzzle forever.
// Any semantic change requires bumping ENGINE_VERSION; stored state with an unknown
// version is rejected rather than silently regenerated.
export const ENGINE_VERSION = 2;
export const SLOTS = 9;
export const SYMBOLS = 3;
export const GRID = 16;

// ---------- canonical serialization + hashing ----------
// Objects hash with sorted keys so a hash never depends on insertion order.
function canonicalize(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonicalize(value[k])}`).join(',')}}`;
  }
  if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('canonical: non-finite number');
  if (value === undefined) throw new Error('canonical: undefined value');
  return JSON.stringify(value);
}
export const canonical = canonicalize;
export const hash = value => createHash('sha256').update(canonicalize(value)).digest('hex');

// ---------- deterministic PRNG (sfc32 seeded from SHA-256) ----------
export function prng(...parts) {
  const digest = createHash('sha256').update(canonicalize(parts)).digest();
  let a = digest.readUInt32LE(0), b = digest.readUInt32LE(4), c = digest.readUInt32LE(8), d = digest.readUInt32LE(12);
  const next = () => {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (a + b | 0) + d | 0;
    d = d + 1 | 0;
    a = b ^ b >>> 9;
    b = c + (c << 3) | 0;
    c = c << 21 | c >>> 11;
    c = c + t | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next(); // warm up
  return next;
}

// ---------- graph helpers ----------
const WIDTH = 4;
const EXIT_NODES = [3, 11, 15]; // fixed exits: top-right, middle-right, bottom-right

export function gridNeighbors(n) {
  const row = Math.floor(n / WIDTH), col = n % WIDTH, out = [];
  if (row > 0) out.push(n - WIDTH);
  if (row < WIDTH - 1) out.push(n + WIDTH);
  if (col > 0) out.push(n - 1);
  if (col < WIDTH - 1) out.push(n + 1);
  return out;
}

export function reachable(g) {
  const seen = new Set([g.source]);
  const queue = [g.source];
  while (queue.length) {
    const node = queue.shift();
    for (const [from, to] of g.edges) if (from === node && !seen.has(to)) { seen.add(to); queue.push(to); }
  }
  return g.exits.flatMap((exit, i) => seen.has(exit) ? [i] : []);
}

export function hasCycle(g) {
  const adjacency = new Map();
  for (const [from, to] of g.edges) {
    if (!adjacency.has(from)) adjacency.set(from, []);
    adjacency.get(from).push(to);
  }
  const color = new Map(); // 1 = in stack, 2 = done
  const visit = node => {
    color.set(node, 1);
    for (const next of adjacency.get(node) ?? []) {
      if (color.get(next) === 1) return true;
      if (!color.get(next) && visit(next)) return true;
    }
    color.set(node, 2);
    return false;
  };
  for (const node of adjacency.keys()) if (!color.get(node) && visit(node)) return true;
  return false;
}

// Shortest route from source to the live exit; used for hints, never exported publicly.
export function route(g) {
  const live = reachable(g)[0];
  if (live === undefined) return [];
  const target = g.exits[live];
  const previous = new Map([[g.source, null]]);
  const queue = [g.source];
  while (queue.length) {
    const node = queue.shift();
    if (node === target) break;
    for (const [from, to] of g.edges) if (from === node && !previous.has(to)) { previous.set(to, node); queue.push(to); }
  }
  if (!previous.has(target)) return [];
  const path = [];
  for (let node = target; node !== null; node = previous.get(node)) path.unshift(node);
  return path;
}

export function validateGraph(g) {
  const bad = reason => { throw new Error(`graph: ${reason}`); };
  if (!g || typeof g !== 'object') bad('not an object');
  if (!Number.isInteger(g.source) || g.source < 0 || g.source >= GRID) bad('invalid source');
  if (!Array.isArray(g.exits) || g.exits.length !== 3) bad('exits must be three nodes');
  if (new Set(g.exits).size !== 3) bad('duplicate exit');
  for (const exit of g.exits) {
    if (!Number.isInteger(exit) || exit < 0 || exit >= GRID) bad('exit out of range');
    if (exit === g.source) bad('source cannot be an exit');
  }
  if (!Array.isArray(g.edges)) bad('edges must be an array');
  const seen = new Set();
  for (const edge of g.edges) {
    if (!Array.isArray(edge) || edge.length !== 2) bad('edge must be a pair');
    const [from, to] = edge;
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 || from >= GRID || to >= GRID) bad('edge node out of range');
    if (from === to) bad('self loop');
    if (!gridNeighbors(from).includes(to)) bad('edge is not a grid link');
    if (g.exits.includes(from)) bad('exits must be terminal');
    const key = `${from},${to}`;
    if (seen.has(key)) bad('duplicate edge');
    seen.add(key);
  }
  if (hasCycle(g)) bad('cycle');
  const live = reachable(g);
  if (live.length !== 1) bad('exactly one exit must be reachable');
  return {answer: live[0]};
}

function shuffle(items, rng) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function randomPath(target, rng) {
  const path = [0];
  const seen = new Set(path);
  while (path[path.length - 1] !== target) {
    const options = shuffle(gridNeighbors(path[path.length - 1])
      .filter(n => !seen.has(n) && (n === target || !EXIT_NODES.includes(n))), rng);
    if (!options.length) { path.pop(); continue; }
    seen.add(options[0]);
    path.push(options[0]);
  }
  return path;
}

function generateGraph(answer, rng) {
  const exits = [...EXIT_NODES];
  const path = randomPath(exits[answer], rng);
  const edges = path.slice(1).map((node, i) => [path[i], node]);
  const present = new Set(edges.map(([a, b]) => `${a},${b}`));
  const candidates = [];
  for (let from = 0; from < GRID; from++) {
    for (const to of gridNeighbors(from)) {
      if (!exits.includes(from) && !present.has(`${from},${to}`)) candidates.push([from, to]);
    }
  }
  shuffle(candidates, rng);
  const desired = 2 + Math.floor(rng() * 3); // 2..4 distractors
  let added = 0;
  for (const edge of candidates) {
    if (added >= desired) break;
    const trial = {source: 0, exits, edges: [...edges, edge]};
    if (hasCycle(trial)) continue;
    const live = reachable(trial);
    if (live.length !== 1 || live[0] !== answer) continue;
    edges.push(edge);
    added++;
  }
  return {source: 0, exits, edges};
}

// ---------- puzzles ----------
export function puzzle(seed, slot) {
  if (typeof seed !== 'string' || !seed) throw new Error('puzzle: seed must be a non-empty string');
  if (!Number.isInteger(slot) || slot < 0 || slot >= SLOTS) throw new Error('puzzle: slot out of range');
  const rng = prng(ENGINE_VERSION, seed, slot);
  const answer = Math.floor(rng() * SYMBOLS);
  const graph = generateGraph(answer, rng);
  validateGraph(graph);
  const id = hash({engine: ENGINE_VERSION, seed: hash(seed), slot, graph});
  return {id, graph, answer, engine: ENGINE_VERSION};
}

// ---------- state hashes and certificates ----------
export function stateHash(mission, seed, symbols) {
  return hash({schema: 1, mission, seed: hash(seed), symbols});
}

export function certificate(mission, choice, p, assisted = false) {
  const slot = mission.symbols.length;
  const beforeSymbols = [...mission.symbols];
  const afterSymbols = [...beforeSymbols, choice];
  return {
    schema: 1,
    engine: ENGINE_VERSION,
    mission: mission.id,
    slot,
    version: slot,
    puzzle: p.id,
    answer: choice,
    assisted: assisted === true,
    before: SYMBOLS ** (SLOTS - slot),
    after: SYMBOLS ** (SLOTS - afterSymbols.length),
    prior: stateHash(mission.id, mission.seed, beforeSymbols),
    result: stateHash(mission.id, mission.seed, afterSymbols),
  };
}

// Independent recomputation from (mission, seed, accepted prefix). Deliberately takes
// the seed and prefix as input instead of trusting anything stored by the server.
export function verifyCertificate(cert, {mission, seed, symbols, assisted} = {}) {
  const reject = reason => ({ok: false, reason});
  try {
    if (!cert || typeof cert !== 'object') return reject('malformed certificate');
    if (cert.schema !== 1) return reject('schema');
    if (cert.engine !== ENGINE_VERSION) return reject('engine version');
    if (!mission || cert.mission !== mission) return reject('mission');
    if (!Number.isInteger(cert.slot) || cert.slot < 0 || cert.slot >= SLOTS) return reject('slot');
    if (cert.version !== cert.slot) return reject('version');
    if (!Array.isArray(symbols) || symbols.length <= cert.slot) return reject('missing accepted prefix');
    if (symbols.some(s => !Number.isInteger(s) || s < 0 || s >= SYMBOLS)) return reject('invalid prefix');
    const p = puzzle(seed, cert.slot);
    if (cert.puzzle !== p.id) return reject('puzzle');
    if (cert.answer !== p.answer || symbols[cert.slot] !== cert.answer) return reject('answer');
    if (cert.before !== SYMBOLS ** (SLOTS - cert.slot) || cert.after !== SYMBOLS ** (SLOTS - cert.slot - 1)) return reject('counts');
    if (cert.prior !== stateHash(mission, seed, symbols.slice(0, cert.slot))) return reject('prior hash');
    if (cert.result !== stateHash(mission, seed, symbols.slice(0, cert.slot + 1))) return reject('result hash');
    if (assisted !== undefined && cert.assisted !== assisted) return reject('assisted flag');
    return {ok: true, slot: cert.slot};
  } catch {
    return reject('verification error');
  }
}

// Verify a whole chain of certificates against a mission seed and accepted symbols.
export function verifyChain(certificates, {mission, seed, symbols, assisted = []} = {}) {
  if (!Array.isArray(certificates) || certificates.length !== symbols.length) return {ok: false, reason: 'chain length'};
  for (let i = 0; i < certificates.length; i++) {
    const result = verifyCertificate(certificates[i], {
      mission, seed, symbols, assisted: assisted[i],
    });
    if (!result.ok) return {ok: false, reason: `slot ${i}: ${result.reason}`};
  }
  return {ok: true, slots: certificates.length};
}
