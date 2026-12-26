## Methodology

I treated the booth as a single-writer, offline, sequential system and designed backwards from the release gates rather than from a feature list.

1. **Formalize first.** `docs/02_REQUIREMENTS.md` defines 21 testable requirements with acceptance criteria, mapped to tasks and a traceability matrix (`docs/09_TRACEABILITY.csv`). Prior art was reviewed and overclaims removed (`docs/01_RESEARCH.md`).
2. **Make correctness independently checkable.** A pure, versioned engine generates directed acyclic signal networks and validates each one with an independent BFS. Each accepted contribution is a signed-by-hash certificate whose prior/result hashes and counts can be recomputed offline from the mission seed and accepted prefix (`scripts/verify.mjs`).
3. **Make commitment atomic.** The server owns all state in SQLite transactions with WAL and FULL synchronous writes. Unique `(mission, slot)` constraints, per-session idempotency keys, and version checks prevent double counting. Storage corruption fails closed into recovery mode, never a silent reset.
4. **Separate concerns.** Practice and live modes use separate databases; spectator is strictly read-only; operator authentication is local and rate-limited; public responses never include the mission seed.
5. **Verify adversarially.** Unit, property (10,000 missions x 9 prefixes), integration, operator/recovery, and adversarial live-API suites (45 tests total), plus axe-core accessibility checks, WCAG AA contrast, browser play-through, and a 12-hour simulated-load soak with zero errors (p95 1.76 ms on EC2 t4g.micro).
6. **Report honestly.** `docs/11_IMPLEMENTATION_STATUS.md` marks each requirement PASS, PARTIAL, or NOT RUN with its remaining evidence. Human studies, screen-reader review, and JetBrains artifacts are not claimed.
