# 026 — Recover the five team specials and counters

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can select, trigger and interrupt each special with the original durations and scoring effects.

## Requirements

- [L2-033 — Select, activate and interrupt a special](../specs/L2.md#l2-033-select-activate-and-interrupt-a-special)
- [L2-034 — Resolve special scoring and expiry](../specs/L2.md#l2-034-resolve-special-scoring-and-expiry)

## Design

- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/specials/`

**Source evidence**  `Vft`, `opt`, `Yft`, `uut`, `iD`, `fut`, `dut`, `rD`, `aD` and `oD`.

**Start at**  `Yft` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 746897.

Recover option cycling, possession gates, activation, team turbo, effect modifiers, scoring bonuses, protected attempts and interruption awards. Preserve the measured Earthquake remainder of 0.58 and 3.2-second rush window. Note the difference from the guide in code comments.

## Acceptance check

Run all five selections with full and partial meters. Compare Lights Out at 12 seconds, the other timed effects at 15 before modifiers, Big Air on a jumper and a dunk, Earthquake, protected expiry and a qualifying stop. Confirm a stop bonus is granted once.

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

- Parent epic [020 — Recover deterministic match state and rules](020-match-rules.md).
- Depends on [023](023-motion-rules.md), [025](025-energy-meter.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#chain-tricks-and-activate-a-special).
