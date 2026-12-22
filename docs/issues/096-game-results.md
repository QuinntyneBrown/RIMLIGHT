# 096 — Recover results, career credit and rematches

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Players see the right winner and box score, earn credit once and can choose their next activity.

## Requirements

- [L2-006 — Update career numbers exactly once](../specs/L2.md#l2-006-update-career-numbers-exactly-once)
- [L2-022 — Pause, resume or abandon local play](../specs/L2.md#l2-022-pause-resume-or-abandon-local-play)
- [L2-023 — Review results and choose the next game](../specs/L2.md#l2-023-review-results-and-choose-the-next-game)
- [L2-049 — Handle online results and rematches](../specs/L2.md#l2-049-handle-online-results-and-rematches)
- [L2-053 — Inspect the box score](../specs/L2.md#l2-053-inspect-the-box-score)

## Design

- [Score a basket and finish a game](../detailed-designs/match/finish-game/README.md)
- [Compare athletes, crews and career totals](../detailed-designs/locker/browse-roster/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/app/settlement.js`, `frontend/src/ui/match/results/`

**Source evidence**  `EWt`, `mqt`, `gqt`, `Tqt`, `LYt.matchFrame`, `record`, `restart` and `reported`.

**Start at**  `gqt` in `legacy/assets/index-7IR6YfCS.js`, line 9074, UTF-8 byte 3585250.

Recover the non-replay delay, skip gate, results pages, headline, awards, bill, local record eligibility and routing. Separate campaign, adaptive and online result hooks from career updates. Retain the same setup with a fresh seed for a replayed game.

## Acceptance check

Compare results at 4.6 seconds and a fresh skip after 2.5. Reopen both pages on a 15–0 fixture. Check one career write, two-sided totals without a single-side win, no practice or spectator credit, and a rematch at 0–0 with reset view state.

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

- Parent epic [088 — Recover the playable match and its presentation](088-live-presentation.md).
- Depends on [093](093-match-commentary.md), [094](094-highlight-replay.md), [095](095-pause-recovery.md).
- [Recovery conventions](README.md#recovery-conventions) · [Navigation and overlays](reference/bundle-inventory.md#navigation-and-overlays) · [Declaration locations](../detailed-designs/bundle-locations.md#score-a-basket-and-finish-a-game).
