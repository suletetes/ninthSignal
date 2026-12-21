# R21 study kit (protocol, not results)

Status: **no study has been run.** This kit makes the experiment executable. It contains no participant data and must never be filled with invented numbers.

## Question

Does presenting each contribution as part of a verified, narrowing chain (condition A) improve comprehension, enjoyment and perceived contribution compared with a plain shared-progress baseline (condition B), with the same puzzle and visual style?

## Conditions

| | A: proof-carrying | B: baseline |
|---|---|---|
| URL | `/` (default) | `/?baseline=1` |
| Progress metric | POSSIBLE STATES (19,683 → … → 1) | TOKENS COLLECTED (0 → 9) |
| Accepted feedback | "Verified. N → M possibilities remain." | "Verified. Token N added to the shared progress." |
| Everything else | identical puzzles, finale, styling, server logic | identical |

Only presentation differs. The server, engine and session logic are the same code path.

## Design

- Within-person, counterbalanced: each participant plays both conditions in opposite order (AB or BA, alternating by participant number) to balance order and carryover.
- At least 30 consenting adults. No names, accounts, audio or video; participant numbers only.
- Operator starts a new event between participants (`New event` in the operator console) so everyone begins from a clean mission. Record the mission ID per participant if you want to reproduce a session.
- 30-second washout between conditions.

## Procedure (per participant, ~10 minutes)

1. Read the consent script. Record only the participant number and assigned order (AB/BA).
2. Condition 1: open the URL, read the attract screen, play until the first accepted contribution (cap at 3 minutes).
3. Questionnaire 1 (below).
4. Washout: 30 seconds of a neutral task (e.g., a short paper form).
5. Condition 2 with the other URL.
6. Questionnaire 2 + the preference question.
7. Debrief and thank.

## Measures

| Measure | Scale |
|---|---|
| Comprehension: "How does your contribution help the next player?" | 1 (not at all) – 5 (very clearly) |
| Enjoyment | 1 – 7 |
| Perceived contribution | 1 – 7 |
| Time to first accepted contribution | seconds, stopwatch |
| Preference | A / B / no preference |

## Consent script (short form)

> This is a study of a puzzle kiosk and takes about ten minutes. No names, accounts, audio or video are recorded; only anonymous ratings and timing. You may stop at any time and your ratings will be discarded. By continuing you agree to take part.

## Aggregate reporting template (fill only with real data)

| Measure | A mean (n) | B mean (n) | Within-person diff | Notes |
|---|---|---|---|---|
| Comprehension | | | | |
| Enjoyment | | | | |
| Perceived contribution | | | | |
| Time to first contribution | | | | |
| Preference A / B / none | | | | |

Report raw counts, means or medians with spread, order effects (AB vs BA), carryover observations, and limitations.

## Limitations to state up front

- Convenience sample, small n.
- Within-person carryover: the second condition is easier because the puzzle was already learned.
- Kiosk novelty and single-site testing.
- Subjective scales only; no behavioral retention data.

## Rules

- Never fabricate participants, quotes or numbers.
- Aggregate only; no free text that could identify a person.
- Store completed protocols and aggregates under `evidence/` with dates.
