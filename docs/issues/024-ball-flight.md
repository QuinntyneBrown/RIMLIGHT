# 024 — Recover ball flight and court contacts

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Shots and loose balls travel, rebound and stay in bounds as they do in the export.

## Requirements

- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-021 — Enforce possession time](../specs/L2.md#l2-021-enforce-possession-time)
- [L2-025 — Time shots and fakes](../specs/L2.md#l2-025-time-shots-and-fakes)
- [L2-029 — Defend and recover the ball](../specs/L2.md#l2-029-defend-and-recover-the-ball)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/ball/physics.js`

**Source evidence**  `kZ`, `MZ`, `SZ`, `h4t`, `p4t`, `m4t`, and ball updates after `l4t`.

**Start at**  `h4t` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 790319.

Separate integration, held-ball attachment, flight sampling and contact detection for floor, rim, backboard, fence and net. Preserve collision order, substeps, spin, damping and seeded scatter. Emit contacts without awarding points here.

## Acceptance check

Compare controlled trajectories for a rim miss, board hit, floor bounce and a ball meeting the fence near a corner. Check contact order and positions at fixed ticks, including the bounce multiplier on The Deep End and no out-of-bounds turnover.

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
- Depends on [022](022-match-state.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
