// Trick tracks, dribble variants and stage poses. See issues 069.

import { afterTrick, beginnerHandle, buildTrick, comboIntensity, crossingArm, dribbleExit, expertHandle, flairWeight, leadTrickStep, speedPreference, trailTrickStep, trickPreference } from './compose.js'
import { keyframe } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'
import { createScriptedStep } from '../steps.js'

// Use the exit sign for the lead foot and retime the authored right-to-left crossover to bounce at 0.102 seconds and reach the left hand at 0.170 seconds.
const buildCrossoverPose = exitSign => buildTrick("cross", exitSign, [keyframe(0, {
  hip: [-6 * exitSign, -13, -2],
  pel: [16, -14 * exitSign, -13 * exitSign],
  sp: [10, -16, -11 * exitSign],
  hd: [0, -6 * exitSign, 0],
  L: [34, 58, -14, 50],
  R: [36, 38, 0, 28],
  lc: [4, 0]
}), keyframe(.054, {
  R: [2, 31, 4, 75]
}), keyframe(.09, {
  hip: [0, -19, -3],
  pel: [21, 2 * exitSign, 1 * exitSign]
}), keyframe(.11, {
  sp: [15, 0, 0],
  hd: [-6, 8 * exitSign, 0],
  L: [26, 36, -10, 46],
  lc: [0, 4]
}), keyframe(.16, {
  L: [10, 14, -27, 83]
}), keyframe(.2, {
  hip: [9 * exitSign, -15, 1],
  pel: [14, 16 * exitSign, 24 * exitSign],
  ...crossingArm
}, "out"), keyframe(.225, {
  sp: [7, 21, 15 * exitSign],
  hd: [-2, 12 * exitSign, -6 * exitSign]
}, "out"), keyframe(.282, {
  L: [4, 63, -33, 106]
}), keyframe(.31, {
  hip: [6 * exitSign, -10, 2],
  pel: [15, 9 * exitSign, 12 * exitSign]
}), keyframe(.34, {
  sp: [9, 8, 7 * exitSign],
  hd: [0, 6 * exitSign, 0]
}), keyframe(.42, {
  hip: [1 * exitSign, -8, -1],
  pel: [16, 2 * exitSign, 2 * exitSign],
  sp: [11, 2, 1 * exitSign],
  hd: [0, 0, 0],
  R: [44, 28, -26, 70]
})], [ballKey(0, "R", [-25, 46.5, 12], {
  n: [-.35, 1, -.2]
}), ballKey(.036, "R", [-23, 37.5, 15], {
  n: [-.75, .75, -.2]
}), ballArcKey(.054, [-22.5, 31.5, 20.5]), ballBounceKey(.096, -6.5, 26), ballKey(.16, "L", [8, 34, 27], {
  m: [.8, .65, -.2]
}), ...dribbleExit("L", .16, [16.5, 46, 19.5], [24, 50.5, 17], [26.5, 16.5])], {
  face: "focus",
  steps: [leadTrickStep(exitSign, .02, .17, 26, 5, 16, 5), trailTrickStep(exitSign, .165, .34, -10, -4, -8, 5)],
  suits: (first, second) => speedPreference(first, 1.1, 1, .5) * (1 - .8 * beginnerHandle(second))
});
const snapCross = side => buildTrick("cross:snap", side, [keyframe(0, {
  hip: [-1 * side, -19, 1],
  pel: [15, -2 * side, -4 * side],
  sp: [11, -12, -5 * side],
  hd: [-8, -6 * side, 0],
  L: [36, 20, -24, 56],
  R: [42, 22, 0, 28],
  lc: [2, 6],
  rc: [0, 4]
}), keyframe(.052, {
  hip: [-2.5 * side, -24, 2],
  sp: [14, -26, -9 * side],
  hd: [-9, -4 * side, 0],
  R: [24, 42, -28, 56]
}, "out"), keyframe(.11, {
  hip: [1.5 * side, -26, 1],
  pel: [13, 4 * side, 4 * side]
}, "hit"), keyframe(.13, {
  sp: [13, 24, 7 * side],
  hd: [-9, 6 * side, 0],
  R: [56, 6, -34, 56],
  rf: [44, 0],
  rc: [-2, 10],
  lc: [2, -2]
}, "hit"), keyframe(.16, {
  L: [46, 40, -60, 77]
}), keyframe(.24, {
  hip: [3 * side, -21, 1],
  pel: [14, 8 * side, 9 * side],
  R: [66, 12, -52, 108],
  rw: [30, -14, 0],
  rf: [24, -8]
}), keyframe(.27, {
  sp: [10, 8, 6 * side],
  hd: [-5, 4 * side, 0],
  L: [10, 43, 0, 71]
}), keyframe(.282, {
  L: [22, 19, -18, 39]
}), keyframe(.42, {
  hip: [0, -12, 0],
  pel: [17, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  R: [46, 28, -28, 74],
  rc: [0, 2],
  lc: [0, 0]
})], [ballKey(0, "R", [-20, 32.5, 17], {
  n: [-.5, .95, -.2]
}), ballKey(.034, "R", [-17.5, 27.5, 11.5], {
  n: [-.8, .65, -.15]
}), ballArcKey(.052, [-22.5, 26.5, 30.5]), ballBounceKey(.096, -6.5, 38), ballKey(.16, "L", [14.5, 32.5, 34.5], {
  m: [.8, .6, -.15]
}), ...dribbleExit("L", .16, [20.5, 31.5, 22.5], [29.5, 39.5, 21.5], [28, 21.5])], {
  face: "grit",
  steps: [createScriptedStep("L", 0, .1, 19, 5, 24, 3), createScriptedStep("R", .012, .11, -18, 3, -26, 3), leadTrickStep(side, .18, .31, 21, 8, 14, 4), trailTrickStep(side, .172, .342, -12, -3, -10, 4)],
  suits: (first, second) => trickPreference(second, "snap") * expertHandle(second) * speedPreference(first, 1.1, .7, .3) * (.7 + 1.1 * first.oppNear) * (first.chain > 2 ? .7 : 1.2)
});
const skateCross = side => buildTrick("cross:skate", side, [keyframe(0, {
  hip: [-7 * side, -10, 0],
  pel: [16, -14 * side, -14 * side],
  sp: [10, -20, -13 * side],
  hd: [-2, -14 * side, -8 * side],
  L: [16, 66, -4, 32],
  R: [30, 48, 0, 20],
  lc: [5, 0]
}), keyframe(.052, {
  R: [14, 29, 12, 61]
}), keyframe(.09, {
  hip: [0, -16, -2],
  pel: [23, 0, 0],
  sp: [15, -4, 0],
  hd: [-2, 0, 0]
}), keyframe(.16, {
  L: [18, 3, -10, 86]
}), keyframe(.21, {
  hip: [10 * side, -17.5, -1],
  pel: [24, 14 * side, 21 * side],
  sp: [9, 22, 17 * side],
  hd: [-6, 2 * side, 13 * side],
  R: [-26, 60, 6, 26],
  rw: [34, -22, 0],
  rf: [8, -22],
  rc: [5, -10],
  lc: [0, 6]
}, "out"), keyframe(.31, {
  hip: [10.5 * side, -16, 0],
  pel: [22, 16 * side, 20 * side],
  sp: [7, 24, 17 * side],
  hd: [-7, 0, 13 * side],
  R: [-20, 66, 6, 20],
  L: [-9, 45, -1, 121]
}), keyframe(.42, {
  hip: [5 * side, -9, 0],
  pel: [18, 8 * side, 9 * side],
  sp: [10, 10, 7 * side],
  hd: [0, 0, 4 * side],
  R: [22, 40, -12, 52],
  rf: [16, -10],
  rc: [0, 0]
})], [ballKey(0, "R", [-27, 49, 11], {
  n: [-.5, .95, -.2]
}), ballKey(.034, "R", [-28.5, 40, 17], {
  n: [-.85, .6, -.2]
}), ballArcKey(.052, [-27, 35, 22.5]), ballBounceKey(.096, -1.5, 29), ballKey(.16, "L", [10, 34.5, 32], {
  m: [.75, .7, -.1]
}), ballKey(.23, "L", [15.5, 45.5, 21], {
  m: [.8, .6, .1]
}), ballKey(.283, "L", [19.5, 48, 19], {
  m: [.35, 1, -.05]
}), ballArcKey(.3, [26, 46.5, 14.5]), ballBounceKey(.377, 39, 15.5), ballKey(.5, "L", [22, 36, 15], {
  m: [.2, 1, -.1]
})], {
  face: [[0, "smug"]],
  steps: [leadTrickStep(side, 0, .17, 32, 5, 24, 6), trailTrickStep(side, .27, .43, -12, -5, -10, 6)],
  suits: (first, second) => trickPreference(second, "skate") * (1 - beginnerHandle(second)) * speedPreference(first, .9, 1.1, .5) * (.3 + .9 * flairWeight(second) + 1.1 * comboIntensity(first)) * (1 - first.tired * .5)
});
const splitCross = side => buildTrick("cross:split", side, [keyframe(0, {
  hip: [-1.5 * side, -10, 0],
  pel: [16, -6 * side, -4 * side],
  sp: [12, -10, -4 * side],
  L: [40, 36, -20, 64],
  R: [32, 32, 0, 42]
}), keyframe(.055, {
  R: [10, 17, 14, 49]
}), keyframe(.075, {
  hip: [0, -1.5, 1],
  pel: [8, 0, 0],
  sp: [3, -2, 0],
  hd: [-8, 0, 0],
  L: [22, 82, 0, 40],
  lc: [12, 0],
  lf: [8, -22]
}), keyframe(.105, {
  R: [24, 80, 4, 34],
  rw: [40, -14, 0],
  rf: [8, -22],
  rc: [11, 0]
}, "out"), keyframe(.165, {
  hip: [3 * side, -23, -1],
  pel: [23, 8 * side, 6 * side],
  L: [21, 24, -2, 71],
  lf: [16, -14]
}, "hit"), keyframe(.185, {
  sp: [19, 8, 4 * side],
  hd: [-16, 6 * side, 0],
  R: [38, 66, -6, 30],
  lc: [-4, 4],
  rc: [-3, 4]
}, "hit"), keyframe(.26, {
  hip: [7 * side, -14, 2],
  pel: [18, 15 * side, 18 * side],
  ...crossingArm,
  lc: [0, 2]
}, "out"), keyframe(.282, {
  sp: [9, 17, 11 * side],
  hd: [-2, 10 * side, 0],
  L: [7, 29, 1, 105]
}, "out"), keyframe(.42, {
  hip: [1 * side, -8, 0],
  pel: [17, 2 * side, 2 * side],
  sp: [12, 2, 1 * side],
  hd: [0, 0, 0],
  R: [46, 28, -28, 72],
  rc: [0, 0]
})], [ballKey(0, "R", [-23, 56, 13], {
  n: [-.35, 1, -.2]
}), ballKey(.037, "R", [-21.5, 55, 19], {
  n: [-.75, .7, -.2]
}), ballArcKey(.055, [-17.5, 49.5, 24]), ballBounceKey(.096, -2.5, 41), ballKey(.16, "L", [16, 26.5, 32], {
  m: [.8, .65, -.15]
}), ...dribbleExit("L", .16, [22.5, 40, 17.5], [24, 49, 23], [36.5, 28.5])], {
  face: "focus",
  beats: [.165],
  steps: [createScriptedStep("L", 0, .155, 20, 5, 20, 13, 60), createScriptedStep("R", .012, .16, -19, 1, -20, 13, 60), leadTrickStep(side, .2, .34, 22, 13, 10, 5), trailTrickStep(side, .24, .4, -10, -2, -6, 5)],
  suits: (first, second) => trickPreference(second, "split") * (1 - beginnerHandle(second)) * speedPreference(first, 1, 1.3, .3) * (first.chain < 2 ? 1.3 : .7) * (.6 + .6 * second.style.bounce) * (1 - first.tired * .8)
});
const flowCross = side => buildTrick("cross:flow", side, [keyframe(0, {
  hip: [-7 * side, -15, -3],
  pel: [19, -18 * side, -13 * side],
  sp: [14, -28, -9 * side],
  hd: [-4, -4 * side, -6 * side],
  L: [48, 50, -20, 40],
  R: [-6, 40, -4, 34],
  lc: [4, 6],
  rc: [0, -8]
}), keyframe(.052, {
  R: [3, 63, -18, 82]
}), keyframe(.1, {
  hip: [2 * side, -20, -1],
  pel: [28, 4 * side, 4 * side],
  sp: [20, 4, 4 * side],
  hd: [-6, 8 * side, 0],
  L: [14, 44, -6, 40],
  R: [50, 20, 0, 24],
  rc: [0, 8]
}), keyframe(.16, {
  L: [17, 17, -31, 103]
}), keyframe(.21, {
  hip: [8 * side, -17, 1],
  pel: [26, 18 * side, 18 * side],
  sp: [14, 24, 12 * side],
  hd: [-3, 12 * side, 9 * side],
  R: [66, 10, -46, 72],
  rw: [30, -10, 0],
  rf: [26, -8],
  lc: [0, 0]
}, "out"), keyframe(.282, {
  L: [6, 16, 8, 100]
}), keyframe(.32, {
  hip: [6 * side, -12, 1],
  pel: [21, 10 * side, 10 * side],
  sp: [12, 12, 6 * side]
}), keyframe(.42, {
  hip: [2 * side, -10, 0],
  pel: [18, 3 * side, 3 * side],
  sp: [12, 4, 2 * side],
  hd: [0, 0, 0],
  R: [46, 26, -28, 72],
  rc: [0, 0]
})], [ballKey(0, "R", [-23, 37, -1], {
  n: [-.8, .6, -.2]
}), ballKey(.034, "R", [-25, 27, 2], {
  n: [-.85, .55, -.2]
}), ballArcKey(.052, [-19.5, 27.5, 27]), ballBounceKey(.096, -2, 26), ballKey(.16, "L", [11, 38, 32], {
  m: [.8, .6, -.1]
}), ...dribbleExit("L", .16, [21.5, 40.5, 23.5], [24, 44.5, 20.5], [32, 21])], {
  face: "focus",
  steps: [leadTrickStep(side, .01, .16, 27, 7, 18, 4), trailTrickStep(side, .172, .342, -11, -4, -8, 4)],
  suits: (first, second) => (1 - beginnerHandle(second)) * afterTrick(first, "back", 3, afterTrick(first, "cross", .8, 0)) * speedPreference(first, 1, 1, .5)
});
const strideCross = side => buildTrick("cross:stride", side, [keyframe(0, {
  hip: [-3 * side, -8, 0],
  pel: [20, -8 * side, -9 * side],
  sp: [13, -14, -8 * side],
  hd: [-2, -8 * side, -5 * side],
  L: [30, 38, -10, 56],
  R: [48, 26, 0, 26],
  rc: [0, 9]
}), keyframe(.1, {
  hip: [2 * side, -12, 1],
  pel: [25, 6 * side, 7 * side],
  sp: [18, 10, 5 * side],
  hd: [-6, 6 * side, 0]
}), keyframe(.16, {
  L: [53, 7, -54, 53]
}), keyframe(.2, {
  hip: [6 * side, -9, 2],
  pel: [22, 14 * side, 18 * side],
  sp: [14, 20, 12 * side],
  hd: [-3, 10 * side, 8 * side],
  R: [-36, 26, -4, 82],
  rw: [16, 0, 0],
  rf: [40, 6],
  rc: [2, -10],
  L: [52, 26, -10, 34],
  lc: [0, 8]
}, "out"), keyframe(.283, {
  L: [21, 4, 11, 63]
}), keyframe(.31, {
  hip: [4 * side, -7, 1],
  pel: [20, 8 * side, 10 * side],
  sp: [13, 8, 6 * side]
}), keyframe(.42, {
  hip: [0, -6, 1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  R: [20, 22, -14, 84],
  rc: [0, 0]
})], [ballKey(0, "R", [-15.5, 58, 13], {
  n: [-.4, .95, -.3]
}), ballKey(.034, "R", [-14, 52.5, 18], {
  n: [-.75, .6, -.4]
}), ballArcKey(.052, [-12, 47, 20]), ballBounceKey(.096, -1.5, 42.5), ballKey(.16, "L", [10.5, 36, 36], {
  m: [.75, .65, .2]
}), ballKey(.218, "L", [18.5, 50, 30.5], {
  m: [.45, .95, 0]
}), ballKey(.268, "L", [18.5, 42, 28], {
  m: [.25, 1, -.4]
}), ballArcKey(.283, [18.3, 37, 29]), ballBounceKey(.377, 18, 35), ballKey(.5, "L", [18, 44, 36], {
  m: [.15, 1, .1]
})], {
  onTheRun: .85,
  face: "focus",
  suits: (first, second) => speedPreference(first, 0, .9, 3) * (1 - .6 * beginnerHandle(second))
});
const carefulCross = side => buildTrick("cross:careful", side, [keyframe(0, {
  hip: [-3 * side, -4, -1],
  pel: [12, -6 * side, -5 * side],
  sp: [20, -9, -4 * side],
  hd: [22, -12, 0],
  L: [46, 40, -20, 58],
  R: [34, 30, 0, 34],
  look: .35
}), keyframe(.052, {
  R: [3, 35, 0, 80]
}), keyframe(.1, {
  hip: [0, -7, -1],
  pel: [17, 0, 0],
  sp: [26, 0, 0],
  hd: [26, 2, 0],
  rf: [4, -26],
  lf: [4, -26]
}), keyframe(.16, {
  L: [27, 19, -20, 72]
}), keyframe(.2, {
  hip: [4 * side, -5, 0],
  pel: [13, 8 * side, 10 * side],
  sp: [18, 11, 7 * side],
  hd: [18, 14, 0],
  R: [58, 34, -22, 50],
  rw: [30, -22, 0]
}, "out"), keyframe(.282, {
  L: [5, 33, -12, 60]
}), keyframe(.33, {
  hip: [2 * side, -4, 0],
  pel: [11, 4 * side, 4 * side],
  sp: [11, 5, 3 * side],
  hd: [2, 0, 0],
  look: 1,
  rf: [18, -10],
  lf: [16, -14]
}), keyframe(.42, {
  hip: [0, -6, -1],
  R: [40, 32, -18, 62]
})], [ballKey(0, "R", [-20.5, 59.5, 14], {
  n: [-.35, 1, -.2]
}), ballKey(.036, "R", [-20, 51.5, 16.5], {
  n: [-.7, .75, -.2]
}), ballArcKey(.052, [-19, 46, 19]), ballBounceKey(.096, -6, 34.5), ballKey(.16, "L", [13, 32.5, 28.5], {
  m: [.8, .65, -.15]
}), ...dribbleExit("L", .16, [22, 47.5, 17], [23.5, 44.5, 16.5], [21, 18])], {
  face: "focus",
  steps: [leadTrickStep(side, .02, .18, 21, 4, 12, 4), trailTrickStep(side, .152, .332, -12, -2, -8, 4)],
  suits: (first, second) => 3.2 * beginnerHandle(second) * speedPreference(first, 1.2, 1, .6) * trickPreference(second, "careful")
});
const shoveCross = side => buildTrick("cross:shove", side, [keyframe(0, {
  hip: [-6 * side, -9, 0],
  pel: [16, -10 * side, -14 * side],
  sp: [11, -20, -9 * side],
  hd: [-2, -4 * side, 0],
  L: [48, 62, -30, 78],
  R: [36, 40, 0, 34],
  lc: [8, 2]
}), keyframe(.052, {
  R: [4, 40, -4, 74]
}), keyframe(.1, {
  hip: [0, -15, 2],
  pel: [21, 0, 0]
}), keyframe(.16, {
  L: [17, 28, -17, 90]
}), keyframe(.185, {
  hip: [9 * side, -19, 3],
  pel: [17, 14 * side, 23 * side]
}, "hit"), keyframe(.2, {
  sp: [15, 26, 15 * side],
  hd: [-8, 8 * side, -6 * side],
  R: [64, 62, -62, 96],
  rw: [30, -6, 0],
  rf: [66, 18],
  rc: [6, 12],
  lc: [-3, 2]
}, "hit"), keyframe(.282, {
  L: [22, 63, -40, 98]
}), keyframe(.32, {
  hip: [6 * side, -11, 2],
  pel: [16, 8 * side, 11 * side],
  sp: [11, 12, 7 * side],
  hd: [0, 4 * side, 0]
}), keyframe(.42, {
  hip: [1 * side, -8, 0],
  pel: [16, 2 * side, 2 * side],
  sp: [12, 3, 1 * side],
  hd: [0, 0, 0],
  R: [48, 42, -34, 78],
  rf: [30, 0],
  rc: [0, 4],
  lc: [0, 0]
})], [ballKey(0, "R", [-24.5, 44, 12], {
  n: [-.35, 1, -.2]
}), ballKey(.036, "R", [-23, 35.5, 15], {
  n: [-.7, .75, -.2]
}), ballArcKey(.052, [-20.5, 33.5, 25.5]), ballBounceKey(.096, 1.5, 34), ballKey(.16, "L", [16.5, 34, 30.5], {
  m: [.8, .65, -.15]
}), ...dribbleExit("L", .16, [20.5, 42.5, 21], [25, 46, 20.5], [31, 21])], {
  face: "grit",
  beats: [.185],
  steps: [leadTrickStep(side, .02, .17, 27, 6, 20, 9), trailTrickStep(side, .162, .352, -13, -3, -10, 5)],
  suits: (first, second) => 3 * beginnerHandle(second) * speedPreference(first, .8, 1.2, 1) * trickPreference(second, "shove") * (.6 + .6 * second.style.heavy + .4 * first.oppNear)
});
const swayCross = side => buildTrick("cross:sway", side, [keyframe(0, {
  hip: [-5 * side, -6, 0],
  pel: [5, -12 * side, -3 * side],
  sp: [4, -16, -10 * side],
  hd: [-4, 4 * side, 0],
  L: [16, 34, -6, 34],
  R: [34, 40, 0, 36],
  lc: [2, 0]
}), keyframe(.054, {
  R: [6, 34, 0, 62]
}), keyframe(.1, {
  hip: [5 * side, -9, 1],
  pel: [5, 4 * side, -14 * side]
}), keyframe(.14, {
  sp: [6, -10, -14 * side],
  hd: [-6, 10 * side, 6 * side]
}), keyframe(.16, {
  L: [11, 38, 6, 60]
}), keyframe(.22, {
  hip: [9 * side, -7, 3],
  pel: [6, 14 * side, 5 * side]
}, "out"), keyframe(.25, {
  R: [-26, 34, 4, 22],
  rw: [10, -20, 0],
  rf: [14, -16],
  rc: [-2, -8]
}, "out"), keyframe(.28, {
  sp: [2, 24, 17 * side],
  hd: [-8, 8 * side, 2 * side],
  L: [4, 40, -8, 60]
}, "out"), keyframe(.42, {
  hip: [2 * side, -6, 0],
  pel: [11, 3 * side, 3 * side],
  sp: [7, 6, 5 * side],
  hd: [-2, 2 * side, 0],
  R: [22, 28, -14, 52],
  rf: [16, -10],
  rc: [0, 0],
  lc: [0, 0]
})], [ballKey(0, "R", [-21.5, 59.5, 1], {
  n: [-.5, .95, -.2]
}), ballKey(.036, "R", [-20, 54.5, 8.5], {
  n: [-.75, .7, -.2]
}), ballArcKey(.054, [-16.5, 49, 13.5]), ballBounceKey(.096, 7, 31.5), ballKey(.16, "L", [24.5, 38.5, 25.5], {
  m: [.75, .65, -.15]
}), ballKey(.225, "L", [26.5, 56, 11], {
  m: [.7, .75, .1]
}), ballKey(.283, "L", [24.5, 48.5, 14], {
  m: [.3, 1, -.05]
}), ballArcKey(.298, [26.8, 39.5, 13.5]), ballBounceKey(.377, 34, 21), ballKey(.5, "L", [22, 38, 15], {
  m: [.2, 1, -.1]
})], {
  face: "smug",
  steps: [leadTrickStep(side, .03, .2, 22, 6, 18, 4), trailTrickStep(side, .172, .362, -9, 3, -8, 4)],
  suits: (first, second) => trickPreference(second, "sway") * (1 - beginnerHandle(second)) * speedPreference(first, 1.1, .7, 0) * (.5 + .8 * first.tired + (second.style.idle === "cool" || second.style.idle === "loose" ? .7 : 0)) * (1 - .7 * first.oppNear) * (first.chain > 1 ? .6 : 1)
});

export { buildCrossoverPose, carefulCross, flowCross, shoveCross, skateCross, snapCross, splitCross, strideCross, swayCross }
