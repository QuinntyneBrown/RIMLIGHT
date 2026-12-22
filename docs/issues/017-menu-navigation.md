# 017 — Recover menu focus and route history

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

## Goal

Players can move between screens, back out and return to the expected selection with a keyboard, pointer or controller.

## Requirements

- [L2-002 — Choose and leave an activity](../specs/L2.md#l2-002-choose-and-leave-an-activity)
- [L2-003 — Reflect profile state in the menu](../specs/L2.md#l2-003-reflect-profile-state-in-the-menu)
- [L2-058 — Adapt to orientation and input availability](../specs/L2.md#l2-058-adapt-to-orientation-and-input-availability)

## Design

- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)

## Recovery work

**Proposed location**  `frontend/src/ui/navigation/`

**Source evidence**  `_Gt`, `Fi`, `fx`, `DGt`, `UGt`, `hYt`, `uYt`, the shared menu components near `La` and the route table.

**Start at**  `UGt` in `legacy/assets/index-7IR6YfCS.js`, line 6834, UTF-8 byte 3276265.

Separate the Preact roots, focus manager, shared primitives, navigation stack and transient flow data. Name the push, replace, pop and return-to operations. Use injected screen factories while routes are being recovered. Preserve touch detection and the portrait overlay.

## Acceptance check

Run a fixture with nested menus. Compare pointer focus, directional navigation, Back at the root, return to a missing route and remount without duplicate handlers. Check 390 × 844, 720 × 900 and 721 × 900 layouts.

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
- Depends on [008](008-restore-libraries.md), [009](009-serve-assets.md), [015](015-input-router.md).
- [Recovery conventions](README.md#recovery-conventions) · [Navigation and overlays](reference/bundle-inventory.md#navigation-and-overlays) · [Declaration locations](../detailed-designs/bundle-locations.md#enter-the-game).
