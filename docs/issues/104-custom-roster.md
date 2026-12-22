# 104 — Recover skill budgets and custom roster updates

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can save, edit, copy and remove a custom athlete with the original validation and progress warnings.

## Requirements

- [L2-008 — Allocate abilities within a budget](../specs/L2.md#l2-008-allocate-abilities-within-a-budget)
- [L2-009 — Validate and save player identity](../specs/L2.md#l2-009-validate-and-save-player-identity)
- [L2-010 — Manage the custom roster](../specs/L2.md#l2-010-manage-the-custom-roster)
- [L2-062 — Validate profiles and custom players](../specs/L2.md#l2-062-validate-profiles-and-custom-players)

## Design

- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)
- [Advance through Afterhours](../detailed-designs/modes/play-afterhours/README.md)

## Recovery work

**Proposed location**  `frontend/src/modes/creator/save.js`, `frontend/src/modes/locker/customs.js`

**Source evidence**  `DS`, `VXt`, `NVt`, `XVt`, `Kqt` and profile change handlers.

**Start at**  `NVt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3738138.

Recover the six presets, ten ratings, 640 budget, identity normalization, move and voice choices, Keep and discard paths. Preserve distinct `custom-` IDs, pre-saved twins, the 12-player limit, portrait invalidation and campaign deletion only on confirmed removal of a squad member.

## Acceptance check

Check ratings 15 and 95, total 640 versus 641, blank identity, editing in place, a twin at capacity and a refused thirteenth. Cancel and confirm removal of a benched squad member. Compare saved data and eligibility across local activities.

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
- Depends on [103](103-creator-draft.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#create-and-manage-a-custom-athlete).
