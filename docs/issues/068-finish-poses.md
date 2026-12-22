# 068 — Recover shot and finish animations

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

Players see the ball leave the hand at the same point in a jumper, layup, dunk or alley-oop.

## Requirements

- [L2-025 — Time shots and fakes](../specs/L2.md#l2-025-time-shots-and-fakes)
- [L2-026 — Finish a drive](../specs/L2.md#l2-026-finish-a-drive)
- [L2-027 — Target passes and lobs](../specs/L2.md#l2-027-target-passes-and-lobs)
- [L2-034 — Resolve special scoring and expiry](../specs/L2.md#l2-034-resolve-special-scoring-and-expiry)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/motion/actions/finishes/`

**Source evidence**  Authored takeoffs and releases near `VLt`, `Z_`, `Qf`, `PIt`, `OIt` and `Uq`.

**Start at**  `PIt` in `legacy/assets/index-7IR6YfCS.js`, line 6038, UTF-8 byte 2229850.

Recover named motion tracks for gather, takeoff, release, rim contact and landing. Keep variant tables, hand choice, mirrored side and timing tied to the recovered simulation. Separate pose sampling from decisions about whether a shot scores.

## Acceptance check

Compare both hands at liftoff, ideal release, rim contact and landing for a jumper, hook, reverse layup, quick and held dunk and lob. Check the event time against the ball transition and a replay of the same action.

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
- Depends on [032](032-drive-finishes.md), [065](065-athlete-style.md).
- [Recovery conventions](README.md#recovery-conventions) · [Motion and pose generation](reference/bundle-inventory.md#motion-and-pose-generation) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
