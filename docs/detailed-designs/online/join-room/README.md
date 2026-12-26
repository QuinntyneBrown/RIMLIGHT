# Find a game and organize a room

## Overview

A *room* groups players and spectators around one match. The *lobby* is its shared state for seats, names, rules, court and readiness. A *carrier* transports that state through a Claude page room or a WebSocket connection. The room host can configure the game and begin a countdown.

## Description

**Discovery.** `bVt` offers Quick game, Open a room and Enter a code. `qbt.probe` shares an in-flight discovery request. `Hyt` first asks `Uyt` for `window.claude.use("room")`, with a 4 s timeout. `Cyt` advertises room summaries through presence and joins a named channel. On HTTP or HTTPS, the fallback `Nyt` tests a same-host `ws` or `wss` connection at `/ws` with a list request.

With a carrier, the menu refreshes the list every 4 s. With neither carrier it retries after 600 ms, then every 8 s. The offline panel offers Play on this screen through `PN`. The page carrier’s quick path joins a listed joinable room or opens a public one. Open a room distinguishes Friends only from Anybody.

**Entry.** For the default name `PLAYER 1`, `bVt` opens a name prompt and resumes the pending action after a valid save. `m9` uppercases a code, removes spaces and hyphens and accepts exactly four symbols from `CDFGHJKLMNPQRTVWXZ3479`. `qbt.enter` clears the prior visit, marks the connection pending and dials. A `hello` identifies the player and requested action. `welcome` establishes identity, lobby and optional active match. `gone` carries a rejection or disconnect. `kVt` queues actions during reconnection and drains them when online.

**Room server.** `frontend/server/rooms.js` answers the WebSocket carrier at `/ws` ([issue 137](../../../issues/137-room-server.md)). It keeps one `PageLobbyAuthority` per room, the same lobby and match authority a hosting page runs, so the two carriers share every rule. It creates a code for Open a room, finds the fullest joinable public room for Quick game and refuses an unknown code. Rooms close when empty for 60 s. It refuses sockets opened by other sites, limits rooms, sockets and message size, and drops sockets that stop answering. `npm start` serves the build and the rooms on the network. The [local install](../../../../tools/local/README.md) bundles the same server and keeps it on loopback.

**Page-hosted lobby.** `Eyt` manages the shared channel. `qH` runs `uyt` on the hosting page. The six seats can represent humans or computer players. Protocol limits include 16 clients, four local player indices per client, 14 characters per name, 140 per chat and 40 log entries. `B8t` checks action payload shapes. `uyt.act` checks phase and host privileges for court, rules, visibility, CPU seats and start. `pickAthlete` rejects a selection held by another human and handles custom ID conflicts.

The recovered host restricts new shot-clock changes to the menu choices of off, 12, 20 or 30 seconds to meet L2-063. The original decoder admits the wider 8–60 range, including 19, so existing inbound updates and resumed games remain readable. Page discovery also treats a synchronous capability error as unavailable and clears each resolved deadline.

**Launch.** A first start request with unready peers warns the host. Another within 6 s can proceed with computer coverage. The ordinary countdown lasts 5 s and the rematch countdown lasts 3 s. Standing or cancelling readiness can stop it. `launch` sends a start record with seed, court, rules, athlete IDs, human slots and drivers. `LYt.followRoom` prepares the next court and opens the [online session](../synchronize-match/README.md).

**Source evidence** · [`bVt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`qbt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`Hyt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`Uyt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`Cyt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`Nyt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`m9`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`kVt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`uyt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`B8t`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950)

**Local check.** The static export returned `backend = "none"` and displayed No line. Play on this screen opened the local draft with a single keyboard slot. The export contains the page host and WebSocket client. A running service, room admission and live multiplayer remain unverified.

## Diagrams

### System context

A player can reach other participants through a page room or a compatible WebSocket service.

![System context for find a game and organize a room](diagrams/c4-context.png)

### Containers

In page mode one browser runs the room authority. The WebSocket path uses a service outside this export.

![Containers for find a game and organize a room](diagrams/c4-container.png)

### Components

The network client selects a carrier. The page adapter includes host logic. The socket adapter connects to an external authority.

![Components for find a game and organize a room](diagrams/c4-component.png)

### Class structure

The network client keeps a lobby copy. The hosting page owns the room and assigns each human seat to a peer and local player.

![Class structure for find a game and organize a room](diagrams/class-structure.png)

### Behaviour — Find a carrier and enter a room

Discovery can finish without a carrier. A successful connection still waits for a welcome before showing the lobby.

![Behaviour — Find a carrier and enter a room for find a game and organize a room](diagrams/sequence-discover.png)

### Behaviour — Seat players and launch a page-hosted match

A host can repeat a start request after an unready warning. The countdown resolves the court before launch.

![Behaviour — Seat players and launch a page-hosted match for find a game and organize a room](diagrams/sequence-launch.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
