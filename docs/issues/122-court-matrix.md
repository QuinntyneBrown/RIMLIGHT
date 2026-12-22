# 122 — Verify all venues and display recovery

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Every venue can load in the built frontend and survive a resize, quality change, failed load or display interruption.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-058 — Adapt to orientation and input availability](../specs/L2.md#l2-058-adapt-to-orientation-and-input-availability)
- [L2-059 — Keep screens usable from XS through XL](../specs/L2.md#l2-059-keep-screens-usable-from-xs-through-xl) (proposed)
- [L2-060 — Reduce motion and distinguish teams](../specs/L2.md#l2-060-reduce-motion-and-distinguish-teams)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)
- [L2-069 — Measure responsiveness and resource use](../specs/L2.md#l2-069-measure-responsiveness-and-resource-use) (proposed)

## Design

- [Recover and verify JavaScript](../detailed-designs/engineering/recover-source/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)

## Recovery work

**Proposed location**  `frontend/tests/venues/`

**Source evidence**  All ten `build` exports, `cGt`, `iGt`, `C5t` and the court catalog.

Automate a table of court IDs, fixed views, quality and orientation changes, palette options and on/off house rules. Compare frame regions, console errors, draw resources and post-disposal counts. Capture environment and tolerances. Treat proposed breakpoint and performance targets as separately reported observations.

## Acceptance check

Run two venue rotations from a fresh build with the export scripts blocked. Inject one failed import and a WebGL context loss. Confirm all ten venues render the requested lineup, retry succeeds and no orphaned scene or unearned record remains. Report unwarranted visual drift by court.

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

- Parent epic [121 — Verify independent frontend recovery and handoff](121-frontend-verification.md).
- Depends on [052](052-court-deepend.md), [053](053-court-nineclouds.md), [054](054-court-pier.md), [055](055-court-morro.md), [056](056-court-mirage.md), [057](057-court-icebox.md), [058](058-court-lantern.md), [059](059-court-glasshouse.md), [060](060-court-crown.md), [095](095-pause-recovery.md).
- [Recovery conventions](README.md#recovery-conventions) · [Bundle inventory](reference/bundle-inventory.md) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
