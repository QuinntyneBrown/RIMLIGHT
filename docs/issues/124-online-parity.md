# 124 — Verify online flows with controlled peers

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players receive consistent room, result and recovery behavior through the available browser paths.

## Requirements

- [L2-043 — Discover multiplayer service](../specs/L2.md#l2-043-discover-multiplayer-service)
- [L2-044 — Find or invite other players](../specs/L2.md#l2-044-find-or-invite-other-players)
- [L2-045 — Fill seats and watch](../specs/L2.md#l2-045-fill-seats-and-watch)
- [L2-046 — Manage the lobby and begin play](../specs/L2.md#l2-046-manage-the-lobby-and-begin-play)
- [L2-047 — Communicate and moderate](../specs/L2.md#l2-047-communicate-and-moderate)
- [L2-048 — Continue through interruption](../specs/L2.md#l2-048-continue-through-interruption)
- [L2-049 — Handle online results and rematches](../specs/L2.md#l2-049-handle-online-results-and-rematches)
- [L2-063 — Validate room and player inputs](../specs/L2.md#l2-063-validate-room-and-player-inputs)
- [L2-064 — Restrict room operations by role](../specs/L2.md#l2-064-restrict-room-operations-by-role)
- [L2-065 — Authenticate sessions and minimize disclosure](../specs/L2.md#l2-065-authenticate-sessions-and-minimize-disclosure) (proposed)
- [L2-070 — Maintain room capacity under load](../specs/L2.md#l2-070-maintain-room-capacity-under-load) (proposed)
- [L2-071 — Diagnose failures without personal data](../specs/L2.md#l2-071-diagnose-failures-without-personal-data) (proposed)

## Design

- [Recover and verify JavaScript](../detailed-designs/engineering/recover-source/README.md)
- [Find a game and organize a room](../detailed-designs/online/join-room/README.md)
- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)

## Recovery work

**Proposed location**  `frontend/tests/online/`

**Source evidence**  The browser page-room implementation, `Iyt` timing path, same-host `/ws` adapter and service-unavailable branch.

Run the recovered page host with isolated participants and compare client behavior with scripted responses for the other transport. Exercise reconnect, spectator access and failure paths. Keep live-server authentication, production capacity and diagnostics as separately identified proposed checks. Use synthetic names and omit connection secrets from saved evidence.

## Acceptance check

Run discovery to rematch including one temporary drop, a role denial and a spectator. Compare wire fixtures, lobby snapshots and final records. Repeat without a service and confirm the local route works. Label every result by transport and explicitly list any untested live conditions.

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

- Parent epic [121 — Verify independent frontend recovery and handoff](121-frontend-verification.md).
- Depends on [120](120-online-results.md).
- [Recovery conventions](README.md#recovery-conventions) · [Bundle inventory](reference/bundle-inventory.md) · [Declaration locations](../detailed-designs/bundle-locations.md#find-a-game-and-organize-a-room).
