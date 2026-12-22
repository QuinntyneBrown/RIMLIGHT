# 036 — Recover computer decisions away from the ball

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Computer teammates and defenders respond to possession, open space, rebounds and difficulty as before.

## Requirements

- [L2-017 — Choose computer difficulty](../specs/L2.md#l2-017-choose-computer-difficulty)
- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-028 — Play without the ball and change control](../specs/L2.md#l2-028-play-without-the-ball-and-change-control)
- [L2-029 — Defend and recover the ball](../specs/L2.md#l2-029-defend-and-recover-the-ball)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/cpu/support.js`

**Source evidence**  `Tt`, `ws`, `AA`, `out`, `JS`, `Tpt`, `_pt`, `Ept`, `Ypt` and `Zpt`.

**Start at**  `Tt` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 691326.

Recover per-athlete memory, reaction and timing tables, play-change resets, target selection, positioning, marking and recovery. Isolate role-specific routines for toss, inbound, receiver, supporting player, defender and rebounder. Preserve how the shared random stream is consumed.

## Acceptance check

For fixed seeds compare sampled commands and memory across a toss, inbound, cut, missed shot, loose ball and possession change at each difficulty. Verify a human-controlled athlete is never overwritten.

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
- Depends on [027](027-ball-ownership.md), [030](030-control-slots.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
