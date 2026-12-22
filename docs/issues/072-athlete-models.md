# 072 — Recover athlete models and portraits

**Status:** Open · **Type:** Epic · **Journey:** n/a · **Effort:** 20.5 days

## Goal

Every built-in and custom athlete retains their body, face, clothing, accessories and preview portrait across the menu and match.

## Requirements

- [L2-004 — Find a player or crew](../specs/L2.md#l2-004-find-a-player-or-crew)
- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-010 — Manage the custom roster](../specs/L2.md#l2-010-manage-the-custom-roster)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Child issues

- [ ] [073 — Recover body dimensions, skeleton and mesh tools](073-body-rig.md) · 3 days
- [ ] [074 — Recover faces, hands and body geometry](074-faces-bodies.md) · 3 days
- [ ] [075 — Recover garments and footwear](075-clothing-shoes.md) · 2.5 days
- [ ] [076 — Recover skin, fabric and marking shaders](076-athlete-shaders.md) · 2 days
- [ ] [077 — Recover hair, headwear and accessory geometry](077-hair-accessories.md) · 3 days
- [ ] [078 — Recover accessory movement and reset](078-secondary-motion.md) · 2 days
- [ ] [079 — Recover model assembly, caching and disposal](079-model-cache.md) · 2.5 days
- [ ] [080 — Recover preview scenes and the portrait cache](080-menu-stage.md) · 2.5 days

## Notes

Build all 30 supplied athletes and representative custom extremes at supported detail levels. Verify rig compatibility, repeatable appearance and disposal when a model leaves the cache.

The 8 child issues total 20.5 days. Follow the [recovery conventions](README.md#recovery-conventions) and the [bundle inventory](reference/bundle-inventory.md).
