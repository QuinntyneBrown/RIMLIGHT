# 095 — Recover pause, cancellation and display restoration

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players can resume, restart or leave safely after pausing, losing focus or encountering a failed load.

## Requirements

- [L2-022 — Pause, resume or abandon local play](../specs/L2.md#l2-022-pause-resume-or-abandon-local-play)
- [L2-055 — Configure graphics and gameplay](../specs/L2.md#l2-055-configure-graphics-and-gameplay)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-067 — Protect local state during interruptions](../specs/L2.md#l2-067-protect-local-state-during-interruptions)

## Design

- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)

## Recovery work

**Proposed location**  `frontend/src/app/interruptions.js`, `frontend/src/ui/match/pause/`

**Source evidence**  `KWt`, `jWt`, `Gqt`, `LYt.guardDevices`, open tokens, context handlers and teardown.

**Start at**  `KWt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3563180.

Recover pause and subpage state, confirmations, device notices, loading and retry screens, request tokens and graphics-context handling. Preserve cancellation checks after each awaited stage, stale-view cleanup, fallback to The Underline and recovery of the menu stage.

## Acceptance check

Compare focus loss, assigned pad disconnect, pause into Settings and Back, restart cancellation and confirmed walk-off. Reject a court import, supersede a slow request and restore a lost WebGL context. Verify frozen local time, one active scene and no credited loss.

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
- Depends on [080](080-menu-stage.md), [092](092-match-hud.md).
- [Recovery conventions](README.md#recovery-conventions) · [Navigation and overlays](reference/bundle-inventory.md#navigation-and-overlays) · [Declaration locations](../detailed-designs/bundle-locations.md#score-a-basket-and-finish-a-game).
