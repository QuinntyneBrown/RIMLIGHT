# 051 — Recover The Underline

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can load The Underline, home of Third Rail, with the original setting, court cues and house-rule choice.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)

## Recovery work

**Proposed location**  `frontend/src/courts/underline/`

**Source evidence**  `legacy/assets/underline-Dj5XfdmB.js` exports `No` as `build`. Registry ID `underline`.

**Start at**  `No` in `legacy/assets/underline-Dj5XfdmB.js`, line 1, UTF-8 byte 25353.

Recover seed 110, the night palette, overhead structures, transit signs, neighborhood props and animated lights. Reuse the shared street and vehicle builders. Export a readable `build` function and register it under `underline`.

## Acceptance check

Compare the initial stage and a match view, then send a block event and sample the response. Leave and return to verify that the startup court reloads without duplicate scenery. Compare the enabled configuration (`turboRegen = 1.3`) to the unmodified defaults with house rules off.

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

- Parent epic [050 — Recover all ten venue modules](050-venue-modules.md).
- Depends on [021](021-match-configuration.md), [048](048-outdoor-props.md), [049](049-court-loader.md).
- [Recovery conventions](README.md#recovery-conventions) · [File inventory](reference/bundle-inventory.md#file-inventory) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
