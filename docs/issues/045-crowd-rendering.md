# 045 — Recover spectators and crowd reactions

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Spectators occupy the same places and react to play at each quality level.

## Requirements

- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)
- [L2-060 — Reduce motion and distinguish teams](../specs/L2.md#l2-060-reduce-motion-and-distinguish-teams)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/courts/shared/crowd/`

**Source evidence**  `Rt`, `ms`, `Ms` and `$s` in `legacy/assets/base-D5ljYeQ-.js`.

**Start at**  `$s` in `legacy/assets/base-D5ljYeQ-.js`, line 415, UTF-8 byte 109659.

Recover seeded spectator layouts, mesh variations, pose and color attributes, crowd shaders, detail selection and timed reactions. Separate static placement from per-frame updates and keep reactions independent of simulation randomness.

## Acceptance check

For a fixed layout compare counts, sampled transforms, colors and visible groups at two quality levels. Feed dunk and win events and compare reaction timing. Unload and rebuild without accumulating instances or handlers.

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
