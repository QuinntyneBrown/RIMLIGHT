# RIMLIGHT

RIMLIGHT is a three-on-three street basketball game for the browser. The playable client, styles, fonts, courts, portraits and audio live in [frontend/](frontend/).

## Play RIMLIGHT

Use Node.js 22.15 or newer. From the repository root, install the dependencies once and start Vite.

```sh
npm ci --prefix frontend
npm --prefix frontend run dev
```

Open the local address printed by Vite, usually [127.0.0.1:5173](http://127.0.0.1:5173/), in a browser with WebGL 2 enabled. Press Enter at the title and choose Pick-up for a local game. Online play requires a compatible room service.

To revisit a saved profile, use the same browser, host and port. For static deployment, run `npm --prefix frontend run build` and serve only `frontend/dist/`. The game runs without Git history or an archived copy.

## Play with an Xbox controller

Connect an Xbox Wireless Controller with a USB-C cable. For Bluetooth, hold the Xbox button to turn the controller on. Hold the small pair button on its top edge until the light blinks fast, then pick Xbox Wireless Controller in your computer's Bluetooth settings.

Open the game and press any button. The browser only reveals a controller after a press. The pad then runs every menu and match.

Choose **Controller** in the main menu to learn it. Every button you press lights up and explains itself. Hold Menu to leave that screen.

| Control | With the ball | Without it |
|---|---|---|
| Left stick | Move | Move |
| X | Shoot | Block |
| A | Pass | Switch |
| B or right stick flick | Trick | Steal |
| Y | Lob | Shove |
| RT | Turbo | Turbo |
| LT | Shield | Stance |
| RB, LB | Special, next special | Special, next special |
| Right stick click | Pump fake | |
| D-pad left and right | Pass to teammate one or two | Switch to teammate one or two |
| D-pad up and down | Camera (down) | Show off (up), camera (down) |
| View, Menu | Box score, pause | Box score, pause |

Settings, Controls, Pad changes any of these.

## Install RIMLIGHT

RIMLIGHT is an installable web app. Build it and serve `frontend/dist/` over HTTPS. A loopback address such as `127.0.0.1` also works for trying it on one computer with `npm --prefix frontend run preview`. The development server does not offer installation.

- **Chrome or Edge:** choose **Install the game** in the main menu, or the install icon in the address bar.
- **iPhone or iPad:** open the game in Safari, tap Share, then **Add to Home Screen**.

Let the first visit finish loading. Local games then start without a connection. Songs become available offline after they play once. A new version takes over after you close every window of the game.

## Explore the project

- [Design system](docs/design-system/index.html) with [component catalog and tokens](docs/design-system/README.md)
- [HTML mock gallery](docs/mocks/index.html) and [state coverage](docs/mocks/README.md) for all 72 screens
- [Legacy design catalog](docs/design-catalog/README.md) with Magic Patterns links, screenshots and visual comparisons
- [Requirements](docs/specs/L1.md) and [acceptance criteria](docs/specs/L2.md)
- [Software design and diagrams](docs/detailed-designs/README.md)
- [JavaScript recovery backlog](docs/issues/README.md#javascript-recovery) and [bundle inventory](docs/issues/reference/bundle-inventory.md)
- [Bundled library and font notices](frontend/public/licences.txt)

Follow the [frontend setup](frontend/README.md) for the standalone browser checks and full historical comparison suite. Run `npm run issues` to browse the Markdown backlog at [127.0.0.1:4321](http://127.0.0.1:4321/). Run `python tools/design-system/serve.py` to open the [design system](http://127.0.0.1:49181/) and [mock gallery](http://127.0.0.1:49181/docs/mocks/index.html).
