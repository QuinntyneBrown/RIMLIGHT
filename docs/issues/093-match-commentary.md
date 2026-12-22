# 093 — Recover introductions, callouts and commentary

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players hear and see appropriately timed reactions with the right speaker, intensity and music credit.

## Requirements

- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-051 — Change camera and read action cues](../specs/L2.md#l2-051-change-camera-and-read-action-cues)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)
- [L2-055 — Configure graphics and gameplay](../specs/L2.md#l2-055-configure-graphics-and-gameplay)
- [L2-060 — Reduce motion and distinguish teams](../specs/L2.md#l2-060-reduce-motion-and-distinguish-teams)

## Design

- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)

## Recovery work

**Proposed location**  `frontend/src/ui/match/commentary/`

**Source evidence**  `Wk`, `q$t`, `Wit`, `aWt`, `cWt`, `dWt`, `OY`, `_Wt` and `Rqt`.

**Start at**  `OY` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3507110.

Separate the authored dialogue and rivalry tables from the queue, speaker selection and timing code. Preserve frequency preferences, event priorities, teaching prompts, intro context, visual callouts, now-playing credits and `rimlight.hud.said` history.

## Acceptance check

Compare a scripted rivalry with speech Off and Plenty, a combo followed by a score, a track change and a suppressed repeat. Verify speaker, timing and label visibility, no duplicate lines and the 180-entry recent history limit.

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
- Depends on [087](087-sound-service.md), [092](092-match-hud.md).
- [Recovery conventions](README.md#recovery-conventions) · [Navigation and overlays](reference/bundle-inventory.md#navigation-and-overlays) · [Declaration locations](../detailed-designs/bundle-locations.md#follow-the-match-and-replay-highlights).
