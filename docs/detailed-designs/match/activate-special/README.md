# Chain tricks and activate a special

## Overview

Each side has two energy balances. *Charge* is temporary credit at risk on the current possession. *Volt* is banked energy that powers a team special. Lights Out names both the rules toggle and the first of five special choices.

## Description

`tJ` chooses a trick from movement relative to the hoop, hand, turbo, available energy and chain history. `Put` resets the chain to one for a repeated trick. A different move extends it. Turbo is the athlete’s individual sprint and move reserve. `Eut` weights repeats and links. `Cut` tests for a rival within 2.8 court units. Without one, the trick earns 30% of its normal charge.

`sD` adds style and accumulates charge up to 0.30. `uf` awards immediate credit for actions such as blocks and assists. Both apply the gain scale, crew effects and court modifier through `HZ`. `hut` banks charge on a score. `WZ` calls `nD` on a turnover, clearing charge and offering 40% to the other side. A change of possession by defensive rebound clears charge without that transfer.

`Wy` caps volt at 1 and boosts gains by 20% per point behind, up to eight points. It suppresses gains for a team using a timed power. On reaching full volt it emits `voltFull` and chooses for an all-computer side. `Vft` cycles the five options. `opt` tests live play, no active timed special, full volt and team control of a held ball or pass.

| Selection | Base effect before court and athlete modifiers |
|---|---|
| Lights Out | `uut` starts 12 s of darkness with unlimited turbo and two extra points per basket. |
| Heat Wave | 15 s of shooting help and one extra point per basket |
| Big Air | 15 s of enhanced jumping and dunking with two extra points for a dunk finish |
| Deep Freeze | 15 s of reduced rival speed, jumping and shooting |
| Earthquake | Immediate knockdown or trip for eligible opponents. Retains 0.58 volt and opens a 3.2 s rush window. |

`Yft` restores team turbo and routes activation. `iD` applies duration modifiers. `fut` and `dut` drain timed powers during live play and defer expiration through protected attempts. A qualifying steal or block calls `rD`. `aD` or `oD` ends the rival effect and offers 0.25 volt to the stopping side through `Wy`.

**Source evidence** · [`tJ`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`Put`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`Eut`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`sD`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`Wy`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`hut`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`nD`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`opt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`Yft`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`rD`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234)

**Local check.** The accelerated Pick-up run emitted `trick`, `chargeBank`, `voltFull`, `special` and `specialEnd`. The numeric effects and disruption branches come from the simulation functions.

## Diagrams

### System context

A player builds energy in possession and spends it for the whole side.

![System context for chain tricks and activate a special](diagrams/c4-context.png)

### Containers

Court data supplies gain and duration modifiers. The two energy balances remain in the running session.

![Containers for chain tricks and activate a special](diagrams/c4-container.png)

### Components

Tricks create charge. Banking, direct awards and turnover transfers converge on the same volt accumulator.

![Components for chain tricks and activate a special](diagrams/c4-component.png)

### Class structure

Two indexed arrays track team balances. Separate fields identify the side and remaining duration of an active effect.

![Class structure for chain tricks and activate a special](diagrams/class-structure.png)

### Behaviour — Bank or surrender charge

The turnover path transfers part of the balance. A defensive rebound clears it without transferring a share.

![Behaviour — Bank or surrender charge for chain tricks and activate a special](diagrams/sequence-charge.png)

### Behaviour — Activate or interrupt a special

Earthquake resolves immediately. A timed power remains active until expiry or a defensive stop.

![Behaviour — Activate or interrupt a special for chain tricks and activate a special](diagrams/sequence-activate.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
