# Finding behavior in the recovered source

Start at [main.js](../src/main.js). The browser runs ES modules written in JavaScript. Vite builds those files, resolves the two pinned runtime dependencies and bundles two module workers. The deployed game needs neither the original export nor the recovery tools.

## Find a symbol or byte range

The [inventory](../../docs/issues/reference/bundle-inventory.md) describes 23 input scripts. All byte positions are UTF-8 offsets with the end excluded. Search these tables by module **and** symbol. A short identifier can have unrelated meanings in different modules.

| Question | Where to look |
| --- | --- |
| Where did a byte range go? | [regions.tsv](regions.tsv) assigns every byte to a destination and issue. A range can feed several files. |
| What did a top-level declaration become? | [bindings.tsv](bindings.tsv) lists the original module, declaration slot, symbol, readable name, file and byte range. The optional contribution field records the issue that supplied a naming suggestion. |
| Where is a shared export used? | [exports.tsv](exports.tsv) resolves aliases to their owner, consumer and public binding. Each venue retains the public name `build`. |
| How can I inspect one original unit? | [declarations.tsv](../tools/reference/declarations.tsv) includes unnamed statements, imports, exports and vendor code. Run `node frontend/tools/recovery/inspect.mjs index uI` from the repository root for one bounded excerpt. |

The ranges tagged `npm:` use [library imports](../tools/recovery/libraries.mjs). Three.js supplies rendering primitives and its addons. Preact supplies rendering, hooks and the JSX runtime. The `build:` ranges denote the old bundler’s preload helpers and export glue. Static imports, Vite’s own dynamic imports and named ES exports replace them. [The manifest](../tools/reference/manifest.json) preserves dependency edges and fingerprints, including the original worker literals.

Some regions have a direct replacement instead of a row for each temporary variable.

- [Browser startup](../src/app/startup.js) owns graphics checks, failure text and the opt-in inspection hook.
- [Court loading](../src/courts/load.js) owns the ten literal import targets.
- [Motion data](../src/motion/data/movement.js) and [recorded actions](../src/motion/data/actions.js) import data-only JSON. The [decoder](../src/motion/decoder.js) reconstructs channels. Authored shaders and large literal tables live in `src/shaders` and `src/data`.
- [The synthesis worker](../src/audio/worker.js) shares the JavaScript generator with the fallback. [The interval worker](../src/online/interval-worker.js) shares its pace and stop contract with [the network timer](../src/online/timer.js).
- The main application, animation and camera classes delegate related methods to adjacent modules. Follow the imports from the owning class. [Per-frame integration](../src/app/match-frame.js) and [result settlement](../src/app/settlement.js) are examples.

## Follow a jump shot

1. [InputRouter.sample](../src/input/router.js) reads the selected device. Its command carries the `SHOOT` bit defined in [the rules](../src/catalog/rules.js). [Command normalization](../src/match/commands.js) masks unknown bits and quantizes both stick vectors to steps of 1/127.
2. [The local session](../src/match/session.js) samples each active slot at fixed 1/60 s ticks. It retains the previous state for interpolation and limits catch-up to five ticks. [advanceTick](../src/match/tick.js) orders input, player and ball updates.
3. [Buffered actions](../src/match/actions/controls.js) decide whether the ball handler can begin a jumper. [beginJumper, advanceJumper and launchShot](../src/match/actions/shoot.js) apply release timing and contest effects. [stepBall](../src/match/ball/advance.js) resolves the resulting contacts.
4. [scoreBasket](../src/match/possession.js) updates the team score, statistics, next possession and winner. [advanceMatch](../src/app/match-frame.js) sends events to the UI and the interpolated state to the view. [MatchScoreboard](../src/ui/hud/score.js) reads each team’s score into its animated digits. The scoreboard never awards points.
5. To inspect the boundaries, run `node --test tests/match/possession.test.mjs tests/match/session.test.mjs` in `frontend`. The tests cover regulation, the cap, winner’s ball and practice.

## Follow a court load and release

1. [openMatch](../src/app/open-match.js) receives the selected court ID, creates the session and asks [CourtScene.load](../src/courts/scene.js) to prepare it. A fresh generation token invalidates work from a departed match.
2. [loadCourt](../src/courts/load.js) maps `underline` to [buildUnderline](../src/courts/venues/underline.js). Other venues have their own lazy imports. [The shared builder](../src/courts/shared/environment.js) coordinates the root, geometry, lights, crowd and render callbacks.
3. A matching court and graphics quality can reuse the current instance. Failed or cancelled builds detach partial roots. A later request can retry. [The match owner](../src/app/open-match.js) checks that the request is still current before replacing the stage.
4. `CourtScene.unload` aborts pending work. `release` detaches and disposes the venue and lights and clears the environment, fog and background. See [the loader checks](../tests/courts/loader.test.mjs) and [the venue comparisons](../tests/venues/courts.test.mjs).

## Audit or repeat the recovery

From the repository root, `node frontend/tools/recovery/audit.mjs` needs only Node. It checks the input hashes, copied media, coverage, names, exports, worker URLs and forbidden source patterns. It reads checked-in tables without executing any game code. With dependencies installed, `npm test` additionally reparses the input, checks lexical bindings, detects eager import cycles, and exercises the original and recovered behavior in separate realms. [Mutation tests](../tests/reference/audit.test.mjs) deliberately remove ledger entries and inject invalid imports.

Use the recovered files as the normal editing surface. For a forensic repeat, run the following from `frontend`, with dependencies installed, **in a scratch checkout**. Recovery rewrites modules and ledgers. Keep reviewed, manually maintained resource owners in place. Never use `legacy` as the destination.

```sh
node tools/recovery/recover.mjs src
node tools/recovery/exports.mjs --write
node tools/recovery/audit.mjs --write
npm test
```

[The converter](../tools/recovery/recover.mjs) uses [lexical binding resolution](../tools/recovery/refactor.mjs), explicit [region assignments](../tools/recovery/regions.mjs) and [reviewed labels](../tools/recovery/labels.json). It resolves scopes before applying changes, keeps public properties stable, expands control flow, lifts literal data and emits ordinary imports. It preserves reviewed fixes for lifetime and user-facing behavior. A successful conversion alone does not establish parity. Use the browser and simulation comparisons before accepting a change.
