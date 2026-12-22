# 031 — Recover jump shots, fakes and release timing

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can fake, time a release and receive the same shot type and point value from a given takeoff.

## Requirements

- [L2-019 — Award points and determine the winner](../specs/L2.md#l2-019-award-points-and-determine-the-winner)
- [L2-025 — Time shots and fakes](../specs/L2.md#l2-025-time-shots-and-fakes)
- [L2-034 — Resolve special scoring and expiry](../specs/L2.md#l2-034-resolve-special-scoring-and-expiry)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)
- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/actions/shoot.js`

**Source evidence**  `fft`, `pft`, `EA`, `bJ`, `LC` and shot selection around `yD`.

**Start at**  `EA` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 730345.

Recover shot variants, liftoff and automatic release, grading, contest weights, seeded accuracy and flight launch. Preserve the original takeoff coordinate, units and comparison at the arc. Expose release and attempt events to the presentation layer.

## Acceptance check

Compare taps, early and ideal releases, automatic release, fadeaway, floater, hook and Moonshot. Score identical makes at 6.20 m and just beyond with a landing inside. Expect one and two points respectively.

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
- Depends on [024](024-ball-flight.md), [026](026-team-specials.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
