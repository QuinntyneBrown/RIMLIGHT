# 117 — Recover authoritative page-host match stepping

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players join the same match and computer coverage keeps play moving when an assigned driver drops.

## Requirements

- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-045 — Fill seats and watch](../specs/L2.md#l2-045-fill-seats-and-watch)
- [L2-048 — Continue through interruption](../specs/L2.md#l2-048-continue-through-interruption)
- [L2-064 — Restrict room operations by role](../specs/L2.md#l2-064-restrict-room-operations-by-role)

## Design

- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)

## Recovery work

**Proposed location**  `frontend/src/online/host/session.js`

**Source evidence**  `mbt`, `pbt`, `markLive`, `RD` and the session setup in `uyt`.

**Start at**  `mbt` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1391767.

Recover start and restore, held state, feed assignment, match and epoch checks, tick buffering, simulation updates and outgoing snapshots. Retain the 60 Hz step, work cap, cadence and all-drivers-absent hold. Share the local simulation implementation.

## Acceptance check

Check 100 ms held snapshots, the 12-second loading path with and without a loaded feed, old epoch and spectator input, and input at 90 versus 91 ticks ahead. Compare a 250 ms work cap and snapshots every second tick. Drop one driver and then all drivers.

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
- Depends on [038](038-local-session.md), [114](114-lobby-authority.md), [116](116-binary-packets.md).
- [Recovery conventions](README.md#recovery-conventions) · [Multiplayer and local sessions](reference/bundle-inventory.md#multiplayer-and-local-sessions) · [Declaration locations](../detailed-designs/bundle-locations.md#synchronize-play-and-recover-a-connection).
