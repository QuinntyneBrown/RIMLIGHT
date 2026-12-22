// Takeoff, finish and release pose recipes. See issues 068.

import { keyframe } from '../../motion/decoder.js'
import { bothArms, cyclingLegs, foldRightKnee, leadRightKnee, leftArmKey, leftReachKeys, leftStride, lowGripKeys, lowerArms, noKeyframes, oppositeLegTrack, reverseContact, rightArmKey, trailLeftLeg, twistingContact } from './keys.js'
import { lobReaches, lobStarts, lobTransferGrip, lobTwoGrip } from './lob-keys.js'
import { byFinishStyle } from './style.js'

const reverseLob = catchAt => value => [keyframe(.4, {
  pel: [0, 34, 0]
}), keyframe(catchAt, {
  pel: [4, 74, -8]
}), keyframe(value.K, {
  pel: [18, 154, 0]
}), keyframe(value.S + .01, {
  pel: [18, 172, 0]
}), ...reverseContact(value, 181), keyframe(.4, {
  sp: [-10, 6, 0],
  hd: [-22, -14, 0]
}), keyframe(catchAt, {
  sp: [-12, 4, -9],
  hd: [-24, -30, 0],
  look: .8
}), keyframe(value.K + .02, {
  sp: [-46, 0, 0],
  hd: [-34, 0, 0],
  look: 0
}), keyframe(.44, bothArms([162, 16, 0, 16], undefined, [17, 3])), keyframe(catchAt, {
  R: [164, 34, 4, 4],
  L: [168, -24, -6, 10],
  rc: [21, 5],
  lc: [19, 8]
}), keyframe(value.K, bothArms([192, 18, 6, 56], [70, -26, 0], [15, -8])), keyframe(value.T, bothArms([198, 12, 4, 26])), keyframe(value.C, bothArms([198, 9, 6, 12], [70, 34, 0], [14, -8]), "hit")];
const reverseLobLegs = timing => [leftArmKey(.38, [10, 10, 4, 70], 36), rightArmKey(.4, [58, 10, 4, 100], 30), leftArmKey(timing.K, [-54, 18, 8, 112], 48, "out"), rightArmKey(timing.K + .02, [-48, 20, 8, 118], 48, "out"), leftArmKey(timing.S + .02, [-58, 18, 8, 120]), rightArmKey(timing.S + .02, [-52, 20, 8, 124]), leftArmKey(timing.C, [4, 24, 10, 74]), rightArmKey(timing.C + .02, [10, 26, 10, 80]), leftArmKey(timing.C + .09, [62, 26, 10, 70], 16), rightArmKey(timing.C + .1, [68, 28, 10, 84], 16)];
const tuckedReverseLob = catchAt => value => [keyframe(.4, {
  pel: [-4, -46, 0]
}), keyframe(catchAt, {
  pel: [2, -80, 9]
}), keyframe(value.K, {
  pel: [8, -156, 0]
}), keyframe(value.S + .01, {
  pel: [10, -174, 0]
}), ...reverseContact(value, -181), keyframe(.4, {
  sp: [-8, -10, 2],
  hd: [-20, 26, 0]
}), keyframe(catchAt, {
  sp: [-12, -4, 10],
  hd: [-24, 34, 0],
  look: .8
}), keyframe(value.K + .02, {
  sp: [-38, 0, 0],
  hd: [-34, 0, 0],
  look: 0
}), keyframe(.42, {
  R: [116, 40, 0, 28],
  L: [158, 18, 0, 8],
  rc: [14, 0],
  lc: [18, 3]
}), keyframe(catchAt, {
  R: [168, -26, -6, 8],
  L: [164, 36, 4, 4],
  rc: [20, 8],
  lc: [21, 5]
}), keyframe(value.K, bothArms([188, 22, 6, 8], [76, -34, 0], [19, -8])), keyframe(value.C, bothArms([200, 10, 6, 10], [70, 36, 0], [14, -10]), "hit")];
const counterReverseLob = catchAt => value => [keyframe(.4, {
  pel: [-4, 24, 0]
}), keyframe(catchAt, {
  pel: [2, 50, -4]
}), keyframe(catchAt + .12, {
  pel: [20, 116, 0]
}), keyframe(value.S, {
  pel: [4, 176, 0]
}), ...reverseContact(value, 181), keyframe(.4, {
  sp: [-12, 6, 0],
  hd: [-22, -10, 0]
}), keyframe(catchAt, {
  sp: [-10, 4, -6],
  hd: [-24, -20, 0],
  look: .8
}), keyframe(catchAt + .12, {
  sp: [40, 4, 0],
  hd: [10, 0, 0],
  look: 0
}), keyframe(value.S + .02, {
  sp: [-34, 0, 0],
  hd: [-34, 0, 0]
}), keyframe(.44, bothArms([160, 15, 0, 14], undefined, [17, 3])), keyframe(catchAt, bothArms([166, 8, -2, 6], undefined, [21, 9])), keyframe(catchAt + .12, bothArms([70, 8, -14, 34], [50, -10, 0], [2, 10])), keyframe(value.S - .01, bothArms([184, 18, 4, 30], [74, -28, 0], [17, -8])), keyframe(value.C, bothArms([198, 9, 6, 11], [70, 34, 0], [14, -9]), "hit"), leftArmKey(.4, [40, 14, 6, 96], 26), rightArmKey(.42, [34, 14, 6, 100], 26), leftArmKey(catchAt + .11, [104, 14, 8, 108], 20), rightArmKey(catchAt + .12, [98, 15, 8, 104], 20), leftArmKey(value.S + .02, [-42, 22, 8, 40], 48, "out"), rightArmKey(value.S + .03, [-36, 24, 8, 46], 48, "out"), leftArmKey(value.C + .01, [0, 20, 8, 60]), rightArmKey(value.C + .03, [6, 22, 8, 70]), leftArmKey(value.C + .11, [44, 20, 8, 70], 20), rightArmKey(value.C + .12, [52, 22, 8, 82], 20)];
const reverseLobRecipes = (persona, catchAt) => [{
  g: 0,
  start: lobStarts[0],
  main: reverseLob(catchAt),
  turn: 180,
  legs: reverseLobLegs,
  ball: lobTwoGrip,
  reach: lobReaches(catchAt, .8),
  rim: {
    lead: .14,
    over: .36
  }
}, {
  g: 1,
  start: lobStarts[1],
  main: counterReverseLob(catchAt),
  turn: 180,
  legs: noKeyframes,
  ball: lobTwoGrip,
  reach: lobReaches(catchAt, .8),
  rim: {
    lead: .14,
    over: .36
  }
}, {
  g: 2,
  start: lobStarts[2],
  main: tuckedReverseLob(catchAt),
  turn: -180,
  legs: byFinishStyle(persona, {
    mass: oppositeLegTrack(foldRightKnee),
    spring: leftStride,
    quiet: oppositeLegTrack(foldRightKnee),
    show: leftStride
  }),
  ball: lobTwoGrip,
  reach: lobReaches(catchAt, .8),
  rim: {
    lead: .14,
    over: .36
  }
}];
const millLobArms = catchAt => value => [keyframe(.42, {
  R: [166, 14, 0, 12],
  L: [158, 20, -4, 18],
  rc: [17, 3],
  lc: [15, 4]
}), keyframe(catchAt, {
  R: [138, 9, -4, 30],
  L: [140, 12, -6, 28],
  rc: [15, 10],
  lc: [15, 10]
}), keyframe(catchAt + .1, {
  R: [84, 20, -8, 58],
  rw: [46, -4, 0],
  rf: [20, -6],
  rc: [4, 8]
}), keyframe(catchAt + .2, {
  R: [-4, 34, 1, 44],
  rw: [32, 12, 0],
  rc: [1, -4]
}), ...lowGripKeys(value, [-106, 44, 10, 18]), keyframe(catchAt + .14, {
  L: [112, 40, -10, 20],
  lc: [12, 5]
}), ...leftReachKeys(value, value.K - .02)];
const archedMillLob = catchAt => value => [keyframe(.4, {
  pel: [-10, 6, 2]
}), keyframe(catchAt, {
  pel: [-2, 8, 4]
}), keyframe(catchAt + .13, {
  pel: [3, -8, 3]
}), keyframe(value.K, {
  pel: [-16, -30, 6]
}), ...twistingContact(value), keyframe(.4, {
  sp: [-18, 4, 0]
}), keyframe(catchAt, {
  sp: [-8, 10, 4],
  hd: [-18, 0, 0]
}), keyframe(catchAt + .13, {
  sp: [6, -12, 0],
  hd: [-8, 0, 0]
}), keyframe(value.K + .015, {
  sp: [-28, -46, -8],
  hd: [0, 0, 0]
}), ...millLobArms(catchAt)(value)];
const uprightMillLob = catchAt => value => [keyframe(.4, {
  pel: [-8, 0, 0]
}), keyframe(catchAt, {
  pel: [0, 0, 0]
}), keyframe(catchAt + .14, {
  pel: [28, -20, -4]
}), keyframe(value.K, {
  pel: [-12, -30, 5]
}), ...twistingContact(value), keyframe(.4, {
  sp: [-16, 0, 0]
}), keyframe(catchAt, {
  sp: [-8, 0, 0],
  hd: [-20, 0, 0]
}), keyframe(catchAt + .15, {
  sp: [38, -22, -6],
  hd: [4, 0, 0]
}), keyframe(value.K + .015, {
  sp: [-33, -48, -8],
  hd: [0, 0, 0]
}), ...millLobArms(catchAt)(value), leftArmKey(.4, [36, 12, 6, 90], 26), rightArmKey(.42, [30, 12, 6, 96], 26), leftArmKey(catchAt + .12, [112, 14, 8, 126], 14), rightArmKey(catchAt + .13, [106, 16, 8, 120], 14), leftArmKey(value.K + .01, [-42, 13, 6, 104], 46, "out"), rightArmKey(value.K + .03, [-34, 15, 6, 110], 46, "out"), ...lowerArms(value, [72, 12, 4, 52], [62, 13, 4, 64])];
const twistingMillLob = catchAt => value => [keyframe(.4, {
  pel: [-6, -14, -2]
}), keyframe(catchAt, {
  pel: [0, 0, 5]
}), keyframe(catchAt + .14, {
  pel: [8, 16, 8]
}), keyframe(value.K, {
  pel: [-10, -28, -10]
}), ...twistingContact(value), keyframe(.4, {
  sp: [-12, -8, 2]
}), keyframe(catchAt, {
  sp: [-8, 8, 8],
  hd: [-18, 0, 0]
}), keyframe(catchAt + .14, {
  sp: [14, 16, 8],
  hd: [0, 0, 0]
}), keyframe(value.K + .015, {
  sp: [-18, -40, -14]
}), keyframe(.38, {
  R: [136, 52, 6, 24],
  L: [158, 18, -4, 10],
  rc: [15, 0],
  lc: [17, 3]
}), keyframe(catchAt, {
  R: [140, 3, -8, 30],
  L: [142, 13, -4, 28],
  rc: [15, 11],
  lc: [15, 10]
}), keyframe(catchAt + .11, {
  R: [78, -14, -24, 62],
  rw: [48, 6, 0],
  rf: [18, -8],
  rc: [2, 12]
}), keyframe(catchAt + .22, {
  R: [16, 34, 4, 48],
  rw: [22, 0, 0],
  rc: [2, 0]
}), keyframe(value.K + .06, {
  R: [82, 102, 28, 16],
  rw: [50, -26, 0],
  rc: [14, -9]
}), keyframe(value.T, {
  R: [150, 52, 14, 14],
  rc: [14, -4]
}), keyframe(value.C, {
  R: [142, 8, 0, 10],
  rw: [60, 26, 0],
  rc: [10, 7]
}, "hit"), keyframe(catchAt + .13, {
  L: [100, 64, -8, 18],
  lc: [10, 0]
}), ...leftReachKeys(value, value.K, [130, 26, -6, 5])];
const millLobRecipes = (persona, catchAt) => [{
  g: 0,
  wind: true,
  start: lobStarts[0],
  main: archedMillLob(catchAt),
  legs: byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: foldRightKnee,
    quiet: foldRightKnee,
    show: cyclingLegs
  }),
  arm: noKeyframes,
  ball: lobTransferGrip(catchAt + .02),
  reach: lobReaches(catchAt, .8),
  rim: {
    lead: .12,
    over: .42
  }
}, {
  g: 1,
  wind: true,
  start: lobStarts[1],
  main: uprightMillLob(catchAt),
  legs: noKeyframes,
  arm: noKeyframes,
  ball: lobTransferGrip(catchAt + .02),
  reach: lobReaches(catchAt, .8),
  rim: {
    lead: .12,
    over: .42
  }
}, {
  g: 2,
  start: lobStarts[2],
  main: twistingMillLob(catchAt),
  legs: oppositeLegTrack(byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: trailLeftLeg,
    quiet: leadRightKnee,
    show: foldRightKnee
  })),
  arm: noKeyframes,
  ball: lobTransferGrip(catchAt + .02),
  reach: lobReaches(catchAt, .8),
  rim: {
    lead: .12,
    over: .34
  }
}];

export { millLobRecipes, reverseLobRecipes }
