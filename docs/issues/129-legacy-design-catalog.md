# 129 — Catalog the legacy interface in Magic Patterns

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 4 days

## Goal

Designers can look up a legacy screen, dialog, control, font, icon or effect, open its Magic Patterns design and compare the screenshot with the running export.

## Requirements

- [Legacy behavior](../specs/L2.md) including startup, navigation, local play, multiplayer, match presentation and settings

## Design

- [Catalog and visual review](../design-catalog/README.md)
- [RIMLIGHT](https://www.magicpatterns.com/os/2hf2Nyr32g98TnUWyKCPRZ)

## Definition of done

- [x] 1–2. N/A for requirements and journeys. This documents the existing export.
- [x] 3. Reproduce the captured legacy screens and dialogs in Magic Patterns.
- [x] 4. Compare each design with its browser reference at least five times and record differences.
- [x] 5. Inventory the captured visual elements, fonts, icons and effects with direct design links.
- [x] 6. Document how captures and fixture states were produced.
- [x] 7. Check the catalog, screenshots and repository tests.
- [x] 8. Publish through [pull request 2](https://github.com/QuinntyneBrown/RIMLIGHT/pull/2) to main.
- [ ] 9. Resolve outstanding visual differences and verify remaining states.

## Notes

The [screen table](../design-catalog/screens.md) covers 312 designs. The [five-pass report](../design-catalog/review.md) records 183 exact screens and 15,120 exact regions out of 17,465. The [coverage audit](../design-catalog/coverage.md) explains which styles still need examples and which ones belong to parents or hidden controls. WebGL layers are sampled stills.

All six catalog and browser viewer checks passed. Of 224 frontend tests, 216 passed in the first run and another six passed on serial retry. The live match frame comparison in `presentation/live.test.mjs` and the results wait in `standalone/play.test.mjs` still failed on a further retry. The legacy game, frontend and its tests are unchanged.
