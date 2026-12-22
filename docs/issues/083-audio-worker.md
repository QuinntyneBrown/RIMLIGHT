# 083 — Extract the embedded audio worker and fallback

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Sound preparation stays responsive and still works when worker creation fails.

## Requirements

- [L2-052 — Present highlights and commentary](../specs/L2.md#l2-052-present-highlights-and-commentary)
- [L2-054 — Mix audio and find credits](../specs/L2.md#l2-054-mix-audio-and-find-credits)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)

## Design

- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/src/audio/worker.js`, `frontend/src/audio/bank.js`

**Source evidence**  Embedded `Ctt`, `hH`, `jwt`, `t8t` and the yielding `Kwt` fallback.

**Start at**  `Ctt` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1246156.

Recover the worker as a standalone readable module using shared synthesis code. Preserve the ready message, job IDs, transferable channel buffers, error replies, job coalescing and owner release. Recover the time-sliced main-thread fallback and cancellation. Remove the need for stringified executable code.

## Acceptance check

Check the ready ID of −1, two jobs completing out of order, duplicate requests, transferred buffers and a failed job. Disable workers and compare samples with the same job on the main thread. Dispose while busy and verify no late cache entry or live worker.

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

- Parent epic [081 — Recover music, sound effects and the audio worker](081-browser-audio.md).
- Depends on [082](082-audio-synthesis.md).
- [Recovery conventions](README.md#recovery-conventions) · [Embedded workers](reference/bundle-inventory.md#embedded-workers) · [Declaration locations](../detailed-designs/bundle-locations.md#follow-the-match-and-replay-highlights).
