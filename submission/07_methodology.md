## Methodology Write-up

Category 3 asks for a mini game that works as the main attraction at a live Cloud9 booth: fast to learn, short enough not to stall the queue, and playable by strangers who share the same screen. I designed Ninth Signal backwards from those constraints.

**1. One action to start, one decision to make.** Each session opens on the inherited state and a single CTA — no registration, tutorial wall, or download. The local challenge is a 4×4 directed signal network with one source and three labelled exits, traceable by sight in under a minute. Wrong answers never alter the mission; hints escalate to a guided route, and no player is ranked by speed.

**2. Sequential play with durable, verifiable consequences.** Instead of resetting after each visitor, nine accepted contributions form one shared mission. Each correct exit reduces the feasible solution space by a factor of three: 19,683 → 6,561 → … → 3 → 1. A contribution certificate records canonical SHA-256 state hashes, before/after counts, and an assisted flag, so the ninth contribution unlocks a finale that *replays a proven chain* rather than an arbitrary progress bar. A read-only spectator display lets a crowd follow the collective result without seeing answers or private session details.

**3. Booth-grade reliability.** All state lives in a local Node + SQLite service owned by the server, with WAL/FULL synchronous writes, transactional uniqueness on `(mission, slot)`, idempotency receipts, and version checks so double-clicks and concurrent requests cannot double count. Idle expiry and pause/resume keep the kiosk moving; corrupt data enters explicit recovery mode instead of silently resetting. Practice and live modes use separate databases.

**4. Verification instead of claims.** The tool was validated with 45 automated tests — including 10,000 seeded missions × 9 prefixes, adversarial concurrency and injection tests, axe-core accessibility checks across all six screens, WCAG AA contrast, and a 12-hour simulated-load soak (73,304 requests, zero errors, p95 1.76 ms on EC2). Human onboarding and fun-comparison protocols are prepared in `docs/12_STUDY_KIT.md`, and every remaining unverified claim is logged honestly in `docs/11_IMPLEMENTATION_STATUS.md`.

The result is an original, offline-first signal-routing world that turns the booth queue itself into the game's subject: each stranger's short session leaves a mathematically verifiable trace for the next, and the finale shows what the crowd built together.
