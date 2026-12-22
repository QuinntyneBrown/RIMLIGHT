# 063 — Recover motion decoding, sampling and retry

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

The first match can prepare movement once, recover from a failed download and play smooth clips.

## Requirements

- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)

## Recovery work

**Proposed location**  `frontend/src/motion/decode/`

**Source evidence**  Pose channels and interpolation near `E6`, `Btt`, `C8t`, `Utt`, `D8t` and `O8t`.

**Start at**  `Btt` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1370710.

Recover channel offsets, unpacking, channel interpolation, looping, falls, mirroring and batched decoding. Preserve asynchronous yielding and shared in-flight promise semantics. Keep data acquisition independent of game startup.

## Acceptance check

Check first, middle, last and wraparound samples for movement and each action set. Issue two concurrent requests, reject the first load, then retry. Confirm one shared decode per attempt and identical output arrays.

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

- Parent epic [061 — Recover movement data and athlete animation](061-athlete-animation.md).
- Depends on [006](006-compare-builds.md), [062](062-motion-data.md).
- [Recovery conventions](README.md#recovery-conventions) · [Audio and motion assets](reference/bundle-inventory.md#audio-and-motion-assets) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
