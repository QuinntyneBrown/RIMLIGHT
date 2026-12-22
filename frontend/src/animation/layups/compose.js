// Takeoff, finish and release pose recipes. See issues 068.

import { layups } from '../../catalog/moves.js'
import { playingArmPose } from '../dribbling/patterns.js'
import { motionLerp } from '../../motion/decoder.js'
import { createScriptedStep } from '../steps.js'
import { buildShotExits } from '../shots/exits.js'
import layupLegPoses from '../../data/animation/layups/compose/layupLegPoses.json' with {type:'json'}

const layupClocks = Object.fromEntries(layups.map(record => [record.id, record]));
const layupRightArm = playingArmPose.R;
const layupLeftArm = playingArmPose.L;
const layupLiftCurve = [1.4, 1.7];
function layupLegKeys(legs, side, clock, scale) {
  const items = layupLegPoses[legs];
  const apply = value => motionLerp(clock.liftoff, clock.dur - .07, value);
  const apply2 = value => [value[0] > 40 ? 40 + (value[0] - 40) * scale : value[0], value[1], value[2], value[3]];
  const apply3 = value => [[0, [14, 5, 6, 32]], ...items.map(item => [apply(item[0]), apply2(item[value])])];
  const apply4 = value => [[0, [0, 0]], ...items.map(item => [apply(item[0]), [item[value], 0]])];
  if (side === "R") {
    return {
      rl: apply3(1),
      ll: apply3(2),
      ra: apply4(3),
      la: apply4(4)
    };
  }
  return {
    ll: apply3(1),
    rl: apply3(2),
    la: apply4(3),
    ra: apply4(4)
  };
}
const layupSteps = (side, width = 3, lift = 18) => side === "R" ? [createScriptedStep("L", 0, .09, width, 12, 0, 5), createScriptedStep("R", .02, .2, -width - 1, 21, 0, lift, 42)] : [createScriptedStep("R", 0, .09, -width, 12, 0, 5), createScriptedStep("L", .02, .2, width + 1, 21, 0, lift, 42)];
const layupHopSteps = (width, depth = 10) => [createScriptedStep("L", 0, .08, width, depth - 2, 10, 7, 20), createScriptedStep("R", .004, .088, -width, depth + 2, -6, 7, 20)];
const layupFingers = release => [[0, [16, -14]], [release - .12, [14, -18]], [release, [20, -12]], [release + .08, [46, 4]]];
const buildLayupExits = (persona, clock, scale, {
  legs,
  up,
  ...variant
}) => buildShotExits(persona, {
  ...variant,
  clock,
  off: clock.release,
  on: legs === "cycle" ? up === "R" ? "L" : "R" : up,
  ring: variant.along ? -1 : 1,
  score: {
    lf: [[0, [14, -16]], [.3, [12, -14]]],
    rf: layupFingers(clock.release),
    ...layupLegKeys(legs, up, clock, scale),
    ...variant.score
  }
});
const layupFoot = context => context.foot >= 0 && context.foot < .5 ? 1 : 0;
const defenderBehind = context => context.oppNear * context.oppBack;
const defenderAhead = context => context.oppNear * (1 - context.oppBack);
const layupSupportFingers = [[0, [20, -10, 0]], [.34, [26, -14, 0]]];

export { buildLayupExits, defenderAhead, defenderBehind, layupClocks, layupFoot, layupHopSteps, layupLeftArm, layupLiftCurve, layupRightArm, layupSteps, layupSupportFingers }
