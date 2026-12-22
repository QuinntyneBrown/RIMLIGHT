# 067 — Recover passing, defense and contact poses

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Passes, catches, challenges, falls and recoveries line up with the ball and the simulated contact.

## Requirements

- [L2-027 — Target passes and lobs](../specs/L2.md#l2-027-target-passes-and-lobs)
- [L2-028 — Play without the ball and change control](../specs/L2.md#l2-028-play-without-the-ball-and-change-control)
- [L2-029 — Defend and recover the ball](../specs/L2.md#l2-029-defend-and-recover-the-ball)
- [L2-031 — Reward variety and signatures](../specs/L2.md#l2-031-reward-variety-and-signatures)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/motion/actions/contact/`

**Source evidence**  Action pose builders around `MW`, `P_`, `ZTt`, `yO`, `Y_t` and `CLt`.

**Start at**  `yO` in `legacy/assets/index-7IR6YfCS.js`, line 6038, UTF-8 byte 2005690.

Recover the pose recipes and transitions for ball transfer, reach, block, shove, fall and recovery. Keep mirrored channels, face hints, blend windows and action sequence changes explicit. Reuse shared keyframe functions.

## Acceptance check

Sample the same pass release, catch, missed reach, block, shove and fall at start, contact and recovery. Compare key joints for both hands and confirm an interrupted action returns to locomotion without a stale pose.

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
- Depends on [023](023-motion-rules.md), [065](065-athlete-style.md).
- [Recovery conventions](README.md#recovery-conventions) · [Motion and pose generation](reference/bundle-inventory.md#motion-and-pose-generation) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
