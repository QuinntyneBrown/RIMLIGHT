# 033 — Recover passes, targets and off-ball calls

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can target either teammate, call for a pass and convert an eligible lob into a finish.

## Requirements

- [L2-027 — Target passes and lobs](../specs/L2.md#l2-027-target-passes-and-lobs)
- [L2-028 — Play without the ball and change control](../specs/L2.md#l2-028-play-without-the-ball-and-change-control)
- [L2-029 — Defend and recover the ball](../specs/L2.md#l2-029-defend-and-recover-the-ball)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/actions/pass.js`

**Source evidence**  `BJ`, `Xft`, `ipt`, `npt`, `ept` and pass variants around `Go`.

**Start at**  `BJ` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 751739.

Recover directional scoring, explicit teammate actions, aim recency, catch prediction, flashy-pass accuracy and off-ball requests. Keep target highlighting and the released pass on the same selection logic. Preserve interception and queue-on-catch behavior.

## Acceptance check

Compare fresh pointer aim against movement after pointer expiry. Override both with each teammate key. Replay Turbo plus Pass, a lob to an eligible receiver, an off-ball call and an intercepted pass. Check target, ball mode, events and receiving control.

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
- Depends on [027](027-ball-ownership.md), [030](030-control-slots.md), [032](032-drive-finishes.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
