# 070 — Recover the limb and ball contact solver

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2.5 days

## Goal

Hands follow the ball and feet remain grounded for athletes of different sizes.

## Requirements

- [L2-024 — Move, sprint and shield](../specs/L2.md#l2-024-move-sprint-and-shield)
- [L2-025 — Time shots and fakes](../specs/L2.md#l2-025-time-shots-and-fakes)
- [L2-026 — Finish a drive](../specs/L2.md#l2-026-finish-a-drive)
- [L2-027 — Target passes and lobs](../specs/L2.md#l2-027-target-passes-and-lobs)
- [L2-029 — Defend and recover the ball](../specs/L2.md#l2-029-defend-and-recover-the-ball)

## Design

- [Control an athlete during a possession](../detailed-designs/match/play-possession/README.md)
- [Follow the match and replay highlights](../detailed-designs/presentation/watch-match/README.md)

## Recovery work

**Proposed location**  `frontend/src/motion/solver/`

**Source evidence**  `hOt` and the nearby hand, grip and reach helpers.

**Start at**  `hOt` in `legacy/assets/index-7IR6YfCS.js`, line 6038, UTF-8 byte 2446731.

Break the solver into named coordinate transforms, joint constraints, palm and grip targets and post-blend adjustments. Document local versus world units and preserve fallback axes, clamping and left/right symmetry. Test with recorded skeleton fixtures.

## Acceptance check

Compare wrist, palm, elbow and ankle transforms for small and tall bodies, either dominant hand, an extended reach and a near-zero target vector. Check finite transforms and the reference hand-to-ball distance.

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

- Parent epic [061 — Recover movement data and athlete animation](061-athlete-animation.md).
- Depends on [066](066-locomotion.md), [067](067-contact-poses.md), [068](068-finish-poses.md), [069](069-signature-poses.md).
- [Recovery conventions](README.md#recovery-conventions) · [Motion and pose generation](reference/bundle-inventory.md#motion-and-pose-generation) · [Declaration locations](../detailed-designs/bundle-locations.md#control-an-athlete-during-a-possession).
