# 043 — Recover playable surfaces and court markings

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

The same lines, textures, material wear and reflections identify each surface from the playing camera.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/courts/shared/floor/`

**Source evidence**  `As`, `Ws`, `Ds` and surface presets in `legacy/assets/base-D5ljYeQ-.js`.

**Start at**  `Ds` in `legacy/assets/base-D5ljYeQ-.js`, line 751, UTF-8 byte 157213.

Separate surface presets, procedural marks, masks and shader construction. Preserve geometry units, UVs, paint ordering, boundaries and quality switches. Keep the rendered arc aligned with the simulation dimensions.

## Acceptance check

Render asphalt and a contrasting reflective surface from fixed overhead and playing views. Compare arc, boundary and paint positions, shader parameters and resource release after a quality toggle.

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
