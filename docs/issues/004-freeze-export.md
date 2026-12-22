# 004 — Record the export and recovery boundaries

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

Maintainers can identify the exact reference build and spot changes to any of its files before recovery begins.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Recover and verify JavaScript](../detailed-designs/engineering/recover-source/README.md)
- [RIMLIGHT software design](../detailed-designs/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)

## Recovery work

**Proposed location**  `frontend/tools/reference/`

**Source evidence**  `legacy/index.html`, `legacy/licences.txt`, all 23 `legacy/assets/*.js` files and the two worker sources inside `legacy/assets/index-7IR6YfCS.js`.

Generate a reproducible, read-only manifest with file sizes, digests, static and lazy imports, entry exports, worker strings and asset paths. Recheck the linked inventory, including files loaded only after a menu choice. Classify game logic, library code, generated glue and authored data separately. Record the missing source maps and uncertain original names. Extend the root `npm test` suite with the inventory checks and keep `npm run issues` intact.

## Acceptance check

Run discovery twice against the export and compare results. In a temporary copy remove one court and change one worker byte. Report the missing path and changed region, and verify the actual export stays identical.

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
- Start here. No other recovery issue is required.
- [Recovery conventions](README.md#recovery-conventions) · [Bundle inventory](reference/bundle-inventory.md).
