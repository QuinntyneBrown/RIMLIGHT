// Takeoff, finish and release pose recipes. See issues 068.

import { pumpFake } from '../../catalog/moves.js'
import { recordedClip, retimeTake } from '../recorded.js'
import { headPitch, hipY, leftLeg, lookWeight, motionClamp, motionSmoothstep, pelvisYaw, poseSize, sampleKeyframes, spinePitch, spineYaw } from '../../motion/decoder.js'
import { sampleShotRecording } from './recordings.js'
import { createScriptedStep } from '../steps.js'
import { loadingPoses, setPoses } from './poses.js'
import { compileBallPath, createChannelClip, heldBallKey, lerpChannels, offsetChannels } from '../poses.js'
import { shootingGrip } from './timing.js'
import { liftLowArm } from './hands.js'

const pumpDuration = pumpFake.dur;
const pumpPeak = .2;
const pumpRiseMarkers = {
  fake: {
    id: "fake",
    from: 1.64,
    to: 2.2
  },
  fake2: {
    id: "fake2",
    from: .76,
    to: 1.38
  },
  square: {
    id: "square",
    from: 9.53,
    to: 9.735
  },
  rhythm: {
    id: "rhythm",
    from: 12.8,
    to: 13
  }
};
const pumpFallMarkers = {
  fake: {
    id: "fake",
    from: 2.62,
    to: 3.02
  },
  fake2: {
    id: "fake2",
    from: 1.94,
    to: 2.42
  }
};
const blendPumpFake = (move, rise, drop, value, value2) => {
  const value3 = retimeTake(rise.id, [[rise.from - .06, 0], [rise.from, .04], [rise.to, pumpPeak], [rise.to + .06, pumpDuration]], rise.mirror);
  const value4 = retimeTake(drop.id, [[drop.from - .08, 0], [drop.from, pumpPeak], [drop.to, pumpDuration - .04], [drop.to + .04, pumpDuration]], drop.mirror);
  const float64Array = new Float64Array(poseSize);
  const float64Array2 = new Float64Array(poseSize);
  return {
    ...move,
    clip: recordedClip(move.clip.name, pumpDuration, value3, {
      base: {
        rf: [16, -16],
        lf: [14, -16]
      },
      shape: (first, second) => {
        const value5 = motionSmoothstep(pumpPeak - .03, pumpPeak + .09, second);
        sampleShotRecording(drop.id, value4.at(second), float64Array, drop.mirror);
        sampleKeyframes(move.clip, second, float64Array2);
        for (let index = 0; index < headPitch; index++) {
          first[index] += (float64Array[index] - first[index]) * value5;
        }
        for (let index2 = leftLeg; index2 < lookWeight; index2++) {
          first[index2] += (float64Array[index2] - first[index2]) * value5;
        }
        const value6 = first[hipY];
        const value7 = motionSmoothstep(.05, pumpPeak, second) * (1 - motionSmoothstep(pumpPeak + .02, pumpDuration, second));
        first[hipY] = motionClamp(value6, -6, -3) - value * motionSmoothstep(-.05, .05, second) + value2 * value7;
        first[spinePitch] += .35 * (float64Array2[spinePitch] - first[spinePitch]);
        first[spineYaw] += .35 * (float64Array2[spineYaw] - first[spineYaw]);
        first[pelvisYaw] = motionClamp(first[pelvisYaw], -14, 14) + .35 * float64Array2[pelvisYaw];
        for (let index3 = headPitch; index3 < leftLeg; index3++) {
          first[index3] = float64Array2[index3];
        }
        first[lookWeight] = float64Array2[lookWeight];
      }
    })
  };
};
const afterShot = context => /^(jumper|fade|hook|floater|sky|real|lay)/.test(context.after);
const fakeSteps = (style, offset = 0) => [createScriptedStep("L", 0, .08, style.wide + 1.5, -1, 7, 2, 12), createScriptedStep("R", .01, .1, -style.wide - 1.5, 3 + offset, 2, 2, 12)];
function pumpFakes(persona, style) {
  const loadingPose = loadingPoses[style.load === "shoulder" ? "chest" : style.load];
  const setPose = setPoses[style.set === "heave" ? "crown" : style.set];
  const {
    belly,
    chest
  } = loadingPoses;
  const value = persona.style.heavy > .45 ? belly : loadingPoses.hip;
  const track = compileBallPath([heldBallKey(0, "r2", {
    m: shootingGrip
  }), heldBallKey(.065, "r2", {
    m: shootingGrip
  }), heldBallKey(pumpDuration, "r2", {
    m: shootingGrip
  })]);
  const options2 = {
    clip: createChannelClip("pump", pumpDuration, {
      hip: [[0, [1, -9, -2]], [.05, [0, -12, -3], "out"], [.16, [0, -2.6, 1]], [.205, [0, -2, 1.5], "push"], [.305, [-3, -15, -3], "hit"], [pumpDuration, [-3, -13, -2]]],
      pel: [[0, [15, 4, 2]], [.05, [19, 6, 0]], [.15, [2, 10, 0]], [.21, [1, 10, 0], "push"], [.31, [25, -10, -5], "hit"], [pumpDuration, [22, -10, -4]]],
      sp: [[0, [9, -3, 0]], [.06, [12, -5, 0]], [.165, [-10, -2, 0]], [.215, [-11, -1, 0], "push"], [.32, [15, -9, -4], "hit"], [pumpDuration, [12, -9, -3]]],
      hd: [[0, [0, 0, 0]], [.07, [7, 0, 0]], [.17, [-15, 0, 0]], [.225, [-15, 0, 0], "push"], [.33, [5, 0, 0]], [pumpDuration, [0, 0, 0]]],
      R: [[0, loadingPose.R], [.055, offsetChannels(loadingPose.R, -7, 2, 0, -4)], [.16, lerpChannels(loadingPose.R, setPose.R, .68), "out"], [.205, lerpChannels(loadingPose.R, setPose.R, .72), "push"], [.335, value.R], [pumpDuration, offsetChannels(value.R, 4)]],
      L: [[0, loadingPose.L], [.03, liftLowArm(loadingPose.L)], [.065, offsetChannels(loadingPose.L, 4)], [.16, lerpChannels(loadingPose.L, setPose.L, .68), "out"], [.205, lerpChannels(loadingPose.L, setPose.L, .72), "push"], [.335, value.L], [pumpDuration, offsetChannels(value.L, 4)]],
      rw: [[0, loadingPose.rw], [.17, offsetChannels(setPose.rw, 0, -14)], [.22, offsetChannels(setPose.rw, 0, -14)], [.33, value.rw]],
      lw: [[0, loadingPose.lw], [.17, setPose.lw], [.22, setPose.lw], [.33, value.lw]],
      rf: [[0, [16, -16]]],
      lf: [[0, [14, -16]]],
      rc: [[0, [0, 0]], [.06, [-2, 1]], [.15, [16, 3], "out"], [.215, [16, 3], "push"], [.31, [-3, 4]]],
      lc: [[0, [0, 2]], [.06, [-2, 2]], [.15, [16, 3], "out"], [.215, [16, 3], "push"], [.31, [-3, 4]]]
    }),
    track: compileBallPath([heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.065, "r2", {
      m: shootingGrip
    }), heldBallKey(.29, "r2", {
      m: shootingGrip
    }), heldBallKey(.33, "r"), heldBallKey(pumpDuration, "r")]),
    planted: true,
    vary: {
      pose: .7,
      feet: .6
    },
    out: .34,
    steps: fakeSteps(style),
    face: [[0, "focus"], [.24, "smug"]],
    suits: () => 1.2
  };
  const options3 = {
    clip: createChannelClip("pump ball", pumpDuration, {
      hip: [[0, [0, -11, -1]], [.14, [1, -8.5, 0]], [.18, [1, -8.5, 0]], [.29, [3, -13, -1]], [pumpDuration, [3, -12, -1]]],
      pel: [[0, [16, 6, 0]], [.13, [9, 9, 0]], [.18, [9, 9, 0]], [.29, [20, 14, 5]], [pumpDuration, [18, 14, 4]]],
      sp: [[0, [10, 0, 0]], [.13, [1, -5, 0], "out"], [.18, [1, -5, 0], "push"], [.29, [13, 12, 4]], [pumpDuration, [11, 11, 3]]],
      hd: [[0, [0, 0, 0]], [.12, [-6, 0, 6], "out"], [.2, [-6, 0, 6]], [.31, [2, -6, 0]]],
      R: [[0, offsetChannels(loadingPose.R, -4)], [.032, offsetChannels(loadingPose.R, -10)], [.132, setPose.R, "out"], [.17, offsetChannels(setPose.R, 6, 0, 0, -8), "push"], [.285, belly.R], [pumpDuration, offsetChannels(belly.R, 4, -6)]],
      L: [[0, offsetChannels(loadingPose.L, -4)], [.032, offsetChannels(loadingPose.L, -8)], [.132, setPose.L, "out"], [.17, offsetChannels(setPose.L, 6), "push"], [.285, belly.L], [pumpDuration, offsetChannels(belly.L, -6, 6)]],
      rw: [[0, loadingPose.rw], [.15, offsetChannels(setPose.rw, 0, -24)], [.19, offsetChannels(setPose.rw, 0, -24)], [.3, belly.rw]],
      lw: [[0, loadingPose.lw], [.15, setPose.lw], [.19, setPose.lw], [.3, belly.lw]],
      rf: [[0, [16, -16]]],
      lf: [[0, [14, -16]]],
      rc: [[0, [0, 0]], [.13, [8, 4], "out"], [.18, [8, 4]], [.29, [0, 3]]],
      lc: [[0, [0, 2]], [.13, [8, 4], "out"], [.18, [8, 4]], [.29, [0, 4]]]
    }),
    track,
    planted: true,
    vary: {
      pose: .7,
      feet: .6
    },
    out: .32,
    steps: fakeSteps(style, 3),
    face: [[0, "focus"], [.2, "smug"]],
    suits: value3 => .7 + .8 * motionSmoothstep(1.3, .8, value3.oppDist)
  };
  const options4 = {
    clip: createChannelClip("pump toes", pumpDuration, {
      hip: [[0, [0, -8, -2]], [.055, [0, -14, -3], "out"], [.165, [0, 2.4, 4.5]], [.225, [0, 3, 5], "push"], [.33, [0, -14, -4], "hit"], [pumpDuration, [0, -12, -3]]],
      pel: [[0, [14, 6, 0]], [.05, [21, 8, 0]], [.16, [-3, 11, 0]], [.225, [-5, 11, 0], "push"], [.33, [24, 6, 0], "hit"], [pumpDuration, [21, 6, 0]]],
      sp: [[0, [9, -3, 0]], [.065, [12, -6, 0]], [.18, [-9, -4, 0]], [.23, [-11, -3, 0], "push"], [.34, [15, 0, 0], "hit"], [pumpDuration, [12, 0, 0]]],
      hd: [[0, [0, 0, 0]], [.07, [4, 0, 0]], [.18, [-9, 0, 0]], [.24, [-9, 0, 0]], [.35, [4, 0, 0]]],
      R: [[0, loadingPose.R], [.06, offsetChannels(loadingPose.R, -8)], [.175, setPose.R], [.225, offsetChannels(setPose.R, 9, 0, 0, -12), "push"], [.335, chest.R], [pumpDuration, offsetChannels(chest.R, -8)]],
      L: [[0, loadingPose.L], [.03, liftLowArm(loadingPose.L)], [.07, offsetChannels(loadingPose.L)], [.175, setPose.L], [.225, offsetChannels(setPose.L, 9, 0, 0, -10), "push"], [.335, chest.L], [pumpDuration, offsetChannels(chest.L, -8)]],
      rw: [[0, loadingPose.rw], [.185, offsetChannels(setPose.rw, 0, -10)], [.235, offsetChannels(setPose.rw, 0, -30)], [.345, chest.rw]],
      lw: [[0, loadingPose.lw], [.185, setPose.lw], [.235, setPose.lw], [.345, chest.lw]],
      rf: [[0, [16, -16]]],
      lf: [[0, [14, -16]]],
      rc: [[0, [0, 0]], [.17, [13, 5]], [.23, [14, 5], "push"], [.33, [-2, 3]]],
      lc: [[0, [0, 2]], [.17, [12, 5]], [.23, [13, 5], "push"], [.33, [-2, 4]]]
    }),
    track,
    planted: true,
    vary: {
      pose: .7,
      feet: .6
    },
    out: .35,
    steps: fakeSteps(style),
    face: [[0, "focus"], [.26, "grin"]],
    suits: value3 => (1.3 - .8 * persona.style.heavy) * (.6 + .8 * value3.oppNear)
  };
  const options5 = {
    clip: createChannelClip("pump eyes", pumpDuration, {
      hip: [[0, [2, -7, 0]], [.13, [4, -3.5, 1], "out"], [.24, [4, -3.5, 1], "push"], [.35, [2, -10, -1]]],
      pel: [[0, [9, -10, 4]], [.13, [1, -15, 7], "out"], [.24, [1, -15, 7], "push"], [.35, [15, -8, 2]]],
      sp: [[0, [5, 4, -3]], [.145, [-8, 13, -8], "out"], [.24, [-8, 14, -8], "push"], [.35, [10, 2, -2]]],
      hd: [[0, [0, 0, 0]], [.1, [-20, 0, -12], "out"], [.225, [-22, 0, -13], "push"], [.32, [8, 12, 10]], [pumpDuration, [3, 16, 12]]],
      R: [[0, value.R], [.13, offsetChannels(value.R, 13, 8, 0, 6), "out"], [.24, offsetChannels(value.R, 13, 8, 0, 6)], [.35, offsetChannels(value.R, -6)]],
      rw: [[0, value.rw], [.14, offsetChannels(value.rw, 6, -8)], [.35, value.rw]],
      L: [[0, [24, 20, -20, 72]], [.07, [22, 26, -14, 62]], [.17, [66, 38, -24, 88], "out"], [.24, [68, 38, -24, 88], "push"], [.36, [34, 34, -20, 78]]],
      lw: [[0, [20, -10, 0]], [.17, [-20, -30, 0]], [.25, [-20, -30, 0]], [.37, [30, 0, 0]]],
      rf: [[0, [16, -16]]],
      lf: [[0, [24, 0]], [.17, [8, -14]], [.36, [26, 0]]],
      rc: [[0, [0, 0]], [.13, [6, 0]], [.35, [0, 0]]],
      lc: [[0, [0, 2]], [.14, [9, 2]], [.35, [0, 4]]]
    }),
    track: compileBallPath([heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.07, "r2", {
      m: shootingGrip
    }), heldBallKey(.12, "r"), heldBallKey(pumpDuration, "r")]),
    planted: true,
    vary: {
      pose: .7,
      feet: .6
    },
    out: .36,
    steps: fakeSteps(style),
    face: [[0, "neutral"], [.12, "smug"]],
    suits: value3 => 1.1 * style.cheek * (1 - .5 * value3.tired) * (afterShot(value3) ? .03 : 1)
  };
  const options6 = {
    clip: createChannelClip("pump show", pumpDuration, {
      hip: [[0, [0, -10, -1]], [.05, [2, -12, -2], "out"], [.17, [-3, -4, 0]], [.22, [-3, -4, 0], "push"], [.33, [3, -14, -2]], [pumpDuration, [3, -12, -2]]],
      pel: [[0, [15, 2, 0]], [.05, [18, 8, 3]], [.16, [5, -10, -7], "out"], [.22, [5, -11, -7], "push"], [.33, [21, 14, 5]], [pumpDuration, [19, 13, 4]]],
      sp: [[0, [9, 0, 0]], [.06, [12, 6, 3]], [.17, [-3, -15, -9], "out"], [.225, [-3, -16, -9], "push"], [.33, [13, 12, 5]], [pumpDuration, [11, 11, 4]]],
      hd: [[0, [0, 0, 0]], [.16, [-8, 0, 10], "out"], [.23, [-8, 0, 10]], [.34, [3, 0, 0]]],
      R: [[0, loadingPose.R], [.06, [-10, 40, 10, 104]], [.16, [100, 60, 20, 42], "out"], [.205, [106, 62, 20, 38], "push"], [.34, [18, 22, -24, 112]], [pumpDuration, belly.R]],
      L: [[0, loadingPose.L], [.06, [30, 14, -32, 82]], [.17, [26, 58, -4, 58], "out"], [.22, [24, 60, -4, 56], "push"], [.34, belly.L], [pumpDuration, offsetChannels(belly.L, -4, 4)]],
      rw: [[0, loadingPose.rw], [.07, [60, -50, 0]], [.17, [66, -44, 0]], [.225, [66, -44, 0]], [.33, belly.rw]],
      lw: [[0, loadingPose.lw], [.17, [30, -20, 0]], [.32, belly.lw]],
      rf: [[0, [16, -16]], [.17, [8, -26]], [.33, [16, -16]]],
      lf: [[0, [14, -16]], [.17, [8, -20]], [.3, [14, -16]]],
      rc: [[0, [0, 0]], [.16, [12, 0], "out"], [.22, [12, 0]], [.32, [0, 4]]],
      lc: [[0, [0, 2]], [.16, [-3, -3]], [.32, [0, 5]]]
    }),
    track: compileBallPath([heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.06, "r2", {
      m: shootingGrip
    }), heldBallKey(.09, "r"), heldBallKey(.35, "r2", {
      m: shootingGrip
    }), heldBallKey(pumpDuration, "r2", {
      m: shootingGrip
    })]),
    planted: true,
    vary: {
      pose: .7,
      feet: .6
    },
    out: .35,
    steps: fakeSteps(style, -2),
    face: [[0, "focus"], [.12, "grin"]],
    suits: value3 => (.9 * persona.style.flair * motionSmoothstep(.7, 1.3, value3.oppDist) + .3) * (afterShot(value3) ? .2 : 1)
  };
  const value2 = motionClamp(2.5 + style.low * .22, 3.5, 6);
  return [blendPumpFake(options2, pumpRiseMarkers.fake2, pumpFallMarkers.fake, value2, 2.5), blendPumpFake(options3, pumpRiseMarkers.fake, pumpFallMarkers.fake2, value2, 1.5), blendPumpFake(options4, pumpRiseMarkers.rhythm, pumpFallMarkers.fake2, value2 + 1, 5), blendPumpFake(options5, pumpRiseMarkers.fake2, pumpFallMarkers.fake2, value2 - 1, 1.5), blendPumpFake(options6, pumpRiseMarkers.square, pumpFallMarkers.fake, value2, 3)];
}

export { pumpFakes }
