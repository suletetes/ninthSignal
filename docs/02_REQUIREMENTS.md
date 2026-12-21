# Normative requirements

## R01 — Attract and onboarding (P0)
Requirement: One action starts; goal and inherited state visible on every session; no registration.

Acceptance: Observe 30 first-time users; >=24 start unaided within 10 seconds.

## R02 — Puzzle correctness (P0)
Requirement: Each mission has nine disjoint variable groups; each accepted clue strictly reduces a nonempty feasible set; ninth reaches unique solution.

Acceptance: Exhaustive solver checks each accepted prefix; 10000 seeded missions.

## R03 — Contribution certificate (P0)
Requirement: Record mission, slot, version, clue, before/after counts and canonical state hashes; independently recompute.

Acceptance: Tamper with each field; verifier rejects.

## R04 — Atomic commit (P0)
Requirement: Server validates session, slot, version and idempotency key in one transaction; one accepted contribution per slot.

Acceptance: Concurrent duplicate and stale requests never double count.

## R05 — Failure recovery (P0)
Requirement: Wrong answer, timeout or abandon does not change mission; retry or guided assist; no negative public score.

Acceptance: Test all terminal paths and next session.

## R06 — Finale (P0)
Requirement: Exactly nine accepted contributions unlock unique solution reveal and interactive signal playback; skip available.

Acceptance: Crash before/after ninth commit; finale recoverable, no duplicate credit.

## R07 — Modes (P0)
Requirement: Live event and practice have separate stores; simulated credits never count as real.

Acceptance: Switch modes and inspect exported counts.

## R08 — Offline (P0)
Requirement: All assets bundled; no remote requests; fresh launch works after installation without internet.

Acceptance: Disconnect network and complete nine sessions.

## R09 — Accessibility (P0)
Requirement: Keyboard and pointer parity, visible focus, reduced motion, no color-only cues, untimed mode, mute.

Acceptance: Manual keyboard and screen reader audit; automated contrast checks.

## R10 — Persistence (P0)
Requirement: SQLite transactions, integrity checks, verified backup and restore; corrupt data never silently resets.

Acceptance: Kill process at commit boundaries; restore corrupted copy.

## R11 — Operator controls (P0)
Requirement: Local authenticated operator can pause, resume, export, backup and start new event with confirmation.

Acceptance: Unauthorized calls denied; reset preserves archive.

## R12 — Privacy (P0)
Requirement: Random session IDs only; no names, free text, tracking, cameras or microphones.

Acceptance: Inspect schema, logs, network and exports.

## R13 — Performance (P0)
Requirement: Target 60–90s play, reset p95 <2s, local input p95 <100ms on declared reference machine.

Acceptance: Measure 100 sessions and 12h soak; publish hardware and results.

## R14 — Spectator (P1)
Requirement: Read-only display shows aggregate progress, no answers or private session details.

Acceptance: Disconnect/reconnect; state catches up without writes.

## R15 — Analytics (P0)
Requirement: Count started, completed, assisted, abandoned, accepted, active seconds and mission completions; distinguish practice.

Acceptance: Reconcile event log against database totals.

## R16 — Packaging (P0)
Requirement: Pinned dependencies, license inventory, offline assets, one-command launch after install, documented OS.

Acceptance: Clean machine installation by independent tester.

## R17 — JetBrains (P0)
Requirement: Record genuine IDE/Junie tasks, diffs, human review and test evidence; redact secrets.

Acceptance: Review dated artifacts; no fabricated usage.

## R18 — Submission (P0)
Requirement: Demo reflects real functionality; no unverified novelty, performance or affiliation claims.

Acceptance: Claim-to-evidence checklist and official rules review.

## R19 — Content variety (P1)
Requirement: Additional authored visual skins preserve solver semantics; no unvalidated generator.

Acceptance: Run same invariant suite for every skin.

## R20 — Session isolation (P0)
Requirement: Session expires after configured idle period; no prior player input or focus retained.

Acceptance: Abandon at every screen; next player starts clean.

## R21 — Fun validation (P0)
Requirement: Compare proof-carrying game against plain progress baseline; measure comprehension, enjoyment and perceived contribution.

Acceptance: Counterbalanced study >=30 participants; report raw aggregate counts and limitations.
