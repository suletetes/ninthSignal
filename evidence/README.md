# Evidence ledger

Nothing is claimed until a dated artifact exists here. Add files with the date and what they prove, then update `docs/09_TRACEABILITY.csv` only when the acceptance criterion itself is met.

## Required before submission

| Gate | Artifact | Status |
|------|----------|--------|
| R17 JetBrains usage | [Workflow notes](2026-12-26-jetbrains.md), [WebStorm comparison](2026-12-30-webstorm-diff.png), [AI showcase](../AI_SHOWCASE.md) | PARTIAL — original Junie and terminal screenshots unavailable |
| CI logs | Lint/typecheck/test/build output with dates | MISSING (local runs exist, no CI configured) |
| Test reports | `npm test`, FULL property run, soak summaries | PARTIAL: see `docs/11_IMPLEMENTATION_STATUS.md` |
| Visual review | Screenshots at 360/390/768/1440 and kiosk size | PARTIAL: desktop-width rendered review only |
| Screen reader | Dated walkthrough notes | MISSING |
| R21 study | Protocol (ready) + aggregate results | PROTOCOL READY (`docs/12_STUDY_KIT.md`), NO RESULTS |
| License inventory | Dependency and asset licenses | MISSING (no license chosen yet) |
| Claims ledger | Every public claim → evidence link | MISSING |
| Demo video | Real footage per `docs/08_SUBMISSION.md` | MISSING |

## Rules

- Never fabricate artifacts, dates or results.
- Redact secrets (operator password, seed-bearing exports).
- Participant data is aggregate-only; no names or free text.
- Operator exports contain the mission seed: keep them private.
