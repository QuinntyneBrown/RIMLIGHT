# 021 — Recover match configuration and modifiers

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 1.5 days

## Goal

The chosen six, devices, difficulty and court rules reach the simulation unchanged.

## Requirements

- [L2-013 — Draft six distinct players](../specs/L2.md#l2-013-draft-six-distinct-players)
- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-016 — Configure street rules](../specs/L2.md#l2-016-configure-street-rules)
- [L2-017 — Choose computer difficulty](../specs/L2.md#l2-017-choose-computer-difficulty)
- [L2-018 — Start play and establish possession](../specs/L2.md#l2-018-start-play-and-establish-possession)

## Design

- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/match/config.js`

**Source evidence**  `bdt`, `wZ`, `OS`, `Udt`, `TZ` and `LYt.configFor`.

**Start at**  `wZ` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 652969.

Extract the default rule object and named configuration builder. Preserve roster order, per-athlete body and perk effects, seed normalization, team assignment and the distinction between a chosen court and enabled modifiers. Keep page objects out of the simulation. Preserve the six-slot limit and reject excess assignments as the original does.

## Acceptance check

Compare serialized configurations for ten venues with the rule on and off, a custom player and mixed human and CPU seats. Verify what happens with five athletes, seven slots, an unknown court and a disabled clock.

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
- Depends on [011](011-roster-catalog.md).
- [Recovery conventions](README.md#recovery-conventions) · [Build helpers and catalog](reference/bundle-inventory.md#build-helpers-and-catalog) · [Declaration locations](../detailed-designs/bundle-locations.md#set-up-a-pick-up-game).
