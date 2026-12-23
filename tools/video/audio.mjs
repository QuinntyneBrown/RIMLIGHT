import { writeFileSync, readFileSync } from "node:fs";
import { lines, dir, run, probe, ff } from "./common.mjs";
const lexicon = JSON.parse(
  readFileSync(new URL("pronunciations.json", import.meta.url)),
);
const spoken = lines.map((line) =>
  Object.entries(lexicon).reduce(
    (s, [word, value]) => s.replaceAll(word, value),
    line,
  ),
);
const words = spoken.join(" ").split(/\s+/).length;
console.log(
  words,
  "words, about",
  Math.ceil(words / 2.5 + lines.length),
  "seconds",
  spoken,
);
if (process.argv.includes("--dry-run")) process.exit();
const system = process.argv.includes("--system");
let model;
if (!system) {
  const { KokoroTTS } =
    await import("../../.cache/node_modules/kokoro-js/dist/kokoro.js");
  model = await KokoroTTS.from_pretrained(
    "onnx-community/Kokoro-82M-v1.0-ONNX",
    { dtype: "q8" },
  );
}
const cues = [];
let start = 0;
for (const [i, text] of spoken.entries()) {
  const raw =
    dir +
    "/" +
    i +
    (system && process.platform === "darwin" ? ".aiff" : ".wav");
  if (model)
    await (
      await model.generate(text, { voice: "af_heart", speed: 1 })
    ).save(raw);
  else if (process.platform === "darwin")
    run("say", "-v", "Samantha", "-r", "155", "-o", raw, text);
  else {
    process.env.VIDEO_TEXT = text;
    process.env.VIDEO_PATH = raw;
    run(
      "powershell.exe",
      "-NoProfile",
      "-Command",
      `$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Speech; $v=New-Object System.Speech.Synthesis.SpeechSynthesizer; $v.SelectVoiceByHints('Female','Adult',0,[cultureinfo]'en-US'); $v.SetOutputToWaveFile($env:VIDEO_PATH); $v.Speak($env:VIDEO_TEXT); $v.Dispose()`,
    );
  }
  const speech = Number(probe(raw).format.duration);
  const duration = Math.max(
    4,
    Math.ceil((speech + (i === lines.length - 1 ? 2 : 0.85)) * 30) / 30,
  );
  ff(
    "-i",
    raw,
    "-af",
    `loudnorm=I=-16:TP=-3:LRA=7,aresample=48000,adelay=300,apad=whole_len=${Math.round(duration * 48000)},atrim=end_sample=${Math.round(duration * 48000)}`,
    "-ac",
    1,
    dir + "/speech" + i + ".wav",
  );
  cues.push({ line: lines[i], start, speech, duration });
  start += duration;
}
writeFileSync(dir + "/timing.json", JSON.stringify(cues, null, 2));
console.table(cues);
