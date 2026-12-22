# 019 — Recover settings, binding capture and credits

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players can adjust controls, sound, picture and play options, then return to the menu or their paused game.

## Requirements

- [L2-054 — Mix audio and find credits](../specs/L2.md#l2-054-mix-audio-and-find-credits)
- [L2-055 — Configure graphics and gameplay](../specs/L2.md#l2-055-configure-graphics-and-gameplay)
- [L2-056 — Remap controls by device](../specs/L2.md#l2-056-remap-controls-by-device)
- [L2-057 — Persist and reset the profile](../specs/L2.md#l2-057-persist-and-reset-the-profile)
- [L2-060 — Reduce motion and distinguish teams](../specs/L2.md#l2-060-reduce-motion-and-distinguish-teams)

## Design

- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/ui/settings/`

**Source evidence**  `pot`, `D5`, `wXt`, `bXt`, `LYt.applySettings`, `LYt.updateSettings` and credits data.

**Start at**  `pot` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3637229.

Recover setting rows, live change notifications, fullscreen capability and state, remap warnings, Try it, reset confirmation and credits. Keep the five audio levels independent. Preserve reduced motion defaults, alternate team colors and scoreboard limits. Send changes through injected services.

## Acceptance check

Change and reload one choice in each tab. Test the last-binding warning, no-pad instructions, fullscreen unavailable, scoreboard at 85 and 150 and reset cancellation. Confirm reset restores settings but retains profile name, tutorial, customs, records and campaign. Credits appear only in the full view.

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
- Depends on [018](018-title-menu.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#save-preferences-and-restore-a-profile).
