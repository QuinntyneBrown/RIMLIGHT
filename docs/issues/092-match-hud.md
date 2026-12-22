# 092 — Recover the scoreboard, prompts and live box score

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players see the score, clock, controls and full statistics update with play.

## Requirements

- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-051 — Change camera and read action cues](../specs/L2.md#l2-051-change-camera-and-read-action-cues)
- [L2-053 — Inspect the box score](../specs/L2.md#l2-053-inspect-the-box-score)
- [L2-060 — Reduce motion and distinguish teams](../specs/L2.md#l2-060-reduce-motion-and-distinguish-teams)

## Design

- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/ui/match/hud/`

**Source evidence**  `b$t`, `K$t`, `nWt`, `Tqt`, `DWt` and the indicator and box-score views.

**Start at**  `b$t` in `legacy/assets/index-7IR6YfCS.js`, line 6834, UTF-8 byte 3308413.

Extract the HUD roots, team and athlete indicators, charge display, release cue, remapped prompts, hint history and live totals. Preserve `rimlight.hud.learned`, alternate colors, HUD size and display updates after resize. Use the same stat mapping for the final view.

## Acceptance check

Hold and release Box score on an assisted deep make. Check six rows, team totals, scorer and passer, deep attempts and makes, clock and meter. Compare marker alignment at HUD sizes 85, 100 and 150 and with names or hints off.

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
- Depends on [019](019-settings-ui.md), [091](091-live-scene.md).
- [Recovery conventions](README.md#recovery-conventions) · [Navigation and overlays](reference/bundle-inventory.md#navigation-and-overlays) · [Declaration locations](../detailed-designs/bundle-locations.md#follow-the-match-and-replay-highlights).
