# Follow the match and replay highlights

## Overview

The match view renders a court, six animated athletes and a ball. The heads-up display (HUD) overlays the score, clock, labels and prompts. A *highlight* is a short interval of recent play that the camera can show again from recorded state. An animation beat marks a physical action, such as landing, that can trigger sound or vibration.

## Description

`LYt.matchFrame` takes system actions, advances the session and passes its view and events to `iGt.frame`. The view updates poses, places the camera, sets court facts and renders through `cGt`. `wxt` supports Playmaker, Street, Broadcast, Baseline and Rooftop with near, normal or far distance. Camera cycling persists through `updateSettings`. `iGt.applySettings` also controls shake, flash intensity, shot meter and team lights.

`Tqt` initializes the display when the configuration reference changes. `b$t` owns the scoreboard. `K$t` tracks athlete indicators, `q$t` schedules callouts and `nWt` selects teaching prompts. `Rqt` coordinates commentary. Holding the statistics action exposes the live breakdown. `KWt` provides pause, box score, moves and settings. `gqt` displays the end summary. Resize and accessibility settings change HUD scale, colors and motion.

`d8t.unlock` opens or resumes a Web Audio context after input. `qgt` connects the audio engine to loaded sounds, the music collection and playback control. `LYt` sends match events and animation beats separately. Its audio update includes court excitement, darkness, playback speed, camera focus and pause. `rumble` checks the vibration preference before targeting local devices.

`JHt.push` records state and events in `NV`. The rolling buffer holds 300 samples. A second buffer holds 180 samples for a retained candidate. Candidate selection weighs timing and size, saves some moments for a later score and gives a win its own selection path. Ordinary candidates require local non-practice play. `iGt.startReplay` samples a separate `tapeView`. `frame` replays events between sample times. Local session advancement stops during playback. An online session continues advancing.

Recorded events still feed sound. The application suppresses live UI event delivery and rumble during replay. `iGt.excite` excludes replay events from the specials tally and best run. `skipReplay` and normal completion both call `stopReplay`, reset animation and beat state, and restore the live view on the following frame.

**Source evidence** · [`LYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9155) · [`iGt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`wxt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L5036) · [`Tqt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`JHt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`NV`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`d8t`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950) · [`qgt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4950)

**Local check.** The Underline showed the two crew names, the target, the clock and the special selector. Pause exposed Box score, Moves and Settings. Highlight selection and device feedback follow the bundle. The accelerated finish bypassed most display frames.

## Diagrams

### System context

The same match state feeds the 3D scene, overlays, sound and controller feedback.

![System context for follow the match and replay highlights](diagrams/c4-context.png)

### Containers

The browser loads music from the export. Highlight playback uses session memory.

![Containers for follow the match and replay highlights](diagrams/c4-container.png)

### Components

The view chooses live or recorded state before rendering. The application routes feedback to audio and HUD consumers.

![Components for follow the match and replay highlights](diagrams/c4-component.png)

### Class structure

The replay controller owns a rolling tape and a second buffer for a retained moment. Camera and tally state belong to the view.

![Class structure for follow the match and replay highlights](diagrams/class-structure.png)

### Behaviour — Render one live frame

A display frame combines session events with animation beats before updating the overlays.

![Behaviour — Render one live frame for follow the match and replay highlights](diagrams/sequence-feedback.png)

### Behaviour — Play and skip a highlight

The replay reads from a separate state copy. The local session resumes after playback ends.

![Behaviour — Play and skip a highlight for follow the match and replay highlights](diagrams/sequence-replay.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
