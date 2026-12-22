# 008 — Restore the rendering and UI dependencies

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Menus mount and the renderer draws with compatible, identifiable third-party libraries.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)

## Design

- [Recover and verify JavaScript](../detailed-designs/engineering/recover-source/README.md)
- [RIMLIGHT software design](../detailed-designs/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)

## Recovery work

**Proposed location**  `frontend/package.json`, `frontend/src/platform/`

**Source evidence**  Three revision `oz="187"`, `J2t`, postprocessing passes `F4t` through `$4t`, the Preact runtime and hooks before `MGt`, and `legacy/licences.txt`.

**Start at**  `oz` in `legacy/assets/index-7IR6YfCS.js`, line 6, UTF-8 byte 1369.

Resolve and pin compatible Three.js, addon and Preact packages from the export evidence. Match the observed revision and verify uncertain versions through behavior. Separate game shader patches from upstream code. Keep notices and avoid a second renderer instance across lazy imports. Document any local differences.

## Acceptance check

Render and unmount a stateful Preact component with hooks. Draw a test scene with and without the antialiasing pass, resize and dispose it twice. Verify a lazy module shares the same Three constructors and importing a library never instantiates the game.

## Definition of done

- [ ] 1. L1/L2 requirements added or updated
- [ ] 2. Journeys updated at start — N/A — this repository has no journey catalog.
- [ ] 3. Magic Patterns design confirmed (UI) — N/A — the existing export defines the appearance.
- [ ] 4. HTML mocks match the design (UI) — N/A — compare directly with the running export.
- [ ] 5. Design system updated (UI) — N/A — no visual design change is planned.
- [ ] 6. Detailed design written
- [ ] 7. Acceptance tests written and failing, then passing; `npm test` green
- [ ] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

- Parent epic [003 — Establish the JavaScript recovery workflow](003-frontend-foundation.md).
- Depends on [007](007-recover-modules.md).
- [Recovery conventions](README.md#recovery-conventions) · [Build helpers and catalog](reference/bundle-inventory.md#build-helpers-and-catalog).
