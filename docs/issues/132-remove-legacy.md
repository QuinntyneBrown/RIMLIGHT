# 132 — Remove the legacy export from the working tree

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can run RIMLIGHT from the frontend alone. Reviewers can open the galleries and contributors can check regressions after the original export leaves the working tree.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-023 — Review results](../specs/L2.md#l2-023-review-results-and-choose-the-next-game)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable)

## Design

- [Recover and verify JavaScript](../detailed-designs/engineering/recover-source/README.md)

## Definition of done

- [x] 1. Update L1-016 and L2-072 for a standalone working tree.
- [x] 2. N/A — the repository has no journey catalog and this change preserves game flows.
- [x] 3. N/A — no change to screen designs or Magic Patterns files.
- [x] 4. Keep the existing mock states usable with frontend artwork.
- [x] 5. Keep both themes and local fonts available without the export.
- [x] 6. Document the boundary between the playable client and historical comparisons.
- [x] 7. Demonstrate failure first, then pass acceptance tests, Playwright CLI checks and `npm test`.
- [x] 8. Record results and push this slice to `main`.

## Notes

This supersedes the working-tree location in [127](127-move-legacy-export.md) and the retention instruction in [126](126-standalone-build.md). The recovery point is [the last checkout before removal](https://github.com/QuinntyneBrown/RIMLIGHT/tree/1b9587cec2d701caa699486eba0984850add7e51/legacy). The original evidence and the current game remain independently testable.

The [acceptance tests](../../tools/standalone.test.mjs) first failed on the root export and on references to its images and font declarations. The frontend already contained identical copies of all 40 images, 69 audio files, nine font files and the licence notice. The guides now use those files.

## Browser verification

All 153 production files matched the isolated build captured before removal, byte for byte. The development server loaded `src/main.js`. Playwright CLI exercised the settings tabs, name and reset dialogs, credits, phone rotation prompt and Open Gym. The browser loaded all ten courts in turn with six athletes each. Every court advanced the simulation and produced nonuniform pixels with no WebGL errors.

Playwright CLI exercised the production build in a fresh Chromium profile with WebGL 2. All six main menu choices opened. Online displayed the local fallback. The Pick-up run drafted six players, set the target to eleven, opened The Underline, paused and resumed. The check accelerated the simulation with neutral player input, then waited for the results screen. The final score was 0–11. Reloading preserved the single recorded game. The browser recorded no failed resources or requests to the removed folder.

The browser followed the gallery links to all 720 states and 85 design-system pages, plus the screen gallery itself. The run alternated light and dark themes at 768 and 1280 CSS pixels. It decoded 3,477 images and loaded Archivo Variable and Sedgwick Ave Display. The issue viewer opened this record and the element viewer returned 260 regions for “dunk”.

The existing comparison tests exposed two timing problems before removal. The live frame comparison now starts both rehearsals on the same controlled clock. The maximum observed error across 8 × 8 tiles fell below the unchanged limit of two. The standalone test runs the production match loop for up to five simulated seconds to reach results. Neither change alters gameplay.

## Independent build

With `RIMLIGHT_REFERENCE` pointing to a nonexistent directory, `npm --prefix frontend run test:isolated` passed all three checks. The build used only the entry page, package files, Vite configuration, source and public assets. Browser checks covered failed module recovery, both workers, local play through results, a second venue, two rotations through all ten courts and graphics context restoration.

On 23 December 2026, `npm test` passed all four repository checks and all 224 frontend checks with zero skips. The eight catalog, viewer and video checks also passed. The asset comparison retained the saved Magic Patterns captures and measurements. Multiplayer verification covers the server-unavailable path and controlled peers. A live room service and physical controllers were outside the run.
