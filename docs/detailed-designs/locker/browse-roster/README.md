# Compare athletes, crews and career totals

## Overview

The Locker connects 30 built-in *athletes*, each a playable basketball character, to ten *crews*, each a three-person team with a home court. People shows individual abilities, Crews shows lineups and Numbers summarizes the local profile. Created athletes appear alongside the built-in roster.

## Description

`DVt` switches panels. `OVt` merges `roster` with `profile.customs` and uses `GR` to build the portrait grid. Selection state in `Hh` retains the athlete and crew between panels. `NVt` shows a closer view, cycles camera framing and opens practice via `Lit`. A built-in athlete links to the rest of the crew. A custom athlete exposes edit, copy and removal actions.

`LYt.character` searches `Ja`, local customs and lobby customs in that order. An unresolved ID falls back to the first built-in athlete. `portrait` uses [roster images](../../../../frontend/public/img/portraits/) for built-ins and the [portrait cache](../create-athlete/README.md) for customs.

`FVt` looks up the selected crew in `f2`, resolves its members and finds its court in `K1`. Confirming a crew opens its first member in People. `BVt` reads games, wins, points, dunks, broken ankles, specials and best scoring run from `profile.records`. It subtracts wins from games for losses and reads blocks lit from `circuit.beaten.length`. A local game with people on both sides counts toward games without adding a win.

**Source evidence** · [`DVt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`OVt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`GR`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`NVt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`FVt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`BVt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9074) · [`LYt`](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/index-7IR6YfCS.js#L9155)

**Local check.** The fresh Locker showed Cannonball, the Lifeguards, ten ratings, the Belly Flop perk and signature moves. Saving a custom athlete returned to People with that athlete selected.

## Diagrams

### System context

The Locker combines the built-in catalog with the current browser profile.

![System context for compare athletes, crews and career totals](diagrams/c4-context.png)

### Containers

Built-in portraits load by athlete ID. Custom entries and totals come from the in-memory profile restored at launch.

![Containers for compare athletes, crews and career totals](diagrams/c4-container.png)

### Components

The panel switch connects the two catalog views to the same athlete lookup. Numbers reads profile counters separately.

![Components for compare athletes, crews and career totals](diagrams/c4-component.png)

### Class structure

Crew membership and home courts use IDs. The local profile owns career totals independently of the built-in catalog.

![Class structure for compare athletes, crews and career totals](diagrams/class-structure.png)

### Behaviour — Inspect a crew or career totals

A crew selection supplies a member ID to People. The Numbers panel derives totals without starting a match.

![Behaviour — Inspect a crew or career totals for compare athletes, crews and career totals](diagrams/sequence-browse.png)

[Design index](../../README.md) · [PlantUML sources](diagrams/)
