# 064 — Recover authored keyframes and variation tables

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Athletes retain their authored idle gestures and characteristic reactions.

## Requirements

- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-031 — Reward variety and signatures](../specs/L2.md#l2-031-reward-variety-and-signatures)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)

## Recovery work

**Proposed location**  `frontend/src/motion/clips/`

**Source evidence**  Keyframe builders around `ekt`, `vkt`, `WG`, `e0t` and weighted pose lists.

**Start at**  `vkt` in `legacy/assets/index-7IR6YfCS.js`, line 6038, UTF-8 byte 1674570.

Recover the named clip constructors and declarative keyframe groups. Preserve channel units, clip IDs, interpolation, durations and weights. Use a repeatable extraction for large literal tables and keep any computed selection or mirroring in readable functions.

## Acceptance check

Compare the clip ID list, duration, ordered markers and several sampled poses for each family. Replay a fixed sequence of random draws and check selected variants, including the default for a custom athlete.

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
- Depends on [011](011-roster-catalog.md), [063](063-motion-decoder.md).
- [Recovery conventions](README.md#recovery-conventions) · [Motion and pose generation](reference/bundle-inventory.md#motion-and-pose-generation) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
