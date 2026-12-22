# 065 — Recover athlete-specific style and idle blending

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

A player’s stance and dribble style remain recognizable across previews, gameplay and replays.

## Requirements

- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-031 — Reward variety and signatures](../specs/L2.md#l2-031-reward-variety-and-signatures)

## Design

- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/motion/style/`

**Source evidence**  `d0t`, `rSt`, `vSt`, `v$`, `YSt` and `QSt`.

**Start at**  `rSt` in `legacy/assets/index-7IR6YfCS.js`, line 6038, UTF-8 byte 1799546.

Separate trait selection, seeded variation, movement matching, handedness, idle choice and blend weights. Preserve per-athlete overrides and the generic path for a custom identity. Give every cached sample an explicit lifetime.

## Acceptance check

Sample contrasting built-ins and a left-handed custom through idle, start, dribble and stop. Compare chosen clips, phase and joint values, then repeat after clearing caches with the same seed.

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
- Depends on [064](064-pose-library.md).
- [Recovery conventions](README.md#recovery-conventions) · [Motion and pose generation](reference/bundle-inventory.md#motion-and-pose-generation) · [Declaration locations](../detailed-designs/bundle-locations.md#compare-athletes-crews-and-career-totals).
