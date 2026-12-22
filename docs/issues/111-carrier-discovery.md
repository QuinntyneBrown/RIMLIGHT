# 111 — Recover carrier discovery and the network timer

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can connect through the available service or see why it is unavailable and choose local play.

## Requirements

- [L2-043 — Discover multiplayer service](../specs/L2.md#l2-043-discover-multiplayer-service)
- [L2-044 — Find or invite other players](../specs/L2.md#l2-044-find-or-invite-other-players)
- [L2-048 — Continue through interruption](../specs/L2.md#l2-048-continue-through-interruption)

## Design

- [Find a game and organize a room](../detailed-designs/online/join-room/README.md)
- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/online/transports/`

**Source evidence**  `Hyt`, `Uyt`, `Nyt`, `Cyt`, `Iyt`, `Pyt` and `qbt.probe`.

**Start at**  `Hyt` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1451739.

Recover capability discovery, page-room preference, same-host WebSocket selection and the list probe. Extract the embedded interval worker into readable JavaScript with its timer fallback and cleanup. Inject a clock, page bridge and WebSocket for local tests. Do not create or deploy a server.

## Acceptance check

Simulate page success, a 4-second timeout, HTTP and HTTPS fallback, concurrent probes, no carrier and unavailable workers. Compare directory refresh at 4 seconds, retries after 600 ms then 8 seconds and cancellation of timers on exit.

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
- Depends on [006](006-compare-builds.md), [110](110-room-protocol.md).
- [Recovery conventions](README.md#recovery-conventions) · [Embedded workers](reference/bundle-inventory.md#embedded-workers) · [Declaration locations](../detailed-designs/bundle-locations.md#find-a-game-and-organize-a-room).
