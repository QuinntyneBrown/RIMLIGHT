// Body motion, transfer, contact and reaction tracks. See issues 067.

import { keyframe } from '../../motion/decoder.js'
import { lobOneArms, lobOneGrip, lobReachAt, lobReaches, lobStarts, lobTransferGrip, lobTwoArms, lobTwoGrip } from './lob-keys.js'
import { bothArms, foldRightKnee, leadLeftKnee, leadRightKnee, leftArmKey, lowerArms, noKeyframes, oppositeLegTrack, rightArmKey, splitKick, squareContact, trailLeftLeg, tuckBothLegs, twistingContact } from './keys.js'
import { byFinishStyle } from './style.js'

const straightOneHandLob = catchAt => value => [keyframe(.36, {
  pel: [-5, -2, 4]
}), keyframe(catchAt - .03, {
  pel: [-2, 6, 12]
}), keyframe(lobReachAt(value), {
  pel: [-16, -20, 5]
}), ...twistingContact(value), keyframe(.38, {
  sp: [-12, -6, 2],
  hd: [-20, 4, 0]
}), keyframe(catchAt - .01, {
  sp: [-10, 10, 16],
  hd: [-20, -4, -10]
}), keyframe(lobReachAt(value) + .015, {
  sp: [-30, -38, -6],
  hd: [-4, 0, 0]
}), keyframe(.43, {
  R: [156, 12, 0, 8],
  rc: [18, 5]
}), keyframe(catchAt, {
  R: [164, 14, 0, 2],
  rc: [23, 10]
}), ...lobOneArms(value, [186, 44, 18, 82]), keyframe(.4, {
  L: [112, 44, -8, 24]
}), keyframe(catchAt, {
  L: [26, 88, 0, 5],
  lc: [2, -6]
}), keyframe(lobReachAt(value), {
  L: [34, 104, 0, 5],
  lc: [9, -4]
}), keyframe(value.C - .02, {
  L: [10, 90, 0, 16]
}), keyframe(value.C + .06, {
  L: [-34, 56, 0, 30],
  lc: [0, -10],
  lf: [72, 22]
})];
const transferOneHandLob = catchAt => value => [keyframe(.36, {
  pel: [-5, 4, 0]
}), keyframe(catchAt - .02, {
  pel: [0, 6, 0]
}), keyframe(lobReachAt(value), {
  pel: [-14, -32, 8]
}), ...twistingContact(value), keyframe(.38, {
  sp: [-14, 2, 0]
}), keyframe(catchAt, {
  sp: [-10, 4, 0],
  hd: [-18, 0, 0]
}), keyframe(lobReachAt(value) + .015, {
  sp: [-24, -52, -13],
  hd: [-2, 0, 0]
}), keyframe(.43, bothArms([156, 14, 0, 12], undefined, [17, 4])), keyframe(catchAt, bothArms([164, 6, -2, 6], undefined, [21, 10])), keyframe(lobReachAt(value), {
  R: [116, 98, 32, 20],
  rw: [60, -32, 0],
  rf: [10, -18],
  rc: [14, -10]
}), keyframe(value.T + .01, {
  R: [156, 44, 14, 20]
}), keyframe(value.C, {
  R: [142, 7, 0, 10],
  rw: [60, 28, 0],
  rc: [10, 8]
}, "hit"), keyframe(lobReachAt(value) + .01, {
  L: [124, 56, -4, 10],
  lf: [8, -22]
}), keyframe(value.C - .01, {
  L: [36, 94, 0, 14]
}), keyframe(value.C + .1, {
  L: [-28, 58, 0, 38],
  lc: [0, -9],
  lf: [72, 22]
})];
const twistingOneHandLob = catchAt => value => [keyframe(.42, {
  pel: [-5, -50, -10]
}), keyframe(catchAt - .01, {
  pel: [0, -12, 6]
}), keyframe(lobReachAt(value) + .01, {
  pel: [-14, -12, 4]
}), ...twistingContact(value), keyframe(.42, {
  sp: [-14, -32, 8],
  hd: [-12, 38, 0]
}), keyframe(catchAt, {
  sp: [-8, 14, 12],
  hd: [-18, 0, -8]
}), keyframe(lobReachAt(value) + .02, {
  sp: [-26, -22, -4],
  hd: [-4, 0, 0]
}), keyframe(.4, {
  R: [-10, 72, 10, 6],
  rc: [2, -10]
}), keyframe(catchAt - .09, {
  R: [84, 58, 12, 6],
  rc: [10, 2]
}), keyframe(catchAt, {
  R: [164, 6, 0, 2],
  rc: [23, 10]
}), ...lobOneArms(value, [184, 34, 12, 70]), keyframe(.42, {
  L: [160, 14, -4, 3],
  lc: [20, 6]
}), keyframe(catchAt - .02, {
  L: [128, 50, -2, 4]
}), keyframe(lobReachAt(value), {
  L: [50, 98, 0, 6]
}), keyframe(value.C + .06, {
  L: [-28, 64, 0, 26],
  lc: [0, -9],
  lf: [72, 22]
})];
const oneHandLobRecipes = (persona, catchAt) => [{
  g: 0,
  start: lobStarts[0],
  main: straightOneHandLob(catchAt),
  legs: byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: foldRightKnee,
    quiet: foldRightKnee,
    show: foldRightKnee
  }),
  arm: noKeyframes,
  ball: lobOneGrip,
  reach: lobReaches(catchAt, .4),
  rim: {
    lead: .12,
    over: .34
  }
}, {
  g: 1,
  start: lobStarts[1],
  main: transferOneHandLob(catchAt),
  legs: byFinishStyle(persona, {
    mass: splitKick,
    spring: leadLeftKnee,
    quiet: trailLeftLeg,
    show: leadLeftKnee
  }),
  arm: noKeyframes,
  ball: lobTransferGrip(catchAt + .045),
  reach: lobReaches(catchAt, .8),
  rim: {
    lead: .12,
    over: .32
  }
}, {
  g: 2,
  start: lobStarts[2],
  main: twistingOneHandLob(catchAt),
  legs: oppositeLegTrack(byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: trailLeftLeg,
    quiet: foldRightKnee,
    show: foldRightKnee
  })),
  arm: noKeyframes,
  ball: lobOneGrip,
  reach: lobReaches(catchAt, 0),
  rim: {
    lead: .12,
    over: .32
  }
}];
const archedTwoHandLob = catchAt => value => [keyframe(.4, {
  pel: [-8, 0, 0]
}), keyframe(catchAt, {
  pel: [-2, 0, 0]
}), keyframe(lobReachAt(value), {
  pel: [-18, 0, 0]
}), ...squareContact(value), keyframe(.4, {
  sp: [-14, 0, 0]
}), keyframe(catchAt, {
  sp: [-8, 0, 0],
  hd: [-20, 0, 0]
}), keyframe(lobReachAt(value) + .015, {
  sp: [-36, 0, 0],
  hd: [-6, 0, 0]
}), keyframe(.43, bothArms([154, 15, 0, 14], undefined, [17, 4])), keyframe(catchAt, bothArms([164, 7, -2, 6], undefined, [21, 10])), ...lobTwoArms(value, [200, 20, 8, 78])];
const uprightTwoHandLob = catchAt => value => [keyframe(.4, {
  pel: [4, -4, 2]
}), keyframe(catchAt, {
  pel: [16, 0, 0]
}), keyframe(lobReachAt(value), {
  pel: [8, -4, 2]
}), ...squareContact(value), keyframe(.4, {
  sp: [-20, -4, 0]
}), keyframe(catchAt, {
  sp: [-22, 0, 0],
  hd: [-24, 0, 0]
}), keyframe(lobReachAt(value) + .015, {
  sp: [-46, -2, 0],
  hd: [-4, 0, 0]
}), keyframe(.44, bothArms([158, 14, 0, 8], undefined, [18, 3])), keyframe(catchAt, bothArms([168, 7, -2, 4], undefined, [22, 9])), ...lobTwoArms(value, [212, 20, 10, 82])];
const twistingTwoHandLob = catchAt => value => [keyframe(.4, {
  pel: [-14, -14, -2]
}), keyframe(catchAt, {
  pel: [-14, -2, 0]
}), keyframe(lobReachAt(value), {
  pel: [-16, 0, 0]
}), ...squareContact(value), keyframe(.4, {
  sp: [16, -6, 0],
  hd: [-26, 6, 0]
}), keyframe(catchAt, {
  sp: [10, 0, 0],
  hd: [-28, 0, 0]
}), keyframe(lobReachAt(value) + .015, {
  sp: [-26, 0, 0],
  hd: [-6, 0, 0]
}), keyframe(.44, {
  R: [130, 24, -6, 26],
  L: [150, 20, -4, 14],
  rc: [14, 7],
  lc: [16, 7]
}), keyframe(catchAt, bothArms([168, 7, -2, 4], undefined, [22, 11])), ...lobTwoArms(value, [192, 14, 4, 44])];
const lobKick = catchAt => value => [leftArmKey(.38, [92, 9, 4, 36], 14), rightArmKey(.38, [52, 9, 4, 48], 20), leftArmKey(catchAt - .06, [112, 10, 4, 3], 36, "out"), rightArmKey(catchAt - .04, [106, 11, 4, 4], 36, "out"), leftArmKey(catchAt + .03, [110, 11, 4, 4]), rightArmKey(catchAt + .03, [104, 12, 4, 4]), leftArmKey(lobReachAt(value) + .03, [-10, 14, 5, 70], 46), rightArmKey(lobReachAt(value) + .04, [-4, 15, 5, 78], 46), ...lowerArms(value, [54, 14, 5, 56], [46, 15, 5, 64])];
const twoHandLobRecipes = (persona, catchAt) => [{
  g: 0,
  start: lobStarts[0],
  main: uprightTwoHandLob(catchAt),
  legs: byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: trailLeftLeg,
    quiet: tuckBothLegs,
    show: trailLeftLeg
  }),
  ball: lobTwoGrip,
  reach: lobReaches(catchAt, .8),
  rim: {
    lead: .13,
    over: .36
  }
}, {
  g: 1,
  start: lobStarts[1],
  main: archedTwoHandLob(catchAt),
  legs: byFinishStyle(persona, {
    mass: splitKick,
    spring: leadLeftKnee,
    quiet: leadLeftKnee,
    show: splitKick
  }),
  ball: lobTwoGrip,
  reach: lobReaches(catchAt, .8),
  rim: {
    lead: .13,
    over: .36
  }
}, {
  g: 2,
  start: lobStarts[2],
  main: twistingTwoHandLob(catchAt),
  legs: lobKick(catchAt),
  ball: lobTwoGrip,
  reach: lobReaches(catchAt, .8),
  rim: {
    lead: .13,
    over: .34
  }
}];

export { oneHandLobRecipes, twoHandLobRecipes }
