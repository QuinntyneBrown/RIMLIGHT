# 085 — Recover procedural scores and beat timing

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Each venue has its own musical timing and responds to scoring, a special and the final play.

## Requirements

- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)
- [L2-054 — Mix audio and find credits](../specs/L2.md#l2-054-mix-audio-and-find-credits)

## Design

- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/audio/score/`

**Source evidence**  Pitch and tempo tables, `P6t` through `q6t`, `Q6t` and `egt`.

**Start at**  `Q6t` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1130478.

Recover the per-court score definitions, notes, scales, swing, section changes and bar scheduler. Name beat and playback inputs, preserve look-ahead and transition timing and separate data from decisions about the next bar.

## Acceptance check

With a controlled audio clock, compare the first bars of each venue, then a score, dark-to-light transition, pause and finish. Check scheduled notes, next bar time and cleanup of old callbacks when switching venues.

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
- Depends on [011](011-roster-catalog.md), [082](082-audio-synthesis.md).
- [Recovery conventions](README.md#recovery-conventions) · [Audio and motion assets](reference/bundle-inventory.md#audio-and-motion-assets) · [Declaration locations](../detailed-designs/bundle-locations.md#follow-the-match-and-replay-highlights).
