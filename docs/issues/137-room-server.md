# 137 — Play online through the game's own room server

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can open and join rooms and play a match online, from an address served by `npm start` or from rimlight.local.

## Requirements

- [L2-043 — Discover multiplayer service](../specs/L2.md#l2-043-discover-multiplayer-service), criteria 4 and 5

## Design

- [Find a game and organize a room](../detailed-designs/online/join-room/README.md)
- [Local install](../../tools/local/README.md)

## Source of truth

Compared with the [artifact](https://claude.ai/artifact/2thuyLYPwWowLF42xUBX9o) on 2026-12-26. Its entry script is `assets/index-7IR6YfCS.js`. All its scripts, styles, music and images match the pinned export byte for byte, so the gap is in the recovery.

- The artifact's Online panel says a room server "comes with the game" and gives `npm run build` and `npm start`. Its licence file lists `ws`, a Node.js WebSocket server library.
- The recovery kept the WebSocket client but had no server. It rewrote the panel to remove both commands.
- A player saw "No line" and "Nobody at the other end" at rimlight.local and in every other copy. Online play was impossible without a claude.ai page.

The artifact does not include the server's source. `frontend/server/rooms.js` is written for the client's existing protocol and reuses the game's lobby and match authority.

## Definition of done

- [x] 1. L2-043 criteria added
- [x] 2. Journeys: N/A. The online flow is unchanged.
- [x] 3. Magic Patterns design: N/A. The panel returns to the captured [original design](../design-catalog/screens/online-offline.webp).
- [x] 4. Offline mocks show the restored copy
- [x] 5. Design system: N/A. No new component or style.
- [x] 6. Detailed design written
- [x] 7. Acceptance tests in `frontend/tests/online/server.test.mjs` and `tools/local/local.test.mjs`; `npm test` green
- [x] 8. This issue's status updated; pushed to `main`

## Notes

The installed server stays on loopback, as [issue 136](136-local-install.md) decided. Its rooms therefore reach only this Mac, and an invitation link from rimlight.local works only here. `npm start` listens on every network interface over plain HTTP. Run it only on a network you trust.

Two tests asserted that the panel did not mention `npm start`, because the copy had no server. They now require it, and a new comparison holds the whole panel to the historical export.

The first install crashed on its first message longer than 48 bytes. The bundle had replaced `ws`'s optional native helper with an empty stub. The bundle now tells `ws` not to load it, and the installed-server test sends a long message.
