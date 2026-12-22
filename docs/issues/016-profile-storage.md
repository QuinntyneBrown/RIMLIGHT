# 016 — Recover profile migration, saving and fallback

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players retain progress across reloads and receive a warning when their changes can only last for the current session.

## Requirements

- [L2-003 — Reflect profile state in the menu](../specs/L2.md#l2-003-reflect-profile-state-in-the-menu)
- [L2-057 — Persist and reset the profile](../specs/L2.md#l2-057-persist-and-reset-the-profile)
- [L2-062 — Validate profiles and custom players](../specs/L2.md#l2-062-validate-profiles-and-custom-players)
- [L2-067 — Protect local state during interruptions](../specs/L2.md#l2-067-protect-local-state-during-interruptions)

## Design

- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)
- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Advance through Afterhours](../detailed-designs/modes/play-afterhours/README.md)

## Recovery work

**Proposed location**  `frontend/src/profile/`

**Source evidence**  `CN`, `XP`, `Jqt`, `Qqt`, `tXt`, `eXt`, `sXt`, `nXt` and the save timer in `LYt`.

**Start at**  `eXt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3620521.

Recover the `rimlight.profile.v1` schema and defaults, legacy layout migration, clamping, validation of the first twelve custom slots and filtering of campaign IDs. Preserve the 250 ms debounce, pagehide flush, portrait eviction, single retry and warning lifetime.

## Acceptance check

Round-trip an export save. Test malformed JSON, a legacy binding layout, invalid active squad, duplicate customs and blocked writes with a fake clock. Check the exact saved fields, one retry, one warning and usable in-memory settings.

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
- Depends on [006](006-compare-builds.md), [012](012-athlete-validation.md), [013](013-device-bindings.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#save-preferences-and-restore-a-profile).
