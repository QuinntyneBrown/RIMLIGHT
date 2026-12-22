# 118 — Recover prediction, correction and event confirmation

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 3 days

## Goal

Players get responsive controls while confirmed scores, special effects and wins appear once.

## Requirements

- [L2-019 — Award points and determine the winner](../specs/L2.md#l2-019-award-points-and-determine-the-winner)
- [L2-048 — Continue through interruption](../specs/L2.md#l2-048-continue-through-interruption)
- [L2-049 — Handle online results and rematches](../specs/L2.md#l2-049-handle-online-results-and-rematches)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)

## Design

- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/online/client/session.js`

**Source evidence**  `Gbt`, `Abt`, `Mbt`, `w9`, `adopt`, `replay`, `absorb`, `fade`, `cut` and `dress`.

**Start at**  `Gbt` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1400203.

Recover local history, batched input, bounded snapshot queue, time estimates, prediction, state adoption, resimulation and visible event filtering. Preserve limits of 256 history positions, eight queued snapshots and the normal 60-tick prediction bound. Keep historical correction distinct from highlight playback.

## Acceptance check

Replay the same trace with delayed, reordered and repeated snapshots. Compare queue limits, small-error smoothing, a large-gap cut and eventual convergence to the host. Confirm a corrected shot, special and victory never produce duplicate score, sound or results.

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

- Parent epic [109 — Recover browser multiplayer and synchronization](109-online-play.md).
- Depends on [117](117-host-session.md).
- [Recovery conventions](README.md#recovery-conventions) · [Multiplayer and local sessions](reference/bundle-inventory.md#multiplayer-and-local-sessions) · [Declaration locations](../detailed-designs/bundle-locations.md#synchronize-play-and-recover-a-connection).
