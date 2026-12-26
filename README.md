# RIMLIGHT

RIMLIGHT is a three-on-three street basketball game for the browser. The playable client, styles, fonts, courts, portraits and audio live in [frontend/](frontend/).

## Play RIMLIGHT

Use Node.js 22.15 or newer. From the repository root, install the dependencies once and start Vite.

```sh
npm ci --prefix frontend
npm --prefix frontend run dev
```

Open the local address printed by Vite, usually [127.0.0.1:5173](http://127.0.0.1:5173/), in a browser with WebGL 2 enabled. Press Enter at the title and choose Pick-up for a local game. The Vite server has no rooms, so use the server below to play online.

## Play online

```sh
npm run build
npm start
```

Everybody opens the address it prints and chooses Online. Devices must be able to reach this computer, for example on the same network. Set `PORT` to change the port from 8080.

To revisit a saved profile, use the same browser, host and port. For static deployment, run `npm --prefix frontend run build` and serve only `frontend/dist/`. The game runs without Git history or an archived copy.

## Install on a Mac

Run `npm run install:local` from the repository root to build the game and install it at [https://rimlight.local](https://rimlight.local/). Run it again to install a newer build. The game then starts at login and does not need the checkout.

The first run opens two macOS dialogs: one to trust the certificate and one for an administrator password. The [local install guide](tools/local/README.md) lists what is added. Run `npm run uninstall:local` to remove it.

## Explore the project

- [Design system](docs/design-system/index.html) with [component catalog and tokens](docs/design-system/README.md)
- [HTML mock gallery](docs/mocks/index.html) and [state coverage](docs/mocks/README.md) for all 71 screens
- [Legacy design catalog](docs/design-catalog/README.md) with Magic Patterns links, screenshots and visual comparisons
- [Requirements](docs/specs/L1.md) and [acceptance criteria](docs/specs/L2.md)
- [Software design and diagrams](docs/detailed-designs/README.md)
- [JavaScript recovery backlog](docs/issues/README.md#javascript-recovery) and [bundle inventory](docs/issues/reference/bundle-inventory.md)
- [Bundled library and font notices](frontend/public/licences.txt)

Follow the [frontend setup](frontend/README.md) for the standalone browser checks and full historical comparison suite. Run `npm run issues` to browse the Markdown backlog at [127.0.0.1:4321](http://127.0.0.1:4321/). Run `python tools/design-system/serve.py` to open the [design system](http://127.0.0.1:49181/) and [mock gallery](http://127.0.0.1:49181/docs/mocks/index.html).
