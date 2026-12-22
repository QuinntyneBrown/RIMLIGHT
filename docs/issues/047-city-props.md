# 047 — Recover props, city, cloth and vehicle helpers

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

The city scenery, moving fabrics and street props keep their original silhouettes and motion across venues.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/courts/shared/props/`

**Source evidence**  `legacy/assets/props-Eotnw_e4.js`, `legacy/assets/city-D4HNBuEZ.js`, `legacy/assets/cloth-zDJBpKg9.js`, `legacy/assets/vehicles-CNZRXOEu.js`.

Give each exported builder a descriptive name based on its callers. Extract common prop geometry first, then city structures, cloth animation and vehicles. Keep instancing, random placement, material arguments and update registrations faithful. Remove imports of hashed entry aliases.

## Acceptance check

Build one representative object from each module with identical seeds. Compare geometry bounds, materials, transforms and a moving sample before and after a tick. Verify all original named exports have a documented consumer or disposition.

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
- Depends on [046](046-court-lifecycle.md).
- [Recovery conventions](README.md#recovery-conventions) · [File inventory](reference/bundle-inventory.md#file-inventory) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
