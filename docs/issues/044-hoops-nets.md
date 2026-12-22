# 044 — Recover backboards, hoops and net response

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Both baskets line up with ball contacts and react correctly to a make, miss or slam.

## Requirements

- [L2-019 — Award points and determine the winner](../specs/L2.md#l2-019-award-points-and-determine-the-winner)
- [L2-026 — Finish a drive](../specs/L2.md#l2-026-finish-a-drive)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/courts/shared/hoops/`

**Source evidence**  Hoop and net geometry, `Lo`, `ni` and `pi` in `legacy/assets/base-D5ljYeQ-.js`.

**Start at**  `pi` in `legacy/assets/base-D5ljYeQ-.js`, line 1013, UTF-8 byte 202622.

Extract support, board, rim and net construction and their event responses. Keep left and right transforms, dynamic buffers, timing and resets separate from scoring logic. Name the attachment points consumed by court modules.

## Acceptance check

Compare rim and board coordinates with the simulation for both ends. Feed a rim bounce, swish and dunk, sample net and support motion at fixed times and confirm reset removes residual movement.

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

- Parent epic [039 — Recover the renderer and shared court code](039-court-rendering.md).
- Depends on [042](042-scene-primitives.md).
- [Recovery conventions](README.md#recovery-conventions) · [Shared court module](reference/bundle-inventory.md#shared-court-module) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
