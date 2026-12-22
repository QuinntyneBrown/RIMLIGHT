// Takeoff, finish and release pose recipes. See issues 068.

import { bothHands, cheekTargets, highHipTargets, pairedArms, touchWindow, withLift } from '../poses.js'
import { buildEmote, emoteWideStep, endOfEmote } from './keys.js'
import { keyframe } from '../../motion/decoder.js'
import { createScriptedStep } from '../steps.js'

const flexArms = (elbow, spread) => pairedArms([4, spread, 88, elbow], [-64, 24, 0], [80, 30], [8, -8]);
const flexBody = (arm, height) => ({
  hip: [0, height, 1],
  pel: [22, 0, 0],
  sp: [30, 0, 0],
  hd: [-26, 0, 0],
  ...pairedArms([66, 56, -58, arm], [44, 26, 0], [80, 30], [16, 14])
});
const flexHipTouch = bothHands(0, 0, [1, -1].map(item => ({
  on: "hips",
  at: [[item * 5.4, 7, 19]],
  n: [item * .1, .75, .6],
  f: [-item, -.35, .1]
})), .12);
const flexEmote = buildEmote("flex", "flex", [keyframe(0, {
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
  ...flexArms(86, 96)
}, "hit"), keyframe(.42, {
  hd: [-6, -24, -4],
  look: .3,
  hip: [-3, -3, 0],
  sp: [-8, -4, -6],
  ...flexArms(108, 99)
}), keyframe(.58, {
  hd: [-6, 24, 4],
  hip: [3, -3, 0],
  sp: [-8, 4, 6],
  ...flexArms(98, 95)
}), keyframe(.68, {
  hd: [-10, 0, 0],
  look: 1,
  ...flexArms(114, 104),
  hip: [0, .4, 0],
  pel: [-3, 0, 0],
  sp: [-12, 0, 0]
}, "out"), keyframe(.91, flexBody(74, -14), "hit"), keyframe(1.01, flexBody(82, -12)), keyframe(1.09, flexBody(74, -14)), keyframe(1.16, flexBody(82, -12)), keyframe(1.25, flexBody(76, -14)), keyframe(1.36, {
  ...flexBody(80, -12.4),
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
})], emoteWideStep, {
  likes: "forklift",
  beats: [.28, .91],
  face: [[0, "grit"], [.8, "shout"], [1.4, "grin"]],
  touch: flexHipTouch.map(item => ({
    ...item,
    from: .91,
    to: 1.62
  }))
});
const introduceEmote = (() => {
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
  return buildEmote("flex", "flex:introduce", [keyframe(0, {}), keyframe(.12, {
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
  })], emoteWideStep, {
    likes: "express funnelcake",
    beats: [.44, .66, 1.05, 1.25, 1.48],
    face: [[0, "smug"], [1.4, "shout"], [1.7, "grin"]],
    touch: [touchWindow(0, .3, .72, highHipTargets[0], .18), ...flexHipTouch.map(item => ({
      ...item,
      from: 1.48,
      to: endOfEmote
    }))]
  });
})();
const crowdEmote = (() => {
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
  return buildEmote("crowd", "crowd", [keyframe(0, {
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
    touch: [touchWindow(1, 1.3, endOfEmote, cheekTargets[1], .18), touchWindow(0, 1.3, endOfEmote, highHipTargets[0], .18)]
  });
})();
const conductorEmote = buildEmote("crowd", "crowd:conductor", [keyframe(0, {}), keyframe(.17, {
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
})], emoteWideStep, {
  likes: "trovao",
  beats: [1.78],
  face: [[0, "grin"], [1.1, "shout"], [1.8, "smug"]]
});
const twoStepEmote = (() => {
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
  return buildEmote("twostep", "twostep", items, items2, {
    likes: "satellite redwood",
    face: "grin",
    vary: {
      pose: .8,
      feet: .4
    }
  });
})();
const heelsEmote = (() => {
  const apply = value2 => ({
    L: value2 > 0 ? [56, 22, -20, 84] : [-26, 28, 0, 56],
    R: value2 > 0 ? [-26, 28, 0, 56] : [56, 22, -20, 84],
    lc: value2 > 0 ? [8, 6] : [-2, -4],
    rc: value2 > 0 ? [-2, -4] : [8, 6]
  });
  const value = pairedArms([24, 84, 6, 16], [40, -20, 0], [8, -16], [6, -4]);
  return buildEmote("twostep", "twostep:heels", [keyframe(0, {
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

export { conductorEmote, crowdEmote, flexEmote, heelsEmote, introduceEmote, twoStepEmote }
