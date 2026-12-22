# 011 — Extract the athlete, crew and court catalogs

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players see the same athletes, crews, signatures and home courts in every activity.

## Requirements

- [L2-004 — Find a player or crew](../specs/L2.md#l2-004-find-a-player-or-crew)
- [L2-005 — Compare abilities and inspect a player](../specs/L2.md#l2-005-compare-abilities-and-inspect-a-player)
- [L2-013 — Draft six distinct players](../specs/L2.md#l2-013-draft-six-distinct-players)
- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-031 — Reward variety and signatures](../specs/L2.md#l2-031-reward-variety-and-signatures)

## Design

- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)
- [Chain tricks and activate a special](../detailed-designs/match/activate-special/README.md)

## Recovery work

**Proposed location**  `frontend/src/catalog/`

**Source evidence**  `Dc`, `Ot`, `f2`, `K1`, `Ic`, `Ja`, `Yz` and their ID lookups.

**Start at**  `Ja` in `legacy/assets/index-7IR6YfCS.js`, line 4234, UTF-8 byte 590621.

Separate shared dimensions, enumerations, perks, palette, roster and ten house-rule records into named data modules. Preserve ID spelling, stat order, team indices, cross-references, authored strings, defaults and iteration order. Expose lookups free of DOM and renderer side effects.

## Acceptance check

Compare ordered records against the export, including all 30 built-ins, ten crews and ten courts. Check every crew member, home venue and signature reference, an unknown ID and duplicate detection.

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

- Parent epic [010 — Recover the game shell, profile and controls](010-recover-shell.md).
- Depends on [007](007-recover-modules.md).
- [Recovery conventions](README.md#recovery-conventions) · [Build helpers and catalog](reference/bundle-inventory.md#build-helpers-and-catalog) · [Declaration locations](../detailed-designs/bundle-locations.md#compare-athletes-crews-and-career-totals).
