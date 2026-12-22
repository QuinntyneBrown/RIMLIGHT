# 025 — Recover style, charge and banked energy

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 1.5 days

## Goal

Players build the same team meter and risk the same unbanked charge when possession changes.

## Requirements

- [L2-031 — Reward variety and signatures](../specs/L2.md#l2-031-reward-variety-and-signatures)
- [L2-032 — Build and risk team energy](../specs/L2.md#l2-032-build-and-risk-team-energy)
- [L2-033 — Select, activate and interrupt a special](../specs/L2.md#l2-033-select-activate-and-interrupt-a-special)

## Design

- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/energy.js`

**Source evidence**  `HZ`, `uf`, `sD`, `Wy`, `hut`, `nD` and `WZ`.

**Start at**  `Wy` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 696149.

Recover immediate and at-risk awards, crew and court multipliers, comeback scaling, special suppression and the transition to full volt. Preserve the 0.30 pending limit, score banking, turnover transfer and separate defensive rebound path.

## Acceptance check

Feed identical events on level scores and deficits of eight and nine. Compare the capped meter and one full-meter event, a score banking charge, a turnover offering 40% and a defensive board clearing charge without a transfer.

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
- Depends on [022](022-match-state.md).
- [Recovery conventions](README.md#recovery-conventions) · [Simulation and player decisions](reference/bundle-inventory.md#simulation-and-player-decisions) · [Declaration locations](../detailed-designs/bundle-locations.md#chain-tricks-and-activate-a-special).
