# Reproduce the legacy design catalog

The [catalog](../../docs/design-catalog/README.md) contains the delivered screenshots and comparison records. These scripts read the original game and write only to the catalog and the ignored `.cache/design/` directory. Follow [issue 129](../../docs/issues/129-legacy-design-catalog.md).

## Check the published evidence

Run from the repository root in PowerShell with Node.js 22.15 or newer. Only the catalog dependencies are needed for the file checks.

```powershell
npm ci --prefix tools/design-catalog
node --test tools/design-catalog/check.test.mjs
```

The checks cover local links, project IDs, region dimensions and results, specimen crops and decoded RGBA hashes. They work offline after dependency installation. To browse the measured regions, run the following command and open [the element viewer](http://127.0.0.1:49180/elements.html).

```powershell
python -m http.server 49180 --bind 127.0.0.1 --directory docs/design-catalog
```

## Capture the legacy game

For historical reproduction only, the capture and comparison tools use the [verified reference fixture](../../frontend/README.md#historical-comparisons) outside the working tree. The published tables, viewer and screenshots work without it. Artwork preparation pins the export and stage images to separate Git revisions so later stage updates keep the historical styles and media available.

Use a clean worktree for a new run. The browser scripts replace generated evidence. Animation times, random data, GPU output and font rasterization can change across runs. The current review used Windows Chromium 161.0.8219.4, device scale 1, software WebGL and the Playwright version pinned by the frontend.

```powershell
npm ci --prefix frontend
Push-Location frontend
npx playwright install chromium
Pop-Location
node tools/design-catalog/capture.mjs shell startup local online live extras library effects
node tools/design-catalog/layers.mjs
node tools/design-catalog/capture.mjs variants responsive hover conditional
node tools/design-catalog/layers.mjs
```

The capture script starts a loopback server and visits the legacy export with its inspector enabled. It holds application animation frames during capture and stores DOM, input values, scroll positions, CSS and Web Animations timing, visible element boxes, canvas layers and PNG references. The scenario files describe the seeded saves, room fixtures, game events, forced errors, controller input and layout examples. The effects and artwork boards isolate resources using the legacy styles. The hover study drives a real pointer and preserves the matching rules in the design after the pointer leaves.

The layer pass lists unreferenced files without deleting them. Review those files and the new layers before publication. The Magic Patterns renderer reads art and fonts from a commit in this repository. Commit and push any new stage assets to the working branch before generating the design modules. Keep that commit reachable when merging.

## Update Magic Patterns

```powershell
node tools/design-catalog/prepare.mjs
node tools/design-catalog/router.mjs
```

The preparation script shares repeated markup, SVG paths and textures. Its small set of named animation offsets matches the court-card fades and ending frame observed in this capture. Recheck them when recording a new reference.

Use the [RIMLIGHT project](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ). Preserve existing frame IDs. Add new screens under the design, register their slugs and IDs in [screens.json](../../docs/design-catalog/screens.json) and regenerate the router before uploading. Each new group needs a manifest in the capture and catalog scripts. Review any intervening edits in the project before replacing files.

| Source | Magic Patterns destination |
| --- | --- |
| `tools/design-catalog/Screen.tsx` | `shared/rimlight/Screen.tsx` |
| `.cache/design/port/artwork.ts`, `patterns.ts` | Same filenames under `shared/rimlight/` |
| `.cache/design/port/<slug>.tsx` | Corresponding screen’s `index.tsx` |
| `.cache/design/port/index.tsx` | Design `x9iKQ3HmxfctP8ZjKD9rFf` → `index.tsx` |
| `.cache/design/port/placements.tsx` | Canvas `egs16TaTtTVEEhD34PxT9w` → `index.tsx` |

Type-check the project, then request a deployed preview of the design. Save its temporary URL as plain text in `.cache/design/build.txt`. Keep this file private. The permanent catalog links use the project and screen IDs.

## Review and publish

```powershell
$pages = (Get-Content -Raw docs/design-catalog/screens.json | ConvertFrom-Json).PSObject.Properties.Name
node tools/design-catalog/review.mjs @pages
node tools/design-catalog/components.mjs
node tools/design-catalog/catalog.mjs
node --test tools/design-catalog/check.test.mjs
node --test tools/design-catalog/viewer.test.mjs
```

The review opens the hosted prototype at each slug, waits for the frame, fonts, images and painting, and compares five renders with the original browser PNG. Each worker uses a fresh page per pass. The default is three workers. Set `$env:WORKERS = '1'` on a resource-constrained machine. To recheck selected designs, pass just their slugs.

The review exits with a nonzero status on **any** changed pixel or browser error. Resolve browser errors and repeat the affected captures. Inspect the first-pass difference masks in `.cache/design/diff/` for changed screens. Retain unresolved visual differences in the published report. The tables require five samples per screen and check the saved screenshot against the first sample. The comparison records use the decoded red, green, blue and alpha bytes in row order. The component audit separately replays the markup with the legacy stylesheet to associate selectors and source conditions with visible examples.

Run `npm test` from the repository root for the separate game checks. Keep the graphics-heavy checks separate from the catalog capture jobs when possible.
