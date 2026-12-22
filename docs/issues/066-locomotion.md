# 066 — Recover foot placement and locomotion

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

Walking, sprinting, changing direction and guarding keep the original foot plants, stride and body lean.

## Requirements

- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-028 — Play without the ball and change control](../specs/L2.md#l2-028-play-without-the-ball-and-change-control)
- [L2-029 — Defend and recover the ball](../specs/L2.md#l2-029-defend-and-recover-the-ball)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/motion/locomotion/`

**Source evidence**  `Cvt`, `tkt`, `SRt`, `CRt`, `HRt`, `HAt`, `WAt` and `jAt`.

**Start at**  `tkt` in `legacy/assets/index-7IR6YfCS.js`, line 6038, UTF-8 byte 1639717.

Separate foot contact events and stride phase from speed matching, pivots, acceleration, braking and body aim. Retain player-specific gait tables, left/right mirroring and discontinuity resets. Expose ground contact timing for sound.

## Acceptance check

Compare planted foot coordinates, hip height, turn direction and footstep events at fixed times for start, sprint, stop, reverse and defensive shuffle. Check a seek or reset does not leave a foot locked or emit old beats.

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
