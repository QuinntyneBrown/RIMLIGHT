# 091 — Assemble a playable match on The Underline

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

Players can move, pass and score with a complete lineup on a rendered court in the recovered frontend.

## Requirements

- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-051 — Change camera and read action cues](../specs/L2.md#l2-051-change-camera-and-read-action-cues)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)

## Recovery work

**Proposed location**  `frontend/src/presentation/match-view.js`, `frontend/src/app/open-match.js`

**Source evidence**  `QHt`, `kP`, `iGt.build`, `iGt.frame`, `LYt.open` and `LYt.matchFrame`.

**Start at**  `iGt` in `legacy/assets/index-7IR6YfCS.js`, line 6834, UTF-8 byte 3231274.

Compose the local session, six models, selected court, ball, camera, effects and input. Recover preparation progress, shader warmup, frame scheduling, live settings, resize, event delivery and court scoreboard updates. Use a test-only setup until the Pick-up flow is ready. Keep sound and overlay hooks explicit.

## Acceptance check

Start a seeded Underline match from the frontend harness with original script URLs blocked. Check six actors, both baskets, the toss, player movement, a pass, a basket and the next possession. Compare state and frames, then dispose and repeat with one active frame loop.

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

- Parent epic [088 — Recover the playable match and its presentation](088-live-presentation.md).
- Depends on [018](018-title-menu.md), [051](051-court-underline.md), [079](079-model-cache.md), [090](090-court-effects.md).
- [Recovery conventions](README.md#recovery-conventions) · [Match view and venue loading](reference/bundle-inventory.md#match-view-and-venue-loading) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
