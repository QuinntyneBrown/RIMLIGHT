// Trick tracks, dribble variants and stage poses. See issues 069.

import { beginnerHandle, buildTrick, comboIntensity, dribbleExit, expertHandle, flairWeight, leadTrickStep, speedPreference, trailTrickStep, trickPreference } from './compose.js'
import { keyframe } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'
import { createScriptedStep } from '../steps.js'

// Send the ball from right to left and back to the right at 0.355 seconds after retiming, keeping the original hand in control for the exit steps.
const buildDoubleCrossPose = exitSign => buildTrick("double", exitSign, [keyframe(0, {
  hip: [-5, -13, -2],
  pel: [17, -10, -13],
  sp: [11, -14, -10],
  hd: [-4, -8, 0],
  L: [30, 44, -14, 50]
}), keyframe(.045, {
  R: [13, 55, -28, 62]
}), keyframe(.1, {
  L: [30, 24, -26, 62]
}), keyframe(.14, {
  hip: [8, -19, -1],
  pel: [18, 15, 20],
  L: [26, 15, -37, 59]
}), keyframe(.15, {
  L: [26, 7, -42, 78],
  R: [28, 52, -6, 34],
  rf: [12, -18],
  lc: [0, 4]
}), keyframe(.165, {
  sp: [10, 18, 14],
  hd: [-6, 12, 0]
}), keyframe(.24, {
  L: [-1, 22, 5, 75]
}), keyframe(.29, {
  R: [34, 40, -16, 52]
}), keyframe(.33, {
  hip: [-9, -19, -1],
  pel: [18, -15, -21],
  L: [26, 60, -6, 32],
  lf: [10, -20],
  rc: [0, 4]
}), keyframe(.35, {
  sp: [10, -19, -15],
  hd: [-6, -12, 0],
  R: [35, 18, -34, 72]
}), keyframe(.49, {
  hip: [7 * exitSign, -13, 3],
  pel: [18, 12 * exitSign, 18 * exitSign],
  L: [54, 34, -28, 66],
  lf: [16, -14],
  lc: [2, 8],
  rc: [0, 0]
}, "out"), keyframe(.515, {
  sp: [11, 2, 11 * exitSign],
  hd: [-3, 8 * exitSign, 0]
}, "out"), keyframe(.602, {
  R: [13, 36, -12, 60]
}), keyframe(.66, {
  hip: [0, -9, 0],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  L: [46, 32, -24, 72],
  lc: [0, 2]
})], [ballKey(0, "R", [-23.5, 53.5, 13], {
  n: [-.5, .95, -.2]
}), ballKey(.03, "R", [-18.5, 47.5, 11], {
  n: [-.8, .7, -.2]
}), ballArcKey(.045, [-21, 34, 32.5]), ballBounceKey(.09, -13.5, 38), ballKey(.15, "L", [14, 26, 27], {
  m: [.8, .65, -.2]
}), ballKey(.19, "L", [21, 33.5, 19], {
  m: [.65, .85, -.2]
}), ballKey(.225, "L", [21, 34, 20.5], {
  m: [.8, .7, -.2]
}), ballArcKey(.24, [19.5, 29, 23]), ballBounceKey(.28, 6, 33.5), ballKey(.35, "R", [-18, 29, 24.5], {
  n: [-.8, .65, -.2]
}), ballKey(.42, "R", [-27, 40, 15], {
  n: [-.6, .85, -.1]
}), ballKey(.48, "R", [-25.5, 45.5, 13], {
  n: [-.35, 1, -.1]
}), ...dribbleExit("R", .48, [24.5, 43.5, 13.5], [26.5, 42, 16.5], [20.5, 18])], {
  face: [[0, "focus"], [.4, "grit"]],
  suits: value => speedPreference(value, 1.1, 1, .8),
  steps: [createScriptedStep("L", .02, .15, 23, 3, 14, 4), createScriptedStep("R", .18, .32, -22, 2, -14, 4), leadTrickStep(exitSign, .37, .51, 21, 9, 12, 5), trailTrickStep(exitSign, .51, .66, -10, -2, -6, 5)]
});
const sewDouble = side => buildTrick("double:sew", side, [keyframe(0, {
  hip: [-1, -19, 0],
  pel: [17, -4, -4],
  sp: [13, -11, -4],
  hd: [-10, 0, 0],
  L: [42, 28, -18, 52],
  R: [40, 22, 0, 26],
  lc: [0, 4],
  rc: [0, 6]
}), keyframe(.047, {
  R: [9, 37, 27, 83]
}), keyframe(.12, {
  hip: [3, -26, 2],
  pel: [16, 6, 7]
}, "hit"), keyframe(.135, {
  sp: [14, 22, 8],
  hd: [-12, 0, 0],
  lc: [-3, -2],
  rc: [2, 10],
  L: [15, -4, -39, 64]
}, "hit"), keyframe(.147, {
  L: [33, -4, -56, 50]
}), keyframe(.241, {
  L: [42, 20, -52, 82]
}), keyframe(.3, {
  hip: [-3, -26, 2],
  pel: [16, -7, -7]
}, "hit"), keyframe(.315, {
  sp: [14, -22, -8],
  hd: [-12, 0, 0],
  lc: [2, 10],
  rc: [-3, -2]
}, "hit"), keyframe(.337, {
  R: [40, -3, -14, 65]
}), keyframe(.45, {
  hip: [6 * side, -16, 5],
  pel: [19, 12 * side, 16 * side],
  L: [58, 32, -30, 60],
  lc: [3, 9],
  rc: [0, 0]
}, "whip"), keyframe(.475, {
  sp: [12, 6 * side, 11 * side],
  hd: [-7, 6 * side, 0]
}, "whip"), keyframe(.602, {
  R: [10, 40, 0, 76]
}), keyframe(.66, {
  hip: [0, -11, 1],
  pel: [18, 0, 0],
  sp: [13, 0, 0],
  hd: [0, 0, 0],
  L: [46, 32, -24, 72],
  lc: [0, 2]
})], [ballKey(0, "R", [-19, 39.5, 21], {
  n: [-.5, .95, -.2]
}), ballKey(.032, "R", [-20, 28.5, 18], {
  n: [-.8, .65, -.2]
}), ballArcKey(.047, [-18, 33, 49]), ballBounceKey(.09, -13.5, 49.5), ballKey(.147, "L", [9, 28, 33], {
  m: [.8, .6, -.2]
}), ballKey(.19, "L", [13.5, 38, 34], {
  m: [.65, .85, -.2]
}), ballKey(.225, "L", [10.5, 33.5, 34.5], {
  m: [.8, .65, -.2]
}), ballArcKey(.241, [6.5, 28, 34.5]), ballBounceKey(.28, 0, 38), ballKey(.337, "R", [-11.5, 27.5, 32], {
  n: [-.8, .6, -.2]
}), ballKey(.42, "R", [-27, 38, 25], {
  n: [-.6, .85, -.1]
}), ballKey(.48, "R", [-24, 39.5, 18], {
  n: [-.35, 1, -.2]
}), ...dribbleExit("R", .48, [25, 40, 17], [24.5, 41, 20.5], [20, 20])], {
  face: "grit",
  beats: [.13, .31],
  steps: [createScriptedStep("L", 0, .1, 15, 5, 14, 4), createScriptedStep("R", .08, .18, -15, 3, -14, 4), createScriptedStep("L", .17, .27, 16, 6, 14, 4), createScriptedStep("R", .25, .35, -15, 4, -14, 4), leadTrickStep(side, .35, .49, 21, 12, 10, 5), trailTrickStep(side, .49, .64, -10, 0, -6, 5)],
  suits: (first, second) => trickPreference(second, "sew") * (.2 + expertHandle(second)) * speedPreference(first, 1, 1, .7) * (.6 + first.oppNear) * (1 - second.style.heavy * .5)
});
const loopDouble = side => buildTrick("double:loop", side, [keyframe(0, {
  hip: [-5, -12, -1],
  pel: [15, -8, -13],
  sp: [10, -13, -10],
  hd: [-4, -8, 0],
  L: [30, 44, -14, 50]
}), keyframe(.046, {
  R: [0, 61, -11, 68]
}), keyframe(.1, {
  L: [28, 24, -20, 66]
}), keyframe(.14, {
  hip: [7, -17, -2],
  pel: [16, 18, 18],
  L: [21, 16, -26, 70]
}), keyframe(.15, {
  L: [21, 5, -31, 82],
  R: [24, 60, -4, 30],
  rf: [10, -22],
  rc: [4, 0]
}), keyframe(.165, {
  sp: [10, 19, 12],
  hd: [-7, 8, 0]
}), keyframe(.241, {
  L: [-20, 33, 4, 88]
}), keyframe(.28, {
  hip: [-1, -21, -4],
  pel: [26, -10, -2],
  R: [-2, 48, -8, 40],
  rc: [2, -4]
}), keyframe(.3, {
  sp: [19, -10, -2],
  hd: [-12, -6, 0],
  L: [16, 40, 0, 44]
}), keyframe(.352, {
  R: [-20, 37, -2, 65]
}), keyframe(.42, {
  hip: [-7, -14, 0],
  pel: [16, -16, -18],
  L: [56, 34, -34, 60],
  lc: [2, 9],
  rc: [0, 0]
}, "out"), keyframe(.445, {
  sp: [8, -18, -11],
  hd: [-3, -8, 0]
}, "out"), keyframe(.53, {
  hip: [5 * side, -11, 3],
  pel: [17, 6 * side, 12 * side]
}), keyframe(.555, {
  sp: [11, 0, 7 * side],
  hd: [0, 4 * side, 0]
}), keyframe(.602, {
  R: [-3, 34, 11, 87]
}), keyframe(.66, {
  hip: [0, -9, 0],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  L: [46, 32, -24, 72],
  lc: [0, 2]
})], [ballKey(0, "R", [-23.5, 57.5, 10.5], {
  n: [-.5, .95, -.2]
}), ballKey(.031, "R", [-18.5, 50.5, 9.5], {
  n: [-.8, .7, -.2]
}), ballArcKey(.046, [-20, 35, 33.5]), ballBounceKey(.09, -10.5, 36.5), ballKey(.15, "L", [17.5, 28.5, 25.5], {
  m: [.8, .65, -.2]
}), ballKey(.19, "L", [25.5, 34.5, 19.5], {
  m: [.75, .75, 0]
}), ballKey(.226, "L", [18, 35, 17.5], {
  m: [.85, .55, .15]
}), ballArcKey(.241, [7.5, 29.5, 12.5]), ballBounceKey(.28, -15, -4.5), ballKey(.352, "R", [-23, 26, -7], {
  n: [-.8, .5, -.4]
}), ballKey(.42, "R", [-27, 39, 4], {
  n: [-.7, .75, -.1]
}), ballKey(.48, "R", [-25.5, 43, 11], {
  n: [-.35, 1, -.1]
}), ...dribbleExit("R", .48, [24, 43.5, 13.5], [26, 42, 17.5], [20.5, 18])], {
  face: "smug",
  steps: [createScriptedStep("L", .02, .14, 21, 1, 14, 4), createScriptedStep("R", .13, .25, -11, 15, -8, 4), createScriptedStep("L", .16, .275, 13, -11, 20, 4), createScriptedStep("R", .35, .47, side > 0 ? -12 : -22, 8, -8, 5), createScriptedStep("L", .47, .62, side > 0 ? 19 : 10, 6, 8, 5)],
  suits: (first, second) => trickPreference(second, "loop") * (1 - beginnerHandle(second)) * speedPreference(first, 1.1, 1, .5) * (.5 + .6 * flairWeight(second) + .5 * comboIntensity(first))
});

export { buildDoubleCrossPose, loopDouble, sewDouble }
