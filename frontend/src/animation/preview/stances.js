// Trick tracks, dribble variants and stage poses. See issues 069.

import { beardTarget, beltTargets, bothHands, bothSides, browTarget, chestTarget, claspTargets, compileBallPath, createSparsePoseClip, foldedHandTargets, glassesTarget, highHipTargets, kneeTargets, lapelTargets, lowHipTargets, offeringTargets, pairedArms, pocketRoutine, relaxedArms, relaxedPose, shirtTargets, stanceSteps, templeTargets, touchWindow, weightLeft, wristTarget } from '../poses.js'
import { keyframe, mirroredKeys } from '../../motion/decoder.js'
import { createScriptedStep } from '../steps.js'

const stancePoseTurn = (value, dur, value2, value3 = {}, value4 = {}) => {
  const {
    ball,
    mask,
    base = weightLeft,
    ...value32
  } = value3;
  return {
    move: {
      clip: createSparsePoseClip(value, dur, value2, {
        base,
        mask
      }),
      live: .75,
      planted: true,
      rise: 6,
      vary: {
        pose: .8,
        feet: .6,
        ball: .4
      },
      track: ball && compileBallPath(ball),
      ...value32
    },
    dur,
    ball: !!ball,
    ...value4
  };
};
const palmRubTouches = bothSides(value => ({
  on: "chest",
  at: [[value * 1.2, -4, 20]],
  n: [value, 0, 0],
  f: [-value * .2, .55, .8],
  e: [value, -.5, -.1]
}));
const wholePose = [-1, 99];
const stancePoseRubs = stancePoseTurn("stage:rub", 5.2, [keyframe(0, {
  ...weightLeft,
  hip: [3.4, -4.4, .4],
  pel: [7, -6, -4.8],
  sp: [9, 5, 6.2],
  hd: [-7, 0, -3],
  ...pairedArms([34, 24, -30, 84])
}), keyframe(.5, {
  hip: [-3.2, -5, .6],
  pel: [7, 6, 4.8],
  sp: [11, -6, -6.2],
  hd: [-8, 6, 4]
}), keyframe(1, {
  hip: [3.4, -4.4, .4],
  pel: [7, -6, -4.8],
  sp: [8, 6, 6.2],
  hd: [-7, -6, -4]
}), keyframe(1.5, {
  hip: [-3.2, -5.4, .8],
  pel: [8, 6, 4.8],
  sp: [12, -5, -6.2],
  hd: [-9, 4, 4]
}), keyframe(2, {
  hip: [0, -3, 0],
  pel: [3, 0, 0],
  sp: [-1, 0, 0],
  hd: [-5, 0, 0],
  ...pairedArms([36, 44, 6, 66], [-6, 0, 0], [6, -14], [4, -5])
}), keyframe(2.24, {
  sp: [9, 0, 0],
  ...pairedArms([44, 12, -40, 82], [10, 6, 0], [8, -10], [0, 7]),
  hip: [0, -5, .6]
}, "hit"), keyframe(2.5, {
  ...pairedArms([36, 40, 4, 66]),
  sp: [2, 0, 0]
}), keyframe(2.72, {
  sp: [11, 0, 0],
  ...pairedArms([44, 12, -40, 82], [10, 6, 0], [8, -10], [0, 7]),
  hip: [0, -6, .8]
}, "hit"), keyframe(3.2, {
  ...pairedArms([8, 62, 40, 36], [-60, -6, 0], [8, -20], [8, -6]),
  hip: [-3.4, -1.8, .6],
  pel: [-1, 6, 6.4],
  sp: [-7, -4, -7.8],
  hd: [-12, -8, 5]
}, "out"), keyframe(3.9, {
  hd: [-12, 12, 3],
  hip: [-4.4, -2, .8]
}), keyframe(4.5, {
  ...pairedArms([10, 26, 4, 44], [20, 0, 0], [24, -4]),
  hip: [0, -3.6, .4],
  pel: [4, 0, 0],
  sp: [4, 0, 0],
  hd: [-6, 4, 0]
}), keyframe(5.2, {
  hip: [3.4, -3, .4],
  pel: [4, -6, -4.8],
  sp: [4, 5, 6.2],
  hd: [-5, 6, -2]
})], {
  live: 1,
  face: "grin",
  touch: [...bothHands(.06, 1.8, pocketRoutine, .3), ...bothHands(2.22, 2.28, palmRubTouches, .12), ...bothHands(2.7, 2.76, palmRubTouches, .12)],
  steps: [...stanceSteps(9, 14), createScriptedStep("R", 2.86, 3.1, -13, 2, -22, 4), createScriptedStep("L", 4, 4.26, 9, 3, 16, 4)]
});
const relaxedStance = {
  hip: [1.6, -3.2, 0],
  pel: [6, 5, -3],
  sp: [8, 8, 3],
  L: [14, 46, 24, 30],
  R: [16, 18, -22, 58],
  lw: [-20, -34, 0],
  rw: [40, 36, 0]
};
const stancePoseLoosen = stancePoseTurn("stage:loosen", 5, [keyframe(0, {
  ...weightLeft,
  hip: [4.6, -3.6, .3],
  pel: [4, -9, -8.8],
  sp: [5, 9, 11],
  hd: [-5, 6, -5],
  L: [14, 20, -6, 44],
  R: [2, 22, 6, 40]
}), keyframe(1.1, {
  hip: [3, -4, .3],
  hd: [-5, 16, -4]
}), keyframe(1.5, {
  hip: [0, -5.4, 0],
  pel: [7, 0, 0],
  sp: [10, 0, 0],
  hd: [8, 0, 0],
  ...pairedArms([8, 22, -4, 40], [10, 0, 0], [6, -14])
}), ...[0, 1, 2, 3, 4, 5].map(item => keyframe(1.68 + item * .16, item % 2 ? mirroredKeys(relaxedStance) : relaxedStance)), keyframe(2.9, {
  hip: [-3.2, -3.2, 0],
  pel: [4, 6, 6.8],
  sp: [4, -5, -8.4],
  hd: [12, 0, 22],
  ...pairedArms([4, 22, 6, 28], [24, 8, 0], [20, -4], [-3, 0])
}), keyframe(3.3, {
  hd: [21, 0, 0]
}), keyframe(3.7, {
  hd: [11, 0, -22]
}), keyframe(4.1, {
  hd: [-14, 0, -6],
  sp: [-4, -5, -8.4],
  hip: [-2, -1.6, .6],
  lc: [8, -5],
  rc: [8, -5]
}), keyframe(5, {
  hd: [-4, -8, 3],
  sp: [3, -4, -7],
  hip: [-4, -2.4, 0],
  lc: [0, 0],
  rc: [0, 0]
})], {
  live: 1,
  face: "focus",
  steps: [...stanceSteps(9.5, 15), createScriptedStep("R", 1.6, 1.74, -11, -3, -18, 3), createScriptedStep("L", 1.78, 1.92, 11, 2, 16, 3), createScriptedStep("R", 1.96, 2.1, -9, -3, -18, 3), createScriptedStep("L", 2.12, 2.26, 9, 2, 16, 3)]
});
const stancePoseFolded = stancePoseTurn("stage:folded", 6.7, [keyframe(0, {
  ...relaxedPose,
  hip: [-3.6, -1.8, 1],
  pel: [-3, 5, 6],
  sp: [1, -5, -8],
  hd: [0, 2, 2],
  L: [34, 34, -20, 76],
  R: [40, 36, -20, 72],
  lc: [2, 4],
  rc: [4, 6]
}), keyframe(.4, {
  L: [40, 14, -58, 100],
  R: [46, 14, -58, 96],
  lc: [2, 6],
  rc: [4, 8]
}), keyframe(1, {
  hd: [-3, -26, 3],
  sp: [-1, -12, -8]
}), keyframe(1.5, {
  hip: [0, -3, 1],
  pel: [-1, 4, 0],
  sp: [2, 0, 0],
  hd: [1, -10, 0]
}), keyframe(2, {
  hip: [5.4, -2, 1],
  pel: [-3, -6, -9],
  sp: [0, 8, 12],
  hd: [-3, 8, -5]
}), keyframe(2.5, {
  sp: [3, 4, 11],
  hd: [3, 0, -3],
  rc: [0, 2],
  L: [32, 20, -50, 100]
}), keyframe(2.9, {
  sp: [-5, 4, 11],
  hd: [-9, -4, -8],
  L: [24, 36, 14, 78],
  R: [30, 46, 26, 70],
  lw: [-60, -6, 0],
  rw: [-70, -10, 0],
  lf: [10, -18],
  rf: [8, -20],
  lc: [14, 2],
  rc: [15, 2]
}, "out"), keyframe(3.6, {
  hd: [-8, 8, -10],
  lc: [12, 0],
  rc: [13, 0],
  hip: [6.2, -2.2, 1]
}), keyframe(4.4, {
  hip: [1, -3, 1],
  pel: [-2, 0, -1],
  sp: [3, 0, 2],
  hd: [2, 0, 0],
  L: [40, 14, -58, 100],
  R: [46, 14, -58, 96],
  lw: weightLeft.lw,
  rw: weightLeft.rw,
  lf: weightLeft.lf,
  rf: weightLeft.rf,
  lc: [2, 6],
  rc: [4, 8]
}), keyframe(5, {
  hip: [-4.6, -1.8, 1],
  pel: [-3, 6, 8],
  sp: [-3, -6, -10],
  hd: [-10, -4, 5]
}), keyframe(5.4, {
  hd: [3, -6, 3]
}), keyframe(5.7, {
  hd: [-7, -5, 4]
}), keyframe(6.1, {
  L: [34, 30, -24, 78],
  R: [40, 32, -24, 74]
}), keyframe(6.7, {
  hd: [-3, 4, 3],
  hip: [-4, -2, 1],
  L: [8, 22, 0, 34],
  R: [10, 22, 0, 36],
  lc: [0, 0],
  rc: [0, 0]
})], {
  live: .9,
  face: [[0, "neutral"], [2.8, "smug"]],
  touch: [...bothHands(.42, 2.3, shirtTargets, .36), ...bothHands(4.5, 5.9, shirtTargets, .45)],
  steps: [...stanceSteps(10.5, 20, 1, -1), createScriptedStep("L", 1.5, 1.8, 15, 3, 26, 5), createScriptedStep("R", 4.2, 4.5, -8, 2, -22, 5)]
});
const stancePoseBelly = stancePoseTurn("stage:belly", 5.8, [keyframe(0, {
  ...relaxedPose,
  hip: [3.3, -2, 1.4],
  pel: [-3, -5, -6.4],
  sp: [3, 5, 7.8],
  hd: [-2, 0, -2],
  L: [2, 22, 4, 28],
  R: [4, 22, 4, 30]
}), keyframe(1.3, {
  hip: [4.2, -2.4, 1.4],
  hd: [-3, 16, -4]
}), keyframe(1.9, {
  hip: [0, -2.6, 1.6],
  sp: [4, 0, 0],
  ...pairedArms([20, 30, -20, 60])
}), keyframe(2.5, {
  hip: [0, -2.2, 2.6],
  pel: [-7, 0, 0],
  sp: [-2, 0, 0],
  hd: [-4, 4, 0],
  ...pairedArms([26, 24, -40, 80])
}), keyframe(3.5, {
  hip: [0, -1.6, 3],
  sp: [-7, 0, 0],
  hd: [-13, -4, 0],
  lc: [6, 0],
  rc: [6, 0]
}), keyframe(4.2, {
  sp: [2, 0, 0],
  hd: [2, 0, 0],
  hip: [-1, -2.6, 1.6],
  lc: [-2, 0],
  rc: [-2, 0]
}), keyframe(5, {
  hip: [-3.4, -2, 1.4],
  pel: [-3, 4, 6.4],
  sp: [3, -5, -6.2],
  hd: [-3, -10, 3],
  L: [2, 24, 4, 28],
  R: [4, 24, 4, 30],
  lc: [0, 0],
  rc: [0, 0]
}), keyframe(5.8, {
  hd: [-2, -4, 2]
})], {
  live: 1,
  face: "grin",
  touch: bothHands(2.5, 4.1, claspTargets, .45),
  steps: stanceSteps(11, 20)
});
const stancePosePockets = stancePoseTurn("stage:pockets", 6.4, [keyframe(0, {
  ...weightLeft,
  hip: [5.8, -2, .6],
  pel: [-1, -8, -11.2],
  sp: [2, 8, 14],
  hd: [-5, 0, -5],
  L: [-10, 16, 6, 40],
  R: [-10, 18, 6, 40],
  lc: [4, 0],
  rc: [4, 0]
}), keyframe(.9, {
  hd: [-4, 22, -4],
  hip: [6.4, -2.2, .6]
}), keyframe(1.5, {
  hd: [-7, 6, -10],
  sp: [-4, 6, 13],
  lc: [15, 3],
  rc: [15, 3],
  L: [-8, 26, 10, 50],
  R: [-8, 28, 10, 50]
}), keyframe(2.1, {
  hd: [-2, 2, -4],
  sp: [4, 6, 10],
  lc: [2, 0],
  rc: [2, 0],
  L: [-10, 16, 6, 40],
  R: [-10, 18, 6, 40]
}), keyframe(2.6, {
  hip: [-5, -3, -1],
  pel: [0, 14, 9.6],
  sp: [8, -12, -12],
  hd: [14, 16, 4]
}), keyframe(2.92, {
  hip: [-5.6, -2.4, 0],
  pel: [-7, -14, 9.6],
  sp: [13, 10, -12],
  hd: [8, 0, 5]
}, "hit"), keyframe(3.4, {
  hd: [-3, 14, 3],
  pel: [-2, -4, 10],
  sp: [2, 2, -12.6],
  hip: [-5.8, -2, .6]
}), keyframe(4.1, {
  hd: [-7, 34, 0],
  sp: [-2, 10, -11]
}), keyframe(4.7, {
  hip: [-1, -3, 0],
  pel: [2, 0, 1],
  sp: [6, 0, -1],
  hd: [2, 14, 0]
}), keyframe(5.3, {
  hip: [4.6, -2, 1.4],
  pel: [-3, -14, -9.6],
  sp: [-4, -4, 12],
  hd: [-8, 18, -8],
  lc: [7, -2],
  rc: [7, -2]
}), keyframe(6.4, {
  hip: [5.4, -2.2, .8],
  hd: [-5, 10, -6],
  sp: [0, 2, 13],
  lc: [4, 0],
  rc: [4, 0]
})], {
  live: .9,
  face: [[0, "smug"], [2.4, "neutral"], [3.6, "smug"]],
  touch: bothHands(...wholePose, lowHipTargets),
  steps: [...stanceSteps(8, 16, 3, -3), createScriptedStep("L", 2.62, 2.94, 9, 21, 10, 5, 8), createScriptedStep("L", 3.3, 3.7, 9, 0, 22, 5), createScriptedStep("R", 4.5, 4.8, -9, 5, -24, 4)]
});
const stancePoseShades = stancePoseTurn("stage:shades", 5.4, [keyframe(0, {
  ...weightLeft,
  hip: [-5.9, -2, .5],
  pel: [1, 8, 12.8],
  sp: [1, -10, -15.5],
  hd: [-3, 4, 5],
  L: [-22, 42, 8, 92],
  R: [2, 14, 4, 22]
}), keyframe(1.6, {
  hd: [-4, -4, 6],
  hip: [-5.2, -2.2, .5]
}), keyframe(2.4, {
  hd: [7, -4, 2],
  sp: [4, -8, -14],
  R: [66, 34, 10, 110],
  rw: [30, 0, 0],
  rf: [30, -10]
}), keyframe(2.9, {
  hd: [2, 0, 3]
}), keyframe(3.35, {
  hd: [-11, 6, 6],
  R: [50, 48, 34, 44],
  rw: [10, -30, 0],
  rf: [6, -24],
  sp: [-3, -7, -17.1],
  hip: [-6.4, -1.6, .8]
}, "out"), keyframe(4.3, {
  R: [2, 16, 4, 24],
  rw: [24, 8, 0],
  rf: [30, 6],
  hd: [-4, 16, 6],
  sp: [0, -10, -15]
}), keyframe(5.4, {
  hd: [-3, 20, 4],
  hip: [-5, -2, .5]
})], {
  live: .8,
  face: "smug",
  touch: [touchWindow(0, ...wholePose, highHipTargets[0]), touchWindow(1, 2.4, 2.96, glassesTarget, .36)],
  steps: stanceSteps(8.5, 14, -3, 3)
});
const stancePoseAtEase = stancePoseTurn("stage:ease", 7, [keyframe(0, {
  ...relaxedPose,
  hip: [0, -1.4, 0],
  pel: [0, 0, 0],
  sp: [-1, 0, 0],
  hd: [1, 0, 0],
  ...pairedArms([-4, 30, 6, 34], [24, 8, 0], [30, 6])
}), keyframe(.62, {
  ...pairedArms([-20, 22, -30, 60], [24, 8, 0], [30, 6], [0, -8]),
  sp: [-4, 0, 0]
}), keyframe(.86, {
  hd: [0, 24, -1],
  sp: [-3, 6, 0]
}), keyframe(1.2, {
  hip: [5, -3, .6],
  pel: [1, 16, -4],
  sp: [-1, 4, 5],
  hd: [1, 14, 0]
}), keyframe(1.7, {
  hip: [11, -2, .6],
  pel: [0, 22, 3],
  sp: [-3, 2, -4],
  hd: [0, 4, 0]
}), keyframe(2.1, {
  hip: [12, -1.4, 0],
  pel: [0, 12, 0],
  sp: [-6, 6, 0],
  hd: [-2, 20, 0]
}), keyframe(3.1, {
  hd: [-1, 30, -2]
}), keyframe(3.7, {
  hd: [2, -14, 1],
  sp: [-3, -8, 0],
  hip: [9, -2, 0]
}), keyframe(4.2, {
  hip: [3, -3, .6],
  pel: [1, -18, 4],
  sp: [-1, -4, -5],
  hd: [1, -16, 0]
}), keyframe(4.7, {
  hip: [-4, -2, .6],
  pel: [0, -20, -3],
  sp: [-3, -2, 4],
  hd: [0, -6, 0]
}), keyframe(5.2, {
  hip: [-6, -1.4, 0],
  pel: [0, -6, 0],
  sp: [-6, 0, 0],
  hd: [-3, 4, 0]
}), keyframe(5.7, {
  hd: [7, 0, 0]
}), keyframe(6.1, {
  hd: [-4, 0, 0]
}), keyframe(6.5, {
  ...pairedArms([-14, 32, -6, 44], [24, 8, 0], [24, 0], [0, -4])
}), keyframe(7, {
  hd: [0, -10, 0],
  sp: [-1, -3, 0],
  ...pairedArms([4, 24, 0, 28], [24, 8, 0], [22, 0])
})], {
  live: .8,
  face: "neutral",
  touch: bothHands(.62, 6.1, foldedHandTargets, .4),
  steps: [...stanceSteps(8, 12, 0, 0), createScriptedStep("L", .9, 1.25, 23, 1, 26, 6), createScriptedStep("R", 1.4, 1.8, 4, 0, -8, 6), createScriptedStep("R", 3.85, 4.2, -14, 1, -26, 6), createScriptedStep("L", 4.4, 4.8, 3, 0, 10, 6)]
});
const stancePoseBehindHead = stancePoseTurn("stage:nape", 5.8, [keyframe(0, {
  ...weightLeft,
  hip: [4.9, -2.4, 1.4],
  pel: [-3, -8, -11.2],
  sp: [7, 9, 14],
  hd: [-3, -4, -7],
  L: [6, 10, 4, 24],
  R: [-4, 13, 6, 18],
  lc: [-3, 3],
  rc: [-4, 4]
}), keyframe(1.6, {
  hip: [5.8, -2.6, 1.4],
  hd: [-3, 5, -8]
}), keyframe(2.3, {
  hip: [0, -3, .6],
  pel: [0, 0, 0],
  sp: [4, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([40, 88, 66, 120], [24, 8, 0], [30, 6], [6, 0])
}), keyframe(2.9, {
  hip: [-4.6, -1.8, 1.8],
  pel: [-5, 5, 9.6],
  sp: [-7, -5, -14],
  hd: [-3, 2, 4],
  ...pairedArms([30, 116, 84, 130])
}), keyframe(3.9, {
  hip: [-5.2, -1.6, 2.2],
  sp: [-11, -5, -17],
  hd: [-8, -10, 6]
}), keyframe(4.3, {
  sp: [-6, -4, -12]
}), keyframe(4.8, {
  hip: [0, -3, 1],
  pel: [0, 0, 0],
  sp: [4, 0, 0],
  hd: [0, 0, 0],
  ...pairedArms([30, 78, 50, 80], [0, 0, 0], [12, -8])
}), keyframe(5.5, {
  L: [6, 14, 4, 26],
  R: [-4, 17, 6, 22],
  lc: [-3, 3],
  rc: [-4, 4]
}), keyframe(5.8, {
  hip: [3.3, -2.6, 1.2],
  pel: [-2, -6, -8],
  sp: [7, 6, 9.3],
  hd: [-2, -4, -4]
})], {
  live: 1,
  face: [[0, "smug"], [2.8, "grin"], [4.9, "smug"]],
  touch: bothHands(2.9, 4.3, templeTargets, .5),
  steps: stanceSteps(9, 18, 2, -2)
});
const stancePoseBeat = (() => {
  const options2 = {
    hip: [4.8, -3, .6],
    pel: [3, -9, -9.6],
    sp: [6, 14, 14],
    hd: [-2, -4, -6],
    L: [34, 26, -10, 80],
    R: [6, 24, 4, 46],
    lc: [10, 5],
    rc: [-3, -4]
  };
  const value = mirroredKeys(options2);
  const options3 = {
    hip: [1.6, -5.8, .6],
    hd: [6, 0, -3],
    sp: [9, 4, 5]
  };
  const value2 = .52;
  return stancePoseTurn("stage:beat", value2 * 8, [keyframe(0, {
    ...weightLeft,
    ...options2
  }), keyframe(value2 * .5, options3), keyframe(value2, value), keyframe(value2 * 1.5, mirroredKeys(options3)), keyframe(value2 * 2, options2), keyframe(value2 * 2.5, options3), keyframe(value2 * 3, {
    ...value,
    R: [54, 40, 0, 96],
    rf: [56, 20]
  }), keyframe(value2 * 3.5, {
    ...mirroredKeys(options3),
    rf: [16, -10]
  }), keyframe(value2 * 4, {
    ...options2,
    hip: [6, -5, 0],
    sp: [2, 22, 12],
    hd: [-6, 12, -8]
  }), keyframe(value2 * 4.5, {
    hip: [6.4, -8, 0],
    hd: [2, 14, -4]
  }), keyframe(value2 * 5, {
    hip: [6, -4, 0],
    sp: [2, 10, 16],
    hd: [-7, 14, -8]
  }), keyframe(value2 * 5.5, options3), keyframe(value2 * 6, {
    ...value,
    L: [20, 62, 10, 40],
    lw: [-40, 0, 0],
    lf: [8, -14]
  }), keyframe(value2 * 6.5, {
    ...mirroredKeys(options3)
  }), keyframe(value2 * 7, options2), keyframe(value2 * 8, {
    ...weightLeft,
    hd: [-4, 8, -3]
  })], {
    live: .5,
    face: "grin",
    steps: [...stanceSteps(10, 18), createScriptedStep("L", value2 * 3.5, value2 * 4, 14, 3, 24, 4), createScriptedStep("L", value2 * 5.5, value2 * 6, 10, 2, 18, 4)]
  });
})();
const stancePoseHero = stancePoseTurn("stage:hero", 6.2, [keyframe(0, {
  ...relaxedPose,
  hip: [-3.6, -1.4, 1],
  pel: [-4, 7, 7],
  sp: [-6, -8, -9],
  hd: [-4, 3, 3],
  ...pairedArms([-20, 44, 8, 92], [24, 8, 0], [76, 26], [2, -6])
}), keyframe(1.2, {
  hd: [-7, -6, 3],
  sp: [-11, -8, -9],
  lc: [8, -9],
  rc: [8, -9]
}), keyframe(1.9, {
  hd: [-4, -14, 2],
  sp: [-4, -8, -8],
  lc: [1, -5],
  rc: [1, -5]
}), keyframe(2.4, {
  hip: [0, -3.4, 1],
  pel: [2, -4, 0],
  sp: [2, 0, 0],
  hd: [2, -6, 0],
  R: [34, 44, -10, 96],
  rf: [20, -4],
  rw: [24, 0, 0]
}), keyframe(2.9, {
  hip: [5.4, -3, 4],
  pel: [2, -24, -6],
  sp: [-2, -14, 9],
  hd: [-5, -14, -3],
  look: .2,
  R: [76, 66, 0, 122],
  rw: [40, 10, 0],
  rf: [6, 6],
  rc: [10, 4]
}, "out"), keyframe(3.8, {
  hd: [-7, 12, -2],
  sp: [-3, -2, 9],
  hip: [6, -3, 4.4]
}), keyframe(4.2, {
  hd: [-6, 4, -2]
}), keyframe(4.7, {
  hip: [2, -2.6, 2],
  pel: [-2, 0, -2],
  sp: [-2, 4, 3],
  hd: [-3, 10, 0],
  look: 1,
  R: [-10, 50, 8, 90],
  rf: [60, 20],
  rw: [24, 8, 0],
  rc: [2, -6]
}), keyframe(5.2, {
  hip: [4.6, -1.4, 1],
  pel: [-4, -7, -8],
  sp: [-9, 8, 10],
  hd: [-9, 0, -4],
  R: [-20, 44, 8, 92],
  rf: [76, 26]
}), keyframe(6.2, {
  hd: [-5, 10, -3],
  sp: [-6, 9, 10]
})], {
  live: .8,
  face: "smug",
  touch: [touchWindow(0, ...wholePose, beltTargets[0]), touchWindow(1, -1, 2, beltTargets[1], .36), touchWindow(1, 2.9, 4.1, browTarget, .4), touchWindow(1, 5, 99, beltTargets[1], .4)],
  steps: [...stanceSteps(11, 24, 0, 0), createScriptedStep("L", 2.4, 2.76, 12, 16, 22, 6), createScriptedStep("L", 4.3, 4.64, 12, 1, 24, 6)]
});
const stancePoseHeart = stancePoseTurn("stage:heart", 5.2, [keyframe(0, {
  ...relaxedPose,
  hip: [3.4, -1.6, .8],
  pel: [-3, -7, -7],
  sp: [-5, 8, 9],
  hd: [-4, 0, -3],
  L: [-20, 44, 8, 92],
  lf: [76, 26],
  R: [0, 18, 8, 28]
}), keyframe(.6, {
  hd: [-3, 14, -3],
  hip: [2.4, -2.4, .4]
}), keyframe(1, {
  R: [66, 54, -4, 90],
  rf: [76, 26],
  hd: [-5, 2, -2],
  rc: [9, -6],
  sp: [-9, 2, 9]
}, "out"), keyframe(1.26, {
  sp: [3, 11, 8],
  R: [46, 30, -50, 112],
  rc: [0, 6],
  hip: [2, -3.4, 1]
}, "hit"), keyframe(1.56, {
  sp: [-8, 5, 9],
  R: [60, 48, -20, 90],
  rc: [6, -3]
}), keyframe(1.8, {
  sp: [3, 11, 8],
  R: [46, 30, -50, 112],
  rc: [0, 6],
  hd: [2, 0, -2]
}, "hit"), keyframe(2.3, {
  sp: [-7, 8, 9],
  hd: [-11, 0, -5],
  hip: [4.8, -1.2, 1]
}), keyframe(2.8, {
  hd: [-11, 6, -6]
}), keyframe(3.3, {
  R: [80, 40, 10, 34],
  rw: [40, -10, 0],
  rf: [70, 26],
  rc: [8, 6],
  sp: [0, 14, 6],
  hip: [2, -3, 2.4],
  pel: [2, -2, -3],
  hd: [-5, 0, -2]
}, "out"), keyframe(3.9, {
  R: [84, 34, 10, 24],
  hd: [-9, 0, -5]
}), keyframe(4.5, {
  R: [4, 24, 8, 34],
  rw: [24, 8, 0],
  rf: [30, 6],
  rc: [0, 0],
  sp: [-3, 6, 9],
  pel: [-3, -7, -7],
  hip: [4, -1.8, .8],
  hd: [-4, -10, -2]
}), keyframe(5.2, {
  hd: [-5, -6, -2],
  R: [0, 20, 8, 28]
})], {
  live: .7,
  face: [[0, "smug"], [1, "focus"], [2.3, "smug"]],
  touch: [touchWindow(0, ...wholePose, beltTargets[0]), touchWindow(1, 1.24, 1.32, chestTarget, .16), touchWindow(1, 1.78, 2.8, chestTarget, .14)],
  steps: [...stanceSteps(10, 20, 2, -2), createScriptedStep("R", 3, 3.3, -9, 9, -16, 5), createScriptedStep("R", 4.2, 4.5, -10, -2, -24, 5)]
});
const stancePoseLean = stancePoseTurn("stage:lean", 4.8, [keyframe(0, {
  ...relaxedPose,
  hip: [2, -2.4, 0],
  sp: [4, 4, 2],
  hd: [-4, 0, 0],
  ...relaxedArms
}), keyframe(.5, {
  hip: [0, -6, -3],
  pel: [22, 0, 0],
  sp: [14, 0, 0],
  hd: [-16, 0, 0],
  ...pairedArms([34, 16, 0, 26])
}), keyframe(1, {
  hip: [0, -10, -8],
  pel: [38, 0, 2],
  sp: [22, 0, 2],
  hd: [-34, 0, 2],
  ...pairedArms([24, 12, 4, 18], [24, 8, 0], [16, 4], [8, 0])
}), keyframe(1.9, {
  hip: [2.6, -10.6, -8],
  pel: [38, -4, -4],
  sp: [20, -6, -3],
  hd: [-36, 14, 4]
}), keyframe(2.8, {
  hip: [-2.6, -10.6, -8],
  pel: [38, 4, 4],
  sp: [20, 6, 3],
  hd: [-36, -14, -4]
}), keyframe(3.3, {
  sp: [26, 0, 0],
  hd: [-26, 0, 0]
}), keyframe(3.6, {
  hip: [0, -9, -7],
  sp: [14, 0, 0],
  hd: [-34, 0, 0],
  lc: [12, 0],
  rc: [12, 0]
}), keyframe(4.2, {
  hip: [1, -3, 0],
  pel: [4, 0, -2],
  sp: [-3, 0, 3],
  hd: [-8, 0, 0],
  ...pairedArms([10, 26, 4, 36], [24, 8, 0], [20, 0], [2, 0])
}, "out"), keyframe(4.8, {
  hip: [3, -2.4, 0],
  hd: [-4, 6, -2],
  sp: [0, 4, 5]
})], {
  live: 1,
  base: relaxedPose,
  face: [[0, "focus"], [1, "smug"], [3.4, "grin"]],
  touch: bothHands(.9, 3.66, kneeTargets, .34),
  steps: stanceSteps(12, 22, 1, -1)
});
const stancePosePonder = stancePoseTurn("stage:ponder", 5.4, [keyframe(0, {
  ...weightLeft,
  hip: [4.4, -2, 0],
  hd: [-3, 6, -4],
  ...relaxedArms
}), keyframe(.7, {
  hip: [2, -2.6, .4],
  sp: [3, 2, 4],
  L: [40, 18, -44, 80],
  R: [46, 26, -20, 90]
}), keyframe(1.2, {
  hip: [-4.6, -2, .8],
  pel: [-1, 8, 9],
  sp: [2, -9, -11],
  hd: [3, 6, 8],
  L: [44, 8, -58, 92],
  R: [58, 14, -20, 128],
  rf: [30, -6],
  lf: [20, 0],
  lc: [2, 6],
  rc: [4, 4]
}, "out"), keyframe(2.2, {
  hd: [0, 14, 10],
  hip: [-5.2, -2.2, .8]
}), keyframe(3, {
  hd: [2, -12, 3],
  sp: [4, -5, -10]
}), keyframe(3.7, {
  hd: [-7, -4, 6],
  hip: [-4.6, -1.8, 1]
}), keyframe(4.1, {
  hd: [5, -2, 6]
}), keyframe(4.7, {
  R: [44, 30, 0, 70],
  L: [24, 22, -20, 50],
  rf: [16, -10],
  hd: [-6, 0, 4],
  sp: [0, -6, -8]
}, "out"), keyframe(5.4, {
  ...relaxedArms,
  hip: [-4, -2, 0],
  hd: [-4, 6, 3]
})], {
  live: .8,
  face: [[0, "neutral"], [1, "focus"], [3.6, "smug"]],
  touch: [touchWindow(0, 1.1, 4.2, {
    ...wristTarget,
    at: [[2, -14.5, 16.5]]
  }, .34), touchWindow(1, 1.14, 4.24, {
    ...beardTarget,
    at: [[-1, .2, 9.6]]
  }, .34)],
  steps: stanceSteps(8.5, 16, 3, -2)
});
const stancePoseShy = stancePoseTurn("stage:shy", 5.6, [keyframe(0, {
  ...weightLeft,
  hip: [5, -1.8, .8],
  pel: [-2, -14, -8],
  sp: [-1, 12, 11],
  hd: [2, 6, 6],
  L: [-2, 16, 6, 16],
  R: [-8, 34, 0, 38],
  rw: [30, 0, 0],
  rf: [30, 0],
  rc: [0, -2],
  lc: [0, -2]
}), keyframe(.55, {
  L: [-6, 13, 6, 10],
  R: [-34, 12, -34, 74],
  rw: [40, 0, 0],
  rf: [44, 10],
  rc: [0, -8],
  lc: [2, -6]
}), keyframe(.8, {
  pel: [-2, 16, -8],
  sp: [-1, -4, 12],
  hd: [5, 10, 8],
  hip: [5.6, -2.2, .6]
}), keyframe(1.5, {
  pel: [-2, -18, -8],
  sp: [-2, 16, 12],
  hd: [0, -8, 9]
}), keyframe(2.2, {
  pel: [-2, 14, -8],
  sp: [-3, -2, 12],
  hd: [-2, 4, 10],
  hip: [5.6, -1.8, .8]
}), keyframe(2.8, {
  hd: [-5, 6, 12],
  lc: [9, 0],
  rc: [6, -6],
  sp: [-5, 4, 13]
}), keyframe(3.3, {
  hd: [6, -14, 4],
  lc: [1, -6],
  rc: [0, -8],
  sp: [2, 2, 9]
}), keyframe(3.8, {
  hip: [1, -3, .4],
  pel: [0, 0, 0],
  sp: [1, 0, 0],
  hd: [2, -6, 0]
}), keyframe(4.4, {
  hip: [-5, -1.8, .8],
  pel: [-2, 16, 9],
  sp: [-1, -14, -12],
  hd: [0, -8, -6]
}), keyframe(5, {
  pel: [-2, -8, 9],
  sp: [-2, 4, -12],
  hd: [-3, 4, -8],
  R: [-28, 30, -14, 54]
}), keyframe(5.6, {
  hd: [-2, 0, -7],
  pel: [-2, 0, 9],
  sp: [-2, -2, -12],
  R: [2, 24, 0, 30],
  rw: weightLeft.rw,
  rf: [22, 0],
  rc: [0, 0],
  lc: [0, 0]
})], {
  live: .9,
  face: [[0, "neutral"], [2.4, "grin"]],
  touch: [touchWindow(1, .55, 4.7, {
    on: "armL",
    at: [[-3.6, -17, -3.6]],
    n: [-.5, 0, -.85],
    f: [.85, .3, -.3],
    e: [-.6, -.4, -.7]
  }, .4)],
  steps: [createScriptedStep("L", 0, .22, 6, 1, 10, 3), createScriptedStep("R", .12, .44, -10, 9, -8, 3), createScriptedStep("R", .5, .95, -15, 6, -44, 1.6, 26), createScriptedStep("R", 1.15, 1.6, -7, 12, 4, 1.6, 26), createScriptedStep("R", 1.8, 2.25, -14, 7, -40, 1.6, 26), createScriptedStep("R", 3.2, 3.55, -6.5, 1, -12, 3), createScriptedStep("L", 3.8, 4.15, 9, 9, 6, 3), createScriptedStep("L", 4.4, 4.9, 14, 6, 40, 1.6, 26)]
});
const stancePoseCircles = (() => {
  const apply = (first, second = 1) => {
    const value = Math.sin(first) * second;
    const value2 = Math.cos(first) * second;
    return {
      hip: [9.6 * value, -4 - 1.2 * value2, 6.4 * value2],
      pel: [-12 * value2, 4 * value, -11 * value],
      sp: [12 * value2, -5 * value, 13 * value],
      hd: [-5 - 4 * value2, 0, -3 * value]
    };
  };
  const apply2 = (x, y, length, w) => Array.from({
    length
  }, (first, second) => keyframe(x + second * w, apply(y * (second + 1) * (Math.PI / 4))));
  return stancePoseTurn("stage:circles", 5.6, [keyframe(0, {
    ...weightLeft,
    ...pairedArms([-22, 42, 8, 92], [-8, -42, 10], [36, -10]),
    hip: [3, -2, 0],
    hd: [-4, 4, -2]
  }), keyframe(.5, apply(0, .8)), ...apply2(.75, 1, 8, .24), keyframe(2.86, apply(0, .6)), ...apply2(3.06, -1, 7, .21), keyframe(4.7, {
    hip: [-4.6, -1.8, .6],
    pel: [1, 7, 8],
    sp: [-3, -8, -10],
    hd: [-7, 6, 5]
  }, "out"), keyframe(5.6, {
    hd: [-5, -4, 5],
    hip: [-5, -2, .4]
  })], {
    live: .6,
    face: [[0, "neutral"], [3, "grin"]],
    touch: bothHands(...wholePose, highHipTargets),
    steps: stanceSteps(12, 20, 0, 0)
  });
})();
// Lower the athlete into a crouch without the ball, start the two hand contacts 0.05 seconds apart and switch to a grin at 4.6 seconds as the athlete rises.
const stancePosePerch = stancePoseTurn("stage:perch", 6, [keyframe(0, {
  ...relaxedPose,
  hd: [-4, 0, 0]
}), keyframe(.35, {
  hip: [0, -8, -2],
  pel: [18, 0, 0],
  sp: [10, 0, 0],
  ...pairedArms([30, 24, -10, 50])
}), keyframe(.9, {
  hip: [0, -32.6, -7],
  pel: [17, 0, 0],
  sp: [37, 0, 0],
  hd: [-26, 0, 0],
  ...pairedArms([66, 12, -44, 58], [16, 12, 0], [36, 4], [0, 10])
}, "out"), keyframe(1.1, {
  hip: [0, -31.6, -7]
}), keyframe(2, {
  hip: [2, -32.2, -7],
  hd: [-26, 26, 2],
  sp: [36, 9, 5]
}), keyframe(3, {
  hip: [-2, -32.2, -7],
  hd: [-28, -26, -2],
  sp: [37, -9, -5]
}), keyframe(3.5, {
  hd: [-8, -6, 0],
  sp: [42, 0, 0]
}), keyframe(4.1, {
  hd: [-32, 0, 0],
  sp: [31, 0, 0],
  hip: [0, -31.6, -6.6]
}), keyframe(4.5, {
  hip: [0, -33.6, -6.8],
  sp: [37, 0, 0]
}), keyframe(5.1, {
  hip: [0, -4, 0],
  pel: [8, 0, 0],
  sp: [4, 0, 0],
  hd: [-8, 0, 0],
  ...pairedArms([16, 30, 0, 30], [24, 8, 0], [10, -6], [0, 0])
}), keyframe(5.35, {
  hip: [.6, 0, .6],
  pel: [-1, 0, 0],
  sp: [-5, 0, 0],
  hd: [-9, 0, 0],
  ...pairedArms([-6, 30, 10, 20], [10, 0, 0], [10, -10], [3, -4])
}), keyframe(6, {
  hip: [3, -2, 0],
  pel: [2, -5, -5],
  sp: [0, 5, 6],
  hd: [-4, 4, -2],
  ...relaxedArms
})], {
  base: relaxedPose,
  live: .9,
  face: [[0, "neutral"], [.9, "smug"], [4.6, "grin"]],
  steps: [createScriptedStep("L", .02, .24, 13, 1, 30, 4), createScriptedStep("R", .14, .36, -13, -1, -30, 4), createScriptedStep("L", 5.1, 5.34, 8.5, 2, 16, 3), createScriptedStep("R", 5.3, 5.54, -8.5, -3, -20, 3)],
  touch: bothHands(.9, 4.6, offeringTargets, .4)
});
const stancePoseSleeve = stancePoseTurn("stage:sleeve", 6, [keyframe(0, {
  ...weightLeft,
  hip: [2, -2.2, 0],
  pel: [1, 36, -5],
  sp: [-1, 14, 6],
  hd: [-4, -44, -6],
  look: .4,
  L: [-16, 16, 6, 40],
  R: [4, 12, 4, 18]
}), keyframe(.9, {
  hd: [-7, -50, -8],
  sp: [-4, 16, 8],
  hip: [3, -1.8, .4]
}), keyframe(1.4, {
  hd: [3, -10, 0],
  sp: [4, 2, 3],
  pel: [4, 24, -2],
  hip: [0, -3.4, .6]
}), keyframe(1.9, {
  pel: [3, -6, 4],
  sp: [2, -10, -4],
  hd: [0, 12, 0],
  hip: [-3.6, -3, 1],
  R: [16, 20, 0, 40]
}), keyframe(2.5, {
  pel: [0, -36, 6],
  sp: [-3, -16, -8],
  hd: [-6, 44, 6],
  hip: [-3.4, -1.8, .4],
  R: [66, 26, -40, 112],
  rw: [20, 0, 0],
  rf: [30, 10],
  rc: [6, 4]
}, "out"), keyframe(3, {
  R: [60, 40, -20, 104],
  hd: [-9, 48, 9],
  sp: [-6, -18, -9]
}), keyframe(3.7, {
  hd: [-7, 46, 7],
  R: [2, 14, 4, 22],
  rw: [24, 8, 0],
  rf: [30, 6],
  rc: [0, 0],
  sp: [-2, -15, -8]
}), keyframe(4.4, {
  hd: [2, 14, 0],
  sp: [4, -4, 0],
  pel: [4, -16, 1],
  hip: [0, -3.2, .6]
}), keyframe(5, {
  pel: [0, 10, -8],
  sp: [-3, 8, 11],
  hd: [-6, -8, -5],
  hip: [5, -1.8, .4]
}, "out"), keyframe(6, {
  hd: [-4, 4, -4],
  hip: [5.6, -2, .4]
})], {
  live: .8,
  face: [[0, "neutral"], [2.6, "smug"]],
  touch: [touchWindow(0, ...wholePose, lowHipTargets[0]), touchWindow(1, 2.4, 3, lapelTargets[1], .32)],
  steps: [createScriptedStep("L", 0, .24, 4, -4, 58, 4), createScriptedStep("R", .16, .44, -6, 5, 22, 4), createScriptedStep("R", 1.3, 1.62, -8, -2, -38, 5), createScriptedStep("L", 1.66, 2.02, 6, 6, -16, 5), createScriptedStep("L", 4.2, 4.54, 8, 2, 20, 5), createScriptedStep("R", 4.6, 4.9, -8.5, -2, -16, 4)]
});

export { stancePoseAtEase, stancePoseBeat, stancePoseBehindHead, stancePoseBelly, stancePoseCircles, stancePoseFolded, stancePoseHeart, stancePoseHero, stancePoseLean, stancePoseLoosen, stancePosePerch, stancePosePockets, stancePosePonder, stancePoseRubs, stancePoseShades, stancePoseShy, stancePoseSleeve, stancePoseTurn, wholePose }
