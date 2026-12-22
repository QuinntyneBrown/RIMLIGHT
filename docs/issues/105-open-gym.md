# 105 — Recover Shoot Around and the move guide

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can practice without a time or score limit and consult the same move instructions from the gym or pause.

## Requirements

- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-022 — Pause, resume or abandon local play](../specs/L2.md#l2-022-pause-resume-or-abandon-local-play)
- [L2-036 — Practice without a match limit](../specs/L2.md#l2-036-practice-without-a-match-limit)
- [L2-037 — Look up a move](../specs/L2.md#l2-037-look-up-a-move)
- [L2-056 — Remap controls by device](../specs/L2.md#l2-056-remap-controls-by-device)

## Design

- [Practice in Open Gym](../detailed-designs/modes/practice-in-open-gym/README.md)
- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/modes/gym/`

**Source evidence**  `EVt`, `LVt`, `m7`, `CVt`, `_it`, `Lit` and `KWt`.

**Start at**  `EVt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3723697.

Recover Who and Where selection, the Locker shortcut, `rimlight.gym` restore and fallback, practice configuration and return behavior. Extract the nine guide categories as data and resolve the displayed actions against current bindings.

## Acceptance check

Start with Lanes on The Underline, switch athlete and court, reload and replace a missing saved ID. Score beyond 21 without a clock, win or record. Check all nine pages, a remapped button and closing the guide to a still-paused game.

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
- Depends on [100](100-pickup-launch.md), [102](102-locker-pages.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#practice-in-open-gym).
