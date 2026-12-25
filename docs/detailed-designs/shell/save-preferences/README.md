# Save preferences and restore a profile

## Overview

The *profile* holds the player name, settings, created athletes, career totals, campaign and lesson flag for one browser origin. Settings affect both the menus and the current match. A player can change controls during a pause and keep those bindings for the next visit.

## Description

`pot` supplies sound, picture, game and control settings. The full screen also offers credits. The in-match overlay excludes credits. The reset confirmation calls `input.defaultBindings()`, `setBindings` and `CN()`. Despite the label “Reset everything”, the operation retains athletes, records, campaign, name and tutorial progress.

`LYt.updateSettings` merges a patch into `profile.settings`. `applySettings` adjusts five volume channels, input bindings, graphics quality, reduced flashing, interface scale, alternate colors, the frame counter and live camera settings. `updateProfile` merges top-level fields. Both paths notify listeners and restart a 250 ms save timer. `pagehide` flushes pending state immediately.

| Boundary | Treatment |
|---|---|
| `sXt` and `XP` | Read `rimlight.profile.v1`. Missing or unreadable JSON yields fresh defaults. |
| `eXt` and `DS` | Examine the first 12 customs, discard invalid or colliding IDs, limit the name to 14 code units and bound integer records. |
| `Qqt` and `Jqt` | Clamp volumes and shake to 0–1 and HUD scale to 0.85–1.5. Check camera and quality choices. Migrate a recognized legacy pass and special key layout to version 2. |
| `tXt` | Filter squad IDs against available athletes and beaten IDs against courts. Discard the circuit unless the filtered active list contains three distinct IDs. |
| `nXt` | On write failure, evict `rimlight.faces.v1` and retry once. A second failure leaves changes in memory. `LYt.flush` shows one warning per app instance. |

The initial reduced-flashing default follows `prefers-reduced-motion`. The [entry page](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/index.html) checks saved master and music volume before preloading the opening track.

**Source evidence** · [`pot`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`CN`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`eXt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`Qqt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`tXt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`sXt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`nXt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`LYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9155)

**Local check.** A fresh tab started with `PLAYER 1`, automatic quality, Playmaker camera, empty totals and no campaign. Changing master volume from 100% to 95% updated both memory and storage. Reset restored 100% while preserving one game, one custom athlete and three campaign members.

**Failure check.** In a separate browser context, malformed JSON restored the default name and empty records. Simulated quota errors produced two write attempts and a visit-only warning. The edited name remained available in memory.

## Full screen

`FullscreenButton` in `ui/shared/fullscreen.js` appears on the main menu and the pause screen. It shares `GameApplication.toggleFullscreen` with the Fullscreen row in Settings > Picture. The method resolves to `true` when the browser accepts the change and `false` when it refuses, for example a controller press with no recent click or key press.

The button never stores a preference. It reads `document.fullscreenElement` on mount and after each `fullscreenchange`, so Esc, Settings and browser controls update its label. A refusal shows a status message until the next attempt or change. `document.fullscreenEnabled` decides whether the button exists.

Right reaches the button from the menu words. Left and down return to the last word through `data-left` and `data-down`. Focusing it on the pause screen clears a pending confirmation and keeps the open page.

## Diagrams

### System context

The browser keeps preferences with the origin that serves the game.

![System context for save preferences and restore a profile](diagrams/c4-context.png)

### Containers

The client saves one profile as JSON. Portraits occupy a separate disposable key.

![Containers for save preferences and restore a profile](diagrams/c4-container.png)

### Components

Loading normalizes the saved fields. The write path gives profile data priority over cached pictures.

![Components for save preferences and restore a profile](diagrams/c4-component.png)

### Class structure

The profile owns settings separately from game records. The application controls the write timer.

![Class structure for save preferences and restore a profile](diagrams/class-structure.png)

### Behaviour — Restore a saved session

A malformed profile falls back to defaults. A damaged circuit can drop out independently.

![Behaviour — Restore a saved session for save preferences and restore a profile](diagrams/sequence-restore.png)

### Behaviour — Apply and persist an edit

The UI reflects the in-memory update before the browser confirms storage.

![Behaviour — Apply and persist an edit for save preferences and restore a profile](diagrams/sequence-save.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
