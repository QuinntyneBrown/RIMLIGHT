// Trick tracks, dribble variants and stage poses. See issues 069.

import { ballKey, beltTargets, claspTargets, compileBallPath, createSparsePoseClip, foldedHandTargets, highHipTargets, lowHipTargets, stanceSteps, templeTargets, weightLeft } from '../poses.js'
import { hipX, hipY, hipZ, makePose, pelvisPitch, pelvisRoll, pelvisYaw, sampleKeyframes, spinePitch, spineRoll, spineYaw, toRadians } from '../../motion/decoder.js'

const leftCarryArm = (arm, fingers = [30, 6]) => ({
  L: arm,
  lw: [24, 8, 0],
  lf: fingers,
  lc: [0, 0]
});
const ballPoseHome = {
  bounce: {
    a: {
      hip: [2.6, -4, 0],
      pel: [6, -8, -4.8],
      sp: [5, 4, 4.7],
      hd: [-4, 4, 1]
    },
    b: {
      hip: [-2.8, -4.4, 0],
      pel: [6, 6, 4.8],
      sp: [5, -4, -4.7],
      hd: [-4, -4, -1]
    },
    free: leftCarryArm([18, 20, -8, 66], [44, 12]),
    spot: highHipTargets[0],
    rest: {
      L: [-22, 42, 8, 92],
      lw: [-8, -42, 10],
      lf: [36, -10]
    },
    w: 9,
    out: 16
  },
  heavy: {
    a: {
      hip: [-4, -2, 1],
      pel: [-2, 5, 6.4],
      sp: [2, -5, -7.8],
      hd: [-3, 4, 3]
    },
    b: {
      hip: [3, -2, 1.4],
      pel: [-3, -5, -5.6],
      sp: [3, 4, 6.8],
      hd: [-4, -6, -3]
    },
    free: leftCarryArm([2, 22, 4, 30]),
    spot: claspTargets[0],
    rest: {
      L: [26, 24, -40, 80],
      lf: [16, -4]
    },
    w: 11,
    out: 20
  },
  cool: {
    a: {
      hip: [5.5, -2, 0],
      pel: [1, -8, -10.6],
      sp: [0, 8, 12.4],
      hd: [-3, -4, -4]
    },
    b: {
      hip: [-5, -2, 0],
      pel: [1, 6, 10],
      sp: [0, -8, -12],
      hd: [-3, -6, 4]
    },
    free: leftCarryArm([-4, 13, 8, 22]),
    spot: lowHipTargets[0],
    rest: {
      L: [-10, 16, 6, 40],
      lc: [4, 0]
    },
    w: 8.5,
    out: 14
  },
  stoic: {
    a: {
      hip: [1.6, -1.5, 0],
      pel: [1, -3, -2.6],
      sp: [0, 3, 3],
      hd: [1, 0, 1]
    },
    b: {
      hip: [-1.8, -1.6, 0],
      pel: [1, 3, 2.6],
      sp: [0, -3, -3],
      hd: [1, 0, -1]
    },
    free: leftCarryArm([-4, 14, 4, 16]),
    spot: foldedHandTargets[0],
    rest: {
      L: [-20, 22, -30, 60],
      lc: [0, -8]
    },
    w: 10,
    out: 12
  },
  loose: {
    a: {
      hip: [4.9, -2.6, 1.2],
      pel: [-3, -6, -10],
      sp: [6, 6, 14],
      hd: [-3, -4, -7]
    },
    b: {
      hip: [-4.4, -2.8, 1.2],
      pel: [-3, 5, 9.6],
      sp: [5, -6, -12.4],
      hd: [-3, 6, 5]
    },
    free: leftCarryArm([6, 10, 4, 24]),
    spot: templeTargets[0],
    rest: {
      L: [30, 110, 80, 128],
      lf: [20, -10],
      lc: [6, 0]
    },
    w: 9.5,
    out: 16
  },
  proud: {
    a: {
      hip: [-4.3, -1.6, .6],
      pel: [-2, 7, 8],
      sp: [-4, -8, -9.3],
      hd: [-5, 2, 3]
    },
    b: {
      hip: [4, -1.6, .6],
      pel: [-2, -6, -7.6],
      sp: [-5, 7, 9],
      hd: [-6, 0, -3]
    },
    free: leftCarryArm([0, 20, 8, 30]),
    spot: beltTargets[0],
    rest: {
      L: [-20, 44, 8, 92],
      lf: [76, 26],
      lc: [2, -6]
    },
    w: 9.5,
    out: 18
  }
};
const ballPoseCarry = {
  R: [-10, 32, 6, 78],
  rw: [24, 8, 0],
  rf: [20, -12],
  rc: [2, -2]
};
const startCarryPose = stance => ({
  ...weightLeft,
  ...stance.a,
  ...stance.free,
  ...ballPoseCarry,
  lc: [0, 0]
});
const endCarryPose = stance => ({
  ...stance.b,
  ...stance.free,
  ...ballPoseCarry,
  lc: [0, 0]
});
const offsetBallAngles = (angles, x, y, z) => [angles[0] + x, angles[1] + y, angles[2] + z];
const carrySample = makePose({});
const carryPoint = [0, 0, 0];
function addRotatedOffset(x, y, z, pitch, yaw, roll) {
  const cosine = Math.cos(roll * toRadians);
  const sine = Math.sin(roll * toRadians);
  const cosine2 = Math.cos(pitch * toRadians);
  const sine2 = Math.sin(pitch * toRadians);
  const cosine3 = Math.cos(yaw * toRadians);
  const sine3 = Math.sin(yaw * toRadians);
  const value = x * cosine + y * sine;
  const value2 = y * cosine - x * sine;
  const value3 = value2 * cosine2 - z * sine2;
  const value4 = z * cosine2 + value2 * sine2;
  carryPoint[0] += value * cosine3 + value4 * sine3;
  carryPoint[1] += value3;
  carryPoint[2] += value4 * cosine3 - value * sine3;
}
const traceCarry = (start, end, hand, offset, chest, grip) => value => {
  const maxValue = Math.max(1, Math.ceil((end - start) / .18));
  return Array.from({
    length: maxValue + 1
  }, (first, second) => {
    const value2 = start + (end - start) * second / maxValue;
    sampleKeyframes(value, value2, carrySample);
    carryPoint[0] = carrySample[hipX];
    carryPoint[1] = carrySample[hipY] + 52.5;
    carryPoint[2] = carrySample[hipZ];
    if (chest) {
      addRotatedOffset(0, 9, 0, carrySample[pelvisPitch], carrySample[pelvisYaw], carrySample[pelvisRoll]);
      addRotatedOffset(0, 10.5, 0, carrySample[pelvisPitch] + carrySample[spinePitch] / 2, carrySample[pelvisYaw] + carrySample[spineYaw] / 2, carrySample[pelvisRoll] + carrySample[spineRoll] / 2);
      addRotatedOffset(offset[0], offset[1] + 9, offset[2], carrySample[pelvisPitch] + carrySample[spinePitch], carrySample[pelvisYaw] + carrySample[spineYaw], carrySample[pelvisRoll] + carrySample[spineRoll]);
    } else {
      addRotatedOffset(offset[0], offset[1], offset[2], carrySample[pelvisPitch], carrySample[pelvisYaw], carrySample[pelvisRoll]);
    }
    return ballKey(value2, hand, [carryPoint[0], carryPoint[1], carryPoint[2]], grip);
  });
};
const ballPoseTucked = (x, y, z = 1, w = 0) => z > 0 ? traceCarry(x, y, "R", [-15.4, 6.6 + w, 1.4], false, {
  n: [-.72, -.35, .6],
  f: [.45, -.5, .75]
}) : traceCarry(x, y, "L", [15.4, 6.6 + w, 1.4], false, {
  m: [.72, -.35, .6],
  g: [-.45, -.5, .75]
});
const rightPalmDown = (time, point) => ballKey(time, "R", point, {
  n: [-.2, -.95, .1],
  f: [.2, .1, 1]
});
const leftPalmDown = (time, point) => ballKey(time, "L", point, {
  m: [.2, -.95, .1],
  g: [-.2, .1, 1]
});
const holdBallLow = (time, height, depth, tilt = 0, x = 0) => ballKey(time, "RL", [x, height, depth], {
  n: [-.92, -.2 + tilt, .1],
  m: [.92, -.2 - tilt, .1],
  f: [.1, -.7, .7],
  g: [-.1, -.7, .7]
});
const holdBallWide = (time, height, depth, x = 0) => ballKey(time, "RL", [x, height, depth], {
  n: [-.9, -.1, -.2],
  m: [.9, -.1, -.2],
  f: [.2, .4, .9],
  g: [-.2, .4, .9]
});
const holdBallHigh = (time, height, depth) => ballKey(time, "RL", [0, height, depth], {
  n: [-.9, -.1, -.3],
  m: [.9, -.1, -.3],
  f: [.2, .9, .2],
  g: [-.2, .9, .2]
});
const behindNeckKey = (time, x = 0, height = 87) => ballKey(time, "RL", [x, height, -14.6], {
  n: [-.85, -.1, -.45],
  m: [.85, -.1, -.45],
  f: [.3, .8, -.5],
  g: [-.3, .8, -.5]
});
const easeHandTransfer = keys => keys.flatMap((first, second) => {
  const key = keys[second + 1];
  const value = key ? key.t - first.t : 0;
  if (first.by !== "RL" || !key || key.by !== "R" && key.by !== "L" || value < .15) {
    return [first];
  }
  const ratio = Math.min(.12, value * .4) / value;
  const value2 = ratio * ratio * (3 - 2 * ratio);
  const apply = value3 => first.p[value3] + (key.p[value3] - first.p[value3]) * value2;
  return [first, {
    ...first,
    t: first.t + ratio * value,
    by: key.by,
    p: [apply(0), apply(1), apply(2)]
  }];
});
const buildBallPreview = (stance, name, duration, keys, ball, options2 = {}) => {
  const {
    scene,
    ...options22
  } = options2;
  const clip = createSparsePoseClip(`ball:${name}`, duration, keys, {
    base: weightLeft
  });
  return {
    move: {
      clip,
      live: .7,
      planted: true,
      rise: 6,
      vary: {
        pose: .7,
        feet: .6,
        ball: .25
      },
      steps: stanceSteps(stance.w, stance.out),
      track: compileBallPath(easeHandTransfer(ball.flatMap(callback => typeof callback == "function" ? callback(clip) : [callback]))),
      face: "smug",
      ...options22
    },
    dur: duration,
    ball: true,
    ...scene
  };
};

export { ballPoseCarry, ballPoseHome, ballPoseTucked, behindNeckKey, buildBallPreview, endCarryPose, holdBallHigh, holdBallLow, holdBallWide, leftPalmDown, offsetBallAngles, rightPalmDown, startCarryPose, traceCarry }
