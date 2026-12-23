# RIMLIGHT

RIMLIGHT is a three-on-three street basketball game for the browser. The playable export lives in [legacy/](legacy/). The recovered client and its run instructions are in [frontend/](frontend/). Independent review is in progress.

## Run the original game

From the repository root, serve the export with Python 3.

```sh
python3 -m http.server 0 --bind 127.0.0.1 --directory legacy
```

Open the local URL printed by Python in a browser with WebGL 2 enabled. Press Enter at the title and choose Pick-up for a local game. Online play requires a compatible room service, which the export does not include.

Port `0` lets Python choose an available port. To revisit a saved profile, replace `0` with the port from your first session and use the same browser and address.

## Explore the project

- [Design system](docs/design-system/index.html) with [component catalog and tokens](docs/design-system/README.md)
- [HTML mock gallery](docs/mocks/index.html) and [state coverage](docs/mocks/README.md) for all 71 screens
- [Legacy design catalog](docs/design-catalog/README.md) with Magic Patterns links, screenshots and visual comparisons
- [Requirements](docs/specs/L1.md) and [acceptance criteria](docs/specs/L2.md)
- [Software design and diagrams](docs/detailed-designs/README.md)
- [JavaScript recovery backlog](docs/issues/README.md#javascript-recovery) and [bundle inventory](docs/issues/reference/bundle-inventory.md)
- [Bundled library and font notices](legacy/licences.txt)

Follow the [frontend setup](frontend/README.md) before running `npm test` to check the export, its JavaScript hashes and the recovered game. Run `npm run issues` to browse the Markdown backlog at [http://127.0.0.1:4321/](http://127.0.0.1:4321/). The viewer uses Node.js 18 or newer and requires no dependency installation.
