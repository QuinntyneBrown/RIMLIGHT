# 041 — Recover frame pacing and automatic quality

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players keep their quality and frame-rate choices and see the frame counter when requested.

## Requirements

- [L2-055 — Configure graphics and gameplay](../specs/L2.md#l2-055-configure-graphics-and-gameplay)
- [L2-060 — Reduce motion and distinguish teams](../specs/L2.md#l2-060-reduce-motion-and-distinguish-teams)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)

## Recovery work

**Proposed location**  `frontend/src/render/quality/`

**Source evidence**  `RQ`, `y5t`, `E5t`, `C5t`, `I5t`, `P5t` and `TYt`.

**Start at**  `C5t` in `legacy/assets/index-7IR6YfCS.js`, line 4944, UTF-8 byte 924613.

Recover display estimation, script and GPU samples, automatic scale, quality and mirror decisions, adaptation holds and `rimlight.picture.v1`. Separate frame selection from quality changes. Restore Show frame rate, including resolution and active quality.

## Acceptance check

Run synthetic good and slow frame traces with and without GPU timing. Match automatic changes, fixed override, 30 and 60 choices, interrupted sampling and cached restart. Compare the visible counter after two seconds and its removal.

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
- Depends on [016](016-profile-storage.md), [040](040-graphics-pipeline.md).
- [Recovery conventions](README.md#recovery-conventions) · [Rendering and device adapters](reference/bundle-inventory.md#rendering-and-device-adapters) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
