# 057 — Recover The Icebox

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players can load The Icebox, home of Cold Storage, with the original setting, court cues and house-rule choice.

## Requirements

- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-066 — Handle browser and rendering failures](../specs/L2.md#l2-066-handle-browser-and-rendering-failures)

## Design

- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)
- [Set up a Pick-up game](../detailed-designs/modes/start-pick-up/README.md)

## Recovery work

**Proposed location**  `frontend/src/courts/icebox/`

**Source evidence**  `legacy/assets/icebox-DMC1ORkG.js` exports `po` as `build`. Registry ID `icebox`.

**Start at**  `po` in `legacy/assets/icebox-DMC1ORkG.js`, line 265, UTF-8 byte 90383.

Recover the ice surface, container hoop supports, sky, steelwork and reactive surface callbacks for block, shove, dive and trick. Keep delayed win work cancellable. Export a readable `build` function and register it under `icebox`.

## Acceptance check

Compare reflections at both quality settings and sample the aftermath of a dive and a trick. Trigger a win and leave before its delayed callback. Confirm the following venue remains unaffected. Compare the enabled configuration (`traction = 0.65, ankle = 1.2`) to the unmodified defaults with house rules off.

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

- Parent epic [050 — Recover all ten venue modules](050-venue-modules.md).
- Depends on [021](021-match-configuration.md), [048](048-outdoor-props.md), [049](049-court-loader.md).
- [Recovery conventions](README.md#recovery-conventions) · [File inventory](reference/bundle-inventory.md#file-inventory) · [Declaration locations](../detailed-designs/bundle-locations.md#load-a-court-and-recover-the-display).
