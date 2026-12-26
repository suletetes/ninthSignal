# Architecture diagrams & artwork

Hand-authored SVG diagrams with custom vector icons in the signal-laboratory palette — no generic boxes, no external assets, no font-glyph dependencies (symbols △ ○ □ are drawn as vector paths).

Regenerate every SVG and high-DPI PNG:

```bash
python scripts/draw_svg.py
```

Requires `diagrams`-free pure Python + `cairosvg` + `pillow`. On Windows, Graphviz's `bin` directory is added to `PATH` automatically so `cairo-2.dll` resolves.

## Split views

| Diagram | What it shows |
|---|---|
| [1. System Context](01-system-context.svg) | Visitors, operator, spectator, local kiosk machine, persistent state |
| [2. Contribution Request Flow](02-request-flow.svg) | Session → pure engine → `BEGIN IMMEDIATE` → certificate → receipt, plus wrong/stale paths |
| [3. Data & Trust Boundaries](03-data-trust.svg) | Server-only secrets, SQLite tables, public surfaces, offline verifier |
| [4. Operations & Recovery](04-operations-recovery.svg) | Running, paused, backup, fail-closed recovery, restore, new event |

## Thumbnail / social card

- [thumbnail.svg](thumbnail.svg) — original vector artwork: nine-node signal lattice, CORE 07/09, 4×4 routing network, typography
- [thumbnail.png](thumbnail.png) — **4800 × 2520 px** (4× scale) for Devpost / README
- [thumbnail-social.png](thumbnail-social.png) — **3600 × 1890 px** (3× scale)

All split-view PNGs are **4320 × 2340 px** (3× scale); the SVGs are resolution-independent.

![Ninth Signal thumbnail](thumbnail.png)

## Edge legend (consistent across all four)

| Color | Meaning |
|---|---|
| `#65EFD2` | Primary synchronous request path |
| `#55D9F4` | Polling / async / background flow |
| `#F4C77B` | Authentication / verification / trust boundary |
| `#FF9C9C` | Failure / recovery path |
