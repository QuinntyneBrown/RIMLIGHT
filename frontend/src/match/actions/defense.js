// Challenges, falls, block windows and body contact. See issues 035.

import { tuningAir, tuningBoards, tuningBy, tuningGrip, tuningLunge, tuningMove, tuningPower, tuningShoot, tuningShoveT, tuningSpill, tuningStrip, tuningSwat, tuningVolt } from '../attributes.js'
import { bellCurve, clamp, lengthXZ, lerp, randomRange, randomUnit, saturate, yawFromDirection } from '../math.js'
import { attackHoopX, beginAction, clearAction, closestTeammate, duelStrength, effectiveRating, emitAction, emitBallAction, finishReleaseTime, horizontalSpeed, isFrozen, isStanding, jumpMultiplier, ownsBall, playerDistance, turnToward } from '../context.js'
import { athleteActions, ballModes, courtDimensions, gravityMetersPerSecondSquared, matchPhases, teamOf, teamSize } from '../../catalog/rules.js'
import { blocks, diveWindow, fumbleWindow, jumpShots, shoveWindow, skyBlock, standingBlock, stealWindow } from '../../catalog/moves.js'
import { evadingSteal, facingError, targetLunge } from './tricks.js'
import { accelerateToward, addVelocityPulse, avoidBackboard, landAthlete, movingWithInput, removeVelocityPulse, runWithInput } from '../movement.js'
import { catchBall, fumbleBall, inactivePracticeTeam, knockDown, knockLoose, releaseBall, stuffFinisher, stumble } from '../possession.js'
import { awardEnergy, resetScoringHeat, rewardStop, triggerSlowMotion } from '../energy.js'

const stealSuccess = 1;
const stealFailure = 2;
function closingSpeed(athlete, other) {
  const dx = other.x - athlete.x;
  const dz = other.z - athlete.z;
  return (athlete.vx - other.vx) * dx + (athlete.vz - other.vz) * dz > tuningStrip.rush * lengthXZ(dx, dz);
}
function beginSteal(context, athlete) {
  const ball = context.s.ball;
  const value = (ball.x - athlete.x) * Math.cos(athlete.yaw) - (ball.z - athlete.z) * Math.sin(athlete.yaw);
  beginAction(athlete, athleteActions.Steal, (ball.owner >= 0 && closingSpeed(athlete, context.s.athletes[ball.owner]) ? stealSuccess : 0) + (athlete.cdSteal > 0 ? stealFailure : 0), stealWindow.dur, value >= 0 ? 1 : -1);
  athlete.cdSteal = stealWindow.dur + stealWindow.cooldown;
  targetLunge(athlete, ball.x + ball.vx * tuningStrip.lead, ball.z + ball.vz * tuningStrip.lead, stealWindow.lunge, tuningStrip.stop);
}
function advanceSteal(context, athlete, player) {
  const ball = context.s.ball;
  removeVelocityPulse(athlete, athlete.tx - athlete.sx, athlete.tz - athlete.sz, tuningLunge.time, context.dt);
  runWithInput(context, athlete, player, context.inp[athlete.id], tuningGrip.steal);
  addVelocityPulse(athlete, athlete.tx - athlete.sx, athlete.tz - athlete.sz, tuningLunge.time);
  if (athlete.actT < stealWindow.active[1]) {
    turnToward(athlete, yawFromDirection(ball.x - athlete.x, ball.z - athlete.z), tuningMove.turnShot * tuningLunge.turn, context.dt);
  }
  avoidBackboard(context, athlete);
  if (athlete.actK === 0 && athlete.actT >= stealWindow.active[0]) {
    if (athlete.actT <= stealWindow.active[1]) {
      trySteal(context, athlete, player);
    } else {
      missSteal(context, athlete, ball.mode === ballModes.Held && teamOf(ball.owner) !== player.team ? ball.owner : -1);
    }
  }
  if (athlete.actT >= athlete.actDur) {
    clearAction(athlete);
  }
}
// On a failed roll or expiry of the 0.095–0.225 second reach window, take the longer of current and perk-scaled stun and set cooldown to the remaining action plus 2.4 seconds before emitting stealMiss.
function missSteal(context, defender, owner) {
  defender.actK = -1;
  defender.stun = Math.max(defender.stun, (stealWindow.dur - defender.actT + tuningStrip.lean) * context.men[defender.id].fx.stun);
  defender.cdSteal = stealWindow.dur - defender.actT + stealWindow.cooldown + tuningStrip.tired;
  emitAction(context, "stealMiss", defender, owner);
}
// Give evasive tricks zero steal chance and otherwise adjust lock versus handle for shielding, ball side, motion, court, perks, rush, fatigue and Deep Freeze before clamping to 0.02–0.70.
function stealChance(context, defender, handler) {
  const effects = context.men[defender.id].fx;
  const player = context.men[handler.id];
  if (evadingSteal(player, handler)) {
    return tuningStrip.evade;
  }
  let odds = tuningStrip.base + tuningStrip.skill * (effectiveRating(context, defender.id, "lock") - effectiveRating(context, handler.id, "handle"));
  if (handler.sprinting) {
    odds += tuningStrip.sprinting;
  }
  if (handler.act === athleteActions.Pump || handler.act === athleteActions.Catch) {
    odds += tuningStrip.still;
  }
  if (handler.stance) {
    odds -= tuningStrip.shield;
  }
  const offsetTowardBallHand = ((defender.x - handler.x) * Math.cos(handler.yaw) - (defender.z - handler.z) * Math.sin(handler.yaw)) * handler.hand;
  odds += offsetTowardBallHand > tuningStrip.exposedFrom ? tuningStrip.exposed : offsetTowardBallHand < -tuningStrip.acrossFrom ? -tuningStrip.across : 0;
  odds *= context.cfg.mods.slipBall;
  if (facingError(handler, defender.x, defender.z) >= effects.blindAngle) {
    odds *= effects.blindSteal;
  }
  const isStealAction = defender.act === athleteActions.Steal;
  if (isStealAction ? (defender.actVar & stealSuccess) !== 0 : closingSpeed(defender, handler)) {
    odds -= tuningStrip.rushed;
  }
  if (isStealAction && (defender.actVar & stealFailure) !== 0) {
    odds *= tuningStrip.spent;
  }
  if (isFrozen(context, context.men[defender.id].team)) {
    odds *= tuningPower.cold.hands;
  } else {
    if (isFrozen(context, player.team)) {
      odds *= tuningPower.cold.robbed;
    }
  }
  return clamp(odds, tuningStrip.min, tuningStrip.max);
}
// Check height, distance and facing before rolling for a steal, then resolve a clean win through shared possession with at least 0.3 seconds of handler stun or leave a poke loose with the defender as last touch.
function trySteal(context, defender, player) {
  const state = context.s;
  const ball = state.ball;
  if (state.phase !== matchPhases.Live || ball.mode !== ballModes.Held || teamOf(ball.owner) === player.team || inactivePracticeTeam(context, player.team)) {
    return;
  }
  const handler = state.athletes[ball.owner];
  if (handler.y > .05 || ball.y > defender.y + player.reach * tuningStrip.high || playerDistance(defender, ball) > tuningBy(tuningStrip.reach, effectiveRating(context, defender.id, "lock")) || facingError(defender, ball.x, ball.z) > tuningStrip.cone) {
    return;
  }
  if (randomUnit(state) >= stealChance(context, defender, handler)) {
    missSteal(context, defender, handler.id);
    return;
  }
  defender.actK = 1;
  if (randomUnit(state) < tuningBy(tuningStrip.clean, effectiveRating(context, defender.id, "lock"))) {
    catchBall(context, defender);
    handler.stun = Math.max(handler.stun, tuningStrip.slowed);
    emitBallAction(context, "steal", defender, handler.id, 0, 1);
    return;
  }
  const pokeAngle = yawFromDirection(defender.x - handler.x, defender.z - handler.z) + bellCurve(state) * tuningSpill.pokeWide;
  const pokeSpeed = randomRange(state, tuningSpill.poke[0], tuningSpill.poke[1]);
  knockLoose(context, defender.id, Math.sin(pokeAngle) * pokeSpeed, tuningSpill.pokeUp, Math.cos(pokeAngle) * pokeSpeed);
  if (handler.act !== athleteActions.Stumble) {
    beginAction(handler, athleteActions.Fumble, 0, fumbleWindow.dur);
  }
  emitBallAction(context, "steal", defender, handler.id, 0, 0);
}
function beginShove(context, athlete, player) {
  beginAction(athlete, athleteActions.Shove, athlete.cdShove > 0 ? 1 : 0, shoveWindow.dur);
  athlete.cdShove = shoveWindow.dur + shoveWindow.cooldown + tuningShoveT.tired;
  let result = -1;
  let seek = tuningShoveT.seek;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const point = context.s.athletes[index];
    const value = playerDistance(athlete, point) + facingError(athlete, point.x, point.z) * tuningShoveT.seekTurn - (ownsBall(context, point) ? tuningShoveT.seekBall : 0);
    if (value < seek && isStanding(point)) {
      seek = value;
      result = index;
    }
  }
  const athlete2 = result >= 0 ? context.s.athletes[result] : null;
  if (athlete2) {
    targetLunge(athlete, athlete2.x + athlete2.vx * tuningShoveT.lead, athlete2.z + athlete2.vz * tuningShoveT.lead, shoveWindow.lunge, tuningShoveT.stop);
  } else {
    targetLunge(athlete, athlete.x + Math.sin(athlete.yaw), athlete.z + Math.cos(athlete.yaw), .5, .2);
  }
}
function advanceShove(context, athlete, player) {
  removeVelocityPulse(athlete, athlete.tx - athlete.sx, athlete.tz - athlete.sz, tuningLunge.time, context.dt);
  runWithInput(context, athlete, player, context.inp[athlete.id], tuningGrip.shove);
  addVelocityPulse(athlete, athlete.tx - athlete.sx, athlete.tz - athlete.sz, tuningLunge.time);
  if (athlete.actT < shoveWindow.active[0]) {
    turnToward(athlete, yawFromDirection(athlete.tx - athlete.sx, athlete.tz - athlete.sz), tuningMove.turnShot * tuningLunge.turn, context.dt);
  }
  avoidBackboard(context, athlete);
  if (athlete.actK === 0 && athlete.actT >= shoveWindow.active[0]) {
    if (athlete.actT <= shoveWindow.active[1]) {
      tryShove(context, athlete, player);
    } else {
      athlete.actK = -1;
      athlete.stun = Math.max(athlete.stun, tuningShoveT.lean);
      emitAction(context, "shove", athlete, -1);
    }
  }
  if (athlete.act === athleteActions.Shove && athlete.actT >= athlete.actDur) {
    clearAction(athlete);
  }
}
function shoveChance(context, attacker, defender) {
  let odds = tuningShoveT.base + tuningShoveT.skill * (duelStrength(context, attacker.id) - duelStrength(context, defender.id));
  if (defender.stance) {
    odds *= tuningShoveT.braced;
  }
  if (facingError(defender, attacker.x, attacker.z) > tuningShoveT.behindFrom) {
    odds *= tuningShoveT.behind;
  }
  return saturate(odds * context.men[attacker.id].fx.shoveChance) * context.men[defender.id].fx.shoveOnMe;
}
// Emit shove for the nearest eligible opponent in the cone before rolling success, then stagger the attacker on failure or use relative power and fall resistance to knock down or stagger the target.
function tryShove(context, athlete, player) {
  const state = context.s;
  if (state.phase !== matchPhases.Live || inactivePracticeTeam(context, player.team)) {
    return;
  }
  let targetId = -1;
  let nearestDistance = tuningShoveT.reach;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const point = state.athletes[index];
    const value = playerDistance(athlete, point);
    if (value < nearestDistance && point.y < tuningShoveT.high && isStanding(point) && facingError(athlete, point.x, point.z) < tuningShoveT.cone) {
      nearestDistance = value;
      targetId = index;
    }
  }
  if (targetId < 0) {
    return;
  }
  const target = state.athletes[targetId];
  emitAction(context, "shove", athlete, targetId);
  if (randomUnit(state) >= shoveChance(context, athlete, target) * (athlete.actVar ? tuningShoveT.spent : 1)) {
    stumble(context, athlete, -1, tuningShoveT.wall);
    return;
  }
  athlete.actK = 1;
  const powerAdvantage = duelStrength(context, athlete.id) - duelStrength(context, targetId);
  const deltaX = target.x - athlete.x;
  const deltaZ = target.z - athlete.z;
  const directionLength = lengthXZ(deltaX, deltaZ) || 1;
  const stunMultiplier = player.fx.shoveStun;
  const impactStrength = saturate(tuningShoveT.power + powerAdvantage * tuningShoveT.powerLead);
  const isHardShove = impactStrength > tuningShoveT.hard;
  const pushSpeed = tuningBy(tuningShoveT.push, saturate(.5 + powerAdvantage)) * (isHardShove ? tuningShoveT.hardPush : 1);
  if ((randomUnit(state) < tuningShoveT.flat + tuningShoveT.flatSkill * powerAdvantage || isHardShove) && context.men[targetId].fx.worstFall >= 2) {
    knockDown(context, target, athleteActions.Knocked, athlete.id, impactStrength, stunMultiplier, pushSpeed);
    if (isHardShove) {
      target.big = impactStrength;
    }
  } else {
    if (ownsBall(context, target) && randomUnit(state) < tuningShoveT.loose) {
      knockLoose(context, -1, deltaX / directionLength * pushSpeed * tuningSpill.shove + bellCurve(state), tuningSpill.shoveUp, deltaZ / directionLength * pushSpeed * tuningSpill.shove + bellCurve(state));
    }
    stumble(context, target, athlete.id, impactStrength, stunMultiplier, pushSpeed);
  }
}
// Require speed of at least 3.8 units per second and 0.2–0.72 seconds until a rival finish, then check travel range before rolling for a sky block with any Lights Out bonus and storing the intercept target on success.
function canSkyBlock(context, athlete, player) {
  const state = context.s;
  const ball = state.ball;
  if (ball.mode !== ballModes.Held || teamOf(ball.owner) === player.team || horizontalSpeed(athlete) < tuningSwat.skyRun) {
    return false;
  }
  const finisher = state.athletes[ball.owner];
  const secondsToFinish = finishReleaseTime(finisher) - finisher.actT;
  if (secondsToFinish < tuningSwat.skyTime[0] || secondsToFinish > tuningSwat.skyTime[1]) {
    return false;
  }
  const hoopDeltaX = attackHoopX(context.men[finisher.id]) - finisher.tx;
  const hoopOffsetFraction = tuningSwat.front / (lengthXZ(hoopDeltaX, finisher.tz) || 1);
  const liftoffSeconds = skyBlock.liftoff;
  const interceptDeltaX = finisher.tx + hoopDeltaX * hoopOffsetFraction - athlete.x;
  const interceptDeltaZ = finisher.tz - finisher.tz * hoopOffsetFraction - athlete.z;
  const interceptDistance = lengthXZ(interceptDeltaX, interceptDeltaZ) || 1;
  const travelDistance = Math.max(0, interceptDistance - tuningSwat.front);
  if (travelDistance > tuningSwat.skyMost * (secondsToFinish - liftoffSeconds) + horizontalSpeed(athlete) * liftoffSeconds || randomUnit(state) >= tuningBy(tuningSwat.skyChance, effectiveRating(context, athlete.id, "swat")) + (state.lightsTeam === player.team ? tuningSwat.skyLights : 0)) {
    return false;
  }
  athlete.tx = athlete.x + interceptDeltaX / interceptDistance * travelDistance;
  athlete.tz = athlete.z + interceptDeltaZ / interceptDistance * travelDistance;
  return true;
}
function timeToRelease(context, fallback) {
  const ball = context.s.ball;
  const owner = ball.mode === ballModes.Held ? context.s.athletes[ball.owner] : null;
  const remaining = owner ? finishReleaseTime(owner) - owner.actT : 1 / 0;
  return Math.max(.1, remaining < 9 ? remaining : fallback);
}
const blockHeight = (context, athleteId) => tuningBy(tuningSwat.jump, clamp((effectiveRating(context, athleteId, "dunk") + effectiveRating(context, athleteId, "swat")) / 2, 0, 1.1)) * jumpMultiplier(context, context.men[athleteId].team);
const timeToBlock = height => standingBlock.liftoff + Math.sqrt(2 * height / tuningSwat.weight);
const currentShooter = context => {
  const {
    ball,
    athletes
  } = context.s;
  const athlete = ball.mode === ballModes.Held ? athletes[ball.owner] : ball.mode === ballModes.Pass && ball.to >= 0 ? athletes[ball.to] : null;
  if (athlete && (ball.mode === ballModes.Held || athlete.act === athleteActions.Oop)) {
    return athlete;
  }
  return null;
};
function predictReleaseHeight(context, shooter) {
  const player = context.men[shooter.id];
  switch (shooter.act) {
    case athleteActions.Shot:
    case athleteActions.Pump:
      return player.shotY + jumpShots[shooter.act === athleteActions.Shot ? shooter.actVar : 0].hop * tuningBy(tuningShoot.hop, effectiveRating(context, shooter.id, "dunk")) * jumpMultiplier(context, player.team);
    case athleteActions.Layup:
      return player.shoulder + player.arm + shooter.ty;
    case athleteActions.Dunk:
    case athleteActions.Oop:
      return courtDimensions.rimY + tuningAir.above;
    default:
      return NaN;
  }
}
function chooseBlockHeight(context, athlete) {
  const state = context.s;
  const ball = state.ball;
  const player = context.men[athlete.id];
  const highest = blockHeight(context, athlete.id);
  const shooter = currentShooter(context);
  if (shooter) {
    const value = predictReleaseHeight(context, shooter);
    if (value === value) {
      return clamp(value - player.reach, tuningSwat.least, highest);
    }
    return Math.max(tuningSwat.least, highest * tuningSwat.hop);
  }
  let least = tuningSwat.least;
  let result = ball.mode === ballModes.Loose ? Math.min(highest, tuningBoards.highest - player.reach) : highest;
  for (let index = 0; index < 6 && result > least; index++) {
    const ratio = (least + result) / 2;
    const value2 = timeToBlock(ratio);
    if (ball.y + (ball.vy - .5 * gravityMetersPerSecondSquared * value2) * value2 > player.reach + ratio) {
      least = ratio;
    } else {
      result = ratio;
    }
  }
  return Math.max(least, result);
}
function blockTiming(context, athlete) {
  const value = chooseBlockHeight(context, athlete);
  const athlete2 = currentShooter(context);
  const value2 = (athlete2 ? athlete2.act === athleteActions.Shot ? jumpShots[athlete2.actVar].ideal / context.men[athlete2.id].pace : finishReleaseTime(athlete2) : NaN) - (athlete2 ? athlete2.actT : 0) - standingBlock.liftoff;
  if (!(value2 > 0 && value2 < 9)) {
    return value;
  }
  const value3 = value / value2 + .5 * tuningSwat.weight * value2;
  return Math.min(value3 * value3 / (2 * tuningSwat.weight), blockHeight(context, athlete.id));
}
function moveToBlock(athlete, time, z, w) {
  let ratio = (athlete.tx - athlete.x) / time;
  let ratio2 = (athlete.tz - athlete.z) / time;
  const value = lengthXZ(ratio, ratio2);
  if (value > tuningSwat.skyMost) {
    ratio *= tuningSwat.skyMost / value;
    ratio2 *= tuningSwat.skyMost / value;
  }
  accelerateToward(athlete, ratio, ratio2, w, z);
}
function beginBlock(context, athlete) {
  const value = canSkyBlock(context, athlete, context.men[athlete.id]) ? 1 : 0;
  beginAction(athlete, athleteActions.Block, value, blocks[value].dur);
  athlete.big = value;
  athlete.ty = value ? tuningBy(tuningSwat.sky, clamp((effectiveRating(context, athlete.id, "dunk") + effectiveRating(context, athlete.id, "swat")) / 2, 0, 1.1)) * jumpMultiplier(context, context.men[athlete.id].team) : blockTiming(context, athlete);
}
// Scale airborne time only for standard blocks, move and check backboard clearance, then test unresolved contact at 0.1–0.5 action seconds for standard blocks or 0.22–0.74 for sky blocks, including both endpoints.
function advanceBlock(context, athlete, player) {
  const timeline = blocks[athlete.actVar];
  const airTimeScale = athlete.big ? 1 : (timeline.apex - timeline.liftoff) / Math.sqrt(2 * athlete.ty / tuningSwat.weight);
  const elapsedAfterLiftoff = athlete.actT - Math.max(athlete.actT - context.dt, timeline.liftoff);
  if (elapsedAfterLiftoff > 0 && athlete.actT < timeline.land) {
    athlete.actT += elapsedAfterLiftoff * (airTimeScale - 1);
  }
  const actionTime = athlete.actT;
  const ball = context.s.ball;
  const input = context.inp[athlete.id];
  if (actionTime <= timeline.liftoff) {
    if (athlete.big) {
      moveToBlock(athlete, timeToRelease(context, timeline.apex - actionTime), context.dt, tuningAir.gather);
    } else {
      runWithInput(context, athlete, player, input, tuningGrip.crouch);
    }
    turnToward(athlete, yawFromDirection(ball.x - athlete.x, ball.z - athlete.z), tuningMove.turnShot, context.dt);
  } else if (actionTime < timeline.land) {
    if (athlete.y <= 0) {
      emitAction(context, "jump", athlete, -1, saturate(athlete.ty / 1.1));
    }
    const matches = actionTime < timeline.apex;
    const value = matches ? timeline.apex - timeline.liftoff : timeline.land - timeline.apex;
    const ratio = (matches ? timeline.apex - actionTime : actionTime - timeline.apex) / value;
    athlete.y = athlete.ty * (1 - ratio * ratio);
    athlete.vy = (matches ? 2 : -2) * athlete.ty * ratio * airTimeScale / value;
    if (athlete.big && matches) {
      moveToBlock(athlete, timeToRelease(context, timeline.apex - actionTime), context.dt, tuningSwat.skyDrift);
    } else {
      if (matches || !movingWithInput(context, athlete)) {
        accelerateToward(athlete, athlete.vx + input.mx * tuningSwat.driftSpeed, athlete.vz + input.mz * tuningSwat.driftSpeed, tuningSwat.drift, context.dt);
      }
    }
    turnToward(athlete, yawFromDirection(ball.x - athlete.x, ball.z - athlete.z), tuningMove.turnAir, context.dt);
  } else {
    if (athlete.y > 0) {
      landAthlete(context, athlete);
    }
    runWithInput(context, athlete, player, input, tuningGrip.landed);
  }
  avoidBackboard(context, athlete);
  if (athlete.actK === 0 && actionTime >= timeline.active[0] && actionTime <= timeline.active[1]) {
    tryBlock(context, athlete, player);
  }
  if (actionTime >= athlete.actDur) {
    clearAction(athlete);
  }
}
function blockInReach(athlete, player, position) {
  const dx = position.x - athlete.x - Math.sin(athlete.yaw) * tuningSwat.front;
  const dz = position.z - athlete.z - Math.cos(athlete.yaw) * tuningSwat.front;
  const low = athlete.y + player.shoulder * (athlete.big ? tuningSwat.skyLow : 1);
  const high = athlete.y + player.reach;
  const dy = position.y > high ? position.y - high : position.y < low ? low - position.y : 0;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
// Exclude released dunks, alley-oops, shots with vertical velocity below −0.6 and high shots over the rim, then roll once within reach of an eligible shot or exposed in-hand attempt.
function tryBlock(context, athlete, player) {
  const state = context.s;
  const ball = state.ball;
  if (state.phase !== matchPhases.Live || inactivePracticeTeam(context, player.team)) {
    return;
  }
  const swat = effectiveRating(context, athlete.id, "swat");
  let shooter;
  let reach;
  if (ball.mode === ballModes.Shot && teamOf(ball.from) !== player.team) {
    if (ball.vy < tuningSwat.rising || lengthXZ(ball.x - ball.hoop * courtDimensions.hoopX, ball.z) < tuningSwat.overRing && ball.y > courtDimensions.rimY - tuningSwat.underRing || (shooter = state.athletes[ball.from], shooter.act === athleteActions.Dunk || shooter.act === athleteActions.Oop)) {
      return;
    }
    reach = tuningBy(tuningSwat.hand, swat);
  } else if (ball.mode === ballModes.Held && teamOf(ball.owner) !== player.team) {
    shooter = state.athletes[ball.owner];
    const value = shooter.act === athleteActions.Shot ? jumpShots[shooter.actVar].ideal / context.men[shooter.id].pace - tuningSwat.exposed : 0;
    if (!(shooter.act === athleteActions.Layup ? shooter.y > tuningSwat.layup : shooter.act === athleteActions.Shot && shooter.actT > value)) {
      return;
    }
    reach = tuningSwat.inHand * (tuningSwat.inHandBase + tuningSwat.inHandSkill * saturate(swat));
  } else {
    return;
  }
  if (blockInReach(athlete, player, ball) > reach) {
    return;
  }
  if (randomUnit(state) >= (athlete.big ? tuningSwat.skySure : tuningBy(tuningSwat.chance, swat))) {
    athlete.actK = -1;
    return;
  }
  const airborne = shooter.y > .05 && ownsBall(context, shooter);
  deflectShot(context, athlete, shooter, clamp(tuningSwat.power + tuningSwat.powerSkill * swat + tuningSwat.powerLuck * randomUnit(state), tuningSwat.powerMin, 1));
  if (airborne && shooter.act === athleteActions.Layup) {
    stuffFinisher(context, shooter, athlete);
  }
}
// Count an attempt only if still held, mark the blocker as last touch on a teammate tap or loose swat, then credit and emit the block before awarding volt and checking for a rival special to interrupt.
function deflectShot(context, blocker, shooter, strength) {
  const state = context.s;
  const ball = state.ball;
  const blockerProfile = context.men[blocker.id];
  if (ownsBall(context, shooter)) {
    const stat = state.stats[shooter.id];
    stat.fga++;
    if (shooter.act === athleteActions.Shot && lengthXZ(attackHoopX(context.men[shooter.id]) - shooter.sx, shooter.sz) > courtDimensions.arcR) {
      stat.twoa++;
    }
  }
  releaseBall(context, ballModes.Loose, shooter.id);
  ball.last = blocker.id;
  ball.worth = 1;
  blocker.actK = 1;
  const nearestTeammateId = closestTeammate(context, blockerProfile.own, blocker.x, blocker.z, blocker.id, isStanding);
  if (blockerProfile.fx.blockKeep > 0 && nearestTeammateId >= 0 && randomUnit(state) < blockerProfile.fx.blockKeep) {
    const athlete = state.athletes[nearestTeammateId];
    const value = clamp(playerDistance(athlete, ball) / tuningSwat.tapSpeed, tuningSwat.tapTime[0], tuningSwat.tapTime[1]);
    ball.vx = (athlete.x + athlete.vx * value * tuningSwat.tapLead - ball.x) / value;
    ball.vz = (athlete.z + athlete.vz * value * tuningSwat.tapLead - ball.z) / value;
    ball.vy = (1.5 - ball.y) / value + 4.9 * value;
  } else {
    const value2 = yawFromDirection(blockerProfile.dir, 0) + bellCurve(state) * tuningSwat.wide;
    const value3 = tuningBy(tuningSwat.speed, saturate(strength)) * (blocker.big ? tuningSwat.skySpeed : 1);
    ball.vx = Math.sin(value2) * value3;
    ball.vz = Math.cos(value2) * value3;
    ball.vy = lerp(tuningSwat.up[0], tuningSwat.up[1], strength) + randomUnit(state) * tuningSwat.upMore;
  }
  state.stats[blocker.id].blk++;
  emitBallAction(context, "block", blocker, shooter.id, blocker.big ? 1 : strength, blocker.actVar);
  if (blocker.big) {
    triggerSlowMotion(context);
  }
  awardEnergy(context, blocker.id, tuningVolt.block * blockerProfile.fx.stopVolt);
  rewardStop(context, blocker.id, true);
  resetScoringHeat(context, shooter.id);
}
function canDive(athlete, ball) {
  if (ball.mode !== ballModes.Loose || ball.y > tuningBoards.diveLow) {
    return false;
  }
  const value = playerDistance(athlete, ball);
  return value > tuningBoards.dive[0] && value < tuningBoards.dive[1];
}
function beginDive(context, athlete) {
  const ball = context.s.ball;
  beginAction(athlete, athleteActions.Dive, 0, diveWindow.dur);
  const grabAt = diveWindow.grabAt;
  athlete.sx = athlete.x;
  athlete.sy = 0;
  athlete.sz = athlete.z;
  const value = ball.x + ball.vx * grabAt - athlete.x;
  const value2 = ball.z + ball.vz * grabAt - athlete.z;
  const value3 = lengthXZ(value, value2) || 1;
  const minValue = Math.min(tuningBoards.diveSpeed, value3 / grabAt);
  athlete.tx = athlete.x + value / value3 * minValue * grabAt;
  athlete.ty = 0;
  athlete.tz = athlete.z + value2 / value3 * minValue * grabAt;
  emitAction(context, "dive", athlete);
}
// Steer toward the predicted point through 0.28 seconds and award possession before emitting pickup from 0.168 to 0.46 seconds if the live loose ball is below 0.9 units and less than 0.8 units away horizontally.
function advanceDive(context, athlete) {
  const ball = context.s.ball;
  const grabTime = diveWindow.grabAt;
  if (athlete.actT <= grabTime) {
    accelerateToward(athlete, (athlete.tx - athlete.sx) / grabTime, (athlete.tz - athlete.sz) / grabTime, tuningBoards.diveAccel, context.dt);
    turnToward(athlete, yawFromDirection(athlete.tx - athlete.sx, athlete.tz - athlete.sz), tuningMove.turnShot, context.dt);
  }
  if (athlete.actT >= grabTime * tuningBoards.diveFrom && athlete.actT <= grabTime + tuningBoards.diveLate && ball.mode === ballModes.Loose && ball.y < tuningBoards.diveLow && playerDistance(athlete, ball) < tuningBoards.diveReach && context.s.phase === matchPhases.Live) {
    catchBall(context, athlete);
    emitAction(context, "pickup", athlete);
  }
}
// On eligible live contact with a grounded handler, start the defender's perk cooldown before the court-adjusted fumble roll and assign last touch to the defender only on success.
function tryBump(context, handler, defender, speed) {
  const effect = context.men[defender.id].fx;
  if (!(context.s.phase !== matchPhases.Live || speed < effect.bumpSpeed || defender.perkT > 0 || handler.y > 0 || !isStanding(handler))) {
    defender.perkT = effect.bumpPause;
    if (!(randomUnit(context.s) >= effect.bumpFumble * context.cfg.mods.slipBall)) {
      fumbleBall(context, handler);
      context.s.ball.last = defender.id;
    }
  }
}

export { advanceBlock, advanceDive, advanceShove, advanceSteal, beginBlock, beginDive, beginShove, beginSteal, blockHeight, canDive, chooseBlockHeight, deflectShot, shoveChance, stealChance, timeToBlock, tryBump }
