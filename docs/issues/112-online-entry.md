# 112 — Recover the room directory, name and invitations

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can enter Online from an invitation, find a public game, open a private room or stay on one screen.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-043 — Discover multiplayer service](../specs/L2.md#l2-043-discover-multiplayer-service)
- [L2-044 — Find or invite other players](../specs/L2.md#l2-044-find-or-invite-other-players)
- [L2-063 — Validate room and player inputs](../specs/L2.md#l2-063-validate-room-and-player-inputs)

## Design

- [Find a game and organize a room](../detailed-designs/online/join-room/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/ui/online/directory/`

**Source evidence**  `bVt`, `mot`, `fK`, `wot`, `qbt.enter` and the invitation handoff from `LXt`.

**Start at**  `bVt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3693609.

Recover connecting, empty, available and offline views, name prompt, pending actions, quick join or create, privacy choices and code entry. Preserve the home URL metadata and invite formatting. Use a local fixture for any share control and keep external messages disabled in tests.

## Acceptance check

Compare a first-time name prompt, cancellation, a valid deep link, expired code, public listing and a private room omitted from it. Simulate no available game and verify quick creation. With neither carrier, take Play on this screen to local setup.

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

- Parent epic [109 — Recover browser multiplayer and synchronization](109-online-play.md).
- Depends on [098](098-pickup-seats.md), [111](111-carrier-discovery.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#find-a-game-and-organize-a-room).
