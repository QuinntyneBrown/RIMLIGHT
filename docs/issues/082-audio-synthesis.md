# 082 — Recover seeded sound generation and effect recipes

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

The same game event can reproduce the original court, menu and instrument sounds from its seed.

## Requirements

- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)
- [L2-054 — Mix audio and find credits](../specs/L2.md#l2-054-mix-audio-and-find-credits)

## Design

- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/audio/synthesis/`

**Source evidence**  `L6`, `Ve`, `L0`, `btt`, instrument and effect tables, `Uwt`, `Vwt` and `Kwt`.

**Start at**  `Kwt` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1245538.

Separate waveform and filter primitives, envelopes, channel mixing, normalization and the tone, drum, cut and effect generators. Recover large recipe tables as named parameters. Preserve sample rate, order of random draws and yielding for expensive jobs. Convert repeated numeric recipe tables reproducibly, then check the conversion against a few hand-traced jobs.

## Acceptance check

Compare a fixed seed for each job family, including an impulse and a cut from an input buffer. Check channel count, length, peak, selected samples and finite values with documented tolerance. Verify the expected error for an unknown effect.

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
- Depends on [006](006-compare-builds.md), [007](007-recover-modules.md).
- [Recovery conventions](README.md#recovery-conventions) · [Audio and motion assets](reference/bundle-inventory.md#audio-and-motion-assets) · [Declaration locations](../detailed-designs/bundle-locations.md#follow-the-match-and-replay-highlights).
