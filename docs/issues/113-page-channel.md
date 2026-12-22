# 113 — Recover page-room presence and host messaging

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Clients sharing a page room see the same presence information and can exchange ordered game updates.

## Requirements

- [L2-043 — Discover multiplayer service](../specs/L2.md#l2-043-discover-multiplayer-service)
- [L2-044 — Find or invite other players](../specs/L2.md#l2-044-find-or-invite-other-players)
- [L2-045 — Fill seats and watch](../specs/L2.md#l2-045-fill-seats-and-watch)
- [L2-048 — Continue through interruption](../specs/L2.md#l2-048-continue-through-interruption)

## Design

- [Find a game and organize a room](../detailed-designs/online/join-room/README.md)
- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/online/page/`

**Source evidence**  `Cyt`, `Eyt`, `qH`, `syt`, `het` and page-stream helpers after `qbt`.

**Start at**  `Eyt` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1443462.

Recover room advertising, named channels, peer membership, message fragmentation, stream changes, delivery and shutdown. Separate transport concerns from lobby rules. Use an in-memory page adapter for deterministic ordering, loss and reconnection tests.

## Acceptance check

Connect two peers and a spectator on a local mock channel. Compare summaries, chunk assembly and delivery after a stream change, a duplicate and a missing part. Leave and rejoin without retaining old listeners or messages.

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
- Depends on [111](111-carrier-discovery.md).
- [Recovery conventions](README.md#recovery-conventions) · [Multiplayer and local sessions](reference/bundle-inventory.md#multiplayer-and-local-sessions) · [Declaration locations](../detailed-designs/bundle-locations.md#find-a-game-and-organize-a-room).
