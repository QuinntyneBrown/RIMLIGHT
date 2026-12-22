// Trick tracks, dribble variants and stage poses. See issues 069.

import { afterTrick, beginnerHandle, buildTrick, comboIntensity, crossingArm, dribbleExit, flairWeight, projectedFoot, speedPreference, trickPreference } from './compose.js'
import { keyframe } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'
import { createScriptedStep } from '../steps.js'

const betweenLegs = side => buildTrick("legs", side, [keyframe(0, {
  hip: [-3 * side, -13, -2],
  pel: [15, -30, -8 * side],
  sp: [10, -6, -6 * side],
  hd: [-4, 4, 0],
  L: [28, 50, -8, 44],
  lc: [4, 0]
}), keyframe(.066, {
  R: [29, 69, 41, 54]
}), keyframe(.1, {
  hip: [1 * side, -19, -4],
  pel: [21, -26, 2 * side],
  L: [-4, 48, -10, 40]
}), keyframe(.125, {
  sp: [17, 34, 2 * side],
  hd: [-12, 8 * side, 0],
  R: [36, 24, 0, 28]
}), keyframe(.19, {
  L: [-23, 39, 2, 88]
}), keyframe(.23, {
  hip: [8 * side, -14, 0],
  pel: [15, 16 * side, 20 * side],
  ...crossingArm
}, "out"), keyframe(.255, {
  sp: [8, 19, 13 * side],
  hd: [-2, 12 * side, -4 * side]
}, "out"), keyframe(.312, {
  L: [-27, 35, 25, 96]
}), keyframe(.34, {
  hip: [5 * side, -10, 1],
  pel: [16, 9 * side, 11 * side]
}), keyframe(.37, {
  sp: [10, 7, 6 * side],
  hd: [0, 6 * side, 0]
}), keyframe(.46, {
  hip: [0, -8, -1],
  pel: [16, 0, 0],
  sp: [11, 0, 0],
  hd: [0, 0, 0],
  R: [44, 28, -26, 72]
})], [ballKey(0, "R", [-20, 45, 19], {
  n: [-.5, .95, 0]
}), ballKey(.04, "R", [-18, 39, 27], {
  n: [-.65, .65, .4]
}), ballArcKey(.06, [-12, 31, 22]), ballBounceKey(.114, 0, -1), ballKey(.19, "L", [18, 32, -13], {
  m: [.8, .5, -.4]
}), ...dribbleExit("L", .19, [24, 45, 1], [25, 43, 13], [26, 19], [.7, .75, -.15])], {
  face: "focus",
  steps: side > 0 ? [createScriptedStep("L", 0, .1, 15, 18, 20, 4), createScriptedStep("R", .02, .112, -15, -20, -34, 3, 34, 0, 0, 20), createScriptedStep("L", .18, .32, 25, 6, 12, 5), createScriptedStep("R", .24, .42, -10, -3, -8, 5)] : [createScriptedStep("R", 0, .09, -18, -19, -34, 4, 34, 0, 0, 20), createScriptedStep("L", .015, .105, 12, 19, 18, 4), createScriptedStep("R", .17, .31, -25, -4, -16, 5), createScriptedStep("L", .3, .45, 11, 5, 6, 5)],
  suits: (first, second) => speedPreference(first, 1.1, 1, .3) * (1 - .5 * beginnerHandle(second))
});
// Bounce the ball between the legs at 0.114 seconds, catch it with the left hand at 0.19 seconds and vary the landing steps with the exit direction.
const buildBetweenLegsHopPose = exitSign => buildTrick("legs:hop", exitSign, [keyframe(0, {
  hip: [0, -10, 0],
  pel: [17, -22, 0],
  sp: [12, -4, 0],
  L: [36, 42, -16, 62],
  lc: [2, 0]
}), keyframe(.06, {
  hip: [0, -1.5, 0],
  pel: [8, -24, 0],
  hd: [-8, 0, 0],
  L: [14, 84, -4, 36],
  lc: [12, 0],
  lf: [8, -22]
}), keyframe(.08, {
  sp: [4, 18, 0],
  rc: [8, 0]
}), keyframe(.14, {
  hip: [1 * exitSign, -22, -2],
  pel: [26, -22, 2 * exitSign],
  L: [-16, 52, -10, 34],
  lf: [16, -14],
  lc: [-3, -5]
}, "hit"), keyframe(.16, {
  sp: [20, 32, 2 * exitSign],
  hd: [-17, 0, 0],
  rc: [-3, 5]
}, "hit"), keyframe(.19, {
  L: [-27, 53, -5, 70]
}), keyframe(.21, {
  hip: [3 * exitSign, -6, 1],
  pel: [13, 8 * exitSign, 6 * exitSign],
  R: [38, 56, -12, 44],
  lc: [6, 0],
  rc: [7, 0]
}), keyframe(.235, {
  sp: [7, 8, 4 * exitSign],
  hd: [-5, 4 * exitSign, 0]
}), keyframe(.3, {
  hip: [7 * exitSign, -16, 1],
  pel: [19, 13 * exitSign, 17 * exitSign],
  ...crossingArm,
  lc: [0, 0],
  L: [-21, 66, 15, 118]
}, "hit"), keyframe(.32, {
  sp: [12, 13, 11 * exitSign],
  hd: [-3, 10 * exitSign, 0]
}, "hit"), keyframe(.46, {
  hip: [0, -8, -1],
  pel: [16, 0, 0],
  sp: [11, 0, 0],
  hd: [0, 0, 0],
  R: [44, 28, -26, 72],
  rc: [0, 0]
})], [ballKey(0, "R", [-20, 48, 17], {
  n: [-.5, .95, 0]
}), ballKey(.04, "R", [-18, 43, 25], {
  n: [-.65, .65, .4]
}), ballArcKey(.06, [-12, 34, 22]), ballBounceKey(.114, -1, 1), ballKey(.19, "L", [19, 35, -10], {
  m: [.8, .5, -.4]
}), ...dribbleExit("L", .19, [24, 52, 1], [26, 48, 13], [26, 19], [.7, .75, -.15])], {
  face: "focus",
  beats: [.135],
  steps: exitSign > 0 ? [createScriptedStep("L", 0, .13, 14, 20, 20, 9), createScriptedStep("R", .012, .135, -15, -20, -34, 9, 34, 0, 0, 16), createScriptedStep("L", .165, .29, 23, 0, 14, 8), createScriptedStep("R", .175, .3, -11, 9, -8, 8)] : [createScriptedStep("L", 0, .13, 14, 20, 20, 9), createScriptedStep("R", .012, .135, -15, -20, -34, 9, 34, 0, 0, 16), createScriptedStep("R", .165, .29, -23, 6, -14, 8), createScriptedStep("L", .175, .3, 11, -5, 8, 8)],
  suits: (first, second) => trickPreference(second, "hop") * (1 - beginnerHandle(second)) * speedPreference(first, 1.1, 1.1, .2) * (.4 + .8 * second.style.bounce) * (1 - first.tired * .8) * (1 - second.style.heavy * .6)
});
const kneeLegs = side => buildTrick("legs:knee", side, [keyframe(0, {
  hip: [-4, -5, -1],
  pel: [4, -8, -6],
  sp: [4, -10, 7],
  hd: [0, 2, -4],
  L: [22, 60, 0, 36],
  R: [30, 24, 0, 36],
  lc: [4, 0]
}), keyframe(.067, {
  R: [9, 8, 19, 42]
}), keyframe(.1, {
  hip: [-4, -1.5, -3],
  pel: [-10, 4, -10],
  L: [10, 98, 14, 22],
  lw: [30, -10, 0],
  lf: [6, -26],
  lc: [12, -2],
  look: .7
}), keyframe(.12, {
  sp: [9, 8, 15],
  hd: [10, 10, 0],
  R: [30, 62, 0, 20],
  rw: [40, -10, 0],
  rf: [8, -24],
  rc: [5, 0]
}, "out"), keyframe(.19, {
  L: [-6, 36, -22, 42]
}), keyframe(.21, {
  hip: [1 + 2 * side, -6, 0],
  pel: [6, 8, 3 * side],
  lc: [2, 0],
  lf: [16, -14]
}), keyframe(.23, {
  sp: [8, 14, 7],
  hd: [0, 8, 0],
  look: 1
}), keyframe(.31, {
  hip: [6 * side, -10, 2],
  pel: [14, 12 * side, 13 * side],
  ...crossingArm,
  lc: [0, 0],
  L: [2, 41, -32, 63]
}, "out"), keyframe(.33, {
  sp: [8, 9, 8 * side],
  hd: [-3, 6 * side, 0]
}, "out"), keyframe(.46, {
  hip: [0, -7, -1],
  pel: [14, 0, 0],
  sp: [9, 0, 0],
  hd: [0, 0, 0],
  R: [36, 28, -22, 66],
  rc: [0, 0]
})], [ballKey(0, "R", [-22, 49, 13.5], {
  n: [-.5, .95, 0]
}), ballKey(.046, "R", [-16.5, 42.5, 14], {
  n: [-.8, .6, 0]
}), ballArcKey(.067, [-13.5, 37, 15.5]), ballBounceKey(.114, -1, 10.5), ballKey(.19, "L", [22, 24.5, -6], {
  m: [.85, .5, -.1]
}), ...dribbleExit("L", .19, [24.5, 44, 3], [27.5, 44.5, 14], [26, 17], [.75, .7, 0])], {
  face: "smug",
  steps: side > 0 ? [createScriptedStep("L", 0, .26, 20, 9, 10, 30), createScriptedStep("R", .28, .44, -10, -2, -8, 6)] : [createScriptedStep("L", 0, .24, 9, 11, 4, 30), createScriptedStep("R", .22, .38, -23, 4, -12, 6)],
  suits: (first, second) => trickPreference(second, "knee") * (1 - beginnerHandle(second)) * speedPreference(first, 1, .8, 0) * (.25 + .8 * flairWeight(second) + 1.2 * comboIntensity(first)) * (1 - .7 * first.oppNear)
});
const pullLegs = side => buildTrick("legs:pull", side, [keyframe(0, {
  hip: [-1 * side, -12, -2],
  pel: [19, -30, -4 * side],
  sp: [13, -18, 0],
  hd: [-4, 14, 0],
  L: [40, 40, -20, 62],
  R: [20, 36, 0, 36]
}), keyframe(.066, {
  R: [48, 15, 13, 62]
}), keyframe(.1, {
  hip: [-1, -18, -5],
  pel: [27, -72, 0],
  L: [14, 70, 6, 30],
  lc: [8, -4],
  lf: [6, -24]
}, "out"), keyframe(.12, {
  sp: [20, -12, 7],
  hd: [-10, 40, 6],
  R: [26, 34, -6, 34]
}, "out"), keyframe(.19, {
  L: [-26, 27, -13, 43],
  lf: [16, -14]
}), keyframe(.23, {
  hip: [6 * side, -13, -1],
  pel: [18, -26 + 8 * side, 11 * side],
  R: [34, 52, -10, 46],
  rf: [18, -12]
}, "out"), keyframe(.25, {
  sp: [11, 14, 9 * side],
  hd: [-6, 20, 3]
}, "out"), keyframe(.312, {
  L: [-37, 53, -7, 96]
}), keyframe(.34, {
  hip: [5 * side, -10, 1],
  pel: [17, 2 + 6 * side, 10 * side],
  ...crossingArm,
  lc: [0, 0]
}), keyframe(.36, {
  sp: [10, 8, 6 * side],
  hd: [0, 6, 0]
}), keyframe(.46, {
  hip: [0, -8, -1],
  pel: [16, 0, 0],
  sp: [11, 0, 0],
  hd: [0, 0, 0],
  R: [44, 28, -26, 72],
  rc: [0, 0]
})], [ballKey(0, "R", [-30, 44.5, 11], {
  n: [-.6, .85, .1]
}), ballKey(.045, "R", [-32.5, 36, 7], {
  n: [-.8, .6, .2]
}), ballArcKey(.066, [-26, 25, 8.5]), ballBounceKey(.114, -7.5, 3), ballKey(.19, "L", [20, 32.5, 6.5], {
  m: [.85, .5, -.1]
}), ...dribbleExit("L", .19, [23.5, 46.5, 3.5], [28, 45.5, 10.5], [29.5, 16.5], [.7, .75, 0])], {
  face: "smug",
  steps: side > 0 ? [createScriptedStep("L", 0, .1, 5, 19, -30, 4), createScriptedStep("R", .02, .112, -6, -16, -64, 4), createScriptedStep("L", .18, .33, 24, 6, 8, 5), createScriptedStep("R", .32, .47, -10, -3, -8, 5)] : [createScriptedStep("R", 0, .09, -11, -15, -60, 4), createScriptedStep("L", .015, .105, 4, 20, -30, 4), createScriptedStep("R", .17, .31, -24, -5, -30, 5), createScriptedStep("L", .3, .45, 11, 5, 4, 5)],
  suits: (first, second) => trickPreference(second, "pull") * (1 - beginnerHandle(second)) * speedPreference(first, 1.1, .8, 0) * (.6 + .7 * first.oppNear + .4 * first.oppBack)
});
const weaveLegs = side => buildTrick("legs:weave", side, [keyframe(0, {
  hip: [-7 * side, -17, -1],
  pel: [19, -28, -16 * side],
  sp: [14, -8, -12 * side],
  hd: [-8, 0, 0],
  L: [30, 58, -10, 38],
  R: [34, 32, 0, 28],
  lc: [5, 2]
}), keyframe(.065, {
  R: [26, 79, 0, 56]
}), keyframe(.1, {
  hip: [2 * side, -24, -4],
  pel: [30, -24, 3 * side],
  L: [-16, 46, -14, 34],
  lc: [0, -8]
}), keyframe(.12, {
  sp: [22, 40, 1 * side],
  hd: [-18, 4 * side, 0]
}), keyframe(.19, {
  L: [-53, 22, 1, 57]
}), keyframe(.22, {
  hip: [10 * side, -18, 0],
  pel: [18, 18 * side, 24 * side],
  ...crossingArm
}, "out"), keyframe(.245, {
  sp: [9, 24, 17 * side],
  hd: [-6, 12 * side, -4 * side]
}, "out"), keyframe(.312, {
  L: [-30, 123, -63, 116]
}), keyframe(.33, {
  hip: [6 * side, -13, 1],
  pel: [19, 10 * side, 12 * side]
}), keyframe(.355, {
  sp: [11, 10, 8 * side]
}), keyframe(.46, {
  hip: [1 * side, -10, -1],
  pel: [17, 2 * side, 2 * side],
  sp: [12, 2, 0],
  hd: [0, 0, 0],
  R: [46, 28, -28, 72],
  rc: [0, 0]
})], [ballKey(0, "R", [-24, 40, 20], {
  n: [-.5, .9, 0]
}), ballKey(.04, "R", [-20, 32, 28], {
  n: [-.65, .65, .4]
}), ballArcKey(.059, [-13, 25, 22]), ballBounceKey(.114, 0, 0), ballKey(.19, "L", [17, 28, -14], {
  m: [.8, .5, -.45]
}), ...dribbleExit("L", .19, [24, 39, -5], [29, 39, 11], [32, 20], [.7, .75, -.15])], {
  face: "focus",
  steps: side > 0 ? [createScriptedStep("L", 0, .095, 17, 18, 22, 3), createScriptedStep("R", .02, .108, -17, -20, -36, 3, 34, 0, 0, 22), createScriptedStep("L", .17, .31, 27, 7, 14, 4), createScriptedStep("R", .3, .46, -11, -3, -8, 4)] : [createScriptedStep("R", 0, .085, -20, -19, -36, 3, 34, 0, 0, 22), createScriptedStep("L", .015, .1, 12, 19, 18, 3), createScriptedStep("R", .16, .3, -27, -3, -18, 4), createScriptedStep("L", .29, .44, 11, 6, 6, 4)],
  suits: (first, second) => (1 - beginnerHandle(second)) * afterTrick(first, "cross", 3, 0) * speedPreference(first, 1, 1, .3)
});
const strideLegs = (side, forward) => buildTrick(forward ? "legs:stride" : "legs:strideR", side, [keyframe(0, {
  hip: [-2 * side, -8, -1],
  pel: [20, forward ? -8 : 6, -5 * side],
  sp: [14, forward ? -14 : -24, -4 * side],
  hd: [-3, 0, 0],
  L: [30, 42, -10, 50],
  R: [34, 24, 0, 30]
}), keyframe(.066, {
  R: [24, 74, 0, 47]
}), keyframe(.1, {
  hip: [1 * side, -14, -2],
  pel: [27, 0, 2 * side],
  sp: [22, forward ? 6 : 2, 2 * side],
  hd: [-10, 0, 0],
  L: [forward ? -14 : 40, 40, -10, 40]
}), keyframe(.2, {
  hip: [5 * side, -10, 1],
  pel: [22, 12 * side, 14 * side],
  sp: [14, 18, 10 * side],
  hd: [-3, 8 * side, 6 * side],
  R: [-30, 26, -4, 80],
  rw: [16, 0, 0],
  rf: [38, 4],
  rc: [2, -8],
  L: [35, -1, -43, 93]
}, "out"), keyframe(.33, {
  hip: [3 * side, -7, 1],
  pel: [20, 6 * side, 8 * side],
  sp: [13, 6, 5 * side],
  L: [14, 16, 3, 52]
}), keyframe(.46, {
  hip: [0, -6, 1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  R: [22, 22, -14, 84],
  rc: [0, 0]
})], forward ? [ballKey(0, "R", [-17, 47.5, 15.5], {
  n: [-.5, .95, 0]
}), ballKey(.045, "R", [-18, 36, 20], {
  n: [-.8, .6, .2]
}), ballArcKey(.066, [-16.5, 26, 19]), ballBounceKey(.114, -6, -5.5), ballKey(.19, "L", [24, 41.5, -14.5], {
  m: [.75, .5, -.5]
}), ballKey(.255, "L", [25.5, 49.5, 6.5], {
  m: [.65, .6, -.5]
}), ballKey(.303, "L", [23, 40, 19], {
  m: [.25, 1, -.4]
}), ballArcKey(.318, [22, 34, 22.5]), ballBounceKey(.407, 19, 30), ballKey(.53, "L", [18, 43, 32], {
  m: [.15, 1, .1]
})] : [ballKey(0, "R", [-18.5, 47.5, -1.5], {
  n: [-.8, .65, 0]
}), ballKey(.045, "R", [-19.5, 37, -7.5], {
  n: [-.75, .4, -.55]
}), ballArcKey(.067, [-15, 30.5, -11.5]), ballBounceKey(.114, -4, -3.5), ballKey(.19, "L", [24.5, 43, 9.5], {
  m: [.75, .5, .4]
}), ballKey(.25, "L", [23.5, 48.5, 22.5], {
  m: [.45, .95, .1]
}), ballKey(.3, "L", [19, 42, 24.5], {
  m: [.25, 1, -.4]
}), ballArcKey(.315, [19, 37, 25.5]), ballBounceKey(.407, 18, 33), ballKey(.53, "L", [18, 43, 34], {
  m: [.15, 1, .1]
})], {
  onTheRun: .85,
  face: "focus",
  suits: (first, second) => speedPreference(first, 0, .7, 2.4) * (1 - .6 * beginnerHandle(second)) * Math.max(.05, .1 + 1.3 * projectedFoot(first, .12) * (forward ? 1 : -1))
});

export { betweenLegs, buildBetweenLegsHopPose, kneeLegs, pullLegs, strideLegs, weaveLegs }
