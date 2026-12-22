# 054 — Recover Saltwater Pier

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players can load Saltwater Pier, home of High Tide, with the original setting, court cues and house-rule choice.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)

## Recovery work

**Proposed location**  `frontend/src/courts/pier/`

**Source evidence**  `legacy/assets/pier-CfvmwNVu.js` exports `De` as `build`. Registry ID `pier`.

**Start at**  `De` in `legacy/assets/pier-CfvmwNVu.js`, line 250, UTF-8 byte 91857.

Recover seed 7, boardwalk structures, seaside signs, wind uniforms, time-driven scenery and event feedback. Retain the landmark at [0, 5, -36]. Export a readable `build` function and register it under `pier`.

## Acceptance check

Compare the boardwalk at rest and at fixed times after a block, score and win. Check gust decay and light restoration, then dispose while animated effects are active. Compare the enabled configuration (`deepAcc = -0.07`) to the unmodified defaults with house rules off.

## Definition of done

- [ ] 1. L1/L2 requirements added or updated
- [ ] 2. Journeys updated at start — N/A — this repository has no journey catalog.
- [ ] 3. Magic Patterns design confirmed (UI) — N/A — the existing export defines the appearance.
- [ ] 4. HTML mocks match the design (UI) — N/A — compare directly with the running export.
- [ ] 5. Design system updated (UI) — N/A — no visual design change is planned.
- [ ] 6. Detailed design written
- [ ] 7. Acceptance tests written and failing, then passing; `npm test` green
- [ ] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

- Corrected the original acceptance text after tracing the court catalog in entry declaration 869. Sea Breeze changes only deep accuracy. Bounce stays at 1. The 1.15 bounce multiplier belongs to The Deep End.

- Parent epic [050 — Recover all ten venue modules](050-venue-modules.md).
- Depends on [021](021-match-configuration.md), [048](048-outdoor-props.md), [049](049-court-loader.md).
- [Recovery conventions](README.md#recovery-conventions) · [File inventory](reference/bundle-inventory.md#file-inventory) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
