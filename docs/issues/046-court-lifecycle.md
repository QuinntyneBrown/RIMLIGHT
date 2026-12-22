# 046 — Restore shared court construction and disposal

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Each court opens with the correct sky, signs and lighting and can be left without carrying effects into another court.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/courts/shared/world.js`

**Source evidence**  Signage, texture management, sky gradients, `Si`, `Pi` and shared exports in `legacy/assets/base-D5ljYeQ-.js`.

**Start at**  `Pi` in `legacy/assets/base-D5ljYeQ-.js`, line 1140, UTF-8 byte 239022.

Recover the builder context, fonts and signage cache, light setup, sky presets, court hooks and cleanup. Document the `build` input and returned lifecycle using JavaScript examples. Define which objects belong to each court and which may be reused.

## Acceptance check

Build two fixture courts in succession. Compare scene children, lights, signage text and per-frame callbacks. Dispose during preparation, then reload and confirm no previous callbacks, lights or stale textures survive.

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
- Depends on [043](043-court-floors.md), [044](044-hoops-nets.md), [045](045-crowd-rendering.md).
- [Recovery conventions](README.md#recovery-conventions) · [Shared court module](reference/bundle-inventory.md#shared-court-module) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
