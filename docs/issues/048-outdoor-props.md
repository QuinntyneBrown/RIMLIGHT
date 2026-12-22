# 048 — Recover light, terrain, plant and steel helpers

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Outdoor scenes retain their terrain, vegetation, light effects and structural details.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/courts/shared/environment/`

**Source evidence**  `legacy/assets/lights-dmQwmrgv.js`, `legacy/assets/land-DFKkdzxu.js`, `legacy/assets/nature-DVyfx9Is.js`, `legacy/assets/plants-OTeZlhgI.js`, `legacy/assets/steel-C1GDtheb.js`.

Recover the five helper modules with meaningful exports. Preserve procedural variations, quality branches, light attachment, wind or time inputs and bounding volumes. Reuse the general prop helpers where the import graph requires them.

## Acceptance check

Use repeatable fixtures for all five modules. Compare bounds, sampled vertices or instance attributes, colors and a time-varying frame at two quality levels. Verify imports and disposal without loading a complete venue.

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
- Depends on [047](047-city-props.md).
- [Recovery conventions](README.md#recovery-conventions) · [File inventory](reference/bundle-inventory.md#file-inventory) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
