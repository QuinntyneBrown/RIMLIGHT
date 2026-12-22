# 106 — Recover the eleven lesson objectives

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

New players can learn the controls in the same order and earn Passed only after completing the lesson.

## Requirements

- [L2-035 — Learn eleven skills in sequence](../specs/L2.md#l2-035-learn-eleven-skills-in-sequence)
- [L2-036 — Practice without a match limit](../specs/L2.md#l2-036-practice-without-a-match-limit)
- [L2-056 — Remap controls by device](../specs/L2.md#l2-056-remap-controls-by-device)
- [L2-057 — Persist and reset the profile](../specs/L2.md#l2-057-persist-and-reset-the-profile)

## Design

- [Practice in Open Gym](../detailed-designs/modes/practice-in-open-gym/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)

## Recovery work

**Proposed location**  `frontend/src/modes/gym/lesson.js`

**Source evidence**  `_8`, `nK`, `iK`, `uot` and `Yqt`.

**Start at**  `Yqt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3615155.

Recover lesson setup, objective progression, event predicates, hints, forced advancement, skip confirmation and profile completion. Use active practice time and current control labels. Keep lesson progress separate from career records.

## Acceptance check

Run all eleven steps. Show two interceptions fail the pass objective and two catches pass it. Check offensive times of 26 and 95 seconds and defensive times of 13 and 42, excluding pause. Compare skip versus graduation and the Pick-up shortcut.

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
- Depends on [105](105-open-gym.md).
- [Recovery conventions](README.md#recovery-conventions) · [Navigation and overlays](reference/bundle-inventory.md#navigation-and-overlays) · [Declaration locations](../detailed-designs/bundle-locations.md#practice-in-open-gym).
