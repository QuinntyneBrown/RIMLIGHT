# 032 — Recover layups, dunks and alley-oop finishes

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

The same approach, ability and button hold select the same layup or dunk and contact window.

## Requirements

- [L2-026 — Finish a drive](../specs/L2.md#l2-026-finish-a-drive)
- [L2-027 — Target passes and lobs](../specs/L2.md#l2-027-target-passes-and-lobs)
- [L2-034 — Resolve special scoring and expiry](../specs/L2.md#l2-034-resolve-special-scoring-and-expiry)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/actions/finish.js`

**Source evidence**  `wft`, `Mft`, `Rft`, `CJ`, `IJ`, `yD` and `GJ`.

**Start at**  `Rft` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 735306.

Recover finish eligibility, approach and hand tests, quick versus held choices, reverse and spin direction, airborne contact, oop catch conversion and fallback to another shot. Keep defender, perk and Big Air adjustments in simulation units.

## Acceptance check

Compare drives with effective dunking 53 and 54 under otherwise eligible conditions. Test a baseline reverse, a held sideways slam, an obstructed approach and a catch in the alley-oop window. Check the selected timeline and exactly one finish event.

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
- Depends on [031](031-jump-shots.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
