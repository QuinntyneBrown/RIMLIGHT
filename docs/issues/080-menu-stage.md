# 080 — Recover preview scenes and the portrait cache

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players can see their current lineup, inspect an athlete and recognize a newly saved custom portrait after reloading.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-010 — Manage the custom roster](../specs/L2.md#l2-010-manage-the-custom-roster)
- [L2-057 — Persist and reset the profile](../specs/L2.md#l2-057-persist-and-reset-the-profile)
- [L2-067 — Protect local state during interruptions](../specs/L2.md#l2-067-protect-local-state-during-interruptions)

## Design

- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)
- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/presentation/stage/`

**Source evidence**  `mYt`, `wYt`, `SYt`, `AYt`, `LYt.pose`, `Ry`, `iXt` and `oXt`.

**Start at**  `AYt` in `legacy/assets/index-7IR6YfCS.js`, line 9155, UTF-8 byte 3792466.

Restore the title stage, selection and comparison arrangements, viewport fitting and photo queue. Preserve appearance/hand/body cache keys, `rimlight.faces.v1`, match-introduction restrictions and preview resource cleanup. Connect the stage to startup.

## Acceptance check

Compare the title, lineup, inspection and portrait framing. Edit one custom, check portrait invalidation and reload the same origin. Simulate denied writes and switch to a match while a photo is pending. Verify the active stage and stored player remain correct.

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

- Parent epic [072 — Recover athlete models and portraits](072-athlete-models.md).
- Depends on [018](018-title-menu.md), [051](051-court-underline.md), [079](079-model-cache.md).
- [Recovery conventions](README.md#recovery-conventions) · [Stage and application entry](reference/bundle-inventory.md#stage-and-application-entry) · [Declaration locations](../detailed-designs/bundle-locations.md#enter-the-game).
