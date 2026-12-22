# 010 — Recover the game shell, profile and controls

**Status:** Open · **Type:** Epic · **Journey:** n/a · **Effort:** 18 days

## Goal

Players can navigate the original menu, use their devices and carry existing settings and player data into the recovered client.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-002 — Choose and leave an activity](../specs/L2.md#l2-002-choose-and-leave-an-activity)
- [L2-003 — Reflect profile state in the menu](../specs/L2.md#l2-003-reflect-profile-state-in-the-menu)
- [L2-055 — Configure graphics and gameplay](../specs/L2.md#l2-055-configure-graphics-and-gameplay)
- [L2-056 — Remap controls by device](../specs/L2.md#l2-056-remap-controls-by-device)
- [L2-057 — Persist and reset the profile](../specs/L2.md#l2-057-persist-and-reset-the-profile)
- [L2-058 — Adapt to orientation and input availability](../specs/L2.md#l2-058-adapt-to-orientation-and-input-availability)
- [L2-062 — Validate profiles and custom players](../specs/L2.md#l2-062-validate-profiles-and-custom-players)
- [L2-067 — Protect local state during interruptions](../specs/L2.md#l2-067-protect-local-state-during-interruptions)

## Design

- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)

## Child issues

- [ ] [011 — Extract the athlete, crew and court catalogs](011-roster-catalog.md) · 2 days
- [ ] [012 — Recover athlete data validation](012-athlete-validation.md) · 1.5 days
- [ ] [013 — Extract keyboard, pointer and binding maps](013-device-bindings.md) · 2 days
- [ ] [014 — Recover controller sampling and vibration](014-gamepad-input.md) · 2 days
- [ ] [015 — Route device actions to menus and match slots](015-input-router.md) · 2 days
- [ ] [016 — Recover profile migration, saving and fallback](016-profile-storage.md) · 2 days
- [ ] [017 — Recover menu focus and route history](017-menu-navigation.md) · 2 days
- [ ] [018 — Restore startup, title and main menu](018-title-menu.md) · 2 days
- [ ] [019 — Recover settings, binding capture and credits](019-settings-ui.md) · 2.5 days

## Notes

Demonstrate the title, branch selection and settings round trip with injected stage and sound adapters. Exercise the same paths with real services when the playable build is assembled.

The 9 child issues total 18 days. Follow the [recovery conventions](README.md#recovery-conventions) and the [bundle inventory](reference/bundle-inventory.md).
