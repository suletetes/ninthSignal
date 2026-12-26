# Implementation status (honest)

Last updated: 21 Dec 2026. Automated evidence only. This project is **not release-ready**: several acceptance criteria require humans, real hardware, or an independent tester, and they have not been run.

## Automated evidence in this repository

| Suite | Command | Result |
|-------|---------|--------|
| Engine unit | `npm run test:unit` | 13 passed (engine + skins) |
| Engine property | `npm run test:property` (200 missions) | 3 passed |
| Engine property, formal size | `npm run test:property:full` (10000 missions x 9 prefixes) | passed (~26s) |
| API integration | `npm run test:integration` | 19 passed (14 API + 5 operator) |
| Adversarial live API | `npm run test:adversarial` | 10 passed (fuzzing, hostile headers, injection, concurrency, path traversal, operator brute force, mixed load); see `docs/14_ADVERSARIAL_AUDIT.md` |
| Contrast gate | `npm run test:contrast` | 10/10 pairs >= WCAG AA |
| Frontend wiring | `npm run check:wiring` | 68 ids referenced, none missing |
| Rendered browser review | in-app Chromium | attract, play, finale, handoff, operator and spectator rendered; a full nine-slot mission played through the real UI; axe-core clean on all six surfaces; 360/390/768/1440 viewport checks; console clean |
| Shortened soak | `SOAK_MS=180000 npm run soak` | 124168 requests, 0 errors, p95 2.49ms, 3652 missions |
| Memory-trend soak | `SOAK_MS=360000 npm run soak` | 173842 requests, 0 errors, p95 3.69ms, 5113 missions; RSS 59.8 → 167.4 MB at 6 min vs 58.1 → 164.6 MB at 3 min (plateau, no linear growth) |
| 12-hour soak | EC2 t4g.micro (ARM64, Amazon Linux 2023, Node 24.24.0), paced 20s/mission, result in S3 | 73304 requests, 0 errors, p95 1.76ms, 19404 accepted = 2156 missions × 9, RSS 60.9 → 115.6 MB (no leak), DB 48 MB. Not the declared reference kiosk machine |
| All automated | `npm test` | 46 passed |

The property suite validates every accepted prefix: graph invariants, exactly one reachable exit, acyclicity, determinism, strict nonempty count reduction (3^(9-k) → 3^(8-k)), certificate chain verification, unique solution after nine, and tamper rejection. Integration suites cover the nine-slot flow, finale/ack/archive, idempotent replays, stale versions, wrong answers, hints and guided assist, expiry, resume, pause/deadline shift, Host/Origin/CSRF, payload limits, seed privacy on public surfaces, mode separation, restart replay, corruption → recovery → restore, backup checksum validation, archive preservation, analytics reconciliation and the operator certificate verifier.

## Requirement-by-requirement status

| Req | Status | What exists | What is still missing |
|-----|--------|-------------|------------------------|
| R01 onboarding | PARTIAL | Single CTA, inherited state always visible, no registration; attract and play screens reviewed in a real browser | 30 first-time-user observation (>=24 start within 10s) |
| R02 puzzle correctness | AUTOMATED PASS | Validated generator, exhaustive prefix checks, 10000-mission run | Independent human review of the math |
| R03 certificate | AUTOMATED PASS | Canonical hashes, tamper rejection per field, offline verifier CLI | — |
| R04 atomic commit | AUTOMATED PASS | Transaction, unique(mission,slot), idempotency receipts, stale rejection; 40 same-key and 25 distinct-key concurrent bursts commit exactly once | — |
| R05 failure recovery | PARTIAL | Wrong answer safe, retry, hints → guided route, quit/expiry, next session clean | Exhaustive manual walk of every terminal path |
| R06 finale | PARTIAL | Nine-accepted reveal, playback/replay/skip, ack archives, restart-safe | Kill-process at commit boundaries |
| R07 modes | AUTOMATED PASS | Separate practice/live databases, mode badges, export counts | Operator switching is restart-based (documented) |
| R08 offline | PARTIAL | Zero dependencies, no remote assets or fonts | Browser-disconnected nine-session run |
| R09 accessibility | PARTIAL | Keyboard/pointer parity, focus styles, text adjacency list, reduced motion, mute, no time pressure, AA contrast gate, axe-core 0 violations on all six surfaces, 48px touch targets, 360-1440px viewport checks, 200% zoom overflow check (see docs/13_A11Y_AUDIT.md) | Real screen-reader walkthrough, forced-colors mode, full-height visual review |
| R10 persistence | PARTIAL | WAL + FULL sync, integrity check, corrupt state → explicit recovery, verified backup/restore keeping previous DB | Kill at commit boundaries, disk-full behavior |
| R11 operator | PARTIAL | Password auth + rate limit, pause/resume with frozen clock, backup/export/restore/new-event, archive preserved | Manual destructive-action review |
| R12 privacy | PARTIAL | Random UUIDs only, seed never on public surfaces (asserted), no free text in schema, browser network log shows 78/78 requests to the local host and zero external | Independent inspection of server logs and exports |
| R13 performance | PARTIAL | Soak harness; 3- and 6-minute local runs plus a full 12-hour run on EC2 (73304 requests, 0 errors, p95 1.76ms, no leak; hardware published in the evidence table); database grows with retained events (no pruning) | Repeat the 12h run on the declared reference kiosk hardware |
| R14 spectator | PARTIAL | Read-only snapshot, no session details, 1s polling; rendered in the browser with no player controls | Reconnect testing in a browser |
| R15 analytics | AUTOMATED PASS | Event log reconciles with contributions; practice distinguished by store | Operator dashboard use in real event |
| R16 packaging | PARTIAL | Zero-dependency ESM, scripts, README, offline assets, checksummed backups; a clean checkout with no node_modules or data passes the full suite | Clean-machine install by an independent tester, license inventory |
| R17 JetBrains | PARTIAL | Dated genuine WebStorm + Junie task on 26 Dec 2026: Junie added one unit test (`tests/unit/engine.test.mjs`), human diff review in WebStorm, commit `22679ee`, `npm test` 46/46; see `evidence/2026-12-26-jetbrains.md` | Attach the dated IDE diff and test screenshots to `evidence/` if saved |
| R18 submission | NOT RUN | README and docs only | Claim-to-evidence checklist, official rules review, demo video |
| R19 content variety | AUTOMATED PASS | Three authored, data-only skins (`?skin=`) that cannot influence the engine; the same invariant suite runs for every skin | Optional further authored skins |
| R20 session isolation | PARTIAL | Expiry, quit, resume, fresh mission after finale; no prior input retained | Abandon-at-every-screen manual pass |
| R21 fun validation | PARTIAL | Runnable baseline condition (`?baseline=1`) and the complete study kit (docs/12_STUDY_KIT.md) | >=30 participant study and aggregate results |

## Deliberately not claimed

- No visual browser review has been performed at 360/390/768/1440 or kiosk size.
- No screen-reader session, no 12-hour soak, no clean-machine install, no human playtest.
- "Infinity/100" remains an ambition, not a measured score. Novelty is a hypothesis (see `docs/01_RESEARCH.md`).

## How to move a PARTIAL to PASS

Each row's "missing" column is the remaining evidence. Manual and human evidence should be recorded in an `evidence/` directory with dates, then the traceability CSV can be updated. Do not mark a gate passed without that evidence.
