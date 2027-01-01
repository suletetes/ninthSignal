# The arrow that points off the board

**How I used JetBrains Junie and WebStorm to test a boundary in Ninth Signal**

[Play Ninth Signal](https://ninth-signal.pages.dev/) · [Inspect the commit](https://github.com/suletetes/ninthSignal/commit/22679ee810629a4082551b9ec537d3e64ce09b3c) · [Read the development notes](evidence/2026-12-26-jetbrains.md)

In Ninth Signal, nine strangers solve one puzzle by taking turns at a shared screen. Each visitor follows arrows across a four-by-four grid and chooses the one reachable exit. A correct choice narrows the group's possibilities. By the ninth turn, just one solution remains.

Every arrow needs to land somewhere on that grid. The engine numbers its 16 cells from **0 through 15**. What happens if an arrow points to cell **16**?

The [graph validator](engine.mjs#L104-L119) already rejected that input. I wanted a test that would catch a future edit that accidentally let it through.

## The task I gave Junie

On December 26, 2026, I opened the project in WebStorm and gave JetBrains Junie a tightly scoped assignment. Here is the brief in my own words.

> Add one unit test for an edge whose destination falls outside the grid. Keep the change in the engine test file. Leave the application code, configuration and private data alone. Run the suite and show me the diff.

The number 16 was deliberate. Imagine changing the upper-bound check from `to >= GRID` to `to > GRID`. Both checks reject a destination of 100. Only the correct one rejects 16. That first invalid value is where the two versions disagree.

## The change I reviewed in WebStorm

![WebStorm's unified diff highlights the new boundary test on lines 99–105.](evidence/2026-12-30-webstorm-diff.png)

*WebStorm comparison captured on December 30, 2026, using the test file from commit `22679ee` and its parent. The green block shows the addition. The original Junie session took place on December 26.*

Junie added this case to [the engine test suite](tests/unit/engine.test.mjs#L99-L104).

```js
test('validateGraph rejects an edge with an out-of-range destination', () => {
  const good = puzzle('validate', 0).graph;
  const g = structuredClone(good);
  g.edges.push([g.source, 16]);
  assert.throws(() => validateGraph(g), /edge node out of range/);
});
```

I checked three things in the diff before accepting it.

1. **The starting graph was valid.** Junie used the project's own puzzle generator with a fixed seed and slot. That made the example repeatable.
2. **The test changed one thing.** It cloned the graph, kept a valid source and added one edge with an invalid destination. The original graph stayed intact.
3. **The failure had to be the right one.** The assertion checks the validator's error message. An unrelated exception would fail the test, which makes a future regression easier to diagnose.

I accepted the test unchanged. The [commit](https://github.com/suletetes/ninthSignal/commit/22679ee810629a4082551b9ec537d3e64ce09b3c) also includes a housekeeping change that excludes WebStorm's local `.idea/` directory from Git. The puzzle engine itself stayed unchanged.

## What changed for the project

I ran `npm test` in WebStorm's integrated terminal. The suite grew from **45 to 46 tests**, and all 46 passed. The new case gives the team a concrete example of what an invalid destination looks like whenever we revisit graph generation or validation.

One trade-off surfaced during review. Checking the error text makes the test specific, but a future wording change could break it even if the validator still works. If the project introduces stable validation error codes, I would use one here.

The part of this workflow I would repeat is deciding **what would make the test fail** before asking an agent to write it. That gave me a precise way to judge Junie's work when I opened the diff in WebStorm.

## Tool disclosure

I used OpenCode for earlier implementation work outside JetBrains. Junie's contribution documented here was the focused regression test. I used WebStorm to review the change, run the suite and commit it. I did not use JetBrains Air.
