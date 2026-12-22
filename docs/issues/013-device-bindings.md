# 013 — Extract keyboard, pointer and binding maps

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Both local keyboard layouts can play at once and prompts follow the most recent input.

## Requirements

- [L2-011 — Join on one screen](../specs/L2.md#l2-011-join-on-one-screen)
- [L2-056 — Remap controls by device](../specs/L2.md#l2-056-remap-controls-by-device)
- [L2-058 — Adapt to orientation and input availability](../specs/L2.md#l2-058-adapt-to-orientation-and-input-availability)

## Design

- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)

## Recovery work

**Proposed location**  `frontend/src/input/bindings/`

**Source evidence**  `pb`, `W5t`, `ED`, `H3t` keyboard and pointer handlers, and the control reference table in L2.

**Start at**  `pb` in `legacy/assets/index-7IR6YfCS.js`, line 4944, UTF-8 byte 930921.

Name the device and action tables. Isolate key labels, layout fallback, pointer state, focus behavior, repeat suppression, rebinding conflicts and per-device reset. Keep browser key codes distinct from displayed labels. Expose sampled values and one-shot presses without importing menus.

## Acceptance check

Replay interleaved primary and secondary key sequences including period and arrows. Compare pointer input, held keys, focus loss and release. Verify a displaced binding, a refused last-binding removal and reset of just one device.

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
- [Recovery conventions](README.md#recovery-conventions) · [Rendering and device adapters](reference/bundle-inventory.md#rendering-and-device-adapters) · [Declaration locations](../detailed-designs/bundle-locations.md#save-preferences-and-restore-a-profile).
