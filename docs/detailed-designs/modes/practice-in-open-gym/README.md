# Practice in Open Gym

## Overview

Open Gym provides a guided lesson, a free practice session called Shoot Around and a reference called The Moves. The lesson runs the same simulation as a match. A separate coach observes movement and events to decide when to advance.

## Description

`EVt` initially focuses the lesson until `profile.tutorialDone` is true. `LVt` reads move categories from `m7` and labels actions from the active device and `getBindings()`. The export previews a short list on the Moves row in Pause. Back from that preview resumes play. To meet L2-037, the recovered Pause menu preserves the preview on focus and opens the nine-page guide on selection. Back from the guide returns to the Moves row and leaves the local session paused. Both paths read current bindings. See [Pause menu](../../../../frontend/src/ui/match/pause/menu.js) and [Open Gym checks](../../../../frontend/tests/modes/gym.test.mjs).

**Shoot Around.** `CVt` reads the last athlete ID from `rimlight.gym`. `EVt` checks the roster and customs, defaults to the second built-in athlete and starts on The Underline. `_it` fills the chosen athlete’s side with two crew members and finds a different opposing crew, preferring the selected court’s residents. `Lit` starts `practice` with one human. The clock stays at zero and the score cannot end play.

**The lesson.** `uot` opens The Underline with house rules off. `Yqt.begin` selects the step list from the configuration. `look` tracks the controlled athlete and measures movement during live play. `onEvent` observes catches, releases, tricks and defensive outcomes. `count` keeps the highest progress and pauses 1.15 s at completion.

| Segment | Steps in order | Prompt timing |
|---|---|---|
| `_8` with practice enabled | Walk, run, shoot, pass, chain three tricks, dunk, complete a lob, activate a special | Nudge after 26 s, advance after 95 s |
| `nK` with opponents active | Hold stance, steal or intercept, block or contest a release | Nudge after 13 s, advance after 42 s |

The coach pauses step timing while paused or outside eligible phases. During defense it also waits through own possession after a short transition. Completing offense schedules a second `tutorial` configuration. Completing defense or reaching tutorial results calls `finish`. Graduation saves `tutorialDone`, quits and returns to the gym. The pause action Skip class calls `quit` directly. `LYt.record` excludes both practice and tutorial modes.

**Source evidence** · [`EVt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`LVt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`CVt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`_it`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`Lit`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`uot`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`Yqt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`KWt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074)

**Local check.** Shoot Around opened with Lanes, Cannonball and Whistle against Third Rail. The selected ID persisted as `lanes`. The lesson showed Walk around with W, A, S and D on The Underline. Confirming Skip class left `tutorialDone` false.

## Diagrams

### System context

The coach responds to movement and match events from the active device.

![System context for practice in Open Gym](diagrams/c4-context.png)

### Containers

The client stores the last practice athlete separately from the lesson completion flag.

![Containers for practice in Open Gym](diagrams/c4-container.png)

### Components

The gym dispatches either a local session or a control reference. Only a tutorial attaches the step observer.

![Components for practice in Open Gym](diagrams/c4-component.png)

### Class structure

Each step uses a target count and a measurement or event callback. The coach resets when the configuration changes.

![Class structure for practice in Open Gym](diagrams/class-structure.png)

### Behaviour — Progress from offense to defense

The coach accepts measured progress and matching events. A timeout also advances a stalled step.

![Behaviour — Progress from offense to defense for practice in Open Gym](diagrams/sequence-lesson.png)

### Behaviour — Start a free practice

The selected athlete determines the two teammates. A court selection influences the opponents.

![Behaviour — Start a free practice for practice in Open Gym](diagrams/sequence-shoot-around.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
