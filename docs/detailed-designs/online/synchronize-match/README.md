# Synchronize play and recover a connection

## Overview

An online match has an *authority*, the runner that decides the shared game state. Each browser predicts motion between authoritative snapshots. A *snapshot* carries an identified game state for one tick. An *epoch* distinguishes streams for the same match across changes of authority. A *driver* maps a human slot to a peer and local player index. A *feed* tracks one connected peer’s slots and acknowledgements.

## Description

`qbt.open` resolves the start record with `eO` and the lobby’s customs. It filters drivers by peer, orders local slots by player index and creates `Gbt`. The host-side behavior here describes `mbt` in the bundled page implementation. The WebSocket service implementation is outside the export.

| Path | Implementation |
|---|---|
| Startup | `mbt` restores a checked state or initializes `NS`. While held it sends snapshots at 100 ms intervals and waits for loaded feeds. The timeout path after 12 s still checks for a loaded feed. |
| Input | `Gbt.record` stores samples in 256 history positions. `sendInput` batches recent ticks. `SH` emits a 15-byte header with match, epoch, player count, timestamp, acknowledgement, newest tick and tick count. `yQ` packs four signed axis bytes and a little-endian 16-bit button mask per sample. |
| Host step | `mbt.input` checks feed, match, epoch and frame dimensions. It ignores stale input and input over 90 ticks ahead. `pbt` buffers samples per slot. `markLive` marks recent drivers. Uncovered athletes receive computer inputs through `N4t`. |
| State transfer | `mbt.update` caps accumulated work at 250 ms. `tick` runs `RD` at 60 Hz and requests a snapshot every second tick. Snapshots carry state, recent events, timing echoes and available future inputs. |
| Prediction | `Gbt.frame` decodes through `net`, checks match and epoch, consumes echoes and retains up to eight queued snapshots. `play` normally limits prediction to 60 ticks beyond the latest snapshot. |
| Correction | `adopt` decodes state and checks tick and `Gtt`. `replay` repeats simulation from the adopted base with stored local and known remote samples. `absorb` and `fade` smooth small corrections. A large forward gap uses `cut`. |

`Abt` tracks event identity across resimulation. `show` defers outcomes such as wins until confirmed. `sure` allows selected locally owned events and a shot already marked to score by the authority. `dress` restores authoritative score, special or game-over fields when predicted values remain hidden. This resimulation is separate from [camera replay](../../presentation/watch-match/README.md).

`Gbt.setPaused` returns false. A local pause opens the overlay and `LYt.sample` supplies neutral input while the room continues. When the host loses all connected drivers for a match with assigned slots, `mbt` holds the simulation.

`qbt.check` monitors silence on a 1 s timer. The 6 s silence path closes the line and invokes `dropped`. Page mode freezes prediction. `retry` uses delays of 150, 400, 800, 1,500 and then 2,500 ms within a 60 s recovery window. `Gyt` keeps `rimlight.room` in session storage with an in-memory fallback. `welcomed` reuses the session when peer ID, match number and seed agree. Otherwise an active start record opens a replacement. Explicit leave clears the saved place.

**Source evidence** · [`qbt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`Gbt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`mbt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`pbt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`Abt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`SH`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`yQ`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`net`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`Gtt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`Gyt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950)

**Evidence boundary.** These paths come from the client and page-host source. The local run had no carrier. Network timing constants describe code paths. No live latency, successful reconnection or hosted service behavior was measured.

## Diagrams

### System context

Players exchange input and authoritative snapshots through the selected room carrier.

![System context for synchronize play and recover a connection](diagrams/c4-context.png)

### Containers

The predicting browser and the authoritative page host run the same tick function with different input histories.

![Containers for synchronize play and recover a connection](diagrams/c4-container.png)

### Components

The host buffers inputs per slot. The client adopts snapshots, reconciles events and advances with the same simulation code.

![Components for synchronize play and recover a connection](diagrams/c4-component.png)

### Class structure

The network client retains its session through eligible reconnects. The host owns a separate authoritative state.

![Class structure for synchronize play and recover a connection](diagrams/class-structure.png)

### Behaviour — Reconcile predicted motion

The host publishes on a two-tick cadence during play. The client validates a new base before repeating later inputs.

![Behaviour — Reconcile predicted motion for synchronize play and recover a connection](diagrams/sequence-synchronize.png)

### Behaviour — Resume a dropped connection

The room identity and match seed determine whether the client can retain its current session.

![Behaviour — Resume a dropped connection for synchronize play and recover a connection](diagrams/sequence-resume.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
