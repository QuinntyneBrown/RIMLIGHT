// Trick tracks, dribble variants and stage poses. See issues 069.

import { keyframe, mirroredKeys } from '../../motion/decoder.js'
import { ballPoseCarry, ballPoseTucked, behindNeckKey, buildBallPreview, endCarryPose, holdBallHigh, holdBallLow, holdBallWide, offsetBallAngles, rightPalmDown, startCarryPose, traceCarry } from './grips.js'
import { ballArcKey, ballBounceKey, ballKey, ballRollKey, bothHands, fingertipKey, heldBallKey, offeringTargets, pairedArms, stanceSteps, touchWindow, weightLeft } from '../poses.js'
import { createScriptedStep } from '../steps.js'

const ballPoseWaist = value => {
  const items = [keyframe(0, startCarryPose(value))];
  const items2 = [ballPoseTucked(0, .2)];
  const options2 = {
    hip: [0, -4.6, -3.4],
    pel: [11, 0, 0],
    sp: [8, -6, 0],
    L: [34, 20, -16, 60],
    R: [36, 14, -20, 56]
  };
  const options3 = {
    hip: [-4.4, -3.8, 0],
    pel: [3, 9, 7],
    sp: [3, 14, -6],
    L: [4, 38, 0, 44],
    R: [2, 46, 12, 42]
  };
  const options4 = {
    hip: [0, -3.2, 3.8],
    pel: [-6, 0, 0],
    sp: [-2, 0, 0],
    L: [-34, 22, -30, 58],
    R: [-34, 22, -30, 58]
  };
  let result = .5;
  for (const item of [1.1, .92, .82]) {
    const ratio = item / 4;
    items.push(keyframe(result, options2), keyframe(result + ratio, options3), keyframe(result + ratio * 2, options4), keyframe(result + ratio * 3, mirroredKeys(options3)));
    items2.push(ballKey(result, "RL", [0, 53, 18], {
      n: [-.85, -.15, .4],
      m: [.85, -.15, .4],
      f: [.4, -.2, .85],
      g: [-.4, -.2, .85]
    }), ballKey(result + ratio, "L", [17, 53, 1], {
      m: [.9, -.1, -.1],
      g: [-.2, -.3, .2]
    }), ballKey(result + ratio * 2, "RL", [0, 52, -15], {
      n: [-.7, -.1, -.7],
      m: [.7, -.1, -.7],
      f: [.7, -.35, -.4],
      g: [-.7, -.35, -.4]
    }), ballKey(result + ratio * 3, "R", [-17, 53, 1], {
      n: [-.9, -.1, -.1],
      f: [.2, -.3, .2]
    }));
    result += item;
  }
  items.push(keyframe(.5 + .1, {
    hd: [-4, 6, 0]
  }), keyframe(result, {
    ...options2,
    hd: [-6, 0, 0]
  }), keyframe(result + .4, {
    ...startCarryPose(value),
    hd: offsetBallAngles(value.a.hd, -6, -6, 2)
  }, "out"), keyframe(result + 1.5, endCarryPose(value)));
  items2.push(ballKey(result, "RL", [0, 54, 18], {
    n: [-.85, -.15, .4],
    m: [.85, -.15, .4],
    f: [.4, -.2, .85],
    g: [-.4, -.2, .85]
  }), ballPoseTucked(result + .36, result + 1.5));
  return buildBallPreview(value, "waist", result + 1.5, items.sort((left, right) => left.t - right.t), items2, {
    live: .3,
    face: [[0, "smug"], [1.4, "grin"]],
    vary: {
      pose: .4,
      feet: .6
    },
    steps: stanceSteps(value.w + 3.5, value.out + 4, 1, -1)
  });
};
const ballPoseNeck = value => {
  const value2 = pairedArms([30, 110, 80, 128], [24, 8, 0], [20, -10], [6, 0]);
  return buildBallPreview(value, "neck", 6.4, [keyframe(0, startCarryPose(value)), keyframe(.7, {
    hip: [0, -4, 0],
    pel: [6, 0, 0],
    sp: [8, 0, 0],
    hd: [2, 0, 0],
    ...pairedArms([44, 22, -20, 88])
  }), keyframe(1.2, {
    hip: [0, -1.4, .6],
    pel: [0, 0, 0],
    sp: [-4, 0, 0],
    hd: [6, 0, 0],
    ...pairedArms([120, 40, 20, 90], [0, 0, 0], [14, -12], [12, 0])
  }, "out"), keyframe(1.7, {
    ...value2,
    hip: [4.6, -2.4, 1],
    pel: [-3, -6, -9.6],
    sp: [0, 6, 14],
    hd: [6, -8, -6]
  }), keyframe(2.7, {
    hip: [-4.4, -2.6, 1],
    pel: [-3, 5, 9.6],
    sp: [0, -6, -13],
    hd: [5, 8, 5]
  }), keyframe(3.6, {
    hip: [4.6, -2.4, 1],
    pel: [-3, -6, -9.6],
    sp: [0, 6, 13],
    hd: [3, -10, -5]
  }), keyframe(4.3, {
    hip: [0, -2, 1.6],
    pel: [-4, 0, 0],
    sp: [-9, 0, 0],
    hd: [-10, 0, 0]
  }), keyframe(4.7, {
    hip: [0, -3.6, 0],
    pel: [4, 0, 0],
    sp: [4, 0, 0],
    hd: [2, 0, 0],
    ...pairedArms([112, 40, 10, 84], [0, 0, 0], [14, -12], [8, 0])
  }), keyframe(5.1, {
    sp: [8, 0, 0],
    ...pairedArms([40, 22, -20, 90])
  }, "out"), keyframe(5.7, startCarryPose(value)), keyframe(6.4, {
    ...value.b
  })], [ballPoseTucked(0, .3), holdBallWide(.7, 66, 22), holdBallHigh(1.2, 107, 4), behindNeckKey(1.7, 2), behindNeckKey(2.7, -2), behindNeckKey(3.6, 2), behindNeckKey(4.3, 0, 88), holdBallHigh(4.72, 107, 3), holdBallWide(5.1, 70, 24), ballPoseTucked(5.65, 6.4)], {
    live: .5,
    face: [[0, "smug"], [2.2, "grin"], [5.2, "smug"]]
  });
};
const ballPoseBehind = value => {
  const options2 = {
    n: [-.75, -.3, -.6],
    m: [.75, -.3, -.6],
    f: [.5, -.75, -.2],
    g: [-.5, -.75, -.2]
  };
  const value2 = pairedArms([-32, 20, -30, 56], [24, 8, 0], [16, -10], [0, -8]);
  return buildBallPreview(value, "behind", 5.2, [keyframe(0, startCarryPose(value)), keyframe(.45, {
    hip: offsetBallAngles(value.a.hip, 0, -1, 1),
    R: [-26, 32, -10, 54],
    hd: [-2, -8, 0]
  }), keyframe(.9, {
    hip: [0, -1.6, 2.4],
    pel: [-4, 0, 0],
    sp: [-4, 0, 0],
    hd: [-8, 0, 0],
    ...value2
  }), keyframe(1.6, {
    hip: [4, -1.8, 2],
    pel: [-4, -6, -7],
    sp: [-4, 8, 9],
    hd: [-14, 20, -7]
  }), keyframe(2.5, {
    hip: [-4, -1.8, 2],
    pel: [-4, 6, 7],
    sp: [-4, -8, -9],
    hd: [-14, -20, 7]
  }), keyframe(2.95, {
    hip: [1, -7, 1],
    pel: [12, 4, 0],
    sp: [14, 10, 0],
    hd: [4, 14, -4],
    ...value2,
    L: [-34, 24, -20, 44]
  }), keyframe(3.24, {
    hip: [0, .6, 2.4],
    pel: [-3, 0, 0],
    sp: [-8, 0, -8],
    hd: [-14, 20, -14],
    L: [-52, 26, -16, 26],
    R: [8, 26, 0, 50],
    lc: [6, -8]
  }, "out"), keyframe(3.5, {
    hd: [-20, 14, -10],
    L: [40, 36, -10, 66],
    R: [44, 20, -20, 76]
  }), keyframe(3.94, {
    ...pairedArms([56, 16, -20, 74], [0, -20, 0], [10, -14]),
    hd: [-8, 4, 0],
    sp: [2, 0, 0],
    hip: [0, -2, 0]
  }), keyframe(4.16, {
    hip: [0, -4.4, 0],
    pel: [6, 0, 0],
    sp: [8, 0, 0],
    hd: [2, 0, 0],
    ...pairedArms([40, 14, -24, 84])
  }), keyframe(4.7, {
    ...endCarryPose(value),
    hd: offsetBallAngles(value.b.hd, -6, 6, 3)
  }), keyframe(5.2, {})], [ballPoseTucked(0, .16), ballKey(.5, "R", [-17.5, 51, -7], {
    n: [-.85, -.2, -.4],
    f: [.4, -.5, -.7]
  }), ballKey(.86, "RL", [0, 47.5, -15.5], options2), ballKey(1.6, "RL", [3.4, 47.5, -15.5], options2), ballKey(2.5, "RL", [-3.4, 47.5, -15.5], options2), ballKey(2.72, "RL", [0, 45, -20], options2), ballKey(2.9, "RL", [5, 42, -22], options2), ballKey(3.1, "L", [11, 46.5, -22.5], {
    m: [.35, -.8, -.5],
    g: [-.35, -.2, -.9]
  }), ballArcKey(3.25, [14, 61, -19.5]), holdBallWide(3.94, 70, 25, 5), holdBallLow(4.18, 59, 19, 0, 1), ballPoseTucked(4.64, 5.2)], {
    face: [[0, "neutral"], [1.2, "smug"], [3.2, "grin"], [4.6, "smug"]],
    live: .5
  });
};
const ballPoseRoll = value => {
  const value2 = pairedArms([-4, 92, 60, 10], [-104, 0, 0], [14, -20]);
  return buildBallPreview(value, "roll", 5.4, [keyframe(0, startCarryPose(value)), keyframe(.6, {
    hip: [-1, -4, 0],
    sp: [4, -6, -4],
    hd: [2, -14, 0],
    R: [16, 44, 0, 52],
    rw: [-80, 0, 0],
    rf: [14, -20],
    L: [10, 50, 20, 40]
  }), keyframe(1.05, {
    ...value2,
    R: [4, 106, 60, 10],
    L: [-4, 84, 60, 12],
    hip: [-4, -3.4, 0],
    pel: [4, 0, 4],
    sp: [6, 0, 9],
    hd: [6, -14, 8]
  }), keyframe(1.45, {
    hip: [-1, -5.4, 2],
    pel: [10, 0, 0],
    sp: [16, 0, 3],
    hd: [22, 0, 3]
  }), keyframe(1.85, {
    sp: [15, 0, -4],
    hd: [20, 6, -3],
    hip: [2, -5, 2]
  }), keyframe(2.25, {
    L: [4, 98, 60, 14],
    R: [-4, 88, 60, 12],
    hip: [4, -3.2, 0],
    pel: [4, 0, -4],
    sp: [5, 0, -6],
    hd: [0, 18, -6]
  }), keyframe(2.7, {
    L: [4, 108, 60, 12],
    sp: [4, 0, -10],
    hd: [2, 14, -6]
  }), keyframe(3.1, {
    hip: [1, -5.4, 2],
    pel: [10, 0, 0],
    sp: [16, 0, -3],
    hd: [22, 0, -3]
  }), keyframe(3.5, {
    sp: [15, 0, 4],
    hd: [20, -6, 3],
    hip: [-2, -5, 2]
  }), keyframe(3.95, {
    ...value2,
    R: [4, 98, 60, 14],
    hip: [-4, -3, 0],
    pel: [3, 0, 4],
    sp: [2, 0, 7],
    hd: [-4, -16, 5]
  }), keyframe(4.3, {
    R: [26, 44, 0, 64],
    rw: [-80, 0, 0],
    L: [10, 40, 10, 40],
    lw: [0, 0, 0],
    sp: [2, -4, 0],
    hd: [-6, -8, 2]
  }), keyframe(4.8, endCarryPose(value)), keyframe(5.4, {
    hd: offsetBallAngles(value.b.hd, -4, 8, 1)
  })], [ballPoseTucked(0, .22), rightPalmDown(.62, [-24, 62, 12]), heldBallKey(.8, "r"), ballRollKey(1.05, 0), ballRollKey(1.3, .24), ballRollKey(1.56, .5), ballRollKey(1.84, .76), ballRollKey(2.12, 1), ballRollKey(2.2, 1), heldBallKey(2.2001, "l"), heldBallKey(2.6, "l"), ballRollKey(2.7, 1), ballRollKey(2.96, .76), ballRollKey(3.22, .5), ballRollKey(3.5, .24), ballRollKey(3.8, 0), ballRollKey(3.86, 0), heldBallKey(3.8601, "r"), heldBallKey(4.2, "r"), rightPalmDown(4.36, [-20, 60, 14]), ballPoseTucked(4.76, 5.4)], {
    live: .2,
    vary: {
      pose: .25,
      feet: .5
    },
    face: [[0, "focus"], [2.2, "grin"], [4.4, "smug"]]
  });
};
const ballPosePalm = value => buildBallPreview(value, "palm", 5, [keyframe(0, startCarryPose(value)), keyframe(.7, {
  R: [22, 22, -4, 74],
  rw: [-82, 0, 0],
  rf: [14, -16],
  hd: [6, -8, 0]
}), keyframe(1.35, {
  ...value.a,
  sp: offsetBallAngles(value.a.sp, -6, 6, 2),
  R: [80, 22, 0, 30],
  rw: [-88, 0, 0],
  rc: [5, 9],
  hd: [-5, -14, -7],
  look: .2,
  ...value.rest
}, "out"), keyframe(2.2, {
  R: [84, 14, 0, 38],
  hd: [-1, -12, 9],
  hip: offsetBallAngles(value.a.hip, 0, .6, 0)
}), keyframe(2.8, {
  R: [80, 20, 0, 30],
  hd: [-7, -16, -4]
}), keyframe(3.1, {
  hd: [5, -14, -2]
}), keyframe(3.35, {
  hd: [-5, -12, -3]
}), keyframe(3.8, {
  ...value.b,
  R: [36, 24, 0, 66],
  look: 1,
  hd: offsetBallAngles(value.b.hd, 0, -4, 0)
}), keyframe(4.3, endCarryPose(value)), keyframe(5, {
  hd: offsetBallAngles(value.b.hd, -3, 8, 1)
})], [ballPoseTucked(0, .34), rightPalmDown(.68, [-18, 55, 14]), heldBallKey(.84, "r"), heldBallKey(3.76, "r"), rightPalmDown(3.92, [-18, 57, 15]), ballPoseTucked(4.26, 5)], {
  face: [[0, "neutral"], [1.2, "focus"], [3.2, "smug"]],
  touch: [touchWindow(0, 1.2, 3.6, value.spot, .42)]
});
const ballPoseOffer = value => buildBallPreview(value, "offer", 4.6, [keyframe(0, startCarryPose(value)), keyframe(.6, {
  R: [14, 24, -4, 84],
  rw: [-82, 0, 0],
  rf: [14, -16],
  hip: [-3, -4, -1],
  sp: [6, -14, -6],
  hd: [-2, 12, 0]
}), keyframe(.98, {
  hip: [1, -4, 4],
  pel: [6, 10, -3],
  sp: [4, 18, 4],
  R: [80, 2, 0, 6],
  rw: [-88, -8, 0],
  rc: [2, 13],
  hd: [-10, -20, -5]
}, "out"), keyframe(1.5, {
  hd: [-14, -18, -8]
}), keyframe(1.8, {
  hd: [-6, -18, -4],
  R: [76, 4, 0, 12]
}), keyframe(2.1, {
  hd: [-14, -18, -8],
  R: [80, 2, 0, 6]
}), keyframe(2.4, {
  hip: [1.4, -4.4, 4.4]
}), keyframe(2.66, {
  ...value.a,
  hip: offsetBallAngles(value.a.hip, -1, -1, -2),
  sp: offsetBallAngles(value.a.sp, -4, -14, 0),
  hd: [-6, 14, 4],
  ...ballPoseCarry,
  rc: [6, -6]
}, "hit"), keyframe(3.2, {
  hd: [-10, 22, 7],
  rc: [2, -2]
}), keyframe(3.6, {
  hd: [-6, 4, 2]
}), keyframe(4.6, endCarryPose(value))], [ballPoseTucked(0, .26), rightPalmDown(.6, [-16, 54, 12]), heldBallKey(.74, "r"), heldBallKey(2.42, "r"), ballPoseTucked(2.68, 4.6)], {
  face: [[0, "smug"], [2.5, "grin"], [3.8, "smug"]],
  steps: [...stanceSteps(value.w, value.out), createScriptedStep("R", .72, .94, -value.w, 11, -8, 5), createScriptedStep("R", 2.44, 2.68, -value.w, -3, -value.out - 4, 5)]
});
const ballPoseSqueeze = value => buildBallPreview(value, "squeeze", 5, [keyframe(0, startCarryPose(value)), keyframe(.7, {
  ...value.a,
  hd: [6, 0, 0],
  ...pairedArms([22, 14, -24, 52], [24, 8, 0], [16, -14])
}), keyframe(1.3, {
  hip: [0, -1, 0],
  pel: [0, 0, 0],
  sp: [-3, 0, 0],
  hd: [0, 0, 0],
  ...pairedArms([48, 44, -30, 108], [24, -10, 0], [10, -12], [5, 0])
}), keyframe(1.7, {
  sp: [-7, 0, 0],
  hd: [6, 0, 0],
  ...pairedArms([46, 54, -30, 110], [24, -10, 0], [8, -12], [10, 4]),
  hip: [0, -.4, .6]
}), keyframe(2.3, {
  hd: [2, 16, 0],
  hip: [1.4, -.8, .6]
}), keyframe(2.9, {
  hd: [3, -14, 0],
  hip: [-1.4, -.8, .6]
}), keyframe(3.4, {
  sp: [4, 0, 0],
  hd: [9, 0, 0],
  hip: [0, -2.4, 0],
  ...pairedArms([24, 14, -24, 54], [24, 8, 0], [16, -14], [-2, 2])
}), keyframe(4.1, endCarryPose(value)), keyframe(5, {
  hd: offsetBallAngles(value.b.hd, -3, 6, 0)
})], [ballPoseTucked(0, .3), holdBallLow(.72, 51, 17), ...[1.3, 1.7, 2.3, 2.9].map((item, index) => ballKey(item, "RL", [0, 69, 19 - (index === 1 ? 1 : 0)], {
  n: [-1, 0, .05],
  m: [1, 0, .05],
  f: [.05, .75, .65],
  g: [-.05, .75, .65]
})), holdBallLow(3.4, 52, 16), ballPoseTucked(4.05, 5)], {
  live: .4,
  face: [[0, "neutral"], [1.3, "focus"], [3.8, "neutral"]]
});
const ballPoseRead = value => {
  const apply = value2 => ({
    n: [-.85, .5 * value2, .1],
    m: [.85, -.5 * value2, .1],
    f: [.2, .55, .8],
    g: [-.2, .55, .8]
  });
  return buildBallPreview(value, "read", 5.4, [keyframe(0, startCarryPose(value)), keyframe(.8, {
    ...value.a,
    hd: [16, 0, -4],
    look: .2,
    sp: offsetBallAngles(value.a.sp, 5, 0, 0),
    ...pairedArms([44, 20, -20, 88], [0, -10, 0], [14, -14], [2, 2])
  }), keyframe(1.4, {
    hd: [18, 4, 6],
    L: [52, 18, -20, 88],
    R: [38, 22, -20, 90]
  }), keyframe(2, {
    hd: [17, -4, -6],
    L: [38, 22, -20, 90],
    R: [52, 18, -20, 88]
  }), keyframe(2.5, {
    hd: [15, 2, 5],
    L: [50, 18, -20, 90],
    R: [40, 22, -20, 90]
  }), keyframe(3, {
    ...value.b,
    hd: [6, 0, 0],
    sp: offsetBallAngles(value.b.sp, 3, 0, 0),
    L: [40, 20, -30, 84],
    lw: [-40, 0, 0],
    R: [66, 30, -10, 100],
    rw: [60, -20, 0],
    rf: [8, -14]
  }), keyframe(3.22, {
    R: [54, 20, -20, 84],
    hd: [10, 0, 0]
  }, "hit"), keyframe(3.4, {
    R: [64, 28, -10, 96]
  }), keyframe(3.6, {
    R: [54, 20, -20, 84],
    hd: [2, 0, 0]
  }, "hit"), keyframe(4.2, {
    ...endCarryPose(value),
    look: 1
  }), keyframe(5.4, {
    hd: offsetBallAngles(value.b.hd, -2, 10, 0)
  })], [ballPoseTucked(0, .34), ballKey(.8, "RL", [0, 66, 22], apply(.2)), ballKey(1.4, "RL", [.6, 67, 22], apply(1.2)), ballKey(2, "RL", [-.6, 67, 22], apply(-1.2)), ballKey(2.5, "RL", [0, 67, 22], apply(1)), ballKey(2.76, "L", [1, 64, 21], {
    m: [.5, -.85, .1],
    g: [-.5, .1, .85]
  }), ballKey(3.64, "L", [1, 63, 21], {
    m: [.5, -.85, .1],
    g: [-.5, .1, .85]
  }), ballKey(3.84, "R", [-6, 61, 19], {
    n: [-.8, -.2, .4],
    f: [.4, 0, .9]
  }), ballPoseTucked(4.2, 5.4)], {
    face: [[0, "focus"], [2.8, "smug"]],
    beats: [3.22, 3.6],
    live: .5
  });
};
const ballPosePolish = value => {
  const apply = value2 => ({
    n: [-.9, value2, .15],
    m: [.9, -value2, .15],
    f: [.35, .1, .9],
    g: [-.35, .1, .9]
  });
  const items = [0, 1, 2, 3, 4].map(item => .8 + item * .24);
  return buildBallPreview(value, "polish", 5.2, [keyframe(0, startCarryPose(value)), keyframe(.76, {
    ...value.a,
    hd: [16, 0, 0],
    look: .3,
    sp: offsetBallAngles(value.a.sp, 8, 0, 0),
    ...pairedArms([20, 22, -34, 78], [0, 0, 0], [12, -12])
  }), ...items.map((item, index) => keyframe(item + .12, {
    sp: offsetBallAngles(value.a.sp, 8, index % 2 ? 5 : -5, 0),
    hip: offsetBallAngles(value.a.hip, index % 2 ? .8 : -.8, -1, 0),
    L: [index % 2 ? 26 : 14, 22, -34, 78],
    R: [index % 2 ? 14 : 26, 22, -34, 78]
  })), keyframe(2.4, {
    hip: [0, -1, .6],
    pel: [-1, 0, 0],
    sp: [-6, 0, 0],
    hd: [-8, 0, 6],
    ...pairedArms([78, 16, -14, 66], [-20, -20, 0], [12, -14], [6, 4])
  }, "out"), keyframe(3, {
    hd: [-10, 0, -8],
    sp: [-7, 4, 0]
  }), keyframe(3.5, {
    hd: [-4, 0, 0],
    look: 1
  }), keyframe(4.1, {
    ...endCarryPose(value),
    hd: offsetBallAngles(value.b.hd, 4, 0, 0)
  }), keyframe(5.2, {
    hd: offsetBallAngles(value.b.hd, -3, 8, 0)
  })], [ballPoseTucked(0, .3), ballKey(.76, "RL", [0, 58, 17.5], apply(0)), ...items.map((item, index) => ballKey(item + .12, "RL", [index % 2 ? 2.4 : -2.4, 58.5, 16.5], apply(index % 2 ? .55 : -.55))), ballKey(2.4, "RL", [0, 85, 26], apply(.1)), ballKey(3, "RL", [0, 86, 26], apply(-.7)), ballKey(3.5, "RL", [0, 82, 25], apply(.2)), ballPoseTucked(4.1, 5.2)], {
    face: [[0, "focus"], [2.3, "grin"], [3.9, "smug"]],
    live: .5
  });
};
const ballPoseDrum = value => {
  const beats = [.9, 1.3, 1.5, 1.7, 2.1, 2.3, 2.5, 2.9, 3.1, 3.3, 3.5];
  const options2 = {
    n: [-.3, -.85, .4],
    f: [.95, .05, .3]
  };
  return buildBallPreview(value, "drum", 4.8, [keyframe(0, startCarryPose(value)), keyframe(.6, {
    R: [16, 20, -50, 86],
    rw: [-50, 0, 0],
    L: [44, 26, -30, 84],
    lw: [60, -20, 0],
    lf: [6, -10],
    hd: [4, 0, 0]
  }), ...beats.flatMap((first, second) => {
    const value2 = second % 2 ? -1 : 1;
    return [keyframe(first, {
      hip: [3 * value2, -4.6, 0],
      pel: [4, -4 * value2, -6 * value2],
      sp: [8, 5 * value2, 7 * value2],
      hd: [9, 4 * value2, -4 * value2],
      L: [38, 18, -30, 74],
      lc: [-2, 4]
    }, "hit"), ...(second < beats.length - 1 && beats[second + 1] - first > .3 ? [keyframe(first + .22, {
      hip: [0, -2, 0],
      hd: [-3, 0, 0],
      L: [54, 30, -20, 84],
      lc: [6, 2]
    })] : [])];
  }), keyframe(3.9, {
    hip: [0, -2, 0],
    hd: [-10, 8, 4],
    L: [60, 60, 10, 60],
    lw: [0, -20, 0],
    sp: [-4, 0, 0],
    pel: [0, 0, 0]
  }, "out"), keyframe(4.4, endCarryPose(value)), keyframe(4.8, {})], [ballPoseTucked(0, .24), traceCarry(.6, 3.86, "R", [-5.5, 8.5, 17.5], false, options2), ballPoseTucked(4.3, 4.8)], {
    live: .3,
    face: "grin",
    beats,
    vary: {
      pose: .3,
      feet: .5
    },
    touch: beats.map(item => touchWindow(0, item - .015, item + .03, {
      on: "hips",
      at: [[-3.4, 16, 17.5]],
      n: [.15, 1, .05],
      f: [-.65, -.1, .75]
    }, .085))
  });
};
const ballPoseEar = value => buildBallPreview(value, "ear", 5, [keyframe(0, startCarryPose(value)), keyframe(.6, {
  R: [40, 34, 10, 96],
  hd: [2, -8, 0]
}), keyframe(1.1, {
  ...value.b,
  R: [74, 66, 60, 138],
  rw: [-20, -30, 0],
  rf: [8, -20],
  rc: [9, 2],
  hd: [4, 10, -13],
  look: .2,
  L: [62, 10, -40, 110],
  lw: [40, -20, 0],
  lf: [66, 20]
}), keyframe(1.5, {
  L: [70, -4, -50, 96]
}), ...[1.66, 1.86, 2.16].flatMap(value2 => [keyframe(value2, {
  L: [76, -18, -50, 86],
  lw: [40, 20, 0]
}, "hit"), keyframe(value2 + .1, {
  L: [68, -6, -50, 98],
  lw: [40, -20, 0]
})]), keyframe(2.7, {
  hd: [6, 14, -17],
  L: [50, 14, -30, 100],
  hip: offsetBallAngles(value.b.hip, -1, -.6, 0)
}), keyframe(3.3, {
  hd: [2, 4, -9],
  look: 1
}), keyframe(3.6, {
  hd: [-6, 0, 6],
  lc: [11, 0],
  L: [20, 40, 40, 90],
  lw: [-70, -10, 0],
  lf: [10, -16]
}, "out"), keyframe(4, {
  R: [30, 34, 0, 88],
  lc: [2, 0]
}), keyframe(4.5, {
  ...endCarryPose(value)
}), keyframe(5, {})], [ballPoseTucked(0, .26), ballKey(.64, "R", [-18, 66, 14], {
  n: [-.5, -.8, .2],
  f: [.2, .3, .95]
}), traceCarry(1.1, 3.4, "R", [-15.5, 15, 2.5], true, {
  n: [-.85, -.45, .2],
  f: [.15, .9, -.2]
}), ballKey(3.95, "R", [-19, 64, 13], {
  n: [-.5, -.8, .2],
  f: [.2, .3, .95]
}), ballPoseTucked(4.4, 5)], {
  face: [[0, "neutral"], [1.2, "focus"], [3.5, "grin"], [4.4, "smug"]],
  beats: [1.66, 1.86, 2.16],
  live: .4
});
const ballPoseShoulder = value => buildBallPreview(value, "shoulder", 5.6, [keyframe(0, startCarryPose(value)), keyframe(.62, {
  R: [44, 36, 10, 96],
  hd: [2, -8, 0],
  hip: offsetBallAngles(value.a.hip, 0, -2, 0)
}), keyframe(1.1, {
  ...value.b,
  sp: offsetBallAngles(value.b.sp, -3, 0, 0),
  R: [70, 50, 60, 146],
  rw: [-60, -50, 0],
  rf: [10, -20],
  rc: [8, 2],
  hd: offsetBallAngles(value.b.hd, -3, 6, 8),
  ...value.rest
}, "out"), keyframe(2, {
  hd: offsetBallAngles(value.b.hd, -5, 22, 8)
}), keyframe(2.8, {
  hd: offsetBallAngles(value.b.hd, -2, 6, 7)
}), keyframe(3.5, {
  ...value.a,
  sp: offsetBallAngles(value.a.sp, -3, 0, 0),
  hd: offsetBallAngles(value.a.hd, -4, -6, 9)
}), keyframe(4.2, {
  hd: offsetBallAngles(value.a.hd, 3, -8, 2)
}), keyframe(4.6, {
  R: [40, 36, 10, 92],
  hip: offsetBallAngles(value.a.hip, 0, -2, 0),
  rc: [0, 0]
}), keyframe(5.1, {
  ...startCarryPose(value)
}), keyframe(5.6, {})], [ballPoseTucked(0, .26), ballKey(.66, "R", [-18, 66, 14], {
  n: [-.45, -.85, .2],
  f: [.2, .2, .95]
}), traceCarry(1.12, 4.24, "R", [-15.5, 14, .5], true, {
  n: [-.3, -.3, .9],
  f: [.1, .85, -.5]
}), ballKey(4.62, "R", [-18, 65, 14], {
  n: [-.45, -.85, .2],
  f: [.2, .2, .95]
}), ballPoseTucked(5.05, 5.6)], {
  touch: [touchWindow(0, 1.1, 4.3, value.spot, .42)],
  live: .5
});
const ballPoseTall = value => buildBallPreview(value, "tall", 5, [keyframe(0, startCarryPose(value)), keyframe(.62, {
  hip: [0, -4, 0],
  pel: [6, 0, 0],
  sp: [10, 0, 0],
  hd: [10, 0, 0],
  ...pairedArms([40, 18, -24, 80])
}), keyframe(1.2, {
  ...pairedArms([166, 2, -10, 16], [40, -40, 0], [12, -10], [16, 0]),
  hip: [0, 1.4, .6],
  pel: [-1, 0, 0],
  sp: [-8, 0, 0],
  hd: [-14, 0, 0]
}, "out"), keyframe(1.8, {
  hip: [-5, .4, .6],
  pel: [-1, 0, 8],
  sp: [-3, 0, 20],
  hd: [-6, 0, 8]
}), keyframe(2.6, {
  hip: [5, .4, .6],
  pel: [-1, 0, -8],
  sp: [-3, 0, -20],
  hd: [-6, 0, -8]
}), keyframe(3.1, {
  hip: [0, 1.8, .6],
  pel: [-2, 0, 0],
  sp: [-12, 0, 0],
  hd: [-20, 0, 0]
}), keyframe(3.64, {
  hip: [0, -4.4, 0],
  pel: [6, 0, 0],
  sp: [10, 0, 0],
  hd: [4, 0, 0],
  ...pairedArms([54, 18, -20, 74], [24, 8, 0], [14, -12], [-2, 4])
}, "out"), keyframe(4.24, endCarryPose(value)), keyframe(5, {
  hd: offsetBallAngles(value.b.hd, -2, 8, 0)
})], [ballPoseTucked(0, .3), holdBallLow(.64, 60, 21), heldBallKey(.8, "r2"), heldBallKey(3.3, "r2"), holdBallLow(3.66, 62, 22), ballPoseTucked(4.24, 5)], {
  live: .4,
  face: [[0, "neutral"], [1.2, "focus"], [3.5, "smug"]]
});
const ballPoseSit = value => buildBallPreview(value, "sit", 7.6, [keyframe(0, startCarryPose(value)), keyframe(.5, {
  hip: [0, -6, 1],
  pel: [14, 0, 0],
  sp: [10, 0, 0],
  hd: [2, -10, 0],
  R: [-20, 34, 0, 40],
  ...value.free
}), keyframe(1, {
  hip: [0, -26, -5],
  pel: [30, 0, 0],
  sp: [22, 0, 0],
  hd: [-12, 0, 0],
  R: [-24, 26, -10, 26],
  L: [40, 30, 0, 40]
}), keyframe(1.5, {
  hip: [0, -32.4, -12],
  pel: [8, 0, 0],
  sp: [30, 0, 0],
  hd: [-14, 0, 0],
  ...pairedArms([60, 12, -44, 56], [16, 12, 0], [36, 4], [0, 8])
}, "out"), keyframe(1.75, {
  hip: [0, -31.4, -12]
}), keyframe(2.6, {
  hd: [-14, 28, 2],
  sp: [28, 10, 4],
  hip: [1, -31.8, -12]
}), keyframe(3.4, {
  hd: [-18, -24, -3],
  sp: [28, -10, -4],
  hip: [-1, -31.8, -12]
}), keyframe(4, {
  hd: [4, 0, 0],
  sp: [38, 0, 0]
}), keyframe(4.6, {
  hd: [-20, 6, 0],
  sp: [10, 0, 0],
  pel: [2, 0, 0],
  ...pairedArms([34, 50, 24, 74], [-50, -6, 0], [12, -16], [8, 0])
}, "out"), keyframe(5.1, {
  hd: [-14, -6, 0],
  sp: [16, 0, 0]
}), keyframe(5.7, {
  hip: [0, -26, -3],
  pel: [34, 0, 0],
  sp: [18, 0, 0],
  hd: [-14, 0, 0],
  R: [-26, 24, -10, 24],
  rw: [24, 8, 0],
  L: [40, 26, 0, 36],
  lw: [24, 8, 0],
  lf: [30, 6],
  rf: [30, 6],
  lc: [0, 0],
  rc: [0, 0]
}), keyframe(6.2, {
  hip: [0, -5, .6],
  pel: [10, 0, 0],
  sp: [8, 0, 0],
  hd: [-4, -6, 0],
  R: [-14, 32, 0, 56],
  ...value.free
}), keyframe(6.8, endCarryPose(value)), keyframe(7.6, {
  hd: offsetBallAngles(value.b.hd, -4, 8, 1)
})], [ballPoseTucked(0, .3), ballKey(.6, "R", [-17, 44, -7], {
  n: [-.7, .5, -.4],
  f: [.1, -.9, .2]
}), ballKey(.96, "R", [-6, 18, -13], {
  n: [-.8, .5, 0],
  f: [.3, -.85, -.2]
}), ballBounceKey(1.1, -1, -13, 0), ballBounceKey(5.64, -1, -13, 0), ballKey(5.76, "R", [-6, 13, -13], {
  n: [-.8, .5, 0],
  f: [.3, -.85, -.2]
}), ballKey(6.18, "R", [-17.5, 48, -3], {
  n: [-.8, .1, -.3],
  f: [.2, -.8, .4]
}), ballPoseTucked(6.7, 7.6)], {
  live: .6,
  face: [[0, "neutral"], [1.5, "smug"], [4.4, "grin"], [6.2, "smug"]],
  vary: {
    pose: .4,
    feet: .3
  },
  touch: bothHands(1.5, 4.2, offeringTargets, .36),
  steps: [createScriptedStep("L", .1, .36, 14, 13, 30, 5), createScriptedStep("R", .26, .52, -14, 11, -32, 5), createScriptedStep("L", 6.2, 6.44, value.w, 2, value.out, 4), createScriptedStep("R", 6.4, 6.66, -value.w, -3, -value.out - 4, 4)]
});
const spinningHand = {
  R: [54, 24, 10, 98],
  rw: [20, -34, 0],
  rf: [2, 30],
  rc: [4, 2]
};
const ballPoseTip = value => buildBallPreview(value, "tip", 6, [keyframe(0, startCarryPose(value)), keyframe(.6, {
  ...value.a,
  hd: [6, -6, 0],
  ...pairedArms([48, 18, -20, 92], [0, -20, 0], [12, -14])
}), keyframe(.82, {
  sp: offsetBallAngles(value.a.sp, 2, 10, 0),
  L: [52, 6, -30, 88],
  R: [42, 34, 0, 92]
}), keyframe(1, {
  sp: offsetBallAngles(value.a.sp, -2, -10, 0),
  L: [58, 40, 0, 70],
  ...spinningHand,
  R: [50, 14, 0, 96],
  hd: [-6, -16, -4],
  look: .4
}, "hit"), keyframe(1.4, {
  ...spinningHand,
  ...value.free
}), keyframe(2.2, {
  hd: [-10, -20, -5],
  R: [58, 26, 10, 96]
}), keyframe(2.9, {
  hd: [-5, 6, 2],
  look: 1
}), keyframe(3.4, {
  hd: [-10, -18, -3],
  look: .4,
  L: [100, 14, -30, 62],
  lw: [-6, 0, 0],
  lf: [8, -10],
  lc: [8, 8]
}), keyframe(3.6, {
  L: [116, -30, -24, 34],
  lw: [0, 24, 0],
  lc: [10, 13]
}, "out"), keyframe(3.8, {
  L: [100, 14, -10, 48],
  lc: [6, 5]
}), keyframe(4.3, {
  ...value.free,
  ...value.b,
  hd: [-8, -16, 0]
}), keyframe(4.64, {
  ...spinningHand,
  R: [58, 26, 10, 96],
  hd: [-2, 0, 0],
  look: 1,
  L: [40, 26, -10, 84]
}), keyframe(5.02, {
  ...pairedArms([46, 18, -20, 90], [24, 8, 0], [14, -14], [0, 0])
}, "out"), keyframe(5.56, endCarryPose(value)), keyframe(6, {})], [ballPoseTucked(0, .24), holdBallWide(.6, 72, 22, -3), ballKey(.84, "RL", [-5, 74, 22], {
  n: [-.7, -.1, .65],
  m: [.7, -.1, -.65],
  f: [.3, .5, .8],
  g: [-.3, .5, .8]
}), ballKey(1, "RL", [-9, 82, 22], {
  n: [-.7, -.5, -.5],
  m: [.7, -.1, .65]
}), fingertipKey(1.1), fingertipKey(4.66), holdBallLow(5.04, 63, 21, 0, -4), ballPoseTucked(5.58, 6)], {
  live: .5,
  face: [[0, "focus"], [2.6, "smug"], [3.5, "focus"], [4.4, "smug"]],
  vary: {
    pose: .35,
    feet: .6
  }
});
const ballPoseRelease = value => buildBallPreview(value, "release", .55, [keyframe(0, startCarryPose(value)), keyframe(.55, {
  hip: [0, -8, 0],
  pel: [16, 0, 0],
  sp: [10, 0, 0],
  hd: [-6, 0, 0],
  R: [30, 30, -16, 66],
  rw: [50, 0, 0],
  rf: [14, -16],
  L: [30, 40, -8, 60]
})], [ballPoseTucked(0, .16), ballKey(.55, "R", [-21, 46, 14], {
  n: [-.25, 1, -.1],
  f: [.1, -.2, 1]
})], {
  live: .3,
  steps: [createScriptedStep("L", .05, .3, 13, 7, 14, 4), createScriptedStep("R", .25, .5, -13, -3, -22, 4)]
});
const ballPoseGather = value => buildBallPreview(value, "gather", 1.9, [keyframe(0, {
  ...weightLeft,
  hip: [0, -8, 0],
  pel: [16, 0, 0],
  sp: [10, 0, 0],
  hd: [-6, 0, 0],
  R: [34, 30, -16, 70],
  rw: [50, 0, 0],
  rf: [14, -16],
  L: [30, 40, -8, 60]
}), keyframe(.34, {
  hip: [0, -6, 0],
  pel: [10, 0, 0],
  sp: [10, 4, 0],
  ...pairedArms([36, 16, -24, 76], [24, 8, 0], [14, -14])
}), keyframe(.9, {
  ...startCarryPose(value),
  hd: offsetBallAngles(value.a.hd, -5, 0, 0)
}, "out"), keyframe(1.9, {
  hd: offsetBallAngles(value.a.hd, -2, 10, 0)
})], [ballKey(0, "R", [-21, 46, 14], {
  n: [-.25, 1, -.1],
  f: [.1, -.2, 1]
}), ballKey(.14, "R", [-17, 49, 17], {
  n: [-.7, .3, .6]
}), holdBallLow(.36, 57, 20, 0, -2), ballPoseTucked(.86, 1.9)], {
  live: .4
});

export { ballPoseBehind, ballPoseDrum, ballPoseEar, ballPoseGather, ballPoseNeck, ballPoseOffer, ballPosePalm, ballPosePolish, ballPoseRead, ballPoseRelease, ballPoseRoll, ballPoseShoulder, ballPoseSit, ballPoseSqueeze, ballPoseTall, ballPoseTip, ballPoseWaist }
