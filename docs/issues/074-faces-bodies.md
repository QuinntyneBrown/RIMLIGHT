# 074 — Recover faces, hands and body geometry

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

Players can recognize each athlete’s face and proportions in the Locker and on court.

## Requirements

- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)

## Design

- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/athletes/body/`

**Source evidence**  `yy`, `GNt`, `iFt`, `RFt`, `RBt`, `$Bt` and `qBt`.

**Start at**  `GNt` in `legacy/assets/index-7IR6YfCS.js`, line 6108, UTF-8 byte 2655522.

Separate face parameter tables, head and hand construction, skin geometry, visible body sections and facial movement. Preserve detail-level branches, coverage under garments and custom feature overrides. Keep generated vertices out of source tables.

## Acceptance check

Compare facial landmarks, finger attachment and visible body groups for three distinct built-ins and a custom at two detail levels. Check mesh boundaries under a different top and sample a facial expression.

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

- Parent epic [072 — Recover athlete models and portraits](072-athlete-models.md).
- Depends on [073](073-body-rig.md).
- [Recovery conventions](README.md#recovery-conventions) · [Athlete models](reference/bundle-inventory.md#athlete-models) · [Declaration locations](../detailed-designs/bundle-locations.md#create-and-manage-a-custom-athlete).
