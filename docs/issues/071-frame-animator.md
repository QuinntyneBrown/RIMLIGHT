# 071 — Recover per-athlete animation and reset

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

An athlete transitions smoothly between actions, previews and replays without carrying motion into a new game.

## Requirements

- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-028 — Play without the ball and change control](../specs/L2.md#l2-028-play-without-the-ball-and-change-control)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)

## Recovery work

**Proposed location**  `frontend/src/motion/animator.js`

**Source evidence**  `zOt`, `N9` and stateful blending helpers immediately before the model builders.

**Start at**  `zOt` in `legacy/assets/index-7IR6YfCS.js`, line 6038, UTF-8 byte 2487174.

Recover the frame coordinator, action sequence changes, animation state, blending, ball attachment, event output and resets. Split the large class by responsibility. Consume a display snapshot and skeleton interface so the animator is testable without a WebGL context.

## Acceptance check

Feed a saved possession into a fixture rig at two display rates. Compare named joint matrices, ball position and emitted beats at matched sample times. Reset, rewind and replay without duplicated beats or state writes.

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

- Parent epic [061 — Recover movement data and athlete animation](061-athlete-animation.md).
- Depends on [038](038-local-session.md), [070](070-pose-solver.md).
- [Recovery conventions](README.md#recovery-conventions) · [Motion and pose generation](reference/bundle-inventory.md#motion-and-pose-generation) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
