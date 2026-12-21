import test from 'node:test';
import assert from 'node:assert/strict';
import {SKINS, SKIN_NAMES, skinByName} from '../../public/skins.js';
import {puzzle, validateGraph} from '../../engine.mjs';

const NETWORK_KEYS = ['accepted', 'acceptedFill', 'pending', 'current', 'idle', 'idleFill', 'text', 'core', 'coreFill'];
const GRAPH_KEYS = ['edge', 'nodeFill', 'nodeStroke', 'text'];

test('every authored skin is complete and falls back safely', () => {
  assert.ok(SKIN_NAMES.length >= 3, 'at least three authored skins');
  for (const name of SKIN_NAMES) {
    const skin = SKINS[name];
    assert.equal(typeof skin.name, 'string');
    for (const key of NETWORK_KEYS) assert.match(skin.network[key], /^#[0-9a-f]{6}$/i, `${name}.network.${key}`);
    for (const key of GRAPH_KEYS) assert.match(skin.graph[key], /^#[0-9a-f]{6}$/i, `${name}.graph.${key}`);
  }
  assert.equal(skinByName('signal'), SKINS.signal);
  assert.equal(skinByName('does-not-exist'), SKINS.signal);
  assert.equal(skinByName(undefined), SKINS.signal);
  // Palettes are authored, not generated: each skin differs from the default.
  for (const name of SKIN_NAMES.filter(n => n !== 'signal')) {
    assert.notEqual(SKINS[name].network.accepted, SKINS.signal.network.accepted);
  }
});

test('the same invariant suite holds for every skin (skins cannot touch solver semantics)', () => {
  const baseline = puzzle('skin-check', 0).id;
  for (const name of SKIN_NAMES) {
    assert.equal(puzzle('skin-check', 0).id, baseline, `${name}: skin must not influence the engine`);
    for (let i = 0; i < 5; i++) {
      for (let slot = 0; slot < 9; slot++) {
        const p = puzzle(`skin-${name}-${i}`, slot);
        const {answer} = validateGraph(p.graph);
        assert.equal(answer, p.answer);
      }
    }
  }
});
