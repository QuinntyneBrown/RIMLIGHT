# 108 — Recover lineups, challenges and recruitment

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players can field their active three, challenge a block, recruit after a win and return to the completed city.

## Requirements

- [L2-038 — Choose an Afterhours squad](../specs/L2.md#l2-038-choose-an-afterhours-squad)
- [L2-039 — Unlock city blocks](../specs/L2.md#l2-039-unlock-city-blocks)
- [L2-040 — Field the active three](../specs/L2.md#l2-040-field-the-active-three)
- [L2-041 — Win, recruit and revisit](../specs/L2.md#l2-041-win-recruit-and-revisit)
- [L2-042 — Resume or reset a run](../specs/L2.md#l2-042-resume-or-reset-a-run)

## Design

- [Advance through Afterhours](../detailed-designs/modes/play-afterhours/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/modes/afterhours/challenge.js`

**Source evidence**  `Cit`, `VGt`, `aYt`, `Iit`, `XGt`, `rYt` and `lYt`.

**Start at**  `Cit` in `legacy/assets/index-7IR6YfCS.js`, line 6834, UTF-8 byte 3277623.

Recover bench swaps, rival substitution ranking, target and difficulty selection, match routing, first-win credit, recruiting, losses and the ending. Preserve the ability to decline and revisit an eligible recruit and the one-recruit limit for each crew.

## Acceptance check

Field Cannonball against the Lifeguards and compare replacement opponents. Cancel then complete a swap. Exercise a loss, first and repeat wins, a declined then accepted recruit and a first Crown victory. Check exactly ten lights, one ending and a resumable completed run.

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
- Depends on [107](107-city-map.md).
- [Recovery conventions](README.md#recovery-conventions) · [Navigation and overlays](reference/bundle-inventory.md#navigation-and-overlays) · [Declaration locations](../detailed-designs/bundle-locations.md#advance-through-afterhours).
