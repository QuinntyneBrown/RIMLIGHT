# 061 — Recover movement data and athlete animation

**Status:** Open · **Type:** Epic · **Journey:** n/a · **Effort:** 24.5 days

## Goal

Built-in and custom athletes move, shoot, dribble and celebrate in sync with play and highlights.

## Requirements

- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-025 — Time shots and fakes](../specs/L2.md#l2-025-time-shots-and-fakes)
- [L2-026 — Finish a drive](../specs/L2.md#l2-026-finish-a-drive)
- [L2-027 — Target passes and lobs](../specs/L2.md#l2-027-target-passes-and-lobs)
- [L2-029 — Defend and recover the ball](../specs/L2.md#l2-029-defend-and-recover-the-ball)
- [L2-030 — Choose a trick by direction](../specs/L2.md#l2-030-choose-a-trick-by-direction)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Child issues

- [ ] [062 — Separate movement and action data from executable code](062-motion-data.md) · 1.5 days
- [ ] [063 — Recover motion decoding, sampling and retry](063-motion-decoder.md) · 2 days
- [ ] [064 — Recover authored keyframes and variation tables](064-pose-library.md) · 2.5 days
- [ ] [065 — Recover athlete-specific style and idle blending](065-athlete-style.md) · 2 days
- [ ] [066 — Recover foot placement and locomotion](066-locomotion.md) · 3 days
- [ ] [067 — Recover passing, defense and contact poses](067-contact-poses.md) · 2.5 days
- [ ] [068 — Recover shot and finish animations](068-finish-poses.md) · 3 days
- [ ] [069 — Recover trick, signature and preview poses](069-signature-poses.md) · 2.5 days
- [ ] [070 — Recover the limb and ball contact solver](070-pose-solver.md) · 2.5 days
- [ ] [071 — Recover per-athlete animation and reset](071-frame-animator.md) · 3 days

## Notes

Compare named joint, hand, foot and ball samples on both sides of the court. Use fixed state and action traces, record numerical tolerances and verify that displaying motion never mutates simulation state.

The 10 child issues total 24.5 days. Follow the [recovery conventions](README.md#recovery-conventions) and the [bundle inventory](reference/bundle-inventory.md).
