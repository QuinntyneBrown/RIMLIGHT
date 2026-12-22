# 003 — Establish the JavaScript recovery workflow

**Status:** Open · **Type:** Epic · **Journey:** n/a · **Effort:** 10 days

## Goal

Developers can run a new `frontend/` project, trace recovered code to the supplied export and detect changes in observable behavior.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [RIMLIGHT software design](../detailed-designs/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Child issues

- [ ] [004 — Record the export and recovery boundaries](004-freeze-export.md) · 1 day
- [ ] [005 — Set up a runnable JavaScript frontend](005-frontend-project.md) · 1.5 days
- [ ] [006 — Compare the export and frontend in isolated browsers](006-compare-builds.md) · 2 days
- [ ] [007 — Map minified bindings to readable modules](007-recover-modules.md) · 2 days
- [ ] [008 — Restore the rendering and UI dependencies](008-restore-libraries.md) · 2 days
- [ ] [009 — Restore media paths and style loading](009-serve-assets.md) · 1.5 days

## Notes

Run the frontend independently, exercise both versions in separate browser contexts and show that a changed fixture fails comparison. Keep the export in `legacy/` untouched throughout recovery.

The 6 child issues total 10 days. Follow the [recovery conventions](README.md#recovery-conventions) and the [bundle inventory](reference/bundle-inventory.md).
