# 020 — Recover deterministic match state and rules

**Status:** Open · **Type:** Epic · **Journey:** n/a · **Effort:** 16 days

## Goal

The same lineup, rules, seed and actions produce the same possessions, scoring and final winner.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-016 — Configure street rules](../specs/L2.md#l2-016-configure-street-rules)
- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-019 — Award points and determine the winner](../specs/L2.md#l2-019-award-points-and-determine-the-winner)
- [L2-020 — Manage inbounds and turnovers](../specs/L2.md#l2-020-manage-inbounds-and-turnovers)
- [L2-021 — Enforce possession time](../specs/L2.md#l2-021-enforce-possession-time)
- [L2-032 — Build and risk team energy](../specs/L2.md#l2-032-build-and-risk-team-energy)
- [L2-033 — Select, activate and interrupt a special](../specs/L2.md#l2-033-select-activate-and-interrupt-a-special)
- [L2-034 — Resolve special scoring and expiry](../specs/L2.md#l2-034-resolve-special-scoring-and-expiry)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)
- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)

## Child issues

- [ ] [021 — Recover match configuration and modifiers](021-match-configuration.md) · 1.5 days
- [ ] [022 — Recover seeded state and snapshot copies](022-match-state.md) · 2 days
- [ ] [023 — Recover action timings, movement and stamina](023-motion-rules.md) · 2 days
- [ ] [024 — Recover ball flight and court contacts](024-ball-flight.md) · 2.5 days
- [ ] [025 — Recover style, charge and banked energy](025-energy-meter.md) · 1.5 days
- [ ] [026 — Recover the five team specials and counters](026-team-specials.md) · 2 days
- [ ] [027 — Recover catches, rebounds and turnovers](027-ball-ownership.md) · 2 days
- [ ] [028 — Recover tip-off, clock, scoring and win rules](028-scoring-phases.md) · 2.5 days

## Notes

Replay recorded states at tip-off, clock expiration, rebound, special and winning score. Compare the state, next random draw and ordered events after each transition.

The 8 child issues total 16 days. Follow the [recovery conventions](README.md#recovery-conventions) and the [bundle inventory](reference/bundle-inventory.md).
