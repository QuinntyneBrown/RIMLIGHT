# Load a court and recover the display

## Overview

A court pairs a simulation rule with an independently loaded 3D environment. The *stage* presents menus and previews. The *world* owns the shared Three.js scene, lighting and current court. Starting a match transfers display control from the stage to a live view.

## Description

`LYt.open` increments a request token, closes the previous session, holds quality adaptation and prepares court audio and voices. After startup it sets aside the stage, awaits `cGt.load` and builds `iGt`. It checks the token after each major asynchronous step. A superseded build disposes its view. A successful build starts the session, changes input to game mode and releases the loading overlay.

`cGt.load` chains requests through `busy`. `raise` reuses an existing court only when both ID and quality match. Otherwise it unloads the scene root and lights, then calls `rGt`. The import map `aGt` maps a logical `./<id>.ts` to a bundled module. Its `build` receives scene, renderer, lights and quality. [The court catalog](../../README.md#court-catalog) lists all ten modules.

`iGt.build` obtains six athlete models, adds the ball and effects, applies settings and rehearses the display. `Btt` shares one decode promise for [movement data](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/data-BHkIQU1s.js) and [action data](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/acts-BGwnxC5d.js). `C8t` yields between decoding slices. A rejected decode clears the shared promise for retry.

`C5t` compares script, frame and available GPU timings against the display interval. Automatic mode lets `E5t.judge` change render scale, mirrors or quality. `rimlight.picture.v1` caches an estimate for the display configuration. The `frameRate` setting separately controls animation frame selection. Resize updates the renderer, live aspect ratio and stage.

| Interruption | Recovery path |
|---|---|
| Current court build rejects | Dispose the partial view, leave an online room if applicable, show a message, attempt The Underline, restore the stage and reset the governor. |
| WebGL context lost | Prevent the default loss handling, display `#stop` and request pause. On restoration, rebuild the court, refresh the stage and hide the message. |
| Assigned device disconnected | `guardDevices` pauses local play when an explicitly assigned device goes missing. A single active-device fallback has no fixed assignment. |

**Source evidence** · [`LYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9155) · [`AYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9155) · [`cGt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`rGt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`iGt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`Btt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`C8t`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`C5t`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4944)

**Local check.** The title and Pick-up both displayed The Underline. A separate Chrome run with WebGL disabled stopped at the WebGL 2 support message. Simulated context loss at side selection showed the reset panel. Restoring the context rebuilt The Underline, hid the panel and preserved the side selection route. Failed court imports remain untested.

## Diagrams

### System context

The game requests a scene module for the selected court and draws it through WebGL 2.

![System context for load a court and recover the display](diagrams/c4-context.png)

### Containers

The page loads a court module on demand. Shared scenery and motion data remain separate files.

![Containers for load a court and recover the display](diagrams/c4-container.png)

### Components

The application sequences stage handoff, world loading and athlete construction. The governor adjusts renderer settings.

![Components for load a court and recover the display](diagrams/c4-component.png)

### Class structure

The world retains one current court. The match view and stage use the same graphics resources.

![Class structure for load a court and recover the display](diagrams/class-structure.png)

### Behaviour — Open or abandon a court

An outdated request cannot install its view. A current failure attempts a known court before returning to the stage.

![Behaviour — Open or abandon a court for load a court and recover the display](diagrams/sequence-load.png)

### Behaviour — Recover a lost graphics context

The stop panel remains visible until the restoration callback finishes rebuilding the world.

![Behaviour — Recover a lost graphics context for load a court and recover the display](diagrams/sequence-restore.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
