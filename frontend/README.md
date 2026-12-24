# RIMLIGHT frontend

The game runs from this directory. Vite uses `index.html`, `src/` and `public/`. The [license notices](public/licences.txt) ship with the client.

## Build, play and verify

Use Node.js 22.15 or newer. From the repository root, run `npm ci --prefix frontend`. Use `npm --prefix frontend run dev` to play. Build with `npm --prefix frontend run build` and serve the result with `npm --prefix frontend run preview`.

Before the first browser test, run `npx playwright install chromium` inside `frontend/`. From the root, run `npm --prefix frontend run test:isolated` to install, build and play in a temporary directory with only the standalone inputs. These commands also work in a source archive without Git history.

## Installable app

The production build includes a [manifest](public/manifest.webmanifest) and a service worker. [vite.config.js](vite.config.js) writes `sw.js` with a list and hash of the built files. Run `npm --prefix frontend run preview` and open the printed address to install the build locally. Every other host needs HTTPS. Serve `sw.js` with a short cache lifetime. See the [design](../docs/detailed-designs/shell/install-game/README.md).

Close every window of the game to move to a new build. During development, use the Vite server, which never registers the worker.

## Historical comparisons

Run `npm test` from the repository root for the regression suite. It compares the current implementation with an independent [historical export](https://github.com/QuinntyneBrown/RIMLIGHT/tree/1b9587cec2d701caa699486eba0984850add7e51/legacy). The [test fixture](tools/reference/fixture.mjs) reads the recorded bytes from the local Git object database, checks all 146 file digests, and removes its private temporary directory on normal exit. The application, guides and standalone tests never request that fixture.

A shallow clone needs the pinned commit `1b9587cec2d701caa699486eba0984850add7e51` for comparisons. Fetch the history first or set `RIMLIGHT_REFERENCE` to the absolute path of a separate copy of the archived export containing its original `index.html`. The comparison fails if a file is missing or has changed. A supplied directory stays untouched.

Run `npm --prefix frontend run reference` for the file, module and decoded worker inventory. The [declaration index](tools/reference/declarations.tsv) uses zero-based UTF-8 byte offsets. Run `node frontend/tools/recovery/inspect.mjs 038` to locate the local session code. See the [verification record](docs/verification.md), [design](../docs/detailed-designs/engineering/recover-source/README.md) and [source contribution instructions](tools/recovery/CONTRIBUTING.md).
