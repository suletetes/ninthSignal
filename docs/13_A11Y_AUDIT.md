# Accessibility audit (automated portion)

Date: 20 Dec 2026. Method: the running kiosk was opened in the in-app Chromium browser and inspected through its accessibility tree, DOM and computed styles. This is not a substitute for a screen-reader walkthrough.

## axe-core audit

axe-core 4.14.1 was injected into the real rendered pages (served same-origin so CSP still applied) and run against every surface:

| Surface | Violations | Rules passed |
|---|---|---|
| Attract | 0 | 36 |
| Play (session open) | 0 | 37 |
| Finale (nine contributions) | 0 | 36 |
| Operator login | 0 | 38 |
| Operator console (signed in) | 0 | 39 |
| Spectator | 0 | 35 |

Two findings were fixed to reach this state: the finale's `01…09` index labels failed contrast (`#5d7387` on `#0b1823` → now `--muted`), and the finale/handoff screens had no visible level-one heading (their titles are now `h1`, styled to the old size). The `color-contrast` rule reports "incomplete" on gradient backgrounds; the token-pair contrast gate above covers those.

## Viewport checks

Measured inside same-origin iframes (each iframe gets its own media-query viewport):

| Width | Layout | Horizontal overflow |
|---|---|---|
| 360 | single column, intro hidden while playing | none |
| 390 | single column, field guide hidden | none |
| 768 | two columns | none |
| 1440 | two columns, max-width container | none |

Screenshots reviewed at 390px for both attract and play. Full-height screenshots at every width were not possible with the available browser window.

## Passed

- Document language `en`, descriptive title, single `main` landmark, `banner`, `contentinfo`, `complementary` present.
- Heading order: h1 on the intro, h2 for the field guide and each play/finale section; no skipped levels among visible headings.
- Every visible control has an accessible name (0 nameless buttons/links/inputs). Password and backup selects have associated labels.
- SVG diagrams expose `role="img"` with a label ("N of nine signals verified", "Directed signal network…"), and the puzzle graph has a textual adjacency list in a `<details>` element.
- Live regions: feedback is `role="status" aria-live="polite"`; the session timer is `aria-live="off"` so it does not announce every second.
- Keyboard: all interactions are native buttons/inputs; the first exit choice receives focus (visible 3px gold focus ring observed in the rendered screenshot).
- Touch targets: the mute toggle, brand link, footer links and operator logout were raised to 48px after the audit flagged them.
- Contrast: 10/10 documented text pairs pass WCAG AA (see `scripts/contrast.mjs`).
- 200% zoom approximation (`documentElement.style.zoom = 2`): no horizontal overflow beyond 1px rounding at the 800px test viewport.
- Reduced motion: a `prefers-reduced-motion` media query disables all animations/transitions, including the finale sequence (JS lights all cells at once).

## Still requires a human

- Screen-reader walkthrough (NVDA, VoiceOver or TalkBack) of the full nine-slot flow and operator console.
- Real browser zoom at 200% and OS high-contrast/forced-colors mode.
- Full-height visual review at each width (only metrics + 390px screenshots were possible).
- Hearing the optional WebAudio tones (sound is opt-in and default off).
