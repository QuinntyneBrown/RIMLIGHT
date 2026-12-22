# 069 — Recover trick, signature and preview poses

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

The selected trick, signature, celebration or stage pose matches the athlete and action shown in the original.

## Requirements

- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-030 — Choose a trick by direction](../specs/L2.md#l2-030-choose-a-trick-by-direction)
- [L2-031 — Reward variety and signatures](../specs/L2.md#l2-031-reward-variety-and-signatures)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)

## Design

- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)
- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/motion/actions/signatures/`

**Source evidence**  `oPt`, `QPt`, `Ezt`, `Fzt`, `SDt`, `HDt` and the adjacent authored variants.

**Start at**  `QPt` in `legacy/assets/index-7IR6YfCS.js`, line 6038, UTF-8 byte 2328650.

Recover the dribble path, hand swaps, showmanship and stage selections with readable pose and event names. Preserve clip caching, repeat behavior and transitions between staged and live poses.

## Acceptance check

Compare crossover, double cross, one signature per crew, an emote interrupted by movement and a menu pose. Check ball-side swaps, active pose ID and reset for a new preview identity.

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
- Depends on [034](034-trick-chains.md), [065](065-athlete-style.md).
- [Recovery conventions](README.md#recovery-conventions) · [Motion and pose generation](reference/bundle-inventory.md#motion-and-pose-generation) · [Declaration locations](../detailed-designs/bundle-locations.md#chain-tricks-and-activate-a-special).
