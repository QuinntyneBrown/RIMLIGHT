# 027 — Recover catches, rebounds and turnovers

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

The right athlete receives control and credit for a catch, steal or rebound.

## Requirements

- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-020 — Manage inbounds and turnovers](../specs/L2.md#l2-020-manage-inbounds-and-turnovers)
- [L2-021 — Enforce possession time](../specs/L2.md#l2-021-enforce-possession-time)
- [L2-027 — Target passes and lobs](../specs/L2.md#l2-027-target-passes-and-lobs)
- [L2-029 — Defend and recover the ball](../specs/L2.md#l2-029-defend-and-recover-the-ball)
- [L2-032 — Build and risk team energy](../specs/L2.md#l2-032-build-and-risk-team-energy)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)
- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/ball/possession.js`

**Source evidence**  `x2`, `vB`, `WZ`, `V5` and loose-ball and interception helpers before `P4t`.

**Start at**  `V5` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 700197.

Recover eligibility, reach tests, tie order, last touch, team possession changes, clock resets, stat attribution and charge loss. Keep a caught pass, recovered miss and unclaimed ball distinct. Handle both a direct pickup and an airborne recovery.

## Acceptance check

Replay a caught pass, interception, loose dive, defensive board and offensive boards at 4 and 16 seconds. Compare owner, stat deltas, meter transfers, next possession and resulting clocks of 12 and 16.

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
- Depends on [024](024-ball-flight.md), [025](025-energy-meter.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
