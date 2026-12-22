// Trick tracks, dribble variants and stage poses. See issues 069.

import { ballArcKey, ballBounceKey, ballKey, fingertipKey, stanceSteps, touchWindow, weightLeft } from '../poses.js'
import { stancePoseTurn } from './stances.js'
import { keyframe, mirroredKeys } from '../../motion/decoder.js'
import { createScriptedStep } from '../steps.js'

const spinHand = {
  R: [54, 24, 10, 98],
  rw: [20, -34, 0],
  rf: [2, 30],
  rc: [4, 2]
};
const spinPoint = [-13.5, 86, 21];
const spinContacts = (duration, stance, busy) => busy ? [touchWindow(0, -1, busy[0], stance.spot, .4), touchWindow(0, busy[1], 99, stance.spot, .5)] : [touchWindow(0, -1, duration + 9, stance.spot, .5)];
const buildSpinPreview = (stance, name, duration, keys, options2 = {}, settings = {}) => stancePoseTurn(`spin:${name}`, duration, [keyframe(0, {
  ...weightLeft,
  ...stance.a,
  ...stance.rest,
  ...spinHand,
  hd: [-9, -18, -4],
  look: .4
}), ...keys], {
  ball: options2.ball ?? [fingertipKey(0), fingertipKey(duration)],
  touch: spinContacts(duration, stance, options2.busy),
  face: options2.face ?? "smug",
  steps: options2.steps ?? stanceSteps(stance.w, stance.out),
  vary: {
    pose: .35,
    feet: .6
  },
  live: .5
}, settings);
const spinPreviews = {
  watch: value => buildSpinPreview(value, "watch", 4.8, [keyframe(.8, {
    hd: [-13, -22, -7],
    R: [66, 34, 10, 84],
    hip: [value.a.hip[0] * 1.3, -2, .6],
    sp: [value.a.sp[0] - 4, value.a.sp[1] - 6, value.a.sp[2]]
  }), keyframe(1.5, {
    hd: [-4, 2, 3],
    look: 1,
    R: [52, 24, 10, 98]
  }), keyframe(2.1, {
    ...value.b,
    hd: [-3, 12, 4],
    hip: [0, -3.4, .6]
  }), keyframe(2.7, {
    ...value.b,
    hip: [value.b.hip[0] * 1.3, -1.8, .4],
    hd: [-8, 4, 6],
    R: [50, 14, 6, 104]
  }), keyframe(3.4, {
    hd: [-10, -16, -2],
    look: .5,
    R: [62, 24, 10, 90],
    sp: [value.b.sp[0] - 4, value.b.sp[1] + 6, value.b.sp[2]]
  }), keyframe(4.1, {
    hd: [-6, 0, 3],
    look: 1
  }), keyframe(4.8, {
    hd: [-8, -12, 0],
    look: .6,
    R: spinHand.R
  })]),
  slap: value => buildSpinPreview(value, "slap", 4, [keyframe(.34, {
    L: [24, 66, 30, 84],
    lw: [0, 0, 0],
    lf: [12, -8]
  }), keyframe(.74, {
    L: [92, 20, -30, 66],
    lw: [-6, -10, 0],
    lf: [8, -10],
    lc: [6, 8],
    hd: [-8, -16, -2]
  }), keyframe(.96, {
    L: [116, -30, -24, 34],
    lw: [0, 24, 0],
    lc: [10, 13],
    sp: [value.a.sp[0], value.a.sp[1] - 8, value.a.sp[2]]
  }, "out"), keyframe(1.12, {
    L: [96, 24, -14, 58],
    lc: [6, 6]
  }), keyframe(1.3, {
    L: [116, -30, -24, 34],
    lc: [10, 13]
  }, "out"), keyframe(1.62, {
    L: [80, 56, 10, 44],
    lw: [-30, -20, 0],
    lc: [4, 0],
    sp: [value.a.sp[0] - 3, value.a.sp[1] + 6, value.a.sp[2]],
    hd: [-13, -10, 3]
  }, "out"), keyframe(2.4, {
    ...value.rest,
    ...value.b,
    hd: [-10, -16, -3]
  }), keyframe(3.1, {
    hd: [-3, 4, 2],
    look: 1
  }), keyframe(4, {
    hd: [-8, -12, 0],
    look: .6
  })], {
    busy: [.2, 2.3],
    face: [[0, "focus"], [1.6, "grin"], [3, "smug"]]
  }),
  hop: value => buildSpinPreview(value, "hop", 3.8, [keyframe(.7, {
    hip: [0, -7, 0],
    pel: [6, 0, 0],
    sp: [8, -6, 0],
    hd: [-6, -16, 0],
    R: [40, 28, 6, 112]
  }), keyframe(.94, {
    hip: [0, .6, .6],
    pel: [-2, 0, 0],
    sp: [-6, 2, 0],
    hd: [-22, -10, 0],
    R: [84, 22, 6, 62],
    rw: [0, -44, 0],
    rf: [10, -10],
    rc: [10, 4]
  }, "out"), keyframe(1.2, {
    hd: [-26, -8, 0],
    hip: [0, -1, .6],
    R: [70, 22, 8, 80]
  }), keyframe(1.48, {
    R: [68, 24, 10, 82],
    rw: spinHand.rw,
    rf: spinHand.rf,
    hd: [-14, -14, 0]
  }), keyframe(1.68, {
    hip: [0, -8, 0],
    sp: [9, 0, 0],
    pel: [6, 0, 0],
    R: [44, 26, 10, 108],
    hd: [-4, -14, 0],
    rc: [0, 0]
  }), keyframe(2.2, {
    ...value.b,
    R: spinHand.R,
    rc: spinHand.rc,
    hd: [-10, -14, -4]
  }), keyframe(3, {
    hd: [-4, 6, 3],
    look: 1
  }), keyframe(3.8, {
    hd: [-8, -12, 0],
    look: .6
  })], {
    ball: [fingertipKey(0), fingertipKey(.9), ballArcKey(.95, [-14, 97, 22]), fingertipKey(1.5), fingertipKey(3.8)],
    face: [[0, "focus"], [1.6, "grin"], [3, "smug"]]
  }),
  high: value => buildSpinPreview(value, "high", 4.6, [keyframe(.6, {
    hip: [value.a.hip[0], -5, 0],
    sp: [6, value.a.sp[1], value.a.sp[2]],
    R: [46, 28, 8, 108]
  }), keyframe(1.2, {
    hip: [-3, 1, .6],
    pel: [-1, 4, 5],
    sp: [-5, -6, -9],
    hd: [-22, -16, 5],
    R: [134, 30, 24, 48],
    rw: [10, -34, 0],
    rc: [14, 0],
    look: .2
  }, "out"), keyframe(2.1, {
    hd: [-26, -8, 8],
    hip: [-4, 1.2, .6],
    sp: [-7, -4, -12],
    R: [140, 26, 24, 40]
  }), keyframe(2.6, {
    hd: [-4, 8, 2],
    look: 1
  }), keyframe(3.3, {
    ...value.b,
    hip: [value.b.hip[0], -4.6, 0],
    R: [56, 26, 10, 98],
    rw: spinHand.rw,
    rc: spinHand.rc,
    hd: [-8, -12, 0]
  }, "out"), keyframe(4.6, {
    ...value.b,
    R: spinHand.R,
    hd: [-6, -10, -2]
  })], {
    face: [[0, "focus"], [1.4, "smug"]]
  }),
  arc: value => buildSpinPreview(value, "arc", 4.8, [keyframe(.8, {
    hip: [-4, -3, 0],
    pel: [2, -10, 5],
    sp: [2, -22, -6],
    hd: [-6, -30, -4],
    R: [30, 78, 20, 40],
    rw: [-50, 20, 0],
    rc: [2, -6]
  }), keyframe(1.6, {
    hip: [0, -4.4, 1.6],
    pel: [4, 4, 0],
    sp: [2, 4, 0],
    hd: [-6, -10, 0],
    R: [78, 26, 6, 34],
    rw: [-76, 44, 0],
    rc: [2, 9]
  }), keyframe(2.4, {
    hip: [4.4, -3, 1],
    pel: [2, 14, -6],
    sp: [2, 26, 8],
    hd: [-6, 18, 4],
    R: [82, -14, -4, 40],
    rc: [2, 13]
  }), keyframe(3.1, {
    hip: [1, -4, 1.6],
    pel: [3, 2, 0],
    sp: [2, 2, 0],
    hd: [-6, -8, 0],
    R: [74, 18, 6, 52],
    rw: [-30, 0, 0]
  }), keyframe(3.8, {
    ...value.a,
    R: spinHand.R,
    rw: spinHand.rw,
    rc: spinHand.rc,
    hd: [-9, -16, -4]
  }), keyframe(4.8, {
    hd: [-3, 2, 1],
    look: 1
  })], {
    steps: stanceSteps(value.w + 2.5, value.out, 2, -2)
  }),
  bored: value => buildSpinPreview(value, "bored", 4.8, [keyframe(.36, {
    L: [26, 60, 20, 100],
    lw: [10, 0, 0],
    lf: [40, 0]
  }), keyframe(.8, {
    hd: [8, 14, 4],
    look: .2,
    L: [42, 30, -30, 116],
    lw: [10, 24, 0],
    lf: [52, 0],
    lc: [2, 4]
  }), keyframe(1.05, {
    L: [38, 36, -20, 108],
    hd: [10, 16, 5]
  }), keyframe(1.3, {
    L: [48, 28, -34, 118]
  }), keyframe(1.55, {
    L: [38, 36, -20, 108]
  }), keyframe(2.1, {
    L: [58, 46, 26, 96],
    lw: [-70, 10, 0],
    lf: [34, -10],
    hd: [-2, 34, -6],
    sp: [value.a.sp[0] - 3, value.a.sp[1] + 10, value.a.sp[2]],
    lc: [2, -4]
  }, "out"), keyframe(2.8, {
    L: [54, 50, 30, 90],
    hd: [0, 30, -10]
  }), keyframe(3.5, {
    ...value.rest,
    ...value.b,
    hd: [-3, 4, 4],
    look: 1
  }), keyframe(4.8, {
    hd: [-8, -14, -2],
    look: .5
  })], {
    busy: [.2, 3.3],
    face: [[0, "neutral"], [2.2, "smug"]]
  }),
  sway: value => {
    const options2 = {
      hip: [4.8, -3, .6],
      pel: [3, -8, -9],
      sp: [2, 10, 12],
      hd: [-6, -10, -6]
    };
    const options3 = {
      ...mirroredKeys(options2),
      hd: [-6, -8, 6]
    };
    return buildSpinPreview(value, "sway", .54 * 8, [1, 2, 3, 4, 5, 6, 7].flatMap(value2 => [keyframe(.54 * (value2 - .5), {
      hip: [0, -5.6, .6]
    }), keyframe(.54 * value2, {
      ...(value2 % 2 ? options3 : options2),
      R: [54 + (value2 % 2 ? 8 : -4), 26, 10, 96]
    })]).concat(keyframe(.54 * 8, {
      ...value.a,
      R: spinHand.R,
      hd: [-7, -12, -2]
    })), {
      face: "grin",
      steps: stanceSteps(value.w + 1, value.out + 2)
    });
  },
  dip: value => buildSpinPreview(value, "dip", 4.4, [keyframe(1, {
    hip: [0, -22, -4],
    pel: [16, 6, 0],
    sp: [12, 8, 0],
    hd: [-14, -18, -4],
    R: [40, 44, 6, 84],
    rw: [0, -20, 0]
  }, "out"), keyframe(1.5, {
    hip: [2, -23, -4],
    hd: [-12, 6, 3],
    look: 1
  }), keyframe(2.2, {
    hip: [0, -20, -3],
    hd: [-14, -16, 0],
    look: .4
  }), keyframe(3, {
    hip: [0, .4, .8],
    pel: [-2, 0, 0],
    sp: [-7, 0, 0],
    hd: [-18, -12, 0],
    R: [90, 28, 14, 70],
    rw: spinHand.rw,
    rc: [10, 2]
  }, "out"), keyframe(3.7, {
    ...value.b,
    R: spinHand.R,
    rc: spinHand.rc,
    hd: [-6, -8, 0]
  }), keyframe(4.4, {
    hd: [-4, 4, 1],
    look: 1
  })], {
    steps: stanceSteps(value.w + 5, value.out + 8, 2, -2)
  }),
  over: value => {
    const value2 = mirroredKeys({
      ...weightLeft,
      ...value.a,
      ...value.free,
      ...spinHand,
      hd: [-9, -18, -4]
    });
    return buildSpinPreview(value, "over", 2.2, [keyframe(.7, {
      hip: [-4, -7, 0],
      pel: [6, -8, 6],
      sp: [8, -14, -7],
      hd: [-4, -20, -3],
      R: [38, 36, 6, 108]
    }), keyframe(.96, {
      hip: [2, .6, .6],
      pel: [-2, 4, -3],
      sp: [-6, 8, 4],
      hd: [-20, -14, 0],
      R: [94, 20, 0, 52],
      rw: [0, -44, 0],
      rf: [10, -10],
      rc: [10, 4],
      ...value.free
    }, "out"), keyframe(1.26, {
      hd: [-24, 6, 0],
      hip: [4, -2, 0],
      R: [60, 40, 0, 50],
      L: [66, 26, 10, 84],
      lw: [20, -34, 0],
      lf: [2, 30]
    }), keyframe(1.58, {
      ...value2,
      look: .4,
      L: [66, 24, 10, 86]
    }), keyframe(1.84, {
      ...value2,
      hip: [-value.a.hip[0], -6.6, 0],
      L: [46, 26, 10, 106]
    }), keyframe(2.2, value2)], {
      busy: [.6, 99],
      ball: [fingertipKey(0), fingertipKey(.92), ballArcKey(.97, [-12, 95, 22]), ballArcKey(1.58, [13.5, spinPoint[1] + 1, spinPoint[2]]), ballKey(1.84, "L", [13.5, spinPoint[1] - 4, spinPoint[2]], {
        m: [0, -1, 0],
        g: [0, .5, .8]
      }), ballKey(2.2, "L", [13.5, spinPoint[1], spinPoint[2]])],
      face: [[0, "focus"], [1.5, "grin"]]
    }, {
      swaps: true
    });
  }
};
const spinsByStyle = {
  bounce: "slap hop sway dip over watch",
  heavy: "watch high arc slap bored hop",
  cool: "bored watch over arc sway slap",
  stoic: "watch high bored slap arc",
  loose: "sway arc over bored dip watch",
  proud: "high watch arc hop slap over"
};
const mirrorPreviewBallKey = (key, timeShift) => {
  const apply = value => value && [-value[0], value[1], value[2]];
  return {
    ...key,
    t: key.t + timeShift,
    by: key.by === "R" ? "L" : key.by === "L" ? "R" : key.by,
    p: key.p && apply(key.p),
    n: apply(key.m),
    m: apply(key.n),
    f: apply(key.g),
    g: apply(key.f)
  };
};
const previewCrossover = (first, second) => {
  const items = [{
    hip: [-3, -15, -4],
    pel: [26, 8, 4],
    sp: [18, 10, 5],
    hd: [-14, -6, 0],
    R: [40, 24, -8, 40],
    L: [30, 48, 0, 56]
  }, {
    hip: [0, -18, -5],
    pel: [30, 5, 0],
    sp: [21, 12, 0],
    hd: [-18, -12, 0],
    R: [50, 4, -14, 26],
    L: [-10, 36, -20, 36]
  }, {
    hip: [3, -16, -4],
    pel: [25, 10, -4],
    sp: [17, 24, 3],
    hd: [-14, -22, 0],
    R: [44, 30, 0, 50],
    L: [-26, 24, -20, 30]
  }, {
    hip: [5, -14, -3],
    pel: [25, -2, -6],
    sp: [17, 4, -5],
    hd: [-13, -2, 0],
    R: [36, 48, 0, 60],
    L: [6, 34, 0, 30]
  }];
  const items2 = [0, .21, .45, .71].map(item => item * second);
  const value = ballKey(0, "R", [-18, 37, 17], {
    n: [-.45, .85, .1]
  });
  const items3 = [value, ballKey(.12 * second, "R", [-11, 34, 22], {
    n: [-.35, .65, .65]
  }), ballKey(.2 * second, "R", [-4, 25, 16], {
    n: [-.15, .45, .85]
  }), ballArcKey(.22 * second, [-2.5, 22, 12]), ballBounceKey(.3 * second, 1.5, -1), ballKey(.42 * second, "L", [13, 25, -12], {
    m: [.3, .3, -.9]
  }), ballKey(.54 * second, "L", [24, 31, -8], {
    m: [.8, .35, -.5]
  }), ballKey(.72 * second, "L", [27, 38, 5], {
    m: [.75, .65, -.05]
  })];
  const length = first * 2;
  const value2 = length * second;
  return stancePoseTurn("stage:eight", value2, [...Array.from({
    length
  }, (first2, second2) => items2.map((item, index) => keyframe(item + second2 * second, {
    ...(second2 || index ? {} : weightLeft),
    ...(second2 % 2 ? mirroredKeys(items[index]) : items[index])
  }))).flat(), keyframe(value2, items[0])], {
    live: .4,
    face: [[0, "smug"], [second * 2, "grin"]],
    vary: {
      pose: .3,
      feet: .3
    },
    steps: [createScriptedStep("L", 0, .2, 22, 4, 24, 4), createScriptedStep("R", .1, .3, -22, 4, -24, 4)],
    ball: [...Array.from({
      length
    }, (first2, second2) => items3.map(item => second2 % 2 ? mirrorPreviewBallKey(item, second2 * second) : {
      ...item,
      t: item.t + second2 * second
    })).flat(), {
      ...value,
      t: value2
    }]
  });
};

export { previewCrossover, spinHand, spinPreviews, spinsByStyle }
