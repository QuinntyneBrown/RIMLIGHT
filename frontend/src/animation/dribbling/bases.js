// Individual style, gestures, samples and blending. See issues 065.

import { motionLerp } from '../../motion/decoder.js'

const carryPose = {
  R: [24, 28, 0, 50],
  rw: [60, -12, 0],
  rf: [16, -14]
};
const dribbleBases = {
  bounce: {
    ...carryPose,
    hip: [1.5, -9.5, -2],
    pel: [17, -8, 2],
    sp: [12, -4, -3],
    hd: [0, 0, 0],
    L: [34, 30, -28, 88],
    lw: [24, -10, 0],
    lf: [20, -10],
    lc: [2, 2]
  },
  cool: {
    ...carryPose,
    hip: [-2.2, -5.5, -1],
    pel: [7, -14, 5],
    sp: [6, -2, -8],
    hd: [-3, 0, 5],
    L: [8, 15, -4, 40],
    lw: [14, 8, 0],
    lf: [26, 4],
    lc: [0, -2]
  },
  loose: {
    ...carryPose,
    hip: [2.6, -7.5, -1],
    pel: [9, 5, -3],
    sp: [17, 5, 3],
    hd: [0, 0, -6],
    L: [22, 20, -10, 54],
    lw: [12, 12, 0],
    lf: [22, 2],
    lc: [-2, 7]
  },
  proud: {
    ...carryPose,
    hip: [.5, -6.5, -1],
    pel: [9, -14, 2],
    sp: [3, -7, -3],
    hd: [-3, 0, 2],
    L: [18, 38, -12, 70],
    lw: [26, -8, 0],
    lf: [28, -4],
    lc: [2, -5]
  },
  stoic: {
    ...carryPose,
    hip: [1, -7.5, -2],
    pel: [13, -5, 1],
    sp: [9, -2, -2],
    hd: [0, 0, 0],
    L: [28, 22, -30, 90],
    lw: [26, -6, 0],
    lf: [24, -4],
    lc: [0, 0]
  },
  heavy: {
    ...carryPose,
    hip: [.5, -5, -2],
    pel: [15, 4, 1],
    sp: [14, 2, -2],
    hd: [5, 0, 0],
    L: [24, 48, -6, 60],
    lw: [32, -8, 0],
    lf: [30, -6],
    lc: [2, 0]
  }
};
const lowDribbleBase = {
  ...carryPose,
  hip: [2, -15, -3],
  pel: [24, -8, 3],
  sp: [14, -2, -4],
  hd: [0, 0, 0],
  L: [54, 40, -30, 74],
  lw: [24, -10, 0],
  lf: [16, -14],
  lc: [4, 4]
};
const backDribbleBase = {
  hip: [3, -16, -6],
  pel: [22, 50, 7],
  sp: [15, 10, 7],
  hd: [0, 0, 0],
  R: [44, 24, -6, 36],
  L: [-24, 58, 12, 94],
  lw: [30, -6, 0],
  rw: [62, -12, 0],
  lf: [54, 12],
  rf: [16, -14],
  lc: [8, -8]
};
const holdBase = {
  hip: [0, -10.5, -2],
  pel: [19, -14, 0],
  sp: [12, -8, 0],
  hd: [0, 0, 0],
  R: [4, 28, -16, 98],
  L: [32, 14, -48, 92],
  lw: [30, -20, 0],
  rw: [10, -40, 0],
  lf: [14, -20],
  rf: [14, -20]
};
const neutralDribbleBase = {
  hip: [0, 0, 0],
  pel: [0, 0, 0],
  sp: [0, 0, 0],
  hd: [0, 0, 0],
  L: [0, 0, 0, 0],
  R: [0, 0, 0, 0],
  lw: [0, 0, 0],
  rw: [0, 0, 0],
  lf: [0, 0],
  rf: [0, 0],
  lc: [0, 0],
  rc: [0, 0],
  ll: [0, 0, 0, 0],
  rl: [0, 0, 0, 0],
  la: [0, 0],
  ra: [0, 0],
  look: 0,
  free: 0
};
const bentOffArm = {
  L: [52, 36, -42, 84],
  lw: [26, -14, 0],
  lf: [14, -16],
  lc: [4, 4]
};
const spreadOffArm = {
  L: [8, 58, -6, 46],
  lw: [34, -16, 0],
  lf: [10, -18],
  lc: [3, -4]
};
const relaxedOffArm = {
  L: [3, 13, 2, 20],
  lw: [18, 8, 0],
  lf: [32, 6],
  lc: [-1, 0]
};
const dribbleWeights = persona => (first, second) => second * motionLerp(.5, 1.7, persona.quirk(first));

export { backDribbleBase, bentOffArm, dribbleBases, dribbleWeights, holdBase, lowDribbleBase, neutralDribbleBase, relaxedOffArm, spreadOffArm }
