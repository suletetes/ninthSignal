## Additional info — answers

### Upload a File
Attach a zip of the offline kiosk release: `server.mjs`, `engine.mjs`, `public/`, `README.md`, `LICENSE`, `docs/`, `submission/`. Under 35 MB. Exclude `data/`, `.env`, `admin_accessKeys_quran_islam.csv`, and any seed-bearing operator export.

### Submitter Type
`[FILL: Individual / Student / Team]`

### Organization Name
`N/A`

### Country of Residence
`[FILL: your country — appears in project gallery]`

### Canada province
`N/A`

### Which category are you submitting for?
`Category 3 (Event Mini Game)` — "Use a JetBrains tool (Rider recommended) to build a mini game playable at a Cloud9 booth or event." Source: official rules at `https://cloud9.devpost.com/rules` (verified 26 Dec 2026).

### Is your project new, or did it exist before November 17, 2026?
`[FILL: New — OR — Existed before 17 Nov 2026]`

### If it existed before, explain what already existed and what changed during the submission period.
`[FILL only if "existed before"; otherwise write "N/A — new project"]`

### Public code repository URL
`[FILL: https://github.com/suletetes/ninthSignal — currently PRIVATE; must be made public with a LICENSE file visible in the About section]`

### Working demo / test build URL
`[FILL: link to a judge-accessible build or hosted demo]`

### Testing instructions / credentials
Run `npm start` on Node 22.13+ and open `http://127.0.0.1:4173`. No account, internet connection, or credentials are required for the kiosk itself. Complete nine contributions to see the finale. `/spectator` is a read-only display. `/operator` requires a local password printed on first launch and saved to `data/operator-password.txt` (or set `OPERATOR_PASSWORD`); judges do not need it to test the game. Set `MODE=live` for the separate live-event database.

### Main technology requirement / JetBrains tools
`[FILL — only after genuine WebStorm/Junie usage exists; see 06_jetbrains_requirement.md]`

Honest current status: no JetBrains IDE, Junie, or Air was used in the development recorded in this repository. Do not claim otherwise.

### Which JetBrains tools did you use?
`WebStorm`, `Junie` (26 Dec 2026; evidence in `evidence/2026-12-26-jetbrains.md`)

### Did you utilize JetBrains Junie?
`Yes` — one genuine dated task adding a unit test, diff reviewed in WebStorm, committed as `22679ee`, `npm test` 46/46 passed.

### Did you use JetBrains IDEs with Air?
`No`

### Methodology Write-up
See `submission/07_methodology.md`:

> I treated the booth as a single-writer, offline, sequential system and designed backwards from the release gates rather than from a feature list. Requirements were formalized first (21 testable requirements with acceptance criteria and a traceability matrix). A pure, versioned engine generates validated signal networks and records hash-based contribution certificates recomputable offline; the server commits them atomically in SQLite with idempotency and uniqueness guarantees. The browser is a thin, accessible view with no client authority. Verification includes 45 automated tests (unit, 10,000-mission property suite, integration, adversarial live-API), axe-core and WCAG AA checks, and a 12-hour simulated-load soak with zero errors (p95 1.76 ms on EC2). Remaining human and hardware gates are reported honestly in `docs/11_IMPLEMENTATION_STATUS.md` rather than claimed.

### Bonus prize?
`[FILL: No — OR — Yes, if you produce a genuine AI showcase write-up]`

### Bonus Prize URL
`[FILL: N/A if No; otherwise a direct URL to a real write-up in your public repository]`

### Which AI tools have you leveraged?
`[FILL: your honest list — includes the general-purpose AI coding assistant used across this repo; add JetBrains Junie or Air only if genuinely used]`

### How much did this hackathon help you develop new skills or knowledge?
`[FILL: your own reflection — e.g., verifiable puzzle generation, transactional state under concurrency, offline-first accessibility, adversarial API testing, honest evidence tracking]`

### How likely are you to use JetBrains tools again?
`[FILL: your honest answer with a short reason]`
