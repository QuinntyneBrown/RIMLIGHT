// Individual style, gestures, samples and blending. See issues 065.

import { dribbleCurve } from '../poses.js'
import { makeDribblePattern, standardDribbleFeet } from './patterns.js'
import { dribbleWeights, neutralDribbleBase } from './bases.js'
import { keyframe, motionSmoothstep } from '../../motion/decoder.js'

const runningRides = [dribbleCurve({
  c: [-19.5, 45, 25],
  a: [-20.5, 51, 27.5],
  r: [-15.5, 40, 35.5],
  on: [.17, .2],
  at: .04,
  dip: .7,
  back: 13
}), dribbleCurve({
  c: [-21, 44, 23.5],
  a: [-23, 52, 25.5],
  r: [-16.5, 41, 34],
  on: [.17, .21],
  at: .05,
  n: [-.28, -.1],
  dip: .65,
  back: 14
})];
// Build nine additive running dribbles whose selection weights respond to ratings, idle style, pace, sprint and nearby players.
function buildRunningDribbles(persona) {
  const style = persona.style;
  const stats = persona.def.stats;
  const makeDribble = makeDribblePattern(neutralDribbleBase, 2);
  const quirkWeight = dribbleWeights(persona);
  const makeRunningDribble = (value, value2, value3, value4, value5) => makeDribble(value, value2, value3, standardDribbleFeet, value4, value5);
  const lowHandle = 1 - motionSmoothstep(36, 60, stats.handle);
  const lopeBias = style.idle === "cool" || style.idle === "proud" || stats.speed < 70 ? 1.2 : .5;
  const handleWeight2 = motionSmoothstep(50, 80, stats.handle);
  const chaseWeight2 = quirkWeight("chase", .8 + .9 * motionSmoothstep(60, 92, stats.speed));
  const cruiseWeight = quirkWeight("cruise", 1);
  const driveWeight = quirkWeight("drive", 1);
  const lopeWeight = quirkWeight("lope", lopeBias);
  const glanceWeight = quirkWeight("glance", .6);
  const swingWeight = quirkWeight("swing", .9) * handleWeight2;
  const leadWeight = quirkWeight("lead", .5 + motionSmoothstep(60, 95, stats.dish) * .8);
  const hangWeight = quirkWeight("hang", .9) * handleWeight2;
  return [makeRunningDribble("chase", [dribbleCurve({
    c: [-19, 43, 25.5],
    a: [-19.5, 48.5, 28],
    r: [-15, 39, 36],
    on: [.16, .19],
    at: .03,
    dip: .75,
    back: 12
  }), dribbleCurve({
    c: [-18.5, 47, 29],
    a: [-18.5, 53, 32],
    r: [-14, 41, 42],
    on: [.15, .21],
    at: .04,
    n: [-.15, -.15],
    dip: .6,
    back: 18
  })], 1, [keyframe(0, {
    hip: [0, 0, 0],
    pel: [2, 0, 0],
    sp: [2, -12, 0],
    rc: [2, -4],
    L: [22, 0, -8, 6],
    hd: [0, 0, 0]
  }), keyframe(.26, {
    sp: [7, 14, -5],
    rc: [-3, 10],
    L: [-26, 6, 0, 12]
  }, "out"), keyframe(.6, {
    sp: [4, -10, 0],
    rc: [0, -8],
    L: [16, 2, -6, 8]
  }), keyframe(.88, {
    hip: [0, .5, 1],
    sp: [6, 16, -3],
    rc: [3, 14],
    hd: [-3, 0, 0],
    L: [-30, 10, 0, 4]
  }, "out"), keyframe(1.2, {
    hip: [0, -.5, 0],
    sp: [3, 0, 1],
    rc: [3, 0],
    hd: [0, 0, 0],
    L: [0, 4, 0, 0]
  }), keyframe(1.6, {
    sp: [2, -13, 0],
    rc: [0, -6],
    L: [24, 2, -8, 4]
  })], value => chaseWeight2 * (.4 + motionSmoothstep(3.5, 6, value.pace) + .8 * value.sprint)), makeRunningDribble("cruise", [dribbleCurve({
    c: [-21.5, 44, 22],
    a: [-24, 51.5, 23],
    r: [-17.5, 41, 31.5],
    on: [.19, .22],
    at: .06,
    n: [-.32, 0],
    dip: .6,
    back: 13
  }), runningRides[0], dribbleCurve({
    c: [-22, 44, 21],
    a: [-25, 52, 21.5],
    r: [-18, 41, 30],
    on: [.19, .23],
    at: .06,
    n: [-.36, 0],
    dip: .6,
    back: 14
  })], .7, [keyframe(0, {
    hip: [0, 1.5, 0],
    pel: [-6, 0, 0],
    sp: [-9, -4, 2],
    hd: [-2, 0, 0],
    L: [2, -2, 4, -46],
    lw: [6, 6, 0],
    lf: [-14, 0],
    look: 0
  }), keyframe(.5, {
    hd: [-3, 52, 5],
    look: -.85
  }, "out"), keyframe(.75, {
    sp: [-10, 14, 2],
    L: [-4, 4, 6, -52]
  }), keyframe(1.35, {
    hd: [-1, 44, 3]
  }), keyframe(1.8, {
    hd: [-2, -36, -4],
    sp: [-9, -12, 0]
  }, "out"), keyframe(2.4, {
    hd: [-1, -22, -2],
    look: -.6,
    L: [6, 0, 4, -44]
  })], value => cruiseWeight * (.3 + motionSmoothstep(1.6, 3.2, value.oppDist)) * (1 - value.sprint * .7)), makeRunningDribble("drive", [dribbleCurve({
    c: [-19.5, 34, 27],
    a: [-20.5, 39.5, 29.5],
    r: [-15.5, 29.5, 37],
    on: [.16, .2],
    at: .04,
    dip: .85,
    back: 12
  }), dribbleCurve({
    c: [-21, 33, 25],
    a: [-23, 39, 27],
    r: [-16.5, 29.5, 35],
    on: [.16, .21],
    at: .05,
    dip: .85,
    back: 13
  }), dribbleCurve({
    c: [-19, 34, 28],
    a: [-19.5, 40.5, 31],
    r: [-15, 30, 39],
    on: [.16, .19],
    at: .03,
    dip: .85,
    back: 14
  })], 1.2, [keyframe(0, {
    hip: [1.5, -7, 1],
    pel: [9, -6, 2],
    sp: [13, -12, 5],
    hd: [-14, 0, 3],
    L: [52, 18, -38, 0],
    lw: [10, -18, 0],
    lf: [-26, -22],
    lc: [7, 8],
    rc: [-4, 0]
  }), keyframe(1, {
    hip: [2, -8.5, 1],
    sp: [16, -18, 8],
    hd: [-17, 0, 6],
    L: [60, 26, -34, -14],
    lc: [9, 12]
  }), keyframe(2, {
    hip: [.5, -7.5, 1],
    sp: [13, -8, 3],
    hd: [-14, 0, 0],
    L: [46, 14, -42, 10],
    lc: [6, 7]
  })], value => driveWeight * (.25 + 2 * value.oppNear)), makeRunningDribble("lope", [dribbleCurve({
    c: [-20, 47, 26],
    a: [-22.5, 57, 26],
    r: [-16.5, 43.5, 34],
    on: [.19, .25],
    at: .08,
    n: [-.32, -.05],
    dip: .6,
    back: 13
  }), dribbleCurve({
    c: [-21, 46.5, 25],
    a: [-24, 55, 24.5],
    r: [-17.5, 43, 32.5],
    on: [.19, .24],
    at: .07,
    n: [-.36, -.05],
    dip: .6,
    back: 14
  })], 1, [keyframe(.06, {
    hip: [0, 3, 0],
    pel: [-7, 0, 0],
    sp: [-13, -14, 5],
    hd: [-5, 0, 6],
    rc: [14, -4],
    L: [-14, 14, 10, -34],
    lw: [20, -10, 0],
    lf: [-20, -16]
  }), keyframe(.5, {
    hip: [0, -1, 0],
    sp: [-6, 8, -4],
    hd: [-2, 0, 0],
    rc: [-4, 5],
    L: [8, 10, 6, -26]
  }), keyframe(1.05, {
    hip: [0, 2.5, 0],
    sp: [-12, -16, 5],
    hd: [-5, 0, 7],
    rc: [14, -4],
    L: [-10, 22, 10, -40]
  }), keyframe(1.5, {
    hip: [0, -1, 0],
    sp: [-6, 9, -4],
    hd: [-2, 0, 0],
    rc: [-4, 5],
    L: [10, 14, 6, -28]
  })], value => lopeWeight * (1 - .8 * value.oppNear) * (1 - value.sprint * .6)), makeRunningDribble("glance", [runningRides[0], dribbleCurve({
    c: [-20, 43, 22],
    a: [-21.5, 48.5, 24],
    r: [-17, 40, 31],
    on: [.17, .2],
    at: .05,
    dip: .65,
    back: 13
  }), runningRides[0]], .8, [keyframe(0, {
    hip: [0, 0, 0],
    pel: [0, 0, 0],
    sp: [0, -6, 0],
    hd: [0, 0, 0],
    look: 0,
    L: [6, 0, 0, 0]
  }), keyframe(.42, {
    hd: [-2, 74, -6],
    look: -1
  }, "out"), keyframe(.62, {
    sp: [-5, 32, 6],
    pel: [-2, 8, 0],
    L: [-34, 34, 10, 6],
    lc: [5, -12],
    hip: [0, .5, 0]
  }, "out"), keyframe(1.15, {
    hd: [2, 68, -6],
    sp: [-3, 28, 5],
    L: [-26, 30, 10, 2]
  }), keyframe(1.6, {
    hd: [0, 0, 0],
    look: 0
  }, "out"), keyframe(1.9, {
    hip: [0, -3, 0],
    sp: [8, -10, -2],
    pel: [5, 0, 0],
    L: [26, 4, -10, 4],
    lc: [0, 2]
  }, "out")], value => glanceWeight * (.25 + 1.8 * value.oppBack + .6 * value.sprint)), makeRunningDribble("swing", [dribbleCurve({
    c: [-10, 43, 36],
    a: [-21, 52, 32],
    r: [-25, 40, 28],
    on: [.2, .25],
    at: .03,
    n: [.05, 0],
    dip: .65,
    back: 8
  }), dribbleCurve({
    c: [-23, 44, 24],
    a: [-24, 50, 27],
    r: [-13, 40, 36],
    on: [.17, .21],
    at: .05,
    n: [-.25, -.05],
    dip: .65,
    back: 12
  })], .8, [keyframe(0, {
    hip: [-2.5, -2, 0],
    pel: [0, 0, -6],
    sp: [3, 14, 9],
    hd: [0, 0, -6],
    L: [-20, 14, 0, 4],
    rc: [0, 8]
  }), keyframe(.32, {
    hip: [3, -4, 0],
    pel: [2, -8, 8],
    sp: [4, -20, -11],
    hd: [0, 0, 8],
    L: [34, 28, -22, -14],
    rc: [2, -6]
  }), keyframe(.95, {
    hip: [.5, -1, 0],
    pel: [0, 0, 0],
    sp: [2, -2, 0],
    hd: [0, 0, 0],
    L: [6, 10, 0, 0],
    rc: [0, 2]
  }), keyframe(1.5, {
    hip: [-2.5, -2, 0],
    pel: [0, 5, -6],
    sp: [3, 17, 7],
    hd: [0, 0, -5],
    L: [-24, 16, 0, 8]
  })], value => swingWeight * (.5 + .7 * motionSmoothstep(3.5, 2, value.oppDist) + .5 * value.fire) * (1 - value.sprint * .6)), makeRunningDribble("lead", [runningRides[1], runningRides[0], runningRides[1]], .6, [keyframe(0, {
    hip: [0, 1, 0],
    pel: [-4, 0, 0],
    sp: [-7, 2, 3],
    hd: [-4, 20, 0],
    look: -.5,
    L: [78, 14, -12, -36],
    lw: [16, -10, 0],
    lf: [-24, -14],
    lc: [10, 0]
  }), keyframe(.45, {
    L: [122, 8, -14, -44],
    lc: [16, 2]
  }, "out"), keyframe(.85, {
    hd: [-3, 38, 0],
    look: -.8
  }), keyframe(1.05, {
    L: [96, 24, -4, -72],
    lw: [24, 20, 0],
    sp: [-7, 10, 4]
  }), keyframe(1.45, {
    L: [124, 6, -14, -40],
    lw: [16, -10, 0]
  }), keyframe(1.95, {
    L: [88, 30, -2, -74],
    lw: [26, 22, 0],
    hd: [-3, 30, 0]
  }), keyframe(2.5, {
    L: [40, 14, -8, -20],
    lw: [10, 0, 0],
    lc: [2, 0],
    hd: [0, 8, 0],
    look: 0,
    sp: [-3, -2, 0]
  })], value => value.mateDist < 14 ? leadWeight * (.3 + .9 * motionSmoothstep(1.8, 3.5, value.oppDist)) * (1 - value.sprint * .6) * (1 - value.tired * .6) : 0), makeRunningDribble("hang", [dribbleCurve({
    c: [-20, 46, 27],
    a: [-22.5, 61, 23],
    r: [-17.5, 44, 32],
    on: [.21, .28],
    at: .1,
    n: [-.35, .05],
    dip: .7,
    back: 7
  }), dribbleCurve({
    c: [-19, 33, 27],
    a: [-20, 38.5, 29],
    r: [-15.5, 30, 36],
    on: [.15, .2],
    at: .04,
    dip: .9,
    back: 13
  }), dribbleCurve({
    c: [-20, 36, 26],
    a: [-21, 42, 28],
    r: [-16, 33, 35],
    on: [.16, .2],
    at: .04,
    dip: .8,
    back: 13
  })], 1, [keyframe(.02, {
    hip: [-1, 5, 0],
    pel: [-12, 0, 0],
    sp: [-15, -8, 5],
    hd: [-7, 0, 9],
    rc: [14, -6],
    lc: [12, -6],
    L: [14, 22, 14, -8],
    lw: [-36, 0, 0],
    lf: [-24, -20]
  }, "out"), keyframe(.28, {
    hip: [-1, 4.5, 0],
    sp: [-14, -9, 5]
  }), keyframe(.66, {
    hip: [2, -8, 1.5],
    pel: [11, -8, 3],
    rc: [-4, 4],
    lc: [5, 8]
  }, "hit"), keyframe(.8, {
    sp: [17, -14, 6],
    hd: [-16, 0, 4],
    L: [54, 14, -40, 6],
    lw: [10, -14, 0],
    lf: [-20, -14]
  }), keyframe(1.6, {
    hip: [1, -6, 1],
    pel: [7, -2, 1],
    sp: [10, 4, 0],
    hd: [-8, 0, 0],
    L: [14, 10, -14, 4]
  }), keyframe(2.4, {
    hip: [0, -2, 0],
    pel: [2, 0, 0],
    sp: [3, -4, 0],
    hd: [-2, 0, 0],
    rc: [2, 0],
    lc: [2, 0],
    L: [10, 8, -4, 0],
    lw: [0, 0, 0],
    lf: [-10, -8]
  })], value => hangWeight * (.4 + 1.2 * motionSmoothstep(4, 2.2, value.oppDist) + .5 * value.fire) * (1 - value.tired * .6)), makeRunningDribble("trot", [dribbleCurve({
    c: [-21, 46, 34],
    a: [-21.5, 52, 31],
    r: [-21, 44, 27],
    on: [.12, .13],
    at: .01,
    n: [-.05, 0],
    dip: .35
  }), dribbleCurve({
    c: [-23.5, 48, 35],
    a: [-24.5, 56, 31],
    r: [-22, 45.5, 27],
    on: [.14, .13],
    at: .01,
    n: [-.05, 0],
    dip: .35
  }), dribbleCurve({
    c: [-20, 45, 33],
    a: [-20.5, 50, 30],
    r: [-21, 43.5, 27],
    on: [.12, .13],
    at: .01,
    n: [-.05, 0],
    dip: .35
  })], 1, [keyframe(0, {
    hip: [0, 1.5, 0],
    pel: [-7, 0, 0],
    sp: [4, -8, -4],
    hd: [22, -20, 0],
    look: -.7,
    L: [10, 38, 0, -28],
    lw: [20, -10, 0],
    lf: [-16, -14],
    lc: [7, 0]
  }), keyframe(1, {
    hip: [1.5, 1, 0],
    sp: [2, -13, -7],
    hd: [24, -24, -4],
    L: [22, 46, 0, -40]
  }), keyframe(1.6, {
    hd: [-2, 0, 0],
    look: 0
  }, "out"), keyframe(2.4, {
    hip: [-1, 1.5, 0],
    sp: [4, 4, 0],
    hd: [20, -16, 0],
    look: -.6,
    L: [2, 34, 0, -20]
  })], () => lowHandle * 3)];
}

export { buildRunningDribbles }
