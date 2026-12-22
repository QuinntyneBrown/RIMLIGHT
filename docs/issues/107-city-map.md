# 107 — Recover Afterhours squad selection and city gates

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players can assemble a starting three, visit unlocked courts and resume the same city map.

## Requirements

- [L2-038 — Choose an Afterhours squad](../specs/L2.md#l2-038-choose-an-afterhours-squad)
- [L2-039 — Unlock city blocks](../specs/L2.md#l2-039-unlock-city-blocks)
- [L2-042 — Resume or reset a run](../specs/L2.md#l2-042-resume-or-reset-a-run)

## Design

- [Advance through Afterhours](../detailed-designs/modes/play-afterhours/README.md)
- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)

## Recovery work

**Proposed location**  `frontend/src/modes/afterhours/map/`

**Source evidence**  `oYt`, `aY`, `WGt`, `px`, `K8`, `Eit`, `JVt` and `nYt`.

**Start at**  `nYt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3764801.

Recover eligible starter crews, custom exceptions, four difficulty rows, map geometry, focus feedback, saved circuit and unlock rules. Preserve visited blocks, challenge labels, completed-map access and the scoped Start over confirmation.

## Acceptance check

Reject a second built-in from the same crew and accept an eligible custom. Load maps with zero, one and two distinct wins per tier. Check The Crown with eight then nine wins. Verify reload and both paths through the reset warning.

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
- Depends on [104](104-custom-roster.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#advance-through-afterhours).
