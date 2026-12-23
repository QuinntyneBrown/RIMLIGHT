import { execFileSync } from "node:child_process";
import { resolve, basename } from "node:path";
import { mkdirSync, readFileSync } from "node:fs";
import { parse } from "./timeline.mjs";
export const deck = resolve(process.argv[2]),
  name = basename(deck),
  dir = resolve(".cache/video", name);
mkdirSync(dir, { recursive: true });
export const lines = parse(readFileSync(deck + "/script.md", "utf8"));
export const run = (cmd, ...args) =>
  execFileSync(cmd, args.map(String), { encoding: "utf8" });
export const ff = (...args) => run("ffmpeg", "-v", "error", "-y", ...args);
export const probe = (file) =>
  JSON.parse(
    run(
      "ffprobe",
      "-v",
      "error",
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      file,
    ),
  );
