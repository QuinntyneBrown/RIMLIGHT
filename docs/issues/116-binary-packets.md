# 116 — Recover the input and snapshot codecs

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Two compatible clients interpret the same timed movements, button presses, scores and events.

## Requirements

- [L2-045 — Fill seats and watch](../specs/L2.md#l2-045-fill-seats-and-watch)
- [L2-048 — Continue through interruption](../specs/L2.md#l2-048-continue-through-interruption)
- [L2-063 — Validate room and player inputs](../specs/L2.md#l2-063-validate-room-and-player-inputs)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)

## Recovery work

**Proposed location**  `frontend/src/online/codec/`

**Source evidence**  `yQ`, `SH`, `ebt`, `net`, `Gtt` and state descriptor helpers shared with `gl`.

**Start at**  `SH` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1390183.

Recover the 15-byte input header, signed axes, little-endian buttons, echoed timing, state, events and future samples. Document field order and units. Keep format constants and wire keys compatible while naming local variables clearly.

## Acceptance check

Compare bytes against export fixtures for neutral and maximum axes, multiple local seats, tick boundaries and a snapshot carrying a score. Round-trip both directions. Confirm truncated data, mismatched dimensions and invalid states follow the original rejection path.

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
- Depends on [030](030-control-slots.md), [110](110-room-protocol.md).
- [Recovery conventions](README.md#recovery-conventions) · [Multiplayer and local sessions](reference/bundle-inventory.md#multiplayer-and-local-sessions) · [Declaration locations](../detailed-designs/bundle-locations.md#synchronize-play-and-recover-a-connection).
