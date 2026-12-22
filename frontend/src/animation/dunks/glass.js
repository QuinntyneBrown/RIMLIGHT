// Body motion, transfer, contact and reaction tracks. See issues 067.

import { keyframe, unchangedChannel } from '../../motion/decoder.js'
import { playingArmPose } from '../dribbling/patterns.js'
import { bothArms, highGripKeys, leftArmKey, leftReachKeys, lowerArms, noKeyframes, rightArmKey, torsoKeys, twistingContact } from './keys.js'
import { ballArcKey, ballKey, heldBallKey, offGlassKey } from '../poses.js'

const glassThrowAt = .34;
const glassHitAt = .62;
const glassCatchAt = .92;
const glassStart = () => [keyframe(0, {
  hip: [0, -9, 1],
  pel: [18, 8, 3],
  sp: [13, -9, -2],
  hd: [0, 0, 0],
  ...playingArmPose
}), keyframe(.13, {
  pel: [22, 4, 0]
}), keyframe(.15, {
  sp: [16, -4, 0],
  R: [34, 18, -16, 74],
  L: [34, 18, -16, 74]
}), keyframe(.27, {
  pel: [7, 4, 0]
}), keyframe(.38, {
  hip: [0, 2, 2],
  pel: [-3, 4, 0]
}), keyframe(.27, {
  sp: [2, -4, 0],
  hd: [-10, 0, 0],
  ...bothArms([88, 12, -12, 66], [60, -34, 0])
}), keyframe(.35, {
  sp: [-8, 0, 0],
  R: [148, 10, -4, 12],
  L: [142, 14, -4, 20],
  rw: [80, 34, 0],
  lw: [80, 34, 0]
}, "whip"), keyframe(.26, {
  ll: [-6, 4, 4, 12],
  rl: [44, 5, 4, 64]
}), keyframe(.36, {
  ll: [-22, 6, 4, 12],
  rl: [86, 6, 4, 96],
  la: [46, 0],
  ra: [8, 0]
})];
const glassFinish = timing => [...torsoKeys(.54, [-6, -2, 0], [-14, -4, 0], [-20, 0, 0]), ...torsoKeys(.74, [-12, 0, 0], [-22, 0, 0], [-22, 0, 0]), ...torsoKeys(glassCatchAt, [-4, -4, 7], [-10, 2, 12], [-20, 0, -8]), ...torsoKeys(timing.K, [-20, -20, 5], [-32, -40, -7], [0, 0, 0]), ...twistingContact(timing), keyframe(.5, {
  R: [66, 74, 10, 20],
  rw: [20, -30, 0],
  rf: [6, -24]
}), keyframe(.68, {
  R: [2, 104, 24, 5],
  rw: [-30, -20, 0],
  rc: [8, -10]
}, "out"), keyframe(.78, {
  R: [30, 108, 22, 5]
}), keyframe(glassCatchAt - .01, {
  R: [160, 18, 4, 3],
  rw: [84, -46, 0],
  rf: [8, -24],
  rc: [21, 6]
}, "out"), keyframe(timing.M + .02, {
  R: [172, 26, 8, 12],
  rw: [78, -36, 0],
  rc: [19, 0]
}), ...highGripKeys(timing, [178, 52, 22, 108]), keyframe(.5, {
  L: [62, 74, -4, 22],
  lw: [20, -30, 0],
  lf: [6, -24]
}), keyframe(.68, {
  L: [0, 102, 0, 5],
  lw: [-30, -20, 0],
  lc: [8, -10]
}, "out"), keyframe(glassCatchAt, {
  L: [10, 96, 0, 6],
  lc: [2, -6]
}), ...leftReachKeys(timing, timing.K - .05), leftArmKey(.58, [-52, 8, 4, 14], 48, "out"), rightArmKey(.6, [92, 9, 4, 10], 34, "out"), leftArmKey(.76, [-56, 9, 4, 18]), rightArmKey(.76, [88, 9, 4, 8]), leftArmKey(glassCatchAt + .02, [-42, 9, 4, 50]), rightArmKey(glassCatchAt, [16, 9, 4, 50], 44), leftArmKey(timing.K, [-48, 13, 6, 108], 46, "out"), rightArmKey(timing.K + .01, [-40, 15, 6, 114], 46, "out"), ...lowerArms(timing)];
const glassBall = timing => [heldBallKey(0, "r2"), heldBallKey(.259, "r2"), ballKey(.26, "RL", [-6, 92, 27], {
  n: [-.7, -.4, -.5],
  m: [.7, -.4, -.5]
}), ballKey(.3, "RL", [-3, 105, 24], {
  n: [-.7, -.5, -.4],
  m: [.7, -.4, -.4]
}), ballArcKey(glassThrowAt, [-3, 117, 24], 7), offGlassKey(glassHitAt, 5), ballKey(glassCatchAt, "R", [-14, 129, 14], {
  n: [-.3, -.8, -.4]
}), heldBallKey(glassCatchAt + .01, "r"), heldBallKey(timing.D, "r")];
const glassSideStart = () => [keyframe(0, {
  hip: [0, -9, 1],
  pel: [18, 8, 3],
  sp: [13, -9, -2],
  hd: [0, 0, 0],
  ...playingArmPose
}), keyframe(.13, {
  pel: [26, -14, -2]
}), keyframe(.15, {
  sp: [20, -18, -4],
  R: [-22, 30, -6, 26],
  rw: [70, 10, 0],
  rf: [20, -8],
  L: [44, 24, -20, 50]
}), keyframe(.27, {
  pel: [6, 2, 0]
}), keyframe(.38, {
  hip: [0, 2, 2],
  pel: [-6, 12, 0]
}), keyframe(.27, {
  sp: [4, -2, -2],
  hd: [-10, 0, 0],
  R: [62, 14, -6, 18],
  L: [30, 50, 0, 40]
}), keyframe(.35, {
  sp: [-10, 12, -2],
  R: [120, 10, -4, 10],
  rw: [60, 30, 0],
  rf: [6, -22],
  L: [6, 74, 0, 24]
}), keyframe(.26, {
  ll: [-6, 4, 4, 12],
  rl: [44, 5, 4, 64]
}), keyframe(.36, {
  ll: [-24, 6, 4, 12],
  rl: [90, 6, 4, 90],
  la: [44, 0],
  ra: [6, 0]
})];
const glassSideFinish = timing => [keyframe(.52, {
  pel: [2, -14, 0]
}), keyframe(.7, {
  pel: [0, 12, 0]
}), keyframe(glassCatchAt, {
  pel: [-6, 0, 0]
}), keyframe(timing.K, {
  pel: [-10, -36, 10]
}), keyframe(.54, {
  sp: [-2, 14, 0],
  hd: [-22, 0, 0]
}), keyframe(.72, {
  sp: [-4, -14, 0],
  hd: [-22, 0, 0]
}), keyframe(glassCatchAt + .02, {
  sp: [-14, 0, 0],
  hd: [-14, 0, 0]
}), keyframe(timing.K + .02, {
  sp: [-20, -48, -14],
  hd: [0, 0, 0]
}), ...twistingContact(timing), keyframe(.52, {
  R: [-34, 30, 0, 50],
  rw: [20, 0, 0],
  rf: [30, 0],
  rc: [0, -8],
  L: [78, 16, -20, 60],
  lw: [20, 0, 0],
  lf: [30, 0],
  lc: [2, 8]
}), keyframe(.7, {
  R: [80, 20, -14, 56],
  rc: [2, 8],
  L: [-32, 30, 0, 46],
  lc: [0, -8]
}), keyframe(glassCatchAt - .01, {
  ...bothArms([164, 14, 4, 10], [84, -40, 0], [20, 2]),
  rf: [8, -24],
  lf: [8, -24]
}, "out"), keyframe(timing.M + .02, {
  R: [168, 24, 8, 22]
}), keyframe(timing.K, {
  R: [98, 110, 32, 6],
  rw: [40, -32, 0],
  rf: [10, -18],
  rc: [14, -10]
}, "out"), keyframe(timing.T, {
  R: [152, 48, 14, 14]
}), keyframe(timing.C, {
  R: [142, 8, 0, 10],
  rw: [60, 26, 0],
  rc: [10, 6]
}, "hit"), keyframe(timing.M + .04, {
  L: [150, 24, -4, 20]
}), ...leftReachKeys(timing, timing.K - .04, [126, 30, -6, 6]), rightArmKey(.5, [-48, 7, 4, 30], 46), leftArmKey(.52, [98, 7, 4, 64], 0), rightArmKey(.61, [unchangedChannel, unchangedChannel, unchangedChannel, 104]), leftArmKey(.7, [-46, 7, 4, 32], 46), rightArmKey(.71, [100, 8, 4, 66], 0), leftArmKey(.8, [unchangedChannel, unchangedChannel, unchangedChannel, 104]), rightArmKey(.9, [-10, 8, 4, 24], 46), leftArmKey(.9, [84, 8, 4, 60], 10), rightArmKey(timing.K, [-62, 10, 6, 20], 48, "out"), leftArmKey(timing.K, [90, 9, 4, 6], 36, "out"), ...lowerArms(timing, [28, 13, 4, 34], [60, 14, 6, 80])];
const glassSideBall = timing => [heldBallKey(0, "r2"), heldBallKey(.08, "r"), ballKey(.27, "R", [-13, 71, 27], {
  n: [-.1, -.9, -.3]
}), ballArcKey(glassThrowAt, [-9, 108, 27], 7), offGlassKey(glassHitAt, 5), ballKey(glassCatchAt, "RL", [-1, 128, 16], {
  n: [-.7, -.6, -.3],
  m: [.7, -.6, -.3]
}), heldBallKey(glassCatchAt + .01, "r2"), heldBallKey(timing.M + .05, "r"), heldBallKey(timing.D, "r")];
const glassRecipes = persona => [{
  g: 0,
  start: {
    keys: glassStart
  },
  main: glassFinish,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: glassBall,
  rim: {
    over: .4,
    lead: .15
  }
}, {
  g: 0,
  start: {
    keys: glassSideStart
  },
  main: glassSideFinish,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: glassSideBall,
  rim: {
    over: .36
  }
}];

export { glassRecipes }
