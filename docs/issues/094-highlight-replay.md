# 094 — Recover highlight capture, playback and skip

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players can watch or skip a highlight without changing the score or losing the current game.

## Requirements

- [L2-019 — Award points and determine the winner](../specs/L2.md#l2-019-award-points-and-determine-the-winner)
- [L2-023 — Review results and choose the next game](../specs/L2.md#l2-023-review-results-and-choose-the-next-game)
- [L2-049 — Handle online results and rematches](../specs/L2.md#l2-049-handle-online-results-and-rematches)
- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)

## Design

- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)
- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/presentation/replay/`

**Source evidence**  `NV`, `ZHt`, `JHt`, `iGt.startReplay`, `stopReplay` and the replay branches of `LYt`.

**Start at**  `JHt` in `legacy/assets/index-7IR6YfCS.js`, line 6834, UTF-8 byte 3228184.

Recover the 300-sample rolling buffer and 180-sample retained candidate, weighting, win selection, time remapping and separate replay view. Preserve the distinct local and online advancement paths. Route replay sounds while suppressing duplicated live callouts, rumble and totals.

## Acceptance check

Force a candidate across buffer wrap, run it to completion and skip it from a second seat. Check matching live state, binding label, sound and one set of score events. Confirm practice suppression and continued advancement using an online-session fixture.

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

- Parent epic [088 — Recover the playable match and its presentation](088-live-presentation.md).
- Depends on [087](087-sound-service.md), [092](092-match-hud.md).
- [Recovery conventions](README.md#recovery-conventions) · [Match view and venue loading](reference/bundle-inventory.md#match-view-and-venue-loading) · [Declaration locations](../detailed-designs/bundle-locations.md#follow-the-match-and-replay-highlights).
