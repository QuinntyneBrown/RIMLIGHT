# 133 — Learn the controller on its own screen

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

A player with an Xbox Wireless Controller can connect it, press every button and find out what each one does before a game.

## Requirements

- [L2-073 — Learn the controller by pressing it](../specs/L2.md#l2-073-learn-the-controller-by-pressing-it)
- [L2-002 — Choose and leave an activity](../specs/L2.md#l2-002-choose-and-leave-an-activity)
- [L2-056 — Remap controls by device](../specs/L2.md#l2-056-remap-controls-by-device)

## Design

- [Learn the controller](../detailed-designs/shell/learn-controller/README.md)

## Definition of done

- [x] 1. Added L2-073 and updated L1-012.
- [x] 2. N/A — the repository has no journey catalog.
- [x] 3. N/A — no Magic Patterns design was made. The screen follows the existing menu styles.
- [x] 4. Added six Controller mocks and the menu's seventh choice.
- [x] 5. N/A — the screen reuses the game's tokens, glyphs and buttons. No shared component changed.
- [x] 6. Wrote the detailed design with two diagrams.
- [x] 7. Acceptance tests failed first, then passed.
- [x] 8. Statuses updated. Pushed to the session branch `claude/keen-darwin-xkj4p4`, not `main`.

## Notes

The game already read an Xbox pad through the Gamepad API. A simulated Xbox Wireless Controller went from the title through Pick-up to a running match and a pause with pad presses alone.

The main menu holds seven choices, so its words are slightly smaller.

A physical controller was not available. Check one over USB-C and one over Bluetooth, including rumble.
