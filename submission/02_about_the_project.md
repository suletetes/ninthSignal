## Inspiration

Most interactive booth installations share a quiet limitation: the experience resets the moment a visitor walks away. Each person solves the same puzzle from the same starting state, and the only thing carried forward is a counter on a screen. The visitor's action has no durable consequence for the stranger who arrives next.

I wanted to explore a different shape for a short, offline, no-account kiosk experience: **a sequence of independent, individually satisfying sessions whose accepted contributions genuinely change the problem space for the next person** — and where the ending proves that the chain of contributions was real, rather than simply displaying a progress bar that reached nine.

The premise is deliberately modest about originality. Asynchronous cooperation between strangers, shared museum artifacts, and participatory installations all have prior art (surveyed in `docs/01_RESEARCH.md`). The specific bet is narrower and testable: making each contribution *verifiable and monotonically narrowing*, so that a player can see exactly how their answer reduced the remaining possibilities, and the finale can reconstruct the full chain from first principles.

## What the project does

Ninth Signal is a single-kiosk puzzle about routing signals through a network. Nine visitors contribute one at a time to a shared mission:

1. A visitor arrives at the attract screen and sees the inherited state: how many signals have been verified, how many possible solutions remain, and which slot is next. One action starts a session — no registration, no account, no personal data.
2. The player sees a 4×4 directed graph with one source (`IN`) and three labelled exits (`A`, `B`, `C`). Following the arrows from `IN` leads to exactly one reachable exit. The puzzle is generated from the mission seed for the current slot, with dead ends and distractor edges that vary difficulty while preserving a single valid answer.
3. Choosing the reachable exit submits a **contribution certificate**. The accepted symbol becomes part of the mission's inherited state and strictly divides the remaining feasible set by three: `3^9 = 19,683` possibilities become `6,561`, then `2,187`, `729`, `243`, `81`, `27`, `9`, `3`, and finally `1`.
4. A wrong answer never changes the mission. The visitor can retry, request a hint highlighting the next edge, or receive a guided route after repeated misses. Assisted contributions are accepted and tagged, never shamed or ranked by speed. An informational timer and idle expiry protect throughput without putting the player under a hard time limit.
5. After the ninth accepted contribution, the finale reveals the unique solution and replays the verified chain of nine signals in order. The mission is then archived atomically and a fresh mission begins for the next visitor.

A read-only spectator display shares aggregate progress without exposing answers or private session details, and a separate operator console provides pause/resume, checksummed backups, verified restore, export, analytics, and independent certificate verification. Practice and live modes use separate databases so simulated credits can never inflate event totals.

## How it was built

The architecture follows one principle: **the server owns all authority; the browser is a thin, accessible view.**

- **Pure engine (`engine.mjs`).** A versioned, deterministic PRNG seeded by canonical SHA-256 hashing derives each slot's hidden symbol and graph from the mission seed. Every generated graph is checked by an independent BFS for exactly one reachable exit, acyclicity, terminal exits, and valid grid adjacency; anything else is rejected. Certificates record the mission, slot, version, puzzle ID, answer, assisted flag, before/after feasible counts, and canonical SHA-256 hashes of the accepted prefix before and after the contribution.
- **Independent verifier (`scripts/verify.mjs`).** Given an operator export containing the seed, the verifier recomputes every puzzle, every state hash, and every count from scratch. It trusts no stored hash. This makes the contribution chain auditable offline after the event — while keeping the seed out of all player and spectator responses.
- **Transactional local service (`server.mjs`).** A zero-dependency Node HTTP service persists state in SQLite (WAL, synchronous FULL). Answers are committed inside `BEGIN IMMEDIATE` transactions with a unique `(mission, slot)` constraint, per-session idempotency receipts, and version checks. Requests are bounded to 16 KB, validated for Host/Origin/CSRF, and answered with stable error codes rather than stack traces. Corrupt or unknown-version state refuses to serve players and enters explicit recovery mode instead of silently resetting.
- **Accessible interface (`public/`).** The kiosk and spectator views use local SVG and system fonts only — no network assets, CDN, or remote requests. Every control is a native button or link with a visible focus ring; the graph has an equivalent textual adjacency list; reduced motion, opt-in sound with persistent mute, non-color symbol labels, and keyboard/pointer parity are built in. Three authored, data-only presentation skins and a plain-progress study condition (`?baseline=1`) are layered on top without touching solver semantics.

## Verification and evidence

Correctness was treated as a testable property, not a hope:

- **45 automated tests** (`npm test`): unit tests with golden PRNG vectors and per-field certificate tamper rejection; a property suite running 10,000 seeded missions × 9 accepted prefixes; API and operator/recovery integration; and a 10-suite adversarial live-API audit covering hostile payloads, injection strings, header smuggling, path traversal, operator brute force, and concurrent bursts. In concurrency tests, 40 simultaneous identical-key submissions and 25 simultaneous distinct-key submissions each committed exactly one contribution.
- **Accessibility:** axe-core reported zero violations across all six rendered surfaces (attract, play, finale, operator login, operator console, spectator); all 10 documented text/background pairs pass WCAG AA; viewport checks at 360, 390, 768, and 1440 px showed no horizontal overflow.
- **Reliability:** a 12-hour paced simulated-load soak on an EC2 t4g.micro instance completed 73,304 requests with zero errors, p95 1.76 ms, and RSS ending at 115.6 MB — no memory leak. This is published as cloud evidence, not as a measurement on the final reference kiosk hardware.

## Challenges and honest limits

The hardest problems were not visual. Generating interesting graphs that are *provably* unambiguous required an independent validator on every puzzle; making retries and concurrent double-clicks safe required transactional uniqueness rather than client-side flags; and making storage corruption fail closed meant designing a recovery flow that preserves the damaged state for inspection instead of erasing it.

Equally important was resisting the temptation to overclaim. Prior art invalidates any "first of its kind" framing, unit tests cannot prove that a puzzle is fun, and the certificate hashes detect corruption rather than a malicious machine administrator. Human onboarding observation, a 30-participant A/B study of the proof-carrying mechanic against a plain progress baseline, a screen-reader walkthrough, and genuine JetBrains/Junie workflow artifacts are **not yet complete**; the study protocol and honest per-requirement status are included in `docs/12_STUDY_KIT.md` and `docs/11_IMPLEMENTATION_STATUS.md` rather than inventing results.

What is already real is a coherent, offline, verifiable kiosk whose nine contributions form an auditable chain — and a project structure where every remaining claim has an explicit path to evidence.
