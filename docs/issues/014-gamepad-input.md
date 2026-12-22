# 014 — Recover controller sampling and vibration

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can join, navigate, inspect a pad and reconnect without losing their seat.

## Requirements

- [L2-011 — Join on one screen](../specs/L2.md#l2-011-join-on-one-screen)
- [L2-055 — Configure graphics and gameplay](../specs/L2.md#l2-055-configure-graphics-and-gameplay)
- [L2-056 — Remap controls by device](../specs/L2.md#l2-056-remap-controls-by-device)
- [L2-067 — Protect local state during interruptions](../specs/L2.md#l2-067-protect-local-state-during-interruptions)

## Design

- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)

## Recovery work

**Proposed location**  `frontend/src/input/gamepad/`

**Source evidence**  `FQ`, `s3t`, `mw`, `f3t`, `g3t` and stick navigation.

**Start at**  `mw` in `legacy/assets/index-7IR6YfCS.js`, line 4944, UTF-8 byte 947367.

Recover standard and fallback layouts, button and stick thresholds, stick repeat, slot identity, connection notices and vibration mixing. Keep polling and motor calls behind a browser adapter so fixtures can supply controller frames and unavailable APIs.

## Acceptance check

Drive recorded or synthetic connect, dead-zone, directional hold, release and disconnect frames. Check one join per press, no repeated edge after reconnect and no motor call when rumble is disabled. Label any physical-controller checks separately.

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
- Depends on [013](013-device-bindings.md).
- [Recovery conventions](README.md#recovery-conventions) · [Rendering and device adapters](reference/bundle-inventory.md#rendering-and-device-adapters) · [Declaration locations](../detailed-designs/bundle-locations.md#save-preferences-and-restore-a-profile).
