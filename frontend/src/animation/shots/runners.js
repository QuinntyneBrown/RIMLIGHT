// Takeoff, finish and release pose recipes. See issues 068.

import { jumpShots, layups } from '../../catalog/moves.js'
import { loadingPoses, setPoses } from './poses.js'
import { buildShotExits } from './exits.js'
import { motionLerp, motionSmoothstep } from '../../motion/decoder.js'
import { blendLayupAndRunningShotMotion, layupMarkers } from '../layups/recordings.js'
import { shotTrail } from './compose.js'
import { heldBallKey, offsetChannels } from '../poses.js'
import { shootingGrip } from './timing.js'
import { createScriptedStep } from '../steps.js'
import { liftLowArm } from './hands.js'

const floaterClock = jumpShots.find(record => record.id === "floater");
const hookClock = jumpShots.find(record => record.id === "hook");
const {
  belly: bellyLoad,
  chest: chestLoad,
  hip: hipLoad
} = loadingPoses;
const {
  high: highSet,
  temple: templeSet
} = setPoses;
const hookMarker = {
  id: "hook",
  from: 2.6,
  off: 3.08,
  top: 3.42,
  land: 3.79,
  to: 4.55
};
const runningLiftCurve = [1.4, 0];
const runningReleaseLead = .035;
// Retime right-arm keys between 0.2 seconds and the ideal release so the arm reaches its release pose 35 ms early while the hook or floater retains its ideal release time.
const buildRunningShotHandMotion = (persona, shotTiming, recipe) => {
  const advancedRightArmKeys = recipe.score.R.map(([item, ...item2]) => [item > .2 && item <= shotTiming.ideal ? .2 + (item - .2) * (shotTiming.ideal - runningReleaseLead - .2) / (shotTiming.ideal - .2) : item, ...item2]);
  return buildShotExits(persona, {
    ...recipe,
    score: {
      ...recipe.score,
      R: advancedRightArmKeys
    },
    exits: ["hand"],
    suits: () => 1,
    clock: shotTiming,
    off: shotTiming.ideal,
    ring: shotTiming === hookClock ? 1 : 0
  })[0];
};
const runningShotVariants = (persona, clock, variants) => variants.map(([name, item, hands, callback, {
  up: item2 = .55,
  ...item3
} = {}]) => {
  const value = motionLerp(.6, 1.4, persona.quirk(name));
  const own = item3.own ?? .22;
  const value2 = blendLayupAndRunningShotMotion({
    ...layups[0],
    liftoff: clock.liftoff,
    release: Math.max(.425, clock.ideal),
    dur: clock.dur
  }, item, {
    name,
    hands,
    arms: [.8, 1],
    trunk: .65,
    before: .35,
    own,
    suits: value3 => value * callback(value3),
    ...item3
  });
  return {
    ...value2,
    release: clock.ideal,
    trail: shotTrail(value2.clip, clock.ideal + own, clock.ideal + item2)
  };
});
function floaters(persona, style) {
  const value = style.roll * .4;
  const value2 = 1 - .35 * persona.style.heavy;
  const ideal = floaterClock.ideal;
  const runningShotHandMotion = buildRunningShotHandMotion(persona, floaterClock, {
    name: "floater",
    on: "R",
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.19, "r"), heldBallKey(floaterClock.dur - .05, "r")],
    steps: [createScriptedStep("L", 0, .09, 3, 12, 0, 5), createScriptedStep("R", .03, .2, -5, 20, 0, 15, 42)],
    face: "focus",
    score: {
      hip: [[0, [1, -9, 0]], [.066, [1, -11, 0], "out"], [floaterClock.liftoff, [0, 2, 2], runningLiftCurve], [.3, [0, 0, 3]], [.52, [0, 0, 1]]],
      pel: [[0, [15, 2, 3]], [.075, [12, -4, 4]], [.17, [2, 2, 4]], [.3, [-4, 8, 3 + value]], [ideal, [-5, 16, 1 + value]]],
      sp: [[0, [10, -6, 0]], [.09, [9, -12, 0]], [.2, [0, -13, -2]], [.32, [-8, -9, -4]], [.435, [-3, 14, 3]]],
      hd: [[0, [0, 0, 0]], [.28, [-7, 0, 5]], [.46, [-10, 0, 6]]],
      R: [[0, offsetChannels(bellyLoad.R, 4, 12, 0, -16)], [.06, offsetChannels(bellyLoad.R, 26, 14, 0, -8)], [.115, offsetChannels(chestLoad.R, 8, 8)], [.18, [44, 26, 6, 126]], [.28, offsetChannels(templeSet.R, 14, -16, -14, -8), "out"], [.34, [92, 22, 6, 116]], [ideal, [150, 26, -2, 24], "whip"], [.49, [164, 20, -4, 10], "out"]],
      rw: [[0, bellyLoad.rw], [.12, chestLoad.rw], [.27, [80, -40, 0]], [.38, [86, -62, 0]], [ideal, [86, -40, 0], "whip"], [.5, [84, 6 + 18 * (1 - value2), 0], "out"]],
      L: [[0, bellyLoad.L], [.04, liftLowArm(bellyLoad.L)], [.09, offsetChannels(chestLoad.L, 0, 6)], [.18, [66, 30, -30, 88]], [.28, [74, 46, -26, 74]], [ideal, [52, 66, -10, 54]]],
      lw: [[0, bellyLoad.lw], [.2, [20, -20, 0]], [ideal, [30, -14, 0]]],
      rf: [[0, [16, -16]], [.4, [8, -20]], [.5, [6, -24]]],
      lf: [[0, [14, -16]], [.24, [10, -22]]],
      rc: [[0, [0, 0]], [.28, [5, 3]], [ideal, [13, 5]]],
      lc: [[0, [0, 3]], [.25, [5, 5]]],
      ll: [[0, [10, 5, 6, 30]], [floaterClock.liftoff, [-9, 4, 4, 9]], [.3, [-17, 5, 4, 30]], [.46, [-14, 6, 5, 46]]],
      la: [[0, [0, 0]], [floaterClock.liftoff, [36, 0]], [.42, [40, 0]]],
      rl: [[0, [16, 5, 6, 34]], [floaterClock.liftoff, [58, 7, 6, 80]], [.3, [80, 8, 6, 96]], [.46, [70, 9, 6, 88]]],
      ra: [[0, [0, 0]], [floaterClock.liftoff, [16, 0]], [.45, [26, 0]]]
    }
  });
  const runningShotHandMotion2 = buildRunningShotHandMotion(persona, floaterClock, {
    name: "floater stop",
    on: "R",
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.36, "r"), heldBallKey(floaterClock.dur - .05, "r")],
    steps: [createScriptedStep("L", 0, .076, 9, 9, 8, 6, 20), createScriptedStep("R", .004, .084, -9, 12, -4, 6, 20)],
    face: "focus",
    score: {
      hip: [[0, [0, -8, -7]], [.035, [0, -5, -5]], [.086, [0, -12, -4], "out"], [floaterClock.liftoff, [0, 1, -1], [1.2, 0]], [.3, [0, 0, 3]], [.52, [0, 0, 2]]],
      pel: [[0, [4, 0, 0]], [.1, [15, 6, 0]], [.18, [0, 10, 0]], [.32, [-9, 12, value]], [.45, [-9, 16, value]]],
      sp: [[0, [6, 0, 0]], [.11, [11, -7, 0]], [.2, [-2, -8, 0]], [.32, [-10, -7, -2]], [.435, [-4, 9, 3]]],
      hd: [[0, [0, 0, 0]], [.3, [-6, 0, -5]], [.46, [-9, 0, -6]]],
      R: [[0, chestLoad.R], [.1, offsetChannels(chestLoad.R, -8)], [.2, [54, 14, -8, 122]], [.31, [94, 10, -10, 108], "out"], [.36, [102, 10, -9, 102]], [ideal, [152, 20, -6, 20], "whip"], [.49, [165, 14, -8, 8], "out"]],
      rw: [[0, chestLoad.rw], [.2, [80, -56, 0]], [.36, [90, -64, 0]], [ideal, [88, -38, 0], "whip"], [.5, [86, 34, 0], "out"]],
      L: [[0, chestLoad.L], [.04, liftLowArm(chestLoad.L)], [.2, [70, 0, -34, 96]], [.31, [88, 2, -34, 86]], [ideal, [84, 30, -26, 74]]],
      lw: [[0, chestLoad.lw], [.31, [4, -20, 4]], [.5, [20, -10, 0]]],
      rf: [[0, [16, -16]], [.4, [8, -20]], [.5, [18, -8]]],
      lf: [[0, [14, -16]], [.36, [4, -26]]],
      rc: [[0, [0, 0]], [.3, [6, 4]], [ideal, [13, 5]]],
      lc: [[0, [0, 3]], [.3, [6, 4]]],
      ll: [[0, [14, 6, 6, 30]], [floaterClock.liftoff, [4, 6, 6, 12]], [.32, [2, 9, 8, 54]], [.5, [10, 11, 9, 92]]],
      la: [[0, [0, 0]], [floaterClock.liftoff, [32, 0]], [.45, [26, 0]]],
      rl: [[0, [14, 6, 6, 30]], [floaterClock.liftoff, [6, 6, 6, 14]], [.32, [8, 9, 8, 60]], [.5, [18, 11, 9, 98]]],
      ra: [[0, [0, 0]], [floaterClock.liftoff, [32, 0]], [.45, [26, 0]]]
    }
  });
  const runningShotHandMotion3 = buildRunningShotHandMotion(persona, floaterClock, {
    name: "floater drop",
    on: "R",
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.15, "r"), heldBallKey(floaterClock.dur - .05, "r")],
    steps: [createScriptedStep("L", 0, .09, 4, 13, 0, 5), createScriptedStep("R", .03, .2, -4, 22, 0, 16, 46)],
    face: "focus",
    score: {
      hip: [[0, [-1, -10, 0]], [.066, [-1, -11, 0], "out"], [floaterClock.liftoff, [0, 2, 2], runningLiftCurve], [.32, [1, 0, 3]], [.52, [1, 0, 1]]],
      pel: [[0, [16, 0, 0]], [.08, [13, -8, 0]], [.18, [1, -4, 3]], [.3, [-6, 10, 7]], [.43, [-7, 22, 7]]],
      sp: [[0, [12, -8, 0]], [.1, [12, -17, 0]], [.2, [1, -16, 2]], [.32, [-7, -4, 5]], [.44, [-6, 19, 9]]],
      hd: [[0, [0, 0, 0]], [.26, [-6, 0, 0]], [.46, [-15, 0, 6]]],
      R: [[0, offsetChannels(hipLoad.R, 34, 14)], [.1, [-6, 50, 8, 66]], [.2, [28, 44, 4, 70]], [.31, [86, 26, 4, 58]], [ideal, [150, 12, 4, 22], "whip"], [.5, [170, 8, 6, 8], "out"]],
      rw: [[0, hipLoad.rw], [.12, [-20, -30, 0]], [.24, [-64, -34, 0]], [ideal, [-74, -30, 0], "whip"], [.5, [-74, 34, 0], "out"]],
      L: [[0, hipLoad.L], [.04, liftLowArm(hipLoad.L)], [.1, [26, 6, -34, 72]], [.2, [62, 26, -30, 72]], [.32, [80, 50, -20, 56]], [.44, [58, 78, -4, 38]]],
      lw: [[0, hipLoad.lw], [.22, [24, -16, 0]], [.45, [10, -24, 0]]],
      rf: [[0, [16, -16]], [.4, [14, -18]], [.5, [34, -2]]],
      lf: [[0, [14, -16]], [.24, [6, -26]]],
      rc: [[0, [-2, 0]], [.28, [4, 4]], [ideal, [15, 5]]],
      lc: [[0, [0, 4]], [.28, [5, 4]]],
      ll: [[0, [10, 5, 6, 32]], [floaterClock.liftoff, [-10, 4, 4, 9]], [.32, [-22, 7, 5, 34]], [.48, [-24, 9, 6, 62]]],
      la: [[0, [0, 0]], [floaterClock.liftoff, [36, 0]], [.42, [44, 0]]],
      rl: [[0, [16, 5, 6, 34]], [floaterClock.liftoff, [52, 6, 6, 72]], [.3, [84, 5, 6, 82]], [.47, [80, 6, 6, 58]]],
      ra: [[0, [0, 0]], [floaterClock.liftoff, [12, 0]], [.45, [30, 0]]]
    }
  });
  const runningShotHandMotion4 = buildRunningShotHandMotion(persona, floaterClock, {
    name: "floater early",
    on: "L",
    ball: [heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(.36, "r"), heldBallKey(floaterClock.dur - .05, "r")],
    steps: [createScriptedStep("R", 0, .09, -3, 12, 4, 5), createScriptedStep("L", .03, .2, 5, 20, 0, 15, 42)],
    face: "focus",
    score: {
      hip: [[0, [-2, -9, 0]], [.066, [-2, -10.5, 0], "out"], [floaterClock.liftoff, [-1, 2, 2], runningLiftCurve], [.3, [-2, 0, 3]], [.52, [-2, 0, 1]]],
      pel: [[0, [15, 6, -4]], [.08, [12, 12, -6]], [.18, [2, 16, -8]], [.32, [-3, 16, -12]], [.45, [-3, 18, -11]]],
      sp: [[0, [10, -4, 0]], [.09, [9, -14, 2]], [.2, [0, -20, 4]], [.32, [-6, -16, 5]], [.435, [-2, 6, 8]]],
      hd: [[0, [0, 0, 0]], [.28, [-6, 0, 10]], [.46, [-9, 0, 11]]],
      R: [[0, offsetChannels(bellyLoad.R, 10)], [.08, offsetChannels(chestLoad.R, 6)], [.18, offsetChannels(highSet.R, -42, 8, 0, 34)], [.27, highSet.R, "out"], [.35, offsetChannels(highSet.R, 6, 0, 0, -4)], [ideal, [142, 42, -2, 20], "whip"], [.49, [154, 40, -2, 8], "out"]],
      rw: [[0, bellyLoad.rw], [.2, [84, -46, 0]], [.36, [88, -58, 0]], [ideal, [80, -36, 0], "whip"], [.5, [80, 44, 0], "out"]],
      L: [[0, bellyLoad.L], [.04, liftLowArm(bellyLoad.L)], [.09, chestLoad.L], [.2, [88, 8, -34, 84]], [.3, [100, 8, -34, 72]], [ideal, [74, 40, -20, 74]]],
      lw: [[0, bellyLoad.lw], [.3, [0, -22, 2]], [.5, [20, -10, 0]]],
      rf: [[0, [16, -16]], [.4, [8, -20]], [.5, [22, -4]]],
      lf: [[0, [14, -16]], [.34, [4, -26]]],
      rc: [[0, [0, 0]], [.26, [8, 4]], [ideal, [13, 4]]],
      lc: [[0, [0, 3]], [.28, [8, 4]]],
      rl: [[0, [10, 5, 6, 30]], [floaterClock.liftoff, [-6, 6, 6, 9]], [.32, [-8, 14, 8, 22]], [.5, [-4, 16, 8, 34]]],
      ra: [[0, [0, 0]], [floaterClock.liftoff, [36, 0]], [.42, [38, 0]]],
      ll: [[0, [16, 5, 4, 34]], [floaterClock.liftoff, [54, -2, 0, 76]], [.3, [72, -8, -8, 100]], [.47, [62, -6, -6, 96]]],
      la: [[0, [0, 0]], [floaterClock.liftoff, [16, 0]], [.45, [26, 0]]]
    }
  });
  const apply = value3 => motionSmoothstep(3, 4.2, value3.speed);
  const apply2 = value3 => (value3.foot >= 0 && value3.foot < .5 ? 1.7 : .5) * value2;
  const apply3 = value3 => motionSmoothstep(1.6, .9, value3.oppDist) * (1 - value3.oppBack);
  return runningShotVariants(persona, floaterClock, [["floater", layupMarkers.tall, runningShotHandMotion, () => 1.2], ["floater tuck", layupMarkers.tuck, runningShotHandMotion, () => 1], ["floater on", layupMarkers.split, runningShotHandMotion, value3 => .1 + 1.4 * apply(value3)], ["floater lamp", layupMarkers.tall2, runningShotHandMotion3, value3 => .4 + .8 * persona.style.flair + .8 * value3.oppBack], ["floater lamp on", layupMarkers.split2, runningShotHandMotion3, value3 => .1 + (.6 + .8 * persona.style.flair) * apply(value3)], ["floater stop", layupMarkers.power, runningShotHandMotion2, value3 => .7 + 1.2 * apply3(value3)], ["floater step", layupMarkers.step, runningShotHandMotion2, value3 => .4 + .8 * apply3(value3)], ["floater early", layupMarkers.goofyTall, runningShotHandMotion4, apply2], ["floater early on", layupMarkers.goofySplit, runningShotHandMotion4, value3 => apply2(value3) * (.1 + 1.2 * apply(value3))]]);
}
// Pair three authored arm and grip sequences with seven takeoffs, weighting the hop and cross-body variants by speed and defender distance.
function buildHookShotVariants(persona) {
  const tumbleweedMultiplier = persona.def.id === "tumbleweed" ? 1.25 : 1;
  const idealReleaseAt = hookClock.ideal;
  const standardHookHands = buildRunningShotHandMotion(persona, hookClock, {
    name: "hook",
    on: "R",
    ball: [heldBallKey(0, "r2", {
      m: [.7, .5, .3]
    }), heldBallKey(.1, "r"), heldBallKey(hookClock.dur - .05, "r")],
    steps: [createScriptedStep("L", 0, .1, 7, 9, 26, 4), createScriptedStep("R", .06, .24, -4, 14, 0, 12, 40)],
    face: "grit",
    score: {
      hip: [[0, [3, -10, -2]], [.088, [4, -13, 0], "out"], [hookClock.liftoff, [2, 2, 1], runningLiftCurve], [.34, [2, 0, 1]], [.5, [-1, 0, 1]]],
      pel: [[0, [14, 10, 3]], [.1, [14, 12, 2]], [.21, [3, 8, -6]], [.34, [-2, 4, -10 * tumbleweedMultiplier]], [idealReleaseAt, [-3, 10, 4]]],
      sp: [[0, [11, 8, 3]], [.11, [12, 8, 4]], [.22, [1, -4, -8]], [.345, [-4, -10, -14 * tumbleweedMultiplier]], [.485, [0, 6, 8]]],
      hd: [[0, [0, 0, 0]], [.32, [-4, 0, 6]], [.5, [-6, 0, 0]]],
      R: [[0, offsetChannels(hipLoad.R, 18, 0, 0, -8)], [.09, [4, 26, 6, 82]], [.17, [6, 46, 26, 40]], [.24, [10, 78, 48, 18]], [.35, [14, 126, 60, 12]], [idealReleaseAt, [20, 168, 62, 14], "whip"], [.545, [24, 188, 62, 14], "out"]],
      rw: [[0, hipLoad.rw], [.09, [10, -20, 0]], [.19, [-70, -18, 0]], [.33, [-100, -36, 0]], [idealReleaseAt, [-96, -22, 0], "whip"], [.55, [-94, 62, 0], "out"]],
      L: [[0, hipLoad.L], [.04, liftLowArm(hipLoad.L)], [.1, [48, 44, -28, 92]], [.2, [64, 68, -24, 100]], [.35, [66, 74, -22, 98]], [.5, [48, 70, -16, 84]]],
      lw: [[0, hipLoad.lw], [.2, [40, 4, 0]], [.5, [34, 4, 0]]],
      rf: [[0, [16, -16]], [.4, [10, -20]], [.55, [32, 4]]],
      lf: [[0, [14, -16]], [.2, [54, 10]], [.55, [40, 6]]],
      rc: [[0, [-2, 0]], [.24, [2, -2]], [idealReleaseAt, [13, 0]]],
      lc: [[0, [0, 2]], [.2, [8, 5]], [.45, [6, 4]]],
      ll: [[0, [12, 5, 6, 32]], [hookClock.liftoff, [-6, 4, 4, 7]], [.34, [-10, 5, 4, 14]], [.52, [-12, 6, 4, 30]]],
      la: [[0, [0, 0]], [hookClock.liftoff, [36, 0]], [.5, [44, 0]]],
      rl: [[0, [16, 6, 6, 36]], [hookClock.liftoff, [56, 14, 8, 82]], [.34, [80, 18, 10, 100]], [.5, [68, 16, 8, 92]]],
      ra: [[0, [0, 0]], [hookClock.liftoff, [14, 0]], [.5, [24, 0]]]
    }
  });
  const hopHookHands = buildRunningShotHandMotion(persona, hookClock, {
    name: "hook hop",
    on: "R",
    ball: [heldBallKey(0, "r2", {
      m: [.9, .2, .3]
    }), heldBallKey(.36, "r"), heldBallKey(hookClock.dur - .05, "r")],
    steps: [createScriptedStep("L", 0, .09, 9.5, 5, 18, 4), createScriptedStep("R", .02, .13, -9.5, 4, 6, 5)],
    face: "focus",
    score: {
      hip: [[0, [0, -10, -1]], [.09, [1, -14, -1], "out"], [hookClock.liftoff, [1, 2, 1], runningLiftCurve], [.34, [1, 0, 1]], [.58, [0, 0, 0]]],
      pel: [[0, [14, 4, 2]], [.11, [17, 6, 4]], [.21, [2, 4, 1]], [.34, [-3, 2, -3]], [.5, [-2, 10, 5]]],
      sp: [[0, [10, 4, 0]], [.12, [13, 6, 3]], [.22, [0, 0, -3]], [.35, [-6, -6, -7]], [.49, [-1, 10, 8]]],
      hd: [[0, [0, 0, 0]], [.34, [-5, 0, 4]], [.5, [-3, 0, -6]]],
      R: [[0, chestLoad.R], [.11, offsetChannels(chestLoad.R, -8, 4)], [.21, [40, 60, 40, 124]], [.33, [52, 104, 52, 96], "out"], [.39, [48, 114, 54, 88]], [idealReleaseAt, [28, 160, 60, 26], "whip"], [.545, [26, 172, 60, 14], "out"]],
      rw: [[0, chestLoad.rw], [.2, [20, -46, 0]], [.36, [-70, -52, 0]], [idealReleaseAt, [-92, -30, 0], "whip"], [.55, [-92, 66, 0], "out"]],
      L: [[0, chestLoad.L], [.04, liftLowArm(chestLoad.L)], [.21, [70, 20, -40, 108]], [.33, [78, 44, -34, 104]], [.48, [62, 60, -24, 96]]],
      lw: [[0, chestLoad.lw], [.33, [24, 0, 0]], [.55, [34, 4, 0]]],
      rf: [[0, [16, -16]], [.42, [10, -20]], [.55, [30, 2]]],
      lf: [[0, [14, -16]], [.36, [40, 6]]],
      rc: [[0, [0, 0]], [.33, [9, 2]], [idealReleaseAt, [14, 2]]],
      lc: [[0, [0, 3]], [.3, [7, 5]]],
      ll: [[0, [14, 7, 8, 34]], [hookClock.liftoff, [2, 7, 8, 9]], [.36, [-2, 9, 9, 38]], [.56, [4, 11, 10, 60]]],
      la: [[0, [0, 0]], [hookClock.liftoff, [30, 0]], [.5, [34, 0]]],
      rl: [[0, [16, 7, 8, 36]], [hookClock.liftoff, [6, 7, 8, 12]], [.36, [20, 12, 9, 58]], [.56, [28, 14, 10, 74]]],
      ra: [[0, [0, 0]], [hookClock.liftoff, [30, 0]], [.5, [30, 0]]]
    }
  });
  const crossBodyHookHands = buildRunningShotHandMotion(persona, hookClock, {
    name: "hook across",
    on: "L",
    ball: [heldBallKey(0, "r2", {
      m: [.8, .4, .3]
    }), heldBallKey(.11, "r"), heldBallKey(hookClock.dur - .05, "r")],
    steps: [createScriptedStep("L", 0, .11, 12, 12, 24, 6), createScriptedStep("R", .08, .26, -10, 6, 0, 12, 44)],
    face: "grit",
    score: {
      hip: [[0, [-3, -10, 0]], [.088, [1, -13, 3], "out"], [hookClock.liftoff, [4, 1, 3], runningLiftCurve], [.36, [3, 0, 2]], [.58, [3, 0, 1]]],
      pel: [[0, [16, 14, -8]], [.1, [14, 14, 2]], [.21, [4, 8, 10]], [.36, [0, 6, 17]], [.5, [0, 12, 21]]],
      sp: [[0, [12, 6, -4]], [.11, [11, 2, -4]], [.22, [2, -10, -6]], [.36, [-3, -12, -4]], [.49, [2, 6, 10]]],
      hd: [[0, [0, 0, 0]], [.3, [-3, 0, -6]], [.5, [-5, 0, -14]]],
      R: [[0, offsetChannels(bellyLoad.R, 0, 6)], [.1, [16, 34, 14, 84]], [.2, [20, 70, 40, 46]], [.34, [30, 108, 56, 30]], [idealReleaseAt, [44, 146, 58, 18], "whip"], [.545, [52, 162, 54, 14], "out"]],
      rw: [[0, bellyLoad.rw], [.1, [-10, -20, 0]], [.22, [-80, -24, 0]], [.36, [-94, -38, 0]], [idealReleaseAt, [-86, -24, 0], "whip"], [.55, [-84, 60, 0], "out"]],
      L: [[0, bellyLoad.L], [.04, liftLowArm(bellyLoad.L)], [.1, [54, 30, -30, 96]], [.22, [70, 58, -26, 84]], [.38, [62, 78, -14, 62]], [.54, [46, 88, -4, 42]]],
      lw: [[0, bellyLoad.lw], [.24, [36, 0, 0]], [.55, [16, -16, 0]]],
      rf: [[0, [16, -16]], [.4, [10, -20]], [.55, [30, 2]]],
      lf: [[0, [14, -16]], [.24, [30, 0]], [.5, [12, -14]]],
      rc: [[0, [0, 0]], [.24, [3, -1]], [idealReleaseAt, [13, 3]]],
      lc: [[0, [0, 3]], [.24, [6, 3]]],
      ll: [[0, [16, 5, 6, 36]], [hookClock.liftoff, [-4, 2, 4, 8]], [.36, [-6, -4, 4, 12]], [.56, [-2, -6, 4, 22]]],
      la: [[0, [0, 0]], [hookClock.liftoff, [36, 0]], [.5, [42, 0]]],
      rl: [[0, [12, 8, 8, 36]], [hookClock.liftoff, [14, 26, 14, 46]], [.36, [8, 44, 18, 48]], [.54, [2, 48, 18, 42]]],
      ra: [[0, [0, 0]], [hookClock.liftoff, [26, 0]], [.5, [40, 0]]]
    }
  });
  const slowApproachWeight = value => motionSmoothstep(2.5, 1, value.speed);
  const closeDefenderWeight = value => motionSmoothstep(1.2, .7, value.oppDist);
  return runningShotVariants(persona, hookClock, [["hook", hookMarker, standardHookHands, value => tumbleweedMultiplier * (1.2 + .4 * value.fire), {
    trunk: .4
  }], ["hook knee", layupMarkers.tall, standardHookHands, () => tumbleweedMultiplier], ["hook knee high", layupMarkers.tuck2, standardHookHands, value => tumbleweedMultiplier * (.5 + .8 * value.fire)], ["hook hop", layupMarkers.power, hopHookHands, value => .3 + slowApproachWeight(value) * (.8 + closeDefenderWeight(value)), {
    own: .16
  }], ["hook short", {
    ...hookMarker,
    from: 2.95
  }, hopHookHands, value => .3 + slowApproachWeight(value) * (.5 + closeDefenderWeight(value)), {
    trunk: .5,
    own: .16
  }], ["hook across", layupMarkers.tuck, crossBodyHookHands, value => .4 + 1.6 * (1 - slowApproachWeight(value))], ["hook across on", layupMarkers.tall2, crossBodyHookHands, value => .3 + 1.2 * (1 - slowApproachWeight(value))]]);
}

export { buildHookShotVariants, floaters }
