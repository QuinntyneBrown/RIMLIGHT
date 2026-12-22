// Takeoff, finish and release pose recipes. See issues 068.

import { buildLayupExits, defenderAhead, defenderBehind, layupClocks, layupFoot, layupHopSteps, layupLeftArm, layupLiftCurve, layupRightArm, layupSteps, layupSupportFingers } from './compose.js'
import { ballKey, heldBallKey } from '../poses.js'
import { shootingGrip } from '../shots/timing.js'
import { motionSmoothstep } from '../../motion/decoder.js'
import { createScriptedStep } from '../steps.js'

// Build seven finger-roll motions in variant order with individual gathering steps and grip changes tied to a common layup release time.
function buildFingerRollMotions(persona, kneeLiftScale) {
  const fingerRollTiming = layupClocks.finger;
  const releaseAt = fingerRollTiming.release;
  const {
    heavy: heaviness,
    flair
  } = persona.style;
  return [buildLayupExits(persona, fingerRollTiming, kneeLiftScale, {
    name: "finger",
    legs: "knee",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.29, "r"), heldBallKey(.9, "r")],
    steps: layupSteps("R"),
    face: "focus",
    suits: () => 1.2,
    reach: [{
      k: 0,
      from: .2,
      to: .46,
      at: "chest",
      w: .5
    }],
    score: {
      hip: [[0, [0, -9, 1]], [.074, [1, -11, 0], "out"], [fingerRollTiming.liftoff, [0, -5.5, 1.5], layupLiftCurve], [.3, [0, 0, 3]], [.6, [0, 0, 2]]],
      pel: [[0, [16, 6, 2]], [.08, [12, 0, 3]], [.17, [2, 4, 4]], [.32, [-3, 12, 5]], [.5, [-4, 25, 6]]],
      sp: [[0, [11, -6, 0]], [.09, [8, -15, 0]], [.19, [0, -15, 0]], [.34, [-6, -4, 4]], [.525, [-3, 21, 10]]],
      hd: [[0, [0, 0, 0]], [.3, [-8, 0, 0]], [.52, [-13, 0, 0]]],
      R: [[0, layupRightArm], [.08, [24, 22, -10, 108]], [.18, [66, 18, -8, 108]], [.32, [112, 12, 2, 70]], [releaseAt, [152, 8, 6, 18], "whip"], [.595, [165, 6, 6, 7], "out"]],
      rw: [[0, [34, -14, 0]], [.1, [20, -20, 0]], [.3, [-60, -34, 0]], [releaseAt, [-72, -30, 0], "whip"], [.6, [-72, 46, 0], "out"]],
      L: [[0, layupLeftArm], [.1, [46, 18, -38, 98]], [.22, [74, 34, -28, 84]], [.34, [66, 50, -18, 66]], [.5, [34, 62, -4, 44]]],
      lw: layupSupportFingers,
      rc: [[0, [2, 2]], [.3, [7, 4]], [releaseAt, [16, 6]]],
      lc: [[0, [2, 4]], [.3, [4, 3]], [releaseAt, [-4, 0]]]
    }
  }), buildLayupExits(persona, fingerRollTiming, kneeLiftScale, {
    name: "finger hop",
    legs: "tuck",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.4, "r"), heldBallKey(.9, "r")],
    steps: layupHopSteps(10),
    face: "grit",
    suits: value => .3 + (.5 + heaviness) * (.4 + 1.2 * defenderAhead(value)),
    score: {
      hip: [[0, [0, -8, -6]], [.035, [0, -4, -4]], [.09, [0, -13, -3], "out"], [fingerRollTiming.liftoff, [0, -6.5, -.5], layupLiftCurve], [.31, [0, 0, 2]], [.6, [0, 0, 2]]],
      pel: [[0, [10, -4, 0]], [.1, [21, -8, 2]], [.18, [4, -4, 3]], [.34, [0, 6, 4]], [releaseAt, [-4, 22, 6]]],
      sp: [[0, [8, -4, 0]], [.11, [16, -11, 0]], [.2, [2, -14, 0]], [.36, [-7, -10, 2]], [.525, [-4, 17, 9]]],
      hd: [[0, [0, 0, 0]], [.3, [-4, 0, 0]], [.54, [-12, 0, 0]]],
      R: [[0, layupRightArm], [.075, [20, 17, -14, 98]], [.2, [70, 24, -10, 114]], [.34, [114, 26, -8, 100], "out"], [.41, [118, 24, -6, 92]], [releaseAt, [153, 16, 2, 20], "whip"], [.59, [164, 12, 4, 8], "out"]],
      rw: [[0, [34, -14, 0]], [.12, [50, -34, 0]], [.36, [56, -30, 0]], [releaseAt, [-36, -34, 0], "whip"], [.6, [-44, 46, 0], "out"]],
      L: [[0, layupLeftArm], [.09, [34, 8, -34, 90]], [.2, [78, 4, -36, 98]], [.34, [112, -4, -34, 86]], [.44, [92, 44, -18, 62]], [.57, [56, 78, 0, 42]]],
      lw: [[0, [20, -10, 0]], [.34, [0, -20, 0]], [.57, [30, -20, 0]]],
      rc: [[0, [0, 0]], [.33, [10, 3]], [releaseAt, [16, 6]]],
      lc: [[0, [0, 2]], [.33, [10, 3]], [.56, [-2, -2]]]
    }
  }), buildLayupExits(persona, fingerRollTiming, kneeLiftScale, {
    name: "finger rip",
    legs: "split",
    up: "R",
    exits: ["run"],
    steps: layupSteps("R", 4, 20),
    face: "grit",
    suits: value => .3 + .7 * flair + .5 * defenderAhead(value) + .4 * value.fire,
    ball: [ballKey(0, "RL", [10, 53, 20], {
      n: [-.8, .1, .4],
      m: [.8, .1, -.4]
    }), ballKey(.06, "RL", [6, 43, 28]), ballKey(.11, "RL", [-15, 45, 26], {
      n: [-.8, 0, -.5],
      m: [.8, 0, .5]
    }), heldBallKey(.165, "r"), heldBallKey(.9, "r")],
    score: {
      hip: [[0, [3, -10, 0]], [.08, [0, -13, 0], "out"], [fingerRollTiming.liftoff, [-1, -6.5, 1.5], layupLiftCurve], [.31, [1, 0, 3]], [.6, [1, 0, 2]]],
      pel: [[0, [18, 16, 6]], [.08, [20, 6, 3]], [.17, [4, -8, 2]], [.32, [-3, 2, 9]], [.5, [-3, 26, 10]]],
      sp: [[0, [12, 14, 4]], [.07, [19, 4, 2]], [.14, [12, -16, 0]], [.22, [0, -22, 4]], [.36, [-6, -10, 11]], [.525, [-3, 19, 13]]],
      hd: [[0, [0, 0, 0]], [.36, [-8, 0, -4]], [.52, [-12, 0, 0]]],
      R: [[0, [30, 6, -40, 96]], [.11, [18, 34, -4, 66]], [.19, [24, 62, 8, 48]], [.29, [68, 66, 12, 30]], [.4, [114, 46, 10, 20]], [releaseAt, [150, 16, 8, 14], "whip"], [.59, [163, 10, 8, 6], "out"]],
      rw: [[0, [30, -10, 0]], [.18, [0, -30, 0]], [.3, [-62, -34, 0]], [releaseAt, [-74, -28, 0], "whip"], [.6, [-74, 48, 0], "out"]],
      L: [[0, [40, 20, -36, 96]], [.12, [34, -4, -40, 74]], [.22, [34, 30, -24, 78]], [.34, [0, 62, 0, 60]], [.5, [-22, 78, 14, 44]]],
      lw: [[0, [20, -10, 0]], [.5, [10, -24, 0]]],
      rc: [[0, [0, 2]], [.3, [6, 2]], [releaseAt, [16, 6]]],
      lc: [[0, [0, 4]], [.3, [2, -2]], [releaseAt, [0, -6]]]
    }
  }), buildLayupExits(persona, fingerRollTiming, kneeLiftScale * .9, {
    name: "finger push",
    legs: "knee",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.44, "r"), heldBallKey(.9, "r")],
    steps: layupSteps("R", 4, 17),
    face: "focus",
    suits: value => .4 + .6 * heaviness + 1.2 * defenderBehind(value),
    score: {
      rf: [[0, [16, -14]], [.4, [12, -20]], [releaseAt, [8, -18]], [.6, [26, 0]]],
      hip: [[0, [0, -9, 1]], [.074, [1, -12, 0], "out"], [fingerRollTiming.liftoff, [0, -6, 1.5], layupLiftCurve], [.3, [0, 0, 1]], [.6, [0, 0, 1]]],
      pel: [[0, [17, 4, 0]], [.08, [15, 4, 2]], [.17, [4, 8, 2]], [.34, [3, 12, 0]], [releaseAt, [2, 20, -2]]],
      sp: [[0, [12, -4, 0]], [.09, [11, -8, 0]], [.2, [1, -8, 0]], [.36, [-5, -8, -3]], [.525, [0, 12, 2]]],
      hd: [[0, [0, 0, 0]], [.32, [-6, 0, 0]], [.52, [-11, 0, -4]]],
      R: [[0, layupRightArm], [.1, [28, 16, -10, 118]], [.2, [66, 10, -10, 122]], [.33, [100, 8, -14, 112], "out"], [.42, [110, 6, -12, 102]], [releaseAt, [152, 14, -4, 18], "whip"], [.585, [164, 10, -4, 7], "out"]],
      rw: [[0, [34, -14, 0]], [.12, [66, -34, 0]], [.34, [90, -30, 0]], [.44, [90, -56, 0]], [releaseAt, [86, -32, 0], "whip"], [.59, [84, 58, 0], "out"]],
      L: [[0, layupLeftArm], [.2, [70, 6, -38, 100]], [.34, [94, 2, -34, 92]], [.46, [82, 26, -34, 94]], [.6, [54, 44, -24, 88]]],
      lw: [[0, [20, -10, 0]], [.36, [0, -18, 0]], [.6, [40, 4, 0]]],
      rc: [[0, [0, 0]], [.33, [8, 4]], [releaseAt, [15, 6]]],
      lc: [[0, [0, 3]], [.36, [6, 5]]]
    }
  }), buildLayupExits(persona, fingerRollTiming, kneeLiftScale, {
    name: "finger goofy",
    legs: "cycle",
    up: "L",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.24, "r"), heldBallKey(.9, "r")],
    steps: layupSteps("L", 3, 17),
    face: "focus",
    suits: value => .3 + 1.6 * layupFoot(value) * (1 - .4 * heaviness),
    score: {
      hip: [[0, [-2, -9, 1]], [.074, [-3, -11, 0], "out"], [fingerRollTiming.liftoff, [-1, -5.5, 1.5], layupLiftCurve], [.31, [-1, 0, 3]], [.6, [0, 0, 2]]],
      pel: [[0, [16, 6, -4]], [.08, [13, 14, -6]], [.17, [3, 18, -7]], [.32, [-4, 12, -9]], [releaseAt, [-5, 0, -8]]],
      sp: [[0, [11, -4, 0]], [.09, [9, -14, 3]], [.19, [1, -20, 6]], [.34, [-6, -8, 10]], [.525, [-5, 18, 15]]],
      hd: [[0, [0, 0, 0]], [.32, [-8, 0, 6]], [.54, [-13, 0, 8]]],
      R: [[0, layupRightArm], [.08, [20, 26, -8, 100]], [.18, [54, 26, -4, 92]], [.31, [108, 22, 4, 52]], [releaseAt, [150, 14, 6, 16], "whip"], [.595, [163, 12, 6, 7], "out"]],
      rw: [[0, [34, -14, 0]], [.12, [0, -24, 0]], [.28, [-66, -36, 0]], [releaseAt, [-74, -30, 0], "whip"], [.6, [-74, 48, 0], "out"]],
      L: [[0, layupLeftArm], [.1, [52, 14, -38, 92]], [.22, [82, 28, -26, 66]], [.36, [80, 58, -12, 40]], [.52, [44, 86, 0, 30]]],
      lw: [[0, [20, -10, 0]], [.36, [10, -26, 0]]],
      rc: [[0, [0, 2]], [.3, [7, 3]], [releaseAt, [16, 5]]],
      lc: [[0, [0, 4]], [.3, [6, 4]], [releaseAt, [0, -5]]]
    }
  }), buildLayupExits(persona, fingerRollTiming, kneeLiftScale, {
    name: "finger both",
    legs: "knee",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.9, "r2", {
      m: shootingGrip
    })],
    steps: layupSteps("R", 5, 15),
    face: "grit",
    suits: value => .2 + 1.3 * heaviness + .9 * defenderAhead(value) * (1 - .6 * flair),
    score: {
      lf: [[0, [14, -16]], [releaseAt, [12, -18]], [.6, [26, 0]]],
      hip: [[0, [0, -9, 1]], [.076, [0, -12.5, 0], "out"], [fingerRollTiming.liftoff, [0, -6.5, 1], layupLiftCurve], [.31, [0, 0, 1]], [.6, [0, 0, 1]]],
      pel: [[0, [18, 6, 2]], [.08, [19, -4, 0]], [.18, [5, -4, 0]], [.33, [-3, 0, 0]], [releaseAt, [-1, 6, 0]]],
      sp: [[0, [12, -4, 0]], [.1, [16, -4, 0]], [.2, [2, -5, 0]], [.36, [-13, -4, 0]], [.525, [-3, 4, 0]]],
      hd: [[0, [0, 0, 0]], [.32, [-10, 0, 0]], [.54, [-12, 0, 0]]],
      R: [[0, layupRightArm], [.1, [28, 18, -16, 112]], [.2, [68, 14, -16, 116]], [.35, [116, 12, -12, 88]], [releaseAt, [150, 8, -4, 26], "whip"], [.595, [162, 14, 0, 12], "out"]],
      rw: [[0, [34, -14, 0]], [.2, [40, -26, 0]], [.38, [56, -40, 0]], [releaseAt, [60, -26, 0], "whip"], [.6, [60, 44, 0], "out"]],
      L: [[0, layupLeftArm], [.1, [40, 6, -38, 106]], [.2, [74, 2, -38, 108]], [.35, [116, 0, -32, 84]], [releaseAt, [148, 2, -20, 28], "whip"], [.6, [158, 14, -8, 14], "out"]],
      lw: [[0, [20, -10, 0]], [.3, [6, -20, 0]], [releaseAt, [10, -22, 0]], [.6, [30, 36, 0]]],
      rc: [[0, [0, 0]], [.33, [8, 4]], [releaseAt, [15, 5]]],
      lc: [[0, [0, 3]], [.33, [8, 4]], [releaseAt, [14, 3]]]
    }
  }), buildLayupExits(persona, fingerRollTiming, kneeLiftScale, {
    name: "finger clock",
    legs: "hurdle",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.13, "r"), heldBallKey(.9, "r")],
    steps: layupSteps("R", 5, 19),
    face: "grit",
    suits: value => .4 + .7 * flair + .7 * defenderAhead(value),
    reach: [{
      k: 0,
      from: .18,
      to: .44,
      at: "chest",
      w: .5
    }],
    score: {
      hip: [[0, [2, -10, 1]], [.078, [3, -12.5, 0], "out"], [fingerRollTiming.liftoff, [3, -6.5, 1.5], layupLiftCurve], [.31, [2, 0, 2]], [.6, [0, 0, 1]]],
      pel: [[0, [16, -4, 4]], [.09, [12, -20, 4]], [.19, [0, -28, 0]], [.34, [-3, -24, 0]], [releaseAt, [-2, 8, 12]]],
      sp: [[0, [11, -8, 2]], [.1, [8, -18, 2]], [.21, [-2, -20, -6]], [.36, [-6, -14, -8]], [.525, [0, 14, 17]]],
      hd: [[0, [0, 0, 0]], [.3, [-4, 0, 6]], [.53, [-8, 0, -6]]],
      R: [[0, layupRightArm], [.09, [0, 40, 4, 66]], [.18, [2, 84, 32, 24]], [.31, [6, 120, 50, 10]], [.42, [10, 148, 52, 10]], [releaseAt, [12, 170, 50, 14], "whip"], [.595, [14, 184, 50, 9], "out"]],
      rw: [[0, [34, -14, 0]], [.1, [-20, -20, 0]], [.2, [-76, -20, 0]], [.36, [-92, -32, 0]], [releaseAt, [-88, -24, 0], "whip"], [.6, [-86, 54, 0], "out"]],
      L: [[0, layupLeftArm], [.1, [56, 30, -30, 96]], [.2, [74, 60, -24, 92]], [.36, [76, 72, -20, 84]], [.5, [54, 76, -10, 62]]],
      lw: [[0, [20, -10, 0]], [.3, [40, 0, 0]], [.55, [26, -10, 0]]],
      rc: [[0, [0, 2]], [.22, [4, -4]], [releaseAt, [15, 2]]],
      lc: [[0, [2, 4]], [.22, [8, 5]], [releaseAt, [2, 0]]]
    }
  })].flat();
}
function scoopShots(persona, scale) {
  const scoop = layupClocks.scoop;
  const release = scoop.release;
  const {
    heavy,
    flair
  } = persona.style;
  return [buildLayupExits(persona, scoop, scale * .9, {
    name: "scoop",
    legs: "knee",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.12, "r"), heldBallKey(.9, "r")],
    steps: layupSteps("R", 4),
    face: "focus",
    suits: () => 1.2,
    reach: [{
      k: 0,
      from: .16,
      to: .42,
      at: "chest",
      w: .55
    }],
    score: {
      hip: [[0, [1, -10, 1]], [.08, [3, -12.5, 0], "out"], [scoop.liftoff, [3, -6.5, 1.5], layupLiftCurve], [.31, [2, 0, 3]], [.6, [1, 0, 1]]],
      pel: [[0, [16, 4, 4]], [.09, [13, -6, 7]], [.19, [-2, -10, 10]], [.34, [-12, 4, 11]], [release, [-10, 24, 8]]],
      sp: [[0, [12, -10, 2]], [.1, [12, -20, 5]], [.2, [-1, -24, 9]], [.35, [-11, -6, 13]], [.505, [-8, 18, 11]]],
      hd: [[0, [0, 0, 0]], [.32, [2, 0, -8]], [.52, [-9, 0, -4]]],
      R: [[0, layupRightArm], [.09, [-10, 34, 0, 72]], [.18, [-6, 46, 12, 26]], [.32, [52, 38, 14, 9]], [release, [146, 16, 8, 12], "whip"], [.575, [161, 12, 8, 5], "out"]],
      rw: [[0, [34, -14, 0]], [.1, [-30, -12, 0]], [.2, [-80, -10, 0]], [.34, [-84, -18, 0]], [release, [-80, -26, 0], "whip"], [.58, [-80, 50, 0], "out"]],
      L: [[0, layupLeftArm], [.1, [60, 20, -34, 92]], [.2, [90, 34, -26, 76]], [.34, [96, 46, -20, 62]], [release, [62, 64, -8, 52]]],
      lw: [[0, [20, -10, 0]], [.3, [36, -14, 0]]],
      rc: [[0, [0, 2]], [.2, [-4, 0]], [release, [14, 6]]],
      lc: [[0, [2, 4]], [.2, [7, 5]], [release, [0, 0]]]
    }
  }), buildLayupExits(persona, scoop, scale, {
    name: "scoop wide",
    legs: "split",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r"), heldBallKey(.9, "r")],
    steps: layupSteps("R", 5, 20),
    face: "grit",
    suits: value => .2 + .8 * flair + .5 * value.fire + .5 * motionSmoothstep(3.5, 5, value.speed),
    score: {
      hip: [[0, [2, -10, 1]], [.08, [4, -12.5, 0], "out"], [scoop.liftoff, [4, -6.5, 1.5], layupLiftCurve], [.31, [3, 0, 2]], [.6, [1, 0, 1]]],
      pel: [[0, [16, 0, 6]], [.09, [12, -14, 10]], [.19, [0, -18, 14]], [.34, [-6, -4, 17]], [release, [-6, 22, 11]]],
      sp: [[0, [12, -12, 4]], [.1, [9, -26, 8]], [.21, [-3, -30, 12]], [.36, [-8, -14, 15]], [.505, [-6, 16, 13]]],
      hd: [[0, [0, 0, 0]], [.34, [-2, 0, -10]], [.5, [-10, 0, -4]]],
      R: [[0, layupRightArm], [.09, [0, 48, 4, 60]], [.18, [8, 84, 16, 18]], [.29, [36, 108, 26, 8]], [.4, [92, 84, 20, 12]], [release, [138, 38, 10, 14], "whip"], [.575, [156, 24, 8, 6], "out"]],
      rw: [[0, [34, -14, 0]], [.1, [20, -20, 0]], [.2, [40, -20, 0]], [.32, [-10, -24, 0]], [.42, [-60, -28, 0]], [release, [-76, -28, 0], "whip"], [.58, [-78, 50, 0], "out"]],
      L: [[0, layupLeftArm], [.1, [64, 26, -34, 90]], [.2, [78, 58, -20, 60]], [.34, [62, 84, -6, 36]], [release, [34, 88, 2, 28]]],
      lw: [[0, [20, -10, 0]], [.34, [20, -26, 0]]],
      rc: [[0, [0, 2]], [.24, [4, -4]], [release, [15, 5]]],
      lc: [[0, [2, 4]], [.3, [4, 0]], [release, [0, -5]]]
    }
  }), buildLayupExits(persona, scoop, scale, {
    name: "scoop cradle",
    legs: "knee",
    up: "L",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.15, "r"), heldBallKey(.9, "r")],
    steps: layupSteps("L", 4, 17),
    face: "focus",
    suits: value => .2 + .4 * flair + 1.3 * layupFoot(value) * (1 - .3 * heavy),
    score: {
      hip: [[0, [2, -10, 1]], [.08, [-3, -12.5, 0], "out"], [scoop.liftoff, [-3, -6.5, 1.5], layupLiftCurve], [.31, [-2, 0, 3]], [.6, [-1, 0, 1]]],
      pel: [[0, [17, 14, 4]], [.09, [15, 18, -4]], [.19, [2, 4, -8]], [.34, [-6, -6, -9]], [release, [-8, 6, -4]]],
      sp: [[0, [13, 14, 2]], [.08, [16, 18, 4]], [.2, [5, -18, 4]], [.34, [-8, -14, 8]], [.505, [-8, 14, 13]]],
      hd: [[0, [0, 0, 0]], [.3, [-2, 0, 10]], [.52, [-11, 0, 6]]],
      R: [[0, [34, 2, -34, 104]], [.075, [28, -8, -46, 104]], [.18, [0, 32, 6, 88]], [.3, [54, 36, 12, 48]], [release, [144, 16, 8, 15], "whip"], [.575, [160, 12, 8, 6], "out"]],
      rw: [[0, [20, 0, 0]], [.09, [-36, 34, 0]], [.2, [-66, 42, 0]], [.32, [-80, 4, 0]], [release, [-80, -30, 0], "whip"], [.58, [-80, 52, 0], "out"]],
      L: [[0, layupLeftArm], [.1, [50, 12, -46, 100]], [.2, [78, 24, -30, 72]], [.32, [92, 44, -16, 44]], [release, [64, 74, -2, 34]]],
      lw: [[0, [20, -10, 0]], [.32, [16, -22, 0]]],
      rc: [[0, [0, 6]], [.2, [-2, 0]], [release, [15, 5]]],
      lc: [[0, [2, 6]], [.3, [6, 3]], [release, [0, -3]]]
    }
  }), buildLayupExits(persona, scoop, scale, {
    name: "scoop limbo",
    legs: "lie",
    up: "R",
    exits: ["run"],
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.2, "r"), heldBallKey(.9, "r")],
    steps: layupSteps("R", 4, 19),
    face: "grit",
    suits: value => .3 + .4 * flair + 1.2 * defenderAhead(value) * (1 - .4 * heavy),
    score: {
      hip: [[0, [0, -10, 2]], [.08, [0, -12.5, 3], "out"], [scoop.liftoff, [0, -6.5, 5], layupLiftCurve], [.31, [0, 0, 7]], [.6, [0, 0, 4]]],
      pel: [[0, [14, 6, 2]], [.09, [6, 2, 2]], [.19, [-12, 2, 2]], [.34, [-27, 6, 4]], [release, [-24, 18, 5]]],
      sp: [[0, [12, -6, 0]], [.1, [9, -14, 2]], [.21, [-6, -14, 3]], [.35, [-14, -4, 5]], [.505, [-10, 14, 8]]],
      hd: [[0, [0, 0, 0]], [.3, [14, 0, 0]], [.5, [4, 0, 0]]],
      R: [[0, layupRightArm], [.09, [16, 20, -8, 98]], [.19, [10, 24, 6, 70]], [.32, [50, 26, 12, 30]], [release, [128, 16, 8, 12], "whip"], [.575, [144, 12, 8, 5], "out"]],
      rw: [[0, [34, -14, 0]], [.12, [-10, -20, 0]], [.24, [-78, -14, 0]], [.36, [-84, -22, 0]], [release, [-80, -26, 0], "whip"], [.58, [-80, 50, 0], "out"]],
      L: [[0, layupLeftArm], [.1, [54, 12, -36, 96]], [.21, [62, 40, -20, 64]], [.35, [30, 74, 0, 34]], [release, [6, 82, 8, 26]]],
      lw: [[0, [20, -10, 0]], [.36, [10, -26, 0]]],
      rc: [[0, [0, 2]], [.22, [-3, 2]], [release, [14, 6]]],
      lc: [[0, [2, 4]], [.3, [4, -2]], [release, [0, -6]]]
    }
  })].flat();
}
// Switch from two hands to the right palm at 0.42, 0.50 or 0.33 seconds for standard, clutch and blind reverses, all sharing the same release time and course fade.
function buildReverseLayupMotions(persona, kneeLiftScale) {
  const reverseTiming = layupClocks.reverse;
  const releaseAt = reverseTiming.release;
  const {
    heavy: heaviness,
    flair
  } = persona.style;
  const courseFadeWindow = [.64, .98];
  return [buildLayupExits(persona, reverseTiming, kneeLiftScale, {
    name: "reverse",
    legs: "knee",
    up: "R",
    exits: ["run"],
    along: courseFadeWindow,
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.42, "r"), heldBallKey(1, "r")],
    steps: layupSteps("R"),
    face: "focus",
    suits: () => 1.2,
    score: {
      hip: [[0, [0, -9, 1]], [.09, [0, -12, 0], "out"], [reverseTiming.liftoff, [0, -6, 1.5], layupLiftCurve], [.33, [0, 0, 1.5]], [releaseAt, [0, 0, 3]]],
      pel: [[0, [16, 0, 2]], [.1, [13, 0, 2]], [.2, [4, 0, 3]], [.36, [9, 6, 6]], [.5, [-2, -4, 0]], [releaseAt, [-7, -12, -2]]],
      sp: [[0, [11, -4, 0]], [.11, [10, -6, 0]], [.22, [4, 6, 3]], [.37, [15, 16, 6]], [.5, [-3, -8, -3]], [.63, [-13, -23, -7]]],
      hd: [[0, [0, 0, 0]], [.36, [4, 0, 0]], [.6, [-14, 0, 0]]],
      R: [[0, layupRightArm], [.1, [32, 18, -16, 112]], [.2, [42, 14, -30, 114]], [.35, [34, 4, -46, 118], "out"], [.43, [66, 24, -20, 104]], [releaseAt, [156, 22, 14, 16], "whip"], [.695, [168, 24, 14, 7], "out"]],
      rw: [[0, [34, -14, 0]], [.36, [30, -10, 0]], [.5, [-56, -26, 0]], [releaseAt, [-72, -32, 0], "whip"], [.7, [-72, 50, 0], "out"]],
      L: [[0, layupLeftArm], [.2, [50, 14, -42, 106]], [.36, [40, 24, -42, 110]], [.5, [70, 56, -10, 56]], [releaseAt, [32, 80, 12, 34]]],
      lw: [[0, [20, -10, 0]], [.5, [20, -20, 0]]],
      rc: [[0, [0, 3]], [.36, [0, 6]], [releaseAt, [16, -5]]],
      lc: [[0, [2, 4]], [.36, [2, 6]], [releaseAt, [-2, -6]]]
    }
  }), buildLayupExits(persona, reverseTiming, kneeLiftScale, {
    name: "reverse clutch",
    legs: "hang",
    up: "R",
    exits: ["run"],
    along: courseFadeWindow,
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.5, "r"), heldBallKey(1, "r")],
    steps: layupHopSteps(9),
    face: "grit",
    suits: value => .2 + .5 * flair + .7 * defenderAhead(value) + .4 * value.fire,
    score: {
      hip: [[0, [0, -8, -5]], [.035, [0, -5, -4]], [.092, [0, -13, -3], "out"], [reverseTiming.liftoff, [0, -6.5, 0], layupLiftCurve], [.33, [0, 0, 0]], [releaseAt, [0, 0, 4]]],
      pel: [[0, [8, 0, 0]], [.11, [18, -4, 0]], [.2, [2, -4, 0]], [.29, [0, 2, 2]], [.41, [15, 4, 2]], [releaseAt, [-10, -8, -2]]],
      sp: [[0, [7, 0, 0]], [.12, [13, -6, 0]], [.22, [-2, -8, 0]], [.29, [-6, -2, 0]], [.42, [23, 6, 2]], [.53, [0, -6, -2]], [.63, [-17, -16, -5]]],
      hd: [[0, [0, 0, 0]], [.28, [-6, 0, 0]], [.42, [10, 0, 0]], [.62, [-15, 0, 0]]],
      R: [[0, layupRightArm], [.07, [24, 15, -16, 102]], [.18, [66, 13, -14, 114]], [.29, [110, 12, -12, 92], "out"], [.41, [36, 8, -22, 92], "out"], [.5, [72, 22, -8, 96]], [releaseAt, [156, 26, 14, 18], "whip"], [.695, [168, 26, 14, 8], "out"]],
      rw: [[0, [34, -14, 0]], [.12, [54, -36, 0]], [.28, [80, -30, 0]], [.42, [50, -30, 0]], [releaseAt, [-66, -34, 0], "whip"], [.7, [-70, 48, 0], "out"]],
      L: [[0, layupLeftArm], [.18, [68, 6, -37, 102]], [.29, [110, -2, -34, 80]], [.41, [42, 0, -38, 82]], [.53, [64, 40, -14, 66]], [.65, [50, 84, 6, 34]]],
      lw: [[0, [20, -10, 0]], [.3, [0, -20, 0]], [.64, [10, -26, 0]]],
      rc: [[0, [0, 0]], [.27, [10, 4]], [.41, [-2, 4]], [releaseAt, [16, -4]]],
      lc: [[0, [0, 2]], [.27, [10, 4]], [.41, [-2, 4]], [.64, [2, -6]]]
    }
  }), buildLayupExits(persona, reverseTiming, kneeLiftScale, {
    name: "reverse blind",
    legs: "split",
    up: "R",
    exits: ["run"],
    along: courseFadeWindow,
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.33, "r"), heldBallKey(1, "r")],
    steps: layupSteps("R", 4, 20),
    face: [[0, "focus"], [.5, "smug"]],
    suits: value => .1 + (.7 * flair + .5 * value.fire) * (1 - .3 * heaviness),
    score: {
      look: [[0, 1], [.34, 1], [.48, .05]],
      hip: [[0, [0, -9, 1]], [.09, [1, -12, 0], "out"], [reverseTiming.liftoff, [1, -6, 1.5], layupLiftCurve], [.33, [2, 0, 1.5]], [releaseAt, [3, 0, 1]]],
      pel: [[0, [16, 0, 2]], [.1, [13, 4, 2]], [.2, [4, 8, 4]], [.36, [2, 12, 8]], [.5, [-2, 10, 12]], [releaseAt, [-3, 4, 14]]],
      sp: [[0, [11, -4, 0]], [.11, [10, -10, 0]], [.22, [2, 0, 4]], [.36, [4, 10, 8]], [.5, [-4, -4, 10]], [.63, [-9, -20, 13]]],
      hd: [[0, [0, 0, 0]], [.34, [0, 0, 0]], [.5, [-2, 46, 6]]],
      R: [[0, layupRightArm], [.1, [30, 18, -14, 110]], [.22, [52, 14, -18, 104]], [.34, [58, 34, 0, 92]], [.48, [66, 104, 26, 46]], [releaseAt, [72, 146, 30, 14], "whip"], [.695, [76, 158, 30, 6], "out"]],
      rw: [[0, [34, -14, 0]], [.34, [10, -26, 0]], [.48, [-40, -34, 0]], [releaseAt, [-60, -34, 0], "whip"], [.7, [26, 40, 0], "out"]],
      L: [[0, layupLeftArm], [.22, [58, 14, -38, 98]], [.36, [38, 36, -20, 84]], [.5, [6, 58, 4, 60]], [releaseAt, [-12, 66, 14, 44]]],
      lw: [[0, [20, -10, 0]], [.6, [40, 10, 0]]],
      rc: [[0, [0, 3]], [.36, [2, 2]], [releaseAt, [16, -8]]],
      lc: [[0, [2, 4]], [.4, [0, 0]], [releaseAt, [-4, -5]]]
    }
  })].flat();
}
// Mirror the steps, torso angles and paired grip normals by approach side, with the high gather switching to the canonical right palm at 0.50 seconds for the positive side and 0.41 for the negative side.
function buildEuroStepMotions(persona, kneeLiftScale, sideSign) {
  const euroTiming = layupClocks.euro;
  const releaseAt = euroTiming.release;
  const sideSuffix = sideSign < 0 ? "-" : "";
  const {
    heavy: heaviness,
    flair
  } = persona.style;
  const leadLeg = sideSign > 0 ? "R" : "L";
  const orientAngles = value => [value[0], value[1] * sideSign, value[2] * sideSign];
  const orientPosition = value => [value[0] * sideSign, value[1], value[2]];
  const buildBodyTracks = value => ({
    hip: [[0, orientPosition([-4 * value, -10, 2])], [.115, orientPosition([-9 * value, -14 - value, 2]), "out"], [.2, orientPosition([-3, -11, 3])], [.29, orientPosition([7 * value, -13, 3])], [.335, orientPosition([6, -12.5, 1])], [euroTiming.liftoff, orientPosition([3, -7, 1.5]), layupLiftCurve], [.54, [0, 0, 3]], [.84, [0, 0, 2]]],
    pel: [[0, orientAngles([18, -8 * value, -10 * value])], [.11, orientAngles([20, -14 * value, -17 * value]), "out"], [.25, orientAngles([16, 12 * value, 14 * value])], [.36, orientAngles([14, 9, 9])], [.43, orientAngles([3, 4, 4])], [.57, [-3, 10, 4 * sideSign]], [.72, [-4, 23, 5]]],
    sp: [[0, orientAngles([12, -10 * value, -8 * value])], [.13, orientAngles([14, -15 * value, -12 * value]), "out"], [.28, orientAngles([11, 13 * value, 11 * value])], [.38, orientAngles([10, 4, 5])], [.45, [0, -6, 2 * sideSign]], [.58, [-6, -4, 4]], [.745, [-3, 19, 10]]],
    hd: [[0, orientAngles([0, -8, -4])], [.1, orientAngles([0, -18, -8]), "out"], [.24, orientAngles([0, 10, 6])], [.4, [-2, 0, 0]], [.58, [-10, 0, 0]], [.76, [-12, 0, 0]]]
  });
  const plantSteps = sideSign > 0 ? [createScriptedStep("R", 0, .12, -17, 12, -10, 9), createScriptedStep("L", .13, .29, 20, 13, 6, 11), createScriptedStep("R", .31, .46, -4, 22, 0, 18, 40)] : [createScriptedStep("L", 0, .12, 17, 12, 10, 9), createScriptedStep("R", .13, .29, -20, 13, -6, 11), createScriptedStep("L", .31, .46, 4, 22, 0, 18, 40)];
  const buildGripTransition = value => [heldBallKey(.37, "r2", {
    m: shootingGrip
  }), heldBallKey(value, "r"), heldBallKey(1.1, "r")];
  const initialNormals = {
    n: [-.8, .1, -.5],
    m: [.8, .2, .4]
  };
  const orientGripNormals = (first, second) => sideSign > 0 ? {
    n: first,
    m: second
  } : {
    n: [-second[0], second[1], second[2]],
    m: [-first[0], first[1], first[2]]
  };
  const startGrip = orientGripNormals([...initialNormals.n], [...initialNormals.m]);
  const centerGrip = orientGripNormals([-.8, -.2, -.4], [.8, -.2, .2]);
  const exitGrip = orientGripNormals([-.76, .1, .35], [.78, 0, -.35]);
  const startBallKey = (first, second) => ballKey(0, "RL", sideSign > 0 ? [-13, first, second] : [-3, first, second + 2], startGrip);
  const highGatherArmKeys = sideSign > 0 ? [[.36, [48, -4, -38, 104]], [.45, [86, 8, -20, 94]], [.57, [120, 12, 2, 52]]] : [[.36, [30, 34, -4, 92]], [.45, [16, 54, 8, 58]], [.57, [62, 46, 14, 18]]];
  return [buildLayupExits(persona, euroTiming, kneeLiftScale, {
    name: `euro${sideSuffix}`,
    legs: "knee",
    up: leadLeg,
    steps: plantSteps,
    exits: ["run"],
    face: [[0, "focus"], [.12, "grit"]],
    suits: () => 1.1,
    reach: [{
      k: 0,
      from: .42,
      to: .66,
      at: "chest",
      w: .5
    }],
    ball: [startBallKey(54, 20), ballKey(.11, "RL", orientPosition([-25, 50, 24])), ballKey(.2, "RL", orientPosition([-3, 38, 32]), centerGrip), ballKey(.3, "RL", orientPosition([20, 57, 23]), exitGrip), ...buildGripTransition(.52)],
    score: {
      ...buildBodyTracks(1),
      R: [[0, layupRightArm], [.36, [38, 20, -14, 108]], [.43, [78, 14, -8, 102]], [.56, [120, 10, 2, 58]], [releaseAt, [152, 8, 6, 18], "whip"], [.815, [165, 6, 6, 7], "out"]],
      rw: [[0, [34, -14, 0]], [.36, [20, -20, 0]], [.55, [-64, -34, 0]], [releaseAt, [-72, -30, 0], "whip"], [.82, [-72, 48, 0], "out"]],
      L: [[0, layupLeftArm], [.36, [46, 18, -40, 102]], [.46, [76, 36, -28, 82]], [.58, [68, 52, -16, 62]], [.72, [34, 66, -2, 42]]],
      lw: [[0, [20, -10, 0]], [.6, [26, -18, 0]]],
      rc: [[0, [2, 2]], [.54, [7, 4]], [releaseAt, [16, 6]]],
      lc: [[0, [2, 4]], [.54, [4, 3]], [releaseAt, [-3, -2]]]
    }
  }), buildLayupExits(persona, euroTiming, kneeLiftScale, {
    name: `euro${sideSuffix} high`,
    legs: "split",
    up: leadLeg,
    steps: plantSteps,
    exits: ["run"],
    face: [[0, "focus"], [.12, "grit"]],
    suits: value => .1 + .5 * flair + .5 * defenderAhead(value) + .5 * motionSmoothstep(1.8, 2.05, persona.def.body.height),
    ball: [startBallKey(58, 20), ballKey(.1, "RL", orientPosition([-17, 65, 32])), ballKey(.2, "RL", orientPosition([-1, 90, 31]), centerGrip), ballKey(.31, "RL", orientPosition([14, 71, 28]), exitGrip), ...buildGripTransition(sideSign > 0 ? .5 : .41)],
    score: {
      ...buildBodyTracks(1.15),
      R: [[0, layupRightArm], ...highGatherArmKeys, [releaseAt, [146, 16, 8, 14], "whip"], [.815, [162, 12, 8, 6], "out"]],
      rw: [[0, [34, -14, 0]], [.36, [sideSign > 0 ? 10 : -14, -20, 0]], [.52, [sideSign > 0 ? -10 : -56, -26, 0]], [releaseAt, [-78, -28, 0], "whip"], [.82, [-78, 50, 0], "out"]],
      L: [[0, layupLeftArm], [.36, [50, 20, -38, 98]], [.46, [88, 40, -22, 66]], [.6, [82, 68, -8, 40]], [.76, [44, 84, 2, 30]]],
      lw: [[0, [20, -10, 0]], [.6, [16, -26, 0]]],
      rc: [[0, [2, 2]], [.46, [-2, 0]], [releaseAt, [15, 6]]],
      lc: [[0, [2, 4]], [.5, [6, 4]], [releaseAt, [0, -5]]]
    }
  }), buildLayupExits(persona, euroTiming, kneeLiftScale, {
    name: `euro${sideSuffix} hug`,
    legs: "cycle",
    up: leadLeg,
    steps: plantSteps,
    exits: ["run"],
    face: "grit",
    suits: value => .3 + .8 * heaviness + .7 * defenderAhead(value),
    ball: [startBallKey(58, 20), ballKey(.11, "RL", orientPosition([-22, 56, 23])), ballKey(.21, "RL", orientPosition([-2, 57, 27]), {
      ...centerGrip,
      f: [0, 0, 0],
      g: [0, 0, 0]
    }), ballKey(.3, "RL", orientPosition([15, 59, 22]), exitGrip), ...buildGripTransition(.6)],
    score: {
      ...buildBodyTracks(.85),
      R: [[0, layupRightArm], [.36, [40, 18, -18, 112]], [.46, [80, 14, -14, 114]], [.57, [106, 10, -12, 104], "out"], [.63, [112, 8, -10, 96]], [releaseAt, [150, 14, -2, 22], "whip"], [.81, [163, 10, -2, 8], "out"]],
      rw: [[0, [34, -14, 0]], [.4, [40, -28, 0]], [.58, [84, -40, 0]], [.66, [86, -56, 0]], [releaseAt, [84, -32, 0], "whip"], [.815, [82, 56, 0], "out"]],
      L: [[0, layupLeftArm], [.36, [48, 14, -42, 108]], [.46, [84, 4, -38, 100]], [.58, [100, 2, -34, 88]], [.68, [88, 34, -24, 76]]],
      lw: [[0, [20, -10, 0]], [.58, [0, -18, 0]], [.8, [30, -8, 0]]],
      rc: [[0, [2, 4]], [.57, [9, 4]], [releaseAt, [15, 6]]],
      lc: [[0, [2, 6]], [.57, [8, 4]]]
    }
  })].flat();
}

export { buildEuroStepMotions, buildFingerRollMotions, buildReverseLayupMotions, scoopShots }
