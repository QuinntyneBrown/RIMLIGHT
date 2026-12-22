// Trick tracks, dribble variants and stage poses. See issues 069.

import { beginnerHandle, buildTrick, comboIntensity, flairWeight, speedPreference, trickPreference } from './compose.js'
import { keyframe, motionSmoothstep } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'
import { createScriptedStep } from '../steps.js'

const hesitation = buildTrick("hesi", 1, [keyframe(0, {
  hip: [1, -11, 0],
  pel: [17, -6, 2],
  sp: [12, -10, 2],
  hd: [-6, 4, 0],
  L: [36, 32, -14, 58]
}), keyframe(.09, {
  hip: [1.5, -14.5, 0],
  pel: [21, -4, 3],
  sp: [15, -4, 2],
  hd: [-8, 2, 0],
  R: [-6, 23, 14, 72]
}), keyframe(.235, {
  R: [6, 14, 0, 29]
}), keyframe(.27, {
  hip: [-1.5, -1.5, 1],
  pel: [-3, -10, -4],
  sp: [-9, -13, -4],
  hd: [-7, 11, 5],
  L: [10, 38, 6, 28],
  lw: [26, -8, 0],
  lf: [8, -24],
  lc: [11, -2],
  rc: [12, 0]
}, "out"), keyframe(.36, {
  hip: [-2, -2.2, 1.5],
  pel: [-2, -11, -4],
  sp: [-10, -15, -5],
  hd: [-8, 14, 6],
  L: [6, 40, 8, 24]
}), keyframe(.4, {
  hip: [-1.5, -3, 1.5]
})], [ballKey(0, "R", [-20.5, 51.5, 13.5], {
  n: [-.3, 1, -.2]
}), ballKey(.075, "R", [-22, 40.5, 16]), ballArcKey(.1, [-23, 32, 17]), ballBounceKey(.165, -23, 18.5), ballKey(.235, "R", [-22, 40.5, 14], {
  n: [-.2, 1, -.1]
}), ballKey(.32, "R", [-24, 57.5, 13], {
  n: [-.5, .9, .1]
}), ballKey(.38, "R", [-24, 57, 13], {
  n: [-.5, .9, .1]
}), ballKey(.5, "R", [-22, 45, 15], {
  n: [-.3, 1, -.2]
})], {
  face: [[0, "focus"], [.2, "smug"]],
  out: undefined,
  steps: [createScriptedStep("R", .01, .11, -12, -5, -14, 3), createScriptedStep("L", .09, .2, 10, 8, 4, 3)],
  suits: (first, second) => speedPreference(first, 1.1, 1, .5) * (1 - .3 * beginnerHandle(second))
});
const stutterHesitation = buildTrick("hesi:stutter", 1, [keyframe(0, {
  hip: [3, -14, 0],
  pel: [24, 5, 7],
  sp: [17, 6, 6],
  hd: [-10, -4, -3],
  L: [34, 58, -4, 62],
  R: [30, 36, 0, 40],
  lf: [6, -22],
  lc: [6, 0]
}), keyframe(.09, {
  hip: [-3, -16, .5],
  pel: [26, -6, -8],
  sp: [18, -9, -7],
  hd: [-12, 5, 4],
  L: [42, 50, -8, 68],
  lc: [0, 4]
}), keyframe(.18, {
  hip: [3, -14, 1],
  pel: [25, 6, 8],
  sp: [18, 9, 7],
  hd: [-11, -6, -4],
  L: [30, 62, -2, 58],
  lc: [7, 0]
}), keyframe(.225, {
  R: [-3, 36, 3, 58]
}), keyframe(.27, {
  hip: [-3, -16.5, 1.5],
  pel: [27, -5, -7],
  sp: [19, -8, -6],
  hd: [-12, 5, 3],
  L: [42, 52, -8, 68],
  lc: [1, 4]
}), keyframe(.35, {
  hip: [0, -13.5, 3],
  pel: [25, 0, 0],
  sp: [17, 0, 0],
  hd: [-10, 0, 0],
  L: [48, 42, -18, 66],
  lc: [2, 2]
}), keyframe(.4, {
  hip: [0, -13, 3]
})], [ballKey(0, "R", [-20.5, 49, 15.5], {
  n: [-.35, 1, -.2]
}), ballKey(.09, "R", [-30, 36.5, 17.5]), ballArcKey(.115, [-26.5, 26.5, 19.5]), ballBounceKey(.165, -21.5, 19), ballKey(.225, "R", [-26, 31, 18.5], {
  n: [-.3, 1, -.2]
}), ballKey(.35, "R", [-22.5, 38, 16], {
  n: [-.4, 1, -.1]
}), ballKey(.45, "R", [-21, 34, 17])], {
  face: "focus",
  out: undefined,
  beats: [.18],
  steps: [createScriptedStep("R", 0, .085, -15, -2, -16, 4), createScriptedStep("L", .075, .16, 13, 5, 12, 4), createScriptedStep("R", .15, .235, -14, 1, -14, 4), createScriptedStep("L", .225, .31, 14, 6, 12, 4), createScriptedStep("R", .3, .385, -13, -1, -12, 4)],
  suits: (first, second) => trickPreference(second, "stutter") * (1 - beginnerHandle(second)) * speedPreference(first, 1, 1.3, .4) * (.4 + .9 * second.style.bounce) * (1 - first.tired * .8) * (1 - second.style.heavy * .5)
});
const rockingHesitation = buildTrick("hesi:rock", 1, [keyframe(0, {
  hip: [0, -9, 3],
  pel: [16, -10, 0],
  sp: [11, -10, 0],
  hd: [-3, 6, 0],
  L: [40, 34, -16, 56]
}), keyframe(.105, {
  R: [8, 23, -18, 53]
}), keyframe(.12, {
  hip: [-3, -10, -5],
  pel: [2, -20, -7],
  L: [48, 26, -20, 40]
}), keyframe(.14, {
  sp: [-2, -10, -4],
  hd: [-5, 18, 0]
}), keyframe(.235, {
  R: [15, 20, -13, 47]
}), keyframe(.26, {
  hip: [-6, -9, -12],
  pel: [-15, -28, -11],
  L: [62, 22, -18, 18],
  lw: [-60, -20, 0],
  lf: [10, -20],
  lc: [4, 8],
  rc: [6, -10],
  la: [-26, 0]
}, "out"), keyframe(.285, {
  sp: [-12, -12, -7],
  hd: [-2, 30, 4]
}, "out"), keyframe(.35, {
  hip: [-5.5, -9.5, -10.5],
  pel: [-12, -27, -10],
  sp: [-10, -13, -6],
  L: [58, 24, -18, 26]
}), keyframe(.4, {
  hip: [-3, -9, -4],
  la: [0, 0]
})], [ballKey(0, "R", [-21, 53, 16.5], {
  n: [-.3, 1, -.2]
}), ballKey(.08, "R", [-25.5, 48.5, 13]), ballArcKey(.105, [-23.5, 37.5, 9.5]), ballBounceKey(.165, -27.5, 12.5), ballKey(.235, "R", [-27, 38, 2], {
  n: [-.4, .95, .2]
}), ballKey(.33, "R", [-28, 52.5, -5], {
  n: [-.7, .75, .2]
}), ballKey(.39, "R", [-27, 51, -3], {
  n: [-.6, .8, .1]
}), ballKey(.5, "R", [-23, 42, 9], {
  n: [-.3, 1, -.2]
})], {
  face: "smug",
  out: undefined,
  steps: [createScriptedStep("R", 0, .115, -11, -19, -34, 5), createScriptedStep("L", .1, .21, 7, 12, -8, 3)],
  suits: (first, second) => trickPreference(second, "rock") * (1 - beginnerHandle(second)) * speedPreference(first, 1.2, .7, 0) * (.3 + .8 * flairWeight(second) + .9 * comboIntensity(first))
});
const gatherHesitation = buildTrick("hesi:gather", 1, [keyframe(0, {
  hip: [0, -13, 0],
  pel: [20, -8, 0],
  sp: [14, -8, 0],
  hd: [-6, 2, 0],
  L: [44, 24, -26, 72]
}), keyframe(.105, {
  R: [-9, 22, 12, 84]
}), keyframe(.12, {
  hip: [0, -15, 1],
  pel: [19, -6, 0],
  sp: [11, -4, 0],
  hd: [-12, 2, 0],
  L: [46, 18, -32, 74]
}), keyframe(.235, {
  R: [17, 4, 17, 36]
}), keyframe(.28, {
  hip: [0, -3, 2],
  pel: [4, -10, 0],
  sp: [-1, -8, 0],
  hd: [-20, 6, 0],
  L: [20, 4, -52, 62],
  lw: [10, -30, 0],
  lf: [18, -14],
  lc: [5, 4],
  rc: [6, 4]
}, "out"), keyframe(.35, {
  hip: [0, -3.5, 2],
  pel: [5, -10, 0],
  sp: [0, -8, 0],
  hd: [-20, 6, 0],
  L: [66, 18, -34, 84]
}), keyframe(.4, {
  hip: [0, -6, 2],
  pel: [10, -8, 0],
  hd: [-12, 4, 0]
})], [ballKey(0, "R", [-23.5, 46.5, 16.5], {
  n: [-.3, 1, -.2]
}), ballKey(.08, "R", [-21.5, 40, 19]), ballArcKey(.105, [-21, 33.5, 22]), ballBounceKey(.165, -19.5, 22.5), ballKey(.235, "R", [-14.5, 40.5, 22.5], {
  n: [-.6, .8, .1]
}), ballKey(.29, "RL", [-10, 56, 24], {
  n: [-.85, .3, -.4],
  m: [.9, .1, .35]
}), ballKey(.335, "RL", [-9.5, 60, 24], {
  n: [-.85, .35, -.4],
  m: [.9, .1, .35]
}), ballKey(.38, "R", [-12, 56, 23], {
  n: [-.7, .7, -.2]
}), ballKey(.5, "R", [-19, 42, 17], {
  n: [-.3, 1, -.2]
})], {
  face: "focus",
  out: undefined,
  steps: [createScriptedStep("R", 0, .1, -10, -2, -10, 4), createScriptedStep("L", .07, .18, 10, 6, 0, 4)],
  suits: (first, second) => trickPreference(second, "gather") * speedPreference(first, 1, 1.1, .3) * motionSmoothstep(11, 7, first.hoop) * (1.2 + .5 * beginnerHandle(second))
});
const coastHesitation = buildTrick("hesi:coast", 1, [keyframe(0, {
  hip: [.5, -8, 1],
  pel: [18, -6, 2],
  sp: [12, -9, 2],
  hd: [-4, 3, 0],
  L: [30, 32, -10, 60]
}), keyframe(.1, {
  hip: [1, -9, 1],
  pel: [16, -4, 2],
  sp: [10, -6, 1],
  hd: [-6, 4, 0]
}), keyframe(.24, {
  R: [39, 2, 3, 35]
}), keyframe(.27, {
  hip: [-1.5, 1.5, 0],
  pel: [-10, -8, -4],
  sp: [-13, -14, -4],
  hd: [-5, 16, 6],
  L: [4, 42, 8, 22],
  lw: [30, -14, 0],
  lf: [6, -26],
  lc: [12, -4],
  rc: [13, 0]
}, "out"), keyframe(.36, {
  hip: [-2, 1, .5],
  pel: [-9, -9, -4],
  sp: [-13, -17, -5],
  hd: [-6, 20, 7],
  L: [-4, 44, 10, 18]
}), keyframe(.4, {
  hip: [-1, -1, 1],
  pel: [-4, -8, -2]
})], [ballKey(0, "R", [-16.5, 55.5, 18], {
  n: [-.3, 1, -.3]
}), ballKey(.075, "R", [-16, 48, 22], {
  n: [-.25, 1, -.4]
}), ballArcKey(.1, [-17, 41.5, 27]), ballBounceKey(.165, -20, 37), ballKey(.24, "R", [-21, 51, 23.5], {
  n: [-.25, .95, .3]
}), ballKey(.33, "R", [-22, 65.5, 22.5], {
  n: [-.5, .85, .2]
}), ballKey(.385, "R", [-21, 63, 22], {
  n: [-.45, .9, .1]
}), ballKey(.5, "R", [-20, 47, 26], {
  n: [-.3, 1, -.2]
})], {
  onTheRun: .8,
  out: undefined,
  face: [[0, "focus"], [.2, "smug"]],
  suits: value => speedPreference(value, 0, .9, 3)
});

export { coastHesitation, gatherHesitation, hesitation, rockingHesitation, stutterHesitation }
