# 100 — Recover court selection, street rules and launch

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can select a court and rules, play a full Pick-up game and choose a rematch or new draft from results.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-016 — Configure street rules](../specs/L2.md#l2-016-configure-street-rules)
- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-023 — Review results and choose the next game](../specs/L2.md#l2-023-review-results-and-choose-the-next-game)
- [L2-057 — Persist and reset the profile](../specs/L2.md#l2-057-persist-and-reset-the-profile)

## Design

- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/modes/pickup/setup.js`

**Source evidence**  `qXt`, `Mot`, `Sot`, `DGt.save`, `NGt`, `FGt` and `LYt.startLocal`.

**Start at**  `qXt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3663358.

Connect the draft to court previews, random selection, house-rule switch, target, shot clock, possession and specials. Restore and validate `rimlight.ui.v1`. Hand the six IDs and device locks to the local game. Exercise additional venues as each builder lands.

## Acceptance check

Compare default setup, targets 11, 15 and 21, clocks Off, 12, 20 and 30, and a random selection with a fixed draw. Run a game on The Underline through results. Check reload, Run it back, Change crews and Walk home.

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
- Depends on [096](096-game-results.md), [099](099-pickup-draft.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#set-up-a-pick-up-game).
