# 120 — Recover series results and online rematches

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can finish an online series, vote for another game, return to the lobby or leave without losing local progress.

## Requirements

- [L2-045 — Fill seats and watch](../specs/L2.md#l2-045-fill-seats-and-watch)
- [L2-048 — Continue through interruption](../specs/L2.md#l2-048-continue-through-interruption)
- [L2-049 — Handle online results and rematches](../specs/L2.md#l2-049-handle-online-results-and-rematches)
- [L2-053 — Inspect the box score](../specs/L2.md#l2-053-inspect-the-box-score)

## Design

- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)
- [Find a game and organize a room](../detailed-designs/online/join-room/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/online/results.js`

**Source evidence**  `uyt` series and rematch state, `qbt.open`, `LYt.followRoom` and online result actions in `mqt`.

**Start at**  `mqt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3581019.

Connect a confirmed result to the series tally, result actions and room transitions. Preserve spectator exclusion from votes, the shorter countdown, host return, driver mapping and replacement of the active session. Use local page clients and a scripted WebSocket peer. Check the transition from an online result back to the offline menu without retaining the previous connection.

## Acceptance check

Finish one fixture match with two seated clients and a spectator. Deliver the result twice and check one series win, a 3-second rematch when seated players agree, a new game identity, editable lobby on return and clean leave. Record the transport used.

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
- Depends on [096](096-game-results.md), [119](119-online-recovery.md).
- [Recovery conventions](README.md#recovery-conventions) · [Navigation and overlays](reference/bundle-inventory.md#navigation-and-overlays) · [Declaration locations](../detailed-designs/bundle-locations.md#synchronize-play-and-recover-a-connection).
