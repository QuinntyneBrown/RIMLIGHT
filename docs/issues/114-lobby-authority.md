# 114 — Recover page-host lobby rules, chat and countdown

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Only eligible participants can change seats, choose athletes, manage a room or start the game.

## Requirements

- [L2-045 — Fill seats and watch](../specs/L2.md#l2-045-fill-seats-and-watch)
- [L2-046 — Manage the lobby and begin play](../specs/L2.md#l2-046-manage-the-lobby-and-begin-play)
- [L2-047 — Communicate and moderate](../specs/L2.md#l2-047-communicate-and-moderate)
- [L2-063 — Validate room and player inputs](../specs/L2.md#l2-063-validate-room-and-player-inputs)
- [L2-064 — Restrict room operations by role](../specs/L2.md#l2-064-restrict-room-operations-by-role)

## Design

- [Find a game and organize a room](../detailed-designs/online/join-room/README.md)

## Recovery work

**Proposed location**  `frontend/src/online/host/lobby.js`

**Source evidence**  `uyt`, `uyt.act`, `pickAthlete`, `launch`, `Sv` and `qH`.

**Start at**  `uyt` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1421392.

Recover host and guest operations, spectator limits, CPU coverage, visibility, seat ownership, readiness, removal and chat limits. Preserve validation before mutation, the launch record, host confirmation window and countdown cancellation. Keep the page-host rules separate from any assumptions about the remote service.

## Acceptance check

Check six seats, four local positions per client and a refused seventeenth client. Attempt host-only changes as a guest, duplicate picks and foreign-seat edits. Send six rapid messages, check five accepted, refill and 40-entry history. Compare the 6-second override, 5-second launch and cancellation.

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
- Depends on [113](113-page-channel.md).
- [Recovery conventions](README.md#recovery-conventions) · [Multiplayer and local sessions](reference/bundle-inventory.md#multiplayer-and-local-sessions) · [Declaration locations](../detailed-designs/bundle-locations.md#find-a-game-and-organize-a-room).
