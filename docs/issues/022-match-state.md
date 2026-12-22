# 022 — Recover seeded state and snapshot copies

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Two starts with the same seed open on the same players and possession, and replay copies cannot alter live play.

## Requirements

- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)
- [L2-020 — Manage inbounds and turnovers](../specs/L2.md#l2-020-manage-inbounds-and-turnovers)
- [L2-048 — Continue through interruption](../specs/L2.md#l2-048-continue-through-interruption)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/state/`

**Source evidence**  `qb`, `gl`, `NS`, state descriptors near `Cg`, random draws and snapshot helpers.

**Start at**  `NS` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 660101.

Recover the six athlete records, ball, counters, meters, slots, input history and random state with meaningful field names. Preserve numeric coercion, iteration order, reset and deep-copy semantics. Document which fields enter the existing serialized form.

## Acceptance check

Compare initial state and the next seeded draws for two seeds, including zero. Mutate a copy of the ball, team arrays and a slot, then verify the original is unchanged. Reset into an existing buffer and compare all fields with a fresh start.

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
- Depends on [006](006-compare-builds.md), [021](021-match-configuration.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
