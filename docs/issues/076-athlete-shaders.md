# 076 — Recover skin, fabric and marking shaders

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Athlete shading and surface details remain consistent across menus, court lighting and quality settings.

## Requirements

- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/athletes/materials/`

**Source evidence**  Vertex and fragment sources including `jBt`, `eUt` and `aUt`, material setup and atlas helpers.

**Start at**  `jBt` in `legacy/assets/index-7IR6YfCS.js`, line 6138, UTF-8 byte 2903339.

Separate shader source, patch points, textures, uniform creation and per-frame updates. Map packed vertex channels to their meaning. Preserve color-space decisions, depth and shadow paths and the use of shared resources.

## Acceptance check

Compile every recovered material variant under the selected Three version. Compare a fixed body and fabric sample in two lighting conditions. Check that updating one athlete’s palette does not recolor another.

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
- Depends on [073](073-body-rig.md).
- [Recovery conventions](README.md#recovery-conventions) · [Athlete models](reference/bundle-inventory.md#athlete-models) · [Declaration locations](../detailed-designs/bundle-locations.md#create-and-manage-a-custom-athlete).
