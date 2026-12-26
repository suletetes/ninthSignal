## Inspiration

A booth kiosk normally resets after each person: every visitor starts from zero and leaves nothing behind. I wanted to see whether a short, self-contained session could still leave a visible, meaningful trace for strangers who come later — without accounts, tracking, or a network connection.

Prior art already explores asynchronous stranger cooperation and shared museum artifacts (see `docs/01_RESEARCH.md`), so the goal was not to claim a new genre. The specific hypothesis was that **a verifiable, monotonically narrowing chain of nine contributions** makes each individual action feel consequential, and that a collective finale makes the chain legible at the end.

## How it was built

- **Engine (`engine.mjs`)** — a pure, versioned, deterministic puzzle engine. Each of the nine slots has a hidden symbol in {0,1,2} selected by a seeded PRNG. The player sees a 4x4 directed graph with one source and three labelled exits; the graph is generated and validated so exactly one exit is reachable, there are no cycles, and distractor edges vary the difficulty. Every accepted contribution is recorded as a certificate with canonical SHA-256 state hashes, before/after feasible-set counts, and an assisted flag. An independent verifier recomputes the puzzle and hashes from the mission seed and accepted prefix.
- **Server (`server.mjs`)** — a local Node service using built-in `node:sqlite` (WAL, synchronous FULL). It owns all answers, clocks and state. Submissions are atomic transactions with unique `(mission, slot)` constraints and idempotency receipts. Operator controls provide password-authenticated pause/resume, checksummed backups, verified restore, archive-preserving reset, export, and certificate verification.
- **UI (`public/`)** — kiosk and read-only spectator views, plus a separate operator console. SVG signal lattice, textual graph adjacency list for non-visual access, keyboard/pointer parity, reduced-motion and mute controls, finale replay, and a practice/live mode split.
- **Verification** — 45 automated tests: unit, property (10,000 seeded missions x 9 prefixes), API integration, operator/recovery integration, adversarial live-API fuzzing and concurrency; axe-core accessibility audit across all six screens; WCAG AA contrast gate; a 12-hour simulated-load soak on EC2 with zero errors and p95 1.76 ms.

## Challenges

- **Mathematical soundness:** generating a graph with cycles, dead ends and distractors while guaranteeing exactly one reachable exit required an independent BFS validator on every generated puzzle.
- **Atomicity and retries:** duplicate submissions, stale versions and double-clicks must never double count. Transactional uniqueness plus per-session idempotency keys solved this; concurrent bursts of 40 identical-key and 25 distinct-key requests were tested.
- **Failure without blame:** wrong answers, idle expiry and storage corruption must never silently destroy progress or reset the kiosk. Corrupt state enters explicit recovery mode and is restored from a validated backup; previous databases are retained on restore.
- **Honest claims:** the novelty and fun hypotheses are not proven by unit tests. The project ships a runnable A/B baseline (`?baseline=1`) and a study protocol (`docs/12_STUDY_KIT.md`) rather than fabricated results.
