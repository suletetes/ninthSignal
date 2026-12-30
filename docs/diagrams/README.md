# Ninth Signal architecture

Follow a signal from the kiosk to the saved mission, then see how an operator can recover it. Select any preview to open the scalable SVG.

## 01 / System context

The player, spectator and operator use the same local server. Solid arrows show requests or outputs. Dashed arrows show spectator polling.

[![Three browser views connect to a Node.js server that manages SQLite, backups and JSON exports.](01-system-context.png)](01-system-context.svg)

## 02 / Contribution request flow

The server checks for an existing receipt before it validates a new answer. A matching retry returns the previous result without adding a second clue.

[![An answer passes through request checks, puzzle evaluation and a SQLite commit. Alternative outcomes include a retry, wrong exit or expired session.](02-request-flow.png)](02-request-flow.svg)

## 03 / Data and trust boundaries

Read each row from left to right. Player and spectator responses omit the mission seed. The operator export contains seeds so the [offline verifier](../../scripts/verify.mjs) can reconstruct the puzzles. Keep that file private.

[![Public views receive filtered snapshots. A signed-in operator can download the full mission record.](03-data-trust.png)](03-data-trust.svg)

## 04 / Operations and recovery

Pause the kiosk before a planned restore. If the database cannot load, recovery mode permits a restore directly. In either case, inspect the restored mission before resuming play.

[![Create a backup, pause play, restore a validated copy and resume. The previous database remains on disk.](04-operations-recovery.png)](04-operations-recovery.svg)

## Regenerate the diagrams

From the repository root, run the [Python generator](../../scripts/draw_svg.py) with CairoSVG and the native Cairo library installed. On Windows the script adds Graphviz's default bin directory to the library search path.

~~~sh
python scripts/draw_svg.py --diagrams-only
~~~

Each SVG has a 1440 × 780 viewBox and a corresponding 4320 × 2340 PNG. The source uses inline vector icons and local font fallbacks. Mint marks the primary path, blue highlights secondary activity, gold identifies access or validation steps, and coral flags failures.

## Social artwork

Omit the flag to regenerate the artwork as well. [Vector original](thumbnail.svg) · [4800 × 2520 PNG](thumbnail.png) · [3600 × 1890 social PNG](thumbnail-social.png)
