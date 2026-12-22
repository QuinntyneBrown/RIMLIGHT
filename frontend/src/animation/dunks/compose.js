// Takeoff, finish and release pose recipes. See issues 068.

import { keyframe, motionClamp, motionSmoothstep, unchangedChannel } from '../../motion/decoder.js'
import { finishStyle } from './style.js'
import { tuningAir } from '../../match/attributes.js'
import { dunks } from '../../catalog/moves.js'
import { gravityMetersPerSecondSquared } from '../../catalog/rules.js'
import { blendDunkLegs, chooseRise, unwindArmAngles } from './footwork.js'
import { compileBallPath, heldBallKey } from '../poses.js'
import { bounceLoop } from '../dribbling/patterns.js'
import { finishStarts, highFinishStarts } from './keys.js'

const takeoffFootWeight = (foot, target) => foot < 0 ? .4 : .1 + 2 * motionSmoothstep(.3, .1, Math.abs((foot - target + 1.5) % 1 - .5));
const gatherWeights = [value => takeoffFootWeight(value.foot, .85), (first, second) => (first.foot < 0 ? 3 : .3 + 2 * motionSmoothstep(6.5, 2.5, first.speed)) * (finishStyle(second) === "mass" ? 1.7 : 1), value => takeoffFootWeight(value.foot, .35)];
const finishVariantId = (name, recipe) => recipe.turn === 90 ? `${name}:left` : name;
const finishLiftoff = finish => finish.tier === undefined ? tuningAir.oopLift : finish.id === "glass" ? dunks.find(record => record.id === "glass").liftoff : dunks[0].liftoff;
const isHighTierFinish = finish => (finish.tier ?? 9) >= 3;
// Assemble the dunk or alley-oop from gather through landing, converting fractional hang keys to seconds after contact and resolving each hand’s grip and release independently.
function buildFinishMove(finish, recipe, variant, persona) {
  const liftoff = finishLiftoff(finish);
  const highTier = isHighTierFinish(finish);
  const windupDelay = highTier ? .02 : 0;
  const apex = finish.contact - Math.min((finish.contact - liftoff) * tuningAir.diveMost, Math.sqrt(2 * finish.rise / (gravityMetersPerSecondSquared * tuningAir.dive)));
  const timing = {
    L: liftoff,
    A: .24,
    M: Math.max(apex, .32),
    K: Math.max(finish.contact - .22 + windupDelay, .37),
    S: finish.contact - .155 + windupDelay * .5,
    T: finish.contact - .09,
    C: finish.contact,
    O: finish.contact + finish.hang,
    F: finish.dur - .07,
    D: finish.dur
  };
  const hangTime = value => timing.C + value * finish.hang;
  const turn = recipe.turn ?? 0;
  const fullTurn2 = 360 * Math.round((turn + 80) / 360);
  const flip = recipe.flip ?? 0;
  const twoHands = finish.hands === 2;
  const orientPelvisKeys = items => items.map(item2 => {
    if (!item2.pose.pel) {
      return item2;
    }
    const [pel, pel2, pel3] = item2.pose.pel;
    const value = motionSmoothstep(hangTime(.7), timing.F - .08, item2.t);
    return {
      ...item2,
      pose: {
        ...item2.pose,
        pel: [pel + flip, turn ? value < 1 ? pel2 + turn + (fullTurn2 - turn) * value : fullTurn2 : pel2, pel3]
      }
    };
  });
  const unwrapWindupKeys = items => recipe.wind ? items.map(item2 => {
    if (!item2.pose.R) {
      return item2;
    }
    const [value, value2, value3, value4] = item2.pose.R;
    return {
      ...item2,
      pose: {
        ...item2.pose,
        R: [...unwindArmAngles(value, value2, item2.t > timing.O), value3, value4]
      }
    };
  }) : items;
  const timeGripInterval = value => value && [hangTime(value[0]), hangTime(value[1])];
  const [leftGrip, rightGrip] = recipe.hang.grip ?? [twoHands ? [0, 1] : null, [0, 1]];
  const bothGripToEnd = leftGrip?.[1] === 1 && rightGrip?.[1] === 1;
  const buildHangingArmKey = (first, second) => keyframe(hangTime(first), {
    ...(rightGrip && first <= rightGrip[1] ? {
      R: [154, 10, 0, second]
    } : {}),
    ...(twoHands && leftGrip && first <= leftGrip[1] ? {
      L: [154, 10, 0, second]
    } : {})
  });
  const rimLeadAndClearance = highTier ? finish.contact > 1.15 ? [.125, .75] : [.14, .5] : [1, 0];
  const rimSettings = {
    lead: .17,
    over: .3,
    ...recipe.rim
  };
  const rimMotion = {
    contact: timing.C,
    off: timing.O,
    free: motionClamp(timing.F - timing.O - .05, .12, .34),
    hands: finish.hands,
    swing: recipe.hang.swing * (highTier ? 1.25 : 1),
    ...rimSettings,
    lead: rimSettings.lead > .17 ? rimSettings.lead : Math.min(rimSettings.lead, rimLeadAndClearance[0]),
    over: Math.max(rimSettings.over, rimLeadAndClearance[1]),
    ...(recipe.hang.pull ? {
      pull: recipe.hang.pull.map(([item2, item3]) => [hangTime(item2), item3])
    } : {}),
    ...(recipe.hang.grip ? {
      grip: [timeGripInterval(leftGrip), timeGripInterval(rightGrip)]
    } : {})
  };
  const landingTailKeys = recipe.land?.tail?.(timing) ?? [];
  const baseBallKeys = (recipe.ball ?? (() => twoHands ? [heldBallKey(0, "r2"), heldBallKey(timing.D, "r2")] : [heldBallKey(0, "r2"), heldBallKey(highTier ? .36 : .26, "r"), heldBallKey(timing.D, "r")]))(timing);
  const gatherBallKeys = highTier && recipe.g !== 1 && !recipe.start && baseBallKeys[0].by === "r2" ? [heldBallKey(0, "r"), ...(baseBallKeys[1]?.by === "r" && baseBallKeys[1].t < .3 ? [] : [heldBallKey(.13, "r2")]), ...baseBallKeys.slice(1)] : baseBallKeys;
  const freeArmTiming = {
    ...timing,
    A: motionClamp((gatherBallKeys.find(item2 => item2.by === "r")?.t ?? 0) - .02, timing.A, timing.S - .16)
  };
  const hangBodyKeys = recipe.hang.body(timing);
  const hangStartByChannel = new Map();
  for (const hangBodyKey of hangBodyKeys) {
    for (const item of Object.keys(hangBodyKey.pose)) {
      if (item !== "pel") {
        hangStartByChannel.set(item, Math.min(hangBodyKey.t, hangStartByChannel.get(item) ?? 1 / 0));
      }
    }
  }
  const trimOverlapWithHang = items => items.map(item2 => item2.t < timing.C + .03 ? item2 : {
    ...item2,
    pose: Object.fromEntries(Object.entries(item2.pose).filter(([item3]) => item2.t < (hangStartByChannel.get(item3) ?? 1 / 0) - .06))
  });
  const descentKeys = recipe.down(timing, bothGripToEnd ? 2 : 1);
  const skippedRightArmKey = rightGrip && rightGrip[1] < 1 ? descentKeys.find(item2 => item2.pose.R) : null;
  const landing = recipe.land;
  const authoredClip = bounceLoop(finishVariantId(finish.id, recipe), finish.dur + (landing ? Math.max(0, (landingTailKeys[landingTailKeys.length - 1]?.t ?? 0) - finish.dur) : 0), () => [...(recipe.start ? recipe.start.keys(timing) : highTier ? highFinishStarts[recipe.g] : finishStarts[recipe.g][Math.floor(variant / 3) % 2]), keyframe(timing.K, {
    hip: [unchangedChannel, unchangedChannel, -5]
  }), keyframe(timing.C, {
    hip: [unchangedChannel, unchangedChannel, -11]
  }), keyframe(hangTime(.4), {
    hip: [unchangedChannel, unchangedChannel, 0]
  }), ...trimOverlapWithHang(recipe.main(timing)), ...trimOverlapWithHang(recipe.legs(timing)), ...(twoHands ? [] : (recipe.hang.free ?? recipe.arm)?.(freeArmTiming) ?? []), ...orientPelvisKeys(hangBodyKeys), ...(twoHands && bothGripToEnd ? [] : recipe.hang.arm(timing)), ...unwrapWindupKeys([buildHangingArmKey(.36, 16), buildHangingArmKey(1, 12)]), ...unwrapWindupKeys(orientPelvisKeys(descentKeys.filter(item2 => item2 !== skippedRightArmKey)).map(item2 => landing?.hands ? {
    ...item2,
    pose: {
      pel: item2.pose.pel,
      sp: item2.pose.sp,
      hd: item2.pose.hd,
      look: item2.pose.look
    }
  } : item2)), ...unwrapWindupKeys(landing?.hands?.(timing) ?? []), ...(landing ? [...landing.legs(timing), ...orientPelvisKeys([keyframe(timing.F, landing.at), keyframe(timing.D, landing.floor)]), ...unwrapWindupKeys(orientPelvisKeys(landingTailKeys))] : [keyframe(timing.O + (timing.F - timing.O) * .5, {
    ll: [40, 10, 6, 52],
    rl: [30, 11, 6, 46],
    la: [10, 0],
    ra: [14, 0]
  }), ...orientPelvisKeys([keyframe(timing.F, {
    hip: [0, -5, 0],
    pel: [8, 0, 0],
    sp: [10, 0, 0],
    hd: [0, 0, 0]
  })])])]);
  return {
    ...blendDunkLegs(authoredClip.name, authoredClip, {
      L: liftoff,
      A: timing.A,
      C: timing.C,
      O: timing.O,
      F: timing.F,
      D: timing.D,
      rise: chooseRise(persona, recipe.g, variant, highTier),
      drop: recipe.drop,
      ...(landing ? {
        on: landing.on,
        back: landing.back
      } : {}),
      yaw: turn ? fullTurn2 : 0,
      pitch: flip,
      deep: (highTier ? .62 : .15) * (1 - .6 * motionSmoothstep(1.95, 2.15, persona.def.body.height)),
      legs: recipe.real?.[0] ?? (finish.tier === 1 ? .7 : 0),
      trunk: recipe.real?.[1] ?? (finish.tier === 1 ? .3 : 0),
      sink: (.55 + .45 * persona.style.heavy) * (highTier ? 1.15 : .85)
    }),
    track: compileBallPath(gatherBallKeys),
    rim: rimMotion,
    planted: true,
    sets: turn % 360 ? 18 : 9,
    leaves: liftoff,
    vary: {
      pose: .7,
      time: turn || flip || recipe.reach ? .3 : .7
    },
    rise: landing ? landing.rise : 8,
    ...(landing ? {
      drawn: timing.F + .1
    } : {}),
    suits: gatherWeights[recipe.g],
    live: .4,
    ...(recipe.reach ? {
      reach: recipe.reach
    } : {}),
    beats: [liftoff, timing.F],
    face: recipe.face?.(timing) ?? [[0, "grit"], [timing.C - .08, "shout"], [timing.O, "grin"]]
  };
}

export { buildFinishMove, finishVariantId }
