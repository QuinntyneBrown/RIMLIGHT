# Contributing source names

Each isolated job owns the source transformations for its assigned issue. The integrator applies them across imports, assembles the ES modules, tests behavior and owns shared files, commits and issue status. Source inspection requires the [historical reference](../../README.md#historical-comparisons). Do not edit the generated tables.

From the repository root, read the issue's source evidence. Run `node frontend/tools/recovery/inspect.mjs 038` with the assigned number to list the relevant module, slot, binding, kind, bytes and source preview. Run `node frontend/tools/recovery/inspect.mjs index uI` with a module ID and binding or slot to read a single declaration. Large arrays and shaders need only a short excerpt. The [inventory](../../../docs/issues/reference/bundle-inventory.md) explains shared ranges. `frontend/tools/reference/manifest.json` resolves imported aliases. A binding belongs to its defining module.

Write a UTF-8 file `proposal.json` in your temporary workspace. The following example illustrates the format for issue 038.

```json
{
  "issue": 38,
  "units": [
    {
      "module": "index",
      "symbol": "uI",
      "name": "createLocalSession",
      "anchor": "localSlots:t",
      "purpose": "Advance fixed simulation ticks and interpolate the visible state between them.",
      "locals": { "e": "config", "t": "localSlots", "s": "simulation", "a": "events" },
      "methods": { "advance": { "h": "elapsedSeconds", "c": "readInput" } }
    }
  ],
  "scenario": {
    "given": "A local two-team session at a fixed seed",
    "when": "Advance two 1/120 second frames with neutral input",
    "then": "Exactly one 1/60 second simulation tick elapses"
  }
}
```

- Use the actual numeric issue ID. Aim for 5–15 high-confidence, meaningful declarations where available. Prefer the functions and classes central to the issue. Include concrete parameter and local variable names. Use verbs for functions, PascalCase for classes or components and meaningful nouns for data. Do not change public field names. Choose names from what the code does.
- `anchor` is a short, literal substring of that declaration. Give a precise one-sentence `purpose` including units, ordering or the reason for non-obvious logic. `locals` maps direct lexical parameters and local bindings of the named function. `methods` maps method names to their own local maps. Both are optional. Leave an uncertain name out.
- For verification or tooling work, use the production boundaries exercised by the check. Examples include `LYt` and `sM` for startup, `uI` for local play, `Iyt` for timing, `Ctt` for synthesis and `aGt` for venue loading. Look up the corresponding actual behavior. Document a concrete, reproducible comparison in `scenario` specific to the assigned issue.
- Run `node frontend/tools/recovery/inspect.mjs check proposal.json`. Resolve missing bindings or anchor mismatches and run `node frontend/tools/recovery/inspect.mjs publish proposal.json` to deliver the validated JSON in Tutti. Report the evidence in the job's required output file. Keep the report separate from the artifact.
