# 087 — Recover audio unlock, mixing and interruption

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

One title action starts sound, saved levels apply immediately and leaving or pausing a game does not create overlapping playback.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-022 — Pause, resume or abandon local play](../specs/L2.md#l2-022-pause-resume-or-abandon-local-play)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)
- [L2-054 — Mix audio and find credits](../specs/L2.md#l2-054-mix-audio-and-find-credits)
- [L2-067 — Protect local state during interruptions](../specs/L2.md#l2-067-protect-local-state-during-interruptions)

## Design

- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)

## Recovery work

**Proposed location**  `frontend/src/audio/service.js`

**Source evidence**  `Tmt`, `_mt`, `d8t`, `u8t` and the audio calls in `LYt`.

**Start at**  `d8t` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1350558.

Recover the Web Audio lifecycle, user-gesture unlock, five gain channels, pause, visibility, resume and cleanup. Connect route changes and settings to music, effects, crowd and voices. Handle blocked or unavailable audio without stopping the game.

## Acceptance check

Launch at defaults of 100, 60, 90, 70 and 80. Change a channel by five, mute and restore master and confirm retained levels. Simulate blocked playback, a second unlock, page hiding and repeated match teardown. Verify at most one active graph.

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
- Depends on [019](019-settings-ui.md), [084](084-music-catalog.md), [086](086-court-sound.md).
- [Recovery conventions](README.md#recovery-conventions) · [Audio and motion assets](reference/bundle-inventory.md#audio-and-motion-assets) · [Declaration locations](../detailed-designs/bundle-locations.md#enter-the-game).
