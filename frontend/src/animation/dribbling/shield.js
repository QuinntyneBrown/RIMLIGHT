// Individual style, gestures, samples and blending. See issues 065.

import { dribbleCurve } from '../poses.js'
import { makeDribblePattern, poseOffsetter } from './patterns.js'
import { backDribbleBase, dribbleWeights, lowDribbleBase } from './bases.js'
import { keyframe, motionSmoothstep, motionUnit } from '../../motion/decoder.js'

const backRides = [dribbleCurve({
  c: [-16, 27, 29],
  a: [-17, 34.5, 26.5],
  r: [-15.5, 26, 30],
  on: [.18, .24],
  at: .06,
  dip: .75
}), dribbleCurve({
  c: [-18.5, 26, 27],
  a: [-20.5, 33, 23],
  r: [-17.5, 25.5, 28],
  on: [.18, .23],
  at: .06,
  dip: .75
})];
// Fade eight low dribbles by 1 − oppBack while weighting “knock” and “peek” by oppBack as the defender moves behind the athlete.
function buildShieldDribbles(persona) {
  const offsetLowPose = poseOffsetter(lowDribbleBase);
  const offsetBackPose = poseOffsetter(backDribbleBase);
  const makeLowDribble = makeDribblePattern(lowDribbleBase, 4);
  const makeBackDribble = makeDribblePattern(backDribbleBase, 3);
  const quirkWeight = dribbleWeights(persona);
  const style = persona.style;
  const handle = persona.def.stats.handle;
  const handleWeight2 = motionSmoothstep(50, 85, handle);
  const lowHandle = 1 - motionSmoothstep(36, 60, handle);
  const flairWeight2 = motionUnit((style.flair - .8) * 2.2);
  const bounceWeight = motionUnit(style.bounce - .5);
  const creepWeight = quirkWeight("creep", 1);
  const askWeight = quirkWeight("ask", 1) * (1 - lowHandle * .6);
  const sweepWeight = quirkWeight("sweep", 1) * handleWeight2;
  const tugWeight = quirkWeight("tug", .9);
  const stareWeight = quirkWeight("stare", style.idle === "cool" || style.idle === "proud" ? 1.3 : .6) * (1 - lowHandle);
  const sinkWeight = quirkWeight("sink", bounceWeight) * handleWeight2;
  const baitWeight = quirkWeight("bait", .8 + .4 * flairWeight2) * (1 - lowHandle);
  const grindWeight = lowHandle * 2.4;
  const peekWeight = quirkWeight("peek", .8);
  const frontWeight = value => 1 - value.oppBack;
  return [makeLowDribble("creep", [dribbleCurve({
    c: [-23, 25, 14],
    a: [-26, 32.5, 8],
    r: [-23, 24, 14],
    on: [.18, .24],
    at: .06,
    dip: .8
  }), dribbleCurve({
    c: [-18, 25, 21],
    a: [-18.5, 32, 19],
    r: [-19, 24, 20],
    on: [.18, .22],
    at: .05,
    dip: .8
  }), dribbleCurve({
    c: [-23, 26, 13],
    a: [-26, 34, 7],
    r: [-23, 25, 14],
    on: [.18, .25],
    at: .07,
    dip: .8
  })], 1.1, [["L", 0, 17, 8, 14], ["R", 0, 17, -6, 26], ["R", .6, 20, -1, 30], ["L", 1.55, 19, 13, 6]], [keyframe(0, offsetLowPose({
    hip: [6, .5, 0],
    pel: [0, -10, 5],
    sp: [-2, -10, -9],
    hd: [0, 0, 4],
    L: [68, 22, -44, 46],
    lw: [24, -16, 0],
    lc: [5, 9]
  })), keyframe(.5, offsetLowPose({
    hip: [1, -3.5, .5]
  })), keyframe(.95, offsetLowPose({
    hip: [-6.5, 1, 0],
    pel: [0, 10, -6]
  })), keyframe(1.05, offsetLowPose({
    sp: [4, 13, 8],
    hd: [0, 0, -4],
    L: [30, 60, -20, 78],
    lw: [30, -8, 0],
    lc: [2, -3]
  })), keyframe(1.5, offsetLowPose({
    hip: [0, -4, .5]
  })), keyframe(1.95, offsetLowPose({
    hip: [6.5, 0, 0],
    pel: [1, -13, 6]
  })), keyframe(2.1, offsetLowPose({
    sp: [-3, -14, -10],
    hd: [0, 0, 5],
    L: [72, 26, -40, 34],
    lc: [6, 10]
  })), keyframe(2.55, offsetLowPose({
    hip: [4, -3, 0]
  }))], value => creepWeight * frontWeight(value)), makeLowDribble("ask", [dribbleCurve({
    c: [-21, 26, 17],
    a: [-22, 32, 13],
    r: [-21, 25, 17],
    on: [.18, .23],
    at: .06,
    dip: .8
  }), dribbleCurve({
    c: [-22, 38, 15],
    a: [-25, 58, 7],
    r: [-22, 38, 15],
    on: [.24, .33],
    at: .1,
    n: [-.3, 0],
    dip: .6
  }), dribbleCurve({
    c: [-20, 23, 19],
    a: [-21, 28, 16],
    r: [-20.5, 22, 19],
    on: [.17, .21],
    at: .04,
    dip: .8
  })], 1, [["L", 0, 15, 8, 12], ["R", 0, 15, -6, 24], ["R", .95, 9, 0, 14], ["R", 1.72, 17, -8, 30], ["L", 1.92, 17, 13, 6]], [keyframe(0, offsetLowPose({
    hip: [1, -1.5, 0],
    pel: [1, -2, 0],
    sp: [2, -5, -3],
    L: [54, 40, -30, 74]
  })), keyframe(.62, offsetLowPose({
    hip: [.5, -.5, 0]
  })), keyframe(1.02, offsetLowPose({
    hip: [-2.5, 11, 1.5],
    pel: [-17, -2, -3],
    lc: [10, -5],
    rc: [10, -5]
  }), "out"), keyframe(1.14, offsetLowPose({
    sp: [-17, -7, 9],
    hd: [-3, 0, 9],
    L: [28, 46, 10, 88],
    lw: [-24, 6, 0],
    lf: [8, -20]
  }), "out"), keyframe(1.38, offsetLowPose({
    hip: [-2.5, 10, 1.5],
    pel: [-16, -3, -3],
    sp: [-16, -8, 8],
    L: [24, 42, 10, 92]
  })), keyframe(1.74, offsetLowPose({
    hip: [3, -4, -.5],
    pel: [4, -8, 3],
    lc: [4, 5],
    rc: [0, 0]
  }), "hit"), keyframe(1.86, offsetLowPose({
    sp: [6, -8, -5],
    hd: [0, 0, 0],
    L: [60, 36, -36, 64],
    lw: [24, -12, 0],
    lf: [16, -14]
  })), keyframe(2.45, offsetLowPose({
    hip: [2, -2, 0],
    pel: [2, -5, 2]
  }))], value => askWeight * frontWeight(value) * (1 - value.oppNear * .5)), makeLowDribble("sweep", [dribbleCurve({
    c: [-20, 25, 18],
    a: [-26, 32, 12],
    r: [-19, 24.5, 19],
    on: [.19, .24],
    at: .05,
    n: [-.1, -.1],
    dip: .7
  }), dribbleCurve({
    c: [1, 25, 33],
    a: [4.5, 30, 32],
    r: [0, 24.5, 32],
    on: [.19, .22],
    at: .04,
    n: [.3, -.12],
    dip: .7
  })], .8, [["L", 0, 19, 6, 18], ["R", 0, 19, -3, 26], ["L", 1, 18, 13, 6]], [keyframe(0, offsetLowPose({
    hip: [6, 1, 0],
    pel: [-2, -13, 6],
    sp: [-3, -16, -9],
    hd: [0, 0, 5],
    L: [48, 40, -26, 52],
    lc: [5, 5]
  })), keyframe(.5, offsetLowPose({
    hip: [0, -3, .5]
  })), keyframe(1, offsetLowPose({
    hip: [-6.5, 0, .5],
    pel: [3, 10, -6],
    sp: [5, 20, 8],
    hd: [0, 0, -5],
    L: [-10, 70, -4, 34],
    lc: [2, -5]
  })), keyframe(1.5, offsetLowPose({
    hip: [0, -2.5, .5]
  }))], value => sweepWeight * frontWeight(value)), makeLowDribble("tug", [dribbleCurve({
    c: [-22, 25, 25],
    a: [-23, 31, 29],
    r: [-23, 25, 23],
    on: [.19, .21],
    at: .03,
    dip: .7
  }), dribbleCurve({
    c: [-26, 28, -4],
    a: [-28, 36, -10],
    r: [-26, 27, -3],
    on: [.2, .26],
    at: .05,
    n: [-.25, -.1],
    dip: .7
  })], 1, [["L", 0, 14, 15, 2], ["R", 0, 15, -7, 28], ["R", .96, 15.5, -18, 42]], [keyframe(0, offsetLowPose({
    hip: [0, -2, 4],
    pel: [6, 9, 0],
    sp: [5, 18, 1],
    hd: [-4, 0, 0],
    L: [-14, 34, -10, 80],
    lf: [34, 0],
    lc: [1, -6],
    rc: [-2, 9]
  })), keyframe(1.02, offsetLowPose({
    hip: [3, 2.5, -4],
    pel: [-8, -18, 4],
    sp: [-7, -18, -6],
    hd: [2, 0, 6],
    L: [70, 34, -42, 56],
    lf: [12, -16],
    lc: [6, 10],
    rc: [4, -9]
  }))], value => tugWeight * frontWeight(value) * (.6 + .8 * value.oppNear)), makeLowDribble("stare", [dribbleCurve({
    c: [-23, 37, 10],
    a: [-25.5, 49, 4],
    r: [-23, 37, 10],
    on: [.21, .25],
    at: .06,
    n: [-.3, 0],
    dip: .6
  }), dribbleCurve({
    c: [-24, 38, 8],
    a: [-27, 51, 2],
    r: [-23, 36, 10],
    on: [.21, .27],
    at: .08,
    n: [-.3, 0],
    dip: .6
  }), dribbleCurve({
    c: [-21, 26, 18],
    a: [-22, 32, 14],
    r: [-21, 25, 18],
    on: [.18, .22],
    at: .05,
    dip: .8
  })], .7, [["L", .05, 9, 6, 6], ["R", .15, 9.5, -4, 24], ["R", 1.7, 17, -8, 30], ["L", 1.9, 17, 13, 6]], [keyframe(.1, offsetLowPose({
    hip: [-4, 9.5, 0],
    pel: [-20, -6, -3],
    hd: [-6, 0, 4]
  })), keyframe(.24, offsetLowPose({
    sp: [-20, -8, 8],
    L: [10, 14, 2, 26],
    lw: [16, 8, 0],
    lf: [28, 4],
    lc: [0, -4],
    rc: [5, -3]
  })), keyframe(.9, offsetLowPose({
    hip: [-5, 10.5, -.5],
    pel: [-22, -9, -4],
    sp: [-22, -10, 9],
    hd: [-9, 0, 7],
    L: [6, 18, 4, 18]
  })), keyframe(1.4, offsetLowPose({
    hip: [-4, 9, 0],
    pel: [-20, -8, -3],
    sp: [-20, -9, 8],
    hd: [-7, 0, 5]
  })), keyframe(1.78, offsetLowPose({
    hip: [3, -3, 1],
    pel: [4, -8, 3]
  }), "hit"), keyframe(1.92, offsetLowPose({
    sp: [6, -10, -5],
    hd: [0, 0, 0],
    L: [62, 38, -34, 62],
    lw: [24, -12, 0],
    lf: [14, -16],
    lc: [5, 7],
    rc: [0, 0]
  }), "hit"), keyframe(2.5, offsetLowPose({
    hip: [1, -1.5, .5]
  }))], value => stareWeight * frontWeight(value) * (1 - value.oppNear * .8) * (1 + .8 * value.fire)), makeLowDribble("sink", [dribbleCurve({
    c: [-18, 21, 25],
    a: [-19, 26, 23],
    r: [-18, 20.5, 25],
    on: [.17, .22],
    at: .05,
    dip: .7
  }), dribbleCurve({
    c: [-20, 21, 23],
    a: [-22, 27, 19],
    r: [-20, 20.5, 24],
    on: [.17, .24],
    at: .05,
    dip: .7
  }), dribbleCurve({
    c: [-17, 21, 27],
    a: [-17.5, 26, 26],
    r: [-18, 20.5, 26],
    on: [.17, .22],
    at: .05,
    dip: .7
  })], .5, [["L", 0, 20, 3, 26], ["R", 0, 20, 0, 30], ["L", 1.5, 19, 9, 16]], [keyframe(0, offsetLowPose({
    hip: [0, -6, 0],
    pel: [-6, 0, 0],
    sp: [2, 14, 12],
    hd: [-4, 0, -7],
    L: [6, 66, -4, 40],
    lw: [36, -16, 0],
    lf: [8, -20],
    lc: [12, 0],
    rc: [-4, 4],
    R: [44, 26, 0, 30]
  })), keyframe(.5, offsetLowPose({
    hip: [3.5, -5, 0],
    sp: [0, -14, -12],
    hd: [-4, 0, 7],
    lc: [-4, 6],
    rc: [10, -4]
  })), keyframe(1, offsetLowPose({
    hip: [-3.5, -7, 0],
    sp: [2, 16, 13],
    hd: [-4, 0, -8],
    L: [18, 74, -8, 26],
    lc: [13, -2],
    rc: [-4, 5]
  })), keyframe(1.5, offsetLowPose({
    hip: [3, -5, .5],
    sp: [0, -16, -13],
    hd: [-4, 0, 8],
    lc: [-4, 7],
    rc: [11, -5]
  })), keyframe(2.1, offsetLowPose({
    hip: [0, -7, 1],
    pel: [-4, 0, 0],
    sp: [6, 8, 6],
    hd: [-6, 0, -3],
    L: [0, 62, 0, 48],
    lc: [4, 0],
    rc: [2, 0]
  }))], value => sinkWeight * frontWeight(value) * (1 - value.oppNear * .5) * (1 - value.tired * .8)), makeLowDribble("bait", [dribbleCurve({
    c: [-19, 30, 33],
    a: [-19.5, 39, 34],
    r: [-20, 30, 29],
    on: [.2, .26],
    at: .06,
    n: [-.2, -.1],
    dip: .6
  }), dribbleCurve({
    c: [-26, 27, -5],
    a: [-28.5, 35, -12],
    r: [-26, 26, -4],
    on: [.2, .25],
    at: .05,
    n: [-.25, -.1],
    dip: .7
  }), dribbleCurve({
    c: [-26, 26, 0],
    a: [-28, 32, -4],
    r: [-24, 25, 6],
    on: [.18, .22],
    at: .04,
    n: [-.25, -.1],
    dip: .7
  })], .9, [["L", 0, 14, 13, 2], ["R", 0, 14, -7, 26], ["R", .9, 15.5, -20, 46], ["L", 2.4, 15, 8, 12]], [keyframe(0, offsetLowPose({
    hip: [-2, 3, 5],
    pel: [3, 12, -2],
    hd: [-6, 0, 3]
  })), keyframe(.12, offsetLowPose({
    sp: [4, 22, 4],
    L: [-22, 40, 0, 62],
    lw: [10, 6, 0],
    lf: [30, 0],
    lc: [2, -8],
    rc: [0, 12],
    R: [66, 20, 0, 12]
  })), keyframe(.6, offsetLowPose({
    hip: [-1, 1, 4]
  })), keyframe(.98, offsetLowPose({
    hip: [5, -2, -4],
    pel: [-2, -26, 4],
    hd: [0, 0, 8]
  }), "hit"), keyframe(1.1, offsetLowPose({
    sp: [2, -26, -5],
    L: [78, 26, -46, 44],
    lw: [24, -18, 0],
    lf: [10, -18],
    lc: [7, 12],
    rc: [4, -10],
    R: [-12, 34, -6, 52]
  }), "hit"), keyframe(1.9, offsetLowPose({
    hip: [4, -3.5, -3],
    pel: [0, -22, 4],
    sp: [4, -22, -4],
    L: [66, 34, -40, 60],
    hd: [0, 0, 5]
  })), keyframe(2.5, offsetLowPose({
    hip: [1, 0, 1],
    pel: [1, -4, 0],
    sp: [2, 0, 0],
    R: [24, 28, 0, 50]
  }))], value => baitWeight * frontWeight(value) * (.7 + .5 * value.fire)), makeLowDribble("grind", [dribbleCurve({
    c: [-24, 35, 8],
    a: [-26, 43, 5],
    r: [-24, 34, 9],
    on: [.15, .15],
    at: .02,
    n: [-.1, -.05],
    dip: .4
  }), dribbleCurve({
    c: [-22, 34, 13],
    a: [-23, 40, 11],
    r: [-22.5, 33, 13],
    on: [.14, .15],
    at: .02,
    n: [-.1, -.05],
    dip: .4
  }), dribbleCurve({
    c: [-25, 36, 7],
    a: [-27, 45, 3],
    r: [-24.5, 35, 8],
    on: [.15, .16],
    at: .02,
    n: [-.1, -.05],
    dip: .4
  })], .8, [["L", 0, 17, 3, 24], ["R", 0, 17, -1, 28], ["R", 1.1, 18, 4, 32], ["L", 2.2, 18, 8, 20]], [keyframe(0, offsetLowPose({
    hip: [3.5, 7, 0],
    pel: [-7, -16, 4],
    sp: [-4, -10, -5],
    hd: [10, -24, 0],
    L: [50, 62, -24, 58],
    lc: [7, 6],
    look: .4
  })), keyframe(.7, offsetLowPose({
    hd: [0, 0, 0],
    look: .95
  }), "out"), keyframe(1.2, offsetLowPose({
    hip: [-3.5, 5.5, 0],
    pel: [-6, -6, -3],
    sp: [-2, 2, 4],
    L: [38, 70, -18, 70],
    lc: [4, 0]
  })), keyframe(1.8, offsetLowPose({
    hd: [12, -26, 0],
    look: .35
  }), "out"), keyframe(2.3, offsetLowPose({
    hip: [2, 5, .5],
    sp: [-3, -6, -2]
  })), keyframe(2.6, offsetLowPose({
    hd: [2, 0, 0],
    look: .9
  }), "out")], value => grindWeight * frontWeight(value)), makeBackDribble("knock", [backRides[0], backRides[1], backRides[0], backRides[1]], 1, [["L", 0, 16, 2, 14], ["R", 0, 17, 0, 22], ["R", .95, 15, -10, 24], ["R", 2, 17, -1, 20], ["R", 2.95, 15, -11, 26], ["L", 3.4, 16, -2, 16]], [keyframe(0, offsetBackPose({
    hip: [0, 0, 0],
    pel: [0, 0, 0],
    sp: [0, 0, 0]
  })), keyframe(.75, offsetBackPose({
    hip: [-1.5, -2, 2.5],
    pel: [3, 0, -2]
  }), "push"), keyframe(1.05, offsetBackPose({
    hip: [3.5, 1, -4.5],
    pel: [-6, 6, 4],
    sp: [3, 4, 3],
    L: [-34, 66, 14, 84]
  }), "hit"), keyframe(1.6, offsetBackPose({
    hip: [2, 0, -2.5],
    pel: [-3, 3, 2],
    sp: [1, 0, 0],
    L: [-24, 58, 12, 94]
  })), keyframe(2.75, offsetBackPose({
    hip: [-1.5, -3, 2.5],
    pel: [4, -4, -2]
  }), "push"), keyframe(3.05, offsetBackPose({
    hip: [4, .5, -5],
    pel: [-7, 8, 5],
    sp: [4, 6, 4],
    L: [-36, 70, 14, 80]
  }), "hit"), keyframe(3.6, offsetBackPose({
    hip: [1.5, 0, -2],
    L: [-24, 58, 12, 94]
  }))], value => value.oppBack), makeBackDribble("peek", [backRides[0], backRides[0], backRides[1], backRides[1]], 1, [["L", 0, 15, 4, 12], ["R", 0, 16, -2, 22], ["L", 1.55, 14, 11, 0], ["L", 2.95, 16, 2, 16]], [keyframe(0, offsetBackPose({
    hip: [0, 1, 0],
    pel: [0, 0, 0],
    sp: [0, 0, 0],
    hd: [0, 0, 0],
    look: 1
  })), keyframe(1.4, offsetBackPose({
    hd: [0, -58, 4],
    look: .05
  }), "out"), keyframe(1.65, offsetBackPose({
    hip: [-2.5, 0, 0],
    pel: [0, -16, -3],
    sp: [-2, -20, -2],
    L: [-10, 44, 4, 90]
  }), "out"), keyframe(2.4, offsetBackPose({
    hd: [0, -52, 4],
    sp: [-2, -18, -2]
  })), keyframe(2.9, offsetBackPose({
    hd: [0, 0, 0],
    look: 1
  }), "out"), keyframe(3.2, offsetBackPose({
    hip: [1, -1, -1],
    pel: [0, 3, 1],
    sp: [2, 3, 2],
    L: [-26, 60, 12, 92]
  }))], value => peekWeight * value.oppBack)];
}

export { buildShieldDribbles }
