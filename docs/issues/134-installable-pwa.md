# 134 — Install RIMLIGHT and play offline

**Status:** Completed · **Type:** Slice · **Journey:** n/a · **Effort:** 1.5 days

## Goal

A player can install RIMLIGHT like an app and start a local game without a connection.

## Requirements

- [L2-074 — Install the game and open it offline](../specs/L2.md#l2-074-install-the-game-and-open-it-offline)

## Design

- [Install the game and play offline](../detailed-designs/shell/install-game/README.md)

## Definition of done

- [x] 1. Added L2-074 and updated L1-001.
- [x] 2. N/A — the repository has no journey catalog.
- [x] 3. N/A — no Magic Patterns design was made. The only new control is an existing button style.
- [x] 4. Added the installable menu mock.
- [x] 5. N/A — no token or shared component changed.
- [x] 6. Wrote the detailed design with two diagrams.
- [x] 7. Acceptance tests failed first, then passed.
- [x] 8. Statuses updated. Pushed to the session branch `claude/keen-darwin-xkj4p4`, not `main`.

## Notes

The acceptance test serves a build from a nested address, stops the server, reloads and starts a Pick-up match. It then publishes a changed build and checks that the open game keeps its own files.

The page title was “RIMLIGHT (Copy)”. It is now “RIMLIGHT”, which an installed window shows.

Installation on Windows, Android, iPhone and iPad needs a manual check over HTTPS.
