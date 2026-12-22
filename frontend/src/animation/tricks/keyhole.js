// Trick tracks, dribble variants and stage poses. See issues 069.

import { beginnerHandle, buildTrick, comboIntensity, dribbleExit, flairWeight, rotateBallKey, speedPreference, trickPreference } from './compose.js'
import { keyframe } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'
import { createScriptedStep } from '../steps.js'

const keyhole = side => buildTrick("keyhole", side, [keyframe(0, {
  hip: [-3, -13, 2],
  pel: [26, -14, -7],
  sp: [17, -17, -6],
  hd: [-8, 0, 0],
  R: [2, 40, 0, 40],
  L: [44, 42, -18, 58]
}), keyframe(.13, {
  hip: [0, -20, 6],
  pel: [34, 14, 5],
  sp: [23, 18, 7],
  hd: [-17, 0, 0],
  R: [-7, 42, -7, 62],
  L: [-10, 54, -8, 48],
  rf: [10, -20],
  rc: [0, 14]
}, "out"), keyframe(.3, {
  hip: [5 * side, -10, 5],
  pel: [23, -12, 14 * side],
  sp: [11, -22, 11 * side],
  hd: [-6, 6, 0],
  L: [128, 36, -20, 56],
  R: [8, 36, 0, 44],
  lf: [26, -4],
  lc: [9, 6],
  rc: [0, -4]
}), keyframe(.43, {
  R: [-35, 43, 11, 99]
}), keyframe(.45, {
  hip: [2 * side, -9, 5],
  pel: [25, 8, 4 * side],
  sp: [16, 12, 3 * side],
  hd: [-3, 0, 0],
  L: [44, 38, -20, 62],
  lc: [0, 2],
  rc: [0, 6]
}), keyframe(.552, {
  R: [1, 42, -8, 69]
}), keyframe(.58, {
  hip: [0, -8, 3],
  pel: [22, 0, 0],
  sp: [14, 0, 0],
  hd: [0, 0, 0],
  rc: [0, 0]
}), keyframe(.72, {})], [ballKey(0, "R", [-22.5, 47, 9], {
  n: [-.7, .75, -.3]
}), ballKey(.09, "R", [-18.5, 29, 24], {
  n: [-.6, .4, -.8]
}), ballArcKey(.13, [-15, 23.5, 35]), ballBounceKey(.23, 0, 44), ballArcKey(.33, [-6, 32.5, 45.5]), ballKey(.43, "R", [-21, 43, 33.5], {
  n: [-.3, .95, -.4]
}), ...dribbleExit("R", .43, [19.5, 48, 24], [20, 41, 24], [18.5, 30])], {
  face: [[0, "focus"], [.25, "shout"], [.5, "grin"]],
  suits: value => speedPreference(value, 1.2, 1.1, .7),
  steps: [createScriptedStep("L", 0, .12, 9, 24, 4, 4), createScriptedStep("R", .13, .29, -9, 26, -4, 7), createScriptedStep("L", .3, .45, 8, 20, 4, 7), createScriptedStep("R", .46, .6, -9, 12, -4, 6)]
});
const strollKeyhole = side => buildTrick("keyhole:stroll", side, [keyframe(0, {
  hip: [0, -9, 1],
  pel: [14, 6, 3],
  sp: [8, 12, 4],
  hd: [-3, 0, 0],
  R: [-34, 26, 0, 14],
  L: [30, 40, -8, 44],
  rc: [0, -12]
}), keyframe(.14, {
  hip: [-2, -15, 5],
  pel: [24, -14, -5],
  sp: [16, -22, -6],
  hd: [-8, 0, 0],
  R: [43, -4, -10, 20],
  rw: [-50, -10, 0],
  rf: [8, -22],
  L: [-22, 48, 0, 30],
  rc: [2, 14]
}, "out"), keyframe(.32, {
  hip: [3 * side, -3, 2],
  pel: [-6, 26 * -side, 6 * side],
  sp: [-9, 18 * -side, 5 * side],
  hd: [-3, 46 * -side, 6 * side],
  look: -.6,
  R: [24, 62, 6, 26],
  L: [18, 66, 8, 26],
  rw: [-60, -10, 0],
  lw: [-60, -10, 0],
  lf: [6, -24],
  lc: [9, 0],
  rc: [9, 0]
}), keyframe(.43, {
  R: [2, 35, -11, 72]
}), keyframe(.45, {
  hip: [2 * side, -4, 2],
  pel: [-2, 14 * -side, 4 * side],
  sp: [-5, 10 * -side, 3 * side],
  hd: [-3, 40 * -side, 5 * side],
  L: [14, 50, 4, 30],
  R: [34, 36, 0, 36],
  rw: [40, -12, 0],
  lw: [-20, 0, 0],
  lc: [4, 0],
  rc: [3, 2]
}), keyframe(.552, {
  R: [9, 36, -15, 53]
}), keyframe(.6, {
  hip: [0, -6, 2],
  pel: [12, 0, 0],
  sp: [6, 0, 0],
  hd: [0, 0, 0],
  look: 1,
  L: [30, 36, -10, 56],
  lw: [16, -10, 0],
  lc: [0, 0],
  rc: [0, 0]
}), keyframe(.72, {
  hip: [0, -7, 2],
  pel: [16, 0, 0],
  sp: [10, 0, 0]
})], [ballKey(0, "R", [-21, 53.5, -8], {
  n: [-.5, .3, -.8]
}), ballKey(.085, "R", [-20.5, 31.5, 12.5], {
  n: [-.35, -.3, -.9]
}), ballArcKey(.13, [-19, 26.5, 26], .4), ballBounceKey(.23, -1.5, 43, .6), ballArcKey(.33, [-7, 29, 45.5]), ballKey(.43, "R", [-18, 47.5, 27.5], {
  n: [-.3, .95, -.4]
}), ...dribbleExit("R", .43, [21, 54.5, 24.5], [21, 47.5, 21.5], [20.5, 30])], {
  face: [[0, "smug"], [.3, "grin"]],
  steps: [createScriptedStep("L", 0, .13, 9, 22, 4, 4), createScriptedStep("R", .14, .3, -9, 25, -4, 6), createScriptedStep("L", .31, .46, 8, 19, 4, 6), createScriptedStep("R", .47, .61, -9, 11, -4, 5)],
  suits: (first, second) => trickPreference(second, "stroll") * speedPreference(first, 1.1, 1.2, 1) * (.3 + .9 * flairWeight(second) + .8 * comboIntensity(first))
});
const raceKeyhole = side => buildTrick("keyhole:race", side, [keyframe(0, {
  hip: [0, -7, 1],
  pel: [18, -10, -4],
  sp: [13, -14, -4],
  hd: [-5, 0, 0],
  R: [8, 30, 0, 34],
  L: [26, 34, -8, 50]
}), keyframe(.13, {
  hip: [2 * side, -13, 3],
  pel: [27, 12, 8 * side],
  sp: [24, 20, 9 * side],
  hd: [-15, 0, 0],
  R: [17, 38, 30, 65],
  rf: [8, -22],
  L: [-34, 30, 0, 66],
  rc: [2, 16],
  lc: [0, -8]
}, "out"), keyframe(.28, {
  hip: [4 * side, -12, 3],
  pel: [28, -8, 13 * side],
  sp: [24, -18, 12 * side],
  hd: [-17, 0, -4 * side],
  R: [-30, 28, 0, 80],
  L: [48, 26, -10, 70],
  rf: [36, 0],
  rc: [0, -8],
  lc: [2, 10]
}), keyframe(.42, {
  hip: [1 * side, -8, 2],
  pel: [22, 8, 4 * side],
  sp: [17, 12, 3 * side],
  hd: [-8, 0, 0],
  R: [-6, 52, 19, 85],
  L: [-14, 28, -4, 72],
  rf: [14, -16],
  rc: [0, 8],
  lc: [0, -4]
}), keyframe(.56, {
  hip: [0, -6, 1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  L: [20, 30, -10, 66],
  rc: [0, 0],
  lc: [0, 0],
  R: [17, 19, 14, 63]
}), keyframe(.72, {})], [ballKey(0, "R", [-19.5, 55, 17.5], {
  n: [-.5, .85, -.4]
}), ballKey(.085, "R", [-14, 37.5, 35.5], {
  n: [-.4, .5, -.8]
}), ballArcKey(.125, [-9, 28, 45.5]), ballBounceKey(.23, 0, 58), ballArcKey(.33, [-7, 34.5, 55]), ballKey(.43, "R", [-16.5, 45, 42], {
  n: [-.25, .95, -.3]
}), ...dribbleExit("R", .43, [18, 51, 33], [18, 43.5, 27], [17.5, 37])], {
  onTheRun: .85,
  face: [[0, "grit"], [.45, "shout"]],
  suits: value => speedPreference(value, 0, .5, 2.6)
});
const waiterKeyhole = side => buildTrick("keyhole:waiter", side, [keyframe(0, {
  hip: [-2, -12, 2],
  pel: [24, -12, -6],
  sp: [16, -16, -4],
  hd: [-8, 0, 0],
  R: [4, 38, 0, 40],
  L: [40, 44, -14, 54]
}), keyframe(.13, {
  hip: [0, -17, 5],
  pel: [30, 12, 4],
  sp: [21, 18, 6],
  hd: [-16, 0, 0],
  R: [-7, 42, -7, 62],
  L: [-22, 46, 0, 50],
  rf: [10, -20],
  rc: [0, 14]
}, "out"), keyframe(.3, {
  hip: [4 * side, -5, 5],
  pel: [8, -8, 9 * side],
  sp: [-3, -14, 7 * side],
  hd: [-10, 4, 0],
  L: [24, 80, 8, 24],
  R: [70, 30, 0, 50],
  rw: [20, 20, 0],
  rc: [5, 4],
  lc: [4, 0]
}), keyframe(.45, {
  hip: [2 * side, -1, 4],
  pel: [-3, -8, 3 * side],
  sp: [-10, -12, 2 * side],
  hd: [-9, 10, 5 * side],
  R: [128, 34, 0, 62],
  L: [10, 64, 12, 20],
  rw: [20, 40, 0],
  rc: [10, 2],
  lc: [6, 0]
}, "out"), keyframe(.52, {
  R: [104, 32, 0, 52],
  rw: [50, -4, 0]
}), keyframe(.6, {
  hip: [0, -6, 3],
  pel: [13, 0, 0],
  sp: [7, 0, 0],
  hd: [0, 0, 0],
  L: [34, 42, -10, 50],
  R: [44, 28, 0, 34],
  rc: [0, 0],
  lc: [0, 0]
}), keyframe(.72, {
  hip: [0, -8, 2],
  pel: [18, 0, 0],
  sp: [12, 0, 0]
})], [ballKey(0, "R", [-22.5, 48, 9], {
  n: [-.7, .75, -.3]
}), ballKey(.09, "R", [-18.5, 31, 24], {
  n: [-.6, .4, -.8]
}), ballArcKey(.13, [-15, 25, 35]), ballBounceKey(.23, 0, 44), ballArcKey(.33, [-10, 47, 42]), ballKey(.4, "R", [-20, 68, 31], {
  n: [-.2, -.3, -.95]
}), ballKey(.455, "R", [-24, 82, 24], {
  n: [-.35, .2, -.9]
}), ballKey(.51, "R", [-23, 71, 26], {
  n: [-.25, .95, -.25]
}), ballArcKey(.525, [-22.5, 62, 27.5]), ballBounceKey(.647, -19.5, 31), ballKey(.77, "R", [-19, 38, 28], {
  n: [-.2, 1, -.1]
})], {
  face: [[0, "focus"], [.3, "smug"]],
  steps: [createScriptedStep("L", 0, .12, 9, 24, 4, 4), createScriptedStep("R", .13, .29, -9, 26, -4, 7), createScriptedStep("L", .3, .46, 8, 19, 4, 6, 40), createScriptedStep("R", .47, .61, -9, 12, -4, 6)],
  suits: (first, second) => trickPreference(second, "waiter") * (1 - .6 * beginnerHandle(second)) * speedPreference(first, 1, 1.2, .8) * (.4 + .9 * flairWeight(second) + .6 * comboIntensity(first))
});
const doorKeyhole = side => buildTrick("keyhole:door", side, [keyframe(0, {
  hip: [-2, -13, 2],
  pel: [26, -10, -6],
  sp: [17, -14, -5],
  hd: [-8, 0, 0],
  R: [2, 40, 0, 40],
  L: [44, 40, -18, 60]
}), keyframe(.13, {
  hip: [2 * side, -19, 5],
  pel: [31, 22 * side, 6 * side],
  sp: [21, 14, 6 * side],
  hd: [-16, 0, 0],
  R: [-7, 42, -7, 62],
  L: [-6, 50, -8, 48],
  rf: [10, -20],
  rc: [0, 14]
}, "out"), keyframe(.3, {
  hip: [5 * side, -14, 3],
  pel: [23, 62 * side, 10 * side],
  sp: [14, 6 * side, 7 * side],
  hd: [-10, -26 * side, 0],
  L: side > 0 ? [-26, 62, 0, 22] : [72, 40, -30, 50],
  R: side > 0 ? [36, 34, 0, 40] : [-10, 50, 0, 40],
  lf: [8, -22],
  lc: [3, 0],
  rc: [0, -2]
}), keyframe(.42, {
  hip: [4 * side, -12, 3],
  pel: [21, 78 * side, 7 * side],
  sp: [13, 4 * side, 5 * side],
  hd: [-8, -40 * side, 0],
  L: side > 0 ? [-34, 58, 0, 18] : [80, 34, -34, 44]
}, "out"), keyframe(.56, {
  hip: [1 * side, -9, 3],
  pel: [20, 32 * side, 3 * side],
  sp: [13, 0, 2 * side],
  hd: [-3, -12 * side, 0],
  L: [34, 42, -12, 54],
  rc: [0, 0],
  lc: [0, 2]
}), keyframe(.68, {
  hip: [0, -8, 2],
  pel: [20, 0, 0],
  sp: [13, 0, 0],
  hd: [0, 0, 0]
}), keyframe(.72, {})], [ballKey(0, "R", [-21.5, 55, 6], {
  n: [-.7, .75, -.3]
}), ballKey(.09, "R", [-16.5, 39.5, 21.5], {
  n: [-.6, .4, -.8]
}), ballArcKey(.13, [-12.5, 26, 35]), ballBounceKey(.23, -2, 45), rotateBallKey(60 * side, ballArcKey(.33, side > 0 ? [-22.5, 32, 27] : [-12.5, 32, 35])), rotateBallKey(76 * side, ballKey(.43, "R", [-28, 44, 17.5], {
  n: [-.45, .9, -.2]
})), rotateBallKey(58 * side, ballKey(.488, "R", [-24, 47.5, 16], {
  n: [-.5, .85, -.1]
})), rotateBallKey(38 * side, ballKey(.538, "R", [-24, 41.5, 19], {
  n: [-.3, 1, -.2]
})), rotateBallKey(34 * side, ballArcKey(.552, [-23.5, 37.5, 20])), ballBounceKey(.647, -19.5, 27), ballKey(.77, "R", [-19, 36, 26], {
  n: [-.2, 1, -.1]
})], {
  face: [[0, "focus"], [.25, "grit"], [.5, "smug"]],
  steps: side > 0 ? [createScriptedStep("L", 0, .12, 8, 24, 20, 4), createScriptedStep("R", .13, .29, 0, 27, 66, 7), createScriptedStep("L", .3, .45, 13, 8, 74, 6), createScriptedStep("R", .46, .61, -9, 13, 4, 6)] : [createScriptedStep("L", 0, .12, 6, 24, -20, 4), createScriptedStep("R", .13, .29, -12, 20, -62, 7), createScriptedStep("L", .3, .45, -3, 24, -74, 6), createScriptedStep("R", .46, .61, -10, 8, -10, 6)],
  suits: (first, second) => trickPreference(second, "door") * (.35 + 1.1 * first.oppNear) * speedPreference(first, 1.2, 1.1, .5) * (1 - .4 * beginnerHandle(second))
});

export { doorKeyhole, keyhole, raceKeyhole, strollKeyhole, waiterKeyhole }
