// Speed, gait, foot targets and movement styles. See issues 066.

import { leftArm, leftLeg, makePose, makePoseMask, mirroredKeys, rightArm } from '../motion/decoder.js'
import defenderStyles from '../data/animation/guard-poses/defenderStyles.json' with {type:'json'}

const offBallArms = [leftArm, rightArm];
const upperBodyChannels = leftLeg;
const pairedPoses = pose => [makePose(pose), makePose(mirroredKeys(pose))];
const armPosition = (pitch, spread, elbow, twist, wrist, fingers, clavicle = [0, 0]) => Float64Array.from([pitch, spread, twist, elbow, ...wrist, 0, ...fingers, ...clavicle]);
const armRelaxed = armPosition(12, 48, 38, 8, [-60, -12], [10, -26]);
const armForward = armPosition(14, 62, 28, 8, [-26, -26], [6, -28]);
const armOpen = armPosition(8, 108, 34, 4, [10, -36], [4, -30], [4, 4]);
const armLoose = armPosition(18, 38, 10, 2, [-70, -6], [6, -26]);
const armFolded = armPosition(28, 18, 100, -6, [0, -34], [12, -22]);
const armRaised = armPosition(68, 74, 42, 50, [-8, -34], [6, -28], [4, 0]);
const armUp = armPosition(86, 84, 20, 60, [0, -20], [4, -30], [5, 0]);
const armLoaded = armPosition(52, 42, 20, 20, [-30, -18], [6, -26]);
const armExtended = armPosition(46, 128, 26, 16, [4, -18], [4, -28], [9, 0]);
const armWide = armPosition(6, 166, 12, 0, [8, -16], [4, -28], [13, 0]);
const armReach = armPosition(125, 36, 24, -6, [20, -10], [14, -16]);
const armOverhead = armPosition(161, 38, 84, -78, [-20, 10], [30, 0]);
const armProtect = armPosition(80, 30, 84, -26, [14, -26], [26, -10]);
const armLow = armPosition(24, 20, 58, -8, [-10, -14], [18, -14]);
const armInside = armPosition(30, 60, 58, 2, [30, -16], [34, -22], [6, 6]);
const armSwipe = armPosition(6, 46, 92, -10, [-6, -34], [6, -26]);
const armHanging = armPosition(0, 58, 26, 10, [-26, -30], [10, -24]);
const armOut = armPosition(0, 80, 14, 16, [-10, -24], [6, -28]);
const armReady = armPosition(20, 26, 66, -4, [-10, -18], [14, -16]);
const armDown = armPosition(26, 54, 34, 14, [-62, -20], [6, -28]);
const armBehind = armPosition(-14, 34, 98, -18, [10, -12], [24, -6]);
const armFront = armPosition(48, 10, 22, 2, [20, 4], [28, 2]);
const armHighGuard = armPosition(100, 36, 92, 6, [-8, -40], [36, -10], [4, -4]);
const armBentGuard = armPosition(56, 52, 112, 26, [0, -22], [8, -26], [6, 0]);
const armWideGuard = armPosition(24, 116, 58, 8, [0, -26], [6, -28], [8, 0]);
const defensiveStances = {
  lock: {
    trunk: {
      hip: [1.5, -18.5, -5.5],
      pel: [36, 9, 3],
      sp: [11, -9, 1]
    },
    near: [armRelaxed, armForward, armOpen, armForward],
    far: [armRaised, armExtended, armLoaded, armExtended],
    man: [armHanging, armLoaded, armHanging],
    play: [armOut, armExtended, armReady, armRaised],
    hands: 1,
    hips: 1,
    pause: 1.9,
    every: 1.5
  },
  wall: {
    trunk: {
      hip: [.5, -14.5, -3.5],
      pel: [27, 5, 2],
      sp: [8, -4, 0]
    },
    near: [armUp, armOpen, armRaised, armWide],
    far: [armLoaded, armExtended, armUp, armLoaded],
    man: [armHanging, armUp, armLoaded],
    play: [armExtended, armLoaded, armOut, armFront],
    hands: .8,
    hips: .9,
    pause: 2,
    every: 2.4
  },
  pest: {
    trunk: {
      hip: [2.5, -21.5, -6],
      pel: [43, 12, 5],
      sp: [13, -12, 2]
    },
    near: [armLoose, armForward, armFolded, armRelaxed],
    far: [armLoaded, armReach, armRaised, armExtended, armFolded],
    man: [armHanging, armFolded, armHanging, armReach],
    play: [armOut, armLoaded, armReady, armSwipe, armExtended],
    hands: 1.5,
    hips: 1.6,
    pause: .95,
    every: .85
  },
  cool: {
    trunk: {
      hip: [-3, -10.5, -1.5],
      pel: [18, -9, 6],
      sp: [9, 10, -7]
    },
    near: [armForward, armRelaxed, armLow, armLow],
    far: [armLoaded, armProtect, armOverhead, armOverhead],
    man: [armProtect, armHanging, armFront],
    play: [armLow, armOut, armHighGuard, armFront],
    hands: .9,
    hips: 1.3,
    pause: 2,
    every: 2.2
  },
  thief: {
    trunk: {
      hip: [-2, -15.5, -3],
      pel: [29, -18, 2],
      sp: [12, 16, -3]
    },
    near: [armRelaxed, armLoose, armFolded, armRelaxed],
    far: [armLoaded, armReach, armProtect, armProtect],
    man: [armHanging, armProtect, armReach],
    play: [armRelaxed, armOut, armReady, armFolded],
    hands: .9,
    hips: .8,
    pause: 1.5,
    every: 1.15
  },
  bear: {
    trunk: {
      hip: [1, -14, -2],
      pel: [25, 5, 3],
      sp: [19, -5, 1]
    },
    near: [armInside, armForward, armInside, armRaised],
    far: [armInside, armLoaded, armUp, armLoaded],
    man: [armHanging, armInside, armLoaded],
    play: [armInside, armOut, armFront, armLoaded],
    hands: .9,
    hips: 1.5,
    pause: 1.8,
    every: 1.8
  },
  mast: {
    trunk: {
      hip: [1, -13.5, -3],
      pel: [24, 10, 2],
      sp: [9, -8, -2]
    },
    near: [armWide, armOpen, armWide, armUp],
    far: [armUp, armLoaded, armWide, armLoaded],
    man: [armHanging, armFront, armHanging],
    play: [armWide, armOut, armHighGuard, armExtended],
    hands: .8,
    hips: .8,
    pause: 1.9,
    every: 2.2
  },
  spring: {
    trunk: {
      hip: [1, -14, 0],
      pel: [26, 16, 1],
      sp: [15, -12, 0]
    },
    near: [armForward, armOpen, armSwipe, armSwipe],
    far: [armExtended, armReach, armSwipe, armRaised],
    man: [armHanging, armSwipe, armReach],
    play: [armSwipe, armOut, armReady, armExtended],
    hands: 1.3,
    hips: 1.4,
    pause: 1.2,
    every: 1.25
  }
};
const positionStyles = {
  GUARD: ["lock", "spring"],
  WING: ["lock", "thief"],
  BIG: ["wall", "bear"]
};
const closeGuardArms = [armLoose, armInside, armReady, armRelaxed];
const farGuardArms = [armReach, armLoaded, armFolded, armReady];
const reboundArms = [armBentGuard, armWideGuard, armReady, armLoaded];
const waitingArms = {
  bounce: [armReady, armDown, armBehind, armReady],
  heavy: [armFront, armReady, armFront, armDown],
  cool: [armFront, armHighGuard, armDown, armFront],
  stoic: [armFront, armFront, armReady],
  loose: [armFront, armDown, armReady, armFront],
  proud: [armHighGuard, armReady, armFront, armDown]
};
const guardBase = pairedPoses({
  hip: [1, -8.5, -2],
  pel: [21, 5, 1],
  sp: [12, -5, 0]
});
const guardSet = pairedPoses({
  hip: [2, -14, 2],
  pel: [30, 8, 4],
  sp: [13, -8, 2]
});
const guardInAir = pairedPoses({
  hip: [0, -10, -2],
  pel: [12, 4, 3],
  sp: [-1, -5, -4]
});
const guardHipLift = .2;
const sellFakePose = pairedPoses({
  hip: [0, 0, 2],
  pel: [3, 6, 2],
  sp: [-5, 8, 5],
  L: [168, 16, 0, 10],
  lw: [6, -16, 0],
  lf: [4, -30],
  lc: [14, 0],
  R: [112, 48, 10, 40],
  rw: [-6, -20, 0],
  rf: [6, -28]
});
const coverPose = pairedPoses({
  hip: [0, -9, -3],
  pel: [2, 6, 0],
  sp: [6, 6, 3],
  L: [146, 26, 0, 14],
  lw: [8, -18, 0],
  lf: [4, -30],
  lc: [10, 0],
  R: [34, 66, 24, 34],
  rw: [-10, -20, 0],
  rf: [6, -26]
});
const boxLow = pairedPoses({
  hip: [1, -15, -7],
  pel: [20, 0, 3],
  sp: [2, 0, -2],
  R: [8, 94, 62, 62],
  L: [18, 62, 50, 96],
  rw: [10, -12, 0],
  lw: [10, -12, 0],
  rf: [12, -18],
  lf: [12, -18],
  rc: [4, -8],
  lc: [0, -8]
});
const boxWide = pairedPoses({
  hip: [1, -17, -7],
  pel: [30, 0, 3],
  sp: [6, 6, -2],
  R: [26, 74, 30, 74],
  L: [-18, 56, 16, 32],
  rw: [-30, -30, 0],
  lw: [-30, -30, 0],
  rf: [6, -26],
  lf: [6, -26],
  rc: [2, -8],
  lc: [2, -8]
});
const boxTurn = pairedPoses({
  hip: [1.5, -12, -1],
  pel: [16, 14, 5],
  sp: [6, 6, 4],
  L: [66, 26, -40, 92],
  lw: [30, 0, 0],
  lf: [50, 10],
  lc: [2, 6],
  R: [116, 30, 10, 54],
  rw: [-10, -24, 0],
  rf: [8, -28]
});
const signalPoses = [pairedPoses({
  hip: [0, -3, 0],
  pel: [7, 0, -2],
  sp: [0, -6, -7],
  L: [160, 24, 4, 12],
  lw: [6, -16, 0],
  lf: [4, -28],
  lc: [14, 0],
  R: [24, 26, 0, 62],
  rf: [16, -14]
}), pairedPoses({
  hip: [0, -8, 0],
  pel: [16, 0, 0],
  sp: [9, 0, 0],
  L: [70, 4, -26, 58],
  lw: [0, -14, 0],
  lf: [4, -20],
  R: [70, 4, -26, 58],
  rw: [0, -14, 0],
  rf: [4, -20]
}), pairedPoses({
  hip: [3, -10, 0],
  pel: [14, 10, 6],
  sp: [6, 6, 6],
  L: [52, 86, 36, 12],
  lw: [-30, -36, 0],
  lf: [2, -32],
  lc: [4, 0],
  R: [40, 34, -20, 86],
  rw: [0, -10, 0],
  rf: [20, -10]
}), pairedPoses({
  hip: [0, -1, 0],
  pel: [2, 0, 0],
  sp: [-7, 0, 0],
  L: [128, 60, 20, 16],
  lw: [-10, -16, 0],
  lf: [4, -30],
  lc: [12, 0],
  R: [134, 54, 20, 20],
  rw: [-10, -16, 0],
  rf: [4, -30],
  rc: [12, 0]
}), pairedPoses({
  hip: [0, -3, 1],
  pel: [4, 8, 0],
  sp: [-4, 10, 4],
  L: [150, 34, 0, 6],
  lw: [30, 0, 0],
  lf: [0, 30],
  lc: [12, 0],
  R: [66, 20, -10, 84],
  rw: [-20, -20, 0],
  rf: [8, -26]
})];
const signalRaise = 0;
const signalWave = 1;
const signalPulse = 2;
const signalAlternate = 3;
const signalNone = 4;
const boxOutPoses = [boxLow, boxWide, boxTurn];
const alternateSignal = pairedPoses({
  hip: [-2, -4, 1],
  pel: [2, 0, 4],
  sp: [2, 0, -4],
  hd: [0, 0, 6],
  L: [34, 40, 26, 40],
  lw: [-70, -12, 0],
  lf: [8, -28],
  lc: [9, 0],
  R: [34, 40, 26, 40],
  rw: [-70, -12, 0],
  rf: [8, -28],
  rc: [9, 0]
});
const highSignal = pairedPoses({
  sp: [8, -8, 0],
  L: [92, 34, 10, 18],
  lw: [-40, -20, 0],
  lf: [4, -30],
  lc: [2, 6]
});
const shieldPose = pairedPoses({
  hip: [2.5, -13, -1],
  pel: [16, 10, 6],
  sp: [6, 2, 3],
  L: [36, 46, -14, 84],
  lw: [20, 0, 0],
  lf: [40, 6],
  lc: [4, 0],
  R: [84, 64, 40, 40],
  rw: [-24, -34, 0],
  rf: [2, -32],
  rc: [4, 2]
});
const receiveBase = makePose({
  hip: [0, -6, -1],
  pel: [10, 0, 0],
  sp: [6, 0, 0],
  L: [60, 20, -14, 60],
  R: [58, 20, -14, 62],
  rw: [-18, -30, 0],
  lw: [-18, -30, 0],
  rf: [6, -28],
  lf: [6, -28]
});
const guardMask = makePoseMask({
  hips: .6,
  legs: 0
});
const signalMask = makePoseMask({
  hips: 0,
  torso: .35,
  head: .3,
  legs: 0
});

export { alternateSignal, armHanging, armOut, boxOutPoses, closeGuardArms, coverPose, defenderStyles, defensiveStances, farGuardArms, guardBase, guardHipLift, guardInAir, guardMask, guardSet, highSignal, offBallArms, pairedPoses, positionStyles, reboundArms, receiveBase, sellFakePose, shieldPose, signalAlternate, signalMask, signalNone, signalPoses, signalPulse, signalRaise, signalWave, upperBodyChannels, waitingArms }
