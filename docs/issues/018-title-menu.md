# 018 — Restore startup, title and main menu

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players see the loading mark, turn on the lights once and reach the right activity or a useful startup error.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-002 — Choose and leave an activity](../specs/L2.md#l2-002-choose-and-leave-an-activity)
- [L2-003 — Reflect profile state in the menu](../specs/L2.md#l2-003-reflect-profile-state-in-the-menu)
- [L2-058 — Adapt to orientation and input availability](../specs/L2.md#l2-058-adapt-to-orientation-and-input-availability)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)

## Design

- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)
- [Find a game and organize a room](../detailed-designs/online/join-room/README.md)

## Recovery work

**Proposed location**  `frontend/src/app/startup.js`, `frontend/src/ui/home/`

**Source evidence**  `LXt`, `$Xt`, `sM`, `LYt.boot`, `dYt`, `hYt` and the entry checks after `LYt`.

**Start at**  `LXt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3643076.

Recover the WebGL 2 check, startup error panel, splash handoff and guarded title activation. Route an existing room or valid invitation before the normal menu. Preserve ordering, dynamic hints and the title delay. Keep stage, audio and network dependencies injectable until their integration issues land.

## Acceptance check

Try Enter and click together, then a synthetic controller confirmation. Verify a single activation, all six menu choices in order, a saved-campaign hint, an invitation and normal Back behavior. Compare disabled WebGL and a rejected stage preparation against the reference.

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

- Parent epic [010 — Recover the game shell, profile and controls](010-recover-shell.md).
- Depends on [016](016-profile-storage.md), [017](017-menu-navigation.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#enter-the-game).
