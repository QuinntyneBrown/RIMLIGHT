// Trick tracks, dribble variants and stage poses. See issues 069.

import { beginnerHandle, buildTrick, comboIntensity, dribbleExit, flairWeight, trickPreference } from './compose.js'
import { keyframe } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'
import { createScriptedStep } from '../steps.js'
import { coastHesitation, gatherHesitation, hesitation, rockingHesitation, stutterHesitation } from './hesitation.js'
import { inOut, pinchInOut, skipInOut, strideInOut } from './in-out.js'

const stepBack = buildTrick("stepback", 1, [keyframe(0, {
  hip: [1, -12, 5],
  pel: [24, -14, 3],
  sp: [16, -12, 2],
  hd: [-3, 8, 0],
  L: [64, 26, -40, 74],
  lf: [44, 6],
  lc: [3, 10]
}), keyframe(.07, {
  hip: [1, -16, 8],
  pel: [29, -20, 5],
  L: [66, 28, -42, 68],
  lc: [5, 14]
}, "hit"), keyframe(.085, {
  sp: [21, -18, 4],
  hd: [-10, 12, 0]
}, "hit"), keyframe(.122, {
  R: [-16, 29, 9, 84]
}), keyframe(.23, {
  hip: [0, -3, -6],
  pel: [-3, 2, -3],
  L: [76, 28, -14, 18],
  lw: [-40, -36, 0],
  lf: [6, -26],
  lc: [9, 9],
  R: [-4, 26, 24, 44]
}, "out"), keyframe(.25, {
  sp: [-6, 8, 0],
  hd: [-2, 0, 0]
}, "out"), keyframe(.33, {
  hip: [0, -17, -6],
  pel: [17, -4, 0],
  L: [46, 48, -8, 34],
  lw: [0, -20, 0],
  lc: [0, 2]
}, "hit"), keyframe(.35, {
  sp: [10, 0, 0],
  hd: [-7, 2, 0]
}, "hit"), keyframe(.43, {
  hip: [0, -9, -3],
  pel: [12, -5, 0],
  L: [34, 36, -10, 54],
  lw: [16, -12, 0]
}), keyframe(.45, {
  sp: [6, -2, 0]
}), keyframe(.5, {
  hip: [0, -7, -1],
  hd: [0, 0, 0]
})], [ballKey(0, "R", [-21.5, 41.5, 15], {
  n: [-.4, 1, -.1]
}), ballKey(.095, "R", [-27, 41, 11], {
  n: [-.4, 1, -.2]
}), ballArcKey(.122, [-25.5, 35, 10.5]), ballBounceKey(.17, -24, 12), ballKey(.24, "R", [-25, 38.5, 9], {
  n: [-.3, .95, .2]
}), ballKey(.37, "R", [-20, 46, 11], {
  n: [-.45, .9, 0]
}), ...dribbleExit("R", .37, [21, 47, 12], [22, 41, 14], [20.5, 16])], {
  planted: true,
  face: [[0, "grit"], [.24, "smug"]],
  suits: value => .8 + .8 * value.oppNear,
  steps: [createScriptedStep("L", 0, .065, 8, 18, 4, 3), createScriptedStep("R", 0, .06, -10, -8, -14, 2), createScriptedStep("R", .1, .28, -13, -8, -10, 8, 20), createScriptedStep("L", .115, .31, 11, 3, 6, 9, 20)]
});
const springStepBack = buildTrick("stepback:spring", 1, [keyframe(0, {
  hip: [0, -15, 3],
  pel: [28, -8, 0],
  sp: [20, -8, 0],
  hd: [-8, 4, 0],
  L: [40, 40, -16, 62],
  lc: [0, 6]
}), keyframe(.07, {
  hip: [0, -19, 3],
  pel: [32, -6, 0],
  sp: [22, -5, 0],
  hd: [-11, 2, 0]
}, "hit"), keyframe(.118, {
  R: [-6, 27, 17, 60]
}), keyframe(.2, {
  hip: [0, 1, -5],
  pel: [-6, -14, 0],
  sp: [-9, -12, 0],
  hd: [2, 14, 0],
  L: [44, 78, 10, 24],
  lw: [30, -20, 0],
  lf: [4, -28],
  lc: [12, 0],
  rc: [8, -6]
}, "out"), keyframe(.24, {
  R: [8, 26, 5, 35]
}), keyframe(.315, {
  hip: [0, -20, -4],
  pel: [24, -10, 0],
  sp: [15, -8, 0],
  hd: [-12, 8, 0],
  L: [52, 58, -4, 38],
  lc: [-2, 4],
  rc: [-2, 0]
}, "hit"), keyframe(.42, {
  hip: [0, -11, -2],
  pel: [16, -8, 0],
  sp: [9, -6, 0],
  hd: [-4, 4, 0],
  L: [44, 38, -14, 58],
  lc: [0, 2]
}, "out"), keyframe(.5, {
  hip: [0, -9, -1],
  pel: [15, -6, 0],
  hd: [0, 0, 0]
})], [ballKey(0, "R", [-20, 34, 14], {
  n: [-.4, 1, -.1]
}), ballKey(.09, "R", [-23, 38, 8], {
  n: [-.45, .95, 0]
}), ballArcKey(.118, [-25.5, 32, 6]), ballBounceKey(.17, -26, 2), ballKey(.24, "R", [-27, 39, 0], {
  n: [-.35, .95, .2]
}), ballKey(.345, "R", [-27, 40, 0], {
  n: [-.55, .85, .1]
}), ballKey(.37, "R", [-26.5, 42, 2], {
  n: [-.5, .9, 0]
}), ...dribbleExit("R", .37, [25, 44, 6], [23.5, 38, 11], [21, 15])], {
  planted: true,
  beats: [.315],
  face: [[0, "focus"], [.3, "smug"]],
  steps: [createScriptedStep("L", .075, .31, 14, 4, 6, 13, 24), createScriptedStep("R", .085, .315, -15, -5, -16, 13, 24)],
  suits: (first, second) => trickPreference(second, "spring") * (1.1 - beginnerHandle(second) * .6) * (.5 + .6 * second.style.bounce) * (1 - second.style.heavy * .5)
});
const dragStepBack = buildTrick("stepback:drag", 1, [keyframe(0, {
  hip: [2, -10, 4],
  pel: [18, -16, 4],
  sp: [12, -14, 4],
  hd: [-2, 10, 0],
  L: [50, 32, -30, 62],
  lc: [2, 8]
}), keyframe(.08, {
  hip: [1, -12, 2],
  pel: [12, -20, 1],
  R: [15, 16, 24, 77]
}), keyframe(.1, {
  sp: [5, -12, 2]
}), keyframe(.22, {
  hip: [-5, -14, -12],
  pel: [-13, -32, -10],
  L: [40, 62, 6, 12],
  lw: [34, -18, 0],
  lf: [6, -26],
  lc: [6, 2],
  rc: [6, -10]
}, "out"), keyframe(.245, {
  sp: [-16, -14, -9],
  hd: [10, 30, 2],
  R: [44, 10, -4, 51]
}, "out"), keyframe(.34, {
  hip: [-5, -15, -9],
  pel: [-5, -32, -10],
  L: [44, 54, 2, 18]
}), keyframe(.36, {
  sp: [-11, -14, -7],
  hd: [4, 28, 2]
}), keyframe(.43, {
  hip: [-1, -9, -3],
  pel: [6, -16, -3],
  L: [36, 34, -10, 48]
}), keyframe(.45, {
  sp: [0, -6, -2],
  hd: [0, 14, 0]
}), keyframe(.5, {
  hip: [0, -7, -1],
  pel: [10, -10, 0],
  hd: [0, 6, 0]
})], [ballKey(0, "R", [-21, 41, 14], {
  n: [-.4, 1, -.1]
}), ballKey(.09, "R", [-25, 42, 11], {
  n: [-.45, .95, 0]
}), ballArcKey(.118, [-26.5, 37.5, 10]), ballBounceKey(.17, -30, 8), ballKey(.245, "R", [-32, 43, 5], {
  n: [-.35, .95, .1]
}), ballKey(.34, "R", [-31, 55, 1], {
  n: [-.65, .8, .15]
}), ballKey(.39, "R", [-29, 54, 4], {
  n: [-.6, .85, .1]
}), ...dribbleExit("R", .37, [26, 49, 8], [24, 42, 12], [21, 15]).slice(1)], {
  planted: true,
  face: "smug",
  steps: [createScriptedStep("R", .02, .2, -13, -20, -36, 7, 20), createScriptedStep("L", .1, .37, 6, 17, -6, 1.5, 40)],
  suits: (first, second) => trickPreference(second, "drag") * (1 - beginnerHandle(second)) * (.3 + .9 * flairWeight(second) + .7 * comboIntensity(first)) * (first.oppNear > .5 ? .8 : 1.1)
});
const waveStepBack = buildTrick("stepback:wave", 1, [keyframe(0, {
  hip: [0, -8, 3],
  pel: [14, -10, 2],
  sp: [8, -10, 2],
  hd: [-4, 6, 2],
  L: [54, 26, -26, 64],
  lc: [2, 6]
}), keyframe(.12, {
  hip: [-2, -7, -1],
  pel: [4, -14, -4],
  sp: [0, -10, 0],
  hd: [-8, 12, 5],
  L: [78, 20, -20, 60],
  lw: [-20, -30, 0],
  lf: [8, -20],
  lc: [8, 6],
  R: [6, 14, 11, 56]
}), keyframe(.22, {
  hip: [2, -6, -3],
  pel: [0, -10, 4],
  sp: [-4, -8, 3],
  hd: [-10, 10, 7],
  L: [84, 26, -10, 24],
  lw: [-30, 34, 0],
  lc: [8, 8]
}, "out"), keyframe(.24, {
  R: [6, 26, 2, 56]
}), keyframe(.31, {
  hip: [-2, -7, -3],
  pel: [1, -14, -4],
  sp: [-4, -10, 0],
  hd: [-10, 14, 8],
  L: [84, 20, -14, 44],
  lw: [-30, -34, 0]
}), keyframe(.4, {
  hip: [0, -6, -2],
  pel: [3, -10, 0],
  sp: [-1, -6, 0],
  hd: [-7, 10, 4],
  L: [76, 30, -10, 26],
  lw: [-24, 28, 0]
}), keyframe(.5, {
  hip: [0, -6, -1],
  pel: [8, -6, 0],
  sp: [4, -2, 0],
  hd: [-2, 4, 0],
  L: [48, 32, -14, 50],
  lw: [6, 0, 0],
  lc: [2, 2]
})], [ballKey(0, "R", [-22, 51.5, 14.5], {
  n: [-.4, 1, -.1]
}), ballKey(.09, "R", [-21.5, 43, 13.5], {
  n: [-.35, 1, -.2]
}), ballArcKey(.118, [-21.5, 36.5, 13.5]), ballBounceKey(.17, -22.5, 14), ballKey(.24, "R", [-21.5, 41, 12], {
  n: [-.3, 1, 0]
}), ballKey(.35, "R", [-22, 54, 10], {
  n: [-.45, .95, 0]
}), ballKey(.4, "R", [-22, 53, 11], {
  n: [-.4, 1, 0]
}), ...dribbleExit("R", .37, [22, 50, 12], [21.5, 43, 14], [20.5, 16]).slice(1)], {
  planted: true,
  face: [[0, "smug"], [.2, "grin"]],
  steps: [createScriptedStep("R", 0, .12, -11, -10, -16, 5, 26), createScriptedStep("L", .1, .23, 9, -6, 2, 5, 26), createScriptedStep("R", .21, .34, -11, -7, -14, 5, 26), createScriptedStep("L", .32, .45, 10, 4, 2, 5, 26)],
  suits: (first, second) => trickPreference(second, "waveOff") * (.15 + .8 * flairWeight(second) + 1.3 * comboIntensity(first) + .7 * beginnerHandle(second)) * (1 - .6 * first.oppNear)
});
const hesitationTricks = [hesitation, stutterHesitation, rockingHesitation, gatherHesitation, coastHesitation];
const inOutTricks = [inOut, skipInOut, pinchInOut, strideInOut];
const stepBackTricks = [stepBack, springStepBack, dragStepBack, waveStepBack];

export { hesitationTricks, inOutTricks, stepBackTricks }
