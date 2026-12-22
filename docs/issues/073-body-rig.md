# 073 — Recover body dimensions, skeleton and mesh tools

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

Athlete proportions and joint locations match the saved definition wherever the player appears.

## Requirements

- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)

## Design

- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/athletes/rig/`

**Source evidence**  `YOt`, `cNt`, `GX` and the dimensions, bind matrices and vertex helpers preceding `GNt`.

**Start at**  `YOt` in `legacy/assets/index-7IR6YfCS.js`, line 6086, UTF-8 byte 2564770.

Recover anthropometric calculations, skeleton hierarchy, joint naming, handedness, mesh assembly and skin weights. Document units, winding and attribute packing. Expose geometry and skeleton factories independently of animation and application startup.

## Acceptance check

Build short, tall and default rigs. Compare named joints, vertex counts, normals, index bounds, skinning weights and bind transforms to the reference. Check mirrored hands and finite results at each supported body limit.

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

- Parent epic [072 — Recover athlete models and portraits](072-athlete-models.md).
- Depends on [012](012-athlete-validation.md), [042](042-scene-primitives.md).
- [Recovery conventions](README.md#recovery-conventions) · [Athlete models](reference/bundle-inventory.md#athlete-models) · [Declaration locations](../detailed-designs/bundle-locations.md#create-and-manage-a-custom-athlete).
