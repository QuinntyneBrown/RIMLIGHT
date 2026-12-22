# 007 — Map minified bindings to readable modules

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Each recovered function has an understandable name, a clear home and a way to find its original behavior.

## Requirements

- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Recover and verify JavaScript](../detailed-designs/engineering/recover-source/README.md)
- [RIMLIGHT software design](../detailed-designs/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/tools/recovery/`

**Source evidence**  Top-level declarations in `legacy/assets/index-7IR6YfCS.js` and `legacy/assets/base-D5ljYeQ-.js`, including the final alias exports consumed by the court chunks.

**Start at**  `Yz` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 651955.

Use a JavaScript parser to inventory bindings, imports, re-exports, closures, module side effects and shared mutable state. Start a source-to-module ledger with evidence for semantic names. Separate temporary formatted views from shippable code. Preserve object keys, external messages, evaluation order and declaration scope. Record ambiguous meanings for review. For private functions, expose only the bindings under test from a temporary, instrumented copy. Verify it against a public interaction in the untouched export and exclude that copy from the frontend build.

## Acceptance check

Trace one state helper through its callers and a court import through the entry alias table. Test shadowed variables, shorthand properties and an initializer with side effects. Check that the readable forms give the same outputs and writes without booting the app.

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
- [Recovery conventions](README.md#recovery-conventions) · [Build helpers and catalog](reference/bundle-inventory.md#build-helpers-and-catalog).
