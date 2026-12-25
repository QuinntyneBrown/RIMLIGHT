# 134 — Run the comparison tests on macOS

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 0.25 days

## Goal

`npm test` passes on macOS without setting `TMPDIR`.

## Cause

The comparison suite unpacks the archived export into the system temp folder. On macOS that folder is a symlink from `/var` to `/private/var`. Node resolves the symlink in module URLs, so the test loader compared two different paths, skipped its hook and ran browser startup code. Tests then failed with `document is not defined`.

## Definition of done

- [x] 1–6. N/A. Test tooling only. No product behavior or interface changes.
- [x] 7. Resolve the unpacked folder's real path in `frontend/tools/reference/fixture.mjs`
- [x] 8. `npm test` green on macOS; pushed to `main`
