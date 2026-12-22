# Frontend verification

This is an integration checkpoint. The game runs from [frontend](../README.md). The complete contribution record, independent review and final evidence are still pending.

Use the [test index](coverage.md) to find the local comparisons. After [setup](../README.md), run `npm test` at the root to check the export, recovered modules, browser behavior and production build. Run `npm --prefix frontend run test:isolated` to build a second copy from the standalone inputs and exercise local play, failed imports, both workers and display recovery across all ten courts. Run `node frontend/tools/recovery/audit.mjs` and `node frontend/tools/recovery/trace.mjs` to check the ledgers and test links.

Browser checks use Chromium, simulated controllers and controlled network peers. They do not certify physical devices, production performance or a live room service.
