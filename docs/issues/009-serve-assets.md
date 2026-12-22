# 009 — Restore media paths and style loading

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 1.5 days

## Goal

The frontend shows the supplied type, artwork and layout, and retrieves music from the expected locations.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-015 — Select a venue and house rule](../specs/L2.md#l2-015-select-a-venue-and-house-rule)
- [L2-050 — Identify the court and follow live play](../specs/L2.md#l2-050-identify-the-court-and-follow-live-play)
- [L2-054 — Mix audio and find credits](../specs/L2.md#l2-054-mix-audio-and-find-credits)
- [L2-058 — Adapt to orientation and input availability](../specs/L2.md#l2-058-adapt-to-orientation-and-input-availability)

## Design

- [Recover and verify JavaScript](../detailed-designs/engineering/recover-source/README.md)
- [RIMLIGHT software design](../detailed-designs/README.md)
- [Enter the game](../detailed-designs/shell/enter-game/README.md)
- [Load a court and recover the display](../detailed-designs/presentation/load-court/README.md)

## Recovery work

**Proposed location**  `frontend/index.html`, `frontend/src/assets/`

**Source evidence**  `legacy/assets/index-D04asImT.css`, `legacy/assets/base-BoHeUaGz.css`, `legacy/img/`, 69 MP3 files in `legacy/music/`, bundled fonts, `legacy/icon.svg`, the inline preload and `legacy/licences.txt`.

**Start at**  `mc` in `legacy/assets/index-7IR6YfCS.js`, line 4950, UTF-8 byte 1355465.

Stage only the needed non-JavaScript resources for independent builds. Resolve relative font, image, music and dynamic stylesheet paths, retaining the original file bytes, preload conditions and credits. Preserve lazy loading of court styles. Do not copy the compiled scripts as static assets.

## Acceptance check

Check both development and built output at a nested URL. Resolve every referenced file including 30 portraits, ten previews and the music catalog, check font loading and compare the splash. With stored master or music volume zero, verify the conditional music preload is absent.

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

- Parent epic [003 — Establish the JavaScript recovery workflow](003-frontend-foundation.md).
- Depends on [005](005-frontend-project.md).
- [Recovery conventions](README.md#recovery-conventions) · [Audio and motion assets](reference/bundle-inventory.md#audio-and-motion-assets).
