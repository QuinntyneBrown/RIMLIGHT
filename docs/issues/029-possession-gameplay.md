# 029 — Recover player actions, computer play and local sessions

**Status:** Open · **Type:** Epic · **Journey:** n/a · **Effort:** 20.5 days

## Goal

Players and computer opponents can finish a local game with the same controls, timing and outcomes as the supplied build.

## Requirements

- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-022 — Pause, resume or abandon local play](../specs/L2.md#l2-022-pause-resume-or-abandon-local-play)
- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-025 — Time shots and fakes](../specs/L2.md#l2-025-time-shots-and-fakes)
- [L2-026 — Finish a drive](../specs/L2.md#l2-026-finish-a-drive)
- [L2-027 — Target passes and lobs](../specs/L2.md#l2-027-target-passes-and-lobs)
- [L2-028 — Play without the ball and change control](../specs/L2.md#l2-028-play-without-the-ball-and-change-control)
- [L2-029 — Defend and recover the ball](../specs/L2.md#l2-029-defend-and-recover-the-ball)
- [L2-030 — Choose a trick by direction](../specs/L2.md#l2-030-choose-a-trick-by-direction)
- [L2-031 — Reward variety and signatures](../specs/L2.md#l2-031-reward-variety-and-signatures)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)
- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)

## Child issues

- [ ] [030 — Recover control assignment and action buffering](030-control-slots.md) · 2 days
- [ ] [031 — Recover jump shots, fakes and release timing](031-jump-shots.md) · 2 days
- [ ] [032 — Recover layups, dunks and alley-oop finishes](032-drive-finishes.md) · 2 days
- [ ] [033 — Recover passes, targets and off-ball calls](033-passes-lobs.md) · 2 days
- [ ] [034 — Recover dribble tricks and signature chains](034-trick-chains.md) · 2 days
- [ ] [035 — Recover defense, contact and recovery windows](035-defense-contact.md) · 2.5 days
- [ ] [036 — Recover computer decisions away from the ball](036-cpu-planning.md) · 2.5 days
- [ ] [037 — Recover computer ball handling and shot choices](037-cpu-handler.md) · 2.5 days
- [ ] [038 — Rebuild the fixed-step local match session](038-local-session.md) · 3 days

## Notes

Replay a complete seeded local session without graphics. Compare tick-by-tick control changes and key events, then repeat with different rendering intervals and the same sampled commands.

The 9 child issues total 20.5 days. Follow the [recovery conventions](README.md#recovery-conventions) and the [bundle inventory](reference/bundle-inventory.md).
