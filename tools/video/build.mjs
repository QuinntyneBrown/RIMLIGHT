import { chromium } from "../../frontend/node_modules/playwright/index.mjs";
import { pathToFileURL } from "node:url";
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { lines, deck, dir, ff, probe, name } from "./common.mjs";
import { budget } from "./timeline.mjs";
const cues = JSON.parse(readFileSync(dir + "/timing.json"));
if (JSON.stringify(lines) !== JSON.stringify(cues.map((c) => c.line)))
  throw Error("Regenerate speech");
const seconds = cues.reduce((sum, c) => sum + c.duration, 0);
const check = process.argv.includes("--check");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  const errors = [];
  page.on("requestfailed", (r) => errors.push(r.url()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(pathToFileURL(deck + "/slides.html").href);
  const slides = await page
    .locator("section")
    .evaluateAll((nodes) => nodes.map((n) => n.dataset));
  if (slides.length !== lines.length)
    throw Error("Slide count differs from script");
  for (const [i, { cue, clip }] of slides.entries()) {
    if (
      i &&
      (!cue ||
        !lines[i].startsWith(cue) ||
        lines.filter((l) => l.includes(cue)).length !== 1)
    )
      throw Error("Bad cue " + i);
    console.log(i + 1, cues[i].start.toFixed(3), lines[i]);
    if (check) continue;
    if (clip) {
      const path = dir + "/" + clip;
      if (+probe(path).format.duration > cues[i].duration)
        throw Error("Extend narration to fit " + clip);
      cues[i].clip = path;
      continue;
    }
    await page.evaluate((i) => {
      location.hash = i + 1;
      window.onhashchange();
    }, i);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((img) => img.decode()));
    });
    await page.screenshot({ path: dir + "/slide" + i + ".png" });
    if (errors.length) throw Error(errors.join(", "));
  }
} finally {
  await browser.close();
}
if (check || process.argv.includes("--slides-only")) process.exit();

const list = (kind, ext) => {
  const file = dir + "/" + kind + ".txt";
  writeFileSync(
    file,
    cues.map((_, i) => "file " + kind + i + "." + ext).join("\n"),
  );
  return ["-f", "concat", "-i", file];
};
const music = "frontend/public/music/dope-01.f8000a.mp3";
// One four-bar hook, removing the game's scheduling handles before looping.
ff(
  "-i",
  music,
  "-ss",
  0.24,
  "-t",
  (16 * 60) / 70,
  "-ar",
  48000,
  dir + "/hook.wav",
);
ff(
  ...list("speech", "wav"),
  "-stream_loop",
  -1,
  "-i",
  dir + "/hook.wav",
  "-filter_complex",
  `[0:a]asplit[voice][key];[1:a]volume=0.21,afade=in:d=0.25,afade=out:st=${seconds - 1.5}:d=1.5[bed];[bed][key]sidechaincompress=threshold=0.018:ratio=6:attack=12:release=420[duck];[duck][voice]amix=inputs=2:normalize=0:duration=shortest,alimiter=limit=0.75:level=false:latency=true`,
  "-t",
  seconds,
  dir + "/mix.wav",
);
const credit =
  "Dope by JMHBM (Johnathon M. Horner, Beat Mekanik) https://freemusicarchive.org/music/beat-mekanik/single/dope/ CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ — hook excerpt looped, ducked and faded";
const output = dir + "/" + name + ".mp4";
let rate = Math.min(Number(process.env.VIDEO_KBPS || 4400), budget(seconds));
for (;;) {
  if (!(rate >= 150))
    throw Error("Insufficient bitrate. Review timeline and audio budget.");
  for (const [i, { duration, clip }] of cues.entries()) {
    const source = clip
      ? ["-i", clip]
      : ["-loop", 1, "-framerate", 30, "-i", dir + "/slide" + i + ".png"];
    ff(
      ...source,
      "-an",
      "-vf",
      `fps=30,scale=1920:1080,setsar=1,tpad=stop_mode=clone:stop_duration=${duration},fade=in:d=0.15,fade=out:st=${duration - 0.15}:d=0.15`,
      "-frames:v",
      Math.round(duration * 30),
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-preset",
      "medium",
      "-crf",
      17,
      "-maxrate",
      rate + "k",
      "-bufsize",
      rate + "k",
      dir + "/part" + i + ".mp4",
    );
  }
  ff(
    ...list("part", "mp4"),
    "-i",
    dir + "/mix.wav",
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-metadata",
    "comment=" + credit,
    "-movflags",
    "+faststart",
    output,
  );
  const bytes = statSync(output).size;
  if (bytes <= 16 * 1024 ** 2) break;
  rate = Math.floor(rate * 0.8);
}
const { streams, format } = probe(output);
const [v, a] = streams;
if (
  streams.length !== 2 ||
  v.codec_name !== "h264" ||
  v.width !== 1920 ||
  v.height !== 1080 ||
  a.codec_name !== "aac" ||
  [v, a].some((s) => Math.abs(+s.duration - seconds) > 0.08) ||
  format.tags.comment !== credit
)
  throw Error("Check streams, attribution and cue timing");
ff("-xerror", "-i", output, "-f", "null", "-");
console.log(output, format.size, "bytes", seconds, "seconds");
