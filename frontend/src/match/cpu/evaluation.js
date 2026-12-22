// Per-athlete step and shot assessment. See issues 023, 030, 037.

import { attackHoopX, distanceToHoop, duelStrength, effectiveRating, hasBigAir, hasUnlimitedTurbo, isFrozen, isStanding, playerDistance } from '../context.js'
import { athleteActions, ballModes, courtDimensions, teamSize } from '../../catalog/rules.js'
import { scoringBonus } from '../possession.js'
import { clamp, lengthXZ, lerp, saturate, smoothstep } from '../math.js'
import { tuningBy, tuningContest, tuningDunk, tuningLayup, tuningShoot } from '../attributes.js'
import { jumpShots, shotIndex } from '../../catalog/moves.js'
import { applyReleaseGrade, assistSource, contestPenalty, contestWeight, gradeRelease, passAccuracy, shotSkill } from '../actions/shoot.js'
import { canSprint, skillForAthlete } from './steering.js'
import { passRisk } from '../actions/pass.js'

const occupiedDefender = athlete => !isStanding(athlete) || athlete.stun > 0 || athlete.act === athleteActions.Steal || athlete.act === athleteActions.Shove || athlete.act === athleteActions.Block || athlete.act === athleteActions.Fumble;
function basketValue(context, team, deep, dunk = false) {
  const {
    rules
  } = context.cfg;
  const value = context.s.score[team];
  const value2 = context.s.score[1 - team];
  const value3 = (deep ? 2 : 1) + scoringBonus(context, team, dunk);
  const maxValue = Math.max(rules.target - value, rules.winByTwo ? value2 + 2 - value : 1);
  if (!rules.practice && maxValue < value3) {
    return maxValue + .15;
  }
  return value3;
}
function ballFocus(context) {
  const ball = context.s.ball;
  return context.s.athletes[Math.max(0, ball.mode === ballModes.Held ? ball.owner : ball.to >= 0 ? ball.to : ball.from)];
}
const speedToward = (runner, target, distance) => ((target.x - runner.x) * runner.vx + (target.z - runner.z) * runner.vz) / (distance || 1);
function forecastContest(context, athlete, player, leadTime) {
  const value = attackHoopX(player) - athlete.x;
  const value2 = -athlete.z;
  const value3 = lengthXZ(value, value2) || 1;
  let result = -1;
  let ratio = 1 / 0;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const athlete2 = context.s.athletes[index];
    const value4 = playerDistance(athlete, athlete2);
    const value5 = value4 - .2 * speedToward(athlete2, athlete, value4);
    if (isStanding(athlete2) && value5 < ratio) {
      ratio = value5;
      result = index;
    }
  }
  let result2 = 0;
  for (let index2 = player.opp; index2 < player.opp + teamSize; index2++) {
    const point = context.s.athletes[index2];
    const player2 = context.men[index2];
    const value6 = playerDistance(athlete, point);
    if (value6 > 6 || !isStanding(point)) {
      continue;
    }
    const value7 = index2 === result ? value6 - leadTime : value6;
    const value8 = index2 === result ? value7 - clamp(value7 - .95, 0, 2.1 + .1 * Math.max(0, speedToward(point, athlete, value6))) : value7;
    const value9 = 1 - smoothstep(tuningContest.full * player2.fx.contestRange, tuningContest.range * player2.fx.contestRange, value8);
    if (value9 <= 0) {
      continue;
    }
    const ratio2 = ((point.x - athlete.x) * value + (point.z - athlete.z) * value2) / (value3 * (value6 || 1));
    const value10 = clamp((player2.reach - player.reach) * tuningContest.tall, tuningContest.tallMin, tuningContest.tallMax);
    const value11 = saturate((occupiedDefender(point) ? .4 : .6) + .3 * effectiveRating(context, index2, "swat") + value10);
    result2 = Math.max(result2, value9 * value11 * lerp(tuningContest.behind, 1, smoothstep(tuningContest.side[0], tuningContest.side[1], ratio2)));
  }
  return result2;
}
const contestLead = .22;
const closeoutWeight = .65;
const aiJumper = shotIndex("jumper");
const aiFade = shotIndex("fade");
const aiFloater = shotIndex("floater");
const aiHook = shotIndex("hook");
const timingError = (time, rating) => time * lerp(1.45, .65, saturate(rating));
const releaseSamples = [.1, .32, .55, .81, 1.15, 1.73];
function expectedTimingBonus(context, player, timing, baseline, distance) {
  let sum = 0;
  for (let index = 0; index < releaseSamples.length; index++) {
    gradeRelease(context, player, distance > courtDimensions.arcR, releaseSamples[index] * timing);
    sum += applyReleaseGrade(baseline, distance) - baseline;
  }
  return sum / releaseSamples.length;
}
const expectedShotAccuracy = (variant, accuracy, pressure, weight) => saturate((accuracy + jumpShots[variant].acc) * contestPenalty(pressure, jumpShots[variant].contest * weight) * (1 - .35 * jumpShots[variant].contest * pressure * pressure * pressure));
const plantedForShot = (player, athlete) => athlete.vx * athlete.vx + athlete.vz * athlete.vz < player.fx.setSpeed * player.fx.setSpeed + .4;
const shotAssessment = {
  on: false
};
// Combine six fixed timing samples with perceived pressure, record whether a fade beats the jumper, and credit a miss with 22% of the inside scoring value.
function evaluateJumper(context, athlete, delay = 0, passer = assistSource(context, athlete)) {
  const player = context.men[athlete.id];
  const distance = distanceToHoop(player, athlete);
  const deep = distance > courtDimensions.arcR;
  const difficulty = skillForAthlete(context, player);
  const pressure = forecastContest(context, athlete, player, delay) * difficulty.eyes;
  const skill = shotSkill(context, athlete.id, distance, true);
  const passBonus = passAccuracy(context, passer);
  const timingBonus = expectedTimingBonus(context, player, timingError(difficulty.timing * closeoutWeight, effectiveRating(context, athlete.id, deep ? "deep" : "shoot")), skill + passBonus, distance) + passBonus;
  const adjustedAccuracy = skill + timingBonus;
  const contestSensitivity = contestWeight(context, athlete.id, deep);
  const shotVariant = speedToHoop(player, athlete) > tuningShoot.floaterMoving && distance > tuningShoot.floaterFrom && distance < tuningShoot.floaterTo ? aiFloater : (player.def.pos === "BIG" || player.fx.hookAcc > 0) && distance < tuningShoot.hookTo && distance > tuningLayup.close ? aiHook : aiJumper;
  let makeProbability = expectedShotAccuracy(shotVariant, adjustedAccuracy + (shotVariant === aiHook ? player.fx.hookAcc : 0), pressure, contestSensitivity);
  shotAssessment.on = false;
  if (shotVariant === aiJumper && distance < courtDimensions.arcR && player.stats.shoot > 58) {
    const value = expectedShotAccuracy(aiFade, shotSkill(context, athlete.id, distance, false) + timingBonus, pressure, contestSensitivity);
    if (value > makeProbability) {
      makeProbability = value;
      shotAssessment.on = true;
    }
  }
  return makeProbability * basketValue(context, player.team, deep) + (1 - makeProbability) * contestLead * basketValue(context, player.team, false);
}
function laneOpenness(context, athlete, player) {
  const value = attackHoopX(player) - athlete.x;
  const value2 = -athlete.z;
  const value3 = lengthXZ(value, value2) || 1;
  let result = 0;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const point = context.s.athletes[index];
    if (!isStanding(point)) {
      continue;
    }
    const ratio = ((point.x - athlete.x) * value + (point.z - athlete.z) * value2) / value3;
    if (ratio < .15 || ratio > value3 + .8) {
      continue;
    }
    const ratio2 = Math.abs((point.x - athlete.x) * value2 - (point.z - athlete.z) * value) / value3;
    result = Math.max(result, saturate(1.5 - ratio2) * (ratio < 3 ? 1 : .65) * (occupiedDefender(point) || isFrozen(context, context.men[index].team) ? .35 : 1));
  }
  return 1 - result;
}
function rimProtection(context, player) {
  let result = 0;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const point = context.s.athletes[index];
    if (!occupiedDefender(point) && !isFrozen(context, context.men[index].team)) {
      result = Math.max(result, effectiveRating(context, index, "swat") * saturate(1 - lengthXZ(point.x - attackHoopX(player), point.z) / 4));
    }
  }
  return result * skillForAthlete(context, player).eyes;
}
function evaluateFinish(context, athlete, player, pressure, passer = assistSource(context, athlete)) {
  const value = effectiveRating(context, athlete.id, "dunk");
  const value2 = (tuningBy(tuningLayup.chance, (effectiveRating(context, athlete.id, "shoot") + value) / 2) + passAccuracy(context, passer)) * lerp(1, tuningLayup.worst, pressure);
  const value3 = hasBigAir(context, player.team);
  const value4 = hasUnlimitedTurbo(context, player.team) ? 1 : saturate((player.stats.dunk - tuningDunk.earned - tuningDunk.crowd * pressure) / 12 + .5);
  const value5 = value4 > 0 && canSprint(context, athlete, .1) ? tuningDunk.chance - pressure * (value3 ? .4 : 1) * (.75 - .35 * value - .15 * saturate(duelStrength(context, athlete.id))) : 0;
  const value6 = basketValue(context, player.team, false);
  const apply = (first, second) => first * second + (1 - first) * contestLead * value6;
  const value7 = apply(value2, value6);
  return Math.max(value7, lerp(value7, apply(value5, basketValue(context, player.team, false, true)), value4));
}
function frontDefender(context, athlete, player, range) {
  const value = attackHoopX(player) - athlete.x;
  const value2 = -athlete.z;
  const value3 = lengthXZ(value, value2) || 1;
  let nearest = -1;
  let distance = range;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const point = context.s.athletes[index];
    const value4 = playerDistance(athlete, point);
    if (value4 < distance && isStanding(point) && ((point.x - athlete.x) * value + (point.z - athlete.z) * value2) / (value3 * value4 + 1e-6) > .25) {
      distance = value4;
      nearest = index;
    }
  }
  return nearest;
}
const skillBias = (context, player) => .2 * Math.max(0, skillForAthlete(context, player).wit - .77);
function evaluateDrive(context, athlete, player) {
  const defender = frontDefender(context, athlete, player, 2.6);
  let result = .45 + skillBias(context, player) + .17 * effectiveRating(context, athlete.id, "dunk") + .1 * laneOpenness(context, athlete, player) - .18 * rimProtection(context, player) + (canSprint(context, athlete, .25) ? .01 : -.02);
  if (defender >= 0) {
    result += .04 * (effectiveRating(context, athlete.id, "handle") - effectiveRating(context, defender, "lock")) + .15 * (duelStrength(context, athlete.id) - duelStrength(context, defender));
  }
  return result * basketValue(context, player.team, false, hasBigAir(context, player.team));
}
function evaluateLob(context, receiver) {
  const player = context.men[receiver];
  const athlete = context.s.athletes[receiver];
  const value = saturate(speedToHoop(player, athlete) / 4) * laneOpenness(context, athlete, player);
  return (.17 + skillBias(context, player) + .55 * effectiveRating(context, receiver, "dunk") + .08 * value - .25 * rimProtection(context, player)) * basketValue(context, player.team, false, true);
}
function estimatePassRisk(context, passer, receiver) {
  const player = context.men[passer.id];
  let result = 0;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    result = Math.max(result, effectiveRating(context, index, "lock"));
  }
  const value = saturate((playerDistance(passer, receiver) - 3.5) / 6);
  return clamp(.01 + (.03 + .2 * passRisk(context, passer, receiver)) * skillForAthlete(context, player).eyes * (.35 + value) * (.5 + .8 * result) * (1.35 - .55 * effectiveRating(context, passer.id, "dish")), 0, .6);
}
function receiverValue(context, passer, receiver) {
  const player = context.men[receiver.id];
  const value = distanceToHoop(player, receiver);
  const value2 = value < 8.6 ? evaluateJumper(context, receiver, playerDistance(passer, receiver) * .26, passer.id) : 0;
  const value3 = value < 3 ? evaluateFinish(context, receiver, player, Math.max(rimProtection(context, player), 1 - laneOpenness(context, receiver, player)), passer.id) : value < 9 ? evaluateDrive(context, receiver, player) : 0;
  return Math.max(value2, value3);
}
function distanceToLane(player, athlete, x, z) {
  const value = attackHoopX(player) - athlete.x;
  const value2 = -athlete.z;
  const value3 = value * value + value2 * value2 || 1;
  const ratio = ((x - athlete.x) * value + (z - athlete.z) * value2) / value3;
  if (ratio < 0) {
    return 1 / 0;
  }
  return lengthXZ(athlete.x + value * Math.min(1, ratio) - x, athlete.z + value2 * Math.min(1, ratio) - z);
}
function speedToHoop(player, athlete) {
  const value = attackHoopX(player) - athlete.x;
  const value2 = -athlete.z;
  return (athlete.vx * value + athlete.vz * value2) / (lengthXZ(value, value2) || 1);
}

export { ballFocus, basketValue, distanceToLane, estimatePassRisk, evaluateDrive, evaluateFinish, evaluateJumper, evaluateLob, frontDefender, laneOpenness, occupiedDefender, plantedForShot, receiverValue, rimProtection, shotAssessment, speedToHoop, timingError }
