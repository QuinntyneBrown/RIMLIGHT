# 035 — Recover defense, contact and recovery windows

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Defenders can steal, block, dive or shove with the same risk, credit and recovery times.

## Requirements

- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-029 — Defend and recover the ball](../specs/L2.md#l2-029-defend-and-recover-the-ball)
- [L2-031 — Reward variety and signatures](../specs/L2.md#l2-031-reward-variety-and-signatures)
- [L2-033 — Select, activate and interrupt a special](../specs/L2.md#l2-033-select-activate-and-interrupt-a-special)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/actions/defense.js`

**Source evidence**  `IB`, `Hut`, `qut`, `Yut`, `Qut`, `Jdt` and block, dive and stumble paths.

**Start at**  `IB` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 753139.

Separate intent dispatch, stance, reach tests, collision resolution, knockdown, cooldowns and recovery. Apply body and perk differences. Route successful steals and blocks through shared possession and interruption logic. Keep event and contact ordering stable.

## Acceptance check

Replay a successful and missed reach, rising versus descending shot, dive for a loose ball and collisions with lighter and heavier opponents. Check stun duration, no repeated credit during cooldown and one interruption of a rival power.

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
- Depends on [026](026-team-specials.md), [027](027-ball-ownership.md), [030](030-control-slots.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
