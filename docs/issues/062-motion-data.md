# 062 — Separate movement and action data from executable code

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 1.5 days

## Goal

The same motion clips are available to the frontend and can be checked individually against their source.

## Requirements

- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-026 — Finish a drive](../specs/L2.md#l2-026-finish-a-drive)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)

## Recovery work

**Proposed location**  `frontend/src/motion/data/`

**Source evidence**  `legacy/assets/data-BHkIQU1s.js`, `legacy/assets/acts-BGwnxC5d.js` expose `CARDS`, `STORE` and `SETS`.

Extract the card metadata and packed payloads as inert data with a readable schema, stable order, provenance and reproducible conversion. Preserve all eight action sets, offsets and lengths. Keep the packed bytes out of handwritten logic and avoid a runtime dependency on either original module.

## Acceptance check

Compare each ordered card, payload digest, byte length and set count against the export. Check every referenced span. Truncate a fixture and verify the check identifies the affected set.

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

- Parent epic [061 — Recover movement data and athlete animation](061-athlete-animation.md).
- Depends on [007](007-recover-modules.md).
- [Recovery conventions](README.md#recovery-conventions) · [Audio and motion assets](reference/bundle-inventory.md#audio-and-motion-assets) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
