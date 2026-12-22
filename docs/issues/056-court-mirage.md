# 056 — Recover Mirage Drive-In

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

Players can load Mirage Drive-In, home of Dust Devils, with the original setting, court cues and house-rule choice.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)

## Recovery work

**Proposed location**  `frontend/src/courts/mirage/`

**Source evidence**  `legacy/assets/mirage-CxDFT4yr.js` exports `Re` as `build`. Registry ID `mirage`.

**Start at**  `Re` in `legacy/assets/mirage-CxDFT4yr.js`, line 343, UTF-8 byte 102114.

Recover the seed 1957 sunset palette, drive-in screen and signs, desert props, score and win sequences and light changes. Keep the screen landmark tied to its authored position. Export a readable `build` function and register it under `mirage`.

## Acceptance check

Compare the skyline, sign placement and screen at the same playback time. Run a score, Lights Out, lights restored and a win. Check that the second visit restarts time-dependent effects. Compare the enabled configuration (`turboDrain = 1.15, voltGain = 1.2`) to the unmodified defaults with house rules off.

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
