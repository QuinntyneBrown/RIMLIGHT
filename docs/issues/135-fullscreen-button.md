# 135 — Add a full screen button

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

A player can enter or leave full screen from the main menu or the pause screen without opening Settings.

## Requirements

- [L2-055 — Configure graphics and gameplay](../specs/L2.md#l2-055-configure-graphics-and-gameplay)

## Design

- [Save preferences and restore a profile](../detailed-designs/shell/save-preferences/README.md#full-screen)
- Magic Patterns: [main menu](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=eJEG4KZ7ihisqoBytCURvT) · [pause](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ?file=rPQpv82FFhTrEpnw66ocfc)
- Mocks: [main menu](../mocks/pages/menu/full-screen.html) · [refused](../mocks/pages/menu/full-screen-refused.html) · [pause](../mocks/dialogs/pause/full-screen.html)

## Definition of done

- [x] 1. L1/L2 requirements added or updated
- [x] 2. Journeys updated at start — N/A — this repository has no journey catalog.
- [x] 3. Magic Patterns design confirmed (UI)
- [x] 4. HTML mocks match the design (UI)
- [x] 5. Design system updated (UI)
- [x] 6. Detailed design written
- [x] 7. Acceptance tests written and failing, then passing; `npm test` green
- [x] 8. Requirement statuses, journeys and this issue's status updated; pushed to `main`

## Notes

- Settings > Picture keeps its Fullscreen row. Live play has no button, so nobody can click it by mistake.
- The historical export has no such button. Most comparison tests hide it by reporting full screen as unsupported. The startup comparison expects it as the only added control.
