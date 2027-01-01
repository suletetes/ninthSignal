# Genuine JetBrains / Junie workflow — 26 Dec 2026

- **Date:** 26 Dec 2026
- **IDE:** WebStorm (JetBrains), used to open this repository, review the diff, and run the test suite in the IDE terminal
- **AI agent:** JetBrains Junie (used for this task); OpenCode was used earlier in the project outside JetBrains
- **Air:** Not used

## Task given to Junie

> Add a unit test to `tests/unit/engine.test.mjs` that verifies `validateGraph` rejects a graph containing an edge whose destination node is out of range (>= 16). Do not modify `engine.mjs`, `server.mjs`, `public/`, `package.json` or `docs/`. Do not read or reference `admin_accessKeys_quran_islam.csv`, `data/`, `.env`, or any operator export. Run `npm test` and show the diff.

## What Junie changed

Added one test to `tests/unit/engine.test.mjs`:

```js
test('validateGraph rejects an edge with an out-of-range destination', () => {
  const good = puzzle('validate', 0).graph;
  const g = structuredClone(good);
  g.edges.push([g.source, 16]);
  assert.throws(() => validateGraph(g), /edge node out of range/);
});
```

## Human review

Reviewed the diff in WebStorm before accepting. The change is minimal, touches only the requested test file, follows the existing `structuredClone` pattern used in the neighbouring test, and asserts the exact error message raised by `validateGraph`. No secrets, configuration or engine code were modified. Accepted as-is.

## Verification

- Command: `npm test` (run from the WebStorm terminal)
- Result: **46 tests, 46 passed, 0 failed** (was 45 before this addition)
- Commit (created from WebStorm): `22679ee test: verify graph validator rejects out-of-range edge destination`

## Screenshots

- [WebStorm unified diff](2026-12-30-webstorm-diff.png) captured on December 30, 2026 by reopening the versions of the test file immediately before and after commit `22679ee`. The window header was excluded to keep local paths private.
- Original screenshots of the December 26 Junie conversation and terminal run were unavailable.

## Redaction check

No AWS credentials, operator password, `.env`, `data/` contents or seed-bearing exports appear in the diff, test output, or this note. `.idea/` is gitignored so IDE workspace metadata is not published.
