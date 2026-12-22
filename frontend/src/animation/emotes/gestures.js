// Takeoff, finish and release pose recipes. See issues 068.

import { buildEmote, emoteBase, emoteStep, emoteWideStep, endOfEmote, noseTouch, timedEmoteStep } from './keys.js'
import { keyframe } from '../../motion/decoder.js'
import { createScriptedStep } from '../steps.js'
import { highHipTargets, pairedArms, repeatTouch, touchWindow } from '../poses.js'

const brushEmote = (() => {
  const options2 = {
    R: [84, -40, -66, 104],
    rw: [80, 10, 0],
    rf: [8, -10],
    rc: [4, 12]
  };
  const options3 = {
    R: [92, -4, -50, 62],
    rw: [84, -34, 0],
    rf: [0, -20],
    rc: [6, 6]
  };
  const options4 = {
    hip: [3.4, -2, 0],
    pel: [2, -10, -5],
    sp: [-3, 4, 8],
    hd: [-8, -46, 7],
    look: 0
  };
  const apply = value => ({
    on: value > 0 ? "armL" : "armR",
    at: [[-value * 1.5, 5, 2.5], [value * 7, 3.5, 4]],
    n: [value * .15, 1, .35],
    f: [value, .1, -.35]
  });
  return buildEmote("brush", "brush", [keyframe(0, {}), keyframe(.19, {
    ...options4,
    ...options2
  }, "out"), keyframe(.32, {
    ...options3,
    sp: [-3, 11, 11],
    lc: [-3, 0]
  }, "whip"), keyframe(.46, {
    ...options2,
    sp: [-3, 4, 8],
    lc: [3, 0]
  }), keyframe(.59, {
    ...options3,
    sp: [-3, 12, 12],
    lc: [-3, 0]
  }, "whip"), keyframe(.74, {
    R: [60, 6, -10, 70],
    rw: [50, 0, 0],
    rc: [0, 0]
  }), keyframe(.98, {
    hip: [-3.4, -2, 0],
    pel: [2, 10, 5],
    sp: [-3, -4, -8],
    hd: [-8, 46, -7],
    R: [2, 22, 4, 34],
    rw: [30, 8, 0],
    rf: [36, 6],
    L: [84, -40, -66, 104],
    lw: [80, 10, 0],
    lf: [8, -10],
    lc: [4, 12]
  }, "out"), keyframe(1.15, {
    L: [92, 6, -46, 50],
    lw: [84, -44, 0],
    lf: [0, -20],
    lc: [6, 6],
    sp: [-4, -15, -12]
  }, "whip"), keyframe(1.4, {
    L: [50, 54, 14, 28],
    lw: [10, -20, 0],
    hd: [-11, 48, -8]
  }, "out"), keyframe(1.76, {
    L: [44, 48, 14, 34],
    hd: [-11, 30, -8]
  })], [...emoteStep, createScriptedStep("R", .72, .94, -9, 1, -26, 4)], {
    likes: "ledge",
    beats: [.32, .59, 1.15],
    touch: [touchWindow(1, .21, .31, apply(1), .16), touchWindow(1, .47, .58, apply(1), .09), touchWindow(0, .99, 1.13, apply(-1), .18)]
  });
})();
const doneEmote = buildEmote("brush", "brush:done", [keyframe(0, {}), keyframe(.17, {
  hip: [0, -4, 0],
  sp: [5, 0, 0],
  hd: [6, 0, 0],
  look: .5,
  L: [44, 8, -40, 112],
  R: [70, 8, -40, 66],
  lw: [0, 0, 0],
  rw: [0, 0, 0],
  lf: [6, -10],
  rf: [6, -10]
}), keyframe(.3, {
  hip: [1.4, -5, 0],
  sp: [7, 6, 2],
  L: [76, 8, -40, 58],
  R: [40, 8, -40, 116]
}, "hit"), keyframe(.44, {
  hip: [-1.4, -5, 0],
  sp: [7, -6, -2],
  L: [40, 8, -40, 116],
  R: [76, 8, -40, 58]
}, "hit"), keyframe(.57, {
  hip: [1.4, -5, 0],
  sp: [7, 6, 2],
  L: [76, 8, -40, 58],
  R: [40, 8, -40, 116]
}, "hit"), keyframe(.8, {
  hip: [2, -.6, 1],
  pel: [-3, -4, -4],
  sp: [-8, 0, 5],
  hd: [-10, 0, 9],
  look: 1,
  ...pairedArms([34, 66, 26, 34], [-80, -10, 0], [4, -20], [14, -2])
}, "out"), keyframe(.98, {
  ...pairedArms([28, 58, 26, 38], [-80, -10, 0], [4, -20], [10, -2])
}), keyframe(1.24, {
  hip: [3.4, -2, 0],
  pel: [2, -10, -5],
  sp: [2, 6, 8],
  hd: [8, -16, 8],
  look: 0,
  R: [58, 34, -6, 120],
  rw: [-30, 10, 0],
  rf: [36, 0],
  rc: [6, 4],
  L: [-10, 24, -10, 60],
  lw: [30, 6, 0],
  lf: [30, 0],
  lc: [0, 0]
}, "out"), keyframe(1.4, {
  sp: [8, 8, 8],
  hd: [12, -14, 8]
}), keyframe(1.56, {
  R: [44, 22, -40, 112],
  rw: [40, 20, 0],
  rf: [60, 16]
}), keyframe(1.68, {
  R: [48, 34, -40, 100]
}), keyframe(1.8, {
  R: [44, 22, -40, 112]
}), keyframe(2, {
  hd: [-10, -34, 8],
  sp: [-5, 2, 7],
  R: [36, 30, -20, 100],
  rf: [20, -10]
}, "out"), keyframe(2.4, {
  hd: [-11, -20, 9],
  sp: [-6, 4, 8],
  R: [32, 34, -14, 92],
  hip: [4, -2.4, 0]
})], emoteStep, {
  likes: "tumbleweed",
  beats: [.3, .44, .57],
  face: [[0, "neutral"], [.7, "smug"]],
  touch: [touchWindow(1, 1.55, 1.84, repeatTouch({
    on: "chest",
    at: [[-3, 6, 10.5]],
    n: [0, .1, 1],
    f: [.8, .55, 0],
    e: [-.85, -.5, .2]
  }, [.6, -3.4, 0], 2), .12), touchWindow(0, 1.2, endOfEmote, highHipTargets[0], .2)]
});
const kiteArms = side => {
  const items = [108, 12, -6, 20];
  const items2 = [2, 16, -16, 88];
  return {
    hip: [side * 1.4, -5, -5],
    pel: [-9, 9 * side, 0],
    sp: [-13, 12 * side, 0],
    hd: [-30, 6 - 6 * side, 4],
    look: 0,
    L: side > 0 ? items : items2,
    R: side > 0 ? items2 : items,
    lw: [10, side > 0 ? -10 : 10, 0],
    rw: [10, side > 0 ? 10 : -10, 0],
    lf: [66, 24],
    rf: [66, 24],
    lc: side > 0 ? [10, 4] : [0, 0],
    rc: side > 0 ? [0, 0] : [10, 4]
  };
};
const kiteEmote = buildEmote("kite", "kite", [keyframe(0, {}), keyframe(.22, kiteArms(1)), keyframe(.42, kiteArms(-1)), keyframe(.62, kiteArms(1)), keyframe(.8, kiteArms(-1)), keyframe(.98, kiteArms(1)), keyframe(1.3, {
  hip: [1, -5, -6],
  pel: [-10, -4, -3],
  sp: [-14, -10, -4],
  hd: [-34, 8, -4],
  L: [128, 14, -8, 24],
  lw: [10, 0, 0],
  R: [104, 62, 44, 118],
  rw: [96, 0, 0],
  rf: [4, 0],
  rc: [8, 0]
}, "out"), keyframe(1.6, {
  hd: [-38, 18, -4],
  L: [134, 28, -8, 16],
  hip: [3.4, -3.4, -4],
  sp: [-12, -4, 2]
}), keyframe(1.76, {
  L: [122, 24, -8, 44],
  hip: [3, -6, -7],
  sp: [-14, -8, 0]
}), keyframe(2, {
  hd: [-37, -6, -4],
  L: [132, 4, -8, 18],
  hip: [-1.4, -4, -5],
  sp: [-13, -14, -6]
}), keyframe(2.4, {
  hd: [-36, 12, -4],
  L: [132, 20, -8, 24],
  hip: [1.6, -4.4, -6]
})], [createScriptedStep("R", 0, .24, -8, -15, -34, 5), createScriptedStep("L", .12, .32, 6, 7, 6, 3)], {
  face: [[0, "neutral"], [.3, "grin"]],
  touch: [touchWindow(1, 1.28, endOfEmote, {
    on: "head",
    at: [[-7, 8.4, 9.4]],
    n: [-.3, .85, .45],
    f: [.88, .42, .1],
    e: [-.9, 0, .4]
  }, .2)]
});
const cutEmote = buildEmote("kite", "kite:cut", [keyframe(0, {}), keyframe(.17, {
  ...kiteArms(-1),
  R: [138, 14, -6, 16],
  hip: [0, -3, -4]
}), keyframe(.33, {
  hip: [-2, -9, -7],
  pel: [2, -10, 4],
  sp: [2, -12, 0],
  hd: [-26, 8, 0],
  look: 0,
  R: [54, 12, -10, 96],
  L: [128, 14, -6, 26],
  lf: [66, 24],
  rf: [66, 24],
  lc: [12, 4],
  rc: [0, -4]
}, "hit"), keyframe(.52, {
  hip: [2, -9, -7],
  pel: [2, 10, -4],
  sp: [2, 12, 0],
  hd: [-26, -4, 0],
  L: [54, 12, -10, 96],
  R: [134, 14, -6, 22],
  rc: [12, 4],
  lc: [0, -4]
}, "hit"), keyframe(.7, {
  hip: [0, 0, -3],
  pel: [-6, 0, 0],
  sp: [-13, 0, 0],
  hd: [-30, 0, 0],
  ...pairedArms([146, 16, -8, 26], [10, -10, 0], [70, 24], [15, 4])
}, "out"), keyframe(.88, {
  hip: [-5, -15, -6],
  pel: [18, -18, 7],
  sp: [18, -22, -7],
  hd: [-18, 16, 0],
  look: .4,
  R: [-12, 34, 0, 92],
  L: [44, -26, -44, 78],
  rc: [-4, -4],
  lc: [-2, 8]
}, "hit"), keyframe(1.04, {
  hip: [-5, -13.6, -5.6],
  sp: [15, -20, -6]
}), keyframe(1.3, {
  hip: [1, -3, -2],
  pel: [-3, 0, -2],
  sp: [-8, 6, 3],
  hd: [-30, 18, 4],
  look: 0,
  R: [124, 30, 0, 10],
  rw: [40, 0, 0],
  rf: [58, 30],
  rc: [10, 4],
  L: [-10, 24, -10, 60]
}, "out"), keyframe(1.46, {
  R: [100, 6, 0, 12],
  hd: [-18, 6, 0]
}), keyframe(1.62, {
  R: [80, 40, 0, 12],
  hd: [-4, 26, 0]
}), keyframe(1.78, {
  R: [58, 14, 0, 12],
  hd: [6, 12, 0],
  sp: [2, 8, 2]
}), keyframe(1.92, {
  R: [40, 34, 0, 10],
  hd: [14, 24, 0],
  sp: [5, 4, 2],
  hip: [2, -4, 0]
}, "hit"), keyframe(2.1, {
  R: [60, 44, 20, 70],
  rw: [10, 0, 24],
  rf: [6, -14]
}), keyframe(2.2, {
  rw: [10, 0, -26]
}), keyframe(2.3, {
  rw: [10, 0, 24]
})], [createScriptedStep("R", 0, .2, -9, -15, -34, 4), createScriptedStep("L", .12, .3, 6, 5, 6, 3), createScriptedStep("L", .7, .88, 11, 7, 10, 4), createScriptedStep("R", .76, .96, -12, -16, -40, 4), ...timedEmoteStep(1.1)], {
  likes: "pipa",
  beats: [.33, .52, .88],
  face: [[0, "focus"], [.8, "shout"], [1.2, "grin"]],
  touch: [touchWindow(0, 1.24, endOfEmote, highHipTargets[0], .22)]
});
const swimEmote = (() => {
  const items = [keyframe(0, {
    hip: [0, -5, -2],
    pel: [20, 0, 0],
    sp: [12, 0, 0],
    ...pairedArms([60, 14, 0, 40], [60, 0, 0], [6, 6])
  })];
  const items2 = [[164, 8, 0, 6], [86, -6, -20, 48], [-14, 16, 0, 10], [30, 88, 24, 104]];
  for (let index = 0; index <= 8; index++) {
    const value = items2[index % 4];
    const value2 = items2[(index + 2) % 4];
    const cosine = Math.cos(index * Math.PI / 2);
    items.push(keyframe(.16 + index * .165, {
      hip: [cosine * 2, -7 - index % 2 * 2, -5],
      pel: [36, cosine * 12, cosine * 6],
      sp: [17, cosine * 26, cosine * 5],
      hd: index % 4 === 1 ? [-6, -20, -6] : index % 4 === 3 ? [-6, 20, 6] : [-8, -cosine * 58, -cosine * 10],
      look: 0,
      R: value,
      L: value2,
      rw: [84, 6, 0],
      lw: [84, 6, 0],
      rf: [6, 8],
      lf: [6, 8],
      rc: index % 4 === 0 ? [15, 10] : [0, 0],
      lc: index % 4 === 2 ? [15, 10] : [0, 0]
    }));
  }
  items.push(keyframe(1.7, {
    hip: [0, -2, 1],
    pel: [2, 0, 0],
    sp: [-6, 0, 0],
    hd: [-20, 0, 0],
    look: .4,
    R: [60, 30, -10, 116],
    L: [10, 40, 10, 40],
    rw: [30, 0, 0],
    rf: [10, -8],
    rc: [6, 0],
    lc: [0, 0]
  }, "out"), keyframe(1.94, {
    hd: [-6, 0, 0],
    R: [66, 34, 0, 90]
  }), keyframe(2.1, {
    hd: [0, 14, 8],
    R: [40, 50, 0, 40],
    rw: [20, 40, 0]
  }, "whip"), keyframe(2.5, emoteBase));
  return buildEmote("swim", "swim", items, [createScriptedStep("L", 0, .18, 7, 8, 8, 4), createScriptedStep("R", .06, .28, -8, -12, -16, 4), ...timedEmoteStep(1.5)], {
    likes: "lanes",
    face: [[0, "focus"], [1.5, "grin"]],
    vary: {
      pose: .6,
      time: .6,
      feet: .4
    },
    touch: [touchWindow(1, 1.68, 1.96, {
      on: "head",
      at: [[-1, 5.6, 9.6], [-.6, 1, 10.4]],
      n: [-.1, .05, 1],
      f: [.25, .95, -.1],
      e: [-.55, -.8, .2]
    }, .16)]
  });
})();
const underwaterEmote = buildEmote("swim", "swim:under", [keyframe(0, {}), keyframe(.13, {
  hip: [0, -4, 0],
  sp: [6, 0, 0],
  L: [40, 40, 0, 40]
}), keyframe(.36, {
  hip: [0, .8, 1],
  pel: [-3, 0, 0],
  sp: [-11, 0, 0],
  hd: [-12, 0, 0],
  look: .2,
  R: [58, 32, -18, 124],
  rw: [20, 0, 0],
  rf: [44, 20],
  rc: [12, 0],
  L: [146, 36, 10, 22],
  lw: [40, 0, 20],
  lf: [4, -14],
  lc: [14, 0]
}, "out"), keyframe(.48, {
  sp: [-12, 0, 0]
}), keyframe(.68, {
  hip: [3.4, -9, -2],
  pel: [12, 0, -7],
  sp: [4, 0, 11],
  hd: [2, 0, -10],
  L: [158, 20, 6, 14],
  lw: [40, 0, -20]
}), keyframe(.88, {
  hip: [-3.4, -17, -4],
  pel: [21, 0, 7],
  sp: [9, 0, -12],
  hd: [2, 0, 10],
  L: [160, 4, 0, 10],
  lw: [40, 0, 20]
}), keyframe(1.1, {
  hip: [2, -26, -6],
  pel: [30, 0, -4],
  sp: [15, 0, 7],
  hd: [4, 0, -6],
  L: [166, 14, 4, 6],
  lw: [40, 0, -20]
}), keyframe(1.24, {
  lw: [40, 0, 24],
  hip: [0, -27, -6],
  sp: [16, 0, 0]
}), keyframe(1.36, {
  lw: [40, 0, -24]
}), keyframe(1.58, {
  hip: [0, 1, 1],
  pel: [-5, 0, 0],
  sp: [-16, 0, 0],
  hd: [-26, 0, 0],
  R: [50, 88, 40, 34],
  rw: [-40, -10, 0],
  rf: [4, -20],
  L: [50, 96, 40, 34],
  lw: [-40, -10, 0]
}, "out"), keyframe(1.72, {
  hip: [0, -4, 0],
  hd: [4, 30, 12],
  sp: [2, 8, 4]
}), keyframe(1.84, {
  hd: [4, -30, -12],
  sp: [4, -8, -4]
}), keyframe(1.96, {
  hd: [4, 22, 8],
  sp: [2, 6, 2],
  ...pairedArms([20, 44, 10, 40], [20, 10, 0], [10, -14], [2, 0])
}), keyframe(2.12, {
  hd: [-8, 0, 0],
  sp: [-4, 0, 0],
  hip: [1, -2, 0]
}), keyframe(2.42, {
  hd: [-10, 10, 4],
  sp: [-6, 3, 2],
  hip: [2, -2.4, 0],
  ...pairedArms([14, 40, 14, 36], [-30, 0, 0], [10, -16], [0, 0])
})], emoteWideStep, {
  likes: "riptide",
  beats: [1.58],
  face: [[0, "neutral"], [1.45, "shout"], [1.8, "grin"]],
  touch: [touchWindow(1, .34, 1.4, noseTouch, .2)]
});

export { brushEmote, cutEmote, doneEmote, kiteEmote, swimEmote, underwaterEmote }
