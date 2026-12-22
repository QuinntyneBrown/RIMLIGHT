# 038 — Rebuild the fixed-step local match session

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

Players can finish a reproducible local match, pause and resume without time jumps or duplicate events.

## Requirements

- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-019 — Award points and determine the winner](../specs/L2.md#l2-019-award-points-and-determine-the-winner)
- [L2-021 — Enforce possession time](../specs/L2.md#l2-021-enforce-possession-time)
- [L2-022 — Pause, resume or abandon local play](../specs/L2.md#l2-022-pause-resume-or-abandon-local-play)
- [L2-028 — Play without the ball and change control](../specs/L2.md#l2-028-play-without-the-ball-and-change-control)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)
- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/session.js`, `frontend/src/match/step.js`

**Source evidence**  `RD`, `O4t`, `N4t`, `lpt`, `w9`, `uI` and `Wyt`.

**Start at**  `uI` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1452418.

Compose the recovered systems in the original order. Preserve alternating athlete order, collision before ball and phase processing, slow time, 60 Hz sampling, five-tick work limit and previous/current/display copies. Expose `cfg`, `localSlots`, `view`, `advance`, `setPaused` and `dispose` for either presentation or tests.

## Acceptance check

Replay a full recorded game twice and compare score, winner, ordered events and state checkpoints with the export. Vary frame intervals, inject a long stall and pause mid-shot. Confirm at most five steps per advance, no paused events and no interpolation writes into authoritative state.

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

- Parent epic [029 — Recover player actions, computer play and local sessions](029-possession-gameplay.md).
- Depends on [028](028-scoring-phases.md), [037](037-cpu-handler.md).
- [Recovery conventions](README.md#recovery-conventions) · [Multiplayer and local sessions](reference/bundle-inventory.md#multiplayer-and-local-sessions) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
