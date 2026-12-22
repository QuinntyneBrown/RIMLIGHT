// Individual style, gestures, samples and blending. See issues 065.

import { dribbleCurve } from '../poses.js'
import { bentOffArm, dribbleBases, dribbleWeights, relaxedOffArm, spreadOffArm } from './bases.js'
import { bounceLoop, makeDribblePattern, poseOffsetter, standardDribbleFeet } from './patterns.js'
import { headPitch, headYaw, hipY, keyframe, lazyClip, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, spinePitch, spineRoll } from '../../motion/decoder.js'
import { loadRecordedDribbles } from './recordings.js'

const poundRides = [dribbleCurve({
  c: [-21.5, 29, 16],
  a: [-22.5, 35.5, 12],
  r: [-21.5, 28, 16],
  on: [.19, .24],
  at: .07,
  dip: .8
}), dribbleCurve({
  c: [-22.5, 28, 14],
  a: [-24.5, 34, 8],
  r: [-22, 27, 15],
  on: [.18, .25],
  at: .08,
  dip: .85
}), dribbleCurve({
  c: [-20.5, 28, 19],
  a: [-21.5, 34.5, 15],
  r: [-21, 27, 18],
  on: [.19, .22],
  at: .06,
  dip: .8
})];
const dryRides = [dribbleCurve({
  c: [-20.5, 37, 15],
  a: [-21.5, 47, 11],
  r: [-20.5, 37, 15],
  on: [.2, .22],
  at: .04
}), dribbleCurve({
  c: [-22, 38, 12],
  a: [-24, 49, 8],
  r: [-22, 37, 13],
  on: [.2, .24],
  at: .05
})];
// Build 13 stationary dribbles from the idle stance, giving “pat” a larger weight for bigs than for other positions at the same handling rating below 60.
function buildStandingDribbles(persona) {
  const style = persona.style;
  const handle = persona.def.stats.handle;
  const basePose = dribbleBases[style.idle];
  const offsetPose = poseOffsetter(basePose);
  const makeDribble = makeDribblePattern(basePose, 3);
  const quirkWeight = dribbleWeights(persona);
  const lowHandle = 1 - motionSmoothstep(36, 60, handle);
  const highHandle = motionSmoothstep(66, 90, handle);
  const flairWeight2 = motionUnit((style.flair - .8) * 2.2);
  const stillness = value => 1 - motionSmoothstep(.5, 1.6, value.pace);
  const pressure = value => motionSmoothstep(4.2, 2.6, value.oppDist);
  const openSpace = value => motionSmoothstep(1.5, 3, value.oppDist) * (1 - value.oppNear);
  const energy = value => 1 - value.tired * .8;
  const poundWeight = quirkWeight("pound", 1);
  const floatWeight = quirkWeight("float", 1.1) * (1 - lowHandle * .8);
  const weaveWeight = quirkWeight("weave", 1.1) * (1 - lowHandle);
  const pullWeight = quirkWeight("pull", motionLerp(.5, 1.2, highHandle));
  const scanWeight = quirkWeight("scan", 1);
  const bopWeight = quirkWeight("bop", motionLerp(.4, 1.1, motionUnit(style.bounce - .6)));
  const jabWeight = quirkWeight("jab", 1);
  const rockWeight = quirkWeight("rock", motionLerp(.5, 1.1, motionUnit(style.sway - .6)));
  const dareWeight = quirkWeight("dare", .9) * flairWeight2;
  const lowWeight = quirkWeight("low", highHandle);
  const dryWeight = quirkWeight("dry", .35);
  const waveWeight = quirkWeight("wave", .6);
  const patWeight = lowHandle * (persona.def.pos === "BIG" ? 2.6 : 1.6);
  return [makeDribble("pound", poundRides, 1.5, [["L", 0, 15, 8, 14], ["R", 0, 15, -6, 20], ["R", 1.3, 17.5, -1, 28], ["L", 2.2, 13.5, 14, 6]], [keyframe(0, offsetPose({
    hip: [.5, -6, 0],
    pel: [7, -4, 0],
    sp: [4, -3, -2],
    ...bentOffArm
  })), keyframe(.55, {
    L: [58, 44, -34, 72]
  }), keyframe(1.05, offsetPose({
    hip: [2, -8, -.5],
    pel: [8, -9, 2],
    sp: [6, -7, -5],
    hd: [0, 0, 5]
  })), keyframe(1.5, {
    L: [47, 30, -46, 94]
  }), keyframe(2.05, offsetPose({
    hip: [-1.5, -7, .6],
    pel: [7, 1, -2],
    sp: [4, 3, 0],
    hd: [0, 0, -4]
  })), keyframe(2.4, {
    L: [56, 40, -38, 78]
  })], value => poundWeight * (.5 + 1.5 * value.oppNear + .5 * pressure(value))), makeDribble("float", [poundRides[0], poundRides[1], dribbleCurve({
    c: [-22, 41, 15],
    a: [-24.5, 62, 8],
    r: [-22, 43, 15],
    on: [.25, .33],
    at: .1,
    n: [-.3, -.05],
    dip: .6
  }), dribbleCurve({
    c: [-21, 28, 17],
    a: [-22, 33, 14],
    r: [-21.5, 26, 17],
    on: [.17, .22],
    dip: .85
  })], 1.1, [["L", 0, 13, 9, 10], ["R", 0, 14, -7, 20], ["R", 1.55, 8.5, 0, 12], ["L", 2.66, 15.5, 13, 6], ["R", 2.86, 15.5, -9, 28]], [keyframe(0, offsetPose({
    hip: [.5, -5, 0],
    pel: [6, -4, 0],
    sp: [4, -3, -2],
    hd: [0, 0, 0],
    ...bentOffArm,
    rc: [0, 0]
  })), keyframe(1.2, offsetPose({
    hip: [1.5, -7.5, 0],
    pel: [8, -7, 1],
    sp: [6, -5, -3]
  })), keyframe(1.62, offsetPose({
    hip: [0, -1, .5],
    L: [44, 40, -20, 80]
  })), keyframe(1.95, offsetPose({
    hip: [-1.5, 4.5, 1],
    pel: [-7, -3, 2],
    sp: [0, -4, 3],
    rc: [12, -5],
    lc: [11, -6]
  }), "out"), keyframe(2.08, offsetPose({
    sp: [-9, -8, 6],
    hd: [-7, 0, 11],
    L: [30, 44, 14, 88],
    lw: [-30, 6, 0],
    lf: [8, -20]
  }), "out"), keyframe(2.36, offsetPose({
    hip: [-1.5, 4, .5],
    pel: [-6, -4, 2],
    sp: [-8, -8, 6],
    hd: [-6, 0, 10],
    L: [27, 40, 12, 92]
  })), keyframe(2.7, offsetPose({
    hip: [1, -7, -.5],
    pel: [9, -6, 1],
    rc: [0, 2],
    lc: [2, 4]
  }), "hit"), keyframe(2.85, offsetPose({
    sp: [7, -4, -3],
    hd: [0, 0, 0],
    ...bentOffArm
  })), keyframe(3.4, offsetPose({
    hip: [.5, -6, 0],
    pel: [7, -5, 0]
  }))], value => floatWeight * (.4 + 1.6 * pressure(value) - .7 * value.oppNear + .4 * value.fire)), makeDribble("weave", [dribbleCurve({
    c: [-21, 31, 17],
    a: [-25.5, 38, 12],
    r: [-20, 31, 18],
    on: [.2, .24],
    at: .04,
    n: [-.1, -.1],
    dip: .7
  }), dribbleCurve({
    c: [0, 30, 31],
    a: [3.5, 36.5, 30],
    r: [-1, 30, 30],
    on: [.2, .23],
    at: .04,
    n: [.3, -.12],
    dip: .7
  }), dribbleCurve({
    c: [-23, 32, 15],
    a: [-29, 41, 8],
    r: [-22, 32, 16],
    on: [.22, .27],
    at: .06,
    n: [-.12, -.1],
    dip: .7
  }), dribbleCurve({
    c: [-1, 29, 32],
    a: [2, 35, 31],
    r: [-2, 29, 31],
    on: [.19, .2],
    at: .03,
    n: [.3, -.12],
    dip: .7
  })], .9, [["L", 0, 16, 6, 14], ["R", 0, 16, -2, 20], ["L", 1.05, 17.5, 11, 4], ["R", 2.05, 18.5, 4, 32], ["L", 3.1, 15, 3, 18]], [keyframe(0, offsetPose({
    hip: [3, -5, 0],
    pel: [6, -10, 3],
    sp: [5, -10, -5],
    hd: [0, 0, 3],
    L: [24, 50, -10, 58],
    lw: [32, -14, 0],
    lf: [10, -16],
    lc: [3, 0]
  })), keyframe(1, offsetPose({
    hip: [-4, -6, .5],
    pel: [7, 6, -4],
    sp: [7, 15, 3],
    hd: [0, 0, -4],
    L: [-6, 62, -4, 44]
  })), keyframe(2.05, offsetPose({
    hip: [4, -3.5, -.5],
    pel: [4, -14, 4],
    sp: [3, -14, -7],
    hd: [0, 0, 5],
    L: [34, 44, -16, 64]
  })), keyframe(3, offsetPose({
    hip: [-3.5, -6.5, .5],
    pel: [7, 7, -4],
    sp: [7, 14, 3],
    hd: [0, 0, -4],
    L: [-4, 60, -4, 48]
  }))], value => weaveWeight * (.6 + .9 * pressure(value) + .4 * value.fire) * motionLerp(.4, 1, stillness(value))), makeDribble("pull", [dribbleCurve({
    c: [-23, 31, 25],
    a: [-24, 37, 28],
    r: [-24, 31, 22],
    on: [.2, .22],
    at: .03,
    dip: .7
  }), dribbleCurve({
    c: [-26, 34, -4],
    a: [-27.5, 42, -6],
    r: [-25.5, 33, -2],
    on: [.21, .26],
    at: .05,
    n: [-.25, -.1],
    dip: .7
  }), dribbleCurve({
    c: [-22, 30, 26],
    a: [-23, 35, 29],
    r: [-24, 30, 23],
    on: [.2, .2],
    at: .02,
    dip: .7
  }), dribbleCurve({
    c: [-26, 36, -5],
    a: [-28, 45, -7],
    r: [-26, 34, -3],
    on: [.22, .28],
    at: .07,
    n: [-.25, -.1],
    dip: .7
  })], 1, [["L", 0, 12, 13, 4], ["R", 0, 13, -6, 24], ["R", .95, 14, -17, 40], ["R", 1.95, 13, -5, 22], ["R", 2.98, 14, -18, 42]], [keyframe(0, offsetPose({
    hip: [0, -5.5, 1.5],
    pel: [8, 4, 0],
    sp: [6, 12, 0],
    L: [-8, 32, -8, 84],
    lw: [16, 0, 0],
    lf: [34, 0],
    lc: [2, -6],
    rc: [-2, 9],
    R: [34, 26, 0, 44]
  })), keyframe(1.02, offsetPose({
    hip: [2.5, -4.5, -1.8],
    pel: [4, -16, 3],
    sp: [3, -16, -5],
    hd: [0, 0, 5],
    L: [54, 34, -42, 80],
    lw: [26, -14, 0],
    lf: [14, -16],
    lc: [4, 7],
    rc: [3, -9],
    R: [-14, 36, -6, 52]
  })), keyframe(2, offsetPose({
    hip: [-.5, -6.5, 2],
    pel: [9, 5, -1],
    sp: [7, 13, 1],
    hd: [0, 0, -2],
    L: [-12, 30, -8, 90],
    lf: [36, 0],
    lc: [2, -7],
    rc: [-2, 9],
    R: [34, 26, 0, 44]
  })), keyframe(3.06, offsetPose({
    hip: [3, -3, -2],
    pel: [2, -20, 4],
    sp: [0, -18, -6],
    hd: [-3, 0, 7],
    L: [60, 38, -40, 70],
    lf: [12, -16],
    lc: [5, 8],
    rc: [5, -10],
    R: [-18, 36, -6, 50]
  }))], value => pullWeight * (.7 + .8 * value.oppNear)), makeDribble("scan", [dribbleCurve({
    c: [-21, 43, 12],
    a: [-22, 55, 8],
    r: [-21, 43, 13],
    on: [.21, .24],
    at: .05,
    n: [-.3, 0]
  }), dribbleCurve({
    c: [-20, 42, 16],
    a: [-20.5, 53, 13],
    r: [-21, 41, 14],
    on: [.2, .22],
    at: .03
  }), dribbleCurve({
    c: [-23, 44, 9],
    a: [-25, 58, 4],
    r: [-22, 43, 11],
    on: [.22, .26],
    at: .07,
    n: [-.35, 0]
  })], .6, [["L", 0, 8, 3, 14], ["R", 0, 8.5, -2, 18], ["R", 1.65, 11, 5, 34], ["L", 2.5, 9, -3, 20]], [keyframe(0, offsetPose({
    hip: [-2.5, 3.5, .5],
    pel: [-5, 0, -3],
    sp: [-4, 2, 4],
    hd: [0, 6, 0],
    ...relaxedOffArm,
    look: .7
  })), keyframe(.5, offsetPose({
    hd: [-2, 40, 4],
    look: .12
  }), "out"), keyframe(.7, offsetPose({
    sp: [-5, 12, 4],
    L: [-4, 15, 4, 24]
  })), keyframe(1.25, offsetPose({
    hip: [-2, 3, .5],
    hd: [0, 34, 2]
  })), keyframe(1.75, offsetPose({
    hd: [-3, -34, -4]
  }), "out"), keyframe(1.95, offsetPose({
    hip: [2.5, 4, 0],
    pel: [-5, -7, 4],
    sp: [-4, -11, -4],
    L: [8, 12, 0, 26]
  })), keyframe(2.55, offsetPose({
    hd: [0, -28, -3],
    look: .2
  }))], value => scanWeight * (.15 + 1.6 * openSpace(value) + .5 * value.tired)), makeDribble("bop", [dribbleCurve({
    c: [-20.5, 33, 15],
    a: [-22, 42, 11],
    r: [-20.5, 33, 15],
    on: [.2, .22],
    at: .04,
    dip: .65
  }), dribbleCurve({
    c: [-23, 33, 14],
    a: [-26, 43, 9],
    r: [-22.5, 33, 14],
    on: [.2, .24],
    at: .05,
    dip: .65
  })], .2, [["L", 0, 9, 4, 10], ["R", 0, 9.5, -2, 14], ["R", .5, 14, -6, 24], ["L", 1.5, 14, 9, 14]], [keyframe(0, offsetPose({
    hip: [1.5, -5, -.5],
    pel: [6, -5, 0],
    sp: [5, -6, -2],
    hd: [0, 0, 0],
    L: [12, 30, -12, 104],
    lw: [20, 0, 0],
    lf: [40, 6],
    lc: [-1, 0],
    rc: [6, 0]
  })), keyframe(.44, offsetPose({
    hip: [-3.5, 5, .5],
    pel: [-5, 7, -4]
  })), keyframe(.52, offsetPose({
    sp: [-6, 13, 10],
    hd: [-2, 0, -10],
    L: [48, 34, -12, 62],
    lc: [13, 0],
    rc: [-2, 0]
  })), keyframe(1, offsetPose({
    hip: [0, -6, -.5],
    pel: [6, 0, 0],
    sp: [6, 0, 0],
    hd: [2, 0, 0],
    L: [10, 28, -12, 106],
    lc: [-1, 0],
    rc: [6, 0]
  })), keyframe(1.44, offsetPose({
    hip: [4, 4.5, .5],
    pel: [-5, -11, 4]
  })), keyframe(1.52, offsetPose({
    sp: [-6, -16, -10],
    hd: [-2, 0, 10],
    L: [36, 42, -12, 70],
    lc: [4, 0],
    rc: [13, 0]
  }))], value => bopWeight * (.6 + .8 * value.fire) * stillness(value) * energy(value)), makeDribble("jab", [dribbleCurve({
    c: [-24, 31, 5],
    a: [-26.5, 38, -3],
    r: [-24, 30, 3],
    on: [.2, .27],
    at: .06,
    n: [-.25, 0],
    dip: .7
  }), dribbleCurve({
    c: [-25, 33, -1],
    a: [-26.5, 40, -5],
    r: [-25, 32, 0],
    on: [.2, .23],
    at: .04,
    n: [-.25, 0],
    dip: .6
  }), dribbleCurve({
    c: [-23, 32, 7],
    a: [-25, 39, 2],
    r: [-23, 31, 8],
    on: [.2, .22],
    at: .04,
    dip: .6
  })], .8, [["L", 0, 12, 4, 12], ["R", 0, 13.5, -7, 24], ["L", .4, 15, 28, -2], ["L", 1.16, 11.5, 2, 16], ["L", 2.14, 14, 21, 4]], [keyframe(0, offsetPose({
    hip: [-2, -4, -1.5],
    pel: [3, -2, -3],
    sp: [2, 6, 3],
    hd: [0, 0, 0],
    L: [30, 26, -40, 104],
    lw: [26, -10, 0],
    lf: [30, -6],
    lc: [3, -4]
  })), keyframe(.3, offsetPose({
    hip: [-3, -5, -2],
    pel: [3, 2, -4],
    sp: [2, 10, 4]
  }), "push"), keyframe(.52, offsetPose({
    hip: [4, -7.5, 3.5],
    pel: [12, -20, 5]
  }), "hit"), keyframe(.6, offsetPose({
    sp: [9, -20, 9],
    hd: [-4, 0, 6],
    L: [70, 24, -52, 56],
    lf: [10, -18],
    lc: [6, 12]
  }), "hit"), keyframe(.92, offsetPose({
    hip: [3.5, -7, 3],
    pel: [11, -19, 4],
    sp: [8, -18, 8]
  })), keyframe(1.35, offsetPose({
    hip: [-2.5, 2, -2.5],
    pel: [-4, -8, -2],
    sp: [-6, -2, -2],
    hd: [-5, 0, -8],
    L: [34, 30, -30, 88],
    lc: [5, -4]
  }), "out"), keyframe(1.95, offsetPose({
    hip: [-2, 1, -2],
    hd: [-4, 0, -7],
    L: [30, 28, -30, 92]
  })), keyframe(2.3, offsetPose({
    hip: [2, -4, 1],
    pel: [5, -12, 2],
    sp: [4, -12, 4],
    hd: [0, 0, 3],
    L: [52, 26, -46, 74],
    lc: [4, 6]
  }), "hit")], value => jabWeight * (.2 + 2 * pressure(value)) * stillness(value) * energy(value)), makeDribble("rock", [dribbleCurve({
    c: [-26, 35, 9],
    a: [-29, 45, 4],
    r: [-26, 35, 9],
    on: [.21, .24],
    at: .05,
    n: [-.3, 0]
  }), dribbleCurve({
    c: [-25, 33, 10],
    a: [-26, 41, 8],
    r: [-23, 33, 13],
    on: [.19, .2],
    at: .02
  }), dribbleCurve({
    c: [-17, 34, 18],
    a: [-16.5, 44, 17],
    r: [-17.5, 34, 18],
    on: [.21, .24],
    at: .05,
    n: [.05, -.1]
  }), dribbleCurve({
    c: [-17.5, 33, 18],
    a: [-18, 40, 16],
    r: [-19.5, 33, 15],
    on: [.19, .2],
    at: .02
  })], .9, [["L", 0, 11.5, 3, 12], ["R", 0, 13.5, 2, 16], ["R", .16, 9, -3, 24, 20], ["R", 1.8, 14, 1, 14], ["L", 2.1, 9, -1, 22, 20], ["L", 3.8, 13, 4, 12]], [keyframe(0, offsetPose({
    hip: [-6, .5, 0],
    pel: [0, -5, -7]
  })), keyframe(.18, offsetPose({
    sp: [0, -6, 13],
    hd: [0, 0, -9],
    L: [18, 8, -8, 26],
    lw: [18, 8, 0],
    lf: [32, 6],
    lc: [7, 0],
    rc: [-4, 0]
  })), keyframe(.55, offsetPose({
    hip: [-7, -2.5, 0]
  })), keyframe(1.05, offsetPose({
    hip: [-6, 1.5, .5],
    pel: [-2, -5, -6]
  })), keyframe(1.2, offsetPose({
    sp: [-2, -4, 11],
    L: [8, 12, -4, 20]
  })), keyframe(1.55, offsetPose({
    hip: [0, -3.5, 0]
  })), keyframe(2, offsetPose({
    hip: [6.5, .5, 0],
    pel: [0, 6, 7]
  })), keyframe(2.2, offsetPose({
    sp: [0, 9, -14],
    hd: [0, 0, 9],
    L: [-20, 32, 4, 30],
    lc: [-4, -4],
    rc: [8, 0]
  })), keyframe(2.55, offsetPose({
    hip: [7, -2.5, 0]
  })), keyframe(3.05, offsetPose({
    hip: [6, 1.5, .5],
    pel: [-2, 5, 6]
  })), keyframe(3.2, offsetPose({
    sp: [-2, 7, -12],
    L: [-12, 28, 4, 26]
  })), keyframe(3.6, offsetPose({
    hip: [0, -3.5, 0]
  }))], value => rockWeight * (.8 + .6 * value.tired) * stillness(value)), makeDribble("dare", [dribbleCurve({
    c: [-29, 37, 6],
    a: [-32, 44, 1],
    r: [-29, 36, 7],
    on: [.2, .24],
    at: .05,
    n: [-.3, 0]
  }), dribbleCurve({
    c: [-30, 36, 4],
    a: [-33, 42, 0],
    r: [-30, 35, 6],
    on: [.2, .23],
    at: .04,
    n: [-.3, 0]
  }), dribbleCurve({
    c: [-29, 38, 6],
    a: [-32, 47, 1],
    r: [-28, 36, 8],
    on: [.21, .27],
    at: .07,
    n: [-.3, 0]
  })], .5, [["L", 0, 8, 9, 0], ["R", 0, 10, -6, 36], ["L", 1.2, 9, 15, -4]], [keyframe(0, offsetPose({
    hip: [3, 2.5, -1],
    pel: [-5, -16, 3],
    sp: [-5, -8, 4],
    hd: [-7, 0, 6],
    L: [66, 16, -8, 30],
    lw: [-46, 4, 0],
    lf: [8, -20],
    lc: [2, 6],
    R: [8, 48, 0, 30]
  })), keyframe(.6, offsetPose({
    hip: [3.6, 3, -1.5],
    L: [76, 12, -6, 18],
    hd: [-9, 0, 9]
  }), "out"), keyframe(1.05, {
    L: [70, 12, -10, 62],
    lw: [-50, 40, 0],
    lf: [66, 0]
  }), keyframe(1.38, {
    L: [76, 12, -6, 22],
    lw: [-46, 0, 0],
    lf: [8, -20]
  }), keyframe(1.72, {
    L: [70, 12, -10, 64],
    lw: [-50, 42, 0],
    lf: [68, 0]
  }), keyframe(2.1, offsetPose({
    hip: [2.5, 2, -1.5],
    L: [74, 14, -6, 24],
    lw: [-44, 0, 0],
    lf: [8, -20],
    hd: [-8, 0, 8]
  }))], value => dareWeight * pressure(value) * (.8 + 1.4 * value.fire) * stillness(value) * (1 - value.oppNear * .6)), makeDribble("low", [dribbleCurve({
    c: [-19, 18, 24],
    a: [-20, 22.5, 21],
    r: [-19, 17.5, 24],
    on: [.17, .24],
    at: .05,
    dip: .6
  }), dribbleCurve({
    c: [-23, 18, 20],
    a: [-25, 23, 16],
    r: [-22, 17.5, 21],
    on: [.17, .24],
    at: .05,
    dip: .6
  }), dribbleCurve({
    c: [-17, 18, 27],
    a: [-17, 22, 26],
    r: [-19, 17.5, 25],
    on: [.17, .24],
    at: .05,
    dip: .6
  })], .7, [["L", 0, 19, 6, 24], ["R", 0, 19, -4, 30], ["L", 1.1, 17, 15, 10], ["R", 2.1, 21, 4, 34]], [keyframe(0, offsetPose({
    hip: [1.5, -12, -1],
    pel: [16, -8, 2],
    sp: [12, -4, 2],
    hd: [-8, 0, 0],
    ...spreadOffArm,
    R: [46, 26, 0, 26]
  })), keyframe(1, offsetPose({
    hip: [3, -13, -1.5],
    pel: [17, -14, 3],
    sp: [14, -10, 0],
    hd: [-9, 0, 4],
    L: [-8, 70, 0, 26]
  })), keyframe(2, offsetPose({
    hip: [-1, -12.5, 0],
    pel: [16, -2, -1],
    sp: [12, 4, 4],
    hd: [-8, 0, -4],
    L: [16, 60, -8, 40]
  }))], value => lowWeight * (.3 + 1.2 * pressure(value) + .8 * value.fire) * stillness(value) * energy(value)), makeDribble("dry", [dryRides[0], dryRides[1], dryRides[0], dryRides[1]], .8, [["L", 0, 9, 4, 14], ["R", 0, 10, -3, 18], ["L", 1.95, 12, -2, 28], ["R", 3.2, 9, 3, 12]], [keyframe(0, offsetPose({
    hip: [-1, 1.5, 0],
    pel: [0, 2, -2],
    sp: [1, 4, 5],
    hd: [2, 0, 0],
    L: [16, 5, -10, 44],
    lw: [-20, 4, 0],
    lf: [10, -8],
    lc: [0, 2],
    look: 1
  })), keyframe(.5, offsetPose({
    hip: [-3, .5, 0],
    sp: [7, 6, 11],
    L: [-4, 6, -10, 22],
    lw: [-10, -6, 0],
    lc: [-3, 0]
  })), keyframe(.9, offsetPose({
    hd: [14, 24, 6],
    look: .3
  })), keyframe(1.05, offsetPose({
    hip: [-2, 2, 0],
    sp: [0, 2, 5],
    L: [18, 5, -14, 50],
    lw: [-20, 6, 0],
    lc: [2, 2]
  })), keyframe(1.6, offsetPose({
    hip: [-3.5, 0, 0],
    sp: [8, 7, 12],
    L: [-6, 7, -10, 20],
    lw: [-10, -6, 0],
    lc: [-3, 0]
  })), keyframe(1.9, offsetPose({
    hd: [2, 0, 0],
    look: 1
  })), keyframe(2.2, offsetPose({
    hip: [3, 1.5, 0],
    pel: [0, -4, 4],
    sp: [0, -6, -6],
    L: [20, 5, 6, 54],
    lw: [70, 6, 0],
    lc: [2, 2]
  })), keyframe(2.75, offsetPose({
    hip: [2, 0, 0],
    sp: [6, 4, 6],
    L: [-6, 7, 8, 24],
    lw: [80, -6, 0],
    lc: [-3, 0]
  })), keyframe(3.3, {
    L: [22, 18, -14, 60],
    lw: [20, 0, 0],
    lf: [22, 0]
  })], value => dryWeight * (.6 + 2 * value.tired) * openSpace(value)), makeDribble("wave", [dryRides[1], dryRides[0], dryRides[1]], .7, [["L", 0, 9, 6, 8], ["R", 0, 9, -4, 20], ["L", .45, 10, 13, 0], ["R", 1.55, 12, 4, 32]], [keyframe(0, offsetPose({
    hip: [-1.5, 3, 0],
    pel: [-3, 2, -2],
    sp: [-3, 4, 2],
    hd: [-3, 24, 0],
    L: [74, 34, -12, 62],
    lw: [30, -10, 0],
    lf: [18, -8],
    lc: [8, 0],
    look: .35
  })), keyframe(.4, {
    L: [116, 26, -20, 58],
    lc: [14, 2]
  }, "out"), keyframe(.8, {
    L: [98, 40, -6, 20],
    lw: [40, 24, 0]
  }), keyframe(1.2, {
    L: [118, 26, -20, 62],
    lw: [30, -10, 0]
  }), keyframe(1.6, offsetPose({
    L: [92, 42, -4, 12],
    lw: [44, 26, 0],
    hd: [-2, 34, 0],
    sp: [-3, 10, 2]
  })), keyframe(2.3, offsetPose({
    L: [40, 28, -12, 48],
    lw: [26, 0, 0],
    lc: [2, 0],
    look: .9,
    hd: [0, 8, 0]
  }))], value => value.mateDist < 12 ? waveWeight * openSpace(value) * energy(value) : 0), makeDribble("pat", [dribbleCurve({
    c: [-21, 44, 15],
    a: [-21.5, 51, 14],
    r: [-21, 43, 15],
    on: [.13, .13],
    at: .01,
    n: [-.1, -.05],
    dip: .35
  }), dribbleCurve({
    c: [-24, 46, 13],
    a: [-25.5, 56, 11],
    r: [-23.5, 45, 14],
    on: [.15, .13],
    at: .01,
    n: [-.1, -.05],
    dip: .35
  }), dribbleCurve({
    c: [-20, 42, 19],
    a: [-20.5, 48, 18],
    r: [-20.5, 41, 18],
    on: [.12, .14],
    at: .02,
    n: [-.1, -.05],
    dip: .35
  })], .8, [["L", 0, 13, 2, 22], ["R", 0, 13, 0, 24], ["L", 1.2, 12, 7, 16], ["R", 2.1, 12, -4, 26]], [keyframe(0, offsetPose({
    hip: [0, 1, 0],
    pel: [-2, 0, 0],
    sp: [2, 0, -3],
    hd: [16, -16, 0],
    L: [30, 58, -4, 58],
    lw: [36, -12, 0],
    lf: [22, -10],
    look: .35
  })), keyframe(.5, {
    L: [36, 64, -4, 50]
  }), keyframe(1, offsetPose({
    hip: [1.5, 1.5, 0],
    sp: [2, -5, -6],
    hd: [18, -20, -3],
    L: [24, 54, -4, 66]
  })), keyframe(1.55, offsetPose({
    hd: [2, 0, 0],
    look: .9
  }), "out"), keyframe(2, offsetPose({
    hip: [-1, .5, 0],
    sp: [4, 4, -1],
    L: [34, 60, -4, 54],
    hd: [4, 0, 0]
  })), keyframe(2.4, offsetPose({
    hd: [16, -14, 0],
    look: .4
  }))], value => patWeight * (.8 + .4 * value.oppNear))];
}
const defaultDribbleOffsets = {
  [hipY]: -7,
  [pelvisPitch]: 11,
  [spinePitch]: 27,
  [spineRoll]: 0,
  [headPitch]: 0,
  [headYaw]: 0
};
const emptyBodyLoop = lazyClip("nothing", 1, {
  loop: true,
  lag: 0
}, () => bounceLoop("nothing", 1, [keyframe(0, {})]));
function standingRecordedPatterns(persona) {
  const style = persona.style;
  const value = style.idle === "cool" || style.idle === "proud" ? .1 : style.idle === "bounce" || style.idle === "heavy" ? -.06 : 0;
  return loadRecordedDribbles().map(cut => {
    const value2 = motionLerp(.3, 2.2, persona.quirk(`roam ${cut.i >> 2}${cut.mirror ? "~" : ""}`));
    return {
      name: cut.name,
      rides: cut.rides,
      beat: .35,
      feet: standardDribbleFeet,
      body: emptyBodyLoop,
      cut,
      fits: value3 => {
        const value4 = cut.ready() ? (cut.bent - motionLerp(.5, .78, motionSmoothstep(4.2, 2.2, value3.oppDist)) + value + .1 * value3.tired) / .24 : 9;
        return value2 * Math.exp(-value4 * value4);
      }
    };
  });
}

export { buildStandingDribbles, defaultDribbleOffsets, standingRecordedPatterns }
