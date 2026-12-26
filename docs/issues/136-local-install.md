# 136 — Install the game at rimlight.local

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 0.5 days

## Goal

A Mac user can run one command to build RIMLIGHT and play it at [https://rimlight.local](https://rimlight.local/), without a certificate warning and without disturbing other local sites.

## Requirements

- [L2-001 — Start the game](../specs/L2.md#l2-001-start-the-game)
- [L2-072 — Keep requirements and acceptance tests traceable](../specs/L2.md#l2-072-keep-requirements-and-acceptance-tests-traceable)

## Design

- [Local install](../../tools/local/README.md): commands, installed items and removal

RIMLIGHT gets its own loopback addresses because another program may already hold port 443. A packet filter rule forwards ports 443 and 80 on those addresses to an unprivileged server.

## Definition of done

- [x] 1–5. N/A. Local tooling only. No game behavior or interface changes.
- [x] 6. Installed items and commands documented
- [x] 7. Acceptance tests in `tools/local/local.test.mjs`; `npm test` green
- [x] 8. Installed and opened in Chrome; this issue's status updated; pushed to `main`
