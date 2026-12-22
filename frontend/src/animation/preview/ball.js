// Trick tracks, dribble variants and stage poses. See issues 069.

import { ballPoseTucked, buildBallPreview, endCarryPose, holdBallLow, holdBallWide, leftPalmDown, offsetBallAngles, rightPalmDown, startCarryPose } from './grips.js'
import { keyframe, mirroredKeys } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey, chestTarget, mirrorTouchTarget, pairedArms, stanceSteps, touchWindow } from '../poses.js'
import { createScriptedStep } from '../steps.js'

const ballPoseLook = value => buildBallPreview(value, "look", 3.1, [keyframe(0, startCarryPose(value)), keyframe(.8, {
  hd: offsetBallAngles(value.a.hd, -2, 20, -1),
  hip: offsetBallAngles(value.a.hip, .8, -.4, 0)
}), keyframe(1.3, {
  hd: offsetBallAngles(value.a.hd, 1, 7, 0)
}), keyframe(1.8, {
  ...value.b,
  hd: offsetBallAngles(value.b.hd, 3, 0, 0)
}), keyframe(2.4, {
  hd: offsetBallAngles(value.b.hd, -4, -21, 1),
  hip: offsetBallAngles(value.b.hip, -.8, .3, 0)
}), keyframe(3.1, {
  hd: offsetBallAngles(value.b.hd, -1, -8, 0)
})], [ballPoseTucked(0, 3.1)], {
  face: [[0, "neutral"], [2.2, "smug"]]
});
const ballPoseHitch = value => buildBallPreview(value, "hitch", 2.9, [keyframe(0, startCarryPose(value)), keyframe(.7, {
  ...value.b,
  hip: offsetBallAngles(value.b.hip, 0, -1.4, 0),
  hd: offsetBallAngles(value.b.hd, 4, -8, 0)
}), keyframe(.95, {
  hip: offsetBallAngles(value.b.hip, -1.6, .8, 0),
  pel: offsetBallAngles(value.b.pel, 0, 0, 3),
  rc: [9, -2],
  hd: offsetBallAngles(value.b.hd, -4, 0, 0)
}, "out"), keyframe(1.3, {
  hip: offsetBallAngles(value.b.hip, 0, -.8, 0),
  pel: value.b.pel,
  rc: [2, -2]
}), keyframe(2, {
  hd: offsetBallAngles(value.b.hd, -3, 12, 1)
}), keyframe(2.9, {
  hd: offsetBallAngles(value.b.hd, 0, 6, 0)
})], [ballPoseTucked(0, .78), ballPoseTucked(.96, 1.02, 1, 3.6), ballPoseTucked(1.24, 2.9)], {
  face: "neutral"
});
const ballPoseRestHand = value => buildBallPreview(value, "hand", 3.9, [keyframe(0, startCarryPose(value)), keyframe(.7, {
  ...value.rest,
  hd: offsetBallAngles(value.a.hd, 2, -4, 0)
}), keyframe(1.4, {
  hd: offsetBallAngles(value.a.hd, -4, -20, -1)
}), keyframe(2, {
  ...value.b,
  hd: offsetBallAngles(value.b.hd, 1, 4, 0)
}), keyframe(2.7, {
  hd: offsetBallAngles(value.b.hd, -4, 20, 1),
  hip: offsetBallAngles(value.b.hip, value.b.hip[0] * .2, 0, 0)
}), keyframe(3.2, {
  ...value.rest
}), keyframe(3.9, {
  ...value.free,
  hd: offsetBallAngles(value.b.hd, -1, 8, 0)
})], [ballPoseTucked(0, 3.9)], {
  touch: [touchWindow(0, .68, 3.2, value.spot, .42)]
});
const ballPoseChange = value => {
  const options2 = {
    n: [-.75, -.3, -.6],
    m: [.75, -.3, -.6],
    f: [.5, -.75, -.2],
    g: [-.5, -.75, -.2]
  };
  return buildBallPreview(value, "change", 2.7, [keyframe(0, startCarryPose(value)), keyframe(.42, {
    hip: [-3.6, -4, 2],
    pel: [-2, -12, 5],
    sp: [2, -10, -6],
    R: [-26, 32, -10, 54],
    L: [-6, 40, 0, 40],
    hd: [2, -16, -2]
  }), keyframe(.72, {
    hip: [0, -3, 3.4],
    pel: [-5, 0, 0],
    sp: [-3, 0, 0],
    hd: [-3, 4, 0],
    ...pairedArms([-32, 20, -30, 54], [24, 8, 0], [16, -10], [0, -8])
  }), keyframe(1.05, {
    hip: [3.6, -3.4, 2],
    pel: [-2, 12, -5],
    sp: [1, 12, 6],
    hd: [-2, 20, 3],
    L: [-26, 32, -10, 54],
    R: [-6, 44, 10, 36],
    lc: [0, 0],
    rc: [0, 0]
  }), keyframe(1.6, {
    ...mirroredKeys(startCarryPose(value))
  }, "out"), keyframe(2.7, {
    hd: [value.a.hd[0] - 3, -value.a.hd[1] + 10, -value.a.hd[2]]
  })], [ballPoseTucked(0, .14), ballKey(.44, "R", [-17, 50, -7], {
    n: [-.85, -.2, -.4],
    f: [.4, -.5, -.7]
  }), ballKey(.72, "RL", [0, 48, -16.5], options2), ballKey(1.02, "L", [17, 50, -7], {
    m: [.85, -.2, -.4],
    g: [-.4, -.5, -.7]
  }), ballPoseTucked(1.46, 2.7, -1)], {
    live: .4,
    face: [[0, "neutral"], [1, "smug"]],
    steps: [...stanceSteps(value.w, value.out), createScriptedStep("L", .8, 1.06, value.w + 1, -3, value.out + 4, 4)],
    scene: {
      swaps: true
    }
  });
};
const ballPoseThrough = value => buildBallPreview(value, "through", 3, [keyframe(0, startCarryPose(value)), keyframe(.46, {
  hip: [-1, -7, -1],
  pel: [16, -8, 0],
  sp: [12, -6, 0],
  hd: [-4, -4, 0],
  R: [22, 28, -10, 58],
  rw: [56, 0, 0],
  rf: [14, -16],
  L: [24, 44, 0, 50]
}), keyframe(.68, {
  hip: [0, -13, -2],
  pel: [24, 6, 0],
  sp: [18, 8, 0],
  hd: [-8, 0, 0],
  R: [34, 12, -24, 26],
  rw: [40, 24, 0]
}, "hit"), keyframe(.98, {
  hip: [2, -10, -1],
  pel: [18, 12, 0],
  sp: [14, 10, 0],
  L: [4, 34, 0, 44],
  lw: [40, 0, 0],
  lf: [14, -16],
  R: [30, 40, 0, 46],
  hd: [-4, 8, 0]
}), keyframe(1.4, {
  hip: [2, -3, .6],
  pel: [2, 6, -3],
  sp: [2, 6, 4],
  hd: [-6, 10, 0],
  L: [20, 30, -10, 84]
}), keyframe(1.9, {
  ...mirroredKeys(startCarryPose(value))
}, "out"), keyframe(3, {
  hd: [value.a.hd[0] - 4, -value.a.hd[1] - 12, -value.a.hd[2]]
})], [ballPoseTucked(0, .14), ballKey(.46, "R", [-19, 45, 13], {
  n: [-.4, .9, .1],
  f: [.2, -.2, .95]
}), ballKey(.66, "R", [-9, 29, 13], {
  n: [-.35, .8, .45],
  f: [.2, -.7, .6]
}), ballArcKey(.7, [-7, 25, 11.5]), ballBounceKey(.8, 0, 2), ballKey(.98, "L", [14, 33, -7], {
  m: [.55, .3, -.75],
  g: [-.2, -.9, .3]
}), ballKey(1.36, "L", [18.5, 52, 4], {
  m: [.85, -.3, .2],
  g: [-.3, -.5, .8]
}), ballPoseTucked(1.78, 3, -1)], {
  live: .3,
  face: [[0, "neutral"], [1.2, "smug"]],
  beats: [.8],
  steps: [...stanceSteps(value.w, value.out), createScriptedStep("L", .3, .52, 14, 12, 12, 5), createScriptedStep("R", .36, .6, -13, -9, -26, 4), createScriptedStep("L", 1.36, 1.6, value.w, 3, value.out, 4), createScriptedStep("R", 1.56, 1.8, -value.w, -2, -value.out - 4, 4)],
  scene: {
    swaps: true
  }
});
const ballPoseGreet = value => buildBallPreview(value, "greet", 3.9, [keyframe(0, startCarryPose(value)), keyframe(.7, {
  hd: offsetBallAngles(value.a.hd, 3, 8, 0),
  L: [8, 18, 0, 44]
}), keyframe(1.2, {
  hd: [-8, 10, -5],
  L: [56, 40, 10, 122],
  lw: [30, -10, 0],
  lf: [58, -20],
  lc: [8, 2],
  sp: offsetBallAngles(value.a.sp, -3, -2, 0)
}, "out"), keyframe(1.5, {
  hd: [-14, 14, -6]
}), keyframe(1.72, {
  L: [72, 48, 20, 58],
  lw: [20, -20, 0],
  hd: [-7, 14, -4]
}, "whip"), keyframe(2.2, {
  L: [66, 46, 18, 52],
  hd: [-9, 14, -5]
}), keyframe(2.9, {
  ...value.b,
  ...value.free,
  hd: offsetBallAngles(value.b.hd, 0, 10, 0)
}), keyframe(3.9, {
  hd: offsetBallAngles(value.b.hd, -2, -6, 0)
})], [ballPoseTucked(0, 3.9)], {
  face: [[0, "smug"], [1.4, "grin"], [3, "smug"]]
});
// Keep the ball tucked on the right during the 4.9-second point and bring the left hand to the chest from 2.68 to 3.5 seconds.
const ballPosePoint = idleStance => buildBallPreview(idleStance, "point", 4.9, [keyframe(0, startCarryPose(idleStance)), keyframe(.8, {
  hd: offsetBallAngles(idleStance.a.hd, 1, 12, 0),
  L: [30, 34, 0, 90],
  lf: [50, 0],
  sp: offsetBallAngles(idleStance.a.sp, 0, 8, 0)
}), keyframe(1.05, {
  hip: [-2, -3, 1.6],
  pel: [2, -8, 4.8],
  sp: [0, -18, -6.2],
  hd: [-4, 16, 4],
  L: [92, 30, 0, 6],
  lw: [40, 0, 0],
  lf: [60, 26],
  lc: [6, 11]
}, "hit"), keyframe(1.7, {
  hd: [-7, 12, 5],
  L: [90, 32, 0, 12]
}), keyframe(2.4, {
  ...idleStance.b,
  hd: offsetBallAngles(idleStance.b.hd, 3, 0, 0),
  L: [44, 36, -30, 96],
  lf: [70, 24]
}), keyframe(2.7, {
  sp: offsetBallAngles(idleStance.b.sp, 4, 0, 0),
  L: [40, 26, -50, 112],
  lc: [2, 4]
}, "hit"), keyframe(3.3, {
  hd: offsetBallAngles(idleStance.b.hd, -6, 2, 0),
  sp: offsetBallAngles(idleStance.b.sp, -4, 0, 0)
}), keyframe(4.1, {
  ...idleStance.free
}), keyframe(4.9, {
  hd: offsetBallAngles(idleStance.b.hd, -1, 8, 0)
})], [ballPoseTucked(0, 4.9)], {
  face: [[0, "smug"], [.9, "grin"], [2.5, "smug"]],
  touch: [touchWindow(0, 2.68, 3.5, mirrorTouchTarget(chestTarget), .24)],
  steps: [...stanceSteps(idleStance.w, idleStance.out), createScriptedStep("L", .92, 1.08, idleStance.w - 1, 10, 8, 4), createScriptedStep("L", 2, 2.24, idleStance.w, 2, idleStance.out, 4)]
});
const ballPoseLob = ({
  a: value,
  b: value2,
  ...value3
}) => buildBallPreview({
  ...value3
}, "lob", 4.4, [keyframe(0, startCarryPose({
  a: value,
  ...value3
})), keyframe(.98, {
  hip: offsetBallAngles(value.hip, 0, -2.6, 0),
  sp: offsetBallAngles(value.sp, 4, 0, 0),
  hd: [8, -12, 0],
  R: [22, 22, -4, 74],
  rw: [-80, 0, 0],
  rf: [14, -14],
  rc: [-2, 0]
}), keyframe(1.22, {
  hip: offsetBallAngles(value.hip, 0, .8, 0),
  sp: offsetBallAngles(value.sp, -2, 0, 0),
  hd: [-8, -10, 0],
  R: [40, 20, -4, 74]
}, "out"), keyframe(1.62, {
  hip: offsetBallAngles(value.hip, 0, -2.2, 0),
  hd: [5, -10, 0],
  R: [24, 22, -4, 74]
}), keyframe(1.9, {
  hip: offsetBallAngles(value.hip, 0, -4.4, -.6),
  sp: offsetBallAngles(value.sp, 7, 0, 0),
  hd: [9, -10, 0],
  R: [14, 22, -4, 78]
}), keyframe(2.12, {
  hip: offsetBallAngles(value.hip, 0, 1.4, 1),
  sp: offsetBallAngles(value.sp, -6, 0, 0),
  hd: [-16, -8, 0],
  R: [60, 18, -4, 62],
  rc: [6, 2],
  L: [10, 38, 10, 34],
  lf: [8, -14]
}, "out"), keyframe(2.5, {
  hd: [-30, -4, 0],
  hip: offsetBallAngles(value.hip, 0, -.4, .6),
  R: [44, 20, -4, 72]
}), keyframe(2.9, {
  hd: [-8, -10, 0],
  R: [40, 20, -4, 74]
}), keyframe(3.1, {
  hip: offsetBallAngles(value.hip, 0, -3.6, 0),
  sp: offsetBallAngles(value.sp, 6, 0, 0),
  hd: [8, -10, 0],
  R: [20, 22, -4, 76],
  rc: [-2, 0]
}), keyframe(3.7, endCarryPose({
  b: value2,
  ...value3
})), keyframe(4.4, {
  hd: offsetBallAngles(value2.hd, -3, 8, 0)
})], [ballPoseTucked(0, .6), rightPalmDown(.98, [-18, 54, 14]), rightPalmDown(1.1, [-18, 53, 14]), ballArcKey(1.24, [-17.5, 61, 15]), rightPalmDown(1.6, [-17.5, 59, 15]), rightPalmDown(1.74, [-18, 54, 14]), rightPalmDown(1.94, [-18, 51, 13]), ballArcKey(2.12, [-17, 64, 16]), rightPalmDown(2.9, [-17, 63, 15.5]), rightPalmDown(3.08, [-18, 54, 14]), ballPoseTucked(3.6, 4.4)], {
  face: [[0, "smug"], [2.1, "grin"], [3.6, "smug"]]
});
const ballPoseToss = value => buildBallPreview(value, "toss", 5.2, [keyframe(0, startCarryPose(value)), keyframe(.9, {
  hip: [-2.8, -5.4, 0],
  pel: [8, -10, 5],
  sp: [7, -6, -6.2],
  hd: [4, 10, 0],
  L: [40, 22, -10, 66],
  lw: [-60, 0, 0],
  lf: [12, -20],
  R: [16, 24, -4, 74]
}), keyframe(1.14, {
  hip: [3.2, -2.4, 0],
  pel: [4, 8, -6.4],
  sp: [2, 9, 6.2],
  hd: [-6, 10, 0],
  R: [40, 26, 0, 50],
  rf: [8, -16],
  L: [34, 24, -10, 74]
}, "out"), keyframe(1.7, mirroredKeys(startCarryPose(value))), keyframe(2.4, {
  hd: offsetBallAngles(value.b.hd, -4, 14, 0)
}), keyframe(3.2, {
  hip: [2.8, -5.4, 0],
  pel: [8, 10, -5],
  sp: [7, 6, 6.2],
  hd: [4, -10, 0],
  R: [40, 22, -10, 66],
  rw: [-60, 0, 0],
  rf: [12, -20],
  L: [16, 24, -4, 74]
}), keyframe(3.44, {
  hip: [-3.2, -2.4, 0],
  pel: [4, -8, 6.4],
  sp: [2, -9, -6.2],
  hd: [-6, -10, 0],
  L: [40, 26, 0, 50],
  lf: [8, -16],
  R: [34, 24, -10, 74]
}, "out"), keyframe(4, startCarryPose(value)), keyframe(5.2, endCarryPose(value))], [ballPoseTucked(0, .56), rightPalmDown(.9, [-15.5, 54, 15]), ballArcKey(1.08, [-11, 64, 17]), leftPalmDown(1.46, [13, 61, 15]), ballPoseTucked(1.84, 2.8, -1), leftPalmDown(3.2, [15.5, 54, 15]), ballArcKey(3.38, [11, 64, 17]), rightPalmDown(3.76, [-13, 61, 15]), ballPoseTucked(4.14, 5.2)], {
  live: .9,
  face: "grin",
  steps: [...stanceSteps(value.w, value.out), createScriptedStep("L", 1.04, 1.24, value.w + 1, -3, value.out + 4, 5), createScriptedStep("R", 3.34, 3.54, -value.w - 1, -3, -value.out - 6, 5)]
});
const ballPoseClap = value => {
  const value2 = pairedArms([54, 30, -8, 58], [0, -10, 0], [6, -10]);
  const value3 = pairedArms([58, 0, -30, 60], [0, -10, 0], [6, -4], [0, 6]);
  const apply = value4 => ({
    on: "chest",
    at: [[value4 * 1.4, -1, 20]],
    n: [value4, 0, 0],
    f: [-value4 * .15, .3, .95],
    e: [value4, -.35, -.2]
  });
  return buildBallPreview(value, "clap", 4.2, [keyframe(0, startCarryPose(value)), keyframe(.62, {
    hip: [0, -5, -1],
    pel: [12, 0, 0],
    sp: [10, 0, 0],
    hd: [2, 0, 0],
    ...pairedArms([24, 16, -24, 60])
  }), keyframe(.9, {
    hip: [0, -9, -2],
    pel: [16, 0, 0],
    sp: [14, 0, 0],
    hd: [-8, 0, 0],
    ...pairedArms([22, 16, -24, 52])
  }), keyframe(1.12, {
    hip: [0, 1.4, 1],
    pel: [-2, 0, 0],
    sp: [-8, 0, 0],
    hd: [-18, 0, 0],
    ...pairedArms([96, 12, -10, 34], [-40, -10, 0], [10, -14], [8, 4])
  }, "out"), keyframe(1.3, value2), keyframe(1.42, {
    ...value3,
    hd: [-24, 0, 0]
  }, "hit"), keyframe(1.54, value2), keyframe(1.66, value3, "hit"), keyframe(1.86, {
    ...pairedArms([92, 14, -10, 46], [-20, -20, 0], [10, -16], [6, 4]),
    hip: [0, -1, 0],
    hd: [-14, 0, 0]
  }, "out"), keyframe(2.14, {
    hip: [0, -5, -1],
    pel: [8, 0, 0],
    sp: [8, 0, 0],
    hd: [0, 0, 0],
    ...pairedArms([40, 14, -24, 80])
  }), keyframe(2.8, {
    ...endCarryPose(value),
    hd: offsetBallAngles(value.b.hd, -5, 6, 2)
  }), keyframe(4.2, {
    hd: offsetBallAngles(value.b.hd, -2, -4, 0)
  })], [ballPoseTucked(0, .3), holdBallLow(.62, 54, 20), holdBallLow(.92, 45, 21), ballArcKey(1.12, [0, 78, 25]), holdBallWide(1.9, 82, 26), holdBallLow(2.16, 58, 20), ballPoseTucked(2.75, 4.2)], {
    face: [[0, "smug"], [1.1, "shout"], [2.4, "grin"]],
    beats: [1.42, 1.66],
    touch: [1.42, 1.66].flatMap(value4 => [touchWindow(0, value4 - .01, value4 + .03, apply(1), .08), touchWindow(1, value4 - .01, value4 + .03, apply(-1), .08)])
  });
};
const ballPoseSlam = value => buildBallPreview(value, "slam", 5, [keyframe(0, startCarryPose(value)), keyframe(.5, {
  R: [20, 34, 0, 62],
  rw: [60, 0, 0],
  rf: [14, -16],
  hd: [4, -8, 0]
}), keyframe(.76, {
  hip: [-1, -6, 0],
  sp: [10, -6, -4],
  R: [16, 30, 0, 34],
  rw: [60, 26, 0]
}), keyframe(1.02, {
  hip: [0, -4, 0],
  sp: [6, -4, -4],
  R: [18, 32, 0, 60],
  rw: [60, -10, 0]
}), keyframe(1.28, {
  hip: [-1, -6, 0],
  sp: [10, -6, -4],
  R: [16, 30, 0, 34],
  rw: [60, 26, 0]
}), keyframe(1.6, {
  hip: [0, .6, 0],
  pel: [0, -6, 0],
  sp: [-6, -8, 0],
  hd: [-2, -4, 0],
  ...pairedArms([66, 24, -20, 96], [40, -20, 0], [12, -14], [8, 0])
}), keyframe(1.94, {
  hip: [0, -12, -3],
  pel: [22, 0, 0],
  sp: [24, 0, 0],
  hd: [-14, 0, 0],
  ...pairedArms([30, 24, -10, 16], [50, 20, 0], [10, -14], [-4, 6])
}, "hit"), keyframe(2.3, {
  hip: [0, -4, 0],
  pel: [4, 0, 0],
  sp: [-2, 0, 0],
  hd: [-22, 0, 0],
  ...pairedArms([14, 34, 0, 40], [30, 0, 0], [14, -8])
}), keyframe(2.7, {
  hd: [-30, 0, 0],
  hip: [0, -2, 0],
  ...value.free
}), keyframe(3, {
  ...pairedArms([82, 14, -14, 62], [-10, -20, 0], [10, -14], [4, 4]),
  hd: [-20, 0, 0]
}), keyframe(3.3, {
  hip: [0, -4.4, 0],
  sp: [8, 0, 0],
  pel: [6, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([40, 14, -24, 82], [24, 8, 0], [14, -12], [0, 0])
}), keyframe(4, endCarryPose(value)), keyframe(5, {
  hd: offsetBallAngles(value.b.hd, -4, 10, 1)
})], [ballPoseTucked(0, .2), ballKey(.5, "R", [-20, 50, 14], {
  n: [-.25, 1, -.1],
  f: [.1, -.2, 1]
}), ballKey(.64, "R", [-20.5, 42, 15]), ballArcKey(.68, [-20.5, 38, 15.5]), ballBounceKey(.79, -20.5, 16), ballKey(.95, "R", [-20.5, 42, 15]), ballKey(1.05, "R", [-20, 49, 14]), ballKey(1.17, "R", [-20.5, 42, 15]), ballArcKey(1.21, [-20, 38, 16]), ballBounceKey(1.32, -16, 18), ballKey(1.47, "R", [-10, 46, 19], {
  n: [-.8, .5, .1],
  f: [.2, .2, 1]
}), ballKey(1.64, "RL", [0, 74, 22], {
  n: [-.85, .5, -.1],
  m: [.85, .5, -.1],
  f: [.2, .1, 1],
  g: [-.2, .1, 1]
}), ballKey(1.88, "RL", [0, 46, 27], {
  n: [-.75, .65, -.1],
  m: [.75, .65, -.1]
}), ballArcKey(1.94, [0, 36, 27]), ballBounceKey(2.02, 0, 27), holdBallWide(3, 76, 25), holdBallLow(3.3, 58, 19), ballPoseTucked(3.95, 5)], {
  face: [[0, "smug"], [1.6, "grit"], [2.4, "grin"], [4, "smug"]],
  beats: [.79, 1.32, 2.02]
});
const ballPoseFake = value => buildBallPreview(value, "fake", 4, [keyframe(0, startCarryPose(value)), keyframe(.6, {
  hip: [-1, -3, -1.5],
  pel: [6, 0, 0],
  sp: [8, 0, 0],
  hd: [0, 0, 0],
  ...pairedArms([30, 34, -20, 116], [20, -20, 0], [16, -10], [0, -4])
}), keyframe(1, {
  hd: [-2, 20, 0],
  hip: [-1.6, -2.6, -1.5]
}), keyframe(1.36, {
  hip: [-.6, -5, -2.4],
  pel: [4, 0, 0],
  sp: [6, 0, 0],
  hd: [0, 14, 0]
}), keyframe(1.52, {
  hip: [0, -6, 5],
  pel: [13, 0, 0],
  sp: [7, 0, 0],
  hd: [-8, 0, 0],
  ...pairedArms([82, 10, -24, 22], [30, -10, 0], [10, -14], [0, 12])
}, "hit"), keyframe(1.78, {
  hip: [0, -3, -2],
  pel: [2, 0, 0],
  sp: [2, 0, 0],
  hd: [-8, 0, 4],
  ...pairedArms([34, 30, -20, 114], [20, -20, 0], [16, -10], [2, -6])
}, "out"), keyframe(2.2, {
  hd: [-13, 6, 7],
  lc: [10, -4],
  rc: [10, -4],
  sp: [-4, 0, 0]
}), keyframe(2.6, {
  lc: [0, -2],
  rc: [0, -2],
  hd: [-6, 4, 5]
}), keyframe(3.2, endCarryPose(value)), keyframe(4, {
  hd: offsetBallAngles(value.b.hd, -2, 8, 0)
})], [ballPoseTucked(0, .24), ballKey(.6, "RL", [0, 70, 17], {
  n: [-.85, -.1, -.5],
  m: [.85, -.1, -.5],
  f: [.3, .8, .5],
  g: [-.3, .8, .5]
}), ballKey(1.3, "RL", [0, 69, 15.5]), ballKey(1.52, "RL", [0, 75, 42]), ballKey(1.8, "RL", [0, 70, 16.5]), ballKey(2.5, "RL", [0, 69, 16.5]), ballPoseTucked(3.15, 4)], {
  face: [[0, "neutral"], [1.4, "shout"], [1.8, "grin"]],
  steps: [...stanceSteps(value.w, value.out), createScriptedStep("L", 1.36, 1.54, value.w, 13, 10, 5), createScriptedStep("L", 1.8, 2.04, value.w, 2, value.out, 4)]
});
const ballPoseForm = value => buildBallPreview(value, "form", 4.6, [keyframe(0, startCarryPose(value)), keyframe(.64, {
  hip: [-1, -5, -1],
  pel: [9, -4, 0],
  sp: [8, -2, 0],
  hd: [-2, 0, 0],
  R: [30, 14, -14, 104],
  L: [36, 12, -22, 90],
  rw: [0, -30, 0],
  lf: [12, -12],
  rf: [12, -16]
}), keyframe(.98, {
  hip: [-1, -9, -1.6],
  pel: [14, -4, 0]
}), keyframe(1.3, {
  hip: [0, 1.6, 1],
  pel: [0, -6, 0],
  sp: [-5, -4, 0],
  hd: [-16, 0, 0],
  R: [148, 10, 0, 18],
  rw: [20, 30, 0],
  rc: [14, 0],
  L: [124, 8, -10, 46],
  lf: [8, -12]
}, "out"), keyframe(1.44, {
  R: [152, 8, 0, 6],
  rw: [20, 70, 0],
  rf: [34, -4],
  hd: [-24, 0, 0]
}, "hit"), keyframe(1.78, {
  L: [92, 20, 0, 46],
  hd: [-26, 0, 0]
}), keyframe(2, {
  ...pairedArms([88, 14, -14, 66], [-10, -20, 0], [10, -14], [4, 2]),
  hd: [-14, 0, 0],
  hip: [0, -1.4, 0]
}), keyframe(2.3, {
  hip: [0, -4, 0],
  sp: [6, 0, 0],
  pel: [5, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([42, 14, -24, 84])
}), keyframe(2.8, {
  hd: [-8, 6, 2],
  hip: [0, -2, 0]
}), keyframe(3.5, endCarryPose(value)), keyframe(4.6, {
  hd: offsetBallAngles(value.b.hd, -2, -10, 0)
})], [ballPoseTucked(0, .26), ballKey(.66, "RL", [-5, 61, 21], {
  n: [-.5, -.75, -.4],
  m: [.9, .1, .2],
  f: [.3, .3, .9],
  g: [-.2, .7, .7]
}), ballKey(.98, "RL", [-5, 57, 21]), ballKey(1.1, "RL", [-7, 71, 24]), ballKey(1.2, "RL", [-9, 90, 20], {
  n: [-.1, -.7, -.7],
  m: [.95, -.1, .1],
  f: [.1, .75, -.6],
  g: [-.2, .9, .3]
}), ballKey(1.34, "R", [-11, 111, 17], {
  n: [0, -.7, -.6]
}), ballArcKey(1.4, [-11, 118, 17]), holdBallWide(2.04, 84, 25), holdBallLow(2.32, 62, 19), holdBallLow(2.9, 60, 18), ballPoseTucked(3.45, 4.6)], {
  face: [[0, "focus"], [1.9, "smug"]]
});

export { ballPoseChange, ballPoseClap, ballPoseFake, ballPoseForm, ballPoseGreet, ballPoseHitch, ballPoseLob, ballPoseLook, ballPosePoint, ballPoseRestHand, ballPoseSlam, ballPoseThrough, ballPoseToss }
