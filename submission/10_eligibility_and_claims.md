## Eligibility attestations

- [ ] I, and all teammates, are at least the age of majority where we reside (e.g. 18 in the US).
- [ ] I, and all teammates, are from an eligible jurisdiction.
- [ ] I, and all teammates, are not employees, representatives, or agents of the promotion entities.

## Claim-to-evidence ledger

| Claim in submission | Evidence | Status |
|---|---|---|
| Nine contributions narrow 3^9 to 1 | `npm run test:property:full` (10,000 missions x 9), `engine.mjs` | Verified |
| Certificates independently verifiable | `scripts/verify.mjs`, `npm run test:unit` | Verified |
| Atomic commits under concurrency | `docs/14_ADVERSARIAL_AUDIT.md`, 45 tests pass | Verified |
| Zero errors in 12-hour soak | `docs/11_IMPLEMENTATION_STATUS.md` (EC2 t4g.micro, p95 1.76 ms) | Verified (not reference kiosk hardware) |
| WCAG AA and axe-clean UI | `npm run test:contrast`, `docs/13_A11Y_AUDIT.md` | Verified (no screen-reader walkthrough) |
| Genuine JetBrains/Junie usage | `evidence/` dated artifacts | **MISSING — do not claim** |
| Human fun/comprehension study | `docs/12_STUDY_KIT.md` | **NOT RUN — do not claim** |
| Official rules compliance | `https://cloud9.devpost.com/rules` | Recheck before submitting |
