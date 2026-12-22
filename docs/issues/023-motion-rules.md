# 023 — Recover action timings, movement and stamina

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Movement, acceleration, turning, turbo and shielding feel the same under the same controls.

## Requirements

- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-025 — Time shots and fakes](../specs/L2.md#l2-025-time-shots-and-fakes)
- [L2-026 — Finish a drive](../specs/L2.md#l2-026-finish-a-drive)
- [L2-029 — Defend and recover the ball](../specs/L2.md#l2-029-defend-and-recover-the-ball)
- [L2-030 — Choose a trick by direction](../specs/L2.md#l2-030-choose-a-trick-by-direction)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/movement/`

**Source evidence**  `Js`, `Si`, `sl`, `fs`, `rf`, `Vd`, motion constants after `NS`, `sg`, `DZ` and `Qdt`.

**Start at**  `Js` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 632378.

Extract named action timelines and the movement resolver. Preserve simulation units, angle wrapping, acceleration limits, stance, stamina drain and regeneration, handedness, wall bounds and court traction. Expose common timings for animation without depending on the renderer.

## Acceptance check

Run matched tick traces for idle, diagonal sprint to exhaustion, recovery, shielding, stance, a turn at the fence and a slide on The Icebox. Compare position, velocity, facing, action time and turbo every tick.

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
- [Recovery conventions](README.md#recovery-conventions) · [Build helpers and catalog](reference/bundle-inventory.md#build-helpers-and-catalog) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
