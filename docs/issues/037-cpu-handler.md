# 037 — Recover computer ball handling and shot choices

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Computer ball handlers choose when to shoot, drive, pass, trick or spend a full meter as in the export.

## Requirements

- [L2-017 — Choose computer difficulty](../specs/L2.md#l2-017-choose-computer-difficulty)
- [L2-025 — Time shots and fakes](../specs/L2.md#l2-025-time-shots-and-fakes)
- [L2-026 — Finish a drive](../specs/L2.md#l2-026-finish-a-drive)
- [L2-027 — Target passes and lobs](../specs/L2.md#l2-027-target-passes-and-lobs)
- [L2-030 — Choose a trick by direction](../specs/L2.md#l2-030-choose-a-trick-by-direction)
- [L2-033 — Select, activate and interrupt a special](../specs/L2.md#l2-033-select-activate-and-interrupt-a-special)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/cpu/handler.js`

**Source evidence**  `cb`, `Fpt`, `Bpt`, `uQ`, `Cp`, `r4t` and the dispatch in `l4t`.

**Start at**  `l4t` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 789667.

Recover opportunity estimates, decision timers, plan transitions, matchup and difficulty weights, responses to human calls and special use. Return the same command shape as a human seat. Keep the ordering of probability draws explicit.

## Acceptance check

Feed matched snapshots for an open jumper, contested drive, called lob, low clock, full-CPU team with volt and a mixed team. Compare the command, plan, next decision time and next seeded random value.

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

- Parent epic [029 — Recover player actions, computer play and local sessions](029-possession-gameplay.md).
- Depends on [033](033-passes-lobs.md), [034](034-trick-chains.md), [035](035-defense-contact.md), [036](036-cpu-planning.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
