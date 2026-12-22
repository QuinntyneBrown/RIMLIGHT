# 042 — Extract shared scene and material helpers

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

All venues can reuse the same geometry, lighting and material behavior without starting the menu or another renderer.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/render/shared/`

**Source evidence**  Shared exports of `legacy/assets/index-7IR6YfCS.js`, `GYt`, material utilities around `ext`, and `Ga`, `Xa`, `is`, `he` in `legacy/assets/base-D5ljYeQ-.js`.

**Start at**  `Ga` in `legacy/assets/base-D5ljYeQ-.js`, line 51, UTF-8 byte 6992.

Resolve the entry aliases used by court files to named imports. Recover deterministic geometry factories, transforms, batching, material caching, time-sliced jobs and resource ownership. Separate Three imports, game helpers and court-only code. Preserve shared material identities across loads.

## Acceptance check

Import the recovered helpers before constructing an app and verify no DOM mount, frame loop or audio request. Compare a seeded batch’s vertex attributes, bounds and draw groups. Dispose two consumers in both orders without invalidating shared resources.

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
- Depends on [040](040-graphics-pipeline.md).
- [Recovery conventions](README.md#recovery-conventions) · [Shared court module](reference/bundle-inventory.md#shared-court-module) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
