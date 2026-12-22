// Takeoff, finish and release pose recipes. See issues 068.

import { buildEmote, emoteDurations, endOfEmote, eyeTouch, foldedLeftTouch, foldedRightTouch, phoneTouch } from './keys.js'
import { keyframe } from '../../motion/decoder.js'
import { createScriptedStep } from '../steps.js'
import { cheekTargets, clipWithTail, foldedHandTargets, highHipTargets, touchWindow } from '../poses.js'

const phoneEmote = buildEmote("phone", "phone", [keyframe(0, {}), keyframe(.24, {
  hip: [3.6, -2, 0],
  pel: [2, -4, -5],
  sp: [2, 4, -4],
  hd: [4, -14, -12],
  look: .2,
  R: [78, 66, 66, 124],
  rw: [10, 0, 0],
  rf: [70, -34],
  rc: [8, 0],
  L: [-22, 50, -40, 90],
  lw: [50, 40, 0],
  lf: [30, 0]
}, "out"), keyframe(.44, {
  hd: [15, -14, -12],
  hip: [3, -3.4, 0]
}), keyframe(.57, {
  hd: [2, -12, -12],
  hip: [3, -2, 0]
}), keyframe(.7, {
  hd: [14, -12, -10],
  hip: [3, -3.4, 0]
}), keyframe(.86, {
  hd: [-6, 2, -2],
  hip: [2, -1.2, 0],
  sp: [-3, 2, 4],
  look: .8
}, "out"), keyframe(1, {
  hip: [1, 0, -1],
  pel: [-3, -4, 0],
  sp: [-9, -14, 0],
  hd: [-6, 0, 0],
  R: [104, 46, 16, 84],
  rw: [20, -10, 0],
  rc: [12, -4]
}), keyframe(1.23, {
  hip: [0, -15, 2],
  pel: [32, 8, 0],
  sp: [26, 14, 2],
  hd: [-12, 0, 0],
  R: [80, 14, -4, 20],
  rw: [20, 14, 0],
  rc: [0, 8],
  L: [-30, 48, -10, 40]
}, "hit"), keyframe(1.37, {
  hip: [0, -12.6, 2],
  pel: [28, 6, 0],
  sp: [22, 10, 2],
  R: [74, 18, -4, 32],
  rf: [20, -10]
}), keyframe(1.64, {
  hip: [3, -2, 0],
  pel: [1, -6, -5],
  sp: [-5, 8, 6],
  hd: [-10, 6, 6],
  look: 1,
  R: [30, 54, 20, 50],
  rw: [-70, -10, 0],
  rf: [6, -18],
  rc: [8, 0],
  L: [-4, 24, 6, 40]
}, "out"), keyframe(1.92, {
  hd: [-10, 14, 8],
  R: [26, 48, 20, 54]
}), keyframe(2.3, {
  hd: [-11, 0, 7],
  R: [22, 44, 18, 56],
  hip: [3.6, -2.6, 0]
})], [createScriptedStep("L", 0, .2, 8, 5, 14, 4), createScriptedStep("R", .1, .32, -9, -3, -20, 4)], {
  likes: "extraspicy",
  beats: [1.23],
  face: [[0, "focus"], [.8, "smug"], [1.08, "shout"], [1.4, "smug"]],
  touch: [touchWindow(1, .24, .88, phoneTouch, .18), touchWindow(0, .26, .94, highHipTargets[0], .18)]
});
const forYouEmote = buildEmote("phone", "phone:foryou", [keyframe(0, {}), keyframe(.26, {
  hip: [-4, -4, 0],
  pel: [6, 6, 6],
  sp: [9, 4, -9],
  hd: [8, 6, -8],
  look: 0,
  R: [78, 66, 66, 124],
  rw: [10, 0, 0],
  rf: [70, -34],
  rc: [9, 0],
  L: [60, 84, 60, 128],
  lw: [10, 0, 0],
  lf: [56, 26],
  lc: [9, 0]
}, "out"), keyframe(.42, {
  hd: [14, 2, -8],
  hip: [-4, -5, 0]
}), keyframe(.54, {
  hd: [4, 0, -8]
}), keyframe(.66, {
  hd: [13, -4, -8],
  hip: [-4, -5, 0]
}), keyframe(.86, {
  hip: [0, -1, 0],
  pel: [0, 0, 0],
  sp: [-6, 0, 0],
  hd: [-8, 0, 8],
  look: 1,
  L: [40, 60, 20, 60],
  lw: [-60, 0, 0],
  lf: [8, -14],
  lc: [10, 0]
}, "out"), keyframe(.98, {
  hd: [-4, 0, 9]
}), keyframe(1.2, {
  hip: [2, -6, 6],
  pel: [8, 12, 0],
  sp: [5, 16, 3],
  hd: [-8, -4, 4],
  R: [86, 22, -6, 10],
  rw: [0, 0, 0],
  rf: [70, -34],
  rc: [6, 14],
  L: [-16, 30, -20, 70],
  lw: [40, 30, 0],
  lc: [0, 0]
}, "out"), keyframe(1.42, {
  R: [80, 24, -6, 32],
  hd: [-4, -4, 6]
}), keyframe(1.56, {
  R: [86, 22, -6, 8],
  hd: [-10, -4, 6],
  hip: [2, -7, 7]
}, "hit"), keyframe(1.9, {
  hd: [-9, 4, 10]
}), keyframe(2.08, {
  hip: [1, -3, 2],
  sp: [-2, 6, 3],
  R: [50, 30, 0, 70],
  rf: [20, -14],
  rc: [8, 0],
  lc: [8, 0]
})], [createScriptedStep("R", 0, .2, -10, 0, -22, 4), createScriptedStep("L", .12, .34, 7, -2, 8, 4), createScriptedStep("R", .92, 1.18, -7, 14, -8, 5), createScriptedStep("R", 1.96, 2.2, -8, -3, -20, 4)], {
  likes: "antenna",
  beats: [1.56],
  face: [[0, "focus"], [.8, "shock"], [1.1, "grin"]],
  touch: [touchWindow(1, .26, .96, phoneTouch, .2), touchWindow(0, .28, .68, cheekTargets[0], .2), touchWindow(0, 1.16, endOfEmote, highHipTargets[0], .2)]
});
const stareEmote = buildEmote("stare", "stare", [keyframe(0, {
  pel: [2, -24, 0],
  sp: [2, -10, 0],
  hd: [4, -10, 0]
}), keyframe(.4, {
  hip: [0, -2.4, 0],
  pel: [0, 0, 0],
  sp: [-3, 0, 0],
  hd: [2, 0, 0],
  L: [44, 12, -58, 88],
  R: [48, 12, -58, 80],
  lw: [40, 0, 0],
  rw: [40, 0, 0],
  lf: [30, 6],
  rf: [30, 6]
}), keyframe(.64, {
  hip: [0, -1.6, .8],
  sp: [-6, 0, 0],
  L: [40, -10, -78, 106],
  R: [50, -8, -74, 100],
  lw: [30, 6, 0],
  rw: [60, 6, 0],
  lf: [24, 0],
  rf: [40, 4],
  lc: [4, 8],
  rc: [6, 10]
}, "out"), keyframe(.9, {
  hd: [-11, 0, 0],
  sp: [-9, 0, 0]
}, "out"), keyframe(1.14, {
  hd: [-10, -27, -3],
  sp: [-9, 5, 0],
  hip: [-1.4, -1.8, .8]
}), keyframe(1.4, {
  hd: [-10, 26, 3],
  sp: [-9, -5, 0],
  hip: [1.4, -1.8, .8]
}), keyframe(1.62, {
  hd: [-9, -9, 0],
  sp: [-8, 2, 0]
}), keyframe(1.98, {
  hip: [3, -2.2, 0],
  hd: [-6, 0, 5],
  sp: [-7, 0, 5]
}), keyframe(2.42, {
  hd: [-10, 3, 6],
  sp: [-8, 2, 4],
  hip: [2.6, -2.4, 0]
})], [createScriptedStep("L", .02, .26, 11, 1, 20, 4), createScriptedStep("R", .16, .42, -11, -1, -20, 4)], {
  likes: "ladeira zero",
  live: .7,
  touch: [touchWindow(0, .58, endOfEmote, foldedLeftTouch, .26), touchWindow(1, .66, endOfEmote, foldedRightTouch, .28)]
});
const eyesEmote = buildEmote("stare", "stare:eyes", [keyframe(0, {}), keyframe(.34, {
  hip: [2, -4, 1],
  pel: [4, -6, -4],
  sp: [6, 2, 4],
  hd: [6, 0, 2],
  R: [66, 34, -14, 120],
  rw: [70, 10, 0],
  rf: [38, 14],
  rc: [6, 6],
  L: [-28, 18, -26, 62]
}, "out"), keyframe(.6, {
  hip: [2, -4.6, 1.4],
  sp: [8, 2, 4]
}), keyframe(.78, {
  hip: [1, -7, 7],
  pel: [8, 12, 0],
  sp: [8, 14, 0],
  hd: [-6, -6, 0],
  R: [86, 6, -4, 6],
  rw: [80, 0, 0],
  rf: [50, 14],
  rc: [4, 14]
}, "hit"), keyframe(1.12, {
  hip: [1, -7.6, 7.6],
  hd: [-7, -6, 3]
}), keyframe(1.32, {
  hip: [1, -5, 5],
  pel: [4, 6, 0],
  sp: [2, 8, 2],
  hd: [-8, 0, 0],
  R: [62, 14, -4, 84],
  rw: [-10, 0, 20],
  rf: [58, 30],
  rc: [4, 6]
}, "out"), keyframe(1.46, {
  rw: [-10, 0, -26],
  hd: [-8, -9, -2]
}), keyframe(1.6, {
  rw: [-10, 0, 24],
  hd: [-8, 9, 2]
}), keyframe(1.74, {
  rw: [-10, 0, -22],
  hd: [-8, -7, -2]
}), keyframe(2, {
  rw: [0, 0, 0],
  hd: [-10, 0, 4],
  sp: [-3, 6, 3],
  hip: [2, -3, 3],
  R: [40, 22, 0, 80]
}), keyframe(2.34, {
  hd: [-11, 5, 6],
  sp: [-4, 8, 4],
  hip: [2.6, -3.2, 2],
  R: [30, 20, 0, 70],
  rf: [34, 6]
})], [createScriptedStep("L", 0, .2, 7, 2, 10, 4), createScriptedStep("R", .1, .32, -8, -3, -18, 4), createScriptedStep("R", .56, .78, -7, 13, -6, 5), createScriptedStep("R", 1.96, 2.2, -8, -3, -20, 4)], {
  likes: "blackice",
  beats: [.78],
  face: [[0, "neutral"], [.7, "grit"], [1.2, "smug"]],
  touch: [touchWindow(1, .34, .64, eyeTouch, .22), touchWindow(0, .32, endOfEmote, foldedHandTargets[0], .26)]
});
const saluteEmote = buildEmote("salute", "salute", [keyframe(0, {}), keyframe(.24, {
  hip: [0, .4, 0],
  pel: [-1, 0, 0],
  sp: [-7, 0, 0],
  hd: [-6, 0, 0],
  R: [90, 66, 58, 126],
  rw: [104, 0, 0],
  rf: [6, 12],
  rc: [9, 0],
  L: [-6, 6, 0, 10],
  lw: [0, 0, 0],
  lf: [60, 14]
}, "out"), keyframe(.42, {
  hip: [0, .8, 0],
  sp: [-8, 0, 0]
}), keyframe(.63, {
  R: [104, 60, 24, 44],
  rw: [84, -22, 0],
  rf: [4, 4],
  sp: [-6, 6, 0]
}, "whip"), keyframe(.75, {
  R: [94, 56, 16, 44],
  hip: [1, -2, 0]
}), keyframe(.94, {
  hip: [3.4, -3, 2],
  pel: [2, 18, -6],
  sp: [0, 14, 7],
  hd: [-6, 0, 9],
  look: .7,
  R: [92, 22, -4, 10],
  rw: [4, 0, 0],
  rf: [58, -34],
  rc: [6, 10],
  L: [-22, 44, -36, 84],
  lw: [50, 36, 0],
  lf: [30, 0]
}, "out"), keyframe(1.06, {
  R: [110, 24, -4, 28],
  rw: [4, 0, 24],
  sp: [-3, 14, 7]
}), keyframe(1.22, {
  R: [92, 22, -4, 12],
  rw: [4, 0, 0]
}), keyframe(1.6, {
  hd: [-8, 0, 12],
  sp: [-1, 13, 8]
}), keyframe(2.06, {
  hd: [-10, 4, 10],
  sp: [-2, 11, 7],
  hip: [4, -3.2, 1.6],
  R: [86, 24, -4, 18]
})], [createScriptedStep("L", 0, .16, 3.4, 1, 12, 3, 16), createScriptedStep("R", .06, .24, -3.4, 1, -12, 4, 16), createScriptedStep("R", .68, .92, -10, -5, -26, 4)], {
  beats: [.63, .94],
  face: [[0, "focus"], [.6, "grin"]],
  touch: [touchWindow(1, .24, .44, {
    on: "head",
    at: [[-12, 5.5, 4.5]],
    n: [-.35, .85, .2],
    f: [.88, .42, .1],
    e: [-.9, .05, .35]
  }, .2), touchWindow(0, .88, endOfEmote, highHipTargets[0], .18)]
});
const dispatchEmote = buildEmote("salute", "salute:dispatch", [keyframe(0, {}), keyframe(.22, {
  hip: [3, -2.4, 0],
  pel: [2, 0, -5],
  sp: [6, 6, 5],
  hd: [20, 20, 0],
  look: 0,
  L: [54, 0, -58, 92],
  lw: [50, 10, 0],
  lf: [40, 8],
  lc: [4, 8]
}, "out"), keyframe(.36, {
  hd: [21, 18, 0]
}), keyframe(.6, {
  hip: [0, 1, 0],
  pel: [-2, -4, 0],
  sp: [-10, -4, 4],
  hd: [-12, -12, 0],
  R: [164, 16, 0, 6],
  rw: [40, 0, 0],
  rf: [4, 0],
  rc: [16, 0],
  L: [4, 12, 0, 16],
  lw: [10, 0, 0],
  lc: [0, 0]
}, "out"), keyframe(.76, {
  hip: [0, 1.4, 0],
  hd: [-10, 12, 0]
}), keyframe(.94, {
  hip: [1, -7, 6],
  pel: [9, 8, 0],
  sp: [9, 14, 0],
  hd: [-6, 0, 0],
  look: 1,
  R: [88, 2, -4, 5],
  rw: [20, 0, 0],
  rc: [2, 14]
}, "hit"), keyframe(1.12, {
  hip: [1, -6, 5.6],
  R: [86, 4, -4, 8]
}), keyframe(1.42, {
  hip: [-4, -3, 0],
  pel: [2, -16, 6],
  sp: [2, -26, -7],
  hd: [-4, -22, -4],
  look: .2,
  R: [70, 82, 14, 18],
  rw: [-70, -10, 0],
  rf: [6, -16],
  rc: [4, -4]
}, "out"), keyframe(1.78, {
  sp: [4, -28, -8],
  hd: [0, -28, -4],
  R: [66, 86, 14, 16]
}), keyframe(2.2, {
  hd: [-4, -14, -2],
  sp: [1, -24, -6],
  R: [60, 78, 14, 24]
})], [createScriptedStep("L", 0, .2, 6, 3, 12, 3), createScriptedStep("R", .1, .3, -6, 0, -14, 3), createScriptedStep("L", .72, .94, 7, 14, 8, 5), createScriptedStep("L", 1.1, 1.36, 9, 0, 6, 4), createScriptedStep("R", 1.2, 1.44, -10, -5, -34, 4)], {
  likes: "laststop",
  beats: [.94],
  face: [[0, "focus"], [1.3, "grin"]],
  touch: [touchWindow(1, .22, .36, {
    on: "chest",
    at: [[13, -5.5, 17.5]],
    n: [.2, .9, .4],
    f: [.8, -.1, .55],
    e: [-.7, -.6, .3]
  }, .16), touchWindow(0, .22, .38, {
    on: "chest",
    at: [[5, -6, 17]],
    n: [.15, .95, .25],
    f: [-.9, .1, .45],
    e: [1, -.4, 0]
  }, .18), touchWindow(0, 1.3, endOfEmote, foldedHandTargets[0], .24)]
});
const lotusEmote = (() => {
  const options2 = {
    hip: [.4, -1.5, 0],
    pel: [1, 0, .5],
    sp: [-1, 0, -.5],
    hd: [-1, 0, 1]
  };
  const items = [2, 13, 4, 24];
  const items2 = [36, 24, 8, 50];
  const apply = (x, y, callback) => Array.from({
    length: Math.floor((11 - .3 - x) / y)
  }, (first, second) => [x + second * y, callback(second)]);
  const apply2 = value => [[0, items], [.7 + value, [30, 84, 40, 30]], [1.5 + value, items2], ...apply(2.4 + value, 1.5, value2 => [value2 % 2 ? 36 : 39, value2 % 2 ? 24 : 27, 8, value2 % 2 ? 50 : 46]), [11 + .4, items2], [11 + 1.3, [10, 20, 10, 30]], [13, items]];
  const items3 = [[0, [24, 8, 0]], [.7, [-60, -20, 0]], [1.5, [-84, 14, 0]], [11 + .4, [-84, 14, 0]], [13, [24, 8, 0]]];
  const items4 = [[0, [30, 6]], [.8, [10, -10]], [1.6, [30, 58]], [11 + .3, [30, 58]], [12, [30, 6]]];
  const items5 = [[0, [0, 0]], [.8, [8, -4]], [1.7, [0, -4]], [13, [0, 0]]];
  const apply3 = (first, second) => [[0, [8, 4, 6, 12]], [.5, [7, 4, 6, 9]], [.9 + first, [10, 6, 8, 12]], [1.6 + first, [84 + second, 48, 74, 134]], [11 - .2 - first, [82 + second, 48, 74, 132]], [11 + .5 - first, [20, 8, 10, 24]], [11 + 1.1, [12, 5, 6, 18]], [11 + 1.4, [16, 5, 6, 26]], [13, [8, 4, 6, 12]]];
  const items6 = [[0, [4, 0]], [.45, [6, 0]], [.95, [36, 0]], [1.7, [16, 10]], [11 - .2, [16, 10]], [11 + .6, [34, 0]], [11 + 1.15, [6, 0]], [13, [4, 0]]];
  return {
    clip: clipWithTail("dimmer:lotus", emoteDurations.dimmer, 13 - emoteDurations.dimmer, () => ({
      free: [[0, 0], [.42, 0], [.56, 1], [11 + 1.05, 1], [11 + 1.2, 0]],
      hip: [[0, options2.hip], [.4, [0, -2.6, 0]], [1.05, [0, 9, 0]], [1.9, [0, 8, 1]], ...apply(2.9, 1.45, value => [value % 4 > 1 ? .5 : -.5, value % 2 ? 6 : 12, 1]), [11, [0, 7, 1]], [11 + .6, [0, 5, 0]], [11 + 1.15, [0, -1.6, 0]], [11 + 1.4, [0, -4, 0]], [13, options2.hip]],
      pel: [[0, options2.pel], [.9, [-3, 0, 0]], [2.6, [-6, 4, 0]], [4, [-6, 40, 1]], [11 - 1.4, [-6, 320, -1]], [11 - .2, [-5, 356, 0]], [11 + .6, [-3, 360, 0]], [13, [1, 360, .5]]],
      sp: [[0, options2.sp], [.8, [-9, 0, 0]], [1.7, [3, 0, 0]], ...apply(2.6, 1.5, value => [value % 2 ? 3 : -2, 0, 0]), [11 + .5, [-5, 0, 0]], [13, options2.sp]],
      hd: [[0, options2.hd], [.8, [-14, 0, 0]], [1.7, [6, 0, 0]], [11 + .4, [6, 0, 0]], [13, options2.hd]],
      look: [[0, 1], [.5, 0], [11 + .8, 0], [13, 1]],
      L: apply2(0),
      R: apply2(.06),
      lw: items3,
      rw: items3,
      lf: items4,
      rf: items4,
      lc: items5,
      rc: items5,
      rl: apply3(0, 0),
      ll: apply3(.16, 6),
      ra: items6,
      la: items6
    })),
    planted: true,
    tail: 13 - emoteDurations.dimmer,
    face: "neutral",
    vary: {
      pose: .15,
      time: .15
    },
    rise: 7,
    suits: (first, second) => first.over && second.def.id === "ohm" ? 1e3 : 0
  };
})();

export { dispatchEmote, eyesEmote, forYouEmote, lotusEmote, phoneEmote, saluteEmote, stareEmote }
