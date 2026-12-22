# 086 — Recover court cues, voices and crowd mixing

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Ball impacts, footsteps, voices and crowd reactions follow the same actions and court acoustics.

## Requirements

- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)
- [L2-054 — Mix audio and find credits](../specs/L2.md#l2-054-mix-audio-and-find-credits)

## Design

- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/audio/cues/`

**Source evidence**  `fd`, `Fg`, `Igt`, `zgt`, `Dgt`, `Ogt`, `qgt` and the associated sound recipes.

**Start at**  `qgt` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1205254.

Recover court material and ambience choices, cast preparation, position-sensitive cues, cooldowns, deduplication and reuse of generated buffers. Distinguish a simulation event from an animation beat and a UI sound. Preserve pace and darkness inputs.

## Acceptance check

Compare cue names, channel, gain, panning and start time for dribble, shoe contact, rim, score and win. Repeat a rapid event, change courts and replay the same sequence. Check for duplicate voices and stale ambience.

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

- Parent epic [081 — Recover music, sound effects and the audio worker](081-browser-audio.md).
- Depends on [083](083-audio-worker.md), [085](085-court-music.md).
- [Recovery conventions](README.md#recovery-conventions) · [Audio and motion assets](reference/bundle-inventory.md#audio-and-motion-assets) · [Declaration locations](../detailed-designs/bundle-locations.md#follow-the-match-and-replay-highlights).
