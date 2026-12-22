# 127 — Move the original game to legacy

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 0.25 days

## Goal

Contributors can clone the public project, run the original game from `legacy/` and follow the source references while working in `frontend/`.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable)

## Design

- [Runtime architecture](../detailed-designs/README.md#runtime-architecture)
- [Bundle inventory](reference/bundle-inventory.md)

## Definition of done

- [x] 1. Update L1 and L2 to reference the relocated export.
- [x] 2. Journeys updated at start — N/A — no journey catalog exists.
- [x] 3. Magic Patterns design confirmed — N/A — the exported UI is unchanged.
- [x] 4. HTML mocks match the design — N/A — no mock changed.
- [x] 5. Design system updated — N/A — no styles changed.
- [x] 6. Update design links, source locations and local run instructions.
- [x] 7. Reproduce the stale inventory failure, pass `npm test` and launch a six-player match.
- [x] 8. Record completion and publish the project on [`main`](https://github.com/QuinntyneBrown/RIMLIGHT/tree/main).

## Notes

The export contains 146 files. SHA-256 checks before and after the move verified identical contents. Chromium loaded the title and six menu options, opened a Pick-up game on The Underline and paused with six athletes present.

The [JavaScript recovery backlog](README.md#javascript-recovery) remains separate. [Issue 004](004-freeze-export.md) covers the full dependency manifest and worker analysis.
