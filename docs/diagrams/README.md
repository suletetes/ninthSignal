# Architecture diagrams

Diagrams as code. Regenerate all SVG panels and the high-quality composite PNG with:

```bash
python scripts/generate_diagrams.py
```

Requires `diagrams` 0.25.1, `graphviz` (`dot`), and `pillow` (Python). SVGs use custom styled nodes in the project's signal-laboratory palette and inline any local image hrefs so they render on any machine or in GitHub.

## Split views

| Diagram | What it shows |
|---|---|
| [1. System Context](01-system-context.svg) | Visitors, operator, spectator, local kiosk machine, persistent state |
| [2. Contribution Request Flow](02-request-flow.svg) | Session → puzzle → atomic transaction → certificate → receipt, plus wrong/stale paths |
| [3. Data & Trust Boundaries](03-data-trust.svg) | Server-only secrets, SQLite tables, public surfaces, offline verifier |
| [4. Operations & Recovery](04-operations-recovery.svg) | Running, paused, backup, fail-closed recovery, restore, new event |

## High-quality image

![Ninth Signal architecture board](ninth-signal-architecture-board.png)

Composite 2×2 board (`ninth-signal-architecture-board.png`, 6968×5574 px) assembled from the native 160-DPI PNG panels of each SVG.

## Edge legend (consistent across all four)

| Color | Meaning |
|---|---|
| `#1F4E5F` | Primary synchronous request path |
| `#7B95A7` | Polling / async / background flow |
| `#0E8F6B` | Authentication / verification / trust boundary |
| `#C0563B` | Failure / recovery path |
