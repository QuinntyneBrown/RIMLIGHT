// Body motion, transfer, contact and reaction tracks. See issues 067.

import { keyframe, unchangedChannel } from '../../motion/decoder.js'
import { bothArms, gatherToApex, heldBallTrack, leftArmKey, lowerArms, noKeyframes, rightArmKey, squareContact } from './keys.js'
import { heldBallKey } from '../poses.js'

const turnKeys = (timing, yaw) => [keyframe(timing.C - .05, {
  pel: [2, yaw - 6, 3]
}), keyframe(timing.C, {
  pel: [-12, yaw, 3]
}), keyframe(timing.C + .05, {
  pel: [-20, yaw + 4, 4]
}), keyframe(timing.T + .02, {
  sp: [-32, 0, -2],
  hd: [-24, 0, 0],
  look: .3
}), keyframe(timing.C, {
  sp: [-20, 6, 4],
  hd: [-20, 0, 0]
}), keyframe(timing.C + .06, {
  sp: [-6, 8, 4]
}), keyframe(timing.C, {
  R: [194, 12, 6, 10],
  rw: [66, 34, 0],
  rc: [14, -8]
}, "hit")];
const eclipseSweep = timing => [keyframe(gatherToApex(timing, .14), {
  pel: [2, 40, 4]
}), keyframe(gatherToApex(timing, .4), {
  hip: [0, 2, 0],
  pel: [-2, 134, 5]
}), keyframe(gatherToApex(timing, .72), {
  pel: [-6, 262, 5]
}), keyframe(timing.M + .02, {
  pel: [-6, 388, 4]
}), keyframe(timing.K, {
  hip: [0, 0, unchangedChannel],
  pel: [6, 494, 3]
}), ...turnKeys(timing, 540), keyframe(gatherToApex(timing, .18), {
  sp: [2, -16, 0],
  hd: [0, 10, 0],
  look: .4
}), keyframe(gatherToApex(timing, .44), {
  sp: [-14, 0, 0],
  hd: [-10, 14, 0],
  look: .2
}), keyframe(timing.M, {
  sp: [-18, 0, 0],
  hd: [-16, 12, 0]
}), keyframe(timing.K + .02, {
  sp: [-38, -14, -6],
  hd: [-20, 0, 0],
  look: .4
}), keyframe(gatherToApex(timing, .14), {
  R: [26, 40, -16, 40],
  rw: [20, 10, 0],
  rc: [0, -6],
  L: [30, 50, -10, 40],
  lc: [0, -6]
}), keyframe(gatherToApex(timing, .34), {
  ...bothArms([-36, 14, -56, 62], [-10, 20, 0], [2, -14]),
  rf: [22, -10],
  lf: [22, -10]
}, "out"), keyframe(timing.M - .02, bothArms([-40, 12, -58, 56])), keyframe(timing.M + .07, {
  R: [-14, 60, -6, 14],
  rw: [10, 6, 0],
  rc: [2, -8],
  L: [-16, 66, -14, 20],
  lc: [0, -8]
}), keyframe(timing.M + .16, {
  R: [60, 92, 20, 10],
  rw: [30, -20, 0],
  rc: [8, -6],
  L: [10, 96, 0, 8],
  lw: [30, 0, 0],
  lc: [6, -4]
}), keyframe(timing.K + .02, {
  R: [164, 34, 12, 14],
  rw: [76, -30, 0],
  rf: [10, -18],
  rc: [20, 0],
  L: [6, 104, 0, 4],
  lf: [8, -22]
}), keyframe(timing.C + .02, {
  L: [-10, 96, 0, 8]
}), leftArmKey(gatherToApex(timing, .16), [-22, 6, 4, 46], 46), rightArmKey(gatherToApex(timing, .16), [74, 6, 4, 104], 30), leftArmKey(gatherToApex(timing, .44), [-18, 7, 4, 10], 48), rightArmKey(gatherToApex(timing, .44), [84, 34, 26, 118], 40), leftArmKey(timing.M, [-20, 7, 4, 8]), rightArmKey(timing.M, [76, 38, 30, 114]), leftArmKey(timing.K, [-50, 18, 8, 40], 48, "out"), rightArmKey(timing.K, [44, 20, 8, 30], 40, "out"), leftArmKey(timing.C, [-20, 26, 10, 40]), rightArmKey(timing.C, [26, 26, 10, 56], 34), leftArmKey(timing.C + .1, [22, 30, 10, 60], 30), rightArmKey(timing.C + .1, [46, 26, 10, 86], 26)];
const eclipseBall = timing => [heldBallKey(0, "r2"), heldBallKey(.3, "r"), heldBallKey(gatherToApex(timing, .3), "r2", {
  m: [.95, -.1, -.1]
}), heldBallKey(timing.M + .01, "r"), heldBallKey(timing.D, "r")];
const eclipseTransfer = timing => [keyframe(gatherToApex(timing, .14), {
  pel: [2, 38, 0]
}), keyframe(gatherToApex(timing, .4), {
  hip: [0, 2, 0],
  pel: [2, 136, 0]
}), keyframe(gatherToApex(timing, .72), {
  pel: [2, 268, 0]
}), keyframe(timing.M + .02, {
  pel: [0, 392, 0]
}), keyframe(timing.K, {
  hip: [0, 0, unchangedChannel],
  pel: [8, 496, 0]
}), ...turnKeys(timing, 540), keyframe(gatherToApex(timing, .16), {
  sp: [4, 10, 0],
  hd: [8, 8, 0],
  look: .2
}), keyframe(gatherToApex(timing, .4), {
  sp: [2, 6, 0],
  hd: [24, 8, 0],
  look: 0
}), keyframe(timing.M, {
  sp: [0, 6, 0],
  hd: [24, 8, 0]
}), keyframe(timing.K + .02, {
  sp: [-36, 0, 0],
  hd: [-16, 0, 0],
  look: .3
}), keyframe(gatherToApex(timing, .2), bothArms([126, 34, 2, 96], [68, -16, 0], [11, 0])), keyframe(gatherToApex(timing, .42), bothArms([158, 70, 26, 134], [60, 0, 0], [12, -10])), keyframe(timing.M - .02, bothArms([158, 72, 26, 132])), keyframe(timing.M + .12, {
  R: [170, 36, 8, 50],
  rw: [76, -28, 0],
  rf: [10, -18],
  L: [130, 84, 10, 40],
  lf: [8, -22]
}), keyframe(timing.K + .01, {
  R: [176, 24, 8, 8],
  rc: [21, 0]
}), keyframe(timing.K + .02, {
  L: [60, 108, 6, 6],
  lc: [10, -6]
}), keyframe(timing.C + .03, {
  L: [0, 102, 0, 8]
}), leftArmKey(gatherToApex(timing, .16), [44, 28, 8, 58], 36), rightArmKey(gatherToApex(timing, .16), [40, 28, 8, 62], 36), leftArmKey(gatherToApex(timing, .4), [46, 58, 14, 5], 42, "out"), rightArmKey(gatherToApex(timing, .4), [42, 58, 14, 6], 42, "out"), leftArmKey(timing.M, [42, 62, 14, 5]), rightArmKey(timing.M, [38, 62, 14, 6]), leftArmKey(timing.K, [-44, 26, 8, 70], 46, "out"), rightArmKey(timing.K + .01, [-36, 28, 8, 80], 46, "out"), leftArmKey(timing.C, [-10, 18, 6, 60]), rightArmKey(timing.C + .02, [-2, 20, 6, 74]), leftArmKey(timing.C + .11, [34, 20, 8, 60], 26), rightArmKey(timing.C + .12, [46, 22, 8, 84], 26)];
const eclipseTwist = timing => [keyframe(gatherToApex(timing, .16), {
  hip: [0, 2, 2],
  pel: [18, 34, 0]
}), keyframe(gatherToApex(timing, .4), {
  hip: [0, 6, 0],
  pel: [62, 124, 0]
}), keyframe(gatherToApex(timing, .72), {
  hip: [0, 7, 0],
  pel: [70, 258, 0]
}), keyframe(timing.M + .02, {
  hip: [0, 6, 0],
  pel: [58, 390, 0]
}), keyframe(timing.K, {
  hip: [0, 0, unchangedChannel],
  pel: [6, 498, 2]
}), ...turnKeys(timing, 540), keyframe(gatherToApex(timing, .18), {
  sp: [6, 10, 0],
  hd: [-12, 8, 0],
  look: .2
}), keyframe(gatherToApex(timing, .44), {
  sp: [-14, 0, 0],
  hd: [-28, 0, 0],
  look: 0
}), keyframe(timing.M, {
  sp: [-14, 0, 0],
  hd: [-28, 0, 0]
}), keyframe(timing.K + .02, {
  sp: [-38, -8, -4],
  hd: [-20, 0, 0],
  look: .3
}), keyframe(gatherToApex(timing, .38), {
  R: [8, 98, 26, 4],
  rw: [10, -20, 0],
  rf: [12, -20],
  rc: [12, -8],
  L: [2, 98, 0, 4],
  lw: [30, -10, 0],
  lf: [8, -22],
  lc: [12, -8]
}, "out"), keyframe(timing.M, {
  R: [16, 102, 28, 3],
  L: [6, 100, 0, 3]
}), keyframe(timing.K + .01, {
  R: [158, 52, 16, 10],
  rw: [70, -30, 0],
  rc: [20, -2],
  L: [10, 104, 0, 4]
}), keyframe(timing.C + .02, {
  L: [-10, 94, 0, 8]
}), leftArmKey(gatherToApex(timing, .18), [20, 8, 4, 60], 40), rightArmKey(gatherToApex(timing, .16), [30, 6, 4, 40], 40), leftArmKey(gatherToApex(timing, .42), [-22, 8, 6, 4], 50, "out"), rightArmKey(gatherToApex(timing, .4), [60, 4, 4, 4], 50, "out"), leftArmKey(timing.M, [-26, 8, 6, 4]), rightArmKey(timing.M, [56, 4, 4, 4]), leftArmKey(timing.K, [-54, 14, 6, 30], 48, "out"), rightArmKey(timing.K, [10, 10, 4, 14], 46), leftArmKey(timing.C, [-16, 20, 6, 50]), rightArmKey(timing.C, [30, 16, 4, 40], 36), leftArmKey(timing.C + .1, [36, 20, 8, 70], 26), rightArmKey(timing.C + .1, [48, 20, 8, 66], 26)];
const eclipseRecipes = persona => [{
  g: 0,
  main: eclipseSweep,
  turn: 540,
  legs: noKeyframes,
  arm: noKeyframes,
  rim: {
    over: .38
  },
  ball: eclipseBall
}, {
  g: 1,
  main: eclipseTransfer,
  turn: 540,
  legs: noKeyframes,
  arm: noKeyframes,
  rim: {
    over: .38
  },
  ball: value => heldBallTrack([value.M + .04, "r"])(value)
}, {
  g: 2,
  main: eclipseTwist,
  turn: 540,
  legs: noKeyframes,
  arm: noKeyframes,
  rim: {
    over: .38
  },
  ball: heldBallTrack([.32, "r"])
}];
const meteorStrike = (timing, yaw = 0) => [...squareContact(timing, yaw), keyframe(timing.K, {
  hip: [0, 7, -3]
}), keyframe(timing.C, {
  hip: [0, 1, -8]
}), keyframe(timing.C + .22, {
  hip: [0, 0, 0],
  pel: [2, yaw, 0]
}), keyframe(timing.C + .02, {
  hd: [-10, 0, 0]
}), keyframe(timing.T + .005, bothArms([180, 12, 4, 40])), keyframe(timing.C, bothArms([136, 4, 0, 8], [60, 32, 0], [6, 11]), "hit")];
const soaringMeteor = timing => [keyframe(gatherToApex(timing, .16), {
  hip: [0, 3, 2],
  pel: [-6, 6, 0]
}), keyframe(gatherToApex(timing, .4), {
  hip: [0, 8, 2],
  pel: [12, 44, -6]
}), keyframe(gatherToApex(timing, .8), {
  hip: [0, 12, 2],
  pel: [18, 66, -8]
}), keyframe(timing.M + .05, {
  hip: [0, 12, 0],
  pel: [12, 58, -6]
}), keyframe(timing.K, {
  pel: [-16, 6, 0]
}), ...meteorStrike(timing), keyframe(gatherToApex(timing, .18), {
  sp: [-12, -10, 0],
  hd: [-14, 0, 0]
}), keyframe(gatherToApex(timing, .44), {
  sp: [-28, -4, 0],
  hd: [-10, 0, 0]
}), keyframe(timing.M, {
  sp: [-32, 0, 0],
  hd: [16, 0, 0]
}), keyframe(timing.K + .02, {
  sp: [-38, 0, 0],
  hd: [16, 0, 0]
}), keyframe(gatherToApex(timing, .2), {
  R: [104, 66, 14, 36],
  rw: [66, -36, 0],
  rf: [8, -20],
  rc: [11, -1],
  L: [98, 66, 6, 34],
  lw: [40, 0, 0],
  lf: [8, -22],
  lc: [10, 0]
}), keyframe(gatherToApex(timing, .46), {
  R: [16, 114, 30, 5],
  rw: [30, -20, 0],
  rc: [13, -10],
  L: [12, 112, 26, 4],
  lc: [13, -10]
}, "out"), keyframe(gatherToApex(timing, .84), {
  R: [4, 106, 26, 4],
  L: [0, 104, 24, 4]
}), keyframe(timing.M + .14, {
  ...bothArms([150, 74, 18, 40], [70, -20, 0], [16, -6]),
  lf: [16, -16]
}), keyframe(timing.K + .015, bothArms([190, 26, 10, 104], [70, -20, 0], [16, -10])), leftArmKey(gatherToApex(timing, .16), [-40, 8, 4, 20], 48), rightArmKey(gatherToApex(timing, .16), [76, 8, 4, 80], 30), leftArmKey(gatherToApex(timing, .4), [-4, 48, 14, 5], 50, "out"), rightArmKey(gatherToApex(timing, .42), [0, 48, 14, 5], 50, "out"), leftArmKey(timing.M, [-12, 52, 14, 6]), rightArmKey(timing.M, [-8, 52, 14, 6]), leftArmKey(timing.K, [-46, 26, 10, 104], 48, "out"), rightArmKey(timing.K + .01, [-40, 28, 10, 108], 48, "out"), leftArmKey(timing.S + .02, [-48, 26, 10, 112]), rightArmKey(timing.S + .02, [-42, 28, 10, 116]), ...lowerArms(timing, [58, 30, 10, 40], [52, 32, 10, 44])];
const spinningMeteor = timing => [keyframe(gatherToApex(timing, .14), {
  hip: [0, 2, 1],
  pel: [14, 10, 0]
}), keyframe(gatherToApex(timing, .42), {
  hip: [0, 8, 1],
  pel: [24, 118, 0]
}), keyframe(gatherToApex(timing, .74), {
  hip: [0, 11, 1],
  pel: [10, 268, 0]
}), keyframe(timing.M, {
  hip: [0, 12, 0],
  pel: [-10, 346, 0]
}), keyframe(timing.K, {
  pel: [-15, 360, 0]
}), ...meteorStrike(timing, 360), keyframe(gatherToApex(timing, .16), {
  sp: [34, 0, 0],
  hd: [22, 0, 0],
  look: 0
}), keyframe(gatherToApex(timing, .46), {
  sp: [50, 8, 0],
  hd: [34, 0, 0]
}), keyframe(gatherToApex(timing, .76), {
  sp: [30, 10, 0],
  hd: [20, 0, 0]
}), keyframe(timing.M, {
  sp: [-20, 0, 0],
  hd: [-16, 0, 0],
  look: .5
}), keyframe(timing.K + .02, {
  sp: [-30, 0, 0],
  hd: [14, 0, 0],
  look: 1
}), keyframe(gatherToApex(timing, .16), {
  R: [66, 8, -36, 110],
  rw: [30, 0, 0],
  rc: [2, 10],
  L: [62, 10, -44, 110],
  lw: [30, 0, 0],
  lc: [2, 10]
}), keyframe(gatherToApex(timing, .44), {
  R: [78, 4, -44, 126],
  L: [76, 6, -50, 126]
}), keyframe(gatherToApex(timing, .76), {
  R: [84, 10, -34, 104],
  L: [80, 10, -40, 104]
}), keyframe(timing.M, bothArms([172, 14, 2, 8], [80, -30, 0], [20, 0]), "out"), keyframe(timing.K + .015, bothArms([190, 14, 6, 14], [76, -34, 0], [19, -9])), leftArmKey(gatherToApex(timing, .16), [88, 12, 6, 112], 20), rightArmKey(gatherToApex(timing, .16), [82, 12, 6, 108], 20), leftArmKey(gatherToApex(timing, .44), [126, 14, 6, 142], 30, "out"), rightArmKey(gatherToApex(timing, .44), [124, 14, 6, 142], 30, "out"), leftArmKey(gatherToApex(timing, .76), [104, 14, 6, 124]), rightArmKey(gatherToApex(timing, .76), [100, 14, 6, 120]), leftArmKey(timing.M + .01, [-14, 7, 4, 5], 52, "out"), rightArmKey(timing.M + .03, [-12, 7, 4, 5], 52, "out"), leftArmKey(timing.K + .02, [-36, 9, 4, 14]), rightArmKey(timing.K + .02, [-34, 10, 4, 16]), ...lowerArms(timing, [62, 16, 6, 26], [56, 17, 6, 30])];
const tuckedMeteor = timing => [keyframe(gatherToApex(timing, .16), {
  hip: [0, 3, 2],
  pel: [-8, -8, -2]
}), keyframe(gatherToApex(timing, .42), {
  hip: [0, 6, 1],
  pel: [-8, 0, 0]
}), keyframe(gatherToApex(timing, .8), {
  hip: [0, 11, -2],
  pel: [6, 0, 0]
}), keyframe(timing.M + .03, {
  hip: [0, 11, -3],
  pel: [10, 0, 0]
}), keyframe(timing.K, {
  pel: [-18, 0, 0]
}), ...meteorStrike(timing), keyframe(gatherToApex(timing, .18), {
  sp: [-10, -6, 0],
  hd: [-14, 0, 0]
}), keyframe(gatherToApex(timing, .44), {
  sp: [-16, 0, 0],
  hd: [-16, 0, 0]
}), keyframe(gatherToApex(timing, .8), {
  sp: [48, 0, 0],
  hd: [0, 0, 0],
  look: .4
}), keyframe(timing.M + .03, {
  sp: [54, 0, 0]
}), keyframe(timing.K + .02, {
  sp: [-38, 0, 0],
  hd: [12, 0, 0],
  look: 1
}), keyframe(gatherToApex(timing, .2), bothArms([128, 14, -5, 44], [68, -26, 0], [12, 3])), keyframe(gatherToApex(timing, .46), bothArms([178, 13, 2, 6], [80, -34, 0], [21, 0]), "out"), keyframe(gatherToApex(timing, .8), bothArms([92, 5, -8, 6], [40, -20, 0], [2, 15]), "out"), keyframe(timing.M + .03, bothArms([86, 4, -8, 5])), keyframe(timing.K + .015, bothArms([194, 20, 8, 50], [74, -24, 0], [17, -11])), leftArmKey(gatherToApex(timing, .16), [88, 8, 4, 70], 20), rightArmKey(gatherToApex(timing, .16), [-34, 6, 4, 14], 48), leftArmKey(gatherToApex(timing, .42), [0, 8, 4, 8], 50), rightArmKey(gatherToApex(timing, .42), [-6, 7, 4, 5], 50), leftArmKey(gatherToApex(timing, .8), [112, 32, 12, 4], 40, "out"), rightArmKey(gatherToApex(timing, .82), [110, 32, 12, 4], 40, "out"), leftArmKey(timing.M + .03, [118, 34, 12, 4]), rightArmKey(timing.M + .03, [116, 34, 12, 4]), leftArmKey(timing.K + .01, [-44, 22, 8, 40], 50, "out"), rightArmKey(timing.K + .02, [-40, 24, 8, 44], 50, "out"), ...lowerArms(timing, [66, 24, 8, 36], [60, 26, 8, 42])];
const meteorRecipes = persona => [{
  g: 0,
  main: soaringMeteor,
  legs: noKeyframes,
  rim: {
    over: .6,
    lead: .15
  },
  ball: value => heldBallTrack([.3, "r"], [value.M + .12, "r2"])(value)
}, {
  g: 1,
  main: spinningMeteor,
  turn: 360,
  legs: noKeyframes,
  rim: {
    over: .6,
    lead: .15
  }
}, {
  g: 2,
  main: tuckedMeteor,
  legs: noKeyframes,
  rim: {
    over: .6,
    lead: .15
  }
}];

export { eclipseRecipes, meteorRecipes }
