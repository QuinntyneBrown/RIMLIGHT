// Body motion, transfer, contact and reaction tracks. See issues 067.

import { armChannels, blendPose, headPitch, hipY, hipZ, keyframe, keyframedClip, lazyClip, leftArm, leftLeg, lookWeight, mirrorPose, mirroredKeys, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, pelvisYaw, poseSize, rightArm, rightLeg, sampleKeyframes, shoulderSpread, signedAngle, spinePitch, spineRoll, spineYaw, unchangedChannel, wristPitch, wristRoll, wristYaw } from '../motion/decoder.js'
import { ballArcKey, ballKey, compileBallPath, createChannelClip, heldBallKey, offGlassKey } from './poses.js'
import { brokenAnkles, catchWindow, diveWindow, fumbleWindow, knockedDown, landingWindow, pickupWindow, skyBlock, standingBlock, stealWindow, stuffedWindow, stumbleWindow } from '../catalog/moves.js'
import { contactsHelper1, contactsHelper2, createScriptedStep } from './contacts.js'
import { styleHelper42, styleSettings9 } from './style.js'
import { gaitHelper17, gaitResult7 } from './gait.js'
import { measureAthlete } from '../match/state.js'
import { tuningAir } from '../match/attributes.js'
import { courtDimensions, gravityMetersPerSecondSquared } from '../catalog/rules.js'
import bodySettings34 from '../data/animation/body/bodySettings34.json' with {type:'json'}
import bodySettings36 from '../data/animation/body/bodySettings36.json' with {type:'json'}

class BodyController1 {
  x = 0;
  z = 1;
  back = 0;
  low = 0;
  past = 0;
  backV = 0;
  lowV = 0;
  pastV = 0;
  from = 0;
  on = false;
  yaw = 0;
  reset() {
    this.back = this.low = this.past = this.backV = this.lowV = this.pastV = 0;
    this.on = false;
  }
  step(value4, value5, value6, value7, yaw, value8, value9) {
    const from = Math.hypot(value6, value7);
    const on = value9 && from > 1.5 && value5.along < -9 && Math.abs(value5.across) < 10 && Math.abs(signedAngle(yaw - this.yaw)) < 7.5 * value4;
    this.yaw = yaw;
    if (on) {
      if (!this.on) {
        this.from = from;
      }
      this.x = value6 / from;
      this.z = value7 / from;
    }
    this.on = on;
    const value10 = on ? motionSmoothstep(3.8, 6.8, this.from) : 0;
    const value11 = value5.along > 4 || !value9;
    const ratio = 4 / motionLerp(.23, .3, value8) ** 2;
    const value12 = value11 ? 50 : 4 / motionLerp(.32, .46, value8) ** 2;
    for (let index16 = value4; index16 > 1e-5;) {
      const minValue = Math.min(index16, .016666666666666666);
      index16 -= minValue;
      this.backV = bodyHelper1(this.back, this.backV, value10, value10 > this.back ? ratio : value12, minValue);
      this.back += this.backV * minValue;
      this.lowV = bodyHelper1(this.low, this.lowV, value10, (value10 > this.low ? ratio : value12) * .8, minValue);
      this.low += this.lowV * minValue;
      const value13 = motionLerp(10.5, 7.2, value8);
      this.pastV += ((value11 ? 0 : motionLerp(130, 270, value8) * Math.max(0, -this.backV)) - value13 * value13 * this.past - .72 * value13 * this.pastV) * minValue;
      this.past += this.pastV * minValue;
    }
  }
}
const bodyHelper1 = (value, value2, value3, value4, value5) => {
  const value6 = value3 - value;
  const value7 = Math.abs(value6);
  const value8 = value4 * value5;
  return value2 + motionClamp(Math.sign(value6) * Math.min(Math.sqrt(2 * value4 * value7), .5 * value7 / value5) - value2, -value8, value8);
};
// Build a reach for hand 0 (left) or 1 (right) before mirroring, using nine smoothstep samples per ramp around a full-weight interval with default fades of 0.07 s in and 0.15 s out.
const buildHandReachWindow = (handIndex, startSeconds, endSeconds, target, peakWeight, fadeOutSeconds = .15, fadeInSeconds2 = .07) => {
  const buildRamp = (x, y, z, w) => Array.from({
    length: 9
  }, (first, second) => ({
    k: handIndex,
    at: target,
    from: x + (y - x) * second / 9,
    to: x + (y - x) * (second + 1) / 9,
    w: peakWeight * (z + (w - z) * motionSmoothstep(0, 1, (second + .5) / 9))
  }));
  return [...buildRamp(startSeconds, startSeconds + fadeInSeconds2, 0, 1), {
    k: handIndex,
    at: target,
    from: startSeconds + fadeInSeconds2,
    to: endSeconds - fadeOutSeconds,
    w: peakWeight
  }, ...buildRamp(endSeconds - fadeOutSeconds, endSeconds, 1, 0)];
};
const bodyHelper2 = (first, second) => first.A + (first.S - first.A) * second;
const bodyHelper3 = (first, second) => first.A + (first.K - first.A) * second;
const bodyHelper4 = (first, second) => first.A + (first.M - first.A) * second;
const bodyHelper5 = (first, second) => first.M + (first.S - first.M) * second;
const bodyHelper6 = (first, second) => first.C + (first.O - first.C) * second;
const bodyHelper7 = (first, second) => first.O + (first.F - first.O) * second;
const bodyHelper8 = (first, second) => first.C + .05 + (first.O - first.C - .04) * second;
const bodyHelper9 = (first, second) => first.C + .1 + (first.O - first.C - .08) * second;
const bodyHelper10 = value => Math.max(value.O, bodyHelper9(value, .5) + .1);
const bodyHelper11 = (first, second) => Math.max(bodyHelper2(first, second), first.A + .1);
const bodyHelper12 = (x, y, z) => ({
  R: x,
  L: x,
  ...(y ? {
    rw: y,
    lw: y
  } : {}),
  ...(z ? {
    rc: z,
    lc: z
  } : {})
});
const bodyHelper13 = () => [];
const bodyHelper14 = (...items) => value => [heldBallKey(0, "r2"), ...items.map(([item, item2]) => heldBallKey(item, item2)), heldBallKey(value.D, items[items.length - 1][1])];
const bodyHelper15 = (value, value2, value3, value4, value5 = false) => [keyframe(value.K, value2), keyframe(value.T, value5 ? {
  R: value3,
  L: value3
} : {
  R: value3
}), keyframe(value.C, value4, "hit")];
const bodyHelper16 = value => ({
  ...value,
  ll: value.rl,
  rl: value.ll,
  la: value.ra,
  ra: value.la
});
const bodyHelper17 = callback => value => callback(value).map(item => ({
  ...item,
  pose: bodyHelper16(item.pose)
}));
const bodySettings1 = {
  hd: [0, 0, 0],
  look: 1
};
const bodyTable1 = [[[keyframe(0, {
  ...bodySettings1,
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
  ...bodySettings1,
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
  ...bodySettings1,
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
  ...bodySettings1,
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
  ...bodySettings1,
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
  ...bodySettings1,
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
const bodyTable2 = [[keyframe(0, {
  ...bodySettings1,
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
  ...bodySettings1,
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
  ...bodySettings1,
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
const bodyHelper18 = value => [keyframe(bodyHelper2(value, .25), {
  rl: [102, 8, 4, 118],
  ra: [-6, 0]
}), keyframe(bodyHelper2(value, .2), {
  ll: [-34, 6, 4, 22],
  la: [44, 0]
}), keyframe(bodyHelper2(value, .8), {
  ll: [-40, 10, 4, 66]
}, "out"), keyframe(value.S, {
  rl: [86, 12, 4, 100]
}), keyframe(value.S + .05, {
  ll: [-26, 11, 4, 92]
}), keyframe(value.C, {
  rl: [40, 10, 4, 64],
  ll: [42, 11, 4, 72],
  ra: [18, 0],
  la: [22, 0]
})];
const bodyHelper19 = value => [keyframe(bodyHelper2(value, .25), {
  rl: [100, 7, 4, 78]
}), keyframe(bodyHelper2(value, .22), {
  ll: [-42, 6, 4, 12],
  la: [46, 0],
  ra: [10, 0]
}), keyframe(bodyHelper2(value, .8), {
  rl: [92, 8, 4, 6],
  ra: [34, 0]
}, "out"), keyframe(bodyHelper2(value, .86), {
  ll: [-64, 9, 6, 18]
}, "out"), keyframe(value.S, {
  rl: [84, 9, 4, 4],
  ll: [-68, 10, 6, 30]
}), keyframe(value.C - .05, {
  rl: [54, 9, 4, 12]
}), keyframe(value.C - .045, {
  ll: [-16, 11, 4, 76]
}), keyframe(value.C, {
  rl: [18, 10, 4, 20],
  ra: [30, 0]
}), keyframe(value.C + .035, {
  ll: [50, 12, 4, 98],
  la: [16, 0]
})];
const bodyHelper20 = value => [keyframe(bodyHelper2(value, .45), {
  ll: [92, 17, 8, 126],
  la: [16, 0]
}), keyframe(bodyHelper2(value, .55), {
  rl: [86, 17, 8, 120],
  ra: [16, 0]
}), keyframe(bodyHelper2(value, .95), {
  ll: [116, 22, 10, 140],
  rl: [110, 24, 10, 136]
}, "out"), keyframe(value.C - .06, {
  ll: [84, 20, 8, 104]
}), keyframe(value.C - .045, {
  rl: [84, 21, 8, 108]
}), keyframe(value.C + .02, {
  ll: [12, 17, 6, 14],
  la: [44, 0]
}), keyframe(value.C + .04, {
  rl: [20, 18, 6, 24],
  ra: [44, 0]
})];
const bodyHelper21 = value => [keyframe(bodyHelper2(value, .35), {
  ll: [-22, 9, 4, 46],
  la: [44, 0]
}), keyframe(bodyHelper2(value, .45), {
  rl: [-4, 10, 4, 62],
  ra: [44, 0]
}), keyframe(bodyHelper2(value, .9), {
  ll: [-42, 13, 6, 112],
  rl: [-34, 15, 6, 118]
}, "out"), keyframe(value.S + .03, {
  ll: [-26, 13, 6, 110],
  rl: [-20, 14, 6, 112]
}), keyframe(value.C + .01, {
  ll: [56, 12, 6, 58],
  la: [8, 0]
}), keyframe(value.C + .03, {
  rl: [48, 14, 6, 66],
  ra: [8, 0]
})];
const bodyHelper22 = value => {
  const maxValue = Math.max(2, Math.round((value.C - value.A - .04) / .165));
  const ratio = (value.C - value.A - .02) / maxValue;
  const items = [];
  for (let index = 0; index < maxValue; index++) {
    const value2 = value.A + .02 + ratio * index;
    const options2 = {
      rl: [96, 7, 4, 96],
      ra: [-4, 0]
    };
    const options3 = {
      ll: [-34, 7, 4, 40],
      la: [42, 0]
    };
    items.push(keyframe(value2 + .03, index % 2 ? bodyHelper16(options2) : options2), keyframe(value2, index % 2 ? bodyHelper16(options3) : options3), keyframe(value2 + ratio * .5, index % 2 ? {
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
  return [...items, keyframe(value.C, maxValue % 2 ? options4 : bodyHelper16(options4))];
};
const bodyHelper23 = value => [keyframe(bodyHelper2(value, .45), {
  ll: [58, 34, 24, 112],
  la: [10, 0]
}), keyframe(bodyHelper2(value, .55), {
  rl: [54, 36, 24, 108],
  ra: [10, 0]
}), keyframe(value.S, {
  ll: [72, 46, 32, 134],
  rl: [68, 48, 32, 130]
}, "out"), keyframe(value.C, {
  ll: [92, 40, 22, 86],
  la: [-6, 0]
}, "hit"), keyframe(value.C + .02, {
  rl: [86, 42, 22, 78],
  ra: [-6, 0]
}, "hit")];
const bodyHelper24 = value => [keyframe(bodyHelper2(value, .3), {
  rl: [62, 6, 4, 82]
}), keyframe(bodyHelper2(value, .5), {
  ll: [-16, 5, 4, 8],
  la: [48, 0]
}), keyframe(value.S, {
  rl: [6, 5, 4, 14],
  ra: [48, 0]
}), keyframe(value.S + .03, {
  ll: [-10, 5, 4, 12]
}), keyframe(value.C, {
  ll: [20, 7, 4, 22],
  rl: [26, 8, 4, 34],
  la: [36, 0],
  ra: [36, 0]
})];
const bodyHelper25 = value => [keyframe(bodyHelper2(value, .3), {
  rl: [92, 18, 14, 112]
}), keyframe(bodyHelper2(value, .35), {
  ll: [-14, 5, 4, 6],
  la: [48, 0],
  ra: [40, 0]
}), keyframe(value.S, {
  rl: [72, 42, 38, 126],
  ll: [-6, 4, 4, 4]
}, "out"), keyframe(value.C, {
  rl: [44, 20, 12, 70],
  ll: [22, 9, 4, 30],
  ra: [26, 0],
  la: [34, 0]
})];
const bodyHelper26 = value => [keyframe(bodyHelper2(value, .4), {
  ll: [44, 26, 8, 54],
  rl: [66, 24, 8, 72],
  la: [30, 0],
  ra: [30, 0]
}), keyframe(bodyHelper2(value, .95), {
  ll: [58, 52, 14, 8],
  rl: [62, 50, 14, 10],
  la: [40, 0],
  ra: [40, 0]
}, "out"), keyframe(value.C - .03, {
  ll: [48, 40, 12, 14],
  rl: [50, 38, 12, 16]
}), keyframe(value.C, {
  ll: [30, 24, 8, 40],
  rl: [36, 22, 8, 48]
})];
const bodyHelper27 = (x, ll, z, w) => keyframe(x, z === undefined ? {
  ll
} : {
  ll,
  la: [z, 0]
}, w);
const bodyHelper28 = (x, rl, z, w) => keyframe(x, z === undefined ? {
  rl
} : {
  rl,
  ra: [z, 0]
}, w);
const bodyHelper29 = (value, pel, sp, hd, look, value2 = .025) => [keyframe(value, {
  pel
}), keyframe(value + value2, {
  sp,
  ...(hd ? {
    hd
  } : {}),
  ...(look === undefined ? {} : {
    look
  })
})];
const bodyHelper30 = (first, second = 0) => [keyframe(first.T, {
  pel: [-4, second - 8, 2]
}), keyframe(first.C, {
  pel: [14, second + 8, 0]
}), keyframe(first.C + .05, {
  pel: [25, second + 14, 0]
}), keyframe(first.T + .02, {
  sp: [-14, -20, -4],
  hd: [0, 0, 0],
  look: 1
}), keyframe(first.C, {
  sp: [21, 12, 4]
}), keyframe(first.C + .06, {
  sp: [40, 20, 5]
})];
const bodyHelper31 = (first, second = 0) => [keyframe(first.T, {
  pel: [-6, second, 0]
}), keyframe(first.C, {
  pel: [16, second, 0]
}), keyframe(first.C + .05, {
  pel: [28, second, 0]
}), keyframe(first.T + .02, {
  sp: [-16, 0, 0],
  hd: [0, 0, 0],
  look: 1
}), keyframe(first.C, {
  sp: [23, 0, 0]
}), keyframe(first.C + .06, {
  sp: [44, 0, 0]
})];
const bodyHelper32 = (first, second) => [keyframe(first.T, {
  pel: [6, second, 0]
}), keyframe(first.C, {
  pel: [-12, second, 0]
}), keyframe(first.C + .05, {
  pel: [-20, second, 0]
}), keyframe(first.T + .02, {
  sp: [-38, 0, 0],
  hd: [-34, 0, 0]
}), keyframe(first.C, {
  sp: [-20, 0, 0],
  hd: [-24, 0, 0]
}), keyframe(first.C + .06, {
  sp: [-6, 0, 0]
})];
const bodyHelper33 = (x, y = [178, 46, 20, 104], z = [172, 16, 6, 36]) => [keyframe(x.K, {
  R: y,
  rw: [70, -28, 0],
  rf: [10, -18],
  rc: [14, -10]
}), keyframe(x.T, {
  R: z
}), keyframe(x.C, {
  R: [140, 6, 0, 10],
  rw: [60, 28, 0],
  rc: [8, 8]
}, "hit")];
const bodyHelper34 = (first, second = [-122, 46, 10, 6]) => [keyframe(first.K, {
  R: second,
  rw: [44, 24, 0],
  rc: [13, -15]
}), keyframe(first.C - .105, {
  R: [-168, 30, 10, 12],
  rw: [70, -10, 0],
  rc: [14, -6]
}), keyframe(first.C, {
  R: [-222, 6, 0, 10],
  rw: [60, 28, 0],
  rf: [10, -18],
  rc: [10, 4]
}, "hit")];
const bodyHelper35 = (x, y, z = [138, 16, -6, 4]) => [keyframe(y, {
  L: z,
  lw: [50, -14, 0],
  lc: [12, 6],
  lf: [8, -22]
}, "out"), keyframe(x.K, {
  L: [z[0] + 5, z[1], z[2], z[3]]
}), keyframe(x.C - .045, {
  L: [62, 34, 0, 16]
}), keyframe(x.C + .06, {
  L: [-40, 40, 0, 24],
  lc: [0, -12],
  lf: [74, 24],
  lw: [20, 10, 0]
})];
const bodyHelper36 = (x, y = [66, 12, 4, 60], z = [58, 13, 4, 70]) => [bodyHelper27(x.C + .02, y, 4), bodyHelper28(x.C + .04, z, 4)];
const bodyHelper37 = value => [keyframe(bodyHelper11(value, .3), {
  L: [78, 44, -16, 52],
  lw: [30, -10, 0],
  lc: [6, 2],
  lf: [18, -14]
}), keyframe(Math.max(bodyHelper2(value, .95), value.A + .2), {
  L: [22, 104, 6, 12],
  lw: [50, -16, 0],
  lc: [10, -4],
  lf: [8, -22]
}, "out"), keyframe(value.C - .04, {
  L: [4, 92, 4, 26]
}), keyframe(value.C + .03, {
  L: [-26, 52, 0, 70],
  lc: [0, -8],
  lf: [70, 22],
  lw: [20, 10, 0]
})];
const bodyHelper38 = value => [keyframe(bodyHelper2(value, .4), {
  L: [142, 16, -8, 20],
  lw: [50, -14, 0],
  lc: [10, 6],
  lf: [10, -20]
}), keyframe(value.S - .03, {
  L: [132, 12, -4, 6]
}), keyframe(value.C - .05, {
  L: [62, 30, 0, 16]
}), keyframe(value.C + .06, {
  L: [-34, 38, 0, 24],
  lc: [0, -10],
  lf: [74, 24],
  lw: [20, 10, 0]
})];
const bodyHelper39 = value => [keyframe(bodyHelper11(value, .4), {
  L: [54, 8, -42, 108],
  lw: [20, 0, 0],
  lc: [4, 6],
  lf: [76, 24]
}), keyframe(value.S, {
  L: [66, 4, -48, 118]
}), keyframe(value.C + .02, {
  L: [-36, 40, 0, 86],
  lc: [2, -12],
  lw: [10, 10, 0]
}, "hit")];
const bodyHelper40 = value => [keyframe(bodyHelper11(value, .35), {
  L: [-22, 44, 0, 30],
  lw: [10, -10, 0],
  lc: [2, -8],
  lf: [16, -16]
}), keyframe(value.S, {
  L: [-58, 46, 0, 12],
  lc: [4, -14]
}, "out"), keyframe(value.C - .03, {
  L: [-10, 66, 0, 22]
}), keyframe(value.C + .05, {
  L: [58, 74, 0, 26],
  lc: [6, 6],
  lf: [10, -20]
})];
const bodyHelper41 = value => [keyframe(bodyHelper2(value, .4), {
  L: [88, 22, -34, 74],
  lw: [40, -20, 0],
  lc: [6, 8],
  lf: [12, -18]
}), keyframe(value.S, {
  L: [96, 30, -30, 58]
}), keyframe(value.C - .02, {
  L: [70, 82, 0, 26]
}), keyframe(value.C + .05, {
  L: [14, 98, 0, 20],
  lc: [2, -8]
})];
const bodyHelper42 = value => [keyframe(bodyHelper11(value, .4), {
  L: [150, 26, -6, 34],
  lw: [60, -20, 0],
  lc: [12, 2],
  lf: [8, -20]
}), keyframe(value.S, {
  L: [166, 34, 0, 20],
  lc: [16, 0]
}), keyframe(value.C + .02, {
  L: [146, 34, 4, 30],
  lw: [60, 0, 0],
  lc: [12, 2]
})];
const bodyHelper43 = value => [keyframe(bodyHelper11(value, .4), {
  L: [158, 22, -4, 26],
  lw: [60, -20, 0],
  lc: [14, 2],
  lf: [6, -22]
}), keyframe(value.S, {
  L: [150, 60, 6, 8],
  lc: [16, -4]
}), keyframe(value.C, {
  L: [70, 112, 10, 8]
}), keyframe(value.C + .08, {
  L: [6, 98, 6, 14],
  lc: [4, -10]
})];
const bodySettings2 = {
  swing: 36,
  body: value => [keyframe(bodyHelper6(value, .3), {
    pel: [4, 12, 0],
    sp: [18, 14, 2]
  }), keyframe(bodyHelper6(value, .95), {
    pel: [-20, 18, -4],
    sp: [18, 2, -2],
    hd: [16, 0, 0]
  }), keyframe(bodyHelper6(value, .7), {
    look: .6
  }), keyframe(bodyHelper8(value, .25), {
    ll: [18, 10, 4, 84]
  }), keyframe(bodyHelper8(value, .38), {
    rl: [2, 9, 4, 72]
  }), keyframe(bodyHelper8(value, .92), {
    ll: [88, 12, 4, 14],
    la: [-6, 0]
  }), keyframe(bodyHelper8(value, 1), {
    rl: [66, 12, 4, 40],
    ra: [-6, 0]
  })],
  arm: value => [keyframe(bodyHelper9(value, .6), {
    L: [24, 78, 0, 30],
    lf: [16, -14],
    lw: [20, -10, 0],
    lc: [2, 0]
  }), keyframe(bodyHelper10(value), {
    L: [78, 62, 0, 30]
  })]
};
const bodySettings3 = {
  swing: 26,
  body: value => [keyframe(bodyHelper6(value, .25), {
    pel: [10, 18, 0],
    sp: [14, 16, 3]
  }), keyframe(bodyHelper6(value, .7), {
    pel: [2, -12, 0],
    sp: [2, -8, -2]
  }), keyframe(value.O, {
    pel: [-6, 6, 0],
    sp: [4, 2, 0]
  }), keyframe(bodyHelper8(value, .32), {
    rl: [80, 8, 4, 44],
    ra: [-4, 0]
  }), keyframe(bodyHelper8(value, .4), {
    ll: [-38, 8, 4, 46],
    la: [40, 0]
  }), keyframe(bodyHelper8(value, .88), {
    rl: [-30, 7, 4, 40],
    ra: [36, 0]
  }), keyframe(bodyHelper8(value, .96), {
    ll: [72, 9, 4, 48],
    la: [0, 0]
  })],
  arm: value => [keyframe(bodyHelper9(value, .4), {
    L: [-36, 74, 0, 22],
    lf: [16, -14],
    lw: [20, -10, 0]
  }), keyframe(bodyHelper10(value), {
    L: [58, 66, 0, 30]
  })]
};
const bodySettings4 = {
  swing: 22,
  pull: [[0, 1], [.45, .68], [1, 1]],
  body: value => [keyframe(bodyHelper6(value, .4), {
    pel: [-8, 4, 0],
    sp: [22, 0, 0],
    hd: [14, 0, 0],
    ll: [106, 34, 18, 122],
    la: [-8, 0]
  }), keyframe(bodyHelper6(value, .46), {
    rl: [98, 38, 18, 114],
    ra: [-8, 0]
  }), keyframe(bodyHelper6(value, .5), {
    look: .5
  }), keyframe(value.O, {
    pel: [6, 4, 0],
    sp: [2, 0, 0],
    hd: [6, 0, 0],
    ll: [22, 18, 10, 52],
    la: [20, 0]
  }), keyframe(value.O + .02, {
    rl: [36, 22, 10, 68],
    ra: [16, 0]
  })],
  arm: value => [keyframe(bodyHelper9(value, .4), {
    L: [40, 40, 0, 96],
    lf: [80, 26],
    lw: [10, 10, 0],
    lc: [6, -4]
  }), keyframe(bodyHelper10(value), {
    L: [28, 58, 0, 48],
    lf: [50, 10]
  })]
};
const bodySettings5 = {
  swing: 14,
  pull: [[0, 1], [.35, .74], [.62, .98], [.85, .82], [1, 1]],
  body: value => [keyframe(bodyHelper6(value, .3), {
    pel: [16, 6, 0],
    sp: [30, 6, 0],
    hd: [-14, 0, 0]
  }), keyframe(bodyHelper6(value, .62), {
    pel: [2, -4, 0],
    sp: [0, -4, 0],
    hd: [6, 0, 0]
  }), keyframe(bodyHelper6(value, .88), {
    pel: [12, 0, 0],
    sp: [20, 0, 0],
    hd: [-8, 0, 0]
  }), keyframe(value.O + .03, {
    pel: [4, 0, 0],
    sp: [4, 0, 0]
  }), keyframe(bodyHelper8(value, .3), {
    ll: [14, 24, 12, 112],
    la: [30, 0]
  }), keyframe(bodyHelper8(value, .4), {
    rl: [24, 26, 12, 118],
    ra: [30, 0]
  }), keyframe(bodyHelper8(value, .7), {
    ll: [-6, 20, 10, 76],
    rl: [4, 22, 10, 88]
  }), keyframe(bodyHelper8(value, 1), {
    ll: [18, 18, 10, 66],
    rl: [28, 20, 10, 78]
  })],
  arm: value => [keyframe(bodyHelper9(value, .35), {
    L: [10, 46, 0, 100],
    lf: [82, 26],
    lw: [10, 10, 0],
    lc: [6, -8]
  }), keyframe(bodyHelper10(value), {
    L: [30, 60, 0, 62]
  })]
};
const bodySettings6 = {
  swing: 14,
  hands: 1,
  body: value => [keyframe(bodyHelper6(value, .3), {
    pel: [6, 24, 2],
    sp: [8, 16, 3],
    look: .5
  }), keyframe(value.O, {
    pel: [-2, 72, 5],
    sp: [-2, 14, 6],
    hd: [12, 34, 6],
    look: 0
  }), keyframe(value.O + .06, {
    pel: [unchangedChannel, 78, unchangedChannel]
  }), keyframe(bodyHelper8(value, .4), {
    ll: [34, 2, 4, 58],
    la: [30, 0]
  }), keyframe(bodyHelper8(value, .5), {
    rl: [26, -2, 4, 66],
    ra: [36, 0]
  }), keyframe(bodyHelper8(value, 1), {
    ll: [4, -5, 4, 22],
    la: [44, 0]
  }), keyframe(bodyHelper8(value, 1.05), {
    rl: [16, -9, 4, 46],
    ra: [44, 0]
  })],
  arm: value => [keyframe(bodyHelper9(value, .55), {
    L: [-14, 40, 0, 28],
    lf: [26, 0],
    lw: [18, 6, 0],
    lc: [0, -4]
  }), keyframe(bodyHelper10(value), {
    L: [16, 34, 0, 20]
  })]
};
const bodySettings7 = {
  swing: 24,
  body: value => [keyframe(bodyHelper6(value, .35), {
    pel: [12, 14, 0],
    sp: [16, 10, 2]
  }), keyframe(value.O, {
    pel: [-6, 6, 0],
    sp: [-4, 0, 1],
    hd: [2, 6, 0]
  }), keyframe(bodyHelper8(value, .35), {
    ll: [40, 7, 4, 52],
    la: [30, 0]
  }), keyframe(bodyHelper8(value, .45), {
    rl: [30, 7, 4, 60],
    ra: [34, 0]
  }), keyframe(bodyHelper8(value, 1), {
    ll: [2, 5, 4, 10],
    rl: [-14, 5, 4, 26],
    la: [46, 0],
    ra: [46, 0]
  })],
  arm: value => [keyframe(bodyHelper9(value, .6), {
    L: [-10, 30, 0, 26],
    lf: [30, 4],
    lw: [18, 6, 0],
    lc: [0, -2]
  }), keyframe(bodyHelper10(value), {
    L: [22, 28, 0, 30]
  })]
};
const bodySettings8 = {
  swing: 16,
  hands: 1,
  body: value => [keyframe(bodyHelper6(value, .35), {
    pel: [2, 28, -6],
    sp: [0, 20, -4],
    look: .5
  }), keyframe(value.O, {
    pel: [-4, 44, -12],
    sp: [-12, 20, -10],
    hd: [-4, 34, -6],
    look: .1
  }), keyframe(bodyHelper8(value, .4), {
    ll: [36, 46, 10, 22],
    la: [30, 0]
  }), keyframe(bodyHelper8(value, .5), {
    rl: [0, 30, 8, 56],
    ra: [40, 0]
  }), keyframe(bodyHelper8(value, 1), {
    ll: [26, 54, 10, 6],
    rl: [-26, 28, 8, 74]
  })],
  arm: value => [keyframe(bodyHelper9(value, .4), {
    L: [6, 98, 0, 16],
    lf: [4, -24],
    lw: [-40, -14, 0],
    lc: [8, -6]
  }), keyframe(bodyHelper10(value), {
    L: [2, 122, 0, 4]
  })]
};
const bodySettings9 = {
  swing: 18,
  body: value => [keyframe(bodyHelper6(value, .4), {
    pel: [6, 36, 6],
    sp: [12, 18, 10],
    look: .3
  }), keyframe(value.O, {
    pel: [0, 48, 10],
    sp: [6, 12, 12],
    hd: [32, 28, 12],
    look: 0
  }), keyframe(bodyHelper8(value, .4), {
    ll: [78, -6, 4, 96],
    la: [20, 0]
  }), keyframe(bodyHelper8(value, .52), {
    rl: [66, 26, 4, 104],
    ra: [20, 0]
  }), keyframe(bodyHelper8(value, 1), {
    ll: [52, -4, 4, 78],
    rl: [34, 24, 4, 80]
  })],
  arm: value => [keyframe(bodyHelper9(value, .5), {
    L: [16, 46, 0, 60],
    lf: [40, 6],
    lw: [20, 0, 0],
    lc: [2, 0]
  }), keyframe(bodyHelper10(value), {
    L: [36, 40, -10, 66]
  })]
};
const bodySettings10 = {
  swing: 30,
  body: value => [keyframe(bodyHelper6(value, .3), {
    pel: [6, 14, 0],
    sp: [14, 10, 2]
  }), keyframe(bodyHelper6(value, .85), {
    pel: [-18, 22, -4],
    sp: [14, 4, -2]
  }), keyframe(value.O + .04, {
    pel: [-10, 12, -2],
    sp: [8, 2, 0]
  }), keyframe(bodyHelper8(value, .2), {
    ll: [30, 10, 4, 76]
  }), keyframe(bodyHelper8(value, .95), {
    ll: [98, 8, 4, 6],
    la: [-8, 0]
  }), keyframe(bodyHelper8(value, .5), {
    rl: [-14, 12, 4, 92],
    ra: [36, 0]
  }), keyframe(bodyHelper8(value, 1), {
    rl: [4, 12, 4, 80]
  })],
  arm: value => [keyframe(bodyHelper9(value, .5), {
    L: [-40, 60, 0, 20],
    lf: [16, -14],
    lw: [20, -10, 0],
    lc: [2, -8]
  }), keyframe(bodyHelper10(value), {
    L: [14, 82, 0, 22]
  })]
};
const bodySettings11 = {
  swing: 20,
  body: value => [keyframe(bodyHelper6(value, .3), {
    pel: [6, 16, 2],
    sp: [12, 8, 0]
  }), keyframe(bodyHelper6(value, .75), {
    pel: [0, -10, -2],
    sp: [6, -4, 0]
  }), keyframe(value.O + .03, {
    pel: [-2, 8, 0],
    sp: [4, 4, 0]
  }), keyframe(bodyHelper8(value, .3), {
    rl: [92, 8, 4, 100],
    ll: [-26, 8, 4, 44],
    ra: [-4, 0],
    la: [38, 0]
  }), keyframe(bodyHelper8(value, .55), {
    rl: [unchangedChannel, unchangedChannel, unchangedChannel, 50],
    ll: [unchangedChannel, unchangedChannel, unchangedChannel, 104]
  }), keyframe(bodyHelper8(value, .8), {
    rl: [-24, 8, 4, 40],
    ll: [88, 8, 4, 98],
    ra: [38, 0],
    la: [-4, 0]
  }), keyframe(bodyHelper8(value, 1.08), {
    rl: [20, 8, 4, 92],
    ll: [58, 9, 4, 58]
  })],
  arm: value => [keyframe(bodyHelper9(value, .3), {
    L: [-34, 24, 0, 74],
    lf: [44, 12],
    lw: [20, 0, 0],
    lc: [0, -6]
  }), keyframe(bodyHelper9(value, .8), {
    L: [46, 20, -14, 84],
    lc: [2, 4]
  })]
};
const bodySettings12 = {
  swing: 38,
  hands: 1,
  grip: [[.42, 1], [0, 1]],
  free: bodyHelper42,
  body: value => [keyframe(bodyHelper6(value, .35), {
    pel: [12, 4, 0],
    sp: [18, 4, 0]
  }), keyframe(value.O, {
    pel: [-18, 0, 0],
    sp: [16, 0, 0],
    hd: [10, 0, 0]
  }), keyframe(bodyHelper6(value, .7), {
    look: .6
  }), keyframe(bodyHelper8(value, .35), {
    ll: [6, 12, 6, 82],
    la: [36, 0]
  }), keyframe(bodyHelper8(value, .42), {
    rl: [2, 12, 6, 88],
    ra: [36, 0]
  }), keyframe(bodyHelper8(value, 1), {
    ll: [84, 12, 6, 36],
    la: [4, 0]
  }), keyframe(bodyHelper8(value, 1.05), {
    rl: [80, 13, 6, 44],
    ra: [4, 0]
  })],
  arm: value => [keyframe(bodyHelper6(value, .4), {
    L: [152, 16, 0, 22],
    lw: [60, -10, 0],
    lf: [20, -14],
    lc: [10, 2]
  }), keyframe(value.O, {
    L: [154, 10, 0, 12]
  })]
};
const bodySettings13 = {
  swing: 22,
  hands: 2,
  grip: [[0, .42], [0, 1]],
  body: value => [keyframe(bodyHelper6(value, .3), {
    pel: [10, 6, 0],
    sp: [18, 6, 2]
  }), keyframe(value.O, {
    pel: [-2, 62, -8],
    sp: [-6, 26, -8],
    hd: [-2, 30, -4]
  }), keyframe(bodyHelper6(value, .8), {
    look: .2
  }), keyframe(bodyHelper8(value, .35), {
    ll: [68, 20, 8, 90],
    la: [16, 0]
  }), keyframe(bodyHelper8(value, .42), {
    rl: [58, 18, 8, 98],
    ra: [20, 0]
  }), keyframe(bodyHelper8(value, 1), {
    ll: [38, 44, 10, 28],
    la: [30, 0]
  }), keyframe(bodyHelper8(value, 1.05), {
    rl: [-14, 22, 8, 62],
    ra: [40, 0]
  })],
  arm: value => [keyframe(bodyHelper6(value, .75), {
    L: [104, 78, 0, 34],
    lw: [10, -10, 0],
    lf: [10, -20],
    lc: [8, -4]
  }), keyframe(value.O + .03, {
    L: [34, 108, 0, 12],
    lc: [4, -8]
  })]
};
const bodySettings14 = {
  swing: 26,
  body: value => [keyframe(bodyHelper6(value, .3), {
    pel: [4, 4, 0],
    sp: [-2, 0, 0],
    hd: [-6, 0, 0]
  }), keyframe(bodyHelper6(value, .85), {
    pel: [16, 10, 3],
    sp: [-20, 4, 0],
    hd: [8, 0, 0],
    look: .3
  }), keyframe(value.O, {
    pel: [12, 12, 0],
    sp: [-12, 2, 0]
  }), keyframe(bodyHelper8(value, .35), {
    ll: [22, 22, 8, 58],
    la: [30, 0]
  }), keyframe(bodyHelper8(value, .45), {
    rl: [14, 20, 8, 70],
    ra: [36, 0]
  }), keyframe(bodyHelper8(value, .85), {
    ll: [-38, 14, 6, 84],
    la: [42, 0]
  }), keyframe(bodyHelper8(value, .95), {
    rl: [-28, 14, 6, 100],
    ra: [42, 0]
  })],
  arm: value => [keyframe(bodyHelper9(value, .5), {
    L: [30, 96, 0, 18],
    lf: [6, -22],
    lw: [10, -14, 0],
    lc: [6, -4]
  }), keyframe(bodyHelper10(value), {
    L: [10, 104, 0, 14]
  })]
};
const bodySettings15 = {
  swing: 20,
  hands: 2,
  grip: [[0, 1], [0, .4]],
  body: value => [keyframe(bodyHelper6(value, .35), {
    pel: [2, 10, 2],
    sp: [-4, 6, 2],
    hd: [-4, 10, 0]
  }), keyframe(value.O, {
    pel: [4, 74, 8],
    sp: [6, 22, 8],
    hd: [8, 26, 4],
    look: 0
  }), keyframe(bodyHelper8(value, .35), {
    ll: [36, 24, 8, 62],
    la: [26, 0]
  }), keyframe(bodyHelper8(value, .45), {
    rl: [28, 22, 8, 74],
    ra: [30, 0]
  }), keyframe(bodyHelper8(value, 1), {
    ll: [8, 10, 6, 28],
    la: [44, 0]
  }), keyframe(bodyHelper8(value, 1.05), {
    rl: [44, 30, 10, 58],
    ra: [30, 0]
  })],
  arm: value => [keyframe(bodyHelper6(value, .75), {
    R: [110, 72, 0, 30],
    rw: [10, -10, 0],
    rf: [10, -20],
    rc: [8, -4]
  }), keyframe(value.O + .03, {
    R: [44, 100, 0, 14],
    rc: [4, -8]
  })]
};
const bodySettings16 = {
  swing: 20,
  pull: [[0, 1], [.5, .86], [1, 1]],
  body: value => [keyframe(bodyHelper6(value, .4), {
    pel: [-16, 6, 0],
    sp: [10, 0, 0],
    hd: [6, 0, 0],
    look: .2
  }), keyframe(value.O, {
    pel: [-8, 10, 0],
    sp: [12, 2, 0],
    hd: [10, 0, 0]
  }), keyframe(bodyHelper8(value, .4), {
    ll: [82, 16, 8, 78],
    la: [10, 0]
  }), keyframe(bodyHelper8(value, .5), {
    rl: [90, 18, 8, 92],
    ra: [10, 0]
  }), keyframe(bodyHelper8(value, 1), {
    ll: [70, 18, 8, 58],
    rl: [58, 20, 8, 70]
  })],
  arm: value => [keyframe(bodyHelper9(value, .5), {
    L: [40, 60, 0, 40],
    lf: [16, -14],
    lw: [20, -10, 0],
    lc: [2, 0]
  }), keyframe(bodyHelper10(value), {
    L: [60, 56, 0, 34]
  })]
};
const bodyHelper44 = (x, y, z) => keyframe(x, z ? {
  ...y,
  L: y.R,
  lw: y.rw,
  lf: y.rf,
  lc: y.rc
} : y);
const bodyHelper45 = (first, second) => [bodyHelper44(bodyHelper7(first, .42), {
  R: [122, 74, 0, 24],
  rw: [50, 0, 0],
  rf: [24, -8],
  rc: [8, 0]
}, second === 2), bodyHelper44(bodyHelper7(first, .8), {
  R: [50, 100, 0, 16],
  rw: [40, -16, 0],
  rf: [10, -20],
  rc: [4, -2]
}, second === 2), bodyHelper44(first.D, {
  R: [26, 76, 0, 28],
  rw: [30, -10, 0],
  rc: [2, 0]
}, second === 2), keyframe(bodyHelper7(first, .5), {
  pel: [0, 4, 2],
  sp: [6, 2, 0],
  hd: [10, 0, 0],
  look: .5
}), ...(second === 1 ? [keyframe(bodyHelper7(first, .7), {
  L: [34, 92, 0, 22],
  lf: [10, -20],
  lw: [30, -14, 0]
}), keyframe(first.D, {
  L: [14, 70, 0, 32]
})] : [])];
const bodyHelper46 = (first, second) => [bodyHelper44(bodyHelper7(first, .42), {
  R: [112, 34, 0, 82],
  rw: [40, 14, 0],
  rf: [78, 24],
  rc: [6, -2]
}, second === 2), bodyHelper44(bodyHelper7(first, .84), {
  R: [22, 44, 0, 96],
  rw: [20, 10, 0],
  rf: [80, 26],
  rc: [2, -8]
}, second === 2), bodyHelper44(first.D, {
  R: [4, 44, 0, 74],
  rf: [76, 24],
  rc: [4, 2]
}, second === 2), keyframe(bodyHelper7(first, .5), {
  pel: [6, 2, 0],
  sp: [10, 0, 0],
  hd: [6, 0, 0],
  look: .7
}), ...(second === 1 ? [keyframe(bodyHelper7(first, .7), {
  L: [6, 44, 0, 84],
  lf: [78, 24],
  lw: [20, 10, 0]
}), keyframe(first.D, {
  L: [-6, 46, 0, 66]
})] : [])];
const bodyHelper47 = (first, second) => [keyframe(bodyHelper7(first, .4), {
  R: [158, 14, 4, 22],
  rw: [70, 20, 0],
  rf: [30, 0],
  rc: [12, 0]
}), keyframe(first.F, {
  R: [146, 26, 6, 26],
  rw: [70, 44, 0]
}), keyframe(first.D, {
  R: [132, 30, 6, 34]
}), keyframe(bodyHelper7(first, .55), {
  L: second === 2 ? [96, 60, 0, 40] : [40, 70, 0, 34],
  lf: [16, -14],
  lw: [30, -10, 0],
  lc: [2, 0]
}), keyframe(bodyHelper7(first, .95), {
  L: [8, 54, 0, 34]
}), keyframe(first.D, {
  L: [-6, 48, 0, 36]
}), keyframe(bodyHelper7(first, .5), {
  pel: [-2, 8, 2],
  sp: [-4, 8, 0],
  hd: [0, 6, 0],
  look: .4
})];
const bodyHelper48 = (first, second) => [keyframe(bodyHelper7(first, .46), {
  R: [92, 92, 20, 26],
  rw: [10, -14, 0],
  rf: [14, -18],
  rc: [6, -8]
}), keyframe(bodyHelper7(first, .92), {
  R: [-14, 78, 0, 30],
  rc: [0, -10]
}), keyframe(first.D, {
  R: [-28, 60, 0, 34]
}), keyframe(bodyHelper7(first, .52), {
  L: second === 2 ? [108, 40, -10, 50] : [66, 44, -14, 48],
  lf: [24, 0],
  lw: [30, 0, 0],
  lc: [2, 4]
}), keyframe(bodyHelper7(first, .95), {
  L: [54, 34, -20, 60]
}), keyframe(first.D, {
  L: [44, 34, -16, 66]
}), keyframe(bodyHelper7(first, .5), {
  pel: [2, -16, -3],
  sp: [4, -16, -2],
  hd: [2, -20, 0],
  look: .2
}), keyframe(first.F, {
  pel: [unchangedChannel, -24, unchangedChannel],
  sp: [unchangedChannel, -14, unchangedChannel]
}), keyframe(first.D, {
  pel: [unchangedChannel, -20, unchangedChannel],
  sp: [unchangedChannel, -10, unchangedChannel]
})];
const bodyHelper49 = (first, second) => [bodyHelper44(bodyHelper7(first, .48), {
  R: [118, 24, -6, 66],
  rw: [50, 6, 0],
  rf: [30, 4],
  rc: [4, 0]
}, second === 2), bodyHelper44(bodyHelper7(first, .92), {
  R: [36, 20, -10, 62],
  rw: [30, 0, 0],
  rf: [30, 4],
  rc: [0, 0]
}, second === 2), bodyHelper44(first.D, {
  R: [20, 22, -4, 50]
}, second === 2), keyframe(bodyHelper7(first, .5), {
  pel: [4, 4, 0],
  sp: [4, 0, 0],
  hd: [6, 0, 0],
  look: .8
}), ...(second === 1 ? [keyframe(bodyHelper7(first, .8), {
  L: [20, 26, -6, 48],
  lf: [30, 4],
  lw: [22, 0, 0]
})] : [])];
const bodyHelper50 = (x, y, z) => [keyframe(bodyHelper7(x, .55), y), keyframe(x.F - .05, z)];
const bodySettings17 = {
  legs: value => bodyHelper50(value, {
    ll: [58, 14, 8, 72],
    rl: [18, 28, 16, 60],
    la: [6, 0],
    ra: [14, 0]
  }, {
    ll: [46, 18, 14, 50],
    rl: [34, 26, 20, 42],
    la: [-6, 0],
    ra: [-2, 0]
  }),
  at: {
    hip: [1, -13, -2],
    pel: [24, unchangedChannel, 3],
    sp: [24, unchangedChannel, -4],
    hd: [-16, 0, 0],
    ll: [52, 20, 16, 74],
    rl: [28, 32, 24, 56],
    la: [-8, 0],
    ra: [-4, 0]
  },
  floor: {
    hip: [2, -25, -3],
    pel: [26, 8, 4],
    sp: [42, 8, -5],
    hd: [-14, 0, 0],
    ll: [84, 20, 16, 104],
    rl: [40, 32, 24, 96],
    la: [-14, 0],
    ra: [22, 0]
  },
  rise: 5.5,
  hands: value => [keyframe(bodyHelper7(value, .5), {
    R: [112, 46, 0, 34],
    rw: [50, -10, 0],
    rf: [20, -10],
    L: [40, 80, 0, 26],
    lf: [16, -18]
  }), keyframe(value.F, {
    R: [84, 14, 0, 16],
    rw: [44, -46, 0],
    rf: [6, -26],
    rc: [2, 12],
    L: [-30, 68, 0, 14],
    lw: [20, -10, 0],
    lc: [4, -8]
  }), keyframe(value.D, {
    R: [86, 8, 0, 4],
    rw: [40, -58, 0],
    rc: [-2, 16],
    L: [-50, 49, 0, 10]
  })],
  tail: value => [keyframe(value.D + .1, {
    hip: [2, -28, -4],
    pel: [25, 7, 4],
    sp: [47, 20, -6],
    hd: [-6, 0, 0],
    ll: [90, 20, 16, 112],
    rl: [44, 32, 24, 104],
    la: [-16, 0],
    ra: [26, 0],
    R: [86, 8, 0, 12],
    L: [-53, 47, 0, 8]
  }), keyframe(value.D + .2, {
    pel: [21, 7, 4],
    sp: [32, 16, -6],
    hd: [-64, 4, 0],
    R: [72, 8, 0, 6],
    look: 0
  }, "out"), keyframe(value.D + .48, {
    hip: [2, -27.5, -4],
    pel: [20, 6, 4],
    sp: [31, 15, -6],
    hd: [-65, 4, 0],
    ll: [88, 20, 16, 110],
    rl: [44, 32, 24, 102],
    la: [-16, 0],
    ra: [26, 0],
    R: [71, 8, 0, 6],
    L: [-49, 48, 0, 12]
  }), keyframe(value.D + .92, {
    hip: [1, -3, 0],
    pel: [8, 6, 2],
    sp: [6, 4, 0],
    hd: [-8, 0, 0],
    ll: [18, 12, 8, 24],
    rl: [6, 14, 12, 22],
    la: [-4, 0],
    ra: [4, 0],
    R: [16, 26, 0, 40],
    L: [-6, 40, 0, 36],
    rw: [20, 0, 0],
    lw: [20, 0, 0],
    rc: [0, 0]
  })]
};
const bodySettings18 = {
  on: "split",
  legs: value => bodyHelper50(value, {
    ll: [70, 10, 6, 84],
    rl: [6, 14, 6, 66],
    la: [4, 0],
    ra: [20, 0]
  }, {
    ll: [54, 12, 8, 56],
    rl: [32, 16, 10, 48],
    la: [-8, 0],
    ra: [0, 0]
  }),
  at: {
    hip: [0, -15, -2],
    pel: [20, unchangedChannel, 0],
    sp: [26, unchangedChannel, 0],
    hd: [-6, 0, 0],
    ll: [78, 14, 8, 96],
    rl: [2, 14, 8, 84],
    la: [-10, 0],
    ra: [30, 0]
  },
  floor: {
    hip: [0, -26, -3],
    pel: [26, 0, 0],
    sp: [42, 8, 0],
    hd: [6, 0, 0],
    ll: [88, 16, 8, 108],
    rl: [-4, 14, 8, 104],
    la: [-14, 0],
    ra: [20, 0]
  },
  rise: 5,
  hands: value => [keyframe(bodyHelper7(value, .5), {
    R: [128, 34, 0, 30],
    rw: [40, -10, 0],
    rf: [40, -4],
    L: [60, 74, 0, 24],
    lf: [16, -18]
  }), keyframe(value.F, {
    R: [88, 4, -10, 26],
    rw: [10, -10, 0],
    rf: [84, 0],
    rc: [2, 12],
    L: [-20, 58, 0, 14],
    lw: [20, -10, 0],
    lc: [6, -10]
  }), keyframe(value.D, {
    R: [80, -2, -12, 10],
    rw: [0, 0, 0],
    rf: [88, 0],
    rc: [-2, 16],
    L: [-38, 41, 0, 8],
    lf: [70, 0],
    lc: [6, -12]
  })],
  tail: value => [keyframe(value.D + .1, {
    hip: [0, -28, -3],
    pel: [24, 0, 0],
    sp: [47, 19, -1],
    hd: [12, 0, 0],
    ll: [92, 16, 8, 113],
    rl: [-6, 14, 8, 112],
    ra: [22, 0],
    R: [80, -2, -12, 16],
    L: [-41, 38, 0, 6]
  }), keyframe(value.D + .2, {
    pel: [21, 0, 0],
    sp: [31, 15, -1],
    hd: [-63, -4, 0],
    R: [65, -2, -12, 10],
    look: 0
  }, "out"), keyframe(value.D + .5, {
    hip: [0, -27.5, -3],
    pel: [20, 0, 0],
    sp: [30, 14, -1],
    hd: [-64, -4, 0],
    ll: [90, 16, 8, 112],
    rl: [-6, 14, 8, 110],
    ra: [22, 0],
    R: [64, -2, -12, 8],
    L: [-37, 41, 0, 10]
  }), keyframe(value.D + .92, {
    hip: [0, -3, 0],
    pel: [8, 4, 0],
    sp: [6, 2, 0],
    hd: [-8, 0, 0],
    ll: [18, 10, 6, 24],
    rl: [4, 10, 6, 20],
    la: [-4, 0],
    ra: [4, 0],
    R: [14, 24, 0, 42],
    L: [-4, 34, 0, 36],
    rw: [20, 0, 0],
    lw: [20, 0, 0],
    rf: [40, 0],
    lf: [30, 0]
  })]
};
const bodySettings19 = {
  on: "broad",
  shoots: true,
  legs: value => bodyHelper50(value, {
    ll: [52, 22, 12, 70],
    rl: [40, 24, 14, 62],
    la: [8, 0],
    ra: [12, 0]
  }, {
    ll: [36, 32, 20, 42],
    rl: [36, 32, 20, 42],
    la: [-6, 0],
    ra: [-6, 0]
  }),
  at: {
    hip: [0, -13, -2],
    pel: [18, unchangedChannel, 0],
    sp: [18, unchangedChannel, 0],
    hd: [-12, 0, 0],
    ll: [48, 34, 24, 66],
    rl: [48, 34, 24, 66],
    la: [-8, 0],
    ra: [-8, 0]
  },
  floor: {
    hip: [0, -24, -5],
    pel: [27, 0, 0],
    sp: [22, 0, 0],
    hd: [-6, 0, 0],
    ll: [74, 38, 28, 98],
    rl: [74, 38, 28, 98],
    la: [-12, 0],
    ra: [-12, 0]
  },
  rise: 5,
  hands: value => [keyframe(bodyHelper7(value, .5), {
    R: [70, 84, 10, 30],
    L: [70, 84, 10, 30],
    rf: [50, -6],
    lf: [50, -6]
  }), keyframe(value.F, {
    R: [14, 70, 10, 24],
    L: [14, 70, 10, 24],
    rf: [86, 0],
    lf: [86, 0],
    rw: [10, 0, 0],
    lw: [10, 0, 0],
    rc: [2, 0],
    lc: [2, 0]
  }), keyframe(value.D, {
    R: [26, 44, 0, 44],
    L: [26, 44, 0, 44],
    rc: [-3, 4],
    lc: [-3, 4]
  })],
  tail: value => [keyframe(value.D + .09, {
    hip: [0, -27, -5],
    pel: [27, 0, 0],
    sp: [27, 0, 0],
    hd: [6, 0, 0],
    ll: [80, 38, 28, 106],
    rl: [80, 38, 28, 106],
    R: [34, 40, 0, 56],
    L: [34, 40, 0, 56]
  }), keyframe(value.D + .24, {
    hip: [0, -24, -3],
    pel: [17, 0, 0],
    sp: [-5, 0, 0],
    hd: [-21, 0, 0],
    R: [-14, 58, 26, 46],
    L: [-14, 58, 26, 46],
    rc: [5, -9],
    lc: [5, -9],
    look: .5
  }, "hit"), keyframe(value.D + .56, {
    hip: [0, -23, -3],
    pel: [16, 0, 0],
    sp: [-7, 0, 0],
    hd: [-22, 7, 0],
    R: [-16, 62, 26, 42],
    L: [-16, 62, 26, 42]
  }), keyframe(value.D + .98, {
    hip: [0, -4, 0],
    pel: [6, 0, 0],
    sp: [2, 0, 0],
    hd: [-8, 0, 0],
    ll: [16, 14, 10, 22],
    rl: [16, 14, 10, 22],
    la: [0, 0],
    ra: [0, 0],
    R: [6, 30, 6, 40],
    L: [6, 30, 6, 40],
    rc: [0, 0],
    lc: [0, 0],
    rf: [50, 6],
    lf: [50, 6],
    look: 1
  })]
};
const bodySettings20 = {
  shoots: true,
  legs: value => bodyHelper50(value, {
    ll: [64, 16, 10, 84],
    rl: [56, 18, 12, 76],
    la: [10, 0],
    ra: [10, 0]
  }, {
    ll: [46, 22, 16, 52],
    rl: [42, 24, 18, 48],
    la: [-6, 0],
    ra: [-6, 0]
  }),
  at: {
    hip: [0, -15, -2],
    pel: [24, unchangedChannel, 0],
    sp: [28, unchangedChannel, 0],
    hd: [-16, 0, 0],
    ll: [60, 26, 20, 82],
    rl: [56, 28, 22, 78],
    la: [-10, 0],
    ra: [-10, 0]
  },
  floor: {
    hip: [0, -28, -4],
    pel: [30, 0, 0],
    sp: [44, 0, 0],
    hd: [-10, 0, 0],
    ll: [90, 28, 22, 116],
    rl: [88, 30, 24, 114],
    la: [-16, 0],
    ra: [-14, 0]
  },
  rise: 6.5,
  hands: value => [keyframe(bodyHelper7(value, .5), {
    R: [96, 40, 0, 40],
    L: [96, 40, 0, 40],
    rf: [16, -14],
    lf: [16, -14]
  }), keyframe(value.F, {
    R: [80, 12, -6, 22],
    L: [80, 12, -6, 22],
    rw: [44, -20, 0],
    lw: [44, -20, 0],
    rf: [6, -24],
    lf: [6, -24],
    rc: [0, 12],
    lc: [0, 12]
  }), keyframe(value.D, {
    R: [76, 6, -8, 8],
    L: [76, 6, -8, 8],
    rw: [46, -52, 0],
    lw: [46, -52, 0],
    rc: [-3, 16],
    lc: [-3, 16]
  })],
  tail: value => [keyframe(value.D + .09, {
    hip: [0, -31, -4],
    pel: [30, 0, 0],
    sp: [49, 0, 0],
    hd: [2, 0, 0],
    ll: [96, 28, 22, 122],
    rl: [94, 30, 24, 120],
    R: [74, 6, -8, 16],
    L: [74, 6, -8, 16]
  }), keyframe(value.D + .2, {
    pel: [27, 0, 0],
    sp: [36, 0, 0],
    hd: [-58, 5, 0],
    look: 0
  }, "out"), keyframe(value.D + .42, {
    hip: [0, -30, -4],
    pel: [27, 0, 0],
    sp: [37, 0, 0],
    hd: [-58, -6, 0],
    R: [72, 6, -8, 12],
    L: [72, 6, -8, 12]
  }), keyframe(value.D + .66, {
    hip: [0, -3, 2],
    pel: [0, 0, 0],
    sp: [-8, 0, 0],
    hd: [-13, 0, 0],
    ll: [8, 14, 10, 12],
    rl: [8, 14, 10, 12],
    la: [8, 0],
    ra: [8, 0],
    R: [-24, 54, 22, 26],
    L: [-24, 54, 22, 26],
    rw: [-30, 0, 0],
    lw: [-30, 0, 0],
    rf: [10, -18],
    lf: [10, -18],
    rc: [6, -8],
    lc: [6, -8],
    look: .6
  }, "out"), keyframe(value.D + 1, {
    hip: [0, -3, 0],
    pel: [6, 0, 0],
    sp: [3, 0, 0],
    hd: [-8, 0, 0],
    ll: [14, 12, 8, 20],
    rl: [14, 12, 8, 20],
    la: [0, 0],
    ra: [0, 0],
    R: [6, 28, 6, 38],
    L: [6, 28, 6, 38],
    rw: [20, 0, 0],
    lw: [20, 0, 0],
    rf: [36, 4],
    lf: [36, 4],
    rc: [0, 0],
    lc: [0, 0],
    look: 1
  })]
};
const bodySettings21 = {
  on: "broad",
  legs: value => bodyHelper50(value, {
    ll: [34, 30, 14, 34],
    rl: [58, 14, 10, 78],
    la: [8, 0],
    ra: [10, 0]
  }, {
    ll: [28, 40, 20, 16],
    rl: [48, 20, 14, 60],
    la: [0, 0],
    ra: [-8, 0]
  }),
  at: {
    hip: [-4, -15, -3],
    pel: [20, unchangedChannel, -5],
    sp: [22, unchangedChannel, -5],
    hd: [-10, 0, 0],
    ll: [30, 44, 24, 18],
    rl: [64, 22, 16, 90],
    la: [0, 0],
    ra: [-10, 0]
  },
  floor: {
    hip: [-9, -26, -4],
    pel: [26, 6, -8],
    sp: [32, 6, -8],
    hd: [-8, 0, 0],
    ll: [30, 52, 28, 10],
    rl: [90, 24, 18, 118],
    la: [0, 0],
    ra: [-14, 0]
  },
  rise: 5,
  hands: value => [keyframe(bodyHelper7(value, .5), {
    R: [104, 40, 0, 40],
    rf: [24, -8],
    L: [50, 84, 0, 30],
    lf: [16, -18]
  }), keyframe(value.F, {
    R: [72, 14, -10, 60],
    rw: [20, 0, 0],
    rf: [50, 0],
    rc: [0, 10],
    L: [6, 78, 0, 26],
    lc: [4, -6]
  }), keyframe(value.D, {
    R: [64, 12, -20, 84],
    rc: [-3, 12],
    L: [10, 74, 0, 40]
  })],
  tail: value => [keyframe(value.D + .09, {
    hip: [-10, -29, -4],
    pel: [26, 6, -8],
    sp: [36, 6, -8],
    hd: [4, 0, 0],
    ll: [30, 55, 28, 8],
    rl: [96, 24, 18, 124],
    R: [66, 12, -22, 92],
    L: [24, 66, 0, 70],
    lf: [66, 24]
  }), keyframe(value.D + .3, {
    hip: [-12, -27, -3],
    pel: [16, 8, -9],
    sp: [1, 12, -15],
    hd: [-20, 14, 9],
    L: [158, 40, 0, 8],
    R: [52, 14, -22, 84],
    lf: [66, 30],
    lw: [10, 0, 0],
    lc: [14, 0],
    look: .2
  }, "out"), keyframe(value.D + .62, {
    hip: [-12, -26, -3],
    pel: [15, 8, -9],
    sp: [-1, 13, -16],
    hd: [-21, 20, 9],
    L: [161, 36, 0, 6],
    R: [50, 14, -22, 82]
  }), keyframe(value.D + 1.02, {
    hip: [-2, -3, 0],
    pel: [6, 2, 0],
    sp: [4, 3, 0],
    hd: [-8, 2, 0],
    ll: [8, 16, 12, 14],
    rl: [16, 12, 8, 24],
    ra: [0, 0],
    R: [14, 24, 0, 42],
    L: [14, 34, 0, 40],
    rw: [20, 0, 0],
    lw: [20, 0, 0],
    rf: [36, 4],
    lf: [36, 6],
    rc: [0, 0],
    lc: [0, 0],
    look: 1
  })]
};
const bodyHelper51 = callback => value => callback(value).map(item => ({
  ...item,
  pose: mirroredKeys(item.pose)
}));
const bodyHelper52 = value => ({
  ...value,
  back: !value.back,
  shoots: !value.shoots,
  legs: bodyHelper51(value.legs),
  at: mirroredKeys(value.at),
  floor: mirroredKeys(value.floor),
  ...(value.hands ? {
    hands: bodyHelper51(value.hands)
  } : {}),
  ...(value.tail ? {
    tail: bodyHelper51(value.tail)
  } : {})
});
const bodyResult1 = bodyHelper52(bodySettings21);
const bodyResult2 = bodyHelper52(bodySettings17);
const bodyResult3 = bodyHelper52(bodySettings18);
const bodyHelper53 = value => value.def.pos === "BIG" && value.style.heavy > .6 ? "mass" : value.style.idle === "stoic" || value.style.idle === "cool" ? "quiet" : value.def.stats.dunk >= 60 && value.def.pos !== "BIG" ? "spring" : "show";
const bodyHelper54 = (first, second) => second[bodyHelper53(first)];
const bodySettings22 = {
  mass: [bodySettings19, bodySettings18, bodySettings17, bodySettings19, bodyResult3],
  spring: [bodySettings20, bodySettings17, bodySettings21, bodySettings20, bodyResult2],
  quiet: [bodySettings21, bodySettings18, bodyResult1, bodyResult3],
  show: [bodySettings21, bodySettings19, bodySettings17, bodySettings20, bodyResult1, bodyResult2]
};
const bodyHelper55 = (x, y, values) => values[Math.floor(x.quirk(y) * values.length) % values.length];
const bodyHelper56 = (x, y, values) => {
  let rounded = Math.floor(x.quirk(y) * values.length);
  return callback => {
    for (; callback && !callback(values[rounded % values.length]);) {
      rounded++;
    }
    return values[rounded++ % values.length];
  };
};
const bodySettings23 = {
  mass: [bodySettings5, bodySettings4, bodySettings12, bodySettings3, bodySettings13, bodySettings9],
  spring: [bodySettings2, bodySettings12, bodySettings10, bodySettings3, bodySettings13, bodySettings8, bodySettings11],
  quiet: [bodySettings6, bodySettings7, bodySettings3, bodySettings13, bodySettings9],
  show: [bodySettings8, bodySettings9, bodySettings10, bodySettings11, bodySettings13, bodySettings12, bodySettings2]
};
const bodySettings24 = {
  mass: [bodySettings5, bodySettings4, bodySettings12],
  spring: [bodySettings12, bodySettings11, bodySettings6],
  quiet: [bodySettings6, bodySettings7, bodySettings9],
  show: [bodySettings11, bodySettings6, bodySettings12]
};
const bodySettings25 = {
  mass: [bodySettings14, bodySettings15, bodySettings4],
  spring: [bodySettings15, bodySettings14, bodySettings16],
  quiet: [bodySettings15, bodySettings7, bodySettings14],
  show: [bodySettings16, bodySettings15, bodySettings14]
};
const bodySettings26 = {
  mass: [bodyHelper46, bodyHelper45, bodyHelper49],
  spring: [bodyHelper48, bodyHelper45, bodyHelper47, bodyHelper46],
  quiet: [bodyHelper49, bodyHelper48, bodyHelper45],
  show: [bodyHelper47, bodyHelper45, bodyHelper48]
};
const {
  liftoff: bodyValue1,
  apex: bodyValue2,
  land: bodyValue3,
  dur: bodyValue4
} = skyBlock;
const bodyLimit1 = .42;
const bodyLimit2 = .8;
const bodyValue5 = bodyValue4 + bodyLimit2;
const bodyValue6 = bodyValue4 + 1.1;
const bodySettings27 = {
  L: bodyValue1,
  A: bodyValue1,
  M: .28,
  K: .3,
  S: .35,
  T: .385,
  C: bodyLimit1,
  O: .74,
  F: bodyValue3,
  D: bodyValue5
};
const bodySettings28 = {
  id: "g_fly",
  from: 1.29,
  up: 1.44,
  top: 1.74,
  down: 2.05,
  to: 2.98
};
const bodySettings29 = {
  id: "g_over",
  from: .38,
  up: .53,
  top: .81,
  down: 1.13,
  to: 1.88
};
const bodySettings30 = {
  id: "g_leap",
  from: .35,
  up: .5,
  top: .75,
  down: 1.03,
  to: 1.78
};
const bodySettings31 = {
  id: "g_big",
  from: 3.46,
  up: 3.6,
  top: 3.84,
  down: 4.09,
  to: 5.18
};
const bodySettings32 = {
  id: "g_gate",
  from: 3.02,
  up: 3.172,
  top: 3.44,
  down: 3.715,
  to: 5
};
const bodySettings33 = {
  rf: [12, -20],
  lf: [12, -20]
};
const bodyHelper57 = () => [keyframe(0, {
  pel: [16, 0, 0],
  sp: [12, 0, 0],
  hd: [-4, 0, 0],
  R: [34, 28, 0, 62],
  L: [36, 26, -4, 52],
  rw: [10, -10, 0],
  lw: [10, -10, 0],
  ...bodySettings33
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
}), keyframe(bodyLimit1, {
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
const bodyHelper58 = () => [keyframe(0, {
  pel: [14, -6, 0],
  sp: [12, -10, 0],
  R: [-10, 34, 0, 26],
  L: [44, 18, -20, 70],
  rw: [10, -10, 0],
  lw: [20, -6, 0],
  ...bodySettings33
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
}), keyframe(bodyLimit1, {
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
const bodyHelper59 = () => [keyframe(0, {
  pel: [20, 0, 0],
  sp: [18, 0, 0],
  R: [38, 32, 0, 60],
  L: [40, 32, 0, 58],
  rw: [10, -10, 0],
  lw: [10, -10, 0],
  ...bodySettings33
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
}), keyframe(bodyLimit1, {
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
const bodyHelper60 = () => [keyframe(0, {
  pel: [14, 4, 0],
  sp: [10, -4, 0],
  R: [16, 26, 0, 72],
  L: [-18, 28, 0, 40],
  rw: [10, -10, 0],
  lw: [10, -10, 0],
  ...bodySettings33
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
}), keyframe(bodyLimit1, {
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
const bodyHelper61 = () => [...bodyHelper57().filter(item => item.t < .44), keyframe(.47, {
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
const bodyHelper62 = () => [keyframe(.54, {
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
const bodyHelper63 = () => [keyframe(.56, {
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
const bodyHelper64 = () => [keyframe(.55, {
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
const bodyHelper65 = () => [keyframe(.52, {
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
const bodyHelper66 = value => [keyframe(1.12, {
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
const bodyHelper67 = value => [keyframe(1.1, {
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
const bodyHelper68 = value => [keyframe(1.1, {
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
const bodyHelper69 = value => [keyframe(1.14, {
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
const bodyObject1 = new Float64Array(poseSize);
const bodyObject2 = new Float64Array(poseSize);
const bodyHelper70 = value => motionSmoothstep(bodyValue1 - .06, bodyValue1 + .18, value) * (1 - motionSmoothstep(bodyValue3 - .12, bodyValue3 + .04, value));
const bodyHelper71 = value => motionSmoothstep(1.06, 1.2, value) * (1 - motionSmoothstep(2, 2.2, value));
// Mirror the jump when its source side differs from the requested side, layer the authored arms, torso and legs in separate windows, and time the strike at 0.42 s with a default shout 0.05 s later.
function buildSkyBlockMove(variant, recipe, overrides) {
  const jumpMarkers = recipe.jump;
  const jumpTake = contactsHelper1(jumpMarkers.id, [[jumpMarkers.from, 0], [jumpMarkers.up, bodyValue1], [jumpMarkers.top, bodyValue2], [jumpMarkers.down, bodyValue3], [jumpMarkers.to, bodyValue5]], !!jumpMarkers.mirror != !!recipe.left);
  const buildOverlayKeys = () => [...recipe.air(bodySettings27), ...recipe.legs(bodySettings27).filter(item => item.t < .46), ...recipe.then(bodySettings27), ...recipe.says];
  const overlayClip = styleHelper42(`sky:${variant} own`, bodyValue6, buildOverlayKeys);
  const sampleOrientedOverlay = value => {
    sampleKeyframes(overlayClip, value, bodyObject1);
    for (const item of [leftArm, rightArm]) {
      bodyObject1[item + shoulderSpread] *= bodyObject1[item + shoulderSpread] < 0 ? 1 - .8 * (recipe.round ?? 0) : 1;
    }
    if (recipe.left) {
      mirrorPose(bodyObject2, bodyObject1);
      return bodyObject2;
    }
    return bodyObject1;
  };
  const blockClip = contactsHelper2(`block:sky ${variant}`, bodyValue5, jumpTake, {
    flight: [bodyValue1, bodyValue3],
    shape: (first, second) => {
      const value = sampleOrientedOverlay(second);
      const value2 = bodyHelper70(second);
      const value3 = bodyHelper71(second);
      const maxValue = Math.max(motionSmoothstep(0, .08, second) * (1 - motionSmoothstep(bodyValue3 - .04, bodyValue3 + .14, second)), value3);
      const maxValue2 = Math.max(value2, .6 * value3);
      for (let index = pelvisPitch; index < poseSize; index++) {
        first[index] += (value[index] - first[index]) * (index >= leftArm && index < leftLeg ? maxValue : index >= spinePitch && index < leftArm ? maxValue2 : index < lookWeight ? value2 : 0);
      }
      first[pelvisPitch] += 7 * value3;
      if (recipe.spin) {
        first[pelvisYaw] += 360 * recipe.spin * motionSmoothstep(bodyLimit1 - .02, bodyValue3 - .02, second);
      }
    }
  });
  return {
    clip: Object.assign(blockClip, {
      dur: bodyValue4
    }),
    take: jumpTake,
    strike: {
      at: bodyLimit1,
      legs: [bodyValue1, bodyValue3]
    },
    planted: true,
    sets: 10,
    rise: 7,
    tail: bodyLimit2,
    live: .3,
    vary: {
      pose: .35,
      time: 0
    },
    reach: buildHandReachWindow(recipe.left ? 0 : 1, bodyLimit1 - .075, bodyLimit1 + .055, "ball", 1, .04, .07),
    face: [[0, "grit"], [bodyLimit1 + .05, "shout"]],
    trail: buildSkyBlockFollowThrough(variant, sampleOrientedOverlay),
    ...overrides
  };
}
// Sample the oriented overlay at 30 Hz for 1.1 s starting at the end of the sky block, retaining its clip clock and masking hips and legs so the gesture can finish during locomotion.
function buildSkyBlockFollowThrough(variant, sampleOrientedOverlay) {
  return {
    clip: lazyClip(`block:sky ${variant} on`, bodyValue6, {
      lag: 0,
      mask: {
        hips: 0,
        legs: 0,
        torso: .35,
        head: .5
      }
    }, () => {
      const value = Math.round((bodyValue6 - bodyValue4) * 30) + 1;
      const times = new Float64Array(value);
      const val = new Float64Array(value * poseSize);
      const float64Array = new Float64Array(value * poseSize);
      const float64Array2 = new Float64Array(poseSize);
      const float64Array3 = new Float64Array(poseSize);
      const mean = new Float64Array(poseSize);
      const span = new Float64Array(poseSize);
      for (let index = 0; index < value; index++) {
        const value2 = times[index] = bodyValue4 + (bodyValue6 - bodyValue4) * index / (value - 1);
        float64Array2.set(sampleOrientedOverlay(value2 - .004));
        float64Array3.set(sampleOrientedOverlay(Math.min(bodyValue6, value2 + .004)));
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
    out: bodyValue6 - .36,
    vary: 0,
    live: .3,
    face: "shout"
  };
}
const bodyHelper72 = value => motionSmoothstep(.08, .35, value.ballX);
const bodyHelper73 = value => {
  const value2 = value.quirk("sky") > .5 ? 1 : -1;
  const round = value.style.heavy;
  const legs = bodyHelper54(value, {
    mass: bodyHelper23,
    spring: bodyHelper18,
    quiet: bodyHelper18,
    show: bodyHelper18
  });
  const apply = value3 => [...buildHandReachWindow(1, value3, bodyLimit1 + .035, "ball", .95, .035, .07), ...buildHandReachWindow(0, value3 + .005, bodyLimit1 + .03, "ball", .85, .035, .07)];
  const face = [[0, "focus"], [bodyLimit1 + .05, "smug"]];
  return [buildSkyBlockMove("bow", {
    jump: bodySettings28,
    air: bodyHelper57,
    legs: bodyHelper21,
    then: bodyHelper62,
    says: bodyHelper66(value2),
    round
  }, {
    suits: value3 => 2 * (1 - .8 * bodyHelper72(value3))
  }), buildSkyBlockMove("bow left", {
    jump: bodySettings32,
    air: bodyHelper57,
    legs: bodyHelper21,
    then: bodyHelper62,
    says: bodyHelper66(value2),
    round,
    left: true
  }, {
    suits: value3 => .2 + 2 * bodyHelper72(value3)
  }), buildSkyBlockMove("gate", {
    jump: bodySettings29,
    air: bodyHelper58,
    legs: bodyHelper18,
    then: bodyHelper63,
    says: bodyHelper68(value2),
    round
  }, {
    suits: value3 => (2 - .8 * round) * (1 - .8 * bodyHelper72(value3))
  }), buildSkyBlockMove("gate left", {
    jump: bodySettings29,
    air: bodyHelper58,
    legs: bodyHelper18,
    then: bodyHelper63,
    says: bodyHelper69(value2),
    round,
    left: true
  }, {
    suits: value3 => (.2 + 2 * bodyHelper72(value3)) * (1 - .4 * round)
  }), buildSkyBlockMove("axe", {
    jump: bodySettings31,
    air: bodyHelper59,
    legs: bodyHelper23,
    then: bodyHelper64,
    says: bodyHelper66(-value2)
  }, {
    reach: apply(bodyLimit1 - .075),
    suits: () => .5 + 1.4 * round
  }), buildSkyBlockMove("wall", {
    jump: bodySettings30,
    air: bodyHelper60,
    legs,
    then: bodyHelper65,
    says: bodyHelper67(value2),
    round
  }, {
    suits: value3 => 1.6 * (1 - .6 * bodyHelper72(value3)),
    face
  }), buildSkyBlockMove("top", {
    jump: bodySettings32,
    air: bodyHelper61,
    legs: bodyHelper21,
    then: bodyHelper65,
    says: bodyHelper69(value2),
    spin: 1,
    round
  }, {
    suits: value3 => 1.3 * (1 - round) * (1 - .6 * bodyHelper72(value3)),
    face
  })];
};
const bodyLimit3 = .5;
const bodyValue7 = standingBlock.dur + bodyLimit3;
const bodyLimit4 = .085;
const bodyHelper74 = value => motionSmoothstep(2.3, 2.7, value.ballY);
const bodyTable3 = [ballKey(.69, "RL", [-5, 72, 27], {
  n: [-.9, .1, -.2],
  m: [.9, .1, -.2]
}), ballKey(.78, "RL", [-8, 60, 23]), ballKey(.91, "RL", [-8, 54, 16])];
const bodyLimit5 = .5;
const bodyLimit6 = .17;
const bodyTable4 = [ballKey(.1, "R", [-13, 126, 10], {
  n: [-.1, -.85, -.5]
}), ballKey(.43, "R", [-13, 123, 13]), ballKey(bodyLimit5, "RL", [-11, 117, 16], {
  n: [-.8, -.35, -.3],
  m: [.9, .1, -.2]
}), ...bodyTable3];
const bodyTable5 = [ballKey(.1, "RL", [-1, 122, 12], {
  n: [-.85, -.2, -.3],
  m: [.85, -.2, -.3]
}), ballKey(.48, "RL", [-1, 119, 15]), ...bodyTable3];
const bodyHelper75 = (first, second) => createChannelClip(first, bodyValue7, second, {
  lag: .5
});
const bodyResult4 = bodyHelper75("arms:spike", {
  R: [[0, [18, 30, 0, 74]], [.1, [58, 34, 4, 82]], [.22, [132, 38, 14, 98]], [.32, [164, 26, 14, 70]], [.415, [176, 8, 6, 8], "whip"], [.51, [128, -10, -4, 8], "whip"], [.62, [66, -20, -14, 16]], [.76, [26, -10, -16, 34]], [.98, [10, 14, -8, 48]], [1.41, [14, 20, 0, 44]]]
});
const bodyResult5 = bodyHelper75("arms:grab", {
  R: [[0, [18, 30, 0, 74]], [.1, [56, 34, 0, 68]], [.21, [128, 28, 0, 48]], [.33, [167, 15, 0, 14]], [.435, [164, 16, 0, 16]], [.555, [112, 36, -16, 66], "whip"], [.68, [58, 50, -24, 100]], [.85, [34, 44, -22, 104]], [1.05, [22, 34, -16, 90]], [1.41, [16, 24, -8, 62]]],
  L: [[0, [22, 34, 0, 62]], [.12, [46, 40, 0, 58]], [.25, [120, 36, 0, 46]], [.375, [160, 20, 0, 20]], [.455, [158, 22, 0, 22]], [.59, [104, 40, -22, 72], "whip"], [.71, [54, 48, -32, 102]], [.87, [38, 34, -34, 102]], [1.07, [28, 26, -26, 88]], [1.41, [18, 22, -8, 58]]]
});
const bodyResult6 = bodyHelper75("arms:tip", {
  R: [[0, [18, 30, 0, 74]], [.1, [60, 30, 4, 74]], [.2, [136, 18, 4, 52]], [.3, [176, 6, 4, 10], "hit"], [.37, [168, 9, 4, 26]], [.435, [178, 5, 4, 6], "hit"], [.51, [164, 12, 4, 28]], [.63, [128, 26, 4, 52]], [.76, [72, 36, 2, 84]], [.94, [38, 34, 0, 82]], [1.41, [18, 24, 0, 54]]]
});
const bodyObject3 = new Float64Array(poseSize);
// Align the recording to block liftoff, apex and landing, preserve wrist channels 5 and 6 of each arm during optional arm blending, then apply the variant shape and keep 0.50 s of recovery.
function buildRecordedBlockMove(variant, jumpMarkers, clipOptions, moveOverrides) {
  const jumpTake = contactsHelper1(jumpMarkers.id, [[jumpMarkers.up - bodyLimit4, 0], [jumpMarkers.up, standingBlock.liftoff], [jumpMarkers.top, standingBlock.apex], [jumpMarkers.down, standingBlock.land], [jumpMarkers.to, bodyValue7]], jumpMarkers.mirror);
  const armOverlay = clipOptions.arms;
  const blockClip = contactsHelper2(`block:${variant}`, bodyValue7, jumpTake, {
    flight: [standingBlock.liftoff, standingBlock.land],
    own: [rightArm + wristYaw, rightArm + wristRoll, leftArm + wristYaw, leftArm + wristRoll],
    ...clipOptions,
    shape: (first, second) => {
      if (armOverlay) {
        sampleKeyframes(armOverlay.clip, second, bodyObject3);
        for (let index = 0; index < armChannels; index++) {
          const value = leftArm + index;
          const value2 = rightArm + index;
          if (index !== wristYaw && index !== wristRoll) {
            first[value] += (bodyObject3[value] - first[value]) * (armOverlay.L ?? 0);
            first[value2] += (bodyObject3[value2] - first[value2]) * (armOverlay.R ?? 0);
          }
        }
      }
      clipOptions.shape?.(first, second);
    }
  });
  return {
    clip: Object.assign(blockClip, {
      dur: standingBlock.dur
    }),
    take: jumpTake,
    track: compileBallPath(bodyTable5),
    planted: true,
    sets: 8,
    rise: 7,
    tail: bodyLimit3,
    live: .4,
    vary: {
      pose: .5,
      time: .4
    },
    face: "grit",
    ...moveOverrides
  };
}
const bodyTable6 = [keyframe(0, {
  rw: [0, -10, 0],
  lw: [0, -10, 0],
  rf: [16, -14],
  lf: [16, -14]
}), keyframe(.24, {
  rw: [0, -48, 0],
  lw: [0, -26, 0],
  rf: [2, -34],
  lf: [4, -30]
}), keyframe(.41, {
  rw: [0, -40, 0],
  lw: [0, -10, 0],
  rf: [2, -34],
  lf: [8, -26]
}), keyframe(.49, {
  rw: [0, 46, 0],
  lw: [0, 0, 0],
  rf: [8, -24],
  lf: [16, -18]
}, "hit"), keyframe(.67, {
  rw: [0, 18, 0],
  lw: [0, -8, 0],
  rf: [14, -16]
}), keyframe(.91, {
  rw: [0, -4, 0],
  lw: [0, -8, 0],
  rf: [18, -12],
  lf: [18, -12]
}), keyframe(bodyValue7, {
  rw: [0, -4, 0],
  lw: [0, -4, 0],
  rf: [20, -10],
  lf: [20, -10]
})];
const bodyTable7 = [keyframe(0, {
  rw: [0, -10, 0],
  lw: [0, -14, 0],
  rf: [14, -16],
  lf: [14, -16]
}), keyframe(.28, {
  rw: [0, -34, 0],
  lw: [0, -30, 0],
  rf: [2, -34],
  lf: [2, -34]
}), keyframe(.48, {
  rw: [0, -12, 0],
  lw: [0, -18, 0],
  rf: [6, -28],
  lf: [4, -30]
}), keyframe(.75, {
  rw: [0, -20, 0],
  lw: [0, -10, 0],
  rf: [6, -28],
  lf: [14, -18]
}), keyframe(bodyValue7, {
  rw: [0, -8, 0],
  lw: [0, -4, 0],
  rf: [18, -12],
  lf: [20, -10]
})];
const bodyTable8 = [keyframe(0, {
  rw: [0, -10, 0],
  lw: [0, -10, 0],
  rf: [16, -14],
  lf: [16, -14]
}), keyframe(.27, {
  rw: [0, -34, 0],
  lw: [0, -30, 0],
  rf: [2, -34],
  lf: [3, -32]
}), keyframe(.41, {
  rw: [0, -12, 0],
  lw: [0, -20, 0],
  rf: [22, -10],
  lf: [10, -22]
}, "hit"), keyframe(.54, {
  rw: [0, -4, 0],
  lw: [0, -8, 0],
  rf: [24, -8],
  lf: [24, -8]
}), keyframe(.91, {
  rw: [0, -14, 0],
  lw: [0, -16, 0],
  rf: [22, -10],
  lf: [20, -12]
}), keyframe(bodyValue7, {
  rw: [0, -6, 0],
  lw: [0, -4, 0],
  rf: [22, -8],
  lf: [22, -8]
})];
const bodyTable9 = [keyframe(0, {
  rw: [0, -10, 0],
  lw: [0, -10, 0],
  rf: [16, -14],
  lf: [16, -14]
}), keyframe(.24, {
  rw: [0, -48, 0],
  lw: [0, -20, 0],
  rf: [2, -32],
  lf: [8, -26]
}), keyframe(.31, {
  rw: [0, -4, 0]
}, "hit"), keyframe(.37, {
  rw: [0, -46, 0]
}), keyframe(.445, {
  rw: [0, 4, 0],
  lw: [0, -10, 0]
}, "hit"), keyframe(.65, {
  rw: [0, -20, 0],
  lw: [0, -8, 0],
  rf: [6, -26],
  lf: [14, -18]
}), keyframe(bodyValue7, {
  rw: [0, -4, 0],
  lw: [0, -4, 0],
  rf: [20, -10],
  lf: [20, -10]
})];
const bodyHelper76 = value => ({
  ...value,
  mirror: true
});
const bodyHelper77 = (x, y = 2, z = 3.8) => motionSmoothstep(y, z, x.speed);
const bodyHelper78 = (x, y = 2.2, z = 4) => 1 - motionSmoothstep(y, z, x.speed);
const bodyResult7 = buildHandReachWindow(1, .16, .565, "ball", .86);
const bodyResult8 = buildHandReachWindow(0, .16, .565, "ball", .86);
const bodyTable10 = [...buildHandReachWindow(1, .18, .545, "ball", .72), ...buildHandReachWindow(0, .2, .52, "ball", .62)];
const bodyTable11 = [ballKey(.1, "L", [13, 126, 10], {
  m: [.1, -.85, -.5]
}), ballKey(.43, "L", [13, 123, 13]), ballKey(bodyLimit5, "RL", [11, 117, 16], {
  n: [-.9, .1, -.2],
  m: [.8, -.35, -.3]
}), ...bodyTable3];
const bodyHelper79 = value => motionSmoothstep(.08, .35, value.ballX);
const bodyHelper80 = items => items.map(item => ({
  ...item,
  pose: {
    ...item.pose,
    rw: item.pose.lw,
    lw: item.pose.rw,
    rf: item.pose.lf,
    lf: item.pose.rf
  }
}));
const bodySettings35 = {
  at: .425
};
const bodyTable12 = [buildRecordedBlockMove("real swat", bodySettings34.swat, {
  keys: bodyTable6
}, {
  track: compileBallPath(bodyTable4, bodyLimit6),
  reach: bodyResult7,
  strike: bodySettings35,
  suits: value => 3.2 * bodyHelper78(value) * (1 - .75 * bodyHelper74(value)) * (1 - .8 * bodyHelper79(value))
}), buildRecordedBlockMove("real swat left", bodyHelper76(bodySettings34.swat), {
  keys: bodyHelper80(bodyTable6)
}, {
  track: compileBallPath(bodyTable11, bodyLimit6),
  reach: bodyResult8,
  strike: bodySettings35,
  suits: value => 3.4 * bodyHelper78(value) * (1 - .75 * bodyHelper74(value)) * (.15 + bodyHelper79(value))
}), buildRecordedBlockMove("real gate", bodySettings34.gate, {
  keys: bodyTable7
}, {
  reach: bodyTable10,
  strike: bodySettings35,
  suits: (first, second) => (1.4 + 1.2 * second.style.heavy) * bodyHelper78(first) * (1 - .5 * bodyHelper74(first))
}), buildRecordedBlockMove("real spike", bodySettings34.big, {
  keys: bodyTable6,
  arms: {
    clip: bodyResult4,
    R: 1
  }
}, {
  track: compileBallPath(bodyTable4, bodyLimit6),
  reach: bodyResult7,
  strike: bodySettings35,
  suits: value => 1.8 * bodyHelper78(value) * (1 - .8 * bodyHelper74(value))
}), buildRecordedBlockMove("real fly", bodySettings34.fly, {
  keys: bodyTable6,
  arms: {
    clip: bodyResult4,
    R: 1
  }
}, {
  track: compileBallPath(bodyTable4, bodyLimit6),
  reach: bodyResult7,
  strike: bodySettings35,
  suits: value => 3 * bodyHelper77(value, 1, 2.6) * (1 - .5 * bodyHelper74(value))
}), buildRecordedBlockMove("real over", bodySettings34.over, {
  keys: bodyTable6,
  arms: {
    clip: bodyResult4,
    R: 1
  }
}, {
  track: compileBallPath(bodyTable4, bodyLimit6),
  reach: bodyResult7,
  strike: bodySettings35,
  suits: (first, second) => 3.4 * bodyHelper77(first) * (1 - .6 * second.style.heavy) * (1 - .6 * bodyHelper74(first))
}), buildRecordedBlockMove("real leap", bodySettings34.leap, {
  keys: bodyTable6,
  arms: {
    clip: bodyResult4,
    R: 1
  }
}, {
  track: compileBallPath(bodyTable4, bodyLimit6),
  reach: bodyResult7,
  strike: bodySettings35,
  suits: value => 2.6 * bodyHelper77(value) * (1 - .5 * bodyHelper74(value))
}), buildRecordedBlockMove("real grab", bodySettings34.deep, {
  keys: bodyTable8,
  arms: {
    clip: bodyResult5,
    L: 1,
    R: 1
  }
}, {
  reach: bodyTable10,
  suits: value => 2.6 * bodyHelper74(value) * bodyHelper78(value)
}), buildRecordedBlockMove("real grab high", bodySettings34.high, {
  keys: bodyTable8,
  arms: {
    clip: bodyResult5,
    L: 1,
    R: 1
  }
}, {
  reach: bodyTable10,
  suits: value => 2.2 * bodyHelper74(value) * bodyHelper78(value)
}), buildRecordedBlockMove("real grab long", bodySettings34.long, {
  keys: bodyTable8,
  arms: {
    clip: bodyResult5,
    L: 1,
    R: 1
  }
}, {
  reach: bodyTable10,
  suits: (first, second) => (1 + 1.6 * second.style.heavy) * bodyHelper74(first) * bodyHelper78(first)
}), buildRecordedBlockMove("real grab run", bodySettings34.fly, {
  keys: bodyTable8,
  arms: {
    clip: bodyResult5,
    L: 1,
    R: 1
  }
}, {
  reach: bodyTable10,
  suits: value => 3 * bodyHelper74(value) * bodyHelper77(value, 1.2, 2.6)
}), buildRecordedBlockMove("real grab step", bodyHelper76(bodySettings34.up), {
  keys: bodyTable8,
  arms: {
    clip: bodyResult5,
    L: 1,
    R: 1
  }
}, {
  reach: bodyTable10,
  suits: value => 2.4 * bodyHelper74(value) * motionSmoothstep(.5, 1.6, value.speed)
}), buildRecordedBlockMove("real tip", bodySettings34.twice, {
  keys: bodyTable9,
  arms: {
    clip: bodyResult6,
    R: 1
  }
}, {
  track: compileBallPath(bodyTable4, bodyLimit6),
  reach: bodyResult7,
  suits: (first, second) => 2.4 * bodyHelper74(first) * (1 - .6 * second.style.heavy) * (.6 + .8 * first.oppNear) * bodyHelper78(first, 2.6, 4.4)
})];
const bodyLimit7 = .12;
const bodyLimit8 = .22;
const bodyLimit9 = .74;
const bodyTable13 = [ballKey(.08, "R", [-6, 44, 44], {
  n: [-.3, .8, .3]
}), ballKey(.17, "R", [-9, 43, 40]), ballKey(.27, "R", [-18, 44, 24], {
  n: [-.35, .9, 0]
}), ballKey(.42, "R", [-19, 46, 15])];
const bodyHelper81 = (x, y, lf = [18, -12]) => [keyframe(0, {
  rf: [12, -18],
  lf: [18, -12],
  rw: [x[0] * .5, -10, 0]
}), keyframe(.07, {
  rf: [2, -30],
  rw: [x[0], x[1] - y * .5, x[2]]
}), keyframe(.135, {
  rf: [26, -6],
  rw: [x[0], x[1] + y, x[2]]
}), keyframe(.24, {
  rf: [34, 0],
  lf,
  rw: [x[0] * .6, x[1] + y * .4, 0]
}), keyframe(.5, {
  rf: [20, -10],
  rw: [10, 0, 0]
})];
// Blend the reach over moving legs from 0 to 0.10 s, mark contact at 0.12 s and the switch to dribbling if possession was gained at 0.28 s, then fade out from 0.30 to 0.74 s even on a miss.
function buildStealReachMove(variant, reachMarkers, handKeys, overrides) {
  let initialPelvisYaw = 0;
  let initialSpineYaw = 0;
  const [spinePitchOffset, spineYawOffset, spineRollOffset] = reachMarkers.bow;
  return {
    clip: contactsHelper2(`steal:${variant}`, bodyLimit9, contactsHelper1(reachMarkers.id, [[reachMarkers.from, 0], [reachMarkers.there, bodyLimit7], [reachMarkers.off, bodyLimit8], [reachMarkers.over, stealWindow.dur], [reachMarkers.to, bodyLimit9]], reachMarkers.mirror), {
      keys: handKeys,
      own: [rightArm + wristYaw, rightArm + wristRoll],
      mask: {
        legs: 0,
        hips: .5,
        torso: .35,
        head: .25,
        L: reachMarkers.both ? 1 : .4
      },
      shape: (first, second) => {
        if (second <= 0) {
          initialPelvisYaw = first[pelvisYaw];
          initialSpineYaw = first[spineYaw];
        }
        const value = reachMarkers.turn ?? 1;
        const value2 = motionSmoothstep(-.01, .17, second) * (1 - motionSmoothstep(.19, .62, second));
        first[pelvisYaw] = initialPelvisYaw + (first[pelvisYaw] - initialPelvisYaw) * value;
        first[spineYaw] = initialSpineYaw + (first[spineYaw] - initialSpineYaw) * Math.min(1, value * 1.5);
        first[spinePitch] += spinePitchOffset * value2;
        first[spineYaw] += spineYawOffset * value2;
        first[spineRoll] += spineRollOffset * value2;
        first[headPitch] -= .4 * spinePitchOffset * value2;
      }
    }),
    passing: 0,
    into: .1,
    out: .3,
    tail: .001,
    trails: true,
    onTheRun: .4,
    live: .3,
    vary: {
      pose: .6,
      time: .4
    },
    beats: [bodyLimit7],
    track: compileBallPath(bodyTable13),
    handover: .28,
    face: "grit",
    reach: buildHandReachWindow(1, 0, .32, "ball", .92, .14, .125),
    rise: 10,
    ...overrides
  };
}
const bodyHelper82 = value => motionSmoothstep(2, 4, value.speed);
const bodyHelper83 = value => motionSmoothstep(.95, .6, value.ballY);
const bodyHelper84 = value => motionSmoothstep(.2, .5, Math.abs(value.ballX));
const bodyTable14 = [buildStealReachMove("poke", bodySettings36.poke, bodyHelper81([-20, 4, 0], 18), {
  suits: value => 1.3 - .7 * bodyHelper82(value)
}), buildStealReachMove("hook", bodySettings36.hook, bodyHelper81([10, 6, 0], 30), {
  suits: value => .9 + .7 * bodyHelper84(value)
}), buildStealReachMove("dig", bodySettings36.dig, bodyHelper81([60, 0, 0], 24), {
  suits: value => .5 + .9 * bodyHelper82(value) + .6 * bodyHelper83(value)
}), buildStealReachMove("low", bodySettings36.low, bodyHelper81([-50, 0, 0], 22), {
  suits: value => .6 + .6 * bodyHelper82(value) + .6 * bodyHelper83(value)
}), buildStealReachMove("chop", bodySettings36.chop, bodyHelper81([70, -8, 0], 34), {
  suits: value => .9 * motionSmoothstep(.65, .95, value.ballY) + .2
}), buildStealReachMove("wide", bodySettings36.wide, bodyHelper81([10, 0, 0], 26), {
  suits: value => .2 + 1.5 * bodyHelper84(value)
}), buildStealReachMove("rob", bodySettings36.rob, [keyframe(0, {
  rf: [10, -22],
  lf: [10, -22]
}), keyframe(.08, {
  rf: [2, -30],
  lf: [2, -30]
}), keyframe(.16, {
  rf: [32, 0],
  lf: [32, 0]
}), keyframe(.5, {
  rf: [20, -10],
  lf: [20, -10]
})], {
  reach: [...buildHandReachWindow(1, 0, .32, "ball", .88, .14, .125), ...buildHandReachWindow(0, .01, .3, "ball", .82, .14, .13)],
  suits: value => 1.5 * motionSmoothstep(.9, 1.2, value.ballY) * motionSmoothstep(-.1, .3, value.ballZ) * (1 - .6 * bodyHelper84(value))
})];
const bodyLimit10 = .145;
const bodyLimit11 = .3;
const bodyLimit12 = .52;
const bodyLimit13 = .82;
const bodySettings37 = {
  palms: {
    id: "g_rob",
    from: .09,
    there: .22,
    off: .335,
    over: .47,
    to: .58,
    both: true
  },
  aside: {
    id: "g_both",
    from: .07,
    there: .21,
    off: .3,
    over: .44,
    to: .57,
    both: true
  },
  stiff: {
    id: "g_stiff",
    from: 2.68,
    there: 2.87,
    off: 2.97,
    over: 3.17,
    to: 3.42,
    turn: .5
  }
};
// Aim one or both hands at the opponent’s chest around the 0.145 s beat, switch from grit to shout at 0.12 s and smug at 0.36 s, then fade the upper body from 0.44 to 0.82 s.
function buildShoveMove(variant, shoveMarkers, overrides) {
  let initialPelvisYaw = 0;
  const handKeys = [keyframe(0, {
    rf: [14, -20],
    lf: [14, -20],
    rw: [50, -20, 0],
    lw: [50, -20, 0]
  }), keyframe(.13, {
    rf: [2, -30],
    lf: [2, -30],
    rw: [78, -58, 0],
    lw: [78, -58, 0]
  }), keyframe(.29, {
    rf: [4, -28],
    lf: [4, -28],
    rw: [80, -34, 0],
    lw: [80, -34, 0]
  }), keyframe(.5, {
    rf: [16, -16],
    lf: [16, -16],
    rw: [20, -8, 0],
    lw: [20, -8, 0]
  }), keyframe(.8, {
    rf: [20, -10],
    lf: [20, -10],
    rw: [10, 0, 0],
    lw: [10, 0, 0]
  })];
  return {
    clip: contactsHelper2(`shove:${variant}`, bodyLimit13, contactsHelper1(shoveMarkers.id, [[shoveMarkers.from, 0], [shoveMarkers.there, bodyLimit10], [shoveMarkers.off, bodyLimit11], [shoveMarkers.over, bodyLimit12], [shoveMarkers.to, bodyLimit13]], shoveMarkers.mirror), {
      keys: handKeys,
      own: [rightArm + wristPitch, rightArm + wristYaw, rightArm + wristRoll, ...(shoveMarkers.both ? [leftArm + wristPitch, leftArm + wristYaw, leftArm + wristRoll] : [])],
      mask: {
        legs: 0,
        head: .6,
        L: shoveMarkers.both ? 1 : .5
      },
      shape: (first, second) => {
        if (second <= 0) {
          initialPelvisYaw = first[pelvisYaw];
        }
        const value = motionSmoothstep(.02, .17, second) * (1 - motionSmoothstep(.27, .52, second));
        const value2 = motionSmoothstep(.32, .6, second) * (1 - motionSmoothstep(.75, 1, second));
        first[pelvisYaw] = initialPelvisYaw + (first[pelvisYaw] - initialPelvisYaw) * (shoveMarkers.turn ?? 1);
        first[pelvisPitch] += 13 * value - 4 * value2;
        first[spinePitch] += 9 * value - 7 * value2;
        first[hipY] -= 4 * value;
        first[hipZ] += 5 * value;
        if (!shoveMarkers.both) {
          first[spineYaw] += 16 * value;
        }
      }
    }),
    passing: 0,
    into: .1,
    out: .44,
    tail: .001,
    trails: true,
    onTheRun: .4,
    live: .3,
    vary: {
      pose: .6,
      time: .4
    },
    beats: [bodyLimit10],
    rise: 8,
    face: [[0, "grit"], [.12, "shout"], [.36, "smug"]],
    reach: [...buildHandReachWindow(1, .02, .36, "chest", .88, .1, .14), ...(shoveMarkers.both ? buildHandReachWindow(0, .03, .35, "chest", .84, .1, .14) : [])],
    ...overrides
  };
}
const bodyTable15 = [buildShoveMove("palms", bodySettings37.palms, {
  suits: value => 1.2 - .4 * bodyHelper82(value)
}), buildShoveMove("aside", bodySettings37.aside, {}), buildShoveMove("stiff", bodySettings37.stiff, {
  suits: value => .8 + .8 * bodyHelper82(value)
})];
const bodyLimit14 = .55;
const bodyValue8 = stealWindow.dur + bodyLimit14;
const bodyTable16 = [ballKey(.08, "R", [-6, 24, 62], {
  n: [-.2, .9, .3]
}), ballKey(.18, "R", [-12, 30, 58], {
  n: [-.2, .95, .2]
}), ballKey(.3, "R", [-20, 112, 22], {
  n: [0, 1, 0]
}), ballKey(.37, "R", [-18, 122, 8], {
  n: [0, 1, 0]
}), ballKey(.42, "R", [-20, 108, 12], {
  n: [-.2, .9, 0]
})];
const bodyResult9 = createChannelClip("steal:snatch", bodyValue8, {
  hip: [[0, [0, -14, 0]], [.13, [-3, -30, 14]], [.2, [-2, -30, 17]], [.3, [0, -9, 13], "whip"], [.4, [0, -2, 10]], [.56, [0, -4, 6]], [bodyValue8, [0, -9, 0]]],
  pel: [[0, [26, -8, 0]], [.06, [33, -20, 2]], [.14, [43, -2, -10]], [.22, [36, 26, -9]], [.3, [10, 34, 0], "whip"], [.42, [2, 20, 2]], [.62, [8, 8, 0]], [bodyValue8, [16, 2, 0]]],
  sp: [[0, [12, -8, 0]], [.07, [17, -22, -3]], [.14, [22, 2, -13]], [.22, [19, 24, -11]], [.3, [-6, 30, 6], "whip"], [.42, [-8, 16, 8]], [.62, [2, 6, 2]], [bodyValue8, [8, 0, 0]]],
  hd: [[0, [-8, 0, 0]], [.12, [-34, 0, 0]], [.22, [-26, -10, 0]], [.34, [-24, -14, 0]], [.6, [-10, 0, 0]], [bodyValue8, [-8, 0, 0]]],
  R: [[0, [30, 50, 0, 40]], [.05, [18, 84, 6, 30]], [.12, [76, 44, 0, 6]], [.19, [112, -4, -6, 5]], [.3, [166, 14, 8, 8], "whip"], [.4, [170, 12, 8, 6]], [.56, [118, 40, 10, 60]], [bodyValue8, [40, 34, 0, 62]]],
  rw: [[0, [0, -10, 0]], [.05, [-40, -24, 0]], [.12, [-76, 20, 0], "hit"], [.3, [-50, 44, 0]], [.5, [0, 10, 0]], [bodyValue8, [10, 0, 0]]],
  rf: [[0, [14, -18]], [.06, [2, -34]], [.15, [24, -6]], [.34, [10, -24]], [.6, [60, 20]], [bodyValue8, [20, -10]]],
  rc: [[0, [0, 0]], [.12, [-4, 18]], [.3, [20, 4]], [.6, [4, 0]], [bodyValue8, [0, 0]]],
  L: [[0, [30, 44, 8, 50]], [.15, [-16, 82, 0, 20]], [.23, [-46, 78, 0, 12]], [.32, [-20, 74, 0, 34]], [.44, [4, 52, 0, 60]], [.62, [16, 34, 0, 84]], [bodyValue8, [30, 40, 8, 54]]],
  lw: [[0, [16, 0, 0]], [.16, [50, -40, 0]], [.4, [10, 0, 0]]],
  lf: [[0, [16, -14]], [.13, [4, -32]], [.44, [70, 24]], [.7, [50, 10]], [bodyValue8, [18, -12]]]
}, {
  lag: .4
});
const bodySettings38 = {
  clip: Object.assign(bodyResult9, {
    dur: stealWindow.dur
  }),
  tail: bodyLimit14,
  planted: true,
  sets: 12,
  track: compileBallPath(bodyTable16),
  handover: .4,
  beats: [.1],
  rise: 6,
  live: .2,
  vary: {
    pose: .4,
    time: .2,
    feet: .4
  },
  steps: [createScriptedStep("R", 0, .115, -9, 62, -6, 4, 10), createScriptedStep("L", .24, .42, 11, 22, 10, 6, 26), createScriptedStep("R", .5, .68, -11, 26, -6, 4, 20)],
  reach: buildHandReachWindow(1, .02, .28, "ball", .94, .1, .09),
  face: [[0, "grit"], [.26, "shout"], [.7, "grit"]],
  suits: value => 9 * motionSmoothstep(.45, .8, value.fire) * (1 - .5 * motionSmoothstep(4, 7, value.speed))
};
const bodyHelper85 = (x, y, z, w = 3) => [[0, [0, -15 * .8, -1]], [.045, [x * .2, -15, -1], "out"], [standingBlock.liftoff, [x * .4, -15 * .4, 0]], [.175, [x * .7, 2.5, y * .6]], [standingBlock.apex, [x, .5, y]], [.56, [x * .7, 0, y * .6]], [standingBlock.land, [x * .3, 0, 0]], [.78, [0, -w, -1]], [.86, [0, -w, -1]]];
const bodyTable17 = [[0, [0, 0]], [.12, [40, 0]], [.5, [30, 0]], [.63, [12, 0]], [.7, [2, 0]], [.86, [0, 0]]];
const bodyTable18 = [ballKey(.64, "RL", [-5, 72, 27], {
  n: [-.9, .1, -.2],
  m: [.9, .1, -.2]
}), ballKey(.73, "RL", [-8, 60, 23]), ballKey(.86, "RL", [-8, 54, 16])];
const bodyTable19 = [ballKey(.1, "R", [-13, 126, 10], {
  n: [-.1, -.85, -.5]
}), ballKey(.44, "R", [-13, 122, 14]), ...bodyTable18];
const bodyHelper86 = (x, y, z) => ({
  clip: createChannelClip(`block:${x}`, standingBlock.dur, {
    la: bodyTable17,
    ra: bodyTable17,
    ...y
  }, {
    base: {
      hd: [-8, 0, 0]
    }
  }),
  rise: 7,
  face: "grit",
  ...z
});
const bodyResult10 = bodyHelper86("swat", {
  hip: bodyHelper85(0, 1, 15, 2),
  pel: [[0, [18, -8, 0]], [.05, [21, -12, 0], "out"], [.12, [4, -8, 0]], [.24, [-5, 6, 3]], [.36, [-6, 22, 5]], [.46, [7, 24, 4], "whip"], [.58, [8, 20, 1]], [.7, [15, 22, 0]], [.86, [12, 14, 0]]],
  sp: [[0, [8, -4, 0]], [.06, [12, -10, 0], "out"], [.15, [-2, -16, 3]], [.29, [-15, -20, 9]], [.4, [-6, 8, 11]], [.49, [15, 24, 4], "whip"], [.6, [12, 22, 0]], [.72, [12, 20, -2]], [.86, [6, 12, 0]]],
  R: [[0, [42, 28, 0, 62]], [.05, [28, 26, 0, 70], "out"], [.15, [84, 28, 6, 88]], [.26, [150, 34, 16, 92]], [.38, [176, 12, 8, 6], "whip"], [.49, [132, -10, -4, 6], "whip"], [.58, [76, -24, -16, 14]], [.7, [28, -20, -26, 34]], [.86, [6, -4, -20, 46]]],
  rw: [[0, [10, 0, 0]], [.24, [80, -54, 0]], [.37, [86, -44, 0]], [.44, [88, 46, 0], "hit"], [.6, [70, 20, 0]], [.76, [20, 0, 0]]],
  rf: [[0, [18, -12]], [.2, [2, -34]], [.5, [6, -26]], [.76, [20, -10]]],
  rc: [[0, [0, 0]], [.24, [12, -8]], [.38, [22, 4]], [.5, [6, 14]], [.7, [0, 0]]],
  L: [[0, [40, 30, 0, 58]], [.055, [24, 32, 0, 56], "out"], [.18, [104, 34, 0, 42]], [.3, [92, 60, 0, 30]], [.42, [14, 74, 6, 40]], [.52, [-26, 58, 10, 52]], [.7, [-26, 66, 6, 26]], [.86, [-8, 52, 4, 34]]],
  lw: [[0, [16, 0, 0]], [.3, [60, -20, 0]], [.5, [20, 10, 0]]],
  lf: [[0, [18, -12]], [.25, [6, -26]], [.5, [44, 4]], [.76, [20, -8]]],
  ll: [[0, [30, 8, 6, 50]], [.12, [-4, 5, 4, 10]], [.24, [-18, 6, 4, 30]], [.36, [-26, 9, 4, 66]], [.47, [16, 11, 4, 42], "whip"], [.58, [26, 9, 6, 18]], [.68, [24, 9, 8, 14]], [.86, [16, 8, 6, 30]]],
  rl: [[0, [30, 8, 6, 50]], [.12, [10, 4, 4, 22]], [.25, [40, 6, 4, 78]], [.37, [20, 8, 4, 84]], [.49, [20, 8, 4, 66]], [.6, [12, 8, 6, 54]], [.7, [24, 8, 6, 44]], [.86, [22, 8, 6, 26]]]
}, {
  track: compileBallPath(bodyTable19),
  steps: [createScriptedStep("R", .5, .81, -12, 15, -8, 5, 18)],
  reach: buildHandReachWindow(1, .16, .55, "ball", .88),
  suits: () => 0
});
const bodyHelper87 = value => 1 - motionSmoothstep(1.6, 3, value.speed);
const bodyHelper88 = value => [...bodyTable14, bodySettings38];
const bodyHelper89 = value => [bodyResult10, ...bodyTable12];
const bodyHelper90 = value => bodyTable15;
const bodySettings39 = {
  n: [-.9, .25, -.4],
  m: [.9, -.1, .1]
};
const bodySettings40 = {
  n: [-.85, 0, -.35],
  m: [.85, 0, -.35]
};
const bodyHelper91 = items => items?.map((first, second) => second < items.length - 1 ? first : [first[0], first[1], "hold"]);
const bodyHelper92 = value => ({
  ...value,
  R: bodyHelper91(value.R),
  L: bodyHelper91(value.L)
});
const bodySettings41 = {
  hip: [0, -8, 0],
  pel: [13, 0, 0],
  sp: [8, 0, 0],
  hd: [0, 0, 0],
  R: [40, 22, -18, 80],
  L: [40, 22, -18, 80],
  rw: [20, -16, 0],
  lw: [20, -16, 0],
  rf: [12, -20],
  lf: [12, -20]
};
// Set hold easing on each arm’s last key, compile the 0.18 s catch separately from the ball track so later ball keys keep their timing, and apply variant overrides last.
const buildCatchMove = (variant, poseChannels, ballKeys, overrides = {}) => ({
  clip: createChannelClip(`catch:${variant}`, catchWindow.dur, bodyHelper92(poseChannels), {
    base: bodySettings41
  }),
  track: compileBallPath(ballKeys),
  onTheRun: .6,
  rise: 9,
  face: "focus",
  ...overrides
});
const bodyHelper93 = (first, second) => first.ballY / second.def.body.height;
const bodyHelper94 = (first, second) => motionSmoothstep(.4, .55, bodyHelper93(first, second)) * motionSmoothstep(.92, .8, bodyHelper93(first, second));
const bodyHelper95 = (x, y, z) => y[x.style.idle] ?? z;
const bodyResult11 = buildCatchMove("give", {
  hip: [[0, [0, -6, 3]], [.07, [0, -10, -1], "out"], [.2, [-1, -14, -4]]],
  pel: [[0, [17, 2, 0]], [.08, [11, -6, 0]], [.2, [21, -18, -2]]],
  sp: [[0, [13, 0, 0]], [.09, [16, -5, 0]], [.2, [18, -15, -3]]],
  R: [[0, [62, 14, -16, 40]], [.08, [24, 26, -18, 96]], [.2, [-8, 30, -16, 92]]],
  L: [[0, [62, 14, -16, 40]], [.08, [34, 14, -38, 94]], [.2, [32, -4, -46, 82]]]
}, [ballKey(0, "RL", [0, 66, 31], bodySettings40), ballKey(.07, "RL", [-3, 59, 21]), ballKey(.2, "RL", [-13, 46, 15], bodySettings39)], {
  steps: [createScriptedStep("L", 0, .13, 9, 17, 2, 4)]
});
const bodyResult12 = buildCatchMove("rip", {
  hip: [[0, [0, -7, 2]], [.06, [3, -9, -1]], [.13, [1, -19, 1]], [.2, [-5, -17, 0]]],
  pel: [[0, [16, 4, 0]], [.06, [15, 16, 4]], [.13, [28, 6, 0]], [.2, [26, -14, -3]]],
  sp: [[0, [10, 4, 0]], [.07, [12, 16, 5]], [.14, [24, 4, 0]], [.2, [21, -14, -4]]],
  R: [[0, [60, 14, -16, 44]], [.07, [50, -8, -30, 80]], [.13, [58, 4, -20, 30]], [.2, [28, 38, -12, 54]]],
  L: [[0, [60, 14, -16, 44]], [.07, [30, 34, -20, 90]], [.13, [58, 4, -20, 34]], [.2, [52, -8, -40, 52]]]
}, [ballKey(0, "RL", [0, 66, 30], bodySettings40), ballKey(.06, "RL", [9, 60, 22], {
  n: [-.8, .2, -.4],
  m: [.9, .2, -.2]
}), ballKey(.13, "RL", [2, 39, 30], {
  n: [-.8, .5, -.1],
  m: [.8, .5, -.1]
}), ballKey(.2, "RL", [-15, 45, 21], {
  n: [-.85, .3, -.4],
  m: [.9, 0, .1]
})], {
  steps: [createScriptedStep("R", .05, .18, -17, 5, -8, 4)],
  suits: (first, second) => bodyHelper94(first, second) * (.35 + .8 * second.quirk("rip") + 1.1 * first.oppNear) * bodyHelper87(first)
});
const bodyResult13 = buildCatchMove("chin", {
  hip: [[0, [0, -1, 2]], [.07, [0, -2, 0]], [.2, [0, -13, -2]]],
  pel: [[0, [4, 0, 0]], [.08, [1, 0, 0]], [.2, [13, 4, 0]]],
  sp: [[0, [-5, 0, 0]], [.09, [-4, 0, 0]], [.2, [7, 6, 0]]],
  hd: [[0, [-10, 0, 0]], [.2, [0, -14, 0]]],
  R: [[0, [140, 14, -10, 34]], [.09, [92, 46, -20, 98]], [.2, [42, 74, -44, 122]]],
  L: [[0, [140, 14, -10, 34]], [.09, [92, 46, -20, 98]], [.2, [42, 74, -44, 122]]],
  rc: [[0, [14, 4]], [.2, [6, 2]]],
  lc: [[0, [14, 4]], [.2, [6, 2]]]
}, [ballKey(0, "RL", [0, 96, 23], {
  n: [-.8, -.2, -.5],
  m: [.8, -.2, -.5]
}), ballKey(.07, "RL", [0, 88, 20]), ballKey(.2, "RL", [0, 63, 25], {
  n: [-1, 0, -.1],
  m: [1, 0, -.1]
})], {
  steps: [createScriptedStep("L", .05, .19, 15, 5, 8, 6), createScriptedStep("R", .06, .2, -15, 3, -8, 6)],
  face: "grit",
  suits: (first, second) => (.2 + .9 * second.style.heavy) * bodyHelper94(first, second) + 3.2 * motionSmoothstep(.8, .95, bodyHelper93(first, second))
});
const bodyResult14 = buildCatchMove("pluck", {
  hip: [[0, [-6, -7, 2]], [.07, [-8, -9, -1], "out"], [.2, [-3, -11, -2]]],
  pel: [[0, [10, -8, -7]], [.07, [7, -22, -8]], [.2, [14, -22, -3]]],
  sp: [[0, [6, -6, -10]], [.08, [0, -24, -10]], [.2, [9, -20, -3]]],
  R: [[0, [62, 64, -10, 20]], [.08, [26, 70, -8, 76]], [.2, [0, 44, -14, 104]]],
  rw: [[0, [40, -50, 0]], [.08, [30, -40, 0]], [.2, [20, -20, 0]]],
  L: [[0, [24, 54, 0, 34]], [.09, [38, 72, 0, 42]], [.2, [46, 30, -26, 80]]],
  rc: [[0, [6, 8]], [.1, [4, -6]], [.2, [0, 0]]]
}, [ballKey(0, "R", [-36, 74, 20], {
  n: [-.6, 0, -.8]
}), ballKey(.07, "R", [-34, 71, 8]), ballKey(.14, "R", [-23, 62, 11], {
  n: [-.7, 0, -.7]
}), ballKey(.2, "RL", [-16, 57, 15], bodySettings39)], {
  face: "smug",
  suits: (first, second) => .1 + (.4 + 2.4 * motionSmoothstep(.18, .5, -first.ballX) + .5 * second.quirk("pluck")) * motionSmoothstep(.45, .6, bodyHelper93(first, second))
});
const bodyResult15 = buildCatchMove("cross", {
  hip: [[0, [6, -7, 2]], [.07, [8, -9, -1], "out"], [.2, [1, -11, -2]]],
  pel: [[0, [10, 8, 7]], [.07, [7, 22, 8]], [.2, [15, 8, 2]]],
  sp: [[0, [6, 6, 10]], [.08, [0, 24, 10]], [.2, [10, 6, 2]]],
  L: [[0, [62, 64, -10, 20]], [.08, [28, 66, -10, 80]], [.2, [30, 24, -30, 100]]],
  lw: [[0, [40, -50, 0]], [.08, [30, -40, 0]], [.2, [20, -20, 0]]],
  R: [[0, [24, 54, 0, 34]], [.09, [30, 64, 0, 50]], [.2, [24, 34, -20, 96]]],
  lc: [[0, [6, 8]], [.1, [4, -6]], [.2, [0, 0]]]
}, [ballKey(0, "L", [36, 74, 20], {
  m: [.6, 0, -.8]
}), ballKey(.07, "L", [33, 71, 9]), ballKey(.14, "L", [18, 63, 14], {
  m: [.75, 0, -.6]
}), ballKey(.2, "RL", [3, 58, 18], bodySettings39)], {
  suits: (first, second) => .05 + (.15 + 2.6 * motionSmoothstep(.18, .5, first.ballX)) * motionSmoothstep(.45, .6, bodyHelper93(first, second))
});
const bodyResult16 = buildCatchMove("shins", {
  hip: [[0, [0, -20, 3]], [.08, [0, -24, 0], "out"], [.2, [0, -14, -2]]],
  pel: [[0, [32, 0, 0]], [.08, [34, 2, 0]], [.2, [22, -8, 0]]],
  sp: [[0, [32, 0, 0]], [.09, [36, 0, 0]], [.2, [18, -8, 0]]],
  hd: [[0, [10, 0, 0]], [.2, [-6, 0, 0]]],
  R: [[0, [84, 8, -10, 14]], [.09, [66, 12, -14, 34]], [.2, [22, 28, -16, 88]]],
  L: [[0, [84, 8, -10, 14]], [.09, [66, 10, -20, 38]], [.2, [38, 12, -40, 90]]],
  rw: [[0, [-40, -20, 0]], [.2, [10, -16, 0]]],
  lw: [[0, [-40, -20, 0]], [.2, [10, -16, 0]]]
}, [ballKey(0, "RL", [0, 30, 30], {
  n: [-.5, -.8, -.2],
  m: [.5, -.8, -.2]
}), ballKey(.08, "RL", [-1, 28, 24]), ballKey(.2, "RL", [-7, 48, 21], bodySettings39)], {
  steps: [createScriptedStep("L", 0, .12, 12, 16, 6, 3)],
  suits: (first, second) => 3.6 * motionSmoothstep(.5, .34, bodyHelper93(first, second))
});
const bodyResult17 = buildCatchMove("hop", {
  hip: [[0, [0, -7, 1]], [.07, [0, -1, 1]], [.15, [-1, -11, 0]], [.2, [-1, -17, -1]]],
  pel: [[0, [12, 0, 0]], [.08, [4, 6, 0]], [.2, [27, -14, 0]]],
  sp: [[0, [8, 0, 0]], [.09, [3, 6, 0]], [.2, [21, -15, 0]]],
  R: [[0, [62, 18, -16, 46]], [.08, [48, 44, -20, 90]], [.2, [10, 40, -14, 84]]],
  L: [[0, [62, 18, -16, 46]], [.08, [48, 44, -20, 90]], [.2, [36, 18, -44, 78]]]
}, [ballKey(0, "RL", [0, 69, 30], bodySettings40), ballKey(.08, "RL", [0, 72, 21]), ballKey(.2, "RL", [-13, 48, 18], bodySettings39)], {
  steps: [createScriptedStep("L", .01, .16, 18, 13, 12, 9), createScriptedStep("R", .03, .18, -18, -4, -14, 9)],
  suits: (first, second) => bodyHelper94(first, second) * bodyHelper95(second, {
    bounce: 1.9,
    loose: 1.1,
    proud: .9,
    stoic: .2,
    cool: .4
  }, .7) * bodyHelper87(first)
});
const bodyResult18 = buildCatchMove("slap", {
  hip: [[0, [0, -6, 2]], [.05, [1, -11, 0], "out"], [.12, [2, -8, -1]], [.2, [2, -8, -1]]],
  pel: [[0, [14, -10, 0]], [.06, [16, 6, 3]], [.2, [10, 14, 5]]],
  sp: [[0, [10, -10, 0]], [.07, [14, 8, 4]], [.2, [5, 14, 6]]],
  hd: [[0, [0, 0, 0]], [.2, [-6, 0, -4]]],
  R: [[0, [40, 30, -10, 60]], [.06, [34, 20, -20, 84]], [.2, [14, 24, -20, 92]]],
  rw: [[0, [-60, -20, 0]], [.2, [-60, -10, 0]]],
  L: [[0, [96, 44, -20, 60]], [.06, [58, 44, -44, 84]], [.2, [52, 48, -48, 92]]],
  lw: [[0, [70, -30, 0]], [.2, [70, -10, 0]]],
  lc: [[0, [12, 0]], [.06, [2, 4]], [.2, [4, 2]]]
}, [ballKey(0, "RL", [0, 66, 29], {
  n: [-.3, -.9, -.2],
  m: [.2, .9, -.3]
}), ballKey(.06, "RL", [-1, 56, 23]), ballKey(.2, "RL", [-6, 57, 19], {
  n: [-.7, -.6, -.2],
  m: [.6, .7, 0]
})], {
  suits: (first, second) => bodyHelper94(first, second) * (.25 + 1.2 * second.quirk("slap")) * (1 - .7 * first.oppNear)
});
const bodyResult19 = buildCatchMove("hide", {
  hip: [[0, [0, -7, 1]], [.08, [-2, -11, -2]], [.2, [-4, -15, -4]]],
  pel: [[0, [14, 0, 0]], [.08, [14, -18, 2]], [.2, [18, -44, 4]]],
  sp: [[0, [10, 0, 0]], [.09, [12, -14, 2]], [.2, [16, -24, 4]]],
  hd: [[0, [0, 0, 0]], [.2, [0, 14, 0]]],
  R: [[0, [62, 18, -16, 46]], [.09, [10, 34, -16, 96]], [.2, [-34, 36, -10, 74]]],
  L: [[0, [62, 18, -16, 46]], [.09, [50, 14, -40, 80]], [.15, [62, 34, -30, 82]], [.2, [66, 48, -30, 88]]]
}, [ballKey(0, "RL", [0, 66, 30], bodySettings40), ballKey(.08, "RL", [-11, 60, 17]), ballKey(.13, "R", [-19, 54, 9], {
  n: [-.8, .1, -.5]
}), ballKey(.2, "R", [-27, 49, 0], {
  n: [-.6, .1, -.8]
})], {
  steps: [createScriptedStep("R", .03, .17, -13, -13, -30, 4)],
  suits: (first, second) => bodyHelper94(first, second) * (.1 + 2.2 * first.oppNear * motionSmoothstep(.6, -.2, first.oppSide)) * bodyHelper87(first)
});
const bodyHelper96 = value => {
  const value2 = value ? 1 : -1;
  return buildCatchMove(value ? "stride" : "stride-", {
    hip: [[0, [0, -6, 1]], [.08, [0, -9, 0]], [.2, [0, -7, 0]]],
    pel: [[0, [16, -3 * value2, 0]], [.2, [14, 6 * value2, 0]]],
    sp: [[0, [12, -5 * value2, 0]], [.09, [12, 5 * value2, 2 * value2]], [.2, [7, 13 * value2, 4 * value2]]],
    R: value ? [[0, [62, 18, -16, 46]], [.09, [50, 8, -26, 80]], [.2, [46, -4, -36, 86]]] : [[0, [62, 18, -16, 46]], [.09, [12, 34, -14, 92]], [.2, [-10, 40, -8, 86]]],
    L: value ? [[0, [62, 18, -16, 46]], [.09, [18, 32, -16, 92]], [.2, [-6, 40, -10, 88]]] : [[0, [62, 18, -16, 46]], [.09, [48, 14, -30, 76]], [.2, [46, 8, -40, 74]]]
  }, value ? [ballKey(0, "RL", [0, 66, 31], bodySettings40), ballKey(.07, "RL", [6, 62, 21]), ballKey(.2, "RL", [8, 57, 25], {
    n: [-.85, 0, .1],
    m: [.9, .2, -.3]
  })] : [ballKey(0, "RL", [0, 66, 31], bodySettings40), ballKey(.07, "RL", [-8, 62, 22]), ballKey(.2, "RL", [-19, 55, 15], bodySettings39)], {
    suits: (first, second) => bodyHelper94(first, second) * 2.2 * motionSmoothstep(1.6, 3.2, first.speed) * (value ? .6 + .4 * motionSmoothstep(-.1, .3, first.ballX) : 1)
  });
};
const bodyTable20 = [bodyResult11, bodyResult12, bodyResult13, bodyResult14, bodyResult15, bodyResult16, bodyResult17, bodyResult18, bodyResult19, bodyHelper96(false), bodyHelper96(true)];
const bodySettings42 = {
  hip: [0, -15, 0],
  pel: [32, 0, 0],
  sp: [26, 0, 0],
  hd: [0, 0, 0],
  R: [84, 14, -10, 20],
  L: [78, 22, -10, 24],
  rw: [10, -10, 0],
  lw: [10, -10, 0],
  rf: [10, -22],
  lf: [10, -22]
};
const bodyHelper97 = value => value <= .12 ? value * pickupWindow.grabAt / .12 : pickupWindow.grabAt + (value - .12) * (pickupWindow.dur - pickupWindow.grabAt) / .18;
const bodyHelper98 = value => Object.fromEntries(Object.entries(value).map(([item, items]) => [item, items.map(([item2, ...item3]) => [bodyHelper97(item2), ...item3])]));
// Retime pose channels, ball keys, steps and reach intervals together so authored times 0.12 and 0.30 s land on the simulated grab and end at 0.14 and 0.33 s respectively.
const buildLooseBallPickupMove = (variant, poseChannels, ballKeys, options2 = {}) => ({
  clip: createChannelClip(`pickup:${variant}`, pickupWindow.dur, bodyHelper92(bodyHelper98(poseChannels)), {
    base: bodySettings42
  }),
  track: compileBallPath(ballKeys.map(item => ({
    ...item,
    t: bodyHelper97(item.t)
  }))),
  rise: 10,
  face: "focus",
  ...options2,
  steps: options2.steps?.map(value => ({
    ...value,
    t0: bodyHelper97(value.t0),
    t1: bodyHelper97(value.t1)
  })),
  reach: options2.reach?.map(value => ({
    ...value,
    from: bodyHelper97(value.from),
    to: bodyHelper97(value.to)
  }))
});
const bodyHelper99 = (first, second) => ({
  k: first,
  from: -.05,
  to: .14,
  at: "ball",
  w: second
});
const bodyResult20 = buildLooseBallPickupMove("scoop", {
  hip: [[0, [0, -15, 0]], [.11, [-3, -26, 4], "out"], [.2, [-2, -18, 2]], [.3, [0, -9, 0]]],
  pel: [[0, [28, -4, -2]], [.11, [36, -18, -9]], [.21, [26, -4, -2]], [.3, [15, 6, 0]]],
  sp: [[0, [24, -6, -4]], [.115, [44, -22, -12]], [.22, [24, -2, 0]], [.3, [10, 8, 0]]],
  hd: [[0, [0, 0, 0]], [.12, [-10, 0, 0]], [.3, [-4, 0, 0]]],
  R: [[0, [84, 20, -6, 22]], [.11, [98, 16, -6, 5], "hit"], [.2, [52, 26, -10, 34]], [.3, [14, 30, -14, 88]]],
  rc: [[0, [0, 0]], [.11, [-6, 12]], [.3, [0, 0]]],
  L: [[0, [10, 44, 0, 44]], [.1, [-34, 74, 0, 22]], [.19, [14, 56, -10, 56]], [.3, [34, 16, -40, 88]]],
  lf: [[0, [12, -20]], [.12, [4, -28]], [.3, [14, -20]]],
  rw: [[0, [-10, -20, 0]], [.11, [-40, -30, 0]], [.2, [-60, -10, 0]], [.3, [10, -20, 0]]]
}, [ballKey(.11, "R", [-5, 7, 27], {
  n: [-.35, -.05, -.9]
}), ballKey(.2, "R", [-15, 33, 35], {
  n: [-.4, -.88, -.25]
}), ballKey(.3, "R", [-16, 53, 22], {
  n: [-.8, -.2, -.45]
})], {
  steps: [createScriptedStep("L", 0, .1, 9, 26, 6, 3), createScriptedStep("R", 0, .12, -10, -5, -8, 3, 16, 0, 0, 20), createScriptedStep("R", .17, .3, -10, 8, -6, 4)],
  onTheRun: .3,
  reach: [bodyHelper99(1, .95)],
  suits: value => .5 + 2.4 * motionSmoothstep(2, 4.5, value.speed)
});
const bodyResult21 = buildLooseBallPickupMove("pat", {
  hip: [[0, [0, -12, 1]], [.11, [-2, -22, 2], "out"], [.2, [-1, -14, 0]], [.3, [0, -8, 0]]],
  pel: [[0, [32, -8, 0]], [.11, [42, -16, -4]], [.21, [25, 4, 2]], [.3, [13, 10, 0]]],
  sp: [[0, [22, -8, -4]], [.115, [40, -22, -8]], [.22, [18, 4, 3]], [.3, [7, 10, 0]]],
  hd: [[0, [0, 0, 0]], [.12, [-6, 0, 0]], [.3, [6, 0, 0]]],
  R: [[0, [104, 24, -6, 46]], [.11, [92, 14, -8, 6], "hit"], [.19, [80, 26, -10, 40]], [.3, [46, 16, -26, 82]]],
  rw: [[0, [40, -40, 0]], [.11, [70, 24, 0]], [.19, [44, -26, 0]], [.3, [16, -14, 0]]],
  L: [[0, [30, 60, 0, 30]], [.11, [20, 78, 0, 18]], [.2, [62, 34, -14, 46]], [.3, [52, 16, -26, 78]]],
  lf: [[0, [8, -24]], [.3, [12, -22]]]
}, [ballKey(.11, "R", [-8, 7, 28], {
  n: [-.12, .95, .28]
}), ballArcKey(.13, [-8, 6.8, 29]), ballKey(.235, "RL", [-8, 36, 34], {
  n: [-.8, .25, -.5],
  m: [.85, -.3, -.1]
}), ballKey(.3, "RL", [-7, 48, 25], {
  n: [-.9, .1, -.2],
  m: [.85, -.3, -.1]
})], {
  steps: [createScriptedStep("R", 0, .12, -10, 20, -6, 3, 16, 0, 0, 20), createScriptedStep("L", .13, .28, 10, 12, 6, 4, 24)],
  onTheRun: .4,
  reach: [bodyHelper99(1, .95)],
  suits: (first, second) => (.3 + 1.9 * motionSmoothstep(1.6, 4, first.speed)) * (.7 + .9 * second.quirk("pat")) * (1 - .5 * second.style.heavy)
});
const bodyResult22 = buildLooseBallPickupMove("claim", {
  hip: [[0, [0, -17, 0]], [.11, [0, -30, 1], "out"], [.2, [0, -20, 0]], [.3, [0, -13, -1]]],
  pel: [[0, [34, 4, 0]], [.11, [40, 6, 0]], [.21, [26, 0, 0]], [.3, [13, -6, 0]]],
  sp: [[0, [30, 0, 0]], [.115, [48, 2, 0]], [.22, [28, 0, 0]], [.3, [10, -8, 0]]],
  hd: [[0, [0, 0, 0]], [.12, [-8, 0, 0]], [.3, [-2, 16, 0]]],
  R: [[0, [86, 16, -10, 20]], [.11, [106, 8, -12, 8], "hit"], [.2, [84, 34, -24, 58]], [.3, [50, 70, -42, 120]]],
  L: [[0, [82, 18, -10, 22]], [.11, [104, 10, -12, 10], "hit"], [.2, [84, 34, -24, 58]], [.3, [50, 70, -42, 120]]],
  rc: [[0, [0, 0]], [.11, [-6, 10]], [.3, [6, 2]]],
  lc: [[0, [0, 0]], [.11, [-6, 10]], [.3, [6, 2]]]
}, [ballKey(.11, "R", [-1, 7, 25], {
  n: [-.75, .2, .4]
}), ballKey(.18, "RL", [0, 30, 28], {
  n: [-.95, 0, 0],
  m: [.95, 0, 0]
}), ballKey(.3, "RL", [0, 68, 17], {
  n: [-1, 0, -.1],
  m: [1, 0, -.1]
})], {
  steps: [createScriptedStep("L", 0, .1, 16, 12, 16, 3), createScriptedStep("R", .02, .12, -16, 9, -16, 3)],
  onTheRun: 0,
  reach: [bodyHelper99(1, .95), bodyHelper99(0, .9)],
  face: "grit",
  suits: (first, second) => (.6 + 1.1 * second.style.heavy + 1.1 * first.oppNear) * (.05 + .95 * motionSmoothstep(3.6, 2, first.speed))
});
const bodyResult23 = buildLooseBallPickupMove("drag", {
  hip: [[0, [-1, -16, 1]], [.11, [-3, -26, 2], "out"], [.2, [-3, -20, -4]], [.3, [-2, -13, -4]]],
  pel: [[0, [34, 6, 0]], [.11, [40, 12, 0]], [.21, [26, -14, 2]], [.3, [19, -28, 3]]],
  sp: [[0, [28, 8, 0]], [.115, [44, 14, -6]], [.22, [28, -10, 0]], [.3, [14, -16, 3]]],
  hd: [[0, [0, 0, 0]], [.12, [-8, 0, 0]], [.3, [0, 16, 0]]],
  R: [[0, [86, 14, -10, 20]], [.11, [98, 8, -10, 8], "hit"], [.2, [34, 26, -10, 54]], [.3, [-16, 34, -12, 84]]],
  rw: [[0, [50, 10, 0]], [.11, [60, 30, 0]], [.21, [60, 20, 0]], [.3, [20, -16, 0]]],
  L: [[0, [70, 34, 0, 40]], [.11, [66, 62, -10, 44]], [.2, [70, 56, -20, 60]], [.3, [66, 44, -30, 80]]],
  lw: [[0, [10, -10, 0]], [.14, [60, -40, 0]], [.3, [60, -30, 0]]]
}, [ballKey(.11, "R", [-9, 7, 25], {
  n: [-.2, .85, .5]
}), ballKey(.2, "R", [-29, 28, 18], {
  n: [-.6, .45, .6]
}), ballKey(.3, "R", [-26, 48, 8], {
  n: [-.85, .1, -.35]
})], {
  steps: [createScriptedStep("L", 0, .1, 18, 8, 14, 3), createScriptedStep("R", .13, .26, -14, -12, -26, 5)],
  onTheRun: 0,
  reach: [bodyHelper99(1, .95)],
  suits: (first, second) => (.7 + 1.1 * second.quirk("drag") + .9 * first.oppNear) * bodyHelper87(first)
});
const bodySettings43 = {
  hip: [0, -8, -1],
  pel: [12, 0, 0],
  sp: [8, 0, 0],
  hd: [6, 0, 0],
  R: [46, 20, -10, 66],
  L: [46, 20, -10, 66],
  rw: [20, -10, 0],
  lw: [20, -10, 0],
  rf: [6, -28],
  lf: [6, -28]
};
// Build the 0.42 s fumble over the shared base pose with a default change from shock to grit at 0.30 s before applying the variant’s options.
const buildFumbleMove = (variant, poseChannels, overrides = {}) => ({
  clip: createChannelClip(`fumble:${variant}`, fumbleWindow.dur, poseChannels, {
    base: bodySettings43
  }),
  rise: 10,
  face: [[0, "shock"], [.3, "grit"]],
  ...overrides
});
const bodyResult24 = buildFumbleMove("juggle", {
  hip: [[0, [0, -8, -1]], [.1, [-1, -3, 0]], [.21, [2, -5, 1]], [.32, [-1, -3, 2]], [.42, [0, -11, 0]], [.5, [0, -8, 0]]],
  pel: [[0, [10, 0, 0]], [.1, [2, -8, 4]], [.22, [2, 10, -5]], [.33, [6, -8, 3]], [.5, [14, 0, 0]]],
  sp: [[0, [6, 0, 0]], [.11, [-6, -12, 7]], [.23, [-8, 14, -8]], [.34, [0, -10, 4]], [.44, [16, 0, 0]], [.5, [9, 0, 0]]],
  hd: [[0, [8, 0, 0]], [.12, [-8, 0, 0]], [.32, [-14, 0, 0]], [.5, [4, 0, 0]]],
  R: [[0, [50, 20, -10, 70]], [.09, [112, 12, -8, 54], "out"], [.19, [70, 24, -10, 92]], [.31, [136, 10, -6, 28], "out"], [.42, [70, 34, 0, 50]], [.5, [34, 28, 0, 60]]],
  L: [[0, [54, 20, -10, 70]], [.09, [66, 24, -10, 94]], [.2, [126, 10, -8, 42], "out"], [.31, [80, 26, -10, 86]], [.43, [56, 40, 0, 48]], [.5, [34, 28, 0, 58]]],
  rw: [[0, [-30, -20, 0]], [.09, [-40, -40, 0]], [.31, [-20, -30, 0]], [.5, [20, 0, 0]]],
  lw: [[0, [-30, -20, 0]], [.2, [-40, -40, 0]], [.5, [20, 0, 0]]]
}, {
  steps: [createScriptedStep("R", .1, .22, -12, 8, -6, 5), createScriptedStep("L", .22, .34, 12, 12, 8, 5)],
  reach: [...buildHandReachWindow(1, .02, .24, "ball", .5, .1), ...buildHandReachWindow(0, .12, .36, "ball", .5, .1)]
});
const bodyResult25 = buildFumbleMove("tips", {
  hip: [[0, [0, -9, 0]], [.13, [-5, -16, 9], "out"], [.27, [-5, -15, 9]], [.4, [-1, -11, 3]], [.5, [0, -8, 0]]],
  pel: [[0, [14, 0, 0]], [.13, [36, 16, -8]], [.28, [34, 18, -8]], [.42, [19, 4, 0]], [.5, [14, 0, 0]]],
  sp: [[0, [10, -6, 0]], [.14, [24, 24, -10]], [.29, [20, 26, -10]], [.44, [13, 6, 0]], [.5, [9, 0, 0]]],
  hd: [[0, [6, 0, 0]], [.15, [-16, 0, 0]], [.3, [-14, 0, 0]], [.5, [0, 0, 0]]],
  R: [[0, [50, 30, -10, 60]], [.12, [128, 14, -6, 5], "whip"], [.27, [124, 18, -4, 8]], [.4, [64, 32, 0, 48]], [.5, [30, 28, 0, 60]]],
  rf: [[0, [6, -28]], [.14, [0, -34]], [.24, [40, 0]], [.5, [24, -6]]],
  rc: [[0, [0, 0]], [.13, [6, 16]], [.3, [4, 12]], [.5, [0, 0]]],
  L: [[0, [44, 30, -10, 70]], [.14, [-36, 52, 0, 26]], [.29, [-44, 46, 0, 22]], [.42, [4, 38, 0, 44]], [.5, [26, 28, 0, 58]]]
}, {
  steps: [createScriptedStep("R", .02, .15, -9, 34, -4, 6), createScriptedStep("L", .14, .4, 10, 26, 6, 15, 40)],
  reach: buildHandReachWindow(1, .03, .3, "ball", .6),
  suits: value => .8 + 1.4 * motionSmoothstep(2, 5, value.speed)
});
const bodyResult26 = buildFumbleMove("clap", {
  hip: [[0, [0, -9, 1]], [.08, [0, -13, -1], "out"], [.26, [0, -8, -4]], [.4, [0, -7, -3]], [.5, [0, -8, 0]]],
  pel: [[0, [14, 0, 0]], [.09, [20, 0, 0]], [.28, [4, 0, 0]], [.5, [13, 0, 0]]],
  sp: [[0, [10, 0, 0]], [.1, [22, 0, 0]], [.29, [6, 0, 0]], [.5, [9, 0, 0]]],
  hd: [[0, [4, 0, 0]], [.1, [16, 0, 0]], [.3, [22, 10, 4]], [.42, [14, -20, 0]], [.5, [2, 0, 0]]],
  look: [[0, 1], [.1, .1], [.34, .1], [.5, 1]],
  R: [[0, [70, 40, -10, 40]], [.07, [82, -6, -26, 52], "whip"], [.18, [76, -2, -20, 58]], [.31, [46, 40, 34, 74]], [.42, [40, 46, 36, 66]], [.5, [26, 32, 6, 60]]],
  L: [[0, [70, 40, -10, 40]], [.07, [82, -6, -26, 52], "whip"], [.18, [76, -2, -20, 58]], [.33, [46, 40, 34, 74]], [.42, [40, 46, 36, 66]], [.5, [26, 32, 6, 60]]],
  rw: [[0, [10, 0, 0]], [.18, [10, 0, 0]], [.31, [-70, -10, 0]], [.5, [10, 0, 0]]],
  lw: [[0, [10, 0, 0]], [.18, [10, 0, 0]], [.33, [-70, -10, 0]], [.5, [10, 0, 0]]]
}, {
  steps: [createScriptedStep("L", .2, .34, 11, -6, 10, 4)],
  suits: (first, second) => (.5 + .8 * second.quirk("clap")) * (.4 + .6 * bodyHelper87(first))
});
const bodyHelper100 = (x, y, z = {}) => ({
  clip: createChannelClip(`land:${x}`, landingWindow.dur, y, {
    base: {
      hip: [0, -7, 0],
      pel: [14, 2, 0],
      sp: [9, 0, 0],
      hd: [0, 0, 0],
      R: [30, 48, 0, 48],
      L: [32, 50, 0, 46]
    }
  }),
  onTheRun: .6,
  rise: 9,
  ...z
});
const bodyResult27 = bodyHelper100("soft", {
  hip: [[0, [0, -7, 0]], [.07, [0, -11, -1], "out"], [.16, [0, -7, 0]]],
  pel: [[0, [14, 2, 0]], [.07, [19, 2, 0]], [.16, [12, 0, 0]]],
  sp: [[0, [9, 0, 0]], [.08, [14, 0, 0]], [.16, [8, 0, 0]]],
  R: [[0, [30, 48, 0, 48]], [.08, [24, 56, 0, 40]], [.16, [18, 34, 0, 44]]],
  L: [[0, [32, 50, 0, 46]], [.08, [28, 58, 0, 38]], [.16, [22, 32, 0, 44]]]
});
const bodyResult28 = bodyHelper100("heavy", {
  hip: [[0, [0, -9, 0]], [.08, [0, -17, -3], "out"], [.16, [0, -13, -2]]],
  pel: [[0, [16, 0, 0]], [.08, [28, 0, 0]], [.16, [24, 0, 0]]],
  sp: [[0, [8, 0, 0]], [.09, [20, 0, 0]], [.16, [17, 0, 0]]],
  R: [[0, [34, 60, 0, 40]], [.09, [16, 72, 0, 32]], [.16, [14, 52, 0, 44]]],
  L: [[0, [34, 60, 0, 40]], [.09, [18, 74, 0, 30]], [.16, [16, 54, 0, 42]]]
}, {
  suits: (first, second) => .4 + 1.6 * second.style.heavy
});
const bodyResult29 = bodyHelper100("swirl", {
  hip: [[0, [0, -6, 0]], [.08, [3, -10, -1], "out"], [.16, [2, -8, 0]]],
  pel: [[0, [10, 10, 2]], [.08, [14, 22, 5]], [.16, [12, 16, 3]]],
  sp: [[0, [6, -6, -2]], [.09, [8, -14, -4]], [.16, [7, -8, -2]]],
  R: [[0, [70, 60, 0, 40]], [.09, [52, 74, 0, 34]], [.16, [34, 50, 0, 44]]],
  L: [[0, [10, 40, 0, 50]], [.09, [-14, 46, 0, 44]], [.16, [-6, 34, 0, 46]]]
}, {
  suits: (first, second) => .3 + .9 * second.quirk("swirl")
});
const bodyTable21 = [...bodyTable20.map(item => ({
  ...item,
  suits: (first, second) => .3 * (item.suits?.(first, second) ?? 1)
})), ...gaitResult7];
const bodyTable22 = [bodyResult20, bodyResult21, bodyResult22, bodyResult23, ...gaitHelper17(bodyResult22, 3), ...gaitHelper17(bodyResult21, 2.5)];
const bodyTable23 = [bodyResult24, bodyResult25, bodyResult26];
const bodyTable24 = [bodyResult27, bodyResult28, bodyResult29];
const bodyResult30 = new Float64Array(poseSize).fill(1, leftArm, leftArm + 2 * armChannels);
const bodyHelper101 = (x, y, z, w) => {
  const value = keyframedClip("arms", x, y, {});
  const float64Array = new Float64Array(poseSize);
  return (first, second) => {
    const value2 = motionSmoothstep(z, w, second);
    if (value2 > 0) {
      sampleKeyframes(value, second, float64Array);
      blendPose(first, float64Array, value2, bodyResult30);
    }
  };
};
const bodyHelper102 = (first, callback) => (first2, second) => {
  first?.(first2, second);
  callback(first2, second);
};
const bodyLimit15 = .36;
const bodySettings44 = {
  a: {
    id: "rollA",
    from: .36,
    hands: .72,
    back: 1.06,
    feet: 1.4,
    up: 1.74,
    off: .52,
    down: 1.44,
    end: 2.14
  },
  b: {
    id: "rollB",
    from: .37,
    hands: .78,
    back: 1.12,
    feet: 1.42,
    up: 1.76,
    off: .57,
    down: 1.44,
    end: 2.2
  },
  c: {
    id: "rollC",
    from: .34,
    hands: .68,
    back: 1.05,
    feet: 1.36,
    up: 1.68,
    off: .6,
    down: 1.45,
    end: 2.06
  }
};
// Align both hands with the 0.28 s grab, find the take’s departure and landing in 5 ms steps for the free and look channels, and carry the roll 0.36 s beyond the action.
function buildDiveAndRollMove(clipName, rollMarkers, mirrorTake, scoreSuitability, shapeAtSourceTime) {
  const {
    dur: actionDuration,
    grabAt: grabTime
  } = diveWindow;
  const secondsAfterGrab = actionDuration - grabTime;
  const backTime = grabTime + secondsAfterGrab * .32;
  const rollThroughTime = grabTime + secondsAfterGrab * .58;
  const feetTime = grabTime + secondsAfterGrab * .7;
  const durationWithTail = actionDuration + bodyLimit15;
  const rollTake = contactsHelper1(rollMarkers.id, [[rollMarkers.from, 0], [rollMarkers.hands, grabTime], [rollMarkers.back, backTime], [rollMarkers.back + .2, rollThroughTime], [rollMarkers.feet, feetTime], [rollMarkers.up, actionDuration], [rollMarkers.end, durationWithTail]], mirrorTake);
  const findActionTime = value => {
    let result = 0;
    for (; result < actionDuration && rollTake.at(result) < value;) {
      result += .005;
    }
    return result;
  };
  const departureTime = findActionTime(rollMarkers.off);
  const landingTime = findActionTime(rollMarkers.down);
  return {
    clip: Object.assign(contactsHelper2(clipName, durationWithTail, rollTake, {
      base: {
        rf: [8, -26],
        lf: [8, -26],
        look: 1
      },
      keys: [keyframe(0, {
        free: 0,
        look: 1
      }), keyframe(Math.max(.03, departureTime - .03), {
        free: 0
      }), keyframe(departureTime + .03, {
        free: 1
      }), keyframe(grabTime + .06, {
        look: .4
      }), keyframe(grabTime + .14, {
        look: 0
      }), keyframe(landingTime, {
        free: 1,
        look: 0
      }), keyframe(landingTime + .03, {
        free: .5
      }), keyframe(landingTime + .12, {
        look: 1
      }), keyframe(Math.min(landingTime + .24, durationWithTail - .04), {
        free: 0
      }), keyframe(durationWithTail, {
        look: 1
      })],
      shape: bodyHelper102(shapeAtSourceTime && ((first, second) => shapeAtSourceTime(first, rollTake.at(second))), bodyHelper101(durationWithTail, [keyframe(0, {
        R: [104, 12, -10, 30],
        L: [98, 14, -10, 34],
        rw: [6, -20, 0],
        lw: [6, -20, 0],
        rf: [6, -26],
        lf: [6, -26]
      }), keyframe(grabTime, {
        R: [112, 6, -8, 30],
        L: [108, 8, -8, 32],
        rw: [4, -10, 0],
        lw: [4, -10, 0]
      }), keyframe(grabTime + .06, {
        R: [84, 4, -26, 86],
        L: [84, 6, -28, 84]
      }), keyframe(grabTime + .13, {
        R: [50, 2, -44, 108],
        L: [50, 6, -48, 106],
        rw: [12, 6, 0],
        lw: [10, 4, 0]
      }), keyframe(feetTime, {
        R: [36, 6, -44, 112],
        L: [44, 8, -52, 108],
        rw: [16, 8, 0],
        lw: [12, 4, 0]
      }), keyframe(actionDuration, {
        R: [20, 20, -24, 98],
        L: [38, 12, -44, 98],
        rw: [20, 0, 0],
        lw: [20, 0, 0]
      }), keyframe(durationWithTail, {
        R: [12, 26, -14, 90],
        L: [32, 16, -40, 90],
        rw: [20, 0, 0],
        lw: [20, 0, 0]
      })], grabTime * .45, grabTime))
    }), {
      dur: actionDuration
    }),
    take: rollTake,
    track: compileBallPath([heldBallKey(0, "r2"), heldBallKey(actionDuration, "r2")]),
    planted: true,
    tail: bodyLimit15,
    rise: 9,
    live: .2,
    face: "grit",
    vary: {
      pose: .3,
      time: .3
    },
    beats: [grabTime, landingTime],
    reach: [...buildHandReachWindow(1, .06, grabTime + .12, "ball", .9), ...buildHandReachWindow(0, .06, grabTime + .12, "ball", .75)],
    suits: scoreSuitability
  };
}
const bodyHelper103 = (first, second) => {
  const value = motionSmoothstep(1.16, 1.34, second) * motionSmoothstep(1.72, 1.52, second);
  if (value > 0) {
    [48, 34, 26, 138].forEach((item, index) => {
      first[leftLeg + index] += (item - first[leftLeg + index]) * value * .85;
    });
  }
};
const bodyHelper104 = value => motionSmoothstep(1.5, 4.5, value.speed);
const bodyTable25 = [buildDiveAndRollMove("dive:over", bodySettings44.a, false, (first, second) => .4 + 1.6 * bodyHelper104(first)), buildDiveAndRollMove("dive:round", bodySettings44.b, false, value => .4 + 1.6 * bodyHelper104(value)), buildDiveAndRollMove("dive:quick", bodySettings44.c, false, value => .8 + 1.2 * bodyHelper104(value), bodyHelper103)];
// Optionally stretch the seated part of a fall, cue pain 0.04 s before impact and grit at the retimed feet marker, and keep any recording time beyond the action as a recovery tail.
function buildFallAndRecoveryMove(clipName, fallMarkers, actionTiming, mirrorTake, overrides = {}, shapePose) {
  const recordingEnd = fallMarkers.end;
  const {
    off: departureTime,
    sits: seatedSourceTimes,
    slow: slowedActionTimes
  } = fallMarkers;
  const impactTime = actionTiming.downAt;
  const feetTime = slowedActionTimes?.[2] ?? fallMarkers.feet;
  const fallTake = contactsHelper1(fallMarkers.id, [[0, 0], ...(seatedSourceTimes && slowedActionTimes ? [[impactTime + .1, impactTime + .1], [seatedSourceTimes[0], slowedActionTimes[0]], [seatedSourceTimes[1], slowedActionTimes[1]], [fallMarkers.feet, feetTime]] : []), [recordingEnd, recordingEnd]], mirrorTake);
  return {
    clip: Object.assign(contactsHelper2(clipName, recordingEnd, fallTake, {
      base: {
        rf: [14, -20],
        lf: [14, -20]
      },
      keys: [keyframe(0, {
        free: 0,
        look: .6,
        rf: [14, -20],
        lf: [14, -20]
      }), keyframe(departureTime, {
        free: 0
      }), keyframe(departureTime + .07, {
        free: 1
      }), keyframe(impactTime - .1, {
        look: 0,
        rf: [4, -34],
        lf: [4, -34]
      }), keyframe(impactTime + .3, {
        rf: [20, -10],
        lf: [20, -10]
      }), keyframe(feetTime - .3, {
        look: 0,
        rf: [8, -26],
        lf: [8, -26]
      }), keyframe(feetTime, {
        free: 1,
        look: .3
      }), keyframe(feetTime + .03, {
        free: .5
      }), keyframe(feetTime + .22, {
        free: 0
      }), keyframe(feetTime + .4, {
        look: 1
      }), keyframe(recordingEnd, {
        look: 1,
        rf: [22, 0],
        lf: [22, 0]
      })],
      shape: shapePose
    }), {
      dur: Math.min(recordingEnd, actionTiming.dur)
    }),
    take: fallTake,
    planted: true,
    sets: actionTiming === brokenAnkles ? 12 : 15,
    tail: Math.max(0, recordingEnd - actionTiming.dur),
    rise: 9,
    live: .15,
    face: [[0, "shock"], [impactTime - .04, "pain"], [feetTime, "grit"]],
    vary: {
      pose: .25,
      time: .15
    },
    beats: [impactTime, feetTime],
    ...overrides
  };
}
const bodyHelper105 = (first, second) => {
  const value = motionSmoothstep(.62, .72, second) * motionSmoothstep(1.12, .94, second);
  if (value > 0) {
    for (const item of [leftLeg, rightLeg]) {
      first[item + 4] += (Math.max(first[item + 4], 24) - first[item + 4]) * value;
    }
  }
};
const bodyTable26 = [buildFallAndRecoveryMove("ankles:seat", {
  id: "aA",
  off: .05,
  feet: 1.45,
  end: 2.25,
  sits: [.84, 1.12],
  slow: [.78, 1.34, 1.58]
}, brokenAnkles, false, {
  suits: value => 1.2 - .4 * value.big
}), buildFallAndRecoveryMove("ankles:slip", {
  id: "aB",
  off: .06,
  feet: 1.42,
  end: 2.27
}, brokenAnkles, false, {
  suits: () => 1.2
}), buildFallAndRecoveryMove("ankles:trip", {
  id: "aC",
  off: .05,
  feet: 1.6,
  end: 2.52
}, brokenAnkles, false, {
  suits: value => .9 + 1.2 * value.big
}), buildFallAndRecoveryMove("ankles:knees", {
  id: "aD",
  off: .08,
  feet: 1.75,
  end: 2.39
}, brokenAnkles, false, {
  suits: (first, second) => (.9 + .4 * first.speed / 4) * (1 - .8 * second.style.heavy)
}, bodyHelper105)];
const bodyTable27 = [buildFallAndRecoveryMove("knocked:fold", {
  id: "kA",
  off: .06,
  feet: 1.65,
  end: 2.59,
  sits: [1.2, 1.42],
  slow: [1.06, 1.62, 1.84]
}, knockedDown, false, {
  suits: value => 1 - .4 * value.big
}), buildFallAndRecoveryMove("knocked:flat out", {
  id: "kB",
  off: .06,
  feet: 1.75,
  end: 2.74
}, knockedDown, false, {
  suits: value => 1 + .6 * value.big
}), buildFallAndRecoveryMove("knocked:shoulder", {
  id: "kC",
  off: .06,
  feet: 1.65,
  end: 2.59,
  sits: [1.18, 1.4],
  slow: [1.04, 1.6, 1.84]
}, knockedDown, false, {
  suits: value => 1 - .3 * value.big
}), buildFallAndRecoveryMove("knocked:turned", {
  id: "kD",
  off: .06,
  feet: 1.7,
  end: 2.34
}, knockedDown, false, {
  suits: value => 1.1 - .5 * value.high
}), buildFallAndRecoveryMove("knocked:over", {
  id: "kE",
  off: .05,
  feet: 1.55,
  end: 2.19
}, knockedDown, false, {
  suits: value => value.big > .35 ? .4 + 1.6 * value.big : .08 + value.fire * .4
}), buildFallAndRecoveryMove("knocked:slide", {
  id: "kF",
  off: .06,
  feet: 1.55,
  end: 2.43,
  sits: [.97, 1.2],
  slow: [.96, 1.47, 1.69]
}, knockedDown, false, {
  suits: value => 1 - .5 * value.big
})];
// Lower the hips from 0.04 to 0.24 s, ease the offset away from 0.36 to 0.80 s and keep 0.30 s of planted recovery beyond the stumble.
function buildPlantedStumbleMove(variant, recordingId, hipDrop, overrides) {
  const durationWithTail = stumbleWindow.dur + .3;
  const stumbleTake = contactsHelper1(recordingId, [[0, 0], [durationWithTail, durationWithTail]]);
  return {
    clip: Object.assign(contactsHelper2(`stumble:${variant}`, durationWithTail, stumbleTake, {
      base: {
        rf: [8, -28],
        lf: [8, -28]
      },
      keys: [keyframe(0, {
        look: .4
      }), keyframe(.1, {
        look: 0
      }), keyframe(.42, {
        look: .3
      }), keyframe(.66, {
        look: 1
      }), keyframe(durationWithTail, {
        look: 1,
        rf: [22, -4],
        lf: [22, -4]
      })],
      shape: (first, second) => {
        first[hipY] -= hipDrop * motionSmoothstep(.04, .24, second) * motionSmoothstep(.8, .36, second);
      }
    }), {
      dur: stumbleWindow.dur
    }),
    take: stumbleTake,
    planted: true,
    sets: 13,
    tail: durationWithTail - stumbleWindow.dur,
    rise: 14,
    live: .15,
    face: [[0, "shock"], [.4, "grit"]],
    vary: {
      pose: .35,
      time: .2
    },
    ...overrides
  };
}
const bodyTable28 = [buildPlantedStumbleMove("back", "sA", 8, {
  suits: value => 1.3 * bodyHelper87(value) + .1
}), buildPlantedStumbleMove("low", "sB", 6, {
  suits: value => 1.2 * bodyHelper87(value) + .1
}), buildPlantedStumbleMove("side", "sC", 5, {
  suits: value => 1.4 * bodyHelper87(value) + .1
}), buildPlantedStumbleMove("turned", "sD", 5, {
  suits: value => 1.1 * bodyHelper87(value) + .1
})];
// Fit 0.84 s of recorded motion into the 0.80 s stumble without planting the feet, easing the hip drop away by 0.74 s and allowing the variant to replace the face cues.
function buildRunningStumbleMove(variant, recordingId, hipDrop, overrides) {
  const actionDuration = stumbleWindow.dur;
  const stumbleTake = contactsHelper1(recordingId, [[0, 0], [actionDuration, actionDuration + .04]].map(([item, item2]) => [item2, item]));
  return {
    clip: contactsHelper2(`stumble:${variant}`, actionDuration, stumbleTake, {
      base: {
        rf: [8, -28],
        lf: [8, -28]
      },
      keys: [keyframe(0, {
        look: .4
      }), keyframe(.1, {
        look: .1
      }), keyframe(.4, {
        look: .4
      }), keyframe(.66, {
        look: 1
      }), keyframe(actionDuration, {
        look: 1,
        rf: [30, 0],
        lf: [30, 0]
      })],
      shape: (first, second) => {
        first[hipY] -= hipDrop * motionSmoothstep(.02, .24, second) * motionSmoothstep(.74, .36, second);
      }
    }),
    planted: false,
    sets: 12,
    rise: 12,
    live: .15,
    face: [[0, "shock"], [.4, "grit"]],
    vary: {
      pose: .35,
      time: .2
    },
    ...overrides
  };
}
const bodyHelper106 = value => motionSmoothstep(2.4, 3.8, value.speed);
const bodyTable29 = [buildRunningStumbleMove("pitch", "rA", 11, {
  suits: value => 2 * bodyHelper106(value),
  face: "grit"
}), buildRunningStumbleMove("bump", "rB", 7, {
  suits: value => 2 * bodyHelper106(value)
}), buildRunningStumbleMove("heels", "rC", 6, {
  suits: value => 1.7 * bodyHelper106(value)
})];
// Match the blocked finisher’s pain cue to the 0.46 s beat, switch to grit at 0.90 s and preserve a planted 0.30 s tail after the 1.15 s reaction.
function buildStuffedReactionMove(variant, recordingId, scoreSuitability) {
  const durationWithTail = stuffedWindow.dur + .3;
  const reactionTake = contactsHelper1(recordingId, [[0, 0], [durationWithTail, durationWithTail]]);
  return {
    clip: Object.assign(contactsHelper2(`stuffed:${variant}`, durationWithTail, reactionTake, {
      base: {
        rf: [8, -28],
        lf: [8, -28]
      },
      keys: [keyframe(0, {
        look: .6
      }), keyframe(.12, {
        look: 0
      }), keyframe(.6, {
        look: .1
      }), keyframe(1, {
        look: 1
      }), keyframe(durationWithTail, {
        look: 1,
        rf: [22, -4],
        lf: [22, -4]
      })]
    }), {
      dur: stuffedWindow.dur
    }),
    take: reactionTake,
    planted: true,
    tail: durationWithTail - stuffedWindow.dur,
    rise: 14,
    live: .15,
    face: [[0, "shock"], [.46, "pain"], [.9, "grit"]],
    vary: {
      pose: .35,
      time: .2
    },
    beats: [.46],
    suits: scoreSuitability
  };
}
const bodyTable30 = [buildStuffedReactionMove("back", "bA", () => 1), buildStuffedReactionMove("turned", "bB", () => 1), buildStuffedReactionMove("deep", "bC", value => .7 + .5 * motionSmoothstep(.5, .9, value.high))];
// Return the contact pools cached per athlete, with persona-specific sky blocks and a fixed order of four planted then three running stumbles for the action selector.
const buildContactMovePools = persona => ({
  steal: bodyHelper88(),
  shove: bodyHelper90(),
  block: bodyHelper89(),
  skyblock: bodyHelper73(persona),
  catch: bodyTable21,
  pickup: bodyTable22,
  land: bodyTable24,
  fumble: bodyTable23,
  dive: bodyTable25,
  stumble: [...bodyTable28, ...bodyTable29],
  ankles: bodyTable26,
  knocked: bodyTable27,
  stuffed: bodyTable30
});
const bodyHelper107 = value => [keyframe(bodyHelper2(value, .4), {
  pel: [-6, -4, 3]
}), keyframe(bodyHelper2(value, .95), {
  pel: [-13, -14, 4]
}), keyframe(value.T, {
  pel: [6, 5, 0]
}), keyframe(value.C + .03, {
  pel: [14, 12, 0]
}), keyframe(bodyHelper2(value, .5), {
  sp: [-12, -18, -3]
}), keyframe(value.S + .02, {
  sp: [-18, -30, -5]
}), keyframe(value.C - .005, {
  sp: [14, 10, 3]
}), keyframe(value.C + .05, {
  sp: [22, 18, 4]
}), ...bodyHelper15(value, {
  R: [168, 46, 18, 96],
  rw: [74, -34, 0],
  rc: [14, -8],
  rf: [10, -18]
}, [168, 16, 6, 34], {
  R: [142, 6, 0, 14],
  rw: [60, 24, 0],
  rc: [8, 6]
})];
const bodyHelper108 = value => [keyframe(bodyHelper2(value, .5), {
  pel: [14, -3, 0]
}), keyframe(bodyHelper2(value, .95), {
  pel: [20, -6, 0]
}), keyframe(value.T, {
  pel: [2, 4, 0]
}), keyframe(value.C, {
  pel: [-4, 8, 0]
}), keyframe(bodyHelper2(value, .55), {
  sp: [22, -4, 0]
}), keyframe(value.S + .01, {
  sp: [30, -10, 0]
}), keyframe(value.C - .03, {
  sp: [2, 8, 2]
}), keyframe(value.C + .03, {
  sp: [4, 14, 3]
}), ...bodyHelper15(value, {
  R: [102, 14, -10, 108],
  rw: [78, -34, 0],
  rc: [8, 8],
  rf: [10, -18]
}, [158, 12, 2, 40], {
  R: [150, 6, 0, 10],
  rw: [60, 26, 0],
  rc: [14, 4]
})];
const bodyHelper109 = value => [keyframe(bodyHelper2(value, .45), {
  pel: [-4, -22, 5]
}), keyframe(value.S - .01, {
  pel: [-8, -30, 8]
}), keyframe(value.C - .03, {
  pel: [8, 2, 0]
}), keyframe(value.C + .03, {
  pel: [12, 14, -2]
}), keyframe(bodyHelper2(value, .55), {
  sp: [-8, -26, -8]
}), keyframe(value.S + .02, {
  sp: [-14, -36, -13]
}), keyframe(value.C - .005, {
  sp: [12, 8, 4]
}), keyframe(value.C + .05, {
  sp: [18, 20, 7]
}), ...bodyHelper15(value, {
  R: [78, 108, 32, 22],
  rw: [40, -36, 0],
  rf: [10, -20],
  rc: [14, -8]
}, [150, 50, 14, 14], {
  R: [146, 8, 0, 10],
  rw: [60, 26, 0],
  rc: [10, 6]
})];
const bodyHelper110 = value => [keyframe(bodyHelper2(value, .5), {
  pel: [-2, 4, 3]
}), keyframe(value.S + .02, {
  pel: [-5, -4, 5]
}), keyframe(value.C, {
  pel: [5, 6, 2]
}), keyframe(bodyHelper2(value, .6), {
  sp: [-6, -8, 4]
}), keyframe(value.S + .04, {
  sp: [-8, -12, 8]
}), keyframe(value.C + .02, {
  sp: [8, 6, 6]
}), keyframe(bodyHelper3(value, .7), {
  R: [156, 16, 2, 36],
  rw: [82, -34, 0],
  rc: [12, 2]
}), keyframe(value.S + .02, {
  R: [174, 14, 4, 10],
  rf: [10, -18],
  rc: [18, 0]
}), keyframe(value.C, {
  R: [148, 6, 0, 8],
  rw: [64, 34, 0],
  rc: [14, 4]
})];
const bodyHelper111 = value => [keyframe(bodyHelper2(value, .5), {
  pel: [6, 14, -4]
}), keyframe(value.S, {
  pel: [0, 24, -8]
}), keyframe(value.C - .02, {
  pel: [8, 2, 2]
}), keyframe(value.C + .03, {
  pel: [14, -6, 4]
}), keyframe(bodyHelper2(value, .55), {
  sp: [8, 20, 6]
}), keyframe(value.S + .02, {
  sp: [2, 32, 12]
}), keyframe(value.C, {
  sp: [16, 4, -4]
}), keyframe(value.C + .05, {
  sp: [22, -8, -6]
}), keyframe(value.K + .03, {
  R: [122, -22, -42, 92],
  rw: [70, -30, 0],
  rf: [10, -18],
  rc: [10, 12]
}), ...bodyHelper15(value, {}, [164, -2, -8, 40], {
  R: [146, 8, 0, 12],
  rw: [60, 28, 0],
  rc: [10, 6]
})];
const bodyHelper112 = value => [{
  g: 0,
  main: bodyHelper107,
  legs: bodyHelper54(value, {
    mass: bodyHelper23,
    spring: bodyHelper19,
    quiet: bodyHelper18,
    show: bodyHelper18
  }),
  arm: bodyHelper54(value, {
    mass: bodyHelper39,
    spring: bodyHelper37,
    quiet: bodyHelper40,
    show: bodyHelper37
  })
}, {
  g: 1,
  main: bodyHelper108,
  legs: bodyHelper54(value, {
    mass: bodyHelper23,
    spring: bodyHelper20,
    quiet: bodyHelper20,
    show: bodyHelper55(value, "legs", [bodyHelper20, bodyHelper26])
  }),
  arm: bodyHelper41
}, {
  g: 2,
  main: bodyHelper109,
  legs: bodyHelper17(bodyHelper54(value, {
    mass: bodyHelper18,
    spring: bodyHelper19,
    quiet: bodyHelper18,
    show: bodyHelper22
  })),
  arm: bodyHelper38
}, {
  g: 0,
  main: bodyHelper110,
  legs: bodyHelper54(value, {
    mass: bodyHelper18,
    spring: bodyHelper25,
    quiet: bodyHelper24,
    show: bodyHelper25
  }),
  arm: bodyHelper54(value, {
    mass: bodyHelper40,
    spring: bodyHelper43,
    quiet: bodyHelper39,
    show: bodyHelper43
  })
}, {
  g: 1,
  main: bodyHelper107,
  legs: bodyHelper21,
  arm: bodyHelper54(value, {
    mass: bodyHelper41,
    spring: bodyHelper38,
    quiet: bodyHelper38,
    show: bodyHelper43
  })
}, {
  g: 2,
  main: bodyHelper111,
  legs: bodyHelper17(bodyHelper54(value, {
    mass: bodyHelper23,
    spring: bodyHelper22,
    quiet: bodyHelper24,
    show: bodyHelper19
  })),
  arm: bodyHelper37,
  ball: value2 => [heldBallKey(0, "r2"), heldBallKey(value2.S, "r"), heldBallKey(value2.D, "r")]
}];
const bodyHelper113 = value => [keyframe(bodyHelper2(value, .4), {
  pel: [-5, -8, 4]
}), keyframe(value.S, {
  pel: [-12, -20, 8]
}), keyframe(value.C - .03, {
  pel: [10, 2, 0]
}), keyframe(value.C + .03, {
  pel: [16, 8, -2]
}), keyframe(bodyHelper2(value, .5), {
  sp: [-8, -18, -8]
}), keyframe(value.S + .02, {
  sp: [-14, -34, -13]
}), keyframe(value.C - .005, {
  sp: [18, 4, 4]
}), keyframe(value.C + .05, {
  sp: [26, 10, 4]
}), keyframe(value.K, {
  L: [152, -30, -40, 88],
  lw: [50, -10, 0],
  lc: [14, 12]
}), keyframe(value.T, {
  L: [170, 4, -6, 38]
}), ...bodyHelper15(value, {
  R: [174, 44, 20, 104],
  rw: [74, -30, 0],
  rc: [14, -10]
}, [170, 14, 4, 38], bodyHelper12([142, 4, 0, 16], [60, 26, 0], [8, 6]))];
const bodyHelper114 = value => [keyframe(bodyHelper2(value, .45), {
  pel: [-8, 0, 0]
}), keyframe(value.S, {
  pel: [-19, 0, 0]
}), keyframe(value.C - .03, {
  pel: [12, 0, 0]
}), keyframe(value.C + .03, {
  pel: [21, 0, 0]
}), keyframe(bodyHelper2(value, .55), {
  sp: [-14, 0, 0]
}), keyframe(value.S + .02, {
  sp: [-27, 0, 0]
}), keyframe(value.C - .005, {
  sp: [20, 0, 0]
}), keyframe(value.C + .05, {
  sp: [30, 0, 0]
}), ...bodyHelper15(value, bodyHelper12([196, 20, 8, 112], [70, -20, 0], [12, -10]), [178, 12, 4, 44], bodyHelper12([140, 4, 0, 16], [60, 28, 0], [8, 8]), true)];
const bodyHelper115 = value => [keyframe(bodyHelper2(value, .45), {
  pel: [8, -8, -2]
}), keyframe(value.S, {
  pel: [20, -10, -4]
}), keyframe(value.C - .02, {
  pel: [8, 0, 0]
}), keyframe(value.C + .03, {
  pel: [12, 6, 0]
}), keyframe(bodyHelper2(value, .5), {
  sp: [-12, -10, 0]
}), keyframe(value.S + .02, {
  sp: [-20, -12, -2]
}), keyframe(value.C, {
  sp: [12, 2, 0]
}), keyframe(value.C + .05, {
  sp: [22, 6, 0]
}), keyframe(bodyHelper3(value, .6), bodyHelper12([152, 12, -4, 32], [80, -30, 0])), keyframe(value.S + .01, bodyHelper12([182, 14, 4, 12], [80, -36, 0], [16, 0])), keyframe(value.C, bodyHelper12([144, 6, 0, 10], [60, 28, 0], [10, 6]), "hit")];
const bodyHelper116 = value => [keyframe(bodyHelper2(value, .5), {
  pel: [12, 4, 2]
}), keyframe(value.S, {
  pel: [16, 8, 3]
}), keyframe(value.C - .04, {
  pel: [0, 2, 0]
}), keyframe(value.C, {
  pel: [-6, 0, 0]
}), keyframe(bodyHelper2(value, .55), {
  sp: [18, 6, 0]
}), keyframe(value.S + .01, {
  sp: [26, 12, 2]
}), keyframe(value.C - .01, {
  sp: [0, 0, 0]
}), keyframe(value.C + .04, {
  sp: [6, -2, 0]
}), ...bodyHelper15(value, bodyHelper12([112, 26, -8, 108], [70, -34, 0], [8, 8]), [148, 16, 0, 62], bodyHelper12([150, 6, 0, 12], [60, 30, 0], [14, 4]), true)];
const bodyHelper117 = value => [{
  g: 0,
  main: bodyHelper113,
  legs: bodyHelper54(value, {
    mass: bodyHelper23,
    spring: bodyHelper18,
    quiet: bodyHelper18,
    show: bodyHelper22
  })
}, {
  g: 1,
  main: bodyHelper114,
  legs: bodyHelper54(value, {
    mass: bodyHelper23,
    spring: bodyHelper21,
    quiet: bodyHelper21,
    show: bodyHelper26
  })
}, {
  g: 2,
  main: bodyHelper115,
  legs: bodyHelper17(bodyHelper54(value, {
    mass: bodyHelper18,
    spring: bodyHelper19,
    quiet: bodyHelper24,
    show: bodyHelper19
  }))
}, {
  g: 0,
  main: bodyHelper115,
  legs: bodyHelper54(value, {
    mass: bodyHelper24,
    spring: bodyHelper22,
    quiet: bodyHelper25,
    show: bodyHelper25
  })
}, {
  g: 1,
  main: bodyHelper116,
  legs: bodyHelper54(value, {
    mass: bodyHelper20,
    spring: bodyHelper20,
    quiet: bodyHelper20,
    show: bodyHelper20
  })
}, {
  g: 2,
  main: bodyHelper113,
  legs: bodyHelper17(bodyHelper54(value, {
    mass: bodyHelper23,
    spring: bodyHelper21,
    quiet: bodyHelper22,
    show: bodyHelper18
  }))
}];
const bodyHelper118 = value => [keyframe(bodyHelper2(value, .4), {
  pel: [-10, -4, 3]
}), keyframe(bodyHelper2(value, .95), {
  pel: [-22, -10, 4]
}), keyframe(value.C - .035, {
  pel: [8, 6, 0]
}), keyframe(value.C, {
  hip: [unchangedChannel, unchangedChannel, -15]
}), keyframe(value.C + .04, {
  pel: [20, 12, 0]
}), keyframe(bodyHelper2(value, .45), {
  sp: [-16, -14, -3]
}), keyframe(value.S + .01, {
  sp: [-32, -26, -5]
}), keyframe(value.C - .005, {
  sp: [14, 10, 3]
}), keyframe(value.C + .06, {
  sp: [32, 18, 4]
}), ...bodyHelper15(value, {
  R: [206, 32, 16, 116],
  rw: [74, -28, 0],
  rc: [14, -12],
  rf: [10, -18]
}, [176, 14, 4, 34], {
  R: [138, 4, 0, 12],
  rw: [60, 30, 0],
  rc: [8, 8]
})];
const bodyHelper119 = value => [keyframe(bodyHelper2(value, .5), {
  pel: [8, -18, 8]
}), keyframe(value.S, {
  pel: [2, -30, 14]
}), keyframe(value.C - .03, {
  pel: [6, 6, -2]
}), keyframe(value.C, {
  hip: [unchangedChannel, unchangedChannel, -14]
}), keyframe(value.C + .03, {
  pel: [14, 16, -6]
}), keyframe(bodyHelper2(value, .55), {
  sp: [12, -22, -14]
}), keyframe(value.S + .02, {
  sp: [4, -40, -22]
}), keyframe(value.C - .005, {
  sp: [18, 12, 6]
}), keyframe(value.C + .05, {
  sp: [24, 24, 10]
}), ...bodyHelper15(value, {
  R: [158, 76, 38, 116],
  rw: [60, -30, 0],
  rc: [14, -12],
  rf: [10, -18]
}, [172, 22, 8, 36], {
  R: [140, 6, 0, 12],
  rw: [60, 28, 0],
  rc: [8, 8]
})];
const bodyHelper120 = value => [keyframe(bodyHelper2(value, .4), {
  pel: [-6, -26, 4]
}), keyframe(value.S, {
  pel: [-14, -40, 8]
}), keyframe(value.C - .035, {
  pel: [8, 0, 0]
}), keyframe(value.C, {
  hip: [unchangedChannel, unchangedChannel, -14]
}), keyframe(value.C + .03, {
  pel: [18, 14, -2]
}), keyframe(bodyHelper2(value, .5), {
  sp: [-14, -26, -8]
}), keyframe(value.S + .02, {
  sp: [-24, -42, -14]
}), keyframe(value.C - .005, {
  sp: [18, 8, 5]
}), keyframe(value.C + .05, {
  sp: [26, 22, 8]
}), ...bodyHelper15(value, {
  R: [160, 94, 38, 18],
  rw: [60, -40, 0],
  rf: [10, -20],
  rc: [14, -14]
}, [176, 28, 8, 12], {
  R: [140, 6, 0, 8],
  rw: [60, 30, 0],
  rc: [10, 8]
})];
const bodyHelper121 = value => [{
  g: 0,
  main: bodyHelper118,
  legs: bodyHelper21,
  arm: bodyHelper54(value, {
    mass: bodyHelper39,
    spring: bodyHelper38,
    quiet: bodyHelper38,
    show: bodyHelper38
  }),
  rim: {
    over: .42
  }
}, {
  g: 1,
  main: bodyHelper119,
  legs: bodyHelper54(value, {
    mass: bodyHelper23,
    spring: bodyHelper20,
    quiet: bodyHelper25,
    show: bodyHelper25
  }),
  arm: bodyHelper54(value, {
    mass: bodyHelper41,
    spring: bodyHelper40,
    quiet: bodyHelper37,
    show: bodyHelper37
  }),
  rim: {
    over: .38
  }
}, {
  g: 2,
  main: bodyHelper120,
  legs: bodyHelper17(bodyHelper54(value, {
    mass: bodyHelper18,
    spring: bodyHelper19,
    quiet: bodyHelper19,
    show: bodyHelper19
  })),
  arm: bodyHelper38,
  rim: {
    over: .42
  }
}];
const bodyHelper122 = value => [keyframe(bodyHelper2(value, .35), {
  pel: [6, 60, 5]
}), keyframe(bodyHelper2(value, .8), {
  pel: [2, 124, 3]
}), keyframe(value.C - .05, {
  pel: [-8, 168, 0]
}), keyframe(value.C + .01, {
  pel: [-14, 182, 0]
}), keyframe(bodyHelper2(value, .4), {
  sp: [16, 14, 2],
  look: .6
}), keyframe(value.S - .02, {
  sp: [2, 6, 0],
  look: .15,
  hd: [-20, 0, 0]
}), keyframe(value.C - .01, {
  sp: [-26, 0, 0],
  hd: [-30, 0, 0]
}), keyframe(value.C + .05, {
  sp: [-20, 0, 0]
}), keyframe(bodyHelper3(value, .45), bodyHelper12([76, 12, -26, 98], [40, -14, 0])), ...bodyHelper15(value, bodyHelper12([116, 14, -14, 88], [60, -24, 0]), [172, 12, 0, 34], bodyHelper12([198, 10, 6, 14], [70, 34, 0], [14, -8]), true)];
const bodyHelper123 = value => [keyframe(bodyHelper2(value, .35), {
  pel: [16, 52, 0]
}), keyframe(bodyHelper2(value, .8), {
  pel: [18, 122, 0]
}), keyframe(value.C - .05, {
  pel: [0, 168, 0]
}), keyframe(value.C + .01, {
  pel: [-10, 182, 0]
}), keyframe(bodyHelper2(value, .45), {
  sp: [34, 12, 0],
  look: .3,
  hd: [14, 0, 0]
}), keyframe(value.S, {
  sp: [28, 4, 0],
  look: 0,
  hd: [4, 0, 0]
}), keyframe(value.C - .01, {
  sp: [-20, 0, 0],
  hd: [-32, 0, 0]
}), keyframe(value.C + .05, {
  sp: [-14, 0, 0]
}), keyframe(bodyHelper3(value, .5), bodyHelper12([58, 8, -34, 112], [30, -10, 0])), ...bodyHelper15(value, bodyHelper12([92, 10, -26, 108], [50, -20, 0]), [168, 12, 0, 40], bodyHelper12([196, 10, 6, 14], [70, 36, 0], [14, -8]), true)];
const bodyHelper124 = value => [keyframe(bodyHelper2(value, .35), {
  pel: [0, -64, -6]
}), keyframe(bodyHelper2(value, .8), {
  pel: [-6, -132, -5]
}), keyframe(value.C - .05, {
  pel: [-14, -170, -1]
}), keyframe(value.C + .01, {
  pel: [-18, -182, 0]
}), keyframe(bodyHelper2(value, .4), {
  sp: [-4, -20, -4],
  look: .6
}), keyframe(value.S - .02, {
  sp: [-16, -10, -6],
  look: .15,
  hd: [-20, -10, 0]
}), keyframe(value.C - .01, {
  sp: [-28, 0, 0],
  hd: [-32, 0, 0]
}), keyframe(value.C + .05, {
  sp: [-20, 0, 0]
}), keyframe(bodyHelper3(value, .5), bodyHelper12([148, 16, -6, 44], [70, -24, 0])), keyframe(value.S, bodyHelper12([176, 18, 2, 24], [76, -30, 0], [14, -4])), keyframe(value.C, bodyHelper12([200, 10, 6, 12], [70, 36, 0], [14, -10]), "hit")];
const bodyHelper125 = value => [{
  g: 0,
  main: bodyHelper122,
  turn: 180,
  legs: bodyHelper54(value, {
    mass: bodyHelper23,
    spring: bodyHelper26,
    quiet: bodyHelper24,
    show: bodyHelper26
  })
}, {
  g: 1,
  main: bodyHelper123,
  turn: 180,
  legs: bodyHelper20
}, {
  g: 2,
  main: bodyHelper124,
  turn: -180,
  legs: bodyHelper17(bodyHelper54(value, {
    mass: bodyHelper18,
    spring: bodyHelper21,
    quiet: bodyHelper25,
    show: bodyHelper25
  }))
}];
const bodyHelper126 = value => [keyframe(.31, {
  pel: [-6, 0, 0]
}), keyframe(.43, {
  hip: [0, 4, -2],
  pel: [20, 0, 0]
}), keyframe(value.S + .02, {
  hip: [0, 0, unchangedChannel],
  pel: [-10, 0, 0]
}), keyframe(value.C - .03, {
  pel: [8, 0, 0]
}), keyframe(value.C + .03, {
  pel: [14, 0, 0]
}), keyframe(.32, {
  sp: [-10, 0, 0]
}), keyframe(.46, {
  sp: [30, 0, 0],
  hd: [-12, 0, 0]
}), keyframe(value.S + .04, {
  sp: [-16, 0, 0]
}), keyframe(value.C, {
  sp: [18, 0, 0]
}), keyframe(value.C + .05, {
  sp: [24, 0, 0]
}), keyframe(.3, bodyHelper12([116, 12, -2, 66], [76, -24, 0], [10, 4])), keyframe(.45, bodyHelper12([62, 9, -18, 62], [44, -12, 0], [0, 10])), keyframe(value.C - .115, bodyHelper12([142, 17, 0, 92], [80, -34, 0], [14, 0])), keyframe(value.T, bodyHelper12([170, 12, 0, 50])), keyframe(value.C, bodyHelper12([144, 4, 0, 14], [60, 28, 0], [8, 6]), "hit"), keyframe(.32, {
  ll: [-14, 6, 4, 18],
  la: [44, 0]
}), keyframe(.34, {
  rl: [56, 6, 4, 60],
  ra: [36, 0]
}), keyframe(.44, {
  ll: [108, 9, 4, 14]
}, "out"), keyframe(.455, {
  rl: [114, 10, 4, 14]
}, "out"), keyframe(value.S + .04, {
  ll: [-16, 9, 4, 44]
}), keyframe(value.S + .055, {
  rl: [-4, 9, 4, 54]
}), keyframe(value.C + .01, {
  ll: [30, 12, 4, 44],
  rl: [38, 14, 4, 54],
  la: [30, 0],
  ra: [28, 0]
})];
const bodyHelper127 = value => [keyframe(.31, {
  pel: [-4, 0, 0]
}), keyframe(.43, {
  hip: [0, 6, -1],
  pel: [14, 0, 0]
}), keyframe(value.S + .02, {
  hip: [0, 1, unchangedChannel],
  pel: [-10, 0, 0]
}), keyframe(value.C - .03, {
  pel: [8, 0, 0]
}), keyframe(value.C + .03, {
  pel: [16, 0, 0]
}), keyframe(.32, {
  sp: [-8, 0, 0]
}), keyframe(.46, {
  sp: [32, 0, 0],
  hd: [5, 0, 0],
  look: .3
}), keyframe(value.S + .04, {
  sp: [-20, 0, 0],
  look: 1
}), keyframe(value.C, {
  sp: [20, 0, 0]
}), keyframe(value.C + .05, {
  sp: [28, 0, 0]
}), keyframe(.3, bodyHelper12([110, 16, -2, 74], [76, -24, 0], [10, 4])), keyframe(.45, bodyHelper12([44, 4, -15, 52], [36, -20, 0], [-4, 14])), keyframe(value.C - .115, bodyHelper12([138, 22, 3, 96], [80, -30, 0], [14, -4])), keyframe(value.T, bodyHelper12([170, 14, 2, 54])), keyframe(value.C, bodyHelper12([142, 4, 0, 14], [60, 28, 0], [8, 6]), "hit"), keyframe(.33, {
  ll: [44, 26, 18, 84],
  rl: [50, 26, 18, 88]
}), keyframe(.43, {
  ll: [84, 48, 30, 116],
  la: [16, 0]
}, "out"), keyframe(.45, {
  rl: [80, 50, 30, 112],
  ra: [16, 0]
}, "out"), keyframe(value.S + .02, {
  ll: [38, 34, 20, 104],
  rl: [32, 36, 20, 100]
}), keyframe(value.C + .02, {
  ll: [76, 36, 18, 84],
  rl: [70, 38, 18, 76],
  la: [0, 0],
  ra: [0, 0]
})];
const bodyHelper128 = value => [keyframe(.32, {
  pel: [0, -10, -4]
}), keyframe(.44, {
  hip: [-2, 3, 0],
  pel: [6, 24, 14]
}), keyframe(value.S + .02, {
  hip: [1, 1, unchangedChannel],
  pel: [-10, -18, -6]
}), keyframe(value.C - .03, {
  pel: [6, 4, 0]
}), keyframe(value.C + .03, {
  pel: [12, 10, 2]
}), keyframe(.33, {
  sp: [-6, -12, -2]
}), keyframe(.46, {
  sp: [18, 32, 17]
}), keyframe(value.S + .04, {
  sp: [-14, -26, -14]
}), keyframe(value.C, {
  sp: [16, 8, 2]
}), keyframe(value.C + .05, {
  sp: [22, 14, 2]
}), keyframe(.3, bodyHelper12([112, 14, -5, 70], [76, -24, 0], [10, 4])), keyframe(.45, {
  R: [60, -22, -36, 62],
  L: [36, 24, -4, 68],
  rw: [50, -10, 0],
  lw: [30, 0, 0],
  rc: [0, 14],
  lc: [0, -6]
}), keyframe(value.C - .115, {
  R: [142, 32, 10, 94],
  rw: [80, -30, 0],
  rc: [14, -4],
  L: [136, -6, -28, 86],
  lw: [60, -20, 0],
  lc: [14, 8]
}), keyframe(value.T, {
  R: [170, 16, 2, 50],
  L: [166, 6, -6, 48]
}), keyframe(value.C, bodyHelper12([144, 4, 0, 14], [60, 28, 0], [8, 6]), "hit"), keyframe(.35, {
  ll: [60, 8, 4, 84],
  rl: [20, 12, 4, 50]
}), keyframe(.45, {
  ll: [40, -20, 0, 60],
  la: [30, 0]
}, "out"), keyframe(.47, {
  rl: [26, 50, 10, 40],
  ra: [36, 0]
}, "out"), keyframe(value.S + .04, {
  ll: [-10, 16, 4, 70],
  rl: [30, 10, 4, 86]
}), keyframe(value.C + .02, {
  ll: [50, 14, 4, 76],
  rl: [24, 14, 4, 48],
  la: [16, 0],
  ra: [28, 0]
})];
const bodyHelper129 = value => [{
  g: 0,
  main: bodyHelper126,
  legs: bodyHelper13,
  rim: {
    over: .36
  }
}, {
  g: 1,
  main: bodyHelper127,
  legs: bodyHelper13,
  rim: {
    over: .36
  }
}, {
  g: 2,
  main: bodyHelper54(value, {
    mass: bodyHelper126,
    spring: bodyHelper128,
    quiet: bodyHelper128,
    show: bodyHelper128
  }),
  legs: bodyHelper13,
  rim: {
    over: .36
  }
}];
const bodyHelper130 = value => value2 => value2 <= .3 ? value2 : .3 + (value2 - .3) * (bodyHelper4(value, .76) - .3) / .265;
const bodyTable31 = [heldBallKey(0, "r2"), heldBallKey(.254, "r"), ballKey(.255, "R", [-11, 87, 33], {
  n: [-.7, -.4, -.4]
}), ballKey(.32, "R", [-8, 88, 39], {
  n: [-.8, -.3, -.2]
})];
const bodyHelper131 = value => {
  const callback = bodyHelper130(value);
  return [keyframe(callback(.37), {
    hip: [0, 2, 0],
    pel: [8, 6, -2]
  }), keyframe(callback(.49), {
    hip: [0, 2, -3],
    pel: [18, -4, -8]
  }), keyframe(callback(.6), {
    hip: [0, 1, 0],
    pel: [2, -16, -3]
  }), keyframe(value.M + .02, {
    pel: [-14, -26, 4]
  }), keyframe(value.K, {
    pel: [-19, -30, 6]
  }), keyframe(callback(.39), {
    sp: [22, 8, 0],
    hd: [6, 0, 0],
    look: .6
  }), keyframe(callback(.5), {
    sp: [38, -14, -10],
    hd: [4, 0, 0]
  }), keyframe(callback(.62), {
    sp: [6, -34, -6],
    hd: [-4, 6, 0],
    look: 1
  }), keyframe(value.M + .05, {
    sp: [-22, -44, -7],
    hd: [0, 0, 0]
  }), keyframe(value.K + .02, {
    sp: [-31, -49, -8]
  }), ...bodyHelper30(value), keyframe(callback(.38), {
    R: [62, 20, -20, 50]
  }), keyframe(callback(.53), {
    R: [54, 16, 10, 24],
    rw: [-40, 0, 0],
    rc: [-2, 4]
  }), keyframe(callback(.6), {
    R: [8, 42, 10, 12],
    rw: [10, 10, 0],
    rc: [0, -6]
  }), keyframe(value.M, {
    R: [-84, 50, 10, 6],
    rw: [40, 14, 0],
    rc: [10, -13]
  }), ...bodyHelper34(value, [-128, 46, 10, 6]), keyframe(callback(.335), {
    L: [68, -8, -30, 38]
  }), keyframe(callback(.385), {
    L: [54, 2, -30, 46]
  }), keyframe(callback(.49), {
    L: [44, -14, -30, 26],
    lw: [-30, 10, 0],
    lc: [0, 10]
  }), keyframe(callback(.62), {
    L: [84, 44, -10, 30],
    lw: [30, 0, 0],
    lf: [10, -20],
    lc: [2, 0]
  }), ...bodyHelper35(value, value.M + .03), bodyHelper27(callback(.36), [-20, 6, 4, 22], 46), bodyHelper28(callback(.36), [104, 12, 4, 80], 10), bodyHelper27(callback(.5), [-32, 8, 4, 12], 48, "out"), bodyHelper28(callback(.5), [122, 20, 6, 22], 34, "out"), bodyHelper27(value.M, [-46, 9, 4, 12]), bodyHelper28(value.M, [114, 12, 4, 6], 40), bodyHelper27(value.S, [-54, 10, 4, 22]), bodyHelper28(value.S, [102, 11, 4, 4], 36), ...bodyHelper36(value, [52, 14, 6, 72], [30, 14, 4, 36])];
};
const bodyHelper132 = value => {
  const callback = bodyHelper130(value);
  return [...bodyTable31, ballKey(callback(.365), "RL", [-3, 82, 40]), ballKey(callback(.415), "L", [7, 59, 32], {
    m: [.75, 0, .4]
  }), ballKey(callback(.465), "L", [7, 44, 20], {
    m: [.8, -.3, .2]
  }), ballKey(callback(.505), "RL", [-4, 38, 15], {
    m: [.8, -.3, .2],
    n: [-.8, -.3, .1]
  }), ballKey(callback(.54), "R", [-19, 38, 11], {
    n: [-.75, -.2, -.4]
  }), heldBallKey(callback(.55), "r"), heldBallKey(value.D, "r")];
};
const bodyHelper133 = value => {
  const callback = bodyHelper130(value);
  return [keyframe(callback(.36), {
    hip: [0, 3, 1],
    pel: [4, 4, 0]
  }), keyframe(callback(.48), {
    hip: [0, 4, -1],
    pel: [-12, 6, 2]
  }), keyframe(callback(.6), {
    hip: [0, 3, -1],
    pel: [-10, -10, -3]
  }), keyframe(value.M + .05, {
    hip: [0, 0, unchangedChannel],
    pel: [-10, -28, 6]
  }), keyframe(value.K, {
    pel: [-14, -32, 7]
  }), keyframe(callback(.37), {
    sp: [30, 6, 2],
    hd: [4, 0, 0],
    look: .6
  }), keyframe(callback(.49), {
    sp: [52, 10, 6]
  }), keyframe(callback(.6), {
    sp: [44, -14, -6],
    look: .8
  }), keyframe(value.M + .08, {
    sp: [-24, -46, -12],
    hd: [0, 0, 0],
    look: 1
  }), keyframe(value.K + .02, {
    sp: [-32, -52, -14]
  }), ...bodyHelper30(value), keyframe(callback(.36), {
    R: [66, 18, -20, 54]
  }), keyframe(callback(.55), {
    R: [52, 6, 0, 18],
    rw: [-30, 0, 0],
    rc: [-2, 8]
  }), keyframe(callback(.64), {
    R: [44, 50, 10, 10],
    rw: [0, 0, 0],
    rc: [0, 0]
  }), keyframe(value.M + .06, {
    R: [82, 98, 24, 5],
    rw: [30, -16, 0],
    rf: [10, -20],
    rc: [10, -6]
  }, "out"), keyframe(value.K, {
    R: [100, 106, 30, 6],
    rw: [40, -26, 0],
    rc: [13, -10]
  }), keyframe(value.T, {
    R: [152, 50, 14, 14],
    rc: [14, -4]
  }), keyframe(value.C, {
    R: [142, 8, 0, 10],
    rw: [60, 26, 0],
    rc: [10, 6]
  }, "hit"), keyframe(callback(.33), {
    L: [66, -4, -30, 40]
  }), keyframe(callback(.375), {
    L: [54, 8, -30, 46]
  }), keyframe(callback(.48), {
    L: [46, 8, -16, 14],
    lw: [-20, 0, 0],
    lc: [-2, 8]
  }), keyframe(callback(.58), {
    L: [66, 16, -20, 20]
  }), ...bodyHelper35(value, value.M + .07, [122, 26, -6, 5]), bodyHelper27(callback(.35), [70, 9, 4, 58], 20), bodyHelper28(callback(.37), [66, 9, 4, 62], 20), bodyHelper27(callback(.45), [106, 9, 4, 5], 36, "out"), bodyHelper28(callback(.47), [102, 11, 4, 4], 36, "out"), bodyHelper27(callback(.6), [104, 10, 4, 6]), bodyHelper28(callback(.6), [100, 12, 4, 5]), bodyHelper27(value.M + .07, [-40, 14, 6, 84], 46, "out"), bodyHelper28(value.M + .09, [-32, 16, 6, 92], 46, "out"), bodyHelper27(value.S, [-50, 14, 6, 106]), bodyHelper28(value.S, [-42, 16, 6, 112]), ...bodyHelper36(value, [70, 14, 4, 54], [58, 15, 4, 66])];
};
const bodyHelper134 = value => {
  const callback = bodyHelper130(value);
  return [...bodyTable31, ballKey(callback(.355), "RL", [3, 86, 40]), ballKey(callback(.405), "L", [20, 67, 30], {
    m: [.8, .2, .2]
  }), ballKey(callback(.455), "L", [25, 51, 20], {
    m: [.8, 0, .1]
  }), ballKey(callback(.495), "L", [16, 45, 20], {
    m: [.8, -.3, .1]
  }), ballKey(callback(.53), "RL", [2, 43, 21], {
    m: [.85, -.3, 0],
    n: [-.85, -.3, 0]
  }), ballKey(callback(.565), "R", [-12, 43, 21], {
    n: [-.8, -.3, .1]
  }), heldBallKey(callback(.575), "r"), heldBallKey(value.D, "r")];
};
const bodyHelper135 = value => {
  const callback = bodyHelper130(value);
  return [keyframe(callback(.37), {
    hip: [0, 2, 0],
    pel: [8, -12, 2]
  }), keyframe(callback(.49), {
    hip: [0, 2, -3],
    pel: [16, 10, 8]
  }), keyframe(callback(.61), {
    hip: [0, 1, 0],
    pel: [2, -6, 4]
  }), keyframe(value.M + .03, {
    pel: [-8, -8, 7]
  }), keyframe(value.K, {
    pel: [-14, -18, 6]
  }), keyframe(callback(.38), {
    sp: [22, -6, 0],
    hd: [6, 0, 0],
    look: .6
  }), keyframe(callback(.49), {
    sp: [40, 18, 8],
    hd: [4, 0, 0]
  }), keyframe(callback(.62), {
    sp: [10, -18, -2],
    hd: [-6, 6, 0],
    look: 1
  }), keyframe(value.M + .04, {
    sp: [-14, -10, 9],
    hd: [-10, 0, -6]
  }), keyframe(value.K + .02, {
    sp: [-28, -40, -4],
    hd: [0, 0, 0]
  }), ...bodyHelper30(value), keyframe(callback(.38), {
    R: [62, 16, -20, 54]
  }), keyframe(callback(.53), {
    R: [58, -4, 0, 22],
    rw: [-20, 0, 0],
    rc: [-2, 10]
  }), keyframe(callback(.61), {
    R: [62, 36, 8, 20],
    rw: [10, 0, 0],
    rc: [0, 2]
  }), keyframe(value.M - .03, {
    R: [164, 26, 6, 6],
    rw: [74, -34, 0],
    rf: [8, -20],
    rc: [19, 2]
  }, "out"), keyframe(value.M + .1, {
    R: [172, 28, 8, 5],
    rc: [21, 0]
  }), ...bodyHelper33(value, [178, 50, 22, 104]), keyframe(callback(.335), {
    L: [68, -6, -26, 38]
  }), keyframe(callback(.385), {
    L: [52, 12, -22, 42]
  }), keyframe(callback(.48), {
    L: [24, 20, -30, 24],
    lw: [-30, 10, 0],
    lc: [0, 2]
  }), keyframe(callback(.6), {
    L: [40, 60, -10, 24],
    lw: [30, 0, 0],
    lf: [10, -20]
  }), keyframe(value.M, {
    L: [2, 88, 0, 5],
    lc: [4, -6]
  }, "out"), keyframe(value.K, {
    L: [14, 98, 0, 5]
  }), keyframe(value.C - .03, {
    L: [2, 90, 0, 18]
  }), keyframe(value.C + .06, {
    L: [-34, 56, 0, 30],
    lc: [0, -10],
    lf: [74, 22]
  }), bodyHelper28(callback(.36), [-18, 6, 4, 26], 44), bodyHelper27(callback(.36), [104, 12, 4, 92], 10), bodyHelper28(callback(.5), [-32, 8, 4, 22], 46, "out"), bodyHelper27(callback(.5), [118, 18, 6, 46], 24, "out"), bodyHelper28(value.M, [-60, 10, 4, 12]), bodyHelper27(value.M, [92, 9, 4, 6], 38), bodyHelper28(value.S, [-66, 11, 4, 26]), bodyHelper27(value.S, [84, 10, 4, 4]), ...bodyHelper36(value, [26, 13, 4, 30], [58, 14, 6, 84])];
};
const bodyHelper136 = value => {
  const callback = bodyHelper130(value);
  return [...bodyTable31, ballKey(callback(.355), "RL", [6, 84, 39]), ballKey(callback(.41), "L", [25, 65, 28], {
    m: [.8, .2, .2]
  }), ballKey(callback(.455), "L", [27, 48, 16], {
    m: [.8, 0, 0]
  }), ballKey(callback(.49), "L", [16, 39, 12], {
    m: [.8, -.4, 0]
  }), ballKey(callback(.52), "RL", [4, 38, 14], {
    m: [.8, -.4, 0],
    n: [-.7, -.3, .3]
  }), ballKey(callback(.555), "R", [-6, 39, 20], {
    n: [-.8, -.3, .1]
  }), heldBallKey(callback(.565), "r"), heldBallKey(value.D, "r")];
};
const bodyHelper137 = value => [{
  g: 0,
  wind: true,
  main: bodyHelper131,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: bodyHelper132,
  rim: {
    over: .42,
    lead: .13
  }
}, {
  g: 1,
  main: bodyHelper133,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: bodyHelper134,
  rim: {
    over: .38
  }
}, {
  g: 2,
  main: bodyHelper135,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: bodyHelper136,
  rim: {
    over: .38
  }
}];
const bodyLimit16 = .34;
const bodyLimit17 = .62;
const bodyLimit18 = .92;
const bodyHelper138 = () => [keyframe(0, {
  hip: [0, -9, 1],
  pel: [18, 8, 3],
  sp: [13, -9, -2],
  hd: [0, 0, 0],
  ...styleSettings9
}), keyframe(.13, {
  pel: [22, 4, 0]
}), keyframe(.15, {
  sp: [16, -4, 0],
  R: [34, 18, -16, 74],
  L: [34, 18, -16, 74]
}), keyframe(.27, {
  pel: [7, 4, 0]
}), keyframe(.38, {
  hip: [0, 2, 2],
  pel: [-3, 4, 0]
}), keyframe(.27, {
  sp: [2, -4, 0],
  hd: [-10, 0, 0],
  ...bodyHelper12([88, 12, -12, 66], [60, -34, 0])
}), keyframe(.35, {
  sp: [-8, 0, 0],
  R: [148, 10, -4, 12],
  L: [142, 14, -4, 20],
  rw: [80, 34, 0],
  lw: [80, 34, 0]
}, "whip"), keyframe(.26, {
  ll: [-6, 4, 4, 12],
  rl: [44, 5, 4, 64]
}), keyframe(.36, {
  ll: [-22, 6, 4, 12],
  rl: [86, 6, 4, 96],
  la: [46, 0],
  ra: [8, 0]
})];
const bodyHelper139 = value => [...bodyHelper29(.54, [-6, -2, 0], [-14, -4, 0], [-20, 0, 0]), ...bodyHelper29(.74, [-12, 0, 0], [-22, 0, 0], [-22, 0, 0]), ...bodyHelper29(bodyLimit18, [-4, -4, 7], [-10, 2, 12], [-20, 0, -8]), ...bodyHelper29(value.K, [-20, -20, 5], [-32, -40, -7], [0, 0, 0]), ...bodyHelper30(value), keyframe(.5, {
  R: [66, 74, 10, 20],
  rw: [20, -30, 0],
  rf: [6, -24]
}), keyframe(.68, {
  R: [2, 104, 24, 5],
  rw: [-30, -20, 0],
  rc: [8, -10]
}, "out"), keyframe(.78, {
  R: [30, 108, 22, 5]
}), keyframe(bodyLimit18 - .01, {
  R: [160, 18, 4, 3],
  rw: [84, -46, 0],
  rf: [8, -24],
  rc: [21, 6]
}, "out"), keyframe(value.M + .02, {
  R: [172, 26, 8, 12],
  rw: [78, -36, 0],
  rc: [19, 0]
}), ...bodyHelper33(value, [178, 52, 22, 108]), keyframe(.5, {
  L: [62, 74, -4, 22],
  lw: [20, -30, 0],
  lf: [6, -24]
}), keyframe(.68, {
  L: [0, 102, 0, 5],
  lw: [-30, -20, 0],
  lc: [8, -10]
}, "out"), keyframe(bodyLimit18, {
  L: [10, 96, 0, 6],
  lc: [2, -6]
}), ...bodyHelper35(value, value.K - .05), bodyHelper27(.58, [-52, 8, 4, 14], 48, "out"), bodyHelper28(.6, [92, 9, 4, 10], 34, "out"), bodyHelper27(.76, [-56, 9, 4, 18]), bodyHelper28(.76, [88, 9, 4, 8]), bodyHelper27(bodyLimit18 + .02, [-42, 9, 4, 50]), bodyHelper28(bodyLimit18, [16, 9, 4, 50], 44), bodyHelper27(value.K, [-48, 13, 6, 108], 46, "out"), bodyHelper28(value.K + .01, [-40, 15, 6, 114], 46, "out"), ...bodyHelper36(value)];
const bodyHelper140 = value => [heldBallKey(0, "r2"), heldBallKey(.259, "r2"), ballKey(.26, "RL", [-6, 92, 27], {
  n: [-.7, -.4, -.5],
  m: [.7, -.4, -.5]
}), ballKey(.3, "RL", [-3, 105, 24], {
  n: [-.7, -.5, -.4],
  m: [.7, -.4, -.4]
}), ballArcKey(bodyLimit16, [-3, 117, 24], 7), offGlassKey(bodyLimit17, 5), ballKey(bodyLimit18, "R", [-14, 129, 14], {
  n: [-.3, -.8, -.4]
}), heldBallKey(bodyLimit18 + .01, "r"), heldBallKey(value.D, "r")];
const bodyHelper141 = () => [keyframe(0, {
  hip: [0, -9, 1],
  pel: [18, 8, 3],
  sp: [13, -9, -2],
  hd: [0, 0, 0],
  ...styleSettings9
}), keyframe(.13, {
  pel: [26, -14, -2]
}), keyframe(.15, {
  sp: [20, -18, -4],
  R: [-22, 30, -6, 26],
  rw: [70, 10, 0],
  rf: [20, -8],
  L: [44, 24, -20, 50]
}), keyframe(.27, {
  pel: [6, 2, 0]
}), keyframe(.38, {
  hip: [0, 2, 2],
  pel: [-6, 12, 0]
}), keyframe(.27, {
  sp: [4, -2, -2],
  hd: [-10, 0, 0],
  R: [62, 14, -6, 18],
  L: [30, 50, 0, 40]
}), keyframe(.35, {
  sp: [-10, 12, -2],
  R: [120, 10, -4, 10],
  rw: [60, 30, 0],
  rf: [6, -22],
  L: [6, 74, 0, 24]
}), keyframe(.26, {
  ll: [-6, 4, 4, 12],
  rl: [44, 5, 4, 64]
}), keyframe(.36, {
  ll: [-24, 6, 4, 12],
  rl: [90, 6, 4, 90],
  la: [44, 0],
  ra: [6, 0]
})];
const bodyHelper142 = value => [keyframe(.52, {
  pel: [2, -14, 0]
}), keyframe(.7, {
  pel: [0, 12, 0]
}), keyframe(bodyLimit18, {
  pel: [-6, 0, 0]
}), keyframe(value.K, {
  pel: [-10, -36, 10]
}), keyframe(.54, {
  sp: [-2, 14, 0],
  hd: [-22, 0, 0]
}), keyframe(.72, {
  sp: [-4, -14, 0],
  hd: [-22, 0, 0]
}), keyframe(bodyLimit18 + .02, {
  sp: [-14, 0, 0],
  hd: [-14, 0, 0]
}), keyframe(value.K + .02, {
  sp: [-20, -48, -14],
  hd: [0, 0, 0]
}), ...bodyHelper30(value), keyframe(.52, {
  R: [-34, 30, 0, 50],
  rw: [20, 0, 0],
  rf: [30, 0],
  rc: [0, -8],
  L: [78, 16, -20, 60],
  lw: [20, 0, 0],
  lf: [30, 0],
  lc: [2, 8]
}), keyframe(.7, {
  R: [80, 20, -14, 56],
  rc: [2, 8],
  L: [-32, 30, 0, 46],
  lc: [0, -8]
}), keyframe(bodyLimit18 - .01, {
  ...bodyHelper12([164, 14, 4, 10], [84, -40, 0], [20, 2]),
  rf: [8, -24],
  lf: [8, -24]
}, "out"), keyframe(value.M + .02, {
  R: [168, 24, 8, 22]
}), keyframe(value.K, {
  R: [98, 110, 32, 6],
  rw: [40, -32, 0],
  rf: [10, -18],
  rc: [14, -10]
}, "out"), keyframe(value.T, {
  R: [152, 48, 14, 14]
}), keyframe(value.C, {
  R: [142, 8, 0, 10],
  rw: [60, 26, 0],
  rc: [10, 6]
}, "hit"), keyframe(value.M + .04, {
  L: [150, 24, -4, 20]
}), ...bodyHelper35(value, value.K - .04, [126, 30, -6, 6]), bodyHelper28(.5, [-48, 7, 4, 30], 46), bodyHelper27(.52, [98, 7, 4, 64], 0), bodyHelper28(.61, [unchangedChannel, unchangedChannel, unchangedChannel, 104]), bodyHelper27(.7, [-46, 7, 4, 32], 46), bodyHelper28(.71, [100, 8, 4, 66], 0), bodyHelper27(.8, [unchangedChannel, unchangedChannel, unchangedChannel, 104]), bodyHelper28(.9, [-10, 8, 4, 24], 46), bodyHelper27(.9, [84, 8, 4, 60], 10), bodyHelper28(value.K, [-62, 10, 6, 20], 48, "out"), bodyHelper27(value.K, [90, 9, 4, 6], 36, "out"), ...bodyHelper36(value, [28, 13, 4, 34], [60, 14, 6, 80])];
const bodyHelper143 = value => [heldBallKey(0, "r2"), heldBallKey(.08, "r"), ballKey(.27, "R", [-13, 71, 27], {
  n: [-.1, -.9, -.3]
}), ballArcKey(bodyLimit16, [-9, 108, 27], 7), offGlassKey(bodyLimit17, 5), ballKey(bodyLimit18, "RL", [-1, 128, 16], {
  n: [-.7, -.6, -.3],
  m: [.7, -.6, -.3]
}), heldBallKey(bodyLimit18 + .01, "r2"), heldBallKey(value.M + .05, "r"), heldBallKey(value.D, "r")];
const bodyHelper144 = value => [{
  g: 0,
  start: {
    keys: bodyHelper138
  },
  main: bodyHelper139,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: bodyHelper140,
  rim: {
    over: .4,
    lead: .15
  }
}, {
  g: 0,
  start: {
    keys: bodyHelper141
  },
  main: bodyHelper142,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: bodyHelper143,
  rim: {
    over: .36
  }
}];
const bodyHelper145 = value => [keyframe(bodyHelper4(value, .18), {
  pel: [2, 66, 3]
}), keyframe(bodyHelper4(value, .45), {
  pel: [0, 206, 3]
}), keyframe(bodyHelper4(value, .72), {
  pel: [-2, 372, 3]
}), keyframe(value.M, {
  pel: [-5, 532, 3]
}), keyframe(value.K, {
  pel: [-14, 664, 5]
}), keyframe(value.C - .045, {
  pel: [0, 708, 1]
}), keyframe(value.C, {
  pel: [14, 726, 0]
}), keyframe(value.C + .05, {
  pel: [25, 734, 0]
}), keyframe(bodyHelper4(value, .2), {
  sp: [2, 26, 2],
  hd: [2, 20, 0],
  look: .15
}), keyframe(bodyHelper4(value, .5), {
  sp: [-3, 18, 0],
  hd: [0, 22, 0]
}), keyframe(value.M - .04, {
  sp: [-4, 14, 0]
}), keyframe(value.K + .01, {
  sp: [-28, -40, -6],
  hd: [0, 10, 0],
  look: .8
}), keyframe(value.T + .02, {
  sp: [-14, -18, -4],
  hd: [0, 0, 0],
  look: 1
}), keyframe(value.C, {
  sp: [20, 12, 4]
}), keyframe(value.C + .06, {
  sp: [38, 20, 4]
}), keyframe(bodyHelper4(value, .4), {
  R: [68, -4, -52, 124],
  rw: [50, -10, 0],
  rc: [4, 11],
  L: [62, 2, -60, 120],
  lw: [40, 0, 0],
  lc: [4, 11]
}), keyframe(value.M - .05, {
  R: [70, -4, -52, 124],
  L: [64, 2, -60, 120]
}), ...bodyHelper33(value, [176, 52, 22, 100]), keyframe(value.K, {
  L: [26, 104, 0, 6],
  lf: [10, -20],
  lc: [10, -6]
}, "out"), keyframe(value.C - .03, {
  L: [12, 92, 0, 14]
}), keyframe(value.C + .06, {
  L: [-32, 60, 0, 28],
  lc: [0, -10],
  lf: [70, 20]
}), bodyHelper27(bodyHelper4(value, .18), [-10, -2, 4, 14], 48), bodyHelper28(bodyHelper4(value, .2), [40, -8, -4, 66], 46), bodyHelper27(bodyHelper4(value, .44), [0, -7, 4, 5], 50), bodyHelper28(bodyHelper4(value, .46), [8, -13, -6, 22], 50), bodyHelper27(value.M - .02, [0, -7, 4, 5]), bodyHelper28(value.M - .02, [8, -13, -6, 20]), bodyHelper27(value.K, [-54, 14, 6, 26], 46, "out"), bodyHelper28(value.K, [80, 15, 6, 8], 36, "out"), ...bodyHelper36(value, [54, 14, 4, 84], [30, 14, 4, 40])];
const bodyHelper146 = value => [keyframe(bodyHelper4(value, .2), {
  pel: [2, 62, -4]
}), keyframe(bodyHelper4(value, .52), {
  pel: [-4, 202, -6]
}), keyframe(bodyHelper4(value, .8), {
  pel: [-3, 334, -4]
}), keyframe(value.M + .04, {
  pel: [2, 500, 0]
}), keyframe(value.K - .01, {
  pel: [-8, 652, 4]
}), keyframe(value.C - .05, {
  pel: [0, 706, 1]
}), keyframe(value.C, {
  pel: [14, 726, 0]
}), keyframe(value.C + .05, {
  pel: [25, 734, 0]
}), keyframe(bodyHelper4(value, .22), {
  sp: [-4, 18, 0],
  hd: [-6, 18, 0],
  look: .3
}), keyframe(bodyHelper4(value, .56), {
  sp: [-12, 14, -4],
  hd: [-10, 16, 0]
}), keyframe(value.M - .02, {
  sp: [10, 14, 0],
  hd: [6, 16, 0],
  look: .1
}), keyframe(value.K + .01, {
  sp: [-24, -36, -6],
  hd: [0, 10, 0],
  look: .8
}), keyframe(value.T + .02, {
  sp: [-14, -18, -4],
  hd: [0, 0, 0],
  look: 1
}), keyframe(value.C, {
  sp: [20, 12, 4]
}), keyframe(value.C + .06, {
  sp: [38, 20, 4]
}), keyframe(bodyHelper4(value, .4), {
  R: [20, 102, 26, 5],
  rw: [10, -20, 0],
  rf: [12, -20],
  rc: [11, -8],
  L: [10, 100, 0, 4],
  lw: [20, -10, 0],
  lf: [8, -22],
  lc: [11, -8]
}, "out"), keyframe(bodyHelper4(value, .72), {
  R: [26, 106, 26, 4],
  L: [16, 104, 0, 4]
}), keyframe(value.M + .01, {
  R: [66, 6, -46, 116],
  rc: [2, 12],
  L: [60, 10, -54, 112],
  lc: [2, 12]
}), ...bodyHelper33(value, [176, 52, 22, 96]), keyframe(value.K + .01, {
  L: [30, 106, 0, 6],
  lc: [10, -6]
}, "out"), keyframe(value.C - .03, {
  L: [12, 92, 0, 14]
}), keyframe(value.C + .06, {
  L: [-32, 60, 0, 28],
  lc: [0, -10],
  lf: [70, 20]
}), bodyHelper27(bodyHelper4(value, .16), [20, 22, 6, 40], 40), bodyHelper28(bodyHelper4(value, .16), [44, 22, 6, 60], 40), bodyHelper27(bodyHelper4(value, .42), [-44, 34, 10, 8], 48, "out"), bodyHelper28(bodyHelper4(value, .44), [70, 38, 10, 6], 38, "out"), bodyHelper27(bodyHelper4(value, .74), [-48, 36, 10, 8]), bodyHelper28(bodyHelper4(value, .74), [74, 40, 10, 6]), bodyHelper27(value.M + .02, [6, -5, 4, 12], 50), bodyHelper28(value.M + .02, [14, -11, -4, 30], 50), bodyHelper27(value.K + .02, [-40, 13, 4, 74], 46, "out"), bodyHelper28(value.K + .02, [70, 14, 4, 60], 30, "out"), ...bodyHelper36(value)];
const bodyHelper147 = value => [keyframe(bodyHelper4(value, .18), {
  pel: [6, -64, -14]
}), keyframe(bodyHelper4(value, .5), {
  pel: [9, -220, -26]
}), keyframe(bodyHelper4(value, .8), {
  pel: [10, -388, -29]
}), keyframe(value.M + .05, {
  pel: [6, -528, -24]
}), keyframe(value.K, {
  pel: [-4, -640, -12]
}), keyframe(value.C - .045, {
  pel: [2, -708, -2]
}), keyframe(value.C, {
  pel: [14, -720, 0]
}), keyframe(value.C + .05, {
  pel: [25, -712, 0]
}), keyframe(bodyHelper4(value, .2), {
  sp: [-8, -22, -10],
  hd: [-6, -20, -6],
  look: .2
}), keyframe(bodyHelper4(value, .55), {
  sp: [-18, -16, -14]
}), keyframe(value.M, {
  sp: [-18, -18, -14],
  hd: [-8, -16, -6]
}), keyframe(value.K + .02, {
  sp: [-26, -34, -8],
  hd: [0, -8, 0],
  look: .8
}), keyframe(value.T + .02, {
  sp: [-14, -18, -4],
  hd: [0, 0, 0],
  look: 1
}), keyframe(value.C, {
  sp: [20, 12, 4]
}), keyframe(value.C + .06, {
  sp: [38, 20, 4]
}), keyframe(bodyHelper4(value, .24), {
  R: [126, 36, 6, 46],
  rw: [70, -30, 0],
  rc: [12, -1]
}), keyframe(bodyHelper4(value, .56), {
  R: [174, 26, 8, 6],
  rw: [80, -36, 0],
  rf: [8, -20],
  rc: [21, -2]
}), keyframe(value.M + .05, {
  R: [176, 24, 8, 6]
}), ...bodyHelper33(value, [182, 46, 20, 96]), keyframe(bodyHelper4(value, .2), {
  L: [64, 0, -50, 90],
  lc: [2, 12]
}), keyframe(bodyHelper4(value, .5), {
  L: [30, -22, -56, 98],
  lf: [60, 14]
}), keyframe(value.M + .03, {
  L: [32, -18, -54, 96]
}), keyframe(value.K, {
  L: [56, 84, -10, 14],
  lf: [8, -22],
  lc: [8, 0]
}, "out"), keyframe(value.C - .02, {
  L: [20, 88, 0, 18]
}), keyframe(value.C + .06, {
  L: [-26, 66, 0, 26],
  lc: [0, -10]
})];
const bodyHelper148 = value => [{
  g: 0,
  main: bodyHelper145,
  turn: 720,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: value2 => bodyHelper14([value2.M - .02, "r"])(value2),
  rim: {
    over: .36
  }
}, {
  g: 1,
  main: bodyHelper146,
  turn: 720,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: value2 => bodyHelper14([.3, "r"], [value2.M - .01, "r2"], [value2.M + .07, "r"])(value2),
  rim: {
    over: .36
  }
}, {
  g: 2,
  main: bodyHelper147,
  turn: -720,
  legs: bodyHelper17(bodyHelper54(value, {
    mass: bodyHelper23,
    spring: bodyHelper25,
    quiet: bodyHelper24,
    show: bodyHelper21
  })),
  arm: bodyHelper13,
  rim: {
    over: .36
  }
}];
const bodyHelper149 = value => [keyframe(bodyHelper4(value, .2), {
  pel: [0, 48, 4]
}), keyframe(bodyHelper4(value, .55), {
  pel: [6, 130, 2]
}), keyframe(value.M - .02, {
  pel: [20, 176, 0]
}), keyframe(value.K + .02, {
  pel: [24, 182, 0]
}), ...bodyHelper32(value, 181), keyframe(bodyHelper4(value, .24), {
  sp: [-2, 10, 0],
  hd: [-6, 6, 0]
}), keyframe(bodyHelper4(value, .6), {
  sp: [-16, 4, 0],
  hd: [-20, 0, 0],
  look: .4
}), keyframe(value.M, {
  sp: [-46, 0, 0],
  hd: [-38, 0, 0],
  look: .1
}), keyframe(value.K + .03, {
  sp: [-52, 0, 0],
  hd: [-42, 0, 0]
}), keyframe(bodyHelper4(value, .28), bodyHelper12([136, 14, -6, 42], [70, -26, 0], [12, 3])), keyframe(bodyHelper4(value, .66), bodyHelper12([178, 14, 2, 20], undefined, [18, -2])), keyframe(value.M + .02, bodyHelper12([194, 16, 6, 44], [74, -30, 0], [16, -12])), keyframe(value.K + .02, bodyHelper12([200, 16, 8, 54])), keyframe(value.T + .005, bodyHelper12([200, 12, 4, 24])), keyframe(value.C, bodyHelper12([198, 8, 6, 12], [70, 36, 0], [14, -8]), "hit"), bodyHelper27(bodyHelper4(value, .24), [-14, 8, 4, 50], 44), bodyHelper28(bodyHelper4(value, .26), [52, 8, 4, 88], 30), bodyHelper27(bodyHelper4(value, .6), [-36, 14, 6, 84], 46), bodyHelper28(bodyHelper4(value, .62), [-14, 14, 6, 92], 46), bodyHelper27(value.M, [-58, 18, 8, 116], 48, "out"), bodyHelper28(value.M + .02, [-52, 20, 8, 122], 48, "out"), bodyHelper27(value.S + .02, [-62, 18, 8, 126]), bodyHelper28(value.S + .03, [-56, 20, 8, 130]), bodyHelper27(value.C - .005, [6, 24, 10, 74]), bodyHelper28(value.C + .02, [12, 26, 10, 80]), bodyHelper27(value.C + .09, [66, 26, 10, 70], 14), bodyHelper28(value.C + .1, [72, 28, 10, 84], 14)];
const bodyHelper150 = value => [keyframe(bodyHelper4(value, .2), {
  pel: [16, 38, 0]
}), keyframe(bodyHelper4(value, .5), {
  pel: [30, 116, 0]
}), keyframe(bodyHelper4(value, .82), {
  pel: [14, 168, 0]
}), keyframe(value.M + .04, {
  pel: [4, 182, 0]
}), keyframe(value.K + .02, {
  pel: [7, 184, 0]
}), ...bodyHelper32(value, 181), keyframe(bodyHelper4(value, .22), {
  sp: [26, 10, 0],
  hd: [12, 4, 0],
  look: 0
}), keyframe(bodyHelper4(value, .53), {
  sp: [52, 2, 0],
  hd: [6, 0, 0]
}), keyframe(bodyHelper4(value, .86), {
  sp: [-8, 0, 0],
  hd: [-22, 0, 0]
}), keyframe(value.M + .06, {
  sp: [-36, 0, 0],
  hd: [-38, 0, 0]
}), keyframe(value.K + .03, {
  sp: [-43, 0, 0],
  hd: [-40, 0, 0]
}), keyframe(bodyHelper4(value, .48), bodyHelper12([84, 4, -8, 10], [42, -20, 0], [0, 15])), keyframe(value.M + .03, bodyHelper12([186, 20, 4, 8], [76, -30, 0], [20, -8])), keyframe(value.K + .02, bodyHelper12([192, 20, 6, 8])), keyframe(value.C, bodyHelper12([198, 8, 6, 12], [70, 36, 0], [14, -8]), "hit"), bodyHelper27(bodyHelper4(value, .2), [76, 8, 4, 40], 30), bodyHelper28(bodyHelper4(value, .22), [72, 9, 4, 44], 30), bodyHelper27(bodyHelper4(value, .48), [118, 7, 4, 5], 38, "out"), bodyHelper28(bodyHelper4(value, .5), [114, 8, 4, 4], 38, "out"), bodyHelper27(bodyHelper4(value, .86), [10, 22, 6, 14], 46), bodyHelper28(bodyHelper4(value, .88), [14, 22, 6, 18], 46), bodyHelper27(value.M + .05, [-42, 34, 12, 10], 48, "out"), bodyHelper28(value.M + .07, [-38, 36, 12, 12], 48, "out"), bodyHelper27(value.S + .02, [-48, 36, 12, 20]), bodyHelper28(value.S + .02, [-44, 38, 12, 22]), bodyHelper27(value.C, [-4, 20, 6, 58]), bodyHelper28(value.C + .02, [2, 20, 6, 66]), bodyHelper27(value.C + .1, [46, 18, 6, 66], 20), bodyHelper28(value.C + .11, [54, 20, 6, 80], 20)];
const bodyHelper151 = value => [keyframe(bodyHelper4(value, .2), {
  pel: [-2, -50, -6]
}), keyframe(bodyHelper4(value, .56), {
  pel: [2, -130, -10]
}), keyframe(value.M, {
  pel: [12, -176, -12]
}), keyframe(value.K + .02, {
  pel: [15, -182, -12]
}), ...bodyHelper32(value, -181), keyframe(bodyHelper4(value, .22), {
  sp: [-6, -18, -4],
  hd: [-10, -10, 0]
}), keyframe(bodyHelper4(value, .6), {
  sp: [-20, -10, -8],
  hd: [-22, -10, 0],
  look: .4
}), keyframe(value.M + .02, {
  sp: [-42, -6, -10],
  hd: [-36, -8, 0],
  look: .1
}), keyframe(value.K + .03, {
  sp: [-47, -4, -10]
}), keyframe(bodyHelper4(value, .26), bodyHelper12([134, 18, -6, 42], [72, -26, 0], [12, 1])), keyframe(bodyHelper4(value, .6), bodyHelper12([176, 20, 2, 9], [80, -34, 0], [19, -4])), keyframe(value.M, bodyHelper12([192, 22, 6, 6], [80, -34, 0], [18, -12])), keyframe(value.K + .02, bodyHelper12([196, 22, 6, 6])), keyframe(value.C, bodyHelper12([200, 9, 6, 10], [70, 36, 0], [14, -10]), "hit"), bodyHelper27(bodyHelper4(value, .22), [62, 18, 8, 92], 30), bodyHelper28(bodyHelper4(value, .2), [-26, 6, 4, 10], 48), bodyHelper27(bodyHelper4(value, .6), [-14, 34, 16, 96], 44), bodyHelper28(bodyHelper4(value, .6), [-4, 5, 4, 4], 50), bodyHelper27(value.M, [-54, 46, 20, 84], 48, "out"), bodyHelper28(value.M, [8, 4, 4, 2], 50), bodyHelper27(value.S + .02, [-56, 46, 20, 92]), bodyHelper28(value.S, [12, 4, 4, 2]), bodyHelper27(value.C, [8, 28, 10, 74]), bodyHelper28(value.C, [28, 10, 4, 26], 36), bodyHelper27(value.C + .09, [50, 24, 10, 80], 20), bodyHelper28(value.C + .09, [44, 18, 6, 56], 20)];
const bodyHelper152 = value => [{
  g: 0,
  main: bodyHelper149,
  turn: 180,
  legs: bodyHelper13,
  rim: {
    over: .42
  }
}, {
  g: 1,
  main: bodyHelper150,
  turn: 180,
  legs: bodyHelper13,
  rim: {
    over: .42
  }
}, {
  g: 2,
  main: bodyHelper151,
  turn: -180,
  legs: bodyHelper13,
  rim: {
    over: .42
  }
}];
function bodyHelper153(first, second) {
  const value = measureAthlete(first.def.body);
  const value2 = value.upperArm + value.foreArm + value.palm;
  const value3 = motionClamp(tuningAir.stand * value2, tuningAir.standMin, tuningAir.standMax);
  const value4 = Math.max(tuningAir.least, courtDimensions.rimY + tuningAir.above - value.shoulderY - Math.sqrt(Math.max(.01, (tuningAir.extend * value2) ** 2 - value3 * value3))) + second.over;
  const minValue = Math.min((second.contact - (second.liftoff ?? tuningAir.oopLift)) * tuningAir.diveMost, Math.sqrt(2 * second.rise / (gravityMetersPerSecondSquared * tuningAir.dive)));
  const ratio = 2 * second.rise / minValue;
  return (Math.sqrt(ratio * ratio + 2 * gravityMetersPerSecondSquared * value4) - ratio) / gravityMetersPerSecondSquared;
}
const bodyHelper154 = (x, y, z, w = .015) => x.two ? [keyframe(y, z), keyframe(y + w, {
  L: z.R,
  lw: z.rw,
  lf: z.rf,
  lc: z.rc
})] : [keyframe(y, z)];
const bodyHelper155 = (first, second) => first.two ? [] : second;
const bodyHelper156 = value => [keyframe(0, {
  hip: [0, 0, -9],
  pel: [10, 6, 0],
  sp: [18, 10, 3],
  hd: [0, 0, 0],
  ll: [44, 16, 6, 62],
  rl: [40, 16, 6, 58],
  la: [16, 0],
  ra: [16, 0]
}), ...bodyHelper154(value, 0, {
  R: [146, 8, 0, 14],
  rw: [50, 26, 0],
  rf: [14, -20],
  rc: [10, 6]
}, 0), ...bodyHelper155(value, [keyframe(0, {
  L: [-18, 52, 0, 36],
  lf: [60, 18]
})])];
const bodySettings45 = {
  keys: value => [...bodyHelper156(value), keyframe(value.u(.12), {
    pel: [2, unchangedChannel, 0]
  }), keyframe(value.u(.42), {
    hip: [0, 1, -4],
    pel: [-22, 2, -5],
    sp: [-24, -8, -5],
    hd: [-14, 0, 0]
  }, "out"), keyframe(value.u(.8), {
    pel: [-6, 0, -3],
    sp: [2, -4, -3],
    hd: [-2, 0, 0]
  }), keyframe(value.L, {
    hip: [0, -6, -4],
    pel: [8, -4, -3],
    sp: [22, 4, 0],
    hd: [2, 0, 0]
  }), keyframe(value.L + .12, {
    hip: [0, -9, -5],
    pel: [18, -4, 0],
    sp: [32, 6, 2],
    hd: [-10, 0, 0]
  }), keyframe(value.L + .36, {
    hip: [0, -3, -1],
    pel: [10, 0, 0],
    sp: [10, 0, 0],
    hd: [-8, 0, 0]
  }), ...bodyHelper154(value, value.u(.14), {
    R: [170, 16, 8, 36],
    rw: [84, -44, 0],
    rf: [6, -28]
  }), keyframe(value.u(.42), {
    R: [212, 36, 16, 42],
    rc: [14, -14]
  }, "out"), keyframe(value.u(.78), {
    R: [166, 84, 20, 22],
    rw: [40, -20, 0]
  }), keyframe(value.L + .02, {
    R: [112, 86, 0, 18],
    rc: [6, 0]
  }), keyframe(value.L + .15, {
    R: [72, 52, 0, 22],
    rw: [40, -10, 0],
    rc: [2, 10]
  }), keyframe(value.L + .38, {
    R: [34, 34, 0, 58],
    rf: [24, 0],
    rc: [0, 0]
  }), ...(value.two ? [keyframe(value.u(.47), {
    L: [204, 42, 16, 52],
    lc: [12, -12]
  }, "out"), keyframe(value.u(.74), {
    L: [160, 92, 20, 26],
    lw: [40, -20, 0]
  })] : [keyframe(value.u(.4), {
    L: [26, 106, 10, 12],
    lw: [30, -20, 0],
    lf: [6, -24],
    lc: [6, -8]
  }, "out"), keyframe(value.u(.8), {
    L: [66, 98, 0, 20]
  })]), keyframe(value.L, {
    L: [92, 78, 0, 20]
  }), keyframe(value.L + .13, {
    L: [56, 60, 0, 24],
    lw: [40, -10, 0],
    lc: [2, 8]
  }), keyframe(value.L + .36, {
    L: [26, 36, 0, 54],
    lf: [24, 0],
    lc: [0, 0]
  }), keyframe(value.u(.2), {
    ll: [62, 16, 6, 48],
    rl: [52, 18, 6, 54]
  }), keyframe(value.u(.5), {
    ll: [84, 16, 6, 14],
    la: [-4, 0]
  }, "out"), keyframe(value.u(.57), {
    rl: [64, 20, 6, 26],
    ra: [-4, 0]
  }, "out"), keyframe(value.u(.9), {
    ll: [36, 12, 8, 18],
    la: [-6, 0]
  }), keyframe(value.u(.94), {
    rl: [26, 14, 8, 40],
    ra: [6, 0]
  }), keyframe(value.L + .1, {
    ll: [48, 13, 8, 60]
  }), keyframe(value.L + .14, {
    rl: [16, 14, 8, 48],
    ra: [8, 0]
  }), keyframe(value.L + .38, {
    ll: [22, 10, 8, 32],
    rl: [22, 10, 8, 34]
  })],
  steps: value => [createScriptedStep("R", value.L - .02, value.L + .15, -7, -22, -6, 6, 40), createScriptedStep("L", value.L + .17, value.L + .34, 8, -14, 6, 5, 34)],
  face: [[0, "shock"], [.24, "pain"]],
  rest: .4
};
const bodySettings46 = {
  keys: value => [...bodyHelper156(value), keyframe(value.u(.28), {
    hip: [0, 0, -6],
    pel: [26, 12, 3],
    sp: [36, 20, 5],
    hd: [4, 0, 0]
  }), keyframe(value.u(.6), {
    pel: [20, 22, 5],
    sp: [24, 26, 8],
    hd: [8, 32, 6],
    look: .1
  }), keyframe(value.L, {
    hip: [1, -6, -1],
    pel: [13, 26, 4],
    sp: [16, 18, 5],
    hd: [6, 40, 4],
    look: 0
  }), keyframe(value.L + .12, {
    hip: [2, -9, -1],
    pel: [18, 30, 5],
    sp: [20, 16, 5]
  }), keyframe(value.L + .38, {
    hip: [0, -1, 0],
    pel: [2, 34, 0],
    sp: [-2, 6, -3],
    hd: [2, 8, 6],
    look: .7
  }), ...bodyHelper154(value, value.u(.16), {
    R: [112, 10, -6, 14],
    rw: [30, 50, 0],
    rf: [24, 0]
  }), ...bodyHelper154(value, value.u(.42), {
    R: [44, 18, -10, 20],
    rw: [10, 30, 0],
    rc: [0, 8]
  }, .03), keyframe(value.u(.76), {
    R: [-10, 36, -8, 40],
    rw: [-20, 0, 0],
    rf: [16, -14],
    rc: [0, -5]
  }), keyframe(value.L + .08, {
    R: [24, 62, 10, 34]
  }), keyframe(value.L + .36, {
    R: [32, 40, 40, 80],
    rw: [-70, -10, 0],
    rf: [12, -20],
    rc: [8, 0]
  }), ...bodyHelper155(value, [keyframe(value.u(.4), {
    L: [-34, 58, 0, 28],
    lf: [30, 0]
  })]), keyframe(value.u(.8), {
    L: [26, 84, 0, 24],
    lf: [10, -20],
    lw: [20, -10, 0],
    lc: [4, 0]
  }), keyframe(value.L + .1, {
    L: [58, 66, 0, 26]
  }), keyframe(value.L + .4, {
    L: [28, 46, 40, 82],
    lw: [-70, -10, 0],
    lf: [12, -20],
    lc: [8, 0]
  }), keyframe(value.u(.32), {
    ll: [8, 14, 6, 84],
    la: [36, 0]
  }), keyframe(value.u(.4), {
    rl: [0, 14, 6, 94],
    ra: [36, 0]
  }), keyframe(value.u(.68), {
    ll: [30, 12, 6, 58],
    rl: [-12, 12, 8, 60]
  }), keyframe(value.u(.93), {
    ll: [32, 12, 8, 22],
    la: [2, 0],
    rl: [-2, 12, 8, 28],
    ra: [12, 0]
  }), keyframe(value.L + .12, {
    ll: [48, 16, 10, 68],
    rl: [26, 16, 12, 62]
  }), keyframe(value.L + .38, {
    ll: [10, 9, 8, 16],
    rl: [8, 10, 8, 16]
  })],
  steps: value => [createScriptedStep("L", value.L + .12, value.L + .31, 9, 4, 40, 6, 34), createScriptedStep("R", value.L + .26, value.L + .43, -9, -8, 28, 4, 34)],
  face: [[0, "grit"], [.12, "shock"]],
  rest: .45
};
const bodySettings47 = {
  keys: value => [...bodyHelper156(value), keyframe(value.u(.22), {
    pel: [8, 8, 0],
    sp: [10, 8, 2]
  }), keyframe(value.u(.56), {
    hip: [0, 0, -2],
    pel: [-16, 12, -2],
    sp: [6, 6, 0],
    hd: [-8, 0, 0]
  }), keyframe(value.u(.96), {
    pel: [-2, 8, 3],
    sp: [-6, 6, 2],
    hd: [-14, 0, 0]
  }), keyframe(value.L + .11, {
    hip: [2, -6, 1],
    pel: [9, 6, 6],
    sp: [7, 0, -5],
    hd: [-10, 0, 0],
    look: 1
  }), keyframe(value.L + .42, {
    hip: [0, -1, 0],
    pel: [2, 4, 0],
    sp: [12, 0, 0],
    hd: [24, 0, 0],
    look: .1
  }), ...bodyHelper154(value, value.u(.26), {
    R: [164, 8, 0, 6],
    rw: [70, -30, 0],
    rf: [40, -6],
    rc: [14, 0]
  }, 0), ...bodyHelper154(value, value.u(.62), {
    R: [178, 9, 2, 6],
    rf: [16, -20],
    rc: [18, 0]
  }, .02), ...bodyHelper154(value, value.L, {
    R: [168, 14, 4, 16]
  }, .02), keyframe(value.L + .14, {
    R: [146, 28, 6, 48],
    rw: [60, 20, 0]
  }), keyframe(value.L + .42, {
    R: [18, 22, 0, 36],
    rf: [40, 10],
    rc: [0, 0],
    rw: [30, 0, 0]
  }), ...bodyHelper155(value, [keyframe(value.u(.5), {
    L: [18, 86, 0, 22],
    lf: [10, -20],
    lw: [20, -14, 0]
  }), keyframe(value.L, {
    L: [58, 62, 0, 28]
  })]), keyframe(value.L + .18, {
    L: value.two ? [120, 34, 0, 64] : [30, 48, 0, 40]
  }), keyframe(value.L + .45, {
    L: [10, 18, 0, 28],
    lw: [30, 0, 0],
    lf: [40, 10],
    lc: [0, 0]
  }), keyframe(value.u(.32), {
    ll: [62, 12, 6, 40],
    rl: [30, 12, 6, 70]
  }), keyframe(value.u(.6), {
    ll: [72, 10, 4, 18],
    la: [-4, 0],
    rl: [16, 12, 6, 88],
    ra: [34, 0]
  }), keyframe(value.u(.93), {
    ll: [18, 8, 6, 14],
    la: [16, 0],
    rl: [34, 12, 8, 66]
  }), keyframe(value.L + .1, {
    ll: [22, 7, 8, 38],
    la: [0, 0],
    rl: [58, 12, 8, 80],
    ra: [8, 0]
  }), keyframe(value.L + .32, {
    ll: [12, 9, 8, 20],
    rl: [24, 10, 8, 34]
  }), keyframe(value.L + .45, {
    ll: [6, 9, 8, 12],
    rl: [8, 10, 8, 14]
  })],
  steps: value => [createScriptedStep("R", value.L - .02, value.L + .3, -9, 8, -10, 12, 30)],
  face: [[0, "shout"], [.16, "shock"], [.5, "pain"]],
  rest: .5
};
function bodyHelper157(value) {
  const lookup = new Map();
  const matches = bodyHelper53(value) === "mass";
  return (first, values) => values.flatMap(([value2, value3]) => {
    const ratio = Math.round(bodyHelper153(value, first) * 50) / 50;
    const options2 = {
      L: ratio,
      u: value6 => ratio * value6,
      two: first.hands === 2
    };
    const value4 = (value2 % 360 + 360) % 360;
    const value5 = 360 * Math.round((value4 + 80) / 360);
    const apply = value6 => motionSmoothstep(0, ratio + .1, value6);
    return (value4 > 135 && value4 < 225 ? [bodySettings46, bodySettings47] : [bodySettings45, bodySettings46, bodySettings47]).map((item, index) => {
      const text = `${value4}|${ratio}|${first.hands}|${index}`;
      const tail = ratio + item.rest - (first.dur - first.contact);
      let clip = lookup.get(text);
      if (!clip) {
        lookup.set(text, clip = styleHelper42("miss", ratio + item.rest, item.keys(options2).map(item2 => item2.pose.pel ? {
          ...item2,
          pose: {
            ...item2.pose,
            pel: [item2.pose.pel[0], item2.pose.pel[1] + value4 + (value5 - value4) * apply(item2.t), item2.pose.pel[2]]
          }
        } : item2)));
      }
      return {
        from: first.contact,
        clip,
        steps: item.steps(options2),
        planted: true,
        face: item.face,
        beats: [ratio],
        rise: 9,
        ...(tail > 0 ? {
          tail
        } : {}),
        suits: value6 => (values.length > 1 && !value3.includes(value6.after) ? 0 : 1) * (item === bodySettings45 ? matches ? 1.6 : 1 : item === bodySettings46 ? .7 + 1.6 * value6.oppNear : 1)
      };
    });
  });
}
const bodyHelper158 = value => [keyframe(bodyHelper4(value, .16), {
  hip: [0, 3, 4],
  pel: [40, 2, 0]
}), keyframe(bodyHelper4(value, .36), {
  hip: [0, 6, 2],
  pel: [80, -4, -6]
}), keyframe(bodyHelper4(value, .66), {
  hip: [0, 7, 0],
  pel: [86, -8, 9]
}), keyframe(bodyHelper4(value, .9), {
  hip: [0, 6, -2],
  pel: [76, -12, 2]
}), keyframe(value.M + .1, {
  hip: [0, 3, -4],
  pel: [34, -20, 4]
}), keyframe(value.K, {
  hip: [0, 0, unchangedChannel],
  pel: [-17, -28, 5]
}), ...bodyHelper30(value), keyframe(bodyHelper4(value, .18), {
  sp: [-2, -8, 0],
  hd: [-28, 0, 0]
}), keyframe(bodyHelper4(value, .38), {
  sp: [-14, -14, 0],
  hd: [-40, 0, 0]
}), keyframe(bodyHelper4(value, .7), {
  sp: [-18, -8, -3],
  hd: [-42, 0, 0]
}), keyframe(value.M, {
  sp: [-14, -20, -3],
  hd: [-34, 0, 0]
}), keyframe(value.K + .02, {
  sp: [-30, -48, -7],
  hd: [0, 0, 0]
}), keyframe(bodyHelper4(value, .18), {
  R: [124, 15, -3, 44],
  rw: [74, -30, 0],
  rc: [11, 5]
}), keyframe(bodyHelper4(value, .42), {
  R: [176, 8, 0, 4],
  rw: [86, -36, 0],
  rf: [8, -20],
  rc: [20, 6]
}), keyframe(bodyHelper4(value, .86), {
  R: [172, 10, 0, 4],
  rc: [19, 6]
}), keyframe(value.M + .05, {
  R: [92, 26, 0, 6],
  rw: [50, -6, 0],
  rc: [4, 10]
}), keyframe(value.M + .13, {
  R: [0, 46, 4, 6],
  rw: [40, 14, 0],
  rf: [20, -8],
  rc: [0, -6]
}), keyframe(value.K - .03, {
  R: [-90, 60, 12, 5],
  rw: [40, 24, 0],
  rc: [11, -14]
}), ...bodyHelper34(value, [-126, 46, 10, 6]).map(item => ({
  ...item,
  t: item.t === value.K ? value.K + .03 : item.t
})), keyframe(bodyHelper4(value, .16), {
  L: [30, 30, -10, 30],
  lw: [30, 0, 0]
}), keyframe(bodyHelper4(value, .36), {
  L: [-14, 12, 0, 6],
  lw: [0, 10, 0],
  lf: [72, 22],
  lc: [0, -8]
}), keyframe(bodyHelper4(value, .86), {
  L: [-8, 20, 0, 8]
}), ...bodyHelper35(value, value.K - .08), bodyHelper27(bodyHelper4(value, .14), [-34, 6, 4, 8], 48), bodyHelper28(bodyHelper4(value, .14), [40, 6, 4, 62], 30), bodyHelper27(bodyHelper4(value, .36), [-10, 7, 4, 3], 50), bodyHelper28(bodyHelper4(value, .38), [-4, 6, 4, 6], 50), bodyHelper27(bodyHelper4(value, .62), [-20, 9, 4, 26]), bodyHelper28(bodyHelper4(value, .62), [4, 7, 4, 4]), bodyHelper27(bodyHelper4(value, .88), [2, 9, 4, 4]), bodyHelper28(bodyHelper4(value, .88), [-22, 8, 4, 30]), bodyHelper27(value.K, [-48, 12, 5, 84], 46, "out"), bodyHelper28(value.K + .02, [-34, 13, 5, 102], 46, "out"), ...bodyHelper36(value, [66, 14, 5, 48], [60, 14, 5, 62])];
const bodyHelper159 = value => [keyframe(bodyHelper4(value, .16), {
  hip: [0, 3, 3],
  pel: [8, -40, 30]
}), keyframe(bodyHelper4(value, .36), {
  hip: [0, 6, 1],
  pel: [4, -84, 74]
}), keyframe(bodyHelper4(value, .82), {
  hip: [0, 6, 0],
  pel: [0, -90, 80]
}), keyframe(value.M + .08, {
  hip: [0, 4, -3],
  pel: [-4, -60, 40]
}), keyframe(value.K, {
  hip: [0, 1, unchangedChannel],
  pel: [-12, -34, 8]
}), ...bodyHelper30(value), keyframe(bodyHelper4(value, .18), {
  sp: [0, 2, -6],
  hd: [-4, 16, -10]
}), keyframe(bodyHelper4(value, .4), {
  sp: [6, 8, -16],
  hd: [0, 34, -16],
  look: .5
}), keyframe(bodyHelper4(value, .86), {
  sp: [4, 8, -18],
  hd: [0, 36, -18]
}), keyframe(value.M + .1, {
  sp: [-12, -22, -10],
  hd: [-4, 10, 0],
  look: 1
}), keyframe(value.K + .02, {
  sp: [-22, -46, -13],
  hd: [0, 0, 0]
}), keyframe(bodyHelper4(value, .18), {
  R: [58, 26, -26, 74],
  rw: [30, 0, 0],
  rc: [2, 4]
}), keyframe(bodyHelper4(value, .38), {
  R: [34, 14, -22, 46],
  rw: [30, 10, 0],
  rf: [24, -8],
  rc: [0, 0]
}), keyframe(bodyHelper4(value, .86), {
  R: [32, 16, -22, 44]
}), keyframe(value.M + .1, {
  R: [70, 88, 18, 14],
  rw: [30, -16, 0],
  rf: [10, -20],
  rc: [8, -4]
}), keyframe(value.K, {
  R: [104, 106, 32, 8],
  rw: [50, -34, 0],
  rc: [14, -10]
}, "out"), keyframe(value.T, {
  R: [154, 46, 14, 16]
}), keyframe(value.C, {
  R: [142, 8, 0, 10],
  rw: [60, 28, 0],
  rc: [10, 6]
}, "hit"), keyframe(bodyHelper4(value, .16), {
  L: [120, 40, -10, 70],
  lw: [40, 0, 0],
  lc: [8, 2]
}), keyframe(bodyHelper4(value, .38), {
  L: [150, 34, 4, 142],
  lw: [30, -20, 0],
  lf: [30, 0],
  lc: [12, 0]
}), keyframe(bodyHelper4(value, .86), {
  L: [150, 34, 4, 142]
}), keyframe(value.M + .1, {
  L: [128, 50, -4, 60],
  lf: [10, -20]
}), ...bodyHelper35(value, value.K - .05), bodyHelper28(bodyHelper4(value, .18), [56, 16, 8, 84], 30), bodyHelper27(bodyHelper4(value, .18), [4, 6, 4, 10], 48), bodyHelper28(bodyHelper4(value, .38), [74, 42, 30, 112], 30, "out"), bodyHelper27(bodyHelper4(value, .4), [4, 2, 4, 4], 50), bodyHelper28(bodyHelper4(value, .86), [80, 46, 34, 118]), bodyHelper27(bodyHelper4(value, .86), [8, 2, 4, 5]), bodyHelper28(value.M + .1, [60, 18, 8, 96]), bodyHelper27(value.M + .08, [-20, 10, 4, 34]), bodyHelper28(value.K, [92, 13, 6, 12], 36, "out"), bodyHelper27(value.K + .01, [-58, 11, 4, 24], 48, "out"), ...bodyHelper36(value)];
const bodyHelper160 = value => [keyframe(bodyHelper4(value, .16), {
  pel: [-4, 14, -4]
}), keyframe(bodyHelper4(value, .46), {
  pel: [-8, 10, -5]
}), keyframe(bodyHelper4(value, .74), {
  pel: [-8, -4, 3]
}), keyframe(value.M, {
  pel: [-12, -14, 6]
}), keyframe(value.K, {
  pel: [-19, -26, 7]
}), ...bodyHelper30(value), keyframe(bodyHelper4(value, .18), {
  sp: [2, 14, -4],
  hd: [-8, 0, 0]
}), keyframe(bodyHelper4(value, .5), {
  sp: [-6, 4, 2],
  hd: [-12, 0, 0]
}), keyframe(value.M, {
  sp: [-16, -20, 7],
  hd: [-6, 0, -4]
}), keyframe(value.K + .02, {
  sp: [-31, -46, -5],
  hd: [0, 0, 0]
}), keyframe(bodyHelper4(value, .34), {
  R: [72, 26, 0, 8],
  rw: [60, -20, 0],
  rf: [10, -18],
  rc: [6, 10]
}), keyframe(bodyHelper4(value, .68), {
  R: [118, 28, 2, 4],
  rc: [14, 7]
}), keyframe(value.M, {
  R: [160, 30, 8, 4],
  rw: [76, -34, 0],
  rc: [21, 1]
}), keyframe(value.M + .1, {
  R: [172, 34, 10, 14]
}), ...bodyHelper33(value, [180, 52, 22, 102]), keyframe(bodyHelper4(value, .18), {
  L: [60, 40, -16, 34],
  lw: [30, -10, 0],
  lf: [8, -22]
}), keyframe(bodyHelper4(value, .42), {
  L: [-18, 84, 0, 5],
  lc: [4, -8]
}, "out"), keyframe(bodyHelper4(value, .8), {
  L: [-6, 92, 0, 4]
}), keyframe(value.K, {
  L: [22, 104, 0, 5],
  lc: [10, -4]
}), keyframe(value.C - .03, {
  L: [6, 92, 0, 16]
}), keyframe(value.C + .06, {
  L: [-34, 58, 0, 28],
  lc: [0, -10],
  lf: [74, 22]
}), bodyHelper27(bodyHelper4(value, .14), [98, 8, 4, 60], 14), bodyHelper28(bodyHelper4(value, .14), [-40, 6, 4, 10], 48), bodyHelper27(bodyHelper4(value, .36), [94, 8, 4, 5], 38, "out"), bodyHelper28(bodyHelper4(value, .36), [-60, 9, 4, 12], 48, "out"), bodyHelper27(bodyHelper4(value, .52), [88, 8, 4, 4]), bodyHelper28(bodyHelper4(value, .52), [-60, 9, 4, 18]), bodyHelper27(bodyHelper4(value, .7), [16, 7, 4, 40]), bodyHelper28(bodyHelper4(value, .7), [24, 8, 4, 66], 20), bodyHelper28(value.M - .02, [98, 8, 4, 16], 34, "out"), bodyHelper27(value.M, [-58, 8, 4, 12], 48, "out"), bodyHelper28(value.K, [92, 9, 4, 4], 38), bodyHelper27(value.K, [-66, 10, 5, 16]), ...bodyHelper36(value, [60, 14, 5, 80], [24, 14, 4, 30])];
const bodyHelper161 = value => [{
  g: 0,
  wind: true,
  main: bodyHelper158,
  legs: bodyHelper13,
  arm: bodyHelper13,
  rim: {
    over: .42,
    lead: .13
  },
  ball: bodyHelper14([.3, "r"])
}, {
  g: 1,
  main: bodyHelper159,
  legs: bodyHelper13,
  arm: bodyHelper13,
  rim: {
    over: .38
  },
  ball: bodyHelper14([.42, "r"])
}, {
  g: 2,
  main: bodyHelper160,
  legs: bodyHelper13,
  arm: bodyHelper13,
  rim: {
    over: .38
  },
  ball: bodyHelper14([.34, "r"])
}];
const bodyHelper162 = (first, second) => [keyframe(first.K + .02, {
  pel: [second - 18, 0, 0]
}), keyframe(first.T, {
  pel: [second - 6, 0, 0]
}), keyframe(first.C, {
  pel: [second + 15, 0, 0]
}), keyframe(first.C + .05, {
  pel: [second + 27, 0, 0]
}), keyframe(first.K + .04, {
  sp: [-32, 0, 0],
  hd: [2, 0, 0],
  look: 1
}), keyframe(first.T + .02, {
  sp: [-16, 0, 0],
  hd: [0, 0, 0]
}), keyframe(first.C, {
  sp: [22, 0, 0]
}), keyframe(first.C + .06, {
  sp: [42, 0, 0]
}), keyframe(first.K + .03, bodyHelper12([194, 18, 8, 100], [70, -26, 0], [14, -9])), keyframe(first.T + .005, bodyHelper12([178, 12, 4, 40])), keyframe(first.C, bodyHelper12([142, 4, 0, 12], [60, 30, 0], [8, 7]), "hit")];
const bodyHelper163 = value => [keyframe(bodyHelper4(value, .16), {
  hip: [0, 3, 3],
  pel: [26, 0, 0]
}), keyframe(bodyHelper4(value, .42), {
  hip: [0, 6, 1],
  pel: [96, 0, 0]
}), keyframe(bodyHelper4(value, .7), {
  hip: [0, 8, 0],
  pel: [162, 0, 0]
}), keyframe(value.M, {
  hip: [0, 8, 0],
  pel: [214, 0, 0]
}), keyframe(value.M + .13, {
  hip: [0, 5, 0],
  pel: [292, 0, 0]
}), ...bodyHelper162(value, 360), keyframe(bodyHelper4(value, .18), {
  sp: [32, 0, 0],
  hd: [26, 0, 0],
  look: 0
}), keyframe(bodyHelper4(value, .4), {
  sp: [44, 0, 0],
  hd: [30, 0, 0]
}), keyframe(bodyHelper4(value, .68), {
  sp: [-14, 0, 0],
  hd: [-26, 0, 0]
}), keyframe(value.M - .02, {
  sp: [-22, 0, 0],
  hd: [-30, 0, 0]
}), keyframe(value.M + .12, {
  sp: [34, 0, 0],
  hd: [20, 0, 0],
  look: .4
}), keyframe(bodyHelper4(value, .36), bodyHelper12([76, 6, -20, 86], [50, -16, 0], [4, 9])), keyframe(bodyHelper4(value, .66), bodyHelper12([168, 14, 2, 8], [80, -34, 0], [18, 0]), "out"), keyframe(value.M - .02, bodyHelper12([178, 14, 2, 6])), keyframe(value.M + .12, bodyHelper12([92, 10, -16, 84], [60, -20, 0], [6, 8])), bodyHelper27(bodyHelper4(value, .16), [44, 8, 4, 84], 30), bodyHelper28(bodyHelper4(value, .16), [92, 8, 4, 112], 20), bodyHelper27(bodyHelper4(value, .4), [104, 14, 6, 122], 34), bodyHelper28(bodyHelper4(value, .4), [108, 14, 6, 126], 34), bodyHelper27(bodyHelper4(value, .68), [-26, 24, 10, 10], 48, "out"), bodyHelper28(bodyHelper4(value, .7), [70, 26, 10, 6], 40, "out"), bodyHelper27(value.M, [-40, 26, 10, 10]), bodyHelper28(value.M, [80, 28, 10, 5]), bodyHelper27(value.M + .13, [98, 16, 6, 118], 34), bodyHelper28(value.M + .13, [104, 18, 6, 122], 34), bodyHelper27(value.K + .04, [-38, 20, 8, 84], 44, "out"), bodyHelper28(value.K + .05, [-28, 22, 8, 94], 44, "out"), ...bodyHelper36(value, [76, 28, 10, 56], [70, 30, 10, 62])];
const bodyHelper164 = value => [keyframe(bodyHelper4(value, .18), {
  hip: [0, 3, 1],
  pel: [-34, 0, 0]
}), keyframe(bodyHelper4(value, .44), {
  hip: [0, 6, -1],
  pel: [-98, 0, 0]
}), keyframe(bodyHelper4(value, .72), {
  hip: [0, 8, -1],
  pel: [-158, 0, 0]
}), keyframe(value.M, {
  hip: [0, 8, 0],
  pel: [-216, 0, 0]
}), keyframe(value.M + .14, {
  hip: [0, 4, 0],
  pel: [-304, 0, 0]
}), ...bodyHelper162(value, -360), keyframe(bodyHelper4(value, .16), {
  sp: [-22, 0, 0],
  hd: [-28, 0, 0],
  look: .4
}), keyframe(bodyHelper4(value, .46), {
  sp: [-26, 0, 0],
  hd: [-36, 0, 0],
  look: 0
}), keyframe(value.M, {
  sp: [-20, 0, 0],
  hd: [-30, 0, 0]
}), keyframe(value.M + .14, {
  sp: [6, 0, 0],
  hd: [-6, 0, 0],
  look: .6
}), keyframe(bodyHelper4(value, .18), bodyHelper12([128, 16, -4, 44], [68, -20, 0], [12, 2])), keyframe(bodyHelper4(value, .42), bodyHelper12([180, 15, 2, 6], [80, -30, 0], [20, -2])), keyframe(value.M - .02, bodyHelper12([180, 16, 2, 5])), keyframe(value.M + .14, bodyHelper12([150, 14, -4, 40])), bodyHelper27(bodyHelper4(value, .16), [-8, 8, 4, 8], 50), bodyHelper28(bodyHelper4(value, .16), [14, 8, 4, 20], 50), bodyHelper27(bodyHelper4(value, .44), [-16, 5, 4, 3], 52), bodyHelper28(bodyHelper4(value, .44), [-16, 5, 4, 3], 52), bodyHelper27(value.M, [-22, 22, 8, 4]), bodyHelper28(value.M, [-22, 22, 8, 4]), bodyHelper27(value.M + .14, [30, 12, 4, 24], 46), bodyHelper28(value.M + .14, [26, 12, 4, 28], 46), bodyHelper27(value.K + .04, [-44, 16, 6, 74], 44, "out"), bodyHelper28(value.K + .05, [-36, 18, 6, 84], 44, "out"), ...bodyHelper36(value, [70, 22, 8, 52], [62, 24, 8, 60])];
const bodyHelper165 = value => [keyframe(bodyHelper4(value, .16), {
  hip: [0, 3, 3],
  pel: [24, 0, 0]
}), keyframe(bodyHelper4(value, .4), {
  hip: [0, 6, 1],
  pel: [84, 0, 0]
}), keyframe(bodyHelper4(value, .7), {
  hip: [0, 8, 0],
  pel: [168, 0, 0]
}), keyframe(value.M, {
  hip: [0, 8, 0],
  pel: [244, 0, 0]
}), keyframe(value.M + .12, {
  hip: [0, 5, 0],
  pel: [306, 0, 0]
}), ...bodyHelper162(value, 360), keyframe(bodyHelper4(value, .2), {
  sp: [30, 0, 0],
  hd: [20, 0, 0],
  look: 0
}), keyframe(bodyHelper4(value, .44), {
  sp: [52, 0, 0],
  hd: [12, 0, 0]
}), keyframe(value.M - .02, {
  sp: [52, 0, 0],
  hd: [12, 0, 0]
}), keyframe(value.M + .13, {
  sp: [6, 0, 0],
  hd: [-6, 0, 0],
  look: .6
}), keyframe(bodyHelper4(value, .38), bodyHelper12([88, 4, -8, 8], [42, -20, 0], [2, 15])), keyframe(value.M - .02, bodyHelper12([84, 4, -8, 6])), keyframe(value.M + .13, bodyHelper12([160, 14, 0, 24], [70, -26, 0], [16, 0])), bodyHelper27(bodyHelper4(value, .16), [60, 8, 4, 50], 30), bodyHelper28(bodyHelper4(value, .18), [84, 8, 4, 60], 30), bodyHelper27(bodyHelper4(value, .4), [118, 8, 4, 5], 40, "out"), bodyHelper28(bodyHelper4(value, .42), [114, 9, 4, 4], 40, "out"), bodyHelper27(value.M, [120, 9, 4, 5]), bodyHelper28(value.M, [117, 10, 4, 4]), bodyHelper27(value.M + .14, [14, 12, 4, 14], 48), bodyHelper28(value.M + .15, [18, 12, 4, 18], 48), bodyHelper27(value.K + .04, [-46, 15, 6, 56], 46, "out"), bodyHelper28(value.K + .05, [-38, 17, 6, 66], 46, "out"), ...bodyHelper36(value, [78, 16, 6, 44], [72, 18, 6, 50])];
const bodyHelper166 = value => [{
  g: 0,
  main: bodyHelper163,
  flip: 360,
  legs: bodyHelper13,
  rim: {
    over: .4
  }
}, {
  g: 1,
  main: bodyHelper164,
  flip: -360,
  legs: bodyHelper13,
  rim: {
    over: .4
  }
}, {
  g: 2,
  main: bodyHelper165,
  flip: 360,
  legs: bodyHelper13,
  rim: {
    over: .4
  }
}];
const bodyHelper167 = value => ({
  ll: value.rl,
  rl: value.ll,
  la: value.ra,
  ra: value.la
});
const bodyHelper168 = value => {
  const value2 = bodyHelper4(value, .06);
  const ratio = (value.K - .12 - value2) / 5;
  const items = [];
  for (let index = 0; index < 6; index++) {
    const value3 = value2 + ratio * index;
    const matches = index % 2 === 0;
    const value4 = .6 + index * .45;
    const options2 = {
      rl: [100, 6, 2, 88],
      ra: [-10, 0]
    };
    const options3 = {
      ll: [-26, 4, 4, 6],
      la: [42, 0]
    };
    items.push(keyframe(value3, {
      hip: [0, value4 + 1.4, 2],
      pel: [3 - index, matches ? 16 : -16, matches ? 4 : -4]
    }), keyframe(value3 + ratio * .5, {
      hip: [0, value4 - 1.2, 1]
    }), keyframe(value3 + .03, {
      sp: [3 - index, matches ? -16 : 14, 0],
      hd: [-6, matches ? -6 : 6, 0]
    }), keyframe(value3, matches ? options2 : bodyHelper167(options2)), keyframe(value3 - .01, matches ? options3 : bodyHelper167(options3)), keyframe(value3 + ratio * .55, matches ? {
      rl: [66, 6, 2, 74],
      ra: [4, 0]
    } : {
      ll: [66, 6, 2, 74],
      la: [4, 0]
    }), keyframe(value3 + .02, {
      R: [104 + value4 * 5, 34, 10, 100 - value4 * 4],
      rw: [92, -72, 0],
      rf: [8, -22],
      rc: [6 + value4, 0],
      L: matches ? [62, 12, -24, 86] : [-40, 20, -10, 60],
      lw: [20, 0, 0],
      lf: [52, 14]
    }));
  }
  return [...items, keyframe(value.K, {
    hip: [0, 1, unchangedChannel],
    pel: [-17, -24, 5]
  }), keyframe(value.K + .02, {
    sp: [-28, -42, -7],
    hd: [0, 0, 0]
  }), ...bodyHelper30(value), ...bodyHelper33(value, [178, 48, 22, 98]), ...bodyHelper35(value, value.K - .01), bodyHelper27(value.K, [-46, 9, 4, 40], 46, "out"), bodyHelper28(value.K, [78, 9, 4, 92], 6), ...bodyHelper36(value, [70, 11, 4, 76], [22, 11, 4, 34])];
};
const bodyHelper169 = value => {
  const ratio = (value.K - bodyHelper4(value, .1)) / 3;
  const items = [];
  for (let index = 0; index < 4; index++) {
    const value2 = bodyHelper4(value, .1) + ratio * index;
    const matches = index % 2 === 0;
    const matches2 = index === 3;
    const options2 = {
      rl: [100, 8, 4, 38],
      ra: [6, 0]
    };
    const options3 = {
      ll: [-58, 7, 4, 12],
      la: [48, 0]
    };
    items.push(...(matches2 ? [] : [keyframe(value2, {
      hip: [0, 2.6, 2],
      pel: [-4, matches ? 26 : -26, matches ? 5 : -5]
    }), keyframe(value2 + .03, {
      sp: [-8, matches ? -30 : 28, 0],
      hd: [-6, matches ? 6 : -6, 0]
    })]), keyframe(value2, matches ? options2 : bodyHelper167(options2), "out"), keyframe(value2 + .02, matches ? options3 : bodyHelper167(options3), "out"), ...(matches2 ? [] : [keyframe(value2 + ratio * .32, matches ? {
      rl: [92, 8, 4, 8]
    } : {
      ll: [92, 8, 4, 8]
    }), keyframe(value2 + ratio * .6, matches ? {
      ll: [unchangedChannel, unchangedChannel, unchangedChannel, 106],
      rl: [unchangedChannel, unchangedChannel, unchangedChannel, 16]
    } : {
      rl: [unchangedChannel, unchangedChannel, unchangedChannel, 106],
      ll: [unchangedChannel, unchangedChannel, unchangedChannel, 16]
    })]), ...(index > 1 ? [] : [keyframe(value2 + (index ? .03 : .12), {
      R: matches ? [-52, 32, 0, 8] : [84, 26, -10, 14],
      rw: matches ? [20, 20, 0] : [50, 10, 0],
      rf: [24, 0],
      rc: matches ? [2, -13] : [4, 9]
    })]), ...(matches2 ? [] : [keyframe(value2 + (index ? .03 : .12), {
      L: matches ? [92, 20, -20, 20] : [-52, 28, 0, 10],
      lw: [20, 0, 0],
      lf: [16, -16],
      lc: matches ? [6, 9] : [2, -13]
    })]));
  }
  return [...items, keyframe(value.K, {
    hip: [0, 1, unchangedChannel],
    pel: [-18, -32, 6]
  }), keyframe(value.K + .02, {
    sp: [-30, -50, -8],
    hd: [0, 0, 0]
  }), ...bodyHelper30(value), keyframe(bodyHelper4(value, .1) + ratio * 2, {
    R: [-40, 60, 8, 6],
    rw: [30, 16, 0],
    rf: [12, -16],
    rc: [4, -12]
  }), keyframe(value.K, {
    R: [96, 108, 32, 6],
    rw: [50, -30, 0],
    rf: [10, -18],
    rc: [14, -10]
  }), keyframe(value.T, {
    R: [152, 50, 14, 14]
  }), keyframe(value.C, {
    R: [142, 8, 0, 10],
    rw: [60, 28, 0],
    rc: [10, 6]
  }, "hit"), ...bodyHelper35(value, value.K - .01), ...bodyHelper36(value, [62, 12, 4, 84], [28, 11, 4, 40])];
};
const bodyHelper170 = value => {
  const value2 = bodyHelper4(value, .4);
  const value3 = bodyHelper4(value, .62);
  return [keyframe(bodyHelper4(value, .12), {
    hip: [0, 1, 2],
    pel: [-2, 0, 0]
  }), keyframe(value2, {
    hip: [0, -7, -2],
    pel: [34, 0, 0]
  }), keyframe(value2 + .05, {
    hip: [0, -8, -2],
    pel: [36, 0, 0]
  }), keyframe(value3, {
    hip: [0, 5, 3],
    pel: [-6, 0, 0]
  }), keyframe(value.M, {
    hip: [0, 6, 1],
    pel: [-10, -4, 3]
  }), keyframe(value.K, {
    hip: [0, 1, unchangedChannel],
    pel: [-18, -20, 6]
  }), ...bodyHelper30(value), keyframe(bodyHelper4(value, .14), {
    sp: [-6, 0, 0],
    hd: [-8, 0, 0]
  }), keyframe(value2 + .02, {
    sp: [38, 0, 0],
    hd: [-26, 0, 0]
  }), keyframe(value3 + .02, {
    sp: [-12, 0, 0],
    hd: [-22, 0, 0]
  }), keyframe(value.M + .02, {
    sp: [-16, -6, 6],
    hd: [-10, 0, 0]
  }), keyframe(value.K + .02, {
    sp: [-30, -44, -6],
    hd: [0, 0, 0]
  }), keyframe(value2 - .02, {
    R: [18, 24, -10, 34],
    rw: [30, 0, 0],
    rc: [-3, 4],
    L: [24, 16, -26, 36],
    lw: [30, 0, 0],
    lc: [-3, 6]
  }), keyframe(value3 - .02, bodyHelper12([112, 14, -8, 16], [60, -20, 0], [10, 8])), keyframe(value3 + .06, bodyHelper12([174, 12, 2, 4], [82, -36, 0], [21, 2]), "out"), keyframe(value.M + .05, {
    R: [180, 16, 4, 5]
  }), ...bodyHelper33(value, [180, 48, 22, 100]), keyframe(value.M - .04, {
    L: [142, 66, 2, 6],
    lw: [50, -20, 0],
    lf: [8, -22],
    lc: [16, -2]
  }), keyframe(value.K - .02, {
    L: [84, 104, 6, 6],
    lw: [30, -10, 0],
    lc: [12, -4]
  }), keyframe(value.C - .03, {
    L: [30, 104, 6, 10],
    lc: [10, -6]
  }), keyframe(value.C + .06, {
    L: [-26, 74, 0, 20],
    lc: [0, -10]
  }), bodyHelper27(bodyHelper4(value, .14), [-20, 8, 4, 14], 46), bodyHelper28(bodyHelper4(value, .14), [-10, 8, 4, 20], 46), bodyHelper27(value2 - .03, [106, 20, 14, 122], -14), bodyHelper28(value2 - .03, [102, 22, 14, 118], -14), bodyHelper27(value2 + .05, [112, 22, 14, 128], -18), bodyHelper28(value2 + .05, [108, 24, 14, 124], -18), bodyHelper27(value3, [-8, 9, 6, 4], 50, "hit"), bodyHelper28(value3 + .01, [-6, 9, 6, 4], 50, "hit"), bodyHelper27(value.M - .05, [-46, 9, 4, 16], 48, "out"), bodyHelper28(value.M - .05, [102, 12, 6, 98], 12, "out"), bodyHelper27(value.M + .08, [6, 10, 4, 78], 30), bodyHelper28(value.M + .09, [62, 12, 6, 46], 34), bodyHelper27(value.K + .01, [96, 11, 5, 88], 12, "out"), bodyHelper28(value.K + .02, [-56, 10, 4, 24], 48, "out"), ...bodyHelper36(value, [70, 13, 4, 74], [22, 13, 4, 40])];
};
const bodyHelper171 = value => [{
  g: 0,
  main: bodyHelper168,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: bodyHelper14([.29, "r"]),
  rim: {
    over: .36
  }
}, {
  g: 1,
  main: bodyHelper170,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: value2 => bodyHelper14([value2.M + .08, "r"])(value2),
  rim: {
    over: .36
  }
}, {
  g: 2,
  main: bodyHelper169,
  legs: bodyHelper13,
  arm: bodyHelper13,
  ball: bodyHelper14([.29, "r"]),
  rim: {
    over: .36
  }
}];
const bodyHelper172 = (first, second) => [keyframe(first.C - .05, {
  pel: [2, second - 6, 3]
}), keyframe(first.C, {
  pel: [-12, second, 3]
}), keyframe(first.C + .05, {
  pel: [-20, second + 4, 4]
}), keyframe(first.T + .02, {
  sp: [-32, 0, -2],
  hd: [-24, 0, 0],
  look: .3
}), keyframe(first.C, {
  sp: [-20, 6, 4],
  hd: [-20, 0, 0]
}), keyframe(first.C + .06, {
  sp: [-6, 8, 4]
}), keyframe(first.C, {
  R: [194, 12, 6, 10],
  rw: [66, 34, 0],
  rc: [14, -8]
}, "hit")];
const bodyHelper173 = value => [keyframe(bodyHelper4(value, .14), {
  pel: [2, 40, 4]
}), keyframe(bodyHelper4(value, .4), {
  hip: [0, 2, 0],
  pel: [-2, 134, 5]
}), keyframe(bodyHelper4(value, .72), {
  pel: [-6, 262, 5]
}), keyframe(value.M + .02, {
  pel: [-6, 388, 4]
}), keyframe(value.K, {
  hip: [0, 0, unchangedChannel],
  pel: [6, 494, 3]
}), ...bodyHelper172(value, 540), keyframe(bodyHelper4(value, .18), {
  sp: [2, -16, 0],
  hd: [0, 10, 0],
  look: .4
}), keyframe(bodyHelper4(value, .44), {
  sp: [-14, 0, 0],
  hd: [-10, 14, 0],
  look: .2
}), keyframe(value.M, {
  sp: [-18, 0, 0],
  hd: [-16, 12, 0]
}), keyframe(value.K + .02, {
  sp: [-38, -14, -6],
  hd: [-20, 0, 0],
  look: .4
}), keyframe(bodyHelper4(value, .14), {
  R: [26, 40, -16, 40],
  rw: [20, 10, 0],
  rc: [0, -6],
  L: [30, 50, -10, 40],
  lc: [0, -6]
}), keyframe(bodyHelper4(value, .34), {
  ...bodyHelper12([-36, 14, -56, 62], [-10, 20, 0], [2, -14]),
  rf: [22, -10],
  lf: [22, -10]
}, "out"), keyframe(value.M - .02, bodyHelper12([-40, 12, -58, 56])), keyframe(value.M + .07, {
  R: [-14, 60, -6, 14],
  rw: [10, 6, 0],
  rc: [2, -8],
  L: [-16, 66, -14, 20],
  lc: [0, -8]
}), keyframe(value.M + .16, {
  R: [60, 92, 20, 10],
  rw: [30, -20, 0],
  rc: [8, -6],
  L: [10, 96, 0, 8],
  lw: [30, 0, 0],
  lc: [6, -4]
}), keyframe(value.K + .02, {
  R: [164, 34, 12, 14],
  rw: [76, -30, 0],
  rf: [10, -18],
  rc: [20, 0],
  L: [6, 104, 0, 4],
  lf: [8, -22]
}), keyframe(value.C + .02, {
  L: [-10, 96, 0, 8]
}), bodyHelper27(bodyHelper4(value, .16), [-22, 6, 4, 46], 46), bodyHelper28(bodyHelper4(value, .16), [74, 6, 4, 104], 30), bodyHelper27(bodyHelper4(value, .44), [-18, 7, 4, 10], 48), bodyHelper28(bodyHelper4(value, .44), [84, 34, 26, 118], 40), bodyHelper27(value.M, [-20, 7, 4, 8]), bodyHelper28(value.M, [76, 38, 30, 114]), bodyHelper27(value.K, [-50, 18, 8, 40], 48, "out"), bodyHelper28(value.K, [44, 20, 8, 30], 40, "out"), bodyHelper27(value.C, [-20, 26, 10, 40]), bodyHelper28(value.C, [26, 26, 10, 56], 34), bodyHelper27(value.C + .1, [22, 30, 10, 60], 30), bodyHelper28(value.C + .1, [46, 26, 10, 86], 26)];
const bodyHelper174 = value => [heldBallKey(0, "r2"), heldBallKey(.3, "r"), heldBallKey(bodyHelper4(value, .3), "r2", {
  m: [.95, -.1, -.1]
}), heldBallKey(value.M + .01, "r"), heldBallKey(value.D, "r")];
const bodyHelper175 = value => [keyframe(bodyHelper4(value, .14), {
  pel: [2, 38, 0]
}), keyframe(bodyHelper4(value, .4), {
  hip: [0, 2, 0],
  pel: [2, 136, 0]
}), keyframe(bodyHelper4(value, .72), {
  pel: [2, 268, 0]
}), keyframe(value.M + .02, {
  pel: [0, 392, 0]
}), keyframe(value.K, {
  hip: [0, 0, unchangedChannel],
  pel: [8, 496, 0]
}), ...bodyHelper172(value, 540), keyframe(bodyHelper4(value, .16), {
  sp: [4, 10, 0],
  hd: [8, 8, 0],
  look: .2
}), keyframe(bodyHelper4(value, .4), {
  sp: [2, 6, 0],
  hd: [24, 8, 0],
  look: 0
}), keyframe(value.M, {
  sp: [0, 6, 0],
  hd: [24, 8, 0]
}), keyframe(value.K + .02, {
  sp: [-36, 0, 0],
  hd: [-16, 0, 0],
  look: .3
}), keyframe(bodyHelper4(value, .2), bodyHelper12([126, 34, 2, 96], [68, -16, 0], [11, 0])), keyframe(bodyHelper4(value, .42), bodyHelper12([158, 70, 26, 134], [60, 0, 0], [12, -10])), keyframe(value.M - .02, bodyHelper12([158, 72, 26, 132])), keyframe(value.M + .12, {
  R: [170, 36, 8, 50],
  rw: [76, -28, 0],
  rf: [10, -18],
  L: [130, 84, 10, 40],
  lf: [8, -22]
}), keyframe(value.K + .01, {
  R: [176, 24, 8, 8],
  rc: [21, 0]
}), keyframe(value.K + .02, {
  L: [60, 108, 6, 6],
  lc: [10, -6]
}), keyframe(value.C + .03, {
  L: [0, 102, 0, 8]
}), bodyHelper27(bodyHelper4(value, .16), [44, 28, 8, 58], 36), bodyHelper28(bodyHelper4(value, .16), [40, 28, 8, 62], 36), bodyHelper27(bodyHelper4(value, .4), [46, 58, 14, 5], 42, "out"), bodyHelper28(bodyHelper4(value, .4), [42, 58, 14, 6], 42, "out"), bodyHelper27(value.M, [42, 62, 14, 5]), bodyHelper28(value.M, [38, 62, 14, 6]), bodyHelper27(value.K, [-44, 26, 8, 70], 46, "out"), bodyHelper28(value.K + .01, [-36, 28, 8, 80], 46, "out"), bodyHelper27(value.C, [-10, 18, 6, 60]), bodyHelper28(value.C + .02, [-2, 20, 6, 74]), bodyHelper27(value.C + .11, [34, 20, 8, 60], 26), bodyHelper28(value.C + .12, [46, 22, 8, 84], 26)];
const bodyHelper176 = value => [keyframe(bodyHelper4(value, .16), {
  hip: [0, 2, 2],
  pel: [18, 34, 0]
}), keyframe(bodyHelper4(value, .4), {
  hip: [0, 6, 0],
  pel: [62, 124, 0]
}), keyframe(bodyHelper4(value, .72), {
  hip: [0, 7, 0],
  pel: [70, 258, 0]
}), keyframe(value.M + .02, {
  hip: [0, 6, 0],
  pel: [58, 390, 0]
}), keyframe(value.K, {
  hip: [0, 0, unchangedChannel],
  pel: [6, 498, 2]
}), ...bodyHelper172(value, 540), keyframe(bodyHelper4(value, .18), {
  sp: [6, 10, 0],
  hd: [-12, 8, 0],
  look: .2
}), keyframe(bodyHelper4(value, .44), {
  sp: [-14, 0, 0],
  hd: [-28, 0, 0],
  look: 0
}), keyframe(value.M, {
  sp: [-14, 0, 0],
  hd: [-28, 0, 0]
}), keyframe(value.K + .02, {
  sp: [-38, -8, -4],
  hd: [-20, 0, 0],
  look: .3
}), keyframe(bodyHelper4(value, .38), {
  R: [8, 98, 26, 4],
  rw: [10, -20, 0],
  rf: [12, -20],
  rc: [12, -8],
  L: [2, 98, 0, 4],
  lw: [30, -10, 0],
  lf: [8, -22],
  lc: [12, -8]
}, "out"), keyframe(value.M, {
  R: [16, 102, 28, 3],
  L: [6, 100, 0, 3]
}), keyframe(value.K + .01, {
  R: [158, 52, 16, 10],
  rw: [70, -30, 0],
  rc: [20, -2],
  L: [10, 104, 0, 4]
}), keyframe(value.C + .02, {
  L: [-10, 94, 0, 8]
}), bodyHelper27(bodyHelper4(value, .18), [20, 8, 4, 60], 40), bodyHelper28(bodyHelper4(value, .16), [30, 6, 4, 40], 40), bodyHelper27(bodyHelper4(value, .42), [-22, 8, 6, 4], 50, "out"), bodyHelper28(bodyHelper4(value, .4), [60, 4, 4, 4], 50, "out"), bodyHelper27(value.M, [-26, 8, 6, 4]), bodyHelper28(value.M, [56, 4, 4, 4]), bodyHelper27(value.K, [-54, 14, 6, 30], 48, "out"), bodyHelper28(value.K, [10, 10, 4, 14], 46), bodyHelper27(value.C, [-16, 20, 6, 50]), bodyHelper28(value.C, [30, 16, 4, 40], 36), bodyHelper27(value.C + .1, [36, 20, 8, 70], 26), bodyHelper28(value.C + .1, [48, 20, 8, 66], 26)];
const bodyHelper177 = value => [{
  g: 0,
  main: bodyHelper173,
  turn: 540,
  legs: bodyHelper13,
  arm: bodyHelper13,
  rim: {
    over: .38
  },
  ball: bodyHelper174
}, {
  g: 1,
  main: bodyHelper175,
  turn: 540,
  legs: bodyHelper13,
  arm: bodyHelper13,
  rim: {
    over: .38
  },
  ball: value2 => bodyHelper14([value2.M + .04, "r"])(value2)
}, {
  g: 2,
  main: bodyHelper176,
  turn: 540,
  legs: bodyHelper13,
  arm: bodyHelper13,
  rim: {
    over: .38
  },
  ball: bodyHelper14([.32, "r"])
}];
const bodyHelper178 = (first, second = 0) => [...bodyHelper31(first, second), keyframe(first.K, {
  hip: [0, 7, -3]
}), keyframe(first.C, {
  hip: [0, 1, -8]
}), keyframe(first.C + .22, {
  hip: [0, 0, 0],
  pel: [2, second, 0]
}), keyframe(first.C + .02, {
  hd: [-10, 0, 0]
}), keyframe(first.T + .005, bodyHelper12([180, 12, 4, 40])), keyframe(first.C, bodyHelper12([136, 4, 0, 8], [60, 32, 0], [6, 11]), "hit")];
const bodyHelper179 = value => [keyframe(bodyHelper4(value, .16), {
  hip: [0, 3, 2],
  pel: [-6, 6, 0]
}), keyframe(bodyHelper4(value, .4), {
  hip: [0, 8, 2],
  pel: [12, 44, -6]
}), keyframe(bodyHelper4(value, .8), {
  hip: [0, 12, 2],
  pel: [18, 66, -8]
}), keyframe(value.M + .05, {
  hip: [0, 12, 0],
  pel: [12, 58, -6]
}), keyframe(value.K, {
  pel: [-16, 6, 0]
}), ...bodyHelper178(value), keyframe(bodyHelper4(value, .18), {
  sp: [-12, -10, 0],
  hd: [-14, 0, 0]
}), keyframe(bodyHelper4(value, .44), {
  sp: [-28, -4, 0],
  hd: [-10, 0, 0]
}), keyframe(value.M, {
  sp: [-32, 0, 0],
  hd: [16, 0, 0]
}), keyframe(value.K + .02, {
  sp: [-38, 0, 0],
  hd: [16, 0, 0]
}), keyframe(bodyHelper4(value, .2), {
  R: [104, 66, 14, 36],
  rw: [66, -36, 0],
  rf: [8, -20],
  rc: [11, -1],
  L: [98, 66, 6, 34],
  lw: [40, 0, 0],
  lf: [8, -22],
  lc: [10, 0]
}), keyframe(bodyHelper4(value, .46), {
  R: [16, 114, 30, 5],
  rw: [30, -20, 0],
  rc: [13, -10],
  L: [12, 112, 26, 4],
  lc: [13, -10]
}, "out"), keyframe(bodyHelper4(value, .84), {
  R: [4, 106, 26, 4],
  L: [0, 104, 24, 4]
}), keyframe(value.M + .14, {
  ...bodyHelper12([150, 74, 18, 40], [70, -20, 0], [16, -6]),
  lf: [16, -16]
}), keyframe(value.K + .015, bodyHelper12([190, 26, 10, 104], [70, -20, 0], [16, -10])), bodyHelper27(bodyHelper4(value, .16), [-40, 8, 4, 20], 48), bodyHelper28(bodyHelper4(value, .16), [76, 8, 4, 80], 30), bodyHelper27(bodyHelper4(value, .4), [-4, 48, 14, 5], 50, "out"), bodyHelper28(bodyHelper4(value, .42), [0, 48, 14, 5], 50, "out"), bodyHelper27(value.M, [-12, 52, 14, 6]), bodyHelper28(value.M, [-8, 52, 14, 6]), bodyHelper27(value.K, [-46, 26, 10, 104], 48, "out"), bodyHelper28(value.K + .01, [-40, 28, 10, 108], 48, "out"), bodyHelper27(value.S + .02, [-48, 26, 10, 112]), bodyHelper28(value.S + .02, [-42, 28, 10, 116]), ...bodyHelper36(value, [58, 30, 10, 40], [52, 32, 10, 44])];
const bodyHelper180 = value => [keyframe(bodyHelper4(value, .14), {
  hip: [0, 2, 1],
  pel: [14, 10, 0]
}), keyframe(bodyHelper4(value, .42), {
  hip: [0, 8, 1],
  pel: [24, 118, 0]
}), keyframe(bodyHelper4(value, .74), {
  hip: [0, 11, 1],
  pel: [10, 268, 0]
}), keyframe(value.M, {
  hip: [0, 12, 0],
  pel: [-10, 346, 0]
}), keyframe(value.K, {
  pel: [-15, 360, 0]
}), ...bodyHelper178(value, 360), keyframe(bodyHelper4(value, .16), {
  sp: [34, 0, 0],
  hd: [22, 0, 0],
  look: 0
}), keyframe(bodyHelper4(value, .46), {
  sp: [50, 8, 0],
  hd: [34, 0, 0]
}), keyframe(bodyHelper4(value, .76), {
  sp: [30, 10, 0],
  hd: [20, 0, 0]
}), keyframe(value.M, {
  sp: [-20, 0, 0],
  hd: [-16, 0, 0],
  look: .5
}), keyframe(value.K + .02, {
  sp: [-30, 0, 0],
  hd: [14, 0, 0],
  look: 1
}), keyframe(bodyHelper4(value, .16), {
  R: [66, 8, -36, 110],
  rw: [30, 0, 0],
  rc: [2, 10],
  L: [62, 10, -44, 110],
  lw: [30, 0, 0],
  lc: [2, 10]
}), keyframe(bodyHelper4(value, .44), {
  R: [78, 4, -44, 126],
  L: [76, 6, -50, 126]
}), keyframe(bodyHelper4(value, .76), {
  R: [84, 10, -34, 104],
  L: [80, 10, -40, 104]
}), keyframe(value.M, bodyHelper12([172, 14, 2, 8], [80, -30, 0], [20, 0]), "out"), keyframe(value.K + .015, bodyHelper12([190, 14, 6, 14], [76, -34, 0], [19, -9])), bodyHelper27(bodyHelper4(value, .16), [88, 12, 6, 112], 20), bodyHelper28(bodyHelper4(value, .16), [82, 12, 6, 108], 20), bodyHelper27(bodyHelper4(value, .44), [126, 14, 6, 142], 30, "out"), bodyHelper28(bodyHelper4(value, .44), [124, 14, 6, 142], 30, "out"), bodyHelper27(bodyHelper4(value, .76), [104, 14, 6, 124]), bodyHelper28(bodyHelper4(value, .76), [100, 14, 6, 120]), bodyHelper27(value.M + .01, [-14, 7, 4, 5], 52, "out"), bodyHelper28(value.M + .03, [-12, 7, 4, 5], 52, "out"), bodyHelper27(value.K + .02, [-36, 9, 4, 14]), bodyHelper28(value.K + .02, [-34, 10, 4, 16]), ...bodyHelper36(value, [62, 16, 6, 26], [56, 17, 6, 30])];
const bodyHelper181 = value => [keyframe(bodyHelper4(value, .16), {
  hip: [0, 3, 2],
  pel: [-8, -8, -2]
}), keyframe(bodyHelper4(value, .42), {
  hip: [0, 6, 1],
  pel: [-8, 0, 0]
}), keyframe(bodyHelper4(value, .8), {
  hip: [0, 11, -2],
  pel: [6, 0, 0]
}), keyframe(value.M + .03, {
  hip: [0, 11, -3],
  pel: [10, 0, 0]
}), keyframe(value.K, {
  pel: [-18, 0, 0]
}), ...bodyHelper178(value), keyframe(bodyHelper4(value, .18), {
  sp: [-10, -6, 0],
  hd: [-14, 0, 0]
}), keyframe(bodyHelper4(value, .44), {
  sp: [-16, 0, 0],
  hd: [-16, 0, 0]
}), keyframe(bodyHelper4(value, .8), {
  sp: [48, 0, 0],
  hd: [0, 0, 0],
  look: .4
}), keyframe(value.M + .03, {
  sp: [54, 0, 0]
}), keyframe(value.K + .02, {
  sp: [-38, 0, 0],
  hd: [12, 0, 0],
  look: 1
}), keyframe(bodyHelper4(value, .2), bodyHelper12([128, 14, -5, 44], [68, -26, 0], [12, 3])), keyframe(bodyHelper4(value, .46), bodyHelper12([178, 13, 2, 6], [80, -34, 0], [21, 0]), "out"), keyframe(bodyHelper4(value, .8), bodyHelper12([92, 5, -8, 6], [40, -20, 0], [2, 15]), "out"), keyframe(value.M + .03, bodyHelper12([86, 4, -8, 5])), keyframe(value.K + .015, bodyHelper12([194, 20, 8, 50], [74, -24, 0], [17, -11])), bodyHelper27(bodyHelper4(value, .16), [88, 8, 4, 70], 20), bodyHelper28(bodyHelper4(value, .16), [-34, 6, 4, 14], 48), bodyHelper27(bodyHelper4(value, .42), [0, 8, 4, 8], 50), bodyHelper28(bodyHelper4(value, .42), [-6, 7, 4, 5], 50), bodyHelper27(bodyHelper4(value, .8), [112, 32, 12, 4], 40, "out"), bodyHelper28(bodyHelper4(value, .82), [110, 32, 12, 4], 40, "out"), bodyHelper27(value.M + .03, [118, 34, 12, 4]), bodyHelper28(value.M + .03, [116, 34, 12, 4]), bodyHelper27(value.K + .01, [-44, 22, 8, 40], 50, "out"), bodyHelper28(value.K + .02, [-40, 24, 8, 44], 50, "out"), ...bodyHelper36(value, [66, 24, 8, 36], [60, 26, 8, 42])];
const bodyHelper182 = value => [{
  g: 0,
  main: bodyHelper179,
  legs: bodyHelper13,
  rim: {
    over: .6,
    lead: .15
  },
  ball: value2 => bodyHelper14([.3, "r"], [value2.M + .12, "r2"])(value2)
}, {
  g: 1,
  main: bodyHelper180,
  turn: 360,
  legs: bodyHelper13,
  rim: {
    over: .6,
    lead: .15
  }
}, {
  g: 2,
  main: bodyHelper181,
  legs: bodyHelper13,
  rim: {
    over: .6,
    lead: .15
  }
}];
const bodySettings48 = {
  rw: [84, -34, 0],
  lw: [84, -30, 0],
  rf: [8, -26],
  lf: [8, -26]
};
const bodyHelper183 = () => ({
  rw: [...bodySettings48.rw],
  lw: [...bodySettings48.lw],
  rf: [...bodySettings48.rf],
  lf: [...bodySettings48.lf]
});
const bodyTable32 = [{
  keys: () => [keyframe(0, {
    pel: [17, 8, 2],
    sp: [12, -8, -1],
    hd: [-16, 0, 0],
    R: [-26, 26, 0, 34],
    L: [-12, 26, 0, 40],
    rw: [20, 0, 0],
    lw: [20, 0, 0],
    rf: [22, -6],
    lf: [22, -6],
    rc: [0, -10],
    lc: [0, -8]
  }), keyframe(.12, {
    pel: [5, 8, 3],
    sp: [0, -8, -1],
    R: [14, 26, -8, 58],
    L: [30, 24, -16, 60]
  }), keyframe(.24, {
    pel: [-5, 4, 3],
    sp: [-10, -8, -1],
    hd: [-20, 0, 0],
    ...bodyHelper183(),
    R: [90, 18, -6, 62],
    L: [92, 24, -10, 60],
    rc: [7, 4],
    lc: [7, 4]
  })]
}, {
  keys: () => [keyframe(0, {
    pel: [24, 0, 0],
    sp: [18, 0, 0],
    hd: [-22, 0, 0],
    R: [-34, 26, 0, 24],
    L: [-34, 26, 0, 24],
    rw: [10, 0, 0],
    lw: [10, 0, 0],
    rf: [22, -6],
    lf: [22, -6],
    rc: [0, -12],
    lc: [0, -12]
  }), keyframe(.12, {
    pel: [6, 0, 0],
    sp: [2, 0, 0],
    R: [14, 26, -8, 48],
    L: [14, 26, -8, 48]
  }), keyframe(.24, {
    pel: [-6, 0, 0],
    sp: [-14, 0, 0],
    hd: [-22, 0, 0],
    ...bodyHelper183(),
    R: [92, 22, -6, 60],
    L: [92, 22, -6, 60],
    rc: [7, 4],
    lc: [7, 4]
  })]
}, {
  keys: () => [keyframe(0, {
    pel: [16, -10, -3],
    sp: [12, 6, 2],
    hd: [-16, 8, 0],
    R: [-14, 34, 0, 30],
    L: [-28, 24, 0, 34],
    rw: [20, 0, 0],
    lw: [20, 0, 0],
    rf: [22, -6],
    lf: [22, -6],
    rc: [0, -8],
    lc: [0, -10]
  }), keyframe(.12, {
    pel: [3, -14, -3],
    sp: [0, -10, 2],
    R: [-20, 46, 0, 24],
    L: [26, 20, -14, 54]
  }), keyframe(.24, {
    pel: [-5, -22, -4],
    sp: [-8, -20, 3],
    hd: [-18, 18, 0],
    ...bodyHelper183(),
    R: [-6, 62, 6, 20],
    L: [98, 18, -8, 54],
    rc: [2, -8],
    lc: [8, 5]
  })]
}];
const bodyHelper184 = (first, second) => [{
  k: 1,
  from: .26,
  to: first + .07,
  at: "ball",
  w: .8
}, ...(second > 0 ? [{
  k: 0,
  from: .26,
  to: first + .05,
  at: "ball",
  w: second
}] : [])];
const bodyHelper185 = value => [heldBallKey(.38, "r"), heldBallKey(value.D, "r")];
const bodyHelper186 = value => [heldBallKey(.38, "r2"), heldBallKey(value.D, "r2")];
const bodyHelper187 = value => value2 => [heldBallKey(.38, "r2"), heldBallKey(value, "r"), heldBallKey(value2.D, "r")];
const bodyHelper188 = value => value.C - .145;
const bodyHelper189 = (x, y, z = [174, 16, 6, 34]) => [keyframe(bodyHelper188(x), {
  R: y,
  rw: [74, -30, 0],
  rf: [10, -18],
  rc: [14, -9]
}), keyframe(x.T + .01, {
  R: z
}), keyframe(x.C, {
  R: [140, 6, 0, 10],
  rw: [60, 28, 0],
  rc: [8, 9]
}, "hit")];
const bodyHelper190 = (x, y, z = [178, 12, 4, 38]) => [keyframe(bodyHelper188(x), bodyHelper12(y, [74, -28, 0], [16, -10])), keyframe(x.T + .01, bodyHelper12(z)), keyframe(x.C, bodyHelper12([140, 4, 0, 12], [60, 28, 0], [8, 9]), "hit")];
const bodyHelper191 = value => value2 => [keyframe(.36, {
  pel: [-5, -2, 4]
}), keyframe(value - .03, {
  pel: [-2, 6, 12]
}), keyframe(bodyHelper188(value2), {
  pel: [-16, -20, 5]
}), ...bodyHelper30(value2), keyframe(.38, {
  sp: [-12, -6, 2],
  hd: [-20, 4, 0]
}), keyframe(value - .01, {
  sp: [-10, 10, 16],
  hd: [-20, -4, -10]
}), keyframe(bodyHelper188(value2) + .015, {
  sp: [-30, -38, -6],
  hd: [-4, 0, 0]
}), keyframe(.43, {
  R: [156, 12, 0, 8],
  rc: [18, 5]
}), keyframe(value, {
  R: [164, 14, 0, 2],
  rc: [23, 10]
}), ...bodyHelper189(value2, [186, 44, 18, 82]), keyframe(.4, {
  L: [112, 44, -8, 24]
}), keyframe(value, {
  L: [26, 88, 0, 5],
  lc: [2, -6]
}), keyframe(bodyHelper188(value2), {
  L: [34, 104, 0, 5],
  lc: [9, -4]
}), keyframe(value2.C - .02, {
  L: [10, 90, 0, 16]
}), keyframe(value2.C + .06, {
  L: [-34, 56, 0, 30],
  lc: [0, -10],
  lf: [72, 22]
})];
const bodyHelper192 = value => value2 => [keyframe(.36, {
  pel: [-5, 4, 0]
}), keyframe(value - .02, {
  pel: [0, 6, 0]
}), keyframe(bodyHelper188(value2), {
  pel: [-14, -32, 8]
}), ...bodyHelper30(value2), keyframe(.38, {
  sp: [-14, 2, 0]
}), keyframe(value, {
  sp: [-10, 4, 0],
  hd: [-18, 0, 0]
}), keyframe(bodyHelper188(value2) + .015, {
  sp: [-24, -52, -13],
  hd: [-2, 0, 0]
}), keyframe(.43, bodyHelper12([156, 14, 0, 12], undefined, [17, 4])), keyframe(value, bodyHelper12([164, 6, -2, 6], undefined, [21, 10])), keyframe(bodyHelper188(value2), {
  R: [116, 98, 32, 20],
  rw: [60, -32, 0],
  rf: [10, -18],
  rc: [14, -10]
}), keyframe(value2.T + .01, {
  R: [156, 44, 14, 20]
}), keyframe(value2.C, {
  R: [142, 7, 0, 10],
  rw: [60, 28, 0],
  rc: [10, 8]
}, "hit"), keyframe(bodyHelper188(value2) + .01, {
  L: [124, 56, -4, 10],
  lf: [8, -22]
}), keyframe(value2.C - .01, {
  L: [36, 94, 0, 14]
}), keyframe(value2.C + .1, {
  L: [-28, 58, 0, 38],
  lc: [0, -9],
  lf: [72, 22]
})];
const bodyHelper193 = value => value2 => [keyframe(.42, {
  pel: [-5, -50, -10]
}), keyframe(value - .01, {
  pel: [0, -12, 6]
}), keyframe(bodyHelper188(value2) + .01, {
  pel: [-14, -12, 4]
}), ...bodyHelper30(value2), keyframe(.42, {
  sp: [-14, -32, 8],
  hd: [-12, 38, 0]
}), keyframe(value, {
  sp: [-8, 14, 12],
  hd: [-18, 0, -8]
}), keyframe(bodyHelper188(value2) + .02, {
  sp: [-26, -22, -4],
  hd: [-4, 0, 0]
}), keyframe(.4, {
  R: [-10, 72, 10, 6],
  rc: [2, -10]
}), keyframe(value - .09, {
  R: [84, 58, 12, 6],
  rc: [10, 2]
}), keyframe(value, {
  R: [164, 6, 0, 2],
  rc: [23, 10]
}), ...bodyHelper189(value2, [184, 34, 12, 70]), keyframe(.42, {
  L: [160, 14, -4, 3],
  lc: [20, 6]
}), keyframe(value - .02, {
  L: [128, 50, -2, 4]
}), keyframe(bodyHelper188(value2), {
  L: [50, 98, 0, 6]
}), keyframe(value2.C + .06, {
  L: [-28, 64, 0, 26],
  lc: [0, -9],
  lf: [72, 22]
})];
const bodyHelper194 = (first, second) => [{
  g: 0,
  start: bodyTable32[0],
  main: bodyHelper191(second),
  legs: bodyHelper54(first, {
    mass: bodyHelper18,
    spring: bodyHelper19,
    quiet: bodyHelper19,
    show: bodyHelper19
  }),
  arm: bodyHelper13,
  ball: bodyHelper185,
  reach: bodyHelper184(second, .4),
  rim: {
    lead: .12,
    over: .34
  }
}, {
  g: 1,
  start: bodyTable32[1],
  main: bodyHelper192(second),
  legs: bodyHelper54(first, {
    mass: bodyHelper23,
    spring: bodyHelper20,
    quiet: bodyHelper21,
    show: bodyHelper20
  }),
  arm: bodyHelper13,
  ball: bodyHelper187(second + .045),
  reach: bodyHelper184(second, .8),
  rim: {
    lead: .12,
    over: .32
  }
}, {
  g: 2,
  start: bodyTable32[2],
  main: bodyHelper193(second),
  legs: bodyHelper17(bodyHelper54(first, {
    mass: bodyHelper18,
    spring: bodyHelper21,
    quiet: bodyHelper19,
    show: bodyHelper19
  })),
  arm: bodyHelper13,
  ball: bodyHelper185,
  reach: bodyHelper184(second, 0),
  rim: {
    lead: .12,
    over: .32
  }
}];
const bodyHelper195 = value => value2 => [keyframe(.4, {
  pel: [-8, 0, 0]
}), keyframe(value, {
  pel: [-2, 0, 0]
}), keyframe(bodyHelper188(value2), {
  pel: [-18, 0, 0]
}), ...bodyHelper31(value2), keyframe(.4, {
  sp: [-14, 0, 0]
}), keyframe(value, {
  sp: [-8, 0, 0],
  hd: [-20, 0, 0]
}), keyframe(bodyHelper188(value2) + .015, {
  sp: [-36, 0, 0],
  hd: [-6, 0, 0]
}), keyframe(.43, bodyHelper12([154, 15, 0, 14], undefined, [17, 4])), keyframe(value, bodyHelper12([164, 7, -2, 6], undefined, [21, 10])), ...bodyHelper190(value2, [200, 20, 8, 78])];
const bodyHelper196 = value => value2 => [keyframe(.4, {
  pel: [4, -4, 2]
}), keyframe(value, {
  pel: [16, 0, 0]
}), keyframe(bodyHelper188(value2), {
  pel: [8, -4, 2]
}), ...bodyHelper31(value2), keyframe(.4, {
  sp: [-20, -4, 0]
}), keyframe(value, {
  sp: [-22, 0, 0],
  hd: [-24, 0, 0]
}), keyframe(bodyHelper188(value2) + .015, {
  sp: [-46, -2, 0],
  hd: [-4, 0, 0]
}), keyframe(.44, bodyHelper12([158, 14, 0, 8], undefined, [18, 3])), keyframe(value, bodyHelper12([168, 7, -2, 4], undefined, [22, 9])), ...bodyHelper190(value2, [212, 20, 10, 82])];
const bodyHelper197 = value => value2 => [keyframe(.4, {
  pel: [-14, -14, -2]
}), keyframe(value, {
  pel: [-14, -2, 0]
}), keyframe(bodyHelper188(value2), {
  pel: [-16, 0, 0]
}), ...bodyHelper31(value2), keyframe(.4, {
  sp: [16, -6, 0],
  hd: [-26, 6, 0]
}), keyframe(value, {
  sp: [10, 0, 0],
  hd: [-28, 0, 0]
}), keyframe(bodyHelper188(value2) + .015, {
  sp: [-26, 0, 0],
  hd: [-6, 0, 0]
}), keyframe(.44, {
  R: [130, 24, -6, 26],
  L: [150, 20, -4, 14],
  rc: [14, 7],
  lc: [16, 7]
}), keyframe(value, bodyHelper12([168, 7, -2, 4], undefined, [22, 11])), ...bodyHelper190(value2, [192, 14, 4, 44])];

export { BodyController1, bodyHelper112, bodyHelper117, bodyHelper12, bodyHelper121, bodyHelper125, bodyHelper129, bodyHelper13, bodyHelper137, bodyHelper14, bodyHelper144, bodyHelper148, bodyHelper152, bodyHelper157, bodyHelper161, bodyHelper166, bodyHelper17, bodyHelper171, bodyHelper177, bodyHelper18, bodyHelper182, bodyHelper184, bodyHelper186, bodyHelper187, bodyHelper188, bodyHelper19, bodyHelper194, bodyHelper195, bodyHelper196, bodyHelper197, bodyHelper2, bodyHelper20, bodyHelper21, bodyHelper22, bodyHelper23, bodyHelper24, bodyHelper25, bodyHelper26, bodyHelper27, bodyHelper28, bodyHelper29, bodyHelper30, bodyHelper32, bodyHelper33, bodyHelper34, bodyHelper35, bodyHelper36, bodyHelper37, bodyHelper38, bodyHelper39, bodyHelper4, bodyHelper40, bodyHelper41, bodyHelper43, bodyHelper5, bodyHelper53, bodyHelper54, bodyHelper56, bodySettings22, bodySettings23, bodySettings24, bodySettings25, bodySettings26, bodyTable1, bodyTable2, bodyTable32, buildContactMovePools }
