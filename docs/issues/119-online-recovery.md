# 119 — Recover pause behavior, reconnect and host handover

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

The room keeps playing while a participant opens pause, and a disconnected player can recover or leave cleanly.

## Requirements

- [L2-048 — Continue through interruption](../specs/L2.md#l2-048-continue-through-interruption)
- [L2-064 — Restrict room operations by role](../specs/L2.md#l2-064-restrict-room-operations-by-role)
- [L2-067 — Protect local state during interruptions](../specs/L2.md#l2-067-protect-local-state-during-interruptions)

## Design

- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)
- [Find a game and organize a room](../detailed-designs/online/join-room/README.md)

## Recovery work

**Proposed location**  `frontend/src/online/client/connection.js`

**Source evidence**  `qbt.check`, `dropped`, `retry`, `welcomed`, `Gyt`, `Eyt`, `uyt` and `LYt.sample`.

**Start at**  `qbt` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1409641.

Recover neutral paused inputs, 6-second silence detection, prediction freeze, retry schedule and session reuse keyed by peer, match and seed. Preserve `rimlight.room` in session storage with a memory fallback, host handover, seat expiry, replacement and explicit leave.

## Acceptance check

Use virtual time to compare retries at 150, 400, 800, 1500 and 2500 ms intervals, 5-second host transfer, 15-second seat release and 60-second expiry. Test matching and changed starts, denied storage, neutral input while others advance and explicit leave clearing the saved visit.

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
- Depends on [095](095-pause-recovery.md), [115](115-lobby-screen.md), [118](118-prediction-correction.md).
- [Recovery conventions](README.md#recovery-conventions) · [Multiplayer and local sessions](reference/bundle-inventory.md#multiplayer-and-local-sessions) · [Declaration locations](../detailed-designs/bundle-locations.md#synchronize-play-and-recover-a-connection).
