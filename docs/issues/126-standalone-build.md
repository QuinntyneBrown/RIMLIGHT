# 126 — Prove a clean standalone frontend build

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 1.5 days

## Goal

Contributors can install, test, build and run the recovered game using documented commands from a clean checkout.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-002 — Choose and leave an activity](../specs/L2.md#l2-002-choose-and-leave-an-activity)
- [L2-023 — Review results and choose the next game](../specs/L2.md#l2-023-review-results-and-choose-the-next-game)
- [L2-043 — Discover multiplayer service](../specs/L2.md#l2-043-discover-multiplayer-service)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Recover and verify JavaScript](../detailed-designs/engineering/recover-source/README.md)
- [RIMLIGHT software design](../detailed-designs/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/README.md`, `frontend/package.json`, `frontend/tests/standalone/`

**Source evidence**  Document and resource layout in `legacy/`, the new build output and the unchanged export checksums.

Document the required runtime, install, dev, test, production build and preview commands, asset provenance, dependency notices and verification limits. Ensure the built output is self-contained for local play. Keep reference captures in a separate test mode. Verify the browser can run a local game with only the frontend output directory served and no server-side game logic. Preserve the existing issue viewer and original export.

## Acceptance check

Build from a clean install, serve only the output at a nested path with no access to the original JavaScript and run title to Pick-up to results. Load a different venue and both workers, exercise offline fallback, run `npm test` and check `npm run issues`. Verify unchanged export hashes and working links to evidence.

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

- Parent epic [121 — Verify independent frontend recovery and handoff](121-frontend-verification.md).
- Depends on [125](125-source-audit.md).
- [Recovery conventions](README.md#recovery-conventions) · [Bundle inventory](reference/bundle-inventory.md).
