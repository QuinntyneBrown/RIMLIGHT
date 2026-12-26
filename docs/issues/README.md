# Issue tracking

RIMLIGHT tracks work in Markdown files in `docs/issues/`. Edit the files in your editor. The viewer refreshes when you save.

## Create an issue

1. Copy [TEMPLATE.md](TEMPLATE.md) to `NNN-short-slug.md`. Start at `001`, use consecutive numbers and never reuse a number.
2. Match the first heading to the file number. Keep the four fields together on the next nonblank line, separated by `·`.
3. Describe the outcome, replace the template links with relevant documents and add a checklist.

```md
# 001 — Browse player profiles

**Status:** Open · **Type:** Slice · **Journey:** n/a · **Effort:** 2 days

- [x] Review the roster requirements
- [ ] Verify keyboard navigation
```

## Fields and progress

| Field | How to use it |
| --- | --- |
| Status | Use `Open` or `Completed`. The viewer also counts `Done` and `Closed` as complete. |
| Type | Use `Slice` for an individual change or `Epic` to group slices. Epics are excluded from slice totals. |
| Journey | Use a code such as `J01` from `docs/journeys.md` when available. Otherwise use `n/a`. |
| Effort | Estimate the work in days, such as `1 day` or `2.5 days`. |

The viewer counts `- [ ]` and `- [x]` items per issue. Set the status to `Completed` to count the slice and its effort as complete. The README appears as an overview. Neither it nor the template contributes to progress.

## Browse issues

Run `npm run issues` from the repository root and open [http://127.0.0.1:4321](http://127.0.0.1:4321/). Only Node.js and npm are needed. Set `PORT` to change the port. Press `Ctrl+C` to stop the server.

To browse without a server, open `tools/issues-viewer/index.html` from disk and choose the repository folder or its `docs/` folder. Reopen the folder to pick up edits.

Relative Markdown links under `docs/` open inside the viewer. For example, see the [high-level requirements](../specs/L1.md).

## Repository setup

- [127 — Move the original game to legacy](127-move-legacy-export.md) · 0.25 days
- [132 — Remove the legacy export from the working tree](132-remove-legacy.md) · 2 days
- [134 — Run the comparison tests on macOS](134-macos-reference-path.md) · 0.25 days
- [136 — Install the game at rimlight.local](136-local-install.md) · 0.5 days

## Videos

- [133 — Show a new player how to connect an Xbox controller](133-controller-film.md) · 1 day

## Online play

- [137 — Play online through the game's own room server](137-room-server.md) · 2 days

## Display

- [135 — Add a full screen button](135-fullscreen-button.md) · 1 day

## JavaScript recovery

Reconstruct the supplied RIMLIGHT frontend as readable JavaScript ES modules in `frontend/`. Preserve gameplay, screens, controls, saved profiles and the online client’s existing behavior. The original paths in recovery issues refer to the [archived export](https://github.com/QuinntyneBrown/RIMLIGHT/tree/1b9587cec2d701caa699486eba0984850add7e51/legacy). [Issue 132](132-remove-legacy.md) supersedes the older instructions to keep it in the checkout.

Start with [004 — Record the export and recovery boundaries](004-freeze-export.md). The [bundle inventory](reference/bundle-inventory.md) maps all 23 compiled files and both embedded workers to the issues below. The [software design](../detailed-designs/README.md) explains how the subsystems interact.

The 13 epics group 111 slices, estimated at **248.5 person-days** in total. This is a planning estimate. Count the slices once. Each epic already includes its children’s effort. Dependencies are numbered links to other slices. Issue numbers give one valid implementation order.

| Epic | Child issues | Days |
| --- | ---: | ---: |
| [003 — Establish the JavaScript recovery workflow](003-frontend-foundation.md) | 004–009 | 10 |
| [010 — Recover the game shell, profile and controls](010-recover-shell.md) | 011–019 | 18 |
| [020 — Recover deterministic match state and rules](020-match-rules.md) | 021–028 | 16 |
| [029 — Recover player actions, computer play and local sessions](029-possession-gameplay.md) | 030–038 | 20.5 |
| [039 — Recover the renderer and shared court code](039-court-rendering.md) | 040–049 | 22.5 |
| [050 — Recover all ten venue modules](050-venue-modules.md) | 051–060 | 25.5 |
| [061 — Recover movement data and athlete animation](061-athlete-animation.md) | 062–071 | 24.5 |
| [072 — Recover athlete models and portraits](072-athlete-models.md) | 073–080 | 20.5 |
| [081 — Recover music, sound effects and the audio worker](081-browser-audio.md) | 082–087 | 14.5 |
| [088 — Recover the playable match and its presentation](088-live-presentation.md) | 089–096 | 20 |
| [097 — Recover Pick-up, Locker, Open Gym and Afterhours](097-local-activities.md) | 098–108 | 22 |
| [109 — Recover browser multiplayer and synchronization](109-online-play.md) | 110–120 | 25 |
| [121 — Verify independent frontend recovery and handoff](121-frontend-verification.md) | 122–126 | 9.5 |

### Milestones

- [005 — Set up a runnable JavaScript frontend](005-frontend-project.md) gives contributors a clean dev and build path. [006 — Compare the export and frontend in isolated browsers](006-compare-builds.md) provides the reference checks.
- [038 — Rebuild the fixed-step local match session](038-local-session.md) runs a reproducible game without a renderer.
- [091 — Assemble a playable match on The Underline](091-live-scene.md) puts the first playable court in the frontend test harness.
- [100 — Recover court selection, street rules and launch](100-pickup-launch.md) connects the menu to results and a rematch.
- [120 — Recover series results and online rematches](120-online-results.md) covers the browser’s online path with controlled peers.
- [126 — Prove a clean standalone frontend build](126-standalone-build.md) verifies that the recovered frontend runs on its own.

### Recovery conventions

1. **Preserve the reference.** [Historical comparisons](../../frontend/README.md#historical-comparisons) verify the pinned files before running them. Use isolated profiles and loopback origins for comparison. Keep reference instrumentation out of the shipping build.
2. **Write regular JavaScript.** Use readable `.js` ES modules under `frontend/`, explicit imports and exports, descriptive identifiers and small functions. Document units, non-obvious branches, side effects and any uncertain names. Keep the existing Preact and Three.js behavior. The listed paths are proposals that may evolve as dependencies become clearer.
3. **Account for every source.** Trace each recovered unit to a file, binding and responsibility in the [inventory](reference/bundle-inventory.md). Replace bundler glue with normal build features and third-party code with verified compatible dependencies and notices. Keep large authored tables, packed animation assets and shaders separate from executable logic. Preserve reproducible conversion steps.
4. **Protect compatibility.** Keep public fields, serialized keys, wire formats, court and athlete IDs, event order and seeded numerical behavior stable. Where an upstream or downstream system is still missing, use recorded fixtures or injected adapters in tests. Connect the real modules at the corresponding milestone. The production build must work without importing, fetching, evaluating or embedding the original compiled JavaScript.
5. **Compare before closing.** Add an initially failing acceptance test with a header such as `// Traces to: L2-019, L2-021`. Keep fixed inputs and seeds. Compare exact discrete state, and document tolerances for floats, frames or audio. Check visual work against the running reference. Record test commands, results and limitations on the issue. Follow the [issue template](TEMPLATE.md) when implementing.
6. **Respect the evidence.** Use the [L2 evidence labels](../specs/L2.md#how-to-read-the-evidence). The 65 observed or code-derived requirements define the comparison cases. Use proposed L2-072 for traceability. Report L2-059, 061, 065 and 069–071 separately as proposed targets. The export has no standalone multiplayer server. Record simulated peers and controllers explicitly. Live-service and physical-device verification require separate evidence.

### Issue index

The final column lists direct prerequisites. Each prerequisite already includes its own dependencies. The parent epic links to its child checklist. Each slice contains proposed file locations, source bindings, recovery work and an acceptance check.

#### 003 — Establish the JavaScript recovery workflow

[Open epic 003](003-frontend-foundation.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [004 — Record the export and recovery boundaries](004-freeze-export.md) | 1 | None |
| [005 — Set up a runnable JavaScript frontend](005-frontend-project.md) | 1.5 | [004](004-freeze-export.md) |
| [006 — Compare the export and frontend in isolated browsers](006-compare-builds.md) | 2 | [005](005-frontend-project.md) |
| [007 — Map minified bindings to readable modules](007-recover-modules.md) | 2 | [005](005-frontend-project.md) |
| [008 — Restore the rendering and UI dependencies](008-restore-libraries.md) | 2 | [007](007-recover-modules.md) |
| [009 — Restore media paths and style loading](009-serve-assets.md) | 1.5 | [005](005-frontend-project.md) |

#### 010 — Recover the game shell, profile and controls

[Open epic 010](010-recover-shell.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [011 — Extract the athlete, crew and court catalogs](011-roster-catalog.md) | 2 | [007](007-recover-modules.md) |
| [012 — Recover athlete data validation](012-athlete-validation.md) | 1.5 | [011](011-roster-catalog.md) |
| [013 — Extract keyboard, pointer and binding maps](013-device-bindings.md) | 2 | [007](007-recover-modules.md) |
| [014 — Recover controller sampling and vibration](014-gamepad-input.md) | 2 | [013](013-device-bindings.md) |
| [015 — Route device actions to menus and match slots](015-input-router.md) | 2 | [014](014-gamepad-input.md) |
| [016 — Recover profile migration, saving and fallback](016-profile-storage.md) | 2 | [006](006-compare-builds.md), [012](012-athlete-validation.md), [013](013-device-bindings.md) |
| [017 — Recover menu focus and route history](017-menu-navigation.md) | 2 | [008](008-restore-libraries.md), [009](009-serve-assets.md), [015](015-input-router.md) |
| [018 — Restore startup, title and main menu](018-title-menu.md) | 2 | [016](016-profile-storage.md), [017](017-menu-navigation.md) |
| [019 — Recover settings, binding capture and credits](019-settings-ui.md) | 2.5 | [018](018-title-menu.md) |

#### 020 — Recover deterministic match state and rules

[Open epic 020](020-match-rules.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [021 — Recover match configuration and modifiers](021-match-configuration.md) | 1.5 | [011](011-roster-catalog.md) |
| [022 — Recover seeded state and snapshot copies](022-match-state.md) | 2 | [006](006-compare-builds.md), [021](021-match-configuration.md) |
| [023 — Recover action timings, movement and stamina](023-motion-rules.md) | 2 | [022](022-match-state.md) |
| [024 — Recover ball flight and court contacts](024-ball-flight.md) | 2.5 | [022](022-match-state.md) |
| [025 — Recover style, charge and banked energy](025-energy-meter.md) | 1.5 | [022](022-match-state.md) |
| [026 — Recover the five team specials and counters](026-team-specials.md) | 2 | [023](023-motion-rules.md), [025](025-energy-meter.md) |
| [027 — Recover catches, rebounds and turnovers](027-ball-ownership.md) | 2 | [024](024-ball-flight.md), [025](025-energy-meter.md) |
| [028 — Recover tip-off, clock, scoring and win rules](028-scoring-phases.md) | 2.5 | [026](026-team-specials.md), [027](027-ball-ownership.md) |

#### 029 — Recover player actions, computer play and local sessions

[Open epic 029](029-possession-gameplay.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [030 — Recover control assignment and action buffering](030-control-slots.md) | 2 | [015](015-input-router.md), [023](023-motion-rules.md) |
| [031 — Recover jump shots, fakes and release timing](031-jump-shots.md) | 2 | [024](024-ball-flight.md), [026](026-team-specials.md) |
| [032 — Recover layups, dunks and alley-oop finishes](032-drive-finishes.md) | 2 | [031](031-jump-shots.md) |
| [033 — Recover passes, targets and off-ball calls](033-passes-lobs.md) | 2 | [027](027-ball-ownership.md), [030](030-control-slots.md), [032](032-drive-finishes.md) |
| [034 — Recover dribble tricks and signature chains](034-trick-chains.md) | 2 | [025](025-energy-meter.md), [030](030-control-slots.md) |
| [035 — Recover defense, contact and recovery windows](035-defense-contact.md) | 2.5 | [026](026-team-specials.md), [027](027-ball-ownership.md), [030](030-control-slots.md) |
| [036 — Recover computer decisions away from the ball](036-cpu-planning.md) | 2.5 | [027](027-ball-ownership.md), [030](030-control-slots.md) |
| [037 — Recover computer ball handling and shot choices](037-cpu-handler.md) | 2.5 | [033](033-passes-lobs.md), [034](034-trick-chains.md), [035](035-defense-contact.md), [036](036-cpu-planning.md) |
| [038 — Rebuild the fixed-step local match session](038-local-session.md) | 3 | [028](028-scoring-phases.md), [037](037-cpu-handler.md) |

#### 039 — Recover the renderer and shared court code

[Open epic 039](039-court-rendering.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [040 — Recover the graphics pipeline and shader patches](040-graphics-pipeline.md) | 3 | [006](006-compare-builds.md), [008](008-restore-libraries.md), [009](009-serve-assets.md) |
| [041 — Recover frame pacing and automatic quality](041-adaptive-quality.md) | 2 | [016](016-profile-storage.md), [040](040-graphics-pipeline.md) |
| [042 — Extract shared scene and material helpers](042-scene-primitives.md) | 2.5 | [040](040-graphics-pipeline.md) |
| [043 — Recover playable surfaces and court markings](043-court-floors.md) | 2 | [042](042-scene-primitives.md) |
| [044 — Recover backboards, hoops and net response](044-hoops-nets.md) | 2 | [042](042-scene-primitives.md) |
| [045 — Recover spectators and crowd reactions](045-crowd-rendering.md) | 2.5 | [042](042-scene-primitives.md) |
| [046 — Restore shared court construction and disposal](046-court-lifecycle.md) | 2 | [043](043-court-floors.md), [044](044-hoops-nets.md), [045](045-crowd-rendering.md) |
| [047 — Recover props, city, cloth and vehicle helpers](047-city-props.md) | 2.5 | [046](046-court-lifecycle.md) |
| [048 — Recover light, terrain, plant and steel helpers](048-outdoor-props.md) | 2 | [047](047-city-props.md) |
| [049 — Recover lazy venue selection and cancellation](049-court-loader.md) | 2 | [041](041-adaptive-quality.md), [046](046-court-lifecycle.md) |

#### 050 — Recover all ten venue modules

[Open epic 050](050-venue-modules.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [051 — Recover The Underline](051-court-underline.md) | 2 | [021](021-match-configuration.md), [048](048-outdoor-props.md), [049](049-court-loader.md) |
| [052 — Recover The Deep End](052-court-deepend.md) | 2 | [021](021-match-configuration.md), [048](048-outdoor-props.md), [049](049-court-loader.md) |
| [053 — Recover Nine Clouds](053-court-nineclouds.md) | 2.5 | [021](021-match-configuration.md), [048](048-outdoor-props.md), [049](049-court-loader.md) |
| [054 — Recover Saltwater Pier](054-court-pier.md) | 2.5 | [021](021-match-configuration.md), [048](048-outdoor-props.md), [049](049-court-loader.md) |
| [055 — Recover Morro Alto](055-court-morro.md) | 2.5 | [021](021-match-configuration.md), [048](048-outdoor-props.md), [049](049-court-loader.md) |
| [056 — Recover Mirage Drive-In](056-court-mirage.md) | 3 | [021](021-match-configuration.md), [048](048-outdoor-props.md), [049](049-court-loader.md) |
| [057 — Recover The Icebox](057-court-icebox.md) | 2.5 | [021](021-match-configuration.md), [048](048-outdoor-props.md), [049](049-court-loader.md) |
| [058 — Recover Lantern Row](058-court-lantern.md) | 3 | [021](021-match-configuration.md), [048](048-outdoor-props.md), [049](049-court-loader.md) |
| [059 — Recover Glasshouse](059-court-glasshouse.md) | 3 | [021](021-match-configuration.md), [048](048-outdoor-props.md), [049](049-court-loader.md) |
| [060 — Recover The Crown](060-court-crown.md) | 2.5 | [021](021-match-configuration.md), [049](049-court-loader.md) |

#### 061 — Recover movement data and athlete animation

[Open epic 061](061-athlete-animation.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [062 — Separate movement and action data from executable code](062-motion-data.md) | 1.5 | [007](007-recover-modules.md) |
| [063 — Recover motion decoding, sampling and retry](063-motion-decoder.md) | 2 | [006](006-compare-builds.md), [062](062-motion-data.md) |
| [064 — Recover authored keyframes and variation tables](064-pose-library.md) | 2.5 | [011](011-roster-catalog.md), [063](063-motion-decoder.md) |
| [065 — Recover athlete-specific style and idle blending](065-athlete-style.md) | 2 | [064](064-pose-library.md) |
| [066 — Recover foot placement and locomotion](066-locomotion.md) | 3 | [023](023-motion-rules.md), [065](065-athlete-style.md) |
| [067 — Recover passing, defense and contact poses](067-contact-poses.md) | 2.5 | [023](023-motion-rules.md), [065](065-athlete-style.md) |
| [068 — Recover shot and finish animations](068-finish-poses.md) | 3 | [032](032-drive-finishes.md), [065](065-athlete-style.md) |
| [069 — Recover trick, signature and preview poses](069-signature-poses.md) | 2.5 | [034](034-trick-chains.md), [065](065-athlete-style.md) |
| [070 — Recover the limb and ball contact solver](070-pose-solver.md) | 2.5 | [066](066-locomotion.md), [067](067-contact-poses.md), [068](068-finish-poses.md), [069](069-signature-poses.md) |
| [071 — Recover per-athlete animation and reset](071-frame-animator.md) | 3 | [038](038-local-session.md), [070](070-pose-solver.md) |

#### 072 — Recover athlete models and portraits

[Open epic 072](072-athlete-models.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [073 — Recover body dimensions, skeleton and mesh tools](073-body-rig.md) | 3 | [012](012-athlete-validation.md), [042](042-scene-primitives.md) |
| [074 — Recover faces, hands and body geometry](074-faces-bodies.md) | 3 | [073](073-body-rig.md) |
| [075 — Recover garments and footwear](075-clothing-shoes.md) | 2.5 | [073](073-body-rig.md) |
| [076 — Recover skin, fabric and marking shaders](076-athlete-shaders.md) | 2 | [073](073-body-rig.md) |
| [077 — Recover hair, headwear and accessory geometry](077-hair-accessories.md) | 3 | [074](074-faces-bodies.md), [076](076-athlete-shaders.md) |
| [078 — Recover accessory movement and reset](078-secondary-motion.md) | 2 | [075](075-clothing-shoes.md), [077](077-hair-accessories.md) |
| [079 — Recover model assembly, caching and disposal](079-model-cache.md) | 2.5 | [071](071-frame-animator.md), [078](078-secondary-motion.md) |
| [080 — Recover preview scenes and the portrait cache](080-menu-stage.md) | 2.5 | [018](018-title-menu.md), [051](051-court-underline.md), [079](079-model-cache.md) |

#### 081 — Recover music, sound effects and the audio worker

[Open epic 081](081-browser-audio.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [082 — Recover seeded sound generation and effect recipes](082-audio-synthesis.md) | 3 | [006](006-compare-builds.md), [007](007-recover-modules.md) |
| [083 — Extract the embedded audio worker and fallback](083-audio-worker.md) | 2.5 | [082](082-audio-synthesis.md) |
| [084 — Recover licensed music playback and credits](084-music-catalog.md) | 2 | [009](009-serve-assets.md), [083](083-audio-worker.md) |
| [085 — Recover procedural scores and beat timing](085-court-music.md) | 2.5 | [011](011-roster-catalog.md), [082](082-audio-synthesis.md) |
| [086 — Recover court cues, voices and crowd mixing](086-court-sound.md) | 2.5 | [083](083-audio-worker.md), [085](085-court-music.md) |
| [087 — Recover audio unlock, mixing and interruption](087-sound-service.md) | 2 | [019](019-settings-ui.md), [084](084-music-catalog.md), [086](086-court-sound.md) |

#### 088 — Recover the playable match and its presentation

[Open epic 088](088-live-presentation.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [089 — Recover the five cameras and aiming projection](089-match-camera.md) | 2 | [038](038-local-session.md), [040](040-graphics-pipeline.md) |
| [090 — Recover ball visuals, markers and court effects](090-court-effects.md) | 2.5 | [042](042-scene-primitives.md), [089](089-match-camera.md) |
| [091 — Assemble a playable match on The Underline](091-live-scene.md) | 3 | [018](018-title-menu.md), [051](051-court-underline.md), [079](079-model-cache.md), [090](090-court-effects.md) |
| [092 — Recover the scoreboard, prompts and live box score](092-match-hud.md) | 2.5 | [019](019-settings-ui.md), [091](091-live-scene.md) |
| [093 — Recover introductions, callouts and commentary](093-match-commentary.md) | 2.5 | [087](087-sound-service.md), [092](092-match-hud.md) |
| [094 — Recover highlight capture, playback and skip](094-highlight-replay.md) | 2.5 | [087](087-sound-service.md), [092](092-match-hud.md) |
| [095 — Recover pause, cancellation and display restoration](095-pause-recovery.md) | 2.5 | [080](080-menu-stage.md), [092](092-match-hud.md) |
| [096 — Recover results, career credit and rematches](096-game-results.md) | 2.5 | [093](093-match-commentary.md), [094](094-highlight-replay.md), [095](095-pause-recovery.md) |

#### 097 — Recover Pick-up, Locker, Open Gym and Afterhours

[Open epic 097](097-local-activities.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [098 — Recover local joining and side selection](098-pickup-seats.md) | 1.5 | [018](018-title-menu.md), [030](030-control-slots.md) |
| [099 — Recover the six-player draft and comparison](099-pickup-draft.md) | 2 | [080](080-menu-stage.md), [098](098-pickup-seats.md) |
| [100 — Recover court selection, street rules and launch](100-pickup-launch.md) | 2 | [096](096-game-results.md), [099](099-pickup-draft.md) |
| [101 — Recover adaptive difficulty and saved streaks](101-adaptive-difficulty.md) | 1 | [100](100-pickup-launch.md) |
| [102 — Recover People, Crews and Numbers](102-locker-pages.md) | 2 | [096](096-game-results.md) |
| [103 — Recover the athlete editor and undo history](103-creator-draft.md) | 2.5 | [102](102-locker-pages.md) |
| [104 — Recover skill budgets and custom roster updates](104-custom-roster.md) | 2 | [103](103-creator-draft.md) |
| [105 — Recover Shoot Around and the move guide](105-open-gym.md) | 2 | [100](100-pickup-launch.md), [102](102-locker-pages.md) |
| [106 — Recover the eleven lesson objectives](106-gym-lesson.md) | 2 | [105](105-open-gym.md) |
| [107 — Recover Afterhours squad selection and city gates](107-city-map.md) | 2.5 | [104](104-custom-roster.md) |
| [108 — Recover lineups, challenges and recruitment](108-city-challenges.md) | 2.5 | [107](107-city-map.md) |

#### 109 — Recover browser multiplayer and synchronization

[Open epic 109](109-online-play.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [110 — Recover room messages and validation](110-room-protocol.md) | 2 | [012](012-athlete-validation.md), [021](021-match-configuration.md) |
| [111 — Recover carrier discovery and the network timer](111-carrier-discovery.md) | 2 | [006](006-compare-builds.md), [110](110-room-protocol.md) |
| [112 — Recover the room directory, name and invitations](112-online-entry.md) | 2 | [098](098-pickup-seats.md), [111](111-carrier-discovery.md) |
| [113 — Recover page-room presence and host messaging](113-page-channel.md) | 2.5 | [111](111-carrier-discovery.md) |
| [114 — Recover page-host lobby rules, chat and countdown](114-lobby-authority.md) | 2.5 | [113](113-page-channel.md) |
| [115 — Recover the lobby, spectators and room controls](115-lobby-screen.md) | 2 | [112](112-online-entry.md), [114](114-lobby-authority.md) |
| [116 — Recover the input and snapshot codecs](116-binary-packets.md) | 2 | [030](030-control-slots.md), [110](110-room-protocol.md) |
| [117 — Recover authoritative page-host match stepping](117-host-session.md) | 2.5 | [038](038-local-session.md), [114](114-lobby-authority.md), [116](116-binary-packets.md) |
| [118 — Recover prediction, correction and event confirmation](118-prediction-correction.md) | 3 | [117](117-host-session.md) |
| [119 — Recover pause behavior, reconnect and host handover](119-online-recovery.md) | 2.5 | [095](095-pause-recovery.md), [115](115-lobby-screen.md), [118](118-prediction-correction.md) |
| [120 — Recover series results and online rematches](120-online-results.md) | 2 | [096](096-game-results.md), [119](119-online-recovery.md) |

#### 121 — Verify independent frontend recovery and handoff

[Open epic 121](121-frontend-verification.md)

| Slice | Days | Depends on |
| --- | ---: | --- |
| [122 — Verify all venues and display recovery](122-court-matrix.md) | 2 | [052](052-court-deepend.md), [053](053-court-nineclouds.md), [054](054-court-pier.md), [055](055-court-morro.md), [056](056-court-mirage.md), [057](057-court-icebox.md), [058](058-court-lantern.md), [059](059-court-glasshouse.md), [060](060-court-crown.md), [095](095-pause-recovery.md) |
| [123 — Verify local play, saved profiles and controls](123-local-parity.md) | 2.5 | [101](101-adaptive-difficulty.md), [106](106-gym-lesson.md), [108](108-city-challenges.md), [122](122-court-matrix.md) |
| [124 — Verify online flows with controlled peers](124-online-parity.md) | 2 | [120](120-online-results.md) |
| [125 — Audit source coverage and readability](125-source-audit.md) | 1.5 | [123](123-local-parity.md), [124](124-online-parity.md) |
| [126 — Prove a clean standalone frontend build](126-standalone-build.md) | 1.5 | [125](125-source-audit.md) |
