import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENGINE_VERSION, SLOTS, canonical, hash, prng, puzzle, reachable, hasCycle,
  route, validateGraph, stateHash, certificate, verifyCertificate, verifyChain,
} from '../../engine.mjs';

test('PRNG matches the golden vector', () => {
  const rng = prng('ninth-signal', 0);
  const values = Array.from({length: 5}, () => Number(rng().toFixed(12)));
  assert.deepEqual(values, [0.476706253598, 0.791546972003, 0.061862308066, 0.619838796556, 0.904761305079]);
});

test('PRNG is deterministic, bounded and seed-sensitive', () => {
  const a = prng('seed-a');
  const b = prng('seed-a');
  const c = prng('seed-b');
  for (let i = 0; i < 100; i++) {
    const value = a();
    assert.equal(value, b());
    assert.ok(value >= 0 && value < 1);
  }
  assert.notEqual(a(), c());
});

test('canonical serialization ignores object key order but preserves array order', () => {
  assert.equal(canonical({b: 1, a: [2, 3]}), canonical({a: [2, 3], b: 1}));
  assert.notEqual(canonical([1, 2]), canonical([2, 1]));
  assert.equal(hash({x: 1, y: 2}), hash({y: 2, x: 1}));
});

test('puzzle is deterministic per seed and slot', () => {
  assert.deepEqual(puzzle('seed-x', 0), puzzle('seed-x', 0));
  assert.notDeepEqual(puzzle('seed-x', 0), puzzle('seed-y', 0));
  assert.notDeepEqual(puzzle('seed-x', 0), puzzle('seed-x', 1));
});

test('puzzle rejects invalid inputs', () => {
  assert.throws(() => puzzle('', 0));
  assert.throws(() => puzzle('s', -1));
  assert.throws(() => puzzle('s', SLOTS));
  assert.throws(() => puzzle('s', 1.5));
});

test('generated puzzles satisfy every graph invariant', () => {
  for (let i = 0; i < 60; i++) {
    for (let slot = 0; slot < SLOTS; slot++) {
      const p = puzzle(`mission-${i}`, slot);
      const {answer} = validateGraph(p.graph);
      assert.equal(answer, p.answer);
      assert.equal(p.graph.source, 0);
      assert.equal(p.graph.exits.length, 3);
      assert.deepEqual(reachable(p.graph), [p.answer]);
      assert.equal(hasCycle(p.graph), false);
      assert.equal(p.engine, ENGINE_VERSION);
    }
  }
});

test('route follows edges from source to the live exit', () => {
  const p = puzzle('route-seed', 4);
  const path = route(p.graph);
  assert.equal(path[0], p.graph.source);
  assert.equal(path[path.length - 1], p.graph.exits[p.answer]);
  for (let i = 1; i < path.length; i++) {
    assert.ok(p.graph.edges.some(([a, b]) => a === path[i - 1] && b === path[i]));
  }
});

test('reachable and hasCycle on hand-built graphs', () => {
  const base = {source: 0, exits: [3, 11, 15], edges: [[0, 1], [1, 3]]};
  assert.deepEqual(reachable(base), [0]);
  assert.equal(hasCycle(base), false);
  assert.deepEqual(reachable({...base, edges: [[0, 1], [1, 11]]}), [1]);
  assert.deepEqual(reachable({...base, edges: [[0, 1], [1, 3], [1, 11]]}), [0, 1]);
  assert.deepEqual(reachable({...base, edges: []}), []);
  assert.equal(hasCycle({...base, edges: [[0, 1], [1, 2], [2, 0]]}), true);
  assert.equal(hasCycle({...base, edges: [[0, 1], [0, 2], [1, 2]]}), false);
});

test('validateGraph rejects malformed graphs', () => {
  const good = puzzle('validate', 0).graph;
  const rejects = mutation => assert.throws(() => validateGraph(mutation(structuredClone(good))));
  rejects(g => ({...g, source: -1}));
  rejects(g => ({...g, source: g.exits[0]}));
  rejects(g => ({...g, exits: [3, 3, 15]}));
  rejects(g => ({...g, exits: [3, 11]}));
  rejects(g => ({...g, edges: [...g.edges, [g.exits[0], 2]]})); // outgoing from exit
  rejects(g => ({...g, edges: [...g.edges, g.edges[0]]})); // duplicate
  rejects(g => ({...g, edges: [...g.edges, [0, 0]]})); // self loop
  rejects(g => ({...g, edges: [...g.edges, [0, 15]]})); // not a grid link
  rejects(g => ({...g, edges: [[0, 1], [1, 0]]})); // cycle
  // two reachable exits
  const two = structuredClone(good);
  two.edges.push([0, two.exits.find(e => !reachable(two).includes(two.exits.indexOf(e))) ?? two.exits[1]]);
  if (reachable(two).length > 1) assert.throws(() => validateGraph(two));
});

test('validateGraph rejects an edge with an out-of-range destination', () => {
  const good = puzzle('validate', 0).graph;
  const g = structuredClone(good);
  g.edges.push([g.source, 16]);
  assert.throws(() => validateGraph(g), /edge node out of range/);
});

test('certificate carries counts, hashes and verifies independently', () => {
  const mission = {id: 'mission-1', seed: 'seed-1', symbols: []};
  const certs = [];
  for (let slot = 0; slot < SLOTS; slot++) {
    const p = puzzle(mission.seed, slot);
    const cert = certificate(mission, p.answer, p, slot === 2);
    assert.equal(cert.before, 3 ** (SLOTS - slot));
    assert.equal(cert.after, 3 ** (SLOTS - slot - 1));
    assert.equal(cert.prior, stateHash(mission.id, mission.seed, mission.symbols));
    mission.symbols.push(p.answer);
    assert.equal(cert.result, stateHash(mission.id, mission.seed, mission.symbols));
    certs.push(cert);
  }
  const context = {mission: mission.id, seed: mission.seed, symbols: mission.symbols, assisted: certs.map(c => c.assisted)};
  assert.deepEqual(verifyChain(certs, context), {ok: true, slots: 9});
  assert.equal(certs[8].after, 1);
});

test('verifier rejects tampering with every certificate field', () => {
  const mission = {id: 'mission-2', seed: 'seed-2', symbols: []};
  const p = puzzle(mission.seed, 0);
  const cert = certificate(mission, p.answer, p, true);
  mission.symbols.push(p.answer);
  const context = {mission: mission.id, seed: mission.seed, symbols: mission.symbols, assisted: true};
  assert.equal(verifyCertificate(cert, context).ok, true);
  const mutations = {
    schema: c => { c.schema = 2; },
    engine: c => { c.engine = ENGINE_VERSION + 1; },
    mission: c => { c.mission = 'other'; },
    slot: c => { c.slot = 5; },
    version: c => { c.version = 3; },
    puzzle: c => { c.puzzle = hash('fake'); },
    answer: c => { c.answer = (c.answer + 1) % 3; },
    assisted: c => { c.assisted = false; },
    before: c => { c.before = 1; },
    after: c => { c.after = 1; },
    prior: c => { c.prior = hash('fake'); },
    result: c => { c.result = hash('fake'); },
  };
  for (const [field, mutate] of Object.entries(mutations)) {
    const copy = structuredClone(cert);
    mutate(copy);
    const result = verifyCertificate(copy, context);
    assert.equal(result.ok, false, `tampered ${field} must be rejected`);
  }
  // prefix tampering
  assert.equal(verifyCertificate(cert, {...context, symbols: [0, 0]}).ok, false);
  assert.equal(verifyCertificate(null, context).ok, false);
});
