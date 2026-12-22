# 034 — Recover dribble tricks and signature chains

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can link directional moves, spend turbo and unlock signature tricks with the original rewards.

## Requirements

- [L2-030 — Choose a trick by direction](../specs/L2.md#l2-030-choose-a-trick-by-direction)
- [L2-031 — Reward variety and signatures](../specs/L2.md#l2-031-reward-variety-and-signatures)
- [L2-032 — Build and risk team energy](../specs/L2.md#l2-032-build-and-risk-team-energy)

## Design

- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/actions/tricks.js`

**Source evidence**  `tJ`, `Eut`, `Cut`, `Put`, `Dut` and directional trick IDs starting at `TA`.

**Start at**  `tJ` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 708932.

Recover hoop-relative direction, dribbling hand, stamina and history gates. Preserve variation, repeats, nearby-opponent checks and ankle-break windows. Use the common energy functions for rewards and keep the choice and effect phases separate.

## Acceptance check

Compare neutral, side, forward and back, two powered lateral moves, Keyhole versus Orbit and a signature after two distinct moves. Confirm multiplier steps through the 2.5 cap, half payout on repeat and a 30% award without a nearby opponent.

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
- Depends on [025](025-energy-meter.md), [030](030-control-slots.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#chain-tricks-and-activate-a-special).
