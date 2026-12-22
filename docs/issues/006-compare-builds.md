# 006 — Compare the export and frontend in isolated browsers

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Reviewers can replay the same actions on both builds and see the first meaningful difference.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-002 — Choose and leave an activity](../specs/L2.md#l2-002-choose-and-leave-an-activity)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Recover and verify JavaScript](../detailed-designs/engineering/recover-source/README.md)
- [RIMLIGHT software design](../detailed-designs/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)

## Recovery work

**Proposed location**  `frontend/tests/reference/`

**Source evidence**  `legacy/index.html`, `?inspect`, `window.app`, `LYt` and the evidence notes in L2.

**Start at**  `LYt` in `legacy/assets/index-7IR6YfCS.js`, line 9155, UTF-8 byte 3803894.

Serve the unmodified export and frontend on separate loopback origins. Drive them with Playwright using disposable profiles, fixed viewport, clock, setup, inputs and seed where available. Capture routes, scores, storage changes, event order, network failures and focused screenshots. Keep inspection and fault injection test-only. Store the build fingerprint, fixture version, viewport, browser and initial profile with each recording.

## Acceptance check

Record two consistent export runs from a fresh profile to the menu and a no-WebGL run. Check the new shell only at the steps it implements. Compare a deliberately changed snapshot and confirm the report names the failing step, expected value and actual value.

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
- Depends on [005](005-frontend-project.md).
- [Recovery conventions](README.md#recovery-conventions) · [Stage and application entry](reference/bundle-inventory.md#stage-and-application-entry).
