// Trick tracks, dribble variants and stage poses. See issues 069.

import { buildTrick, dribbleExit, expertHandle, flairWeight, speedPreference, trickPreference } from './compose.js'
import { keyframe } from '../../motion/decoder.js'
import { ballArcKey, ballKey } from '../poses.js'
import { createScriptedStep } from '../steps.js'

const orbit = buildTrick("orbit", 1, [keyframe(0, {
  hip: [3, -8, 1],
  pel: [11, -8, 5],
  sp: [5, -20, -2],
  hd: [-2, 6, 0],
  L: [36, 40, -8, 48],
  R: [-8, 28, 0, 40]
}), keyframe(.06, {
  L: [4, 52, -10, 42]
}), keyframe(.11, {
  hip: [6, -5, 5],
  pel: [-2, -12, 8],
  lc: [4, -12],
  rc: [4, -12],
  R: [-24, 44, -27, 39]
}), keyframe(.118, {
  R: [-42, 8, -44, 46]
}), keyframe(.13, {
  sp: [-6, -34, 3],
  hd: [-5, 14, 0],
  L: [-24, 34, -28, 44]
}), keyframe(.19, {
  L: [-40, 40, -47, 49]
}), keyframe(.2, {
  hip: [-3, -5, 5],
  pel: [-1, 6, -6],
  lc: [0, 0],
  R: [-38, 32, -30, 30]
}), keyframe(.22, {
  sp: [-3, 14, -4],
  hd: [-4, 0, 0],
  rc: [2, -6]
}), keyframe(.24, {
  L: [-14, 36, -14, 46]
}), keyframe(.27, {
  R: [-2, 50, -14, 42]
}), keyframe(.31, {
  hip: [-6, -9, 0],
  pel: [11, 12, -9],
  lc: [0, 4],
  rc: [0, 2]
}), keyframe(.325, {
  L: [55, 14, -45, 45]
}), keyframe(.335, {
  sp: [8, 20, -5],
  hd: [-2, -6, 0]
}), keyframe(.375, {
  R: [15, 66, -33, 77]
}), keyframe(.43, {
  hip: [1, -10, 1],
  pel: [17, -6, 2],
  L: [46, 34, -24, 68]
}), keyframe(.455, {
  sp: [12, -8, 0],
  hd: [0, 0, 0]
}), keyframe(.542, {
  R: [2, 40, -28, 58]
}), keyframe(.64, {
  hip: [0, -8, 1],
  pel: [17, 0, 0],
  sp: [12, 0, 0]
})], [ballKey(0, "R", [-18.5, 75, -2.5], {
  n: [-.95, .35, .1]
}), ballKey(.065, "R", [-15.5, 67.5, -6], {
  n: [-.85, .15, -.5]
}), ballArcKey(.118, [-9, 54, -16], 1), ballKey(.19, "L", [11.5, 51, -14], {
  m: [.7, 0, -.7]
}), ballKey(.24, "L", [19.5, 52.5, -4.5], {
  m: [.9, .1, -.4]
}), ballKey(.295, "L", [17, 47.5, 13.5], {
  m: [.8, .1, .6]
}), ballArcKey(.325, [9, 47.5, 24.5], 1), ballKey(.375, "R", [-10.5, 43, 26.5], {
  n: [-.75, .5, .45]
}), ballKey(.42, "R", [-20.5, 45.5, 20], {
  n: [-.4, 1, -.1]
}), ...dribbleExit("R", .42, [22.5, 44.5, 15.5], [22.5, 39, 17], [19.5, 24])], {
  onTheRun: .5,
  face: "grin",
  suits: value => speedPreference(value, 1, 1.1, 1),
  steps: [createScriptedStep("L", .02, .15, 9, 18, 4, 6), createScriptedStep("R", .17, .32, -9, 19, -4, 6), createScriptedStep("L", .34, .49, 8, 16, 4, 6), createScriptedStep("R", .5, .63, -9, 6, -6, 5)]
}, .085);
const hemOrbit = buildTrick("orbit:hem", 1, [keyframe(0, {
  hip: [1, -14, -1],
  pel: [28, -8, 2],
  sp: [22, -16, 0],
  hd: [2, 6, 0],
  look: .5,
  L: [40, 38, -10, 50],
  R: [6, 30, 0, 30]
}), keyframe(.06, {
  L: [12, 50, -8, 40]
}), keyframe(.12, {
  hip: [3, -21, -4],
  pel: [42, -10, 4],
  sp: [34, -22, 2],
  hd: [4, 8, 0],
  R: [3, 36, -60, 33],
  lc: [0, -4],
  rc: [0, -4]
}), keyframe(.13, {
  L: [-4, 34, -24, 36]
}), keyframe(.19, {
  L: [-10, 26, -9, 36]
}), keyframe(.2, {
  R: [-14, 30, -24, 28]
}), keyframe(.22, {
  hip: [-3, -21, -4],
  pel: [42, 8, -4],
  sp: [34, 20, -2],
  hd: [3, -6, 0],
  lc: [0, 2]
}), keyframe(.24, {
  L: [6, 34, -10, 30]
}), keyframe(.27, {
  R: [10, 46, -6, 38]
}), keyframe(.325, {
  L: [70, 26, -57, 57]
}), keyframe(.33, {
  hip: [-3, -16, 0],
  pel: [29, 8, -4],
  sp: [21, 14, -2],
  hd: [-6, 0, 0],
  look: 1,
  rc: [0, 4]
}), keyframe(.375, {
  R: [21, 51, -16, 72]
}), keyframe(.44, {
  hip: [1, -9, 2],
  pel: [15, -4, 1],
  sp: [8, -8, 0],
  hd: [-4, 0, 0],
  L: [48, 34, -24, 66],
  lc: [2, 4],
  rc: [0, 0]
}, "out"), keyframe(.542, {
  R: [13, 28, -19, 32]
}), keyframe(.64, {
  hip: [0, -8, 1],
  pel: [17, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  lc: [0, 2]
})], [ballKey(0, "R", [-19.5, 64, 2], {
  n: [-.8, .6, .1]
}), ballKey(.065, "R", [-20.5, 48, -3], {
  n: [-.85, .35, -.4]
}), ballArcKey(.12, [-12, 36.5, -15], .6), ballKey(.19, "L", [13, 35.5, -14.5], {
  m: [.7, .1, -.7]
}), ballKey(.24, "L", [24.5, 31, -2.5], {
  m: [.9, .3, -.2]
}), ballKey(.295, "L", [21, 29.5, 20], {
  m: [.75, .3, .6]
}), ballArcKey(.325, [10, 33, 29.5], 1), ballKey(.375, "R", [-11.5, 38, 27.5], {
  n: [-.7, .6, .4]
}), ballKey(.42, "R", [-22, 42.5, 23], {
  n: [-.4, 1, -.1]
}), ...dribbleExit("R", .42, [22, 42, 17], [23, 39.5, 18], [19.5, 24])], {
  face: [[0, "focus"], [.34, "grin"]],
  suits: (first, second) => trickPreference(second, "hem") * speedPreference(first, 1.2, .8, 0) * (1 - second.style.heavy * .6),
  steps: [createScriptedStep("L", .01, .12, 12, 12, 8, 4), createScriptedStep("R", .17, .32, -11, 18, -8, 5), createScriptedStep("L", .34, .49, 8, 17, 4, 6), createScriptedStep("R", .5, .63, -9, 6, -6, 5)]
}, .085);
const highOrbit = buildTrick("orbit:over", 1, [keyframe(0, {
  hip: [2, -8, 1],
  pel: [16, -10, 4],
  sp: [9, -18, -3],
  hd: [-2, 6, 0],
  L: [34, 44, -8, 50],
  R: [-6, 32, 0, 40]
}), keyframe(.1, {
  hip: [5, -11, 3],
  pel: [18, -16, 7],
  L: [30, 66, 2, 40]
}), keyframe(.12, {
  sp: [13, -36, -8],
  hd: [-4, 20, 0],
  R: [-44, 12, -46, 46],
  rc: [0, -14],
  lc: [4, 4]
}), keyframe(.165, {
  R: [-35, 37, -34, 43]
}), keyframe(.2, {
  hip: [0, -7, 1],
  pel: [16, 0, -4],
  sp: [12, -12, -12],
  hd: [-12, 26, -6],
  R: [-32, 26, -40, 92],
  rf: [8, -22],
  rc: [8, -10],
  lc: [-5, 0],
  L: [38, 82, 6, 30]
}, "out"), keyframe(.3, {
  hip: [-3, -6, 3],
  pel: [10, 10, -4],
  sp: [0, 12, -2],
  hd: [-26, 10, 4],
  R: [44, 38, 0, 58],
  L: [30, 66, 0, 40],
  lc: [2, 0],
  rc: [2, 4],
  rw: [40, -20, 0]
}), keyframe(.385, {
  R: [41, 49, 13, 116]
}), keyframe(.43, {
  hip: [-1, -9, 2],
  pel: [17, 2, -2],
  sp: [9, 4, 0],
  hd: [-10, 0, 2],
  L: [40, 40, -16, 60],
  lc: [0, 2],
  rc: [0, 2]
}), keyframe(.542, {
  R: [13, 26, 2, 41]
}), keyframe(.64, {
  hip: [0, -8, 1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0]
})], [ballKey(0, "R", [-19.5, 62, 1], {
  n: [-.8, .6, .1]
}), ballKey(.06, "R", [-20.5, 55, -6], {
  n: [-.8, .1, -.6]
}), ballKey(.115, "R", [-13, 53, -19], {
  n: [-.45, -.4, -.8]
}), ballKey(.145, "R", [-9, 57, -23.5], {
  n: [-.25, -.85, -.4]
}), ballArcKey(.165, [-7, 63, -25.5], .6), ballArcKey(.265, [13, 106, -7], .6), ballKey(.385, "R", [-5, 74, 25], {
  n: [-.5, .45, .75]
}), ballKey(.42, "R", [-14, 63, 26.5], {
  n: [-.5, .8, .4]
}), ...dribbleExit("R", .42, [18.5, 46.5, 27], [21, 41, 22.5], [20, 24])], {
  onTheRun: .7,
  face: [[0, "smug"], [.3, "grin"]],
  suits: (first, second) => trickPreference(second, "over") * speedPreference(first, .9, 1.1, 1.5) * (.2 + expertHandle(second) * .6 + flairWeight(second) * .6),
  steps: [createScriptedStep("L", .02, .15, 9, 18, 4, 6), createScriptedStep("R", .17, .32, -9, 19, -4, 6), createScriptedStep("L", .34, .49, 8, 16, 4, 6), createScriptedStep("R", .5, .63, -9, 6, -6, 5)]
});

export { hemOrbit, highOrbit, orbit }
