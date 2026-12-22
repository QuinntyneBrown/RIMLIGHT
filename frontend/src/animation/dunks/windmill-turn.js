// Takeoff, finish and release pose recipes. See issues 068.

import { bendGuideHand, cyclingLegs, foldRightKnee, gatherToApex, heldBallTrack, highGripKeys, leadRightKnee, leftArmKey, leftReachKeys, leftStride, liftGuideHand, lowGripKeys, lowerArms, noKeyframes, oppositeLegTrack, rightArmKey, rightStride, sweepingGuideHand, torsoKeys, trailGuideHand, trailLeftLeg, tuckBothLegs, twistingContact } from './keys.js'
import { keyframe } from '../../motion/decoder.js'
import { byFinishStyle } from './style.js'

const windmillSweep = timing => [...torsoKeys(gatherToApex(timing, .2), [-8, 12, 2], [-8, 10, 2], [-10, 0, 0]), ...torsoKeys(gatherToApex(timing, .55), [0, -10, 5], [6, -26, 2], [-4, 0, 0]), ...torsoKeys(gatherToApex(timing, 1), [-15, -28, 7], [-24, -46, -7], [0, 0, 0]), ...torsoKeys(timing.K, [-21, -33, 7], [-30, -50, -8]), ...twistingContact(timing), keyframe(gatherToApex(timing, .38), {
  R: [42, 32, -6, 22],
  rw: [36, 0, 0],
  rf: [22, -6],
  rc: [0, 6]
}), keyframe(gatherToApex(timing, .68), {
  R: [-40, 40, 3, 6],
  rw: [32, 20, 0],
  rc: [3, -7]
}), keyframe(gatherToApex(timing, 1.02), {
  R: [-104, 47, 9, 4],
  rw: [42, 24, 0],
  rc: [12, -14]
}), ...lowGripKeys(timing)];
const windmillTuck = timing => [...torsoKeys(gatherToApex(timing, .16), [6, -6, 0], [8, -8, 0]), ...torsoKeys(gatherToApex(timing, .46), [30, -26, -5], [40, -30, -8], [6, 0, 0], .7), ...torsoKeys(gatherToApex(timing, .98), [-8, -26, 4], [-26, -44, -6], [0, 0, 0], 1), ...torsoKeys(timing.K, [-13, -30, 4], [-34, -48, -7]), ...twistingContact(timing), keyframe(gatherToApex(timing, .36), {
  R: [44, 26, -14, 30],
  rw: [32, -4, 0],
  rf: [20, -8],
  rc: [-3, 8]
}), keyframe(gatherToApex(timing, .66), {
  R: [-38, 44, 3, 10],
  rw: [32, 18, 0],
  rc: [3, -7]
}), keyframe(gatherToApex(timing, 1), {
  R: [-108, 49, 9, 6],
  rw: [42, 24, 0],
  rc: [12, -14]
}), ...lowGripKeys(timing, [-128, 46, 10, 6]), keyframe(gatherToApex(timing, .36), {
  L: [50, 0, -32, 36],
  lw: [22, 0, 0],
  lc: [0, 12]
}), ...leftReachKeys(timing, gatherToApex(timing, .86)), leftArmKey(gatherToApex(timing, .4), [116, 14, 8, 128], 10), rightArmKey(gatherToApex(timing, .44), [110, 16, 8, 122], 10), leftArmKey(gatherToApex(timing, .96), [-36, 12, 6, 98], 46, "out"), rightArmKey(gatherToApex(timing, 1.02), [-26, 14, 6, 108], 46, "out"), leftArmKey(timing.S, [-44, 13, 6, 110]), rightArmKey(timing.S, [-36, 15, 6, 118]), ...lowerArms(timing, [72, 12, 4, 52], [62, 13, 4, 64])];
const windmillCross = timing => [...torsoKeys(gatherToApex(timing, .2), [-4, -12, 6], [-4, -12, 6], [-8, 0, 0]), ...torsoKeys(gatherToApex(timing, .6), [-4, -22, 20], [-6, -22, 20], [0, 0, -8]), ...torsoKeys(gatherToApex(timing, 1), [-8, -26, 24], [-16, -32, 18], [0, 0, -12]), ...torsoKeys(timing.K, [-10, -28, 22], [-20, -36, 18]), ...twistingContact(timing), keyframe(gatherToApex(timing, .4), {
  R: [36, 74, 12, 14],
  rw: [28, 6, 0],
  rf: [20, -4],
  rc: [3, 0]
}), keyframe(gatherToApex(timing, .7), {
  R: [-26, 84, 18, 5],
  rw: [24, 20, 0],
  rc: [7, -8]
}), keyframe(gatherToApex(timing, 1.02), {
  R: [-80, 88, 20, 4],
  rc: [13, -11]
}), ...lowGripKeys(timing, [-98, 84, 18, 5])];
const windmillRecipes = persona => [{
  g: 0,
  wind: true,
  main: windmillSweep,
  legs: byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: foldRightKnee,
    quiet: foldRightKnee,
    show: foldRightKnee
  }),
  arm: byFinishStyle(persona, {
    mass: sweepingGuideHand,
    spring: liftGuideHand,
    quiet: liftGuideHand,
    show: liftGuideHand
  }),
  ball: heldBallTrack([.27, "r"]),
  rim: {
    over: .42,
    lead: .13
  }
}, {
  g: 1,
  wind: true,
  main: windmillTuck,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: heldBallTrack([.46, "r"]),
  rim: {
    over: .42,
    lead: .13
  }
}, {
  g: 2,
  wind: true,
  main: windmillCross,
  legs: oppositeLegTrack(byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: foldRightKnee,
    quiet: trailLeftLeg,
    show: cyclingLegs
  })),
  arm: byFinishStyle(persona, {
    mass: trailGuideHand,
    spring: bendGuideHand,
    quiet: trailGuideHand,
    show: bendGuideHand
  }),
  ball: heldBallTrack([.27, "r"]),
  rim: {
    over: .42,
    lead: .13
  }
}];
const straightTurn = timing => [keyframe(gatherToApex(timing, .16), {
  pel: [-4, 44, 3]
}), keyframe(gatherToApex(timing, .5), {
  pel: [-3, 164, 4]
}), keyframe(gatherToApex(timing, .9), {
  pel: [-6, 268, 4]
}), keyframe(timing.K, {
  pel: [-9, 322, 3]
}), keyframe(timing.C - .05, {
  pel: [2, 354, 1]
}), keyframe(timing.C, {
  pel: [13, 364, 0]
}), keyframe(timing.C + .05, {
  pel: [22, 372, 0]
}), keyframe(gatherToApex(timing, .2), {
  sp: [-6, 18, 2],
  look: .3,
  hd: [-10, 24, 0]
}), keyframe(gatherToApex(timing, .55), {
  sp: [-12, 14, 0]
}), keyframe(gatherToApex(timing, 1), {
  sp: [-15, -4, -2],
  look: .9,
  hd: [-6, 10, 0]
}), keyframe(timing.K + .02, {
  sp: [-20, -22, -4]
}), keyframe(timing.C - .005, {
  sp: [20, 10, 4],
  look: 1,
  hd: [0, 0, 0]
}), keyframe(timing.C + .06, {
  sp: [36, 18, 4]
}), keyframe(gatherToApex(timing, .34), {
  R: [134, 13, -5, 40],
  rw: [78, -30, 0],
  rc: [13, 3],
  L: [132, 12, -12, 42],
  lw: [64, -22, 0],
  lc: [13, 3]
}), keyframe(gatherToApex(timing, .72), {
  R: [175, 12, 2, 7],
  rc: [20, 0],
  L: [174, 12, 0, 9],
  lc: [20, 0]
}), keyframe(timing.M - .02, {
  R: [178, 13, 2, 9],
  L: [175, 13, 0, 12]
}), ...highGripKeys(timing, [182, 38, 14, 72], [174, 16, 6, 34]), keyframe(timing.K + .01, {
  L: [142, 62, 4, 10],
  lw: [50, -10, 0],
  lf: [8, -22]
}), keyframe(timing.C - .03, {
  L: [62, 108, 6, 8],
  lc: [10, -6]
}), keyframe(timing.C + .06, {
  L: [-20, 84, 0, 18]
})];
const foldedTurn = timing => [keyframe(gatherToApex(timing, .16), {
  pel: [16, 40, 0]
}), keyframe(gatherToApex(timing, .45), {
  pel: [24, 176, 2]
}), keyframe(gatherToApex(timing, .8), {
  pel: [4, 292, 3]
}), keyframe(timing.K, {
  pel: [-10, 336, 4]
}), keyframe(timing.C - .05, {
  pel: [2, 356, 1]
}), keyframe(timing.C, {
  pel: [13, 364, 0]
}), keyframe(timing.C + .05, {
  pel: [22, 370, -2]
}), keyframe(gatherToApex(timing, .2), {
  sp: [34, 18, 0],
  look: .1,
  hd: [18, 10, 0]
}), keyframe(gatherToApex(timing, .5), {
  sp: [42, 12, 0]
}), keyframe(gatherToApex(timing, .88), {
  sp: [-14, -20, -4],
  look: .9,
  hd: [-4, 6, 0]
}), keyframe(timing.K + .02, {
  sp: [-26, -38, -8]
}), keyframe(timing.C - .005, {
  sp: [20, 8, 2],
  look: 1,
  hd: [0, 0, 0]
}), keyframe(timing.C + .06, {
  sp: [36, 16, 2]
}), keyframe(gatherToApex(timing, .18), {
  R: [58, 4, -42, 112],
  rw: [50, 0, 0],
  rc: [2, 12],
  L: [54, 8, -52, 114],
  lw: [40, 0, 0],
  lc: [2, 12]
}), keyframe(gatherToApex(timing, .5), {
  R: [76, 2, -46, 122],
  L: [72, 6, -54, 122]
}), keyframe(gatherToApex(timing, .96), {
  R: [122, 92, 34, 14],
  rw: [40, -36, 0],
  rf: [10, -20],
  rc: [15, -10]
}, "out"), keyframe(timing.K, {
  R: [130, 90, 34, 12]
}), keyframe(timing.T + .005, {
  R: [164, 34, 12, 18]
}), keyframe(timing.C, {
  R: [142, 7, 0, 10],
  rw: [60, 26, 0],
  rc: [10, 6]
}, "hit"), keyframe(gatherToApex(timing, .98), {
  L: [44, 104, 0, 5],
  lw: [30, -10, 0],
  lf: [8, -22],
  lc: [10, -6]
}, "out"), keyframe(timing.K, {
  L: [40, 108, 0, 5]
}), keyframe(timing.C - .03, {
  L: [10, 90, 0, 14]
}), keyframe(timing.C + .06, {
  L: [-34, 60, 0, 26],
  lc: [0, -10]
}), leftArmKey(gatherToApex(timing, .18), [84, 6, 4, 112], 20), rightArmKey(gatherToApex(timing, .2), [90, 4, 4, 118], 20), leftArmKey(gatherToApex(timing, .5), [122, 10, 4, 140], 30, "out"), rightArmKey(gatherToApex(timing, .5), [118, 6, 4, 138], 30, "out"), leftArmKey(gatherToApex(timing, .9), [-52, 16, 6, 22], 46, "out"), rightArmKey(gatherToApex(timing, .88), [84, 22, 8, 8], 34, "out"), leftArmKey(timing.S, [-56, 16, 6, 36]), rightArmKey(timing.S, [78, 22, 8, 6]), ...lowerArms(timing, [58, 14, 4, 84], [34, 14, 4, 40])];
const counterTurn = timing => [keyframe(gatherToApex(timing, .16), {
  pel: [0, -48, -6]
}), keyframe(gatherToApex(timing, .55), {
  pel: [-3, -170, -9]
}), keyframe(gatherToApex(timing, 1), {
  pel: [-6, -286, -8]
}), keyframe(timing.K, {
  pel: [-6, -316, -5]
}), keyframe(timing.C - .04, {
  pel: [3, -354, 0]
}), keyframe(timing.C, {
  pel: [13, -362, 0]
}), keyframe(timing.C + .05, {
  pel: [22, -354, -2]
}), keyframe(gatherToApex(timing, .2), {
  sp: [-4, -20, -2],
  look: .3,
  hd: [-4, -26, 0]
}), keyframe(gatherToApex(timing, .6), {
  sp: [-10, -16, -6]
}), keyframe(timing.K, {
  sp: [-16, -20, -8],
  look: .9,
  hd: [-4, -12, 0]
}), keyframe(timing.C - .005, {
  sp: [18, 8, 4],
  look: 1,
  hd: [0, 0, 0]
}), keyframe(timing.C + .06, {
  sp: [34, 18, 6]
}), keyframe(gatherToApex(timing, .46), {
  R: [26, 100, 26, 6],
  rw: [10, -20, 0],
  rf: [12, -20],
  rc: [10, -8],
  L: [12, 96, 0, 6],
  lw: [30, -10, 0],
  lf: [8, -22],
  lc: [8, -8]
}, "out"), keyframe(gatherToApex(timing, .98), {
  R: [40, 110, 28, 4]
}), keyframe(timing.K, {
  R: [76, 122, 32, 8],
  rw: [20, -30, 0]
}), keyframe(timing.T - .01, {
  R: [152, 62, 18, 16],
  rc: [14, -4]
}), keyframe(timing.C, {
  R: [142, 8, 0, 10],
  rw: [60, 26, 0],
  rc: [10, 6]
}, "hit"), keyframe(timing.K, {
  L: [-10, 104, 0, 5],
  lc: [8, -10]
}), keyframe(timing.C + .01, {
  L: [-34, 70, 0, 16],
  lc: [2, -10]
})];
const turnRecipes = persona => [{
  g: 0,
  main: straightTurn,
  turn: 360,
  legs: byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: rightStride,
    quiet: tuckBothLegs,
    show: rightStride
  }),
  arm: noKeyframes,
  ball: heldBallTrack([.76, "r"]),
  rim: {
    over: .36
  }
}, {
  g: 1,
  main: foldedTurn,
  turn: 360,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: heldBallTrack([.52, "r"]),
  rim: {
    over: .36
  }
}, {
  g: 2,
  main: counterTurn,
  turn: -360,
  legs: oppositeLegTrack(byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: foldRightKnee,
    quiet: trailLeftLeg,
    show: leftStride
  })),
  arm: noKeyframes,
  ball: heldBallTrack([.3, "r"]),
  rim: {
    over: .36
  }
}];

export { turnRecipes, windmillRecipes }
