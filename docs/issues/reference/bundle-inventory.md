# JavaScript recovery inventory

[Backlog](../README.md#javascript-recovery) · [004 — Record the export and recovery boundaries](../004-freeze-export.md) · [125 — Audit source coverage and readability](../125-source-audit.md)

The supplied `legacy/assets/` directory contains 23 JavaScript modules (6,637,795 bytes). Parsing their module declarations gives 87 static imports and 12 dynamic imports. The entry requests ten courts and two motion libraries on demand. Two executable workers are embedded inside that entry. Neither has its own file in the export.

This is a navigation aid for the supplied build. No external maps or `sourceMappingURL` references were found. The recovered module names and boundaries are proposals. Check a binding’s scope and callers before renaming it.

## File inventory

All paths below are relative to `legacy/assets/`. Import names use the part of each file name before the build hash. The issue column assigns the work for each file. The larger entry and base files have [entry regions](#entry-module) and [shared court regions](#court-base) below.

| Module | Bytes | Direct imports | Issues |
| --- | ---: | --- | --- |
| `index-7IR6YfCS.js` | 3,820,753 | 12 lazy imports | [004](../004-freeze-export.md), [007](../007-recover-modules.md), [125](../125-source-audit.md) |
| `base-D5ljYeQ-.js` | 246,049 | index | [042](../042-scene-primitives.md), [043](../043-court-floors.md), [044](../044-hoops-nets.md), [045](../045-crowd-rendering.md), [046](../046-court-lifecycle.md) |
| `data-BHkIQU1s.js` | 878,320 | None | [062](../062-motion-data.md), [063](../063-motion-decoder.md) |
| `acts-BGwnxC5d.js` | 788,511 | None | [062](../062-motion-data.md), [063](../063-motion-decoder.md) |
| `props-Eotnw_e4.js` | 16,658 | base, index | [047](../047-city-props.md) |
| `city-D4HNBuEZ.js` | 15,198 | index, base, props | [047](../047-city-props.md) |
| `cloth-zDJBpKg9.js` | 4,047 | base, props, index | [047](../047-city-props.md) |
| `vehicles-CNZRXOEu.js` | 11,693 | base, props, index | [047](../047-city-props.md) |
| `lights-dmQwmrgv.js` | 5,905 | base, index | [048](../048-outdoor-props.md) |
| `land-DFKkdzxu.js` | 5,886 | index | [048](../048-outdoor-props.md) |
| `nature-DVyfx9Is.js` | 7,677 | index | [048](../048-outdoor-props.md) |
| `plants-OTeZlhgI.js` | 7,361 | base, props, index | [048](../048-outdoor-props.md) |
| `steel-C1GDtheb.js` | 4,339 | index | [048](../048-outdoor-props.md) |
| `underline-Dj5XfdmB.js` | 28,908 | index, base, cloth, city, lights, nature, props, steel, vehicles | [051](../051-court-underline.md) |
| `deepend-BVbgu_jW.js` | 57,750 | index, base, cloth, city, lights, plants, props, nature | [052](../052-court-deepend.md) |
| `nineclouds-CzIokbnp.js` | 81,940 | index, base, nature, cloth, props, lights, plants | [053](../053-court-nineclouds.md) |
| `pier-CfvmwNVu.js` | 93,338 | index, base, city, lights, props, cloth, land, nature | [054](../054-court-pier.md) |
| `morro-CyHkA04Q.js` | 87,209 | index, base, land, cloth, plants, city, props | [055](../055-court-morro.md) |
| `mirage-CxDFT4yr.js` | 107,187 | index, base, props, nature, plants, lights | [056](../056-court-mirage.md) |
| `icebox-DMC1ORkG.js` | 90,858 | base, index, props, steel, cloth, lights, land, nature | [057](../057-court-icebox.md) |
| `lantern-DA2qNYqS.js` | 107,587 | index, base, props, city, lights, vehicles, steel | [058](../058-court-lantern.md) |
| `glasshouse-CT26deXj.js` | 97,883 | index, base, props, plants, lights | [059](../059-court-glasshouse.md) |
| `crown-CUb80B-L.js` | 72,738 | index, base | [060](../060-court-crown.md) |

The original court builders import abbreviated names from the entry. Recover those shared functions before changing the import paths. A scene helper must be usable without executing the boot code. The original loader’s `.ts` strings are keys in its lookup table. Keep the court IDs stable when replacing the keys with JavaScript module paths.

## Embedded workers

Hashes below cover the decoded UTF-8 source strings. Their sizes are included in the entry total. Use the parsed string value without executing it.

| Binding | Purpose | Bytes | Issue |
| --- | --- | ---: | --- |
| `Ctt` | Audio synthesis and transferable buffers | 100,492 | [083](../083-audio-worker.md) |
| `Iyt` | Network interval timer | 90 | [111](../111-carrier-discovery.md) |

## Reading byte ranges

The tables and each issue’s starting point use zero-based UTF-8 byte offsets. Line numbers start at one. The end is exclusive. Each range starts at a top-level binding or statement. The initial range includes the file header. Commas, declaration keywords and comments can fall in the preceding range. These spans are for locating code and may start inside a list of declarations. Parse the whole module for extraction.

Read a region from the repository root with Node.js.

```js
const { readFileSync } = require('node:fs')
const bytes = readFileSync('legacy/assets/index-7IR6YfCS.js')
const start = 577060
const end = 632210
console.log(bytes.subarray(start, end).toString('utf8').slice(0, 120))
```

The [design locator](../../detailed-designs/bundle-locations.md) gives literal searches for individual declarations. Several owners can share a range when one controller coordinates their work. Each binding still needs one disposition in the recovery ledger.

## Entry module

`legacy/assets/index-7IR6YfCS.js`

### Build helpers and catalog

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 0–1369 | `__vite__mapDeps` | Preload map and module link support | [005](../005-frontend-project.md), [049](../049-court-loader.md) |
| 1369–577060 | `oz` | Three.js core and renderer | [008](../008-restore-libraries.md) |
| 577060–632210 | `Dc` | Shared identifiers, court dimensions, crews, perks and roster | [011](../011-roster-catalog.md) |
| 632210–640446 | `hl` | Move tables, action windows, signatures and powers | [023](../023-motion-rules.md), [026](../026-team-specials.md) |
| 640446–651955 | `$i` | Appearance schema, validation and built-in checks | [012](../012-athlete-validation.md) |
| 651955–653560 | `Yz` | Catalog lookups and match configuration | [011](../011-roster-catalog.md), [021](../021-match-configuration.md), [007](../007-recover-modules.md) |

### Simulation and player decisions

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 653560–660681 | `OS` | Seeded state, descriptors, snapshots and athlete normalization | [021](../021-match-configuration.md), [022](../022-match-state.md) |
| 660681–672364 | `fB` | Attribute and action tuning, perk effects | [023](../023-motion-rules.md), [026](../026-team-specials.md) |
| 672364–676388 | `kZ` | Ball and surface contact math | [024](../024-ball-flight.md) |
| 676388–680418 | `I7` | Match context, per-athlete data and action predicates | [021](../021-match-configuration.md), [023](../023-motion-rules.md) |
| 680418–691326 | `Hdt` | Movement constraints and athlete collisions | [023](../023-motion-rules.md), [035](../035-defense-contact.md) |
| 691326–695977 | `Tt` | Computer memory, difficulty and steering | [036](../036-cpu-planning.md), [037](../037-cpu-handler.md) |
| 695977–699490 | `E2` | Charge, team energy, timed effects and counters | [025](../025-energy-meter.md), [026](../026-team-specials.md) |
| 699490–708042 | `x2` | Possession, catch, scoring and phase transitions | [027](../027-ball-ownership.md), [028](../028-scoring-phases.md) |
| 708042–713052 | `TA` | Directional tricks, linked rewards and their effects | [034](../034-trick-chains.md) |
| 713052–723856 | `iJ` | Challenges, falls, block windows and body contact | [035](../035-defense-contact.md) |
| 723856–731191 | `LC` | Jumper selection, release, contest and launch | [031](../031-jump-shots.md) |
| 731191–741028 | `wft` | Layup, dunk and finish contact | [032](../032-drive-finishes.md) |
| 741028–746655 | `Nft` | Pass and lob selection, launch and interception | [033](../033-passes-lobs.md) |
| 746655–753756 | `Vft` | Special activation, press buffering and dispatch by role | [026](../026-team-specials.md), [030](../030-control-slots.md), [033](../033-passes-lobs.md), [035](../035-defense-contact.md) |
| 753756–759849 | `apt` | Per-athlete step and shot assessment | [023](../023-motion-rules.md), [030](../030-control-slots.md), [037](../037-cpu-handler.md) |
| 759849–770604 | `JS` | Computer support, positioning and recovery | [036](../036-cpu-planning.md) |
| 770604–790319 | `Ppt` | Computer attacks, receiver decisions and role dispatch | [037](../037-cpu-handler.md), [036](../036-cpu-planning.md) |
| 790319–799593 | `h4t` | Held and airborne ball update, rebounds and contacts | [024](../024-ball-flight.md), [027](../027-ball-ownership.md) |
| 799593–804988 | `R4t` | Phase restrictions, live commands and control reassignment | [028](../028-scoring-phases.md), [030](../030-control-slots.md) |
| 804988–805736 | `Rd` | Bounded controls and wire encoding | [030](../030-control-slots.md), [116](../116-binary-packets.md) |
| 805736–806785 | `RD` | Simulation entry, tick ordering and input assignment | [038](../038-local-session.md), [030](../030-control-slots.md) |

### Rendering and device adapters

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 806785–868562 | `F4t` | Upstream postprocessing and antialiasing | [008](../008-restore-libraries.md) |
| 868562–911974 | `o2` | Game-specific lighting, passes, shaders and graphics wrapper | [040](../040-graphics-pipeline.md) |
| 911974–929703 | `SQ` | Display measurement, automatic resolution and quality control | [041](../041-adaptive-quality.md) |
| 929703–937472 | `D5` | Settings options, input maps and labels | [019](../019-settings-ui.md), [013](../013-device-bindings.md) |
| 937472–949271 | `q5t` | Controller identification, sampling, repeat and motors | [014](../014-gamepad-input.md) |
| 949271–968439 | `A3t` | Menu actions, pointer and device routing | [013](../013-device-bindings.md), [015](../015-input-router.md) |

### Audio and motion assets

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 968439–1000568 | `e9` | Synthesis primitives, filters and generated sounds | [082](../082-audio-synthesis.md) |
| 1000568–1005270 | `Tmt` | Mixer and playback control | [087](../087-sound-service.md) |
| 1005270–1051157 | `ZQ` | Track queue, catalog, music selection and playback | [084](../084-music-catalog.md) |
| 1051157–1145816 | `gv` | Procedural score tables, instruments and beat scheduling | [085](../085-court-music.md) |
| 1145816–1209067 | `sgt` | Court and athlete sound recipes, cues and mixer events | [082](../082-audio-synthesis.md), [086](../086-court-sound.md) |
| 1209067–1246156 | `$l` | More effect generators and job dispatch | [082](../082-audio-synthesis.md) |
| 1246156–1350218 | `Ctt` | Embedded audio worker, launch, buffer bank and fallback | [083](../083-audio-worker.md) |
| 1350218–1355395 | `cH` | Audio lifecycle, volume, unlock and service creation | [087](../087-sound-service.md) |
| 1355395–1356619 | `f8t` | Bundler preload function for dynamic imports | [005](../005-frontend-project.md), [049](../049-court-loader.md), [009](../009-serve-assets.md) |
| 1356619–1370710 | `ja` | Pose channel math, movement decompression and sampling | [063](../063-motion-decoder.md) |
| 1370710–1375519 | `Btt` | Motion asset requests, retry and data access | [062](../062-motion-data.md), [063](../063-motion-decoder.md) |

### Multiplayer and local sessions

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 1375519–1385724 | `IM` | Compatibility checks, errors, timing and message validation | [110](../110-room-protocol.md) |
| 1385724–1390968 | `$2` | Event, state and input packet formats | [116](../116-binary-packets.md) |
| 1390968–1395191 | `RH` | Feed buffer and page-host simulation | [117](../117-host-session.md) |
| 1395191–1409300 | `_4` | Estimation, event confirmation, interpolation and prediction | [118](../118-prediction-correction.md), [038](../038-local-session.md) |
| 1409300–1416027 | `NH` | Discovery and connection state | [111](../111-carrier-discovery.md), [112](../112-online-entry.md), [119](../119-online-recovery.md) |
| 1416027–1421383 | `oet` | Stream fragmentation, message assembly and page transport | [113](../113-page-channel.md) |
| 1421383–1438639 | `WH` | Page lobby, client roles and host actions | [114](../114-lobby-authority.md), [120](../120-online-results.md) |
| 1438639–1449969 | `zT` | Hosting channel and presence coordination | [113](../113-page-channel.md), [119](../119-online-recovery.md) |
| 1449969–1451323 | `Iyt` | Network interval worker, timing adapters and WebSocket transport | [111](../111-carrier-discovery.md) |
| 1451323–1452262 | `Fyt` | Carrier discovery and stored room return state | [111](../111-carrier-discovery.md), [119](../119-online-recovery.md) |
| 1452262–1452873 | `Wyt` | Fixed-step local session | [038](../038-local-session.md) |

### Camera and court effects

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 1452873–1455576 | `Vyt` | Action focus and tracking | [089](../089-match-camera.md) |
| 1455576–1469078 | `UYt` | Shared scene, shader, texture and geometry utilities | [042](../042-scene-primitives.md) |
| 1469078–1496176 | `GT` | Framing presets, transforms and camera controller | [089](../089-match-camera.md) |
| 1496176–1632199 | `XT` | Ball, marks, action indicators, particles and effect controller | [090](../090-court-effects.md) |

### Motion and pose generation

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 1632199–1661385 | `Evt` | Contact events, phase and footwork | [066](../066-locomotion.md) |
| 1661385–1786451 | `Ac` | Pose helpers, authored frames and variation pools | [064](../064-pose-library.md) |
| 1786451–1880133 | `P9t` | Individual style, gestures, samples and blending | [065](../065-athlete-style.md) |
| 1880133–1946763 | `SRt` | Speed, gait, foot targets and movement styles | [066](../066-locomotion.md) |
| 1946763–2066843 | `ZAt` | Body motion, transfer, contact and reaction tracks | [067](../067-contact-poses.md) |
| 2066843–2269687 | `VLt` | Takeoff, finish and release pose recipes | [068](../068-finish-poses.md) |
| 2269687–2444456 | `un` | Trick tracks, dribble variants and stage poses | [069](../069-signature-poses.md) |
| 2444456–2484396 | `m5` | Pose constraints and hand placement | [070](../070-pose-solver.md) |
| 2484396–2546879 | `cOt` | Per-frame animation and reset | [071](../071-frame-animator.md) |

### Athlete models

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 2546879–2584008 | `du` | Body proportions, rig helpers and dimensions | [073](../073-body-rig.md) |
| 2584008–2601074 | `UX` | Facial parameters and athlete overrides | [074](../074-faces-bodies.md) |
| 2601074–2646151 | `cNt` | Skeleton transforms and mesh construction | [073](../073-body-rig.md) |
| 2646151–2724698 | `LNt` | Head, face, hand and body features | [074](../074-faces-bodies.md) |
| 2724698–2850519 | `wnt` | Clothing and footwear generation | [075](../075-clothing-shoes.md) |
| 2850519–2903339 | `RBt` | Body surfaces and garment coverage | [074](../074-faces-bodies.md), [075](../075-clothing-shoes.md) |
| 2903339–2959258 | `jBt` | Skinning, shading and material parameters | [076](../076-athlete-shaders.md) |
| 2959258–3051483 | `X8` | Accessory anchors and item recipes | [077](../077-hair-accessories.md) |
| 3051483–3098683 | `JUt` | Secondary motion and attachment dynamics | [078](../078-secondary-motion.md) |
| 3098683–3185108 | `dHt` | Hair and accessory meshes | [077](../077-hair-accessories.md) |
| 3185108–3225685 | `vHt` | Appearance textures, model generator and cache | [079](../079-model-cache.md), [076](../076-athlete-shaders.md) |

### Match view and venue loading

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 3225685–3225777 | `$Ht` | Team palettes and display names | [092](../092-match-hud.md) |
| 3225777–3230193 | `xP` | Replay buffers, candidate choice and event filtering | [094](../094-highlight-replay.md) |
| 3230193–3244867 | `hit` | Shader rehearsal and live presentation controller | [091](../091-live-scene.md), [094](../094-highlight-replay.md) |
| 3244867–3248826 | `aGt` | Lazy court registry and scene lifetime | [049](../049-court-loader.md) |
| 3248826–3263152 | `CR` | Preact runtime and hooks | [008](../008-restore-libraries.md) |

### Navigation and overlays

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 3263152–3273096 | `MGt` | Input focus management, UI context and navigation hooks | [017](../017-menu-navigation.md) |
| 3273096–3276265 | `LP` | Setup, saved choices, difficulty and local mode helpers | [098](../098-pickup-seats.md), [099](../099-pickup-draft.md), [100](../100-pickup-launch.md), [101](../101-adaptive-difficulty.md), [105](../105-open-gym.md) |
| 3276265–3276960 | `UGt` | Route stack | [017](../017-menu-navigation.md) |
| 3276960–3281505 | `px` | Campaign tiers, rivals, substitutions and map text | [107](../107-city-map.md), [108](../108-city-challenges.md) |
| 3281505–3285200 | `KGt` | Shared icons, colors, style and DOM helpers | [017](../017-menu-navigation.md) |
| 3285200–3316083 | `Pl` | HUD elements, team score and marker positions | [092](../092-match-hud.md) |
| 3316083–3376924 | `OP` | Callout templates, labels and scheduling | [093](../093-match-commentary.md) |
| 3376924–3393284 | `CY` | Indicators and teaching prompts | [092](../092-match-hud.md) |
| 3393284–3542647 | `iWt` | Commentary data, rivalries and introductions | [093](../093-match-commentary.md) |
| 3542647–3550249 | `EWt` | Highlight log, live stats and totals | [092](../092-match-hud.md), [096](../096-game-results.md) |
| 3550249–3566377 | `ts` | Pause menu, settings and subpages | [095](../095-pause-recovery.md), [019](../019-settings-ui.md) |
| 3566377–3587138 | `mE` | Result story, statistics and rematch controls | [096](../096-game-results.md), [120](../120-online-results.md) |
| 3587138–3598069 | `mS` | Speech and HUD coordination | [093](../093-match-commentary.md), [092](../092-match-hud.md) |
| 3598069–3612193 | `EN` | Loading pages and progress store | [095](../095-pause-recovery.md), [091](../091-live-scene.md) |
| 3612193–3617830 | `v6` | Lesson objectives, progression and timings | [106](../106-gym-lesson.md) |

### Profile, menus and activity screens

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 3617830–3621443 | `qP` | Profile schema, filtering, migration and save retry | [016](../016-profile-storage.md) |
| 3621443–3622100 | `Ry` | Portrait keys, loading and eviction | [080](../080-menu-stage.md) |
| 3622100–3629081 | `La` | Shared layout and player components | [017](../017-menu-navigation.md), [102](../102-locker-pages.md) |
| 3629081–3643076 | `cK` | Binding capture, settings, audio and credits | [019](../019-settings-ui.md), [013](../013-device-bindings.md) |
| 3643076–3644110 | `LXt` | Title activation | [018](../018-title-menu.md) |
| 3644110–3644572 | `mot` | Invite links and sharing controls | [112](../112-online-entry.md) |
| 3644572–3646075 | `EXt` | Pregame exchange and comparison text | [093](../093-match-commentary.md) |
| 3646075–3654955 | `IN` | Draft order, duplicate guards, auto-fill and team comparison | [099](../099-pickup-draft.md) |
| 3654955–3660375 | `PN` | Side selection and readiness | [098](../098-pickup-seats.md) |
| 3660375–3661447 | `$Xt` | Home menu and live hints | [018](../018-title-menu.md) |
| 3661447–3667324 | `KP` | Rules, difficulty and court and athlete choices | [100](../100-pickup-launch.md), [101](../101-adaptive-difficulty.md), [105](../105-open-gym.md) |
| 3667324–3693435 | `Aot` | Appearance presets, editor options, randomization and identities | [103](../103-creator-draft.md), [104](../104-custom-roster.md) |
| 3693435–3709600 | `Uot` | Online entry, lobby and spectator controls | [112](../112-online-entry.md), [115](../115-lobby-screen.md) |
| 3709600–3726345 | `RVt` | Moves guide and gym selectors | [105](../105-open-gym.md) |
| 3726345–3736278 | `xS` | Creator controls and appearance details | [103](../103-creator-draft.md) |
| 3736278–3742073 | `zVt` | Locker tabs, close-up, copy and delete | [102](../102-locker-pages.md), [104](../104-custom-roster.md) |
| 3742073–3752877 | `RE` | Editor history, validation and save controls | [103](../103-creator-draft.md), [104](../104-custom-roster.md) |
| 3752877–3773607 | `C8` | City map, challenge, recruitment and ending | [107](../107-city-map.md), [108](../108-city-challenges.md) |
| 3773607–3777564 | `hYt` | Route dispatch, music changes, mounting and teardown | [017](../017-menu-navigation.md), [018](../018-title-menu.md) |

### Stage and application entry

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 3777564–3803163 | `zK` | Preview studio, menu stage, roster layout and portraits | [080](../080-menu-stage.md) |
| 3803163–3803879 | `Hm` | Frame counter and timing | [041](../041-adaptive-quality.md) |
| 3803879–3803894 | `XK` | Results timing constants | [096](../096-game-results.md) |
| 3803894–3818469 | `LYt` | Application wiring and lifecycle across modes | [018](../018-title-menu.md), [091](../091-live-scene.md), [095](../095-pause-recovery.md), [096](../096-game-results.md), [119](../119-online-recovery.md), [006](../006-compare-builds.md) |
| 3818469–3819754 | `VK` | Startup guard, fallback and inspection hook | [018](../018-title-menu.md) |
| 3819754–3820753 | `export` | Public aliases used by court modules | [007](../007-recover-modules.md), [042](../042-scene-primitives.md) |

## Court base

`legacy/assets/base-D5ljYeQ-.js`

### Shared court module

| Bytes [start, end) | First binding | Recovery area | Issues |
| --- | --- | --- | --- |
| 0–45375 | `import` | Imports, material and geometry utilities, batching and placement | [042](../042-scene-primitives.md) |
| 45375–125722 | `Ko` | Crowd layout, figure generation, shader and reactions | [045](../045-crowd-rendering.md) |
| 125722–162504 | `As` | Surface presets, paint, floor shader and construction | [043](../043-court-floors.md) |
| 162504–211255 | `Ks` | Boards, hoops, supports, net and response | [044](../044-hoops-nets.md) |
| 211255–245816 | `Nt` | Textures, signage, lighting, sky and common court lifecycle | [046](../046-court-lifecycle.md) |
| 245816–246049 | `export` | Named exports used by individual venue and prop modules | [042](../042-scene-primitives.md), [046](../046-court-lifecycle.md) |

## Build fingerprints

Use SHA-256 over the original file bytes. A mismatch means the offsets, names and import table need to be checked against that build.

```text
edec2a130380858c5a0306ed901f35367e50d89b36054933bbaeb886f957d3ee  legacy/assets/index-7IR6YfCS.js
a15e5797a4b64bea673049a708175f48cdeb0d076ca916858d680c03e37d96c7  legacy/assets/base-D5ljYeQ-.js
3536c6b358b2fbe5f2384b80754d684f95e99931abfa47b6018b6f74f94f1da6  legacy/assets/data-BHkIQU1s.js
09f8884137b873d2597f1205e1b21cf9509512cd5046421f5cb4a971b1825ecd  legacy/assets/acts-BGwnxC5d.js
c19224c52d88b07f45f4ed7d0b22824209286a2e0ff774095922201a0394a987  legacy/assets/props-Eotnw_e4.js
36c18e129ca5e4a785756ded59173892cb38e72e4e8f453e9c56a1c84174887d  legacy/assets/city-D4HNBuEZ.js
f01511e468c144438169993d3e0e34bc5b80402625c09a23766a376ac3b09ce1  legacy/assets/cloth-zDJBpKg9.js
6ef9df4004e59b50bf52e2e233207a1243edc39b6847e05c17bfd4af6032177c  legacy/assets/vehicles-CNZRXOEu.js
8b3b75b97670c81d36ab90cbd4bc16c0a6685be62eed5763a28b604829266b74  legacy/assets/lights-dmQwmrgv.js
acb881afd426afcf3297f2bed88b0ebb38ee05becc22cef44302253efc1f8211  legacy/assets/land-DFKkdzxu.js
4acfc6efdf3313bb44d83f34e1da7ef2d798848ef308d3ecf575742828c3ca48  legacy/assets/nature-DVyfx9Is.js
6e0d70edfbc94c03f815d20eb214dd76eb1eb4ab92bbc18124283730783b25a6  legacy/assets/plants-OTeZlhgI.js
ffad95ef368f377aeff478487d9edab9b884ab89abaa87248b3f8cdff4125164  legacy/assets/steel-C1GDtheb.js
61706f820a09bca99d31d443150390cee5ff939fe5a9fba6492ca5c972537fc2  legacy/assets/underline-Dj5XfdmB.js
32f567c34ddcc18ed9e2204ae031e4a776d3449998849365c738be6f6088f9c3  legacy/assets/deepend-BVbgu_jW.js
70b4d24a154b782231197dd172b58ab630996c4b9ff0a4de38f69c026af7f041  legacy/assets/nineclouds-CzIokbnp.js
48e13a4138904f8d55511b91de8b8170dfeeacc30a55bb35b2f4d14dcc744307  legacy/assets/pier-CfvmwNVu.js
b604a1bbaf87bb0cb872d8f0bb5f63bee1db1f6b44cd5ff13a6ffa64beff82bc  legacy/assets/morro-CyHkA04Q.js
3e4a75222bd093b3a00306802aa7661063fc9b29ecde16a8f21b881123b7b030  legacy/assets/mirage-CxDFT4yr.js
ff6f3a3541883c9e549f3e233a5b14c9237dbf0bb8a6913021cbaaa3884d51e8  legacy/assets/icebox-DMC1ORkG.js
43cbd655f21dfc5c9ca85fcdb9585c708e2706241dcd26c3c14d8dd33dd9d96d  legacy/assets/lantern-DA2qNYqS.js
146367cf06fc706f1f79a5c1bca25b85c595c3e8b96fe21ecd8f70bedc99a3a6  legacy/assets/glasshouse-CT26deXj.js
27efa58b380380ac288597f2192712eb1f7f315d31f085a8ae0dce285bb73be8  legacy/assets/crown-CUb80B-L.js
```

The two worker strings have separate fingerprints.

```text
adf5dc577e836fe78fc436c6ec34ce2ae603ca3af376e2fea32ed56b8b8429eb  Ctt
ce186b0d08559ad2d623f6c24501bd21c108e6cc39505453d7c1c56da7ca3a6a  Iyt
```
