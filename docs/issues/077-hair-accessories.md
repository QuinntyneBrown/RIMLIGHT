# 077 — Recover hair, headwear and accessory geometry

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

Saved hair, hats, glasses and accessories appear at the correct attachment points.

## Requirements

- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)

## Design

- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/athletes/accessories/`

**Source evidence**  `Qnt`, `dHt`, `xHt` and the surrounding hairstyle, eyewear and ornament builders.

**Start at**  `xHt` in `legacy/assets/index-7IR6YfCS.js`, line 6808, UTF-8 byte 3133779.

Recover style dispatch, named accessory recipes, hair geometry, anchor placement, visibility combinations and per-detail fallback. Split the large accessory builder along actual item families. Preserve the original custom look keys and seeded variations.

## Acceptance check

Compare a long hairstyle, close cut, headwear, glasses, jewelry and an athlete with no extras. Check attachment transforms and visible groups at two detail levels and after a head-size change.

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
- Depends on [074](074-faces-bodies.md), [076](076-athlete-shaders.md).
- [Recovery conventions](README.md#recovery-conventions) · [Athlete models](reference/bundle-inventory.md#athlete-models) · [Declaration locations](../detailed-designs/bundle-locations.md#create-and-manage-a-custom-athlete).
