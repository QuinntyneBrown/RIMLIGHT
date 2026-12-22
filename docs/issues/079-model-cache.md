# 079 — Recover model assembly, caching and disposal

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

The six selected players can appear together and the latest saved look replaces an older preview.

## Requirements

- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/athletes/models.js`

**Source evidence**  `PHt`, `M8`, `lit` and the deferred generator and cache around them.

**Start at**  `PHt` in `legacy/assets/index-7IR6YfCS.js`, line 6808, UTF-8 byte 3210101.

Compose model generation, animation binding, staged work, prioritization and cache keys for definitions and detail levels. Preserve eviction, release of GPU resources and handling of abandoned builds. Keep portrait storage separate.

## Acceptance check

Request a full lineup twice, change one look and then the quality level. Compare build counts, reused identities and active model count. Cancel a queued request, dispose, rebuild and verify no old model, skeleton or material leaks into the new scene.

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

- Parent epic [072 — Recover athlete models and portraits](072-athlete-models.md).
- Depends on [071](071-frame-animator.md), [078](078-secondary-motion.md).
- [Recovery conventions](README.md#recovery-conventions) · [Athlete models](reference/bundle-inventory.md#athlete-models) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
