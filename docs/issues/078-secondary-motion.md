# 078 — Recover accessory movement and reset

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Hair, cloth and attached items follow the athlete without snapping between poses or carrying momentum into a new preview.

## Requirements

- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)

## Design

- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/athletes/secondary-motion.js`

**Source evidence**  `JUt` and the attachment, drape, swing, follow and reset methods used by model construction.

**Start at**  `JUt` in `legacy/assets/index-7IR6YfCS.js`, line 6808, UTF-8 byte 3051483.

Recover attachment chains, rest lengths, movement constraints and reset order. Identify which accessory and clothing builders register dynamic parts. Keep motion state private to each model instance, including after reuse.

## Acceptance check

Run known turns, a landing and an abrupt pose reset on a model with moving attachments. Compare transforms at fixed times, verify no residual velocity after reset and check a model without attachments remains unchanged.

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
- Depends on [075](075-clothing-shoes.md), [077](077-hair-accessories.md).
- [Recovery conventions](README.md#recovery-conventions) · [Athlete models](reference/bundle-inventory.md#athlete-models) · [Declaration locations](../detailed-designs/bundle-locations.md#create-and-manage-a-custom-athlete).
