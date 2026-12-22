// Body motion, transfer, contact and reaction tracks. See issues 067.

import { skyBlock } from '../../catalog/moves.js'
import { keyframe, lazyClip, leftArm, leftLeg, lookWeight, mirrorPose, motionSmoothstep, pelvisPitch, pelvisYaw, poseSize, rightArm, sampleKeyframes, shoulderSpread, spinePitch } from '../../motion/decoder.js'
import { recordedClip, retimeTake } from '../recorded.js'
import { bounceLoop } from '../dribbling/patterns.js'
import { buildHandReachWindow } from '../reach.js'
import { byFinishStyle } from '../dunks/style.js'
import { leadRightKnee, splitKick, trailLeftLeg } from '../dunks/keys.js'

const {
  liftoff: blockLiftoff,
  apex: blockApex,
  land: blockLanding,
  dur: blockDuration
} = skyBlock;
const blockContactAt = .42;
const blockRecoverySeconds = .8;
const blockClipDuration = blockDuration + blockRecoverySeconds;
const longBlockDuration = blockDuration + 1.1;
const skyBlocksBlockTiming = {
  L: blockLiftoff,
  A: blockLiftoff,
  M: .28,
  K: .3,
  S: .35,
  T: .385,
  C: blockContactAt,
  O: .74,
  F: blockLanding,
  D: blockClipDuration
};
const flyingBlock = {
  id: "g_fly",
  from: 1.29,
  up: 1.44,
  top: 1.74,
  down: 2.05,
  to: 2.98
};
const overBlock = {
  id: "g_over",
  from: .38,
  up: .53,
  top: .81,
  down: 1.13,
  to: 1.88
};
const leapBlock = {
  id: "g_leap",
  from: .35,
  up: .5,
  top: .75,
  down: 1.03,
  to: 1.78
};
const bigBlock = {
  id: "g_big",
  from: 3.46,
  up: 3.6,
  top: 3.84,
  down: 4.09,
  to: 5.18
};
const gateBlock = {
  id: "g_gate",
  from: 3.02,
  up: 3.172,
  top: 3.44,
  down: 3.715,
  to: 5
};
const blockFingers = {
  rf: [12, -20],
  lf: [12, -20]
};
const flyReach = () => [keyframe(0, {
  pel: [16, 0, 0],
  sp: [12, 0, 0],
  hd: [-4, 0, 0],
  R: [34, 28, 0, 62],
  L: [36, 26, -4, 52],
  rw: [10, -10, 0],
  lw: [10, -10, 0],
  ...blockFingers
}), keyframe(.12, {
  R: [74, 38, 5, 78],
  L: [78, 21, -8, 42],
  sp: [5, -7, 0]
}), keyframe(.23, {
  R: [126, 48, 14, 98],
  rw: [60, -40, 0],
  L: [122, 17, -7, 26],
  lw: [40, -20, 0],
  pel: [-5, -8, 2],
  sp: [-9, -18, -3],
  hd: [-10, 10, 0]
}), keyframe(.33, {
  R: [168, 52, 22, 112],
  rf: [6, -34],
  rc: [14, -10],
  L: [146, 8, -4, 4],
  lf: [8, -26],
  lc: [12, 4],
  pel: [-16, -18, 4],
  sp: [-26, -36, -8],
  hd: [-14, 22, 0]
}, "out"), keyframe(.375, {
  R: [178, 24, 10, 52],
  pel: [-6, -8, 2],
  sp: [-8, -14, -3]
}), keyframe(blockContactAt, {
  R: [156, 2, 2, 4],
  rw: [60, 10, 0],
  L: [66, 34, -10, 58],
  sp: [14, 10, 3],
  pel: [6, 4, 0],
  hd: [2, 0, 0]
}, "hit"), keyframe(.47, {
  R: [98, -16, -8, 6],
  rw: [40, 52, 0],
  L: [-8, 40, 0, 92],
  lf: [78, 24],
  sp: [34, 30, 7],
  pel: [20, 12, 0],
  hd: [-10, -10, 0]
}, "whip"), keyframe(.56, {
  R: [26, -30, -16, 14],
  rf: [18, -14],
  L: [-26, 34, 0, 96],
  sp: [40, 34, 6],
  pel: [20, 14, 0],
  hd: [-22, -14, 0]
}), keyframe(.74, {
  R: [4, -18, -14, 30],
  rw: [30, 10, 0],
  L: [-20, 42, 0, 78],
  sp: [28, 22, 4],
  pel: [10, 8, 0],
  hd: [-10, -8, 0]
}), keyframe(.92, {
  R: [14, 34, -6, 40],
  L: [14, 44, 0, 48],
  lf: [30, 0],
  sp: [12, 8, 0],
  pel: [6, 0, 0],
  hd: [0, 0, 0]
})];
const overReach = () => [keyframe(0, {
  pel: [14, -6, 0],
  sp: [12, -10, 0],
  R: [-10, 34, 0, 26],
  L: [44, 18, -20, 70],
  rw: [10, -10, 0],
  lw: [20, -6, 0],
  ...blockFingers
}), keyframe(.12, {
  R: [-28, 68, 4, 18],
  L: [84, 20, -20, 56],
  sp: [4, -26, -4],
  pel: [6, -14, 2]
}), keyframe(.22, {
  R: [14, 112, 18, 10],
  rw: [30, -30, 0],
  L: [128, 24, -8, 22],
  sp: [-10, -40, -10],
  pel: [-4, -24, 6],
  hd: [-10, 26, 0]
}), keyframe(.32, {
  R: [106, 118, 28, 8],
  rc: [16, -12],
  rf: [4, -34],
  L: [120, 40, 0, 10],
  sp: [-14, -34, -12],
  pel: [-6, -20, 6],
  hd: [-12, 24, 0]
}), keyframe(.38, {
  R: [164, 58, 14, 4],
  sp: [-2, -10, -4],
  pel: [2, -6, 2]
}), keyframe(blockContactAt, {
  R: [152, 4, 4, 2],
  rw: [60, 14, 0],
  L: [70, 72, 0, 30],
  sp: [14, 14, 6],
  pel: [8, 8, 0],
  hd: [2, 0, 0]
}, "hit"), keyframe(.48, {
  R: [92, -24, -10, 4],
  rw: [40, 44, 0],
  L: [0, 84, 0, 34],
  sp: [26, 38, 12],
  pel: [14, 30, -4],
  hd: [-6, -20, 0]
}, "whip"), keyframe(.58, {
  R: [30, -42, -18, 12],
  L: [-40, 66, 0, 40],
  sp: [28, 44, 12],
  pel: [12, 44, -6],
  hd: [-10, -34, 0]
}), keyframe(.76, {
  R: [12, -28, -16, 30],
  L: [-30, 56, 0, 40],
  sp: [18, 30, 6],
  pel: [6, 34, -3],
  hd: [-8, -26, 0]
}), keyframe(.93, {
  R: [16, 30, -8, 44],
  L: [16, 46, 0, 44],
  sp: [10, 8, 0],
  pel: [6, 6, 0],
  hd: [0, 0, 0]
})];
const leapReach = () => [keyframe(0, {
  pel: [20, 0, 0],
  sp: [18, 0, 0],
  R: [38, 32, 0, 60],
  L: [40, 32, 0, 58],
  rw: [10, -10, 0],
  lw: [10, -10, 0],
  ...blockFingers
}), keyframe(.12, {
  R: [86, 36, 5, 72],
  L: [86, 36, 5, 72],
  sp: [4, 0, 0]
}), keyframe(.22, {
  R: [138, 38, 13, 92],
  L: [135, 38, 13, 94],
  rw: [60, -36, 0],
  lw: [60, -36, 0],
  sp: [-14, -4, 0],
  pel: [-8, 0, 0],
  hd: [-14, 0, 0]
}), keyframe(.325, {
  R: [178, 40, 22, 122],
  L: [178, 40, 22, 118],
  rf: [4, -34],
  lf: [4, -34],
  rc: [16, -12],
  lc: [16, -12],
  sp: [-32, -6, 0],
  pel: [-20, 0, 0],
  hd: [-14, 0, 0]
}, "out"), keyframe(.375, {
  R: [180, 24, 10, 58],
  L: [180, 24, 10, 62],
  sp: [-12, 0, 0],
  pel: [-7, 0, 0]
}), keyframe(blockContactAt, {
  R: [154, 8, 0, 8],
  L: [152, 9, 0, 10],
  rw: [60, 14, 0],
  lw: [60, 14, 0],
  sp: [16, 2, 0],
  pel: [8, 0, 0],
  hd: [4, 0, 0]
}, "hit"), keyframe(.5, {
  R: [92, 2, -6, 8],
  L: [88, 4, -6, 10],
  rw: [50, 48, 0],
  lw: [50, 48, 0],
  sp: [42, 2, 0],
  pel: [26, 0, 0],
  hd: [-14, 0, 0]
}, "whip"), keyframe(.62, {
  R: [16, 14, -6, 12],
  L: [10, 16, -6, 14],
  sp: [48, 0, 0],
  pel: [26, 0, 0],
  hd: [-32, 0, 0]
}), keyframe(.78, {
  R: [-24, 34, 0, 30],
  L: [-28, 36, 0, 28],
  rf: [70, 20],
  lf: [70, 20],
  sp: [30, 0, 0],
  pel: [14, 0, 0],
  hd: [-20, 0, 0]
}), keyframe(.93, {
  R: [6, 46, 0, 40],
  L: [4, 48, 0, 40],
  rf: [30, 0],
  lf: [30, 0],
  sp: [14, 0, 0],
  pel: [8, 0, 0],
  hd: [0, 0, 0]
})];
const gateReach = () => [keyframe(0, {
  pel: [14, 4, 0],
  sp: [10, -4, 0],
  R: [16, 26, 0, 72],
  L: [-18, 28, 0, 40],
  rw: [10, -10, 0],
  lw: [10, -10, 0],
  ...blockFingers
}), keyframe(.12, {
  R: [70, 26, 0, 84],
  L: [40, 40, -8, 60],
  sp: [2, -10, 3]
}), keyframe(.25, {
  R: [150, 28, 6, 62],
  rw: [60, -56, 0],
  rf: [2, -36],
  rc: [14, 0],
  L: [56, 72, 0, 46],
  sp: [-8, -14, 8],
  pel: [-8, -8, 4],
  hd: [-14, 8, 0]
}), keyframe(.36, {
  R: [172, 12, 6, 24],
  rc: [20, 0],
  L: [30, 96, 0, 22],
  sp: [-10, -10, 12],
  pel: [-10, -6, 6],
  hd: [-10, 6, 0]
}), keyframe(blockContactAt, {
  R: [160, 2, 4, 2],
  rw: [60, 26, 0],
  sp: [2, 8, 10],
  pel: [-2, 4, 3],
  hd: [-2, 2, 0]
}, "hit"), keyframe(.5, {
  R: [142, -4, 2, 4],
  rw: [60, -40, 0],
  L: [-6, 88, 0, 26],
  sp: [8, 14, 6],
  pel: [2, 10, 2],
  hd: [0, -4, 0]
}), keyframe(.76, {
  R: [134, 6, 2, 8],
  rw: [60, -58, 0],
  L: [-20, 66, 0, 34],
  sp: [6, 12, 5],
  pel: [2, 8, 2],
  hd: [4, -8, 0]
}), keyframe(.93, {
  R: [104, 20, 0, 26],
  rw: [50, -40, 0],
  L: [6, 52, 0, 40],
  sp: [8, 6, 2],
  pel: [6, 2, 0]
})];
const lateBlockReach = () => [...flyReach().filter(item => item.t < .44), keyframe(.47, {
  R: [104, -26, -10, 14],
  rw: [40, 48, 0],
  L: [40, 26, -30, 100],
  lf: [70, 20],
  sp: [18, 34, 6],
  pel: [8, 6, 0],
  hd: [0, 14, 0]
}, "whip"), keyframe(.56, {
  R: [58, -30, -40, 96],
  rf: [70, 20],
  L: [50, 10, -46, 112],
  sp: [8, 20, 0],
  pel: [2, 0, 0],
  hd: [0, 24, 0]
}), keyframe(.76, {
  R: [50, -20, -40, 104],
  L: [44, 8, -44, 108],
  sp: [6, 6, 0],
  pel: [2, 0, 0],
  hd: [2, 26, 0]
}), keyframe(.92, {
  R: [20, 56, 0, 40],
  L: [18, 58, 0, 40],
  rf: [16, -14],
  lf: [16, -14],
  sp: [10, -10, 0],
  pel: [6, 0, 0],
  hd: [2, 6, 0]
})];
const leadBlockLegs = () => [keyframe(.54, {
  ll: [84, 14, 6, 52],
  rl: [76, 15, 6, 60],
  la: [4, 0],
  ra: [4, 0]
}), keyframe(.74, {
  ll: [54, 16, 8, 78],
  rl: [46, 17, 8, 82]
}), keyframe(.94, {
  ll: [18, 12, 8, 26],
  rl: [14, 12, 8, 24],
  la: [30, 0],
  ra: [30, 0]
})];
const tuckedBlockLegs = () => [keyframe(.56, {
  ll: [80, 10, 4, 74],
  rl: [-22, 8, 4, 62],
  la: [6, 0],
  ra: [40, 0]
}), keyframe(.76, {
  ll: [54, 11, 6, 66],
  rl: [4, 9, 6, 60]
}), keyframe(.94, {
  ll: [22, 12, 8, 24],
  rl: [6, 12, 8, 22],
  la: [26, 0],
  ra: [32, 0]
})];
const splitBlockLegs = () => [keyframe(.55, {
  ll: [104, 38, 20, 112],
  rl: [98, 40, 20, 106],
  la: [0, 0],
  ra: [0, 0]
}), keyframe(.76, {
  ll: [58, 30, 16, 82],
  rl: [52, 31, 16, 78]
}), keyframe(.94, {
  ll: [20, 20, 12, 26],
  rl: [16, 21, 12, 24],
  la: [28, 0],
  ra: [28, 0]
})];
const longBlockLegs = () => [keyframe(.52, {
  ll: [10, 5, 4, 26],
  rl: [32, 4, 4, 70],
  la: [46, 0],
  ra: [46, 0]
}), keyframe(.76, {
  ll: [4, 5, 4, 16],
  rl: [22, 5, 4, 48]
}), keyframe(.94, {
  ll: [14, 12, 8, 20],
  rl: [14, 13, 8, 24],
  la: [30, 0],
  ra: [30, 0]
})];
const dropBlockArms = value => [keyframe(1.12, {
  R: [-6, 40, 0, 50],
  L: [-8, 40, 0, 50],
  rf: [60, 16],
  lf: [60, 16],
  sp: [22, 0, 0],
  hd: [-12, 0, 0]
}), keyframe(1.3, {
  R: [-38, 40, 0, 34],
  L: [-36, 38, 0, 38],
  rf: [86, 26],
  lf: [86, 26],
  rc: [-2, -12],
  lc: [-2, -12],
  sp: [30, 4 * value, 0],
  hd: [-26, 0, 0]
}, "hit"), keyframe(1.52, {
  R: [-34, 44, 0, 46],
  L: [-32, 44, 0, 50],
  sp: [24, -8 * value, 0],
  hd: [-22, 10 * value, 0]
}), keyframe(1.7, {
  R: [-40, 40, 0, 36],
  L: [-38, 40, 0, 40],
  sp: [28, 6 * value, 0],
  hd: [-26, -8 * value, 0]
}), keyframe(2.05, {
  R: [-6, 28, 0, 40],
  L: [-6, 28, 0, 40],
  rf: [40, 10],
  lf: [40, 10],
  rc: [0, 0],
  lc: [0, 0],
  sp: [8, 0, 0],
  hd: [0, 0, 0]
})];
const recoilBlockArms = value => [keyframe(1.1, {
  R: [44, 20, -10, 92],
  rw: [70, -20, 0],
  rf: [10, -10],
  L: [2, 26, 0, 40]
}), keyframe(1.26, {
  R: [84, 26, -10, 104],
  rw: [84, -20, 14],
  sp: [6, 0, 0],
  hd: [2, 14 * value, 0]
}), keyframe(1.4, {
  R: [86, 4, -30, 102],
  rw: [84, -20, -16],
  hd: [2, -14 * value, 0]
}), keyframe(1.54, {
  R: [84, 30, -6, 100],
  rw: [84, -20, 16],
  hd: [2, 14 * value, 0]
}), keyframe(1.68, {
  R: [86, 4, -30, 102],
  rw: [84, -20, -16],
  hd: [2, -12 * value, 0]
}), keyframe(1.84, {
  R: [80, 26, -10, 96],
  rw: [80, -16, 12],
  hd: [0, 6 * value, 0]
}), keyframe(2.16, {
  R: [14, 18, 0, 40],
  rw: [20, 0, 0],
  rf: [30, 4],
  L: [6, 16, 0, 30],
  hd: [0, 0, 0]
})];
const spreadBlockArms = value => [keyframe(1.1, {
  R: [48, 40, -30, 96],
  rf: [84, 26],
  L: [-10, 34, 0, 40]
}), keyframe(1.2, {
  R: [46, 6, -52, 122],
  sp: [4, 6 * value, 0]
}, "hit"), keyframe(1.3, {
  R: [54, 44, -30, 100],
  sp: [0, -4 * value, 0]
}), keyframe(1.4, {
  R: [46, 6, -52, 122],
  sp: [6, 6 * value, 0],
  hd: [-6, 0, 0]
}, "hit"), keyframe(1.6, {
  R: [70, 84, 10, 24],
  L: [50, 80, 10, 30],
  rf: [10, -20],
  lf: [10, -20],
  rw: [-30, -10, 0],
  lw: [-30, -10, 0],
  sp: [-10, 0, 0],
  hd: [-12, 0, 0]
}), keyframe(1.84, {
  R: [62, 92, 10, 14],
  L: [44, 90, 10, 18],
  hd: [-12, 10 * value, 0]
}), keyframe(2.16, {
  R: [14, 22, 0, 34],
  L: [12, 22, 0, 32],
  rw: [20, 0, 0],
  lw: [20, 0, 0],
  rf: [28, 4],
  lf: [28, 4],
  sp: [2, 0, 0],
  hd: [0, 0, 0]
})];
const lowerBlockArms = value => [keyframe(1.14, {
  R: [6, 34, 0, 30],
  L: [4, 34, 0, 32],
  rf: [24, 0],
  lf: [24, 0],
  hd: [2, 0, 0]
}), keyframe(1.42, {
  R: [18, 46, 16, 26],
  L: [16, 48, 16, 24],
  rw: [-46, -10, 0],
  lw: [-46, -10, 0],
  rf: [10, -18],
  lf: [10, -18],
  rc: [8, 0],
  lc: [8, 0],
  sp: [-6, 6 * value, 0],
  hd: [-10, 16 * value, 4 * value]
}), keyframe(1.78, {
  R: [20, 50, 16, 22],
  L: [18, 50, 16, 24],
  sp: [-8, -6 * value, 0],
  hd: [-12, -16 * value, -4 * value]
}), keyframe(2.16, {
  R: [10, 20, 0, 30],
  L: [10, 20, 0, 30],
  rw: [20, 0, 0],
  lw: [20, 0, 0],
  rf: [28, 4],
  lf: [28, 4],
  rc: [0, 0],
  lc: [0, 0],
  sp: [2, 0, 0],
  hd: [0, 0, 0]
})];
const blockOverlay = new Float64Array(poseSize);
const mirroredBlockOverlay = new Float64Array(poseSize);
const blockJumpWeight = time => motionSmoothstep(blockLiftoff - .06, blockLiftoff + .18, time) * (1 - motionSmoothstep(blockLanding - .12, blockLanding + .04, time));
const blockRecoveryWeight = time => motionSmoothstep(1.06, 1.2, time) * (1 - motionSmoothstep(2, 2.2, time));
// Mirror the jump when its source side differs from the requested side, layer the authored arms, torso and legs in separate windows, and time the strike at 0.42 s with a default shout 0.05 s later.
function buildSkyBlockMove(variant, recipe, overrides) {
  const jumpMarkers = recipe.jump;
  const jumpTake = retimeTake(jumpMarkers.id, [[jumpMarkers.from, 0], [jumpMarkers.up, blockLiftoff], [jumpMarkers.top, blockApex], [jumpMarkers.down, blockLanding], [jumpMarkers.to, blockClipDuration]], !!jumpMarkers.mirror != !!recipe.left);
  const buildOverlayKeys = () => [...recipe.air(skyBlocksBlockTiming), ...recipe.legs(skyBlocksBlockTiming).filter(item => item.t < .46), ...recipe.then(skyBlocksBlockTiming), ...recipe.says];
  const overlayClip = bounceLoop(`sky:${variant} own`, longBlockDuration, buildOverlayKeys);
  const sampleOrientedOverlay = value => {
    sampleKeyframes(overlayClip, value, blockOverlay);
    for (const item of [leftArm, rightArm]) {
      blockOverlay[item + shoulderSpread] *= blockOverlay[item + shoulderSpread] < 0 ? 1 - .8 * (recipe.round ?? 0) : 1;
    }
    if (recipe.left) {
      mirrorPose(mirroredBlockOverlay, blockOverlay);
      return mirroredBlockOverlay;
    }
    return blockOverlay;
  };
  const blockClip = recordedClip(`block:sky ${variant}`, blockClipDuration, jumpTake, {
    flight: [blockLiftoff, blockLanding],
    shape: (first, second) => {
      const value = sampleOrientedOverlay(second);
      const value2 = blockJumpWeight(second);
      const value3 = blockRecoveryWeight(second);
      const maxValue = Math.max(motionSmoothstep(0, .08, second) * (1 - motionSmoothstep(blockLanding - .04, blockLanding + .14, second)), value3);
      const maxValue2 = Math.max(value2, .6 * value3);
      for (let index = pelvisPitch; index < poseSize; index++) {
        first[index] += (value[index] - first[index]) * (index >= leftArm && index < leftLeg ? maxValue : index >= spinePitch && index < leftArm ? maxValue2 : index < lookWeight ? value2 : 0);
      }
      first[pelvisPitch] += 7 * value3;
      if (recipe.spin) {
        first[pelvisYaw] += 360 * recipe.spin * motionSmoothstep(blockContactAt - .02, blockLanding - .02, second);
      }
    }
  });
  return {
    clip: Object.assign(blockClip, {
      dur: blockDuration
    }),
    take: jumpTake,
    strike: {
      at: blockContactAt,
      legs: [blockLiftoff, blockLanding]
    },
    planted: true,
    sets: 10,
    rise: 7,
    tail: blockRecoverySeconds,
    live: .3,
    vary: {
      pose: .35,
      time: 0
    },
    reach: buildHandReachWindow(recipe.left ? 0 : 1, blockContactAt - .075, blockContactAt + .055, "ball", 1, .04, .07),
    face: [[0, "grit"], [blockContactAt + .05, "shout"]],
    trail: buildSkyBlockFollowThrough(variant, sampleOrientedOverlay),
    ...overrides
  };
}
// Sample the oriented overlay at 30 Hz for 1.1 s starting at the end of the sky block, retaining its clip clock and masking hips and legs so the gesture can finish during locomotion.
function buildSkyBlockFollowThrough(variant, sampleOrientedOverlay) {
  return {
    clip: lazyClip(`block:sky ${variant} on`, longBlockDuration, {
      lag: 0,
      mask: {
        hips: 0,
        legs: 0,
        torso: .35,
        head: .5
      }
    }, () => {
      const value = Math.round((longBlockDuration - blockDuration) * 30) + 1;
      const times = new Float64Array(value);
      const val = new Float64Array(value * poseSize);
      const float64Array = new Float64Array(value * poseSize);
      const float64Array2 = new Float64Array(poseSize);
      const float64Array3 = new Float64Array(poseSize);
      const mean = new Float64Array(poseSize);
      const span = new Float64Array(poseSize);
      for (let index = 0; index < value; index++) {
        const value2 = times[index] = blockDuration + (longBlockDuration - blockDuration) * index / (value - 1);
        float64Array2.set(sampleOrientedOverlay(value2 - .004));
        float64Array3.set(sampleOrientedOverlay(Math.min(longBlockDuration, value2 + .004)));
        const value3 = sampleOrientedOverlay(value2);
        val.set(value3, index * poseSize);
        for (let index2 = 0; index2 < poseSize; index2++) {
          float64Array[index * poseSize + index2] = (float64Array3[index2] - float64Array2[index2]) / .008;
          mean[index2] += value3[index2] / value;
        }
      }
      return {
        times,
        val,
        inn: float64Array,
        out: float64Array,
        mean,
        span
      };
    }),
    tail: 0,
    trails: true,
    out: longBlockDuration - .36,
    vary: 0,
    live: .3,
    face: "shout"
  };
}
const rightBlockWeight = context => motionSmoothstep(.08, .35, context.ballX);
const skyBlockMoves = persona => {
  const value = persona.quirk("sky") > .5 ? 1 : -1;
  const round = persona.style.heavy;
  const legs = byFinishStyle(persona, {
    mass: splitKick,
    spring: leadRightKnee,
    quiet: leadRightKnee,
    show: leadRightKnee
  });
  const apply = value2 => [...buildHandReachWindow(1, value2, blockContactAt + .035, "ball", .95, .035, .07), ...buildHandReachWindow(0, value2 + .005, blockContactAt + .03, "ball", .85, .035, .07)];
  const face = [[0, "focus"], [blockContactAt + .05, "smug"]];
  return [buildSkyBlockMove("bow", {
    jump: flyingBlock,
    air: flyReach,
    legs: trailLeftLeg,
    then: leadBlockLegs,
    says: dropBlockArms(value),
    round
  }, {
    suits: value2 => 2 * (1 - .8 * rightBlockWeight(value2))
  }), buildSkyBlockMove("bow left", {
    jump: gateBlock,
    air: flyReach,
    legs: trailLeftLeg,
    then: leadBlockLegs,
    says: dropBlockArms(value),
    round,
    left: true
  }, {
    suits: value2 => .2 + 2 * rightBlockWeight(value2)
  }), buildSkyBlockMove("gate", {
    jump: overBlock,
    air: overReach,
    legs: leadRightKnee,
    then: tuckedBlockLegs,
    says: spreadBlockArms(value),
    round
  }, {
    suits: value2 => (2 - .8 * round) * (1 - .8 * rightBlockWeight(value2))
  }), buildSkyBlockMove("gate left", {
    jump: overBlock,
    air: overReach,
    legs: leadRightKnee,
    then: tuckedBlockLegs,
    says: lowerBlockArms(value),
    round,
    left: true
  }, {
    suits: value2 => (.2 + 2 * rightBlockWeight(value2)) * (1 - .4 * round)
  }), buildSkyBlockMove("axe", {
    jump: bigBlock,
    air: leapReach,
    legs: splitKick,
    then: splitBlockLegs,
    says: dropBlockArms(-value)
  }, {
    reach: apply(blockContactAt - .075),
    suits: () => .5 + 1.4 * round
  }), buildSkyBlockMove("wall", {
    jump: leapBlock,
    air: gateReach,
    legs,
    then: longBlockLegs,
    says: recoilBlockArms(value),
    round
  }, {
    suits: value2 => 1.6 * (1 - .6 * rightBlockWeight(value2)),
    face
  }), buildSkyBlockMove("top", {
    jump: gateBlock,
    air: lateBlockReach,
    legs: trailLeftLeg,
    then: longBlockLegs,
    says: lowerBlockArms(value),
    spin: 1,
    round
  }, {
    suits: value2 => 1.3 * (1 - round) * (1 - .6 * rightBlockWeight(value2)),
    face
  })];
};

export { skyBlockMoves }
