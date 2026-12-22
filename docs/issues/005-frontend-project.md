# 005 — Set up a runnable JavaScript frontend

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 1.5 days

## Goal

Contributors can start, build and test a readable JavaScript project without replacing the supplied game.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Recover and verify JavaScript](../detailed-designs/engineering/recover-source/README.md)
- [RIMLIGHT software design](../detailed-designs/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)

## Recovery work

**Proposed location**  `frontend/package.json`, `frontend/index.html`, `frontend/src/main.js`

**Source evidence**  Root `package.json`, `legacy/index.html`, Vite preload helpers `__vite__mapDeps` and `mc`.

**Start at**  `__vite__mapDeps` in `legacy/assets/index-7IR6YfCS.js`, line 1, UTF-8 byte 6.

Create a small ES module project with a lockfile, dev server, production build, preview and test commands. Use ordinary `.js` files. Reproduce the document containers and noscript fallback. Keep generated output out of source control. Extend the root `npm test` command to run the frontend suite and preserve `npm run issues`.

## Acceptance check

From a clean install, load both dev and built shells over loopback. Assert the splash, canvas, UI root and error panel exist exactly once, JavaScript-disabled users see the fallback and no original script is fetched. Demonstrate a failing test and a green rerun.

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
- Depends on [004](004-freeze-export.md).
- [Recovery conventions](README.md#recovery-conventions) · [Build helpers and catalog](reference/bundle-inventory.md#build-helpers-and-catalog).
