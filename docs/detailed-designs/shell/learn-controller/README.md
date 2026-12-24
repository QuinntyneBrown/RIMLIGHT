# Learn the controller

## Overview

The Controller screen shows a gamepad with a label on every control. Pressing a control lights it, explains it with and without the ball, and counts it. The screen works before a pad connects, so it also carries the pairing steps. It implements [L2-073](../../../specs/L2.md#l2-073-learn-the-controller-by-pressing-it).

The game already played with an Xbox Wireless Controller through the browser's Gamepad API. This screen adds the teaching. It adds no new input path.

## Description

| Module | Responsibility |
|---|---|
| [`screen.js`](../../../../frontend/src/ui/controller/screen.js) | Reads the pad, selects lessons, counts progress, runs Show me and handles leaving |
| [`diagram.js`](../../../../frontend/src/ui/controller/diagram.js) | Draws the pad. Places HTML label buttons over the SVG |
| [`lessons.js`](../../../../frontend/src/ui/controller/lessons.js) | Holds the explanations. Finds a control's action in the current bindings |

### Decisions

| Decision | Reason |
|---|---|
| Every pad press teaches. No pad button steers this screen. | B means Trick and Menu means Pause. The player must be able to press both without leaving. |
| Holding Menu for 0.8 seconds goes back. | A pad-only player needs one way out. A bar fills along the bottom while they hold. |
| Labels come from `getBindings().pad`, never from fixed text. | A player who moves Shoot to another button sees Shoot there. |
| Parts held on arrival stay inactive until released. | The A press that opened the screen would otherwise count. |
| Buttons press at 0.35 and release at 0.2. Sticks use 0.6 and 0.35. | A trigger or worn stick near one level would flicker. |
| Pressure and stick travel write to the DOM directly. | They change every frame. Preact renders only on a fresh press. |
| Labels are HTML buttons over an SVG. | Menu focus, pointers and screen readers reach them like any other choice. |
| Share and the Xbox button have an explanation but do not count. | The system owns them. Many browsers never report them. |

PlayStation pads swap the left stick and the D-pad. Every family uses its own button names. The drawing is original and carries no manufacturer logo.

With no pad, the same label buttons work by keyboard and pointer. The panel explains a blocked or missing Gamepad API with the existing `padAccess` value.

### Limits

Tests use a simulated Xbox Wireless Controller with the standard mapping. A physical pad over USB-C and Bluetooth needs a manual check. The game supports the standard mapping. A browser that reports another one uses the existing mapping rules in [`gamepads.js`](../../../../frontend/src/input/gamepads.js).

## Diagrams

### Components

![Components for learn the controller](diagrams/c4-component.png)

### Behaviour — Press, learn and leave

![Behaviour — Press, learn and leave for learn the controller](diagrams/sequence-press.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
