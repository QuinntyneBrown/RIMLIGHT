// Trick tracks, dribble variants and stage poses. See issues 069.

import { bothHands, bothSides, chinTarget, closedHands, headbandTargets, highHipTargets, kneeTargets, pairedArms, relaxedArms, relaxedPose, shirtTargets, stanceSteps, touchWindow, weightLeft, weightRight } from '../poses.js'
import { stancePoseAtEase, stancePoseBeat, stancePoseBehindHead, stancePoseBelly, stancePoseCircles, stancePoseFolded, stancePoseHeart, stancePoseHero, stancePoseLean, stancePoseLoosen, stancePosePerch, stancePosePockets, stancePosePonder, stancePoseRubs, stancePoseShades, stancePoseShy, stancePoseSleeve, stancePoseTurn } from './stances.js'
import { keyframe, mirroredKeys } from '../../motion/decoder.js'
import { createScriptedStep } from '../steps.js'
import { stancePoseJump, stancePoseNoise, stancePoseOne, stancePosePocket, stancePoseRoar, stancePoseStrut, stancePoseWalk, stancePoseWave, stancePoseWide, stancePoseWings } from './entrances.js'

const winBeat = .47;
const stancePoseRock = (() => {
  const options2 = {
    hip: [5.4, -5, .4],
    pel: [5, -8, -9],
    sp: [5, 16, 13],
    hd: [-5, -6, -7],
    L: [44, 24, -24, 92],
    R: [2, 26, -4, 72],
    lc: [11, 6],
    rc: [-3, -4]
  };
  const options3 = {
    hip: [2.4, -10, .2],
    pel: [9, -2, -3],
    sp: [11, 5, 4],
    hd: [9, 0, -2],
    ...pairedArms([26, 24, -14, 88])
  };
  return stancePoseTurn("win:rock", winBeat * 4, [keyframe(0, {
    ...weightLeft,
    ...closedHands,
    ...options2
  }), keyframe(winBeat * .5, options3), keyframe(winBeat, mirroredKeys(options2)), keyframe(winBeat * 1.5, mirroredKeys(options3)), keyframe(winBeat * 2, {
    ...options2,
    hip: [6.4, -6.5, .4]
  }), keyframe(winBeat * 2.5, {
    ...options3,
    hip: [2.6, -12.5, 0]
  }), keyframe(winBeat * 3, {
    ...mirroredKeys(options2),
    hd: [-12, 10, 7]
  }), keyframe(winBeat * 3.5, mirroredKeys(options3)), keyframe(winBeat * 4, {
    ...options2,
    hip: [3.4, -4, .3]
  })], {
    live: .4,
    face: "grin",
    vary: {
      pose: .7,
      feet: .5
    },
    steps: [...stanceSteps(11, 20), createScriptedStep("L", winBeat * 1.55, winBeat * 2, 14, 4, 26, 4), createScriptedStep("R", winBeat * 2.55, winBeat * 3, -13, 1, -24, 4)]
  });
})();
const stancePoseRoof = (() => {
  const options2 = {
    hip: [0, -11, -1],
    pel: [12, 0, 0],
    sp: [12, 0, 0],
    hd: [2, 0, 0],
    ...pairedArms([58, 48, 10, 124], [-64, 0, 0], [6, -14], [2, 2])
  };
  const apply = (first, second) => ({
    hip: [2.4 * first, -3, 1],
    pel: [1, -5 * first, -4 * first],
    sp: [-7, 9 * first, 7 * first],
    hd: [-15, -5 * first, -4 * first],
    ...pairedArms([118 + second, 30, 6, 54 - second], [-70, 0, 0], [4, -18], [13, 0])
  });
  return stancePoseTurn("win:roof", winBeat * 4, [keyframe(0, {
    ...relaxedPose,
    ...options2
  }), keyframe(winBeat * .5, apply(1, 0)), keyframe(winBeat, options2), keyframe(winBeat * 1.5, apply(-1, 8)), keyframe(winBeat * 2, {
    ...options2,
    hip: [0, -13, -1]
  }), keyframe(winBeat * 2.5, apply(1, 18)), keyframe(winBeat * 3, options2), keyframe(winBeat * 3.5, apply(-1, 30)), keyframe(winBeat * 4, {
    ...options2,
    hip: [1, -6, 0],
    pel: [6, 0, 0],
    sp: [4, 0, 0],
    ...pairedArms([34, 34, 0, 92], [0, 0, 0], [20, -4])
  })], {
    live: .35,
    face: [[0, "grin"], [winBeat * 2, "shout"], [winBeat * 3.8, "grin"]],
    vary: {
      pose: .6,
      feet: .5
    },
    steps: stanceSteps(12, 20, 1, -1)
  });
})();
const stancePoseSway = (() => {
  const apply = (first, second) => ({
    hip: [5 * first, -3 - second, .6],
    pel: [2, -6 * first, -8 * first],
    sp: [-3, 8 * first, -12 * first],
    hd: [-10, -4 * first, 7 * first],
    R: [152, 24 - 24 * first, 0, 22],
    rw: [16, 14 * first, 0],
    rf: [6, -16],
    rc: [13, 0]
  });
  return stancePoseTurn("win:sway", winBeat * 4, [keyframe(0, {
    ...weightLeft,
    L: [24, 26, -16, 84],
    lf: [60, 16],
    ...apply(1, 1)
  }), keyframe(winBeat * .5, {
    hip: [0, -7, .4],
    hd: [-4, 0, 0]
  }), keyframe(winBeat, apply(-1, 1)), keyframe(winBeat * 1.5, {
    hip: [0, -7, .4],
    hd: [-4, 0, 0]
  }), keyframe(winBeat * 2, apply(1, 2)), keyframe(winBeat * 2.5, {
    hip: [0, -9, .4],
    hd: [-3, 0, 0]
  }), keyframe(winBeat * 3, apply(-1, 2)), keyframe(winBeat * 3.5, {
    hip: [0, -6, .4],
    R: [96, 20, -4, 70]
  }), keyframe(winBeat * 4, {
    hip: [3.4, -4, .3],
    pel: [3, -6, -6],
    sp: [3, 8, 8],
    hd: [-5, -2, -3],
    R: [22, 24, -8, 78],
    rw: [20, 6, 0],
    rf: [40, 6],
    rc: [0, 0]
  })], {
    live: .45,
    face: "grin",
    vary: {
      pose: .7,
      feet: .5
    },
    steps: [...stanceSteps(11, 18), createScriptedStep("L", winBeat * 1.5, winBeat * 2, 13, 3, 24, 4)]
  });
})();
const stancePoseSpent = stancePoseTurn("lose:spent", 5.8, [keyframe(0, {
  ...weightLeft,
  hip: [3.3, -2.6, 1],
  pel: [-2, -5, -6.4],
  sp: [-4, 5, 7.8],
  hd: [-12, 0, -4],
  look: .2,
  ...pairedArms([30, 116, 84, 130])
}), keyframe(1, {
  hd: [-15, 16, -3],
  sp: [-6, 7, 7.8]
}), keyframe(1.9, {
  hd: [-9, -14, -4],
  hip: [4.4, -3, 1]
}), keyframe(2.4, {
  hip: [0, -5, -2],
  pel: [16, 0, 0],
  sp: [14, 0, 0],
  hd: [16, 0, 0],
  ...pairedArms([50, 40, 0, 40])
}), keyframe(2.9, {
  hip: [0, -10, -7],
  pel: [38, 0, 3.2],
  sp: [28, 0, 3.1],
  hd: [24, 0, 0],
  ...pairedArms([24, 12, 4, 20])
}), keyframe(3.4, {
  hd: [24, 18, 0],
  sp: [24, 0, 3]
}), keyframe(3.8, {
  hd: [24, -18, 0],
  sp: [30, 0, 3]
}), keyframe(4.2, {
  hd: [22, 14, 0],
  sp: [24, 0, 3.1]
}), keyframe(4.7, {
  hd: [6, 0, 0],
  sp: [22, 0, 0]
}), keyframe(5.3, {
  hip: [1.6, -4, 0],
  pel: [6, -2, -3.2],
  sp: [6, 2, 3.1],
  hd: [4, 0, 0],
  ...pairedArms([10, 22, 4, 30])
}), keyframe(5.8, {
  hip: [3.6, -2.6, 0],
  hd: [8, -6, -3]
})], {
  live: 1.2,
  face: "pain",
  touch: [...bothHands(-1, 1.9, headbandTargets, .3), ...bothHands(2.86, 4.5, kneeTargets, .36)],
  steps: stanceSteps(12, 18, 1, -1)
});
const stancePoseKick = stancePoseTurn("lose:kick", 6, [keyframe(0, {
  ...weightRight,
  sp: [10, -8, -10.8],
  hd: [20, 6, 4],
  look: .1,
  L: [-18, 40, 8, 92],
  R: [-20, 40, 8, 94],
  lc: [-4, 4],
  rc: [-4, 4]
}), keyframe(.9, {
  hd: [21, 20, 3],
  hip: [-5.8, -2.4, -.6]
}), keyframe(1.4, {
  hd: [22, -12, 5]
}), keyframe(1.8, {
  hip: [-6, -4.4, -2],
  pel: [12, 24, 9.6],
  sp: [12, -22, -12],
  hd: [14, 8, 4],
  L: [30, 40, 0, 60],
  R: [-34, 30, 0, 50],
  lf: [60, 16],
  rf: [60, 16]
}), keyframe(2.12, {
  hip: [-6, -3, 1],
  pel: [-10, -22, 9.6],
  sp: [22, 22, -12],
  hd: [8, 0, 4],
  L: [-34, 34, 0, 40],
  R: [40, 34, -10, 64]
}, "hit"), keyframe(2.6, {
  hip: [-6, -3.4, 0],
  pel: [-2, -4, 9],
  sp: [6, 4, -11],
  hd: [0, 6, 4],
  L: [-10, 30, 0, 40],
  R: [10, 26, 0, 44]
}), keyframe(3.1, {
  hip: [-1, -4, 0],
  pel: [4, 14, 0],
  sp: [4, 4, 0],
  hd: [-4, 10, 0],
  ...pairedArms([60, 60, 20, 90], [24, 8, 0], [20, 0])
}), keyframe(3.6, {
  hip: [4.4, -2, 1.4],
  pel: [-3, 34, -8],
  sp: [-9, 8, 9.6],
  hd: [-14, 6, -4],
  ...pairedArms([30, 116, 84, 130], [24, 8, 0], [20, 0], [6, 0])
}, "out"), keyframe(4.4, {
  hd: [-10, -16, -4],
  sp: [-4, 4, 9]
}), keyframe(5, {
  hd: [16, -6, -2],
  sp: [8, 0, 8]
}), keyframe(5.5, {
  ...pairedArms([14, 22, 0, 30], [24, 8, 0], [24, 0], [-5, 4]),
  pel: [1, 26, -8]
}), keyframe(6, {
  hd: [14, 6, -3],
  sp: [10, 6, 10],
  hip: [5, -2.4, 0],
  ...pairedArms([4, 14, 4, 22], [24, 8, 0], [30, 6], [-4, 4])
})], {
  live: .9,
  face: "pain",
  touch: [...bothHands(-1, 1.4, highHipTargets, .36), ...bothHands(3.6, 5, headbandTargets, .4)],
  steps: [...stanceSteps(9, 14, -2, 2), createScriptedStep("L", 1.46, 1.8, 10, -16, 20, 9), createScriptedStep("L", 1.84, 2.16, 7, 24, 4, 9, 6), createScriptedStep("L", 2.4, 2.8, 11, 2, 40, 6), createScriptedStep("R", 2.96, 3.3, -6, 2, 12, 5)]
});
const stancePoseAloof = stancePoseTurn("lose:aloof", 6.4, [keyframe(0, {
  ...weightLeft,
  pel: [2, 30, -9.6],
  hd: [2, 26, 0],
  look: .2,
  L: [34, 34, -20, 76],
  R: [40, 36, -20, 72],
  lc: [2, 4],
  rc: [4, 6],
  sp: [2, 14, 10.8]
}), keyframe(.4, {
  L: [40, 14, -58, 100],
  R: [46, 14, -58, 96],
  lc: [2, 6],
  rc: [4, 8]
}), keyframe(1.1, {
  hd: [0, 40, -2],
  sp: [0, 18, 11]
}), keyframe(1.7, {
  hd: [12, 6, 0],
  sp: [8, 4, 6],
  pel: [6, 10, -4],
  hip: [2, -3.4, 0],
  L: [4, 16, 4, 30],
  R: [70, 26, -10, 124]
}), keyframe(2.1, {
  hd: [22, 0, 4],
  sp: [14, -4, -4],
  pel: [6, -8, 4],
  hip: [-2.6, -3, 0]
}), keyframe(2.8, {
  hd: [22, 14, 4]
}), keyframe(3.3, {
  hd: [22, -12, 4],
  hip: [-3.6, -2.8, 0]
}), keyframe(3.9, {
  hd: [12, -6, 2],
  sp: [8, -8, -6],
  R: [40, 30, -20, 90]
}), keyframe(4.6, {
  hd: [2, -24, 0],
  sp: [0, -14, -10.8],
  pel: [2, -32, 9.6],
  hip: [-5, -2, 0],
  L: [40, 14, -58, 100],
  R: [46, 14, -58, 96]
}), keyframe(5.4, {
  hd: [-4, -38, 3],
  sp: [-2, -17, -11]
}), keyframe(6.4, {
  hd: [0, -30, 2],
  hip: [-5.4, -2.2, 0]
})], {
  live: .8,
  face: [[0, "neutral"], [1.8, "pain"], [4.6, "neutral"]],
  steps: [createScriptedStep("L", 0, .24, 8, -3, 50, 4), createScriptedStep("R", .14, .42, -7, 5, 14, 4), createScriptedStep("L", 1.5, 1.8, 9, 3, 12, 4), createScriptedStep("R", 4, 4.3, -8, -4, -50, 5), createScriptedStep("L", 4.36, 4.7, 7, 5, -14, 5)],
  touch: [...bothHands(.42, 1.4, shirtTargets, .36), touchWindow(1, 2.1, 3.7, chinTarget, .34), ...bothHands(4.7, 99, shirtTargets, .45)]
});
const stancePoseSink = stancePoseTurn("lose:sink", 6, [keyframe(0, {
  ...relaxedPose,
  hip: [0, -3, 0],
  sp: [8, 0, 0],
  hd: [12, 0, 0],
  look: .1,
  ...pairedArms([4, 12, 0, 12], [24, 8, 0], [16, 0], [-5, 4])
}), keyframe(.7, {
  sp: [-3, 0, 0],
  hd: [-22, 6, 0],
  lc: [6, -3],
  rc: [6, -3]
}), keyframe(1.3, {
  hip: [0, -9, -3],
  pel: [22, 0, 0],
  sp: [24, 0, 0],
  hd: [26, 0, 0],
  ...pairedArms([34, 14, -10, 30], [24, 8, 0], [16, 0], [-6, 8])
}), keyframe(1.9, {
  hip: [0, -32, -8],
  pel: [18, 0, 0],
  sp: [44, 0, 0],
  hd: [24, 0, 0],
  ...pairedArms([60, 12, -30, 70], [20, 20, 0], [30, 0], [0, 10])
}, "out"), keyframe(2.7, {
  hd: [28, 12, 0],
  sp: [47, 0, 2]
}), keyframe(3.6, {
  hd: [26, -14, 0],
  sp: [43, 0, -2]
}), keyframe(4.3, {
  hd: [-6, 0, 0],
  sp: [38, 0, 0]
}), keyframe(5, {
  hip: [0, -8, -2],
  pel: [16, 0, 0],
  sp: [18, 0, 0],
  hd: [6, 0, 0],
  ...pairedArms([30, 18, 0, 24], [24, 8, 0], [20, 0], [-3, 4])
}), keyframe(6, {
  hip: [-3.6, -2.6, 0],
  pel: [2, 5, 6],
  sp: [8, -5, -7],
  hd: [14, 6, 3],
  ...relaxedArms,
  lc: [-5, 3],
  rc: [-5, 3]
})], {
  base: relaxedPose,
  live: 1,
  face: "pain",
  steps: [createScriptedStep("L", .9, 1.14, 13, 1, 30, 4), createScriptedStep("R", 1.04, 1.28, -13, -1, -30, 4), createScriptedStep("L", 5, 5.24, 8.5, 2, 16, 3), createScriptedStep("R", 5.2, 5.44, -8.5, -3, -20, 3)],
  touch: bothHands(1.96, 4.4, bothSides(value => ({
    on: "head",
    at: [[value * 6, 9, 4]],
    n: [value * .6, .65, .4],
    f: [-value * .35, .75, -.5],
    e: [value * .8, -.5, .4]
  })), .34)
});
const stancePreviewPoses = Object.freeze(Object.defineProperty({
  __proto__: null,
  aloof: stancePoseAloof,
  atEase: stancePoseAtEase,
  beat: stancePoseBeat,
  behindHead: stancePoseBehindHead,
  belly: stancePoseBelly,
  circles: stancePoseCircles,
  folded: stancePoseFolded,
  heart: stancePoseHeart,
  hero: stancePoseHero,
  jump: stancePoseJump,
  kick: stancePoseKick,
  lean: stancePoseLean,
  loosen: stancePoseLoosen,
  noise: stancePoseNoise,
  one: stancePoseOne,
  perch: stancePosePerch,
  pocket: stancePosePocket,
  pockets: stancePosePockets,
  ponder: stancePosePonder,
  roar: stancePoseRoar,
  rock: stancePoseRock,
  roof: stancePoseRoof,
  rubs: stancePoseRubs,
  shades: stancePoseShades,
  shy: stancePoseShy,
  sink: stancePoseSink,
  sleeve: stancePoseSleeve,
  spent: stancePoseSpent,
  strut: stancePoseStrut,
  sway: stancePoseSway,
  turn: stancePoseTurn,
  walk: stancePoseWalk,
  wave: stancePoseWave,
  wide: stancePoseWide,
  wings: stancePoseWings
}, Symbol.toStringTag, {
  value: "Module"
}));

export { stancePoseAloof, stancePoseKick, stancePoseRock, stancePoseRoof, stancePoseSink, stancePoseSpent, stancePoseSway, stancePreviewPoses }
