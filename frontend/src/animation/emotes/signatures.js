// Takeoff, finish and release pose recipes. See issues 068.

import { buildEmote, emoteStep, emoteWideStep, endOfEmote, lipTouch, timedEmoteStep } from './keys.js'
import { keyframe } from '../../motion/decoder.js'
import { createScriptedStep } from '../steps.js'
import { bicepTarget, chestTarget, foldedHandTargets, highHipTargets, kneeTargets, mirrorTouchTarget, pairedArms, touchWindow, withLift } from '../poses.js'

const switchEmote = buildEmote("switch", "switch", [keyframe(0, {
  hd: [0, -6, 0]
}), keyframe(.15, {
  hip: [1, -4, 0],
  sp: [6, -4, 0],
  R: [34, 30, 0, 92],
  rf: [20, -6]
}), keyframe(.38, {
  hip: [3.4, -.6, 0],
  pel: [0, 6, -5],
  sp: [-5, 16, 7],
  hd: [-10, -20, 6],
  look: .4,
  R: [134, 44, 12, 44],
  rw: [70, -20, 0],
  rf: [10, -14],
  rc: [12, 0]
}, "out"), keyframe(.56, {
  sp: [-5, 14, 6],
  R: [140, 36, 12, 34],
  rw: [70, 6, 0],
  rf: [54, 26]
}), keyframe(.7, {
  hip: [3.6, 0, 0],
  sp: [-7, 17, 8],
  hd: [-12, -8, 6],
  look: .8,
  R: [146, 38, 12, 30],
  rc: [14, 0]
}), keyframe(.86, {
  hip: [2, -9, 1.6],
  pel: [13, -2, -2],
  sp: [14, 2, 1],
  hd: [8, 0, 0],
  R: [78, 34, 0, 24],
  rw: [84, 50, 0],
  rf: [36, 4],
  rc: [-2, 6]
}, "hit"), keyframe(1, {
  hip: [2, -6.4, 1],
  pel: [9, -2, -2],
  sp: [9, 3, 2],
  R: [66, 36, 0, 40],
  rw: [70, 20, 0]
}), keyframe(1.26, {
  hip: [5, -1.6, 0],
  pel: [0, -10, -7],
  sp: [-7, 12, 9],
  hd: [-14, 12, 8],
  R: [16, 44, 14, 22],
  rw: [-50, -10, 0],
  rf: [6, -18],
  rc: [2, -4]
}, "out"), keyframe(1.76, {
  hd: [-13, 20, 10],
  sp: [-6, 15, 10]
}), keyframe(2.3, {
  hip: [4, -2.6, 0],
  sp: [-5, 13, 9],
  hd: [-9, 2, 7],
  R: [12, 38, 12, 30]
})], [...emoteStep, createScriptedStep("L", .96, 1.2, 11, 2, 26, 4)], {
  likes: "filament",
  beats: [.86],
  face: [[0, "smug"], [.7, "grit"], [1, "smug"]],
  touch: [touchWindow(0, .3, endOfEmote, highHipTargets[0], .22)]
});
const lampsEmote = buildEmote("switch", "switch:lamps", [keyframe(0, {}), keyframe(.13, {
  hip: [0, -5, 0],
  pel: [6, 0, 0],
  sp: [9, 0, 0],
  hd: [4, 0, 0],
  ...pairedArms([34, 20, -30, 104], [20, 0, 0], [60, 20])
}), keyframe(.32, {
  hip: [-5, -1, 0],
  pel: [0, -14, 7],
  sp: [-5, -14, -9],
  hd: [-16, -30, -6],
  look: .2,
  R: [124, 66, 24, 8],
  rw: [40, -10, 0],
  rf: [58, 30],
  rc: [12, 0],
  L: [20, 30, -20, 76]
}, "hit"), keyframe(.43, {
  R: [110, 62, 20, 44],
  rw: [40, 40, 0],
  rf: [14, -16]
}), keyframe(.52, {
  hip: [-3, -3, 0],
  sp: [2, -6, -4]
}), keyframe(.7, {
  hip: [5, -1, 0],
  pel: [0, 14, -7],
  sp: [-5, 14, 9],
  hd: [-16, 30, 6],
  L: [124, 66, 24, 8],
  lw: [40, -10, 0],
  lf: [58, 30],
  lc: [12, 0],
  R: [40, 40, 0, 76],
  rc: [0, 0]
}, "hit"), keyframe(.81, {
  L: [110, 62, 20, 44],
  lw: [40, 40, 0],
  lf: [14, -16]
}), keyframe(1, {
  hip: [0, .8, 1],
  pel: [-3, 0, 0],
  sp: [-12, 0, 0],
  hd: [-18, 0, 0],
  look: .8,
  ...pairedArms([150, 26, 0, 34], [70, -10, 0], [8, -18], [14, 0])
}, "out"), keyframe(1.19, {
  hip: [0, -13, 0],
  pel: [16, 0, 0],
  sp: [17, 0, 0],
  hd: [0, 0, 0],
  ...pairedArms([34, 54, 0, 5], [80, 24, 0], [8, -16], [-4, 6])
}, "hit"), keyframe(1.34, {
  hip: [0, -11.4, 0],
  sp: [14, 0, 0],
  ...pairedArms([30, 58, 0, 8], [80, 6, 0], [8, -16], [-2, 4])
}), keyframe(1.52, {
  hd: [-4, -26, 0]
}), keyframe(1.78, {
  hip: [0, -10, 0],
  hd: [-4, 22, 0],
  sp: [10, 0, 0]
}), keyframe(2.24, {
  hip: [1.4, -8.6, 0],
  hd: [-6, -8, 3],
  sp: [8, 2, 0]
})], emoteWideStep, {
  likes: "tilt",
  beats: [.32, .7, 1.19],
  face: [[0, "smug"], [1.05, "grit"], [1.4, "grin"]]
});
const dimmerEmote = buildEmote("dimmer", "dimmer", [keyframe(0, {}), keyframe(.24, {
  hip: [0, -.6, 0],
  pel: [-2, 0, 0],
  sp: [-7, -10, 0],
  hd: [-8, 0, 0],
  R: [98, 28, -6, 26],
  rw: [94, 38, 0],
  rf: [2, -18],
  rc: [12, 2]
}, "out"), keyframe(.38, {
  R: [100, 30, -6, 24]
}), keyframe(.86, {
  hip: [0, -11, -2],
  pel: [14, 4, 0],
  sp: [4, 2, 0],
  hd: [-8, -10, 0],
  R: [80, 22, -8, 38],
  rw: [90, 12, 0]
}), keyframe(1.22, {
  hip: [0, -21, -4],
  pel: [26, 0, 0],
  sp: [15, 6, 0],
  hd: [-14, 8, 0],
  R: [56, 18, -8, 54],
  rw: [90, -10, 0],
  rc: [0, 4]
}, "out"), keyframe(1.44, {
  hip: [0, -20, -4],
  hd: [-12, 0, 0],
  R: [56, 20, -30, 126],
  rw: [20, 0, 0],
  rf: [60, 34]
}), keyframe(1.66, {
  hd: [-10, -16, 0]
}), keyframe(1.88, {
  hd: [-10, 14, 0],
  hip: [0, -19, -4]
}), keyframe(2.3, {
  hd: [-12, 2, 0],
  hip: [0, -18, -4],
  sp: [13, 4, 0]
})], [createScriptedStep("L", 0, .2, 12, 3, 20, 4), createScriptedStep("R", .1, .32, -12, -2, -22, 4)], {
  likes: "whistle ohm",
  face: [[0, "neutral"], [1.3, "smug"]],
  touch: [touchWindow(0, .3, 1.3, highHipTargets[0], .22), touchWindow(0, 1.4, endOfEmote, kneeTargets[0], .24), touchWindow(1, 1.44, endOfEmote, lipTouch, .2)]
});
const candleEmote = buildEmote("dimmer", "dimmer:candle", [keyframe(0, {}), keyframe(.3, {
  hip: [2.4, -2, 0],
  pel: [2, -8, -4],
  sp: [4, 4, 4],
  hd: [8, -4, 8],
  look: .3,
  R: [54, 8, -8, 92],
  rw: [10, -6, 0],
  rf: [62, 34],
  rc: [6, 4],
  L: [-26, 20, -20, 60]
}, "out"), keyframe(.44, {
  hd: [7, -2, 7]
}), keyframe(.72, {
  hip: [1.6, -.6, -2.6],
  pel: [-4, -8, -4],
  sp: [-13, 2, 4],
  hd: [-10, -2, 6],
  R: [48, 10, -8, 98],
  rc: [10, -4],
  lc: [8, -4]
}, "out"), keyframe(.88, {
  hip: [2, -5, 4],
  pel: [10, -6, -2],
  sp: [17, 6, 2],
  hd: [6, 0, 2],
  rc: [0, 8],
  lc: [0, 6]
}, "hit"), keyframe(1.02, {
  sp: [15, 6, 2],
  rf: [74, 12],
  rw: [10, 44, 0]
}), keyframe(1.36, {
  hip: [3.4, -1.6, -1],
  pel: [-1, -10, -5],
  sp: [-7, 2, 7],
  hd: [-28, -16, 8],
  look: .1,
  R: [44, 22, 2, 86],
  rw: [-50, -14, 0],
  rf: [10, -16],
  rc: [2, 0],
  lc: [0, 0]
}, "out"), keyframe(1.8, {
  hd: [-33, 8, 6],
  sp: [-9, 6, 7],
  R: [50, 26, 4, 80]
}), keyframe(2.3, {
  hd: [-28, 18, 9],
  sp: [-7, 8, 8],
  R: [46, 32, 4, 76],
  hip: [4, -2.4, -1]
})], [...emoteStep, createScriptedStep("R", .62, .86, -7, -8, -26, 4)], {
  likes: "steam midnight",
  beats: [.88],
  face: [[0, "focus"], [.6, "neutral"], [1.2, "smug"]],
  touch: [touchWindow(0, .26, endOfEmote, foldedHandTargets[0], .24)]
});
const crownEmote = (() => {
  const apply = value => ({
    on: "head",
    at: [[value * 5.6, 9.5, .5]],
    n: [value, .35, 0],
    f: [-value * .3, 1, -.1]
  });
  return buildEmote("crown", "crown", [keyframe(0, {}), keyframe(.13, {
    hip: [0, -6, 0],
    pel: [8, 0, 0],
    sp: [8, 0, 0],
    hd: [6, 0, 0],
    ...pairedArms([20, 40, 10, 40], [0, 0, 0], [20, -10])
  }), keyframe(.36, {
    hip: [0, .4, 1],
    pel: [-3, 0, 0],
    sp: [-9, 0, 0],
    hd: [-20, 0, 0],
    look: .3,
    ...pairedArms([22, 142, 84, 40], [10, 6, 0], [44, 10], [15, 0])
  }, "out"), keyframe(.48, {
    hip: [0, .8, 1],
    ...pairedArms([22, 146, 84, 36], [10, 6, 0], [44, 10], [16, 0])
  }), keyframe(.74, {
    hip: [0, -5, 0],
    pel: [2, 0, 0],
    sp: [3, 0, 0],
    hd: [8, 0, 0],
    ...pairedArms([24, 106, 80, 118], [0, 0, 0], [36, 0], [8, 0])
  }, "out"), keyframe(.92, {
    hip: [3, -4, 0],
    pel: [1, 0, 6],
    sp: [1, 0, 8],
    hd: [2, 0, 16]
  }), keyframe(1.12, {
    hip: [-3, -4, 0],
    pel: [1, 0, -6],
    sp: [1, 0, -8],
    hd: [2, 0, -16]
  }), keyframe(1.24, {
    hip: [0, -4.6, 0],
    pel: [3, 0, 0],
    sp: [2, 0, 0],
    hd: [2, 0, 0],
    ...pairedArms([30, 100, 78, 96], [-20, 0, 0], [20, -10], [4, 0])
  }), keyframe(1.46, {
    hip: [1, -.4, 2],
    pel: [-4, 0, 0],
    sp: [-12, 0, 0],
    hd: [-16, 0, 0],
    ...pairedArms([14, 78, 60, 24], [-70, -12, 0], [8, -22], [-4, -8])
  }, "out"), keyframe(1.76, {
    hd: [-19, 14, 0],
    sp: [-12, 8, 2],
    ...pairedArms([12, 72, 60, 20], [-76, -14, 0], [8, -22], [-4, -8])
  }), keyframe(2, {
    hd: [-18, -12, 0],
    sp: [-10, -4, 0]
  }), keyframe(2.4, {
    hd: [-17, 4, 0],
    sp: [-9, 0, 0],
    ...pairedArms([12, 60, 54, 24], [-70, -14, 0], [10, -20], [-3, -6])
  })], emoteStep, {
    beats: [.74],
    face: [[0, "smug"], [1.2, "grin"]],
    touch: [touchWindow(0, .74, 1.18, apply(1), .3), touchWindow(1, .74, 1.18, apply(-1), .3)]
  });
})();
const foundEmote = buildEmote("crown", "crown:found", [keyframe(0, {
  hd: [8, -14, 0]
}), keyframe(.34, {
  hip: [-5, -23, -3],
  pel: [34, -12, 8],
  sp: [30, -14, -6],
  hd: [6, -10, 0],
  look: 0,
  R: [34, 18, 0, 8],
  rw: [30, 0, 0],
  rf: [20, -14],
  L: [40, 20, 0, 40]
}, "out"), keyframe(.44, {
  rf: [60, 20]
}), keyframe(.76, {
  hip: [2, -3, 0],
  pel: [4, 4, -4],
  sp: [6, 2, 4],
  hd: [18, -8, 6],
  R: [66, 14, -16, 78],
  rw: [-40, 6, 0]
}, "out"), keyframe(.86, {
  L: [70, -4, -44, 88],
  lw: [60, 0, 0],
  lf: [8, -10]
}), keyframe(.98, {
  L: [70, 34, -10, 54],
  lw: [60, -30, 0],
  hd: [16, 0, 4]
}, "whip"), keyframe(1.26, {
  hip: [1, -1, 1],
  pel: [-2, 0, -2],
  sp: [-7, 0, 2],
  hd: [-4, 0, 0],
  look: .8,
  R: [40, 118, 84, 100],
  rw: [10, 0, 0],
  rf: [40, 8],
  rc: [12, 0],
  L: [-6, 24, -10, 60]
}, "out"), keyframe(1.4, {
  hip: [1, -4, 0],
  hd: [6, 0, -2],
  sp: [2, 0, 0]
}), keyframe(1.56, {
  hip: [3, -3, 0],
  pel: [1, -6, -5],
  sp: [-2, 6, 6],
  hd: [0, 0, -15]
}, "out"), keyframe(1.8, {
  R: [30, 78, 60, 40],
  rw: [-60, -10, 0],
  rf: [8, -20],
  rc: [0, -4],
  hd: [-16, 6, -8],
  sp: [-9, 10, 6],
  hip: [4, -1, 1]
}, "out"), keyframe(2.12, {
  hd: [-17, 16, -8]
}), keyframe(2.42, {
  hd: [-15, 2, -6],
  R: [28, 68, 54, 46],
  sp: [-7, 8, 6]
})], [createScriptedStep("R", .02, .26, -13, 6, -26, 5), createScriptedStep("L", .12, .34, 9, -2, 12, 3), createScriptedStep("R", .6, .84, -8, -3, -20, 5)], {
  face: [[0, "neutral"], [.9, "focus"], [1.3, "smug"]],
  touch: [touchWindow(0, .3, .62, kneeTargets[0], .22), touchWindow(1, 1.24, 1.58, {
    on: "head",
    at: [[-5.6, 9.5, .5]],
    n: [-1, .35, 0],
    f: [.3, 1, -.1]
  }, .18), touchWindow(0, 1.2, endOfEmote, highHipTargets[0], .22)]
});
const sweepEmote = (() => {
  const apply = value => ({
    hip: [value, -9, -2],
    pel: [17, -26, -6],
    sp: [15, -30, -7],
    hd: [-4, 0, 0],
    L: [62, 2, -34, 30],
    R: [44, 40, -10, 100],
    lw: [40, 0, 0],
    rw: [-20, 0, 0],
    lf: [74, 20],
    rf: [74, 20]
  });
  const apply2 = value => ({
    hip: [value, -11, 1],
    pel: [19, 26, 8],
    sp: [15, 32, 9],
    hd: [-6, 0, 0],
    L: [72, 30, 0, 22],
    R: [78, -12, -40, 76]
  });
  const apply3 = value => ({
    on: "chest",
    at: [[value * 1.6, value > 0 ? 0 : 3.4, 19]],
    n: [value * .2, .95, .2],
    f: [-value * .85, -.2, .5],
    e: [value, .1, 0]
  });
  return buildEmote("sweep", "sweep", [keyframe(0, {
    ...apply(-5),
    hip: [-5, -5, 0]
  }), keyframe(.18, apply(-7)), keyframe(.42, apply2(-1), "hit"), keyframe(.62, apply(0)), keyframe(.84, apply2(6), "hit"), keyframe(1.02, apply(6)), keyframe(1.2, apply2(12), "hit"), keyframe(1.5, {
    hip: [6, -2.6, 2],
    pel: [4, 6, 8],
    sp: [6, -4, 9],
    hd: [-10, 8, 6],
    ...pairedArms([58, 16, -46, 92], [70, 0, 0], [66, 20], [10, 10])
  }, "out"), keyframe(1.9, {
    hd: [-10, -10, 8],
    sp: [7, -6, 10]
  }), keyframe(2.12, {
    hip: [6, -3.4, 2],
    hd: [-4, 6, 6]
  })], [createScriptedStep("L", 0, .16, 9, 7, 14, 4), createScriptedStep("R", .08, .26, -19, -3, -18, 4), createScriptedStep("L", .38, .56, 16, 7, 14, 4), createScriptedStep("R", .52, .7, -11, -2, -18, 4), createScriptedStep("L", .78, .96, 25, 7, 14, 4), createScriptedStep("R", .94, 1.14, -3, -2, -18, 4), createScriptedStep("L", 1.26, 1.46, 13, 3, 20, 4), createScriptedStep("R", 1.4, 1.64, 1, -7, -30, 4, 50)], {
    likes: "thorn",
    beats: [.42, .84, 1.2],
    face: [[0, "focus"], [1.3, "grin"]],
    touch: [touchWindow(1, .12, 1.2, {
      on: "chest",
      at: [[-13, -4, 14], [3, 0, 19], [-13, -4, 14], [3, 0, 19], [-13, -4, 14], [3, 0, 19]],
      n: [-.6, .1, .8],
      f: [.75, -.45, .45],
      e: [-1, -.1, -.1]
    }), touchWindow(0, .12, 1.2, {
      on: "chest",
      at: [[-4, -21, 24], [20, -15, 24], [-4, -21, 24], [20, -15, 24], [-4, -21, 24], [20, -15, 24]],
      n: [.7, .4, .5],
      f: [-.6, -.5, .6]
    }), touchWindow(0, 1.46, endOfEmote, apply3(1), .2), touchWindow(1, 1.5, endOfEmote, apply3(-1), .2)]
  });
})();
const counterEmote = buildEmote("sweep", "sweep:counter", [keyframe(0, {}), keyframe(.18, {
  hip: [2, -2, 0],
  sp: [2, 8, 2],
  hd: [6, 12, 0],
  R: [78, -30, -60, 116],
  rw: [60, 10, 0],
  rf: [40, 0],
  rc: [4, 8]
}), keyframe(.38, {
  hip: [-2, -2, 0],
  sp: [-4, -18, -4],
  hd: [0, -14, 0],
  R: [84, 62, 10, 34],
  rw: [60, -20, 0],
  rf: [66, 20],
  rc: [6, 0]
}, "whip"), keyframe(.6, {
  hip: [-3, -11, -5],
  pel: [28, -8, 0],
  sp: [20, -18, -4],
  hd: [2, -10, 0],
  look: .2,
  R: [52, 44, 0, 26],
  rw: [80, -30, 0],
  rf: [20, -8],
  rc: [0, 6],
  L: [46, 24, 0, 26],
  lw: [80, -50, 0],
  lf: [8, -14]
}), keyframe(.76, {
  hip: [1, -12, -4],
  sp: [24, 2, 0],
  hd: [2, 0, 0],
  R: [74, 14, -14, 14]
}), keyframe(.9, {
  hip: [4, -11, -5],
  pel: [28, 8, 0],
  sp: [20, 18, 5],
  hd: [4, 10, 0],
  R: [56, -22, -28, 46]
}), keyframe(1.02, {
  hip: [0, -10, -6],
  sp: [17, 0, 0],
  R: [36, 6, -14, 72]
}), keyframe(1.12, {
  hip: [-3, -11, -5],
  pel: [28, -8, 0],
  sp: [20, -18, -4],
  R: [50, 44, 0, 30]
}), keyframe(1.22, {
  hip: [2, -12, -4],
  sp: [24, 8, 0],
  R: [74, 8, -16, 14]
}), keyframe(1.32, {
  hip: [4, -10, -5],
  sp: [18, 20, 4],
  R: [50, -26, -28, 52]
}), keyframe(1.56, {
  hip: [-5, -8, -3],
  pel: [20, -14, 4],
  sp: [12, -28, -8],
  hd: [0, -26, 0],
  R: [62, 78, 10, 10],
  rw: [80, -40, 0],
  rf: [4, -16]
}, "whip"), keyframe(1.84, {
  hip: [2.6, -2, 0],
  pel: [1, -4, -4],
  sp: [-4, 10, 5],
  hd: [-8, -6, 6],
  look: 1,
  R: [92, -34, -56, 104],
  rw: [70, 10, 0],
  rf: [40, 0],
  rc: [8, 8],
  L: [-16, 26, -20, 66]
}, "out"), keyframe(1.97, {
  R: [100, -26, -50, 96]
}), keyframe(2.16, {
  R: [18, 26, 4, 50],
  rc: [0, 0],
  hd: [-12, 8, 6],
  sp: [-6, 12, 6]
}, "out"), keyframe(2.42, {
  hd: [-12, -6, 7],
  R: [14, 28, 6, 46],
  hip: [3.4, -2.4, 0]
})], [createScriptedStep("L", 0, .2, 12, 4, 18, 4), createScriptedStep("R", .14, .38, -13, 1, -22, 4), ...timedEmoteStep(1.58)], {
  likes: "bigbatch",
  beats: [1.56],
  face: [[0, "focus"], [1.5, "grin"]],
  touch: [touchWindow(1, .18, .24, {
    on: "chest",
    at: [[1.6, 10.6, 8]],
    n: [0, .4, .95],
    f: [.5, .8, -.2],
    e: [-.9, -.4, .3]
  }, .16), touchWindow(1, 1.82, 1.98, bicepTarget, .18), touchWindow(0, 1.76, endOfEmote, highHipTargets[0], .2)]
});
const bowEmote = buildEmote("bow", "bow", [keyframe(0, {}), keyframe(.3, {
  hip: [2, -1.4, 1],
  pel: [-3, 0, 0],
  sp: [-9, -4, 0],
  hd: [-12, -8, 0],
  look: .2,
  L: [36, 66, 40, 30],
  R: [34, 92, 44, 20],
  lw: [-60, 0, 0],
  rw: [-60, 0, 0],
  lf: [8, -20],
  rf: [8, -20],
  lc: [5, 0],
  rc: [6, 0]
}, "out"), keyframe(.5, {
  pel: [16, 2, 0],
  sp: [6, 2, 0],
  hd: [2, 0, 0],
  hip: [2, -6, -3],
  R: [6, 100, 40, 16]
}), keyframe(.78, {
  hip: [2, -14, -8],
  pel: [50, 4, 0],
  sp: [36, 0, -3],
  hd: [28, 0, 0],
  L: [58, -16, -76, 84],
  lw: [20, 10, 0],
  lf: [20, 0],
  R: [-34, 94, 30, 8],
  rw: [-40, -20, 0],
  rf: [6, -24],
  lc: [0, 8],
  rc: [6, -8]
}, "out"), keyframe(1.06, {
  hip: [2, -15, -9],
  pel: [53, 4, 0],
  sp: [39, 0, -3],
  R: [-40, 98, 30, 6]
}), keyframe(1.36, {
  hip: [2, -4, -2],
  pel: [6, -4, -2],
  sp: [6, 0, 2],
  hd: [10, 0, 4],
  look: .8,
  L: [40, -12, -76, 92],
  R: [30, 80, 40, 20],
  rc: [2, 0]
}), keyframe(1.56, {
  hip: [3, -1.4, 0],
  pel: [-1, -6, -4],
  sp: [-7, 4, 5],
  hd: [-10, 0, 7],
  R: [26, 74, 44, 22]
}, "out"), keyframe(1.9, {
  hd: [-11, 12, 6],
  R: [22, 62, 40, 26]
}), keyframe(2.3, {
  hd: [-10, 2, 8],
  R: [18, 52, 36, 30],
  hip: [3.4, -2, 0]
})], [createScriptedStep("L", 0, .18, 6, 5, 8, 3), createScriptedStep("R", .24, .56, -9, -21, -44, 5, 40), createScriptedStep("R", 1.34, 1.64, -8, -4, -20, 5)], {
  likes: "orchid",
  face: [[0, "grin"], [.7, "neutral"], [1.3, "grin"]],
  touch: [touchWindow(0, .62, 1.5, {
    on: "chest",
    at: [[-4, -1, 13.5]],
    n: [0, .1, 1],
    f: [-1, .1, -.1]
  }, .24)]
});
const curtainEmote = buildEmote("bow", "bow:curtain", [keyframe(0, {}), keyframe(.22, {
  hip: [1, -4, 0],
  pel: [4, 0, 0],
  sp: [8, 0, 0],
  hd: [12, 0, 0],
  look: .3,
  ...pairedArms([68, -4, -34, 82], [30, 0, 0], [62, 20], [2, 8])
}), keyframe(.34, {
  sp: [9, 0, 0]
}), keyframe(.72, {
  hip: [1, .6, 1],
  pel: [-3, 0, 0],
  sp: [-11, 0, 0],
  hd: [-14, 0, 0],
  look: .8,
  ...pairedArms([56, 88, 20, 12], [30, -10, 0], [66, 20], [8, -6])
}, "out"), keyframe(.9, {
  hd: [-10, 26, 0],
  sp: [-10, 8, 2],
  ...pairedArms([52, 90, 20, 10], [-40, -20, 0], [8, -20], [6, -8])
}), keyframe(1.08, {
  hd: [-8, -22, 0],
  sp: [-8, -8, -2]
}), keyframe(1.34, {
  hip: [-1, -16, -5],
  pel: [16, 12, 0],
  sp: [22, -4, 0],
  hd: [24, 0, 0],
  look: .1,
  R: [8, 74, 34, 16],
  rw: [-60, -10, 0],
  L: [54, -16, -72, 82],
  lw: [20, 10, 0],
  lf: [16, -6],
  rc: [2, -4],
  lc: [0, 8]
}, "out"), keyframe(1.62, {
  hip: [-1, -17, -5],
  sp: [25, -4, 0],
  R: [2, 70, 34, 14]
}), keyframe(1.92, {
  hip: [1, -3, 0],
  pel: [2, 0, -2],
  sp: [-4, 2, 2],
  hd: [-8, 0, 6],
  look: 1,
  L: [30, 0, -50, 86],
  R: [20, 50, 30, 34]
}, "out"), keyframe(2.1, {
  hd: [-10, 10, 6]
}), keyframe(2.42, {
  hd: [-9, -6, 6],
  R: [18, 44, 26, 38],
  sp: [-5, 4, 3]
})], [createScriptedStep("L", 0, .2, 6, 8, 12, 3), createScriptedStep("R", .08, .3, -7, 0, -14, 3), withLift(createScriptedStep("R", 1.06, 1.38, 9, -18, -30, 5, 46), 46), createScriptedStep("R", 1.6, 1.96, -8, -1, -20, 5, 46)], {
  likes: "matinee",
  beats: [.34],
  face: [[0, "neutral"], [.6, "grin"], [1.2, "neutral"], [1.8, "grin"]],
  touch: [touchWindow(0, 1.24, 1.8, chestTarget, .24)].map(item => ({
    ...item,
    ...mirrorTouchTarget(chestTarget),
    k: 0
  }))
});

export { bowEmote, candleEmote, counterEmote, crownEmote, curtainEmote, dimmerEmote, foundEmote, lampsEmote, sweepEmote, switchEmote }
