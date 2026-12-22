# 125 — Audit source coverage and readability

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 1.5 days

## Goal

Maintainers can find any recovered behavior in readable JavaScript and tell what happened to each part of the supplied export.

## Requirements

- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Recover and verify JavaScript](../detailed-designs/engineering/recover-source/README.md)
- [RIMLIGHT software design](../detailed-designs/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)

## Recovery work

**Proposed location**  `frontend/tools/recovery/`, `frontend/docs/recovery.md`

**Source evidence**  The 23-file inventory, top-level declarations, both workers, vendor imports and the source-to-module ledger.

Reconcile every source region with a named module, dependency, preserved data item or retired build helper. Check scope-aware renaming, comments on non-obvious math and time units, stable public fields, and readable worker sources. Check for copied minified logic, hidden evaluation, boot cycles and imports of the export. Keep generated data and build output explicitly separate.

## Acceptance check

Verify full source coverage with no unassigned regions or unexplained aliases. Prove that deleting a ledger entry or adding a compiled import fails the check. Walk one interaction from input through scoring to the HUD and one court load from ID through disposal using only the recovered sources.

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
- Depends on [123](123-local-parity.md), [124](124-online-parity.md).
- [Recovery conventions](README.md#recovery-conventions) · [Bundle inventory](reference/bundle-inventory.md).
