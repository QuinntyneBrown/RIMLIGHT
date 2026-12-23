# Enter the game

## Overview

RIMLIGHT runs a three-on-three basketball game in a browser tab. The *breaker* is the title control that switches on the lights and opens the menu. A *route* identifies the current screen and any selection it needs. A room invitation changes the first destination.

## Description

[The page](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/index.html) places the `#ui` overlay above the `#game` canvas. A separate `#stop` panel remains available when graphics fail. The module tests WebGL 2 on a temporary canvas before constructing `LYt`. Missing graphics support, an exception during construction and a rejected `boot()` each produce a distinct message through `sM`.

`LYt.boot` starts the animation loop before awaiting `AYt.prepare`. The stage builds a preview athlete, warms the renderer and loads The Underline. `uYt` replaces the splash with Preact roots for menus and overlays plus a separate match display. The first loading overlay consumes menu input. After preparation the client preloads roster images and starts background animation decoding.

`LXt` accepts keyboard, pointer and mapped menu actions. A guard prevents duplicate activation. It unlocks audio, starts the menu track and reads `net.unfinished` before trying the URL fragment through `m9`. After 1,350 ms it pushes `menu` or resets the stack to `title → menu → online`.

`UGt.go` pushes a route. `back` pops above the root, `replace` changes the top and `to` truncates to an existing name. A missing destination in `to` restores title and menu. `hYt` selects the screen. `dYt` switches music for setup screens. `uYt` hides the menu while a match exists and restores it on exit.

The [stylesheet](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-D04asImT.css) displays the `.m-turn` overlay in portrait orientation at widths up to 720 px. Pointer events enable touch styling. A keyboard press or active gamepad clears it.

**Source evidence** · [`LYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9155) · [`AYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9155) · [`uYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`LXt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`UGt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`hYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074)

**Local check.** Enter on the title opened Pick-up, Afterhours, Online, Open Gym, Locker and Settings. Escape from Locker returned to the same menu. At 390 × 844 px the interface showed the rotation prompt.

## Diagrams

### System context

The browser supplies graphics, input and audio for the title screen.

![System context for enter the game](diagrams/c4-context.png)

### Containers

The entry page loads the client and its display assets from one export.

![Containers for enter the game](diagrams/c4-container.png)

### Components

The application owns the stage. The navigation stack selects the overlay independently of the 3D scene.

![Components for enter the game](diagrams/c4-component.png)

### Class structure

The stage and the interface share one application instance. A route stack survives the transition into a match.

![Class structure for enter the game](diagrams/class-structure.png)

### Behaviour — Start the client and resolve a destination

The WebGL probe precedes boot. A saved room takes precedence over an invitation in the address.

![Behaviour — Start the client and resolve a destination for enter the game](diagrams/sequence-boot.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
