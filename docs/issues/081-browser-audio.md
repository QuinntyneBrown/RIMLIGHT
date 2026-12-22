# 081 — Recover music, sound effects and the audio worker

**Status:** Open · **Type:** Epic · **Journey:** n/a · **Effort:** 14.5 days

## Goal

Players hear the same tracks, court reactions and menu sounds at their saved levels, including when workers are unavailable.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)
- [L2-054 — Mix audio and find credits](../specs/L2.md#l2-054-mix-audio-and-find-credits)
- [L2-067 — Protect local state during interruptions](../specs/L2.md#l2-067-protect-local-state-during-interruptions)

## Design

- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)

## Child issues

- [ ] [082 — Recover seeded sound generation and effect recipes](082-audio-synthesis.md) · 3 days
- [ ] [083 — Extract the embedded audio worker and fallback](083-audio-worker.md) · 2.5 days
- [ ] [084 — Recover licensed music playback and credits](084-music-catalog.md) · 2 days
- [ ] [085 — Recover procedural scores and beat timing](085-court-music.md) · 2.5 days
- [ ] [086 — Recover court cues, voices and crowd mixing](086-court-sound.md) · 2.5 days
- [ ] [087 — Recover audio unlock, mixing and interruption](087-sound-service.md) · 2 days

## Notes

Exercise the sound graph with a user gesture, record a controlled cue sequence and compare worker and fallback output. Verify music attribution and that a missing audio resource never blocks play.

The 6 child issues total 14.5 days. Follow the [recovery conventions](README.md#recovery-conventions) and the [bundle inventory](reference/bundle-inventory.md).
