// Trick tracks, dribble variants and stage poses. See issues 069.

import { afterTrick, beginnerHandle, buildTrick, comboIntensity, dribbleExit, flairWeight, leadTrickStep, speedPreference, trailTrickStep, trickPreference } from './compose.js'
import { keyframe } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'

const behindBack = side => buildTrick("back", side, [keyframe(0, {
  hip: [-5 * side, -9, 3],
  pel: [9, 6 * side, -11 * side],
  sp: [3, -28, -9 * side],
  hd: [-2, 12 * side, 0],
  L: [66, 44, -34, 56],
  R: [-14, 28, -10, 40]
}), keyframe(.077, {
  R: [-29, 35, -10, 40]
}), keyframe(.1, {
  hip: [1 * side, -12, 6],
  pel: [1, 10 * side, 3 * side],
  L: [40, 60, -6, 38],
  R: [-44, 8, -50, 58],
  lc: [4, 6],
  rc: [2, -14]
}), keyframe(.12, {
  sp: [-4, -36, 4 * side],
  hd: [-3, 16 * side, 0]
}), keyframe(.21, {
  hip: [9 * side, -16, 2],
  pel: [12, 16 * side, 20 * side],
  R: [-28, 36, -10, 42],
  rf: [30, 0],
  rc: [0, -4],
  lc: [0, 0],
  L: [-53, 24, 21, 90]
}, "out"), keyframe(.24, {
  sp: [7, 22, 14 * side],
  hd: [-3, 10 * side, -3 * side]
}, "out"), keyframe(.34, {
  hip: [5 * side, -10, 2],
  pel: [16, 8 * side, 10 * side],
  R: [34, 28, -26, 70],
  rc: [0, 0],
  L: [-15, 33, 1, 99]
}), keyframe(.36, {
  sp: [10, 9, 7 * side],
  hd: [0, 4 * side, 0]
}), keyframe(.48, {
  hip: [0, -8, -1],
  pel: [16, 0, 0],
  sp: [11, 0, 0],
  hd: [0, 0, 0]
})], [ballKey(0, "R", [-24, 50, 4], {
  n: [-.9, .5, .15]
}), ballKey(.05, "R", [-22, 44, -6], {
  n: [-.7, .4, -.6]
}), ballArcKey(.077, [-13, 38, -18]), ballBounceKey(.126, 3, -24), ballKey(.21, "L", [21, 40, -10], {
  m: [.8, .45, -.45]
}), ...dribbleExit("L", .21, [25, 47, 3], [26, 44, 12], [25, 18], [.7, .7, -.35])], {
  face: "smug",
  steps: [leadTrickStep(side, .03, .19, 26, 8, 14, 5), trailTrickStep(side, .152, .342, -10, -3, -6, 5)],
  suits: (first, second) => speedPreference(first, 1.1, 1, .4) * (1 - .5 * beginnerHandle(second))
});
const slingBack = side => buildTrick("back:sling", side, [keyframe(0, {
  hip: [-5 * side, -8, 0],
  pel: [12, -10 * side, -10 * side],
  sp: [6, -30, -10 * side],
  hd: [-2, 14 * side, -6 * side],
  L: [72, 36, -16, 34],
  R: [-18, 48, -6, 16],
  rc: [3, -8],
  lc: [2, 8],
  lf: [8, -20]
}), keyframe(.09, {
  hip: [2 * side, -12, 3],
  pel: [10, 6 * side, 4 * side],
  sp: [6, -38, 4 * side],
  hd: [-1, 18 * side, 2 * side],
  L: [62, 54, -8, 26],
  R: [-15, 48, -41, 34],
  rc: [0, -16]
}), keyframe(.21, {
  hip: [10.5 * side, -17, 1],
  pel: [20, 16 * side, 21 * side],
  sp: [9, 28, 16 * side],
  hd: [-4, 6 * side, 12 * side],
  R: [-40, 46, 4, 16],
  rw: [34, -24, 0],
  rf: [8, -22],
  rc: [4, -10],
  lc: [0, 4],
  L: [-66, 21, 22, 92]
}, "out"), keyframe(.32, {
  hip: [9 * side, -13, 1],
  pel: [20, 13 * side, 16 * side],
  sp: [9, 18, 13 * side],
  hd: [-3, 2 * side, 9 * side]
}), keyframe(.338, {
  L: [-12, 20, 33, 108]
}), keyframe(.48, {
  hip: [1 * side, -8, 0],
  pel: [17, 2 * side, 2 * side],
  sp: [11, 2, 1 * side],
  hd: [0, 0, 0],
  R: [34, 30, -22, 64],
  rf: [16, -10],
  rc: [0, 0],
  lc: [0, 0]
})], [ballKey(0, "R", [-28, 45, 4], {
  n: [-.8, .55, .15]
}), ballKey(.05, "R", [-26, 43, -5], {
  n: [-.65, .45, -.6]
}), ballArcKey(.08, [-14, 38, -21]), ballBounceKey(.126, 4, -27), ballKey(.21, "L", [20, 44, -14], {
  m: [.7, .5, -.5]
}), ballKey(.275, "L", [30, 48, -1], {
  m: [.8, .6, -.1]
}), ballKey(.322, "L", [29, 47, 10], {
  m: [.35, 1, -.1]
}), ballArcKey(.338, [28.5, 43, 12.5]), ballBounceKey(.427, 29, 17), ballKey(.55, "L", [21, 38, 16], {
  m: [.2, 1, -.1]
})], {
  face: "smug",
  steps: [leadTrickStep(side, 0, .19, 32, 7, 20, 6), trailTrickStep(side, .26, .43, -11, -4, -8, 5)],
  suits: (first, second) => trickPreference(second, "sling") * (1 - beginnerHandle(second)) * speedPreference(first, .9, 1.1, .4) * (.3 + .8 * flairWeight(second) + comboIntensity(first)) * (1 - .4 * first.oppNear)
});
const tuckBack = side => buildTrick("back:tuck", side, [keyframe(0, {
  hip: [-2 * side, -4, 1],
  pel: [1, 4 * side, -4 * side],
  sp: [-5, -20, -3 * side],
  hd: [-6, 6 * side, 3],
  L: [14, 26, 0, 36],
  R: [-18, 18, -30, 62],
  lc: [2, -6]
}), keyframe(.08, {
  R: [-35, 29, -22, 40]
}), keyframe(.1, {
  hip: [1 * side, -2.5, 4],
  pel: [-6, 8 * side, 2 * side],
  R: [-46, 4, -60, 82],
  rc: [8, -16],
  L: [-4, 28, 6, 34],
  lc: [8, -12]
}), keyframe(.125, {
  sp: [-11, -24, 2 * side],
  hd: [-9, 14 * side, 5 * side]
}), keyframe(.21, {
  hip: [4 * side, -5, 2],
  pel: [1, 11 * side, 9 * side],
  R: [-10, 20, -8, 44],
  rf: [30, 0],
  rc: [3, -10],
  L: [-63, 21, 19, 92]
}, "out"), keyframe(.25, {
  sp: [-6, 14, 9 * side],
  hd: [-9, 6 * side, 6 * side]
}, "out"), keyframe(.332, {
  L: [-1, 8, 17, 55]
}), keyframe(.35, {
  hip: [3 * side, -5, 1],
  pel: [6, 5 * side, 5 * side],
  R: [16, 20, -10, 50],
  lc: [0, 0],
  rc: [0, 0]
}), keyframe(.37, {
  sp: [0, 6, 3 * side],
  hd: [-5, 0, 3 * side]
}), keyframe(.48, {
  hip: [0, -6, 0],
  pel: [11, 0, 0],
  sp: [7, 0, 0],
  hd: [0, 0, 0]
})], [ballKey(0, "R", [-20, 50, 3], {
  n: [-.85, .5, .1]
}), ballKey(.052, "R", [-19, 46, -7], {
  n: [-.6, .4, -.7]
}), ballArcKey(.08, [-9, 41, -18]), ballBounceKey(.126, 3, -21), ballKey(.21, "L", [17, 46, -12], {
  m: [.8, .5, -.4]
}), ...dribbleExit("L", .21, [21, 50, 0], [22, 48, 10], [21, 17], [.7, .7, -.3])], {
  face: "smug",
  steps: [leadTrickStep(side, .02, .19, 20, 10, 10, 4), trailTrickStep(side, .152, .332, -9, 5, -6, 4)],
  suits: (first, second) => trickPreference(second, "tuck") * (1 - beginnerHandle(second)) * speedPreference(first, 1, 1, .4) * (.4 + .7 * flairWeight(second) + (second.style.idle === "proud" || second.style.idle === "cool" ? .6 : 0)) * (1 - .5 * first.oppNear)
});
const dipBack = side => buildTrick("back:dip", side, [keyframe(0, {
  hip: [-6 * side, -17, 2],
  pel: [18, 10 * side, -14 * side],
  sp: [13, -32, -10 * side],
  hd: [-8, 6 * side, 0],
  L: [40, 54, -16, 40],
  R: [-26, 28, -20, 34],
  lc: [4, 4],
  rc: [0, -12]
}), keyframe(.074, {
  R: [-38, 55, -15, 51]
}), keyframe(.1, {
  hip: [2 * side, -23, 5],
  pel: [16, 14 * side, 4 * side],
  R: [-50, 6, -50, 44],
  L: [16, 70, -4, 34]
}), keyframe(.12, {
  sp: [12, -34, 4 * side],
  hd: [-11, 12 * side, 0]
}), keyframe(.21, {
  hip: [10 * side, -19, 1],
  pel: [17, 18 * side, 24 * side],
  R: [-26, 42, -6, 36],
  rf: [24, -6],
  rc: [2, -4],
  lc: [0, 0],
  L: [-113, 56, -4, 104]
}, "out"), keyframe(.24, {
  sp: [8, 26, 17 * side],
  hd: [-6, 12 * side, -4 * side]
}, "out"), keyframe(.34, {
  hip: [6 * side, -13, 2],
  pel: [18, 10 * side, 12 * side],
  R: [40, 26, -28, 72],
  L: [21, 75, -40, 110]
}), keyframe(.36, {
  sp: [11, 11, 8 * side],
  hd: [0, 6 * side, 0]
}), keyframe(.48, {
  hip: [1 * side, -10, -1],
  pel: [17, 2 * side, 2 * side],
  sp: [12, 2, 0],
  hd: [0, 0, 0],
  rc: [0, 0]
})], [ballKey(0, "R", [-24, 42, 0], {
  n: [-.8, .5, -.35]
}), ballKey(.047, "R", [-24, 34, -8], {
  n: [-.6, .45, -.65]
}), ballArcKey(.074, [-15, 28, -19]), ballBounceKey(.126, 4, -26), ballKey(.21, "L", [22, 36, -12], {
  m: [.8, .5, -.3]
}), ...dribbleExit("L", .21, [27, 42, 4], [28, 41, 14], [30, 20], [.7, .7, -.2])], {
  face: "focus",
  steps: [leadTrickStep(side, .01, .18, 28, 9, 16, 4), trailTrickStep(side, .152, .342, -11, -3, -8, 4)],
  suits: (first, second) => (1 - beginnerHandle(second)) * afterTrick(first, "legs", 3, 0) * speedPreference(first, 1, 1, .3)
});
const strideBack = side => buildTrick("back:stride", side, [keyframe(0, {
  hip: [-3 * side, -6, 2],
  pel: [14, 4 * side, -7 * side],
  sp: [6, -24, -6 * side],
  hd: [-3, 8 * side, 0],
  L: [56, 34, -24, 60],
  R: [-20, 26, -14, 50]
}), keyframe(.077, {
  R: [-21, 39, -15, 39]
}), keyframe(.1, {
  hip: [1 * side, -7, 4],
  pel: [12, 8 * side, 2 * side],
  sp: [6, -34, 2 * side],
  hd: [-4, 10 * side, 0],
  R: [-48, 6, -50, 62],
  rc: [3, -14],
  L: [40, 44, -10, 50]
}), keyframe(.21, {
  hip: [5 * side, -10, 2],
  pel: [20, 12 * side, 14 * side],
  sp: [15, 20, 10 * side],
  hd: [-6, 8 * side, 6 * side],
  R: [-20, 28, -6, 70],
  rf: [38, 4],
  rc: [0, -6],
  L: [-50, 32, 18, 91],
  lc: [0, 8]
}, "out"), keyframe(.34, {
  hip: [3 * side, -7, 1],
  pel: [19, 6 * side, 7 * side],
  sp: [13, 6, 4 * side],
  hd: [-2, 2 * side, 2 * side],
  R: [20, 22, -14, 80],
  L: [30, 24, -17, 42]
}), keyframe(.48, {
  hip: [0, -6, 1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  rc: [0, 0],
  lc: [0, 0]
})], [ballKey(0, "R", [-20, 50, 0], {
  n: [-.75, .7, 0]
}), ballKey(.05, "R", [-20, 46, -9], {
  n: [-.65, .35, -.65]
}), ballArcKey(.077, [-12, 41, -18]), ballBounceKey(.126, 4, -22), ballKey(.21, "L", [20, 44, -10], {
  m: [.65, .4, -.65]
}), ballKey(.27, "L", [24, 50, 8], {
  m: [.4, .7, -.6]
}), ballKey(.32, "L", [21, 45, 22], {
  m: [.25, 1, -.4]
}), ballArcKey(.335, [20.5, 41, 25]), ballBounceKey(.427, 19, 34), ballKey(.55, "L", [18, 44, 36], {
  m: [.15, 1, .1]
})], {
  onTheRun: .8,
  face: "smug",
  suits: (first, second) => speedPreference(first, 0, .8, 2.6) * (1 - .6 * beginnerHandle(second))
});

export { behindBack, dipBack, slingBack, strideBack, tuckBack }
