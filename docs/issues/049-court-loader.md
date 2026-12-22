# 049 — Recover lazy venue selection and cancellation

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Selecting a venue opens the requested court and leaving during loading cannot replace the current screen.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/courts/registry.js`, `frontend/src/render/court-loader.js`

**Source evidence**  `aGt`, `rGt`, `cGt`, `mc` and the generated dependency table at the top of the entry.

**Start at**  `cGt` in `legacy/assets/index-7IR6YfCS.js`, line 6834, UTF-8 byte 3246261.

Replace the generated import map with explicit lazy JavaScript modules keyed by stable court IDs. Recover serialized loading, reuse by ID and quality, unloading, CSS dependency and error propagation. Support an injected registry for tests until all ten builders are ready.

## Acceptance check

With controlled import promises request A, A again, a quality change and B. Check reuse only for an equal key, cleanup on rejection, retry and replacement. Verify an unknown ID reports failure and no built screen depends on a compiled asset URL.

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
- Depends on [041](041-adaptive-quality.md), [046](046-court-lifecycle.md).
- [Recovery conventions](README.md#recovery-conventions) · [Match view and venue loading](reference/bundle-inventory.md#match-view-and-venue-loading) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
