# 050 — Recover all ten venue modules

**Status:** Open · **Type:** Epic · **Journey:** n/a · **Effort:** 25.5 days

## Goal

Players can select any of the ten courts and recognize its scenery and reactions before, during and after play.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Child issues

- [ ] [051 — Recover The Underline](051-court-underline.md) · 2 days
- [ ] [052 — Recover The Deep End](052-court-deepend.md) · 2 days
- [ ] [053 — Recover Nine Clouds](053-court-nineclouds.md) · 2.5 days
- [ ] [054 — Recover Saltwater Pier](054-court-pier.md) · 2.5 days
- [ ] [055 — Recover Morro Alto](055-court-morro.md) · 2.5 days
- [ ] [056 — Recover Mirage Drive-In](056-court-mirage.md) · 3 days
- [ ] [057 — Recover The Icebox](057-court-icebox.md) · 2.5 days
- [ ] [058 — Recover Lantern Row](058-court-lantern.md) · 3 days
- [ ] [059 — Recover Glasshouse](059-court-glasshouse.md) · 3 days
- [ ] [060 — Recover The Crown](060-court-crown.md) · 2.5 days

## Notes

Load every builder through the new registry, compare fixed camera frames at two quality levels and switch between courts twice. Reuse shared helpers. Keep gameplay modifiers in the match configuration.

The 10 child issues total 25.5 days. Follow the [recovery conventions](README.md#recovery-conventions) and the [bundle inventory](reference/bundle-inventory.md).
