# 102 — Recover People, Crews and Numbers

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can browse every athlete and crew, inspect a player and review their own career totals.

## Requirements

- [L2-004 — Find a player or crew](../specs/L2.md#l2-004-find-a-player-or-crew)
- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-006 — Update career numbers exactly once](../specs/L2.md#l2-006-update-career-numbers-exactly-once)

## Design

- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/modes/locker/`

**Source evidence**  `DVt`, `OVt`, `GR`, `NVt`, `FVt`, `BVt` and `LYt` lookup methods.

**Start at**  `DVt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3736312.

Extract shared player cards, group selection, tab navigation, custom lookup and career formatting. Preserve close-up actions, crew links, the creation entry, built-in protection and profile-backed records. Route editing and gym actions through named callbacks.

## Acceptance check

Cycle tabs in both directions. Compare ten groups of three, the Turnstile card at 1.68 m with Dribbling 95 and Dunking 44, Meet them, and career numbers before and after a game. Verify no edit or delete action on a built-in.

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
- Depends on [096](096-game-results.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#compare-athletes-crews-and-career-totals).
