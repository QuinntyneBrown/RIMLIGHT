# Control an athlete during a possession

## Overview

A *possession* is the period when one side controls the ball. A *tick* is one simulation update at a nominal 60 Hz. Human and computer players supply the same movement, aim and action fields. The meaning of a button depends on possession, phase and the athlete’s current action.

## Description

**Sampling.** `H3t` separates menu actions, system actions and gameplay. `LYt.sample` looks up the slot’s current athlete, camera yaw and device. `cursorOnFloor` projects the mouse ray onto the court and clamps the result. `H3t.frame` rotates movement into court space, combines button bits and handles stick or pointer aim. `FC` bounds the two vectors and masks buttons. `sR` produces a clean sample.

**Stepping.** `uI` uses `NS` to initialize state from the configuration seed. It keeps previous and current states plus a display copy. `advance` limits elapsed work to five ticks per call, samples each local slot at the corresponding time offset and runs `RD`. `w9` blends into `view`. A paused local session returns no events. A lone unlocked slot initially follows the team’s tip-off selection, which can differ from the first drafted athlete.

**Control assignment.** `O4t` increments the tick and scales simulation time by `slow`. `N4t` copies live inputs, applies defensive switching through `P4t` and asks `l4t` to drive each uncovered athlete. Computer decisions distinguish ball handler, receiver, supporting teammate, rebounder and defender. `z4t` follows possession or the intended receiver for a lone unlocked slot. It leaves multi-human teams and locked slots alone.

| Situation | Dispatch and outcome |
|---|---|
| New action | `jft` buffers one new press plus its direction. `Jft` and `tpt` check the action window and context. |
| Ball handler | `ept` selects a finish, trick, fake, lob or pass. `yD` tests turbo and dunk eligibility, then layup range, then a jump shot. `GJ` starts the selected action. |
| Jump shot | `fft` checks release against liftoff, ideal and automatic release times. `EA` uses `pft` for the chance, factoring in movement and contest. `bJ` draws from seeded state and initializes flight. |
| Passing | `BJ` chooses a directional or explicit teammate. `Xft` releases the pass. An eligible off-ball pass or lob press calls for the ball through `ipt`. |
| Defense | `IB` maps shoot to a block attempt, trick to a dive or steal and lob to a shove. Cooldowns gate repeated attempts. |
| Ball recovery | `h4t` dispatches held or free ball motion. `V5` distinguishes a catch, rebound and change of possession. A live turnover can credit a steal. |

`lpt` processes the six athletes in alternating index order. Collision processing precedes ball motion, phase processing and automatic slot reassignment. Rendering consumes the resulting view and event list.

**Source evidence** · [`H3t`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4944) · [`uI`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`NS`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`O4t`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`N4t`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`l4t`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`Jft`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`EA`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`IB`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`V5`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234)

**Local check.** In Pick-up the initial slot controlled athlete index 1. Pause held tick 259 across samples. After resume the session reached live play and the clock counted down. Further simulation produced pass, catch, switch, steal and rebound events.

## Diagrams

### System context

Human and computer inputs converge inside one game simulation.

![System context for control an athlete during a possession](diagrams/c4-context.png)

### Containers

The client owns the play state. Saved device mappings supply the action bindings.

![Containers for control an athlete during a possession](diagrams/c4-container.png)

### Components

The local session supplies human samples. The tick fills remaining assignments before updating actions and ball motion.

![Components for control an athlete during a possession](diagrams/c4-component.png)

### Class structure

The session exposes an interpolated state. The integer athlete index connects each live slot to one of six moving bodies.

![Class structure for control an athlete during a possession](diagrams/class-structure.png)

### Behaviour — Advance a local frame

Multiple ticks can feed one display frame. Each tick assigns uncovered players to computer control.

![Behaviour — Advance a local frame for control an athlete during a possession](diagrams/sequence-step.png)

### Behaviour — Resolve a contextual action

The same shoot press can start a jump shot or a defensive block. An off-ball request takes a separate path.

![Behaviour — Resolve a contextual action for control an athlete during a possession](diagrams/sequence-action.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
