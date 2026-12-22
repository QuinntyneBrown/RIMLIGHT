// Takeoff, finish and release pose recipes. See issues 068.

import { bodyHelper112, bodyHelper117, bodyHelper12, bodyHelper121, bodyHelper125, bodyHelper129, bodyHelper13, bodyHelper137, bodyHelper14, bodyHelper144, bodyHelper148, bodyHelper152, bodyHelper157, bodyHelper161, bodyHelper166, bodyHelper17, bodyHelper171, bodyHelper177, bodyHelper18, bodyHelper182, bodyHelper184, bodyHelper186, bodyHelper187, bodyHelper188, bodyHelper19, bodyHelper194, bodyHelper195, bodyHelper196, bodyHelper197, bodyHelper2, bodyHelper20, bodyHelper21, bodyHelper22, bodyHelper23, bodyHelper24, bodyHelper25, bodyHelper26, bodyHelper27, bodyHelper28, bodyHelper29, bodyHelper30, bodyHelper32, bodyHelper33, bodyHelper34, bodyHelper35, bodyHelper36, bodyHelper37, bodyHelper38, bodyHelper39, bodyHelper4, bodyHelper40, bodyHelper41, bodyHelper43, bodyHelper5, bodyHelper53, bodyHelper54, bodyHelper56, bodySettings22, bodySettings23, bodySettings24, bodySettings25, bodySettings26, bodyTable1, bodyTable2, bodyTable32 } from './body.js'
import { armChannels, captureHz, claviclePitch, clavicleRoll, elbowBend, fingerCurl, footChannels, footForward, footOffset, headPitch, headRoll, headYaw, hipX, hipY, hipZ, keyframe, lazyClip, leftArm, leftLeg, legChannels, lookWeight, makePose, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, pelvisYaw, poseSize, recordedChannels, recordedPoseChannels, rightArm, rightLeg, sampleKeyframes, sampleMotionFrame, shoulderPitch, shoulderSpread, shoulderTwist, spinePitch, spineRoll, spineYaw, thumbCurl, unchangedChannel, wristPitch, wristRoll, wristYaw } from '../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey, bicepTarget, bothHands, cheekTargets, chestTarget, clipWithTail, compileBallPath, createChannelClip, createSparsePoseClip, foldedHandTargets, heldBallKey, highHipTargets, kneeTargets, lerpChannels, mirrorTouchTarget, offsetChannels, pairedArms, repeatTouch, touchWindow, withLift } from './poses.js'
import { contactsHelper1, contactsHelper2, createScriptedStep } from './contacts.js'
import { getMotion } from '../motion/load.js'
import { tuningAir } from '../match/attributes.js'
import { alleyOops, dunks, emotes, jumpShots, layups, passes, pumpFake, tricks } from '../catalog/moves.js'
import { gravityMetersPerSecondSquared } from '../catalog/rules.js'
import { styleHelper42, styleSettings9 } from './style.js'
import finishesSettings21 from '../data/animation/finishes/finishesSettings21.json' with {type:'json'}
import finishesSettings28 from '../data/animation/finishes/finishesSettings28.json' with {type:'json'}
import finishesSettings32 from '../data/animation/finishes/finishesSettings32.json' with {type:'json'}
import finishesSettings33 from '../data/animation/finishes/finishesSettings33.json' with {type:'json'}
import finishesSettings34 from '../data/animation/finishes/finishesSettings34.json' with {type:'json'}
import finishesSettings36 from '../data/animation/finishes/finishesSettings36.json' with {type:'json'}
import finishesSettings40 from '../data/animation/finishes/finishesSettings40.json' with {type:'json'}
import finishesSettings41 from '../data/animation/finishes/finishesSettings41.json' with {type:'json'}

const finishesHelper1 = value => value2 => [bodyHelper27(.38, [92, 9, 4, 36], 14), bodyHelper28(.38, [52, 9, 4, 48], 20), bodyHelper27(value - .06, [112, 10, 4, 3], 36, "out"), bodyHelper28(value - .04, [106, 11, 4, 4], 36, "out"), bodyHelper27(value + .03, [110, 11, 4, 4]), bodyHelper28(value + .03, [104, 12, 4, 4]), bodyHelper27(bodyHelper188(value2) + .03, [-10, 14, 5, 70], 46), bodyHelper28(bodyHelper188(value2) + .04, [-4, 15, 5, 78], 46), ...bodyHelper36(value2, [54, 14, 5, 56], [46, 15, 5, 64])];
const finishesHelper2 = (first, second) => [{
  g: 0,
  start: bodyTable32[0],
  main: bodyHelper196(second),
  legs: bodyHelper54(first, {
    mass: bodyHelper18,
    spring: bodyHelper21,
    quiet: bodyHelper24,
    show: bodyHelper21
  }),
  ball: bodyHelper186,
  reach: bodyHelper184(second, .8),
  rim: {
    lead: .13,
    over: .36
  }
}, {
  g: 1,
  start: bodyTable32[1],
  main: bodyHelper195(second),
  legs: bodyHelper54(first, {
    mass: bodyHelper23,
    spring: bodyHelper20,
    quiet: bodyHelper20,
    show: bodyHelper23
  }),
  ball: bodyHelper186,
  reach: bodyHelper184(second, .8),
  rim: {
    lead: .13,
    over: .36
  }
}, {
  g: 2,
  start: bodyTable32[2],
  main: bodyHelper197(second),
  legs: finishesHelper1(second),
  ball: bodyHelper186,
  reach: bodyHelper184(second, .8),
  rim: {
    lead: .13,
    over: .34
  }
}];
const finishesHelper3 = value => value2 => [keyframe(.4, {
  pel: [0, 34, 0]
}), keyframe(value, {
  pel: [4, 74, -8]
}), keyframe(value2.K, {
  pel: [18, 154, 0]
}), keyframe(value2.S + .01, {
  pel: [18, 172, 0]
}), ...bodyHelper32(value2, 181), keyframe(.4, {
  sp: [-10, 6, 0],
  hd: [-22, -14, 0]
}), keyframe(value, {
  sp: [-12, 4, -9],
  hd: [-24, -30, 0],
  look: .8
}), keyframe(value2.K + .02, {
  sp: [-46, 0, 0],
  hd: [-34, 0, 0],
  look: 0
}), keyframe(.44, bodyHelper12([162, 16, 0, 16], undefined, [17, 3])), keyframe(value, {
  R: [164, 34, 4, 4],
  L: [168, -24, -6, 10],
  rc: [21, 5],
  lc: [19, 8]
}), keyframe(value2.K, bodyHelper12([192, 18, 6, 56], [70, -26, 0], [15, -8])), keyframe(value2.T, bodyHelper12([198, 12, 4, 26])), keyframe(value2.C, bodyHelper12([198, 9, 6, 12], [70, 34, 0], [14, -8]), "hit")];
const finishesHelper4 = value => [bodyHelper27(.38, [10, 10, 4, 70], 36), bodyHelper28(.4, [58, 10, 4, 100], 30), bodyHelper27(value.K, [-54, 18, 8, 112], 48, "out"), bodyHelper28(value.K + .02, [-48, 20, 8, 118], 48, "out"), bodyHelper27(value.S + .02, [-58, 18, 8, 120]), bodyHelper28(value.S + .02, [-52, 20, 8, 124]), bodyHelper27(value.C, [4, 24, 10, 74]), bodyHelper28(value.C + .02, [10, 26, 10, 80]), bodyHelper27(value.C + .09, [62, 26, 10, 70], 16), bodyHelper28(value.C + .1, [68, 28, 10, 84], 16)];
const finishesHelper5 = value => value2 => [keyframe(.4, {
  pel: [-4, -46, 0]
}), keyframe(value, {
  pel: [2, -80, 9]
}), keyframe(value2.K, {
  pel: [8, -156, 0]
}), keyframe(value2.S + .01, {
  pel: [10, -174, 0]
}), ...bodyHelper32(value2, -181), keyframe(.4, {
  sp: [-8, -10, 2],
  hd: [-20, 26, 0]
}), keyframe(value, {
  sp: [-12, -4, 10],
  hd: [-24, 34, 0],
  look: .8
}), keyframe(value2.K + .02, {
  sp: [-38, 0, 0],
  hd: [-34, 0, 0],
  look: 0
}), keyframe(.42, {
  R: [116, 40, 0, 28],
  L: [158, 18, 0, 8],
  rc: [14, 0],
  lc: [18, 3]
}), keyframe(value, {
  R: [168, -26, -6, 8],
  L: [164, 36, 4, 4],
  rc: [20, 8],
  lc: [21, 5]
}), keyframe(value2.K, bodyHelper12([188, 22, 6, 8], [76, -34, 0], [19, -8])), keyframe(value2.C, bodyHelper12([200, 10, 6, 10], [70, 36, 0], [14, -10]), "hit")];
const finishesHelper6 = value => value2 => [keyframe(.4, {
  pel: [-4, 24, 0]
}), keyframe(value, {
  pel: [2, 50, -4]
}), keyframe(value + .12, {
  pel: [20, 116, 0]
}), keyframe(value2.S, {
  pel: [4, 176, 0]
}), ...bodyHelper32(value2, 181), keyframe(.4, {
  sp: [-12, 6, 0],
  hd: [-22, -10, 0]
}), keyframe(value, {
  sp: [-10, 4, -6],
  hd: [-24, -20, 0],
  look: .8
}), keyframe(value + .12, {
  sp: [40, 4, 0],
  hd: [10, 0, 0],
  look: 0
}), keyframe(value2.S + .02, {
  sp: [-34, 0, 0],
  hd: [-34, 0, 0]
}), keyframe(.44, bodyHelper12([160, 15, 0, 14], undefined, [17, 3])), keyframe(value, bodyHelper12([166, 8, -2, 6], undefined, [21, 9])), keyframe(value + .12, bodyHelper12([70, 8, -14, 34], [50, -10, 0], [2, 10])), keyframe(value2.S - .01, bodyHelper12([184, 18, 4, 30], [74, -28, 0], [17, -8])), keyframe(value2.C, bodyHelper12([198, 9, 6, 11], [70, 34, 0], [14, -9]), "hit"), bodyHelper27(.4, [40, 14, 6, 96], 26), bodyHelper28(.42, [34, 14, 6, 100], 26), bodyHelper27(value + .11, [104, 14, 8, 108], 20), bodyHelper28(value + .12, [98, 15, 8, 104], 20), bodyHelper27(value2.S + .02, [-42, 22, 8, 40], 48, "out"), bodyHelper28(value2.S + .03, [-36, 24, 8, 46], 48, "out"), bodyHelper27(value2.C + .01, [0, 20, 8, 60]), bodyHelper28(value2.C + .03, [6, 22, 8, 70]), bodyHelper27(value2.C + .11, [44, 20, 8, 70], 20), bodyHelper28(value2.C + .12, [52, 22, 8, 82], 20)];
const finishesHelper7 = (first, second) => [{
  g: 0,
  start: bodyTable32[0],
  main: finishesHelper3(second),
  turn: 180,
  legs: finishesHelper4,
  ball: bodyHelper186,
  reach: bodyHelper184(second, .8),
  rim: {
    lead: .14,
    over: .36
  }
}, {
  g: 1,
  start: bodyTable32[1],
  main: finishesHelper6(second),
  turn: 180,
  legs: bodyHelper13,
  ball: bodyHelper186,
  reach: bodyHelper184(second, .8),
  rim: {
    lead: .14,
    over: .36
  }
}, {
  g: 2,
  start: bodyTable32[2],
  main: finishesHelper5(second),
  turn: -180,
  legs: bodyHelper54(first, {
    mass: bodyHelper17(bodyHelper19),
    spring: bodyHelper26,
    quiet: bodyHelper17(bodyHelper19),
    show: bodyHelper26
  }),
  ball: bodyHelper186,
  reach: bodyHelper184(second, .8),
  rim: {
    lead: .14,
    over: .36
  }
}];
const finishesHelper8 = value => value2 => [keyframe(.42, {
  R: [166, 14, 0, 12],
  L: [158, 20, -4, 18],
  rc: [17, 3],
  lc: [15, 4]
}), keyframe(value, {
  R: [138, 9, -4, 30],
  L: [140, 12, -6, 28],
  rc: [15, 10],
  lc: [15, 10]
}), keyframe(value + .1, {
  R: [84, 20, -8, 58],
  rw: [46, -4, 0],
  rf: [20, -6],
  rc: [4, 8]
}), keyframe(value + .2, {
  R: [-4, 34, 1, 44],
  rw: [32, 12, 0],
  rc: [1, -4]
}), ...bodyHelper34(value2, [-106, 44, 10, 18]), keyframe(value + .14, {
  L: [112, 40, -10, 20],
  lc: [12, 5]
}), ...bodyHelper35(value2, value2.K - .02)];
const finishesHelper9 = value => value2 => [keyframe(.4, {
  pel: [-10, 6, 2]
}), keyframe(value, {
  pel: [-2, 8, 4]
}), keyframe(value + .13, {
  pel: [3, -8, 3]
}), keyframe(value2.K, {
  pel: [-16, -30, 6]
}), ...bodyHelper30(value2), keyframe(.4, {
  sp: [-18, 4, 0]
}), keyframe(value, {
  sp: [-8, 10, 4],
  hd: [-18, 0, 0]
}), keyframe(value + .13, {
  sp: [6, -12, 0],
  hd: [-8, 0, 0]
}), keyframe(value2.K + .015, {
  sp: [-28, -46, -8],
  hd: [0, 0, 0]
}), ...finishesHelper8(value)(value2)];
const finishesHelper10 = value => value2 => [keyframe(.4, {
  pel: [-8, 0, 0]
}), keyframe(value, {
  pel: [0, 0, 0]
}), keyframe(value + .14, {
  pel: [28, -20, -4]
}), keyframe(value2.K, {
  pel: [-12, -30, 5]
}), ...bodyHelper30(value2), keyframe(.4, {
  sp: [-16, 0, 0]
}), keyframe(value, {
  sp: [-8, 0, 0],
  hd: [-20, 0, 0]
}), keyframe(value + .15, {
  sp: [38, -22, -6],
  hd: [4, 0, 0]
}), keyframe(value2.K + .015, {
  sp: [-33, -48, -8],
  hd: [0, 0, 0]
}), ...finishesHelper8(value)(value2), bodyHelper27(.4, [36, 12, 6, 90], 26), bodyHelper28(.42, [30, 12, 6, 96], 26), bodyHelper27(value + .12, [112, 14, 8, 126], 14), bodyHelper28(value + .13, [106, 16, 8, 120], 14), bodyHelper27(value2.K + .01, [-42, 13, 6, 104], 46, "out"), bodyHelper28(value2.K + .03, [-34, 15, 6, 110], 46, "out"), ...bodyHelper36(value2, [72, 12, 4, 52], [62, 13, 4, 64])];
const finishesHelper11 = value => value2 => [keyframe(.4, {
  pel: [-6, -14, -2]
}), keyframe(value, {
  pel: [0, 0, 5]
}), keyframe(value + .14, {
  pel: [8, 16, 8]
}), keyframe(value2.K, {
  pel: [-10, -28, -10]
}), ...bodyHelper30(value2), keyframe(.4, {
  sp: [-12, -8, 2]
}), keyframe(value, {
  sp: [-8, 8, 8],
  hd: [-18, 0, 0]
}), keyframe(value + .14, {
  sp: [14, 16, 8],
  hd: [0, 0, 0]
}), keyframe(value2.K + .015, {
  sp: [-18, -40, -14]
}), keyframe(.38, {
  R: [136, 52, 6, 24],
  L: [158, 18, -4, 10],
  rc: [15, 0],
  lc: [17, 3]
}), keyframe(value, {
  R: [140, 3, -8, 30],
  L: [142, 13, -4, 28],
  rc: [15, 11],
  lc: [15, 10]
}), keyframe(value + .11, {
  R: [78, -14, -24, 62],
  rw: [48, 6, 0],
  rf: [18, -8],
  rc: [2, 12]
}), keyframe(value + .22, {
  R: [16, 34, 4, 48],
  rw: [22, 0, 0],
  rc: [2, 0]
}), keyframe(value2.K + .06, {
  R: [82, 102, 28, 16],
  rw: [50, -26, 0],
  rc: [14, -9]
}), keyframe(value2.T, {
  R: [150, 52, 14, 14],
  rc: [14, -4]
}), keyframe(value2.C, {
  R: [142, 8, 0, 10],
  rw: [60, 26, 0],
  rc: [10, 7]
}, "hit"), keyframe(value + .13, {
  L: [100, 64, -8, 18],
  lc: [10, 0]
}), ...bodyHelper35(value2, value2.K, [130, 26, -6, 5])];
const finishesHelper12 = (first, second) => [{
  g: 0,
  wind: true,
  start: bodyTable32[0],
  main: finishesHelper9(second),
  legs: bodyHelper54(first, {
    mass: bodyHelper18,
    spring: bodyHelper19,
    quiet: bodyHelper19,
    show: bodyHelper22
  }),
  arm: bodyHelper13,
  ball: bodyHelper187(second + .02),
  reach: bodyHelper184(second, .8),
  rim: {
    lead: .12,
    over: .42
  }
}, {
  g: 1,
  wind: true,
  start: bodyTable32[1],
  main: finishesHelper10(second),
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: bodyHelper187(second + .02),
  reach: bodyHelper184(second, .8),
  rim: {
    lead: .12,
    over: .42
  }
}, {
  g: 2,
  start: bodyTable32[2],
  main: finishesHelper11(second),
  legs: bodyHelper17(bodyHelper54(first, {
    mass: bodyHelper18,
    spring: bodyHelper21,
    quiet: bodyHelper18,
    show: bodyHelper19
  })),
  arm: bodyHelper13,
  ball: bodyHelper187(second + .02),
  reach: bodyHelper184(second, .8),
  rim: {
    lead: .12,
    over: .34
  }
}];
const finishesLimit1 = .6;
const finishesHelper13 = value => (Math.hypot(value[0], value[1]) - 40) * .09;
const finishesTable1 = [[.34, [16, 178, 52, 14]], [.62, [22, 142, 44, 24]], [.84, [30, 104, 30, 32]], [1, [34, 76, 16, 40]], [1.12, [34, 60, 8, 48]], [1.36, [22, 30, 0, 52]]];
const finishesTable2 = [24, 4, 0];
const finishesTable3 = [[.6, [-40, 34, 0]], [1, [6, 8, 0]]];
const finishesSettings1 = {
  run: {
    R: [[.42, [138, 14, 0, 24]], [.72, [86, 16, -10, 54]], [1, [44, 12, -24, 86]], [1.1, [34, 12, -26, 92]], [1.3, [0, 16, -8, 60]]],
    L: [[.42, [18, 56, 0, 46]], [.75, [-6, 40, 2, 48]], [1, [-30, 26, 2, 54]], [1.1, [-34, 24, 0, 58]], [1.3, [10, 16, -8, 50]]],
    rw: finishesTable3,
    pel: [[.5, [3, 16, 3]], [1, [12, -8, 3]], [1.1, [14, -12, 1]], [1.32, [6, 2, 0]]],
    sp: [[.5, [2, 10, 5]], [1, [8, 14, -1]], [1.1, [8, 16, 0]], [1.34, [4, 0, 0]]],
    low: 1,
    go: [1, 4],
    on: [20, 5, 6, 16],
    off: [-10, 6, 8, 46],
    toes: [2, 8],
    late: [6, 25, .2],
    face: "focus",
    suits: value => .8 + .7 * motionSmoothstep(2.5, 4.5, value.speed)
  },
  pace: {
    R: [[.42, [136, 20, 0, 22]], [.72, [78, 24, -4, 40]], [1, [4, 24, 0, 48]], [1.1, [-28, 22, 2, 56]], [1.3, [4, 16, -6, 54]]],
    L: [[.42, [34, 52, -6, 54]], [.75, [40, 28, -16, 74]], [1, [44, 12, -24, 88]], [1.1, [36, 12, -26, 92]], [1.3, [4, 16, -8, 60]]],
    rw: finishesTable3,
    pel: [[.5, [3, 24, 2]], [1, [12, 22, 3]], [1.1, [14, 22, 1]], [1.32, [6, 6, 0]]],
    sp: [[.5, [2, 6, 5]], [1, [8, -12, -1]], [1.1, [8, -16, 0]], [1.34, [4, 0, 0]]],
    low: 1,
    go: [1, 4],
    on: [20, 5, 6, 16],
    off: [-10, 6, 8, 46],
    toes: [2, 8],
    late: [6, 25, .2],
    face: "focus",
    suits: value => .8 + .7 * motionSmoothstep(2.5, 4.5, value.speed)
  },
  hand: {
    R: [[.3, [162, 10, 6, 7]], [.7, [153, 14, 6, 12]], [1, [141, 18, 4, 18]], [1.1, [131, 20, 2, 23]], [1.36, [80, 26, 0, 48]]],
    over: [[.3, [16, 184, 52, 8]], [.7, [22, 176, 52, 14]], [1, [30, 160, 48, 24]], [1.1, [34, 146, 44, 34]], [1.36, [36, 70, 14, 56]]],
    L: [[.42, [14, 46, 6, 34]], [.75, [4, 26, 6, 26]], [1, [2, 18, 4, 24]], [1.2, [8, 14, 2, 28]]],
    rw: [[.5, [-40, 58, 0]], [1.1, [-30, 54, 0]], [1.45, [10, 10, 0]]],
    pel: [[.5, [-1, 28, 2]], [1, [7, 34, 0]], [1.1, [8, 34, 0]], [1.4, [3, 20, 0]]],
    sp: [[.5, [-3, 22, 6]], [1, [2, 20, 2]], [1.12, [3, 18, 1]], [1.42, [2, 6, 0]]],
    hd: [[.6, [-9, 10, 4]], [1.1, [-9, 16, 4]], [1.5, [-2, 4, 0]]],
    low: 4,
    go: [0, 0],
    on: [22, 5, 8, 24],
    off: [15, 6, 8, 30],
    toes: [2, 6],
    face: "smug",
    suits: (first, second) => .5 + .6 * second.style.flair + .5 * (1 - first.oppNear)
  },
  sink: {
    R: [[.4, [144, 24, 0, 18]], [.72, [84, 44, 0, 20]], [.97, [18, 42, 0, 18]], [1.1, [-24, 34, 0, 16]], [1.28, [-14, 24, 0, 26]]],
    over: [[.36, [16, 178, 52, 14]], [.68, [28, 124, 36, 18]], [.94, [16, 62, 12, 18]], [1.1, [-24, 36, 0, 16]], [1.28, [-14, 24, 0, 26]]],
    L: [[.42, [46, 64, 0, 28]], [.72, [42, 58, 0, 22]], [.97, [4, 44, 0, 18]], [1.1, [-28, 34, 0, 16]], [1.28, [-14, 24, 0, 26]]],
    rw: finishesTable3,
    pel: [[.5, [0, 14, 2]], [1, [18, 4, 0]], [1.11, [27, 2, 0]], [1.36, [12, 0, 0]]],
    sp: [[.5, [-2, 10, 3]], [1, [10, 2, 0]], [1.12, [15, 0, 0]], [1.38, [7, 0, 0]]],
    low: 13,
    go: [0, -1],
    on: [42, 12, 12, 60],
    off: [44, 12, 12, 66],
    toes: [0, 2],
    face: "grit",
    suits: (first, second) => .3 + .9 * second.style.heavy + .5 * first.tired
  },
  perch: {
    R: [[.4, [138, 38, 2, 18]], [.72, [96, 72, 6, 18]], [1, [50, 90, 8, 22]], [1.12, [40, 84, 8, 28]], [1.36, [16, 40, 2, 40]]],
    over: [[.34, [10, 172, 50, 12]], [.66, [20, 126, 36, 14]], [1, [40, 94, 14, 20]], [1.12, [36, 86, 10, 26]], [1.36, [16, 40, 2, 40]]],
    L: [[.42, [34, 76, 0, 28]], [.72, [28, 90, 2, 18]], [1, [16, 94, 4, 18]], [1.12, [12, 86, 4, 24]], [1.36, [8, 36, 0, 38]]],
    rw: [[.5, [-30, 30, 0]], [1, [10, -22, 0]], [1.4, [20, 4, 0]]],
    lw: [[.6, [10, -24, 0]], [1.12, [10, -24, 0]], [1.4, finishesTable2]],
    pel: [[.5, [0, 14, 2]], [1, [4, 8, -7]], [1.12, [8, 6, -9]], [1.38, [6, 2, 0]]],
    sp: [[.5, [-2, 10, 4]], [1, [4, 4, 9]], [1.12, [6, 2, 10]], [1.38, [4, 0, 0]]],
    low: 2,
    go: [-2, 2],
    on: [20, -2, 6, 18],
    off: [60, 12, 8, 86],
    toes: [2, 14],
    late: [9, 21, .24],
    knee: true,
    face: "focus",
    suits: (first, second) => (.6 + .6 * first.oppNear) * (1.1 - .6 * second.style.heavy)
  },
  whirl: {
    R: [[.36, [148, 0, -4, 14]], [.6, [114, -12, -26, 34]], [.84, [76, -12, -40, 60]], [1, [54, -4, -40, 74]], [1.12, [44, 4, -32, 78]], [1.36, [18, 14, -8, 54]]],
    over: [[.34, [16, 184, 54, 14]], [.6, [30, 150, 50, 40]], [.84, [44, 104, 36, 62]], [1, [50, 60, 10, 74]], [1.12, [44, 30, -10, 78]], [1.36, [18, 16, -6, 54]]],
    L: [[.42, [14, 84, 12, 30]], [.7, [-18, 74, 20, 28]], [1, [-36, 48, 14, 34]], [1.12, [-34, 38, 10, 42]], [1.36, [-6, 20, 0, 42]]],
    rw: finishesTable3,
    pel: [[.42, [1, 32, 4]], [.78, [5, 54, 3]], [1, [11, 64, 2]], [1.12, [10, 67, 0]], [1.42, [4, 50, 0]]],
    sp: [[.36, [0, 26, 7]], [.7, [2, 22, 5]], [1, [6, 14, 2]], [1.14, [6, 4, 0]], [1.42, [3, 0, 0]]],
    low: 2.5,
    go: [0, 1],
    on: [18, 8, 12, 20],
    off: [22, 9, 4, 48],
    toes: [6, 10],
    late: [12, 7, .18],
    face: "grin",
    suits: (first, second) => .6 + .5 * second.style.flair + .3 * motionSmoothstep(2.5, 4.5, first.speed)
  },
  turn: {
    R: [[.4, [146, 44, 14, 18]], [.64, [94, 86, 22, 24]], [.86, [28, 84, 20, 30]], [1, [-8, 66, 14, 34]], [1.12, [-26, 48, 8, 42]], [1.36, [-4, 22, 0, 44]]],
    over: [[.34, [8, 172, 50, 14]], [.62, [10, 128, 40, 22]], [.86, [6, 92, 24, 30]], [1, [-10, 66, 14, 34]], [1.12, [-26, 48, 8, 42]], [1.36, [-4, 22, 0, 44]]],
    L: [[.42, [48, 56, -8, 42]], [.7, [64, 12, -26, 50]], [1, [54, -6, -38, 72]], [1.12, [44, 2, -32, 78]], [1.36, [18, 14, -8, 54]]],
    rw: finishesTable3,
    pel: [[.42, [-3, 24, 2]], [.78, [4, 46, 2]], [1, [11, 56, 2]], [1.12, [10, 60, 0]], [1.42, [4, 44, 0]]],
    sp: [[.36, [-10, 24, 6]], [.7, [-2, 20, 4]], [1, [6, 14, 2]], [1.14, [6, 4, 0]], [1.42, [3, 0, 0]]],
    low: 2.5,
    go: [0, 1],
    on: [18, 8, 12, 20],
    off: [22, 9, 4, 48],
    toes: [6, 10],
    late: [12, 7, .18],
    face: "grin",
    suits: (first, second) => .7 + .5 * second.style.flair + .3 * first.oppNear
  },
  fist: {
    R: [[.24, [165, 9, 6, 6]], [.42, [156, 16, 0, 22]], [.64, [108, 30, -18, 94]], [.82, [58, 28, -22, 126]], [1, [30, 20, -20, 134]], [1.16, [26, 20, -20, 136]], [1.42, [26, 18, -14, 100]]],
    over: [[.24, [16, 186, 52, 8]], [.42, [20, 168, 50, 30]], [.64, [44, 120, 36, 92]], [.82, [46, 70, 10, 122]], [1, [34, 34, -10, 134]], [1.16, [28, 24, -18, 136]], [1.42, [26, 18, -14, 100]]],
    L: [[.42, [36, 52, -8, 64]], [.76, [36, 34, -20, 92]], [1, [38, 24, -26, 106]], [1.16, [34, 24, -26, 108]], [1.42, [24, 20, -14, 84]]],
    rw: [[.5, [-40, 10, 0]], [.9, [-20, 0, 0]], [1.4, [0, 0, 0]]],
    lw: [[.7, [10, 0, 0]], [1.4, [10, 0, 0]]],
    fists: true,
    pel: [[.5, [2, 16, 3]], [.82, [8, 8, 0]], [1, [15, 4, 0]], [1.16, [13, 2, 0]], [1.44, [0, 4, 0]]],
    sp: [[.5, [0, 14, 6]], [.8, [13, 4, -5]], [1, [17, 0, -6]], [1.16, [12, 0, -4]], [1.44, [-5, 3, 0]]],
    hd: [[.5, [-6, 0, 0]], [1, [8, 0, 0]], [1.2, [6, 0, 0]], [1.5, [-6, 0, 0]]],
    low: 7,
    go: [0, 0],
    on: [28, 16, 16, 36],
    off: [28, 16, 16, 38],
    toes: [-2, -2],
    face: "shout",
    suits: (first, second) => .1 + 1.2 * first.fire + .5 * first.oppNear * (.4 + second.style.flair)
  },
  ready: {
    R: [[.4, [142, 24, -2, 34]], [.72, [116, 34, -8, 66]], [1, [96, 34, -14, 88]], [1.14, [98, 32, -14, 84]], [1.46, [60, 28, -10, 78]]],
    over: [[.36, [18, 176, 52, 20]], [.7, [44, 140, 44, 50]], [1, [70, 96, 24, 84]], [1.14, [74, 88, 20, 84]], [1.46, [56, 36, -4, 78]]],
    L: [[.42, [62, 60, -4, 46]], [.74, [94, 44, -10, 68]], [1, [94, 36, -14, 90]], [1.14, [98, 34, -14, 86]], [1.46, [56, 28, -10, 80]]],
    rw: [[.7, [40, -20, 0]], [1.14, [50, -34, 0]], [1.5, [40, -10, 0]]],
    lw: [[.7, [40, -20, 0]], [1.14, [50, -34, 0]], [1.5, [40, -10, 0]]],
    pel: [[.5, [0, 24, 2]], [1, [12, 26, 0]], [1.14, [13, 24, 0]], [1.46, [6, 12, 0]]],
    sp: [[.5, [-4, 16, 4]], [1, [2, 10, 0]], [1.14, [0, 8, 0]], [1.46, [3, 2, 0]]],
    hd: [[.6, [-13, 8, 0]], [1.14, [-14, 8, 0]], [1.5, [-4, 0, 0]]],
    low: 8,
    go: [0, 1],
    on: [30, 13, 12, 42],
    off: [28, 14, 12, 46],
    toes: [0, 2],
    face: "focus",
    suits: value => .3 + 1.1 * value.oppNear
  },
  stroll: {
    R: [[.36, [150, 30, 10, 12]], [.66, [92, 74, 24, 16]], [.92, [30, 56, 36, 20]], [1.06, [22, 44, 38, 26]], [1.44, [12, 24, 14, 30]]],
    L: [[.42, [14, 64, 14, 32]], [.72, [14, 60, 30, 26]], [1, [20, 46, 38, 26]], [1.12, [22, 42, 38, 30]], [1.44, [10, 22, 12, 30]]],
    rw: [[.6, [-66, 0, 0]], [1.12, [-66, -14, 0]], [1.5, [0, 4, 0]]],
    lw: [[.7, [-50, -8, 0]], [1.12, [-60, -14, 0]], [1.5, [0, 4, 0]]],
    pel: [[.5, [0, 10, 3]], [1, [3, -14, 3]], [1.12, [3, -18, 2]], [1.44, [2, -8, 0]]],
    sp: [[.5, [-2, 4, 5]], [1, [-3, -8, 0]], [1.12, [-4, -8, 0]], [1.44, [-1, 0, 0]]],
    hd: [[.46, [-4, -26, 0]], [.8, [2, -54, 0]], [1.3, [4, -50, 0]], [1.5, [2, -30, 0]]],
    look: [[.2, 1], [.55, .1], [1.4, .1]],
    low: 0,
    go: [1, 3],
    on: [16, 4, 6, 12],
    off: [-12, 5, 8, 46],
    toes: [8, 14],
    late: [5, 21, .22],
    face: "smug",
    suits: (first, second) => second.style.flair * (.5 + .8 * first.fire + .7 * (1 - first.oppNear))
  },
  reel: {
    R: [[.4, [136, 46, 0, 22]], [.7, [88, 86, 4, 30]], [1, [24, 80, 8, 44]], [1.12, [2, 64, 8, 42]], [1.3, [30, 46, 0, 54]]],
    L: [[.42, [50, 82, 0, 30]], [.72, [66, 90, 0, 22]], [1, [70, 72, -4, 34]], [1.12, [58, 60, -6, 44]], [1.34, [24, 36, -4, 52]]],
    rw: finishesTable3,
    pel: [[.5, [-5, 10, 8]], [1, [-7, 14, 10]], [1.12, [-3, 12, 7]], [1.36, [6, 4, 0]]],
    sp: [[.5, [-5, 8, 8]], [1, [5, 4, -13]], [1.12, [9, 0, -12]], [1.38, [5, 0, 0]]],
    low: 6,
    go: [2, -5],
    on: [34, 4, 8, 30],
    off: [26, 20, 10, 54],
    toes: [-6, 8],
    late: [15, -17, .17],
    face: "grit",
    suits: (first, second) => (.2 + 1.3 * first.oppNear) * (1.1 - .5 * second.style.heavy)
  }
};
const finishesHelper14 = value => finishesSettings1[value];
const finishesHelper15 = (first, second) => second.on === "R" != !!first.knee ? 1 : -1;
const finishesHelper16 = (first, second) => second.ring || .35 * finishesHelper15(first, second);
function finishesHelper17(x, y, z) {
  const value = finishesHelper14(y);
  const {
    off,
    floor,
    dur
  } = z;
  const value2 = finishesHelper15(value, z);
  const value3 = dur + finishesLimit1;
  const value4 = motionLerp(z.lift, floor, .62);
  const apply = value6 => value6 <= 1 ? motionLerp(off, floor, value6) : floor + value6 - 1;
  const apply2 = (first, second) => (first ?? []).filter(item => item[0] <= second);
  const apply3 = (first, callback = value6 => value6) => (first ?? []).map(([item, item2, item3]) => [apply(item), callback(item2, item), item3]);
  const value5 = finishesHelper16(value, z);
  const apply4 = (first, second) => [first[0], first[1] * value5, first[2] * (second < .75 ? value5 : value2)];
  const apply5 = value6 => [value6[0], value6[1] * value5, value6[2] * value5];
  const apply6 = (first, second) => [value.go[0] * value2 * second, first, value.go[1] * second];
  const apply7 = (first, second) => second ? [[floor, first], [dur, offsetChannels(first, 8, 0, 0, 4)]] : [[floor - .03, offsetChannels(first, -1, 0, 0, -Math.min(9, first[3] - 6))], [floor + .015, first], [dur, offsetChannels(first, 3, 0, 0, 8)]];
  const apply8 = (first, second) => second ? [[floor, [first, 0]], [dur, [first * .5, 0]]] : [[floor - .03, [first + 5, 0]], [floor + .01, [first, 0]], [dur, [0, 0]]];
  const matches = value2 > 0;
  const values = apply2(x.R, off + .085);
  const items = values[values.length - 1][1][1] > 120 ? value.over ?? finishesTable1 : value.R;
  const apply9 = value6 => [...apply3(value6), [value3, [10, 13, 0, 34]]];
  const apply10 = value6 => value.fists ? [80, 34] : [26, value6];
  return {
    ...x,
    R: [...values, ...apply9(items)],
    L: [...apply2(x.L, off + .09), ...apply9(value.L)],
    rw: [...apply2(x.rw, off + .09), ...apply3(value.rw), [value3, finishesTable2]],
    lw: [...apply2(x.lw, off + .09), ...(value.lw ? apply3(value.lw) : [[floor, finishesTable2]]), [value3, finishesTable2]],
    rf: [...apply2(x.rf, off + .09), [apply(.6), apply10(0)], [apply(1.2), apply10(0)], [value3, [26, 0]]],
    lf: [...apply2(x.lf, off + .09), [apply(.65), apply10(-6)], [apply(1.2), apply10(-6)], [value3, [26, 0]]],
    rc: [...apply2(x.rc, off + .05), ...items.map(([item, item2]) => [apply(item), [finishesHelper13(item2), 2]])],
    lc: [...apply2(x.lc, off + .05), ...value.L.map(([item, item2]) => [apply(item), [finishesHelper13(item2), 0]])],
    pel: [...apply2(x.pel, off + .03), ...apply3(value.pel, apply4), [value3, [2, 0, 0]]],
    sp: [...apply2(x.sp, off + .04), ...apply3(value.sp, apply4), [value3, [2, 0, 0]]],
    hd: [...apply2(x.hd, off + .04), ...apply3(value.hd ?? [[.6, [-8, 0, 4]], [1, [-2, 0, 0]]], apply5), [value3, [0, 0, 0]]],
    look: [...apply2(x.look ?? [[0, 1]], off + .02), ...apply3(value.look)],
    hip: [...apply2(x.hip, off + .11), [floor, apply6(-value.low * .55, .5)], [dur, apply6(-value.low, 1)], [dur + .22, apply6(-1 - value.low * .4, .9)], [value3, apply6(-.8, .6)]],
    ll: [...apply2(x.ll, value4), ...apply7(matches ? value.off : value.on, matches && !!value.late)],
    rl: [...apply2(x.rl, value4), ...apply7(matches ? value.on : value.off, !matches && !!value.late)],
    la: [...apply2(x.la, value4), ...apply8(value.toes[matches ? 1 : 0], matches && !!value.late)],
    ra: [...apply2(x.ra, value4), ...apply8(value.toes[matches ? 0 : 1], !matches && !!value.late)]
  };
}
function finishesHelper18(first, second) {
  const value = finishesHelper14(first);
  const value2 = finishesHelper15(value, second);
  if (!value.late) {
    return [];
  }
  const [late, late2, late3] = value.late;
  const value3 = value.pel[value.pel.length - 2][1][1] * finishesHelper16(value, second);
  const ratio = value3 * Math.PI / 180;
  const sine = Math.sin(ratio);
  const cosine = Math.cos(ratio);
  const value4 = second.floor - .02;
  return [createScriptedStep(value2 > 0 ? "L" : "R", value4, value4 + late3, late * value2 * cosine + late2 * sine + value.go[0] * value2 * .5, late2 * cosine - late * value2 * sine, value3 * .85 + 6 * value2, 8, 26)];
}
const finishesHelper19 = (first, entry) => entry.exits.map(item => {
  const value = finishesHelper14(item);
  const text = `${entry.name} ${item}`;
  const value2 = motionLerp(.6, 1.4, first.quirk(text));
  const {
    liftoff: lift,
    dur
  } = entry.clock;
  const options2 = {
    off: entry.off,
    lift,
    floor: dur - .07,
    dur,
    on: entry.on,
    ring: entry.ring
  };
  return {
    clip: clipWithTail(text, dur, finishesLimit1, () => finishesHelper17(entry.score, item, options2)),
    track: compileBallPath(entry.ball),
    release: entry.off,
    planted: true,
    rise: 8,
    tail: finishesLimit1,
    vary: {
      pose: .6,
      feet: .6
    },
    steps: [...entry.steps, ...finishesHelper18(item, options2)],
    face: [...(typeof entry.face == "string" ? [[0, entry.face]] : entry.face), [entry.off + .1, value.face]],
    suits: value3 => entry.suits(value3) * value.suits(value3, first) * value2,
    ...(entry.along ? {
      along: entry.along
    } : {}),
    ...(entry.reach ? {
      reach: entry.reach
    } : {})
  };
});
const finishesSettings2 = {
  id: "off_l25",
  off: .53,
  land: 1.12
};
const finishesSettings3 = {
  id: "off_l28",
  off: .5,
  land: 1.02
};
const finishesSettings4 = {
  id: "off_l21",
  off: .62,
  land: 1.1
};
const finishesSettings5 = {
  id: "off_r26",
  off: .55,
  land: 1.14
};
const finishesSettings6 = {
  id: "off_r27",
  off: .57,
  land: 1.07
};
const finishesSettings7 = {
  id: "off_r22",
  off: .63,
  land: 1.14
};
const finishesHelper20 = value => ({
  ...value,
  mirror: true
});
const finishesTable4 = [[finishesSettings4, finishesHelper20(finishesSettings7), finishesSettings2, finishesHelper20(finishesSettings5), finishesSettings3, finishesHelper20(finishesSettings6)], [{
  id: "hop75b",
  off: 1.44,
  land: 2.05
}, {
  id: "hop143",
  off: 3.6,
  land: 4.08
}, {
  id: "layup",
  off: 3.08,
  land: 3.79
}, {
  id: "hop75",
  off: 1.07,
  land: 1.58
}, {
  id: "hop75b",
  off: 1.44,
  land: 2.05,
  mirror: true
}], [finishesSettings7, finishesHelper20(finishesSettings4), finishesSettings5, finishesHelper20(finishesSettings2), finishesSettings6, finishesHelper20(finishesSettings3)]];
const finishesSettings8 = {
  deep: {
    id: "both13",
    off: 1.63,
    land: 2.24,
    to: 3.1
  },
  square: {
    id: "both42",
    off: 1.49,
    land: 2.13,
    to: 2.95
  },
  soft: {
    id: "both163",
    off: 1.49,
    land: 2.11,
    to: 2.9
  },
  quiet: {
    id: "both164",
    off: 1.32,
    land: 1.93,
    to: 2.7
  },
  short: {
    id: "both39",
    off: 1.32,
    land: 1.88,
    to: 2.65
  },
  long: {
    id: "long16",
    off: 2.47,
    land: 2.97,
    to: 3.85
  },
  sit: {
    id: "hop143",
    off: 3.6,
    land: 4.08,
    to: 4.9
  },
  brake: {
    id: "hop75",
    off: 1.07,
    land: 1.58,
    to: 2.4
  },
  give: {
    id: "hop75b",
    off: 1.44,
    land: 2.05,
    to: 2.85
  }
};
const finishesHelper21 = value => ({
  ...value,
  mirror: true
});
const finishesSettings9 = {
  both: [finishesSettings8.deep, 2.6],
  split: [finishesSettings8.brake, 2.2],
  broad: [finishesSettings8.deep, 7]
};
const finishesSettings10 = {
  mass: [finishesSettings8.deep, finishesSettings8.square, finishesSettings8.brake, finishesHelper21(finishesSettings8.sit), finishesSettings8.long, finishesHelper21(finishesSettings8.deep), finishesSettings8.sit, finishesHelper21(finishesSettings8.square), finishesHelper21(finishesSettings8.brake)],
  spring: [finishesSettings8.soft, finishesSettings8.give, finishesSettings8.deep, finishesHelper21(finishesSettings8.short), finishesSettings8.sit, finishesHelper21(finishesSettings8.soft), finishesSettings8.square, finishesHelper21(finishesSettings8.give), finishesSettings8.long],
  quiet: [finishesSettings8.quiet, finishesSettings8.short, finishesHelper21(finishesSettings8.give), finishesSettings8.soft, finishesHelper21(finishesSettings8.quiet), finishesSettings8.sit, finishesHelper21(finishesSettings8.short), finishesSettings8.give],
  show: [finishesSettings8.square, finishesSettings8.long, finishesHelper21(finishesSettings8.deep), finishesSettings8.give, finishesHelper21(finishesSettings8.soft), finishesSettings8.brake, finishesHelper21(finishesSettings8.long), finishesSettings8.short, finishesHelper21(finishesSettings8.square)]
};
const finishesHelper22 = (x, y, z, w) => {
  const values = w ? finishesTable4[y].slice(0, y === 1 ? 2 : 3) : finishesTable4[y];
  return values[(Math.floor(x.quirk("rise") * values.length) + Math.floor(z / 3)) % values.length];
};
const finishesObject1 = new Float64Array(recordedChannels);
const finishesObject2 = new Float64Array(recordedChannels);
function finishesHelper23(record, y, z) {
  const value = getMotion().acts.get(record.id);
  sampleMotionFrame(value, motionClamp((y - value.from) * captureHz, 0, value.n - 1), !!record.mirror, finishesObject1, finishesObject2);
  for (let index = 0; index < recordedPoseChannels.length; index++) {
    z[recordedPoseChannels[index]] = finishesObject1[index];
  }
  if (y > record.off && y < record.land) {
    z[hipY] -= .5 * 9.81 * (y - record.off) * (record.land - y) / value.unit;
  }
}
function finishesHelper24(x, y, z) {
  const value = Math.hypot(x, y) || 1;
  const value2 = 360 - value;
  const value3 = z ? Math.min(1, Math.max(x / value, 225 / value2)) : x / value;
  return [-value3 * value2, -Math.sign(y) * Math.sqrt(1 - value3 * value3) * value2];
}
function finishesHelper25(x, y, z) {
  const {
    L: value,
    A: value2,
    C: value3,
    O: value4,
    F: value5,
    D: dur
  } = z;
  const enabled = !z.drop;
  const value6 = enabled ? Math.max(dur, y.dur) : dur + finishesLimit1;
  const [value7, wide] = finishesSettings9[z.on ?? "both"];
  const record = z.drop ?? (z.back ? finishesHelper21(value7) : value7);
  const record2 = z.rise;
  const value8 = record.land - record.off;
  const minValue = Math.min(.24, value8 * .42);
  const take = contactsHelper1(record2.id, [[record2.off - value * 1.1, 0], [record2.off, value], [record2.off + .1, value + .1], [record2.off + (record2.land - record2.off) * .5, Math.max(value + .16, value3 - .16)], [record2.land, Math.max(value + .5, value3 + .3)]], record2.mirror);
  const value9 = contactsHelper1(record.id, [[record.off - value, 0], [record.off, value], [record.land - minValue, value5 - minValue], [record.land, value5], [record.land + .2, value5 + .2], [Math.max(record.to, record.land + (value6 - value5) * .7), value6]], record.mirror);
  const apply = value11 => {
    const value12 = getMotion().acts.get(record.id);
    sampleMotionFrame(value12, motionClamp((value9.at(value11) - value12.from) * captureHz, 0, value12.n - 1), !!record.mirror, finishesObject1, finishesObject2);
    return (finishesObject1[footOffset + footForward] + finishesObject1[footOffset + footChannels + footForward]) / 2;
  };
  let naN = NaN;
  let naN2 = NaN;
  const float64Array = new Float64Array(poseSize);
  const float64Array2 = new Float64Array(poseSize);
  const float64Array3 = new Float64Array(poseSize);
  const value10 = contactsHelper2(x, value6, value9, {
    flight: [value, value5],
    anew: value3 + .02,
    shape: (target, second) => {
      sampleKeyframes(y, Math.min(second, y.dur), float64Array);
      const value11 = 1 - motionSmoothstep(value - .01, value2 + .05, second);
      const value12 = 1 - motionSmoothstep(value3 - .2, value3 - .04, second);
      const maxValue = Math.max(value11, z.legs * value12);
      const maxValue2 = Math.max(value11, z.trunk * value12);
      if (maxValue > 0) {
        finishesHelper23(record2, take.at(second), float64Array2);
        const value13 = 1 - motionSmoothstep(value - .085, value, second);
        if (second < value) {
          if (naN2 !== naN2) {
            finishesHelper23(record2, take.at(value), float64Array3);
            naN2 = float64Array3[hipY];
          }
          float64Array2[hipY] = naN2 - (4.2 + 2.4 * z.deep) * (1 - motionClamp((second - .035) / (value - .035), 0, 1) ** 2);
        }
        float64Array2[pelvisPitch] += 7 * z.deep * value13;
        float64Array2[spinePitch] += 5 * z.deep * value13;
        for (const item of [hipX, hipY, hipZ, pelvisPitch, pelvisRoll, spinePitch, spineRoll]) {
          float64Array[item] += (float64Array2[item] - float64Array[item]) * maxValue2;
        }
        for (const item2 of [pelvisYaw, spineYaw]) {
          float64Array[item2] += (float64Array2[item2] - float64Array[item2]) * maxValue2 * .6;
        }
        for (let index = leftLeg; index < rightLeg + legChannels; index++) {
          float64Array[index] += (float64Array2[index] - float64Array[index]) * maxValue;
        }
      }
      if (second > value3 + .02) {
        for (const item3 of [leftArm, rightArm]) {
          const distance = Math.hypot(float64Array[item3 + shoulderPitch], float64Array[item3 + shoulderSpread]);
          if (distance > 190 && float64Array[item3 + shoulderPitch] < 0) {
            float64Array[item3 + shoulderPitch] *= 1 - 360 / distance;
            float64Array[item3 + shoulderSpread] *= 1 - 360 / distance;
          }
        }
      }
      if (enabled) {
        target.set(float64Array);
        return;
      }
      const value14 = motionSmoothstep(Math.max(value4 + .02, value5 - .34), value5 - .07, second);
      const value15 = motionSmoothstep(Math.max(value4 + .04, value5 - .24), value5 + .05, second);
      const value16 = motionSmoothstep(Math.max(value4 + .1, value5 - .16), value5 + .17, second);
      target[pelvisYaw] += z.yaw;
      target[pelvisPitch] += z.pitch;
      for (let index2 = hipX; index2 < headPitch; index2++) {
        target[index2] = float64Array[index2] + (target[index2] - float64Array[index2]) * value15;
      }
      for (let index3 = headPitch; index3 < leftArm; index3++) {
        target[index3] = float64Array[index3] + (target[index3] - float64Array[index3]) * value15 * .6;
      }
      for (let index4 = leftLeg; index4 < rightLeg + legChannels; index4++) {
        target[index4] = float64Array[index4] + (target[index4] - float64Array[index4]) * value14;
      }
      for (const item4 of [leftArm, rightArm]) {
        for (let index5 = 0; index5 < armChannels; index5++) {
          const value17 = index5 < wristPitch ? value16 : value16 * .8;
          target[item4 + index5] = float64Array[item4 + index5] + (target[item4 + index5] - float64Array[item4 + index5]) * value17;
        }
      }
      target[lookWeight] = float64Array[lookWeight] + (.8 - float64Array[lookWeight]) * value15;
      if (naN !== naN) {
        naN = apply(value5 + .45);
      }
      const value18 = second - value5;
      const value19 = z.sink * motionSmoothstep(-.02, .17, value18) * motionSmoothstep(.68, .2, value18);
      const value20 = z.sink * motionSmoothstep(.01, .22, value18) * motionSmoothstep(.78, .26, value18);
      if (value20 > 0 || value19 > 0) {
        target[hipY] -= 6.5 * value19;
        target[hipZ] -= 3 * value20;
        target[pelvisPitch] += 13 * value20;
        target[spinePitch] += 15 * value20;
        target[headPitch] -= 17 * value20;
        for (const item5 of [leftArm, rightArm]) {
          target[item5 + shoulderPitch] += 10 * value20;
        }
      }
      const value21 = motionSmoothstep(value5 - .34, value5 - .02, second);
      if (value21 > 0) {
        target[hipZ] -= .8 * value21 * Math.max(0, apply(Math.max(second, value5)) - naN);
      }
    }
  });
  return {
    clip: Object.assign(value10, {
      dur
    }),
    take,
    lands: {
      at: value4 + (value5 - value4) * .4,
      take: enabled ? {
        ...value9,
        wide
      } : value9,
      stays: true
    },
    tail: value6 - dur
  };
}
const finishesHelper26 = value => [...bodyHelper29(bodyHelper4(value, .2), [-8, 12, 2], [-8, 10, 2], [-10, 0, 0]), ...bodyHelper29(bodyHelper4(value, .55), [0, -10, 5], [6, -26, 2], [-4, 0, 0]), ...bodyHelper29(bodyHelper4(value, 1), [-15, -28, 7], [-24, -46, -7], [0, 0, 0]), ...bodyHelper29(value.K, [-21, -33, 7], [-30, -50, -8]), ...bodyHelper30(value), keyframe(bodyHelper4(value, .38), {
  R: [42, 32, -6, 22],
  rw: [36, 0, 0],
  rf: [22, -6],
  rc: [0, 6]
}), keyframe(bodyHelper4(value, .68), {
  R: [-40, 40, 3, 6],
  rw: [32, 20, 0],
  rc: [3, -7]
}), keyframe(bodyHelper4(value, 1.02), {
  R: [-104, 47, 9, 4],
  rw: [42, 24, 0],
  rc: [12, -14]
}), ...bodyHelper34(value)];
const finishesHelper27 = value => [...bodyHelper29(bodyHelper4(value, .16), [6, -6, 0], [8, -8, 0]), ...bodyHelper29(bodyHelper4(value, .46), [30, -26, -5], [40, -30, -8], [6, 0, 0], .7), ...bodyHelper29(bodyHelper4(value, .98), [-8, -26, 4], [-26, -44, -6], [0, 0, 0], 1), ...bodyHelper29(value.K, [-13, -30, 4], [-34, -48, -7]), ...bodyHelper30(value), keyframe(bodyHelper4(value, .36), {
  R: [44, 26, -14, 30],
  rw: [32, -4, 0],
  rf: [20, -8],
  rc: [-3, 8]
}), keyframe(bodyHelper4(value, .66), {
  R: [-38, 44, 3, 10],
  rw: [32, 18, 0],
  rc: [3, -7]
}), keyframe(bodyHelper4(value, 1), {
  R: [-108, 49, 9, 6],
  rw: [42, 24, 0],
  rc: [12, -14]
}), ...bodyHelper34(value, [-128, 46, 10, 6]), keyframe(bodyHelper4(value, .36), {
  L: [50, 0, -32, 36],
  lw: [22, 0, 0],
  lc: [0, 12]
}), ...bodyHelper35(value, bodyHelper4(value, .86)), bodyHelper27(bodyHelper4(value, .4), [116, 14, 8, 128], 10), bodyHelper28(bodyHelper4(value, .44), [110, 16, 8, 122], 10), bodyHelper27(bodyHelper4(value, .96), [-36, 12, 6, 98], 46, "out"), bodyHelper28(bodyHelper4(value, 1.02), [-26, 14, 6, 108], 46, "out"), bodyHelper27(value.S, [-44, 13, 6, 110]), bodyHelper28(value.S, [-36, 15, 6, 118]), ...bodyHelper36(value, [72, 12, 4, 52], [62, 13, 4, 64])];
const finishesHelper28 = value => [...bodyHelper29(bodyHelper4(value, .2), [-4, -12, 6], [-4, -12, 6], [-8, 0, 0]), ...bodyHelper29(bodyHelper4(value, .6), [-4, -22, 20], [-6, -22, 20], [0, 0, -8]), ...bodyHelper29(bodyHelper4(value, 1), [-8, -26, 24], [-16, -32, 18], [0, 0, -12]), ...bodyHelper29(value.K, [-10, -28, 22], [-20, -36, 18]), ...bodyHelper30(value), keyframe(bodyHelper4(value, .4), {
  R: [36, 74, 12, 14],
  rw: [28, 6, 0],
  rf: [20, -4],
  rc: [3, 0]
}), keyframe(bodyHelper4(value, .7), {
  R: [-26, 84, 18, 5],
  rw: [24, 20, 0],
  rc: [7, -8]
}), keyframe(bodyHelper4(value, 1.02), {
  R: [-80, 88, 20, 4],
  rc: [13, -11]
}), ...bodyHelper34(value, [-98, 84, 18, 5])];
const finishesHelper29 = value => [{
  g: 0,
  wind: true,
  main: finishesHelper26,
  legs: bodyHelper54(value, {
    mass: bodyHelper18,
    spring: bodyHelper19,
    quiet: bodyHelper19,
    show: bodyHelper19
  }),
  arm: bodyHelper54(value, {
    mass: bodyHelper39,
    spring: bodyHelper38,
    quiet: bodyHelper38,
    show: bodyHelper38
  }),
  ball: bodyHelper14([.27, "r"]),
  rim: {
    over: .42,
    lead: .13
  }
}, {
  g: 1,
  wind: true,
  main: finishesHelper27,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: bodyHelper14([.46, "r"]),
  rim: {
    over: .42,
    lead: .13
  }
}, {
  g: 2,
  wind: true,
  main: finishesHelper28,
  legs: bodyHelper17(bodyHelper54(value, {
    mass: bodyHelper18,
    spring: bodyHelper19,
    quiet: bodyHelper21,
    show: bodyHelper22
  })),
  arm: bodyHelper54(value, {
    mass: bodyHelper40,
    spring: bodyHelper41,
    quiet: bodyHelper40,
    show: bodyHelper41
  }),
  ball: bodyHelper14([.27, "r"]),
  rim: {
    over: .42,
    lead: .13
  }
}];
const finishesHelper30 = value => [keyframe(bodyHelper4(value, .16), {
  pel: [-4, 44, 3]
}), keyframe(bodyHelper4(value, .5), {
  pel: [-3, 164, 4]
}), keyframe(bodyHelper4(value, .9), {
  pel: [-6, 268, 4]
}), keyframe(value.K, {
  pel: [-9, 322, 3]
}), keyframe(value.C - .05, {
  pel: [2, 354, 1]
}), keyframe(value.C, {
  pel: [13, 364, 0]
}), keyframe(value.C + .05, {
  pel: [22, 372, 0]
}), keyframe(bodyHelper4(value, .2), {
  sp: [-6, 18, 2],
  look: .3,
  hd: [-10, 24, 0]
}), keyframe(bodyHelper4(value, .55), {
  sp: [-12, 14, 0]
}), keyframe(bodyHelper4(value, 1), {
  sp: [-15, -4, -2],
  look: .9,
  hd: [-6, 10, 0]
}), keyframe(value.K + .02, {
  sp: [-20, -22, -4]
}), keyframe(value.C - .005, {
  sp: [20, 10, 4],
  look: 1,
  hd: [0, 0, 0]
}), keyframe(value.C + .06, {
  sp: [36, 18, 4]
}), keyframe(bodyHelper4(value, .34), {
  R: [134, 13, -5, 40],
  rw: [78, -30, 0],
  rc: [13, 3],
  L: [132, 12, -12, 42],
  lw: [64, -22, 0],
  lc: [13, 3]
}), keyframe(bodyHelper4(value, .72), {
  R: [175, 12, 2, 7],
  rc: [20, 0],
  L: [174, 12, 0, 9],
  lc: [20, 0]
}), keyframe(value.M - .02, {
  R: [178, 13, 2, 9],
  L: [175, 13, 0, 12]
}), ...bodyHelper33(value, [182, 38, 14, 72], [174, 16, 6, 34]), keyframe(value.K + .01, {
  L: [142, 62, 4, 10],
  lw: [50, -10, 0],
  lf: [8, -22]
}), keyframe(value.C - .03, {
  L: [62, 108, 6, 8],
  lc: [10, -6]
}), keyframe(value.C + .06, {
  L: [-20, 84, 0, 18]
})];
const finishesHelper31 = value => [keyframe(bodyHelper4(value, .16), {
  pel: [16, 40, 0]
}), keyframe(bodyHelper4(value, .45), {
  pel: [24, 176, 2]
}), keyframe(bodyHelper4(value, .8), {
  pel: [4, 292, 3]
}), keyframe(value.K, {
  pel: [-10, 336, 4]
}), keyframe(value.C - .05, {
  pel: [2, 356, 1]
}), keyframe(value.C, {
  pel: [13, 364, 0]
}), keyframe(value.C + .05, {
  pel: [22, 370, -2]
}), keyframe(bodyHelper4(value, .2), {
  sp: [34, 18, 0],
  look: .1,
  hd: [18, 10, 0]
}), keyframe(bodyHelper4(value, .5), {
  sp: [42, 12, 0]
}), keyframe(bodyHelper4(value, .88), {
  sp: [-14, -20, -4],
  look: .9,
  hd: [-4, 6, 0]
}), keyframe(value.K + .02, {
  sp: [-26, -38, -8]
}), keyframe(value.C - .005, {
  sp: [20, 8, 2],
  look: 1,
  hd: [0, 0, 0]
}), keyframe(value.C + .06, {
  sp: [36, 16, 2]
}), keyframe(bodyHelper4(value, .18), {
  R: [58, 4, -42, 112],
  rw: [50, 0, 0],
  rc: [2, 12],
  L: [54, 8, -52, 114],
  lw: [40, 0, 0],
  lc: [2, 12]
}), keyframe(bodyHelper4(value, .5), {
  R: [76, 2, -46, 122],
  L: [72, 6, -54, 122]
}), keyframe(bodyHelper4(value, .96), {
  R: [122, 92, 34, 14],
  rw: [40, -36, 0],
  rf: [10, -20],
  rc: [15, -10]
}, "out"), keyframe(value.K, {
  R: [130, 90, 34, 12]
}), keyframe(value.T + .005, {
  R: [164, 34, 12, 18]
}), keyframe(value.C, {
  R: [142, 7, 0, 10],
  rw: [60, 26, 0],
  rc: [10, 6]
}, "hit"), keyframe(bodyHelper4(value, .98), {
  L: [44, 104, 0, 5],
  lw: [30, -10, 0],
  lf: [8, -22],
  lc: [10, -6]
}, "out"), keyframe(value.K, {
  L: [40, 108, 0, 5]
}), keyframe(value.C - .03, {
  L: [10, 90, 0, 14]
}), keyframe(value.C + .06, {
  L: [-34, 60, 0, 26],
  lc: [0, -10]
}), bodyHelper27(bodyHelper4(value, .18), [84, 6, 4, 112], 20), bodyHelper28(bodyHelper4(value, .2), [90, 4, 4, 118], 20), bodyHelper27(bodyHelper4(value, .5), [122, 10, 4, 140], 30, "out"), bodyHelper28(bodyHelper4(value, .5), [118, 6, 4, 138], 30, "out"), bodyHelper27(bodyHelper4(value, .9), [-52, 16, 6, 22], 46, "out"), bodyHelper28(bodyHelper4(value, .88), [84, 22, 8, 8], 34, "out"), bodyHelper27(value.S, [-56, 16, 6, 36]), bodyHelper28(value.S, [78, 22, 8, 6]), ...bodyHelper36(value, [58, 14, 4, 84], [34, 14, 4, 40])];
const finishesHelper32 = value => [keyframe(bodyHelper4(value, .16), {
  pel: [0, -48, -6]
}), keyframe(bodyHelper4(value, .55), {
  pel: [-3, -170, -9]
}), keyframe(bodyHelper4(value, 1), {
  pel: [-6, -286, -8]
}), keyframe(value.K, {
  pel: [-6, -316, -5]
}), keyframe(value.C - .04, {
  pel: [3, -354, 0]
}), keyframe(value.C, {
  pel: [13, -362, 0]
}), keyframe(value.C + .05, {
  pel: [22, -354, -2]
}), keyframe(bodyHelper4(value, .2), {
  sp: [-4, -20, -2],
  look: .3,
  hd: [-4, -26, 0]
}), keyframe(bodyHelper4(value, .6), {
  sp: [-10, -16, -6]
}), keyframe(value.K, {
  sp: [-16, -20, -8],
  look: .9,
  hd: [-4, -12, 0]
}), keyframe(value.C - .005, {
  sp: [18, 8, 4],
  look: 1,
  hd: [0, 0, 0]
}), keyframe(value.C + .06, {
  sp: [34, 18, 6]
}), keyframe(bodyHelper4(value, .46), {
  R: [26, 100, 26, 6],
  rw: [10, -20, 0],
  rf: [12, -20],
  rc: [10, -8],
  L: [12, 96, 0, 6],
  lw: [30, -10, 0],
  lf: [8, -22],
  lc: [8, -8]
}, "out"), keyframe(bodyHelper4(value, .98), {
  R: [40, 110, 28, 4]
}), keyframe(value.K, {
  R: [76, 122, 32, 8],
  rw: [20, -30, 0]
}), keyframe(value.T - .01, {
  R: [152, 62, 18, 16],
  rc: [14, -4]
}), keyframe(value.C, {
  R: [142, 8, 0, 10],
  rw: [60, 26, 0],
  rc: [10, 6]
}, "hit"), keyframe(value.K, {
  L: [-10, 104, 0, 5],
  lc: [8, -10]
}), keyframe(value.C + .01, {
  L: [-34, 70, 0, 16],
  lc: [2, -10]
})];
const finishesHelper33 = value => [{
  g: 0,
  main: finishesHelper30,
  turn: 360,
  legs: bodyHelper54(value, {
    mass: bodyHelper18,
    spring: bodyHelper25,
    quiet: bodyHelper24,
    show: bodyHelper25
  }),
  arm: bodyHelper13,
  ball: bodyHelper14([.76, "r"]),
  rim: {
    over: .36
  }
}, {
  g: 1,
  main: finishesHelper31,
  turn: 360,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: bodyHelper14([.52, "r"]),
  rim: {
    over: .36
  }
}, {
  g: 2,
  main: finishesHelper32,
  turn: -360,
  legs: bodyHelper17(bodyHelper54(value, {
    mass: bodyHelper18,
    spring: bodyHelper19,
    quiet: bodyHelper21,
    show: bodyHelper26
  })),
  arm: bodyHelper13,
  ball: bodyHelper14([.3, "r"]),
  rim: {
    over: .36
  }
}];
const finishesHelper34 = value => [bodyHelper27(bodyHelper4(value, .24), [58, -18, 4, 84], 20), bodyHelper28(bodyHelper4(value, .28), [66, 36, 8, 96], 20), bodyHelper27(bodyHelper4(value, .6), [48, 40, 8, 98], 26, "out"), bodyHelper28(bodyHelper4(value, .64), [46, -18, 4, 88], 26, "out"), bodyHelper27(bodyHelper5(value, .1), [-34, 12, 4, 100], 44), bodyHelper28(bodyHelper5(value, .2), [-10, 14, 4, 104], 42), bodyHelper27(value.S, [-42, 13, 4, 108]), ...bodyHelper36(value)];
const finishesHelper35 = value => [...bodyHelper29(bodyHelper4(value, .22), [6, 24, 16], [16, 30, 14], [6, 12, 12], .5), ...bodyHelper29(bodyHelper4(value, .6), [2, -22, -20], [8, -34, -18], [4, -10, -14]), ...bodyHelper29(bodyHelper4(value, 1.02), [-12, -30, -10], [-22, -46, -10], [0, 0, -4], 1), ...bodyHelper29(value.K, [-17, -33, -6], [-29, -48, -9], [0, 0, 0]), ...bodyHelper30(value), keyframe(bodyHelper4(value, .26), {
  R: [56, -28, -62, 100],
  rw: [-26, 38, 0],
  rf: [30, 0],
  rc: [0, 14]
}), keyframe(bodyHelper4(value, .64), {
  R: [-24, 40, -10, 72],
  rw: [-4, 42, 0],
  rc: [3, -9]
}), keyframe(bodyHelper4(value, 1.02), {
  R: [-104, 58, 2, 46],
  rw: [24, 30, 0],
  rc: [12, -14]
}), ...bodyHelper34(value, [-128, 54, 6, 38])];
const finishesHelper36 = value => [keyframe(bodyHelper4(value, .24), {
  L: [30, 104, 10, 14],
  lw: [20, 0, 0],
  lf: [10, -20],
  lc: [8, -4]
}), keyframe(bodyHelper4(value, .6), {
  L: [76, 34, -30, 60],
  lc: [4, 6]
}), ...bodyHelper35(value, bodyHelper4(value, 1))];
const finishesHelper37 = value => [...bodyHelper29(bodyHelper4(value, .24), [10, 20, -10], [24, 30, 14], [4, 0, 0], .6), ...bodyHelper29(bodyHelper4(value, .58), [10, -10, 10], [22, -14, -4]), ...bodyHelper29(bodyHelper4(value, 1), [-4, -40, 14], [-10, -48, -14], [0, 10, 0], 1), ...bodyHelper29(value.K, [-8, -44, 14], [-17, -52, -15]), ...bodyHelper30(value), keyframe(bodyHelper4(value, .28), {
  R: [64, -38, -20, 16],
  rw: [30, 0, 0],
  rc: [0, 16],
  L: [64, 32, -6, 22],
  lw: [30, 0, 0],
  lc: [-2, 0]
}), keyframe(bodyHelper4(value, .96), {
  R: [62, 90, 22, 6],
  rw: [30, -10, 0],
  rf: [10, -20],
  rc: [8, -6],
  L: [78, -20, -40, 40],
  lc: [6, 16]
}, "out"), keyframe(value.K, {
  R: [88, 104, 28, 8],
  rw: [30, -24, 0],
  rc: [12, -8]
}), keyframe(value.T, {
  R: [152, 50, 14, 14],
  rc: [14, -4]
}), keyframe(value.C, {
  R: [142, 8, 0, 10],
  rw: [60, 26, 0],
  rc: [10, 6]
}, "hit"), keyframe(value.K + .02, {
  L: [96, 20, -30, 34],
  lf: [10, -20]
}), keyframe(value.C - .03, {
  L: [40, 84, 0, 14],
  lc: [6, 0]
}), keyframe(value.C + .06, {
  L: [-24, 80, 0, 20],
  lc: [2, -8]
})];
const finishesHelper38 = value => [...bodyHelper29(bodyHelper4(value, .2), [-4, 14, -8], [-4, 24, -10], [-4, 6, -14], .6), ...bodyHelper29(bodyHelper4(value, .5), [6, -4, 6], [18, -4, 2], [20, 0, 0], .3), ...bodyHelper29(bodyHelper4(value, .98), [-10, -34, 9], [-18, -42, -10], [0, 0, 8], 1), ...bodyHelper29(value.K, [-14, -37, 9], [-26, -47, -12]), ...bodyHelper30(value), keyframe(bodyHelper4(value, .24), {
  R: [112, -16, -34, 82],
  rw: [60, -16, 0],
  rf: [10, -18],
  rc: [8, 12]
}), keyframe(bodyHelper4(value, .5), {
  R: [176, -26, -22, 112],
  rw: [70, 0, 0],
  rc: [14, 6]
}), keyframe(bodyHelper4(value, .76), {
  R: [202, 40, 22, 94],
  rw: [70, -4, 0],
  rc: [14, -9]
}), keyframe(bodyHelper4(value, 1.08), {
  R: [156, 86, 36, 26],
  rw: [50, -34, 0],
  rc: [15, -12]
}, "out"), keyframe(value.K, {
  R: [150, 92, 38, 12]
}), keyframe(value.T + .005, {
  R: [168, 30, 10, 20]
}), keyframe(value.C, {
  R: [142, 7, 0, 10],
  rw: [60, 26, 0],
  rc: [8, 6]
}, "hit")];
const finishesHelper39 = value => [{
  g: 0,
  wind: true,
  main: finishesHelper35,
  legs: finishesHelper34,
  arm: finishesHelper36,
  ball: bodyHelper14([.27, "r"]),
  rim: {
    over: .42,
    lead: .13
  }
}, {
  g: 1,
  main: finishesHelper37,
  legs: bodyHelper54(value, {
    mass: bodyHelper17(finishesHelper34),
    spring: bodyHelper21,
    quiet: bodyHelper17(finishesHelper34),
    show: bodyHelper21
  }),
  arm: bodyHelper13,
  ball: bodyHelper14([.72, "r"]),
  rim: {
    over: .36
  }
}, {
  g: 2,
  main: finishesHelper38,
  legs: bodyHelper17(bodyHelper54(value, {
    mass: bodyHelper18,
    spring: bodyHelper19,
    quiet: bodyHelper19,
    show: bodyHelper22
  })),
  arm: bodyHelper54(value, {
    mass: bodyHelper39,
    spring: bodyHelper37,
    quiet: bodyHelper40,
    show: bodyHelper43
  }),
  ball: bodyHelper14([.27, "r"]),
  rim: {
    over: .38
  }
}];
const finishesHelper40 = value => [keyframe(bodyHelper4(value, .24), {
  pel: [0, -48, 8]
}), keyframe(bodyHelper4(value, .7), {
  pel: [-4, -84, 18]
}), keyframe(value.K, {
  pel: [-4, -90, 20]
}), keyframe(value.C - .02, {
  pel: [-2, -91, -4]
}), keyframe(value.C + .05, {
  pel: [0, -86, -14]
}), keyframe(value.C, {
  hip: [unchangedChannel, unchangedChannel, -4]
}), keyframe(bodyHelper4(value, .28), {
  sp: [0, -14, 0],
  hd: [0, 10, 0]
}), keyframe(bodyHelper4(value, .76), {
  sp: [-8, -8, -20],
  hd: [0, 18, -8]
}), keyframe(value.K + .01, {
  sp: [-10, -6, -26]
}), keyframe(value.C, {
  sp: [2, 4, 20],
  hd: [0, 10, 6]
}), keyframe(value.C + .05, {
  sp: [6, 8, 30]
}), keyframe(bodyHelper4(value, .32), {
  R: [48, 72, 20, 38],
  rw: [-30, -10, 0],
  rc: [6, 0]
}), keyframe(bodyHelper4(value, .78), {
  R: [2, 104, 50, 5],
  rw: [-80, -16, 0],
  rf: [10, -20],
  rc: [12, -4]
}, "out"), keyframe(value.K, {
  R: [0, 112, 50, 3]
}), keyframe(value.T, {
  R: [8, 154, 46, 8]
}), keyframe(value.C, {
  R: [20, 178, 40, 14],
  rw: [-40, 30, 0],
  rc: [14, 0]
}, "hit"), bodyHelper27(bodyHelper4(value, .26), [50, 30, 4, 52], 30), bodyHelper28(bodyHelper4(value, .3), [30, 18, 8, 92], 36), bodyHelper27(bodyHelper4(value, .8), [22, 62, 0, 6], 40, "out"), bodyHelper28(bodyHelper4(value, .86), [-22, 34, 10, 88], 44, "out"), bodyHelper27(value.S, [18, 66, 0, 8]), bodyHelper28(value.S, [-26, 34, 10, 96]), bodyHelper27(value.C + .01, [44, 26, 0, 66], 10), bodyHelper28(value.C + .03, [24, 42, 6, 40], 24)];
const finishesHelper41 = value => [keyframe(bodyHelper2(value, .36), {
  L: [60, 74, -10, 24],
  lw: [40, 0, 0]
}), keyframe(value.K - .02, {
  L: [16, 100, 10, 5],
  lf: [10, -20],
  lc: [8, -4]
}), keyframe(value.C + .01, {
  L: [40, 34, -10, 84],
  lf: [70, 20],
  lc: [2, 0]
})];
const finishesHelper42 = value => [keyframe(bodyHelper4(value, .2), {
  pel: [18, -36, 8]
}), keyframe(bodyHelper4(value, .5), {
  pel: [16, -78, 14]
}), keyframe(bodyHelper4(value, 1), {
  pel: [-4, -90, 16]
}), keyframe(value.K, {
  pel: [-6, -91, 15]
}), keyframe(value.C - .02, {
  pel: [-4, -90, -2]
}), keyframe(value.C + .05, {
  pel: [-2, -84, -12]
}), keyframe(value.C, {
  hip: [unchangedChannel, unchangedChannel, -4]
}), keyframe(bodyHelper4(value, .24), {
  sp: [34, -12, 0],
  hd: [0, 16, 0]
}), keyframe(bodyHelper4(value, .55), {
  sp: [30, -20, -18],
  hd: [-6, 20, -8]
}), keyframe(bodyHelper4(value, 1.05), {
  sp: [-8, -6, -20],
  hd: [0, 16, -6]
}), keyframe(value.C - .005, {
  sp: [0, 2, 14],
  hd: [0, 10, 6]
}), keyframe(value.C + .05, {
  sp: [4, 8, 26]
}), keyframe(bodyHelper4(value, .46), {
  R: [24, 56, 14, 12],
  rw: [-36, 0, 0],
  rf: [20, -6],
  rc: [-4, 0]
}), keyframe(bodyHelper4(value, .98), {
  R: [0, 108, 46, 4],
  rw: [-80, -10, 0],
  rc: [10, -2]
}), keyframe(value.K, {
  R: [0, 118, 48, 3],
  rc: [12, -2]
}), keyframe(value.T, {
  R: [6, 154, 46, 7],
  rc: [14, -2]
}), keyframe(value.C, {
  R: [16, 178, 40, 13],
  rw: [-40, 30, 0],
  rf: [10, -20],
  rc: [16, 0]
}, "hit")];
const finishesHelper43 = value => [keyframe(bodyHelper4(value, .22), {
  pel: [2, 40, -20]
}), keyframe(bodyHelper4(value, .75), {
  pel: [0, 82, -64]
}), keyframe(value.K, {
  pel: [0, 90, -66]
}), keyframe(value.C, {
  pel: [2, 94, -24]
}), keyframe(value.C + .12, {
  pel: [2, 88, -2]
}), keyframe(bodyHelper4(value, .8), {
  hip: [unchangedChannel, unchangedChannel, -16]
}), keyframe(value.C, {
  hip: [unchangedChannel, unchangedChannel, -20]
}), keyframe(bodyHelper4(value, .26), {
  sp: [-4, 10, -8],
  hd: [0, -14, 6]
}), keyframe(bodyHelper4(value, .8), {
  sp: [-10, 6, -12],
  hd: [-4, -26, 14]
}), keyframe(value.K, {
  sp: [-12, 5, -14]
}), keyframe(value.C, {
  sp: [2, -6, 10],
  hd: [0, -20, 4]
}), keyframe(value.C + .05, {
  sp: [6, -8, 16]
}), keyframe(bodyHelper4(value, .3), {
  R: [92, 76, 18, 40],
  rw: [24, -20, 0],
  rc: [9, 0]
}), keyframe(bodyHelper4(value, .8), {
  R: [40, 160, 34, 5],
  rw: [0, -30, 0],
  rf: [8, -22],
  rc: [18, -2]
}, "out"), keyframe(value.K, {
  R: [30, 184, 30, 3],
  rc: [20, 0]
}), keyframe(value.C, {
  R: [30, 138, 24, 10],
  rw: [10, 30, 0],
  rc: [12, 4]
}, "hit"), keyframe(bodyHelper4(value, .24), {
  L: [44, 60, -10, 40],
  lw: [20, -10, 0]
}), keyframe(bodyHelper4(value, .8), {
  L: [-10, 24, 0, 6],
  lf: [12, -18],
  lc: [0, -6]
}), keyframe(value.K, {
  L: [-14, 26, 0, 6]
}), keyframe(value.C, {
  L: [10, 74, 0, 20],
  lc: [4, -4]
}), keyframe(value.C + .08, {
  L: [16, 92, 0, 14]
}), bodyHelper27(bodyHelper4(value, .22), [40, 12, 4, 40], 40), bodyHelper28(bodyHelper4(value, .2), [-14, 6, 4, 12], 46), bodyHelper27(bodyHelper4(value, .76), [2, 30, 6, 8], 46, "out"), bodyHelper28(bodyHelper4(value, .8), [-10, 4, 4, 4], 48, "out"), bodyHelper27(value.S, [6, 32, 6, 14]), bodyHelper28(value.S, [-6, 5, 4, 8]), bodyHelper27(value.C + .02, [48, 6, 4, 64], 20), bodyHelper28(value.C + .04, [40, 18, 4, 48], 24)];
const finishesHelper44 = value => [{
  g: 0,
  main: finishesHelper40,
  turn: -90,
  legs: bodyHelper13,
  arm: finishesHelper41,
  ball: bodyHelper14([.3, "r"]),
  rim: {
    over: .36,
    lead: .16
  }
}, {
  g: 1,
  main: finishesHelper42,
  turn: -90,
  legs: bodyHelper54(value, {
    mass: bodyHelper23,
    spring: bodyHelper20,
    quiet: bodyHelper25,
    show: bodyHelper25
  }),
  arm: finishesHelper41,
  ball: bodyHelper14([.27, "r"]),
  rim: {
    over: .36,
    lead: .16
  }
}, {
  g: 2,
  main: finishesHelper43,
  turn: 90,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: bodyHelper14([.3, "r"]),
  rim: {
    over: .32,
    lead: .22
  }
}];
const finishesHelper45 = (first, second) => first < 0 ? .4 : .1 + 2 * motionSmoothstep(.3, .1, Math.abs((first - second + 1.5) % 1 - .5));
const finishesTable5 = [value => finishesHelper45(value.foot, .85), (first, second) => (first.foot < 0 ? 3 : .3 + 2 * motionSmoothstep(6.5, 2.5, first.speed)) * (bodyHelper53(second) === "mass" ? 1.7 : 1), value => finishesHelper45(value.foot, .35)];
const finishesHelper46 = (first, second) => second.turn === 90 ? `${first}:left` : first;
const finishesHelper47 = record => record.tier === undefined ? tuningAir.oopLift : record.id === "glass" ? dunks.find(record2 => record2.id === "glass").liftoff : dunks[0].liftoff;
const finishesHelper48 = value => (value.tier ?? 9) >= 3;
function finishesHelper49(record, y, z, w) {
  const value = finishesHelper47(record);
  const value2 = finishesHelper48(record);
  const value3 = value2 ? .02 : 0;
  const value4 = record.contact - Math.min((record.contact - value) * tuningAir.diveMost, Math.sqrt(2 * record.rise / (gravityMetersPerSecondSquared * tuningAir.dive)));
  const options2 = {
    L: value,
    A: .24,
    M: Math.max(value4, .32),
    K: Math.max(record.contact - .22 + value3, .37),
    S: record.contact - .155 + value3 * .5,
    T: record.contact - .09,
    C: record.contact,
    O: record.contact + record.hang,
    F: record.dur - .07,
    D: record.dur
  };
  const apply = value14 => options2.C + value14 * record.hang;
  const value5 = y.turn ?? 0;
  const value6 = 360 * Math.round((value5 + 80) / 360);
  const pitch = y.flip ?? 0;
  const matches = record.hands === 2;
  const apply2 = items2 => items2.map(item3 => {
    if (!item3.pose.pel) {
      return item3;
    }
    const [pel, pel2, pel3] = item3.pose.pel;
    const value14 = motionSmoothstep(apply(.7), options2.F - .08, item3.t);
    return {
      ...item3,
      pose: {
        ...item3.pose,
        pel: [pel + pitch, value5 ? value14 < 1 ? pel2 + value5 + (value6 - value5) * value14 : value6 : pel2, pel3]
      }
    };
  });
  const apply3 = items2 => y.wind ? items2.map(item3 => {
    if (!item3.pose.R) {
      return item3;
    }
    const [value14, value15, value16, value17] = item3.pose.R;
    return {
      ...item3,
      pose: {
        ...item3.pose,
        R: [...finishesHelper24(value14, value15, item3.t > options2.O), value16, value17]
      }
    };
  }) : items2;
  const apply4 = value14 => value14 && [apply(value14[0]), apply(value14[1])];
  const [value7, value8] = y.hang.grip ?? [matches ? [0, 1] : null, [0, 1]];
  const value9 = value7?.[1] === 1 && value8?.[1] === 1;
  const apply5 = (first, second) => keyframe(apply(first), {
    ...(value8 && first <= value8[1] ? {
      R: [154, 10, 0, second]
    } : {}),
    ...(matches && value7 && first <= value7[1] ? {
      L: [154, 10, 0, second]
    } : {})
  });
  const value10 = value2 ? record.contact > 1.15 ? [.125, .75] : [.14, .5] : [1, 0];
  const options3 = {
    lead: .17,
    over: .3,
    ...y.rim
  };
  const rim = {
    contact: options2.C,
    off: options2.O,
    free: motionClamp(options2.F - options2.O - .05, .12, .34),
    hands: record.hands,
    swing: y.hang.swing * (value2 ? 1.25 : 1),
    ...options3,
    lead: options3.lead > .17 ? options3.lead : Math.min(options3.lead, value10[0]),
    over: Math.max(options3.over, value10[1]),
    ...(y.hang.pull ? {
      pull: y.hang.pull.map(([item3, item4]) => [apply(item3), item4])
    } : {}),
    ...(y.hang.grip ? {
      grip: [apply4(value7), apply4(value8)]
    } : {})
  };
  const values = y.land?.tail?.(options2) ?? [];
  const values2 = (y.ball ?? (() => matches ? [heldBallKey(0, "r2"), heldBallKey(options2.D, "r2")] : [heldBallKey(0, "r2"), heldBallKey(value2 ? .36 : .26, "r"), heldBallKey(options2.D, "r")]))(options2);
  const value11 = value2 && y.g !== 1 && !y.start && values2[0].by === "r2" ? [heldBallKey(0, "r"), ...(values2[1]?.by === "r" && values2[1].t < .3 ? [] : [heldBallKey(.13, "r2")]), ...values2.slice(1)] : values2;
  const options4 = {
    ...options2,
    A: motionClamp((value11.find(item3 => item3.by === "r")?.t ?? 0) - .02, options2.A, options2.S - .16)
  };
  const value12 = y.hang.body(options2);
  const lookup = new Map();
  for (const item of value12) {
    for (const item2 of Object.keys(item.pose)) {
      if (item2 !== "pel") {
        lookup.set(item2, Math.min(item.t, lookup.get(item2) ?? 1 / 0));
      }
    }
  }
  const apply6 = items2 => items2.map(item3 => item3.t < options2.C + .03 ? item3 : {
    ...item3,
    pose: Object.fromEntries(Object.entries(item3.pose).filter(([item4]) => item3.t < (lookup.get(item4) ?? 1 / 0) - .06))
  });
  const items = y.down(options2, value9 ? 2 : 1);
  const value13 = value8 && value8[1] < 1 ? items.find(item3 => item3.pose.R) : null;
  const land = y.land;
  const entry = styleHelper42(finishesHelper46(record.id, y), record.dur + (land ? Math.max(0, (values[values.length - 1]?.t ?? 0) - record.dur) : 0), () => [...(y.start ? y.start.keys(options2) : value2 ? bodyTable2[y.g] : bodyTable1[y.g][Math.floor(z / 3) % 2]), keyframe(options2.K, {
    hip: [unchangedChannel, unchangedChannel, -5]
  }), keyframe(options2.C, {
    hip: [unchangedChannel, unchangedChannel, -11]
  }), keyframe(apply(.4), {
    hip: [unchangedChannel, unchangedChannel, 0]
  }), ...apply6(y.main(options2)), ...apply6(y.legs(options2)), ...(matches ? [] : (y.hang.free ?? y.arm)?.(options4) ?? []), ...apply2(value12), ...(matches && value9 ? [] : y.hang.arm(options2)), ...apply3([apply5(.36, 16), apply5(1, 12)]), ...apply3(apply2(items.filter(item3 => item3 !== value13)).map(item3 => land?.hands ? {
    ...item3,
    pose: {
      pel: item3.pose.pel,
      sp: item3.pose.sp,
      hd: item3.pose.hd,
      look: item3.pose.look
    }
  } : item3)), ...apply3(land?.hands?.(options2) ?? []), ...(land ? [...land.legs(options2), ...apply2([keyframe(options2.F, land.at), keyframe(options2.D, land.floor)]), ...apply3(apply2(values))] : [keyframe(options2.O + (options2.F - options2.O) * .5, {
    ll: [40, 10, 6, 52],
    rl: [30, 11, 6, 46],
    la: [10, 0],
    ra: [14, 0]
  }), ...apply2([keyframe(options2.F, {
    hip: [0, -5, 0],
    pel: [8, 0, 0],
    sp: [10, 0, 0],
    hd: [0, 0, 0]
  })])])]);
  return {
    ...finishesHelper25(entry.name, entry, {
      L: value,
      A: options2.A,
      C: options2.C,
      O: options2.O,
      F: options2.F,
      D: options2.D,
      rise: finishesHelper22(w, y.g, z, value2),
      drop: y.drop,
      ...(land ? {
        on: land.on,
        back: land.back
      } : {}),
      yaw: value5 ? value6 : 0,
      pitch,
      deep: (value2 ? .62 : .15) * (1 - .6 * motionSmoothstep(1.95, 2.15, w.def.body.height)),
      legs: y.real?.[0] ?? (record.tier === 1 ? .7 : 0),
      trunk: y.real?.[1] ?? (record.tier === 1 ? .3 : 0),
      sink: (.55 + .45 * w.style.heavy) * (value2 ? 1.15 : .85)
    }),
    track: compileBallPath(value11),
    rim,
    planted: true,
    sets: value5 % 360 ? 18 : 9,
    leaves: value,
    vary: {
      pose: .7,
      time: value5 || pitch || y.reach ? .3 : .7
    },
    rise: land ? land.rise : 8,
    ...(land ? {
      drawn: options2.F + .1
    } : {}),
    suits: finishesTable5[y.g],
    live: .4,
    ...(y.reach ? {
      reach: y.reach
    } : {}),
    beats: [value, options2.F],
    face: y.face?.(options2) ?? [[0, "grit"], [options2.C - .08, "shout"], [options2.O, "grin"]]
  };
}
const finishesSettings11 = {
  slam: bodyHelper112,
  hammer: bodyHelper117,
  tomahawk: bodyHelper121,
  reverse: bodyHelper125,
  pump: bodyHelper129,
  windmill: finishesHelper29,
  turn: finishesHelper33,
  cradle: finishesHelper39,
  sidedoor: finishesHelper44,
  underpass: bodyHelper137,
  glass: bodyHelper144,
  cyclone: bodyHelper148,
  scorpion: bodyHelper152,
  comet: bodyHelper161,
  breaker: bodyHelper166,
  stairwell: bodyHelper171,
  eclipse: bodyHelper177,
  meteor: bodyHelper182
};
const finishesSettings12 = {
  oop_one: bodyHelper194,
  oop_two: finishesHelper2,
  oop_rev: finishesHelper7,
  oop_mill: finishesHelper12
};
const finishesHelper50 = value => {
  const value2 = bodyHelper53(value);
  const value3 = bodyHelper56(value, "hang", bodySettings23[value2]);
  const value4 = bodyHelper56(value, "side", bodySettings24[value2]);
  const value5 = bodyHelper56(value, "back", bodySettings25[value2]);
  const callback = bodyHelper56(value, "down", bodySettings26[value2]);
  const callback2 = bodyHelper56(value, "land", finishesSettings10[value2]);
  const callback3 = bodyHelper56(value, "great", bodySettings22[value2]);
  const rounded = Math.floor(value.quirk("odd") * 3);
  return (x, y, z) => {
    const hands = y.hands;
    const value6 = y.tier ?? 0;
    const land = x.land ?? (value6 === 5 || value6 === 4 && z % 3 === rounded ? callback3(value8 => !(x.wind && value8.shoots)) : undefined);
    const value7 = x.turn ?? 0;
    return {
      hang: (value7 === -90 ? value4 : Math.abs(value7) % 360 > 90 ? value5 : value3)(value8 => (!value8.hands || value8.hands === hands) && !(value8.free && x.arm === bodyHelper13)),
      down: callback(),
      drop: land ? null : callback2(),
      ...x,
      ...(land ? {
        land
      } : {})
    };
  };
};
const finishesHelper51 = (x, items, callback) => {
  const callback2 = finishesHelper50(x);
  return items.map(item => callback(item).map((item2, index) => finishesHelper49(item, callback2(item2, item, index), index, x)));
};
const finishesHelper52 = (first, second) => {
  const lookup = new Map();
  for (const item of second) {
    const value = ((item.turn ?? 0) % 360 + 360) % 360;
    lookup.set(value, [...(lookup.get(value) ?? []), finishesHelper46(first, item)]);
  }
  return [...lookup];
};
const finishesHelper53 = value => finishesHelper51(value, dunks, record => finishesSettings11[record.id](value));
const finishesHelper54 = value => finishesHelper51(value, alleyOops.map(item => ({
  ...item,
  tier: undefined
})), record => finishesSettings12[record.id](value, record.catchAt));
const finishesHelper55 = value => {
  const callback = bodyHelper157(value);
  return dunks.map(record => callback(record, finishesHelper52(record.id, finishesSettings11[record.id](value))));
};
const finishesHelper56 = value => {
  const callback = bodyHelper157(value);
  return alleyOops.map(record => callback(record, finishesHelper52(record.id, finishesSettings12[record.id](value, record.catchAt))));
};
const finishesResult1 = Object.fromEntries(emotes.map(record => [record.id, record.dur]));
const finishesLimit2 = 9;
const finishesSettings13 = {
  hip: [2.6, -2, 0],
  pel: [2, -6, -4],
  sp: [0, 8, 5],
  hd: [-4, 0, 0],
  look: 1,
  L: [-4, 18, 10, 36],
  R: [6, 20, 8, 34],
  lw: [30, 6, 0],
  rw: [30, 6, 0],
  lf: [34, 6],
  rf: [34, 6],
  lc: [0, 0],
  rc: [0, 0]
};
const finishesHelper57 = (value, value2, values, steps, value3 = {}) => {
  const {
    likes: value32 = "",
    ...value33
  } = value3;
  const value4 = value32.split(" ");
  const dur = finishesResult1[value];
  const value5 = values[values.length - 1].t;
  return {
    clip: {
      ...createSparsePoseClip(value2, value5, values, {
        base: finishesSettings13
      }),
      dur
    },
    steps,
    planted: true,
    tail: Math.max(0, value5 - dur),
    face: "smug",
    vary: {
      pose: .8,
      feet: .6
    },
    rise: 7,
    suits: (first, second) => value4.includes(second.def.id) ? 2 : 1,
    ...value33
  };
};
const finishesTable6 = [createScriptedStep("L", 0, .2, 7.5, 4, 14, 4), createScriptedStep("R", .12, .34, -7.5, -3, -20, 4)];
const finishesTable7 = [createScriptedStep("L", 0, .2, 17, 1, 28, 5), createScriptedStep("R", .06, .26, -17, -1, -28, 5)];
const finishesHelper58 = value => [createScriptedStep("L", value, value + .2, 8, 3, 16, 4), createScriptedStep("R", value + .14, value + .36, -8, -3, -20, 4)];
const finishesSettings14 = {
  on: "head",
  at: [[-1.2, .2, 11.6]],
  n: [-.35, -.2, .9],
  f: [.12, .98, .1],
  e: [-.75, -.75, .2]
};
const finishesSettings15 = {
  on: "head",
  at: [[-1.6, 2.4, 12]],
  n: [-.45, -.3, .85],
  f: [.3, .9, -.1],
  e: [-.85, -.55, .2]
};
const finishesSettings16 = {
  on: "head",
  at: [[-9, 4.6, 7]],
  n: [-1, .1, .35],
  f: [.15, .85, -.45],
  e: [-.8, -.6, .25]
};
const finishesSettings17 = {
  on: "head",
  at: [[-3.6, 4.6, 13]],
  n: [-.3, .2, .9],
  f: [.75, .6, -.3],
  e: [-.9, -.4, .2]
};
const finishesSettings18 = {
  on: "chest",
  at: [[-8.5, 1.5, 12]],
  n: [-.3, .1, 1],
  f: [-1, .15, -.3]
};
const finishesSettings19 = {
  on: "chest",
  at: [[8.5, 5, 14]],
  n: [.3, .2, 1],
  f: [1, .2, -.35]
};
const finishesResult2 = finishesHelper57("switch", "switch", [keyframe(0, {
  hd: [0, -6, 0]
}), keyframe(.15, {
  hip: [1, -4, 0],
  sp: [6, -4, 0],
  R: [34, 30, 0, 92],
  rf: [20, -6]
}), keyframe(.38, {
  hip: [3.4, -.6, 0],
  pel: [0, 6, -5],
  sp: [-5, 16, 7],
  hd: [-10, -20, 6],
  look: .4,
  R: [134, 44, 12, 44],
  rw: [70, -20, 0],
  rf: [10, -14],
  rc: [12, 0]
}, "out"), keyframe(.56, {
  sp: [-5, 14, 6],
  R: [140, 36, 12, 34],
  rw: [70, 6, 0],
  rf: [54, 26]
}), keyframe(.7, {
  hip: [3.6, 0, 0],
  sp: [-7, 17, 8],
  hd: [-12, -8, 6],
  look: .8,
  R: [146, 38, 12, 30],
  rc: [14, 0]
}), keyframe(.86, {
  hip: [2, -9, 1.6],
  pel: [13, -2, -2],
  sp: [14, 2, 1],
  hd: [8, 0, 0],
  R: [78, 34, 0, 24],
  rw: [84, 50, 0],
  rf: [36, 4],
  rc: [-2, 6]
}, "hit"), keyframe(1, {
  hip: [2, -6.4, 1],
  pel: [9, -2, -2],
  sp: [9, 3, 2],
  R: [66, 36, 0, 40],
  rw: [70, 20, 0]
}), keyframe(1.26, {
  hip: [5, -1.6, 0],
  pel: [0, -10, -7],
  sp: [-7, 12, 9],
  hd: [-14, 12, 8],
  R: [16, 44, 14, 22],
  rw: [-50, -10, 0],
  rf: [6, -18],
  rc: [2, -4]
}, "out"), keyframe(1.76, {
  hd: [-13, 20, 10],
  sp: [-6, 15, 10]
}), keyframe(2.3, {
  hip: [4, -2.6, 0],
  sp: [-5, 13, 9],
  hd: [-9, 2, 7],
  R: [12, 38, 12, 30]
})], [...finishesTable6, createScriptedStep("L", .96, 1.2, 11, 2, 26, 4)], {
  likes: "filament",
  beats: [.86],
  face: [[0, "smug"], [.7, "grit"], [1, "smug"]],
  touch: [touchWindow(0, .3, finishesLimit2, highHipTargets[0], .22)]
});
const finishesResult3 = finishesHelper57("switch", "switch:lamps", [keyframe(0, {}), keyframe(.13, {
  hip: [0, -5, 0],
  pel: [6, 0, 0],
  sp: [9, 0, 0],
  hd: [4, 0, 0],
  ...pairedArms([34, 20, -30, 104], [20, 0, 0], [60, 20])
}), keyframe(.32, {
  hip: [-5, -1, 0],
  pel: [0, -14, 7],
  sp: [-5, -14, -9],
  hd: [-16, -30, -6],
  look: .2,
  R: [124, 66, 24, 8],
  rw: [40, -10, 0],
  rf: [58, 30],
  rc: [12, 0],
  L: [20, 30, -20, 76]
}, "hit"), keyframe(.43, {
  R: [110, 62, 20, 44],
  rw: [40, 40, 0],
  rf: [14, -16]
}), keyframe(.52, {
  hip: [-3, -3, 0],
  sp: [2, -6, -4]
}), keyframe(.7, {
  hip: [5, -1, 0],
  pel: [0, 14, -7],
  sp: [-5, 14, 9],
  hd: [-16, 30, 6],
  L: [124, 66, 24, 8],
  lw: [40, -10, 0],
  lf: [58, 30],
  lc: [12, 0],
  R: [40, 40, 0, 76],
  rc: [0, 0]
}, "hit"), keyframe(.81, {
  L: [110, 62, 20, 44],
  lw: [40, 40, 0],
  lf: [14, -16]
}), keyframe(1, {
  hip: [0, .8, 1],
  pel: [-3, 0, 0],
  sp: [-12, 0, 0],
  hd: [-18, 0, 0],
  look: .8,
  ...pairedArms([150, 26, 0, 34], [70, -10, 0], [8, -18], [14, 0])
}, "out"), keyframe(1.19, {
  hip: [0, -13, 0],
  pel: [16, 0, 0],
  sp: [17, 0, 0],
  hd: [0, 0, 0],
  ...pairedArms([34, 54, 0, 5], [80, 24, 0], [8, -16], [-4, 6])
}, "hit"), keyframe(1.34, {
  hip: [0, -11.4, 0],
  sp: [14, 0, 0],
  ...pairedArms([30, 58, 0, 8], [80, 6, 0], [8, -16], [-2, 4])
}), keyframe(1.52, {
  hd: [-4, -26, 0]
}), keyframe(1.78, {
  hip: [0, -10, 0],
  hd: [-4, 22, 0],
  sp: [10, 0, 0]
}), keyframe(2.24, {
  hip: [1.4, -8.6, 0],
  hd: [-6, -8, 3],
  sp: [8, 2, 0]
})], finishesTable7, {
  likes: "tilt",
  beats: [.32, .7, 1.19],
  face: [[0, "smug"], [1.05, "grit"], [1.4, "grin"]]
});
const finishesResult4 = finishesHelper57("dimmer", "dimmer", [keyframe(0, {}), keyframe(.24, {
  hip: [0, -.6, 0],
  pel: [-2, 0, 0],
  sp: [-7, -10, 0],
  hd: [-8, 0, 0],
  R: [98, 28, -6, 26],
  rw: [94, 38, 0],
  rf: [2, -18],
  rc: [12, 2]
}, "out"), keyframe(.38, {
  R: [100, 30, -6, 24]
}), keyframe(.86, {
  hip: [0, -11, -2],
  pel: [14, 4, 0],
  sp: [4, 2, 0],
  hd: [-8, -10, 0],
  R: [80, 22, -8, 38],
  rw: [90, 12, 0]
}), keyframe(1.22, {
  hip: [0, -21, -4],
  pel: [26, 0, 0],
  sp: [15, 6, 0],
  hd: [-14, 8, 0],
  R: [56, 18, -8, 54],
  rw: [90, -10, 0],
  rc: [0, 4]
}, "out"), keyframe(1.44, {
  hip: [0, -20, -4],
  hd: [-12, 0, 0],
  R: [56, 20, -30, 126],
  rw: [20, 0, 0],
  rf: [60, 34]
}), keyframe(1.66, {
  hd: [-10, -16, 0]
}), keyframe(1.88, {
  hd: [-10, 14, 0],
  hip: [0, -19, -4]
}), keyframe(2.3, {
  hd: [-12, 2, 0],
  hip: [0, -18, -4],
  sp: [13, 4, 0]
})], [createScriptedStep("L", 0, .2, 12, 3, 20, 4), createScriptedStep("R", .1, .32, -12, -2, -22, 4)], {
  likes: "whistle ohm",
  face: [[0, "neutral"], [1.3, "smug"]],
  touch: [touchWindow(0, .3, 1.3, highHipTargets[0], .22), touchWindow(0, 1.4, finishesLimit2, kneeTargets[0], .24), touchWindow(1, 1.44, finishesLimit2, finishesSettings14, .2)]
});
const finishesResult5 = finishesHelper57("dimmer", "dimmer:candle", [keyframe(0, {}), keyframe(.3, {
  hip: [2.4, -2, 0],
  pel: [2, -8, -4],
  sp: [4, 4, 4],
  hd: [8, -4, 8],
  look: .3,
  R: [54, 8, -8, 92],
  rw: [10, -6, 0],
  rf: [62, 34],
  rc: [6, 4],
  L: [-26, 20, -20, 60]
}, "out"), keyframe(.44, {
  hd: [7, -2, 7]
}), keyframe(.72, {
  hip: [1.6, -.6, -2.6],
  pel: [-4, -8, -4],
  sp: [-13, 2, 4],
  hd: [-10, -2, 6],
  R: [48, 10, -8, 98],
  rc: [10, -4],
  lc: [8, -4]
}, "out"), keyframe(.88, {
  hip: [2, -5, 4],
  pel: [10, -6, -2],
  sp: [17, 6, 2],
  hd: [6, 0, 2],
  rc: [0, 8],
  lc: [0, 6]
}, "hit"), keyframe(1.02, {
  sp: [15, 6, 2],
  rf: [74, 12],
  rw: [10, 44, 0]
}), keyframe(1.36, {
  hip: [3.4, -1.6, -1],
  pel: [-1, -10, -5],
  sp: [-7, 2, 7],
  hd: [-28, -16, 8],
  look: .1,
  R: [44, 22, 2, 86],
  rw: [-50, -14, 0],
  rf: [10, -16],
  rc: [2, 0],
  lc: [0, 0]
}, "out"), keyframe(1.8, {
  hd: [-33, 8, 6],
  sp: [-9, 6, 7],
  R: [50, 26, 4, 80]
}), keyframe(2.3, {
  hd: [-28, 18, 9],
  sp: [-7, 8, 8],
  R: [46, 32, 4, 76],
  hip: [4, -2.4, -1]
})], [...finishesTable6, createScriptedStep("R", .62, .86, -7, -8, -26, 4)], {
  likes: "steam midnight",
  beats: [.88],
  face: [[0, "focus"], [.6, "neutral"], [1.2, "smug"]],
  touch: [touchWindow(0, .26, finishesLimit2, foldedHandTargets[0], .24)]
});
const finishesResult6 = (() => {
  const apply = value => ({
    on: "head",
    at: [[value * 5.6, 9.5, .5]],
    n: [value, .35, 0],
    f: [-value * .3, 1, -.1]
  });
  return finishesHelper57("crown", "crown", [keyframe(0, {}), keyframe(.13, {
    hip: [0, -6, 0],
    pel: [8, 0, 0],
    sp: [8, 0, 0],
    hd: [6, 0, 0],
    ...pairedArms([20, 40, 10, 40], [0, 0, 0], [20, -10])
  }), keyframe(.36, {
    hip: [0, .4, 1],
    pel: [-3, 0, 0],
    sp: [-9, 0, 0],
    hd: [-20, 0, 0],
    look: .3,
    ...pairedArms([22, 142, 84, 40], [10, 6, 0], [44, 10], [15, 0])
  }, "out"), keyframe(.48, {
    hip: [0, .8, 1],
    ...pairedArms([22, 146, 84, 36], [10, 6, 0], [44, 10], [16, 0])
  }), keyframe(.74, {
    hip: [0, -5, 0],
    pel: [2, 0, 0],
    sp: [3, 0, 0],
    hd: [8, 0, 0],
    ...pairedArms([24, 106, 80, 118], [0, 0, 0], [36, 0], [8, 0])
  }, "out"), keyframe(.92, {
    hip: [3, -4, 0],
    pel: [1, 0, 6],
    sp: [1, 0, 8],
    hd: [2, 0, 16]
  }), keyframe(1.12, {
    hip: [-3, -4, 0],
    pel: [1, 0, -6],
    sp: [1, 0, -8],
    hd: [2, 0, -16]
  }), keyframe(1.24, {
    hip: [0, -4.6, 0],
    pel: [3, 0, 0],
    sp: [2, 0, 0],
    hd: [2, 0, 0],
    ...pairedArms([30, 100, 78, 96], [-20, 0, 0], [20, -10], [4, 0])
  }), keyframe(1.46, {
    hip: [1, -.4, 2],
    pel: [-4, 0, 0],
    sp: [-12, 0, 0],
    hd: [-16, 0, 0],
    ...pairedArms([14, 78, 60, 24], [-70, -12, 0], [8, -22], [-4, -8])
  }, "out"), keyframe(1.76, {
    hd: [-19, 14, 0],
    sp: [-12, 8, 2],
    ...pairedArms([12, 72, 60, 20], [-76, -14, 0], [8, -22], [-4, -8])
  }), keyframe(2, {
    hd: [-18, -12, 0],
    sp: [-10, -4, 0]
  }), keyframe(2.4, {
    hd: [-17, 4, 0],
    sp: [-9, 0, 0],
    ...pairedArms([12, 60, 54, 24], [-70, -14, 0], [10, -20], [-3, -6])
  })], finishesTable6, {
    beats: [.74],
    face: [[0, "smug"], [1.2, "grin"]],
    touch: [touchWindow(0, .74, 1.18, apply(1), .3), touchWindow(1, .74, 1.18, apply(-1), .3)]
  });
})();
const finishesResult7 = finishesHelper57("crown", "crown:found", [keyframe(0, {
  hd: [8, -14, 0]
}), keyframe(.34, {
  hip: [-5, -23, -3],
  pel: [34, -12, 8],
  sp: [30, -14, -6],
  hd: [6, -10, 0],
  look: 0,
  R: [34, 18, 0, 8],
  rw: [30, 0, 0],
  rf: [20, -14],
  L: [40, 20, 0, 40]
}, "out"), keyframe(.44, {
  rf: [60, 20]
}), keyframe(.76, {
  hip: [2, -3, 0],
  pel: [4, 4, -4],
  sp: [6, 2, 4],
  hd: [18, -8, 6],
  R: [66, 14, -16, 78],
  rw: [-40, 6, 0]
}, "out"), keyframe(.86, {
  L: [70, -4, -44, 88],
  lw: [60, 0, 0],
  lf: [8, -10]
}), keyframe(.98, {
  L: [70, 34, -10, 54],
  lw: [60, -30, 0],
  hd: [16, 0, 4]
}, "whip"), keyframe(1.26, {
  hip: [1, -1, 1],
  pel: [-2, 0, -2],
  sp: [-7, 0, 2],
  hd: [-4, 0, 0],
  look: .8,
  R: [40, 118, 84, 100],
  rw: [10, 0, 0],
  rf: [40, 8],
  rc: [12, 0],
  L: [-6, 24, -10, 60]
}, "out"), keyframe(1.4, {
  hip: [1, -4, 0],
  hd: [6, 0, -2],
  sp: [2, 0, 0]
}), keyframe(1.56, {
  hip: [3, -3, 0],
  pel: [1, -6, -5],
  sp: [-2, 6, 6],
  hd: [0, 0, -15]
}, "out"), keyframe(1.8, {
  R: [30, 78, 60, 40],
  rw: [-60, -10, 0],
  rf: [8, -20],
  rc: [0, -4],
  hd: [-16, 6, -8],
  sp: [-9, 10, 6],
  hip: [4, -1, 1]
}, "out"), keyframe(2.12, {
  hd: [-17, 16, -8]
}), keyframe(2.42, {
  hd: [-15, 2, -6],
  R: [28, 68, 54, 46],
  sp: [-7, 8, 6]
})], [createScriptedStep("R", .02, .26, -13, 6, -26, 5), createScriptedStep("L", .12, .34, 9, -2, 12, 3), createScriptedStep("R", .6, .84, -8, -3, -20, 5)], {
  face: [[0, "neutral"], [.9, "focus"], [1.3, "smug"]],
  touch: [touchWindow(0, .3, .62, kneeTargets[0], .22), touchWindow(1, 1.24, 1.58, {
    on: "head",
    at: [[-5.6, 9.5, .5]],
    n: [-1, .35, 0],
    f: [.3, 1, -.1]
  }, .18), touchWindow(0, 1.2, finishesLimit2, highHipTargets[0], .22)]
});
const finishesResult8 = (() => {
  const apply = value => ({
    hip: [value, -9, -2],
    pel: [17, -26, -6],
    sp: [15, -30, -7],
    hd: [-4, 0, 0],
    L: [62, 2, -34, 30],
    R: [44, 40, -10, 100],
    lw: [40, 0, 0],
    rw: [-20, 0, 0],
    lf: [74, 20],
    rf: [74, 20]
  });
  const apply2 = value => ({
    hip: [value, -11, 1],
    pel: [19, 26, 8],
    sp: [15, 32, 9],
    hd: [-6, 0, 0],
    L: [72, 30, 0, 22],
    R: [78, -12, -40, 76]
  });
  const apply3 = value => ({
    on: "chest",
    at: [[value * 1.6, value > 0 ? 0 : 3.4, 19]],
    n: [value * .2, .95, .2],
    f: [-value * .85, -.2, .5],
    e: [value, .1, 0]
  });
  return finishesHelper57("sweep", "sweep", [keyframe(0, {
    ...apply(-5),
    hip: [-5, -5, 0]
  }), keyframe(.18, apply(-7)), keyframe(.42, apply2(-1), "hit"), keyframe(.62, apply(0)), keyframe(.84, apply2(6), "hit"), keyframe(1.02, apply(6)), keyframe(1.2, apply2(12), "hit"), keyframe(1.5, {
    hip: [6, -2.6, 2],
    pel: [4, 6, 8],
    sp: [6, -4, 9],
    hd: [-10, 8, 6],
    ...pairedArms([58, 16, -46, 92], [70, 0, 0], [66, 20], [10, 10])
  }, "out"), keyframe(1.9, {
    hd: [-10, -10, 8],
    sp: [7, -6, 10]
  }), keyframe(2.12, {
    hip: [6, -3.4, 2],
    hd: [-4, 6, 6]
  })], [createScriptedStep("L", 0, .16, 9, 7, 14, 4), createScriptedStep("R", .08, .26, -19, -3, -18, 4), createScriptedStep("L", .38, .56, 16, 7, 14, 4), createScriptedStep("R", .52, .7, -11, -2, -18, 4), createScriptedStep("L", .78, .96, 25, 7, 14, 4), createScriptedStep("R", .94, 1.14, -3, -2, -18, 4), createScriptedStep("L", 1.26, 1.46, 13, 3, 20, 4), createScriptedStep("R", 1.4, 1.64, 1, -7, -30, 4, 50)], {
    likes: "thorn",
    beats: [.42, .84, 1.2],
    face: [[0, "focus"], [1.3, "grin"]],
    touch: [touchWindow(1, .12, 1.2, {
      on: "chest",
      at: [[-13, -4, 14], [3, 0, 19], [-13, -4, 14], [3, 0, 19], [-13, -4, 14], [3, 0, 19]],
      n: [-.6, .1, .8],
      f: [.75, -.45, .45],
      e: [-1, -.1, -.1]
    }), touchWindow(0, .12, 1.2, {
      on: "chest",
      at: [[-4, -21, 24], [20, -15, 24], [-4, -21, 24], [20, -15, 24], [-4, -21, 24], [20, -15, 24]],
      n: [.7, .4, .5],
      f: [-.6, -.5, .6]
    }), touchWindow(0, 1.46, finishesLimit2, apply3(1), .2), touchWindow(1, 1.5, finishesLimit2, apply3(-1), .2)]
  });
})();
const finishesResult9 = finishesHelper57("sweep", "sweep:counter", [keyframe(0, {}), keyframe(.18, {
  hip: [2, -2, 0],
  sp: [2, 8, 2],
  hd: [6, 12, 0],
  R: [78, -30, -60, 116],
  rw: [60, 10, 0],
  rf: [40, 0],
  rc: [4, 8]
}), keyframe(.38, {
  hip: [-2, -2, 0],
  sp: [-4, -18, -4],
  hd: [0, -14, 0],
  R: [84, 62, 10, 34],
  rw: [60, -20, 0],
  rf: [66, 20],
  rc: [6, 0]
}, "whip"), keyframe(.6, {
  hip: [-3, -11, -5],
  pel: [28, -8, 0],
  sp: [20, -18, -4],
  hd: [2, -10, 0],
  look: .2,
  R: [52, 44, 0, 26],
  rw: [80, -30, 0],
  rf: [20, -8],
  rc: [0, 6],
  L: [46, 24, 0, 26],
  lw: [80, -50, 0],
  lf: [8, -14]
}), keyframe(.76, {
  hip: [1, -12, -4],
  sp: [24, 2, 0],
  hd: [2, 0, 0],
  R: [74, 14, -14, 14]
}), keyframe(.9, {
  hip: [4, -11, -5],
  pel: [28, 8, 0],
  sp: [20, 18, 5],
  hd: [4, 10, 0],
  R: [56, -22, -28, 46]
}), keyframe(1.02, {
  hip: [0, -10, -6],
  sp: [17, 0, 0],
  R: [36, 6, -14, 72]
}), keyframe(1.12, {
  hip: [-3, -11, -5],
  pel: [28, -8, 0],
  sp: [20, -18, -4],
  R: [50, 44, 0, 30]
}), keyframe(1.22, {
  hip: [2, -12, -4],
  sp: [24, 8, 0],
  R: [74, 8, -16, 14]
}), keyframe(1.32, {
  hip: [4, -10, -5],
  sp: [18, 20, 4],
  R: [50, -26, -28, 52]
}), keyframe(1.56, {
  hip: [-5, -8, -3],
  pel: [20, -14, 4],
  sp: [12, -28, -8],
  hd: [0, -26, 0],
  R: [62, 78, 10, 10],
  rw: [80, -40, 0],
  rf: [4, -16]
}, "whip"), keyframe(1.84, {
  hip: [2.6, -2, 0],
  pel: [1, -4, -4],
  sp: [-4, 10, 5],
  hd: [-8, -6, 6],
  look: 1,
  R: [92, -34, -56, 104],
  rw: [70, 10, 0],
  rf: [40, 0],
  rc: [8, 8],
  L: [-16, 26, -20, 66]
}, "out"), keyframe(1.97, {
  R: [100, -26, -50, 96]
}), keyframe(2.16, {
  R: [18, 26, 4, 50],
  rc: [0, 0],
  hd: [-12, 8, 6],
  sp: [-6, 12, 6]
}, "out"), keyframe(2.42, {
  hd: [-12, -6, 7],
  R: [14, 28, 6, 46],
  hip: [3.4, -2.4, 0]
})], [createScriptedStep("L", 0, .2, 12, 4, 18, 4), createScriptedStep("R", .14, .38, -13, 1, -22, 4), ...finishesHelper58(1.58)], {
  likes: "bigbatch",
  beats: [1.56],
  face: [[0, "focus"], [1.5, "grin"]],
  touch: [touchWindow(1, .18, .24, {
    on: "chest",
    at: [[1.6, 10.6, 8]],
    n: [0, .4, .95],
    f: [.5, .8, -.2],
    e: [-.9, -.4, .3]
  }, .16), touchWindow(1, 1.82, 1.98, bicepTarget, .18), touchWindow(0, 1.76, finishesLimit2, highHipTargets[0], .2)]
});
const finishesResult10 = finishesHelper57("bow", "bow", [keyframe(0, {}), keyframe(.3, {
  hip: [2, -1.4, 1],
  pel: [-3, 0, 0],
  sp: [-9, -4, 0],
  hd: [-12, -8, 0],
  look: .2,
  L: [36, 66, 40, 30],
  R: [34, 92, 44, 20],
  lw: [-60, 0, 0],
  rw: [-60, 0, 0],
  lf: [8, -20],
  rf: [8, -20],
  lc: [5, 0],
  rc: [6, 0]
}, "out"), keyframe(.5, {
  pel: [16, 2, 0],
  sp: [6, 2, 0],
  hd: [2, 0, 0],
  hip: [2, -6, -3],
  R: [6, 100, 40, 16]
}), keyframe(.78, {
  hip: [2, -14, -8],
  pel: [50, 4, 0],
  sp: [36, 0, -3],
  hd: [28, 0, 0],
  L: [58, -16, -76, 84],
  lw: [20, 10, 0],
  lf: [20, 0],
  R: [-34, 94, 30, 8],
  rw: [-40, -20, 0],
  rf: [6, -24],
  lc: [0, 8],
  rc: [6, -8]
}, "out"), keyframe(1.06, {
  hip: [2, -15, -9],
  pel: [53, 4, 0],
  sp: [39, 0, -3],
  R: [-40, 98, 30, 6]
}), keyframe(1.36, {
  hip: [2, -4, -2],
  pel: [6, -4, -2],
  sp: [6, 0, 2],
  hd: [10, 0, 4],
  look: .8,
  L: [40, -12, -76, 92],
  R: [30, 80, 40, 20],
  rc: [2, 0]
}), keyframe(1.56, {
  hip: [3, -1.4, 0],
  pel: [-1, -6, -4],
  sp: [-7, 4, 5],
  hd: [-10, 0, 7],
  R: [26, 74, 44, 22]
}, "out"), keyframe(1.9, {
  hd: [-11, 12, 6],
  R: [22, 62, 40, 26]
}), keyframe(2.3, {
  hd: [-10, 2, 8],
  R: [18, 52, 36, 30],
  hip: [3.4, -2, 0]
})], [createScriptedStep("L", 0, .18, 6, 5, 8, 3), createScriptedStep("R", .24, .56, -9, -21, -44, 5, 40), createScriptedStep("R", 1.34, 1.64, -8, -4, -20, 5)], {
  likes: "orchid",
  face: [[0, "grin"], [.7, "neutral"], [1.3, "grin"]],
  touch: [touchWindow(0, .62, 1.5, {
    on: "chest",
    at: [[-4, -1, 13.5]],
    n: [0, .1, 1],
    f: [-1, .1, -.1]
  }, .24)]
});
const finishesResult11 = finishesHelper57("bow", "bow:curtain", [keyframe(0, {}), keyframe(.22, {
  hip: [1, -4, 0],
  pel: [4, 0, 0],
  sp: [8, 0, 0],
  hd: [12, 0, 0],
  look: .3,
  ...pairedArms([68, -4, -34, 82], [30, 0, 0], [62, 20], [2, 8])
}), keyframe(.34, {
  sp: [9, 0, 0]
}), keyframe(.72, {
  hip: [1, .6, 1],
  pel: [-3, 0, 0],
  sp: [-11, 0, 0],
  hd: [-14, 0, 0],
  look: .8,
  ...pairedArms([56, 88, 20, 12], [30, -10, 0], [66, 20], [8, -6])
}, "out"), keyframe(.9, {
  hd: [-10, 26, 0],
  sp: [-10, 8, 2],
  ...pairedArms([52, 90, 20, 10], [-40, -20, 0], [8, -20], [6, -8])
}), keyframe(1.08, {
  hd: [-8, -22, 0],
  sp: [-8, -8, -2]
}), keyframe(1.34, {
  hip: [-1, -16, -5],
  pel: [16, 12, 0],
  sp: [22, -4, 0],
  hd: [24, 0, 0],
  look: .1,
  R: [8, 74, 34, 16],
  rw: [-60, -10, 0],
  L: [54, -16, -72, 82],
  lw: [20, 10, 0],
  lf: [16, -6],
  rc: [2, -4],
  lc: [0, 8]
}, "out"), keyframe(1.62, {
  hip: [-1, -17, -5],
  sp: [25, -4, 0],
  R: [2, 70, 34, 14]
}), keyframe(1.92, {
  hip: [1, -3, 0],
  pel: [2, 0, -2],
  sp: [-4, 2, 2],
  hd: [-8, 0, 6],
  look: 1,
  L: [30, 0, -50, 86],
  R: [20, 50, 30, 34]
}, "out"), keyframe(2.1, {
  hd: [-10, 10, 6]
}), keyframe(2.42, {
  hd: [-9, -6, 6],
  R: [18, 44, 26, 38],
  sp: [-5, 4, 3]
})], [createScriptedStep("L", 0, .2, 6, 8, 12, 3), createScriptedStep("R", .08, .3, -7, 0, -14, 3), withLift(createScriptedStep("R", 1.06, 1.38, 9, -18, -30, 5, 46), 46), createScriptedStep("R", 1.6, 1.96, -8, -1, -20, 5, 46)], {
  likes: "matinee",
  beats: [.34],
  face: [[0, "neutral"], [.6, "grin"], [1.2, "neutral"], [1.8, "grin"]],
  touch: [touchWindow(0, 1.24, 1.8, chestTarget, .24)].map(item => ({
    ...item,
    ...mirrorTouchTarget(chestTarget),
    k: 0
  }))
});
const finishesHelper59 = (first, second) => pairedArms([4, second, 88, first], [-64, 24, 0], [80, 30], [8, -8]);
const finishesHelper60 = (first, second) => ({
  hip: [0, second, 1],
  pel: [22, 0, 0],
  sp: [30, 0, 0],
  hd: [-26, 0, 0],
  ...pairedArms([66, 56, -58, first], [44, 26, 0], [80, 30], [16, 14])
});
const finishesResult12 = bothHands(0, 0, [1, -1].map(item => ({
  on: "hips",
  at: [[item * 5.4, 7, 19]],
  n: [item * .1, .75, .6],
  f: [-item, -.35, .1]
})), .12);
const finishesResult13 = finishesHelper57("flex", "flex", [keyframe(0, {
  ...pairedArms([30, 34, 20, 60], [0, 0, 0], [60, 20])
}), keyframe(.1, {
  hip: [0, -7, 0],
  pel: [8, 0, 0],
  sp: [8, 0, 0],
  ...pairedArms([30, 50, 20, 50], [0, 0, 0], [70, 24])
}), keyframe(.28, {
  hip: [0, -2.4, 0],
  pel: [-2, 0, 0],
  sp: [-9, 0, 0],
  hd: [-6, 0, 0],
  ...finishesHelper59(86, 96)
}, "hit"), keyframe(.42, {
  hd: [-6, -24, -4],
  look: .3,
  hip: [-3, -3, 0],
  sp: [-8, -4, -6],
  ...finishesHelper59(108, 99)
}), keyframe(.58, {
  hd: [-6, 24, 4],
  hip: [3, -3, 0],
  sp: [-8, 4, 6],
  ...finishesHelper59(98, 95)
}), keyframe(.68, {
  hd: [-10, 0, 0],
  look: 1,
  ...finishesHelper59(114, 104),
  hip: [0, .4, 0],
  pel: [-3, 0, 0],
  sp: [-12, 0, 0]
}, "out"), keyframe(.91, finishesHelper60(74, -14), "hit"), keyframe(1.01, finishesHelper60(82, -12)), keyframe(1.09, finishesHelper60(74, -14)), keyframe(1.16, finishesHelper60(82, -12)), keyframe(1.25, finishesHelper60(76, -14)), keyframe(1.36, {
  ...finishesHelper60(80, -12.4),
  hd: [-26, 12, 0]
}), keyframe(1.62, {
  hd: [-24, -12, 0]
}), keyframe(1.86, {
  hip: [0, -4, 0],
  pel: [4, 0, 0],
  sp: [-2, 0, 0],
  hd: [-8, 8, 0],
  ...pairedArms([10, 44, 20, 36], [0, 6, 0], [70, 20], [6, -4])
}), keyframe(2.12, {
  hd: [-10, -4, 3],
  sp: [-4, 0, 2]
})], finishesTable7, {
  likes: "forklift",
  beats: [.28, .91],
  face: [[0, "grit"], [.8, "shout"], [1.4, "grin"]],
  touch: finishesResult12.map(item => ({
    ...item,
    from: .91,
    to: 1.62
  }))
});
const finishesResult14 = (() => {
  const apply = (first, second = 94) => ({
    R: [6, second, 88, first],
    rw: [-64, 24, 0],
    rf: [80, 30],
    rc: [9, -6]
  });
  const apply2 = (first, second = 94) => ({
    L: [6, second, 88, first],
    lw: [-64, 24, 0],
    lf: [80, 30],
    lc: [9, -6]
  });
  const options2 = {
    hip: [-4, -2, 0],
    pel: [0, -12, 6],
    sp: [-5, -10, -8],
    hd: [-2, -44, -8],
    look: 0
  };
  const options3 = {
    hip: [4, -2, 0],
    pel: [0, 12, -6],
    sp: [-5, 10, 8],
    hd: [-2, 44, 8],
    look: 0
  };
  return finishesHelper57("flex", "flex:introduce", [keyframe(0, {}), keyframe(.12, {
    hip: [-1, -5, 0],
    sp: [6, 4, 0],
    R: [20, 34, 10, 30],
    rf: [70, 24]
  }), keyframe(.32, {
    ...options2,
    ...apply(64)
  }, "out"), keyframe(.44, apply(122, 98), "hit"), keyframe(.55, apply(92)), keyframe(.66, {
    ...apply(124, 100),
    hd: [0, -40, -12]
  }, "hit"), keyframe(.78, {
    hip: [0, -4.4, 0],
    sp: [2, 0, 0],
    hd: [2, 0, 0],
    ...apply(80, 74),
    L: [20, 40, 20, 40],
    lf: [70, 24]
  }), keyframe(.94, {
    ...options3,
    ...apply2(64),
    R: [10, 40, 20, 70],
    rc: [0, 0]
  }, "out"), keyframe(1.05, apply2(122, 98), "hit"), keyframe(1.15, apply2(94)), keyframe(1.25, apply2(124, 100), "hit"), keyframe(1.48, {
    hip: [0, -13, 1],
    pel: [20, 0, 0],
    sp: [27, 0, 0],
    hd: [-24, 0, 0],
    look: 1,
    ...pairedArms([58, 52, -58, 84], [44, 26, 0], [80, 30], [15, 14])
  }, "hit"), keyframe(1.62, {
    hip: [0, -11, 1],
    sp: [24, 0, 0]
  }), keyframe(1.86, {
    hip: [0, -12, 1],
    hd: [-22, 10, 0]
  }), keyframe(2.1, {
    hip: [1, -11, 1],
    hd: [-23, -8, 0],
    sp: [24, 0, 2]
  })], finishesTable7, {
    likes: "express funnelcake",
    beats: [.44, .66, 1.05, 1.25, 1.48],
    face: [[0, "smug"], [1.4, "shout"], [1.7, "grin"]],
    touch: [touchWindow(0, .3, .72, highHipTargets[0], .18), ...finishesResult12.map(item => ({
      ...item,
      from: 1.48,
      to: finishesLimit2
    }))]
  });
})();
const finishesResult15 = (() => {
  const options2 = {
    hip: [0, -10, -1],
    pel: [17, 0, 0],
    sp: [13, 0, 0],
    hd: [-10, 0, 0],
    ...pairedArms([26, 42, 40, 44], [-84, -20, 0], [4, -24], [-4, 2])
  };
  const options3 = {
    hip: [0, -.6, 1],
    pel: [-1, 0, 0],
    sp: [-9, 0, 0],
    hd: [-14, 0, 0],
    ...pairedArms([70, 86, 54, 74], [-88, -28, 0], [4, -24], [14, 0])
  };
  return finishesHelper57("crowd", "crowd", [keyframe(0, {
    ...options2,
    hip: [0, -5, 0]
  }), keyframe(.15, options2), keyframe(.36, options3, "out"), keyframe(.52, {
    ...options2,
    hd: [-10, 20, 0],
    pel: [17, 10, 0],
    hip: [2, -10, -1]
  }), keyframe(.72, {
    ...options3,
    hd: [-14, 26, 0],
    pel: [-1, 14, 0],
    hip: [3, 0, 1]
  }, "out"), keyframe(.86, {
    ...options2,
    hd: [-10, -20, 0],
    pel: [17, -10, 0],
    hip: [-2, -11, -1]
  }), keyframe(1.06, {
    ...options3,
    hd: [-15, -26, 0],
    pel: [-2, -14, 0],
    hip: [-3, .6, 1],
    ...pairedArms([84, 96, 54, 56], [-88, -28, 0], [4, -24], [15, 0])
  }, "out"), keyframe(1.32, {
    hip: [-4, -5, 0],
    pel: [8, 12, -6],
    sp: [8, 8, -8],
    hd: [2, 40, -4],
    look: 0,
    R: [88, 82, 74, 126],
    rw: [20, -10, 0],
    rf: [22, -4],
    rc: [12, -4],
    L: [-24, 52, -40, 92],
    lw: [50, 40, 0],
    lf: [30, 0],
    lc: [0, 0]
  }, "out"), keyframe(1.62, {
    hip: [-6, -8.6, 1.4],
    sp: [12, 11, -13],
    hd: [4, 47, -9]
  }), keyframe(1.84, {
    hip: [-3.6, -5, 0],
    sp: [7, 7, -7],
    hd: [0, 36, -3]
  }), keyframe(2.06, {
    hip: [-6, -8, 1.4],
    sp: [12, 11, -13],
    hd: [4, 46, -9]
  }), keyframe(2.34, {
    hip: [-4.4, -6, .4],
    hd: [1, 40, -5]
  })], [createScriptedStep("L", 0, .18, 12, 4, 20, 4), createScriptedStep("R", .08, .28, -12, -2, -22, 4)], {
    likes: "cannonball",
    face: [[0, "shout"], [1.2, "grin"]],
    touch: [touchWindow(1, 1.3, finishesLimit2, cheekTargets[1], .18), touchWindow(0, 1.3, finishesLimit2, highHipTargets[0], .18)]
  });
})();
const finishesResult16 = finishesHelper57("crowd", "crowd:conductor", [keyframe(0, {}), keyframe(.17, {
  hip: [5, -6, 0],
  pel: [6, 14, -6],
  sp: [9, 22, 7],
  hd: [-4, 20, 0],
  look: 0,
  L: [36, 66, 10, 40],
  lw: [-60, -10, 0],
  lf: [6, -18],
  R: [58, -18, -24, 60],
  rw: [-60, -10, 0],
  rf: [6, -18]
}), keyframe(.52, {
  hip: [-6, -1.6, 0],
  pel: [-2, -18, 7],
  sp: [-6, -26, -8],
  hd: [-12, -34, -4],
  R: [92, 80, 14, 12],
  rc: [8, -4],
  L: [74, 0, -30, 66]
}, "out"), keyframe(.64, {
  hip: [-5, -4, 0],
  sp: [0, -20, -6]
}), keyframe(.96, {
  hip: [6, -1.6, 0],
  pel: [-2, 18, -7],
  sp: [-6, 26, 8],
  hd: [-12, 34, 4],
  L: [92, 80, 14, 12],
  lc: [8, -4],
  R: [74, 0, -30, 66],
  rc: [0, 0]
}, "out"), keyframe(1.16, {
  hip: [0, -14, -1],
  pel: [20, 0, 0],
  sp: [16, 0, 0],
  hd: [-12, 0, 0],
  look: .6,
  ...pairedArms([24, 52, 20, 36], [-80, -20, 0], [6, -20], [-4, 4])
}), keyframe(1.38, {
  hip: [0, 1, 1],
  pel: [-4, 0, 0],
  sp: [-12, 0, 0],
  hd: [-20, 0, 0],
  ...pairedArms([146, 62, 24, 8], [-60, -20, 0], [4, -22], [15, 0])
}, "out"), keyframe(1.52, {
  ...pairedArms([142, 70, 24, 14], [-50, -30, 0], [4, -22], [16, 0])
}), keyframe(1.62, {
  ...pairedArms([150, 60, 24, 6], [-60, -10, 0], [4, -22], [16, 0])
}), keyframe(1.78, {
  hip: [0, -9, 0],
  pel: [10, 0, 0],
  sp: [8, 0, 0],
  hd: [-6, 0, 0],
  look: 1,
  ...pairedArms([82, 62, 40, 84], [20, 10, 0], [80, 30], [4, 0])
}, "hit"), keyframe(2.02, {
  hip: [0, -8, 0],
  hd: [-6, -16, 0]
}), keyframe(2.2, {
  hd: [-7, 10, 0]
}), keyframe(2.42, {
  hd: [-8, -2, 3],
  hip: [1, -7, 0],
  sp: [5, 0, 1]
})], finishesTable7, {
  likes: "trovao",
  beats: [1.78],
  face: [[0, "grin"], [1.1, "shout"], [1.8, "smug"]]
});
const finishesResult17 = (() => {
  const items = [keyframe(0, {
    hip: [0, -4, 0],
    pel: [6, 0, 0],
    sp: [5, 0, 0],
    ...pairedArms([24, 26, -12, 72], [20, 0, 0], [44, 10])
  })];
  const items2 = [];
  for (let index = 0; index < 4; index++) {
    const value = index * .46;
    const value2 = index % 2 ? -1 : 1;
    const items3 = [62, 26, -18, 86];
    const items4 = [-14, 32, 0, 54];
    const apply = (first, second) => ({
      L: value2 > 0 ? first : second,
      R: value2 > 0 ? second : first
    });
    items.push(keyframe(value + .13, {
      hip: [8 * value2, -14, 0],
      pel: [11, 10 * value2, 9 * value2],
      sp: [9, -28 * value2, -16 * value2],
      hd: [4, 10 * value2, 10 * value2],
      ...apply(items4, items3),
      lc: value2 > 0 ? [-3, -4] : [13, 6],
      rc: value2 > 0 ? [13, 6] : [-3, -4]
    }));
    items.push(keyframe(value + .24, {
      hip: [11 * value2, -5, 0],
      pel: [6, 6 * value2, 5 * value2],
      sp: [2, -10 * value2, -5 * value2],
      hd: [-3, 6 * value2, 4 * value2],
      ...apply([10, 28, 0, 66], [40, 26, -12, 84]),
      lc: [3, 0],
      rc: [3, 0]
    }));
    items.push(keyframe(value + .35, {
      hip: [9 * value2, -13, 0],
      pel: [10, 2 * value2, 3 * value2],
      sp: [9, 20 * value2, 13 * value2],
      hd: [4, -4 * value2, -6 * value2],
      ...apply(items3, items4),
      lc: value2 > 0 ? [13, 6] : [-3, -4],
      rc: value2 > 0 ? [-3, -4] : [13, 6]
    }));
    const value3 = value2 > 0 ? "L" : "R";
    const value4 = value2 > 0 ? "R" : "L";
    items2.push(createScriptedStep(value3, value, value + .18, 18 * value2, 2, 18 * value2, 5, 24), createScriptedStep(value4, value + .2, value + .38, 4 * value2, 1, -8 * value2, 4, 24));
  }
  items.push(keyframe(2, {
    hip: [2, -1, 0],
    pel: [-2, -8, -6],
    sp: [-8, 10, 8],
    hd: [-10, 6, 8],
    ...pairedArms([10, 48, 10, 24], [-50, -10, 0], [8, -18], [2, -4])
  }, "out"), keyframe(2.26, {
    hd: [-10, 14, 9]
  }));
  items2.push(createScriptedStep("L", 1.8, 2.03, 9, 3, 20, 4, 24), createScriptedStep("R", 2.06, 2.28, -9, -3, -22, 4, 24));
  return finishesHelper57("twostep", "twostep", items, items2, {
    likes: "satellite redwood",
    face: "grin",
    vary: {
      pose: .8,
      feet: .4
    }
  });
})();
const finishesResult18 = (() => {
  const apply = value2 => ({
    L: value2 > 0 ? [56, 22, -20, 84] : [-26, 28, 0, 56],
    R: value2 > 0 ? [-26, 28, 0, 56] : [56, 22, -20, 84],
    lc: value2 > 0 ? [8, 6] : [-2, -4],
    rc: value2 > 0 ? [-2, -4] : [8, 6]
  });
  const value = pairedArms([24, 84, 6, 16], [40, -20, 0], [8, -16], [6, -4]);
  return finishesHelper57("twostep", "twostep:heels", [keyframe(0, {
    hip: [0, -6, 0],
    pel: [4, 0, 0],
    sp: [4, 0, 0],
    ...pairedArms([20, 26, -10, 70], [20, 0, 0], [50, 12])
  }), keyframe(.18, {
    hip: [4, -4, -4],
    pel: [-5, -10, -7],
    sp: [6, 20, 5],
    hd: [4, -8, 4],
    ...apply(1)
  }), keyframe(.36, {
    hip: [0, -8, 0],
    pel: [6, 0, 0],
    sp: [5, 0, 0],
    hd: [-2, 0, 0]
  }), keyframe(.54, {
    hip: [-4, -4, -4],
    pel: [-5, 10, 7],
    sp: [6, -20, -5],
    hd: [4, 8, -4],
    ...apply(-1)
  }), keyframe(.72, {
    hip: [0, -8, 0],
    pel: [6, 0, 0],
    sp: [5, 0, 0],
    hd: [-2, 0, 0]
  }), keyframe(.92, {
    hip: [7, -12, 0],
    pel: [10, 16, -8],
    sp: [6, -10, -10],
    hd: [-2, -12, 8],
    ...value
  }), keyframe(1.12, {
    hip: [12, -4, 0],
    pel: [2, 4, 4],
    sp: [-4, 4, 8],
    hd: [-6, 0, -4],
    ...pairedArms([90, 60, 10, 30], [30, 0, 0], [8, -16], [10, 0])
  }), keyframe(1.3, {
    hip: [6, -12, 0],
    pel: [10, -16, 8],
    sp: [6, 10, 10],
    hd: [-2, 12, -8],
    ...value
  }), keyframe(1.5, {
    hip: [-1, -4, 0],
    pel: [2, -4, -4],
    sp: [-4, -4, -8],
    hd: [-6, 0, 4],
    ...pairedArms([90, 60, 10, 30], [30, 0, 0], [8, -16], [10, 0])
  }), keyframe(1.68, {
    hip: [0, -9, 0],
    pel: [10, 0, 0],
    sp: [12, 0, 0],
    hd: [6, 0, 0],
    ...pairedArms([40, 10, -50, 100], [30, 0, 0], [60, 16], [0, 8])
  }), keyframe(1.84, {
    hip: [2, -1, 1],
    pel: [-4, -8, -5],
    sp: [-10, 8, 7],
    hd: [-12, 8, 8],
    L: [12, 60, 24, 26],
    R: [112, 52, 20, 30],
    lw: [-50, 0, 0],
    rw: [-50, 0, 0],
    lf: [6, -18],
    rf: [6, -18],
    lc: [2, -4],
    rc: [12, 0]
  }, "hit"), keyframe(2.16, {
    hd: [-12, 16, 9]
  })], [createScriptedStep("R", 0, .18, -6, 20, -14, 5, -14), createScriptedStep("R", .2, .36, -8, 0, -16, 4, 10), createScriptedStep("L", .36, .54, 6, 20, 14, 5, -14), createScriptedStep("L", .56, .72, 8, 0, 16, 4, 10), withLift(createScriptedStep("R", .72, .93, 15, -9, -16, 4, 22), 26), createScriptedStep("L", .92, 1.1, 22, 2, 18, 4, 16), withLift(createScriptedStep("L", 1.11, 1.31, 1, -10, 18, 4, 22), 26), createScriptedStep("R", 1.3, 1.48, -11, 2, -18, 4, 16), createScriptedStep("L", 1.5, 1.68, 9, 2, 14, 4, 16), createScriptedStep("R", 1.7, 1.88, -10, -4, -26, 4, 16)], {
    likes: "turnstile",
    beats: [1.84],
    face: "grin",
    vary: {
      pose: .7,
      feet: .3
    }
  });
})();
const finishesResult19 = (() => {
  const options2 = {
    R: [84, -40, -66, 104],
    rw: [80, 10, 0],
    rf: [8, -10],
    rc: [4, 12]
  };
  const options3 = {
    R: [92, -4, -50, 62],
    rw: [84, -34, 0],
    rf: [0, -20],
    rc: [6, 6]
  };
  const options4 = {
    hip: [3.4, -2, 0],
    pel: [2, -10, -5],
    sp: [-3, 4, 8],
    hd: [-8, -46, 7],
    look: 0
  };
  const apply = value => ({
    on: value > 0 ? "armL" : "armR",
    at: [[-value * 1.5, 5, 2.5], [value * 7, 3.5, 4]],
    n: [value * .15, 1, .35],
    f: [value, .1, -.35]
  });
  return finishesHelper57("brush", "brush", [keyframe(0, {}), keyframe(.19, {
    ...options4,
    ...options2
  }, "out"), keyframe(.32, {
    ...options3,
    sp: [-3, 11, 11],
    lc: [-3, 0]
  }, "whip"), keyframe(.46, {
    ...options2,
    sp: [-3, 4, 8],
    lc: [3, 0]
  }), keyframe(.59, {
    ...options3,
    sp: [-3, 12, 12],
    lc: [-3, 0]
  }, "whip"), keyframe(.74, {
    R: [60, 6, -10, 70],
    rw: [50, 0, 0],
    rc: [0, 0]
  }), keyframe(.98, {
    hip: [-3.4, -2, 0],
    pel: [2, 10, 5],
    sp: [-3, -4, -8],
    hd: [-8, 46, -7],
    R: [2, 22, 4, 34],
    rw: [30, 8, 0],
    rf: [36, 6],
    L: [84, -40, -66, 104],
    lw: [80, 10, 0],
    lf: [8, -10],
    lc: [4, 12]
  }, "out"), keyframe(1.15, {
    L: [92, 6, -46, 50],
    lw: [84, -44, 0],
    lf: [0, -20],
    lc: [6, 6],
    sp: [-4, -15, -12]
  }, "whip"), keyframe(1.4, {
    L: [50, 54, 14, 28],
    lw: [10, -20, 0],
    hd: [-11, 48, -8]
  }, "out"), keyframe(1.76, {
    L: [44, 48, 14, 34],
    hd: [-11, 30, -8]
  })], [...finishesTable6, createScriptedStep("R", .72, .94, -9, 1, -26, 4)], {
    likes: "ledge",
    beats: [.32, .59, 1.15],
    touch: [touchWindow(1, .21, .31, apply(1), .16), touchWindow(1, .47, .58, apply(1), .09), touchWindow(0, .99, 1.13, apply(-1), .18)]
  });
})();
const finishesResult20 = finishesHelper57("brush", "brush:done", [keyframe(0, {}), keyframe(.17, {
  hip: [0, -4, 0],
  sp: [5, 0, 0],
  hd: [6, 0, 0],
  look: .5,
  L: [44, 8, -40, 112],
  R: [70, 8, -40, 66],
  lw: [0, 0, 0],
  rw: [0, 0, 0],
  lf: [6, -10],
  rf: [6, -10]
}), keyframe(.3, {
  hip: [1.4, -5, 0],
  sp: [7, 6, 2],
  L: [76, 8, -40, 58],
  R: [40, 8, -40, 116]
}, "hit"), keyframe(.44, {
  hip: [-1.4, -5, 0],
  sp: [7, -6, -2],
  L: [40, 8, -40, 116],
  R: [76, 8, -40, 58]
}, "hit"), keyframe(.57, {
  hip: [1.4, -5, 0],
  sp: [7, 6, 2],
  L: [76, 8, -40, 58],
  R: [40, 8, -40, 116]
}, "hit"), keyframe(.8, {
  hip: [2, -.6, 1],
  pel: [-3, -4, -4],
  sp: [-8, 0, 5],
  hd: [-10, 0, 9],
  look: 1,
  ...pairedArms([34, 66, 26, 34], [-80, -10, 0], [4, -20], [14, -2])
}, "out"), keyframe(.98, {
  ...pairedArms([28, 58, 26, 38], [-80, -10, 0], [4, -20], [10, -2])
}), keyframe(1.24, {
  hip: [3.4, -2, 0],
  pel: [2, -10, -5],
  sp: [2, 6, 8],
  hd: [8, -16, 8],
  look: 0,
  R: [58, 34, -6, 120],
  rw: [-30, 10, 0],
  rf: [36, 0],
  rc: [6, 4],
  L: [-10, 24, -10, 60],
  lw: [30, 6, 0],
  lf: [30, 0],
  lc: [0, 0]
}, "out"), keyframe(1.4, {
  sp: [8, 8, 8],
  hd: [12, -14, 8]
}), keyframe(1.56, {
  R: [44, 22, -40, 112],
  rw: [40, 20, 0],
  rf: [60, 16]
}), keyframe(1.68, {
  R: [48, 34, -40, 100]
}), keyframe(1.8, {
  R: [44, 22, -40, 112]
}), keyframe(2, {
  hd: [-10, -34, 8],
  sp: [-5, 2, 7],
  R: [36, 30, -20, 100],
  rf: [20, -10]
}, "out"), keyframe(2.4, {
  hd: [-11, -20, 9],
  sp: [-6, 4, 8],
  R: [32, 34, -14, 92],
  hip: [4, -2.4, 0]
})], finishesTable6, {
  likes: "tumbleweed",
  beats: [.3, .44, .57],
  face: [[0, "neutral"], [.7, "smug"]],
  touch: [touchWindow(1, 1.55, 1.84, repeatTouch({
    on: "chest",
    at: [[-3, 6, 10.5]],
    n: [0, .1, 1],
    f: [.8, .55, 0],
    e: [-.85, -.5, .2]
  }, [.6, -3.4, 0], 2), .12), touchWindow(0, 1.2, finishesLimit2, highHipTargets[0], .2)]
});
const finishesHelper61 = value => {
  const items = [108, 12, -6, 20];
  const items2 = [2, 16, -16, 88];
  return {
    hip: [value * 1.4, -5, -5],
    pel: [-9, 9 * value, 0],
    sp: [-13, 12 * value, 0],
    hd: [-30, 6 - 6 * value, 4],
    look: 0,
    L: value > 0 ? items : items2,
    R: value > 0 ? items2 : items,
    lw: [10, value > 0 ? -10 : 10, 0],
    rw: [10, value > 0 ? 10 : -10, 0],
    lf: [66, 24],
    rf: [66, 24],
    lc: value > 0 ? [10, 4] : [0, 0],
    rc: value > 0 ? [0, 0] : [10, 4]
  };
};
const finishesResult21 = finishesHelper57("kite", "kite", [keyframe(0, {}), keyframe(.22, finishesHelper61(1)), keyframe(.42, finishesHelper61(-1)), keyframe(.62, finishesHelper61(1)), keyframe(.8, finishesHelper61(-1)), keyframe(.98, finishesHelper61(1)), keyframe(1.3, {
  hip: [1, -5, -6],
  pel: [-10, -4, -3],
  sp: [-14, -10, -4],
  hd: [-34, 8, -4],
  L: [128, 14, -8, 24],
  lw: [10, 0, 0],
  R: [104, 62, 44, 118],
  rw: [96, 0, 0],
  rf: [4, 0],
  rc: [8, 0]
}, "out"), keyframe(1.6, {
  hd: [-38, 18, -4],
  L: [134, 28, -8, 16],
  hip: [3.4, -3.4, -4],
  sp: [-12, -4, 2]
}), keyframe(1.76, {
  L: [122, 24, -8, 44],
  hip: [3, -6, -7],
  sp: [-14, -8, 0]
}), keyframe(2, {
  hd: [-37, -6, -4],
  L: [132, 4, -8, 18],
  hip: [-1.4, -4, -5],
  sp: [-13, -14, -6]
}), keyframe(2.4, {
  hd: [-36, 12, -4],
  L: [132, 20, -8, 24],
  hip: [1.6, -4.4, -6]
})], [createScriptedStep("R", 0, .24, -8, -15, -34, 5), createScriptedStep("L", .12, .32, 6, 7, 6, 3)], {
  face: [[0, "neutral"], [.3, "grin"]],
  touch: [touchWindow(1, 1.28, finishesLimit2, {
    on: "head",
    at: [[-7, 8.4, 9.4]],
    n: [-.3, .85, .45],
    f: [.88, .42, .1],
    e: [-.9, 0, .4]
  }, .2)]
});
const finishesResult22 = finishesHelper57("kite", "kite:cut", [keyframe(0, {}), keyframe(.17, {
  ...finishesHelper61(-1),
  R: [138, 14, -6, 16],
  hip: [0, -3, -4]
}), keyframe(.33, {
  hip: [-2, -9, -7],
  pel: [2, -10, 4],
  sp: [2, -12, 0],
  hd: [-26, 8, 0],
  look: 0,
  R: [54, 12, -10, 96],
  L: [128, 14, -6, 26],
  lf: [66, 24],
  rf: [66, 24],
  lc: [12, 4],
  rc: [0, -4]
}, "hit"), keyframe(.52, {
  hip: [2, -9, -7],
  pel: [2, 10, -4],
  sp: [2, 12, 0],
  hd: [-26, -4, 0],
  L: [54, 12, -10, 96],
  R: [134, 14, -6, 22],
  rc: [12, 4],
  lc: [0, -4]
}, "hit"), keyframe(.7, {
  hip: [0, 0, -3],
  pel: [-6, 0, 0],
  sp: [-13, 0, 0],
  hd: [-30, 0, 0],
  ...pairedArms([146, 16, -8, 26], [10, -10, 0], [70, 24], [15, 4])
}, "out"), keyframe(.88, {
  hip: [-5, -15, -6],
  pel: [18, -18, 7],
  sp: [18, -22, -7],
  hd: [-18, 16, 0],
  look: .4,
  R: [-12, 34, 0, 92],
  L: [44, -26, -44, 78],
  rc: [-4, -4],
  lc: [-2, 8]
}, "hit"), keyframe(1.04, {
  hip: [-5, -13.6, -5.6],
  sp: [15, -20, -6]
}), keyframe(1.3, {
  hip: [1, -3, -2],
  pel: [-3, 0, -2],
  sp: [-8, 6, 3],
  hd: [-30, 18, 4],
  look: 0,
  R: [124, 30, 0, 10],
  rw: [40, 0, 0],
  rf: [58, 30],
  rc: [10, 4],
  L: [-10, 24, -10, 60]
}, "out"), keyframe(1.46, {
  R: [100, 6, 0, 12],
  hd: [-18, 6, 0]
}), keyframe(1.62, {
  R: [80, 40, 0, 12],
  hd: [-4, 26, 0]
}), keyframe(1.78, {
  R: [58, 14, 0, 12],
  hd: [6, 12, 0],
  sp: [2, 8, 2]
}), keyframe(1.92, {
  R: [40, 34, 0, 10],
  hd: [14, 24, 0],
  sp: [5, 4, 2],
  hip: [2, -4, 0]
}, "hit"), keyframe(2.1, {
  R: [60, 44, 20, 70],
  rw: [10, 0, 24],
  rf: [6, -14]
}), keyframe(2.2, {
  rw: [10, 0, -26]
}), keyframe(2.3, {
  rw: [10, 0, 24]
})], [createScriptedStep("R", 0, .2, -9, -15, -34, 4), createScriptedStep("L", .12, .3, 6, 5, 6, 3), createScriptedStep("L", .7, .88, 11, 7, 10, 4), createScriptedStep("R", .76, .96, -12, -16, -40, 4), ...finishesHelper58(1.1)], {
  likes: "pipa",
  beats: [.33, .52, .88],
  face: [[0, "focus"], [.8, "shout"], [1.2, "grin"]],
  touch: [touchWindow(0, 1.24, finishesLimit2, highHipTargets[0], .22)]
});
const finishesResult23 = (() => {
  const items = [keyframe(0, {
    hip: [0, -5, -2],
    pel: [20, 0, 0],
    sp: [12, 0, 0],
    ...pairedArms([60, 14, 0, 40], [60, 0, 0], [6, 6])
  })];
  const items2 = [[164, 8, 0, 6], [86, -6, -20, 48], [-14, 16, 0, 10], [30, 88, 24, 104]];
  for (let index = 0; index <= 8; index++) {
    const value = items2[index % 4];
    const value2 = items2[(index + 2) % 4];
    const cosine = Math.cos(index * Math.PI / 2);
    items.push(keyframe(.16 + index * .165, {
      hip: [cosine * 2, -7 - index % 2 * 2, -5],
      pel: [36, cosine * 12, cosine * 6],
      sp: [17, cosine * 26, cosine * 5],
      hd: index % 4 === 1 ? [-6, -20, -6] : index % 4 === 3 ? [-6, 20, 6] : [-8, -cosine * 58, -cosine * 10],
      look: 0,
      R: value,
      L: value2,
      rw: [84, 6, 0],
      lw: [84, 6, 0],
      rf: [6, 8],
      lf: [6, 8],
      rc: index % 4 === 0 ? [15, 10] : [0, 0],
      lc: index % 4 === 2 ? [15, 10] : [0, 0]
    }));
  }
  items.push(keyframe(1.7, {
    hip: [0, -2, 1],
    pel: [2, 0, 0],
    sp: [-6, 0, 0],
    hd: [-20, 0, 0],
    look: .4,
    R: [60, 30, -10, 116],
    L: [10, 40, 10, 40],
    rw: [30, 0, 0],
    rf: [10, -8],
    rc: [6, 0],
    lc: [0, 0]
  }, "out"), keyframe(1.94, {
    hd: [-6, 0, 0],
    R: [66, 34, 0, 90]
  }), keyframe(2.1, {
    hd: [0, 14, 8],
    R: [40, 50, 0, 40],
    rw: [20, 40, 0]
  }, "whip"), keyframe(2.5, finishesSettings13));
  return finishesHelper57("swim", "swim", items, [createScriptedStep("L", 0, .18, 7, 8, 8, 4), createScriptedStep("R", .06, .28, -8, -12, -16, 4), ...finishesHelper58(1.5)], {
    likes: "lanes",
    face: [[0, "focus"], [1.5, "grin"]],
    vary: {
      pose: .6,
      time: .6,
      feet: .4
    },
    touch: [touchWindow(1, 1.68, 1.96, {
      on: "head",
      at: [[-1, 5.6, 9.6], [-.6, 1, 10.4]],
      n: [-.1, .05, 1],
      f: [.25, .95, -.1],
      e: [-.55, -.8, .2]
    }, .16)]
  });
})();
const finishesResult24 = finishesHelper57("swim", "swim:under", [keyframe(0, {}), keyframe(.13, {
  hip: [0, -4, 0],
  sp: [6, 0, 0],
  L: [40, 40, 0, 40]
}), keyframe(.36, {
  hip: [0, .8, 1],
  pel: [-3, 0, 0],
  sp: [-11, 0, 0],
  hd: [-12, 0, 0],
  look: .2,
  R: [58, 32, -18, 124],
  rw: [20, 0, 0],
  rf: [44, 20],
  rc: [12, 0],
  L: [146, 36, 10, 22],
  lw: [40, 0, 20],
  lf: [4, -14],
  lc: [14, 0]
}, "out"), keyframe(.48, {
  sp: [-12, 0, 0]
}), keyframe(.68, {
  hip: [3.4, -9, -2],
  pel: [12, 0, -7],
  sp: [4, 0, 11],
  hd: [2, 0, -10],
  L: [158, 20, 6, 14],
  lw: [40, 0, -20]
}), keyframe(.88, {
  hip: [-3.4, -17, -4],
  pel: [21, 0, 7],
  sp: [9, 0, -12],
  hd: [2, 0, 10],
  L: [160, 4, 0, 10],
  lw: [40, 0, 20]
}), keyframe(1.1, {
  hip: [2, -26, -6],
  pel: [30, 0, -4],
  sp: [15, 0, 7],
  hd: [4, 0, -6],
  L: [166, 14, 4, 6],
  lw: [40, 0, -20]
}), keyframe(1.24, {
  lw: [40, 0, 24],
  hip: [0, -27, -6],
  sp: [16, 0, 0]
}), keyframe(1.36, {
  lw: [40, 0, -24]
}), keyframe(1.58, {
  hip: [0, 1, 1],
  pel: [-5, 0, 0],
  sp: [-16, 0, 0],
  hd: [-26, 0, 0],
  R: [50, 88, 40, 34],
  rw: [-40, -10, 0],
  rf: [4, -20],
  L: [50, 96, 40, 34],
  lw: [-40, -10, 0]
}, "out"), keyframe(1.72, {
  hip: [0, -4, 0],
  hd: [4, 30, 12],
  sp: [2, 8, 4]
}), keyframe(1.84, {
  hd: [4, -30, -12],
  sp: [4, -8, -4]
}), keyframe(1.96, {
  hd: [4, 22, 8],
  sp: [2, 6, 2],
  ...pairedArms([20, 44, 10, 40], [20, 10, 0], [10, -14], [2, 0])
}), keyframe(2.12, {
  hd: [-8, 0, 0],
  sp: [-4, 0, 0],
  hip: [1, -2, 0]
}), keyframe(2.42, {
  hd: [-10, 10, 4],
  sp: [-6, 3, 2],
  hip: [2, -2.4, 0],
  ...pairedArms([14, 40, 14, 36], [-30, 0, 0], [10, -16], [0, 0])
})], finishesTable7, {
  likes: "riptide",
  beats: [1.58],
  face: [[0, "neutral"], [1.45, "shout"], [1.8, "grin"]],
  touch: [touchWindow(1, .34, 1.4, finishesSettings15, .2)]
});
const finishesResult25 = finishesHelper57("phone", "phone", [keyframe(0, {}), keyframe(.24, {
  hip: [3.6, -2, 0],
  pel: [2, -4, -5],
  sp: [2, 4, -4],
  hd: [4, -14, -12],
  look: .2,
  R: [78, 66, 66, 124],
  rw: [10, 0, 0],
  rf: [70, -34],
  rc: [8, 0],
  L: [-22, 50, -40, 90],
  lw: [50, 40, 0],
  lf: [30, 0]
}, "out"), keyframe(.44, {
  hd: [15, -14, -12],
  hip: [3, -3.4, 0]
}), keyframe(.57, {
  hd: [2, -12, -12],
  hip: [3, -2, 0]
}), keyframe(.7, {
  hd: [14, -12, -10],
  hip: [3, -3.4, 0]
}), keyframe(.86, {
  hd: [-6, 2, -2],
  hip: [2, -1.2, 0],
  sp: [-3, 2, 4],
  look: .8
}, "out"), keyframe(1, {
  hip: [1, 0, -1],
  pel: [-3, -4, 0],
  sp: [-9, -14, 0],
  hd: [-6, 0, 0],
  R: [104, 46, 16, 84],
  rw: [20, -10, 0],
  rc: [12, -4]
}), keyframe(1.23, {
  hip: [0, -15, 2],
  pel: [32, 8, 0],
  sp: [26, 14, 2],
  hd: [-12, 0, 0],
  R: [80, 14, -4, 20],
  rw: [20, 14, 0],
  rc: [0, 8],
  L: [-30, 48, -10, 40]
}, "hit"), keyframe(1.37, {
  hip: [0, -12.6, 2],
  pel: [28, 6, 0],
  sp: [22, 10, 2],
  R: [74, 18, -4, 32],
  rf: [20, -10]
}), keyframe(1.64, {
  hip: [3, -2, 0],
  pel: [1, -6, -5],
  sp: [-5, 8, 6],
  hd: [-10, 6, 6],
  look: 1,
  R: [30, 54, 20, 50],
  rw: [-70, -10, 0],
  rf: [6, -18],
  rc: [8, 0],
  L: [-4, 24, 6, 40]
}, "out"), keyframe(1.92, {
  hd: [-10, 14, 8],
  R: [26, 48, 20, 54]
}), keyframe(2.3, {
  hd: [-11, 0, 7],
  R: [22, 44, 18, 56],
  hip: [3.6, -2.6, 0]
})], [createScriptedStep("L", 0, .2, 8, 5, 14, 4), createScriptedStep("R", .1, .32, -9, -3, -20, 4)], {
  likes: "extraspicy",
  beats: [1.23],
  face: [[0, "focus"], [.8, "smug"], [1.08, "shout"], [1.4, "smug"]],
  touch: [touchWindow(1, .24, .88, finishesSettings16, .18), touchWindow(0, .26, .94, highHipTargets[0], .18)]
});
const finishesResult26 = finishesHelper57("phone", "phone:foryou", [keyframe(0, {}), keyframe(.26, {
  hip: [-4, -4, 0],
  pel: [6, 6, 6],
  sp: [9, 4, -9],
  hd: [8, 6, -8],
  look: 0,
  R: [78, 66, 66, 124],
  rw: [10, 0, 0],
  rf: [70, -34],
  rc: [9, 0],
  L: [60, 84, 60, 128],
  lw: [10, 0, 0],
  lf: [56, 26],
  lc: [9, 0]
}, "out"), keyframe(.42, {
  hd: [14, 2, -8],
  hip: [-4, -5, 0]
}), keyframe(.54, {
  hd: [4, 0, -8]
}), keyframe(.66, {
  hd: [13, -4, -8],
  hip: [-4, -5, 0]
}), keyframe(.86, {
  hip: [0, -1, 0],
  pel: [0, 0, 0],
  sp: [-6, 0, 0],
  hd: [-8, 0, 8],
  look: 1,
  L: [40, 60, 20, 60],
  lw: [-60, 0, 0],
  lf: [8, -14],
  lc: [10, 0]
}, "out"), keyframe(.98, {
  hd: [-4, 0, 9]
}), keyframe(1.2, {
  hip: [2, -6, 6],
  pel: [8, 12, 0],
  sp: [5, 16, 3],
  hd: [-8, -4, 4],
  R: [86, 22, -6, 10],
  rw: [0, 0, 0],
  rf: [70, -34],
  rc: [6, 14],
  L: [-16, 30, -20, 70],
  lw: [40, 30, 0],
  lc: [0, 0]
}, "out"), keyframe(1.42, {
  R: [80, 24, -6, 32],
  hd: [-4, -4, 6]
}), keyframe(1.56, {
  R: [86, 22, -6, 8],
  hd: [-10, -4, 6],
  hip: [2, -7, 7]
}, "hit"), keyframe(1.9, {
  hd: [-9, 4, 10]
}), keyframe(2.08, {
  hip: [1, -3, 2],
  sp: [-2, 6, 3],
  R: [50, 30, 0, 70],
  rf: [20, -14],
  rc: [8, 0],
  lc: [8, 0]
})], [createScriptedStep("R", 0, .2, -10, 0, -22, 4), createScriptedStep("L", .12, .34, 7, -2, 8, 4), createScriptedStep("R", .92, 1.18, -7, 14, -8, 5), createScriptedStep("R", 1.96, 2.2, -8, -3, -20, 4)], {
  likes: "antenna",
  beats: [1.56],
  face: [[0, "focus"], [.8, "shock"], [1.1, "grin"]],
  touch: [touchWindow(1, .26, .96, finishesSettings16, .2), touchWindow(0, .28, .68, cheekTargets[0], .2), touchWindow(0, 1.16, finishesLimit2, highHipTargets[0], .2)]
});
const finishesResult27 = finishesHelper57("stare", "stare", [keyframe(0, {
  pel: [2, -24, 0],
  sp: [2, -10, 0],
  hd: [4, -10, 0]
}), keyframe(.4, {
  hip: [0, -2.4, 0],
  pel: [0, 0, 0],
  sp: [-3, 0, 0],
  hd: [2, 0, 0],
  L: [44, 12, -58, 88],
  R: [48, 12, -58, 80],
  lw: [40, 0, 0],
  rw: [40, 0, 0],
  lf: [30, 6],
  rf: [30, 6]
}), keyframe(.64, {
  hip: [0, -1.6, .8],
  sp: [-6, 0, 0],
  L: [40, -10, -78, 106],
  R: [50, -8, -74, 100],
  lw: [30, 6, 0],
  rw: [60, 6, 0],
  lf: [24, 0],
  rf: [40, 4],
  lc: [4, 8],
  rc: [6, 10]
}, "out"), keyframe(.9, {
  hd: [-11, 0, 0],
  sp: [-9, 0, 0]
}, "out"), keyframe(1.14, {
  hd: [-10, -27, -3],
  sp: [-9, 5, 0],
  hip: [-1.4, -1.8, .8]
}), keyframe(1.4, {
  hd: [-10, 26, 3],
  sp: [-9, -5, 0],
  hip: [1.4, -1.8, .8]
}), keyframe(1.62, {
  hd: [-9, -9, 0],
  sp: [-8, 2, 0]
}), keyframe(1.98, {
  hip: [3, -2.2, 0],
  hd: [-6, 0, 5],
  sp: [-7, 0, 5]
}), keyframe(2.42, {
  hd: [-10, 3, 6],
  sp: [-8, 2, 4],
  hip: [2.6, -2.4, 0]
})], [createScriptedStep("L", .02, .26, 11, 1, 20, 4), createScriptedStep("R", .16, .42, -11, -1, -20, 4)], {
  likes: "ladeira zero",
  live: .7,
  touch: [touchWindow(0, .58, finishesLimit2, finishesSettings18, .26), touchWindow(1, .66, finishesLimit2, finishesSettings19, .28)]
});
const finishesResult28 = finishesHelper57("stare", "stare:eyes", [keyframe(0, {}), keyframe(.34, {
  hip: [2, -4, 1],
  pel: [4, -6, -4],
  sp: [6, 2, 4],
  hd: [6, 0, 2],
  R: [66, 34, -14, 120],
  rw: [70, 10, 0],
  rf: [38, 14],
  rc: [6, 6],
  L: [-28, 18, -26, 62]
}, "out"), keyframe(.6, {
  hip: [2, -4.6, 1.4],
  sp: [8, 2, 4]
}), keyframe(.78, {
  hip: [1, -7, 7],
  pel: [8, 12, 0],
  sp: [8, 14, 0],
  hd: [-6, -6, 0],
  R: [86, 6, -4, 6],
  rw: [80, 0, 0],
  rf: [50, 14],
  rc: [4, 14]
}, "hit"), keyframe(1.12, {
  hip: [1, -7.6, 7.6],
  hd: [-7, -6, 3]
}), keyframe(1.32, {
  hip: [1, -5, 5],
  pel: [4, 6, 0],
  sp: [2, 8, 2],
  hd: [-8, 0, 0],
  R: [62, 14, -4, 84],
  rw: [-10, 0, 20],
  rf: [58, 30],
  rc: [4, 6]
}, "out"), keyframe(1.46, {
  rw: [-10, 0, -26],
  hd: [-8, -9, -2]
}), keyframe(1.6, {
  rw: [-10, 0, 24],
  hd: [-8, 9, 2]
}), keyframe(1.74, {
  rw: [-10, 0, -22],
  hd: [-8, -7, -2]
}), keyframe(2, {
  rw: [0, 0, 0],
  hd: [-10, 0, 4],
  sp: [-3, 6, 3],
  hip: [2, -3, 3],
  R: [40, 22, 0, 80]
}), keyframe(2.34, {
  hd: [-11, 5, 6],
  sp: [-4, 8, 4],
  hip: [2.6, -3.2, 2],
  R: [30, 20, 0, 70],
  rf: [34, 6]
})], [createScriptedStep("L", 0, .2, 7, 2, 10, 4), createScriptedStep("R", .1, .32, -8, -3, -18, 4), createScriptedStep("R", .56, .78, -7, 13, -6, 5), createScriptedStep("R", 1.96, 2.2, -8, -3, -20, 4)], {
  likes: "blackice",
  beats: [.78],
  face: [[0, "neutral"], [.7, "grit"], [1.2, "smug"]],
  touch: [touchWindow(1, .34, .64, finishesSettings17, .22), touchWindow(0, .32, finishesLimit2, foldedHandTargets[0], .26)]
});
const finishesResult29 = finishesHelper57("salute", "salute", [keyframe(0, {}), keyframe(.24, {
  hip: [0, .4, 0],
  pel: [-1, 0, 0],
  sp: [-7, 0, 0],
  hd: [-6, 0, 0],
  R: [90, 66, 58, 126],
  rw: [104, 0, 0],
  rf: [6, 12],
  rc: [9, 0],
  L: [-6, 6, 0, 10],
  lw: [0, 0, 0],
  lf: [60, 14]
}, "out"), keyframe(.42, {
  hip: [0, .8, 0],
  sp: [-8, 0, 0]
}), keyframe(.63, {
  R: [104, 60, 24, 44],
  rw: [84, -22, 0],
  rf: [4, 4],
  sp: [-6, 6, 0]
}, "whip"), keyframe(.75, {
  R: [94, 56, 16, 44],
  hip: [1, -2, 0]
}), keyframe(.94, {
  hip: [3.4, -3, 2],
  pel: [2, 18, -6],
  sp: [0, 14, 7],
  hd: [-6, 0, 9],
  look: .7,
  R: [92, 22, -4, 10],
  rw: [4, 0, 0],
  rf: [58, -34],
  rc: [6, 10],
  L: [-22, 44, -36, 84],
  lw: [50, 36, 0],
  lf: [30, 0]
}, "out"), keyframe(1.06, {
  R: [110, 24, -4, 28],
  rw: [4, 0, 24],
  sp: [-3, 14, 7]
}), keyframe(1.22, {
  R: [92, 22, -4, 12],
  rw: [4, 0, 0]
}), keyframe(1.6, {
  hd: [-8, 0, 12],
  sp: [-1, 13, 8]
}), keyframe(2.06, {
  hd: [-10, 4, 10],
  sp: [-2, 11, 7],
  hip: [4, -3.2, 1.6],
  R: [86, 24, -4, 18]
})], [createScriptedStep("L", 0, .16, 3.4, 1, 12, 3, 16), createScriptedStep("R", .06, .24, -3.4, 1, -12, 4, 16), createScriptedStep("R", .68, .92, -10, -5, -26, 4)], {
  beats: [.63, .94],
  face: [[0, "focus"], [.6, "grin"]],
  touch: [touchWindow(1, .24, .44, {
    on: "head",
    at: [[-12, 5.5, 4.5]],
    n: [-.35, .85, .2],
    f: [.88, .42, .1],
    e: [-.9, .05, .35]
  }, .2), touchWindow(0, .88, finishesLimit2, highHipTargets[0], .18)]
});
const finishesResult30 = finishesHelper57("salute", "salute:dispatch", [keyframe(0, {}), keyframe(.22, {
  hip: [3, -2.4, 0],
  pel: [2, 0, -5],
  sp: [6, 6, 5],
  hd: [20, 20, 0],
  look: 0,
  L: [54, 0, -58, 92],
  lw: [50, 10, 0],
  lf: [40, 8],
  lc: [4, 8]
}, "out"), keyframe(.36, {
  hd: [21, 18, 0]
}), keyframe(.6, {
  hip: [0, 1, 0],
  pel: [-2, -4, 0],
  sp: [-10, -4, 4],
  hd: [-12, -12, 0],
  R: [164, 16, 0, 6],
  rw: [40, 0, 0],
  rf: [4, 0],
  rc: [16, 0],
  L: [4, 12, 0, 16],
  lw: [10, 0, 0],
  lc: [0, 0]
}, "out"), keyframe(.76, {
  hip: [0, 1.4, 0],
  hd: [-10, 12, 0]
}), keyframe(.94, {
  hip: [1, -7, 6],
  pel: [9, 8, 0],
  sp: [9, 14, 0],
  hd: [-6, 0, 0],
  look: 1,
  R: [88, 2, -4, 5],
  rw: [20, 0, 0],
  rc: [2, 14]
}, "hit"), keyframe(1.12, {
  hip: [1, -6, 5.6],
  R: [86, 4, -4, 8]
}), keyframe(1.42, {
  hip: [-4, -3, 0],
  pel: [2, -16, 6],
  sp: [2, -26, -7],
  hd: [-4, -22, -4],
  look: .2,
  R: [70, 82, 14, 18],
  rw: [-70, -10, 0],
  rf: [6, -16],
  rc: [4, -4]
}, "out"), keyframe(1.78, {
  sp: [4, -28, -8],
  hd: [0, -28, -4],
  R: [66, 86, 14, 16]
}), keyframe(2.2, {
  hd: [-4, -14, -2],
  sp: [1, -24, -6],
  R: [60, 78, 14, 24]
})], [createScriptedStep("L", 0, .2, 6, 3, 12, 3), createScriptedStep("R", .1, .3, -6, 0, -14, 3), createScriptedStep("L", .72, .94, 7, 14, 8, 5), createScriptedStep("L", 1.1, 1.36, 9, 0, 6, 4), createScriptedStep("R", 1.2, 1.44, -10, -5, -34, 4)], {
  likes: "laststop",
  beats: [.94],
  face: [[0, "focus"], [1.3, "grin"]],
  touch: [touchWindow(1, .22, .36, {
    on: "chest",
    at: [[13, -5.5, 17.5]],
    n: [.2, .9, .4],
    f: [.8, -.1, .55],
    e: [-.7, -.6, .3]
  }, .16), touchWindow(0, .22, .38, {
    on: "chest",
    at: [[5, -6, 17]],
    n: [.15, .95, .25],
    f: [-.9, .1, .45],
    e: [1, -.4, 0]
  }, .18), touchWindow(0, 1.3, finishesLimit2, foldedHandTargets[0], .24)]
});
const finishesResult31 = (() => {
  const options2 = {
    hip: [.4, -1.5, 0],
    pel: [1, 0, .5],
    sp: [-1, 0, -.5],
    hd: [-1, 0, 1]
  };
  const items = [2, 13, 4, 24];
  const items2 = [36, 24, 8, 50];
  const apply = (x, y, callback) => Array.from({
    length: Math.floor((11 - .3 - x) / y)
  }, (first, second) => [x + second * y, callback(second)]);
  const apply2 = value => [[0, items], [.7 + value, [30, 84, 40, 30]], [1.5 + value, items2], ...apply(2.4 + value, 1.5, value2 => [value2 % 2 ? 36 : 39, value2 % 2 ? 24 : 27, 8, value2 % 2 ? 50 : 46]), [11 + .4, items2], [11 + 1.3, [10, 20, 10, 30]], [13, items]];
  const items3 = [[0, [24, 8, 0]], [.7, [-60, -20, 0]], [1.5, [-84, 14, 0]], [11 + .4, [-84, 14, 0]], [13, [24, 8, 0]]];
  const items4 = [[0, [30, 6]], [.8, [10, -10]], [1.6, [30, 58]], [11 + .3, [30, 58]], [12, [30, 6]]];
  const items5 = [[0, [0, 0]], [.8, [8, -4]], [1.7, [0, -4]], [13, [0, 0]]];
  const apply3 = (first, second) => [[0, [8, 4, 6, 12]], [.5, [7, 4, 6, 9]], [.9 + first, [10, 6, 8, 12]], [1.6 + first, [84 + second, 48, 74, 134]], [11 - .2 - first, [82 + second, 48, 74, 132]], [11 + .5 - first, [20, 8, 10, 24]], [11 + 1.1, [12, 5, 6, 18]], [11 + 1.4, [16, 5, 6, 26]], [13, [8, 4, 6, 12]]];
  const items6 = [[0, [4, 0]], [.45, [6, 0]], [.95, [36, 0]], [1.7, [16, 10]], [11 - .2, [16, 10]], [11 + .6, [34, 0]], [11 + 1.15, [6, 0]], [13, [4, 0]]];
  return {
    clip: clipWithTail("dimmer:lotus", finishesResult1.dimmer, 13 - finishesResult1.dimmer, () => ({
      free: [[0, 0], [.42, 0], [.56, 1], [11 + 1.05, 1], [11 + 1.2, 0]],
      hip: [[0, options2.hip], [.4, [0, -2.6, 0]], [1.05, [0, 9, 0]], [1.9, [0, 8, 1]], ...apply(2.9, 1.45, value => [value % 4 > 1 ? .5 : -.5, value % 2 ? 6 : 12, 1]), [11, [0, 7, 1]], [11 + .6, [0, 5, 0]], [11 + 1.15, [0, -1.6, 0]], [11 + 1.4, [0, -4, 0]], [13, options2.hip]],
      pel: [[0, options2.pel], [.9, [-3, 0, 0]], [2.6, [-6, 4, 0]], [4, [-6, 40, 1]], [11 - 1.4, [-6, 320, -1]], [11 - .2, [-5, 356, 0]], [11 + .6, [-3, 360, 0]], [13, [1, 360, .5]]],
      sp: [[0, options2.sp], [.8, [-9, 0, 0]], [1.7, [3, 0, 0]], ...apply(2.6, 1.5, value => [value % 2 ? 3 : -2, 0, 0]), [11 + .5, [-5, 0, 0]], [13, options2.sp]],
      hd: [[0, options2.hd], [.8, [-14, 0, 0]], [1.7, [6, 0, 0]], [11 + .4, [6, 0, 0]], [13, options2.hd]],
      look: [[0, 1], [.5, 0], [11 + .8, 0], [13, 1]],
      L: apply2(0),
      R: apply2(.06),
      lw: items3,
      rw: items3,
      lf: items4,
      rf: items4,
      lc: items5,
      rc: items5,
      rl: apply3(0, 0),
      ll: apply3(.16, 6),
      ra: items6,
      la: items6
    })),
    planted: true,
    tail: 13 - finishesResult1.dimmer,
    face: "neutral",
    vary: {
      pose: .15,
      time: .15
    },
    rise: 7,
    suits: (first, second) => first.over && second.def.id === "ohm" ? 1e3 : 0
  };
})();
const finishesSettings20 = {
  switch: [finishesResult2, finishesResult3],
  dimmer: [finishesResult4, finishesResult5, finishesResult31],
  crown: [finishesResult6, finishesResult7],
  sweep: [finishesResult8, finishesResult9],
  bow: [finishesResult10, finishesResult11],
  flex: [finishesResult13, finishesResult14],
  crowd: [finishesResult15, finishesResult16],
  twostep: [finishesResult17, finishesResult18],
  brush: [finishesResult19, finishesResult20],
  kite: [finishesResult21, finishesResult22],
  swim: [finishesResult23, finishesResult24],
  phone: [finishesResult25, finishesResult26],
  stare: [finishesResult27, finishesResult28],
  salute: [finishesResult29, finishesResult30]
};
const finishesHelper62 = value => emotes.map(record => finishesSettings20[record.id]);
const finishesResult32 = Object.fromEntries(passes.map(record => [record.id, record]));
const finishesSettings22 = {
  rf: [14, -20],
  lf: [22, -8]
};
const finishesTable8 = [rightArm + wristYaw, rightArm + wristRoll, leftArm + wristYaw, leftArm + wristRoll];
function finishesHelper63(x, y, z, w) {
  const {
    dur,
    release
  } = finishesResult32[x];
  const record = finishesSettings21[z];
  const value = !!record.left != !!w.flip;
  const arms = w.arms;
  const value2 = arms && !w.run ? record.body ?? record.go : record.go;
  const ratio = (record.to - value2 - (dur - release)) / 1.08;
  const tail = w.run ? 0 : ratio;
  const take = contactsHelper1(record.id, [[Math.max(record.pre === 1 ? .005 : 0, value2 - release * (record.pre ?? 1.3)), 0], [value2, release], [value2 + dur - release, dur], [record.to, dur + ratio]], value);
  const value3 = dur + tail;
  const value4 = w.turn ?? 1;
  const float64Array = new Float64Array(makePose({}).length);
  const value5 = w.score ? createChannelClip(`${y}:hands`, value3, w.score, {
    base: finishesSettings22
  }) : null;
  const shape = (first, second) => {
    first[pelvisYaw] *= value4;
    first[spineYaw] *= value4;
    first[spineRoll] *= motionLerp(value4, 1, .4);
    if (arms) {
      sampleKeyframes(arms.clip, Math.min(second, arms.clip.dur), float64Array);
      const value7 = 1 - motionSmoothstep(arms.home[0], arms.home[1], second);
      const value8 = value7 * (arms.chest ?? 0);
      const value9 = float64Array[pelvisPitch] + float64Array[spinePitch];
      const value10 = float64Array[pelvisYaw] + float64Array[spineYaw];
      for (const item of [pelvisPitch, spinePitch, spineYaw, spineRoll]) {
        first[item] += (float64Array[item] * (item === spineYaw || item === spineRoll ? value4 : 1) - first[item]) * value8;
      }
      const value11 = first[pelvisPitch] + first[spinePitch] - value9;
      const value12 = motionClamp(value10 - first[pelvisYaw] - first[spineYaw], -40, 40);
      const value13 = w.flip ? leftArm : rightArm;
      const value14 = value13 === leftArm ? rightArm : leftArm;
      if (arms.of.length > 1 && !record.pair) {
        for (let index = 0; index < wristYaw; index++) {
          first[value13 + index] = first[value14 + index] * (index === elbowBend ? 1.12 : 1);
        }
      }
      for (const item2 of arms.of) {
        const value15 = 1 - motionSmoothstep(arms.home[0] + (item2 === rightArm ? .03 : 0), arms.home[1] + (item2 === rightArm ? .05 : 0), second);
        float64Array[item2 + shoulderPitch] += value11 * motionSmoothstep(20, 60, float64Array[item2 + shoulderPitch]) - (arms.down ?? 0) * motionSmoothstep(.25 * release, release, second);
        float64Array[item2 + shoulderSpread] += item2 === leftArm ? value12 : -value12;
        for (let index2 = 0; index2 < armChannels; index2++) {
          first[item2 + index2] += (float64Array[item2 + index2] - first[item2 + index2]) * value15;
        }
      }
    }
    const value16 = motionSmoothstep(0, release, second) * (1 - motionSmoothstep(release + .1, release + .5, second));
    if (w.bow && (first[spinePitch] += w.bow * .6 * value16, first[pelvisPitch] += w.bow * .4 * value16, arms)) {
      for (const item3 of arms.of) {
        first[item3 + shoulderPitch] += w.bow * value16;
      }
    }
    if (w.sink) {
      first[hipY] -= w.sink * value16;
      first[hipZ] += w.sink * .3 * value16;
    }
    if (w.fold) {
      const value17 = w.fold * motionSmoothstep(release - .06, release + .17, second) * (1 - motionSmoothstep(release + .3, release + .95, second));
      first[spinePitch] += .55 * value17;
      first[pelvisPitch] += .45 * value17;
      first[hipY] -= .14 * value17;
      first[hipZ] += .12 * value17;
      first[headPitch] -= .5 * value17;
    }
    if (w.lift) {
      const value18 = w.lift * motionSmoothstep(.3 * release, release, second) * (1 - motionSmoothstep(release + .2, release + .7, second));
      for (const item4 of [leftArm, rightArm]) {
        first[item4 + shoulderPitch] += value18 * motionSmoothstep(40, 90, first[item4 + shoulderPitch]);
      }
    }
    if (value5) {
      sampleKeyframes(value5, second, float64Array);
      for (const item5 of [leftArm, rightArm]) {
        for (let index3 = wristYaw; index3 < claviclePitch; index3++) {
          first[item5 + index3] = float64Array[item5 + index3];
        }
      }
    }
  };
  const mask = w.run ? {
    hips: 0,
    legs: 0,
    torso: .75,
    head: .5
  } : undefined;
  const options2 = {
    base: finishesSettings22,
    own: finishesTable8,
    shape
  };
  const value6 = w.run ? arms ? arms.home[1] + .05 : Math.min(dur + ratio, release + .62) : 0;
  return {
    clip: Object.assign(contactsHelper2(y, value3, take, {
      ...options2,
      mask
    }), {
      dur
    }),
    ...(w.run ? {
      onTheRun: 1,
      tail: .03,
      trail: {
        clip: contactsHelper2(`${y} trail`, value6, take, {
          ...options2,
          mask: {
            hips: 0,
            legs: 0,
            torso: .4,
            head: .3
          }
        }),
        tail: 0,
        trails: true,
        out: value6 - .32,
        vary: 0,
        live: .3,
        face: "focus"
      }
    } : {
      take,
      tail
    }),
    track: compileBallPath(w.ball),
    release,
    rise: 8,
    live: .3,
    vary: {
      pose: .35,
      time: .3
    },
    face: "focus",
    suits: (first, second) => {
      if (w.run && !getMotion()?.acts.has(record.id)) {
        return 0;
      }
      const value7 = motionSmoothstep(.9, 1.8, first.speed);
      return (w.run ? value7 : 1 - value7) * (w.suits?.(first, second) ?? 1);
    },
    ...w.more
  };
}
function finishesHelper64(x, y, z, w) {
  const dur = x.clip.dur;
  const release = x.release;
  const tail = Math.max(.1, (z[2] - z[1] - (dur - release)) / 1.1);
  const value = dur + tail;
  const float64Array = new Float64Array(makePose({}).length);
  const value2 = w.turn ?? 1;
  const value3 = w.trunk ?? .35;
  const text = `${x.clip.name}:${y}${w.flip ? "~" : ""}${w.run ? ">" : ""}`;
  const take = contactsHelper1(y, [[z[0], 0], [z[1], release], [z[1] + dur - release, dur], [z[2], value]], !!w.flip);
  const options2 = {
    base: finishesSettings22,
    own: finishesTable8,
    shape: (first, second) => {
      sampleKeyframes(x.clip, Math.min(second, dur + (x.tail || 0)), float64Array);
      const value5 = 1 - motionSmoothstep(release + .16, release + .5, second);
      const value6 = value3 * (1 - motionSmoothstep(release + .1, release + .55, second));
      first[pelvisYaw] *= value2;
      first[spineYaw] *= value2;
      const value7 = first[pelvisPitch] + first[spinePitch];
      for (const item of [pelvisPitch, pelvisYaw, pelvisRoll, spinePitch, spineYaw, spineRoll]) {
        first[item] = motionLerp(first[item], float64Array[item], value6);
      }
      for (const item2 of [headPitch, headYaw, headRoll, lookWeight]) {
        first[item2] = motionLerp(first[item2], float64Array[item2], value5);
      }
      const value8 = motionClamp(value7 * (1 - value6) + (float64Array[pelvisPitch] + float64Array[spinePitch]) * value6 - float64Array[pelvisPitch] - float64Array[spinePitch], -20, 40);
      for (const item3 of [leftArm, rightArm]) {
        for (let index = 0; index < armChannels; index++) {
          first[item3 + index] = motionLerp(first[item3 + index], float64Array[item3 + index] + (index === shoulderPitch ? value8 * motionSmoothstep(20, 60, float64Array[item3 + shoulderPitch]) : 0), value5);
        }
      }
    }
  };
  const minValue = Math.min(value, release + .66);
  const options3 = {
    hips: 0,
    legs: 0
  };
  const value4 = w.run ? {
    clip: Object.assign(contactsHelper2(text, value, take, {
      ...options2,
      mask: {
        ...options3,
        torso: .8,
        head: 1
      }
    }), {
      dur
    }),
    onTheRun: 1,
    tail: .03,
    trail: {
      clip: contactsHelper2(`${text} trail`, minValue, take, {
        ...options2,
        mask: {
          ...options3,
          torso: .45,
          head: .6
        }
      }),
      tail: 0,
      trails: true,
      out: minValue - .3,
      vary: 0,
      live: .3
    }
  } : {
    clip: Object.assign(contactsHelper2(text, value, take, options2), {
      dur
    }),
    take,
    tail,
    onTheRun: 0
  };
  return {
    ...x,
    ...value4,
    steps: undefined,
    live: .3,
    vary: {
      pose: .35,
      time: .3
    },
    suits: (first, second) => {
      if (w.run && !getMotion()?.acts.has(y)) {
        return 0;
      }
      const value5 = motionSmoothstep(1.1, 2, first.speed);
      return w.often * (w.run ? value5 : 1 - value5) * (x.suits?.(first, second) ?? 1);
    }
  };
}
function finishesHelper65(x, y, z = {}) {
  const {
    id,
    go
  } = finishesSettings21[x];
  const value = z.hold ?? .06;
  const value2 = x === "two" ? .33 : .29;
  const value3 = value2 + .13;
  const value4 = y + (value2 - go) + value + .36;
  const value5 = z.down ?? 0;
  const value6 = z.bend ?? (x === "two" ? 12 : 16);
  const channelClip = createChannelClip(`wrists:${x}${y}${value}`, value4, {
    rw: [[0, [0, -34, 0]], [y * .42, [0, -56, 0]], [y, [0, -22, 0]], [y + .055, [0, 38, 0], "hit"], [y + .16 + value, [0, 44, 0]], [y + .36 + value, [0, 12, 0]], [value4, [0, 4, 0]]],
    lw: [[0, [0, -34, 0]], [y * .42, [0, -56, 0]], [y, [0, -22, 0]], [y + .06, [0, 34, 0], "hit"], [y + .14 + value, [0, 40, 0]], [y + .33 + value, [0, 10, 0]], [value4, [0, 4, 0]]],
    rf: [[0, [12, -22]], [y + .05, [2, -32]], [y + .18 + value, [10, -22]], [y + .4 + value, [26, -4]]],
    lf: [[0, [12, -22]], [y + .05, [2, -32]], [y + .16 + value, [10, -22]], [y + .37 + value, [26, -4]]]
  }, {
    base: finishesSettings22
  });
  const float64Array = new Float64Array(makePose({}).length);
  return {
    clip: contactsHelper2(`arms:${x}${y}${value}${value5}${value6}${z.mirror ? "~" : ""}`, value4, contactsHelper1(id, [[.005, 0], [go, y], [value2, y + (value2 - go) + value], [value3, y + (value3 - go) + value + .03], [value3 + .2, y + (value3 - go) + value + .23]], !!z.mirror), {
      base: finishesSettings22,
      own: finishesTable8,
      shape: (first, second) => {
        sampleKeyframes(channelClip, second, float64Array);
        for (const item of [leftArm, rightArm]) {
          for (let index = wristYaw; index < claviclePitch; index++) {
            first[item + index] = float64Array[item + index];
          }
          const value7 = motionSmoothstep(.5 * y, y + .03, second) * (1 - motionSmoothstep(y + value + .06, y + value + .22, second));
          first[item + elbowBend] = motionLerp(first[item + elbowBend], value6, value7 * .8);
        }
      }
    }),
    of: [leftArm, rightArm],
    home: [y + (value2 - go) + value + .05, value4],
    chest: z.chest ?? 1,
    down: z.down
  };
}
const finishesHelper66 = (first, second) => createChannelClip("arms:push", second, {
  R: [[0, [26, 34, -30, 122]], [first * .45, [26, 50, -14, 138], "out"], [first, [80, 18, -8, 16], "whip"], [first + .055, [92, 18, -6, 3], "out"], [first + .18, [88, 20, -6, 8]], [first + .36, [50, 18, 0, 30]], [second, [14, 14, 0, 32]]],
  rw: [[0, [40, -40, 0]], [first * .45, [66, -66, 0]], [first, [84, -40, 0]], [first + .05, [90, 46, 0], "hit"], [first + .2, [88, 52, 0]], [first + .42, [40, 10, 0]], [second, [20, 4, 0]]],
  rf: [[0, [12, -22]], [first + .05, [4, -28]], [first + .22, [16, -16]], [first + .5, [26, -4]]],
  rc: [[0, [0, -4]], [first * .45, [6, -11]], [first + .03, [4, 18]], [first + .2, [4, 12]], [first + .42, [0, 0]]]
});
const finishesHelper67 = (first, second) => ({
  rw: [[0, [40, -48, 0]], [first * .7, [50, -64, 0]], [first, [60, -24, 0]], [first + .045, [70, 44, 0], "hit"], [first + .2, [70, 50, 0]], [first + .45, [40, 12, 0]], [second, [20, 4, 0]]],
  rf: [[0, [12, -22]], [first, [6, -26]], [first + .1, [22, -10]], [second, [28, -2]]],
  lw: [[0, [20, -14, 0]], [first, [10, -10, 0]], [second, [14, 4, 0]]],
  lf: [[0, [18, -14]], [first, [12, -18]], [second, [28, -2]]]
});
const finishesHelper68 = (first, second) => ({
  rw: [[0, [-30, -34, 0]], [first * .7, [-40, -40, 0]], [first, [-50, -10, 0]], [first + .05, [-50, 34, 0], "hit"], [first + .22, [-40, 36, 0]], [first + .5, [0, 8, 0]], [second, [14, 4, 0]]],
  rf: [[0, [14, -20]], [first, [8, -26]], [first + .12, [18, -14]], [second, [28, -2]]],
  lw: [[0, [20, -14, 0]], [first, [14, -4, 0]], [second, [14, 4, 0]]],
  lf: [[0, [18, -14]], [first, [24, -6]], [second, [28, -2]]]
});
const finishesHelper69 = (first, second) => ({
  rw: [[0, [40, -40, 0]], [first * .6, [60, -70, 0]], [first, [70, -44, 0]], [first + .05, [76, 52, 0], "hit"], [first + .3, [76, 62, 0]], [first + .6, [70, 50, 0]], [first + .95, [30, 8, 0]], [second, [20, 4, 0]]],
  rf: [[0, [14, -20]], [first, [2, -30]], [first + .12, [20, -12]], [first + .6, [24, -8]], [second, [28, -2]]],
  lw: [[0, [40, -10, 0]], [first * .8, [50, -20, 0]], [first + .1, [46, -26, 0]], [first + .6, [30, -6, 0]], [second, [14, 4, 0]]],
  lf: [[0, [12, -22]], [first + .3, [10, -24]], [second, [28, -2]]]
});
const finishesTable9 = [.62, .05, -.78];
const finishesTable10 = [.9, .05, .1];
const finishesLimit3 = 1.6;
const finishesHelper70 = value => 1 - .7 * value.oppNear;
const finishesHelper71 = (first, second) => motionClamp(first.oppSide * second, 0, 1) * first.oppNear;
const finishesHelper72 = value => {
  const items = [false, true];
  const apply = value2 => value2 ? "~" : "";
  const release = finishesResult32.chest.release;
  const chest = [];
  const apply2 = value2 => [heldBallKey(0, "r2", {
    m: finishesTable10
  }), heldBallKey(value2 * .5, "r2", {
    m: finishesTable9
  }), heldBallKey(value2, "r2", {
    m: finishesTable9
  })];
  for (const item of items) {
    chest.push(finishesHelper63("chest", `chest:two${apply(item)}`, "two", {
      arms: finishesHelper65("two", release, {
        mirror: item
      }),
      turn: .7,
      bow: 8,
      sink: 2,
      flip: item,
      ball: apply2(release),
      suits: () => 2.4
    }));
    chest.push(finishesHelper63("chest", `chest:wide${apply(item)}`, "wide", {
      arms: finishesHelper65("wide", release, {
        mirror: item,
        hold: .1
      }),
      turn: .7,
      bow: 7,
      sink: 1,
      flip: item,
      ball: apply2(release),
      suits: () => 2.2
    }));
    for (const [item2, item3, item4, bow, hold, sink] of [["walk", "two", 2.4, 10, .1, 1], ["step", "wide", .9, 14, .12, 5], ["long", "two", .9, 14, .16, 5], ["low", "wide", 1.2, 8, .12, 0]]) {
      chest.push(finishesHelper63("chest", `chest:${item2}${apply(item)}`, item2, {
        arms: finishesHelper65(item3, release, {
          mirror: item !== (item2 === "long"),
          hold
        }),
        turn: .45,
        bow,
        sink,
        flip: item,
        ball: apply2(release),
        suits: () => item4
      }));
    }
    for (const item5 of ["two", "wide"]) {
      chest.push(finishesHelper63("chest", `chest:${item5}>${apply(item)}`, item5, {
        arms: finishesHelper65(item5, release, {
          mirror: item,
          hold: item5 === "two" ? .12 : .05
        }),
        turn: .6,
        bow: 10,
        flip: item,
        run: true,
        ball: apply2(release),
        suits: () => 2.6
      }));
    }
  }
  const arms = {
    clip: finishesHelper66(release, finishesLimit3),
    of: [rightArm],
    home: [release + .15, release + .5]
  };
  for (const item6 of ["step", "whip"]) {
    chest.push(finishesHelper63("chest", `chest:push:${item6}`, item6, {
      arms,
      turn: .8,
      ball: [heldBallKey(0, "r2", {
        m: finishesTable10
      }), heldBallKey(release * .6, "r"), heldBallKey(release, "r")],
      suits: (first, second) => (.8 + .8 * second.quirk("push")) * (1 + finishesHelper71(first, 1))
    }));
  }
  const release2 = finishesResult32.bounce.release;
  const bounce = [];
  for (const item7 of items) {
    for (const [item8, item9, item10, bow2, hold2, sink2] of [["two", "two", 1.6, 18, .12, 5], ["wide", "wide", 1.8, 16, .12, 4], ["walk", "two", 1.8, 18, .12, 4], ["low", "wide", 2.2, 6, .16, 0]]) {
      bounce.push(finishesHelper63("bounce", `bounce:${item8}${apply(item7)}`, item8, {
        arms: finishesHelper65(item9, release2, {
          mirror: item7,
          hold: hold2,
          down: 34
        }),
        turn: .5,
        bow: bow2,
        sink: sink2,
        flip: item7,
        ball: apply2(release2),
        suits: () => item10
      }));
    }
    for (const item11 of ["two", "wide"]) {
      bounce.push(finishesHelper63("bounce", `bounce:${item11}>${apply(item7)}`, item11, {
        arms: finishesHelper65(item11, release2, {
          mirror: item7,
          hold: .08,
          down: 34
        }),
        turn: .6,
        bow: 16,
        flip: item7,
        run: true,
        ball: apply2(release2),
        suits: () => 2.4
      }));
    }
  }
  const release3 = finishesResult32.over.release;
  const over = [];
  for (const [item12, item13] of [["long", 1.2], ["whip", 1], ["over", 1], ["step", 1], ["arm", 1]]) {
    for (const run of items) {
      over.push(finishesHelper63("over", `over:${item12}${run ? ">" : ""}`, item12, {
        score: finishesHelper67(release3, finishesLimit3),
        run,
        ball: [heldBallKey(0, "r2", {
          m: finishesTable10
        }), heldBallKey(release3 * .4, "r"), heldBallKey(release3, "r")],
        suits: () => 2 * item13
      }));
    }
  }
  for (const [item14, fold, sink3] of [["long", 46, 6], ["whip", 38, 6], ["step", 50, 6]]) {
    for (const run2 of items) {
      over.push(finishesHelper63("over", `over:heave:${item14}${run2 ? ">" : ""}`, item14, {
        run: run2,
        score: finishesHelper67(release3, finishesLimit3),
        bow: -6,
        fold,
        sink: sink3,
        turn: 1.25,
        ball: [heldBallKey(0, "r2", {
          m: finishesTable10
        }), heldBallKey(release3 * .4, "r"), heldBallKey(release3, "r")],
        suits: value2 => 9 * motionSmoothstep(11.5, 14, value2.hoop) * motionSmoothstep(7.6, 9, value2.to),
        more: {
          face: [[0, "grit"], [.5, "focus"]]
        }
      }));
    }
  }
  const release4 = finishesResult32.shovel.release;
  const shovel = [];
  for (const item15 of items) {
    for (const [item16, item17, item18, bow3, bend, down] of [["two", "two", 1.4, 8, 44, 24], ["wide", "wide", 1.4, 8, 48, 18], ["walk", "two", 1.6, 8, 40, 28], ["low", "wide", .6, 4, 40, 26]]) {
      shovel.push(finishesHelper63("shovel", `shovel:${item16}${apply(item15)}`, item16, {
        arms: finishesHelper65(item17, release4, {
          mirror: item15,
          hold: .02,
          bend,
          down
        }),
        turn: .6,
        bow: bow3,
        sink: 2,
        flip: item15,
        ball: apply2(release4),
        suits: () => item18
      }));
    }
    for (const item19 of ["two", "wide"]) {
      shovel.push(finishesHelper63("shovel", `shovel:${item19}>${apply(item15)}`, item19, {
        arms: finishesHelper65(item19, release4, {
          mirror: item15,
          hold: .02,
          bend: 44,
          down: 24
        }),
        turn: .7,
        bow: 8,
        flip: item15,
        run: true,
        ball: apply2(release4),
        suits: () => 1.2
      }));
    }
  }
  for (const run3 of items) {
    shovel.push(finishesHelper63("shovel", `shovel:under${run3 ? ">" : ""}`, "under", {
      score: finishesHelper68(release4, finishesLimit3),
      run: run3,
      ball: [heldBallKey(0, "r2", {
        m: finishesTable10
      }), heldBallKey(release4 * .4, "r"), heldBallKey(release4, "r")],
      suits: (first, second) => (3 + 2 * second.quirk("under")) * (1 - .8 * second.style.heavy)
    }));
  }
  const release5 = finishesResult32.lob.release;
  const lob = [];
  for (const run4 of items) {
    lob.push(finishesHelper63("lob", `lob:under${run4 ? ">" : ""}`, "under", {
      score: finishesHelper68(release5, finishesLimit3),
      run: run4,
      ball: [heldBallKey(0, "r2", {
        m: finishesTable10
      }), heldBallKey(release5 * .4, "r"), heldBallKey(release5, "r")],
      suits: (first, second) => 1.4 * finishesHelper70(first) * (1 - .8 * second.style.heavy)
    }));
  }
  for (const [item20, item21, lift] of [["set", 1.6, 16], ["free", 1.2, 18], ["square", 1.6, 14], ["rhythm", 1.6, 14], ["walkin", 1.6, 14]]) {
    for (const run5 of items) {
      lob.push(finishesHelper63("lob", `lob:${item20}${run5 ? ">" : ""}`, item20, {
        score: finishesHelper69(release5, finishesLimit3),
        run: run5,
        lift,
        ball: [heldBallKey(0, "r2", {
          m: finishesTable10
        }), heldBallKey(release5 * .8, "r2", {
          m: finishesTable10
        }), heldBallKey(release5, "r")],
        suits: () => item21,
        more: {
          face: "grin"
        }
      }));
    }
  }
  return {
    chest,
    bounce,
    over,
    shovel,
    lob
  };
};
const finishesResult33 = Object.fromEntries(passes.map(record => [record.id, record]));
const finishesSettings23 = {
  hip: [0, -8, -1],
  pel: [12, 4, 0],
  sp: [9, -2, 0],
  hd: [0, 0, 0],
  L: [26, 28, -36, 112],
  R: [26, 28, -36, 112],
  lw: [30, -30, 0],
  rw: [30, -30, 0],
  lf: [14, -20],
  rf: [14, -20],
  lc: [0, -4],
  rc: [0, -4]
};
const finishesLimit4 = .3;
const finishesSettings24 = {
  chest: .13,
  bounce: .14,
  over: .17,
  shovel: .12,
  back: .18,
  nolook: .14,
  elbow: .26,
  lob: .17
};
const finishesHelper73 = (value, value2, value3, items, value4 = {}) => {
  const {
    dur,
    release
  } = finishesResult33[value];
  const tail = value4.tail ?? finishesLimit4;
  const value5 = finishesSettings24[value];
  const apply = value7 => value7 < value5 ? value7 * release / value5 : value7 + release - value5;
  const value6 = Object.fromEntries(Object.entries(value3).map(([item, items2]) => [item, items2.map(([item2, ...item3]) => [apply(item2), ...item3])]));
  const steps = (value4.steps ?? [createScriptedStep("L", 0, .13, 8, 22, 0, 4), createScriptedStep("R", .4, .55, -9, 9, 0, 4)]).map(item => ({
    ...item,
    t0: apply(item.t0),
    t1: apply(item.t1)
  }));
  return {
    clip: {
      ...createChannelClip(value2, dur + tail, value6, {
        base: finishesSettings23
      }),
      dur
    },
    track: compileBallPath(items.map(item => ({
      ...item,
      t: apply(item.t)
    }))),
    release,
    onTheRun: .6,
    face: "focus",
    tail,
    ...value4,
    steps
  };
};
const finishesHelper74 = value => 1 - motionSmoothstep(1.5, 3.2, value.speed);
const finishesSettings25 = {
  n: [-.6, 0, -.8],
  m: [.6, 0, -.8]
};
const finishesResult34 = finishesHelper73("chest", "chest:snap", {
  hip: [[0, [0, -8, -1]], [.045, [0, -10, -4], "out"], [.13, [0, -9, 5]], [.21, [0, -11, 8]], [.36, [0, -10, 7]], [.52, [0, -7, 1]], [.64, [0, -6, 0]]],
  pel: [[0, [12, 4, 0]], [.05, [8, 6, 0], "out"], [.14, [22, -2, 0]], [.22, [27, -4, 0]], [.38, [22, -2, 0]], [.64, [10, 0, 0]]],
  sp: [[0, [9, -2, 0]], [.055, [2, -4, 0], "out"], [.15, [14, 4, 0]], [.24, [18, 6, 0]], [.4, [13, 4, 0]], [.64, [7, 0, 0]]],
  L: [[0, [26, 28, -36, 112]], [.05, [12, 32, -40, 126], "out"], [.13, [110, 4, -10, 12], "whip"], [.19, [114, 12, -12, 4], "out"], [.35, [110, 18, -12, 8]], [.48, [62, 24, -8, 30]], [.64, [20, 22, 0, 40]]],
  R: [[0, [26, 28, -36, 112]], [.05, [12, 32, -40, 126], "out"], [.13, [112, 2, -10, 9], "whip"], [.19, [116, 9, -12, 3], "out"], [.37, [114, 14, -12, 6]], [.51, [60, 22, -8, 32]], [.64, [22, 22, 0, 42]]],
  lw: [[0, [30, -30, 0]], [.05, [34, -50, 0]], [.13, [84, -20, 0]], [.19, [104, 36, 0]], [.36, [100, 44, 0]], [.52, [50, 10, 0]], [.64, [20, 4, 0]]],
  rw: [[0, [30, -30, 0]], [.05, [34, -50, 0]], [.13, [84, -20, 0]], [.19, [104, 36, 0]], [.38, [100, 46, 0]], [.54, [50, 10, 0]], [.64, [20, 4, 0]]],
  lf: [[0, [14, -20]], [.19, [4, -30]], [.36, [8, -24]], [.64, [24, -4]]],
  rf: [[0, [14, -20]], [.19, [4, -30]], [.38, [8, -24]], [.64, [24, -4]]],
  lc: [[0, [0, -4]], [.05, [2, -9]], [.15, [2, 14]], [.34, [2, 10]], [.55, [0, 0]]],
  rc: [[0, [0, -4]], [.05, [2, -9]], [.15, [2, 14]], [.36, [2, 10]], [.55, [0, 0]]]
}, [ballKey(0, "RL", [0, 60, 16], {
  n: [-.9, .1, -.35],
  m: [.9, .1, -.35]
}), ballKey(.05, "RL", [0, 66, 12], {
  n: [-.8, -.1, -.6],
  m: [.8, -.1, -.6]
}), ballKey(.14, "RL", [0, 73, 50], finishesSettings25)]);
const finishesResult35 = finishesHelper73("chest", "chest:push", {
  hip: [[0, [-1, -8, -1]], [.05, [-3, -11, -5], "out"], [.13, [1, -8, 6]], [.22, [3, -9, 9]], [.38, [2, -8, 7]], [.64, [0, -6, 0]]],
  pel: [[0, [10, -6, 0]], [.055, [6, -22, -4], "out"], [.14, [16, 14, 4]], [.23, [20, 26, 5]], [.38, [16, 20, 3]], [.64, [9, 2, 0]]],
  sp: [[0, [7, -8, 0]], [.06, [0, -22, -6], "out"], [.15, [8, 12, 6]], [.25, [11, 22, 7]], [.4, [8, 16, 4]], [.64, [6, 0, 0]]],
  R: [[0, [30, 30, -30, 116]], [.055, [34, 46, -10, 134], "out"], [.13, [100, 24, -6, 12], "whip"], [.19, [82, 56, -4, 3], "out"], [.38, [84, 48, -4, 5]], [.5, [58, 26, 0, 26]], [.64, [18, 18, 0, 34]]],
  rw: [[0, [30, -30, 0]], [.055, [60, -62, 0]], [.12, [84, -46, 0]], [.18, [92, 48, 0], "hit"], [.38, [90, 56, 0]], [.64, [20, 4, 0]]],
  rf: [[0, [14, -20]], [.19, [6, -26]], [.4, [14, -18]], [.64, [24, -4]]],
  rc: [[0, [0, -4]], [.055, [6, -10]], [.15, [4, 18]], [.38, [4, 14]], [.6, [0, 0]]],
  L: [[0, [40, 20, -36, 104]], [.05, [56, 16, -40, 100]], [.13, [40, 40, -20, 92]], [.23, [-20, 44, -6, 98]], [.38, [-16, 38, -6, 84]], [.64, [12, 18, 0, 44]]],
  lf: [[0, [14, -20]], [.23, [44, 6]], [.64, [24, -4]]]
}, [ballKey(0, "R", [-5, 60, 17], {
  n: [-.75, 0, -.6]
}), ballKey(.055, "R", [-10, 72, 12], {
  n: [-.4, -.3, -.85]
}), ballKey(.14, "R", [-5, 80, 49], {
  n: [-.05, -.2, -.98]
})], {
  steps: [createScriptedStep("R", 0, .13, -7, 24, -4, 4), createScriptedStep("L", .4, .55, 9, 10, 4, 4)],
  suits: (first, second) => .5 + .9 * second.quirk("push") + .9 * motionSmoothstep(2, 4, first.speed)
});
const finishesResult36 = finishesHelper73("chest", "chest:sling", {
  hip: [[0, [-2, -9, -2]], [.05, [-6, -13, -4], "out"], [.13, [2, -10, 5]], [.22, [6, -12, 7]], [.38, [5, -11, 5]], [.64, [0, -6, 0]]],
  pel: [[0, [12, -16, -2]], [.055, [14, -36, -6], "out"], [.14, [18, 4, 2]], [.24, [20, 22, 7]], [.4, [16, 18, 5]], [.64, [10, 2, 0]]],
  sp: [[0, [9, -16, -2]], [.065, [12, -36, -6], "out"], [.15, [12, 6, 2]], [.26, [12, 20, 8]], [.42, [10, 16, 5]], [.64, [7, 0, 0]]],
  R: [[0, [10, 30, -20, 100]], [.055, [-20, 34, -20, 96], "out"], [.13, [94, 10, -16, 22], "whip"], [.2, [94, 34, -24, 5], "out"], [.38, [96, 22, -24, 9]], [.53, [52, 14, -10, 34]], [.64, [18, 20, 0, 38]]],
  L: [[0, [44, -6, -50, 92]], [.055, [50, -26, -60, 74], "out"], [.13, [106, -4, -14, 20], "whip"], [.2, [104, -20, -14, 7], "out"], [.36, [102, -12, -12, 10]], [.5, [56, 14, 0, 34]], [.64, [20, 22, 0, 40]]],
  rw: [[0, [20, -30, 0]], [.13, [80, -20, 0]], [.19, [98, 40, 0], "hit"], [.38, [96, 44, 0]], [.6, [24, 4, 0]]],
  lw: [[0, [20, -20, 0]], [.13, [80, -20, 0]], [.19, [98, 36, 0], "hit"], [.36, [96, 40, 0]], [.6, [24, 4, 0]]],
  rf: [[0, [14, -20]], [.2, [4, -30]], [.64, [24, -4]]],
  lf: [[0, [14, -20]], [.2, [4, -30]], [.64, [24, -4]]],
  rc: [[0, [0, -6]], [.15, [2, 16]], [.38, [2, 12]], [.6, [0, 0]]],
  lc: [[0, [0, 6]], [.15, [2, 10]], [.38, [2, 6]], [.6, [0, 0]]]
}, [ballKey(0, "RL", [-10, 57, 14], {
  n: [-.9, .1, -.35],
  m: [.8, .3, .2]
}), ballKey(.05, "RL", [-23, 55, 4], {
  n: [-.65, .1, -.75],
  m: [.7, .35, .6]
}), ballKey(.14, "RL", [-2, 68, 50], finishesSettings25)], {
  steps: [createScriptedStep("L", .02, .15, 12, 24, 8, 4), createScriptedStep("R", .38, .54, -9, 10, 0, 4)],
  suits: (first, second) => (.35 + 1.1 * second.quirk("sling")) * (.35 + .65 * finishesHelper74(first))
});
const finishesResult37 = finishesHelper73("chest", "chest:hop", {
  hip: [[0, [0, -11, -1]], [.04, [0, -15, -2], "out"], [.12, [0, -3, 2]], [.2, [0, -.5, 3]], [.28, [0, -5, 2]], [.37, [0, -14, -1], "out"], [.5, [0, -9, -1]], [.64, [0, -6, 0]]],
  pel: [[0, [15, 2, 0]], [.045, [20, 2, 0], "out"], [.13, [2, 0, 0]], [.23, [-3, 0, 0]], [.37, [19, 0, 0]], [.52, [13, 0, 0]], [.64, [9, 0, 0]]],
  sp: [[0, [11, 0, 0]], [.055, [16, 0, 0], "out"], [.14, [-2, 0, 0]], [.25, [-5, 0, 0]], [.39, [13, 0, 0]], [.64, [7, 0, 0]]],
  L: [[0, [26, 28, -36, 112]], [.05, [24, 26, -36, 118], "out"], [.13, [112, 6, -10, 12], "whip"], [.2, [112, 20, -10, 3], "out"], [.3, [96, 48, -6, 10]], [.42, [50, 66, 0, 26]], [.54, [22, 46, 6, 44]], [.64, [18, 26, 0, 44]]],
  R: [[0, [26, 28, -36, 112]], [.05, [24, 26, -36, 118], "out"], [.13, [114, 4, -10, 10], "whip"], [.2, [114, 17, -10, 3], "out"], [.31, [100, 44, -6, 10]], [.43, [52, 64, 0, 26]], [.53, [24, 46, 6, 44]], [.64, [18, 26, 0, 44]]],
  lw: [[0, [30, -30, 0]], [.13, [84, -26, 0]], [.19, [100, 34, 0]], [.32, [90, 20, 0]], [.5, [20, -20, 0]], [.64, [16, 0, 0]]],
  rw: [[0, [30, -30, 0]], [.13, [84, -26, 0]], [.19, [100, 34, 0]], [.32, [90, 20, 0]], [.5, [20, -20, 0]], [.64, [16, 0, 0]]],
  lf: [[0, [14, -20]], [.19, [2, -32]], [.42, [6, -28]], [.64, [22, -6]]],
  rf: [[0, [14, -20]], [.19, [2, -32]], [.42, [6, -28]], [.64, [22, -6]]],
  lc: [[0, [0, -4]], [.18, [8, 10]], [.4, [0, 0]]],
  rc: [[0, [0, -4]], [.18, [8, 10]], [.4, [0, 0]]]
}, [ballKey(0, "RL", [0, 58, 18], {
  n: [-.9, .1, -.35],
  m: [.9, .1, -.35]
}), ballKey(.055, "RL", [0, 64, 20], {
  n: [-.85, -.05, -.5],
  m: [.85, -.05, -.5]
}), ballKey(.14, "RL", [0, 79, 43], {
  n: [-.6, -.1, -.78],
  m: [.6, -.1, -.78]
})], {
  steps: [createScriptedStep("L", .06, .29, 10, 8, 4, 9, 20), createScriptedStep("R", .075, .31, -10, 6, -4, 9, 20)],
  suits: (first, second) => ({
    bounce: 1.4,
    loose: .9
  }[second.style.idle] ?? .25) * finishesHelper74(first)
});
const finishesResult38 = finishesHelper73("chest", "chest:flick", {
  hip: [[0, [2, -6, -1]], [.06, [3, -7, -2], "out"], [.14, [4, -5, 0]], [.4, [4, -4, 0]], [.64, [3, -4, 0]]],
  pel: [[0, [6, -6, -3]], [.06, [5, -10, -5], "out"], [.15, [6, 6, -6]], [.4, [4, 8, -6]], [.64, [4, 0, -4]]],
  sp: [[0, [3, -6, 3]], [.07, [1, -10, 4], "out"], [.16, [2, 10, 7]], [.42, [-1, 10, 7]], [.64, [2, 0, 4]]],
  hd: [[0, [0, 0, 0]], [.2, [-6, 0, -5]], [.5, [-7, 0, -5]], [.64, [-3, 0, -2]]],
  R: [[0, [36, 24, -26, 112]], [.06, [38, 30, -20, 122], "out"], [.13, [86, 8, -6, 32], "whip"], [.2, [94, 6, -4, 17], "out"], [.42, [92, 10, -2, 20]], [.54, [56, 14, 0, 34]], [.64, [16, 12, 0, 26]]],
  rw: [[0, [40, -34, 0]], [.07, [70, -58, 0]], [.13, [86, -30, 0]], [.19, [92, 62, 0], "hit"], [.42, [90, 68, 0]], [.56, [50, 20, 0]], [.64, [20, 6, 0]]],
  rf: [[0, [16, -16]], [.19, [16, -14]], [.42, [26, -6]], [.64, [28, 0]]],
  L: [[0, [40, 20, -36, 104]], [.09, [26, 18, -20, 74]], [.24, [2, 12, 0, 24]], [.64, [2, 10, 0, 18]]],
  lw: [[0, [20, -20, 0]], [.24, [14, 6, 0]]],
  lf: [[0, [14, -20]], [.24, [30, 2]]]
}, [ballKey(0, "R", [-6, 61, 18], {
  n: [-.7, 0, -.65]
}), ballKey(.06, "R", [-9, 69, 16], {
  n: [-.35, -.35, -.85]
}), ballKey(.14, "R", [-7, 74, 41], {
  n: [-.15, -.15, -.97]
})], {
  steps: [],
  suits: (first, second) => ({
    cool: 1.8,
    stoic: 1.5,
    loose: .7,
    proud: .6
  }[second.style.idle] ?? .12) * finishesHelper74(first) * (1 - .8 * first.oppNear)
});
const finishesResult39 = finishesHelper73("chest", "chest:fade", {
  hip: [[0, [0, -9, 0]], [.045, [0, -11, 2], "out"], [.13, [0, -6, -5]], [.23, [0, -6, -10]], [.35, [0, -10, -9]], [.5, [0, -9, -3]], [.64, [0, -7, 0]]],
  pel: [[0, [14, 4, 0]], [.045, [17, 4, 0], "out"], [.14, [-6, 2, 0]], [.24, [-14, 0, 0]], [.36, [-4, 0, 0]], [.5, [14, 0, 0]], [.64, [10, 0, 0]]],
  sp: [[0, [10, 0, 0]], [.15, [0, 0, 0]], [.26, [5, 0, 0]], [.5, [13, 0, 0]], [.64, [7, 0, 0]]],
  L: [[0, [26, 28, -36, 112]], [.05, [30, 26, -36, 116], "out"], [.13, [134, 6, -10, 12], "whip"], [.2, [144, 18, -12, 3], "out"], [.34, [128, 40, -8, 10]], [.48, [52, 48, 0, 34]], [.64, [20, 26, 0, 44]]],
  R: [[0, [26, 28, -36, 112]], [.05, [30, 26, -36, 116], "out"], [.13, [136, 4, -10, 10], "whip"], [.2, [146, 12, -12, 3], "out"], [.36, [138, 20, -10, 6]], [.5, [66, 36, 0, 32]], [.64, [20, 26, 0, 44]]],
  lw: [[0, [30, -30, 0]], [.13, [84, -26, 0]], [.19, [100, 34, 0]], [.36, [90, 30, 0]], [.6, [16, 0, 0]]],
  rw: [[0, [30, -30, 0]], [.13, [84, -26, 0]], [.19, [100, 34, 0]], [.38, [94, 36, 0]], [.6, [16, 0, 0]]],
  lf: [[0, [14, -20]], [.19, [2, -32]], [.4, [6, -28]], [.64, [22, -6]]],
  rf: [[0, [14, -20]], [.19, [2, -32]], [.4, [6, -28]], [.64, [22, -6]]]
}, [ballKey(0, "RL", [0, 61, 20], {
  n: [-.9, .1, -.35],
  m: [.9, .1, -.35]
}), ballKey(.05, "RL", [0, 68, 23], {
  n: [-.8, -.2, -.55],
  m: [.8, -.2, -.55]
}), ballKey(.14, "RL", [0, 78, 38], {
  n: [-.6, -.15, -.78],
  m: [.6, -.15, -.78]
})], {
  steps: [createScriptedStep("L", .07, .32, 9, 4, 6, 15, 10), createScriptedStep("R", .34, .48, -10, -9, -8, 4), createScriptedStep("L", .5, .62, 9, -2, 4, 4)],
  suits: value => .12 + 2.4 * value.oppNear * (1 - value.oppBack) * (1 - motionSmoothstep(1.5, 4, value.speed))
});
const finishesResult40 = finishesHelper73("bounce", "bounce:drill", {
  hip: [[0, [0, -9, -1]], [.05, [0, -12, -3], "out"], [.14, [0, -16, 5]], [.23, [0, -19, 8]], [.4, [0, -17, 7]], [.56, [0, -10, 1]], [.66, [0, -8, 0]]],
  pel: [[0, [12, 4, 0]], [.055, [12, 4, 0]], [.15, [28, 0, 0]], [.24, [34, 0, 0]], [.4, [30, 0, 0]], [.66, [12, 0, 0]]],
  sp: [[0, [9, -2, 0]], [.06, [6, -5, 0]], [.16, [19, 6, 0]], [.26, [24, 8, 0]], [.42, [19, 5, 0]], [.66, [8, 0, 0]]],
  hd: [[0, [0, 0, 0]], [.24, [-10, 0, 0]], [.66, [0, 0, 0]]],
  L: [[0, [26, 28, -36, 112]], [.05, [20, 30, -38, 118], "out"], [.14, [100, 4, -10, 24], "whip"], [.2, [106, 14, -10, 5], "out"], [.38, [100, 20, -10, 9]], [.52, [56, 26, -6, 36]], [.66, [22, 24, 0, 46]]],
  R: [[0, [26, 28, -36, 112]], [.05, [20, 30, -38, 118], "out"], [.14, [102, 2, -10, 20], "whip"], [.2, [108, 11, -10, 4], "out"], [.4, [102, 16, -10, 8]], [.54, [54, 24, -6, 38]], [.66, [22, 24, 0, 46]]],
  lw: [[0, [30, -30, 0]], [.14, [84, -14, 0]], [.2, [100, 40, 0]], [.4, [98, 44, 0]], [.62, [24, 4, 0]]],
  rw: [[0, [30, -30, 0]], [.14, [84, -14, 0]], [.2, [100, 40, 0]], [.42, [98, 44, 0]], [.62, [24, 4, 0]]],
  lf: [[0, [14, -20]], [.2, [4, -30]], [.66, [24, -4]]],
  rf: [[0, [14, -20]], [.2, [4, -30]], [.66, [24, -4]]],
  lc: [[0, [0, -4]], [.16, [-4, 12]], [.4, [-4, 10]], [.6, [0, 0]]],
  rc: [[0, [0, -4]], [.16, [-4, 12]], [.4, [-4, 10]], [.6, [0, 0]]]
}, [ballKey(0, "RL", [0, 58, 17], {
  n: [-.9, .2, -.3],
  m: [.9, .2, -.3]
}), ballKey(.05, "RL", [0, 62, 15], {
  n: [-.8, .2, -.5],
  m: [.8, .2, -.5]
}), ballKey(.15, "RL", [0, 49, 43], {
  n: [-.6, .5, -.65],
  m: [.6, .5, -.65]
})], {
  steps: [createScriptedStep("L", 0, .13, 8, 22, 0, 4), createScriptedStep("R", .42, .57, -9, 11, 0, 4, 20)]
});
const finishesResult41 = finishesHelper73("bounce", "bounce:wrap", {
  hip: [[0, [-1, -10, 0]], [.05, [-5, -13, -1], "out"], [.14, [6, -16, 5]], [.23, [10, -18, 6]], [.4, [8, -16, 5]], [.56, [2, -10, 1]], [.66, [0, -7, 0]]],
  pel: [[0, [14, -10, -2]], [.055, [14, -26, -6], "out"], [.15, [22, 4, 11]], [.25, [24, 18, 16]], [.42, [20, 12, 11]], [.66, [11, 0, 0]]],
  sp: [[0, [9, -8, 0]], [.06, [9, -20, -8], "out"], [.16, [14, 8, 13]], [.27, [15, 20, 17]], [.44, [12, 12, 10]], [.66, [7, 0, 0]]],
  R: [[0, [20, 34, -16, 90]], [.055, [16, 76, 0, 48], "out"], [.14, [74, 40, -6, 10], "whip"], [.21, [68, 50, -20, 3], "out"], [.4, [64, 36, -20, 8]], [.55, [42, 24, -6, 36]], [.66, [20, 22, 0, 44]]],
  rw: [[0, [30, -20, 0]], [.06, [40, -46, 0]], [.14, [60, -10, 0]], [.2, [82, 50, 0], "hit"], [.42, [74, 46, 0]], [.66, [20, 0, 0]]],
  rf: [[0, [14, -20]], [.2, [6, -28]], [.66, [24, -4]]],
  rc: [[0, [0, -4]], [.06, [2, -8]], [.18, [0, 16]], [.42, [0, 10]], [.6, [0, 0]]],
  L: [[0, [40, 22, -36, 100]], [.06, [54, 34, -20, 80]], [.15, [20, 68, 0, 40]], [.27, [-14, 84, 0, 20]], [.42, [0, 70, 0, 28]], [.66, [22, 24, 0, 46]]],
  lf: [[0, [14, -20]], [.27, [6, -28]], [.66, [24, -4]]]
}, [ballKey(0, "R", [-14, 54, 17], {
  n: [-.7, .5, -.4]
}), ballKey(.055, "R", [-25, 51, 13], {
  n: [-.7, .2, -.65]
}), ballKey(.15, "R", [-24, 38, 40], {
  n: [-.35, .55, -.75]
})], {
  steps: [createScriptedStep("L", 0, .14, 24, 17, 16, 5), createScriptedStep("R", .42, .58, -4, 6, 0, 4)],
  suits: (first, second) => .5 + .8 * second.quirk("wrap") + 1.6 * first.oppNear * (1 - first.oppBack)
});
const finishesResult42 = finishesHelper73("bounce", "bounce:skip", {
  hip: [[0, [-1, -9, 0]], [.06, [-2, -11, -1], "out"], [.15, [0, -13, 4]], [.25, [1, -14, 5]], [.42, [0, -10, 2]], [.6, [0, -7, 0]]],
  pel: [[0, [15, -8, -2]], [.06, [14, -18, -4], "out"], [.15, [24, 6, 0]], [.26, [26, 14, 2]], [.42, [18, 8, 0]], [.6, [12, 0, 0]]],
  sp: [[0, [9, -8, 0]], [.065, [7, -18, -4], "out"], [.16, [15, 8, 2]], [.28, [17, 16, 4]], [.44, [12, 8, 0]], [.6, [8, 0, 0]]],
  R: [[0, [16, 26, -10, 88]], [.06, [4, 34, -10, 106], "out"], [.15, [84, 18, -6, 16], "whip"], [.21, [92, 34, -8, 3], "out"], [.38, [86, 28, -8, 10]], [.52, [44, 20, 0, 40]], [.64, [22, 20, 0, 50]]],
  rw: [[0, [60, -20, 0]], [.06, [80, -50, 0]], [.15, [86, -10, 0]], [.2, [88, 56, 0], "hit"], [.4, [80, 50, 0]], [.62, [24, 4, 0]]],
  rf: [[0, [14, -20]], [.2, [6, -28]], [.62, [24, -4]]],
  rc: [[0, [0, -4]], [.17, [-4, 14]], [.42, [-2, 8]], [.6, [0, 0]]],
  L: [[0, [40, 22, -30, 100]], [.15, [50, 42, -10, 62]], [.3, [36, 50, 0, 50]], [.62, [24, 22, 0, 50]]]
}, [ballKey(0, "R", [-14, 54, 16], {
  n: [-.4, .8, -.3]
}), ballKey(.055, "R", [-18, 56, 12], {
  n: [-.3, .75, -.55]
}), ballKey(.16, "R", [-12, 41, 43], {
  n: [-.2, .7, -.65]
})], {
  suits: (first, second) => .4 + .5 * second.quirk("skip") + 1.4 * motionSmoothstep(1.5, 3.5, first.speed)
});
const finishesResult43 = finishesHelper73("bounce", "bounce:stoop", {
  hip: [[0, [0, -10, 0]], [.05, [3, -15, -2], "out"], [.14, [-6, -23, 5]], [.24, [-10, -27, 7]], [.4, [-8, -25, 6]], [.56, [-2, -13, 1]], [.66, [0, -8, 0]]],
  pel: [[0, [14, -6, 0]], [.055, [18, -20, 2], "out"], [.15, [29, -2, -9]], [.26, [33, 10, -13]], [.42, [29, 7, -9]], [.66, [12, 0, 0]]],
  sp: [[0, [9, -6, 0]], [.06, [13, -22, -2], "out"], [.16, [20, 2, -11]], [.28, [21, 16, -14]], [.44, [15, 10, -8]], [.66, [8, 0, 0]]],
  hd: [[0, [0, 0, 0]], [.24, [-12, 0, 8]], [.44, [-10, 0, 6]], [.66, [0, 0, 0]]],
  R: [[0, [18, 30, -12, 80]], [.055, [-8, 44, -8, 66], "out"], [.14, [84, 26, -8, 14], "whip"], [.21, [104, 20, -14, 4], "out"], [.4, [98, 18, -14, 9]], [.54, [52, 22, -4, 36]], [.66, [20, 22, 0, 44]]],
  rw: [[0, [40, -20, 0]], [.055, [40, -50, 0]], [.14, [66, -10, 0]], [.2, [84, 50, 0], "hit"], [.42, [76, 46, 0]], [.66, [20, 0, 0]]],
  rf: [[0, [14, -20]], [.2, [6, -28]], [.66, [24, -4]]],
  rc: [[0, [0, -4]], [.055, [2, -9]], [.18, [-2, 16]], [.42, [-2, 10]], [.6, [0, 0]]],
  L: [[0, [40, 24, -34, 96]], [.06, [40, 40, -16, 72]], [.15, [-10, 72, 0, 32]], [.27, [-44, 80, 0, 12]], [.42, [-30, 68, 0, 22]], [.66, [20, 24, 0, 46]]],
  lf: [[0, [14, -20]], [.27, [6, -28]], [.66, [24, -4]]]
}, [ballKey(0, "R", [-16, 51, 15], {
  n: [-.6, .6, -.4]
}), ballKey(.055, "R", [-29, 41, 6], {
  n: [-.5, .25, -.82]
}), ballKey(.105, "R", [-31, 33, 26], {
  n: [-.45, .3, -.84]
}), ballKey(.15, "R", [-21, 28, 43], {
  n: [-.25, .4, -.88]
})], {
  steps: [createScriptedStep("R", 0, .14, -25, 9, -20, 5), createScriptedStep("R", .42, .58, -10, 5, -4, 4)],
  suits: (first, second) => (.35 + 1.1 * second.quirk("stoop") + .9 * first.oppNear) * (.2 + .8 * finishesHelper74(first)) * (1 - .5 * second.style.heavy)
});
const finishesResult44 = finishesHelper73("bounce", "bounce:bang", {
  hip: [[0, [0, -9, -1]], [.06, [0, -3, -1], "out"], [.14, [0, -10, 3]], [.22, [0, -19, 4]], [.38, [0, -18, 3]], [.54, [0, -10, 0]], [.66, [0, -8, 0]]],
  pel: [[0, [11, 2, 0]], [.06, [0, 0, 0], "out"], [.15, [20, 0, 0]], [.25, [35, 0, 0]], [.4, [31, 0, 0]], [.66, [12, 0, 0]]],
  sp: [[0, [7, 0, 0]], [.07, [-12, 0, 0], "out"], [.16, [16, 0, 0]], [.27, [30, 0, 0]], [.42, [24, 0, 0]], [.66, [8, 0, 0]]],
  hd: [[0, [0, 0, 0]], [.26, [-16, 0, 0]], [.44, [-14, 0, 0]], [.66, [0, 0, 0]]],
  L: [[0, [66, 16, -28, 104]], [.075, [130, 22, -12, 94], "out"], [.145, [116, 6, -10, 24], "whip"], [.21, [84, 12, -8, 5], "out"], [.34, [64, 34, -4, 12]], [.48, [44, 46, 0, 30]], [.66, [20, 26, 0, 46]]],
  R: [[0, [66, 16, -28, 104]], [.075, [130, 22, -12, 94], "out"], [.145, [118, 4, -10, 22], "whip"], [.21, [86, 9, -8, 4], "out"], [.36, [64, 30, -4, 12]], [.5, [44, 44, 0, 32]], [.66, [20, 26, 0, 46]]],
  lw: [[0, [50, -26, 0]], [.065, [76, -44, 0]], [.14, [86, 16, 0]], [.2, [94, 58, 0], "hit"], [.38, [88, 40, 0]], [.62, [22, 4, 0]]],
  rw: [[0, [50, -26, 0]], [.065, [76, -44, 0]], [.14, [86, 16, 0]], [.2, [94, 58, 0], "hit"], [.4, [88, 40, 0]], [.62, [22, 4, 0]]],
  lf: [[0, [14, -20]], [.2, [4, -30]], [.66, [24, -4]]],
  rf: [[0, [14, -20]], [.2, [4, -30]], [.66, [24, -4]]],
  lc: [[0, [2, 0]], [.065, [12, -6]], [.18, [-6, 12]], [.4, [-4, 8]], [.6, [0, 0]]],
  rc: [[0, [2, 0]], [.065, [12, -6]], [.18, [-6, 12]], [.4, [-4, 8]], [.6, [0, 0]]]
}, [ballKey(0, "R", [-8, 59, 20], {
  n: [-.9, .1, -.35]
}), ballKey(.058, "RL", [-1, 75, 25], {
  n: [-.88, .15, -.4],
  m: [.88, .15, -.4]
}), ballKey(.094, "RL", [0, 82, 28], {
  n: [-.8, .5, -.3],
  m: [.8, .5, -.3]
}), ballKey(.15, "RL", [0, 63, 44], {
  n: [-.6, .65, -.45],
  m: [.6, .65, -.45]
})], {
  steps: [createScriptedStep("L", .03, .17, 12, 11, 6, 6, 14), createScriptedStep("R", .045, .185, -12, 8, -6, 6, 14)],
  face: "grit",
  suits: (first, second) => (.35 + 1.1 * second.quirk("bang") + .5 * second.style.heavy) * finishesHelper74(first) * (1 - .6 * first.oppNear)
});
const finishesResult45 = finishesHelper73("over", "over:crown", {
  hip: [[0, [0, -8, -1]], [.075, [0, -8, -5], "out"], [.17, [0, -5, 4]], [.27, [0, -9, 9]], [.44, [0, -10, 8]], [.6, [0, -7, 1]], [.72, [0, -6, 0]]],
  pel: [[0, [10, 2, 0]], [.075, [-6, 2, 0], "out"], [.17, [10, 0, 0]], [.28, [28, 0, 0]], [.44, [26, 0, 0]], [.72, [9, 0, 0]]],
  sp: [[0, [6, 0, 0]], [.085, [-15, 0, 0], "out"], [.18, [8, 0, 0]], [.3, [26, 0, 0]], [.46, [20, 0, 0]], [.72, [7, 0, 0]]],
  hd: [[0, [0, 0, 0]], [.1, [6, 0, 0]], [.3, [-12, 0, 0]], [.72, [0, 0, 0]]],
  L: [[0, [88, 14, -26, 104]], [.085, [160, 18, 0, 88], "out"], [.17, [154, 8, -4, 14], "whip"], [.24, [136, 14, -4, 5]], [.38, [104, 18, -4, 8]], [.54, [50, 24, 0, 30]], [.72, [18, 22, 0, 42]]],
  R: [[0, [88, 14, -26, 104]], [.085, [160, 18, 0, 88], "out"], [.17, [156, 8, -4, 12], "whip"], [.24, [140, 12, -4, 4]], [.4, [108, 14, -4, 7]], [.56, [50, 22, 0, 32]], [.72, [18, 22, 0, 42]]],
  lw: [[0, [60, -30, 0]], [.085, [80, -46, 0]], [.17, [86, 10, 0]], [.23, [92, 52, 0], "hit"], [.42, [90, 50, 0]], [.66, [20, 4, 0]]],
  rw: [[0, [60, -30, 0]], [.085, [80, -46, 0]], [.17, [86, 10, 0]], [.23, [92, 52, 0], "hit"], [.44, [90, 50, 0]], [.66, [20, 4, 0]]],
  lf: [[0, [14, -20]], [.24, [8, -24]], [.7, [24, -4]]],
  rf: [[0, [14, -20]], [.24, [8, -24]], [.7, [24, -4]]],
  lc: [[0, [4, 0]], [.085, [12, -8]], [.2, [8, 12]], [.42, [2, 10]], [.66, [0, 0]]],
  rc: [[0, [4, 0]], [.085, [12, -8]], [.2, [8, 12]], [.42, [2, 10]], [.66, [0, 0]]]
}, [ballKey(0, "R", [-8, 63, 21], {
  n: [-.9, 0, -.35]
}), ballKey(.05, "RL", [-2, 84, 21], {
  n: [-.9, 0, -.3],
  m: [.9, 0, -.3]
}), ballKey(.105, "RL", [0, 102, 13], {
  n: [-.85, -.3, -.3],
  m: [.85, -.3, -.3]
}), ballKey(.18, "RL", [0, 107, 36], {
  n: [-.7, -.1, -.7],
  m: [.7, -.1, -.7]
})], {
  steps: [createScriptedStep("L", .02, .17, 8, 26, 0, 4), createScriptedStep("R", .44, .6, -9, 12, 0, 4)]
});
const finishesResult46 = finishesHelper73("over", "over:bolt", {
  hip: [[0, [-1, -8, -2]], [.075, [-4, -11, -7], "out"], [.17, [1, -8, 5]], [.28, [4, -11, 10]], [.44, [3, -10, 8]], [.6, [0, -7, 2]], [.72, [0, -6, 0]]],
  pel: [[0, [8, -20, 0]], [.075, [2, -48, -4], "out"], [.165, [10, -4, 3]], [.27, [22, 28, 6]], [.44, [22, 24, 4]], [.72, [9, 0, 0]]],
  sp: [[0, [4, -18, -2]], [.085, [-8, -34, -8], "out"], [.175, [2, 0, 6]], [.29, [20, 28, 9]], [.46, [17, 22, 4]], [.72, [7, 0, 0]]],
  R: [[0, [60, 50, 0, 112]], [.085, [92, 86, 20, 112], "out"], [.17, [150, 36, 6, 20], "whip"], [.24, [118, -8, -10, 5], "whip"], [.35, [64, -30, -24, 16]], [.48, [48, -18, -16, 28]], [.72, [16, 20, 0, 40]]],
  rw: [[0, [40, -30, 0]], [.085, [50, -62, 0]], [.17, [86, -30, 0]], [.22, [90, 54, 0], "hit"], [.42, [70, 30, 0]], [.7, [20, 4, 0]]],
  rf: [[0, [14, -20]], [.24, [10, -22]], [.7, [24, -4]]],
  rc: [[0, [2, -4]], [.085, [8, -14]], [.2, [10, 16]], [.4, [2, 14]], [.66, [0, 0]]],
  L: [[0, [70, 10, -20, 80]], [.085, [106, 14, -6, 14], "out"], [.17, [72, 44, 0, 62]], [.27, [-6, 46, 0, 94]], [.44, [-24, 40, 0, 74]], [.72, [14, 22, 0, 44]]],
  lf: [[0, [14, -20]], [.09, [10, -14]], [.27, [50, 8]], [.7, [24, -4]]]
}, [ballKey(0, "R", [-14, 64, 17], {
  n: [-.7, 0, -.65]
}), ballKey(.05, "R", [-24, 84, 6], {
  n: [-.45, -.3, -.8]
}), ballKey(.095, "R", [-24, 97, -6], {
  n: [-.2, -.35, -.9]
}), ballKey(.18, "R", [-14, 107, 31], {
  n: [-.1, -.3, -.95]
})], {
  steps: [createScriptedStep("L", .02, .17, 9, 32, 0, 6), createScriptedStep("R", .42, .6, -9, 14, 0, 5)],
  suits: (first, second) => .5 + .7 * second.quirk("bolt") + .9 * motionSmoothstep(55, 90, second.def.stats.power)
});
const finishesResult47 = finishesHelper73("over", "over:crest", {
  hip: [[0, [0, -10, -1]], [.06, [0, -13, -1], "out"], [.16, [0, -1, 2]], [.26, [0, -.5, 2]], [.36, [0, -8, 0]], [.44, [0, -13, -1], "out"], [.58, [0, -8, 0]], [.72, [0, -6, 0]]],
  pel: [[0, [12, 6, 0]], [.06, [15, 8, 0], "out"], [.17, [-2, 2, 0]], [.28, [-4, 0, 0]], [.44, [17, 0, 0]], [.72, [9, 0, 0]]],
  sp: [[0, [8, 4, 0]], [.07, [8, 6, 0], "out"], [.18, [-6, 0, 0]], [.3, [-6, -4, 0]], [.46, [11, 0, 0]], [.72, [7, 0, 0]]],
  L: [[0, [88, 14, -26, 104]], [.08, [148, 20, -4, 86], "out"], [.17, [166, 10, -2, 24], "whip"], [.24, [162, 18, -2, 5]], [.37, [148, 30, 0, 14]], [.5, [72, 44, 0, 36]], [.72, [18, 24, 0, 44]]],
  R: [[0, [88, 14, -26, 104]], [.08, [148, 20, -4, 86], "out"], [.17, [168, 8, -2, 22], "whip"], [.24, [166, 14, -2, 4]], [.39, [154, 24, 0, 10]], [.53, [72, 38, 0, 36]], [.72, [18, 24, 0, 44]]],
  lw: [[0, [60, -30, 0]], [.08, [80, -56, 0]], [.17, [86, -10, 0]], [.22, [92, 60, 0], "hit"], [.38, [90, 60, 0]], [.62, [20, 4, 0]]],
  rw: [[0, [60, -30, 0]], [.08, [80, -56, 0]], [.17, [86, -10, 0]], [.22, [92, 60, 0], "hit"], [.4, [90, 62, 0]], [.62, [20, 4, 0]]],
  lf: [[0, [14, -20]], [.24, [4, -28]], [.7, [24, -4]]],
  rf: [[0, [14, -20]], [.24, [4, -28]], [.7, [24, -4]]],
  lc: [[0, [4, 0]], [.17, [16, 2]], [.36, [14, 2]], [.6, [0, 0]]],
  rc: [[0, [4, 0]], [.17, [16, 2]], [.38, [14, 2]], [.6, [0, 0]]]
}, [ballKey(0, "R", [-9, 62, 22], {
  n: [-.9, -.1, -.35]
}), ballKey(.055, "RL", [-3, 79, 25], {
  n: [-.9, -.1, -.3],
  m: [.9, -.1, -.3]
}), ballKey(.12, "RL", [0, 99, 24], {
  n: [-.85, -.35, -.3],
  m: [.85, -.35, -.3]
}), ballKey(.18, "RL", [0, 108, 31], {
  n: [-.7, -.2, -.68],
  m: [.7, -.2, -.68]
})], {
  steps: [createScriptedStep("L", .1, .36, 9, 6, 4, 8, 24), createScriptedStep("R", .115, .38, -9, 4, -4, 8, 24)],
  suits: (first, second) => .7 + .8 * second.quirk("crest") + .6 * first.oppNear
});
const finishesResult48 = finishesHelper73("shovel", "shovel:scoop", {
  hip: [[0, [-1, -9, 0]], [.04, [-3, -12, -2], "out"], [.13, [1, -11, 4]], [.21, [2, -10, 7]], [.36, [2, -9, 5]], [.62, [0, -7, 0]]],
  pel: [[0, [14, -8, 0]], [.04, [17, -18, -3], "out"], [.14, [22, 2, 0]], [.23, [18, 14, 3]], [.38, [13, 12, 2]], [.62, [10, 0, 0]]],
  sp: [[0, [9, -8, 0]], [.045, [11, -16, -3], "out"], [.15, [12, 6, 0]], [.25, [5, 20, 4]], [.4, [2, 16, 3]], [.62, [7, 0, 0]]],
  R: [[0, [4, 28, -6, 48]], [.045, [-16, 36, -6, 40], "out"], [.13, [62, 26, -8, 22], "whip"], [.2, [94, 42, -8, 8], "out"], [.36, [98, 42, -4, 13]], [.5, [58, 24, 0, 34]], [.62, [20, 20, 0, 40]]],
  rw: [[0, [-40, -10, 0]], [.045, [-60, -24, 0]], [.13, [-74, 6, 0]], [.2, [-82, 38, 0], "hit"], [.38, [-78, 10, 0]], [.54, [0, 6, 0]], [.62, [18, 4, 0]]],
  rf: [[0, [14, -20]], [.2, [10, -22]], [.38, [6, -24]], [.62, [24, -4]]],
  rc: [[0, [0, -4]], [.18, [2, 14]], [.38, [4, 8]], [.6, [0, 0]]],
  L: [[0, [44, 34, -10, 60]], [.13, [10, 54, 0, 54]], [.24, [-22, 52, 0, 50]], [.4, [-10, 40, 0, 48]], [.62, [18, 22, 0, 46]]]
}, [heldBallKey(0, "r"), heldBallKey(.32, "r")]);
const finishesResult49 = finishesHelper73("shovel", "shovel:bucket", {
  hip: [[0, [-1, -11, -1]], [.045, [-4, -16, -3], "out"], [.13, [1, -13, 5]], [.22, [3, -11, 8]], [.36, [2, -9, 6]], [.62, [0, -7, 0]]],
  pel: [[0, [18, -12, 0]], [.045, [24, -26, -5], "out"], [.14, [22, 0, 0]], [.24, [14, 10, 3]], [.4, [9, 8, 2]], [.62, [10, 0, 0]]],
  sp: [[0, [12, -10, 0]], [.055, [18, -26, -6], "out"], [.15, [12, 0, 0]], [.26, [-2, 12, 4]], [.42, [-3, 8, 2]], [.62, [7, 0, 0]]],
  R: [[0, [6, 20, -10, 60]], [.05, [-4, 22, -14, 44], "out"], [.13, [66, 6, -10, 14], "whip"], [.2, [100, 30, -10, 6], "out"], [.36, [114, 40, -4, 13]], [.5, [64, 34, 0, 34]], [.62, [20, 22, 0, 42]]],
  L: [[0, [34, -10, -40, 64]], [.05, [32, -26, -44, 38], "out"], [.13, [66, 2, -10, 16], "whip"], [.2, [102, -14, -8, 9], "out"], [.35, [112, 10, -2, 16]], [.49, [62, 28, 0, 36]], [.62, [20, 24, 0, 44]]],
  rw: [[0, [-20, -10, 0]], [.05, [-50, -20, 0]], [.13, [-66, 0, 0]], [.2, [-74, 34, 0], "hit"], [.38, [-60, 0, 0]], [.62, [18, 4, 0]]],
  lw: [[0, [-20, -10, 0]], [.05, [-50, -20, 0]], [.13, [-66, 0, 0]], [.2, [-74, 34, 0], "hit"], [.38, [-60, 0, 0]], [.62, [18, 4, 0]]],
  rf: [[0, [14, -20]], [.2, [6, -28]], [.62, [24, -4]]],
  lf: [[0, [14, -20]], [.2, [6, -28]], [.62, [24, -4]]]
}, [ballKey(0, "R", [-20, 49, 15], {
  n: [-.8, -.2, -.4]
}), ballKey(.07, "RL", [-19, 42, 18], {
  n: [-.6, -.5, -.6],
  m: [.7, -.4, .3]
}), ballKey(.13, "RL", [-3, 50, 44], {
  n: [-.7, -.55, -.45],
  m: [.7, -.55, -.45]
})], {
  suits: (first, second) => (.4 + .9 * second.quirk("bucket")) * (.5 + .5 * finishesHelper74(first))
});
const finishesResult50 = finishesHelper73("shovel", "shovel:plate", {
  hip: [[0, [1, -9, 0]], [.045, [4, -12, -1], "out"], [.13, [-1, -11, 4]], [.22, [-4, -12, 6]], [.38, [-3, -10, 5]], [.62, [0, -7, 0]]],
  pel: [[0, [14, 12, 2]], [.045, [14, 28, 6], "out"], [.14, [16, 2, -2]], [.25, [14, -12, -7]], [.4, [12, -8, -4]], [.62, [10, 0, 0]]],
  sp: [[0, [9, 10, 2]], [.055, [12, 26, 6], "out"], [.15, [10, 2, -3]], [.27, [6, -15, -8]], [.42, [6, -10, -4]], [.62, [7, 0, 0]]],
  R: [[0, [34, -10, -50, 98]], [.05, [44, -34, -58, 96], "out"], [.13, [84, 2, -20, 24], "whip"], [.2, [98, -2, -4, 5], "out"], [.36, [88, 26, 6, 9]], [.5, [46, 30, 0, 34]], [.62, [20, 22, 0, 40]]],
  rw: [[0, [-30, 20, 0]], [.05, [-50, 40, 0]], [.13, [-60, 0, 0]], [.19, [-50, -46, 0], "hit"], [.38, [-30, -36, 0]], [.62, [18, 4, 0]]],
  rf: [[0, [14, -20]], [.2, [4, -30]], [.4, [4, -28]], [.62, [24, -4]]],
  rc: [[0, [0, 6]], [.05, [2, 14]], [.2, [4, 0]], [.4, [2, -4]], [.6, [0, 0]]],
  L: [[0, [30, 24, -20, 80]], [.05, [20, 34, -10, 74]], [.15, [38, 40, -8, 66]], [.28, [54, 30, -14, 74]], [.42, [44, 28, -8, 64]], [.62, [20, 22, 0, 46]]]
}, [ballKey(0, "R", [-4, 60, 20], {
  n: [-.5, -.6, -.5]
}), ballKey(.05, "R", [8, 61, 20], {
  n: [-.35, -.9, -.1]
}), ballKey(.13, "R", [-9, 61, 45], {
  n: [-.1, -.8, -.55]
})], {
  steps: [createScriptedStep("R", 0, .13, -9, 22, -8, 4), createScriptedStep("L", .4, .55, 9, 9, 0, 4)],
  suits: (first, second) => .35 + 1.1 * second.quirk("plate")
});
const finishesResult51 = finishesHelper73("shovel", "shovel:glide", {
  hip: [[0, [-1, -9, 0]], [.04, [-4, -12, -1], "out"], [.13, [1, -12, 3]], [.22, [4, -11, 5]], [.38, [3, -9, 3]], [.62, [0, -7, 0]]],
  pel: [[0, [14, -10, -1]], [.045, [17, -26, -5], "out"], [.14, [20, 2, 1]], [.25, [17, 24, 6]], [.4, [13, 18, 4]], [.62, [10, 0, 0]]],
  sp: [[0, [8, -10, -1]], [.05, [12, -24, -6], "out"], [.15, [12, 6, 3]], [.27, [7, 27, 9]], [.42, [6, 20, 6]], [.62, [7, 0, 0]]],
  R: [[0, [4, 30, -6, 42]], [.05, [-22, 36, -4, 26], "out"], [.135, [46, 22, -10, 14], "whip"], [.22, [82, -10, -20, 8], "out"], [.35, [84, -28, -30, 26]], [.49, [52, -4, -16, 44]], [.62, [20, 20, 0, 40]]],
  rw: [[0, [-40, -10, 0]], [.045, [-60, -28, 0]], [.13, [-72, 4, 0]], [.2, [-60, 40, 0], "hit"], [.36, [-30, 26, 0]], [.62, [18, 4, 0]]],
  rf: [[0, [14, -20]], [.2, [8, -24]], [.36, [16, -14]], [.62, [24, -4]]],
  rc: [[0, [0, -4]], [.045, [0, -10]], [.2, [2, 16]], [.38, [2, 12]], [.6, [0, 0]]],
  L: [[0, [34, 40, -6, 58]], [.13, [-4, 60, 0, 44]], [.26, [-38, 56, 0, 34]], [.42, [-22, 42, 0, 44]], [.62, [16, 22, 0, 46]]],
  lf: [[0, [14, -20]], [.26, [8, -26]], [.62, [24, -4]]]
}, [heldBallKey(0, "r"), heldBallKey(.32, "r")], {
  onTheRun: .9,
  suits: (first, second) => (.3 + .7 * second.quirk("glide")) * (.15 + 3.2 * motionSmoothstep(1.6, 3.4, first.speed))
});
const finishesResult52 = finishesHelper73("shovel", "shovel:gift", {
  hip: [[0, [0, -9, -1]], [.045, [0, -14, -3], "out"], [.13, [0, -10, 3]], [.22, [-1, -8, 7]], [.38, [-1, -8, 6]], [.62, [0, -7, 0]]],
  pel: [[0, [13, 2, 0]], [.05, [11, 2, 0], "out"], [.14, [18, 0, 0]], [.26, [25, 0, 2]], [.4, [21, 0, 2]], [.62, [10, 0, 0]]],
  sp: [[0, [9, 0, 0]], [.055, [15, 0, 0], "out"], [.15, [8, 0, 0]], [.28, [15, 0, -5]], [.42, [12, 0, -4]], [.62, [7, 0, 0]]],
  hd: [[0, [0, 0, 0]], [.15, [4, 0, 0]], [.3, [-12, 0, 7]], [.45, [-9, 0, 6]], [.62, [0, 0, 0]]],
  R: [[0, [24, 20, -26, 84]], [.05, [2, 20, -30, 82], "out"], [.13, [66, 8, -14, 24], "whip"], [.21, [84, 26, 0, 16], "out"], [.38, [78, 48, 14, 26]], [.5, [46, 40, 6, 40]], [.62, [20, 22, 0, 44]]],
  L: [[0, [36, 16, -40, 84]], [.05, [8, 18, -34, 82], "out"], [.13, [66, 10, -14, 26], "whip"], [.21, [82, 30, 0, 18], "out"], [.36, [74, 52, 14, 28]], [.49, [44, 42, 6, 42]], [.62, [20, 22, 0, 44]]],
  rw: [[0, [-20, -16, 0]], [.05, [-54, -30, 0]], [.13, [-76, -4, 0]], [.2, [-86, 22, 0], "hit"], [.38, [-84, -14, 0]], [.62, [16, 4, 0]]],
  lw: [[0, [-20, -16, 0]], [.05, [-54, -30, 0]], [.13, [-76, -4, 0]], [.2, [-86, 22, 0], "hit"], [.36, [-84, -14, 0]], [.62, [16, 4, 0]]],
  rf: [[0, [14, -20]], [.2, [6, -28]], [.4, [10, -26]], [.62, [24, -4]]],
  lf: [[0, [14, -20]], [.2, [6, -28]], [.4, [10, -26]], [.62, [24, -4]]]
}, [ballKey(0, "R", [-13, 52, 19], {
  n: [-.8, -.3, -.4]
}), ballKey(.065, "RL", [-3, 50, 25], {
  n: [-.68, -.65, -.3],
  m: [.68, -.65, -.3]
}), ballKey(.13, "RL", [0, 55, 44], {
  n: [-.6, -.72, -.35],
  m: [.6, -.72, -.35]
})], {
  steps: [createScriptedStep("L", 0, .13, 9, 19, 4, 4), createScriptedStep("R", .4, .55, -9, 9, 0, 4)],
  face: "grin",
  suits: (first, second) => (.3 + 1.1 * second.quirk("gift")) * finishesHelper74(first) * (1 - .7 * first.oppNear)
});
const finishesHelper75 = (first, second) => {
  const value = second ? -6 : 0;
  const value2 = first ? 1 : -1;
  const value3 = second ? -5 : 0;
  return finishesHelper73("back", `back${second ? ":low" : ""}${first ? "" : "-"}`, {
    hip: [[0, [-2, -8 + value * .5, 1]], [.08, [-1, -10 + value, 4]], [.18, [4 * value2, -10 + value, 6]], [.28, [6 * value2, -11 + value, 6]], [.44, [4 * value2, -9 + value * .6, 3]], [.62, [0, -7, 0]], [.74, [0, -6, 0]]],
    pel: [[0, [10, 8 * value2, -4 * value2]], [.08, [8 - value, 14 * value2, -2 * value2]], [.18, [12 - value * 1.5, 28 * value2, 7 * value2]], [.3, [12 - value * 1.5, 34 * value2, 9 * value2]], [.46, [10, 20 * value2, 4 * value2]], [.74, [9, 0, 0]]],
    sp: [[0, [6, 2 * value2, -4 * value2]], [.085, [3 - value, -16 * value2, 0]], [.19, [8 - value, 6 * value2, 7 * value2]], [.32, [10 - value, 12 * value2, 9 * value2]], [.48, [8, 6 * value2, 4 * value2]], [.74, [7, 0, 0]]],
    hd: [[0, [0, 0, 0]], [.12, [-2, -34 * value2, -4 * value2]], [.34, [-4, -46 * value2, -6 * value2]], [.52, [0, -10 * value2, 0]], [.68, [0, 0, 0]]],
    look: [[0, 1], [.1, .15], [.4, .1], [.6, 1]],
    R: first ? [[0, [-8, 30, -10, 50]], [.08, [-40, 12, -46, 46]], [.18, [-44, -24, -70, 30], "whip"], [.27, [-46, -32, -78, 20]], [.41, [-46, -18, -60, 28]], [.51, [-44, 20, -20, 34]], [.62, [-14, 30, 0, 42]], [.74, [12, 22, 0, 40]]] : [[0, [-8, 30, -10, 50]], [.08, [-46, -4, -46, 70]], [.18, [-36, 46, -10, 18], "whip"], [.26, [-34, 68, -6, 6]], [.42, [-22, 70, -4, 10]], [.58, [8, 44, 0, 32]], [.74, [14, 22, 0, 40]]],
    rw: first ? [[0, [10, 0, 0]], [.08, [10, -10, 0]], [.18, [40, 30, 0]], [.25, [40, 56, 0], "hit"], [.44, [36, 40, 0]], [.7, [20, 4, 0]]] : [[0, [10, 0, 0]], [.18, [-20, 34, 0]], [.25, [-30, 56, 0], "hit"], [.44, [-24, 40, 0]], [.7, [20, 4, 0]]],
    rf: [[0, [20, -10]], [.26, [6, -28]], [.5, [12, -20]], [.74, [26, -4]]],
    rc: [[0, [0, -4]], [.09, [0, -13]], [.3, [2, first ? -12 : -6]], [.6, [0, 0]]],
    L: second ? [[0, [44, 44, -10, 60]], [.09, [70, 76, 0, 30]], [.2, [66, 98, 4, 10]], [.36, [58, 104, 6, 8]], [.52, [40, 70, 0, 30]], [.74, [16, 24, 0, 44]]] : [[0, [40, 40, -20, 70]], [.09, [64, 42, -20, 64]], [.2, [86, 30, -8, 26]], [.36, [92, 26, -4, 12]], [.52, [60, 28, 0, 40]], [.74, [16, 22, 0, 44]]],
    lw: [[0, [20, 0, 0]], [.2, [70, -30, 0]], [.4, [70, second ? -40 : 10, 0]], [.7, [20, 0, 0]]],
    lf: [[0, [18, -14]], [.2, [6, -30]], [.4, [8, -26]], [.7, [24, -4]]]
  }, first ? [ballKey(0, "R", [-28, 51 + value3, 4], {
    n: [-.9, .3, .2]
  }), ballKey(.045, "R", [-26, 51 + value3, -8]), ballKey(.09, "R", [-14, 52 + value3, -18], {
    n: [-.6, .1, -.8]
  }), ballKey(.19, "R", [13, 53 + value3, -21], {
    n: [-.75, 0, -.65]
  })] : [ballKey(0, "R", [-28, 51 + value3, 4], {
    n: [-.9, .3, .2]
  }), ballKey(.045, "R", [-26, 51 + value3, -9]), ballKey(.095, "R", [-9, 52 + value3, -19], {
    n: [.1, .2, -1]
  }), ballKey(.19, "R", [-31, 54 + value3, -13], {
    n: [.75, .1, -.65]
  })], {
    steps: first ? [createScriptedStep("R", 0, .12, -9, second ? 26 : 20, -10, 4), createScriptedStep("L", .22, .38, 14, 8, 14, 4), createScriptedStep("R", .52, .66, -9, 6, 0, 4)] : [createScriptedStep("L", 0, .12, 9, second ? 26 : 20, 10, 4), createScriptedStep("R", .22, .38, -14, 8, -14, 4), createScriptedStep("L", .52, .66, 9, 6, 0, 4)],
    face: "smug",
    suits: (first2, second2) => second ? .4 + 1.2 * second2.quirk("low") : 1
  });
};
const finishesHelper76 = value => {
  const value2 = value ? 1 : -1;
  return finishesHelper73("back", `back:sign${value ? "" : "-"}`, {
    hip: [[0, [-2, -8, 1]], [.08, [1 * value2, -7, 3]], [.18, [5 * value2, -5, 4]], [.28, [6 * value2, -5, 3]], [.42, [4 * value2, -7, 1]], [.52, [1 * value2, -10, 0], "out"], [.74, [0, -6, 0]]],
    pel: [[0, [10, 4 * value2, -4 * value2]], [.08, [5, 0, -3 * value2]], [.18, [3, 4 * value2, 5 * value2]], [.3, [2, 6 * value2, 8 * value2]], [.46, [7, 5 * value2, 3 * value2]], [.74, [9, 0, 0]]],
    sp: [[0, [6, 0, -3 * value2]], [.085, [0, -24 * value2, 0]], [.19, [-3, -20 * value2, 6 * value2]], [.32, [-4, -16 * value2, 9 * value2]], [.48, [5, -5 * value2, 4 * value2]], [.74, [7, 0, 0]]],
    hd: [[0, [0, -10 * value2, 0]], [.1, [-4, -46 * value2, -5 * value2]], [.34, [-7, -54 * value2, -8 * value2]], [.5, [-2, -14 * value2, -2 * value2]], [.66, [0, 0, 0]]],
    look: [[0, .8], [.09, .1], [.4, .05], [.6, 1]],
    R: value ? [[0, [-8, 30, -10, 50]], [.08, [-40, 12, -46, 46]], [.18, [-44, -24, -70, 30], "whip"], [.27, [-48, -30, -78, 16]], [.4, [-50, -14, -60, 24]], [.51, [-46, 22, -20, 32]], [.62, [-14, 30, 0, 42]], [.74, [12, 22, 0, 40]]] : [[0, [-8, 30, -10, 50]], [.08, [-46, -4, -46, 70]], [.18, [-36, 46, -10, 18], "whip"], [.26, [-36, 74, -6, 6]], [.42, [-26, 74, -4, 10]], [.58, [8, 44, 0, 32]], [.74, [14, 22, 0, 40]]],
    rw: value ? [[0, [10, 0, 0]], [.08, [10, -10, 0]], [.18, [40, 30, 0]], [.25, [40, 58, 0], "hit"], [.44, [36, 40, 0]], [.7, [20, 4, 0]]] : [[0, [10, 0, 0]], [.18, [-20, 34, 0]], [.25, [-30, 58, 0], "hit"], [.44, [-24, 40, 0]], [.7, [20, 4, 0]]],
    rf: [[0, [20, -10]], [.26, [6, -28]], [.5, [12, -20]], [.74, [26, -4]]],
    rc: [[0, [0, -4]], [.09, [0, -13]], [.3, [2, value ? -12 : -6]], [.6, [0, 0]]],
    L: value ? [[0, [60, 16, -30, 66]], [.09, [84, -18, -20, 28], "whip"], [.17, [86, -36, -12, 6], "out"], [.36, [88, -34, -10, 7]], [.5, [62, 6, -6, 38]], [.74, [16, 22, 0, 44]]] : [[0, [40, 44, -10, 70]], [.09, [52, 78, 0, 34], "whip"], [.17, [44, 92, 0, 5], "out"], [.36, [42, 94, 0, 6]], [.5, [34, 62, 0, 34]], [.74, [16, 24, 0, 44]]],
    lw: [[0, [30, 0, 0]], [.12, [60, -8, 0]], [.4, [60, -4, 0]], [.7, [20, 0, 0]]],
    lf: [[0, [24, -10]], [.12, [62, 22]], [.42, [62, 22]], [.7, [24, -4]]],
    lc: [[0, [0, 0]], [.17, [6, value ? 8 : -2]], [.4, [6, value ? 8 : -2]], [.66, [0, 0]]]
  }, value ? [ballKey(0, "R", [-28, 51, 4], {
    n: [-.9, .3, .2]
  }), ballKey(.045, "R", [-26, 51, -8]), ballKey(.09, "R", [-14, 53, -18], {
    n: [-.6, .1, -.8]
  }), ballKey(.19, "R", [13, 55, -21], {
    n: [-.75, 0, -.65]
  })] : [ballKey(0, "R", [-28, 51, 4], {
    n: [-.9, .3, .2]
  }), ballKey(.045, "R", [-26, 51, -9]), ballKey(.095, "R", [-9, 53, -19], {
    n: [.1, .2, -1]
  }), ballKey(.19, "R", [-31, 56, -13], {
    n: [.75, .1, -.65]
  })], {
    steps: value ? [createScriptedStep("L", 0, .11, 7, 14, 6, 4), createScriptedStep("R", .08, .54, -11, -8, -8, 17, 64), createScriptedStep("L", .57, .71, 9, 4, 0, 4, 20)] : [createScriptedStep("R", 0, .11, -7, 14, -6, 4), createScriptedStep("L", .08, .54, 11, -8, 8, 17, 64), createScriptedStep("R", .57, .71, -9, 4, 0, 4, 20)],
    face: "smug",
    suits: (first, second) => (.3 + 1.2 * second.quirk("sign")) * (.45 + .55 * finishesHelper74(first))
  });
};
const finishesHelper77 = value => {
  const value2 = value ? 1 : -1;
  return finishesHelper73("nolook", value ? "nolook" : "nolook-", {
    hip: [[0, [0, -8, 0]], [.05, [-1.5 * value2, -10, 0], "out"], [.14, [2 * value2, -9, 1]], [.24, [4 * value2, -9, 1]], [.44, [3 * value2, -8, 0]], [.68, [0, -6, 0]]],
    pel: [[0, [11, -4 * value2, 0]], [.05, [10, -14 * value2, 0], "out"], [.15, [12, -8 * value2, 5 * value2]], [.44, [8, -10 * value2, 5 * value2]], [.68, [8, 0, 0]]],
    sp: [[0, [7, -6 * value2, 0]], [.055, [6, -14 * value2, 0], "out"], [.16, [6, -4 * value2, 6 * value2]], [.44, [2, -8 * value2, 6 * value2]], [.68, [6, 0, 0]]],
    hd: [[0, [-4, -30 * value2, -4 * value2]], [.05, [-6, -58 * value2, -8 * value2]], [.3, [-10, -62 * value2, -9 * value2]], [.46, [-8, -50 * value2, -6 * value2]], [.62, [0, -8 * value2, 0]], [.68, [0, 0, 0]]],
    look: [[0, .2], [.05, 0], [.46, 0], [.62, .9], [.68, 1]],
    R: value ? [[0, [34, 28, -20, 104]], [.05, [40, 24, -26, 104], "out"], [.14, [82, -46, -40, 24], "whip"], [.21, [86, -60, -46, 10], "out"], [.42, [82, -58, -44, 14]], [.56, [48, -10, -20, 46]], [.68, [16, 16, 0, 40]]] : [[0, [34, 28, -20, 104]], [.05, [40, 26, -26, 108], "out"], [.14, [56, 76, 0, 24], "whip"], [.21, [50, 96, 12, 6], "out"], [.42, [46, 94, 12, 12]], [.56, [30, 50, 4, 40]], [.68, [14, 20, 0, 40]]],
    rw: value ? [[0, [40, -30, 0]], [.14, [60, 20, 0]], [.2, [60, 58, 0], "hit"], [.44, [60, 50, 0]], [.66, [20, 4, 0]]] : [[0, [40, -30, 0]], [.14, [40, -30, 0]], [.2, [44, -64, 0], "hit"], [.44, [44, -50, 0]], [.66, [20, 4, 0]]],
    rf: [[0, [14, -20]], [.2, [6, -26]], [.44, [10, -22]], [.68, [24, -4]]],
    rc: [[0, [0, 0]], [.16, [2, value ? 16 : 2]], [.44, [2, value ? 12 : 0]], [.66, [0, 0]]],
    L: [[0, [30, 28, -30, 100]], [.15, value ? [12, 40, 0, 66] : [38, 24, -34, 92]], [.4, value ? [6, 30, 0, 60] : [30, 22, -26, 86]], [.68, [14, 18, 0, 44]]]
  }, [ballKey(0, "R", [-9, 60, 21], {
    n: [-.8, 0, -.5]
  }), ballKey(.05, "R", value ? [-6, 65, 27] : [-4, 65, 23], {
    n: value ? [-.85, .05, -.5] : [-.2, 0, -.97]
  }), ballKey(.15, "R", value ? [14, 70, 33] : [-36, 71, 19], {
    n: value ? [-.85, .1, -.4] : [.75, 0, -.6]
  })], {
    steps: [],
    face: "smug"
  });
};
const finishesHelper78 = value => {
  const value2 = value ? 1 : -1;
  return finishesHelper73("nolook", value ? "nolook:halo" : "nolook:halo-", {
    hip: [[0, [0, -8, 0]], [.055, [-2 * value2, -11, -1], "out"], [.15, [3 * value2, -5, 0]], [.26, [5 * value2, -4, 0]], [.44, [4 * value2, -5, 0]], [.68, [0, -6, 0]]],
    pel: [[0, [11, -4 * value2, 0]], [.055, [12, -10 * value2, -3 * value2], "out"], [.16, [2, -12 * value2, 6 * value2]], [.28, [0, -14 * value2, 8 * value2]], [.46, [2, -8 * value2, 5 * value2]], [.68, [8, 0, 0]]],
    sp: [[0, [7, 0, 0]], [.065, [2, 0, -6 * value2], "out"], [.17, [-6, -8 * value2, 9 * value2]], [.3, [-7, -10 * value2, 11 * value2]], [.48, [-2, -6 * value2, 6 * value2]], [.68, [6, 0, 0]]],
    hd: [[0, [0, -20 * value2, 0]], [.06, [10, -50 * value2, -6 * value2]], [.18, [12, -64 * value2, -8 * value2]], [.36, [2, -60 * value2, -8 * value2]], [.48, [-6, -48 * value2, -6 * value2]], [.63, [0, -6 * value2, 0]], [.68, [0, 0, 0]]],
    look: [[0, .3], [.05, 0], [.46, 0], [.63, .9], [.68, 1]],
    R: value ? [[0, [50, 28, -20, 108]], [.075, [138, 42, 20, 122], "out"], [.15, [156, 6, 6, 104], "whip"], [.22, [158, -14, -6, 66], "out"], [.4, [150, -10, -4, 74]], [.54, [86, 20, 0, 80]], [.68, [18, 18, 0, 42]]] : [[0, [50, 28, -20, 108]], [.075, [106, 58, 10, 118], "out"], [.15, [104, 86, 20, 52], "whip"], [.22, [92, 100, 20, 14], "out"], [.4, [84, 98, 16, 20]], [.54, [44, 60, 4, 44]], [.68, [16, 20, 0, 42]]],
    rw: value ? [[0, [40, -30, 0]], [.075, [50, -40, 0]], [.15, [50, 10, 0]], [.21, [50, 56, 0], "hit"], [.42, [46, 50, 0]], [.66, [20, 4, 0]]] : [[0, [40, -30, 0]], [.075, [50, -30, 0]], [.15, [40, -40, 0]], [.21, [40, -66, 0], "hit"], [.42, [40, -50, 0]], [.66, [20, 4, 0]]],
    rf: [[0, [14, -20]], [.21, [6, -26]], [.44, [12, -20]], [.68, [24, -4]]],
    rc: [[0, [0, 0]], [.09, [14, -2]], [.24, [18, 2]], [.42, [14, 2]], [.62, [0, 0]]],
    L: [[0, [36, 24, -34, 100]], [.1, [30, 44, -10, 70]], [.24, [-10, 44, 0, 62]], [.42, [-14, 36, 4, 66]], [.68, [12, 18, 0, 44]]],
    lf: [[0, [14, -20]], [.24, [40, 4]], [.68, [24, -4]]]
  }, [ballKey(0, "R", [-14, 62, 19], {
    n: [-.75, -.3, -.55]
  }), ballKey(.05, "R", [-20, 76, 17], {
    n: [-.55, -.65, -.5]
  }), ...(value ? [ballKey(.09, "R", [-18, 98, 0], {
    n: [-.8, -.45, -.35]
  }), ballKey(.15, "R", [2, 107, -8], {
    n: [-.95, -.2, -.1]
  })] : [ballKey(.095, "R", [-24, 90, 8], {
    n: [.2, -.85, -.45]
  }), ballKey(.15, "R", [-39, 93, 5], {
    n: [.85, -.35, -.3]
  })])], {
    steps: [createScriptedStep(value ? "L" : "R", .05, .19, 12 * value2, 4, 12 * value2, 4), createScriptedStep(value ? "R" : "L", .42, .56, -9 * value2, 2, 0, 3)],
    face: "smug",
    suits: (first, second) => .5 + 1.1 * second.quirk("halo")
  });
};
const finishesHelper79 = (first, second) => {
  const value = second ? -7 : 0;
  return finishesHelper73("elbow", `elbow${second ? ":deep" : ""}${first ? "" : "-"}`, first ? {
    hip: [[0, [-2, -8 + value, 1]], [.09, [-1, -8 + value, 5]], [.19, [-5, -11 + value, 4]], [.26, [6, -10 + value, 3], "hit"], [.42, [7, -9 + value, 2]], [.62, [3, -8 + value * .5, 0]], [.82, [0, -6, 0]]],
    pel: [[0, [10 - value, 6, -5]], [.09, [4 - value, 2, -5]], [.19, [8 - value, -8, -10], "push"], [.26, [10 - value, 16, 14], "hit"], [.44, [10 - value, 18, 13]], [.64, [9, 8, 4]], [.82, [9, 0, 0]]],
    sp: [[0, [6, -4, -5]], [.09, [-2, -14, -4]], [.195, [2, -20, -10], "push"], [.265, [6, 20, 13], "hit"], [.46, [4, 22, 12]], [.66, [5, 8, 4]], [.82, [7, 0, 0]]],
    hd: [[0, [0, 0, 0]], [.09, [0, 20, 0]], [.19, [0, 32, -4]], [.27, [0, 14, 4]], [.44, [-6, 24, 6]], [.7, [0, 0, 0]]],
    R: [[0, [-10, 30, -10, 50]], [.09, [-46, 6, -56, 58]], [.19, [-40, 0, -60, 40]], [.27, [-20, 36, -10, 40]], [.44, second ? [30, 70, 0, 20] : [-30, 40, -6, 60]], [.64, [10, 34, 0, 44]], [.82, [14, 20, 0, 42]]],
    L: [[0, [36, 50, -10, 96]], [.09, [20, 70, -30, 122]], [.19, [10, 84, -40, 128], "push"], [.26, [-22, 98, -40, 128], "hit"], [.44, [-24, 96, -38, 124]], [.62, [10, 60, -16, 90]], [.82, [14, 22, 0, 46]]],
    lf: [[0, [30, 0]], [.09, [66, 20]], [.48, [66, 20]], [.7, [26, -2]]],
    lw: [[0, [20, 0, 0]], [.09, [30, 10, 0]], [.7, [20, 0, 0]]],
    rc: [[0, [0, 0]], [.09, [0, -12]], [.3, [0, -4]], [.6, [0, 0]]],
    lc: [[0, [0, 0]], [.19, [6, -6]], [.26, [9, -13], "hit"], [.46, [8, -10]], [.7, [0, 0]]]
  } : {
    hip: [[0, [2, -8 + value, 1]], [.09, [4, -9 + value, 2]], [.19, [5, -11 + value, 3]], [.26, [-6, -10 + value, 3], "hit"], [.42, [-7, -9 + value, 2]], [.62, [-3, -8 + value * .5, 0]], [.82, [0, -6, 0]]],
    pel: [[0, [10 - value, 0, 4]], [.09, [8 - value, 12, 7]], [.16, [8 - value, 10, 7]], [.26, [10 - value, -14, -10]], [.44, [10 - value, -19, -13]], [.64, [9, -8, -4]], [.82, [9, 0, 0]]],
    sp: [[0, [6, 0, 4]], [.09, [4, 14, 7]], [.165, [4, 13, 7]], [.265, [6, -14, -10]], [.46, [4, -23, -13]], [.66, [5, -8, -4]], [.82, [7, 0, 0]]],
    hd: [[0, [0, 0, 0]], [.09, [0, -20, 0]], [.19, [0, -32, 4]], [.27, [0, -14, -4]], [.44, [-6, -24, -6]], [.7, [0, 0, 0]]],
    R: [[0, [24, 24, -14, 80]], [.09, [46, 4, -30, 96]], [.18, [32, 62, -46, 126]], [.26, [10, 88, -44, 128]], [.44, [-10, 96, -42, 124]], [.62, [10, 60, -16, 90]], [.82, [14, 22, 0, 46]]],
    rw: [[0, [10, 0, 0]], [.09, [-50, 0, 0]], [.19, [30, 10, 0]], [.7, [20, 0, 0]]],
    rf: [[0, [14, -14]], [.09, [10, -20]], [.19, [66, 20]], [.48, [66, 20]], [.7, [26, -2]]],
    rc: [[0, [0, 0]], [.19, [6, 6]], [.26, [9, -13], "hit"], [.46, [8, -10]], [.7, [0, 0]]],
    L: [[0, [36, 36, -10, 70]], [.09, [40, 60, 0, 40]], [.19, [30, 72, 0, 30]], [.27, [40, 60, 0, 40]], [.44, second ? [36, 78, 0, 14] : [-20, 40, -4, 60]], [.64, [12, 34, 0, 44]], [.82, [14, 20, 0, 42]]]
  }, first ? [ballKey(0, "R", [-23, 48 + value * .6, 4], {
    n: [-.9, .3, .2]
  }), ballKey(.08, "R", [-12, 52 + value, -16], {
    n: [-.5, -.2, -.85]
  }), ballArcKey(.13, [4, 58 + value, -19], 5), ballArcKey(.26, [27, 68 + value, -10]), ballArcKey(.3, [36, 70 + value, -8])] : [ballKey(0, "R", [-15, 56 + value * .6, 16], {
    n: [-.6, -.4, -.5]
  }), ballKey(.09, "R", [1, 62 + value, 20], {
    n: [-.4, -.85, -.2]
  }), ballArcKey(.12, [0, 66 + value, 20], 7), ballArcKey(.26, [-27, 68 + value, 8]), ballArcKey(.3, [-36, 70 + value, 8])], {
    steps: first ? [createScriptedStep("L", .12, .26, 20, 4, 8, 4), createScriptedStep("L", .56, .7, 9, 2, 0, 3)] : [createScriptedStep("R", .12, .26, -20, 4, -8, 4), createScriptedStep("R", .56, .7, -9, 2, 0, 3)],
    face: [[0, "focus"], [.27, "smug"]],
    suits: (first2, second2) => second ? .4 + 1.1 * second2.quirk("deep") : 1
  });
};
const finishesResult53 = finishesHelper73("lob", "lob:serve", {
  hip: [[0, [0, -12, -1]], [.055, [0, -17, -1], "out"], [.17, [0, -1, 3]], [.26, [0, 0, 4]], [.44, [0, -1, 3]], [.6, [0, -7, 0]], [.74, [0, -6, 0]]],
  pel: [[0, [14, 4, 0]], [.06, [20, 4, 0], "out"], [.18, [-3, 0, 0]], [.3, [-7, 0, 0]], [.46, [-5, 0, 0]], [.74, [9, 0, 0]]],
  sp: [[0, [10, 0, 0]], [.065, [15, 0, 0], "out"], [.19, [-8, 4, 0]], [.32, [-11, 4, 0]], [.48, [-8, 2, 0]], [.74, [6, 0, 0]]],
  hd: [[0, [0, 0, 0]], [.2, [-14, 0, 0]], [.5, [-18, 0, 0]], [.74, [0, 0, 0]]],
  L: [[0, [28, 22, -32, 100]], [.065, [24, 18, -30, 92], "out"], [.17, [142, 10, -4, 22], "whip"], [.25, [158, 18, 0, 9], "out"], [.46, [154, 24, 0, 14]], [.6, [84, 36, 0, 40]], [.74, [18, 22, 0, 42]]],
  R: [[0, [28, 22, -32, 100]], [.065, [24, 18, -30, 92], "out"], [.17, [146, 8, -4, 16], "whip"], [.25, [162, 13, 0, 6], "out"], [.48, [160, 18, 0, 9]], [.63, [84, 32, 0, 40]], [.74, [20, 22, 0, 42]]],
  lw: [[0, [10, -36, 0]], [.065, [0, -44, 0]], [.17, [70, -30, 0]], [.24, [80, 40, 0], "hit"], [.48, [80, 52, 0]], [.7, [20, 4, 0]]],
  rw: [[0, [10, -36, 0]], [.065, [0, -44, 0]], [.17, [70, -30, 0]], [.24, [80, 40, 0], "hit"], [.5, [80, 54, 0]], [.7, [20, 4, 0]]],
  lf: [[0, [14, -20]], [.24, [6, -28]], [.5, [14, -20]], [.74, [24, -4]]],
  rf: [[0, [14, -20]], [.24, [6, -28]], [.5, [14, -20]], [.74, [24, -4]]],
  lc: [[0, [0, 0]], [.2, [12, 4]], [.48, [12, 2]], [.7, [0, 0]]],
  rc: [[0, [0, 0]], [.2, [14, 4]], [.5, [14, 2]], [.7, [0, 0]]]
}, [ballKey(0, "RL", [-3, 53, 21], {
  n: [-.85, -.2, -.3],
  m: [.85, -.2, -.3]
}), ballKey(.055, "RL", [0, 53, 23], {
  n: [-.7, -.6, -.3],
  m: [.7, -.6, -.3]
}), ballKey(.12, "RL", [0, 82, 29]), ballKey(.18, "RL", [0, 110, 26], {
  n: [-.6, -.6, -.4],
  m: [.6, -.6, -.4]
})], {
  steps: [createScriptedStep("L", 0, .14, 8, 20, 0, 4), createScriptedStep("R", .52, .66, -9, 8, 0, 4)],
  face: "grin"
});
const finishesResult54 = finishesHelper73("lob", "lob:arc", {
  hip: [[0, [-1, -11, 0]], [.06, [-5, -15, -1], "out"], [.17, [4, -4, 2]], [.27, [7, -2, 3]], [.46, [6, -3, 2]], [.62, [1, -7, 0]], [.74, [0, -6, 0]]],
  pel: [[0, [14, -10, -2]], [.065, [16, -24, -8], "out"], [.18, [3, 4, 8]], [.29, [-1, 14, 13]], [.48, [0, 12, 11]], [.74, [9, 0, 0]]],
  sp: [[0, [9, -6, 0]], [.07, [10, -14, -10], "out"], [.19, [-3, 4, 12]], [.31, [-6, 10, 18]], [.5, [-4, 8, 14]], [.74, [6, 0, 0]]],
  hd: [[0, [0, 0, 0]], [.28, [-16, 0, -8]], [.52, [-16, 0, -6]], [.74, [0, 0, 0]]],
  R: [[0, [20, 36, -20, 86]], [.07, [8, 74, 0, 34], "out"], [.17, [120, 78, 14, 8], "whip"], [.25, [168, 24, 8, 5], "out"], [.48, [172, 14, 6, 10]], [.62, [104, 40, 0, 40]], [.74, [20, 22, 0, 42]]],
  rw: [[0, [0, -20, 0]], [.07, [-50, -30, 0]], [.17, [10, -20, 0]], [.24, [70, 44, 0], "hit"], [.5, [80, 60, 0]], [.7, [20, 4, 0]]],
  rf: [[0, [14, -20]], [.24, [6, -28]], [.5, [18, -14]], [.74, [24, -4]]],
  rc: [[0, [0, 0]], [.22, [20, 2]], [.5, [18, 2]], [.7, [0, 0]]],
  L: [[0, [40, 24, -36, 98]], [.08, [52, 46, -30, 92]], [.18, [48, 72, -40, 94]], [.34, [40, 78, -40, 92]], [.5, [34, 64, -26, 78]], [.74, [16, 24, 0, 46]]],
  lf: [[0, [14, -20]], [.18, [40, 6]], [.5, [40, 6]], [.74, [24, -4]]]
}, [ballKey(0, "R", [-15, 54, 17], {
  n: [-.8, -.3, -.5]
}), ballKey(.045, "R", [-24, 56, 14], {
  n: [-.6, -.7, -.35]
}), ballKey(.1, "R", [-34, 70, 8], {
  n: [-.3, -.92, -.25]
}), ballKey(.18, "R", [-25, 111, 15], {
  n: [-.35, -.8, -.45]
})], {
  steps: [createScriptedStep("L", .02, .15, 14, 12, 8, 4), createScriptedStep("R", .5, .64, -6, 6, 0, 4)],
  face: "grin",
  suits: (first, second) => .6 + .8 * second.quirk("arc") + 1.2 * first.oppNear
});
const finishesResult55 = finishesHelper73("lob", "lob:bloom", {
  hip: [[0, [0, -14, -1]], [.06, [0, -22, -3], "out"], [.17, [0, -4, 3]], [.27, [0, 0, 4]], [.46, [0, -1, 2]], [.62, [0, -6, 0]], [.74, [0, -6, 0]]],
  pel: [[0, [22, 2, 0]], [.06, [34, 2, 0], "out"], [.18, [4, 0, 0]], [.3, [-10, 0, 0]], [.48, [-8, 0, 0]], [.74, [8, 0, 0]]],
  sp: [[0, [14, 0, 0]], [.07, [24, 0, 0], "out"], [.19, [-2, 0, 0]], [.32, [-15, 0, 0]], [.5, [-11, 0, 0]], [.74, [6, 0, 0]]],
  hd: [[0, [-6, 0, 0]], [.07, [-20, 0, 0]], [.32, [-18, 0, 0]], [.52, [-20, 0, 0]], [.74, [0, 0, 0]]],
  L: [[0, [36, 14, -20, 60]], [.065, [54, 8, -10, 22], "out"], [.17, [112, 8, 0, 8], "whip"], [.25, [152, 26, 10, 4], "out"], [.4, [148, 50, 20, 8]], [.54, [100, 66, 16, 20]], [.74, [16, 28, 0, 40]]],
  R: [[0, [36, 14, -20, 60]], [.065, [54, 8, -10, 22], "out"], [.17, [114, 6, 0, 7], "whip"], [.25, [156, 22, 10, 4], "out"], [.41, [152, 46, 20, 8]], [.56, [100, 62, 16, 20]], [.74, [16, 28, 0, 40]]],
  lw: [[0, [-40, -20, 0]], [.065, [-60, -30, 0]], [.17, [-60, 0, 0]], [.24, [-50, 30, 0], "hit"], [.46, [-50, -20, 0]], [.72, [10, 0, 0]]],
  rw: [[0, [-40, -20, 0]], [.065, [-60, -30, 0]], [.17, [-60, 0, 0]], [.24, [-50, 30, 0], "hit"], [.46, [-50, -20, 0]], [.72, [10, 0, 0]]],
  lf: [[0, [14, -20]], [.24, [2, -32]], [.5, [4, -30]], [.74, [24, -4]]],
  rf: [[0, [14, -20]], [.24, [2, -32]], [.5, [4, -30]], [.74, [24, -4]]],
  lc: [[0, [0, 4]], [.24, [10, 2]], [.5, [6, 0]], [.7, [0, 0]]],
  rc: [[0, [0, 4]], [.24, [10, 2]], [.5, [6, 0]], [.7, [0, 0]]]
}, [ballKey(0, "RL", [-4, 48, 26], {
  n: [-.8, -.5, 0],
  m: [.8, -.5, 0]
}), ballKey(.06, "RL", [0, 40, 32], {
  n: [-.7, -.7, 0],
  m: [.7, -.7, 0]
}), ballKey(.18, "RL", [0, 90, 42], {
  n: [-.65, -.7, -.25],
  m: [.65, -.7, -.25]
})], {
  steps: [createScriptedStep("L", .02, .16, 11, 12, 6, 4), createScriptedStep("R", .52, .66, -10, 6, -4, 3)],
  face: "grin",
  suits: (first, second) => (.5 + 1.1 * second.quirk("bloom")) * (.4 + .6 * finishesHelper74(first)) * (1 - .6 * first.oppNear)
});
const finishesHelper80 = (...value) => [value, value];
const finishesHelper81 = (first, ...items) => items.map(item => ({
  ...item,
  suits: (first2, second) => first * (item.suits ? item.suits(first2, second) : 1)
}));
const finishesHelper82 = value => ({
  ...value,
  suits: (first, second) => (value.suits?.(first, second) ?? 1) * (1 + first.fire + 3 * first.lights)
});
const finishesHelper83 = value => {
  const flip = !value;
  const value2 = finishesHelper75(value, false);
  const value3 = finishesHelper75(value, true);
  const value4 = finishesHelper76(value);
  const value5 = finishesHelper77(value);
  const value6 = finishesHelper78(value);
  const value7 = finishesHelper79(value, false);
  const value8 = finishesHelper79(value, true);
  const apply = (x, y, z, w) => [finishesHelper64(x, y, z, w), finishesHelper64(x, y, z, {
    ...w,
    run: true
  })];
  return {
    back: [...apply(value2, "h_wrap", [20.32, 20.62, 21.3], {
      flip,
      turn: .5,
      often: 3
    }), ...apply(value3, "h_flow", [7.36, 7.62, 8.35], {
      flip: !flip,
      often: 3
    }), ...apply(value4, "give_two", [.02, .22, .64], {
      flip,
      often: 3,
      trunk: .6
    }).map(finishesHelper82), ...apply(value2, "give_step", [4.62, 4.9, 5.75], {
      flip,
      often: 2.5,
      trunk: .5
    })],
    nolook: [...apply(value5, "give_two", [.02, .21, .64], {
      flip,
      often: 3,
      turn: .6
    }), ...apply(value5, "get_walk", [1.8, 2.08, 2.94], {
      flip,
      often: 3,
      turn: .6,
      trunk: .5
    }), ...apply(value6, "free", [4.1, 4.43, 5.25], {
      flip,
      often: 3,
      trunk: .6
    }).map(finishesHelper82)],
    elbow: [...apply(value7, "h_draw", [14.1, 14.42, 15], {
      flip: !flip,
      often: 3,
      turn: .4,
      trunk: .6
    }), ...apply(value8, "h_wrap", [20.3, 20.68, 21.3], {
      flip,
      often: 3,
      turn: .4,
      trunk: .5
    })]
  };
};
const finishesResult56 = finishesHelper83(true);
const finishesResult57 = finishesHelper83(false);
const finishesResult58 = finishesHelper72();
const finishesSettings26 = {
  chest: finishesHelper80(...finishesHelper81(.12, finishesResult34, finishesResult35, finishesResult36, finishesResult37, finishesResult38), ...finishesHelper81(.3, finishesResult39), ...finishesResult58.chest),
  bounce: finishesHelper80(...finishesHelper81(.12, finishesResult40), ...finishesHelper81(.5, finishesResult41), ...finishesHelper81(.15, finishesResult42, finishesResult43, finishesResult44), ...finishesResult58.bounce),
  over: finishesHelper80(...finishesHelper81(.15, finishesResult45, finishesResult46, finishesResult47), ...finishesResult58.over),
  shovel: finishesHelper80(...finishesHelper81(.2, finishesResult48, finishesResult49, finishesResult50, finishesResult51, finishesResult52), ...finishesResult58.shovel),
  lob: finishesHelper80(...finishesHelper81(.12, finishesResult53, finishesResult54), ...finishesHelper81(.4, finishesResult55), ...finishesResult58.lob),
  back: [[...finishesHelper81(.4, finishesHelper75(true, false), finishesHelper75(true, true), finishesHelper76(true)), ...finishesResult56.back], [...finishesHelper81(.4, finishesHelper75(false, false), finishesHelper75(false, true), finishesHelper76(false)), ...finishesResult57.back]],
  nolook: [[...finishesHelper81(.4, finishesHelper77(true), finishesHelper78(true)), ...finishesResult56.nolook], [...finishesHelper81(.4, finishesHelper77(false), finishesHelper78(false)), ...finishesResult57.nolook]],
  elbow: [[...finishesHelper81(.4, finishesHelper79(true, false), finishesHelper79(true, true)), ...finishesResult56.elbow], [...finishesHelper81(.4, finishesHelper79(false, false), finishesHelper79(false, true)), ...finishesResult57.elbow]]
};
const finishesHelper84 = value => passes.map(record => finishesSettings26[record.id]);
const finishesSettings27 = {
  pocket: {
    R: [-14, 15, -6, 112],
    rw: [40, -46, 0],
    L: [4, -12, -34, 88],
    lw: [16, -26, 0]
  },
  knee: {
    R: [22, 9, -14, 62],
    rw: [34, -43, 0],
    L: [38, -7, -35, 40],
    lw: [-6, -24, 0]
  },
  hip: {
    R: [-46, 26, 2, 108],
    rw: [34, -40, 0],
    L: [-10, -34, -26, 66],
    lw: [36, -18, 0]
  },
  belly: {
    R: [3, 16, -22, 116],
    rw: [40, -48, 0],
    L: [14, -4, -36, 98],
    lw: [10, -26, 0]
  },
  chest: {
    R: [21, 27, -4, 138],
    rw: [56, -50, 0],
    L: [48, -2, -42, 112],
    lw: [12, -24, 0]
  },
  shoulder: {
    R: [9, 44, 60, 142],
    rw: [36, -60, 0],
    L: [96, -36, -84, 98],
    lw: [9, -36, 0]
  }
};
const finishesSettings29 = {
  straight: {
    R: [139, 40, -6, 18],
    rw: [76, -36, 0],
    L: [118, -22, -52, 56],
    lw: [-10, -28, 0]
  },
  back: {
    R: [155, 36, -12, 16],
    rw: [76, -38, 0],
    L: [128, -20, -44, 58],
    lw: [-8, -26, 0]
  },
  low: {
    R: [114, 40, 2, 36],
    rw: [82, -34, 0],
    L: [100, -20, -48, 70],
    lw: [-6, -26, 0]
  },
  wing: {
    R: [88, 100, 20, 42],
    rw: [40, -38, 0],
    L: [98, -16, -46, 74],
    lw: [0, -22, 0]
  },
  two: {
    R: [126, 74, -18, 32],
    rw: [-10, -36, 0],
    L: [126, 38, -18, 34],
    lw: [10, -30, 0],
    m: [.86, -.1, -.42]
  }
};
const finishesSettings30 = {
  R: [159, 24, -8, 5],
  rw: [86, 64, 0],
  rf: [30, 0],
  L: [112, -8, -40, 66],
  lw: [2, -6, 0],
  lf: [12, -18]
};
const finishesSettings31 = {
  goose: [[.065, finishesSettings30], [.26, {
    ...finishesSettings30,
    R: [155, 25, -8, 8],
    L: [80, 14, -28, 74]
  }], [.4, {
    R: [148, 24, -8, 12],
    rw: [84, 64, 0],
    L: [44, 22, -14, 66],
    lw: [12, 0, 0]
  }]],
  splash: [[.09, {
    R: [140, 74, 0, 14],
    rw: [20, 24, 0],
    rf: [6, -26],
    L: [140, 74, 0, 14],
    lw: [20, 24, 0],
    lf: [6, -26]
  }], [.25, {
    R: [98, 118, 0, 12],
    rw: [10, -16, 0],
    L: [98, 118, 0, 12],
    lw: [10, -16, 0]
  }], [.41, {
    R: [58, 100, 4, 30],
    rw: [20, 10, 0],
    L: [58, 100, 4, 30],
    lw: [20, 10, 0]
  }]],
  stream: [[.07, {
    R: [172, 8, -14, 4],
    rw: [80, 20, 0],
    rf: [6, 4],
    L: [168, 0, -14, 8],
    lw: [70, 10, 0],
    lf: [6, 4]
  }], [.27, {
    R: [170, 6, -14, 5],
    rw: [80, 24, 0],
    L: [166, -2, -14, 8],
    lw: [72, 14, 0]
  }], [.42, {
    R: [120, 40, -6, 20],
    rw: [60, 10, 0],
    L: [116, 44, -6, 22],
    lw: [50, 6, 0]
  }]],
  barrier: [[.08, {
    R: [160, 28, 0, 4],
    rw: [86, -4, 0],
    rf: [4, -8],
    L: [156, 26, 0, 6],
    lw: [84, -8, 0],
    lf: [4, -8]
  }], [.3, {
    R: [158, 28, 0, 4],
    rw: [86, -4, 0],
    L: [154, 26, 0, 6],
    lw: [84, -8, 0]
  }], [.44, {
    R: [122, 24, 0, 6],
    rw: [80, -10, 0],
    L: [116, 22, 0, 8],
    lw: [78, -12, 0]
  }]],
  aerial: [[.07, {
    R: [160, 32, -6, 4],
    rw: [84, 62, 0],
    rf: [26, -6],
    L: [120, 52, 14, 56],
    lw: [0, -20, 0],
    lf: [0, -30]
  }], [.28, {
    R: [157, 38, -6, 6],
    rw: [84, 66, 0],
    L: [126, 84, 24, 38],
    lw: [0, -26, 0]
  }], [.43, {
    R: [150, 34, -6, 10],
    rw: [84, 62, 0],
    L: [104, 96, 22, 40],
    lw: [0, -16, 0]
  }]],
  done: [[.06, {
    R: [148, 26, -6, 8],
    rw: [86, 50, 0],
    rf: [26, 0],
    L: [94, 0, -38, 72],
    lw: [4, -4, 0]
  }], [.17, {
    R: [92, 24, -8, 58],
    rw: [70, 20, 0],
    L: [44, 12, -20, 70],
    lw: [12, 0, 0]
  }], [.32, {
    R: [18, 14, 0, 46],
    rw: [30, 6, 0],
    L: [12, 12, 0, 40],
    lw: [24, 4, 0]
  }]],
  flare: [[.07, {
    R: [142, 58, 6, 8],
    rw: [62, 54, 0],
    rf: [24, -8],
    L: [90, 14, -32, 84],
    lw: [6, -6, 0]
  }], [.25, {
    R: [100, 108, 12, 10],
    rw: [30, 40, 0],
    L: [54, 40, -10, 86],
    lw: [12, 0, 0]
  }], [.41, {
    R: [56, 92, 8, 28],
    rw: [24, 20, 0],
    L: [30, 40, 0, 62],
    lw: [18, 6, 0]
  }]],
  press: [[.08, {
    R: [136, 34, 4, 6],
    rw: [86, -30, 0],
    rf: [2, -24],
    L: [62, 20, -36, 108],
    lw: [10, 10, 0],
    lf: [66, 14]
  }], [.28, {
    R: [132, 34, 4, 5],
    rw: [86, -34, 0],
    rf: [2, -26],
    L: [30, 40, -14, 118],
    lw: [20, 20, 0],
    lf: [72, 14]
  }], [.42, {
    R: [114, 32, 4, 12],
    rw: [84, -28, 0],
    L: [18, 44, -6, 104],
    lw: [20, 20, 0],
    lf: [70, 14]
  }]],
  wave: [[.065, finishesSettings30], [.18, {
    R: [138, 30, -4, 34],
    rw: [84, 20, 0],
    rf: [10, -10],
    L: [100, 24, -24, 54],
    lw: [6, -20, 0]
  }], [.29, {
    R: [108, 34, -2, 40],
    rw: [80, 66, 0],
    rf: [30, 0],
    L: [80, 42, -10, 36],
    lw: [14, 40, 0]
  }], [.42, {
    R: [80, 36, 0, 22],
    rw: [76, -22, 0],
    rf: [10, -10],
    L: [54, 44, 0, 30],
    lw: [24, -18, 0]
  }]],
  string: [[.065, {
    ...finishesSettings30,
    L: [116, -8, -38, 58],
    lf: [60, 14]
  }], [.17, {
    ...finishesSettings30,
    R: [160, 26, -8, 4],
    L: [70, 12, -34, 122],
    lw: [10, 14, 0],
    lf: [74, 14]
  }], [.3, {
    ...finishesSettings30,
    R: [156, 28, -8, 6],
    L: [2, 16, -24, 122],
    lw: [16, 10, 0],
    lf: [76, 14]
  }], [.42, {
    R: [140, 28, -6, 16],
    rw: [84, 56, 0],
    L: [-16, 20, -10, 96],
    lw: [20, 6, 0],
    lf: [60, 10]
  }]],
  beat: [[.07, {
    R: [146, 40, 0, 12],
    rw: [84, 30, 0],
    rf: [30, 6],
    L: [146, 40, 0, 12],
    lw: [84, 30, 0],
    lf: [30, 6]
  }], [.2, {
    R: [128, 44, 0, 30],
    rw: [84, -30, 0],
    rf: [60, 12],
    L: [134, 44, 0, 26],
    lw: [84, -30, 0],
    lf: [60, 12]
  }], [.31, {
    R: [58, 36, 0, 34],
    rw: [84, 40, 0],
    rf: [66, 14],
    L: [66, 38, 0, 40],
    lw: [84, 20, 0],
    lf: [66, 14]
  }], [.42, {
    R: [40, 40, 0, 62],
    rw: [80, 0, 0],
    L: [42, 42, 0, 60],
    lw: [80, 0, 0]
  }]],
  tip: [[.09, {
    R: [150, 42, 0, 8],
    rw: [86, 34, 0],
    rf: [8, -10],
    L: [150, 42, 0, 8],
    lw: [86, 34, 0],
    lf: [8, -10]
  }], [.27, {
    R: [126, 38, 0, 8],
    rw: [88, 70, 0],
    L: [126, 38, 0, 8],
    lw: [88, 70, 0]
  }], [.42, {
    R: [78, 38, 0, 24],
    rw: [86, 50, 0],
    L: [78, 38, 0, 24],
    lw: [86, 50, 0]
  }]],
  fist: [[.065, finishesSettings30], [.19, {
    ...finishesSettings30,
    R: [150, 24, -8, 16],
    rw: [86, 40, 0],
    rf: [80, 18],
    L: [82, 8, -30, 80]
  }], [.33, {
    R: [84, 22, -10, 96],
    rw: [60, 24, 0],
    rf: [82, 18],
    L: [40, 18, -14, 70],
    lw: [12, 0, 0]
  }], [.44, {
    R: [34, 18, -10, 112],
    rw: [40, 20, 0],
    rf: [82, 18],
    L: [22, 18, -4, 54],
    lw: [18, 4, 0]
  }]],
  lid: [[.08, {
    R: [148, 34, -2, 12],
    rw: [84, 44, 0],
    rf: [22, -8],
    L: [140, 24, -10, 44],
    lw: [70, 10, 0],
    lf: [16, -10]
  }], [.27, {
    R: [144, 34, -2, 14],
    rw: [84, 50, 0],
    L: [124, 96, 16, 34],
    lw: [76, -6, 0],
    lf: [8, -20]
  }], [.42, {
    R: [116, 34, -2, 26],
    rw: [80, 36, 0],
    L: [84, 88, 10, 40],
    lw: [70, 0, 0]
  }]],
  petals: [[.08, {
    R: [163, 24, -8, 4],
    rw: [84, 48, 0],
    rf: [4, -28],
    L: [132, 6, -32, 40],
    lw: [-14, -24, 0],
    lf: [0, -30]
  }], [.26, {
    R: [150, 46, -2, 12],
    rw: [54, 56, 0],
    rf: [2, -30],
    L: [122, 58, -4, 28],
    lw: [0, -28, 0],
    lf: [0, -30]
  }], [.43, {
    R: [112, 74, 2, 20],
    rw: [36, 20, 0],
    rf: [6, -26],
    L: [82, 78, 4, 26],
    lw: [10, 4, 0],
    lf: [6, -26]
  }]],
  branches: [[.1, {
    R: [156, 38, 0, 8],
    rw: [82, 30, 0],
    rf: [14, -14],
    L: [138, 52, 8, 30],
    lw: [50, 6, 0],
    lf: [12, -18]
  }], [.3, {
    R: [148, 54, 6, 14],
    rw: [80, 34, 0],
    L: [122, 90, 16, 24],
    lw: [60, 16, 0]
  }], [.44, {
    R: [138, 56, 6, 20],
    rw: [80, 30, 0],
    L: [98, 92, 14, 30],
    lw: [60, 12, 0]
  }]],
  short: [[.055, {
    R: [142, 26, -8, 12],
    rw: [86, 50, 0],
    rf: [24, 0],
    L: [90, -4, -38, 78],
    lw: [4, -8, 0]
  }], [.16, {
    R: [104, 24, -12, 76],
    rw: [76, 10, 0],
    L: [54, 10, -24, 82],
    lw: [12, 0, 0]
  }], [.32, {
    R: [40, 18, -12, 96],
    rw: [50, -6, 0],
    L: [28, 16, -14, 84],
    lw: [16, 0, 0]
  }]]
};
const finishesHelper85 = value => ({
  ll: [13, 6, 8, 24],
  rl: [15, 5, 8, 26],
  la: [8, 0],
  ra: [8, 0],
  z: 0,
  low: 4,
  pitch: 8,
  yaw: 4,
  roll: 0,
  ...value
});
finishesHelper85({});
finishesHelper85({
  ll: [9, 6, 8, 14],
  rl: [10, 6, 8, 16],
  la: [2, 0],
  ra: [2, 0],
  low: 2,
  pitch: 5
});
finishesHelper85({
  ll: [22, 18, 18, 34],
  rl: [22, 18, 18, 36],
  la: [-4, 0],
  ra: [-4, 0],
  low: 7,
  pitch: 13,
  z: -1
});
finishesHelper85({
  ll: [6, 5, 7, 10],
  rl: [26, 6, 8, 54],
  la: [18, 0],
  ra: [10, 0],
  z: 1,
  low: 2.5,
  pitch: 6,
  roll: 3,
  late: ["R", -9, 7, -8]
});
finishesHelper85({
  ll: [2, 5, 7, 12],
  rl: [6, 5, 7, 16],
  la: [34, 0],
  ra: [34, 0],
  z: 3,
  low: 1,
  pitch: 7,
  late: ["L", 7, 12, 4]
});
finishesHelper85({
  ll: [27, 6, 8, 20],
  rl: [20, 6, 8, 34],
  la: [-8, 0],
  ra: [0, 0],
  z: -4,
  low: 3.5,
  pitch: -3,
  late: ["R", -8, -14, -14]
});
finishesHelper85({
  ll: [26, 6, 8, 22],
  rl: [30, 8, 8, 52],
  la: [-6, 0],
  ra: [4, 0],
  z: -3,
  low: 5,
  pitch: -5,
  late: ["R", -9, -20, -18]
});
finishesHelper85({
  ll: [10, 8, 16, 18],
  rl: [20, 7, 4, 40],
  la: [12, 0],
  ra: [8, 0],
  z: 0,
  low: 3,
  pitch: 6,
  yaw: 40,
  roll: 4,
  late: ["R", -4, 9, 46]
});
finishesHelper85({
  ll: [8, 9, 10, 14],
  rl: [16, 16, 10, 44],
  la: [12, 0],
  ra: [12, 0],
  low: 3,
  pitch: 6,
  yaw: 8,
  roll: 5,
  late: ["R", -5, 2, 2]
});
finishesHelper85({
  ll: [16, 16, 10, 42],
  rl: [8, 9, 10, 16],
  la: [12, 0],
  ra: [12, 0],
  low: 3,
  pitch: 6,
  yaw: 14,
  roll: -5,
  late: ["L", 5, 0, 12]
});
finishesHelper85({
  ll: [12, 5, 6, 16],
  rl: [-8, 6, 8, 47],
  la: [8, 0],
  ra: [12, 0],
  z: 3,
  low: 1.5,
  pitch: 8,
  yaw: -8,
  roll: 3,
  go: [1, 6],
  late: ["R", -7, 17, -6, .2]
});
finishesHelper85({
  ll: [-8, 6, 8, 46],
  rl: [12, 5, 6, 18],
  la: [12, 0],
  ra: [8, 0],
  z: 3,
  low: 1.5,
  pitch: 8,
  yaw: 16,
  roll: -3,
  go: [-1, 6],
  late: ["L", 7, 15, 10, .2]
});
finishesHelper85({
  ll: [31, 6, 18, 20],
  rl: [34, 8, 18, 28],
  la: [-7, 0],
  ra: [-5, 0],
  z: -4,
  low: 5,
  pitch: -3,
  yaw: 32,
  roll: 4,
  go: [1, -3],
  late: ["L", 10, -15, 34, .17]
});
finishesHelper85({
  ll: [31, 9, 10, 40],
  rl: [34, 9, 10, 45],
  la: [0, 0],
  ra: [2, 0],
  z: -2,
  low: 9,
  pitch: 17
});
finishesHelper85({
  ll: [62, 2, 4, 78],
  rl: [22, 5, 8, 24],
  la: [10, 0],
  ra: [-2, 0],
  z: -3,
  low: 4,
  pitch: -4,
  yaw: 14,
  roll: -5,
  go: [-1, -2],
  late: ["L", 8, -16, 22, .24]
});
finishesHelper85({
  ll: [9, -5, 6, 16],
  rl: [24, 34, 12, 54],
  la: [6, 0],
  ra: [14, 0],
  low: 3,
  pitch: 5,
  yaw: 6,
  roll: 10,
  go: [2, 0],
  late: ["R", -15, 4, -14, .24]
});
finishesHelper85({
  ll: [24, 34, 12, 52],
  rl: [9, -5, 6, 18],
  la: [14, 0],
  ra: [6, 0],
  low: 3,
  pitch: 5,
  yaw: 8,
  roll: -10,
  go: [-2, 0],
  late: ["L", 15, 2, 16, .24]
});
finishesHelper85({
  ll: [22, 8, 8, 40],
  rl: [24, 7, 8, 44],
  la: [0, 0],
  ra: [0, 0],
  low: 8,
  pitch: 22
});
finishesHelper85({
  ll: [36, 12, 12, 66],
  rl: [40, 12, 12, 72],
  la: [0, 0],
  ra: [2, 0],
  z: -2,
  low: 15,
  pitch: 24
});
function finishesHelper86(value) {
  const {
    def,
    style
  } = value;
  const {
    shoot,
    deep
  } = def.stats;
  const value2 = motionUnit((shoot - 50) / 45);
  const matches = def.pos === "BIG";
  return {
    load: value2 > .7 ? "chest" : matches ? "belly" : "pocket",
    set: matches ? "crown" : "brow",
    let: "straight",
    follow: value2 < .3 ? "done" : "goose",
    legs: matches ? "dangle" : value.quirk("legs") < .5 ? "hang" : "quiet",
    down: matches ? "flat" : "soft",
    low: motionLerp(9, 15, 1 - value2) * motionLerp(1, .7, style.heavy) + (deep - 60) * .02,
    top: .34,
    way: value2 < .25 ? "hitch" : "flow",
    lean: 0,
    turn: 8 + 8 * value.quirk("turn"),
    roll: 0,
    arch: 5,
    wide: 7.5 * style.width,
    ahead: 3,
    feet: "two",
    kick: 1,
    head: [0, 0, 0],
    off: 0,
    keep: motionLerp(9, 4, value2),
    loose: motionLerp(1.1, .4, value2),
    cheek: motionUnit(style.flair - .7),
    ...finishesSettings33[def.id]
  };
}
const finishesSettings35 = {
  walkin: {
    id: "walkin",
    load: 5.8,
    set: 6.13,
    go: 6.29,
    drop: 6.55
  },
  square: {
    id: "square",
    load: 9.38,
    set: 9.7,
    go: 9.885,
    drop: 10.12
  },
  rhythm: {
    id: "rhythm",
    load: 12.64,
    set: 12.96,
    go: 13.145,
    drop: 13.4
  },
  jumper: {
    id: "jumper",
    load: 2.94,
    set: 3.17,
    go: 3.38,
    drop: 3.68
  },
  set: {
    id: "set",
    load: 3.66,
    set: 3.95,
    go: 4.115,
    drop: 5.08
  },
  free: {
    id: "free",
    load: 3.62,
    set: 4.18,
    go: 4.41,
    drop: 4.84
  }
};
const finishesObject3 = new Float64Array(recordedChannels);
const finishesObject4 = new Float64Array(recordedChannels);
const finishesLimit5 = 1.5;
const finishesHelper87 = (x, y, z, w) => {
  const minValue = Math.min(z + finishesLimit5, w * y / 2.1);
  const ratio = 2 * minValue / w;
  const value = motionClamp((x - y + ratio) / ratio, 0, 1);
  return finishesLimit5 - minValue * (1 - value * value);
};
function finishesHelper88(x, y, z, w = false) {
  const value = getMotion().acts.get(x);
  sampleMotionFrame(value, motionClamp((y - value.from) * captureHz, 0, value.n - 1), w, finishesObject3, finishesObject4);
  for (let index = 0; index < recordedPoseChannels.length; index++) {
    z[recordedPoseChannels[index]] = finishesObject3[index];
  }
  return value.unit;
}
function finishesHelper89(record, y, z) {
  const value = finishesHelper88(record.id, y, z, record.mirror);
  if ("up" in record && !record.flat && y > record.up && y < record.down) {
    z[hipY] -= .5 * 9.81 * (y - record.up) * (record.down - y) / value;
  }
}
const finishesObject5 = new Set(["goose", "stream", "barrier", "aerial", "press", "lid", "petals", "branches", "tip"]);
const finishesHelper90 = (x, y, z) => {
  const ratio = (x - y) / z;
  if (ratio > 8) {
    return x;
  }
  if (ratio < -8) {
    return y;
  }
  return y + z * Math.log(1 + Math.exp(ratio));
};
const finishesLimit6 = -13;
const finishesLimit7 = 3;
const finishesLimit8 = -3;
const finishesHelper91 = (value, value2, value3, value4, value5, value6) => {
  const value7 = value[pelvisPitch] + value[spinePitch];
  const value8 = value2 < value4 ? motionLerp(value5, finishesLimit7, motionSmoothstep(value3 + .03, value4, value2)) : motionLerp(finishesLimit7, finishesLimit8, motionSmoothstep(value4 + .15, value4 + .6, value2));
  const value9 = (finishesHelper90(value7, value8, 4) - value7) * value6;
  value[pelvisPitch] += .55 * value9;
  value[spinePitch] += .45 * value9;
};
function finishesHelper92(x, y, z, w) {
  const value = x[y + shoulderPitch];
  const value2 = x[y + shoulderSpread];
  const value3 = motionSmoothstep(80, 40, value);
  x[y + shoulderPitch] += (finishesHelper90(value, -10, 7) - value) * z;
  if (value2 > 0) {
    x[y + shoulderSpread] += (30 * Math.tanh(value2 / 30) - value2) * z * value3;
  }
  x[y + elbowBend] += z * 14 * motionSmoothstep(40, 10, x[y + elbowBend]) + w * 26 * motionSmoothstep(15, 60, value) * motionSmoothstep(70, 30, x[y + elbowBend]);
}
const finishesSettings37 = {
  own: .45,
  drop: 1,
  wing: .7,
  guard: .55,
  long: .75,
  steer: 1
};
function finishesHelper93(value, value2, value3, value4, value5) {
  const value6 = jumpShots.find(record => record.id === value);
  const liftoff = value6.liftoff;
  const release = value6.ideal;
  const value7 = value6.dur - .07;
  const {
    up,
    hands,
    down
  } = value4;
  const value8 = value4.drop ?? down;
  const value9 = finishesHelper97(value3, value6);
  const value10 = finishesHelper98(value6);
  const values = finishesHelper101(value3);
  const value11 = values[values.length - 1][0];
  const value12 = value3.hands === "drop" || value3.follow === "done" || value3.follow === "short";
  const tail = Math.max(.5, down.out - down.down - .07);
  const value13 = value6.dur + tail;
  const value14 = motionClamp(liftoff - (up.up - up.low) / 1.55, .055, .115);
  const value15 = finishesObject6.has(value3.follow);
  const value16 = value12 ? .13 : value15 ? motionClamp(1.6 / value3.keep * (value4.hold ?? 1), .24, .44) : finishesObject5.has(value3.follow) ? motionClamp(1.8 / value3.keep * (value4.hold ?? 1), .24, .64) : Math.max(value11, motionClamp(1.55 / value3.keep * (value4.hold ?? 1), .28, .58));
  const minValue = Math.min(release + value16, value13 - .42);
  const value17 = value12 ? minValue : Math.min(minValue, release + motionClamp(value16 * (value15 ? .8 : finishesSettings37[value3.hands]), .17, .44));
  const take = contactsHelper1(down.id, [[down.up - liftoff * 1.15, 0], [down.up, liftoff], [down.down, value7], [down.down + .07, value7 + .07], [down.down + .14, value7 + .14], [down.down + value13 - value7, value13]], down.mirror);
  const take2 = contactsHelper1(up.id, [[up.low - value14 * 1.4, 0], [up.low, value14], [up.up, liftoff], [up.up + (up.down - up.up) * .5, motionLerp(liftoff, value7, .48)], [up.down, value7], [up.down + .4, value7 + .4]], up.mirror);
  const value18 = contactsHelper1(hands.id, [[hands.load - value14 * 1.2, 0], [hands.load, value14 + .012], [hands.set, value9], [hands.go, release - .015], [hands.go + .05, release + .04], [hands.drop, Math.max(minValue + .05, release + hands.drop - hands.go)], [hands.drop + .4, Math.max(minValue + .05, release + hands.drop - hands.go) + .4]]);
  const value19 = clipWithTail(`${value2} arms`, value6.dur, .6, () => finishesHelper102(value3, value6));
  const float64Array = new Float64Array(poseSize);
  const float64Array2 = new Float64Array(poseSize);
  const float64Array3 = new Float64Array(poseSize);
  const float64Array4 = new Float64Array(poseSize);
  let result = null;
  let result2 = null;
  let result3 = null;
  let result4 = null;
  let result5 = 0;
  let result6 = 0;
  let result7 = 0;
  const value20 = release + values[0][0] + .06;
  const value21 = release + (finishesObject5.has(value3.follow) && value3.hands !== "steer" ? values.slice(0, 2) : values)[finishesObject5.has(value3.follow) && value3.hands !== "steer" ? Math.min(1, values.length - 1) : values.length - 1][0];
  const apply = (first, second) => {
    finishesHelper89(hands, value18.at(first), second);
  };
  const apply2 = () => {
    const items = [0, value14 + .012, motionLerp(value14, value9, .55), value9, ...(value3.way === "rest" ? [motionLerp(value9, value10, .36)] : value3.way === "hitch" ? [motionLerp(value9, value10, .26), motionLerp(value9, value10, .5)] : []), value10, release, release + values[0][0], release + values[0][0] + .06];
    const apply3 = value26 => items.map(item => {
      sampleKeyframes(value19, item, float64Array3);
      apply(item, float64Array);
      return [item, [0, 1, 2, 3].map(item2 => float64Array3[value26 + item2] - float64Array[value26 + item2])];
    });
    result = createChannelClip(`${value2} own`, value20, {
      L: apply3(leftArm),
      R: apply3(rightArm)
    }, {
      lag: 0
    });
    const items2 = finishesSettings32[value3.legs];
    const apply4 = value26 => motionLerp(liftoff, value7, value26);
    const value25 = (value4.legs ?? .55) * value3.kick;
    const items3 = [0, 0, 0, 0];
    const apply5 = value26 => [[apply4(.04), items3], ...items2.map(item => [apply4(item[0]), item[value26].map((item2, index) => (item2 - finishesTable12[value26 - 1][index]) * value25)]), [apply4(.93), items3]];
    const apply6 = value26 => [[apply4(.04), [0, 0]], ...items2.map(item => [apply4(item[0]), [(item[value26][0] - finishesTable12[value26 - 1][0]) * value25, item[value26][1] * value25]]), [apply4(.93), [0, 0]]];
    result2 = createChannelClip(`${value2} legs`, value13, {
      ll: apply5(1),
      rl: apply5(2),
      la: apply6(3),
      ra: apply6(4)
    }, {
      lag: 0
    });
    result3 = new Float64Array(poseSize);
    finishesHelper89(up, take2.at(release), result3);
    result4 = new Float64Array(poseSize);
    finishesHelper89(down, down.down, result4);
    result7 = 360 * Math.round(result4[pelvisYaw] / 360);
    result6 = result4[pelvisYaw] - result7;
    finishesHelper89(down, down.down + .2, result4);
    finishesHelper89(up, up.low, float64Array);
    result5 = motionLerp(-float64Array[hipY], motionClamp(value3.low + 2, .55 * Math.max(4, -float64Array[hipY]), 1.8 * Math.max(4, -float64Array[hipY])), value4.depth ?? .7);
  };
  const value22 = value4.trunk ?? .6;
  const ratio = 4 * value6.hop / (value7 - liftoff) / .0193;
  const value23 = contactsHelper2(value2, value13, take, {
    flight: down.flat ? undefined : [liftoff, value7],
    base: {
      rf: [24, 2],
      lf: [24, 0]
    },
    shape: (first, second) => {
      if (!result) {
        apply2();
      }
      const value25 = motionSmoothstep(release + .02, value7 - .05, second);
      first[pelvisYaw] -= result7;
      if (second < value7) {
        first[pelvisYaw] = result6 + motionClamp(first[pelvisYaw] - result6, -38, 38) * motionSmoothstep(value7 - .3, value7, second);
      }
      finishesHelper89(up, take2.at(second), float64Array4);
      const items = [];
      for (const item of [headPitch, headYaw, headRoll]) {
        items.push(.35 * motionLerp(float64Array4[item] - result3[item], first[item] - result4[item], value25));
      }
      if (second < liftoff + .12) {
        float64Array4[hipY] += (finishesHelper87(second, liftoff, result5, ratio) - float64Array4[hipY]) * (1 - motionSmoothstep(liftoff + .01, liftoff + .12, second));
      }
      if (second > value7 - .06) {
        first[hipY] *= 1 - .45 * motionSmoothstep(value7 - .06, value7 + .04, second) * motionSmoothstep(value7 + .5, value7 + .24, second);
      }
      for (let index = 0; index < leftArm; index++) {
        first[index] = float64Array4[index] + (first[index] - float64Array4[index]) * value25;
      }
      for (let index2 = leftLeg; index2 < rightLeg + legChannels; index2++) {
        first[index2] = float64Array4[index2] + (first[index2] - float64Array4[index2]) * value25;
      }
      sampleKeyframes(result2, second, float64Array3);
      for (let index3 = leftLeg; index3 < rightLeg + legChannels; index3++) {
        first[index3] += float64Array3[index3];
      }
      if (second < liftoff) {
        const value26 = motionSmoothstep(0, value14, second);
        const value27 = (1 - motionSmoothstep(value14, liftoff, second)) * (value4.from ?? .6);
        const [from, from2, from3, from4, from5] = value3.from;
        const [deep, deep2, deep3, deep4, deep5] = value3.deep;
        first[hipX] += motionLerp(from, deep, value26) * value27;
        first[hipZ] += motionLerp(from2, deep2, value26) * value27;
        first[pelvisPitch] += motionLerp(from3, deep3, value26) * value27;
        first[pelvisYaw] += motionLerp(from4, deep4, value26) * value27;
        first[pelvisRoll] += motionLerp(from5, deep5, value26) * value27;
        first[spineRoll] -= motionLerp(from5, deep5, value26) * value27 * .4;
      }
      if (value4.stay) {
        const value28 = value4.stay * motionSmoothstep(.02, liftoff, second) * (1 - motionSmoothstep(liftoff + .02, value7 - .1, second));
        const value29 = value4.stay * motionSmoothstep(liftoff - .03, liftoff + .03, second) * (1 - motionSmoothstep(liftoff + .06, value7 - .14, second));
        first[hipZ] += value28;
        first[hipY] -= .3 * value28;
        first[leftLeg] += 1.9 * value29;
        first[rightLeg] += 1.1 * value29;
      }
      const value30 = motionSmoothstep(value14, value9, second) * (1 - motionSmoothstep(release + .1, value7 + .06, second)) * value22;
      first[pelvisPitch] += value3.lean * .8 * value30;
      first[spinePitch] += (value3.lean * .3 - value3.arch * .6) * value30;
      first[pelvisRoll] += value3.roll * value30;
      first[spineRoll] -= value3.roll * .35 * value30;
      first[pelvisYaw] += (value3.turn - result3[pelvisYaw]) * motionSmoothstep(value14, value9, second) * (1 - motionSmoothstep(value7, value7 + .35, second)) * value22;
      [headPitch, headYaw, headRoll].forEach((item5, index8) => {
        first[item5] = motionClamp(items[index8], -14, 14) + value3.head[index8] * value30 * 1.2;
      });
      finishesHelper91(first, second, release, value7, finishesLimit6 + .85 * Math.min(0, value3.lean), motionSmoothstep(value14, liftoff, second));
      if (value3.off) {
        const value31 = motionSmoothstep(release + .14, release + .32, second) * (1 - motionSmoothstep(value13 - .35, value13, second));
        first[lookWeight] *= 1 - .9 * value31;
        first[headYaw] += value3.off * value31;
      }
      if (value3.help) {
        const value32 = value3.help * motionSmoothstep(release + .08, release + .32, second) * (1 - motionSmoothstep(value6.dur + .05, value6.dur + .45, second));
        first[hipX] += 3 * value32;
        first[pelvisRoll] += 9 * value32;
        first[spineRoll] += 13 * value32;
        first[headRoll] += 11 * value32;
      }
      if (second < value20) {
        apply(second, float64Array);
        sampleKeyframes(result, second, float64Array3);
        for (const item2 of [leftArm, rightArm]) {
          for (let index4 = shoulderPitch; index4 <= elbowBend; index4++) {
            float64Array[item2 + index4] += float64Array3[item2 + index4];
          }
        }
      }
      sampleKeyframes(value19, Math.min(second, value21), float64Array3);
      for (const item3 of [leftArm, rightArm]) {
        const value33 = item3 === leftArm ? value17 : minValue;
        const value34 = motionSmoothstep(release + values[0][0], value20, second);
        const value35 = motionSmoothstep(value33 - .02, value33 + .38, second);
        const value36 = motionSmoothstep(value33 - .1, value33 + .22, second);
        if (value36 > 0) {
          finishesHelper89(value8, value8.drop + .85 * Math.max(0, second - value33), float64Array2);
        }
        for (let index5 = shoulderPitch; index5 <= elbowBend; index5++) {
          const value37 = value34 < 1 ? motionLerp(float64Array[item3 + index5], float64Array3[item3 + index5], value34) : float64Array3[item3 + index5];
          first[item3 + index5] = value36 > 0 ? motionLerp(value37, float64Array2[item3 + index5], index5 === elbowBend ? value36 : value35) : value37;
        }
      }
      const value38 = motionSmoothstep(release + .12, Math.max(minValue, release + .4), second) * (1 - motionSmoothstep(minValue - .05, minValue + .2, second));
      first[rightArm + shoulderPitch] -= 15 * value38;
      first[rightArm + elbowBend] += 13 * value38;
      for (const item4 of [leftArm, rightArm]) {
        const value39 = item4 === leftArm ? value17 : minValue;
        const value40 = motionSmoothstep(value39, value39 + .2, second);
        sampleKeyframes(value19, Math.min(second, value39 + .02), float64Array3);
        if (value40 > 0) {
          finishesHelper89(value8, value8.drop + .85 * (second - value39), float64Array2);
        }
        for (let index6 = wristPitch; index6 <= wristRoll; index6++) {
          first[item4 + index6] = float64Array3[item4 + index6] + (value40 > 0 ? (float64Array2[item4 + index6] - float64Array3[item4 + index6]) * value40 : 0);
        }
        for (let index7 = fingerCurl; index7 <= thumbCurl; index7++) {
          first[item4 + index7] = float64Array3[item4 + index7] + (first[item4 + index7] - float64Array3[item4 + index7]) * value40;
        }
        finishesHelper92(first, item4, value40, motionSmoothstep(value39 - .12, value39 + .06, second) * (1 - motionSmoothstep(value39 + .14, value39 + .36, second)));
        const value41 = first[item4 + shoulderPitch];
        const distance = Math.hypot(value41, first[item4 + shoulderSpread]);
        first[item4 + elbowBend] = Math.max(3, first[item4 + elbowBend]);
        first[item4 + clavicleRoll] = motionClamp(value41 * .05, -7, 8);
        first[item4 + claviclePitch] = 1 + Math.max(0, distance - 40) * .09;
      }
      value4.grand?.(first, second, liftoff, release, value7);
    }
  });
  const maxValue = Math.max(minValue, release + (value4.trail ?? (value12 ? 0 : motionClamp(1.7 / value3.keep * (value4.hold ?? 1), .36, .72))));
  const value24 = maxValue + .42;
  return {
    clip: Object.assign(value23, {
      dur: value6.dur
    }),
    take: take2,
    lands: {
      at: motionLerp(release, value7, .4),
      take
    },
    trail: maxValue > value6.dur - .05 ? finishesHelper94(value23, minValue, maxValue, value24) : undefined,
    track: compileBallPath(finishesHelper95(value3, value6)),
    release,
    planted: true,
    rise: 7,
    tail,
    live: .3,
    beats: [liftoff, value7],
    vary: {
      pose: .22 + .25 * value3.loose,
      time: .3 + .4 * value3.loose
    },
    face: "focus",
    ...value5
  };
}
function finishesHelper94(entry, y, out, w = out + .42) {
  return {
    clip: lazyClip(`${entry.name} trail`, w, {
      lag: 0,
      mask: {
        hips: 0,
        legs: 0,
        torso: .3,
        head: .4
      }
    }, () => {
      const value = Math.ceil(w * 20);
      const value2 = (value + 1) * poseSize;
      const times = Float64Array.from({
        length: value + 1
      }, (first, second) => second / value * w);
      const val = new Float64Array(value2);
      const float64Array = new Float64Array(value2);
      const float64Array2 = new Float64Array(poseSize);
      const rightArm2 = rightArm;
      const leftArm2 = leftArm;
      times.forEach((item, index3) => {
        const maxValue2 = Math.max(0, item - y);
        const value3 = motionSmoothstep(0, .2, maxValue2);
        const value4 = motionSmoothstep(0, out - y + .2, maxValue2);
        const value5 = motionSmoothstep(0, .26, maxValue2);
        sampleKeyframes(entry, Math.min(item, y), float64Array2);
        float64Array2[rightArm2 + shoulderPitch] -= 26 * value4;
        float64Array2[rightArm2 + elbowBend] += 16 * value4 + 5 * Math.sin(maxValue2 * 10.4) * value3;
        float64Array2[rightArm2 + shoulderSpread] += 6 * Math.sin(maxValue2 * 5.2) * value3;
        for (const [item2, item3] of [[shoulderPitch, 12], [shoulderSpread, 16], [shoulderTwist, 0], [elbowBend, 62]]) {
          float64Array2[leftArm2 + item2] += (item3 - float64Array2[leftArm2 + item2]) * value5;
        }
        val.set(float64Array2, index3 * poseSize);
      });
      for (let index = 0; index <= value; index++) {
        for (let index2 = 0; index2 < poseSize; index2++) {
          const maxValue = Math.max(0, index - 1);
          const minValue = Math.min(value, index + 1);
          float64Array[index * poseSize + index2] = (val[minValue * poseSize + index2] - val[maxValue * poseSize + index2]) / (times[minValue] - times[maxValue]);
        }
      }
      return {
        times,
        val,
        inn: float64Array,
        out: float64Array,
        mean: val.slice(0, poseSize),
        span: new Float64Array(poseSize)
      };
    }),
    tail: 0,
    trails: true,
    out,
    vary: 0,
    live: .3,
    face: "focus"
  };
}
const finishesHelper95 = (target, second) => {
  const value = finishesSettings28[target.set].m ?? finishesTable11;
  const value2 = finishesSettings29[target.let].m;
  return [heldBallKey(0, "r2", {
    m: finishesTable11
  }), heldBallKey(finishesHelper96(target, second), "r2", {
    m: finishesTable11
  }), heldBallKey(finishesHelper97(target, second), "r2", {
    m: value
  }), ...(value2 ? [] : [heldBallKey(second.ideal - .035, "r")]), heldBallKey(second.dur - .05, value2 ? "r2" : "r", {
    m: value2 ?? finishesTable11
  })];
};
const finishesTable11 = [.96, .02, .18];
const finishesLimit9 = 2;
const finishesHelper96 = (first, second) => first.dip ?? motionClamp(second.liftoff - (first.low + finishesLimit9) / 95, second.liftoff - .115, second.liftoff - .075);
const finishesHelper97 = (first, second) => second.ideal - .2 + (first.top - .34) * .6;
const finishesHelper98 = value => value.ideal - .05;
const finishesLimit10 = .8;
const finishesLimit11 = .88;
const finishesTable12 = [[1, 2, 5, 11], [4, 2, 5, 15], [42, 0], [44, 0]];
const finishesSettings38 = {
  R: [44, 34, -6, 82],
  L: [30, 32, -8, 78]
};
const finishesSettings39 = {
  R: [10, 13, 0, 34],
  rw: [36, 8, 0],
  L: [8, 13, 0, 32],
  lw: [34, 8, 0]
};
const finishesHelper99 = (first, second) => ({
  ...first,
  R: lerpChannels(first.R, finishesSettings38.R, second * .7),
  L: lerpChannels(first.L, finishesSettings38.L, second * .7)
});
const finishesHelper100 = value => {
  const value2 = Math.max(0, 60 - value[0]) * .7;
  return offsetChannels(value, value2, 6 + value2 * .2, 8, value2 * .35);
};
const finishesObject6 = new Set(["splash", "stream", "barrier", "beat", "tip"]);
function finishesHelper101(value) {
  const values = finishesSettings31[value.follow];
  const value2 = values.length - 1;
  const [, value3] = values[0];
  const value4 = value2 ? values[value2 - 1][1] : value3;
  const value5 = value.help ?? 0;
  const matches = value5 > 0;
  const apply = (values2, lw) => finishesObject6.has(value.follow) ? values : values.map(([item, item2], index) => [item, {
    ...item2,
    L: values2[Math.min(index, values2.length - 1)],
    lw,
    lf: [6, -22]
  }]);
  switch (value.hands) {
    case "drop":
      return [[.06, value3], [.21, {
        ...value3,
        R: [88, 32, -6, 46],
        rw: [70, 30, 0],
        L: [52, 30, -18, 64],
        lw: [14, 0, 0]
      }], [.36, {
        R: [24, 20, -4, 58],
        rw: [34, 8, 0],
        L: [14, 22, -4, 54],
        lw: [22, 4, 0]
      }]];
    case "wing":
      return apply([[104, 40, -14, 54], [70, 60, 2, 48], [38, 46, 2, 56]], [6, -10, 0]);
    case "guard":
      return apply([[126, 8, -34, 44], [130, 24, -20, 28], [108, 32, -10, 48]], [-4, -12, 0]);
    case "long":
      return [...values.slice(0, value2), [values[value2][0], {
        ...value4,
        R: offsetChannels(value4.R, -7, 1, 0, 5),
        L: finishesObject6.has(value.follow) ? lerpChannels(value4.L, values[value2][1].L, .6) : [22, 24, -10, 52]
      }]];
    case "steer":
      return [[.065, value3], [.26, {
        R: matches ? [148, -12, -16, 12] : [132, 74, 4, 10],
        rw: [66, 38, 0],
        rf: [12, -14],
        L: matches ? [118, 78, 8, 18] : [142, -18, -36, 34],
        lw: [10, -12, 0],
        lf: [4, -26]
      }], [.42, {
        R: matches ? [118, -10, -18, 28] : [94, 92, 8, 18],
        rw: [60, 16, 0],
        L: matches ? [86, 88, 8, 22] : [114, -12, -36, 46],
        lw: [10, 0, 0]
      }]];
    default:
      return values;
  }
}
function finishesHelper102(target, second) {
  const value = finishesSettings27[target.load];
  const value2 = finishesSettings28[target.set];
  const value3 = finishesSettings29[target.let];
  const values = finishesHelper101(target);
  const ideal = second.ideal;
  const value4 = finishesHelper97(target, second);
  const value5 = finishesHelper98(second);
  const value6 = finishesHelper96(target, second);
  const value7 = motionLerp(value6, value4, .5);
  const value8 = target.way === "flow" ? "flow" : "out";
  const value9 = target.hands === "long" ? 0 : motionUnit((target.keep - 3.2) / 3);
  const value10 = values[values.length - 1][1];
  const items = [...values.map(([item, item2]) => [ideal + item, item2]), [second.dur, finishesHelper99(value10, value9)], [second.dur + .3, finishesHelper99(value10, value9 < .5 ? value9 + .25 : 1.4)], [second.dur + finishesLimit1, finishesSettings39]];
  const apply = value11 => target.way === "rest" ? [[motionLerp(value4, value5, .36), offsetChannels(value11, 4, 0, 0, -3), "push"]] : target.way === "hitch" ? [[motionLerp(value4, value5, .26), offsetChannels(value11, -13, 2, 0, 8)], [motionLerp(value4, value5, .5), offsetChannels(value11, 6, 0, 0, -6)]] : [];
  const apply2 = value11 => [[0, value11 === "L" ? finishesHelper100(value.L) : offsetChannels(value.R, 8)], [value6 + .012, offsetChannels(value[value11], -5, 1, 0, -5), "out"], [value7 + .01, lerpChannels(value[value11], value2[value11], .5)], [value4, value2[value11], value8], ...apply(value2[value11]), [value5, lerpChannels(value2[value11], value3[value11], value11 === "R" ? finishesLimit10 : .72)], [ideal, lerpChannels(value2[value11], value3[value11], value11 === "R" ? finishesLimit11 : 1), "push"], ...items.map(([item, item2], index) => [item, item2[value11], index ? "flow" : "out"])];
  const maxValue = Math.max(-74, value2.rw[1] - 28);
  const apply3 = value11 => value11.rf ?? [22, 2];
  return {
    R: apply2("R"),
    L: apply2("L"),
    rw: [[0, value.rw], [value6 + .03, offsetChannels(value.rw, 0, -6)], [value7 + .02, [motionLerp(value.rw[0], value2.rw[0], .6), Math.min(value.rw[1], value2.rw[1]) - 14, 0]], [value4 + .02, value2.rw], [value5 - .02, [value2.rw[0], maxValue, 0]], [ideal, lerpChannels([value2.rw[0], maxValue, 0], value3.rw, .4), "push"], ...items.map(([item, item2], index) => [item, item2.rw, index ? "flow" : "out"])],
    lw: [[0, value.lw], [value7, lerpChannels(value.lw, value2.lw, .5)], [value4, value2.lw], [ideal, value3.lw], ...items.map(([item, item2]) => [item, item2.lw ?? [8, -4, 0]])],
    rf: [[0, [16, -16]], [value4, [10, -22]], [ideal, [8, -16]], ...items.map(([item, item2]) => [item, apply3(item2)])],
    lf: [[0, [14, -16]], [value4, [10, -20]], [ideal - .03, [4, -26]], ...items.map(([item, item2]) => [item, item2.lf ?? [16, -10]])],
    rc: [[0, [0, 0]], [value6, [-1, 2]], [value4, [finishesHelper13(value2.R) + 1, 4]], [ideal, [finishesHelper13(value3.R) + 2, 5]], ...items.map(([item, item2]) => [item, [finishesHelper13(item2.R) + 1, 3]])],
    lc: [[0, [0, 2]], [value6, [-1, 3]], [value4, [finishesHelper13(value2.L), 4]], [ideal, [finishesHelper13(value3.L), 1]], ...items.map(([item, item2]) => [item, [finishesHelper13(item2.L), 0]])]
  };
}
const finishesHelper103 = value => {
  const magnitude = Math.sqrt(Math.max(0, 1 - value.hoopSide * value.hoopSide));
  return [value.fwd * magnitude + value.lat * value.hoopSide, value.lat * magnitude - value.fwd * value.hoopSide];
};
const finishesHelper104 = value => value.caught < .6 && value.held > .4;
const finishesTable13 = [0, -1, 0, 0, 0];
const finishesHelper105 = value => value.load === "knee" ? "belly" : value.load;
const finishesObject7 = new Set(["quiet", "dangle", "wide"]);
const finishesHelper106 = value => value.feet === "hop" ? finishesHelper107(value) : value.feet === "still" ? {
  ...value,
  hands: "own",
  from: finishesTable13,
  deep: [0, -3, 0, 0, 0]
} : {
  ...value,
  hands: "own",
  from: [2.5, -2, 2, -5, 2],
  deep: [-1, -3, 0, 0, -1.5]
};
const finishesHelper107 = value => ({
  ...value,
  hands: "long",
  load: value.load === "shoulder" ? "shoulder" : "chest",
  legs: finishesObject7.has(value.legs) ? "hang" : value.legs,
  kick: finishesObject7.has(value.legs) ? .9 : value.kick,
  low: Math.min(value.low, 13),
  dip: .11,
  from: [0, -8, 7, -6, 0],
  deep: [0, -3, 2, 0, 0]
});
const finishesHelper108 = value => ({
  ...value,
  hands: "drop",
  load: value.load === "shoulder" ? "shoulder" : "chest",
  dip: .08,
  low: motionClamp(value.low * .6, 5.5, 7.5),
  top: Math.min(value.top, .3),
  way: "flow",
  lean: value.lean - 5,
  arch: value.arch * .5,
  legs: finishesObject7.has(value.legs) ? "sway" : "quiet",
  kick: finishesObject7.has(value.legs) ? .7 : 1,
  down: "reel",
  from: [0, 0, -3, 0, 0],
  deep: [0, -2, -2, 0, 0]
});
const finishesHelper109 = (first, second) => ({
  ...first,
  hands: second > 0 ? "wing" : "long",
  load: finishesHelper105(first),
  low: first.low + 1,
  lean: first.lean + 3,
  turn: first.turn + 0,
  legs: "through",
  kick: second > 0 ? 1 : -1,
  down: second > 0 ? "walk" : "pace",
  from: [3 * second, -10, 11, -32 * second, 6 * second],
  deep: [-1.5 * second, -3, 6, -4 * second, -3 * second]
});
const finishesHelper110 = value => ({
  ...value,
  hands: "own",
  load: value.load === "pocket" || value.load === "hip" || value.load === "belly" ? "pocket" : finishesHelper105(value),
  lean: value.lean - 7,
  turn: Math.min(44, value.turn * .6 + 30),
  roll: value.roll * .5 + 4,
  legs: "sway",
  kick: 1.05,
  down: "sway",
  from: [-1, -5, 6, -18, 2],
  deep: [0, -4, 5, 16, 0]
});
const finishesHelper111 = value => ({
  ...value,
  hands: "long",
  low: value.low * 1.1 + 1.5,
  lean: value.lean - 1,
  arch: value.arch + 9,
  legs: "bow",
  kick: 1,
  down: "sink",
  head: offsetChannels(value.head, -4),
  from: [2, -3, 4, -6, 2],
  deep: [-1, -4, 2, 0, -1]
});
const finishesHelper112 = (first, second) => ({
  ...first,
  hands: second > 0 ? "wing" : "guard",
  load: finishesHelper105(first),
  roll: first.roll * .4 + 14 * second,
  turn: first.turn + (second > 0 ? -2 : 12),
  lean: first.lean - 3,
  legs: second > 0 ? "sweepR" : "sweepL",
  kick: finishesObject7.has(first.legs) ? 1.4 : 1.05,
  down: second > 0 ? "left" : "right",
  from: [-5 * second, -2, 3, 8 * second, -8 * second],
  deep: [4.5 * second, -3, 3, 3 * second, -4 * second]
});
const finishesHelper113 = (first, help) => ({
  ...finishesHelper106({
    ...first,
    feet: first.feet === "still" ? "still" : "two"
  }),
  hands: "steer",
  help,
  legs: help > 0 ? "helpR" : "helpL",
  kick: finishesObject7.has(first.legs) ? 1.3 : 1,
  down: help > 0 ? "perchL" : "perchR",
  keep: Math.min(first.keep, 4)
});
const finishesHelper114 = (first, second) => ({
  ...first,
  hands: second > 0 ? "wing" : "guard",
  load: finishesHelper105(first),
  low: first.low + 3,
  lean: first.lean - 3,
  turn: first.turn + (second > 0 ? -3 : 15),
  roll: first.roll * .5 + 11 * second,
  legs: second > 0 ? "sweepR" : "sweepL",
  kick: 1.1,
  down: second > 0 ? "left" : "right",
  from: [-6 * second, -2, 5, 14 * second, -11 * second],
  deep: [4 * second, -3, 3, 5 * second, -7 * second]
});
const finishesHelper115 = (first, second) => ({
  ...first,
  hands: "own",
  load: finishesHelper105(first),
  low: Math.min(13.5, first.low + 2),
  dip: .112,
  lean: first.lean - 4,
  turn: first.turn + 5 - 5 * second,
  roll: first.roll * .5 + 9 * second,
  arch: first.arch + 3,
  legs: "bow",
  kick: .85,
  down: second > 0 ? "perchL" : "perchR",
  from: [-7 * second, -5, 5, 16 * second, -12 * second],
  deep: [4 * second, -3, 3, 8 * second, -8 * second]
});
const finishesHelper116 = (first, second) => ({
  ...first,
  hands: second > 0 ? "own" : "long",
  load: finishesHelper105(first),
  low: first.low + 4,
  lean: first.lean + 2,
  arch: first.arch + 4,
  legs: second > 0 ? "through" : "bow",
  kick: second > 0 ? .9 : .8,
  down: second > 0 ? "walk" : "pace",
  from: [3 * second, -10, -9, -14 * second, 4 * second],
  deep: [-1 * second, -6, -2, 4 * second, -3 * second]
});
const finishesHelper117 = value => ({
  ...value,
  hands: "wing",
  load: finishesHelper105(value),
  low: Math.min(14, value.low + 4),
  dip: .115,
  lean: value.lean - 2,
  arch: value.arch + 2,
  legs: finishesObject7.has(value.legs) ? "hang" : value.legs,
  down: "toes",
  from: [0, -13, -15, 8, 0],
  deep: [0, -7, -3, 4, 0]
});
const finishesHelper118 = value => ({
  ...value,
  hands: "own",
  load: finishesHelper105(value),
  low: value.low + 1,
  lean: value.lean - 11,
  arch: value.arch * .6,
  legs: "vee",
  kick: .6,
  down: "reel",
  from: [-1, 7, -9, 8, -3],
  deep: [0, 2, -5, 2, 0]
});
const finishesHelper119 = target => ({
  ...target,
  hands: "guard",
  load: finishesHelper105(target),
  low: target.low + 1,
  lean: target.lean - 10,
  roll: target.roll * .5 + 6,
  arch: target.arch + 3,
  set: target.set === "brow" || target.set === "chin" ? "high" : target.set,
  let: target.let === "low" || target.let === "straight" ? "back" : target.let,
  legs: "knee",
  kick: 1,
  down: "back",
  head: [-5, 0, 13],
  from: [0, 1, -2, -8, 3],
  deep: [1.5, -4, -2, 6, 4]
});
const finishesHelper120 = value => ({
  ...finishesHelper107(value),
  low: Math.min(15, value.low * 1.25 + 3),
  load: value.load === "chest" ? "pocket" : finishesHelper105(value),
  lean: value.lean + 5,
  arch: value.arch + 7,
  legs: "kick",
  kick: 1.05,
  down: "toes",
  keep: Math.min(value.keep, 4)
});
const finishesHelper121 = value => ({
  ...finishesHelper106({
    ...value,
    feet: "two"
  }),
  hands: "own",
  low: value.low * .7 + 3,
  top: .37,
  lean: value.lean + 4,
  arch: 1,
  legs: "dangle",
  kick: .7,
  follow: "short",
  down: "spent",
  head: [5, 0, 4],
  keep: 5
});
const finishesHelper122 = (first, second) => ({
  ...finishesHelper107(first),
  load: finishesHelper105(first),
  low: Math.min(14, first.low * 1.1 + 1),
  arch: first.arch + 6,
  lean: first.lean - 3,
  kick: first.kick * 1.25,
  off: 64 * second,
  down: second > 0 ? "turn" : "back",
  keep: Math.min(first.keep, 3)
});
const finishesHelper123 = (first, second = false) => second ? {
  ...first,
  mirror: true
} : first;
const finishesHelper124 = ([value, value2, value3, value4], {
  drop: value5 = value3 === "jumper" ? value2 === "rhythm" ? "square" : "rhythm" : undefined,
  ...value6
}) => ({
  up: finishesHelper123(finishesSettings34[value], value4),
  hands: finishesSettings35[value2],
  down: finishesHelper123(finishesSettings36[value3], value4),
  ...(value5 ? {
    drop: finishesSettings36[value5]
  } : {}),
  ...value6
});
const finishesHelper125 = value => Math.max(value.lights, motionSmoothstep(.5, .9, value.big), .25 * motionSmoothstep(.55, .85, value.fire));
const finishesHelper126 = (value, value2, value3, value4, value5) => {
  const value6 = motionSmoothstep(value3 - .03, value4 - .11, value2) * (1 - motionSmoothstep(value4 - .1, value4 + .02, value2));
  const value7 = motionSmoothstep(value4 - .08, value4 + .08, value2) * (1 - motionSmoothstep(value4 + .13, value5 - .05, value2));
  value[hipZ] += 5 * value6 - 4 * value7;
  value[pelvisPitch] += 3 * value6 - 6 * value7;
  value[spinePitch] += 17 * value7 - 44 * value6;
  value[headPitch] += 7 * value7 - 9 * value6;
  for (const [item, item2, item3, item4, item5] of [[leftLeg, -30, 104, 44, 14], [rightLeg, -24, 118, 36, 22]]) {
    value[item] += (item2 - value[item]) * value6 + (item4 - value[item]) * value7;
    value[item + 3] += (item3 - value[item + 3]) * value6 + (item5 - value[item + 3]) * value7;
    value[item + 1] += 5 * value6 + 6 * value7;
  }
  for (const item6 of [leftArm, rightArm]) {
    value[item6] += 16 * value6;
    value[item6 + 3] += 14 * value6;
  }
};
const finishesHelper127 = (value, value2, value3, value4, value5) => {
  const value6 = motionSmoothstep(value3, value4 - .09, value2) * (1 - motionSmoothstep(value4 + .11, value5 - .03, value2));
  value[pelvisPitch] -= 5 * value6;
  value[spinePitch] += 7 * value6;
  for (const [item, item2, item3, item4] of [[leftLeg, 86, 4, 116], [rightLeg, -4, 7, 112]]) {
    value[item] += (item2 - value[item]) * value6;
    value[item + 1] += (item3 - value[item + 1]) * value6;
    value[item + 3] += (item4 - value[item + 3]) * value6;
  }
};
const finishesHelper128 = (value, value2, value3, value4, value5) => {
  const value6 = motionSmoothstep(value3 - .04, value4 - .08, value2) * (1 - motionSmoothstep(value4 + .16, value5 - .04, value2));
  value[pelvisPitch] -= 24 * value6;
  value[pelvisRoll] += 5 * value6;
  value[spineRoll] -= 4 * value6;
  value[spinePitch] += 5 * value6;
  value[headPitch] += 14 * value6;
  value[rightLeg] += (98 - value[rightLeg]) * value6;
  value[rightLeg + 3] += (108 - value[rightLeg + 3]) * value6;
  value[rightLeg + 1] += (-2 - value[rightLeg + 1]) * value6;
  value[leftLeg] += (4 - value[leftLeg]) * value6;
  value[leftLeg + 3] += (10 - value[leftLeg + 3]) * value6;
  value[rightArm] -= 27 * value6;
  value[leftArm] -= 14 * value6;
};
const finishesHelper129 = (value, value2, value3, value4, value5) => {
  const value6 = motionSmoothstep(value3, value4 - .06, value2) * (1 - motionSmoothstep(value5 - .2, value5 - .03, value2));
  const sine = Math.sin((value2 - value3) / (value5 - value3) * Math.PI * 2.3 - .5);
  value[pelvisPitch] -= 3 * value6;
  value[spinePitch] += 4 * value6;
  value[pelvisYaw] += 7 * sine * value6;
  for (const [item, item2] of [[leftLeg, 1], [rightLeg, -1]]) {
    const value7 = item2 * sine;
    value[item] += (26 + 46 * value7 - value[item]) * value6;
    value[item + 1] += (4 - value[item + 1]) * value6;
    value[item + 3] += (56 + 40 * Math.max(0, value7) - 26 * Math.max(0, -value7) - value[item + 3]) * value6;
  }
};
const finishesHelper130 = (value, value2, value3, value4, value5) => {
  const value6 = motionSmoothstep(value3 + .02, value4 + .02, value2) * (1 - motionSmoothstep(value5 - .24, value5 - .04, value2));
  value[pelvisPitch] += 5 * value6;
  value[spinePitch] += 9 * value6;
  for (const item of [leftLeg, rightLeg]) {
    value[item] += (78 - value[item]) * value6;
    value[item + 1] += (34 - value[item + 1]) * value6;
    value[item + 3] += (112 - value[item + 3]) * value6;
  }
};
function finishesHelper131(first, second) {
  const apply = (value2, value3, value4, value5, callback, value6, face = [[0, "focus"], [.8, "smug"]]) => {
    const value7 = value5 * motionLerp(.5, 1.5, first.quirk(`sky ${value2}`));
    return finishesHelper93("sky", `sky ${value2}`, {
      ...value3,
      legs: "quiet",
      kick: 0
    }, finishesHelper124(value4, {
      hold: 1.7,
      trail: 1.3,
      ...value6
    }), {
      suits: value8 => value7 * callback(value8, first),
      face
    });
  };
  const value = finishesHelper106({
    ...second,
    feet: "two"
  });
  const apply2 = value2 => motionSmoothstep(1.9, 1.1, value2.oppDist);
  return [apply("bow", {
    ...finishesHelper120(second),
    off: 58,
    hands: "own",
    arch: second.arch
  }, ["leap", "square", "whirl"], 2, value2 => .15 + motionSmoothstep(5.9, 6.6, value2.hoop), {
    depth: 1.1,
    drop: "walkin",
    grand: finishesHelper126
  }), apply("perch", finishesHelper119(second), ["spring", "rhythm", "set"], 2, value2 => .15 + apply2(value2), {
    depth: 1,
    drop: "square",
    grand: finishesHelper127
  }, [[0, "grit"], [.8, "grin"]]), apply("stairs", value, ["deep", "walkin", "rhythm"], 1.4 * (.6 + .4 * second.loose), () => 1, {
    drop: "walkin",
    grand: finishesHelper129
  }), apply("seated", value, ["leap", "rhythm", "square"], 1.2 * second.loose, value2 => .3 + .7 * (1 - apply2(value2)), {
    drop: "square",
    grand: finishesHelper130
  }, [[0, "focus"], [.75, "grin"]])];
}
function finishesHelper132(first, second) {
  const value = .5 + .5 * Math.min(1, second.loose);
  const value2 = second.feet === "still" ? .5 : 1;
  const apply = value4 => motionSmoothstep(2.4, 1.2, value4.speed);
  const apply2 = value4 => motionSmoothstep(2.2, 1.1, value4.oppDist);
  const apply3 = value4 => apply(value4) * motionSmoothstep(.9, 1.6, value4.oppDist);
  const apply4 = value4 => motionSmoothstep(1.4, 2.6, finishesHelper103(value4)[0]) * motionSmoothstep(.6, 1.4, finishesHelper103(value4)[0] / (.3 + Math.abs(finishesHelper103(value4)[1])));
  const apply5 = value4 => motionSmoothstep(.8, 1.8, finishesHelper103(value4)[1]);
  const apply6 = value4 => motionSmoothstep(.8, 1.8, -finishesHelper103(value4)[1]);
  const apply7 = (value4, value5, value6, value7, callback, value8 = {}, face = "focus") => {
    const value9 = value7 * motionLerp(.6, 1.4, first.quirk(`jumper ${value4}`));
    return finishesHelper93("jumper", `jumper ${value4}`, value5, finishesHelper124(value6, value8), {
      suits: value10 => value9 * callback(value10, first),
      face
    });
  };
  const value3 = finishesHelper106({
    ...second,
    feet: second.feet === "still" ? "still" : "two"
  });
  return [apply7("drop", value3, ["square", "square", "walkin"], 1, value4 => .02 + apply(value4), {
    hold: .7
  }), apply7("settle", value3, ["rhythm", "rhythm", "square"], 1, apply, {
    hold: .85
  }), apply7("hold", value3, ["walkin", "walkin", "set"], .8, apply3, {
    hold: 1.35,
    trail: 1.15
  }), apply7("free", {
    ...value3,
    legs: "scissor",
    kick: .8
  }, ["square", "rhythm", "free"], .8, apply3, {
    hold: 1.1,
    trail: .9
  }), apply7("lean", {
    ...value3,
    roll: value3.roll + 5,
    legs: "sway",
    kick: .7
  }, ["jumper", "square", "rhythm"], .8 * value2, apply, {
    hold: .8
  }), apply7("quick", finishesHelper108(second), ["walkin", "set", "pullup"], .8, value4 => apply(value4) * (finishesHelper104(value4) ? .6 + apply2(value4) : .25)), apply7("hop", finishesHelper107(second), ["leap", "walkin", "pullup"], .9 * value * value2, value4 => motionSmoothstep(2.6, 1.6, value4.speed) * (finishesHelper104(value4) ? 1.2 : .6), {
    hold: .9
  }), apply7("step", {
    ...finishesHelper109(second, 1),
    legs: second.legs,
    kick: second.kick * .7
  }, ["pullup", "walkin", "stepin"], .9, value4 => motionSmoothstep(-.5, .8, finishesHelper103(value4)[0]) * motionSmoothstep(3.4, 2.4, value4.speed), {
    hold: .9,
    from: .4
  }), apply7("step through", finishesHelper109(second, 1), ["spring", "square", "walkin"], .7 * value * value2, value4 => motionSmoothstep(-.2, .9, finishesHelper103(value4)[0]) * motionSmoothstep(3.4, 2.4, value4.speed), {
    legs: .7,
    from: .4
  }), apply7("sway", finishesHelper110(second), ["jumper", "rhythm", "jumper"], .7 * value, value4 => motionSmoothstep(2.8, 1.6, value4.speed), {
    legs: .7,
    trunk: .7
  }), apply7("float", finishesHelper111(second), ["high", "walkin", "set"], .6 * value * value2, apply3, {
    legs: .7,
    hold: 1.2,
    trail: 1
  }), apply7("slant left", finishesHelper112(second, 1), ["jumper", "square", "jumper"], value, value4 => apply(value4) * (.2 + 1.4 * apply2(value4) * motionSmoothstep(.25, -.5, value4.oppSide)), {
    legs: .6,
    trunk: .8,
    hold: .7
  }), apply7("slant right", finishesHelper112(second, -1), ["jumper", "rhythm", "rhythm", true], value, value4 => apply(value4) * (.2 + 1.4 * apply2(value4) * motionSmoothstep(-.25, .5, value4.oppSide)), {
    legs: .6,
    trunk: .8,
    hold: .7
  }), apply7("pray left", finishesHelper113(second, 1), ["rhythm", "walkin", "jumper"], .4 * second.loose, value4 => apply(value4) * (.4 + .8 * motionSmoothstep(7.2, 8.6, value4.hoop)), {
    legs: .8
  }, [[0, "focus"], [.6, "grit"]]), apply7("pray right", finishesHelper113(second, -1), ["square", "square", "jumper", true], .4 * second.loose, value4 => apply(value4) * (.4 + .8 * motionSmoothstep(7.2, 8.6, value4.hoop)), {
    legs: .8
  }, [[0, "focus"], [.6, "grit"]]), apply7("over", finishesHelper119(second), ["spring", "jumper", "pullup"], 1.4, value4 => motionSmoothstep(2.6, 1.6, value4.speed) * motionSmoothstep(1.35, .8, value4.oppDist), {
    hold: .55,
    trail: 0
  }, "grit"), apply7("far", finishesHelper120(second), ["leap", "rhythm", "stepin"], 2, value4 => motionSmoothstep(7.6, 9, value4.hoop) * apply(value4), {
    hold: 1.2,
    legs: .7,
    trail: 1
  }), apply7("spent", finishesHelper121(second), ["pullup", "set", "pullup"], 3, value4 => value4.tired * apply(value4), {
    depth: .4,
    hold: .6,
    trail: 0
  }, "grit"), apply7("blaze", finishesHelper122(second, 1), ["rhythm", "rhythm", "walkin"], 1.6 * value, value4 => motionSmoothstep(.5, .9, value4.fire) * apply(value4), {
    trail: .95
  }, [[0, "focus"], [.62, "smug"]]), apply7("blaze back", finishesHelper122(second, -1), ["square", "walkin", "rhythm", true], 1.4 * value, value4 => motionSmoothstep(.5, .9, value4.fire) * apply(value4), {
    trail: .95
  }, [[0, "focus"], [.62, "grin"]]), apply7("bow", {
    ...finishesHelper120(second),
    off: 58,
    hands: "own",
    arch: second.arch,
    legs: "quiet",
    kick: 0
  }, ["leap", "square", "whirl"], 14, value4 => finishesHelper125(value4) * motionSmoothstep(5.9, 6.6, value4.hoop) * motionSmoothstep(4, 2.6, value4.speed), {
    depth: 1.1,
    hold: 1.5,
    trail: 1.4,
    drop: "walkin",
    grand: finishesHelper126
  }, [[0, "grit"], [.6, "smug"]]), apply7("perch", {
    ...finishesHelper119(second),
    legs: "quiet",
    kick: 0
  }, ["spring", "rhythm", "set"], 12, value4 => finishesHelper125(value4) * motionSmoothstep(1.7, 1.1, value4.oppDist) * motionSmoothstep(4, 2.6, value4.speed), {
    depth: 1,
    hold: 1.2,
    trail: 1.1,
    drop: "square",
    grand: finishesHelper127
  }, [[0, "grit"], [.7, "grin"]]), apply7("run", finishesHelper116(second, 1), ["pullup", "jumper", "pullup"], 1.5, apply4, {
    legs: .6,
    trail: .85
  }), apply7("run on", finishesHelper116(second, -1), ["walkin", "walkin", "walkin"], 1.4, apply4, {
    legs: .7,
    hold: .7,
    trail: .7
  }), apply7("run high", finishesHelper117(second), ["high", "square", "stepin"], 1.1 * value2, apply4, {
    legs: .5,
    trail: .95
  }), apply7("run kick", {
    ...finishesHelper116(second, 1),
    legs: "kick",
    kick: .8
  }, ["spring", "rhythm", "rhythm"], value2, apply4, {
    legs: .7,
    hold: .8
  }), apply7("run drift", {
    ...finishesHelper116(second, 1),
    roll: second.roll * .4 + 7,
    legs: "scissor",
    kick: .9
  }, ["jumper", "walkin", "square"], .9, apply4, {
    legs: .7,
    hold: .6,
    trail: .6
  }), apply7("left", finishesHelper114(second, 1), ["jumper", "jumper", "jumper"], 2.4, apply5, {
    legs: .5
  }), apply7("left off", finishesHelper114(second, 1), ["rhythm", "walkin", "rhythm"], 1.8, apply5, {
    legs: .6,
    hold: .6
  }), apply7("left skid", finishesHelper115(second, 1), ["spring", "rhythm", "jumper"], 1.4 * value2, apply5, {
    legs: .6
  }), apply7("right", finishesHelper114(second, -1), ["jumper", "rhythm", "jumper", true], 2.4, apply6, {
    legs: .5
  }), apply7("right off", finishesHelper114(second, -1), ["square", "square", "rhythm", true], 1.8, apply6, {
    legs: .6,
    hold: .6
  }), apply7("right skid", finishesHelper115(second, -1), ["spring", "walkin", "jumper", true], 1.4 * value2, apply6, {
    legs: .6
  }), apply7("back", finishesHelper118(second), ["snap", "square", "pullup"], 2.4, value4 => motionSmoothstep(-.5, -1.6, finishesHelper103(value4)[0]) + (value4.after.startsWith("stepback") ? .5 : 0), {
    hold: .9
  }), apply7("back hang", {
    ...finishesHelper118(second),
    legs: "hang",
    kick: .8
  }, ["deep", "walkin", "set"], 1.6, value4 => motionSmoothstep(-.5, -1.6, finishesHelper103(value4)[0]) + (value4.after.startsWith("stepback") ? .4 : 0), {
    hold: 1.2,
    trail: 1
  })];
}
const finishesHelper133 = (first, second) => ({
  ...first,
  hands: "guard",
  load: finishesHelper105(first),
  low: first.low * .85 + 2,
  top: Math.max(first.top, .33),
  way: first.way === "hitch" ? "rest" : first.way,
  let: first.let === "two" || first.let === "wing" ? first.let : "back",
  lean: Math.min(first.lean, 0) * .5 - 26,
  arch: first.arch * .4,
  roll: first.roll * .4,
  from: [0, 4, -7, -4, 0],
  deep: [0, 0, -5, 3, 0],
  down: "back",
  legs: "shield",
  kick: 1,
  ...second
});
const finishesHelper134 = value => finishesHelper133(value, {
  hands: "drop",
  legs: "shield",
  lean: -22,
  turn: 16,
  roll: 5,
  from: [2, 3, 3, 100, -4],
  deep: [2, 0, 0, 72, -6],
  down: "turn",
  load: "chest",
  off: value.off || 44
});
const finishesHelper135 = (first, second) => finishesHelper133(first, {
  hands: second > 0 ? "wing" : "guard",
  legs: second > 0 ? "sweepR" : "sweepL",
  kick: 1.25,
  lean: -15,
  turn: first.turn + (second > 0 ? 0 : 14),
  roll: 15 * second,
  from: [-4 * second, 2, -3, 10 * second, -9 * second],
  deep: [4 * second, -1, -3, 3 * second, -4 * second],
  down: second > 0 ? "left" : "right"
});
const finishesHelper136 = value => finishesHelper133(value, {
  hands: "long",
  legs: "bow",
  kick: .95,
  lean: -13,
  arch: value.arch * .4 + 9,
  from: [1, 5, -8, -10, 2],
  deep: [0, 1, -6, 0, 0],
  down: "sink"
});
const finishesHelper137 = value => finishesHelper133(value, {
  hands: "own",
  legs: "sway",
  kick: 1.2,
  lean: -21,
  turn: Math.min(42, value.turn * .5 + 30),
  roll: 7,
  from: [-2, 3, -4, -16, 3],
  deep: [0, -1, -3, 14, 0],
  down: "sway"
});
function finishesHelper138(first, second) {
  const apply = value2 => motionSmoothstep(.5, .9, Math.abs(value2.hoopSide));
  const apply2 = (first2, second2) => motionSmoothstep(.7, 2, second2 * finishesHelper103(first2)[1]);
  const value = second.feet === "still" ? .5 : 1;
  const apply3 = (value2, value3, value4, value5, callback, value6 = {}, face = "focus") => {
    const value7 = value5 * motionLerp(.6, 1.4, first.quirk(`fade ${value2}`));
    return finishesHelper93("fade", value2 ? `fade ${value2}` : "fade", value3, finishesHelper124(value4, {
      stay: 8,
      ...value6
    }), {
      suits: value8 => value7 * callback(value8, first),
      face
    });
  };
  const apply4 = value2 => 1 - .7 * apply(value2);
  return [apply3("", finishesHelper133(second, {}), ["spring", "square", "fall"], 1.2, apply4, {
    drop: "square",
    trunk: .8
  }), apply3("reel", finishesHelper133(second, {
    hands: "long",
    legs: "scissor",
    lean: -28
  }), ["deep", "rhythm", "reel"], 1.2, apply4, {
    trunk: .85,
    hold: 1.2
  }, [[0, "focus"], [.7, "grit"]]), apply3("kick", finishesHelper133(second, {
    hands: "long",
    legs: "vee",
    lean: -29,
    arch: 2
  }), ["leap", "walkin", "fall"], 1, apply4, {
    drop: "walkin",
    trunk: .85,
    legs: .6
  }, "grit"), apply3("arc", finishesHelper136(second), ["high", "square", "pullup"], value, apply4, {
    trunk: .8,
    legs: .7,
    hold: 1.1
  }), apply3("swing", finishesHelper137(second), ["snap", "rhythm", "reel"], value, apply4, {
    trunk: .75,
    legs: .7
  }), apply3("soft", finishesHelper133(second, {
    hands: "own",
    legs: "knee",
    kick: .8,
    lean: -19
  }), ["rhythm", "walkin", "jumper"], 1, apply4, {
    trunk: .8,
    legs: .6
  }), apply3("heron", finishesHelper133(second, {
    hands: "own",
    legs: "quiet",
    kick: 0,
    lean: -27
  }), ["spring", "walkin", "reel"], 10, value2 => .01 + apply4(value2) * finishesHelper125(value2) * motionSmoothstep(1.8, 1.1, value2.oppDist), {
    trunk: .85,
    hold: 1.4,
    trail: 1.2,
    grand: finishesHelper128
  }, [[0, "grit"], [.7, "smug"]]), apply3("left", finishesHelper135(second, 1), ["jumper", "square", "aside"], 1, value2 => .3 + 2.2 * apply2(value2, 1), {
    drop: "rhythm",
    trunk: .8,
    legs: .6
  }), apply3("left on", finishesHelper135(second, 1), ["spring", "walkin", "jumper"], .9, value2 => .3 + 2.2 * apply2(value2, 1), {
    trunk: .8,
    legs: .6
  }), apply3("right", finishesHelper135(second, -1), ["jumper", "rhythm", "aside", true], 1, value2 => .3 + 2.2 * apply2(value2, -1), {
    drop: "square",
    trunk: .8,
    legs: .6
  }), apply3("right on", finishesHelper135(second, -1), ["deep", "square", "reel", true], .9, value2 => .3 + 2.2 * apply2(value2, -1), {
    drop: "walkin",
    trunk: .8,
    legs: .6
  }), apply3("spun", finishesHelper134(second), ["snap", "walkin", "whirl"], 1.6, value2 => .12 + 1.6 * apply(value2) + (value2.after ? 0 : .5 * value2.oppBack), {
    from: 1,
    drop: "walkin",
    trunk: .8,
    legs: .6
  }, [[0, "focus"], [.6, "smug"]]), apply3("spun fall", {
    ...finishesHelper134(second),
    hands: "guard",
    off: 0
  }, ["square", "square", "fall"], 1.6, value2 => .1 + 1.6 * apply(value2) + (value2.after ? 0 : .5 * value2.oppBack), {
    from: 1,
    drop: "square",
    trunk: .85,
    legs: .6
  })];
}
const finishesLimit12 = .07;
const finishesValue1 = finishesSettings40.layup;
const finishesHelper139 = (x, y, z) => [[Math.min(x.off - .04, Math.max(x.from, x.off - y.liftoff * 1.15)), 0], [x.off, y.liftoff], [x.top, y.release], [x.land, y.dur - finishesLimit12], [x.to, z]];
const finishesTable14 = [rightArm + wristYaw, rightArm + wristRoll, rightArm + wristPitch, leftArm + wristYaw, leftArm + wristRoll];
const finishesHelper140 = (first, second) => [keyframe(0, {
  rw: [34, -14, 0],
  lw: [20, -18, 0],
  rf: [16, -14],
  lf: [14, -16]
}), keyframe(first - .42, {
  rw: [20, -22, 0],
  lw: [6, -20, 0]
}), keyframe(first - .22, {
  rw: [-55, -34, 0],
  lw: [10, -14, 0],
  rf: [12, -18]
}), keyframe(first - .03, {
  rw: [-70, -34, 0],
  rf: [12, -18]
}), keyframe(first + .05, {
  rw: [-72, 40, 0],
  rf: [42, 4],
  lf: [18, -6]
}, "whip"), keyframe(first + .25, {
  rw: [-50, 34, 0],
  rf: [34, 4]
}), keyframe(second, {
  rw: [10, 6, 0],
  lw: [12, 4, 0],
  rf: [24, 4],
  lf: [24, 4]
})];
const finishesObject8 = new Float64Array(poseSize);
function finishesHelper141(x, record, entry) {
  const value = x.dur + finishesLimit1;
  const release = x.release;
  const value2 = x.dur - finishesLimit12;
  const take = contactsHelper1(record.id, finishesHelper139(record, x, value), record.mirror);
  const hands = entry.hands;
  const value3 = record === finishesValue1 && !hands;
  const value4 = hands ? null : contactsHelper2(`${entry.name} hands`, value, contactsHelper1(finishesValue1.id, finishesHelper139(finishesValue1, x, value)), {
    flight: [x.liftoff, value2],
    own: finishesTable14,
    keys: finishesHelper140(release, value)
  });
  const value5 = hands ? hands.clip : value4;
  const [value6, value7] = entry.arms ?? [1, 1];
  const value8 = entry.trunk ?? (hands ? .6 : .85);
  const value9 = entry.own ?? .1;
  const value10 = entry.before ?? 0;
  const shape = (first, second) => {
    sampleKeyframes(value5, Math.min(second, value5.dur), finishesObject8, 0);
    const value11 = 1 - motionSmoothstep(release + value9, value2 + .02, second);
    const value12 = value3 ? 1 : value11;
    for (let index = 0; index < 2; index++) {
      for (let index2 = index ? rightArm : leftArm, index3 = index2 + armChannels; index2 < index3; index2++) {
        first[index2] += (finishesObject8[index2] - first[index2]) * (index ? value7 : value6) * value12;
      }
    }
    if (value3) {
      finishesHelper91(first, second, release, value2, finishesLimit6, motionSmoothstep(x.liftoff, release, second));
      return;
    }
    const value13 = motionSmoothstep(.02, x.liftoff + .1, second);
    const value14 = value8 * value13 * (1 - motionSmoothstep(release + value9 - .02, value2, second));
    const value15 = value10 * (1 - motionSmoothstep(x.liftoff - .04, x.liftoff + .1, second));
    const maxValue = Math.max(value14, value15);
    for (let index4 = spinePitch; index4 < headPitch; index4++) {
      first[index4] += (finishesObject8[index4] - first[index4]) * maxValue;
    }
    for (let index5 = pelvisPitch; index5 < spinePitch; index5++) {
      first[index5] += (finishesObject8[index5] - first[index5]) * (index5 === pelvisYaw ? maxValue : Math.max(.55 * value14, value15));
    }
    if (value15 > 0) {
      for (const item of [hipX, hipZ]) {
        first[item] += (finishesObject8[item] - first[item]) * value15;
      }
    }
    finishesHelper91(first, second, release, value2, finishesLimit6, motionSmoothstep(x.liftoff, release, second));
    if (hands) {
      for (let index6 = headPitch; index6 < leftArm; index6++) {
        first[index6] += (finishesObject8[index6] - first[index6]) * value11;
      }
      first[lookWeight] += (finishesObject8[lookWeight] - first[lookWeight]) * value11;
    }
  };
  return {
    clip: Object.assign(contactsHelper2(entry.name, value, take, {
      flight: [x.liftoff, value2],
      own: finishesTable14,
      keys: finishesHelper140(release, value),
      shape
    }), {
      dur: x.dur
    }),
    take,
    track: entry.ball ? compileBallPath(entry.ball) : hands?.track ?? compileBallPath([heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(x.liftoff + .15, "r"), heldBallKey(x.dur - .05, "r")]),
    release,
    tail: finishesLimit1,
    live: .25,
    steps: entry.steps,
    planted: entry.steps ? true : undefined,
    beats: [x.liftoff, value2],
    leaves: x.liftoff,
    vary: entry.vary ?? {
      pose: .35,
      time: .3
    },
    face: entry.face ?? hands?.face ?? "focus",
    suits: entry.suits,
    reach: hands?.reach,
    along: hands?.along
  };
}
const finishesResult59 = Object.fromEntries(layups.map(record => [record.id, record]));
const finishesValue2 = styleSettings9.R;
const finishesValue3 = styleSettings9.L;
const finishesTable15 = [1.4, 1.7];
function finishesHelper142(x, y, z, w) {
  const items = finishesSettings41[x];
  const apply = value => motionLerp(z.liftoff, z.dur - .07, value);
  const apply2 = value => [value[0] > 40 ? 40 + (value[0] - 40) * w : value[0], value[1], value[2], value[3]];
  const apply3 = value => [[0, [14, 5, 6, 32]], ...items.map(item => [apply(item[0]), apply2(item[value])])];
  const apply4 = value => [[0, [0, 0]], ...items.map(item => [apply(item[0]), [item[value], 0]])];
  if (y === "R") {
    return {
      rl: apply3(1),
      ll: apply3(2),
      ra: apply4(3),
      la: apply4(4)
    };
  }
  return {
    ll: apply3(1),
    rl: apply3(2),
    la: apply4(3),
    ra: apply4(4)
  };
}
const finishesHelper143 = (x, y = 3, z = 18) => x === "R" ? [createScriptedStep("L", 0, .09, y, 12, 0, 5), createScriptedStep("R", .02, .2, -y - 1, 21, 0, z, 42)] : [createScriptedStep("R", 0, .09, -y, 12, 0, 5), createScriptedStep("L", .02, .2, y + 1, 21, 0, z, 42)];
const finishesHelper144 = (first, second = 10) => [createScriptedStep("L", 0, .08, first, second - 2, 10, 7, 20), createScriptedStep("R", .004, .088, -first, second + 2, -6, 7, 20)];
const finishesHelper145 = value => [[0, [16, -14]], [value - .12, [14, -18]], [value, [20, -12]], [value + .08, [46, 4]]];
const finishesHelper146 = (x, clock, z, {
  legs: value,
  up: value2,
  ...value3
}) => finishesHelper19(x, {
  ...value3,
  clock,
  off: clock.release,
  on: value === "cycle" ? value2 === "R" ? "L" : "R" : value2,
  ring: value3.along ? -1 : 1,
  score: {
    lf: [[0, [14, -16]], [.3, [12, -14]]],
    rf: finishesHelper145(clock.release),
    ...finishesHelper142(value, value2, clock, z),
    ...value3.score
  }
});
const finishesHelper147 = value => value.foot >= 0 && value.foot < .5 ? 1 : 0;
const finishesHelper148 = value => value.oppNear * value.oppBack;
const finishesHelper149 = value => value.oppNear * (1 - value.oppBack);
const finishesTable16 = [[0, [20, -10, 0]], [.34, [26, -14, 0]]];
function finishesHelper150(first, second) {
  const finger = finishesResult59.finger;
  const release = finger.release;
  const {
    heavy,
    flair
  } = first.style;
  return [finishesHelper146(first, finger, second, {
    name: "finger",
    legs: "knee",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.29, "r"), heldBallKey(.9, "r")],
    steps: finishesHelper143("R"),
    face: "focus",
    suits: () => 1.2,
    reach: [{
      k: 0,
      from: .2,
      to: .46,
      at: "chest",
      w: .5
    }],
    score: {
      hip: [[0, [0, -9, 1]], [.074, [1, -11, 0], "out"], [finger.liftoff, [0, -5.5, 1.5], finishesTable15], [.3, [0, 0, 3]], [.6, [0, 0, 2]]],
      pel: [[0, [16, 6, 2]], [.08, [12, 0, 3]], [.17, [2, 4, 4]], [.32, [-3, 12, 5]], [.5, [-4, 25, 6]]],
      sp: [[0, [11, -6, 0]], [.09, [8, -15, 0]], [.19, [0, -15, 0]], [.34, [-6, -4, 4]], [.525, [-3, 21, 10]]],
      hd: [[0, [0, 0, 0]], [.3, [-8, 0, 0]], [.52, [-13, 0, 0]]],
      R: [[0, finishesValue2], [.08, [24, 22, -10, 108]], [.18, [66, 18, -8, 108]], [.32, [112, 12, 2, 70]], [release, [152, 8, 6, 18], "whip"], [.595, [165, 6, 6, 7], "out"]],
      rw: [[0, [34, -14, 0]], [.1, [20, -20, 0]], [.3, [-60, -34, 0]], [release, [-72, -30, 0], "whip"], [.6, [-72, 46, 0], "out"]],
      L: [[0, finishesValue3], [.1, [46, 18, -38, 98]], [.22, [74, 34, -28, 84]], [.34, [66, 50, -18, 66]], [.5, [34, 62, -4, 44]]],
      lw: finishesTable16,
      rc: [[0, [2, 2]], [.3, [7, 4]], [release, [16, 6]]],
      lc: [[0, [2, 4]], [.3, [4, 3]], [release, [-4, 0]]]
    }
  }), finishesHelper146(first, finger, second, {
    name: "finger hop",
    legs: "tuck",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.4, "r"), heldBallKey(.9, "r")],
    steps: finishesHelper144(10),
    face: "grit",
    suits: value => .3 + (.5 + heavy) * (.4 + 1.2 * finishesHelper149(value)),
    score: {
      hip: [[0, [0, -8, -6]], [.035, [0, -4, -4]], [.09, [0, -13, -3], "out"], [finger.liftoff, [0, -6.5, -.5], finishesTable15], [.31, [0, 0, 2]], [.6, [0, 0, 2]]],
      pel: [[0, [10, -4, 0]], [.1, [21, -8, 2]], [.18, [4, -4, 3]], [.34, [0, 6, 4]], [release, [-4, 22, 6]]],
      sp: [[0, [8, -4, 0]], [.11, [16, -11, 0]], [.2, [2, -14, 0]], [.36, [-7, -10, 2]], [.525, [-4, 17, 9]]],
      hd: [[0, [0, 0, 0]], [.3, [-4, 0, 0]], [.54, [-12, 0, 0]]],
      R: [[0, finishesValue2], [.075, [20, 17, -14, 98]], [.2, [70, 24, -10, 114]], [.34, [114, 26, -8, 100], "out"], [.41, [118, 24, -6, 92]], [release, [153, 16, 2, 20], "whip"], [.59, [164, 12, 4, 8], "out"]],
      rw: [[0, [34, -14, 0]], [.12, [50, -34, 0]], [.36, [56, -30, 0]], [release, [-36, -34, 0], "whip"], [.6, [-44, 46, 0], "out"]],
      L: [[0, finishesValue3], [.09, [34, 8, -34, 90]], [.2, [78, 4, -36, 98]], [.34, [112, -4, -34, 86]], [.44, [92, 44, -18, 62]], [.57, [56, 78, 0, 42]]],
      lw: [[0, [20, -10, 0]], [.34, [0, -20, 0]], [.57, [30, -20, 0]]],
      rc: [[0, [0, 0]], [.33, [10, 3]], [release, [16, 6]]],
      lc: [[0, [0, 2]], [.33, [10, 3]], [.56, [-2, -2]]]
    }
  }), finishesHelper146(first, finger, second, {
    name: "finger rip",
    legs: "split",
    up: "R",
    exits: ["run"],
    steps: finishesHelper143("R", 4, 20),
    face: "grit",
    suits: value => .3 + .7 * flair + .5 * finishesHelper149(value) + .4 * value.fire,
    ball: [ballKey(0, "RL", [10, 53, 20], {
      n: [-.8, .1, .4],
      m: [.8, .1, -.4]
    }), ballKey(.06, "RL", [6, 43, 28]), ballKey(.11, "RL", [-15, 45, 26], {
      n: [-.8, 0, -.5],
      m: [.8, 0, .5]
    }), heldBallKey(.165, "r"), heldBallKey(.9, "r")],
    score: {
      hip: [[0, [3, -10, 0]], [.08, [0, -13, 0], "out"], [finger.liftoff, [-1, -6.5, 1.5], finishesTable15], [.31, [1, 0, 3]], [.6, [1, 0, 2]]],
      pel: [[0, [18, 16, 6]], [.08, [20, 6, 3]], [.17, [4, -8, 2]], [.32, [-3, 2, 9]], [.5, [-3, 26, 10]]],
      sp: [[0, [12, 14, 4]], [.07, [19, 4, 2]], [.14, [12, -16, 0]], [.22, [0, -22, 4]], [.36, [-6, -10, 11]], [.525, [-3, 19, 13]]],
      hd: [[0, [0, 0, 0]], [.36, [-8, 0, -4]], [.52, [-12, 0, 0]]],
      R: [[0, [30, 6, -40, 96]], [.11, [18, 34, -4, 66]], [.19, [24, 62, 8, 48]], [.29, [68, 66, 12, 30]], [.4, [114, 46, 10, 20]], [release, [150, 16, 8, 14], "whip"], [.59, [163, 10, 8, 6], "out"]],
      rw: [[0, [30, -10, 0]], [.18, [0, -30, 0]], [.3, [-62, -34, 0]], [release, [-74, -28, 0], "whip"], [.6, [-74, 48, 0], "out"]],
      L: [[0, [40, 20, -36, 96]], [.12, [34, -4, -40, 74]], [.22, [34, 30, -24, 78]], [.34, [0, 62, 0, 60]], [.5, [-22, 78, 14, 44]]],
      lw: [[0, [20, -10, 0]], [.5, [10, -24, 0]]],
      rc: [[0, [0, 2]], [.3, [6, 2]], [release, [16, 6]]],
      lc: [[0, [0, 4]], [.3, [2, -2]], [release, [0, -6]]]
    }
  }), finishesHelper146(first, finger, second * .9, {
    name: "finger push",
    legs: "knee",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.44, "r"), heldBallKey(.9, "r")],
    steps: finishesHelper143("R", 4, 17),
    face: "focus",
    suits: value => .4 + .6 * heavy + 1.2 * finishesHelper148(value),
    score: {
      rf: [[0, [16, -14]], [.4, [12, -20]], [release, [8, -18]], [.6, [26, 0]]],
      hip: [[0, [0, -9, 1]], [.074, [1, -12, 0], "out"], [finger.liftoff, [0, -6, 1.5], finishesTable15], [.3, [0, 0, 1]], [.6, [0, 0, 1]]],
      pel: [[0, [17, 4, 0]], [.08, [15, 4, 2]], [.17, [4, 8, 2]], [.34, [3, 12, 0]], [release, [2, 20, -2]]],
      sp: [[0, [12, -4, 0]], [.09, [11, -8, 0]], [.2, [1, -8, 0]], [.36, [-5, -8, -3]], [.525, [0, 12, 2]]],
      hd: [[0, [0, 0, 0]], [.32, [-6, 0, 0]], [.52, [-11, 0, -4]]],
      R: [[0, finishesValue2], [.1, [28, 16, -10, 118]], [.2, [66, 10, -10, 122]], [.33, [100, 8, -14, 112], "out"], [.42, [110, 6, -12, 102]], [release, [152, 14, -4, 18], "whip"], [.585, [164, 10, -4, 7], "out"]],
      rw: [[0, [34, -14, 0]], [.12, [66, -34, 0]], [.34, [90, -30, 0]], [.44, [90, -56, 0]], [release, [86, -32, 0], "whip"], [.59, [84, 58, 0], "out"]],
      L: [[0, finishesValue3], [.2, [70, 6, -38, 100]], [.34, [94, 2, -34, 92]], [.46, [82, 26, -34, 94]], [.6, [54, 44, -24, 88]]],
      lw: [[0, [20, -10, 0]], [.36, [0, -18, 0]], [.6, [40, 4, 0]]],
      rc: [[0, [0, 0]], [.33, [8, 4]], [release, [15, 6]]],
      lc: [[0, [0, 3]], [.36, [6, 5]]]
    }
  }), finishesHelper146(first, finger, second, {
    name: "finger goofy",
    legs: "cycle",
    up: "L",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.24, "r"), heldBallKey(.9, "r")],
    steps: finishesHelper143("L", 3, 17),
    face: "focus",
    suits: value => .3 + 1.6 * finishesHelper147(value) * (1 - .4 * heavy),
    score: {
      hip: [[0, [-2, -9, 1]], [.074, [-3, -11, 0], "out"], [finger.liftoff, [-1, -5.5, 1.5], finishesTable15], [.31, [-1, 0, 3]], [.6, [0, 0, 2]]],
      pel: [[0, [16, 6, -4]], [.08, [13, 14, -6]], [.17, [3, 18, -7]], [.32, [-4, 12, -9]], [release, [-5, 0, -8]]],
      sp: [[0, [11, -4, 0]], [.09, [9, -14, 3]], [.19, [1, -20, 6]], [.34, [-6, -8, 10]], [.525, [-5, 18, 15]]],
      hd: [[0, [0, 0, 0]], [.32, [-8, 0, 6]], [.54, [-13, 0, 8]]],
      R: [[0, finishesValue2], [.08, [20, 26, -8, 100]], [.18, [54, 26, -4, 92]], [.31, [108, 22, 4, 52]], [release, [150, 14, 6, 16], "whip"], [.595, [163, 12, 6, 7], "out"]],
      rw: [[0, [34, -14, 0]], [.12, [0, -24, 0]], [.28, [-66, -36, 0]], [release, [-74, -30, 0], "whip"], [.6, [-74, 48, 0], "out"]],
      L: [[0, finishesValue3], [.1, [52, 14, -38, 92]], [.22, [82, 28, -26, 66]], [.36, [80, 58, -12, 40]], [.52, [44, 86, 0, 30]]],
      lw: [[0, [20, -10, 0]], [.36, [10, -26, 0]]],
      rc: [[0, [0, 2]], [.3, [7, 3]], [release, [16, 5]]],
      lc: [[0, [0, 4]], [.3, [6, 4]], [release, [0, -5]]]
    }
  }), finishesHelper146(first, finger, second, {
    name: "finger both",
    legs: "knee",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.9, "r2", {
      m: finishesTable11
    })],
    steps: finishesHelper143("R", 5, 15),
    face: "grit",
    suits: value => .2 + 1.3 * heavy + .9 * finishesHelper149(value) * (1 - .6 * flair),
    score: {
      lf: [[0, [14, -16]], [release, [12, -18]], [.6, [26, 0]]],
      hip: [[0, [0, -9, 1]], [.076, [0, -12.5, 0], "out"], [finger.liftoff, [0, -6.5, 1], finishesTable15], [.31, [0, 0, 1]], [.6, [0, 0, 1]]],
      pel: [[0, [18, 6, 2]], [.08, [19, -4, 0]], [.18, [5, -4, 0]], [.33, [-3, 0, 0]], [release, [-1, 6, 0]]],
      sp: [[0, [12, -4, 0]], [.1, [16, -4, 0]], [.2, [2, -5, 0]], [.36, [-13, -4, 0]], [.525, [-3, 4, 0]]],
      hd: [[0, [0, 0, 0]], [.32, [-10, 0, 0]], [.54, [-12, 0, 0]]],
      R: [[0, finishesValue2], [.1, [28, 18, -16, 112]], [.2, [68, 14, -16, 116]], [.35, [116, 12, -12, 88]], [release, [150, 8, -4, 26], "whip"], [.595, [162, 14, 0, 12], "out"]],
      rw: [[0, [34, -14, 0]], [.2, [40, -26, 0]], [.38, [56, -40, 0]], [release, [60, -26, 0], "whip"], [.6, [60, 44, 0], "out"]],
      L: [[0, finishesValue3], [.1, [40, 6, -38, 106]], [.2, [74, 2, -38, 108]], [.35, [116, 0, -32, 84]], [release, [148, 2, -20, 28], "whip"], [.6, [158, 14, -8, 14], "out"]],
      lw: [[0, [20, -10, 0]], [.3, [6, -20, 0]], [release, [10, -22, 0]], [.6, [30, 36, 0]]],
      rc: [[0, [0, 0]], [.33, [8, 4]], [release, [15, 5]]],
      lc: [[0, [0, 3]], [.33, [8, 4]], [release, [14, 3]]]
    }
  }), finishesHelper146(first, finger, second, {
    name: "finger clock",
    legs: "hurdle",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.13, "r"), heldBallKey(.9, "r")],
    steps: finishesHelper143("R", 5, 19),
    face: "grit",
    suits: value => .4 + .7 * flair + .7 * finishesHelper149(value),
    reach: [{
      k: 0,
      from: .18,
      to: .44,
      at: "chest",
      w: .5
    }],
    score: {
      hip: [[0, [2, -10, 1]], [.078, [3, -12.5, 0], "out"], [finger.liftoff, [3, -6.5, 1.5], finishesTable15], [.31, [2, 0, 2]], [.6, [0, 0, 1]]],
      pel: [[0, [16, -4, 4]], [.09, [12, -20, 4]], [.19, [0, -28, 0]], [.34, [-3, -24, 0]], [release, [-2, 8, 12]]],
      sp: [[0, [11, -8, 2]], [.1, [8, -18, 2]], [.21, [-2, -20, -6]], [.36, [-6, -14, -8]], [.525, [0, 14, 17]]],
      hd: [[0, [0, 0, 0]], [.3, [-4, 0, 6]], [.53, [-8, 0, -6]]],
      R: [[0, finishesValue2], [.09, [0, 40, 4, 66]], [.18, [2, 84, 32, 24]], [.31, [6, 120, 50, 10]], [.42, [10, 148, 52, 10]], [release, [12, 170, 50, 14], "whip"], [.595, [14, 184, 50, 9], "out"]],
      rw: [[0, [34, -14, 0]], [.1, [-20, -20, 0]], [.2, [-76, -20, 0]], [.36, [-92, -32, 0]], [release, [-88, -24, 0], "whip"], [.6, [-86, 54, 0], "out"]],
      L: [[0, finishesValue3], [.1, [56, 30, -30, 96]], [.2, [74, 60, -24, 92]], [.36, [76, 72, -20, 84]], [.5, [54, 76, -10, 62]]],
      lw: [[0, [20, -10, 0]], [.3, [40, 0, 0]], [.55, [26, -10, 0]]],
      rc: [[0, [0, 2]], [.22, [4, -4]], [release, [15, 2]]],
      lc: [[0, [2, 4]], [.22, [8, 5]], [release, [2, 0]]]
    }
  })].flat();
}
function finishesHelper151(first, second) {
  const scoop = finishesResult59.scoop;
  const release = scoop.release;
  const {
    heavy,
    flair
  } = first.style;
  return [finishesHelper146(first, scoop, second * .9, {
    name: "scoop",
    legs: "knee",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.12, "r"), heldBallKey(.9, "r")],
    steps: finishesHelper143("R", 4),
    face: "focus",
    suits: () => 1.2,
    reach: [{
      k: 0,
      from: .16,
      to: .42,
      at: "chest",
      w: .55
    }],
    score: {
      hip: [[0, [1, -10, 1]], [.08, [3, -12.5, 0], "out"], [scoop.liftoff, [3, -6.5, 1.5], finishesTable15], [.31, [2, 0, 3]], [.6, [1, 0, 1]]],
      pel: [[0, [16, 4, 4]], [.09, [13, -6, 7]], [.19, [-2, -10, 10]], [.34, [-12, 4, 11]], [release, [-10, 24, 8]]],
      sp: [[0, [12, -10, 2]], [.1, [12, -20, 5]], [.2, [-1, -24, 9]], [.35, [-11, -6, 13]], [.505, [-8, 18, 11]]],
      hd: [[0, [0, 0, 0]], [.32, [2, 0, -8]], [.52, [-9, 0, -4]]],
      R: [[0, finishesValue2], [.09, [-10, 34, 0, 72]], [.18, [-6, 46, 12, 26]], [.32, [52, 38, 14, 9]], [release, [146, 16, 8, 12], "whip"], [.575, [161, 12, 8, 5], "out"]],
      rw: [[0, [34, -14, 0]], [.1, [-30, -12, 0]], [.2, [-80, -10, 0]], [.34, [-84, -18, 0]], [release, [-80, -26, 0], "whip"], [.58, [-80, 50, 0], "out"]],
      L: [[0, finishesValue3], [.1, [60, 20, -34, 92]], [.2, [90, 34, -26, 76]], [.34, [96, 46, -20, 62]], [release, [62, 64, -8, 52]]],
      lw: [[0, [20, -10, 0]], [.3, [36, -14, 0]]],
      rc: [[0, [0, 2]], [.2, [-4, 0]], [release, [14, 6]]],
      lc: [[0, [2, 4]], [.2, [7, 5]], [release, [0, 0]]]
    }
  }), finishesHelper146(first, scoop, second, {
    name: "scoop wide",
    legs: "split",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r"), heldBallKey(.9, "r")],
    steps: finishesHelper143("R", 5, 20),
    face: "grit",
    suits: value => .2 + .8 * flair + .5 * value.fire + .5 * motionSmoothstep(3.5, 5, value.speed),
    score: {
      hip: [[0, [2, -10, 1]], [.08, [4, -12.5, 0], "out"], [scoop.liftoff, [4, -6.5, 1.5], finishesTable15], [.31, [3, 0, 2]], [.6, [1, 0, 1]]],
      pel: [[0, [16, 0, 6]], [.09, [12, -14, 10]], [.19, [0, -18, 14]], [.34, [-6, -4, 17]], [release, [-6, 22, 11]]],
      sp: [[0, [12, -12, 4]], [.1, [9, -26, 8]], [.21, [-3, -30, 12]], [.36, [-8, -14, 15]], [.505, [-6, 16, 13]]],
      hd: [[0, [0, 0, 0]], [.34, [-2, 0, -10]], [.5, [-10, 0, -4]]],
      R: [[0, finishesValue2], [.09, [0, 48, 4, 60]], [.18, [8, 84, 16, 18]], [.29, [36, 108, 26, 8]], [.4, [92, 84, 20, 12]], [release, [138, 38, 10, 14], "whip"], [.575, [156, 24, 8, 6], "out"]],
      rw: [[0, [34, -14, 0]], [.1, [20, -20, 0]], [.2, [40, -20, 0]], [.32, [-10, -24, 0]], [.42, [-60, -28, 0]], [release, [-76, -28, 0], "whip"], [.58, [-78, 50, 0], "out"]],
      L: [[0, finishesValue3], [.1, [64, 26, -34, 90]], [.2, [78, 58, -20, 60]], [.34, [62, 84, -6, 36]], [release, [34, 88, 2, 28]]],
      lw: [[0, [20, -10, 0]], [.34, [20, -26, 0]]],
      rc: [[0, [0, 2]], [.24, [4, -4]], [release, [15, 5]]],
      lc: [[0, [2, 4]], [.3, [4, 0]], [release, [0, -5]]]
    }
  }), finishesHelper146(first, scoop, second, {
    name: "scoop cradle",
    legs: "knee",
    up: "L",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.15, "r"), heldBallKey(.9, "r")],
    steps: finishesHelper143("L", 4, 17),
    face: "focus",
    suits: value => .2 + .4 * flair + 1.3 * finishesHelper147(value) * (1 - .3 * heavy),
    score: {
      hip: [[0, [2, -10, 1]], [.08, [-3, -12.5, 0], "out"], [scoop.liftoff, [-3, -6.5, 1.5], finishesTable15], [.31, [-2, 0, 3]], [.6, [-1, 0, 1]]],
      pel: [[0, [17, 14, 4]], [.09, [15, 18, -4]], [.19, [2, 4, -8]], [.34, [-6, -6, -9]], [release, [-8, 6, -4]]],
      sp: [[0, [13, 14, 2]], [.08, [16, 18, 4]], [.2, [5, -18, 4]], [.34, [-8, -14, 8]], [.505, [-8, 14, 13]]],
      hd: [[0, [0, 0, 0]], [.3, [-2, 0, 10]], [.52, [-11, 0, 6]]],
      R: [[0, [34, 2, -34, 104]], [.075, [28, -8, -46, 104]], [.18, [0, 32, 6, 88]], [.3, [54, 36, 12, 48]], [release, [144, 16, 8, 15], "whip"], [.575, [160, 12, 8, 6], "out"]],
      rw: [[0, [20, 0, 0]], [.09, [-36, 34, 0]], [.2, [-66, 42, 0]], [.32, [-80, 4, 0]], [release, [-80, -30, 0], "whip"], [.58, [-80, 52, 0], "out"]],
      L: [[0, finishesValue3], [.1, [50, 12, -46, 100]], [.2, [78, 24, -30, 72]], [.32, [92, 44, -16, 44]], [release, [64, 74, -2, 34]]],
      lw: [[0, [20, -10, 0]], [.32, [16, -22, 0]]],
      rc: [[0, [0, 6]], [.2, [-2, 0]], [release, [15, 5]]],
      lc: [[0, [2, 6]], [.3, [6, 3]], [release, [0, -3]]]
    }
  }), finishesHelper146(first, scoop, second, {
    name: "scoop limbo",
    legs: "lie",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.2, "r"), heldBallKey(.9, "r")],
    steps: finishesHelper143("R", 4, 19),
    face: "grit",
    suits: value => .3 + .4 * flair + 1.2 * finishesHelper149(value) * (1 - .4 * heavy),
    score: {
      hip: [[0, [0, -10, 2]], [.08, [0, -12.5, 3], "out"], [scoop.liftoff, [0, -6.5, 5], finishesTable15], [.31, [0, 0, 7]], [.6, [0, 0, 4]]],
      pel: [[0, [14, 6, 2]], [.09, [6, 2, 2]], [.19, [-12, 2, 2]], [.34, [-27, 6, 4]], [release, [-24, 18, 5]]],
      sp: [[0, [12, -6, 0]], [.1, [9, -14, 2]], [.21, [-6, -14, 3]], [.35, [-14, -4, 5]], [.505, [-10, 14, 8]]],
      hd: [[0, [0, 0, 0]], [.3, [14, 0, 0]], [.5, [4, 0, 0]]],
      R: [[0, finishesValue2], [.09, [16, 20, -8, 98]], [.19, [10, 24, 6, 70]], [.32, [50, 26, 12, 30]], [release, [128, 16, 8, 12], "whip"], [.575, [144, 12, 8, 5], "out"]],
      rw: [[0, [34, -14, 0]], [.12, [-10, -20, 0]], [.24, [-78, -14, 0]], [.36, [-84, -22, 0]], [release, [-80, -26, 0], "whip"], [.58, [-80, 50, 0], "out"]],
      L: [[0, finishesValue3], [.1, [54, 12, -36, 96]], [.21, [62, 40, -20, 64]], [.35, [30, 74, 0, 34]], [release, [6, 82, 8, 26]]],
      lw: [[0, [20, -10, 0]], [.36, [10, -26, 0]]],
      rc: [[0, [0, 2]], [.22, [-3, 2]], [release, [14, 6]]],
      lc: [[0, [2, 4]], [.3, [4, -2]], [release, [0, -6]]]
    }
  })].flat();
}
function finishesHelper152(first, second) {
  const reverse = finishesResult59.reverse;
  const release = reverse.release;
  const {
    heavy,
    flair
  } = first.style;
  const along = [.64, .98];
  return [finishesHelper146(first, reverse, second, {
    name: "reverse",
    legs: "knee",
    up: "R",
    exits: ["run"],
    along,
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.42, "r"), heldBallKey(1, "r")],
    steps: finishesHelper143("R"),
    face: "focus",
    suits: () => 1.2,
    score: {
      hip: [[0, [0, -9, 1]], [.09, [0, -12, 0], "out"], [reverse.liftoff, [0, -6, 1.5], finishesTable15], [.33, [0, 0, 1.5]], [release, [0, 0, 3]]],
      pel: [[0, [16, 0, 2]], [.1, [13, 0, 2]], [.2, [4, 0, 3]], [.36, [9, 6, 6]], [.5, [-2, -4, 0]], [release, [-7, -12, -2]]],
      sp: [[0, [11, -4, 0]], [.11, [10, -6, 0]], [.22, [4, 6, 3]], [.37, [15, 16, 6]], [.5, [-3, -8, -3]], [.63, [-13, -23, -7]]],
      hd: [[0, [0, 0, 0]], [.36, [4, 0, 0]], [.6, [-14, 0, 0]]],
      R: [[0, finishesValue2], [.1, [32, 18, -16, 112]], [.2, [42, 14, -30, 114]], [.35, [34, 4, -46, 118], "out"], [.43, [66, 24, -20, 104]], [release, [156, 22, 14, 16], "whip"], [.695, [168, 24, 14, 7], "out"]],
      rw: [[0, [34, -14, 0]], [.36, [30, -10, 0]], [.5, [-56, -26, 0]], [release, [-72, -32, 0], "whip"], [.7, [-72, 50, 0], "out"]],
      L: [[0, finishesValue3], [.2, [50, 14, -42, 106]], [.36, [40, 24, -42, 110]], [.5, [70, 56, -10, 56]], [release, [32, 80, 12, 34]]],
      lw: [[0, [20, -10, 0]], [.5, [20, -20, 0]]],
      rc: [[0, [0, 3]], [.36, [0, 6]], [release, [16, -5]]],
      lc: [[0, [2, 4]], [.36, [2, 6]], [release, [-2, -6]]]
    }
  }), finishesHelper146(first, reverse, second, {
    name: "reverse clutch",
    legs: "hang",
    up: "R",
    exits: ["run"],
    along,
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.5, "r"), heldBallKey(1, "r")],
    steps: finishesHelper144(9),
    face: "grit",
    suits: value => .2 + .5 * flair + .7 * finishesHelper149(value) + .4 * value.fire,
    score: {
      hip: [[0, [0, -8, -5]], [.035, [0, -5, -4]], [.092, [0, -13, -3], "out"], [reverse.liftoff, [0, -6.5, 0], finishesTable15], [.33, [0, 0, 0]], [release, [0, 0, 4]]],
      pel: [[0, [8, 0, 0]], [.11, [18, -4, 0]], [.2, [2, -4, 0]], [.29, [0, 2, 2]], [.41, [15, 4, 2]], [release, [-10, -8, -2]]],
      sp: [[0, [7, 0, 0]], [.12, [13, -6, 0]], [.22, [-2, -8, 0]], [.29, [-6, -2, 0]], [.42, [23, 6, 2]], [.53, [0, -6, -2]], [.63, [-17, -16, -5]]],
      hd: [[0, [0, 0, 0]], [.28, [-6, 0, 0]], [.42, [10, 0, 0]], [.62, [-15, 0, 0]]],
      R: [[0, finishesValue2], [.07, [24, 15, -16, 102]], [.18, [66, 13, -14, 114]], [.29, [110, 12, -12, 92], "out"], [.41, [36, 8, -22, 92], "out"], [.5, [72, 22, -8, 96]], [release, [156, 26, 14, 18], "whip"], [.695, [168, 26, 14, 8], "out"]],
      rw: [[0, [34, -14, 0]], [.12, [54, -36, 0]], [.28, [80, -30, 0]], [.42, [50, -30, 0]], [release, [-66, -34, 0], "whip"], [.7, [-70, 48, 0], "out"]],
      L: [[0, finishesValue3], [.18, [68, 6, -37, 102]], [.29, [110, -2, -34, 80]], [.41, [42, 0, -38, 82]], [.53, [64, 40, -14, 66]], [.65, [50, 84, 6, 34]]],
      lw: [[0, [20, -10, 0]], [.3, [0, -20, 0]], [.64, [10, -26, 0]]],
      rc: [[0, [0, 0]], [.27, [10, 4]], [.41, [-2, 4]], [release, [16, -4]]],
      lc: [[0, [0, 2]], [.27, [10, 4]], [.41, [-2, 4]], [.64, [2, -6]]]
    }
  }), finishesHelper146(first, reverse, second, {
    name: "reverse blind",
    legs: "split",
    up: "R",
    exits: ["run"],
    along,
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.33, "r"), heldBallKey(1, "r")],
    steps: finishesHelper143("R", 4, 20),
    face: [[0, "focus"], [.5, "smug"]],
    suits: value => .1 + (.7 * flair + .5 * value.fire) * (1 - .3 * heavy),
    score: {
      look: [[0, 1], [.34, 1], [.48, .05]],
      hip: [[0, [0, -9, 1]], [.09, [1, -12, 0], "out"], [reverse.liftoff, [1, -6, 1.5], finishesTable15], [.33, [2, 0, 1.5]], [release, [3, 0, 1]]],
      pel: [[0, [16, 0, 2]], [.1, [13, 4, 2]], [.2, [4, 8, 4]], [.36, [2, 12, 8]], [.5, [-2, 10, 12]], [release, [-3, 4, 14]]],
      sp: [[0, [11, -4, 0]], [.11, [10, -10, 0]], [.22, [2, 0, 4]], [.36, [4, 10, 8]], [.5, [-4, -4, 10]], [.63, [-9, -20, 13]]],
      hd: [[0, [0, 0, 0]], [.34, [0, 0, 0]], [.5, [-2, 46, 6]]],
      R: [[0, finishesValue2], [.1, [30, 18, -14, 110]], [.22, [52, 14, -18, 104]], [.34, [58, 34, 0, 92]], [.48, [66, 104, 26, 46]], [release, [72, 146, 30, 14], "whip"], [.695, [76, 158, 30, 6], "out"]],
      rw: [[0, [34, -14, 0]], [.34, [10, -26, 0]], [.48, [-40, -34, 0]], [release, [-60, -34, 0], "whip"], [.7, [26, 40, 0], "out"]],
      L: [[0, finishesValue3], [.22, [58, 14, -38, 98]], [.36, [38, 36, -20, 84]], [.5, [6, 58, 4, 60]], [release, [-12, 66, 14, 44]]],
      lw: [[0, [20, -10, 0]], [.6, [40, 10, 0]]],
      rc: [[0, [0, 3]], [.36, [2, 2]], [release, [16, -8]]],
      lc: [[0, [2, 4]], [.4, [0, 0]], [release, [-4, -5]]]
    }
  })].flat();
}
function finishesHelper153(x, y, z) {
  const euro = finishesResult59.euro;
  const release = euro.release;
  const value = z < 0 ? "-" : "";
  const {
    heavy,
    flair
  } = x.style;
  const up = z > 0 ? "R" : "L";
  const apply = value6 => [value6[0], value6[1] * z, value6[2] * z];
  const apply2 = value6 => [value6[0] * z, value6[1], value6[2]];
  const apply3 = value6 => ({
    hip: [[0, apply2([-4 * value6, -10, 2])], [.115, apply2([-9 * value6, -14 - value6, 2]), "out"], [.2, apply2([-3, -11, 3])], [.29, apply2([7 * value6, -13, 3])], [.335, apply2([6, -12.5, 1])], [euro.liftoff, apply2([3, -7, 1.5]), finishesTable15], [.54, [0, 0, 3]], [.84, [0, 0, 2]]],
    pel: [[0, apply([18, -8 * value6, -10 * value6])], [.11, apply([20, -14 * value6, -17 * value6]), "out"], [.25, apply([16, 12 * value6, 14 * value6])], [.36, apply([14, 9, 9])], [.43, apply([3, 4, 4])], [.57, [-3, 10, 4 * z]], [.72, [-4, 23, 5]]],
    sp: [[0, apply([12, -10 * value6, -8 * value6])], [.13, apply([14, -15 * value6, -12 * value6]), "out"], [.28, apply([11, 13 * value6, 11 * value6])], [.38, apply([10, 4, 5])], [.45, [0, -6, 2 * z]], [.58, [-6, -4, 4]], [.745, [-3, 19, 10]]],
    hd: [[0, apply([0, -8, -4])], [.1, apply([0, -18, -8]), "out"], [.24, apply([0, 10, 6])], [.4, [-2, 0, 0]], [.58, [-10, 0, 0]], [.76, [-12, 0, 0]]]
  });
  const steps = z > 0 ? [createScriptedStep("R", 0, .12, -17, 12, -10, 9), createScriptedStep("L", .13, .29, 20, 13, 6, 11), createScriptedStep("R", .31, .46, -4, 22, 0, 18, 40)] : [createScriptedStep("L", 0, .12, 17, 12, 10, 9), createScriptedStep("R", .13, .29, -20, 13, -6, 11), createScriptedStep("L", .31, .46, 4, 22, 0, 18, 40)];
  const apply4 = value6 => [heldBallKey(.37, "r2", {
    m: finishesTable11
  }), heldBallKey(value6, "r"), heldBallKey(1.1, "r")];
  const options2 = {
    n: [-.8, .1, -.5],
    m: [.8, .2, .4]
  };
  const apply5 = (first, second) => z > 0 ? {
    n: first,
    m: second
  } : {
    n: [-second[0], second[1], second[2]],
    m: [-first[0], first[1], first[2]]
  };
  const value2 = apply5([...options2.n], [...options2.m]);
  const value3 = apply5([-.8, -.2, -.4], [.8, -.2, .2]);
  const value4 = apply5([-.76, .1, .35], [.78, 0, -.35]);
  const apply6 = (first, second) => ballKey(0, "RL", z > 0 ? [-13, first, second] : [-3, first, second + 2], value2);
  const value5 = z > 0 ? [[.36, [48, -4, -38, 104]], [.45, [86, 8, -20, 94]], [.57, [120, 12, 2, 52]]] : [[.36, [30, 34, -4, 92]], [.45, [16, 54, 8, 58]], [.57, [62, 46, 14, 18]]];
  return [finishesHelper146(x, euro, y, {
    name: `euro${value}`,
    legs: "knee",
    up,
    steps,
    exits: ["run"],
    face: [[0, "focus"], [.12, "grit"]],
    suits: () => 1.1,
    reach: [{
      k: 0,
      from: .42,
      to: .66,
      at: "chest",
      w: .5
    }],
    ball: [apply6(54, 20), ballKey(.11, "RL", apply2([-25, 50, 24])), ballKey(.2, "RL", apply2([-3, 38, 32]), value3), ballKey(.3, "RL", apply2([20, 57, 23]), value4), ...apply4(.52)],
    score: {
      ...apply3(1),
      R: [[0, finishesValue2], [.36, [38, 20, -14, 108]], [.43, [78, 14, -8, 102]], [.56, [120, 10, 2, 58]], [release, [152, 8, 6, 18], "whip"], [.815, [165, 6, 6, 7], "out"]],
      rw: [[0, [34, -14, 0]], [.36, [20, -20, 0]], [.55, [-64, -34, 0]], [release, [-72, -30, 0], "whip"], [.82, [-72, 48, 0], "out"]],
      L: [[0, finishesValue3], [.36, [46, 18, -40, 102]], [.46, [76, 36, -28, 82]], [.58, [68, 52, -16, 62]], [.72, [34, 66, -2, 42]]],
      lw: [[0, [20, -10, 0]], [.6, [26, -18, 0]]],
      rc: [[0, [2, 2]], [.54, [7, 4]], [release, [16, 6]]],
      lc: [[0, [2, 4]], [.54, [4, 3]], [release, [-3, -2]]]
    }
  }), finishesHelper146(x, euro, y, {
    name: `euro${value} high`,
    legs: "split",
    up,
    steps,
    exits: ["run"],
    face: [[0, "focus"], [.12, "grit"]],
    suits: value6 => .1 + .5 * flair + .5 * finishesHelper149(value6) + .5 * motionSmoothstep(1.8, 2.05, x.def.body.height),
    ball: [apply6(58, 20), ballKey(.1, "RL", apply2([-17, 65, 32])), ballKey(.2, "RL", apply2([-1, 90, 31]), value3), ballKey(.31, "RL", apply2([14, 71, 28]), value4), ...apply4(z > 0 ? .5 : .41)],
    score: {
      ...apply3(1.15),
      R: [[0, finishesValue2], ...value5, [release, [146, 16, 8, 14], "whip"], [.815, [162, 12, 8, 6], "out"]],
      rw: [[0, [34, -14, 0]], [.36, [z > 0 ? 10 : -14, -20, 0]], [.52, [z > 0 ? -10 : -56, -26, 0]], [release, [-78, -28, 0], "whip"], [.82, [-78, 50, 0], "out"]],
      L: [[0, finishesValue3], [.36, [50, 20, -38, 98]], [.46, [88, 40, -22, 66]], [.6, [82, 68, -8, 40]], [.76, [44, 84, 2, 30]]],
      lw: [[0, [20, -10, 0]], [.6, [16, -26, 0]]],
      rc: [[0, [2, 2]], [.46, [-2, 0]], [release, [15, 6]]],
      lc: [[0, [2, 4]], [.5, [6, 4]], [release, [0, -5]]]
    }
  }), finishesHelper146(x, euro, y, {
    name: `euro${value} hug`,
    legs: "cycle",
    up,
    steps,
    exits: ["run"],
    face: "grit",
    suits: value6 => .3 + .8 * heavy + .7 * finishesHelper149(value6),
    ball: [apply6(58, 20), ballKey(.11, "RL", apply2([-22, 56, 23])), ballKey(.21, "RL", apply2([-2, 57, 27]), {
      ...value3,
      f: [0, 0, 0],
      g: [0, 0, 0]
    }), ballKey(.3, "RL", apply2([15, 59, 22]), value4), ...apply4(.6)],
    score: {
      ...apply3(.85),
      R: [[0, finishesValue2], [.36, [40, 18, -18, 112]], [.46, [80, 14, -14, 114]], [.57, [106, 10, -12, 104], "out"], [.63, [112, 8, -10, 96]], [release, [150, 14, -2, 22], "whip"], [.81, [163, 10, -2, 8], "out"]],
      rw: [[0, [34, -14, 0]], [.4, [40, -28, 0]], [.58, [84, -40, 0]], [.66, [86, -56, 0]], [release, [84, -32, 0], "whip"], [.815, [82, 56, 0], "out"]],
      L: [[0, finishesValue3], [.36, [48, 14, -42, 108]], [.46, [84, 4, -38, 100]], [.58, [100, 2, -34, 88]], [.68, [88, 34, -24, 76]]],
      lw: [[0, [20, -10, 0]], [.58, [0, -18, 0]], [.8, [30, -8, 0]]],
      rc: [[0, [2, 4]], [.57, [9, 4]], [release, [15, 6]]],
      lc: [[0, [2, 6]], [.57, [8, 4]]]
    }
  })].flat();
}
function finishesHelper154(value) {
  const value2 = motionLerp(1.12, .82, value.style.heavy);
  const {
    heavy,
    flair
  } = value.style;
  const {
    finger,
    scoop,
    reverse,
    euro
  } = finishesResult59;
  const [hands, hands2, hands3, hands4, hands5, hands6, hands7] = finishesHelper150(value, value2);
  const [hands8, hands9, hands10, hands11] = finishesHelper151(value, value2);
  const [hands12, hands13, hands14] = finishesHelper152(value, value2);
  const apply = (value3, value4, name, suits, value5 = {}) => finishesHelper141(value3, finishesSettings40[value4], {
    name,
    suits,
    ...value5
  });
  const apply2 = value3 => value3.foot < 0 ? .4 : value3.foot < .5 ? 1.5 : .15;
  const items = [apply(finger, "layup", "real finger", () => 1.2), apply(finger, "split", "real finger split", value3 => .8 + .5 * motionSmoothstep(4, 6, value3.speed)), apply(finger, "tuck", "real finger tuck", () => 1), apply(finger, "tall2", "real finger tall", () => 1), apply(finger, "tuck2", "real push", value3 => .6 + .6 * heavy + .8 * finishesHelper148(value3), {
    hands: hands4
  }), apply(finger, "split2", "real rip", value3 => .3 + .6 * flair + .4 * value3.fire + .4 * finishesHelper149(value3), {
    hands: hands3
  }), apply(finger, "power", "real power", value3 => .4 + .6 * heavy + .8 * finishesHelper149(value3), {
    hands: hands6
  }), apply(finger, "step", "real hop", value3 => .3 + .5 * heavy + .7 * finishesHelper149(value3), {
    hands: hands2
  }), apply(finger, "tall", "real clock", value3 => .3 + .5 * flair + .5 * finishesHelper149(value3), {
    hands: hands7
  }), apply(finger, "goofy", "real goofy", apply2, {
    hands: hands5
  }), apply(finger, "goofySplit", "real goofy split", value3 => .7 * apply2(value3)), apply(finger, "split", "real long finger", value3 => .4 + .5 * motionSmoothstep(4, 6, value3.speed), {
    hands
  })];
  const items2 = [apply(scoop, "tuck", "real scoop", () => 1.2, {
    hands: hands8
  }), apply(scoop, "split2", "real scoop wide", value3 => .4 + .6 * flair + .4 * value3.fire, {
    hands: hands9
  }), apply(scoop, "goofyTall", "real scoop cradle", apply2, {
    hands: hands10
  }), apply(scoop, "tuck2", "real scoop limbo", value3 => .4 + .3 * flair + .8 * finishesHelper149(value3), {
    hands: hands11
  }), apply(scoop, "tall2", "real scoop tall", () => 1, {
    hands: hands8
  }), apply(scoop, "split", "real scoop split", value3 => .5 + .4 * motionSmoothstep(4, 6, value3.speed), {
    hands: hands11
  })];
  const items3 = [apply(reverse, "tall", "real reverse", () => 1.2, {
    hands: hands12
  }), apply(reverse, "power", "real reverse clutch", value3 => .4 + .4 * flair + .6 * finishesHelper149(value3), {
    hands: hands13
  }), apply(reverse, "split2", "real reverse blind", value3 => .3 + .7 * flair + .4 * value3.fire, {
    hands: hands14
  }), apply(reverse, "tuck2", "real reverse tuck", () => 1, {
    hands: hands12
  }), apply(reverse, "split", "real reverse split", () => .6, {
    hands: hands12
  })];
  const apply3 = value3 => {
    const [value4, value5, value6] = finishesHelper153(value, value2, value3);
    const value7 = value3 < 0 ? "-" : "";
    const value8 = value3 > 0 ? ["tuck", "split", "tall2", "power"] : ["goofy", "goofySplit", "goofyTall", "goofyTuck"];
    const apply4 = (x, y, hands15, w) => apply(euro, value8[x], `real euro${value7} ${y}`, w, {
      hands: hands15,
      steps: hands15.steps,
      before: .9
    });
    return [apply4(0, "low", value4, () => 1.1), apply4(1, "long", value4, () => .9), apply4(2, "high", value5, value9 => .2 + .5 * flair + .5 * finishesHelper149(value9)), apply4(3, "hug", value6, value9 => .3 + .7 * heavy + .6 * finishesHelper149(value9))];
  };
  return {
    finger: [items, items],
    scoop: [items2, items2],
    reverse: [items3, items3],
    euro: [apply3(1), apply3(-1)]
  };
}
const finishesValue4 = pumpFake.dur;
const finishesLimit13 = .2;
const finishesSettings42 = {
  fake: {
    id: "fake",
    from: 1.64,
    to: 2.2
  },
  fake2: {
    id: "fake2",
    from: .76,
    to: 1.38
  },
  square: {
    id: "square",
    from: 9.53,
    to: 9.735
  },
  rhythm: {
    id: "rhythm",
    from: 12.8,
    to: 13
  }
};
const finishesSettings43 = {
  fake: {
    id: "fake",
    from: 2.62,
    to: 3.02
  },
  fake2: {
    id: "fake2",
    from: 1.94,
    to: 2.42
  }
};
const finishesHelper155 = (value, record, record2, value2, value3) => {
  const value4 = contactsHelper1(record.id, [[record.from - .06, 0], [record.from, .04], [record.to, finishesLimit13], [record.to + .06, finishesValue4]], record.mirror);
  const value5 = contactsHelper1(record2.id, [[record2.from - .08, 0], [record2.from, finishesLimit13], [record2.to, finishesValue4 - .04], [record2.to + .04, finishesValue4]], record2.mirror);
  const float64Array = new Float64Array(poseSize);
  const float64Array2 = new Float64Array(poseSize);
  return {
    ...value,
    clip: contactsHelper2(value.clip.name, finishesValue4, value4, {
      base: {
        rf: [16, -16],
        lf: [14, -16]
      },
      shape: (first, second) => {
        const value6 = motionSmoothstep(finishesLimit13 - .03, finishesLimit13 + .09, second);
        finishesHelper88(record2.id, value5.at(second), float64Array, record2.mirror);
        sampleKeyframes(value.clip, second, float64Array2);
        for (let index = 0; index < headPitch; index++) {
          first[index] += (float64Array[index] - first[index]) * value6;
        }
        for (let index2 = leftLeg; index2 < lookWeight; index2++) {
          first[index2] += (float64Array[index2] - first[index2]) * value6;
        }
        const value7 = first[hipY];
        const value8 = motionSmoothstep(.05, finishesLimit13, second) * (1 - motionSmoothstep(finishesLimit13 + .02, finishesValue4, second));
        first[hipY] = motionClamp(value7, -6, -3) - value2 * motionSmoothstep(-.05, .05, second) + value3 * value8;
        first[spinePitch] += .35 * (float64Array2[spinePitch] - first[spinePitch]);
        first[spineYaw] += .35 * (float64Array2[spineYaw] - first[spineYaw]);
        first[pelvisYaw] = motionClamp(first[pelvisYaw], -14, 14) + .35 * float64Array2[pelvisYaw];
        for (let index3 = headPitch; index3 < leftLeg; index3++) {
          first[index3] = float64Array2[index3];
        }
        first[lookWeight] = float64Array2[lookWeight];
      }
    })
  };
};
const finishesHelper156 = value => /^(jumper|fade|hook|floater|sky|real|lay)/.test(value.after);
const finishesHelper157 = (first, second = 0) => [createScriptedStep("L", 0, .08, first.wide + 1.5, -1, 7, 2, 12), createScriptedStep("R", .01, .1, -first.wide - 1.5, 3 + second, 2, 2, 12)];
function finishesHelper158(first, target) {
  const value = finishesSettings27[target.load === "shoulder" ? "chest" : target.load];
  const value2 = finishesSettings28[target.set === "heave" ? "crown" : target.set];
  const {
    belly,
    chest
  } = finishesSettings27;
  const value3 = first.style.heavy > .45 ? belly : finishesSettings27.hip;
  const track = compileBallPath([heldBallKey(0, "r2", {
    m: finishesTable11
  }), heldBallKey(.065, "r2", {
    m: finishesTable11
  }), heldBallKey(finishesValue4, "r2", {
    m: finishesTable11
  })]);
  const options2 = {
    clip: createChannelClip("pump", finishesValue4, {
      hip: [[0, [1, -9, -2]], [.05, [0, -12, -3], "out"], [.16, [0, -2.6, 1]], [.205, [0, -2, 1.5], "push"], [.305, [-3, -15, -3], "hit"], [finishesValue4, [-3, -13, -2]]],
      pel: [[0, [15, 4, 2]], [.05, [19, 6, 0]], [.15, [2, 10, 0]], [.21, [1, 10, 0], "push"], [.31, [25, -10, -5], "hit"], [finishesValue4, [22, -10, -4]]],
      sp: [[0, [9, -3, 0]], [.06, [12, -5, 0]], [.165, [-10, -2, 0]], [.215, [-11, -1, 0], "push"], [.32, [15, -9, -4], "hit"], [finishesValue4, [12, -9, -3]]],
      hd: [[0, [0, 0, 0]], [.07, [7, 0, 0]], [.17, [-15, 0, 0]], [.225, [-15, 0, 0], "push"], [.33, [5, 0, 0]], [finishesValue4, [0, 0, 0]]],
      R: [[0, value.R], [.055, offsetChannels(value.R, -7, 2, 0, -4)], [.16, lerpChannels(value.R, value2.R, .68), "out"], [.205, lerpChannels(value.R, value2.R, .72), "push"], [.335, value3.R], [finishesValue4, offsetChannels(value3.R, 4)]],
      L: [[0, value.L], [.03, finishesHelper100(value.L)], [.065, offsetChannels(value.L, 4)], [.16, lerpChannels(value.L, value2.L, .68), "out"], [.205, lerpChannels(value.L, value2.L, .72), "push"], [.335, value3.L], [finishesValue4, offsetChannels(value3.L, 4)]],
      rw: [[0, value.rw], [.17, offsetChannels(value2.rw, 0, -14)], [.22, offsetChannels(value2.rw, 0, -14)], [.33, value3.rw]],
      lw: [[0, value.lw], [.17, value2.lw], [.22, value2.lw], [.33, value3.lw]],
      rf: [[0, [16, -16]]],
      lf: [[0, [14, -16]]],
      rc: [[0, [0, 0]], [.06, [-2, 1]], [.15, [16, 3], "out"], [.215, [16, 3], "push"], [.31, [-3, 4]]],
      lc: [[0, [0, 2]], [.06, [-2, 2]], [.15, [16, 3], "out"], [.215, [16, 3], "push"], [.31, [-3, 4]]]
    }),
    track: compileBallPath([heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.065, "r2", {
      m: finishesTable11
    }), heldBallKey(.29, "r2", {
      m: finishesTable11
    }), heldBallKey(.33, "r"), heldBallKey(finishesValue4, "r")]),
    planted: true,
    vary: {
      pose: .7,
      feet: .6
    },
    out: .34,
    steps: finishesHelper157(target),
    face: [[0, "focus"], [.24, "smug"]],
    suits: () => 1.2
  };
  const options3 = {
    clip: createChannelClip("pump ball", finishesValue4, {
      hip: [[0, [0, -11, -1]], [.14, [1, -8.5, 0]], [.18, [1, -8.5, 0]], [.29, [3, -13, -1]], [finishesValue4, [3, -12, -1]]],
      pel: [[0, [16, 6, 0]], [.13, [9, 9, 0]], [.18, [9, 9, 0]], [.29, [20, 14, 5]], [finishesValue4, [18, 14, 4]]],
      sp: [[0, [10, 0, 0]], [.13, [1, -5, 0], "out"], [.18, [1, -5, 0], "push"], [.29, [13, 12, 4]], [finishesValue4, [11, 11, 3]]],
      hd: [[0, [0, 0, 0]], [.12, [-6, 0, 6], "out"], [.2, [-6, 0, 6]], [.31, [2, -6, 0]]],
      R: [[0, offsetChannels(value.R, -4)], [.032, offsetChannels(value.R, -10)], [.132, value2.R, "out"], [.17, offsetChannels(value2.R, 6, 0, 0, -8), "push"], [.285, belly.R], [finishesValue4, offsetChannels(belly.R, 4, -6)]],
      L: [[0, offsetChannels(value.L, -4)], [.032, offsetChannels(value.L, -8)], [.132, value2.L, "out"], [.17, offsetChannels(value2.L, 6), "push"], [.285, belly.L], [finishesValue4, offsetChannels(belly.L, -6, 6)]],
      rw: [[0, value.rw], [.15, offsetChannels(value2.rw, 0, -24)], [.19, offsetChannels(value2.rw, 0, -24)], [.3, belly.rw]],
      lw: [[0, value.lw], [.15, value2.lw], [.19, value2.lw], [.3, belly.lw]],
      rf: [[0, [16, -16]]],
      lf: [[0, [14, -16]]],
      rc: [[0, [0, 0]], [.13, [8, 4], "out"], [.18, [8, 4]], [.29, [0, 3]]],
      lc: [[0, [0, 2]], [.13, [8, 4], "out"], [.18, [8, 4]], [.29, [0, 4]]]
    }),
    track,
    planted: true,
    vary: {
      pose: .7,
      feet: .6
    },
    out: .32,
    steps: finishesHelper157(target, 3),
    face: [[0, "focus"], [.2, "smug"]],
    suits: value5 => .7 + .8 * motionSmoothstep(1.3, .8, value5.oppDist)
  };
  const options4 = {
    clip: createChannelClip("pump toes", finishesValue4, {
      hip: [[0, [0, -8, -2]], [.055, [0, -14, -3], "out"], [.165, [0, 2.4, 4.5]], [.225, [0, 3, 5], "push"], [.33, [0, -14, -4], "hit"], [finishesValue4, [0, -12, -3]]],
      pel: [[0, [14, 6, 0]], [.05, [21, 8, 0]], [.16, [-3, 11, 0]], [.225, [-5, 11, 0], "push"], [.33, [24, 6, 0], "hit"], [finishesValue4, [21, 6, 0]]],
      sp: [[0, [9, -3, 0]], [.065, [12, -6, 0]], [.18, [-9, -4, 0]], [.23, [-11, -3, 0], "push"], [.34, [15, 0, 0], "hit"], [finishesValue4, [12, 0, 0]]],
      hd: [[0, [0, 0, 0]], [.07, [4, 0, 0]], [.18, [-9, 0, 0]], [.24, [-9, 0, 0]], [.35, [4, 0, 0]]],
      R: [[0, value.R], [.06, offsetChannels(value.R, -8)], [.175, value2.R], [.225, offsetChannels(value2.R, 9, 0, 0, -12), "push"], [.335, chest.R], [finishesValue4, offsetChannels(chest.R, -8)]],
      L: [[0, value.L], [.03, finishesHelper100(value.L)], [.07, offsetChannels(value.L)], [.175, value2.L], [.225, offsetChannels(value2.L, 9, 0, 0, -10), "push"], [.335, chest.L], [finishesValue4, offsetChannels(chest.L, -8)]],
      rw: [[0, value.rw], [.185, offsetChannels(value2.rw, 0, -10)], [.235, offsetChannels(value2.rw, 0, -30)], [.345, chest.rw]],
      lw: [[0, value.lw], [.185, value2.lw], [.235, value2.lw], [.345, chest.lw]],
      rf: [[0, [16, -16]]],
      lf: [[0, [14, -16]]],
      rc: [[0, [0, 0]], [.17, [13, 5]], [.23, [14, 5], "push"], [.33, [-2, 3]]],
      lc: [[0, [0, 2]], [.17, [12, 5]], [.23, [13, 5], "push"], [.33, [-2, 4]]]
    }),
    track,
    planted: true,
    vary: {
      pose: .7,
      feet: .6
    },
    out: .35,
    steps: finishesHelper157(target),
    face: [[0, "focus"], [.26, "grin"]],
    suits: value5 => (1.3 - .8 * first.style.heavy) * (.6 + .8 * value5.oppNear)
  };
  const options5 = {
    clip: createChannelClip("pump eyes", finishesValue4, {
      hip: [[0, [2, -7, 0]], [.13, [4, -3.5, 1], "out"], [.24, [4, -3.5, 1], "push"], [.35, [2, -10, -1]]],
      pel: [[0, [9, -10, 4]], [.13, [1, -15, 7], "out"], [.24, [1, -15, 7], "push"], [.35, [15, -8, 2]]],
      sp: [[0, [5, 4, -3]], [.145, [-8, 13, -8], "out"], [.24, [-8, 14, -8], "push"], [.35, [10, 2, -2]]],
      hd: [[0, [0, 0, 0]], [.1, [-20, 0, -12], "out"], [.225, [-22, 0, -13], "push"], [.32, [8, 12, 10]], [finishesValue4, [3, 16, 12]]],
      R: [[0, value3.R], [.13, offsetChannels(value3.R, 13, 8, 0, 6), "out"], [.24, offsetChannels(value3.R, 13, 8, 0, 6)], [.35, offsetChannels(value3.R, -6)]],
      rw: [[0, value3.rw], [.14, offsetChannels(value3.rw, 6, -8)], [.35, value3.rw]],
      L: [[0, [24, 20, -20, 72]], [.07, [22, 26, -14, 62]], [.17, [66, 38, -24, 88], "out"], [.24, [68, 38, -24, 88], "push"], [.36, [34, 34, -20, 78]]],
      lw: [[0, [20, -10, 0]], [.17, [-20, -30, 0]], [.25, [-20, -30, 0]], [.37, [30, 0, 0]]],
      rf: [[0, [16, -16]]],
      lf: [[0, [24, 0]], [.17, [8, -14]], [.36, [26, 0]]],
      rc: [[0, [0, 0]], [.13, [6, 0]], [.35, [0, 0]]],
      lc: [[0, [0, 2]], [.14, [9, 2]], [.35, [0, 4]]]
    }),
    track: compileBallPath([heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.07, "r2", {
      m: finishesTable11
    }), heldBallKey(.12, "r"), heldBallKey(finishesValue4, "r")]),
    planted: true,
    vary: {
      pose: .7,
      feet: .6
    },
    out: .36,
    steps: finishesHelper157(target),
    face: [[0, "neutral"], [.12, "smug"]],
    suits: value5 => 1.1 * target.cheek * (1 - .5 * value5.tired) * (finishesHelper156(value5) ? .03 : 1)
  };
  const options6 = {
    clip: createChannelClip("pump show", finishesValue4, {
      hip: [[0, [0, -10, -1]], [.05, [2, -12, -2], "out"], [.17, [-3, -4, 0]], [.22, [-3, -4, 0], "push"], [.33, [3, -14, -2]], [finishesValue4, [3, -12, -2]]],
      pel: [[0, [15, 2, 0]], [.05, [18, 8, 3]], [.16, [5, -10, -7], "out"], [.22, [5, -11, -7], "push"], [.33, [21, 14, 5]], [finishesValue4, [19, 13, 4]]],
      sp: [[0, [9, 0, 0]], [.06, [12, 6, 3]], [.17, [-3, -15, -9], "out"], [.225, [-3, -16, -9], "push"], [.33, [13, 12, 5]], [finishesValue4, [11, 11, 4]]],
      hd: [[0, [0, 0, 0]], [.16, [-8, 0, 10], "out"], [.23, [-8, 0, 10]], [.34, [3, 0, 0]]],
      R: [[0, value.R], [.06, [-10, 40, 10, 104]], [.16, [100, 60, 20, 42], "out"], [.205, [106, 62, 20, 38], "push"], [.34, [18, 22, -24, 112]], [finishesValue4, belly.R]],
      L: [[0, value.L], [.06, [30, 14, -32, 82]], [.17, [26, 58, -4, 58], "out"], [.22, [24, 60, -4, 56], "push"], [.34, belly.L], [finishesValue4, offsetChannels(belly.L, -4, 4)]],
      rw: [[0, value.rw], [.07, [60, -50, 0]], [.17, [66, -44, 0]], [.225, [66, -44, 0]], [.33, belly.rw]],
      lw: [[0, value.lw], [.17, [30, -20, 0]], [.32, belly.lw]],
      rf: [[0, [16, -16]], [.17, [8, -26]], [.33, [16, -16]]],
      lf: [[0, [14, -16]], [.17, [8, -20]], [.3, [14, -16]]],
      rc: [[0, [0, 0]], [.16, [12, 0], "out"], [.22, [12, 0]], [.32, [0, 4]]],
      lc: [[0, [0, 2]], [.16, [-3, -3]], [.32, [0, 5]]]
    }),
    track: compileBallPath([heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.06, "r2", {
      m: finishesTable11
    }), heldBallKey(.09, "r"), heldBallKey(.35, "r2", {
      m: finishesTable11
    }), heldBallKey(finishesValue4, "r2", {
      m: finishesTable11
    })]),
    planted: true,
    vary: {
      pose: .7,
      feet: .6
    },
    out: .35,
    steps: finishesHelper157(target, -2),
    face: [[0, "focus"], [.12, "grin"]],
    suits: value5 => (.9 * first.style.flair * motionSmoothstep(.7, 1.3, value5.oppDist) + .3) * (finishesHelper156(value5) ? .2 : 1)
  };
  const value4 = motionClamp(2.5 + target.low * .22, 3.5, 6);
  return [finishesHelper155(options2, finishesSettings42.fake2, finishesSettings43.fake, value4, 2.5), finishesHelper155(options3, finishesSettings42.fake, finishesSettings43.fake2, value4, 1.5), finishesHelper155(options4, finishesSettings42.rhythm, finishesSettings43.fake2, value4 + 1, 5), finishesHelper155(options5, finishesSettings42.fake2, finishesSettings43.fake2, value4 - 1, 1.5), finishesHelper155(options6, finishesSettings42.square, finishesSettings43.fake, value4, 3)];
}
const finishesResult60 = jumpShots.find(record => record.id === "floater");
const finishesResult61 = jumpShots.find(record => record.id === "hook");
const {
  belly: finishesValue5,
  chest: finishesValue6,
  hip: finishesValue7
} = finishesSettings27;
const {
  high: finishesValue8,
  temple: finishesValue9
} = finishesSettings28;
const finishesSettings44 = {
  id: "hook",
  from: 2.6,
  off: 3.08,
  top: 3.42,
  land: 3.79,
  to: 4.55
};
const finishesTable17 = [1.4, 0];
const finishesLimit14 = .035;
const finishesHelper159 = (x, clock, z) => {
  const items = z.score.R.map(([item, ...item2]) => [item > .2 && item <= clock.ideal ? .2 + (item - .2) * (clock.ideal - finishesLimit14 - .2) / (clock.ideal - .2) : item, ...item2]);
  return finishesHelper19(x, {
    ...z,
    score: {
      ...z.score,
      R: items
    },
    exits: ["hand"],
    suits: () => 1,
    clock,
    off: clock.ideal,
    ring: clock === finishesResult61 ? 1 : 0
  })[0];
};
const finishesHelper160 = (x, y, items) => items.map(([name, item, hands, callback, {
  up: item2 = .55,
  ...item3
} = {}]) => {
  const value = motionLerp(.6, 1.4, x.quirk(name));
  const own = item3.own ?? .22;
  const value2 = finishesHelper141({
    ...layups[0],
    liftoff: y.liftoff,
    release: Math.max(.425, y.ideal),
    dur: y.dur
  }, item, {
    name,
    hands,
    arms: [.8, 1],
    trunk: .65,
    before: .35,
    own,
    suits: value3 => value * callback(value3),
    ...item3
  });
  return {
    ...value2,
    release: y.ideal,
    trail: finishesHelper94(value2.clip, y.ideal + own, y.ideal + item2)
  };
});
function finishesHelper161(first, second) {
  const value = second.roll * .4;
  const value2 = 1 - .35 * first.style.heavy;
  const ideal = finishesResult60.ideal;
  const value3 = finishesHelper159(first, finishesResult60, {
    name: "floater",
    on: "R",
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.19, "r"), heldBallKey(finishesResult60.dur - .05, "r")],
    steps: [createScriptedStep("L", 0, .09, 3, 12, 0, 5), createScriptedStep("R", .03, .2, -5, 20, 0, 15, 42)],
    face: "focus",
    score: {
      hip: [[0, [1, -9, 0]], [.066, [1, -11, 0], "out"], [finishesResult60.liftoff, [0, 2, 2], finishesTable17], [.3, [0, 0, 3]], [.52, [0, 0, 1]]],
      pel: [[0, [15, 2, 3]], [.075, [12, -4, 4]], [.17, [2, 2, 4]], [.3, [-4, 8, 3 + value]], [ideal, [-5, 16, 1 + value]]],
      sp: [[0, [10, -6, 0]], [.09, [9, -12, 0]], [.2, [0, -13, -2]], [.32, [-8, -9, -4]], [.435, [-3, 14, 3]]],
      hd: [[0, [0, 0, 0]], [.28, [-7, 0, 5]], [.46, [-10, 0, 6]]],
      R: [[0, offsetChannels(finishesValue5.R, 4, 12, 0, -16)], [.06, offsetChannels(finishesValue5.R, 26, 14, 0, -8)], [.115, offsetChannels(finishesValue6.R, 8, 8)], [.18, [44, 26, 6, 126]], [.28, offsetChannels(finishesValue9.R, 14, -16, -14, -8), "out"], [.34, [92, 22, 6, 116]], [ideal, [150, 26, -2, 24], "whip"], [.49, [164, 20, -4, 10], "out"]],
      rw: [[0, finishesValue5.rw], [.12, finishesValue6.rw], [.27, [80, -40, 0]], [.38, [86, -62, 0]], [ideal, [86, -40, 0], "whip"], [.5, [84, 6 + 18 * (1 - value2), 0], "out"]],
      L: [[0, finishesValue5.L], [.04, finishesHelper100(finishesValue5.L)], [.09, offsetChannels(finishesValue6.L, 0, 6)], [.18, [66, 30, -30, 88]], [.28, [74, 46, -26, 74]], [ideal, [52, 66, -10, 54]]],
      lw: [[0, finishesValue5.lw], [.2, [20, -20, 0]], [ideal, [30, -14, 0]]],
      rf: [[0, [16, -16]], [.4, [8, -20]], [.5, [6, -24]]],
      lf: [[0, [14, -16]], [.24, [10, -22]]],
      rc: [[0, [0, 0]], [.28, [5, 3]], [ideal, [13, 5]]],
      lc: [[0, [0, 3]], [.25, [5, 5]]],
      ll: [[0, [10, 5, 6, 30]], [finishesResult60.liftoff, [-9, 4, 4, 9]], [.3, [-17, 5, 4, 30]], [.46, [-14, 6, 5, 46]]],
      la: [[0, [0, 0]], [finishesResult60.liftoff, [36, 0]], [.42, [40, 0]]],
      rl: [[0, [16, 5, 6, 34]], [finishesResult60.liftoff, [58, 7, 6, 80]], [.3, [80, 8, 6, 96]], [.46, [70, 9, 6, 88]]],
      ra: [[0, [0, 0]], [finishesResult60.liftoff, [16, 0]], [.45, [26, 0]]]
    }
  });
  const value4 = finishesHelper159(first, finishesResult60, {
    name: "floater stop",
    on: "R",
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.36, "r"), heldBallKey(finishesResult60.dur - .05, "r")],
    steps: [createScriptedStep("L", 0, .076, 9, 9, 8, 6, 20), createScriptedStep("R", .004, .084, -9, 12, -4, 6, 20)],
    face: "focus",
    score: {
      hip: [[0, [0, -8, -7]], [.035, [0, -5, -5]], [.086, [0, -12, -4], "out"], [finishesResult60.liftoff, [0, 1, -1], [1.2, 0]], [.3, [0, 0, 3]], [.52, [0, 0, 2]]],
      pel: [[0, [4, 0, 0]], [.1, [15, 6, 0]], [.18, [0, 10, 0]], [.32, [-9, 12, value]], [.45, [-9, 16, value]]],
      sp: [[0, [6, 0, 0]], [.11, [11, -7, 0]], [.2, [-2, -8, 0]], [.32, [-10, -7, -2]], [.435, [-4, 9, 3]]],
      hd: [[0, [0, 0, 0]], [.3, [-6, 0, -5]], [.46, [-9, 0, -6]]],
      R: [[0, finishesValue6.R], [.1, offsetChannels(finishesValue6.R, -8)], [.2, [54, 14, -8, 122]], [.31, [94, 10, -10, 108], "out"], [.36, [102, 10, -9, 102]], [ideal, [152, 20, -6, 20], "whip"], [.49, [165, 14, -8, 8], "out"]],
      rw: [[0, finishesValue6.rw], [.2, [80, -56, 0]], [.36, [90, -64, 0]], [ideal, [88, -38, 0], "whip"], [.5, [86, 34, 0], "out"]],
      L: [[0, finishesValue6.L], [.04, finishesHelper100(finishesValue6.L)], [.2, [70, 0, -34, 96]], [.31, [88, 2, -34, 86]], [ideal, [84, 30, -26, 74]]],
      lw: [[0, finishesValue6.lw], [.31, [4, -20, 4]], [.5, [20, -10, 0]]],
      rf: [[0, [16, -16]], [.4, [8, -20]], [.5, [18, -8]]],
      lf: [[0, [14, -16]], [.36, [4, -26]]],
      rc: [[0, [0, 0]], [.3, [6, 4]], [ideal, [13, 5]]],
      lc: [[0, [0, 3]], [.3, [6, 4]]],
      ll: [[0, [14, 6, 6, 30]], [finishesResult60.liftoff, [4, 6, 6, 12]], [.32, [2, 9, 8, 54]], [.5, [10, 11, 9, 92]]],
      la: [[0, [0, 0]], [finishesResult60.liftoff, [32, 0]], [.45, [26, 0]]],
      rl: [[0, [14, 6, 6, 30]], [finishesResult60.liftoff, [6, 6, 6, 14]], [.32, [8, 9, 8, 60]], [.5, [18, 11, 9, 98]]],
      ra: [[0, [0, 0]], [finishesResult60.liftoff, [32, 0]], [.45, [26, 0]]]
    }
  });
  const value5 = finishesHelper159(first, finishesResult60, {
    name: "floater drop",
    on: "R",
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.15, "r"), heldBallKey(finishesResult60.dur - .05, "r")],
    steps: [createScriptedStep("L", 0, .09, 4, 13, 0, 5), createScriptedStep("R", .03, .2, -4, 22, 0, 16, 46)],
    face: "focus",
    score: {
      hip: [[0, [-1, -10, 0]], [.066, [-1, -11, 0], "out"], [finishesResult60.liftoff, [0, 2, 2], finishesTable17], [.32, [1, 0, 3]], [.52, [1, 0, 1]]],
      pel: [[0, [16, 0, 0]], [.08, [13, -8, 0]], [.18, [1, -4, 3]], [.3, [-6, 10, 7]], [.43, [-7, 22, 7]]],
      sp: [[0, [12, -8, 0]], [.1, [12, -17, 0]], [.2, [1, -16, 2]], [.32, [-7, -4, 5]], [.44, [-6, 19, 9]]],
      hd: [[0, [0, 0, 0]], [.26, [-6, 0, 0]], [.46, [-15, 0, 6]]],
      R: [[0, offsetChannels(finishesValue7.R, 34, 14)], [.1, [-6, 50, 8, 66]], [.2, [28, 44, 4, 70]], [.31, [86, 26, 4, 58]], [ideal, [150, 12, 4, 22], "whip"], [.5, [170, 8, 6, 8], "out"]],
      rw: [[0, finishesValue7.rw], [.12, [-20, -30, 0]], [.24, [-64, -34, 0]], [ideal, [-74, -30, 0], "whip"], [.5, [-74, 34, 0], "out"]],
      L: [[0, finishesValue7.L], [.04, finishesHelper100(finishesValue7.L)], [.1, [26, 6, -34, 72]], [.2, [62, 26, -30, 72]], [.32, [80, 50, -20, 56]], [.44, [58, 78, -4, 38]]],
      lw: [[0, finishesValue7.lw], [.22, [24, -16, 0]], [.45, [10, -24, 0]]],
      rf: [[0, [16, -16]], [.4, [14, -18]], [.5, [34, -2]]],
      lf: [[0, [14, -16]], [.24, [6, -26]]],
      rc: [[0, [-2, 0]], [.28, [4, 4]], [ideal, [15, 5]]],
      lc: [[0, [0, 4]], [.28, [5, 4]]],
      ll: [[0, [10, 5, 6, 32]], [finishesResult60.liftoff, [-10, 4, 4, 9]], [.32, [-22, 7, 5, 34]], [.48, [-24, 9, 6, 62]]],
      la: [[0, [0, 0]], [finishesResult60.liftoff, [36, 0]], [.42, [44, 0]]],
      rl: [[0, [16, 5, 6, 34]], [finishesResult60.liftoff, [52, 6, 6, 72]], [.3, [84, 5, 6, 82]], [.47, [80, 6, 6, 58]]],
      ra: [[0, [0, 0]], [finishesResult60.liftoff, [12, 0]], [.45, [30, 0]]]
    }
  });
  const value6 = finishesHelper159(first, finishesResult60, {
    name: "floater early",
    on: "L",
    ball: [heldBallKey(0, "r2", {
      m: finishesTable11
    }), heldBallKey(.36, "r"), heldBallKey(finishesResult60.dur - .05, "r")],
    steps: [createScriptedStep("R", 0, .09, -3, 12, 4, 5), createScriptedStep("L", .03, .2, 5, 20, 0, 15, 42)],
    face: "focus",
    score: {
      hip: [[0, [-2, -9, 0]], [.066, [-2, -10.5, 0], "out"], [finishesResult60.liftoff, [-1, 2, 2], finishesTable17], [.3, [-2, 0, 3]], [.52, [-2, 0, 1]]],
      pel: [[0, [15, 6, -4]], [.08, [12, 12, -6]], [.18, [2, 16, -8]], [.32, [-3, 16, -12]], [.45, [-3, 18, -11]]],
      sp: [[0, [10, -4, 0]], [.09, [9, -14, 2]], [.2, [0, -20, 4]], [.32, [-6, -16, 5]], [.435, [-2, 6, 8]]],
      hd: [[0, [0, 0, 0]], [.28, [-6, 0, 10]], [.46, [-9, 0, 11]]],
      R: [[0, offsetChannels(finishesValue5.R, 10)], [.08, offsetChannels(finishesValue6.R, 6)], [.18, offsetChannels(finishesValue8.R, -42, 8, 0, 34)], [.27, finishesValue8.R, "out"], [.35, offsetChannels(finishesValue8.R, 6, 0, 0, -4)], [ideal, [142, 42, -2, 20], "whip"], [.49, [154, 40, -2, 8], "out"]],
      rw: [[0, finishesValue5.rw], [.2, [84, -46, 0]], [.36, [88, -58, 0]], [ideal, [80, -36, 0], "whip"], [.5, [80, 44, 0], "out"]],
      L: [[0, finishesValue5.L], [.04, finishesHelper100(finishesValue5.L)], [.09, finishesValue6.L], [.2, [88, 8, -34, 84]], [.3, [100, 8, -34, 72]], [ideal, [74, 40, -20, 74]]],
      lw: [[0, finishesValue5.lw], [.3, [0, -22, 2]], [.5, [20, -10, 0]]],
      rf: [[0, [16, -16]], [.4, [8, -20]], [.5, [22, -4]]],
      lf: [[0, [14, -16]], [.34, [4, -26]]],
      rc: [[0, [0, 0]], [.26, [8, 4]], [ideal, [13, 4]]],
      lc: [[0, [0, 3]], [.28, [8, 4]]],
      rl: [[0, [10, 5, 6, 30]], [finishesResult60.liftoff, [-6, 6, 6, 9]], [.32, [-8, 14, 8, 22]], [.5, [-4, 16, 8, 34]]],
      ra: [[0, [0, 0]], [finishesResult60.liftoff, [36, 0]], [.42, [38, 0]]],
      ll: [[0, [16, 5, 4, 34]], [finishesResult60.liftoff, [54, -2, 0, 76]], [.3, [72, -8, -8, 100]], [.47, [62, -6, -6, 96]]],
      la: [[0, [0, 0]], [finishesResult60.liftoff, [16, 0]], [.45, [26, 0]]]
    }
  });
  const apply = value7 => motionSmoothstep(3, 4.2, value7.speed);
  const apply2 = value7 => (value7.foot >= 0 && value7.foot < .5 ? 1.7 : .5) * value2;
  const apply3 = value7 => motionSmoothstep(1.6, .9, value7.oppDist) * (1 - value7.oppBack);
  return finishesHelper160(first, finishesResult60, [["floater", finishesSettings40.tall, value3, () => 1.2], ["floater tuck", finishesSettings40.tuck, value3, () => 1], ["floater on", finishesSettings40.split, value3, value7 => .1 + 1.4 * apply(value7)], ["floater lamp", finishesSettings40.tall2, value5, value7 => .4 + .8 * first.style.flair + .8 * value7.oppBack], ["floater lamp on", finishesSettings40.split2, value5, value7 => .1 + (.6 + .8 * first.style.flair) * apply(value7)], ["floater stop", finishesSettings40.power, value4, value7 => .7 + 1.2 * apply3(value7)], ["floater step", finishesSettings40.step, value4, value7 => .4 + .8 * apply3(value7)], ["floater early", finishesSettings40.goofyTall, value6, apply2], ["floater early on", finishesSettings40.goofySplit, value6, value7 => apply2(value7) * (.1 + 1.2 * apply(value7))]]);
}
function finishesHelper162(value) {
  const value2 = value.def.id === "tumbleweed" ? 1.25 : 1;
  const ideal = finishesResult61.ideal;
  const value3 = finishesHelper159(value, finishesResult61, {
    name: "hook",
    on: "R",
    ball: [heldBallKey(0, "r2", {
      m: [.7, .5, .3]
    }), heldBallKey(.1, "r"), heldBallKey(finishesResult61.dur - .05, "r")],
    steps: [createScriptedStep("L", 0, .1, 7, 9, 26, 4), createScriptedStep("R", .06, .24, -4, 14, 0, 12, 40)],
    face: "grit",
    score: {
      hip: [[0, [3, -10, -2]], [.088, [4, -13, 0], "out"], [finishesResult61.liftoff, [2, 2, 1], finishesTable17], [.34, [2, 0, 1]], [.5, [-1, 0, 1]]],
      pel: [[0, [14, 10, 3]], [.1, [14, 12, 2]], [.21, [3, 8, -6]], [.34, [-2, 4, -10 * value2]], [ideal, [-3, 10, 4]]],
      sp: [[0, [11, 8, 3]], [.11, [12, 8, 4]], [.22, [1, -4, -8]], [.345, [-4, -10, -14 * value2]], [.485, [0, 6, 8]]],
      hd: [[0, [0, 0, 0]], [.32, [-4, 0, 6]], [.5, [-6, 0, 0]]],
      R: [[0, offsetChannels(finishesValue7.R, 18, 0, 0, -8)], [.09, [4, 26, 6, 82]], [.17, [6, 46, 26, 40]], [.24, [10, 78, 48, 18]], [.35, [14, 126, 60, 12]], [ideal, [20, 168, 62, 14], "whip"], [.545, [24, 188, 62, 14], "out"]],
      rw: [[0, finishesValue7.rw], [.09, [10, -20, 0]], [.19, [-70, -18, 0]], [.33, [-100, -36, 0]], [ideal, [-96, -22, 0], "whip"], [.55, [-94, 62, 0], "out"]],
      L: [[0, finishesValue7.L], [.04, finishesHelper100(finishesValue7.L)], [.1, [48, 44, -28, 92]], [.2, [64, 68, -24, 100]], [.35, [66, 74, -22, 98]], [.5, [48, 70, -16, 84]]],
      lw: [[0, finishesValue7.lw], [.2, [40, 4, 0]], [.5, [34, 4, 0]]],
      rf: [[0, [16, -16]], [.4, [10, -20]], [.55, [32, 4]]],
      lf: [[0, [14, -16]], [.2, [54, 10]], [.55, [40, 6]]],
      rc: [[0, [-2, 0]], [.24, [2, -2]], [ideal, [13, 0]]],
      lc: [[0, [0, 2]], [.2, [8, 5]], [.45, [6, 4]]],
      ll: [[0, [12, 5, 6, 32]], [finishesResult61.liftoff, [-6, 4, 4, 7]], [.34, [-10, 5, 4, 14]], [.52, [-12, 6, 4, 30]]],
      la: [[0, [0, 0]], [finishesResult61.liftoff, [36, 0]], [.5, [44, 0]]],
      rl: [[0, [16, 6, 6, 36]], [finishesResult61.liftoff, [56, 14, 8, 82]], [.34, [80, 18, 10, 100]], [.5, [68, 16, 8, 92]]],
      ra: [[0, [0, 0]], [finishesResult61.liftoff, [14, 0]], [.5, [24, 0]]]
    }
  });
  const value4 = finishesHelper159(value, finishesResult61, {
    name: "hook hop",
    on: "R",
    ball: [heldBallKey(0, "r2", {
      m: [.9, .2, .3]
    }), heldBallKey(.36, "r"), heldBallKey(finishesResult61.dur - .05, "r")],
    steps: [createScriptedStep("L", 0, .09, 9.5, 5, 18, 4), createScriptedStep("R", .02, .13, -9.5, 4, 6, 5)],
    face: "focus",
    score: {
      hip: [[0, [0, -10, -1]], [.09, [1, -14, -1], "out"], [finishesResult61.liftoff, [1, 2, 1], finishesTable17], [.34, [1, 0, 1]], [.58, [0, 0, 0]]],
      pel: [[0, [14, 4, 2]], [.11, [17, 6, 4]], [.21, [2, 4, 1]], [.34, [-3, 2, -3]], [.5, [-2, 10, 5]]],
      sp: [[0, [10, 4, 0]], [.12, [13, 6, 3]], [.22, [0, 0, -3]], [.35, [-6, -6, -7]], [.49, [-1, 10, 8]]],
      hd: [[0, [0, 0, 0]], [.34, [-5, 0, 4]], [.5, [-3, 0, -6]]],
      R: [[0, finishesValue6.R], [.11, offsetChannels(finishesValue6.R, -8, 4)], [.21, [40, 60, 40, 124]], [.33, [52, 104, 52, 96], "out"], [.39, [48, 114, 54, 88]], [ideal, [28, 160, 60, 26], "whip"], [.545, [26, 172, 60, 14], "out"]],
      rw: [[0, finishesValue6.rw], [.2, [20, -46, 0]], [.36, [-70, -52, 0]], [ideal, [-92, -30, 0], "whip"], [.55, [-92, 66, 0], "out"]],
      L: [[0, finishesValue6.L], [.04, finishesHelper100(finishesValue6.L)], [.21, [70, 20, -40, 108]], [.33, [78, 44, -34, 104]], [.48, [62, 60, -24, 96]]],
      lw: [[0, finishesValue6.lw], [.33, [24, 0, 0]], [.55, [34, 4, 0]]],
      rf: [[0, [16, -16]], [.42, [10, -20]], [.55, [30, 2]]],
      lf: [[0, [14, -16]], [.36, [40, 6]]],
      rc: [[0, [0, 0]], [.33, [9, 2]], [ideal, [14, 2]]],
      lc: [[0, [0, 3]], [.3, [7, 5]]],
      ll: [[0, [14, 7, 8, 34]], [finishesResult61.liftoff, [2, 7, 8, 9]], [.36, [-2, 9, 9, 38]], [.56, [4, 11, 10, 60]]],
      la: [[0, [0, 0]], [finishesResult61.liftoff, [30, 0]], [.5, [34, 0]]],
      rl: [[0, [16, 7, 8, 36]], [finishesResult61.liftoff, [6, 7, 8, 12]], [.36, [20, 12, 9, 58]], [.56, [28, 14, 10, 74]]],
      ra: [[0, [0, 0]], [finishesResult61.liftoff, [30, 0]], [.5, [30, 0]]]
    }
  });
  const value5 = finishesHelper159(value, finishesResult61, {
    name: "hook across",
    on: "L",
    ball: [heldBallKey(0, "r2", {
      m: [.8, .4, .3]
    }), heldBallKey(.11, "r"), heldBallKey(finishesResult61.dur - .05, "r")],
    steps: [createScriptedStep("L", 0, .11, 12, 12, 24, 6), createScriptedStep("R", .08, .26, -10, 6, 0, 12, 44)],
    face: "grit",
    score: {
      hip: [[0, [-3, -10, 0]], [.088, [1, -13, 3], "out"], [finishesResult61.liftoff, [4, 1, 3], finishesTable17], [.36, [3, 0, 2]], [.58, [3, 0, 1]]],
      pel: [[0, [16, 14, -8]], [.1, [14, 14, 2]], [.21, [4, 8, 10]], [.36, [0, 6, 17]], [.5, [0, 12, 21]]],
      sp: [[0, [12, 6, -4]], [.11, [11, 2, -4]], [.22, [2, -10, -6]], [.36, [-3, -12, -4]], [.49, [2, 6, 10]]],
      hd: [[0, [0, 0, 0]], [.3, [-3, 0, -6]], [.5, [-5, 0, -14]]],
      R: [[0, offsetChannels(finishesValue5.R, 0, 6)], [.1, [16, 34, 14, 84]], [.2, [20, 70, 40, 46]], [.34, [30, 108, 56, 30]], [ideal, [44, 146, 58, 18], "whip"], [.545, [52, 162, 54, 14], "out"]],
      rw: [[0, finishesValue5.rw], [.1, [-10, -20, 0]], [.22, [-80, -24, 0]], [.36, [-94, -38, 0]], [ideal, [-86, -24, 0], "whip"], [.55, [-84, 60, 0], "out"]],
      L: [[0, finishesValue5.L], [.04, finishesHelper100(finishesValue5.L)], [.1, [54, 30, -30, 96]], [.22, [70, 58, -26, 84]], [.38, [62, 78, -14, 62]], [.54, [46, 88, -4, 42]]],
      lw: [[0, finishesValue5.lw], [.24, [36, 0, 0]], [.55, [16, -16, 0]]],
      rf: [[0, [16, -16]], [.4, [10, -20]], [.55, [30, 2]]],
      lf: [[0, [14, -16]], [.24, [30, 0]], [.5, [12, -14]]],
      rc: [[0, [0, 0]], [.24, [3, -1]], [ideal, [13, 3]]],
      lc: [[0, [0, 3]], [.24, [6, 3]]],
      ll: [[0, [16, 5, 6, 36]], [finishesResult61.liftoff, [-4, 2, 4, 8]], [.36, [-6, -4, 4, 12]], [.56, [-2, -6, 4, 22]]],
      la: [[0, [0, 0]], [finishesResult61.liftoff, [36, 0]], [.5, [42, 0]]],
      rl: [[0, [12, 8, 8, 36]], [finishesResult61.liftoff, [14, 26, 14, 46]], [.36, [8, 44, 18, 48]], [.54, [2, 48, 18, 42]]],
      ra: [[0, [0, 0]], [finishesResult61.liftoff, [26, 0]], [.5, [40, 0]]]
    }
  });
  const apply = value6 => motionSmoothstep(2.5, 1, value6.speed);
  const apply2 = value6 => motionSmoothstep(1.2, .7, value6.oppDist);
  return finishesHelper160(value, finishesResult61, [["hook", finishesSettings44, value3, value6 => value2 * (1.2 + .4 * value6.fire), {
    trunk: .4
  }], ["hook knee", finishesSettings40.tall, value3, () => value2], ["hook knee high", finishesSettings40.tuck2, value3, value6 => value2 * (.5 + .8 * value6.fire)], ["hook hop", finishesSettings40.power, value4, value6 => .3 + apply(value6) * (.8 + apply2(value6)), {
    own: .16
  }], ["hook short", {
    ...finishesSettings44,
    from: 2.95
  }, value4, value6 => .3 + apply(value6) * (.5 + apply2(value6)), {
    trunk: .5,
    own: .16
  }], ["hook across", finishesSettings40.tuck, value5, value6 => .4 + 1.6 * (1 - apply(value6))], ["hook across on", finishesSettings40.tall2, value5, value6 => .3 + 1.2 * (1 - apply(value6))]]);
}
const finishesSettings45 = {
  jumper: finishesHelper132,
  fade: finishesHelper138,
  floater: finishesHelper161,
  hook: finishesHelper162,
  sky: finishesHelper131
};
const finishesHelper163 = value => {
  const value2 = finishesHelper86(value);
  return jumpShots.map(record => finishesSettings45[record.id](value, value2));
};
const finishesHelper164 = value => finishesHelper158(value, finishesHelper86(value));
const finishesHelper165 = value => {
  const value2 = finishesHelper154(value);
  return layups.map(record => value2[record.id]);
};
const finishesResult62 = Object.fromEntries(tricks.map(record => [record.id, record]));
const finishesSettings46 = {
  cross: [.42, .096, .16],
  legs: [.46, .114, .19],
  back: [.48, .126, .21],
  hesi: [.4, .165, .365],
  inout: [.4, .155, .355],
  stepback: [.5, .17, .37],
  spin: [.62, .204, .34],
  double: [.66, .28, .48],
  keyhole: [.72, .23, .43],
  orbit: [.64, .22, .42],
  snatch: [.62, .132, .22],
  leash: [.72, .264, .44],
  rainbow: [.96, .32, .52],
  halo: [.84, .336, .56],
  roulette: [.88, .36, .6],
  pendulum: [.92, .33, .53],
  shoulders: [.86, .36, .6]
};
const finishesHelper166 = value => {
  const value2 = finishesResult62[value];
  const value3 = value2.swap ? value2.swapAt * .6 : (value2.evade[0] + value2.breakAt) * .5 + .04;
  return [value3, value2.swap ? value2.swapAt : value3 + .2];
};
const finishesObject9 = new Map();
function finishesHelper167(value) {
  let result = finishesObject9.get(value);
  if (!result) {
    const [value2, value3, value4] = finishesSettings46[value];
    const [value5, value6] = finishesHelper166(value);
    const dur = finishesResult62[value].dur;
    const apply = value7 => value7 <= value3 ? value7 * value5 / value3 : value7 <= value4 ? value5 + (value7 - value3) * (value6 - value5) / (value4 - value3) : Math.abs(value7 - value2) < 1e-6 ? dur : value6 + value7 - value4;
    const was = value7 => value7 <= value5 ? value7 * value3 / value5 : value7 <= value6 ? value3 + (value7 - value5) * (value4 - value3) / (value6 - value5) : value4 + (value7 - value6) * (value2 - value4) / (dur - value6);
    finishesObject9.set(value, result = Object.assign(apply, {
      was
    }));
  }
  return result;
}
const finishesHelper168 = (first, items) => {
  const callback = finishesHelper167(first);
  const value = finishesSettings46[first][0];
  const [, value2] = finishesHelper166(first);
  const value3 = finishesSettings46[first][2];
  return items.map(item => ({
    ...item,
    t: Math.abs(item.t - value) < 1e-6 ? value2 + item.t - value3 : callback(item.t)
  }));
};
const finishesSettings47 = {
  hip: [0, -11, -2],
  pel: [20, 0, 0],
  sp: [13, 0, 0],
  hd: [0, 0, 0],
  L: [46, 32, -24, 74],
  R: [30, 26, 0, 48],
  lw: [20, -10, 0],
  rw: [58, -12, 0],
  lf: [16, -14],
  rf: [16, -14],
  lc: [0, 2],
  rc: [0, 0]
};
const finishesSettings48 = {
  R: [60, 16, -44, 82],
  rw: [30, -10, 0],
  rf: [30, -4],
  rc: [0, 10]
};
const finishesHelper169 = (value, value2, value3, value4, value5, value6 = 0, value7 = 5) => createScriptedStep(value > 0 ? "L" : "R", value2, value3, value4 * value, value5, value6 * value, value7);
const finishesHelper170 = (value, value2, value3, value4, value5, value6 = 0, value7 = 5) => createScriptedStep(value > 0 ? "R" : "L", value2, value3, value4 * value, value5, value6 * value, value7);
function finishesHelper171(first, second) {
  const ratio = first * Math.PI / 180;
  const cosine = Math.cos(ratio);
  const sine = Math.sin(ratio);
  const apply = value => value ? [value[0] * cosine + value[2] * sine, value[1], -value[0] * sine + value[2] * cosine] : undefined;
  return {
    ...second,
    p: second.p ? apply(second.p) : null,
    n: apply(second.n),
    m: apply(second.m)
  };
}
function finishesHelper172(value, value2, value3, value4, value5, value6 = [.6, .8, -.1]) {
  const value7 = value === "L" ? 1 : -1;
  const apply = value8 => [value8[0] * value7, value8[1], value8[2]];
  const apply2 = value8 => value === "L" ? {
    m: value8
  } : {
    n: apply(value8)
  };
  return [ballKey(value2 + .058, value, apply(value3), apply2(value6)), ballKey(value2 + .108, value, apply(value4), apply2([.3, 1, -.2])), ballArcKey(value2 + .122, apply([value4[0] - .4, value4[1] - 4, value4[2] + 1.2])), ballBounceKey(value2 + .217, value5[0] * value7, value5[1]), ballKey(value2 + .34, value, apply([value5[0], 36, value5[1] - 1]), apply2([.2, 1, -.1]))];
}
function finishesHelper173(value, value2, items, value3, value4 = {}, value5 = .15) {
  const [value6, value7] = value.split(":");
  const value8 = finishesResult62[value6];
  const callback = finishesHelper167(value6);
  return {
    clip: styleHelper42(`${value6}${value2 < 0 ? "-" : ""}${value7 ? `:${value7}` : ""}`, value8.dur, [keyframe(0, finishesSettings47), ...items.map(item => ({
      ...item,
      t: callback(item.t)
    }))]),
    track: compileBallPath(finishesHelper168(value6, value3), value5),
    out: value8.chainAt,
    onTheRun: .6,
    ...value4,
    ...(value4.steps && {
      steps: value4.steps.map(item => ({
        ...item,
        t0: callback(item.t0),
        t1: callback(item.t1)
      }))
    }),
    ...(value4.beats && {
      beats: value4.beats.map(callback)
    }),
    ...(value4.face && typeof value4.face != "string" && {
      face: value4.face.map(([item, item2]) => [callback(item), item2])
    })
  };
}

export { finishesHelper163, finishesHelper164, finishesHelper165, finishesHelper166, finishesHelper167, finishesHelper168, finishesHelper169, finishesHelper170, finishesHelper171, finishesHelper172, finishesHelper173, finishesHelper53, finishesHelper54, finishesHelper55, finishesHelper56, finishesHelper62, finishesHelper84, finishesSettings48 }
