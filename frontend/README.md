# RIMLIGHT frontend

The game is being recovered from the [original export](../legacy/). See the [backlog](../docs/issues/README.md#javascript-recovery) and [design](../docs/detailed-designs/engineering/recover-source/README.md).

Use Node.js 22.13 or newer. From the repository root, run `npm ci --prefix frontend`, `npm --prefix frontend run reference` and `npm test`. The read-only comparison checks 146 files and the two decoded worker sources. The [declaration index](tools/reference/declarations.tsv) uses zero-based UTF-8 byte offsets. Run `node frontend/tools/recovery/inspect.mjs 038` to locate the local session code. [Source contribution instructions](tools/recovery/CONTRIBUTING.md) explain how to check a semantic name against its declaration.
