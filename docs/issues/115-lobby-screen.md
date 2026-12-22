# 115 — Recover the lobby, spectators and room controls

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Participants see both teams, can ready up or watch and receive the same countdown and room notices.

## Requirements

- [L2-045 — Fill seats and watch](../specs/L2.md#l2-045-fill-seats-and-watch)
- [L2-046 — Manage the lobby and begin play](../specs/L2.md#l2-046-manage-the-lobby-and-begin-play)
- [L2-047 — Communicate and moderate](../specs/L2.md#l2-047-communicate-and-moderate)
- [L2-063 — Validate room and player inputs](../specs/L2.md#l2-063-validate-room-and-player-inputs)
- [L2-064 — Restrict room operations by role](../specs/L2.md#l2-064-restrict-room-operations-by-role)

## Design

- [Find a game and organize a room](../detailed-designs/online/join-room/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)

## Recovery work

**Proposed location**  `frontend/src/ui/online/lobby/`

**Source evidence**  `kVt`, `MVt`, `SVt`, `qbt` lobby updates and `LYt.followRoom`.

**Start at**  `kVt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3698962.

Recover the lobby UI and client actions for seat changes, custom selection, local devices, court and rules, visibility, readiness, chat and moderation. Display available actions by role. Pass the start record to a session adapter and clean up screen subscriptions.

## Acceptance check

Compare host, guest and spectator views against the same fixture. Change an athlete, show Taken, cancel readiness and display ordered chat and removal notices. Verify one launch per countdown and that a spectator receives no slot.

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
- Depends on [112](112-online-entry.md), [114](114-lobby-authority.md).
- [Recovery conventions](README.md#recovery-conventions) · [Profile, menus and activity screens](reference/bundle-inventory.md#profile-menus-and-activity-screens) · [Declaration locations](../detailed-designs/bundle-locations.md#find-a-game-and-organize-a-room).
