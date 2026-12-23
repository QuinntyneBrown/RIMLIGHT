# Score a basket and finish a game

## Overview

A made basket changes the score, the scoring run and the next possession. The *target* is the configured winning score. With win by two enabled, a one-point lead at the target extends play up to a fixed cap. The results screen summarizes the game and routes the player back to the active mode.

## Description

`Mut` handles six phases. `Yb` resets the phase timer, increments the play counter and emits a phase event. The ball has its own mode, so a pass can cross a phase boundary.

| Phase | Transition |
|---|---|
| `Intro` | Enter `TipOff` after 4 s or after 0.4 s when all live slots are ready and at least one exists. |
| `TipOff` | `vut` tosses the ball. A successful tip or a loose-ball fallback starts `Live` through `N7`. |
| `Live` | `kut` counts down a configured clock during held balls and passes outside practice. `TC` protects qualifying attempts. Expiry emits `shotClock`, charges a turnover and inbounds to the opponent. |
| `Scored` | After the scoring delay, `Kb` selects the opponent unless winner’s ball or the practice exception retains possession. |
| `Inbound` | `JZ` sets the side and clock. A received feed or loose ball restores live play. After 7 s a non-pass can force the restart. |
| `GameOver` | The simulation holds the winner. `LYt.matchFrame` waits for the replay and result delay before reporting. |

`EA` values a jumper from the takeoff position. A distance beyond the 6.2 m arc earns two points, otherwise one. `yut` resolves scorer, base value, [special bonuses](../activate-special/README.md) and assist. It updates `score`, `run` and athlete statistics, banks charge and emits `score`. `V5` resets possession on a defensive rebound. An offensive rebound raises a positive clock to at least 12 s.

`F7` excludes practice. The scoring side wins at or above target when win by two is off, the lead reaches two or the score reaches target plus nine. At target 21, 21–20 continues and 30–29 ends. Otherwise `SB` checks whether the side has moved within one or two base points of victory.

`LYt.matchFrame` reports once after 4.6 s of non-replay game-over time. A fresh shoot, pass or trick press after 2.5 s shortens the wait. `record` skips practice, tutorial and sessions without local slots. It counts all athlete points, dunks and broken ankles on locally represented sides. It credits a win only if the local slots represent exactly one side and that side won.

`Tqt` supplies results to `uYt`. Run it back calls `restart` with the existing setup, a new seed and a reset view. Change crews clears the quick draft. Other routes return to the menu, campaign, gym or online flow.

**Source evidence** · [`Mut`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`kut`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`V5`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`yut`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`F7`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`SB`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`LYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9155) · [`Tqt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`uYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074)

**Local check.** Accelerated advancement of the exported local session with neutral inputs reached `GameOver` at 0–21. The results offered Run it back, Change crews and Walk home. Reload retained one game and zero wins.

## Diagrams

### System context

The match updates a local record only when the session includes local participants.

![System context for score a basket and finish a game](diagrams/c4-context.png)

### Containers

The score lives in the session. Selected totals outlive the match in the profile.

![Containers for score a basket and finish a game](diagrams/c4-container.png)

### Components

Phase logic and scoring run inside the simulation. The frame loop decides when to report and display the result.

![Components for score a basket and finish a game](diagrams/c4-component.png)

### Class structure

A session owns six lines of statistics. The reporting latch belongs to the live match wrapper.

![Class structure for score a basket and finish a game](diagrams/class-structure.png)

### Behaviour — Resolve a score or a violation

A make evaluates victory immediately. An unprotected clock violation sends the other team to inbound.

![Behaviour — Resolve a score or a violation for score a basket and finish a game](diagrams/sequence-score.png)

### Behaviour — Report once and route the result

The reporting flag prevents duplicate records on successive frames. A rematch reuses the view.

![Behaviour — Report once and route the result for score a basket and finish a game](diagrams/sequence-report.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
