# 090 — Recover ball visuals, markers and court effects

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players can identify the controlled athlete, intended receiver, ball and important contacts on the court.

## Requirements

- [L2-025 — Time shots and fakes](../specs/L2.md#l2-025-time-shots-and-fakes)
- [L2-027 — Target passes and lobs](../specs/L2.md#l2-027-target-passes-and-lobs)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-051 — Change camera and read action cues](../specs/L2.md#l2-051-change-camera-and-read-action-cues)
- [L2-060 — Reduce motion and distinguish teams](../specs/L2.md#l2-060-reduce-motion-and-distinguish-teams)

## Design

- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/presentation/effects/`

**Source evidence**  `Mxt`, `_xt`, `Uxt`, `pvt`, `mvt`, `yvt` and `_vt`.

**Start at**  `_vt` in `legacy/assets/index-7IR6YfCS.js`, line 6038, UTF-8 byte 1606176.

Recover ball rendering, floor markers, lob cues, trails, contact effects, particles and supporting shaders. Preserve reusable pools, ordering, depth behavior and per-side colors. Apply reduced-flash choices without suppressing the underlying action cue.

## Acceptance check

Compare a controlled player change, pass, lob, rebound, dunk and special on a fixed timeline. Inspect alignment with the floor and ball, marker colors and effect retirement. Repeat with Calm lights and zero shake.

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
- Depends on [042](042-scene-primitives.md), [089](089-match-camera.md).
- [Recovery conventions](README.md#recovery-conventions) · [Camera and court effects](reference/bundle-inventory.md#camera-and-court-effects) · [Declaration locations](../detailed-designs/bundle-locations.md#follow-the-match-and-replay-highlights).
