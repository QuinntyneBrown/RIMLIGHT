# 121 — Verify independent frontend recovery and handoff

**Status:** Open · **Type:** Epic · **Journey:** n/a · **Effort:** 9.5 days

## Goal

Players can run the recovered game from the frontend alone and reviewers can tell which behaviors were verified and which still need evidence.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-023 — Review results and choose the next game](../specs/L2.md#l2-023-review-results-and-choose-the-next-game)
- [L2-048 — Continue through interruption](../specs/L2.md#l2-048-continue-through-interruption)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable) (proposed)

## Design

- [RIMLIGHT software design](../detailed-designs/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)
- [Synchronize play and recover a connection](../detailed-designs/online/synchronize-match/README.md)

## Child issues

- [ ] [122 — Verify all venues and display recovery](122-court-matrix.md) · 2 days
- [ ] [123 — Verify local play, saved profiles and controls](123-local-parity.md) · 2.5 days
- [ ] [124 — Verify online flows with controlled peers](124-online-parity.md) · 2 days
- [ ] [125 — Audit source coverage and readability](125-source-audit.md) · 1.5 days
- [ ] [126 — Prove a clean standalone frontend build](126-standalone-build.md) · 1.5 days

## Notes

Start from a clean checkout and follow the frontend instructions. Pass the local comparisons, save the comparison report for reviewers and separate fixture results from tests that need external hardware or a service.

The 5 child issues total 9.5 days. Follow the [recovery conventions](README.md#recovery-conventions) and the [bundle inventory](reference/bundle-inventory.md).
