// Trick tracks, dribble variants and stage poses. See issues 069.

import { afterTrick, beginnerHandle, buildTrick, expertHandle, speedPreference, trickPreference } from './compose.js'
import { keyframe } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'
import { createScriptedStep } from '../steps.js'

const inOut = side => buildTrick("inout", side, [keyframe(0, {
  hip: [2, -12, 0],
  pel: [16, 4, 7],
  sp: [11, 6, 6],
  hd: [0, 12, 0],
  L: [26, 58, -6, 38],
  lc: [2, 0]
}), keyframe(.085, {
  hip: [10, -18, 1],
  pel: [15, 16, 24],
  L: [20, 70, -2, 32],
  lc: [-2, 2]
}, "out"), keyframe(.1, {
  sp: [10, 20, 16],
  hd: [-3, 22, 0]
}, "out"), keyframe(.118, {
  R: [-1, 26, 6, 60]
}), keyframe(.21, {
  hip: [-7, -15, 3],
  pel: [18, -12, -20],
  L: [54, 38, -30, 54],
  lc: [4, 8]
}), keyframe(.225, {
  R: [-10, 58, 3, 118]
}), keyframe(.235, {
  sp: [12, -12, -14],
  hd: [-3, -10, 0]
}), keyframe(.3, {
  hip: [-5, -11, 4],
  pel: [18, -7, -11],
  L: [58, 28, -34, 72]
}), keyframe(.325, {
  sp: [11, -7, -8],
  hd: [0, -6, 0]
}), keyframe(.4, {
  hip: [-1, -9, 1],
  pel: [18, -1, -1],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  lc: [0, 4]
})], [ballKey(0, "R", [-18.5, 53, 22], {
  n: [-.4, 1, -.2]
}), ballKey(.062, "R", [-5, 41.5, 23], {
  n: [-.75, .75, -.1]
}), ballKey(.1, "R", [-6, 35, 25], {
  n: [.45, .9, -.1]
}), ballArcKey(.118, [-11.5, 29, 25]), ballBounceKey(.155, -21.5, 21), ballKey(.225, "R", [-32.5, 34.5, 16], {
  n: [-.35, 1, -.2]
}), ballKey(.31, "R", [-27, 47, 13], {
  n: [-.55, .85, 0]
}), ballKey(.4, "R", [-24, 43, 14], {
  n: [-.35, 1, -.2]
}), ballKey(.5, "R", [-21, 36, 16])], {
  face: "focus",
  steps: [createScriptedStep("L", 0, .085, 19, 9, 16, 3), createScriptedStep("R", .12, .26, -20, 14, -14, 5), createScriptedStep("L", .27, .4, 8, 6, 4, 5)],
  suits: (first, second) => speedPreference(first, 1.1, 1, .3) * (1 - .4 * beginnerHandle(second))
});
const skipInOut = side => buildTrick("inout:skip", side, [keyframe(0, {
  hip: [1, -10, 0],
  pel: [14, 4, 4],
  sp: [10, 8, 5],
  hd: [-3, 8, 0],
  L: [36, 52, -10, 56],
  lc: [3, 0]
}), keyframe(.075, {
  hip: [6, -1, 1],
  pel: [6, 12, 10],
  L: [24, 88, 6, 34],
  lf: [8, -22],
  lc: [13, 0],
  rc: [6, 0]
}, "out"), keyframe(.09, {
  sp: [3, 16, 9],
  hd: [-7, 16, 0]
}, "out"), keyframe(.119, {
  R: [11, 26, 12, 42]
}), keyframe(.17, {
  hip: [1, -22, 1],
  pel: [22, 0, 0],
  L: [40, 66, -10, 44],
  lf: [16, -14],
  lc: [-3, 4],
  rc: [-3, 4]
}, "hit"), keyframe(.185, {
  sp: [18, -2, 0],
  hd: [-15, 0, 0]
}, "hit"), keyframe(.225, {
  R: [-25, 71, -4, 81]
}), keyframe(.27, {
  hip: [-7, -13, 3],
  pel: [16, -12, -18],
  L: [56, 34, -30, 62],
  lc: [2, 6]
}, "out"), keyframe(.29, {
  sp: [11, -12, -12],
  hd: [-3, -8, 0]
}, "out"), keyframe(.4, {
  hip: [-1, -8, 1],
  pel: [17, -2, -1],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  lc: [0, 2]
})], [ballKey(0, "R", [-20, 55, 24], {
  n: [-.4, 1, -.2]
}), ballKey(.062, "R", [-4.5, 58, 29.5], {
  n: [-.75, .75, -.1]
}), ballKey(.101, "R", [-9, 51, 33], {
  n: [.45, .9, -.1]
}), ballArcKey(.119, [-17.5, 40.5, 30.5]), ballBounceKey(.155, -20.5, 27), ballKey(.225, "R", [-31.5, 30.5, 17.5], {
  n: [-.35, 1, -.2]
}), ballKey(.32, "R", [-26, 46.5, 14], {
  n: [-.5, .9, 0]
}), ballKey(.4, "R", [-24.5, 43, 15], {
  n: [-.35, 1, -.2]
}), ballKey(.5, "R", [-21, 36, 16])], {
  onTheRun: .6,
  beats: [.17],
  face: "focus",
  steps: [createScriptedStep("L", 0, .165, 17, 9, 16, 13, 56), createScriptedStep("R", .015, .17, -16, 6, -16, 13, 56), createScriptedStep("R", .19, .32, -20, 15, -10, 5), createScriptedStep("L", .31, .43, 9, 6, 4, 4)],
  suits: (first, second) => trickPreference(second, "skip") * (1 - beginnerHandle(second)) * speedPreference(first, .9, 1.4, .6) * (.3 + .9 * second.style.bounce) * (1 - first.tired * .8)
});
const pinchInOut = side => buildTrick("inout:pinch", side, [keyframe(0, {
  hip: [0, -19, 1],
  pel: [16, -4, 0],
  sp: [12, -10, -2],
  hd: [-10, 2, 0],
  L: [52, 24, -36, 72],
  R: [44, 24, 0, 22],
  lc: [2, 8]
}), keyframe(.07, {
  hip: [2.5, -24, 2],
  pel: [15, 6, 6]
}, "hit"), keyframe(.085, {
  sp: [13, 26, 11],
  hd: [-11, -2, 0],
  L: [44, 30, -30, 74],
  lc: [-4, 2],
  rc: [0, 13]
}, "hit"), keyframe(.119, {
  R: [5, 26, 21, 33]
}), keyframe(.19, {
  hip: [-3.5, -23, 2],
  pel: [15, -8, -7]
}, "hit"), keyframe(.205, {
  sp: [13, -26, -10],
  hd: [-11, 4, 0],
  L: [66, 14, -46, 72],
  lc: [8, 13],
  rc: [0, -4],
  R: [20, 23, 12, 67]
}, "hit"), keyframe(.3, {
  hip: [-3, -16, 3],
  pel: [16, -6, -5],
  L: [58, 24, -38, 78]
}), keyframe(.32, {
  sp: [12, -10, -5],
  hd: [-7, 0, 0]
}), keyframe(.4, {
  hip: [0, -12, 1],
  pel: [18, 0, 0],
  sp: [13, 0, 0],
  hd: [0, 0, 0],
  lc: [0, 4],
  rc: [0, 0]
})], [ballKey(0, "R", [-18.5, 44.5, 25], {
  n: [-.4, 1, -.2]
}), ballKey(.06, "R", [-10.5, 33, 30.5], {
  n: [-.75, .75, -.1]
}), ballKey(.1, "R", [-9.5, 25.5, 31], {
  n: [.45, .9, -.1]
}), ballArcKey(.119, [-12.5, 20.5, 29.5]), ballBounceKey(.155, -19.5, 24), ballKey(.215, "R", [-28, 23.5, 18], {
  n: [-.35, 1, -.2]
}), ballKey(.32, "R", [-24.5, 37.5, 16], {
  n: [-.45, .95, 0]
}), ballKey(.4, "R", [-21.5, 39, 13.5], {
  n: [-.35, 1, -.2]
}), ballKey(.5, "R", [-21, 30, 17])], {
  face: "grit",
  steps: [createScriptedStep("L", 0, .08, 18, 11, 20, 3), createScriptedStep("R", .09, .2, -19, 10, -22, 3), createScriptedStep("L", .26, .38, 9, 7, 4, 4)],
  suits: (first, second) => trickPreference(second, "pinch") * (.3 + .8 * expertHandle(second)) * speedPreference(first, 1.1, .8, .3) * (.4 + 1.3 * first.oppNear) * afterTrick(first, "cross", 1.6, 1)
});
const strideInOut = side => buildTrick("inout:stride", side, [keyframe(0, {
  hip: [1, -8, 0],
  pel: [19, 2, 4],
  sp: [13, 4, 4],
  hd: [-2, 8, 3],
  L: [18, 44, -6, 60]
}), keyframe(.085, {
  hip: [5, -11, 1],
  pel: [22, 10, 12],
  sp: [16, 16, 11],
  hd: [-4, 14, 8],
  L: [-16, 46, 0, 60],
  lc: [2, -6],
  rc: [0, 10]
}, "out"), keyframe(.119, {
  R: [32, 32, 0, 83]
}), keyframe(.21, {
  hip: [-5, -9, 2],
  pel: [22, -10, -13],
  sp: [15, -16, -11],
  hd: [-4, -10, -8],
  L: [52, 30, -20, 60],
  lc: [3, 10],
  rc: [0, -4]
}, "out"), keyframe(.23, {
  R: [52, -4, -3, 85]
}), keyframe(.31, {
  hip: [-4, -7, 1],
  pel: [20, -6, -8],
  sp: [13, -8, -6],
  hd: [-2, -4, -4],
  L: [30, 32, -14, 72]
}), keyframe(.4, {
  hip: [-.5, -6, 1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  L: [14, 30, -10, 70],
  lc: [0, 0],
  rc: [0, 0]
})], [ballKey(0, "R", [-18, 43, 31], {
  n: [-.4, .95, -.3]
}), ballKey(.062, "R", [-2, 40, 40], {
  n: [-.8, .6, -.3]
}), ballKey(.102, "R", [-5, 33, 42], {
  n: [.45, .85, -.35]
}), ballArcKey(.119, [-10, 27, 42]), ballBounceKey(.155, -20, 42), ballKey(.23, "R", [-25, 40, 36], {
  n: [-.3, .95, .2]
}), ballKey(.315, "R", [-25, 50, 29], {
  n: [-.5, .9, .1]
}), ballKey(.4, "R", [-21, 44, 26], {
  n: [-.3, 1, -.3]
}), ballKey(.5, "R", [-19, 37, 29])], {
  onTheRun: .9,
  face: "focus",
  suits: (first, second) => speedPreference(first, 0, .8, 2.8) * (1 - .5 * beginnerHandle(second))
});

export { inOut, pinchInOut, skipInOut, strideInOut }
