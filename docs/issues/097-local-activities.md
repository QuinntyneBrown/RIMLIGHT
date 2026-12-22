# 097 — Recover Pick-up, Locker, Open Gym and Afterhours

**Status:** Open · **Type:** Epic · **Journey:** n/a · **Effort:** 22 days

## Goal

Players can start a local game, manage a custom roster, learn the controls and resume a saved city run from the main menu.

## Requirements

- [L2-004 — Find a player or crew](../specs/L2.md#l2-004-find-a-player-or-crew)
- [L2-007 — Build and preview a player](../specs/L2.md#l2-007-build-and-preview-a-player)
- [L2-011 — Join on one screen](../specs/L2.md#l2-011-join-on-one-screen)
- [L2-013 — Draft six distinct players](../specs/L2.md#l2-013-draft-six-distinct-players)
- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-017 — Choose computer difficulty](../specs/L2.md#l2-017-choose-computer-difficulty)
- [L2-035 — Learn eleven skills in sequence](../specs/L2.md#l2-035-learn-eleven-skills-in-sequence)
- [L2-036 — Practice without a match limit](../specs/L2.md#l2-036-practice-without-a-match-limit)
- [L2-038 — Choose an Afterhours squad](../specs/L2.md#l2-038-choose-an-afterhours-squad)
- [L2-039 — Unlock city blocks](../specs/L2.md#l2-039-unlock-city-blocks)
- [L2-041 — Win, recruit and revisit](../specs/L2.md#l2-041-win-recruit-and-revisit)
- [L2-042 — Resume or reset a run](../specs/L2.md#l2-042-resume-or-reset-a-run)

## Design

- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)
- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)
- [Create and manage a custom athlete](../detailed-designs/locker/create-athlete/README.md)
- [Practice in Open Gym](../detailed-designs/modes/practice-in-open-gym/README.md)
- [Advance through Afterhours](../detailed-designs/modes/play-afterhours/README.md)

## Child issues

- [ ] [098 — Recover local joining and side selection](098-pickup-seats.md) · 1.5 days
- [ ] [099 — Recover the six-player draft and comparison](099-pickup-draft.md) · 2 days
- [ ] [100 — Recover court selection, street rules and launch](100-pickup-launch.md) · 2 days
- [ ] [101 — Recover adaptive difficulty and saved streaks](101-adaptive-difficulty.md) · 1 day
- [ ] [102 — Recover People, Crews and Numbers](102-locker-pages.md) · 2 days
- [ ] [103 — Recover the athlete editor and undo history](103-creator-draft.md) · 2.5 days
- [ ] [104 — Recover skill budgets and custom roster updates](104-custom-roster.md) · 2 days
- [ ] [105 — Recover Shoot Around and the move guide](105-open-gym.md) · 2 days
- [ ] [106 — Recover the eleven lesson objectives](106-gym-lesson.md) · 2 days
- [ ] [107 — Recover Afterhours squad selection and city gates](107-city-map.md) · 2.5 days
- [ ] [108 — Recover lineups, challenges and recruitment](108-city-challenges.md) · 2.5 days

## Notes

Drive each branch through its own entry and return route on a fresh profile and a populated one. Use the shared match and profile implementation for all four activities.

The 11 child issues total 22 days. Follow the [recovery conventions](README.md#recovery-conventions) and the [bundle inventory](reference/bundle-inventory.md).
