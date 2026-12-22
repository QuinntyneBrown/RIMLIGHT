# 028 — Recover tip-off, clock, scoring and win rules

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players get the same toss, shot-clock decisions, inbound team, scoring run and winner.

## Requirements

- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-019 — Award points and determine the winner](../specs/L2.md#l2-019-award-points-and-determine-the-winner)
- [L2-020 — Manage inbounds and turnovers](../specs/L2.md#l2-020-manage-inbounds-and-turnovers)
- [L2-021 — Enforce possession time](../specs/L2.md#l2-021-enforce-possession-time)
- [L2-034 — Resolve special scoring and expiry](../specs/L2.md#l2-034-resolve-special-scoring-and-expiry)
- [L2-036 — Practice without a match limit](../specs/L2.md#l2-036-practice-without-a-match-limit)

## Design

- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/phases/`

**Source evidence**  `Yb`, `vut`, `N7`, `Mut`, `kut`, `TC`, `yut`, `F7`, `SB`, `Kb` and `JZ`.

**Start at**  `Mut` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 707055.

Recover all six phase transitions, intro readiness, protected shots, clock violations, make-it-take-it and practice exceptions. Apply base value, special bonus and assist once. Preserve victory by target, margin or cap and keep final points above target.

## Acceptance check

Check partial and unanimous skip, a shot crossing expiry versus a pass, an off clock, winner’s ball and a forced inbound. At target 21 with win by two, compare 21–20 continuing, 22–20 winning and 30–29 ending at the cap. Verify practice never declares a winner.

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

- Parent epic [020 — Recover deterministic match state and rules](020-match-rules.md).
- Depends on [026](026-team-specials.md), [027](027-ball-ownership.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#score-a-basket-and-finish-a-game).
