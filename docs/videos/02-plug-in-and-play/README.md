# 02 · Plug In and Play

A 2:18 film that takes a new player from an unopened Xbox controller to playing RIMLIGHT on a MacBook Pro. See the [narration](script.md).

| Time | Segment | Picture |
| --- | --- | --- |
| 0:00–0:10 | Cold open and title | Dark court, one box, then the lights hit |
| 0:10–0:30 | Unbox and fit batteries | 3D product shots, battery polarity |
| 0:30–0:47 | Power on and pair | Xbox button, Pair button held three seconds, fast flash |
| 0:47–1:05 | Connect on the Mac | Apple menu, System Settings, Bluetooth, Connect |
| 1:05–1:25 | Install, start and wake | Two Terminal commands, Chrome, any button |
| 1:25–1:35 | Menus | Pick-up, team, draft, court, tip-off |
| 1:35–1:55 | Controls | Move, turbo, trick, pass, shoot, dunk |
| 1:55–2:18 | Payoff and end card | Ten courts, thirty players, credits |

## What is real

- All gameplay and game menus come from the running frontend at ultra quality. The rig in [rig.mjs](rig.mjs) controls the page clock and supplies a simulated Xbox pad. No physical controller was used.
- Control demonstrations are real plays by the player-controlled athlete, replayed from fixed seeds and inputs in [takes.json](takes.json) and [plays.mjs](plays.mjs). Highlights are CPU matches.
- The box, controller, batteries and MacBook are original procedural models in [models.py](models.py). They illustrate the steps and aren't exact replicas. The macOS, Terminal and Chrome screens in [mac.js](mac.js) are simulated and labeled on screen.
- Pairing steps follow [Apple's instructions for Xbox controllers](https://support.apple.com/111101).

As in the rest of the series, there are no subtitles. Step titles and button callouts identify what to press.

## Build

Needs macOS with Apple silicon, Blender 5.3, FFmpeg, the prepared frontend and `kokoro-js` (see the [runbook](../README.md)). Run from the repository root. Everything is written to `.cache/video/02-plug-in-and-play/`.

```sh
npm --prefix frontend run dev                                              # leave running in another terminal
export BLENDER_PYTHON=/Applications/Blender.app/Contents/Resources/5.3/python/bin/python3.13
node docs/videos/02-plug-in-and-play/narrate.mjs                           # voice, Kokoro af_heart
$BLENDER_PYTHON docs/videos/02-plug-in-and-play/mix.py                     # score, effects, master mix
node docs/videos/02-plug-in-and-play/capture.mjs                           # game footage, about 6 minutes
node docs/videos/02-plug-in-and-play/textures.mjs                          # MacBook screens for Blender
blender -b --python docs/videos/02-plug-in-and-play/shots.py -- all        # product shots, over an hour
node docs/videos/02-plug-in-and-play/build.mjs --stills 5,26,57.4,112.7    # review
node docs/videos/02-plug-in-and-play/build.mjs                             # 1080p30 master
```

Add `--step 30 --samples 24 --scale 34` to the Blender command for a quick preview. Delete those frames before the full render, because finished frames are skipped. Game captures depend on the game's rules and data, so search for new takes if a play changes.

## Sound

Music is **Lemme See Yo Hands** by JMHBM (Johnathon M. Horner, Beat Mekanik), [source](https://freemusicarchive.org/music/beat-mekanik/single/lemme-see-yo-hands/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It is rearranged, filtered, ducked and faded. The credit is on the end card and in the MP4 comment. Keep it when sharing. The track runs at 96 BPM, so one bar is exactly 2.5 seconds and cuts fall on the beat. All sound effects are synthesized in [mix.py](mix.py).
