# Advance through Afterhours

## Overview

Afterhours is a single-player campaign. Each *block* pairs a court with a defending crew. A win lights that block on the city map. The *squad* includes everyone recruited so far. The *active three* play the next challenge.

## Description

`oYt` uses `aY` to reject duplicates and limit the opening three to one built-in athlete per starting crew. Lifeguards, Third Rail and Roof Rats qualify. Custom IDs bypass the crew restriction. `WGt` seeds `profile.circuit` with the squad, active IDs, difficulty, empty `beaten` and `finished = false`.

`nYt` renders the map. `px` groups courts and `K8` tests entry. Won blocks stay accessible. A finished campaign opens all blocks. `Eit` combines the tier target from `GGt` with the `HGt` difficulty lookup. Opponent levels follow saved difficulty indices 0 through 3 from left to right.

| Court IDs | First access | Target | Opponent levels |
|---|---|---:|---|
| `deepend`, `underline`, `nineclouds` | Initial selection | 11 | 0, 0, 1, 2 |
| `pier`, `morro`, `mirage` | Two wins in the first group | 15 | 0, 1, 2, 3 |
| `icebox`, `lantern`, `glasshouse` | Two wins in the second group | 21 | 0, 1, 2, 3 |
| `crown` | All nine other blocks lit | 21 | 1, 2, 3, 3 |

`aYt` stages the challenge. `VGt` swaps an active player for a squad member on the bench. `Cit` replaces rivals already in the squad. Candidates exclude the defending crew, Kilowatt, the squad and existing opponents. The ranking favors matching positions and similar heights with a court-specific tie term.

On a team-zero win, `uYt.results` marks the new block in the menu flow and persists `XGt` before the results choice. `XGt` keeps beaten IDs unique and marks the Crown finish. A loss sets the crew response without advancing. `Iit` checks recruitment eligibility against the opening three and later additions. `rYt` offers remaining members or Nobody. `qGt` appends the selected ID without changing the active three. The Crown win opens `lYt`.

**Source evidence** · [`oYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`aY`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`WGt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`K8`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`Eit`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`Cit`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`VGt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`Iit`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834) · [`rYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`XGt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L6834)

**Local check.** Selecting Cannonball disabled the other Lifeguards. Adding Turnstile and Antenna opened a 0-of-10 map. The Deep End preview showed Lanes, Whistle and Big Batch opposite the saved three.

## Diagrams

### System context

The campaign maps a local player’s wins to ten court challenges.

![System context for advance through Afterhours](diagrams/c4-context.png)

### Containers

The same client runs the match and commits the next map state.

![Containers for advance through Afterhours](diagrams/c4-container.png)

### Components

The map checks eligibility before the preview constructs a match. Results update the campaign before recruitment.

![Components for advance through Afterhours](diagrams/c4-component.png)

### Class structure

The circuit stores IDs. A match resolves those IDs to definitions after applying bench changes and substitutions.

![Class structure for advance through Afterhours](diagrams/class-structure.png)

### Behaviour — Select a court and assemble opponents

The squad exclusion applies even to athletes on the bench.

![Behaviour — Select a court and assemble opponents for advance through Afterhours](diagrams/sequence-challenge.png)

### Behaviour — Settle a challenge and offer a recruit

A victory updates the save before the player decides whether to add a rival.

![Behaviour — Settle a challenge and offer a recruit for advance through Afterhours](diagrams/sequence-victory.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
