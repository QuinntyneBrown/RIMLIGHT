# 039 — Recover the renderer and shared court code

**Status:** Open · **Type:** Epic · **Journey:** n/a · **Effort:** 22.5 days

## Goal

Players see the original court surfaces, hoops, crowds and lighting at a quality level their display can sustain.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-060 — Reduce motion and distinguish teams](../specs/L2.md#l2-060-reduce-motion-and-distinguish-teams)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)
- [L2-068 — Adapt rendering quality](../specs/L2.md#l2-068-adapt-rendering-quality)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Child issues

- [ ] [040 — Recover the graphics pipeline and shader patches](040-graphics-pipeline.md) · 3 days
- [ ] [041 — Recover frame pacing and automatic quality](041-adaptive-quality.md) · 2 days
- [ ] [042 — Extract shared scene and material helpers](042-scene-primitives.md) · 2.5 days
- [ ] [043 — Recover playable surfaces and court markings](043-court-floors.md) · 2 days
- [ ] [044 — Recover backboards, hoops and net response](044-hoops-nets.md) · 2 days
- [ ] [045 — Recover spectators and crowd reactions](045-crowd-rendering.md) · 2.5 days
- [ ] [046 — Restore shared court construction and disposal](046-court-lifecycle.md) · 2 days
- [ ] [047 — Recover props, city, cloth and vehicle helpers](047-city-props.md) · 2.5 days
- [ ] [048 — Recover light, terrain, plant and steel helpers](048-outdoor-props.md) · 2 days
- [ ] [049 — Recover lazy venue selection and cancellation](049-court-loader.md) · 2 days

## Notes

Render and dispose a representative fixture at low and high quality. Check that independent court modules can load shared services without importing the application entry or starting another frame loop.

The 10 child issues total 22.5 days. Follow the [recovery conventions](README.md#recovery-conventions) and the [bundle inventory](reference/bundle-inventory.md).
