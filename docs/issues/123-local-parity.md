# 123 — Verify local play, saved profiles and controls

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Returning and first-time players can complete the same local activities without losing progress or changing a recorded result.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-006 — Update career numbers exactly once](../specs/L2.md#l2-006-update-career-numbers-exactly-once)
- [L2-009 — Validate and save player identity](../specs/L2.md#l2-009-validate-and-save-player-identity)
- [L2-017 — Choose computer difficulty](../specs/L2.md#l2-017-choose-computer-difficulty)
- [L2-019 — Award points and determine the winner](../specs/L2.md#l2-019-award-points-and-determine-the-winner)
- [L2-022 — Pause, resume or abandon local play](../specs/L2.md#l2-022-pause-resume-or-abandon-local-play)
- [L2-023 — Review results and choose the next game](../specs/L2.md#l2-023-review-results-and-choose-the-next-game)
- [L2-035 — Learn eleven skills in sequence](../specs/L2.md#l2-035-learn-eleven-skills-in-sequence)
- [L2-041 — Win, recruit and revisit](../specs/L2.md#l2-041-win-recruit-and-revisit)
- [L2-057 — Persist and reset the profile](../specs/L2.md#l2-057-persist-and-reset-the-profile)
- [L2-061 — Navigate without a pointer or audio](../specs/L2.md#l2-061-navigate-without-a-pointer-or-audio) (proposed)
- [L2-062 — Validate profiles and custom players](../specs/L2.md#l2-062-validate-profiles-and-custom-players)
- [L2-067 — Protect local state during interruptions](../specs/L2.md#l2-067-protect-local-state-during-interruptions)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Recover and verify JavaScript](../detailed-designs/engineering/recover-source/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)
- [Advance through Afterhours](../detailed-designs/modes/play-afterhours/README.md)
- [Practice in Open Gym](../detailed-designs/modes/practice-in-open-gym/README.md)
- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)

## Recovery work

**Proposed location**  `frontend/tests/local/`

**Source evidence**  All six top-level menu choices, profile and UI storage keys, controlled seed and input fixtures.

Run cross-build journeys for title, settings, two-keyboard Pick-up, custom creation, practice, lesson and Afterhours. Verify offline Online fallback. Use exported save fixtures, reduced-motion and keyboard cases. Record synthesized inputs separately from physical devices and report proposed accessibility criteria separately.

## Acceptance check

Replay a full seeded match and city progression twice and compare winner, scoring events, campaign lights, adaptive difficulty and stored records. Test an unreadable profile, denied saves, restart, walk-off and reload. Require an explanation for any intentional comparison tolerance.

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

- Parent epic [121 — Verify independent frontend recovery and handoff](121-frontend-verification.md).
- Depends on [101](101-adaptive-difficulty.md), [106](106-gym-lesson.md), [108](108-city-challenges.md), [122](122-court-matrix.md).
- [Recovery conventions](README.md#recovery-conventions) · [Bundle inventory](reference/bundle-inventory.md) · [Declaration locations](../detailed-designs/bundle-locations.md#enter-the-game).
