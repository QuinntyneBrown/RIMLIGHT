# RIMLIGHT

RIMLIGHT is a three-on-three street basketball game for the browser. The playable export lives in [legacy/](legacy/). Work on recovering readable JavaScript modules will take place in [frontend/](frontend/).

## Run the original game

From the repository root, serve the export with Python 3.

```sh
python3 -m http.server 0 --bind 127.0.0.1 --directory legacy
```

Open the local URL printed by Python in a browser with WebGL 2 enabled. Press Enter at the title and choose Pick-up for a local game. Online play requires a compatible room service, which the export does not include.

Port `0` lets Python choose an available port. To revisit a saved profile, replace `0` with the port from your first session and use the same browser and address.

## Explore the project

- [Requirements](docs/specs/L1.md) and [acceptance criteria](docs/specs/L2.md)
- [Software design and diagrams](docs/detailed-designs/README.md)
- [JavaScript recovery backlog](docs/issues/README.md#javascript-recovery) and [bundle inventory](docs/issues/reference/bundle-inventory.md)
- [Bundled library and font notices](legacy/licences.txt)

Run `npm test` to check the export and its documented JavaScript hashes. Run `npm run issues` to browse the Markdown backlog at [http://127.0.0.1:4321/](http://127.0.0.1:4321/). Both commands use Node.js 18 or newer and require no dependency installation.
