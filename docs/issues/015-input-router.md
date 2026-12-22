# 015 — Route device actions to menus and match slots

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Menu confirmation, device capture and live basketball controls respond only in their intended context.

## Requirements

- [L2-011 — Join on one screen](../specs/L2.md#l2-011-join-on-one-screen)
- [L2-012 — Assign sides and lock readiness](../specs/L2.md#l2-012-assign-sides-and-lock-readiness)
- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-028 — Play without the ball and change control](../specs/L2.md#l2-028-play-without-the-ball-and-change-control)
- [L2-056 — Remap controls by device](../specs/L2.md#l2-056-remap-controls-by-device)
- [L2-067 — Protect local state during interruptions](../specs/L2.md#l2-067-protect-local-state-during-interruptions)

## Design

- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)
- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)

## Recovery work

**Proposed location**  `frontend/src/input/router.js`

**Source evidence**  `H3t`, `G3t`, `z3t` and the action sampling calls from `LYt`.

**Start at**  `H3t` in `legacy/assets/index-7IR6YfCS.js`, line 4944, UTF-8 byte 951570.

Recover input ownership and frame boundaries. Expose navigation, capture, join and per-seat match commands, including direction transforms, teammate targets and device source changes. Release listeners, pointer state and pending presses on blur, screen change and disposal.

## Acceptance check

Send the same event sequence through both routers for a keyboard, mouse and a synthetic pad. Assert a captured key never triggers play, a held button does not confirm twice and only the assigned seat changes on a switch.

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
- Depends on [014](014-gamepad-input.md).
- [Recovery conventions](README.md#recovery-conventions) · [Rendering and device adapters](reference/bundle-inventory.md#rendering-and-device-adapters) · [Declaration locations](../detailed-designs/bundle-locations.md#enter-the-game).
