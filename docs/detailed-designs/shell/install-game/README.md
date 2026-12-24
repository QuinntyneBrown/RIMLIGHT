# Install the game and play offline

## Overview

RIMLIGHT is an installable web app. The browser can put it on a desktop or home screen, where it opens full screen in landscape. After one complete visit it starts without a connection. It implements [L2-074](../../../specs/L2.md#l2-074-install-the-game-and-open-it-offline).

## Description

| Part | Responsibility |
|---|---|
| [`manifest.webmanifest`](../../../../frontend/public/manifest.webmanifest) | Name, icons, landscape and full screen. All addresses are relative. |
| [`offlineWorker`](../../../../frontend/vite.config.js) | Build plugin. Writes `sw.js` with the file list and a hash of all content. |
| [`service-worker.js`](../../../../frontend/src/pwa/service-worker.js) | Stores the app, answers requests and replaces old versions |
| [`install.js`](../../../../frontend/src/pwa/install.js) | Registers the worker in production. Keeps the browser's install offer for the menu. |

### Decisions

| Decision | Reason |
|---|---|
| Store the whole app at installation, except music. | All ten courts work offline. The music alone is 24 MB. |
| Store each track after its first play. | Songs the player has heard return offline. |
| Never call `skipWaiting`. | The game loads courts and motion data on demand. A running page must never receive files from another build. |
| Fail the installation when one file is missing. | The old version stays complete and in charge. |
| Put the worker scope in each cache name. | Several games can share an origin. Cleanup touches only this deployment. |
| Match without `Vary`. | A host may add `Vary: Origin` to modules. Their content is the same. |
| Register after `load`. | The visible game gets the connection first. |
| Show Install the game only while the browser holds an offer. | Safari and Firefox give no prompt. A dead button would mislead. |

A worker needs HTTPS or a loopback address. Embedded or private pages can refuse one. The game then keeps loading from the network. The development server never registers a worker.

Online play still needs a connection. Browsers may remove stored files when a device runs out of space.

### Limits

Checked in Chromium on a nested address with the server stopped. Installation on Windows, Android, iPhone and iPad needs a manual check. The project has no public address of its own, so this change does not deploy one.

## Diagrams

### Components

![Components for install the game](diagrams/c4-component.png)

### Behaviour — First visit, offline start and update

![Behaviour — First visit, offline start and update for install the game](diagrams/sequence-update.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
