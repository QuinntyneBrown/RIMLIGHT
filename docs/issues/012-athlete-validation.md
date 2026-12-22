# 012 — Recover athlete data validation

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 1.5 days

## Goal

Existing legitimate custom athletes stay selectable and invalid entries cannot replace a built-in.

## Requirements

- [L2-008 — Allocate abilities within a budget](../specs/L2.md#l2-008-allocate-abilities-within-a-budget)
- [L2-009 — Validate and save player identity](../specs/L2.md#l2-009-validate-and-save-player-identity)
- [L2-010 — Manage the custom roster](../specs/L2.md#l2-010-manage-the-custom-roster)
- [L2-062 — Validate profiles and custom players](../specs/L2.md#l2-062-validate-profiles-and-custom-players)

## Design

- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)

## Recovery work

**Proposed location**  `frontend/src/catalog/validation.js`

**Source evidence**  The appearance option lists near `$i`, body limits `cM`, `DS`, `fZ` and the startup catalog check.

**Start at**  `DS` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 645900.

Give appearance schemas, skill ranges, string rules, ID collision checks and bounded error collection descriptive names. Keep field-level failures distinct from whole-roster consistency checks. Share the same validation between profile loading and the editor.

## Acceptance check

Compare the export and recovered validator on all built-ins, a valid custom, a blank nickname, a missing appearance field, ratings just inside and outside the budget and a conflicting ID. Assert the same accepted records and error fields.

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

- Parent epic [010 — Recover the game shell, profile and controls](010-recover-shell.md).
- Depends on [011](011-roster-catalog.md).
- [Recovery conventions](README.md#recovery-conventions) · [Build helpers and catalog](reference/bundle-inventory.md#build-helpers-and-catalog) · [Declaration locations](../detailed-designs/bundle-locations.md#create-and-manage-a-custom-athlete).
