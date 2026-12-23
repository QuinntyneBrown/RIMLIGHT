// Traces to: L2-036 (Open Gym demonstration)
import test from "node:test";
import assert from "node:assert/strict";
import { parse, budget } from "./timeline.mjs";
test("require a single spoken paragraph per cue", () => {
  assert.throws(() => parse("# 01 · Title\n\n## Goal\n\n[link](url)"));
  assert.throws(() => parse("# 01 · Title\n\n## Goal\n\nHello\n\nAgain"));
  assert.deepEqual(parse("# 01 · Title\r\n\r\n## Goal\r\n\r\nHello"), [
    "Hello",
  ]);
});
test("reserve audio and container space even for long demos", () => {
  assert.ok(((budget(180) + 128) * 1000 * 180) / 8 < 16 * 1024 ** 2);
});
