# 088 — Recover the playable match and its presentation

**Status:** Open · **Type:** Epic · **Journey:** n/a · **Effort:** 20 days

## Goal

Players can follow a full game from introduction to results, review highlights and recover from interruptions.

## Requirements

- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-022 — Pause, resume or abandon local play](../specs/L2.md#l2-022-pause-resume-or-abandon-local-play)
- [L2-023 — Review results and choose the next game](../specs/L2.md#l2-023-review-results-and-choose-the-next-game)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-051 — Change camera and read action cues](../specs/L2.md#l2-051-change-camera-and-read-action-cues)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)
- [L2-053 — Inspect the box score](../specs/L2.md#l2-053-inspect-the-box-score)
- [L2-060 — Reduce motion and distinguish teams](../specs/L2.md#l2-060-reduce-motion-and-distinguish-teams)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-067 — Protect local state during interruptions](../specs/L2.md#l2-067-protect-local-state-during-interruptions)

## Design

- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)

## Child issues

- [ ] [089 — Recover the five cameras and aiming projection](089-match-camera.md) · 2 days
- [ ] [090 — Recover ball visuals, markers and court effects](090-court-effects.md) · 2.5 days
- [ ] [091 — Assemble a playable match on The Underline](091-live-scene.md) · 3 days
- [ ] [092 — Recover the scoreboard, prompts and live box score](092-match-hud.md) · 2.5 days
- [ ] [093 — Recover introductions, callouts and commentary](093-match-commentary.md) · 2.5 days
- [ ] [094 — Recover highlight capture, playback and skip](094-highlight-replay.md) · 2.5 days
- [ ] [095 — Recover pause, cancellation and display restoration](095-pause-recovery.md) · 2.5 days
- [ ] [096 — Recover results, career credit and rematches](096-game-results.md) · 2.5 days

## Notes

Use a fixed local lineup on The Underline to show a match in the frontend, including a pause, a highlight, final totals and a restart. Compare live and final statistics with the same input trace in the export.

The 8 child issues total 20 days. Follow the [recovery conventions](README.md#recovery-conventions) and the [bundle inventory](reference/bundle-inventory.md).
