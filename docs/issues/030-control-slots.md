# 030 — Recover control assignment and action buffering

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players keep their assigned athletes and can queue the next move without accidental repeats.

## Requirements

- [L2-012 — Assign sides and lock readiness](../specs/L2.md#l2-012-assign-sides-and-lock-readiness)
- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-028 — Play without the ball and change control](../specs/L2.md#l2-028-play-without-the-ball-and-change-control)
- [L2-029 — Defend and recover the ball](../specs/L2.md#l2-029-defend-and-recover-the-ball)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/controls/`

**Source evidence**  `FC`, `sR`, `P4t`, `z4t`, `N4t`, `jft`, `Jft` and `tpt`.

**Start at**  `N4t` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 806315.

Recover vector bounds, button masks, previous-press tracking, buffered direction, readiness and slot ownership. Separate manual defensive switching from automatic following of possession. Leave uncovered athletes to the computer command provider.

## Acceptance check

Compare an incoming pass with Shoot held, a lone unlocked slot, two humans on one side, a locked slot and a switch toward another human. Assert one action per edge and identical assigned IDs before and after each catch.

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
- Depends on [015](015-input-router.md), [023](023-motion-rules.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
