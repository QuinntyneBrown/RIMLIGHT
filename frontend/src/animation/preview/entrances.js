// Trick tracks, dribble variants and stage poses. See issues 069.

import { chestTarget, closedHands, highHipTargets, lowHipTargets, mirrorTouchTarget, pairedArms, relaxedArms, relaxedPose, stanceSteps, touchWindow, weightLeft } from '../poses.js'
import { stancePoseTurn, wholePose } from './stances.js'
import { keyframe, mirroredKeys } from '../../motion/decoder.js'
import { createScriptedStep } from '../steps.js'

const stageMask = {
  hips: 0,
  legs: 0,
  torso: .4,
  head: .8
};
const openStanceArms = pairedArms([14, 64, 50, 34], [-70, -10, 0], [8, -22], [-2, -6]);
const lowStanceArms = pairedArms([20, 44, 40, 50], [-80, -16, 0], [6, -22]);
const highStanceArms = pairedArms([54, 76, 54, 84], [-80, -16, 0], [6, -22], [10, 0]);
const stancePoseWalk = (value, value2, speed, value3, value4 = {}, value5 = {}) => {
  const {
    over,
    ...value42
  } = value4;
  return stancePoseTurn(value, value2, value3, {
    mask: {
      ...stageMask,
      ...over
    },
    base: relaxedPose,
    live: 0,
    planted: false,
    into: .3,
    out: value2 - .35,
    rise: 9,
    ...value42
  }, {
    speed,
    ...value5
  });
};
const stancePoseStrut = (value, value2, face, value3, value4 = {}) => stancePoseWalk("stage:strut", value, value2, [keyframe(0, {
  hd: [value3, 4, -2]
}), keyframe(value * .35, {
  hd: [value3, 22, -3]
}), keyframe(value * .55, {
  hd: [value3 - 3, 14, -2]
}), keyframe(value * .85, {
  hd: [value3, -12, 3]
})], {
  over: {
    torso: 0,
    L: 0,
    R: 0
  },
  face
}, value4);
const stancePoseWave = (first, second = {}) => stancePoseWalk("stage:wave", 2, first, [keyframe(0, {
  L: [60, 30, 0, 90],
  hd: [-4, 14, 0],
  sp: [2, 0, 0]
}), keyframe(.34, {
  L: [146, 30, 10, 40],
  lw: [60, -20, 0],
  lf: [4, -26],
  hd: [-8, 24, 2],
  sp: [-2, 8, 4],
  lc: [14, 0]
}, "out"), keyframe(.6, {
  L: [148, 46, 10, 26]
}), keyframe(.86, {
  L: [148, 24, 10, 42]
}), keyframe(1.1, {
  L: [146, 44, 10, 28]
}), keyframe(1.5, {
  L: [120, 34, 10, 60],
  hd: [-6, 16, 2],
  lc: [4, 0]
}), keyframe(2, {
  L: [40, 24, 0, 60]
})], {
  over: {
    R: 0
  },
  face: "grin"
}, second);
const stancePoseNoise = value => stancePoseWalk("stage:noise", 2.2, value, [keyframe(0, {
  ...lowStanceArms,
  hd: [-6, 6, 0],
  sp: [-2, 0, 0]
}), keyframe(.36, {
  ...highStanceArms,
  hd: [-12, 14, 0],
  sp: [-7, 4, 0]
}, "out"), keyframe(.72, {
  ...lowStanceArms,
  hd: [-6, 0, 0],
  sp: [2, 0, 0]
}), keyframe(1.08, {
  ...highStanceArms,
  hd: [-12, -16, 0],
  sp: [-7, -4, 0]
}, "out"), keyframe(1.44, {
  ...lowStanceArms,
  hd: [-6, -8, 0],
  sp: [2, 0, 0]
}), keyframe(1.8, {
  ...highStanceArms,
  hd: [-14, 0, 0],
  sp: [-9, 0, 0]
}, "out"), keyframe(2.2, {
  hd: [-10, 0, 0]
})], {
  over: {
    L: .9,
    R: .9
  },
  face: "shout"
});
const stancePoseWide = value => stancePoseWalk("stage:open", 2.4, value, [keyframe(0, {
  ...openStanceArms,
  ...pairedArms([10, 40, 30, 44], [-40, 0, 0], [16, -10]),
  hd: [-8, 6, 0],
  sp: [-5, 0, 0]
}), keyframe(.4, {
  ...openStanceArms,
  hd: [-13, 10, 0],
  sp: [-10, 0, 0]
}, "out"), keyframe(1.6, {
  ...pairedArms([10, 72, 54, 26], [-76, -12, 0], [8, -22], [0, -8]),
  hd: [-14, -16, 0],
  sp: [-11, 0, 0]
}), keyframe(2.4, {
  hd: [-8, -4, 0],
  sp: [-4, 0, 0]
})], {
  over: {
    torso: .8,
    L: .9,
    R: .9
  },
  face: "grin"
});
const stancePosePocket = value => stancePoseWalk("stage:pocket", 4.4, value, [keyframe(0, {
  L: [-10, 16, 6, 40],
  hd: [-4, 6, -3]
}), keyframe(1.5, {
  hd: [-4, 24, -2]
}), keyframe(2.3, {
  hd: [-12, 18, -6]
}), keyframe(3, {
  hd: [-4, -2, 0]
}), keyframe(4, {
  hd: [-5, -18, 3]
})], {
  over: {
    R: 0,
    torso: 0
  },
  touch: [touchWindow(0, ...wholePose, lowHipTargets[0])],
  face: "smug"
});
const stancePoseJump = (() => {
  const options2 = {
    hip: [0, -17, -2],
    pel: [26, 0, 0],
    sp: [16, 0, 0],
    hd: [-14, 0, 0],
    ...pairedArms([-26, 26, 0, 46], [24, 8, 0], [70, 20]),
    ll: [30, 6, 4, 50],
    rl: [30, 6, 4, 50]
  };
  const options3 = {
    hip: [0, 2, 1],
    pel: [2, -8, -4],
    sp: [-6, 6, 6],
    hd: [-16, 0, 0],
    R: [160, 14, 0, 26],
    L: [30, 48, 0, 88],
    rc: [12, 0],
    lc: [0, 0],
    ll: [14, 6, 4, 60],
    rl: [66, 8, 4, 104],
    la: [30, 0],
    ra: [34, 0]
  };
  const options4 = {
    ...options3,
    R: [168, 14, 0, 18],
    ll: [6, 6, 4, 34],
    rl: [40, 8, 4, 76]
  };
  return stancePoseTurn("win:jump", 3.5, [keyframe(0, {
    ...weightLeft,
    ...closedHands,
    hip: [0, -5, 0],
    pel: [10, 0, 0],
    sp: [8, 0, 0],
    ...pairedArms([20, 24, 0, 70], [24, 8, 0], [76, 26])
  }), keyframe(.2, options2), keyframe(.38, options3, "out"), keyframe(.66, options4), keyframe(.92, options2), keyframe(1.12, mirroredKeys(options3), "out"), keyframe(1.4, mirroredKeys(options4)), keyframe(1.72, {
    hip: [0, -11, 0],
    pel: [14, 0, 0],
    sp: [4, 0, 0],
    hd: [-10, 0, 0],
    ...pairedArms([10, 56, 30, 70], [0, 0, 0], [76, 26], [0, -6]),
    ll: [20, 6, 4, 30],
    rl: [20, 6, 4, 30]
  }, "out"), keyframe(2, {
    hip: [0, -7, 2],
    pel: [-2, 0, 0],
    sp: [-14, 0, 0],
    hd: [-24, 0, 0],
    ...pairedArms([-6, 66, 50, 48], [-50, 0, 0], [60, 10], [6, -8])
  }), keyframe(2.7, {
    hip: [1, -6, 2],
    hd: [-26, 10, 0],
    ...pairedArms([-8, 72, 50, 40], [-50, 0, 0], [40, 0], [6, -10])
  }), keyframe(3.5, {
    hip: [2, -4, 0],
    pel: [6, 0, 0],
    sp: [2, 0, 3],
    hd: [-8, 0, 0],
    ...pairedArms([14, 28, 0, 50])
  })], {
    live: .3,
    face: [[0, "shout"], [2.8, "grin"]],
    steps: stanceSteps(11, 18, 1, -1),
    beats: [.3, .82, 1.04, 1.56],
    vary: {
      pose: .6,
      time: .4
    }
  }, {
    hops: [[.3, .82, .33], [1.04, 1.56, .33]]
  });
})();
const stancePoseRoar = (() => {
  const sp = [10, 12, 0];
  const sp2 = [10, -12, 0];
  const items = [40, 44, -30, 96];
  const items2 = [46, 30, -50, 112];
  return stancePoseTurn("win:roar", 4, [keyframe(0, {
    ...relaxedPose,
    ...closedHands,
    hip: [0, -5, 0],
    pel: [8, 0, 0],
    sp: [8, 0, 0],
    hd: [-6, 0, 0],
    L: [...items2],
    R: [...items2]
  }), keyframe(.3, {
    sp: [4, 12, 0],
    L: [...items],
    hip: [2, -6, 0]
  }), keyframe(.55, {
    sp: sp2,
    L: [...items2],
    R: [...items],
    hip: [-2, -7, 0]
  }, "hit"), keyframe(.8, {
    sp,
    R: [...items2],
    L: [...items],
    hip: [2, -7, 0]
  }, "hit"), keyframe(1.05, {
    sp: sp2,
    L: [...items2],
    R: [...items],
    hip: [-2, -7, 0]
  }, "hit"), keyframe(1.4, {
    hip: [0, -14, -1],
    pel: [24, 0, 0],
    sp: [24, 0, 0],
    hd: [-20, 0, 0],
    ...pairedArms([40, 20, -40, 90], [24, 8, 0], [76, 26])
  }), keyframe(1.72, {
    hip: [0, -4, 3],
    pel: [-5, 0, 0],
    sp: [-17, 0, 0],
    hd: [-20, 0, 0],
    ...pairedArms([10, 104, 62, 34], [-60, -16, 0], [10, -24], [4, -8])
  }, "hit"), keyframe(2.2, {
    hd: [-22, -14, 0],
    hip: [-1.6, -5, 3]
  }), keyframe(2.8, {
    hip: [1.6, -5, 3],
    hd: [-20, 16, 0],
    ...pairedArms([8, 110, 62, 26], [-60, -16, 0], [10, -24], [6, -8])
  }), keyframe(3.5, {
    hip: [1, -4, 0],
    pel: [4, 0, 0],
    sp: [4, 0, 0],
    hd: [-8, 0, 0],
    ...pairedArms([22, 40, 0, 60], [10, 0, 0], [60, 16])
  }), keyframe(4, {
    hip: [3, -2.4, 0],
    sp: [-2, 3, 5],
    hd: [-6, 4, -2],
    ...pairedArms([4, 24, 6, 34], [24, 8, 0], [50, 12])
  })], {
    live: .3,
    face: [[0, "grit"], [1.6, "shout"], [3.2, "grin"]],
    steps: stanceSteps(14, 24, 1, -1),
    touch: [touchWindow(1, .1, .2, chestTarget, .1), touchWindow(0, .55, .62, mirrorTouchTarget(chestTarget), .16), touchWindow(1, .8, .87, chestTarget, .16), touchWindow(0, 1.05, 1.12, mirrorTouchTarget(chestTarget), .16)]
  });
})();
const stancePoseOne = stancePoseTurn("win:one", 4.6, [keyframe(0, {
  ...weightLeft,
  hd: [-4, 0, -2],
  R: [4, 17, 6, 28]
}), keyframe(.6, {
  R: [70, 26, 0, 96],
  hd: [2, 0, -2],
  hip: [3, -3, 0]
}), keyframe(1, {
  hip: [6, -1.4, 0],
  pel: [0, -8, -11.2],
  sp: [-5, 10, 15.5],
  hd: [-9, -4, -6],
  R: [168, 14, 0, 10],
  rw: [50, 0, 0],
  rf: [66, 30],
  rc: [14, 0]
}, "out"), keyframe(1.8, {
  hd: [-11, 12, -7],
  sp: [-6, 6, 16]
}), keyframe(2.4, {
  R: [166, 18, 0, 16],
  hd: [-10, -8, -6]
}), keyframe(2.9, {
  hd: [7, 4, -2],
  sp: [2, 6, 9.3]
}), keyframe(3.2, {
  hd: [-6, 4, -4]
}), keyframe(3.8, {
  R: [20, 24, 6, 50],
  rw: [24, 8, 0],
  rf: [30, 6],
  rc: [0, 0],
  hd: [-4, 6, -3],
  sp: [0, 8, 10.8],
  pel: [2, -8, -9.6]
}), keyframe(4.6, {
  R: [4, 17, 6, 28],
  hd: [-5, 0, -3]
})], {
  live: .8,
  face: "smug",
  touch: [touchWindow(0, ...wholePose, highHipTargets[0])],
  steps: stanceSteps(9, 14, 2, -3)
});
const stancePoseWings = stancePoseTurn("win:wings", 4, [keyframe(0, {
  ...relaxedPose,
  hip: [0, -4, 0],
  sp: [6, 0, 0],
  ...pairedArms([10, 40, 20, 40])
}), keyframe(.4, {
  hip: [6, -7, 1],
  pel: [6, 14, -9],
  sp: [4, 22, 20],
  hd: [-14, 10, -12],
  look: .3,
  L: [0, 56, 30, 4],
  R: [0, 118, 60, 4],
  lw: [30, 0, 0],
  rw: [30, 0, 0],
  lf: [4, -18],
  rf: [4, -18]
}, "out"), keyframe(.8, {
  hip: [4, -9, 1],
  sp: [6, 14, 18]
}), keyframe(1.4, {
  hip: [-6, -7, 1],
  pel: [6, -14, 9],
  sp: [4, -22, -20],
  hd: [-14, -10, 12],
  L: [0, 118, 60, 4],
  R: [0, 56, 30, 4]
}), keyframe(1.8, {
  hip: [-4, -9, 1],
  sp: [6, -14, -18]
}), keyframe(2.4, {
  hip: [6, -7, 1],
  pel: [6, 14, -9],
  sp: [2, 22, 20],
  hd: [-16, 14, -12],
  L: [0, 60, 30, 4],
  R: [0, 122, 60, 4]
}), keyframe(2.9, {
  hip: [0, -3, 1],
  pel: [-2, 0, 0],
  sp: [-10, 0, 0],
  hd: [-18, 0, 0],
  look: 1,
  ...pairedArms([20, 88, 50, 20], [-60, 0, 0], [8, -20], [6, -6])
}), keyframe(3.4, {
  ...pairedArms([12, 60, 40, 30], [-40, 0, 0], [12, -10])
}), keyframe(4, {
  hip: [3, -2.4, 0],
  sp: [0, 3, 5],
  hd: [-5, 6, -2],
  ...relaxedArms
})], {
  live: .4,
  face: [[0, "grin"], [2.8, "shout"], [3.4, "grin"]],
  steps: [createScriptedStep("L", 0, .24, 15, 2, 28, 4), createScriptedStep("R", .1, .34, -13, 0, -22, 4), createScriptedStep("L", 2.9, 3.14, 8.5, 2, 16, 3), createScriptedStep("R", 3.1, 3.34, -8.5, -3, -20, 3)]
});

export { stancePoseJump, stancePoseNoise, stancePoseOne, stancePosePocket, stancePoseRoar, stancePoseStrut, stancePoseWalk, stancePoseWave, stancePoseWide, stancePoseWings }
