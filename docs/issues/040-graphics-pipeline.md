# 040 — Recover the graphics pipeline and shader patches

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

The court and players render with the same color, shadows, reflections and postprocessing.

## Requirements

- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-060 — Reduce motion and distinguish teams](../specs/L2.md#l2-060-reduce-motion-and-distinguish-teams)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/render/graphics/`

**Source evidence**  `o2`, the Three prototype adjustments, `X7`, `Y7`, `d5t` and shader strings after the upstream passes.

**Start at**  `d5t` in `legacy/assets/index-7IR6YfCS.js`, line 4793, UTF-8 byte 894614.

Separate application-specific shader patches, render targets, lighting, mirror and final passes from Three. Recover named uniforms and state changes. Make initialization idempotent across lazy imports. Keep shader text readable and preserve preprocessor directives, precision and draw order.

## Acceptance check

Render a lit test scene from the original and recovered paths at fixed camera and quality. Compare buffers, pass order and image regions with documented GPU tolerance. Toggle mirrors and antialiasing, resize twice, then dispose. Fail on compile errors or duplicate patch registration.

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
- Depends on [006](006-compare-builds.md), [008](008-restore-libraries.md), [009](009-serve-assets.md).
- [Recovery conventions](README.md#recovery-conventions) · [Rendering and device adapters](reference/bundle-inventory.md#rendering-and-device-adapters) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
