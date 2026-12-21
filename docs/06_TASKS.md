# Execution backlog

Status per requirement lives in docs/11_IMPLEMENTATION_STATUS.md. Checkboxes below stay unchecked until their acceptance evidence (often human or hardware) exists.

All tasks pending. Suggested sequence: G0 day 1; G1 days 2–4; G2 days 5–9; G3 days 10–13; G4 days 14–17; G5 days 18–20; remaining time buffer. Estimates not commitments.

- [ ] T01 (P0) Attract and onboarding. Implement R01; add automated/manual acceptance evidence: Observe 30 first-time users; >=24 start unaided within 10 seconds. Owner: UX/QA.
- [ ] T02 (P0) Puzzle correctness. Implement R02; add automated/manual acceptance evidence: Exhaustive solver checks each accepted prefix; 10000 seeded missions. Owner: Engineering/QA.
- [ ] T03 (P0) Contribution certificate. Implement R03; add automated/manual acceptance evidence: Tamper with each field; verifier rejects. Owner: Engineering/QA.
- [ ] T04 (P0) Atomic commit. Implement R04; add automated/manual acceptance evidence: Concurrent duplicate and stale requests never double count. Owner: Engineering/QA.
- [ ] T05 (P0) Failure recovery. Implement R05; add automated/manual acceptance evidence: Test all terminal paths and next session. Owner: Engineering/QA.
- [ ] T06 (P0) Finale. Implement R06; add automated/manual acceptance evidence: Crash before/after ninth commit; finale recoverable, no duplicate credit. Owner: Engineering/QA.
- [ ] T07 (P0) Modes. Implement R07; add automated/manual acceptance evidence: Switch modes and inspect exported counts. Owner: Engineering/QA.
- [ ] T08 (P0) Offline. Implement R08; add automated/manual acceptance evidence: Disconnect network and complete nine sessions. Owner: Engineering/QA.
- [ ] T09 (P0) Accessibility. Implement R09; add automated/manual acceptance evidence: Manual keyboard and screen reader audit; automated contrast checks. Owner: UX/QA.
- [ ] T10 (P0) Persistence. Implement R10; add automated/manual acceptance evidence: Kill process at commit boundaries; restore corrupted copy. Owner: Engineering/QA.
- [ ] T11 (P0) Operator controls. Implement R11; add automated/manual acceptance evidence: Unauthorized calls denied; reset preserves archive. Owner: Engineering/QA.
- [ ] T12 (P0) Privacy. Implement R12; add automated/manual acceptance evidence: Inspect schema, logs, network and exports. Owner: Engineering/QA.
- [ ] T13 (P0) Performance. Implement R13; add automated/manual acceptance evidence: Measure 100 sessions and 12h soak; publish hardware and results. Owner: Engineering/QA.
- [ ] T14 (P1) Spectator. Implement R14; add automated/manual acceptance evidence: Disconnect/reconnect; state catches up without writes. Owner: Engineering/QA.
- [ ] T15 (P0) Analytics. Implement R15; add automated/manual acceptance evidence: Reconcile event log against database totals. Owner: Engineering/QA.
- [ ] T16 (P0) Packaging. Implement R16; add automated/manual acceptance evidence: Clean machine installation by independent tester. Owner: Engineering/QA.
- [ ] T17 (P0) JetBrains. Implement R17; add automated/manual acceptance evidence: Review dated artifacts; no fabricated usage. Owner: Engineering/QA.
- [ ] T18 (P0) Submission. Implement R18; add automated/manual acceptance evidence: Claim-to-evidence checklist and official rules review. Owner: Engineering/QA.
- [ ] T19 (P1) Content variety. Implement R19; add automated/manual acceptance evidence: Run same invariant suite for every skin. Owner: Engineering/QA.
- [ ] T20 (P0) Session isolation. Implement R20; add automated/manual acceptance evidence: Abandon at every screen; next player starts clean. Owner: Engineering/QA.
- [ ] T21 (P0) Fun validation. Implement R21; add automated/manual acceptance evidence: Counterbalanced study >=30 participants; report raw aggregate counts and limitations. Owner: UX/QA.

## Dependencies and agent lanes
T02 → T03 → T04 → T06; T04 → T05,T10,T15,T20; T01,T02 → T09; T08,T10 → T16; T14,T19 only after P0 vertical slice. T17 starts day 1; T18 last. T21 requires T01,T02,T06,T09. Parallel lanes: engine, kiosk UI, persistence/API, QA, research/submission. Each works on separate branch; contracts merged first; no simultaneous edits to shared schema. Reviewer independent of author. PR requires requirement IDs, tests, screenshots where relevant, migration notes, rollback plan. No agent marks own gate passed without evidence.
