// Body motion, transfer, contact and reaction tracks. See issues 067.

import { heldBallKey } from '../poses.js'
import { keyframe, unchangedChannel } from '../../motion/decoder.js'

const gatherToSwing = (timing, fraction) => timing.A + (timing.S - timing.A) * fraction;
const gatherToWindup = (timing, fraction) => timing.A + (timing.K - timing.A) * fraction;
const gatherToApex = (timing, fraction) => timing.A + (timing.M - timing.A) * fraction;
const apexToSwing = (timing, fraction) => timing.M + (timing.S - timing.M) * fraction;
const rimTime = (timing, fraction) => timing.C + (timing.O - timing.C) * fraction;
const descentTime = (timing, fraction) => timing.O + (timing.F - timing.O) * fraction;
const hangAfterContact = (timing, fraction) => timing.C + .05 + (timing.O - timing.C - .04) * fraction;
const lateHangTime = (timing, fraction) => timing.C + .1 + (timing.O - timing.C - .08) * fraction;
const firstReleaseTime = timing => Math.max(timing.O, lateHangTime(timing, .5) + .1);
const delayedGatherTime = (timing, fraction) => Math.max(gatherToSwing(timing, fraction), timing.A + .1);
const bothArms = (arm, wrist, clavicle) => ({
  R: arm,
  L: arm,
  ...(wrist ? {
    rw: wrist,
    lw: wrist
  } : {}),
  ...(clavicle ? {
    rc: clavicle,
    lc: clavicle
  } : {})
});
const noKeyframes = () => [];
const heldBallTrack = (...handKeys) => value => [heldBallKey(0, "r2"), ...handKeys.map(([item, item2]) => heldBallKey(item, item2)), heldBallKey(value.D, handKeys[handKeys.length - 1][1])];
const contactKeys = (timing, windup, reach, impact, both = false) => [keyframe(timing.K, windup), keyframe(timing.T, both ? {
  R: reach,
  L: reach
} : {
  R: reach
}), keyframe(timing.C, impact, "hit")];
const exchangeLegs = pose => ({
  ...pose,
  ll: pose.rl,
  rl: pose.ll,
  la: pose.ra,
  ra: pose.la
});
const oppositeLegTrack = track => value => track(value).map(item => ({
  ...item,
  pose: exchangeLegs(item.pose)
}));
const lookForward = {
  hd: [0, 0, 0],
  look: 1
};
const finishStarts = [[[keyframe(0, {
  ...lookForward,
  R: [30, 26, -16, 92],
  rw: [34, -14, 0],
  rf: [16, -14],
  rc: [2, 2],
  L: [48, 8, -46, 92],
  lw: [20, -10, 0],
  lf: [14, -16],
  lc: [2, 6]
}), keyframe(.085, {
  R: [30, 32, -14, 84],
  L: [48, 6, -46, 86]
}), keyframe(.17, {
  R: [66, 24, -10, 88],
  L: [68, 12, -38, 86]
}), keyframe(.24, {
  R: [98, 20, -8, 92],
  rw: [74, -30, 0],
  rc: [5, 3],
  L: [84, 14, -32, 82],
  lw: [30, -16, 0],
  lc: [6, 4],
  hd: [-6, 0, 0]
})], [keyframe(0, {
  ...lookForward,
  R: [44, 20, -20, 104],
  rw: [34, -14, 0],
  rf: [16, -14],
  rc: [2, 6],
  L: [50, 22, -40, 98],
  lw: [20, -10, 0],
  lf: [14, -16],
  lc: [2, 4]
}), keyframe(.085, {
  R: [44, 18, -22, 102],
  L: [44, 24, -38, 100]
}), keyframe(.17, {
  R: [72, 19, -14, 98],
  L: [70, 18, -34, 92]
}), keyframe(.24, {
  R: [100, 20, -8, 90],
  rw: [74, -30, 0],
  rc: [5, 3],
  L: [86, 16, -32, 80],
  lw: [30, -16, 0],
  lc: [6, 4],
  hd: [-6, 0, 0]
})]], [[keyframe(0, {
  ...lookForward,
  R: [44, 20, -18, 88],
  rw: [34, -14, 0],
  rf: [16, -14],
  rc: [0, 6],
  L: [50, 14, -36, 82],
  lw: [20, -10, 0],
  lf: [14, -16],
  lc: [0, 6]
}), keyframe(.085, {
  R: [40, 18, -20, 66],
  L: [44, 14, -32, 64]
}), keyframe(.17, {
  R: [74, 16, -14, 72],
  L: [74, 14, -30, 70]
}), keyframe(.24, {
  R: [108, 14, -10, 78],
  rw: [76, -28, 0],
  rc: [7, 5],
  L: [100, 14, -28, 76],
  lw: [50, -16, 0],
  lc: [8, 4],
  hd: [-8, 0, 0]
})], [keyframe(0, {
  ...lookForward,
  R: [40, 24, -14, 106],
  rw: [34, -14, 0],
  rf: [16, -14],
  rc: [2, 2],
  L: [46, 22, -40, 100],
  lw: [20, -10, 0],
  lf: [14, -16],
  lc: [2, 4]
}), keyframe(.085, {
  R: [48, 26, -16, 98],
  L: [52, 22, -38, 94]
}), keyframe(.17, {
  R: [78, 19, -12, 90],
  L: [78, 17, -30, 86]
}), keyframe(.24, {
  R: [108, 14, -10, 80],
  rw: [76, -28, 0],
  rc: [7, 5],
  L: [100, 14, -28, 78],
  lw: [50, -16, 0],
  lc: [8, 4],
  hd: [-8, 0, 0]
})]], [[keyframe(0, {
  ...lookForward,
  R: [34, 28, -14, 100],
  rw: [34, -14, 0],
  rf: [16, -14],
  rc: [2, 2],
  L: [52, 6, -48, 94],
  lw: [20, -10, 0],
  lf: [14, -16],
  lc: [2, 6]
}), keyframe(.085, {
  R: [36, 42, -6, 94],
  L: [56, -4, -52, 82]
}), keyframe(.17, {
  R: [58, 42, -2, 90],
  L: [70, 4, -44, 78]
}), keyframe(.24, {
  R: [84, 40, 2, 86],
  rw: [70, -30, 0],
  rc: [6, 0],
  L: [90, 10, -36, 68],
  lw: [30, -16, 0],
  lc: [6, 4],
  hd: [-6, 0, 0]
})], [keyframe(0, {
  ...lookForward,
  R: [48, 22, -18, 108],
  rw: [34, -14, 0],
  rf: [16, -14],
  rc: [2, 6],
  L: [52, 20, -42, 100],
  lw: [20, -10, 0],
  lf: [14, -16],
  lc: [2, 4]
}), keyframe(.08, {
  R: [54, 30, -14, 104],
  L: [58, 10, -46, 92]
}), keyframe(.17, {
  R: [74, 36, -6, 94],
  L: [80, 10, -40, 78]
}), keyframe(.24, {
  R: [86, 38, 0, 84],
  rw: [70, -30, 0],
  rc: [6, 0],
  L: [92, 12, -36, 68],
  lw: [30, -16, 0],
  lc: [6, 4],
  hd: [-6, 0, 0]
})]]];
const highFinishStarts = [[keyframe(0, {
  ...lookForward,
  R: [50, 26, -16, 88],
  rw: [34, -10, 0],
  rf: [14, -14],
  rc: [0, 0],
  L: [52, 18, -32, 78],
  lw: [24, -10, 0],
  lf: [14, -16],
  lc: [2, 6]
}), keyframe(.09, {
  R: [38, 32, -13, 84],
  rc: [-1, -5],
  L: [46, 17, -36, 84]
}), keyframe(.17, {
  R: [46, 28, -12, 80],
  rw: [44, -16, 0],
  L: [54, 15, -36, 88]
}), keyframe(.24, {
  R: [64, 23, -10, 78],
  rw: [60, -24, 0],
  rc: [4, 3],
  L: [66, 12, -36, 84],
  lw: [36, -16, 0],
  lc: [4, 6],
  hd: [-8, 0, 0]
})], [keyframe(0, {
  ...lookForward,
  R: [52, 18, -20, 84],
  rw: [32, -10, 0],
  rf: [14, -14],
  rc: [-2, 6],
  L: [54, 16, -34, 80],
  lw: [22, -8, 0],
  lf: [14, -16],
  lc: [-2, 6]
}), keyframe(.09, {
  R: [38, 16, -20, 66],
  rc: [-3, 8],
  L: [40, 14, -32, 64],
  lc: [-3, 8]
}), keyframe(.17, {
  R: [50, 15, -17, 66],
  rw: [46, -18, 0],
  L: [50, 13, -30, 64]
}), keyframe(.24, {
  R: [70, 14, -14, 72],
  rw: [62, -24, 0],
  rc: [4, 6],
  L: [68, 13, -27, 70],
  lw: [46, -16, 0],
  lc: [4, 6],
  hd: [-8, 0, 0]
})], [keyframe(0, {
  ...lookForward,
  R: [46, 34, -10, 88],
  rw: [34, -10, 0],
  rf: [14, -14],
  rc: [0, 0],
  L: [54, 16, -34, 78],
  lw: [24, -10, 0],
  lf: [14, -16],
  lc: [2, 6]
}), keyframe(.09, {
  R: [32, 42, -5, 82],
  rc: [-1, -6],
  L: [50, 12, -38, 82]
}), keyframe(.17, {
  R: [42, 40, -3, 78],
  rw: [44, -18, 0],
  L: [58, 10, -40, 84]
}), keyframe(.24, {
  R: [62, 34, -2, 74],
  rw: [60, -24, 0],
  rc: [5, 0],
  L: [70, 9, -38, 78],
  lw: [36, -16, 0],
  lc: [5, 8],
  hd: [-8, 0, 0]
})]];
const leadRightKnee = timing => [keyframe(gatherToSwing(timing, .25), {
  rl: [102, 8, 4, 118],
  ra: [-6, 0]
}), keyframe(gatherToSwing(timing, .2), {
  ll: [-34, 6, 4, 22],
  la: [44, 0]
}), keyframe(gatherToSwing(timing, .8), {
  ll: [-40, 10, 4, 66]
}, "out"), keyframe(timing.S, {
  rl: [86, 12, 4, 100]
}), keyframe(timing.S + .05, {
  ll: [-26, 11, 4, 92]
}), keyframe(timing.C, {
  rl: [40, 10, 4, 64],
  ll: [42, 11, 4, 72],
  ra: [18, 0],
  la: [22, 0]
})];
const foldRightKnee = timing => [keyframe(gatherToSwing(timing, .25), {
  rl: [100, 7, 4, 78]
}), keyframe(gatherToSwing(timing, .22), {
  ll: [-42, 6, 4, 12],
  la: [46, 0],
  ra: [10, 0]
}), keyframe(gatherToSwing(timing, .8), {
  rl: [92, 8, 4, 6],
  ra: [34, 0]
}, "out"), keyframe(gatherToSwing(timing, .86), {
  ll: [-64, 9, 6, 18]
}, "out"), keyframe(timing.S, {
  rl: [84, 9, 4, 4],
  ll: [-68, 10, 6, 30]
}), keyframe(timing.C - .05, {
  rl: [54, 9, 4, 12]
}), keyframe(timing.C - .045, {
  ll: [-16, 11, 4, 76]
}), keyframe(timing.C, {
  rl: [18, 10, 4, 20],
  ra: [30, 0]
}), keyframe(timing.C + .035, {
  ll: [50, 12, 4, 98],
  la: [16, 0]
})];
const leadLeftKnee = timing => [keyframe(gatherToSwing(timing, .45), {
  ll: [92, 17, 8, 126],
  la: [16, 0]
}), keyframe(gatherToSwing(timing, .55), {
  rl: [86, 17, 8, 120],
  ra: [16, 0]
}), keyframe(gatherToSwing(timing, .95), {
  ll: [116, 22, 10, 140],
  rl: [110, 24, 10, 136]
}, "out"), keyframe(timing.C - .06, {
  ll: [84, 20, 8, 104]
}), keyframe(timing.C - .045, {
  rl: [84, 21, 8, 108]
}), keyframe(timing.C + .02, {
  ll: [12, 17, 6, 14],
  la: [44, 0]
}), keyframe(timing.C + .04, {
  rl: [20, 18, 6, 24],
  ra: [44, 0]
})];
const trailLeftLeg = timing => [keyframe(gatherToSwing(timing, .35), {
  ll: [-22, 9, 4, 46],
  la: [44, 0]
}), keyframe(gatherToSwing(timing, .45), {
  rl: [-4, 10, 4, 62],
  ra: [44, 0]
}), keyframe(gatherToSwing(timing, .9), {
  ll: [-42, 13, 6, 112],
  rl: [-34, 15, 6, 118]
}, "out"), keyframe(timing.S + .03, {
  ll: [-26, 13, 6, 110],
  rl: [-20, 14, 6, 112]
}), keyframe(timing.C + .01, {
  ll: [56, 12, 6, 58],
  la: [8, 0]
}), keyframe(timing.C + .03, {
  rl: [48, 14, 6, 66],
  ra: [8, 0]
})];
const cyclingLegs = timing => {
  const maxValue = Math.max(2, Math.round((timing.C - timing.A - .04) / .165));
  const ratio = (timing.C - timing.A - .02) / maxValue;
  const items = [];
  for (let index = 0; index < maxValue; index++) {
    const value = timing.A + .02 + ratio * index;
    const options2 = {
      rl: [96, 7, 4, 96],
      ra: [-4, 0]
    };
    const options3 = {
      ll: [-34, 7, 4, 40],
      la: [42, 0]
    };
    items.push(keyframe(value + .03, index % 2 ? exchangeLegs(options2) : options2), keyframe(value, index % 2 ? exchangeLegs(options3) : options3), keyframe(value + ratio * .5, index % 2 ? {
      rl: [unchangedChannel, unchangedChannel, unchangedChannel, 104]
    } : {
      ll: [unchangedChannel, unchangedChannel, unchangedChannel, 104]
    }));
  }
  const options4 = {
    rl: [58, 10, 4, 82],
    ll: [14, 10, 4, 30],
    ra: [10, 0],
    la: [30, 0]
  };
  return [...items, keyframe(timing.C, maxValue % 2 ? options4 : exchangeLegs(options4))];
};
const splitKick = timing => [keyframe(gatherToSwing(timing, .45), {
  ll: [58, 34, 24, 112],
  la: [10, 0]
}), keyframe(gatherToSwing(timing, .55), {
  rl: [54, 36, 24, 108],
  ra: [10, 0]
}), keyframe(timing.S, {
  ll: [72, 46, 32, 134],
  rl: [68, 48, 32, 130]
}, "out"), keyframe(timing.C, {
  ll: [92, 40, 22, 86],
  la: [-6, 0]
}, "hit"), keyframe(timing.C + .02, {
  rl: [86, 42, 22, 78],
  ra: [-6, 0]
}, "hit")];
const tuckBothLegs = timing => [keyframe(gatherToSwing(timing, .3), {
  rl: [62, 6, 4, 82]
}), keyframe(gatherToSwing(timing, .5), {
  ll: [-16, 5, 4, 8],
  la: [48, 0]
}), keyframe(timing.S, {
  rl: [6, 5, 4, 14],
  ra: [48, 0]
}), keyframe(timing.S + .03, {
  ll: [-10, 5, 4, 12]
}), keyframe(timing.C, {
  ll: [20, 7, 4, 22],
  rl: [26, 8, 4, 34],
  la: [36, 0],
  ra: [36, 0]
})];
const rightStride = timing => [keyframe(gatherToSwing(timing, .3), {
  rl: [92, 18, 14, 112]
}), keyframe(gatherToSwing(timing, .35), {
  ll: [-14, 5, 4, 6],
  la: [48, 0],
  ra: [40, 0]
}), keyframe(timing.S, {
  rl: [72, 42, 38, 126],
  ll: [-6, 4, 4, 4]
}, "out"), keyframe(timing.C, {
  rl: [44, 20, 12, 70],
  ll: [22, 9, 4, 30],
  ra: [26, 0],
  la: [34, 0]
})];
const leftStride = timing => [keyframe(gatherToSwing(timing, .4), {
  ll: [44, 26, 8, 54],
  rl: [66, 24, 8, 72],
  la: [30, 0],
  ra: [30, 0]
}), keyframe(gatherToSwing(timing, .95), {
  ll: [58, 52, 14, 8],
  rl: [62, 50, 14, 10],
  la: [40, 0],
  ra: [40, 0]
}, "out"), keyframe(timing.C - .03, {
  ll: [48, 40, 12, 14],
  rl: [50, 38, 12, 16]
}), keyframe(timing.C, {
  ll: [30, 24, 8, 40],
  rl: [36, 22, 8, 48]
})];
const leftArmKey = (time, angles, clavicle, curve) => keyframe(time, clavicle === undefined ? {
  ll: angles
} : {
  ll: angles,
  la: [clavicle, 0]
}, curve);
const rightArmKey = (time, angles, clavicle, curve) => keyframe(time, clavicle === undefined ? {
  rl: angles
} : {
  rl: angles,
  ra: [clavicle, 0]
}, curve);
const torsoKeys = (time, pelvis, spine, head, look, offset = .025) => [keyframe(time, {
  pel: pelvis
}), keyframe(time + offset, {
  sp: spine,
  ...(head ? {
    hd: head
  } : {}),
  ...(look === undefined ? {} : {
    look
  })
})];
const twistingContact = (timing, yaw = 0) => [keyframe(timing.T, {
  pel: [-4, yaw - 8, 2]
}), keyframe(timing.C, {
  pel: [14, yaw + 8, 0]
}), keyframe(timing.C + .05, {
  pel: [25, yaw + 14, 0]
}), keyframe(timing.T + .02, {
  sp: [-14, -20, -4],
  hd: [0, 0, 0],
  look: 1
}), keyframe(timing.C, {
  sp: [21, 12, 4]
}), keyframe(timing.C + .06, {
  sp: [40, 20, 5]
})];
const squareContact = (timing, yaw = 0) => [keyframe(timing.T, {
  pel: [-6, yaw, 0]
}), keyframe(timing.C, {
  pel: [16, yaw, 0]
}), keyframe(timing.C + .05, {
  pel: [28, yaw, 0]
}), keyframe(timing.T + .02, {
  sp: [-16, 0, 0],
  hd: [0, 0, 0],
  look: 1
}), keyframe(timing.C, {
  sp: [23, 0, 0]
}), keyframe(timing.C + .06, {
  sp: [44, 0, 0]
})];
const reverseContact = (timing, yaw) => [keyframe(timing.T, {
  pel: [6, yaw, 0]
}), keyframe(timing.C, {
  pel: [-12, yaw, 0]
}), keyframe(timing.C + .05, {
  pel: [-20, yaw, 0]
}), keyframe(timing.T + .02, {
  sp: [-38, 0, 0],
  hd: [-34, 0, 0]
}), keyframe(timing.C, {
  sp: [-20, 0, 0],
  hd: [-24, 0, 0]
}), keyframe(timing.C + .06, {
  sp: [-6, 0, 0]
})];
const highGripKeys = (timing, windup = [178, 46, 20, 104], reach = [172, 16, 6, 36]) => [keyframe(timing.K, {
  R: windup,
  rw: [70, -28, 0],
  rf: [10, -18],
  rc: [14, -10]
}), keyframe(timing.T, {
  R: reach
}), keyframe(timing.C, {
  R: [140, 6, 0, 10],
  rw: [60, 28, 0],
  rc: [8, 8]
}, "hit")];
const lowGripKeys = (timing, windup = [-122, 46, 10, 6]) => [keyframe(timing.K, {
  R: windup,
  rw: [44, 24, 0],
  rc: [13, -15]
}), keyframe(timing.C - .105, {
  R: [-168, 30, 10, 12],
  rw: [70, -10, 0],
  rc: [14, -6]
}), keyframe(timing.C, {
  R: [-222, 6, 0, 10],
  rw: [60, 28, 0],
  rf: [10, -18],
  rc: [10, 4]
}, "hit")];
const leftReachKeys = (timing, at, arm = [138, 16, -6, 4]) => [keyframe(at, {
  L: arm,
  lw: [50, -14, 0],
  lc: [12, 6],
  lf: [8, -22]
}, "out"), keyframe(timing.K, {
  L: [arm[0] + 5, arm[1], arm[2], arm[3]]
}), keyframe(timing.C - .045, {
  L: [62, 34, 0, 16]
}), keyframe(timing.C + .06, {
  L: [-40, 40, 0, 24],
  lc: [0, -12],
  lf: [74, 24],
  lw: [20, 10, 0]
})];
const lowerArms = (timing, firstArm = [66, 12, 4, 60], lastArm = [58, 13, 4, 70]) => [leftArmKey(timing.C + .02, firstArm, 4), rightArmKey(timing.C + .04, lastArm, 4)];
const guideHandTrack = timing => [keyframe(delayedGatherTime(timing, .3), {
  L: [78, 44, -16, 52],
  lw: [30, -10, 0],
  lc: [6, 2],
  lf: [18, -14]
}), keyframe(Math.max(gatherToSwing(timing, .95), timing.A + .2), {
  L: [22, 104, 6, 12],
  lw: [50, -16, 0],
  lc: [10, -4],
  lf: [8, -22]
}, "out"), keyframe(timing.C - .04, {
  L: [4, 92, 4, 26]
}), keyframe(timing.C + .03, {
  L: [-26, 52, 0, 70],
  lc: [0, -8],
  lf: [70, 22],
  lw: [20, 10, 0]
})];
const liftGuideHand = timing => [keyframe(gatherToSwing(timing, .4), {
  L: [142, 16, -8, 20],
  lw: [50, -14, 0],
  lc: [10, 6],
  lf: [10, -20]
}), keyframe(timing.S - .03, {
  L: [132, 12, -4, 6]
}), keyframe(timing.C - .05, {
  L: [62, 30, 0, 16]
}), keyframe(timing.C + .06, {
  L: [-34, 38, 0, 24],
  lc: [0, -10],
  lf: [74, 24],
  lw: [20, 10, 0]
})];
const sweepingGuideHand = timing => [keyframe(delayedGatherTime(timing, .4), {
  L: [54, 8, -42, 108],
  lw: [20, 0, 0],
  lc: [4, 6],
  lf: [76, 24]
}), keyframe(timing.S, {
  L: [66, 4, -48, 118]
}), keyframe(timing.C + .02, {
  L: [-36, 40, 0, 86],
  lc: [2, -12],
  lw: [10, 10, 0]
}, "hit")];
const trailGuideHand = timing => [keyframe(delayedGatherTime(timing, .35), {
  L: [-22, 44, 0, 30],
  lw: [10, -10, 0],
  lc: [2, -8],
  lf: [16, -16]
}), keyframe(timing.S, {
  L: [-58, 46, 0, 12],
  lc: [4, -14]
}, "out"), keyframe(timing.C - .03, {
  L: [-10, 66, 0, 22]
}), keyframe(timing.C + .05, {
  L: [58, 74, 0, 26],
  lc: [6, 6],
  lf: [10, -20]
})];
const bendGuideHand = timing => [keyframe(gatherToSwing(timing, .4), {
  L: [88, 22, -34, 74],
  lw: [40, -20, 0],
  lc: [6, 8],
  lf: [12, -18]
}), keyframe(timing.S, {
  L: [96, 30, -30, 58]
}), keyframe(timing.C - .02, {
  L: [70, 82, 0, 26]
}), keyframe(timing.C + .05, {
  L: [14, 98, 0, 20],
  lc: [2, -8]
})];
const highGuideHand = timing => [keyframe(delayedGatherTime(timing, .4), {
  L: [150, 26, -6, 34],
  lw: [60, -20, 0],
  lc: [12, 2],
  lf: [8, -20]
}), keyframe(timing.S, {
  L: [166, 34, 0, 20],
  lc: [16, 0]
}), keyframe(timing.C + .02, {
  L: [146, 34, 4, 30],
  lw: [60, 0, 0],
  lc: [12, 2]
})];
const reachGuideHand = timing => [keyframe(delayedGatherTime(timing, .4), {
  L: [158, 22, -4, 26],
  lw: [60, -20, 0],
  lc: [14, 2],
  lf: [6, -22]
}), keyframe(timing.S, {
  L: [150, 60, 6, 8],
  lc: [16, -4]
}), keyframe(timing.C, {
  L: [70, 112, 10, 8]
}), keyframe(timing.C + .08, {
  L: [6, 98, 6, 14],
  lc: [4, -10]
})];

export { apexToSwing, bendGuideHand, bothArms, contactKeys, cyclingLegs, descentTime, finishStarts, firstReleaseTime, foldRightKnee, gatherToApex, gatherToSwing, gatherToWindup, guideHandTrack, hangAfterContact, heldBallTrack, highFinishStarts, highGripKeys, highGuideHand, lateHangTime, leadLeftKnee, leadRightKnee, leftArmKey, leftReachKeys, leftStride, liftGuideHand, lowGripKeys, lowerArms, noKeyframes, oppositeLegTrack, reachGuideHand, reverseContact, rightArmKey, rightStride, rimTime, splitKick, squareContact, sweepingGuideHand, torsoKeys, trailGuideHand, trailLeftLeg, tuckBothLegs, twistingContact }
