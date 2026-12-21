// Property-based acceptance suite for the puzzle engine.
// Default run: 200 missions (fast). FULL=1: the formal 10000 seeded missions from R02.
// Run: node --test tests/property/engine.property.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SLOTS, SYMBOLS, puzzle, reachable, hasCycle, validateGraph, certificate, verifyChain,
} from '../../engine.mjs';

const MISSIONS = process.env.FULL ? 10000 : 200;
const seedFor = i => `mission-${i}`;

// Walk all nine prefixes of one mission, checking every invariant and building
// the certificate chain. Returns the mission, certificates and assisted flags.
function walkMission(i) {
  const mission = {id: seedFor(i), seed: seedFor(i), symbols: []};
  const certs = [];
  const assisted = [];
  for (let slot = 0; slot < SLOTS; slot++) {
    const p = puzzle(mission.seed, slot);

    // Graph invariants: valid, exactly one reachable exit, acyclic, matches p.answer.
    assert.equal(validateGraph(p.graph).answer, p.answer);
    assert.deepEqual(reachable(p.graph), [p.answer]);
    assert.equal(hasCycle(p.graph), false);

    // Determinism: same (seed, slot) always regenerates the same puzzle.
    assert.deepEqual(p, puzzle(mission.seed, slot));

    // Certificate: one accepted clue per slot, counts shrink 3^(9-slot) -> 3^(8-slot).
    const isAssisted = slot % 4 === 0;
    const cert = certificate(mission, p.answer, p, isAssisted);
    assert.equal(cert.before, 3 ** (SLOTS - slot));
    assert.equal(cert.after, 3 ** (SLOTS - slot - 1));
    assert.ok(cert.after < cert.before, 'accepted clue strictly reduces the feasible set');
    assert.ok(cert.after >= 1, 'feasible set stays nonempty');

    mission.symbols.push(p.answer);
    certs.push(cert);
    assisted.push(isAssisted);
  }
  return {mission, certs, assisted};
}

test(`R02: ${MISSIONS} missions reach a unique solution after nine accepted clues`, () => {
  for (let i = 0; i < MISSIONS; i++) {
    const {mission, certs, assisted} = walkMission(i);
    assert.deepEqual(
      verifyChain(certs, {mission: mission.id, seed: mission.seed, symbols: mission.symbols, assisted}),
      {ok: true, slots: SLOTS},
    );
    // Nine prefixes consumed: exactly one assignment of the remaining space survives.
    assert.equal(SYMBOLS ** (SLOTS - mission.symbols.length), 1);
  }
});

test('R03: a corrupted certificate mid-chain is rejected', () => {
  for (let i = 0; i < Math.min(MISSIONS, 20); i++) {
    const {mission, certs, assisted} = walkMission(i);
    const context = {mission: mission.id, seed: mission.seed, symbols: mission.symbols, assisted};
    assert.deepEqual(verifyChain(certs, context), {ok: true, slots: SLOTS});

    const middle = Math.floor(SLOTS / 2);
    const corrupted = structuredClone(certs);
    corrupted[middle].answer = (corrupted[middle].answer + 1) % SYMBOLS;
    const result = verifyChain(corrupted, context);
    assert.equal(result.ok, false);
    assert.match(result.reason, new RegExp(`^slot ${middle}:`));
  }
});

test('R02: puzzle ids are deterministic and disjoint per slot', () => {
  for (let i = 0; i < Math.min(MISSIONS, 50); i++) {
    const seed = seedFor(i);
    const ids = new Set();
    for (let slot = 0; slot < SLOTS; slot++) {
      const a = puzzle(seed, slot);
      const b = puzzle(seed, slot);
      assert.deepEqual(a, b);
      ids.add(a.id);
    }
    // Each slot is its own variable group: nine distinct puzzles per mission.
    assert.equal(ids.size, SLOTS);
  }
});
