# RIMLIGHT software design

RIMLIGHT runs three-on-three street basketball in a browser. One client handles mode selection, six athletes, the ball, the scoreboard and sound. Local games run entirely in the tab after their assets load. Online play adds a shared room and an authoritative match state.

## Feature guides

Each guide pairs implementation details with inline diagrams. **Local check** identifies behavior observed in Chrome. **Source evidence** links to declarations in the distributed module. The [bundle locator](bundle-locations.md) gives exact offsets for symbols that share a minified line.

| Area | Design | Main decisions |
|---|---|---|
| Engineering | [Recover and verify JavaScript](engineering/recover-source/README.md) | Reference inventory, module ownership, integration and independent playback |
| Shell | [Enter the game](shell/enter-game/README.md) | Breaker, invitations, navigation, graphics checks and viewport changes |
| Shell | [Save preferences and restore a profile](shell/save-preferences/README.md) | Settings, key migration, reset and failed saves |
| Shell | [Learn the controller](shell/learn-controller/README.md) | Live pad diagram, lessons from bindings, practice count and leaving by hold |
| Shell | [Install the game and play offline](shell/install-game/README.md) | Manifest, stored files, updates between visits and the install offer |
| Locker | [Compare athletes, crews and career totals](locker/browse-roster/README.md) | People, Crews, Numbers and the profile lookup order |
| Locker | [Create and manage a custom athlete](locker/create-athlete/README.md) | Editor history, validation, portraits, copies and campaign deletion |
| Modes | [Set up a Pick-up game](modes/start-pick-up/README.md) | Local devices, draft order, rule options and adaptive difficulty |
| Modes | [Advance through Afterhours](modes/play-afterhours/README.md) | Starting three, map gates, opponent substitutions and recruitment |
| Modes | [Practice in Open Gym](modes/practice-in-open-gym/README.md) | The eleven-step lesson, free practice and control guide |
| Match | [Control an athlete during a possession](match/play-possession/README.md) | Fixed ticks, slot switching, CPU decisions, shots, passing and defense |
| Match | [Score a basket and finish a game](match/finish-game/README.md) | Match phases, clock, win conditions, career credit and rematches |
| Match | [Chain tricks and activate a special](match/activate-special/README.md) | Trick chains, at-risk charge, banked volt and defensive stops |
| Presentation | [Load a court and recover the display](presentation/load-court/README.md) | Scene imports, model preparation, quality control and recovery |
| Presentation | [Follow the match and replay highlights](presentation/watch-match/README.md) | Camera, scoreboard, audio, live statistics and highlight playback |
| Online | [Find a game and organize a room](online/join-room/README.md) | Carrier selection, offline fallback, lobby actions and countdown |
| Online | [Synchronize play and recover a connection](online/synchronize-match/README.md) | Binary input, authority, prediction, reconciliation and reconnection |

## Runtime architecture

[`frontend/index.html`](../../frontend/index.html) loads the [entry module](../../frontend/src/main.js). The page places Preact menus and a DOM scoreboard above a Three.js canvas. The [license inventory](../../frontend/public/licences.txt) identifies the bundled libraries. The client includes 30 [portraits](../../frontend/public/img/portraits/), ten [court previews](../../frontend/public/img/courts/) and 69 [music files](../../frontend/public/music/). Source evidence and byte offsets refer to the [archived export](engineering/recover-source/README.md#standalone-checkout).

The optional page carrier uses Claude’s room API to communicate with a hosting page. A separate transport connects to a compatible `/ws` service on the page host. The export includes the client for this service. Its server implementation and deployment are unknown.

![C4 containers for the browser, static export, storage and two online paths](diagrams/c4-container.png)

### From menu selection to a result

1. **Enter.** `LYt` restores the profile, creates input, audio and network adapters, then starts the animation loop. `UGt` owns screen history. `DGt` holds temporary choices between screens.
2. **Configure.** Local modes supply home and away IDs, rules, court and humans. `configFor` turns them into a seeded configuration and device list. Online play resolves an incoming start record instead.
3. **Open.** `LYt.open` loads a court and builds `iGt`. The live wrapper holds the session, the visual view and local device assignments. Leaving invalidates outstanding loads.
4. **Step.** `uI` supplies a local session. `Gbt` supplies an online session. Both expose `cfg`, `localSlots`, `view`, `advance`, `setPaused` and `dispose`. Both call `RD` for simulation.
5. **Present.** `session.view` is display-ready game state. `live.view` is the presentation controller. It can display a recorded highlight while keeping the session state separate. The game routes events to sound, overlays and vibration.
6. **Settle.** The `reported` flag prevents repeated result handling. Career credit, campaign progress and adaptive difficulty use different eligibility checks. A local rematch replaces the session and resets the visual view.

### Match lifecycle

The phase machine separates a made basket from the next inbound. A clock violation goes directly to inbound. [Scoring and results](match/finish-game/README.md) describes the transition guards and reporting delay.

![Six match phases and the routes to inbound or game over](diagrams/match-phases.png)

## State boundaries

| Lifetime | Key or owner | Data and behavior |
|---|---|---|
| Page | `UGt` and `DGt` | Current route, draft turns, local devices and pending invitations |
| Match | `LYt.live` | Session state, active cameras, replay buffers, per-game statistics and reporting flag |
| Local storage | `rimlight.profile.v1` | Name, preferences, custom athletes, campaign, records and lesson completion |
| Local storage | `rimlight.faces.v1` | Replaceable portraits keyed by athlete ID and appearance hash |
| Local storage | `rimlight.ui.v1` | Last Pick-up teams, court, rules and adaptive difficulty |
| Local storage | `rimlight.gym` | Last Shoot Around athlete ID |
| Local storage | `rimlight.picture.v1` | Automatic quality and scale estimate for a display configuration |
| Local storage | `rimlight.hud.learned` | Known and displayed hint counts |
| Local storage | `rimlight.hud.said` | Up to 180 recent commentary identifiers |
| Session storage | `rimlight.room` | Short-lived room return information with a memory fallback |

## Court catalog

`K1` supplies court metadata. `wZ` overlays each enabled house rule on base modifiers. The table lists changed fields from the loaded definitions. A field multiplier describes the simulation input. The resulting animation or outcome also depends on player attributes and game state.

| Court module | Home crew | Changed house-rule fields |
|---|---|---|
| [The Deep End](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/deepend-BVbgu_jW.js) | Lifeguards | `bounce = 1.15, deepAcc = 0.05` |
| [The Underline](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/underline-Dj5XfdmB.js) | Third Rail | `turboRegen = 1.3` |
| [Nine Clouds](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/nineclouds-CzIokbnp.js) | Roof Rats | `jump = 1.18` |
| [Saltwater Pier](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/pier-CfvmwNVu.js) | High Tide | `deepAcc = -0.07` |
| [Morro Alto](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/morro-CyHkA04Q.js) | Kite Club | `breakSpeed = 1.12` |
| [Mirage Drive-In](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/mirage-CxDFT4yr.js) | Dust Devils | `turboDrain = 1.15, voltGain = 1.2` |
| [The Icebox](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/icebox-DMC1ORkG.js) | Cold Storage | `traction = 0.65, ankle = 1.2` |
| [Lantern Row](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/lantern-DA2qNYqS.js) | Midnight Snack | `slipBall = 1.2` |
| [Glasshouse](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/glasshouse-CT26deXj.js) | Nightshade | `chain = 0.15` |
| [The Crown](https://github.com/QuinntyneBrown/RIMLIGHT/blob/1b9587cec2d701caa699486eba0984850add7e51/legacy/assets/crown-CUb80B-L.js) | Kilowatt | `startVolt = 0.5, lightsDur = 1.2` |

## Evidence and limits

The [artifact link](https://claude.ai/artifact/2thuyLYPwWowLF42xUBX9o) matches `rimlight:home` in the local entry page. On 21 December 2026, the hosted route returned a security verification screen. Equivalence to the hosted revision and live room behavior remain unverified.

The reference build is `legacy/assets/index-7IR6YfCS.js` with SHA-256 digest `edec2a130380858c5a0306ed901f35367e50d89b36054933bbaeb886f957d3ee`. Names such as `LYt`, `Gbt` and `uI` belong to this build. Names marked as records or results in class diagrams describe JavaScript object shapes. Type annotations describe observed fields and call signatures. Logical subsystem folders organize the behavior of the bundled client.

| Local Chrome observation | Evidence |
|---|---|
| Entry and graphics | The breaker opened six activities. With WebGL disabled, the stop panel requested WebGL 2. A 390 × 844 px portrait viewport displayed the rotation prompt. Simulated graphics context loss and restoration returned to side selection. |
| Profile | A newly saved custom athlete, a three-person campaign and one completed game survived reload. Reset restored volume while retaining all three. Simulated storage errors produced two write attempts and a visit-only warning. |
| Match | Third Rail faced High Tide on The Underline. The clock began at 20 s. Pause held tick 259. The resumed game entered live play. |
| Results | The exported session advanced with neutral input in batches of five ticks until 0–21. The normal application loop then displayed results and saved one game. This check skipped most rendering between ticks. |
| Practice | Shoot Around used a zero clock. The lesson opened with movement prompts. Skipping left completion false. |
| Online fallback | No carrier was available. Play on this screen opened the draft. The second keyboard layout appeared after the period key. |

The browser checks used a temporary profile and the unmodified export served over loopback HTTP. The entry module exposes `window.app` when the query contains `inspect`. Separate failure checks simulated WebGL context loss with the WebGL `WEBGL_lose_context` extension and quota errors by intercepting profile writes in an isolated tab. Physical controllers, vibration, audible mixing, the complete campaign and the complete lesson were outside these checks.

## Reading and refreshing the diagrams

The [system diagrams](diagrams/) and each feature’s `diagrams/` folder contain PlantUML source and a matching PNG. Sequence colors distinguish interface code, simulation, browser services and room authority. A room-host box refers to the browser hosting a page room. The optional socket service has its own backend label.

From the repository root, the skill’s [renderer](../../.agents/skills/writing-software-design-documents/scripts/render_puml.py) uses PlantUML and Graphviz to refresh the inline images.

```sh
python3 .agents/skills/writing-software-design-documents/scripts/render_puml.py docs/detailed-designs
```
