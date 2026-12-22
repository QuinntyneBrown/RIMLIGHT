# 099 — Recover the six-player draft and comparison

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can draft unique teams, reuse their last six or fill open positions and compare both teams.

## Requirements

- [L2-013 — Draft six distinct players](../specs/L2.md#l2-013-draft-six-distinct-players)
- [L2-014 — Accelerate and review team selection](../specs/L2.md#l2-014-accelerate-and-review-team-selection)
- [L2-057 — Persist and reset the profile](../specs/L2.md#l2-057-persist-and-reset-the-profile)

## Design

- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)
- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)

## Recovery work

**Proposed location**  `frontend/src/modes/pickup/draft/`

**Source evidence**  `IN`, `bot`, `Jk`, `pu`, `pK`, `yot`, `NXt` and `BXt`.

**Start at**  `NXt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3647461.

Recover side and device turns, availability, seeded computer ranking, undo behavior, all-crew and surprise fills, Same six and the comparison screen. Include eligible customs and validate saved choices against the current roster.

## Acceptance check

Check A, B, B, A, A, B turns, full-side skipping, multiple devices and a duplicate pick. Fill Third Rail, preserve a partial selection and compare all ten averages. Delete a prior custom and verify Same six becomes unavailable.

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

- Parent epic [097 — Recover Pick-up, Locker, Open Gym and Afterhours](097-local-activities.md).
- Depends on [080](080-menu-stage.md), [098](098-pickup-seats.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#set-up-a-pick-up-game).
