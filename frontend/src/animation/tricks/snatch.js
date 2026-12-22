// Trick tracks, dribble variants and stage poses. See issues 069.

import { beginnerHandle, buildTrick, comboIntensity, flairWeight, trickPreference } from './compose.js'
import { keyframe } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'
import { createScriptedStep } from '../steps.js'

const snatch = side => buildTrick("snatch", side, [keyframe(0, {
  hip: [0, -14, 8],
  pel: [32, -12, -4],
  sp: [19, -10, 0],
  hd: [-10, 0, 0],
  L: [22, 46, 0, 44],
  R: [58, 20, 0, 22]
}), keyframe(.062, {
  R: [42, 12, 0, 85]
}), keyframe(.09, {
  hip: [0, -17, 7],
  pel: [34, -8, -2],
  sp: [21, -4, 0],
  hd: [-14, 0, 0],
  R: [40, 24, 0, 28]
}, "hit"), keyframe(.23, {
  hip: [3 * side, -16, -10],
  pel: [31, 18, 5 * side],
  sp: [17, 20, 4],
  hd: [-15, -8, 0],
  L: [-15, 43, 1, 80],
  R: [58, 42, -8, 36],
  rw: [40, -20, 0],
  rf: [8, -24],
  lc: [0, -6],
  rc: [2, 6]
}, "out"), keyframe(.36, {
  hip: [1 * side, -12, -7],
  pel: [19, 10, 2],
  sp: [10, 8, 0],
  hd: [-5, 0, 0],
  L: [16, 34, 0, 44],
  R: [40, 32, -20, 62],
  lc: [0, 0],
  rc: [0, 2]
}, "out"), keyframe(.5, {
  hip: [0, -7, -2],
  pel: [12, 4, 0],
  sp: [8, 2, 0],
  hd: [0, 0, 0]
}), keyframe(.54, {
  L: [1, 54, -27, 96]
}), keyframe(.62, {})], [ballKey(0, "R", [-16.5, 46, 30.5], {
  n: [-.35, .8, .5]
}), ballArcKey(.062, [-5.5, 34.5, 38]), ballBounceKey(.132, 22, 1.5), ballKey(.22, "L", [29, 39, -6], {
  m: [.7, .45, -.55]
}), ballKey(.29, "L", [24.5, 42.5, -.5], {
  m: [.7, .7, -.1]
}), ballKey(.345, "L", [23, 36, 12], {
  m: [.3, 1, -.2]
}), ballArcKey(.36, [24, 32, 14]), ballBounceKey(.437, 23, 16), ballKey(.54, "L", [22, 41.5, 12], {
  m: [.3, 1, -.1]
}), ballKey(.7, "L", [21, 39, 13])], {
  planted: true,
  face: [[0, "grit"], [.24, "smug"]],
  suits: value => .7 + .7 * value.oppNear,
  steps: [createScriptedStep("L", 0, .065, 9, 22, 4, 3), createScriptedStep("R", 0, .05, -11, -10, -18, 2), createScriptedStep("R", .1, .28, -13, -24, -14, 8, 20), createScriptedStep("L", .12, .32, 12, -12, 8, 9, 20), createScriptedStep("R", .36, .5, -12, -6, -10, 4), createScriptedStep("L", .42, .57, 10, 6, 6, 4)]
});
const drawerSnatch = side => buildTrick("snatch:drawer", side, [keyframe(0, {
  hip: [-2, -11, 7],
  pel: [24, 14, -6],
  sp: [15, 18, -6],
  hd: [-7, -6, 0],
  L: [20, 54, 0, 40],
  R: [50, 34, 0, 14],
  rc: [0, 12]
}), keyframe(.085, {
  hip: [0, -12, 5],
  pel: [18, 8, -2],
  sp: [9, -14, -2],
  hd: [-7, 0, 0],
  L: [36, 60, 0, 34],
  R: [-9, 55, -54, 48],
  rc: [0, -12]
}), keyframe(.21, {
  hip: [4 * side, -8, -9],
  pel: [2, 12, 7 * side],
  sp: [-5, 14, 6 * side],
  hd: [-3, 6, 4 * side],
  L: [-20, 19, 15, 68],
  R: [-34, 26, -24, 56],
  rf: [30, 0],
  lc: [6, -4],
  rc: [6, -8]
}, "out"), keyframe(.34, {
  hip: [2 * side, -14, -7],
  pel: [17, 8, 4 * side],
  sp: [9, 6, 3 * side],
  hd: [-6, 4, 2 * side],
  L: [22, 34, 0, 44],
  R: [24, 38, -8, 54],
  lc: [0, 0],
  rc: [0, 0]
}, "hit"), keyframe(.5, {
  hip: [0, -7, -2],
  pel: [11, 2, 0],
  sp: [7, 0, 0],
  hd: [0, 0, 0],
  R: [34, 30, -18, 62]
}), keyframe(.54, {
  L: [-6, 36, -3, 96]
}), keyframe(.62, {})], [ballKey(0, "R", [-24, 42, 26.5], {
  n: [-.5, .8, .3]
}), ballKey(.05, "R", [-28.5, 39, 16.5], {
  n: [-.65, .35, .65]
}), ballArcKey(.082, [-20, 35, -16]), ballBounceKey(.132, -2, -26.5), ballKey(.22, "L", [20, 43, -17.5], {
  m: [.75, .45, -.5]
}), ballKey(.29, "L", [27, 47, 3], {
  m: [.75, .65, 0]
}), ballKey(.345, "L", [24, 38, 11], {
  m: [.3, 1, -.2]
}), ballArcKey(.36, [24.5, 33, 12]), ballBounceKey(.437, 25.5, 14), ballKey(.54, "L", [22.5, 43, 12], {
  m: [.3, 1, -.1]
}), ballKey(.7, "L", [21, 40, 13])], {
  planted: true,
  face: [[0, "smug"], [.24, "grin"]],
  steps: [createScriptedStep("L", 0, .065, 9, 20, 4, 3), createScriptedStep("R", 0, .05, -11, -8, -18, 2), createScriptedStep("R", .1, .27, -14, -22, -20, 9, 20), createScriptedStep("L", .13, .33, 14, -9, 8, 10, 20), createScriptedStep("R", .37, .51, -12, -5, -10, 4), createScriptedStep("L", .43, .58, 10, 6, 6, 4)],
  suits: (first, second) => trickPreference(second, "drawer") * (1 - .7 * beginnerHandle(second)) * (.5 + .7 * flairWeight(second) + .5 * comboIntensity(first))
});
const bullSnatch = side => buildTrick("snatch:bull", side, [keyframe(0, {
  hip: [-2 * side, -8, 6],
  pel: [15, -16, -5 * side],
  sp: [7, -14, -4 * side],
  hd: [-4, 8, 0],
  L: [30, 62, 0, 30],
  R: [46, 30, 0, 26]
}), keyframe(.062, {
  R: [36, 20, 0, 56]
}), keyframe(.1, {
  hip: [1 * side, -9, 4],
  pel: [8, -4, 2 * side],
  sp: [0, 6, 2 * side],
  hd: [-6, 0, 0],
  R: [60, 60, 0, 14]
}), keyframe(.22, {
  hip: [5 * side, 0, -4],
  pel: [-9, 20, 8 * side],
  sp: [-13, 18, 5 * side],
  hd: [6, -16, -4 * side],
  L: [-16, 48, 8, 34],
  R: [116, 56, 8, 18],
  rw: [40, -24, 0],
  rf: [6, -26],
  rc: [12, -4],
  lc: [5, -6]
}, "out"), keyframe(.36, {
  hip: [4 * side, -3, -5],
  pel: [-3, 22, 6 * side],
  sp: [-9, 14, 4 * side],
  hd: [4, -14, -2 * side],
  L: [0, 38, 0, 40],
  R: [88, 80, 8, 20],
  rc: [8, -2]
}), keyframe(.5, {
  hip: [1 * side, -6, -2],
  pel: [8, 8, 2 * side],
  sp: [2, 4, 0],
  hd: [0, 0, 0],
  R: [44, 40, -12, 54],
  rw: [30, -10, 0],
  rf: [16, -14],
  rc: [0, 2],
  lc: [0, 0]
}), keyframe(.54, {
  L: [4, 36, -12, 76]
}), keyframe(.62, {})], [ballKey(0, "R", [-22.5, 60, 28], {
  n: [-.4, .9, .2]
}), ballArcKey(.062, [-19, 52, 35.5]), ballBounceKey(.132, 12.5, 21), ballKey(.22, "L", [26.5, 52.5, -3], {
  m: [.7, .6, -.4]
}), ballKey(.29, "L", [27.5, 58.5, -10], {
  m: [.75, .6, -.2]
}), ballKey(.345, "L", [25.5, 51, 0], {
  m: [.4, .95, -.2]
}), ballArcKey(.36, [25.5, 44.5, 3.5]), ballBounceKey(.437, 25, 14), ballKey(.54, "L", [23, 45.5, 12], {
  m: [.3, 1, -.1]
}), ballKey(.7, "L", [21, 42, 13])], {
  planted: true,
  face: [[0, "focus"], [.16, "smug"]],
  steps: [createScriptedStep("L", 0, .065, 8, 17, 4, 3), createScriptedStep("R", 0, .05, -9, -6, -14, 2), createScriptedStep("R", .1, .27, -7, -14, -18, 7, 40), createScriptedStep("L", .13, .33, 8, -8, 6, 8, 40), createScriptedStep("R", .37, .51, -10, -5, -10, 4), createScriptedStep("L", .43, .58, 10, 5, 6, 4)],
  suits: (first, second) => trickPreference(second, "bull") * (1 - .6 * beginnerHandle(second)) * (.4 + .9 * flairWeight(second) + .6 * comboIntensity(first))
});
const catSnatch = side => buildTrick("snatch:cat", side, [keyframe(0, {
  hip: [0, -15, 7],
  pel: [33, 0, 0],
  sp: [20, -6, 0],
  hd: [-12, 0, 0],
  L: [36, 40, 0, 54],
  R: [54, 24, 0, 26]
}), keyframe(.06, {
  R: [40, 14, 0, 66]
}), keyframe(.095, {
  hip: [0, -21, 5],
  pel: [37, 4, 0],
  sp: [24, 4, 0],
  hd: [-18, 0, 0],
  R: [34, 44, 0, 24],
  L: [20, 52, 0, 40],
  lc: [-3, 4],
  rc: [-3, 4]
}, "hit"), keyframe(.2, {
  hip: [1 * side, -2, -9],
  pel: [16, 8, 3 * side],
  sp: [6, 10, 0],
  hd: [-8, 0, 0],
  L: [-4, 62, 0, 42],
  R: [54, 92, 12, 14],
  rw: [30, -20, 0],
  rf: [6, -26],
  lc: [8, -2],
  rc: [10, 2]
}, "out"), keyframe(.31, {
  hip: [2 * side, -22, -8],
  pel: [34, 12, 4 * side],
  sp: [20, 10, 0],
  hd: [-18, 0, 0],
  L: [-10, 48, 0, 56],
  R: [52, 62, -4, 22],
  lc: [-3, 2],
  rc: [-3, 4]
}, "hit"), keyframe(.42, {
  hip: [1 * side, -14, -5],
  pel: [22, 8, 2 * side],
  sp: [12, 6, 0],
  hd: [-6, 0, 0],
  L: [14, 36, 0, 50],
  R: [42, 34, -16, 60],
  lc: [0, 0],
  rc: [0, 2]
}, "out"), keyframe(.54, {
  hip: [0, -8, -2],
  pel: [14, 3, 0],
  sp: [9, 2, 0],
  hd: [0, 0, 0],
  L: [2, 44, -14, 84]
}), keyframe(.62, {})], [ballKey(0, "R", [-19, 50, 31], {
  n: [-.35, .85, .4]
}), ballArcKey(.06, [-12.5, 37, 37]), ballBounceKey(.132, 7, 29), ballKey(.22, "L", [21, 45, 32], {
  m: [.7, .4, .6]
}), ballKey(.255, "L", [31, 47, 23], {
  m: [.8, .45, .4]
}), ballKey(.3, "L", [34, 46, 12], {
  m: [.85, .5, .1]
}), ballKey(.345, "L", [32, 40, 9], {
  m: [.4, .95, -.1]
}), ballArcKey(.36, [31.5, 35, 10]), ballBounceKey(.437, 29, 14), ballKey(.54, "L", [23, 40, 13], {
  m: [.3, 1, -.1]
}), ballKey(.7, "L", [21, 39, 13])], {
  planted: true,
  beats: [.31],
  face: [[0, "grit"], [.32, "grin"]],
  steps: [createScriptedStep("L", 0, .06, 11, 14, 8, 3), createScriptedStep("R", 0, .055, -11, 8, -10, 3), createScriptedStep("L", .105, .3, 16, -10, 12, 15, 22), createScriptedStep("R", .11, .31, -16, -15, -16, 15, 22), createScriptedStep("R", .38, .51, -12, -6, -10, 4), createScriptedStep("L", .44, .58, 10, 5, 6, 4)],
  suits: (first, second) => trickPreference(second, "cat") * (.35 + .9 * second.style.bounce) * (1 - .6 * second.style.heavy) * (1 - .6 * first.tired) * (.8 + .4 * first.oppNear)
});

export { bullSnatch, catSnatch, drawerSnatch, snatch }
