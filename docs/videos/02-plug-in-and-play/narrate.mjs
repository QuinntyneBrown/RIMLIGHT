// Synthesizes script.md with the series narrator. Run from the repository root.
import { readFileSync, mkdirSync } from "node:fs";
import { parse } from "../../../tools/video/timeline.mjs";
import { KokoroTTS } from "../../../.cache/node_modules/kokoro-js/dist/kokoro.js";
const out=".cache/video/02-plug-in-and-play/vo";mkdirSync(out,{recursive:true});
const lines=parse(readFileSync("docs/videos/02-plug-in-and-play/script.md","utf8"));
const m=await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX",{dtype:"fp32"});
for(const [i,l] of lines.entries()){const a=await m.generate(l.replaceAll("RIMLIGHT","Rim Light"),{voice:"af_heart",speed:1});await a.save(`${out}/${String(i).padStart(2,"0")}.wav`);console.log(i,(a.audio.length/a.sampling_rate).toFixed(2),l.slice(0,50))}
