# Create and manage a custom athlete

## Overview

A custom athlete combines appearance, abilities and signature moves under a stable `custom-` ID. The editor keeps unfinished changes in a draft. A saved athlete becomes available to the Locker, local draft, practice and eligible campaign selections.

## Description

`XVt` opens the selected definition or generates one with `SK`. Each edit clones the working object. Changes to the same control less than 900 ms apart share an undo entry. The stack retains 60 entries. `mVt` randomizes one section. The full randomizer keeps the ID. Back with pending history opens a discard prompt.

`DS` checks allowed fields, normalizes text to NFC, folds whitespace and verifies enumerations and colors. It bounds body proportions and rounds each of ten ratings into 15–95. A sum above 640 fails validation. The editor shows the first error and retains the draft. Success replaces the matching ID or appends a definition through `LYt.updateProfile`.

`NVt` creates a twin through `VXt` and stores it **before** opening the copy for editing. The Locker caps creation and copying at 12. Confirmed removal filters the ID from `customs`. Membership anywhere in the current campaign squad also clears the whole circuit, including its bench and victories.

`Ry` builds a cache key from ID and a hash of hand, appearance and body. `LYt.pose` processes queued portraits through `AYt.photo`. During an active match only participating athletes in the introduction qualify. `oXt` stores the profile’s images in `rimlight.faces.v1`. `iXt` restores matching image data URLs shorter than 300,000 characters. A cache miss initially returns an empty string.

**Source evidence** · [`XVt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`DS`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L4234) · [`NVt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`VXt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`Ry`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`iXt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`oXt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074)

**Local check.** Somebody new opened the body editor. Send them out saved the generated athlete, created a portrait cache entry and returned to the Locker.

## Diagrams

### System context

The browser stores each athlete definition and a replaceable preview image.

![System context for create and manage a custom athlete](diagrams/c4-context.png)

### Containers

The profile owns the playable definition. The image key accelerates future visits.

![Containers for create and manage a custom athlete](diagrams/c4-container.png)

### Components

The editor validates drafts before saving. Copy and removal originate in the close-up panel.

![Components for create and manage a custom athlete](diagrams/c4-component.png)

### Class structure

The draft carries a full definition. Only appearance inputs affect the portrait hash.

![Class structure for create and manage a custom athlete](diagrams/class-structure.png)

### Behaviour — Validate and save the draft

An error leaves the editor open. A successful save schedules persistence and portrait work independently.

![Behaviour — Validate and save the draft for create and manage a custom athlete](diagrams/sequence-save.png)

### Behaviour — Copy or release an athlete

Copying commits a new ID immediately. Releasing a campaign member clears the circuit in the same profile patch.

![Behaviour — Copy or release an athlete for create and manage a custom athlete](diagrams/sequence-remove.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
