# 128 — Produce narrated player demonstrations

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 1 day

## Goal

Players can follow the real Open Gym controls to practice on Nine Clouds. Workers can repeat the capture and mix for another lesson.

## Requirements

- [Open Gym and practice](../specs/L2.md) (L2-036)

## Design

- [Production runbook](../videos/README.md) and [worked example](../videos/01-nine-clouds/README.md)

## Definition of done

- [x] 1–5. N/A for changes to gameplay, interface design and journey inventory. This demonstration uses the existing frontend.
- [x] 6. Document the capture, cue, audio and packaging workflow.
- [x] 7. Exercise script and size checks, render and review the example and run npm test.
- [x] 8. Publish to main. No requirement status changes.

## Notes

The initial node --test tools/video/check.test.mjs failed on the absent timeline module. The parser and budget tests now pass. Used the runbook commands for capture, cue validation, rendering and npm test. Reviewed the 42.4 s example on macOS with Chromium and SwiftShader. Checked the macOS system voice fallback separately. Windows instructions require separate host verification.
