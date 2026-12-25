# RIMLIGHT player videos

[01 · Rooftop practice](01-nine-clouds/README.md) shows a new player how to take Lanes to Nine Clouds. The English master uses real, held gameplay frames. Keep normal menus and HUD visible. Use brief headings only on title, objective and outcome cards. Never add subtitles, spoken-text overlays or caption files.

[02 · Plug In and Play](02-plug-in-and-play/README.md) is a commercial-style film. It takes a new player from an unopened Xbox controller to a dunk on a MacBook Pro. It has its own renderer, described in its README. The lesson workflow below doesn't build it.

## Prepare a worker

Run from the repository root in Terminal or PowerShell. Use Node 22.15+ with npm, FFmpeg and ffprobe on PATH (tested with Node 24 and FFmpeg 9 with libx264, AAC, loudnorm, sidechaincompress and alimiter). Use the frontend lockfile's Playwright, Vite and Chromium with WebGL 2. Keep TUTTI_NO_DEPLOY=1. No hosted game, service credentials or paid account required.

```sh
node --version
ffmpeg -version
ffprobe -version
npm ci --prefix frontend
npm --prefix frontend run reference
node frontend/node_modules/playwright/cli.js install chromium
npm install --prefix .cache --no-audit --no-fund kokoro-js@1.2.1
```

The optional last install and first synthesis need network access for the preferred voice. Warm up by running the audio command below on each worker before disconnecting. It downloads the public Apache-2.0 [Kokoro ONNX model](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) into the Transformers.js package cache. Keep that installation in place. Speech runs locally. No voice or model files need to be published.

**Offline checkout** — Use the already prepared frontend or run `npm ci --offline --prefix frontend` with a populated npm cache. Skip browser installation with a matching installed Playwright browser. For installed Chrome on macOS set `export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`. For Windows Edge use `$env:CHROME_PATH="${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"`. This override applies to the video tools. The repository tests still require Playwright's Chromium. If missing, provision dependencies, browser and FFmpeg from approved media for that OS and architecture before starting. An empty machine cannot install uncached packages offline.

Without Kokoro, replace the synthesis command with `node tools/video/audio.mjs docs/videos/01-nine-clouds --system`. This uses macOS say with Samantha at 155 wpm or Windows PowerShell 5.1 System.Speech with an installed US English voice (female preferred). Check availability with `say -v '?'` or `Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).GetInstalledVoices().VoiceInfo.Name`. Audition the fallback and report any change of narrator. Regenerate timing and video together.

## Build the example

```sh
node --test tools/video/check.test.mjs
node tools/video/audio.mjs docs/videos/01-nine-clouds --dry-run
node tools/video/audio.mjs docs/videos/01-nine-clouds
node tools/video/build.mjs docs/videos/01-nine-clouds --check
node tools/video/capture.mjs docs/videos/01-nine-clouds
node tools/video/build.mjs docs/videos/01-nine-clouds --slides-only
node tools/video/build.mjs docs/videos/01-nine-clouds
```

The working directory for these outputs is `.cache/video/01-nine-clouds/`. Listen to the numbered WAVs, check timing.json and review every slideN.png before the full build. A fresh Vite instance binds to loopback and Playwright opens the real frontend at 1920×1080 with a clean profile, muted browser audio and SwiftShader. Allow several minutes on software rendering. The example presses Enter, hovers and clicks Open Gym, Shoot Around, The Underline and Get the Ball, then skips the introduction with J. Check for the team circles after the introduction. If rendering stalls, verify WebGL and wait for visible UI states in capture.mjs. Rerun capture after any route or game change.

## Author the next lesson

1. Copy 01-nine-clouds to the next free NN-slug folder. Replace its outline, script, capture actions and deck. Verify controls with `npm --prefix frontend run dev` and update this index. Keep each folder name unique.
2. Write one short plain English paragraph per ## heading, separated by blank lines. Start with # NN · Title. Spell out numbers. Add exact spoken substitutions in tools/video/pronunciations.json. Listen for Rim Light, Lanes, The Underline and Nine Clouds. Use Kokoro af_heart, US English, q8 CPU, speed 1. Each measured paragraph gets a 300 ms lead and at least 550 ms breathing room, four seconds minimum, rounded up to 30 fps. The last card has at least 1.7 seconds after speech.
3. Keep one section per paragraph in slides.html. After the opening use a unique verbatim paragraph prefix as data-cue. Use data-part to index the pipe-separated data-parts. Preview with #2 or ?slide=2. The shared assets use the splash mark from frontend/index.html, local Archivo Variable and Sedgwick Ave Display, the game’s hot orange, cold blue, chalk and lime, and a half-court line drawing. Set --court to a real frontend/public/img/courts image. Keep titles short enough for the left panel.
4. In capture.mjs use page.keyboard or real locator clicks and await save('name') at each state. Match data-shot="name" for a full-frame still. For continuous action use a clean 16:9 recording of the local game window with system notifications and microphone off. For example, use macOS Shift-Command-5 or Windows Game Bar Win-Alt-R. Trim only setup time with `ffmpeg -ss 2 -i take.mp4 -t 5 -an -c:v libx264 .cache/video/01-nine-clouds/play.mp4` (adjust path and times). Replace the corresponding data-shot with data-clip="play.mp4". Review the clip separately. Encoding holds its last frame if short and rejects overlong clips. Extend the spoken explanation or split at a natural action boundary to accommodate the entire play.
5. Each cue fades through ink for 150 ms per side. Keep important actions clear of those edges. Rebuild from the script after edits. Keep generated files out of Git.

## Sound and delivery

Use **Dope** by JMHBM (Johnathon M. Horner, Beat Mekanik), [source](https://freemusicarchive.org/music/beat-mekanik/single/dope/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit the creators, link the source and license, and identify edits wherever shared. The builder embeds this information in the MP4 comment. Preserve it during distribution. The [game catalog](../../frontend/src/data/audio/playlist/musicCatalog.json) identifies frontend/public/music/dope-01.f8000a.mp3 as a four-bar hook. Start at 0.24 s, loop at 70 BPM, fade and duck under narration. Music gain 0.21, sidechain threshold 0.018, ratio 6, attack 12 ms, release 420 ms. Speech targets −16 LUFS and −3 dBTP per paragraph. Limit the mix to 0.75 before 48 kHz stereo AAC at 128 kb/s.

Encode 1920×1080, 30 fps H.264 yuv420p, medium preset, CRF 17, fast start. Reserve 9% plus audio from 16 MiB. Cap video at 4400 kb/s and retry 20% lower if needed. For a lower ceiling use `export VIDEO_KBPS=1800` or `$env:VIDEO_KBPS=1800` before the build. Preserve pacing and every step. Prefer held frames for menus if motion quality suffers. Never publish oversized or partial renders.

```sh
ffprobe -v error -show_streams -show_format .cache/video/01-nine-clouds/01-nine-clouds.mp4
ffmpeg -i .cache/video/01-nine-clouds/01-nine-clouds.mp4 -af ebur128=peak=true -f null -
ffmpeg -y -ss 32 -i .cache/video/01-nine-clouds/01-nine-clouds.mp4 -frames:v 1 .cache/review.png
npm test
```

Require exactly one H.264 video and one AAC stream. The builder checks dimensions, duration within 80 ms of the cue total, credit, byte limit and full decode. Inspect the start, changes and end at full size. Listen throughout for mispronunciation, masking, clicks or drift. Check decoded true peak below −1 dBTP. Reduce mix gain and rebuild if necessary.

After review, copy only the complete playable MP4 into Tutti. Run the following from the root with TUTTI_ARTIFACTS_DIR set by the job. Change the filename for each lesson. Use distinct names and keep all job artifacts together within 32 MiB and 32 files. No folders, links, sidecars, caches or logs.

```sh
node -e "const fs=require('node:fs'),p=require('node:path'),d=process.env.TUTTI_ARTIFACTS_DIR,n='01-nine-clouds',f=p.join('.cache','video',n,n+'.mp4'),s=fs.statSync(f).size,a=fs.readdirSync(d);if(s===0||s>16777216||a.length>=32||a.reduce((b,x)=>b+fs.statSync(p.join(d,x)).size,s)>33554432)throw Error('Artifact budget');fs.copyFileSync(f,p.join(d,n+'.mp4'),fs.constants.COPYFILE_EXCL)"
```
