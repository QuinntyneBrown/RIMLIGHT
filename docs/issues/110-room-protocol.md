# 110 — Recover room messages and validation

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Participants see consistent room codes, names and valid setups, and rejected changes leave the last good lobby intact.

## Requirements

- [L2-044 — Find or invite other players](../specs/L2.md#l2-044-find-or-invite-other-players)
- [L2-045 — Fill seats and watch](../specs/L2.md#l2-045-fill-seats-and-watch)
- [L2-046 — Manage the lobby and begin play](../specs/L2.md#l2-046-manage-the-lobby-and-begin-play)
- [L2-047 — Communicate and moderate](../specs/L2.md#l2-047-communicate-and-moderate)
- [L2-063 — Validate room and player inputs](../specs/L2.md#l2-063-validate-room-and-player-inputs)
- [L2-064 — Restrict room operations by role](../specs/L2.md#l2-064-restrict-room-operations-by-role)

## Design

- [Find a game and organize a room](../detailed-designs/online/join-room/README.md)
- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/online/protocol/`

**Source evidence**  `Htt`, `eO`, `Gtt`, `Sv`, `S2`, `m9`, `B8t`, `Ytt` and `nO`.

**Start at**  `B8t` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1378813.

Recover the text message shapes, compatibility value, limits, normalization, athlete lookup and join, action and response validators. Preserve the protocol’s field names and accepted domain. Keep message shape checking separate from authorization in the page host.

## Acceptance check

Compare valid examples and rejections against the export using local fixtures. Normalize cd-34 to CD34, check the four-character alphabet, 14-character names, 140-character chat, whitespace, duplicate identities, target 13, clock 19 and out-of-range seats.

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
- Depends on [012](012-athlete-validation.md), [021](021-match-configuration.md).
- [Recovery conventions](README.md#recovery-conventions) · [Multiplayer and local sessions](reference/bundle-inventory.md#multiplayer-and-local-sessions) · [Declaration locations](../detailed-designs/bundle-locations.md#find-a-game-and-organize-a-room).
