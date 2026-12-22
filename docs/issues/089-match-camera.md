# 089 — Recover the five cameras and aiming projection

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can cycle cameras, follow a change of possession and aim passes at the same teammate.

## Requirements

- [L2-027 — Target passes and lobs](../specs/L2.md#l2-027-target-passes-and-lobs)
- [L2-051 — Change camera and read action cues](../specs/L2.md#l2-051-change-camera-and-read-action-cues)
- [L2-055 — Configure graphics and gameplay](../specs/L2.md#l2-055-configure-graphics-and-gameplay)
- [L2-060 — Reduce motion and distinguish teams](../specs/L2.md#l2-060-reduce-motion-and-distinguish-teams)

## Design

- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)

## Recovery work

**Proposed location**  `frontend/src/presentation/camera/`

**Source evidence**  `FT`, `wxt`, framing presets, `LYt.sample` and `cursorOnFloor`.

**Start at**  `wxt` in `legacy/assets/index-7IR6YfCS.js`, line 5036, UTF-8 byte 1470344.

Extract focus selection, yaw, lens, framing, distance options, action emphasis and pointer projection into world coordinates. Preserve damped transitions, baseline reversal, reduced shake and rotation of the input vectors. Keep the camera independent of gameplay state writes.

## Acceptance check

Cycle Playmaker, Street, Broadcast, Baseline, Rooftop and back. Compare view matrices and projected pointer locations on a turnover, after resize and at each distance. Verify score, possession and control assignments are unchanged.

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

- Parent epic [088 — Recover the playable match and its presentation](088-live-presentation.md).
- Depends on [038](038-local-session.md), [040](040-graphics-pipeline.md).
- [Recovery conventions](README.md#recovery-conventions) · [Camera and court effects](reference/bundle-inventory.md#camera-and-court-effects) · [Declaration locations](../detailed-designs/bundle-locations.md#follow-the-match-and-replay-highlights).
