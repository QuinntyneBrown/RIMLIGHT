# 101 — Recover adaptive difficulty and saved streaks

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

Players get the same computer challenge on the next eligible game.

## Requirements

- [L2-017 — Choose computer difficulty](../specs/L2.md#l2-017-choose-computer-difficulty)
- [L2-023 — Review results and choose the next game](../specs/L2.md#l2-023-review-results-and-choose-the-next-game)
- [L2-057 — Persist and reset the profile](../specs/L2.md#l2-057-persist-and-reset-the-profile)

## Design

- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/modes/pickup/difficulty.js`

**Source evidence**  `EP`, `OGt`, `PGt`, `KP` and `DGt` difficulty storage.

**Start at**  `OGt` in `legacy/assets/index-7IR6YfCS.js`, line 6834, UTF-8 byte 3274977.

Recover the fixed choices, adaptive level, score margin, streak direction, caps and persistence. Gate changes on the actual result type, participating sides and one-time report. Keep campaign and online matches outside this update.

## Acceptance check

At a level of zero compare a seven-point win, an eight-point win and two narrow losses. Check adjustments of +0.3 or −0.4, clamping at −0.5 and 3, streak reset and no second update on revisiting results.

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
- Depends on [100](100-pickup-launch.md).
- [Recovery conventions](README.md#recovery-conventions) · [Navigation and overlays](reference/bundle-inventory.md#navigation-and-overlays) · [Declaration locations](../detailed-designs/bundle-locations.md#set-up-a-pick-up-game).
