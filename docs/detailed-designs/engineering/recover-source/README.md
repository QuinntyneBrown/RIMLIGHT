# Recover and verify JavaScript

[Design index](../../README.md) · [L2-001](../../../specs/L2.md#l2-001-start-the-game) · [L2-066](../../../specs/L2.md#l2-066-handle-browser-and-rendering-failures) · [L2-072](../../../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable)

A maintainer needs to trace a difference in a played match to a specific source file. The [original export](https://github.com/QuinntyneBrown/RIMLIGHT/tree/1b9587cec2d701caa699486eba0984850add7e51/legacy) remains in Git history. The build starts at `frontend/index.html`. Only comparisons and historical capture tools need access to reference JavaScript.

## Standalone checkout

[Issue 132](../../../issues/132-remove-legacy.md) separates playback from preservation. The existing context, container and sequence diagrams place the export outside the client boundary.

| Requirement | Parent | Acceptance criterion |
| --- | --- | --- |
| L2-072.4 | L1-016 | Given the pinned historical export, when recovery checks run, then identify every original file, module boundary and worker, report changed or missing inputs by name and keep all reference code out of the production bundle. |
| L2-072.5 | L1-016 | Given only the built frontend under a nested URL, when a player starts a local game, then every required asset and worker loads from that deployment and play can continue through results. |
| L2-072.6 | L1-016 | Given a checkout without the original export, when a reviewer runs the game, HTML mocks or design system, then each uses local frontend resources without a legacy directory, a history lookup or an external asset service. |

Vite serves the game from `frontend/src` and `frontend/public`. Both static guides reuse the frontend font definitions, local images and licence notices. The issue viewer and saved comparison tables read repository documents. None of these paths materializes reference code.

Comparison tools read the pinned tree from local Git history into a temporary directory outside the checkout. The inventory checks the recorded file hashes before any reference module runs. Test processes share the verified directory for the duration of a suite. The owning process removes it on exit. A missing object or mismatched digest fails comparison with a diagnostic. The isolated build and its standalone browser checks use only the frontend files.

## System boundary

![Contributor, game and export](diagrams/c4-context.png)

![Development and production containers](diagrams/c4-container.png)

The browser loads the application, scene code, authored data and media from the same deployment. A network adapter may connect to an external carrier during online play. Offline tests prevent external requests. Reference and candidate runs have separate loopback origins and fresh storage. No user profile, live room or production service is needed.

## Ownership

![Recovery and runtime components](diagrams/c4-component.png)

The [inventory](../../../issues/reference/bundle-inventory.md) identifies source regions by UTF-8 byte range. The parser records scopes before name changes. A declaration owns its reads and writes. A field, storage key, URL or network tag keeps its existing spelling. Name suggestions from different slices are reconciled by file and binding. An exported short name is resolved through the importing module's alias before splitting that module. A shared helper must never import the application entry.

![Source and test records](diagrams/class-structure.png)

## Compare a change

![Read-only discovery and review](diagrams/sequence-discover.png)

Inventory generation sorts paths, records SHA-256 digests, and decodes each embedded worker once. Missing or changed files fail the comparison. Packed motion records, source code and third-party modules have different owners. Dependency versions and licenses accompany the build. The recovered names describe observed behavior. The input has no source map to prove author spelling.

![Play the same scenario twice](diagrams/sequence-compare.png)

Use a fixed seed, tick sequence and initial settings for simulation checks. Compare IDs, events, possessions, scores and writes exactly. Report tolerance at the point a floating-point, audio or rendering comparison needs one. A browser test records the browser version, build digest and setup for each capture. A failing comparison reports the step, expected value and actual value. Fault injection stays in the test context.

## Integration

[The backlog](../../../issues/README.md#javascript-recovery) defines direct prerequisites. Independent jobs own their issue-specific work in isolated checkouts. The maintainer reviews contributions together, resolves shared bindings and tests the combined source tree. Each changed behavior has an L2 reference and an executable check. Closure requires a self-contained build and a local game through results. Physical controllers, external service capacity and production diagnostics require distinct evidence.
