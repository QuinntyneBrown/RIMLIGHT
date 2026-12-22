# 103 — Recover the athlete editor and undo history

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players can preview each section of a new or existing athlete, randomize it and undo recent edits.

## Requirements

- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-008 — Allocate abilities within a budget](../specs/L2.md#l2-008-allocate-abilities-within-a-budget)
- [L2-009 — Validate and save player identity](../specs/L2.md#l2-009-validate-and-save-player-identity)

## Design

- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)

## Recovery work

**Proposed location**  `frontend/src/modes/creator/draft/`

**Source evidence**  `QP`, `DN`, `ON`, `Bot`, `SK`, `mVt`, `PVt`, `XVt` and section-specific controls.

**Start at**  `XVt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3743476.

Recover all eleven sections, draft copying, procedural presets, per-section and whole-player randomization, live preview focus and history. Preserve edits to the same control less than 900 ms apart as one undo operation. Limit history to the latest 60 entries.

## Acceptance check

Change height from 1.86 to 1.87 m and undo. Compare edits just inside and outside the merge window and 61 independent edits. Roll one section and Surprise me, then check restored preview, other selections and original record.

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
- Depends on [102](102-locker-pages.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#create-and-manage-a-custom-athlete).
