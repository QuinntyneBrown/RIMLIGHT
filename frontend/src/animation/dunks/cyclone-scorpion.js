// Body motion, transfer, contact and reaction tracks. See issues 067.

import { keyframe } from '../../motion/decoder.js'
import { bothArms, gatherToApex, heldBallTrack, highGripKeys, leftArmKey, lowerArms, noKeyframes, oppositeLegTrack, reverseContact, rightArmKey, rightStride, splitKick, trailLeftLeg, tuckBothLegs } from './keys.js'
import { byFinishStyle } from './style.js'

const oneHandCyclone = timing => [keyframe(gatherToApex(timing, .18), {
  pel: [2, 66, 3]
}), keyframe(gatherToApex(timing, .45), {
  pel: [0, 206, 3]
}), keyframe(gatherToApex(timing, .72), {
  pel: [-2, 372, 3]
}), keyframe(timing.M, {
  pel: [-5, 532, 3]
}), keyframe(timing.K, {
  pel: [-14, 664, 5]
}), keyframe(timing.C - .045, {
  pel: [0, 708, 1]
}), keyframe(timing.C, {
  pel: [14, 726, 0]
}), keyframe(timing.C + .05, {
  pel: [25, 734, 0]
}), keyframe(gatherToApex(timing, .2), {
  sp: [2, 26, 2],
  hd: [2, 20, 0],
  look: .15
}), keyframe(gatherToApex(timing, .5), {
  sp: [-3, 18, 0],
  hd: [0, 22, 0]
}), keyframe(timing.M - .04, {
  sp: [-4, 14, 0]
}), keyframe(timing.K + .01, {
  sp: [-28, -40, -6],
  hd: [0, 10, 0],
  look: .8
}), keyframe(timing.T + .02, {
  sp: [-14, -18, -4],
  hd: [0, 0, 0],
  look: 1
}), keyframe(timing.C, {
  sp: [20, 12, 4]
}), keyframe(timing.C + .06, {
  sp: [38, 20, 4]
}), keyframe(gatherToApex(timing, .4), {
  R: [68, -4, -52, 124],
  rw: [50, -10, 0],
  rc: [4, 11],
  L: [62, 2, -60, 120],
  lw: [40, 0, 0],
  lc: [4, 11]
}), keyframe(timing.M - .05, {
  R: [70, -4, -52, 124],
  L: [64, 2, -60, 120]
}), ...highGripKeys(timing, [176, 52, 22, 100]), keyframe(timing.K, {
  L: [26, 104, 0, 6],
  lf: [10, -20],
  lc: [10, -6]
}, "out"), keyframe(timing.C - .03, {
  L: [12, 92, 0, 14]
}), keyframe(timing.C + .06, {
  L: [-32, 60, 0, 28],
  lc: [0, -10],
  lf: [70, 20]
}), leftArmKey(gatherToApex(timing, .18), [-10, -2, 4, 14], 48), rightArmKey(gatherToApex(timing, .2), [40, -8, -4, 66], 46), leftArmKey(gatherToApex(timing, .44), [0, -7, 4, 5], 50), rightArmKey(gatherToApex(timing, .46), [8, -13, -6, 22], 50), leftArmKey(timing.M - .02, [0, -7, 4, 5]), rightArmKey(timing.M - .02, [8, -13, -6, 20]), leftArmKey(timing.K, [-54, 14, 6, 26], 46, "out"), rightArmKey(timing.K, [80, 15, 6, 8], 36, "out"), ...lowerArms(timing, [54, 14, 4, 84], [30, 14, 4, 40])];
const transferCyclone = timing => [keyframe(gatherToApex(timing, .2), {
  pel: [2, 62, -4]
}), keyframe(gatherToApex(timing, .52), {
  pel: [-4, 202, -6]
}), keyframe(gatherToApex(timing, .8), {
  pel: [-3, 334, -4]
}), keyframe(timing.M + .04, {
  pel: [2, 500, 0]
}), keyframe(timing.K - .01, {
  pel: [-8, 652, 4]
}), keyframe(timing.C - .05, {
  pel: [0, 706, 1]
}), keyframe(timing.C, {
  pel: [14, 726, 0]
}), keyframe(timing.C + .05, {
  pel: [25, 734, 0]
}), keyframe(gatherToApex(timing, .22), {
  sp: [-4, 18, 0],
  hd: [-6, 18, 0],
  look: .3
}), keyframe(gatherToApex(timing, .56), {
  sp: [-12, 14, -4],
  hd: [-10, 16, 0]
}), keyframe(timing.M - .02, {
  sp: [10, 14, 0],
  hd: [6, 16, 0],
  look: .1
}), keyframe(timing.K + .01, {
  sp: [-24, -36, -6],
  hd: [0, 10, 0],
  look: .8
}), keyframe(timing.T + .02, {
  sp: [-14, -18, -4],
  hd: [0, 0, 0],
  look: 1
}), keyframe(timing.C, {
  sp: [20, 12, 4]
}), keyframe(timing.C + .06, {
  sp: [38, 20, 4]
}), keyframe(gatherToApex(timing, .4), {
  R: [20, 102, 26, 5],
  rw: [10, -20, 0],
  rf: [12, -20],
  rc: [11, -8],
  L: [10, 100, 0, 4],
  lw: [20, -10, 0],
  lf: [8, -22],
  lc: [11, -8]
}, "out"), keyframe(gatherToApex(timing, .72), {
  R: [26, 106, 26, 4],
  L: [16, 104, 0, 4]
}), keyframe(timing.M + .01, {
  R: [66, 6, -46, 116],
  rc: [2, 12],
  L: [60, 10, -54, 112],
  lc: [2, 12]
}), ...highGripKeys(timing, [176, 52, 22, 96]), keyframe(timing.K + .01, {
  L: [30, 106, 0, 6],
  lc: [10, -6]
}, "out"), keyframe(timing.C - .03, {
  L: [12, 92, 0, 14]
}), keyframe(timing.C + .06, {
  L: [-32, 60, 0, 28],
  lc: [0, -10],
  lf: [70, 20]
}), leftArmKey(gatherToApex(timing, .16), [20, 22, 6, 40], 40), rightArmKey(gatherToApex(timing, .16), [44, 22, 6, 60], 40), leftArmKey(gatherToApex(timing, .42), [-44, 34, 10, 8], 48, "out"), rightArmKey(gatherToApex(timing, .44), [70, 38, 10, 6], 38, "out"), leftArmKey(gatherToApex(timing, .74), [-48, 36, 10, 8]), rightArmKey(gatherToApex(timing, .74), [74, 40, 10, 6]), leftArmKey(timing.M + .02, [6, -5, 4, 12], 50), rightArmKey(timing.M + .02, [14, -11, -4, 30], 50), leftArmKey(timing.K + .02, [-40, 13, 4, 74], 46, "out"), rightArmKey(timing.K + .02, [70, 14, 4, 60], 30, "out"), ...lowerArms(timing)];
const counterCyclone = timing => [keyframe(gatherToApex(timing, .18), {
  pel: [6, -64, -14]
}), keyframe(gatherToApex(timing, .5), {
  pel: [9, -220, -26]
}), keyframe(gatherToApex(timing, .8), {
  pel: [10, -388, -29]
}), keyframe(timing.M + .05, {
  pel: [6, -528, -24]
}), keyframe(timing.K, {
  pel: [-4, -640, -12]
}), keyframe(timing.C - .045, {
  pel: [2, -708, -2]
}), keyframe(timing.C, {
  pel: [14, -720, 0]
}), keyframe(timing.C + .05, {
  pel: [25, -712, 0]
}), keyframe(gatherToApex(timing, .2), {
  sp: [-8, -22, -10],
  hd: [-6, -20, -6],
  look: .2
}), keyframe(gatherToApex(timing, .55), {
  sp: [-18, -16, -14]
}), keyframe(timing.M, {
  sp: [-18, -18, -14],
  hd: [-8, -16, -6]
}), keyframe(timing.K + .02, {
  sp: [-26, -34, -8],
  hd: [0, -8, 0],
  look: .8
}), keyframe(timing.T + .02, {
  sp: [-14, -18, -4],
  hd: [0, 0, 0],
  look: 1
}), keyframe(timing.C, {
  sp: [20, 12, 4]
}), keyframe(timing.C + .06, {
  sp: [38, 20, 4]
}), keyframe(gatherToApex(timing, .24), {
  R: [126, 36, 6, 46],
  rw: [70, -30, 0],
  rc: [12, -1]
}), keyframe(gatherToApex(timing, .56), {
  R: [174, 26, 8, 6],
  rw: [80, -36, 0],
  rf: [8, -20],
  rc: [21, -2]
}), keyframe(timing.M + .05, {
  R: [176, 24, 8, 6]
}), ...highGripKeys(timing, [182, 46, 20, 96]), keyframe(gatherToApex(timing, .2), {
  L: [64, 0, -50, 90],
  lc: [2, 12]
}), keyframe(gatherToApex(timing, .5), {
  L: [30, -22, -56, 98],
  lf: [60, 14]
}), keyframe(timing.M + .03, {
  L: [32, -18, -54, 96]
}), keyframe(timing.K, {
  L: [56, 84, -10, 14],
  lf: [8, -22],
  lc: [8, 0]
}, "out"), keyframe(timing.C - .02, {
  L: [20, 88, 0, 18]
}), keyframe(timing.C + .06, {
  L: [-26, 66, 0, 26],
  lc: [0, -10]
})];
const cycloneRecipes = persona => [{
  g: 0,
  main: oneHandCyclone,
  turn: 720,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: value => heldBallTrack([value.M - .02, "r"])(value),
  rim: {
    over: .36
  }
}, {
  g: 1,
  main: transferCyclone,
  turn: 720,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: value => heldBallTrack([.3, "r"], [value.M - .01, "r2"], [value.M + .07, "r"])(value),
  rim: {
    over: .36
  }
}, {
  g: 2,
  main: counterCyclone,
  turn: -720,
  legs: oppositeLegTrack(byFinishStyle(persona, {
    mass: splitKick,
    spring: rightStride,
    quiet: tuckBothLegs,
    show: trailLeftLeg
  })),
  arm: noKeyframes,
  rim: {
    over: .36
  }
}];
const scorpionArc = timing => [keyframe(gatherToApex(timing, .2), {
  pel: [0, 48, 4]
}), keyframe(gatherToApex(timing, .55), {
  pel: [6, 130, 2]
}), keyframe(timing.M - .02, {
  pel: [20, 176, 0]
}), keyframe(timing.K + .02, {
  pel: [24, 182, 0]
}), ...reverseContact(timing, 181), keyframe(gatherToApex(timing, .24), {
  sp: [-2, 10, 0],
  hd: [-6, 6, 0]
}), keyframe(gatherToApex(timing, .6), {
  sp: [-16, 4, 0],
  hd: [-20, 0, 0],
  look: .4
}), keyframe(timing.M, {
  sp: [-46, 0, 0],
  hd: [-38, 0, 0],
  look: .1
}), keyframe(timing.K + .03, {
  sp: [-52, 0, 0],
  hd: [-42, 0, 0]
}), keyframe(gatherToApex(timing, .28), bothArms([136, 14, -6, 42], [70, -26, 0], [12, 3])), keyframe(gatherToApex(timing, .66), bothArms([178, 14, 2, 20], undefined, [18, -2])), keyframe(timing.M + .02, bothArms([194, 16, 6, 44], [74, -30, 0], [16, -12])), keyframe(timing.K + .02, bothArms([200, 16, 8, 54])), keyframe(timing.T + .005, bothArms([200, 12, 4, 24])), keyframe(timing.C, bothArms([198, 8, 6, 12], [70, 36, 0], [14, -8]), "hit"), leftArmKey(gatherToApex(timing, .24), [-14, 8, 4, 50], 44), rightArmKey(gatherToApex(timing, .26), [52, 8, 4, 88], 30), leftArmKey(gatherToApex(timing, .6), [-36, 14, 6, 84], 46), rightArmKey(gatherToApex(timing, .62), [-14, 14, 6, 92], 46), leftArmKey(timing.M, [-58, 18, 8, 116], 48, "out"), rightArmKey(timing.M + .02, [-52, 20, 8, 122], 48, "out"), leftArmKey(timing.S + .02, [-62, 18, 8, 126]), rightArmKey(timing.S + .03, [-56, 20, 8, 130]), leftArmKey(timing.C - .005, [6, 24, 10, 74]), rightArmKey(timing.C + .02, [12, 26, 10, 80]), leftArmKey(timing.C + .09, [66, 26, 10, 70], 14), rightArmKey(timing.C + .1, [72, 28, 10, 84], 14)];
const scorpionTuck = timing => [keyframe(gatherToApex(timing, .2), {
  pel: [16, 38, 0]
}), keyframe(gatherToApex(timing, .5), {
  pel: [30, 116, 0]
}), keyframe(gatherToApex(timing, .82), {
  pel: [14, 168, 0]
}), keyframe(timing.M + .04, {
  pel: [4, 182, 0]
}), keyframe(timing.K + .02, {
  pel: [7, 184, 0]
}), ...reverseContact(timing, 181), keyframe(gatherToApex(timing, .22), {
  sp: [26, 10, 0],
  hd: [12, 4, 0],
  look: 0
}), keyframe(gatherToApex(timing, .53), {
  sp: [52, 2, 0],
  hd: [6, 0, 0]
}), keyframe(gatherToApex(timing, .86), {
  sp: [-8, 0, 0],
  hd: [-22, 0, 0]
}), keyframe(timing.M + .06, {
  sp: [-36, 0, 0],
  hd: [-38, 0, 0]
}), keyframe(timing.K + .03, {
  sp: [-43, 0, 0],
  hd: [-40, 0, 0]
}), keyframe(gatherToApex(timing, .48), bothArms([84, 4, -8, 10], [42, -20, 0], [0, 15])), keyframe(timing.M + .03, bothArms([186, 20, 4, 8], [76, -30, 0], [20, -8])), keyframe(timing.K + .02, bothArms([192, 20, 6, 8])), keyframe(timing.C, bothArms([198, 8, 6, 12], [70, 36, 0], [14, -8]), "hit"), leftArmKey(gatherToApex(timing, .2), [76, 8, 4, 40], 30), rightArmKey(gatherToApex(timing, .22), [72, 9, 4, 44], 30), leftArmKey(gatherToApex(timing, .48), [118, 7, 4, 5], 38, "out"), rightArmKey(gatherToApex(timing, .5), [114, 8, 4, 4], 38, "out"), leftArmKey(gatherToApex(timing, .86), [10, 22, 6, 14], 46), rightArmKey(gatherToApex(timing, .88), [14, 22, 6, 18], 46), leftArmKey(timing.M + .05, [-42, 34, 12, 10], 48, "out"), rightArmKey(timing.M + .07, [-38, 36, 12, 12], 48, "out"), leftArmKey(timing.S + .02, [-48, 36, 12, 20]), rightArmKey(timing.S + .02, [-44, 38, 12, 22]), leftArmKey(timing.C, [-4, 20, 6, 58]), rightArmKey(timing.C + .02, [2, 20, 6, 66]), leftArmKey(timing.C + .1, [46, 18, 6, 66], 20), rightArmKey(timing.C + .11, [54, 20, 6, 80], 20)];
const counterScorpion = timing => [keyframe(gatherToApex(timing, .2), {
  pel: [-2, -50, -6]
}), keyframe(gatherToApex(timing, .56), {
  pel: [2, -130, -10]
}), keyframe(timing.M, {
  pel: [12, -176, -12]
}), keyframe(timing.K + .02, {
  pel: [15, -182, -12]
}), ...reverseContact(timing, -181), keyframe(gatherToApex(timing, .22), {
  sp: [-6, -18, -4],
  hd: [-10, -10, 0]
}), keyframe(gatherToApex(timing, .6), {
  sp: [-20, -10, -8],
  hd: [-22, -10, 0],
  look: .4
}), keyframe(timing.M + .02, {
  sp: [-42, -6, -10],
  hd: [-36, -8, 0],
  look: .1
}), keyframe(timing.K + .03, {
  sp: [-47, -4, -10]
}), keyframe(gatherToApex(timing, .26), bothArms([134, 18, -6, 42], [72, -26, 0], [12, 1])), keyframe(gatherToApex(timing, .6), bothArms([176, 20, 2, 9], [80, -34, 0], [19, -4])), keyframe(timing.M, bothArms([192, 22, 6, 6], [80, -34, 0], [18, -12])), keyframe(timing.K + .02, bothArms([196, 22, 6, 6])), keyframe(timing.C, bothArms([200, 9, 6, 10], [70, 36, 0], [14, -10]), "hit"), leftArmKey(gatherToApex(timing, .22), [62, 18, 8, 92], 30), rightArmKey(gatherToApex(timing, .2), [-26, 6, 4, 10], 48), leftArmKey(gatherToApex(timing, .6), [-14, 34, 16, 96], 44), rightArmKey(gatherToApex(timing, .6), [-4, 5, 4, 4], 50), leftArmKey(timing.M, [-54, 46, 20, 84], 48, "out"), rightArmKey(timing.M, [8, 4, 4, 2], 50), leftArmKey(timing.S + .02, [-56, 46, 20, 92]), rightArmKey(timing.S, [12, 4, 4, 2]), leftArmKey(timing.C, [8, 28, 10, 74]), rightArmKey(timing.C, [28, 10, 4, 26], 36), leftArmKey(timing.C + .09, [50, 24, 10, 80], 20), rightArmKey(timing.C + .09, [44, 18, 6, 56], 20)];
const scorpionRecipes = persona => [{
  g: 0,
  main: scorpionArc,
  turn: 180,
  legs: noKeyframes,
  rim: {
    over: .42
  }
}, {
  g: 1,
  main: scorpionTuck,
  turn: 180,
  legs: noKeyframes,
  rim: {
    over: .42
  }
}, {
  g: 2,
  main: counterScorpion,
  turn: -180,
  legs: noKeyframes,
  rim: {
    over: .42
  }
}];

export { cycloneRecipes, scorpionRecipes }
