// Takeoff, finish and release pose recipes. See issues 068.

import { apexToSwing, cyclingLegs, foldRightKnee, gatherToApex, gatherToSwing, guideHandTrack, heldBallTrack, leadLeftKnee, leadRightKnee, leftArmKey, leftReachKeys, lowGripKeys, lowerArms, noKeyframes, oppositeLegTrack, reachGuideHand, rightArmKey, rightStride, splitKick, sweepingGuideHand, torsoKeys, trailGuideHand, trailLeftLeg, twistingContact } from './keys.js'
import { keyframe, unchangedChannel } from '../../motion/decoder.js'
import { byFinishStyle } from './style.js'

const cradleLegs = timing => [leftArmKey(gatherToApex(timing, .24), [58, -18, 4, 84], 20), rightArmKey(gatherToApex(timing, .28), [66, 36, 8, 96], 20), leftArmKey(gatherToApex(timing, .6), [48, 40, 8, 98], 26, "out"), rightArmKey(gatherToApex(timing, .64), [46, -18, 4, 88], 26, "out"), leftArmKey(apexToSwing(timing, .1), [-34, 12, 4, 100], 44), rightArmKey(apexToSwing(timing, .2), [-10, 14, 4, 104], 42), leftArmKey(timing.S, [-42, 13, 4, 108]), ...lowerArms(timing)];
const highCradle = timing => [...torsoKeys(gatherToApex(timing, .22), [6, 24, 16], [16, 30, 14], [6, 12, 12], .5), ...torsoKeys(gatherToApex(timing, .6), [2, -22, -20], [8, -34, -18], [4, -10, -14]), ...torsoKeys(gatherToApex(timing, 1.02), [-12, -30, -10], [-22, -46, -10], [0, 0, -4], 1), ...torsoKeys(timing.K, [-17, -33, -6], [-29, -48, -9], [0, 0, 0]), ...twistingContact(timing), keyframe(gatherToApex(timing, .26), {
  R: [56, -28, -62, 100],
  rw: [-26, 38, 0],
  rf: [30, 0],
  rc: [0, 14]
}), keyframe(gatherToApex(timing, .64), {
  R: [-24, 40, -10, 72],
  rw: [-4, 42, 0],
  rc: [3, -9]
}), keyframe(gatherToApex(timing, 1.02), {
  R: [-104, 58, 2, 46],
  rw: [24, 30, 0],
  rc: [12, -14]
}), ...lowGripKeys(timing, [-128, 54, 6, 38])];
const cradleArm = timing => [keyframe(gatherToApex(timing, .24), {
  L: [30, 104, 10, 14],
  lw: [20, 0, 0],
  lf: [10, -20],
  lc: [8, -4]
}), keyframe(gatherToApex(timing, .6), {
  L: [76, 34, -30, 60],
  lc: [4, 6]
}), ...leftReachKeys(timing, gatherToApex(timing, 1))];
const lateCradle = timing => [...torsoKeys(gatherToApex(timing, .24), [10, 20, -10], [24, 30, 14], [4, 0, 0], .6), ...torsoKeys(gatherToApex(timing, .58), [10, -10, 10], [22, -14, -4]), ...torsoKeys(gatherToApex(timing, 1), [-4, -40, 14], [-10, -48, -14], [0, 10, 0], 1), ...torsoKeys(timing.K, [-8, -44, 14], [-17, -52, -15]), ...twistingContact(timing), keyframe(gatherToApex(timing, .28), {
  R: [64, -38, -20, 16],
  rw: [30, 0, 0],
  rc: [0, 16],
  L: [64, 32, -6, 22],
  lw: [30, 0, 0],
  lc: [-2, 0]
}), keyframe(gatherToApex(timing, .96), {
  R: [62, 90, 22, 6],
  rw: [30, -10, 0],
  rf: [10, -20],
  rc: [8, -6],
  L: [78, -20, -40, 40],
  lc: [6, 16]
}, "out"), keyframe(timing.K, {
  R: [88, 104, 28, 8],
  rw: [30, -24, 0],
  rc: [12, -8]
}), keyframe(timing.T, {
  R: [152, 50, 14, 14],
  rc: [14, -4]
}), keyframe(timing.C, {
  R: [142, 8, 0, 10],
  rw: [60, 26, 0],
  rc: [10, 6]
}, "hit"), keyframe(timing.K + .02, {
  L: [96, 20, -30, 34],
  lf: [10, -20]
}), keyframe(timing.C - .03, {
  L: [40, 84, 0, 14],
  lc: [6, 0]
}), keyframe(timing.C + .06, {
  L: [-24, 80, 0, 20],
  lc: [2, -8]
})];
const twistingCradle = timing => [...torsoKeys(gatherToApex(timing, .2), [-4, 14, -8], [-4, 24, -10], [-4, 6, -14], .6), ...torsoKeys(gatherToApex(timing, .5), [6, -4, 6], [18, -4, 2], [20, 0, 0], .3), ...torsoKeys(gatherToApex(timing, .98), [-10, -34, 9], [-18, -42, -10], [0, 0, 8], 1), ...torsoKeys(timing.K, [-14, -37, 9], [-26, -47, -12]), ...twistingContact(timing), keyframe(gatherToApex(timing, .24), {
  R: [112, -16, -34, 82],
  rw: [60, -16, 0],
  rf: [10, -18],
  rc: [8, 12]
}), keyframe(gatherToApex(timing, .5), {
  R: [176, -26, -22, 112],
  rw: [70, 0, 0],
  rc: [14, 6]
}), keyframe(gatherToApex(timing, .76), {
  R: [202, 40, 22, 94],
  rw: [70, -4, 0],
  rc: [14, -9]
}), keyframe(gatherToApex(timing, 1.08), {
  R: [156, 86, 36, 26],
  rw: [50, -34, 0],
  rc: [15, -12]
}, "out"), keyframe(timing.K, {
  R: [150, 92, 38, 12]
}), keyframe(timing.T + .005, {
  R: [168, 30, 10, 20]
}), keyframe(timing.C, {
  R: [142, 7, 0, 10],
  rw: [60, 26, 0],
  rc: [8, 6]
}, "hit")];
const cradleRecipes = persona => [{
  g: 0,
  wind: true,
  main: highCradle,
  legs: cradleLegs,
  arm: cradleArm,
  ball: heldBallTrack([.27, "r"]),
  rim: {
    over: .42,
    lead: .13
  }
}, {
  g: 1,
  main: lateCradle,
  legs: byFinishStyle(persona, {
    mass: oppositeLegTrack(cradleLegs),
    spring: trailLeftLeg,
    quiet: oppositeLegTrack(cradleLegs),
    show: trailLeftLeg
  }),
  arm: noKeyframes,
  ball: heldBallTrack([.72, "r"]),
  rim: {
    over: .36
  }
}, {
  g: 2,
  main: twistingCradle,
  legs: oppositeLegTrack(byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: foldRightKnee,
    quiet: foldRightKnee,
    show: cyclingLegs
  })),
  arm: byFinishStyle(persona, {
    mass: sweepingGuideHand,
    spring: guideHandTrack,
    quiet: trailGuideHand,
    show: reachGuideHand
  }),
  ball: heldBallTrack([.27, "r"]),
  rim: {
    over: .38
  }
}];
const sideDoorArc = timing => [keyframe(gatherToApex(timing, .24), {
  pel: [0, -48, 8]
}), keyframe(gatherToApex(timing, .7), {
  pel: [-4, -84, 18]
}), keyframe(timing.K, {
  pel: [-4, -90, 20]
}), keyframe(timing.C - .02, {
  pel: [-2, -91, -4]
}), keyframe(timing.C + .05, {
  pel: [0, -86, -14]
}), keyframe(timing.C, {
  hip: [unchangedChannel, unchangedChannel, -4]
}), keyframe(gatherToApex(timing, .28), {
  sp: [0, -14, 0],
  hd: [0, 10, 0]
}), keyframe(gatherToApex(timing, .76), {
  sp: [-8, -8, -20],
  hd: [0, 18, -8]
}), keyframe(timing.K + .01, {
  sp: [-10, -6, -26]
}), keyframe(timing.C, {
  sp: [2, 4, 20],
  hd: [0, 10, 6]
}), keyframe(timing.C + .05, {
  sp: [6, 8, 30]
}), keyframe(gatherToApex(timing, .32), {
  R: [48, 72, 20, 38],
  rw: [-30, -10, 0],
  rc: [6, 0]
}), keyframe(gatherToApex(timing, .78), {
  R: [2, 104, 50, 5],
  rw: [-80, -16, 0],
  rf: [10, -20],
  rc: [12, -4]
}, "out"), keyframe(timing.K, {
  R: [0, 112, 50, 3]
}), keyframe(timing.T, {
  R: [8, 154, 46, 8]
}), keyframe(timing.C, {
  R: [20, 178, 40, 14],
  rw: [-40, 30, 0],
  rc: [14, 0]
}, "hit"), leftArmKey(gatherToApex(timing, .26), [50, 30, 4, 52], 30), rightArmKey(gatherToApex(timing, .3), [30, 18, 8, 92], 36), leftArmKey(gatherToApex(timing, .8), [22, 62, 0, 6], 40, "out"), rightArmKey(gatherToApex(timing, .86), [-22, 34, 10, 88], 44, "out"), leftArmKey(timing.S, [18, 66, 0, 8]), rightArmKey(timing.S, [-26, 34, 10, 96]), leftArmKey(timing.C + .01, [44, 26, 0, 66], 10), rightArmKey(timing.C + .03, [24, 42, 6, 40], 24)];
const sideDoorArm = timing => [keyframe(gatherToSwing(timing, .36), {
  L: [60, 74, -10, 24],
  lw: [40, 0, 0]
}), keyframe(timing.K - .02, {
  L: [16, 100, 10, 5],
  lf: [10, -20],
  lc: [8, -4]
}), keyframe(timing.C + .01, {
  L: [40, 34, -10, 84],
  lf: [70, 20],
  lc: [2, 0]
})];
const sideDoorTuck = timing => [keyframe(gatherToApex(timing, .2), {
  pel: [18, -36, 8]
}), keyframe(gatherToApex(timing, .5), {
  pel: [16, -78, 14]
}), keyframe(gatherToApex(timing, 1), {
  pel: [-4, -90, 16]
}), keyframe(timing.K, {
  pel: [-6, -91, 15]
}), keyframe(timing.C - .02, {
  pel: [-4, -90, -2]
}), keyframe(timing.C + .05, {
  pel: [-2, -84, -12]
}), keyframe(timing.C, {
  hip: [unchangedChannel, unchangedChannel, -4]
}), keyframe(gatherToApex(timing, .24), {
  sp: [34, -12, 0],
  hd: [0, 16, 0]
}), keyframe(gatherToApex(timing, .55), {
  sp: [30, -20, -18],
  hd: [-6, 20, -8]
}), keyframe(gatherToApex(timing, 1.05), {
  sp: [-8, -6, -20],
  hd: [0, 16, -6]
}), keyframe(timing.C - .005, {
  sp: [0, 2, 14],
  hd: [0, 10, 6]
}), keyframe(timing.C + .05, {
  sp: [4, 8, 26]
}), keyframe(gatherToApex(timing, .46), {
  R: [24, 56, 14, 12],
  rw: [-36, 0, 0],
  rf: [20, -6],
  rc: [-4, 0]
}), keyframe(gatherToApex(timing, .98), {
  R: [0, 108, 46, 4],
  rw: [-80, -10, 0],
  rc: [10, -2]
}), keyframe(timing.K, {
  R: [0, 118, 48, 3],
  rc: [12, -2]
}), keyframe(timing.T, {
  R: [6, 154, 46, 7],
  rc: [14, -2]
}), keyframe(timing.C, {
  R: [16, 178, 40, 13],
  rw: [-40, 30, 0],
  rf: [10, -20],
  rc: [16, 0]
}, "hit")];
const leftSideDoor = timing => [keyframe(gatherToApex(timing, .22), {
  pel: [2, 40, -20]
}), keyframe(gatherToApex(timing, .75), {
  pel: [0, 82, -64]
}), keyframe(timing.K, {
  pel: [0, 90, -66]
}), keyframe(timing.C, {
  pel: [2, 94, -24]
}), keyframe(timing.C + .12, {
  pel: [2, 88, -2]
}), keyframe(gatherToApex(timing, .8), {
  hip: [unchangedChannel, unchangedChannel, -16]
}), keyframe(timing.C, {
  hip: [unchangedChannel, unchangedChannel, -20]
}), keyframe(gatherToApex(timing, .26), {
  sp: [-4, 10, -8],
  hd: [0, -14, 6]
}), keyframe(gatherToApex(timing, .8), {
  sp: [-10, 6, -12],
  hd: [-4, -26, 14]
}), keyframe(timing.K, {
  sp: [-12, 5, -14]
}), keyframe(timing.C, {
  sp: [2, -6, 10],
  hd: [0, -20, 4]
}), keyframe(timing.C + .05, {
  sp: [6, -8, 16]
}), keyframe(gatherToApex(timing, .3), {
  R: [92, 76, 18, 40],
  rw: [24, -20, 0],
  rc: [9, 0]
}), keyframe(gatherToApex(timing, .8), {
  R: [40, 160, 34, 5],
  rw: [0, -30, 0],
  rf: [8, -22],
  rc: [18, -2]
}, "out"), keyframe(timing.K, {
  R: [30, 184, 30, 3],
  rc: [20, 0]
}), keyframe(timing.C, {
  R: [30, 138, 24, 10],
  rw: [10, 30, 0],
  rc: [12, 4]
}, "hit"), keyframe(gatherToApex(timing, .24), {
  L: [44, 60, -10, 40],
  lw: [20, -10, 0]
}), keyframe(gatherToApex(timing, .8), {
  L: [-10, 24, 0, 6],
  lf: [12, -18],
  lc: [0, -6]
}), keyframe(timing.K, {
  L: [-14, 26, 0, 6]
}), keyframe(timing.C, {
  L: [10, 74, 0, 20],
  lc: [4, -4]
}), keyframe(timing.C + .08, {
  L: [16, 92, 0, 14]
}), leftArmKey(gatherToApex(timing, .22), [40, 12, 4, 40], 40), rightArmKey(gatherToApex(timing, .2), [-14, 6, 4, 12], 46), leftArmKey(gatherToApex(timing, .76), [2, 30, 6, 8], 46, "out"), rightArmKey(gatherToApex(timing, .8), [-10, 4, 4, 4], 48, "out"), leftArmKey(timing.S, [6, 32, 6, 14]), rightArmKey(timing.S, [-6, 5, 4, 8]), leftArmKey(timing.C + .02, [48, 6, 4, 64], 20), rightArmKey(timing.C + .04, [40, 18, 4, 48], 24)];
const sideDoorRecipes = persona => [{
  g: 0,
  main: sideDoorArc,
  turn: -90,
  legs: noKeyframes,
  arm: sideDoorArm,
  ball: heldBallTrack([.3, "r"]),
  rim: {
    over: .36,
    lead: .16
  }
}, {
  g: 1,
  main: sideDoorTuck,
  turn: -90,
  legs: byFinishStyle(persona, {
    mass: splitKick,
    spring: leadLeftKnee,
    quiet: rightStride,
    show: rightStride
  }),
  arm: sideDoorArm,
  ball: heldBallTrack([.27, "r"]),
  rim: {
    over: .36,
    lead: .16
  }
}, {
  g: 2,
  main: leftSideDoor,
  turn: 90,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: heldBallTrack([.3, "r"]),
  rim: {
    over: .32,
    lead: .22
  }
}];

export { cradleRecipes, sideDoorRecipes }
