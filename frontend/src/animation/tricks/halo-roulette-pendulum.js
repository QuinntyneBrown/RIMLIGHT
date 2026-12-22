// Trick tracks, dribble variants and stage poses. See issues 069.

import { buildTrick, comboIntensity, dribbleExit, flairWeight, leadTrickStep, rotateBallKey, trailTrickStep, trickPreference } from './compose.js'
import { keyframe } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'
import { createScriptedStep } from '../steps.js'

const halo = side => {
  const apply = value => -value * side;
  return buildTrick("halo", side, [keyframe(0, {
    hip: [-2 * side, -11, 0],
    pel: [16, apply(-6), -4 * side],
    sp: [8, 6 * side, 0],
    hd: [-3, 0, 0],
    L: [46, 42, -16, 56],
    R: [30, 34, 0, 56]
  }), keyframe(.1, {
    hip: [-1 * side, -7, 1],
    pel: [8, apply(26), -3 * side],
    sp: [0, 8 * side, 2],
    hd: [-8, 0, 0],
    L: [40, 66, 0, 46],
    R: [60, 48, 16, 74]
  }), keyframe(.24, {
    hip: [0, -3, 1],
    pel: [2, apply(132), 2],
    sp: [-6, -8 * side, 5],
    hd: [-12, 0, 0],
    L: [76, 82, 24, 70],
    R: [126, 66, 20, 76],
    lf: [12, -20],
    rc: [12, 0]
  }), keyframe(.305, {
    R: [141, 45, 44, 102]
  }), keyframe(.34, {
    hip: [0, -2.5, 1],
    pel: [2, apply(206), -1],
    sp: [-7, 0, 0],
    hd: [-6, 0, 0],
    lc: [12, 0]
  }), keyframe(.305, {
    R: [136, 66, 20, 84]
  }), keyframe(.38, {
    L: [132, 41, 43, 100]
  }), keyframe(.45, {
    hip: [1 * side, -4, 1],
    pel: [5, apply(288), -3],
    sp: [-4, 0, -5],
    hd: [-8, 0, 0],
    L: [112, 62, 18, 70],
    R: [128, 98, 4, 50],
    rw: [30, -16, 0],
    rf: [8, -24]
  }), keyframe(.52, {
    R: [78, 96, 6, 26],
    rc: [8, 0]
  }), keyframe(.57, {
    hip: [2 * side, -10, 1],
    pel: [16, apply(354), 6 * side],
    sp: [9, 0, 4 * side],
    hd: [0, 0, 0],
    L: [40, 34, 0, 48],
    lc: [0, 0]
  }, "out"), keyframe(.62, {
    R: [48, 52, -12, 56],
    rf: [16, -14],
    rc: [0, 0]
  }), keyframe(.66, {
    hip: [1 * side, -10, 1],
    pel: [19, apply(360), 3 * side]
  }), keyframe(.68, {
    L: [6, 34, -18, 53]
  }), keyframe(.84, {
    hip: [0, -9, 0],
    pel: [18, apply(360), 0],
    R: [44, 32, -22, 70]
  })], [ballKey(0, "R", [-23, 65.5, 14], {
    n: [-.7, .7, 0]
  }), rotateBallKey(apply(26), ballKey(.1, "R", [-24.5, 62, 15.5], {
    n: [-.9, .1, .35]
  })), rotateBallKey(apply(96), ballKey(.19, "R", [-23, 84, 11], {
    n: [-.85, 0, .45]
  })), rotateBallKey(apply(150), ballKey(.265, "R", [-13.5, 100.5, 0], {
    n: [-.7, 0, -.65]
  })), rotateBallKey(apply(180), ballArcKey(.305, [-7, 105.5, -5.5], 1.2)), rotateBallKey(apply(240), ballKey(.38, "L", [9.5, 103.5, -3.5], {
    m: [.72, 0, -.65]
  })), rotateBallKey(apply(314), ballKey(.48, "L", [23.5, 83.5, 11], {
    m: [.85, 0, .45]
  })), rotateBallKey(apply(346), ballKey(.54, "L", [27, 59.5, 15], {
    m: [.8, .5, .2]
  })), ballKey(.6, "L", [23, 45, 15], {
    m: [.4, 1, -.1]
  }), ballKey(.665, "L", [21.5, 37.5, 16], {
    m: [.25, 1, -.2]
  }), ballArcKey(.68, [24.5, 32.5, 19]), ballBounceKey(.777, 21, 17), ballKey(.9, "L", [21, 40, 14], {
    m: [.3, 1, -.1]
  })], {
    planted: true,
    onTheRun: 0,
    face: "grin",
    steps: side > 0 ? [createScriptedStep("L", 0, .1, 7, 9, -60, 4), createScriptedStep("R", .1, .27, 12, 3, -160, 6, 40, 0, -1), createScriptedStep("L", .27, .43, 5, -10, -280, 6, 40, 0, -1), createScriptedStep("R", .43, .58, -8, 6, -356, 5, 34, 0, -1), createScriptedStep("L", .58, .72, 11, 5, -354, 4)] : [createScriptedStep("R", 0, .1, -7, 9, 60, 4), createScriptedStep("L", .1, .27, -12, 3, 160, 6, 40, 0, 1), createScriptedStep("R", .27, .43, -5, -10, 280, 6, 40, 0, 1), createScriptedStep("L", .43, .58, 8, 6, 356, 5, 34, 0, 1), createScriptedStep("R", .58, .72, -11, 5, 354, 4)]
  });
};
const trayHalo = side => {
  const apply = value => -value * side;
  return buildTrick("halo:tray", side, [keyframe(0, {
    hip: [-3 * side, -13, 0],
    pel: [20, apply(-10), -7 * side],
    sp: [12, -8 * side, -4 * side],
    hd: [-3, 0, 0],
    L: [40, 48, -12, 50],
    R: [30, 36, 0, 60],
    rw: [-40, -30, 0]
  }), keyframe(.11, {
    hip: [-2 * side, -10, 1],
    pel: [11, apply(20), -5 * side],
    sp: [4, 12 * side, 3],
    hd: [-10, 0, 0],
    R: [66, 40, 10, 66],
    rw: [-60, -50, 0],
    L: [34, 70, 4, 34],
    rc: [6, 4]
  }), keyframe(.25, {
    hip: [0, -.5, 0],
    pel: [-2, apply(124), 4],
    sp: [-7, -6 * side, 9],
    hd: [-17, 0, -6],
    R: [158, 22, 0, 18],
    L: [6, 84, 16, 16],
    lf: [6, -26],
    rc: [18, 0],
    lc: [4, 0]
  }, "out"), keyframe(.36, {
    hip: [0, 0, 0],
    pel: [-2, apply(216), 4],
    sp: [-7, 0, 8],
    hd: [-18, 0, -4],
    R: [160, 20, 0, 16],
    L: [50, 80, 10, 40]
  }), keyframe(.385, {
    R: [94, 47, 15, 92]
  }), keyframe(.4, {
    L: [92, 62, -14, 66]
  }), keyframe(.45, {
    L: [81, 54, 31, 74]
  }), keyframe(.47, {
    hip: [1 * side, -5, 1],
    pel: [6, apply(304), -2],
    sp: [-1, 4 * side, -4],
    hd: [-10, 0, 0],
    R: [114, 56, 0, 36],
    rc: [6, 4],
    lc: [6, 2]
  }), keyframe(.55, {
    R: [70, 72, -10, 44],
    rw: [0, -20, 0],
    rc: [6, 2]
  }), keyframe(.58, {
    hip: [3 * side, -12, 1],
    pel: [17, apply(355), 9 * side],
    sp: [10, 0, 6 * side],
    hd: [-3, 0, 1 * side],
    L: [40, 34, 0, 46],
    lc: [0, 0]
  }, "out"), keyframe(.64, {
    R: [48, 50, -12, 56],
    rw: [30, -10, 0],
    rc: [0, 0]
  }), keyframe(.68, {
    hip: [1 * side, -10, 1],
    pel: [19, apply(360), 3 * side],
    L: [4, 34, -18, 58]
  }), keyframe(.84, {
    hip: [0, -9, 0],
    pel: [18, apply(360), 0],
    hd: [0, 0, 0],
    R: [44, 32, -22, 70]
  })], [ballKey(0, "R", [-22.5, 57, 16], {
    n: [-.7, .6, .1]
  }), rotateBallKey(apply(16), ballKey(.1, "R", [-21.5, 60.5, 17.5], {
    n: [-.6, -.7, -.1]
  })), rotateBallKey(apply(80), ballKey(.175, "R", [-18, 84.5, 16], {
    n: [-.25, -.95, -.2]
  })), rotateBallKey(apply(124), ballKey(.25, "R", [-13, 115, 6.5], {
    n: [0, -1, -.1]
  })), rotateBallKey(apply(200), ballKey(.34, "R", [-8, 118, 5], {
    n: [0, -1, -.1]
  })), rotateBallKey(apply(240), ballArcKey(.385, [-3, 112, 12], 1)), rotateBallKey(apply(290), ballKey(.45, "L", [13, 88, 19], {
    m: [.78, .5, .3]
  })), rotateBallKey(apply(346), ballKey(.54, "L", [23.5, 60, 18.5], {
    m: [.65, .8, .1]
  })), ballKey(.6, "L", [23, 45.5, 16], {
    m: [.4, 1, -.1]
  }), ballKey(.665, "L", [21, 36.5, 15.5], {
    m: [.25, 1, -.2]
  }), ballArcKey(.68, [24, 32, 17]), ballBounceKey(.777, 25, 18), ballKey(.9, "L", [21, 40, 14], {
    m: [.3, 1, -.1]
  })], {
    planted: true,
    onTheRun: 0,
    face: [[0, "smug"], [.35, "grin"]],
    suits: (first, second) => trickPreference(second, "tray") * (.4 + .7 * flairWeight(second) + .5 * comboIntensity(first)),
    steps: side > 0 ? [createScriptedStep("L", 0, .1, 6, 9, -50, 4), createScriptedStep("R", .1, .4, 9, 6, -230, 19, 40, 0, -1), createScriptedStep("L", .4, .55, 13, 1, -338, 6, 40, 0, -1), createScriptedStep("R", .54, .7, -10, 2, -360, 5)] : [createScriptedStep("R", 0, .1, -6, 9, 50, 4), createScriptedStep("L", .1, .4, -9, 6, 230, 19, 40, 0, 1), createScriptedStep("R", .4, .55, -13, 1, 338, 6, 40, 0, 1), createScriptedStep("L", .54, .7, 10, 2, 360, 5)]
  });
};
const roulette = side => {
  const apply = value => -value * side;
  return buildTrick("roulette", side, [keyframe(0, {
    hip: [-3 * side, -13, 1],
    pel: [22, apply(0), -8 * side],
    sp: [15, 6 * side, -6 * side],
    hd: [-6, 0, 0],
    L: [38, 52, -8, 46],
    R: [28, 50, 0, 22]
  }), keyframe(.12, {
    hip: [-1, -20, 0],
    pel: [25, apply(34), -10],
    sp: [17, 10 * side, -11],
    hd: [-8, 0, 0],
    L: [20, 80, 18, 32],
    R: [22, 64, 0, 8],
    rf: [12, -20],
    rc: [2, 6]
  }), keyframe(.27, {
    hip: [2, -23, -1],
    pel: [22, apply(136), -15],
    sp: [14, -6 * side, -15],
    hd: [-10, 0, 6],
    L: [28, 100, 28, 24],
    R: [8, 68, 0, 6],
    lf: [8, -26],
    lc: [8, 0]
  }), keyframe(.4, {
    hip: [1, -21, 0],
    pel: [21, apply(226), -7],
    sp: [14, -12 * side, -6],
    L: [30, 80, 10, 44],
    R: [0, 76, 8, 22]
  }), keyframe(.54, {
    hip: [2 * side, -16, 1],
    pel: [23, apply(320), 6 * side],
    sp: [15, -6 * side, 5 * side],
    hd: [-4, 0, 0],
    L: [26, 38, 0, 40],
    R: [30, 62, 0, 52],
    lc: [0, 0]
  }), keyframe(.59, {
    L: [-20, 63, 15, 84]
  }), keyframe(.64, {
    hip: [4 * side, -13, 2],
    pel: [22, apply(358), 8 * side],
    sp: [14, 0, 6 * side],
    R: [46, 34, -24, 70],
    rf: [22, -8],
    rc: [0, 2]
  }, "out"), keyframe(.722, {
    L: [2, 14, 15, 58]
  }), keyframe(.88, {
    hip: [0, -9, 0],
    pel: [18, apply(360), 0],
    sp: [12, 0, 0],
    hd: [0, 0, 0]
  })], [ballKey(0, "R", [-29.5, 51.5, 8], {
    n: [-.4, .9, -.3]
  }), rotateBallKey(apply(34), ballKey(.11, "R", [-36.5, 30, 9.5], {
    n: [-.7, .65, .3]
  })), rotateBallKey(apply(90), ballKey(.2, "R", [-43.5, 25, 5.5], {
    n: [-.7, .65, .3]
  })), rotateBallKey(apply(148), ballKey(.29, "R", [-41.5, 23.5, 1.5], {
    n: [-.6, .8, .1]
  })), rotateBallKey(apply(166), ballArcKey(.31, [-41.5, 20, 1])), rotateBallKey(apply(200), ballBounceKey(.36, -42, 1.5)), rotateBallKey(apply(346), ballKey(.59, "L", [33.5, 39.5, 21], {
    m: [.5, .85, 0]
  })), ...dribbleExit("L", .6, [23.5, 43, 15], [22, 38.5, 16.5], [21, 17])], {
    planted: true,
    onTheRun: 0,
    face: [[0, "grit"], [.5, "smug"]],
    steps: side > 0 ? [createScriptedStep("L", 0, .11, 8, 14, -58, 3), createScriptedStep("L", .15, .31, -8, -8, -190, 1.4, 26, 0, -1), createScriptedStep("R", .11, .35, 18, 0, -205, 5, 46, 0, -1), createScriptedStep("L", .34, .55, 16, 5, -326, 6, 40, 0, -1), createScriptedStep("R", .55, .73, -11, 2, -360, 5)] : [createScriptedStep("R", 0, .11, -8, 14, 58, 3), createScriptedStep("R", .15, .31, 8, -8, 190, 1.4, 26, 0, 1), createScriptedStep("L", .11, .35, -18, 0, 205, 5, 46, 0, 1), createScriptedStep("R", .34, .55, -16, 5, 326, 6, 40, 0, 1), createScriptedStep("L", .55, .73, 11, 2, 360, 5)]
  });
};
const scaleRoulette = side => {
  const apply = value => -value * side;
  return buildTrick("roulette:scale", side, [keyframe(0, {
    hip: [-3 * side, -11, 1],
    pel: [20, apply(-4), -7 * side],
    sp: [13, 4 * side, -5 * side],
    hd: [-5, 0, 0],
    L: [44, 50, -10, 46],
    R: [28, 46, 0, 24]
  }), keyframe(.12, {
    hip: [-1, -13, 1],
    pel: [30, apply(36), -9],
    sp: [17, 12 * side, -10],
    hd: [-12, 0, 0],
    L: [20, 84, 16, 24],
    R: [30, 56, 0, 8],
    rf: [10, -20],
    rc: [0, 8]
  }), keyframe(.27, {
    hip: [0, -8, 2],
    pel: [44, apply(140), -12],
    sp: [16, -4 * side, -13],
    hd: [-26, 0, 6],
    L: [16, 104, 20, 10],
    R: [44, 60, 0, 6],
    lf: [6, -28],
    lc: [8, -4]
  }, "out"), keyframe(.39, {
    hip: [0, -8, 2],
    pel: [40, apply(224), -7],
    sp: [15, -8 * side, -6],
    hd: [-22, 0, 3],
    L: [18, 96, 14, 18],
    R: [18, 72, 6, 18]
  }), keyframe(.53, {
    hip: [2 * side, -14, 2],
    pel: [26, apply(318), 5 * side],
    sp: [14, -6 * side, 5 * side],
    hd: [-7, 0, 0],
    L: [28, 42, 0, 40],
    R: [26, 64, 0, 44],
    lc: [0, 0]
  }), keyframe(.59, {
    L: [-31, 65, 21, 85]
  }), keyframe(.64, {
    hip: [5 * side, -13, 2],
    pel: [22, apply(358), 10 * side],
    sp: [14, 0, 7 * side],
    hd: [-3, 0, 4 * side],
    R: [40, 40, -18, 62],
    rf: [18, -12],
    rc: [0, 0]
  }, "out"), keyframe(.722, {
    L: [-6, 26, 5, 69]
  }), keyframe(.88, {
    hip: [0, -9, 0],
    pel: [18, apply(360), 0],
    sp: [12, 0, 0],
    hd: [0, 0, 0]
  })], [ballKey(0, "R", [-29.5, 51, 11.5], {
    n: [-.4, .9, -.3]
  }), rotateBallKey(apply(34), ballKey(.11, "R", [-37, 31, 16.5], {
    n: [-.6, .8, .1]
  })), rotateBallKey(apply(90), ballKey(.2, "R", [-39.5, 30.5, 18], {
    n: [-.5, .85, .1]
  })), rotateBallKey(apply(150), ballKey(.29, "R", [-35.5, 27.5, 16], {
    n: [-.45, .9, 0]
  })), rotateBallKey(apply(170), ballArcKey(.31, [-35.5, 22.5, 15.5])), rotateBallKey(apply(202), ballBounceKey(.36, -38.5, 14)), rotateBallKey(apply(344), ballKey(.59, "L", [34, 43.5, 20], {
    m: [.5, .85, 0]
  })), ...dribbleExit("L", .6, [24, 44, 15.5], [23, 40.5, 19], [22, 18])], {
    planted: true,
    onTheRun: 0,
    face: [[0, "focus"], [.5, "grin"]],
    suits: (first, second) => trickPreference(second, "scale") * (1.1 - second.style.heavy * .7) * (.5 + .6 * flairWeight(second) + .3 * comboIntensity(first)),
    steps: side > 0 ? [createScriptedStep("L", 0, .11, 6, 12, -64, 3), createScriptedStep("L", .15, .31, -10, -9, -186, 1.4, 26, 0, -1), createScriptedStep("R", .1, .46, 13, 4, -262, 34, 60, 0, -1), createScriptedStep("L", .44, .59, 17, 5, -340, 6, 40, 0, -1), createScriptedStep("R", .58, .75, -11, 2, -360, 5)] : [createScriptedStep("R", 0, .11, -6, 12, 64, 3), createScriptedStep("R", .15, .31, 10, -9, 186, 1.4, 26, 0, 1), createScriptedStep("L", .1, .46, -13, 4, 262, 34, 60, 0, 1), createScriptedStep("R", .44, .59, -17, 5, 340, 6, 40, 0, 1), createScriptedStep("L", .58, .75, 11, 2, 360, 5)]
  });
};
const pendulum = side => buildTrick("pendulum", side, [keyframe(0, {
  hip: [-1, -13, 2],
  pel: [16, -6, -3],
  sp: [8, -10, -3],
  hd: [-6, 0, 0],
  L: [20, 50, -6, 44],
  R: [48, 22, 0, 36]
}), keyframe(.1, {
  hip: [0, -18, 3],
  pel: [20, 6, 0],
  L: [-16, 46, -10, 34],
  R: [44, 8, -8, 18]
}), keyframe(.12, {
  sp: [14, 14, 2],
  hd: [-8, 6, 0]
}), keyframe(.158, {
  R: [11, 14, -27, 65]
}), keyframe(.23, {
  hip: [3, -22, -3],
  pel: [30, 26, 4],
  L: [-1, 31, -28, 38],
  R: [40, 40, -6, 30],
  lc: [-2, -14],
  rc: [2, 8],
  rf: [10, -22]
}, "out"), keyframe(.25, {
  sp: [22, 26, 6],
  hd: [-16, 26, 0]
}, "out"), keyframe(.29, {
  hip: [3, -21.5, -3],
  L: [-2, 34, -13, 29]
}), keyframe(.33, {
  R: [44, 26, -10, 40],
  rf: [16, -14]
}), keyframe(.42, {
  hip: [-3, -12, 4],
  pel: [10, -8, -8],
  L: [10, 66, 8, 36],
  R: [38, 18, -60, 52],
  lf: [8, -24],
  lc: [4, 0],
  rc: [2, 0]
}, "out"), keyframe(.445, {
  sp: [2, -14, -7],
  hd: [-4, 0, 0]
}, "out"), keyframe(.55, {
  hip: [4 * side, -9, 3],
  pel: [14, 4 * side, 9 * side],
  L: [50, 38, -26, 62],
  lf: [16, -14],
  lc: [0, 4],
  rc: [0, 0]
}, "out"), keyframe(.575, {
  sp: [7, -4, 7 * side],
  hd: [0, 6 * side, 0]
}), keyframe(.652, {
  R: [-3, 24, 11, 59]
}), keyframe(.72, {
  hip: [0, -9, 0],
  pel: [17, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0]
}), keyframe(.87, {
  R: [0, 24, 5, 65]
}), keyframe(.92, {})], [ballKey(0, "R", [-22, 52.5, 20.5], {
  n: [-.4, .9, .2]
}), ballKey(.075, "R", [-8.5, 37, 30], {
  n: [-.3, .5, .8]
}), ballKey(.135, "R", [0, 24, 19], {
  n: [-.1, .5, .85]
}), ballArcKey(.158, [.5, 18.5, 9]), ballKey(.23, "L", [9.5, 27, -18.5], {
  m: [.5, .3, -.85]
}), ballKey(.262, "L", [12.5, 32.5, -20], {
  m: [.45, .2, -.9]
}), ballArcKey(.29, [14.5, 28, -19.5]), ballBounceKey(.33, -4.5, -25), ballKey(.41, "R", [-6.5, 32.5, 18], {
  n: [-.5, .6, .65]
}), ballKey(.53, "R", [-25, 50.5, 13.5], {
  n: [-.4, 1, 0]
}), ...dribbleExit("R", .53, [23, 45, 15.5], [24, 43, 18.5], [23, 18]), ballKey(1.05, "R", [-21, 41, 14])], {
  onTheRun: 0,
  face: [[0, "smug"], [.45, "grin"]],
  steps: [createScriptedStep("L", 0, .11, 21, 9, 16, 4), createScriptedStep("R", .02, .13, -20, -4, -24, 4), leadTrickStep(side, .5, .64, 13, 10, 8, 5), trailTrickStep(side, .64, .8, -10, -2, -8, 5)]
});
const bellPendulum = side => buildTrick("pendulum:bell", side, [keyframe(0, {
  hip: [-5, -9, 0],
  pel: [16, -10, -10],
  sp: [10, -14, -8],
  hd: [-2, 0, -4],
  L: [22, 58, 0, 34],
  R: [20, 56, 0, 14]
}), keyframe(.15, {
  hip: [4, -16, 0],
  pel: [26, 10, 9],
  sp: [20, 14, 8],
  hd: [-8, 0, 3],
  L: [-6, 60, 6, 28],
  R: [36, 14, 0, 12],
  rc: [0, 10],
  lc: [2, -4]
}), keyframe(.245, {
  hip: [9, -13, 0],
  pel: [21, 20, 18],
  sp: [13, 24, 15],
  hd: [-5, 6, 10],
  L: [-14, 74, 12, 16],
  R: [44, 2, 0, 16],
  lf: [6, -26],
  lc: [6, -6]
}, "out"), keyframe(.29, {
  R: [13, 3, -1, 83]
}), keyframe(.42, {
  hip: [-6, -15, 2],
  pel: [25, -12, -14],
  sp: [17, -16, -12],
  hd: [-7, 0, -8],
  L: [30, 62, 0, 28],
  R: [53, 20, -37, 74],
  lc: [4, 4],
  rc: [0, 0]
}), keyframe(.55, {
  hip: [-7, -9, 2],
  pel: [16, -14, -14],
  sp: [9, -16, -10],
  hd: [-3, 0, -9],
  L: [48, 52, -10, 36]
}), keyframe(.66, {
  R: [1, 43, -13, 52]
}), keyframe(.72, {
  hip: [2 * side, -10, 2],
  pel: [19, 3 * side, 5 * side],
  sp: [12, 2 * side, 3 * side],
  hd: [0, 0, 0],
  L: [46, 36, -20, 64],
  lf: [16, -14],
  lc: [0, 2]
}), keyframe(.87, {
  R: [-11, 54, -17, 87]
}), keyframe(.92, {
  hip: [0, -9, 0],
  pel: [18, 0, 0],
  sp: [12, 0, 0]
})], [ballKey(0, "R", [-35.5, 59, 11], {
  n: [-.55, .8, .1]
}), ballKey(.075, "R", [-20.5, 41, 22], {
  n: [-.85, .35, -.3]
}), ballKey(.15, "R", [-.5, 26.5, 32], {
  n: [-.8, .45, -.4]
}), ballKey(.215, "R", [17.5, 33, 29], {
  n: [-.2, .9, -.4]
}), ballKey(.25, "R", [18.5, 35.5, 29.5], {
  n: [.55, .75, -.3]
}), ballArcKey(.29, [9.5, 28.5, 31]), ballBounceKey(.33, 1, 32), ballKey(.42, "R", [-22, 27, 32], {
  n: [-.6, .8, -.1]
}), ballKey(.53, "R", [-35, 47, 13], {
  n: [-.8, .6, .1]
}), ballKey(.6, "R", [-32, 45, 13], {
  n: [-.5, .95, 0]
}), ballKey(.645, "R", [-27.5, 36, 14.5], {
  n: [-.3, 1, -.2]
}), ballArcKey(.66, [-29.5, 32, 17]), ballBounceKey(.747, -23, 18), ballKey(.87, "R", [-24, 40, 15], {
  n: [-.3, 1, -.1]
}), ballKey(1.05, "R", [-21, 41, 14])], {
  onTheRun: 0,
  face: [[0, "smug"], [.5, "grin"]],
  suits: (first, second) => trickPreference(second, "bell") * (.7 + .5 * flairWeight(second) + .3 * comboIntensity(first)),
  steps: [createScriptedStep("L", .02, .17, 24, 4, 16, 5), createScriptedStep("R", .29, .44, -25, 5, -18, 5), leadTrickStep(side, .52, .66, 14, 10, 8, 5), trailTrickStep(side, .66, .82, -10, -2, -8, 5)]
});

export { bellPendulum, halo, pendulum, roulette, scaleRoulette, trayHalo }
