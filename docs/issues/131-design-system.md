# 131 — Extract the RIMLIGHT design system

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 5 days

## Goal

Designers and engineers can inspect a component, try its states and use the same styles as the HTML mocks.

## Requirements

- [Game behavior and presentation](../specs/L1.md)
- [Acceptance criteria and traceability](../specs/L2.md)

## Design

- [HTML inventory](../mocks/README.md)
- [Design system](../design-system/README.md)

## Definition of done

- [x] 1–2. Use the existing requirements and journeys. This change documents the interface.
- [x] 3–4. Start from the [legacy catalog](../design-catalog/screens.md) and all 720 checked HTML states.
- [x] 5. Publish the token files, foundations, component library and interaction patterns in the repository.
- [x] 6. Preserve the existing [technical designs](../detailed-designs/README.md).
- [x] 7. Check structure, links, contrast, screenshots and keyboard movement after sharing the styles.
- [x] 8. Record drift and verification results in [pull request 3](https://github.com/QuinntyneBrown/RIMLIGHT/pull/3).

## Notes

The game runtime and its gameplay requirements stay unchanged.

The [verification record](../design-system/README.md#verification-record) covers 85 library pages, 134 contrast checks, 510 library renders and 4,320 mock renders. The [drift log](../design-system/README.md#drift-found-in-the-mocks) records the visual changes and baseline comparison.
