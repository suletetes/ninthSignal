# Ninth Signal

A local kiosk puzzle: nine strangers contribute, one at a time, to a shared mission. Each player traces a directed signal network and picks the one reachable exit. Every accepted contribution is a verified clue that strictly narrows the remaining solution space (19,683 → … → 1). After the ninth contribution the finale replays the verified chain, the mission is archived, and a fresh one begins for the next visitor.

No accounts, no network access, no personal data. Node 22.13+ (uses the built-in `node:sqlite`), zero dependencies.

## Run

```bash
npm start                 # http://127.0.0.1:4173 (practice database)
MODE=live npm start       # separate live-event database
```

On Windows PowerShell: `$env:MODE='live'; npm start`. Other knobs: `PORT`, `DATA_DIR`, `SESSION_IDLE_MS` (default 120000), `OPERATOR_PASSWORD`.

The operator password comes from `OPERATOR_PASSWORD`, or is generated on first start and saved to `data/operator-password.txt` (printed once to the console). The operator console lives at `/operator`; the read-only spectator display at `/spectator`.

## Kiosk flow

`ATTRACT → PLAY → FEEDBACK → FINALE → HANDOFF → ATTRACT`

- Follow the arrows from `IN`; exactly one exit (`A`/`B`/`C`) is reachable.
- A wrong answer changes nothing and offers a hint; hints escalate to a guided route. Assisted contributions are accepted but tagged in the certificate.
- The session idles out after 120s (warning at 15s); any interaction renews it. Progress already accepted is never lost.
- Keyboard and pointer are equivalent; every control is a real button; the graph has a textual adjacency list; reduced-motion, mute and an informational-only timer are supported.
- Presentation variants (never solver changes): `?skin=signal|lattice|orbital` for authored visual skins (R19) and `?baseline=1` for the plain-progress condition of the R21 study (see `docs/12_STUDY_KIT.md`).

## Operator console (`/operator`)

Password login (rate-limited), live status, analytics and reconciliation. Actions: pause/resume (freezes the session expiry clock), backup (SQLite backup API + checksum manifest), export (full JSON evidence), restore (paused or recovery mode only; checksum, integrity and certificate chain are validated before an atomic swap that keeps the previous database), start new event (explicit confirmation; archives the previous mission), and certificate verification.

**Recovery:** if the database is corrupt or from an unknown engine version, the kiosk refuses to serve players (`503 RECOVERY`) instead of silently resetting. Log in to the operator console and restore a backup, or start a new event (the corrupt body is archived first, never deleted).

## Data and privacy

`data/practice.sqlite` and/or `data/live.sqlite` (WAL, `synchronous=FULL`), plus `data/backups/` and the generated operator password file. The schema stores random mission/session UUIDs, accepted symbols, certificates, receipts, an audit event log and archived missions. No names, free text, tracking, cameras or microphones. The mission seed never appears in any player or spectator response. The operator export *does* contain the seed (it is needed to verify certificates offline) — treat exports as sensitive and never publish them.

## Architecture

| File | Role |
|------|------|
| `engine.mjs` | Pure, versioned engine: canonical hashing, deterministic PRNG, validated puzzle generation, certificates, independent verifier || `server.mjs` | HTTP API, SQLite persistence, sessions, idempotency, operator controls, analytics |
| `public/app.js` | Kiosk + spectator UI |
| `public/operator.js` | Operator console |
| `public/style.css`, `public/operator.css` | Visual system |
| `docs/` | Normative specs, tasks, traceability, status |
| `tests/` | Unit, property and integration suites |
| `scripts/` | Contrast audit, full property run, offline certificate verifier |

API: `GET /api/state`, `/api/spectator`; `POST /api/session`, `/api/answer`, `/api/hint`, `/api/heartbeat`, `/api/quit`, `/api/finale/ack`; operator routes under `/api/operator/`. All mutations require same-origin + CSRF; payloads are capped at 16KB; SQL is parameterized; errors are stable codes without stack traces. Hand-authored, icon-driven SVG architecture diagrams and a high-resolution thumbnail live in `docs/diagrams/` (regenerate with `python scripts/draw_svg.py`).

## Certificates

Each accepted contribution is recorded as `{schema, engine, mission, slot, version, puzzle, answer, assisted, before, after, prior, result}` with canonical SHA-256 state hashes. The verifier recomputes the puzzle from `(seed, slot)` and the hashes from the accepted prefix; it trusts no stored hash. Verify an export fully offline:

```bash
npm run verify:export -- path/to/ninth-signal-export.json
```

Hashes detect corruption and tampering with the chain; they are not authentication against a machine administrator who holds the seed.

## Tests

```bash
npm test                  # unit + property (200 missions) + integration
npm run test:property:full  # the formal R02 size: 10000 missions × 9 prefixes
npm run test:contrast     # WCAG AA contrast gate on the palette
npm run check:wiring      # every element id used by the frontends exists in its HTML
npm run soak              # 2-minute simulated-load soak; SOAK_MS=43200000 for the 12h gate
```

Current automated evidence: engine unit tests (golden PRNG vector, graph invariants, certificate tamper rejection), property suite at 10,000 missions, API integration (full nine-slot flow, idempotency, stale versions, expiry, pause, CSRF/Host/Origin, payload limits, privacy surface, restart), operator integration (corruption → recovery → restore, backup validation, archive preservation, analytics reconciliation, certificate verification) and a contrast audit (all pairs ≥ AA).

**Not verified** (do not claim them): visual review in a real browser at target sizes, screen-reader walkthrough, 12-hour soak, clean-machine install by an independent tester, human fun/usability study, and genuine JetBrains IDE usage evidence. See `docs/11_IMPLEMENTATION_STATUS.md` for the honest per-requirement status.

## Offline

Every asset is served locally; there are no dependencies, fonts or remote requests. After installation the kiosk works with the network disconnected.

## License

No license has been chosen yet; do not publish or redistribute until one is added. Original code and copy only; no third-party game assets.
