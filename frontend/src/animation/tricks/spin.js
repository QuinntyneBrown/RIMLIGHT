// Trick tracks, dribble variants and stage poses. See issues 069.

import { createScriptedStep } from '../steps.js'
import { beginnerHandle, buildTrick, comboIntensity, expertHandle, flairWeight, rotateBallKey, trickPreference } from './compose.js'
import { keyframe, motionSmoothstep } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'

const spinSteps = (side, lift = 6) => side > 0 ? [createScriptedStep("L", 0, .08, 7, 13, -46, 3), createScriptedStep("R", .075, .29, 15, 6, -205, lift, 40, 0, -1), createScriptedStep("L", .27, .46, 16, 3, -338, lift - 1, 34, 0, -1), createScriptedStep("R", .45, .62, -11, 2, -360, 5, 34, 0, -1)] : [createScriptedStep("R", 0, .08, -7, 13, 46, 3), createScriptedStep("L", .075, .29, -15, 6, 205, lift, 40, 0, 1), createScriptedStep("R", .27, .46, -16, 3, 338, lift - 1, 34, 0, 1), createScriptedStep("L", .45, .62, 11, 2, 360, 5, 34, 0, 1)];
const spinDribble = side => {
  const apply = value => -value * side;
  return buildTrick("spin", side, [keyframe(0, {
    hip: [-3 * side, -12, 1],
    pel: [20, apply(4), -8 * side],
    sp: [13, 8 * side, -5 * side],
    hd: [-4, 0, 0],
    L: [54, 32, -32, 78],
    R: [22, 34, 0, 26]
  }), keyframe(.07, {
    hip: [-2 * side, -16, 0],
    pel: [23, apply(20), -6 * side],
    sp: [15, 16 * side, -3 * side],
    lc: [3, 8]
  }), keyframe(.153, {
    R: [-22, 38, -1, 64]
  }), keyframe(.2, {
    hip: [1 * side, -17, -2],
    pel: [17, apply(120), 4],
    sp: [11, -18 * side, 4],
    hd: [-6, 0, 0],
    L: [30, 54, -16, 84],
    R: [-12, 42, -8, 40],
    lf: [40, 6]
  }), keyframe(.34, {
    hip: [2 * side, -15, -1],
    pel: [18, apply(243), 6],
    sp: [12, -16 * side, 5],
    L: [-28, 41, 7, 90],
    R: [16, 62, 8, 58]
  }), keyframe(.46, {
    hip: [5 * side, -14, 2],
    pel: [24, apply(340), 11 * side],
    sp: [15, -5 * side, 8 * side],
    hd: [-3, 0, 3 * side],
    R: [44, 28, -28, 74],
    rw: [30, -10, 0],
    rf: [30, -2],
    lc: [0, 2],
    L: [-22, 34, 9, 78]
  }, "out"), keyframe(.55, {
    hip: [4 * side, -11, 2],
    pel: [22, apply(358), 7 * side],
    sp: [14, 0, 5 * side]
  }), keyframe(.62, {
    hip: [0, -9, -1],
    pel: [18, apply(360), 0],
    sp: [12, 0, 0],
    hd: [0, 0, 0],
    lc: [0, 0]
  })], [ballKey(0, "R", [-28.5, 44, 17.5], {
    n: [-.6, .85, 0]
  }), rotateBallKey(apply(40), ballKey(.11, "R", [-28, 46.5, 19.5], {
    n: [-.85, .5, .25]
  })), rotateBallKey(apply(76), ballArcKey(.153, [-26, 28, 1.5])), rotateBallKey(apply(120), ballBounceKey(.204, -22.5, 7)), rotateBallKey(apply(243), ballKey(.34, "L", [22.5, 36.5, 10.5], {
    m: [.7, .75, .1]
  })), rotateBallKey(apply(313), ballKey(.41, "L", [23, 40, 11], {
    m: [.45, .95, 0]
  })), rotateBallKey(apply(338), ballArcKey(.462, [27, 35, 13])), ballBounceKey(.557, 21, 15), ballKey(.68, "L", [21, 38, 13], {
    m: [.2, 1, -.1]
  })], {
    planted: true,
    face: "grit",
    suits: (first, second) => 1 + .6 * first.oppNear + .4 * beginnerHandle(second),
    steps: spinSteps(side)
  }, .1);
};
const tallSpin = side => {
  const apply = value => -value * side;
  return buildTrick("spin:tall", side, [keyframe(0, {
    hip: [-3 * side, -9, 1],
    pel: [15, apply(-6), -8 * side],
    sp: [9, -4 * side, -6 * side],
    hd: [-4, 6 * side, 0],
    L: [48, 60, -6, 40],
    R: [26, 38, 0, 30]
  }), keyframe(.08, {
    hip: [-1 * side, -12, 0],
    pel: [17, apply(22), -4 * side],
    sp: [10, 18 * side, 0],
    L: [30, 78, 6, 28],
    lc: [5, 4]
  }), keyframe(.2, {
    hip: [0, -6, 0],
    pel: [4, apply(118), 3],
    sp: [-3, -14 * side, 3],
    hd: [-5, 0, 0],
    L: [34, 60, 0, 64],
    R: [-8, 52, 0, 20],
    lc: [6, 0],
    rc: [6, 0]
  }), keyframe(.33, {
    hip: [1 * side, -2.5, 1],
    pel: [-3, apply(236), 0],
    sp: [-9, -20 * side, 0],
    hd: [-7, -8 * side, 4],
    R: [22, 88, 14, 22],
    rw: [30, -16, 0],
    rf: [8, -26],
    L: [-3, 34, 5, 45],
    lc: [9, 2],
    rc: [7, 0]
  }, "out"), keyframe(.45, {
    hip: [4 * side, -7, 2],
    pel: [8, apply(336), 9 * side],
    sp: [-1, -8 * side, 8 * side],
    hd: [-6, 4 * side, 7 * side],
    R: [34, 64, 0, 34],
    lc: [3, 2],
    rc: [3, 0]
  }), keyframe(.49, {
    L: [-30, 39, 12, 102]
  }), keyframe(.54, {
    hip: [4 * side, -10, 2],
    pel: [17, apply(357), 8 * side],
    sp: [9, 0, 5 * side],
    hd: [-3, 0, 3 * side],
    R: [38, 40, -16, 56]
  }), keyframe(.62, {
    hip: [0, -8, 0],
    pel: [16, apply(360), 0],
    sp: [10, 0, 0],
    hd: [0, 0, 0],
    rf: [16, -14],
    lc: [0, 0],
    rc: [0, 0]
  })], [ballKey(0, "R", [-29, 54.5, 13], {
    n: [-.6, .85, 0]
  }), rotateBallKey(apply(40), ballKey(.105, "R", [-29.5, 46.5, 14.5], {
    n: [-.8, .6, .2]
  })), rotateBallKey(apply(74), ballArcKey(.15, [-25, 35, 7.5])), rotateBallKey(apply(118), ballBounceKey(.204, -23.5, 8.5)), rotateBallKey(apply(236), ballKey(.335, "L", [23.5, 44.5, 10.5], {
    m: [.75, .6, .1]
  })), rotateBallKey(apply(310), ballKey(.415, "L", [20.5, 56, 13.5], {
    m: [.75, .65, .15]
  })), rotateBallKey(apply(346), ballKey(.475, "L", [24.5, 48.5, 14], {
    m: [.35, 1, -.1]
  })), rotateBallKey(apply(352), ballArcKey(.49, [25.5, 42, 15.5])), ballBounceKey(.557, 23.5, 17.5), ballKey(.68, "L", [21, 40, 14], {
    m: [.2, 1, -.1]
  })], {
    planted: true,
    face: [[0, "focus"], [.3, "smug"]],
    steps: spinSteps(side, 17),
    suits: (first, second) => trickPreference(second, "tall spin") * (1 - .8 * beginnerHandle(second)) * (.4 + .9 * flairWeight(second) + .6 * comboIntensity(first)) * (1 - .6 * first.oppNear)
  }, .1);
};
const kiteSpin = side => {
  const apply = value => -value * side;
  return buildTrick("spin:kite", side, [keyframe(0, {
    hip: [-5 * side, -14, 2],
    pel: [23, apply(-4), -13 * side],
    sp: [15, -8 * side, -9 * side],
    hd: [-6, 6 * side, -4 * side],
    L: [50, 46, -24, 66],
    R: [20, 46, 0, 16],
    lc: [2, 6]
  }), keyframe(.08, {
    hip: [-3 * side, -19, 2],
    pel: [25, apply(24), -10 * side],
    sp: [17, 22 * side, -8 * side],
    hd: [-10, 0, 0],
    L: [22, 64, -4, 54]
  }), keyframe(.148, {
    R: [-11, 56, -7, 42]
  }), keyframe(.2, {
    hip: [0, -20, -2],
    pel: [22, apply(130), -5],
    sp: [14, 16 * side, -6],
    hd: [-12, 0, 0],
    L: [-8, 54, 0, 60],
    R: [12, 58, -8, 52],
    rc: [4, 6],
    rf: [10, -20]
  }), keyframe(.3, {
    R: [-4, 70, 0, 52]
  }), keyframe(.34, {
    hip: [3 * side, -18, 0],
    pel: [20, apply(256), 4],
    sp: [12, -22 * side, 4],
    hd: [-8, 0, 0],
    L: [-16, 44, -19, 72]
  }), keyframe(.42, {
    R: [-22, 82, 6, 16],
    rw: [34, -24, 0],
    rf: [6, -26],
    rc: [6, -6]
  }, "out"), keyframe(.46, {
    hip: [9 * side, -17, 3],
    pel: [18, apply(344), 20 * side],
    sp: [10, -6 * side, 15 * side],
    hd: [-8, 0, 2 * side],
    lc: [0, 4],
    L: [-28, 59, 1, 97]
  }, "out"), keyframe(.55, {
    hip: [6 * side, -13, 3],
    pel: [18, apply(359), 12 * side],
    sp: [12, 0, 8 * side],
    hd: [-4, 0, 2 * side],
    R: [22, 40, -14, 56],
    rf: [14, -14],
    rc: [0, 0]
  }), keyframe(.62, {
    hip: [1 * side, -10, 0],
    pel: [19, apply(360), 1 * side],
    sp: [13, 0, 0],
    hd: [0, 0, 0]
  })], [ballKey(0, "R", [-30, 49, 7], {
    n: [-.6, .85, 0]
  }), rotateBallKey(apply(30), ballKey(.1, "R", [-29.5, 32.5, 7], {
    n: [-.8, .6, .2]
  })), rotateBallKey(apply(64), ballArcKey(.148, [-29, 26, 8])), rotateBallKey(apply(104), ballBounceKey(.204, -27.5, 12)), rotateBallKey(apply(262), ballKey(.34, "L", [19.5, 30, 10.5], {
    m: [.7, .75, .1]
  })), rotateBallKey(apply(328), ballKey(.41, "L", [24, 41.5, 11], {
    m: [.6, .85, 0]
  })), rotateBallKey(apply(348), ballArcKey(.462, [28, 41.5, 19.5])), ballBounceKey(.557, 27.5, 19), ballKey(.68, "L", [21, 36, 15], {
    m: [.2, 1, -.1]
  })], {
    planted: true,
    face: "grit",
    steps: spinSteps(side, 5),
    suits: (first, second) => trickPreference(second, "kite spin") * (.4 + .8 * expertHandle(second)) * (.7 + .5 * motionSmoothstep(2, 5, first.speed))
  }, .1);
};
const sweepSpin = side => {
  const apply = value => -value * side;
  return buildTrick("spin:sweep", side, [keyframe(0, {
    hip: [-4 * side, -13, 1],
    pel: [26, apply(-4), -10 * side],
    sp: [17, -6 * side, -8 * side],
    hd: [-10, 4 * side, 0],
    L: [48, 40, -20, 60],
    R: [22, 38, 0, 24],
    lc: [0, 6]
  }), keyframe(.09, {
    hip: [-2 * side, -21, 0],
    pel: [33, apply(26), -6 * side],
    sp: [21, 18 * side, -5 * side],
    hd: [-16, 0, 0],
    L: [30, 50, -6, 50]
  }), keyframe(.15, {
    R: [-6, 50, -4, 46]
  }), keyframe(.2, {
    hip: [1 * side, -26, -2],
    pel: [36, apply(126), 0],
    sp: [24, 8 * side, -4],
    hd: [-20, 0, 0],
    L: [10, 58, 0, 52],
    R: [38, 40, 0, 10],
    rw: [20, -50, 0],
    rf: [4, -24]
  }), keyframe(.31, {
    R: [40, 48, 0, 8]
  }), keyframe(.34, {
    hip: [2 * side, -25, 0],
    pel: [34, apply(250), 2],
    sp: [22, -16 * side, 2],
    hd: [-18, 0, 0],
    L: [-8, 44, -10, 70]
  }), keyframe(.46, {
    hip: [6 * side, -19, 3],
    pel: [27, apply(342), 14 * side],
    sp: [17, -4 * side, 10 * side],
    hd: [-10, 0, 3 * side],
    R: [26, 74, 0, 18],
    rw: [30, -12, 0],
    rf: [16, -14],
    L: [-24, 48, 4, 88],
    lc: [0, 2]
  }, "out"), keyframe(.55, {
    hip: [4 * side, -13, 2],
    pel: [22, apply(358), 9 * side],
    sp: [14, 0, 6 * side],
    R: [40, 40, -18, 60]
  }), keyframe(.62, {
    hip: [0, -10, -1],
    pel: [19, apply(360), 0],
    sp: [13, 0, 0],
    hd: [0, 0, 0],
    lc: [0, 0]
  })], [ballKey(0, "R", [-32.5, 54.5, 9], {
    n: [-.6, .85, 0]
  }), rotateBallKey(apply(30), ballKey(.1, "R", [-32, 32.5, 8], {
    n: [-.8, .6, .2]
  })), rotateBallKey(apply(64), ballArcKey(.148, [-29, 22, 8])), rotateBallKey(apply(104), ballBounceKey(.204, -25, 11.5)), rotateBallKey(apply(262), ballKey(.34, "L", [20.5, 26.5, 11], {
    m: [.7, .75, .1]
  })), rotateBallKey(apply(328), ballKey(.41, "L", [24.5, 36.5, 12.5], {
    m: [.6, .85, 0]
  })), rotateBallKey(apply(348), ballArcKey(.462, [28, 34.5, 17])), ballBounceKey(.557, 27, 18), ballKey(.68, "L", [21, 35, 15], {
    m: [.2, 1, -.1]
  })], {
    planted: true,
    face: "grit",
    steps: spinSteps(side, 3),
    suits: (first, second) => trickPreference(second, "sweep spin") * (.3 + .8 * expertHandle(second)) * (1 - .6 * second.style.heavy) * (.7 + .6 * first.oppNear) * motionSmoothstep(2.02, 1.88, second.def.body.height)
  }, .1);
};

export { kiteSpin, spinDribble, sweepSpin, tallSpin }
