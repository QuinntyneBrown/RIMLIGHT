# Set up a Pick-up game

## Overview

Pick-up puts up to six people on one screen. Each controls a *slot*, an assignment to one athlete on one side. The draft fills two three-person teams. Computer control covers every athlete without a live human assignment.

## Description

`PN` counts connected devices. One device goes straight to `NXt` with a team-zero player. Multiple devices open `GXt`, where each device has a side and ready flag. A side holds three people. The multi-person selection advances 650 ms after all participating devices signal readiness. Second Player also exposes this screen from the draft.

`NXt` draws from built-ins and customs. With both sides occupied, the first side is random. For sides A and B, `IN` orders picks A, B, B, A, A, B. `bot` skips full teams, `Jk` rotates devices on the picking side and `pu` rejects duplicate IDs. On an empty side `yot` ranks remaining built-ins using skill, role coverage, crew and random variation. `pK` orders each human’s first pick before remaining teammates.

`qXt` saves both lineups and setup choices through `DGt.save` under `rimlight.ui.v1`. `FGt` resolves a random court at launch. `NGt` accepts saved targets of 11, 15 or 21 and clocks of 0, 12, 20 or 30 seconds. Defaults include 21, win by two, a 20 s clock, changing possession, specials and the court rule.

`LYt.configFor` resolves home IDs before away IDs. Each human gets the next index on that side. Multiple humans on a side set `lock`. A solo device entry is null so input follows the active device. `wZ` checks for six athletes and at most six slots, copies rules and merges court modifiers when enabled. `startLocal` passes the configuration to [court loading](../../presentation/load-court/README.md).

With adaptive difficulty active, `EP` substitutes `climb.level`. `OGt` adjusts only Quick games with humans on one team. A margin of at least eight or two consecutive results in the same direction changes the level. `PGt` adds 0.3 for a win or subtracts 0.4 for a loss, clamps to −0.5 through 3 and resets the streak.

**Source evidence** · [`PN`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`GXt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`NXt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`bot`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`Jk`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`pK`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`qXt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`DGt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`PGt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`wZ`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234)

**Local check.** A single keyboard opened the draft directly. Second Player and the period key exposed Arrows + numpad alongside Keyboard + mouse. All Third Rail produced Turnstile, Last Stop and Express against High Tide. The Underline opened with a 20 s clock. The 0–21 result changed the saved level from 0 to −0.4.

## Diagrams

### System context

Local players share a browser and assign available devices to sides.

![System context for set up a Pick-up game](diagrams/c4-context.png)

### Containers

Setup persists separately from the career profile. Device IDs remain in the current visit.

![Containers for set up a Pick-up game](diagrams/c4-container.png)

### Components

Side selection and drafting supply an ordered roster to the match configuration builder.

![Components for set up a Pick-up game](diagrams/c4-component.png)

### Class structure

The setup retains player devices. The simulation configuration carries slots and athlete definitions.

![Class structure for set up a Pick-up game](diagrams/class-structure.png)

### Behaviour — Draft both sides and launch

The draft chooses a human or a computer for each turn. Launch resolves the saved court choice.

![Behaviour — Draft both sides and launch for set up a Pick-up game](diagrams/sequence-draft.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)

## Controller reconnection

The exported router clears the button history on disconnect. A Start button still held on the first frame back can trigger a second join. For issue 014, the recovered router clears active gameplay input immediately and remembers the prior button levels until it samples the same browser slot and gamepad ID again. A different ID resets that history. Matching uses the browser's device identifier and slot, so two identical models on the same slot cannot always be distinguished. The tests use synthetic Gamepad frames.
