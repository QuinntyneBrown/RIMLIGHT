# 130 — Browse RIMLIGHT as responsive HTML mocks

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 5 days

## Goal

A reviewer can open every game interface from disk, follow its actions through the available states and switch themes with a keyboard.

## Requirements

- [Entry, modes, online and presentation](../specs/L1.md)
- [Screen behavior and proposed acceptance cases](../specs/L2.md)

## Design

- [Legacy interface and Magic Patterns links](../design-catalog/screens.md)
- [Screen inventory and coverage](../mocks/README.md)

## Definition of done

- [x] 1–2. Existing L1 and L2 drive the inventory. No journey or behavior changes.
- [x] 3. Associate the catalog captures with mock states.
- [x] 4. Provide themed responsive pages, dialogs and notifications with state navigation.
- [x] 5. Check theme contrast and use a shared component kit ready for extraction.
- [x] 6. Existing [design guides](../detailed-designs/README.md) cover the game behavior.
- [x] 7. Validate coverage, render six views per file and exercise the keyboard paths.
- [x] 8. Commit the gallery, usage instructions and evidence in [pull request 3](https://github.com/QuinntyneBrown/RIMLIGHT/pull/3).

## Notes

The gallery uses the shared styles described in [issue 131](131-design-system.md). The shipped game remains unchanged.

The [gallery](../mocks/index.html) contains 534 page states, 137 dialog states and 49 notification states. All 312 catalog entries have reference links. The [review instructions](../mocks/README.md#rebuild-and-check) reproduce validation.

On 23 December 2026 the coverage checker reported zero errors and warnings. All 118 contrast pairs passed. The 4,320 Chromium captures covered both themes at 360, 768 and 1280 pixels. The review also exercised keyboard navigation, dialog focus and restoration, stacked notices, on-screen input, roster limits and room navigation. Browser captures stay in the ignored local cache.
