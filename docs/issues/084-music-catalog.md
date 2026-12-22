# 084 — Recover licensed music playback and credits

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players hear the right track for each screen and can identify its artist and license.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)
- [L2-054 — Mix audio and find credits](../specs/L2.md#l2-054-mix-audio-and-find-credits)

## Design

- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/audio/records/`

**Source evidence**  `Omt`, `BD`, `mU`, `Gmt`, `G2` and music file references.

**Start at**  `BD` in `legacy/assets/index-7IR6YfCS.js`, line 4944, UTF-8 byte 1008584.

Recover the 14-entry catalog and its files, selection rules, decode queue, playback position, transitions and credit updates. Preserve preload and mute choices, fallback on a missing clip and handling of playback changes during decode. Reuse catalog metadata for Settings.

## Acceptance check

Compare all track IDs, titles, creators, source and license fields. Trace menu to selection, court and results, repeat a selection and reject a decode. Verify cue changes and credits and that a late decode cannot restart a stopped track.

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
- Depends on [009](009-serve-assets.md), [083](083-audio-worker.md).
- [Recovery conventions](README.md#recovery-conventions) · [Audio and motion assets](reference/bundle-inventory.md#audio-and-motion-assets) · [Declaration locations](../detailed-designs/bundle-locations.md#follow-the-match-and-replay-highlights).
