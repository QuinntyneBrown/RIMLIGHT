# 098 — Recover local joining and side selection

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 1.5 days

## Goal

One player can go straight to the draft and additional players can join, bench or ready themselves.

## Requirements

- [L2-011 — Join on one screen](../specs/L2.md#l2-011-join-on-one-screen)
- [L2-012 — Assign sides and lock readiness](../specs/L2.md#l2-012-assign-sides-and-lock-readiness)
- [L2-058 — Adapt to orientation and input availability](../specs/L2.md#l2-058-adapt-to-orientation-and-input-availability)

## Design

- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/modes/pickup/seats.js`

**Source evidence**  `PN`, `GXt`, device join and readiness state in `DGt`.

**Start at**  `GXt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3655178.

Recover the single-device shortcut, Second player screen, per-device bench and side state, readiness and advance timer. Keep three places per team, device-specific button labels, touch guidance and lock assignment.

## Acceptance check

Compare the solo shortcut and a second keyboard joining with period. Try a fourth player on a full side, cancel readiness and leave one player benched. Check the waiting label, 650 ms ready transition and final slot list.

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
- Depends on [018](018-title-menu.md), [030](030-control-slots.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#set-up-a-pick-up-game).
