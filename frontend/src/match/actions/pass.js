// Pass and lob selection, launch and interception. See issues 033.

import { alleyOops, passIndex, passes } from '../../catalog/moves.js'
import { finishTimeline, missDunk, resolveDunkContest, setOopTimeline, slamBall } from './finish.js'
import { attackHoopX, beginAction, bindSimulationState, clearAction, distanceToHoop, effectiveRating, emitAction, emitBallAction, emitPlay, horizontalSpeed, isStanding, jumpMultiplier, ownsBall, playerDistance, turnToward } from '../context.js'
import { advanceDunk, approachAngle, avoidBackboard, runWithInput, topRunSpeed } from '../movement.js'
import { crossedTime } from './tricks.js'
import { tuningAir, tuningBounce, tuningBy, tuningDuel, tuningGrip, tuningInput, tuningLob, tuningMove, tuningPass } from '../attributes.js'
import { bellCurve, clamp, lengthXZ, randomUnit, saturate, yawFromDirection } from '../math.js'
import { offensiveBoardBoost, shotContest } from './shoot.js'
import { addCharge, awardEnergy, triggerSlowMotion } from '../energy.js'
import { athleteActions, ballModes, ballRadius, courtDimensions, gravityMetersPerSecondSquared, inputButtons, matchPhases, teamSize } from '../../catalog/rules.js'
import { releaseBall } from '../possession.js'

// Advance the flight before the catch and, once the receiver holds the ball, test a tier 3 contest and combine dunk and passing skill at contact for an oop or a dunkMiss with variant zero.
function advanceAlleyOop(context, athlete, player) {
  const state = context.s;
  const move = alleyOops[athlete.actVar];
  setOopTimeline(finishTimeline, athlete, jumpMultiplier(context, context.men[athlete.id].team));
  const pastContactWithoutMake = athlete.actT > move.contact && athlete.actK <= 0;
  advanceDunk(context, player, athlete, finishTimeline, pastContactWithoutMake);
  if (ownsBall(context, athlete)) {
    if (crossedTime(context, athlete, move.contact - tuningDuel.lead) && !resolveDunkContest(context, athlete, player, 3, false)) {
      return;
    }
    if (athlete.actT >= move.contact) {
      const feed = state.ball.feed;
      const ratio = (effectiveRating(context, athlete.id, "dunk") + (feed >= 0 ? effectiveRating(context, feed, "dish") : .5)) / 2;
      const value = tuningBy(tuningLob.chance, clamp(ratio, 0, 1.1)) - shotContest(context, athlete) * tuningLob.contest + offensiveBoardBoost(player, athlete);
      if (!state.ball.willScore && (athlete.actK < 0 || randomUnit(state) >= value)) {
        missDunk(context, athlete, player, 0);
      } else {
        const value2 = clamp(tuningLob.power + athlete.actVar * tuningLob.powerStyle + tuningLob.powerSkill * effectiveRating(context, athlete.id, "dunk"), .2, 1);
        slamBall(context, athlete, player, feed, value2);
        awardEnergy(context, athlete.id, move.volt);
        emitBallAction(context, "oop", athlete, feed, value2, athlete.actVar);
        if (athlete.actVar >= 2) {
          triggerSlowMotion(context);
        }
      }
    }
  }
  if (athlete.actT >= athlete.actDur && athlete.y <= 0) {
    clearAction(athlete);
  }
}
const chestPass = passIndex("chest");
const bouncePass = passIndex("bounce");
const overheadPass = passIndex("over");
const shovelPass = passIndex("shovel");
const behindBackPass = passIndex("back");
const noLookPass = passIndex("nolook");
const elbowPass = passIndex("elbow");
const lobPass = passIndex("lob");
function defenderSpace(context, athleteId) {
  const player = context.men[athleteId];
  const athlete = context.s.athletes[athleteId];
  let distance = tuningPass.spaceMax;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const athlete2 = context.s.athletes[index];
    if (isStanding(athlete2)) {
      distance = Math.min(distance, playerDistance(athlete, athlete2));
    }
  }
  return distance;
}
// Project eligible defenders onto the pass segment, skip projections before 8% of its length and return the largest proximity risk on a scale from zero to one.
function passRisk(context, passer, receiver) {
  const player = context.men[passer.id];
  const dx = receiver.x - passer.x;
  const dz = receiver.z - passer.z;
  const lengthSquaredOrOne = dx * dx + dz * dz || 1;
  let highestRisk = 0;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const point = context.s.athletes[index];
    if (!isStanding(point)) {
      continue;
    }
    const value = clamp(((point.x - passer.x) * dx + (point.z - passer.z) * dz) / lengthSquaredOrOne, 0, 1);
    if (value < .08) {
      continue;
    }
    const value2 = lengthXZ(passer.x + dx * value - point.x, passer.z + dz * value - point.z);
    highestRisk = Math.max(highestRisk, saturate(1 - (value2 - tuningPass.riskNear) / tuningPass.riskFade));
  }
  return highestRisk;
}
// Score teammates by directional cosine for active input or by space, lane risk, hoop distance and positive calls for neutral input, penalizing downed players and keeping the lower ID on ties.
function chooseReceiver(context, passer, aimX, aimZ) {
  const player = context.men[passer.id];
  const aiming = lengthXZ(aimX, aimZ) >= tuningInput.dead;
  let bestTeammateId = -1;
  let bestScore = -1 / 0;
  for (let index = player.own; index < player.own + teamSize; index++) {
    if (index === passer.id) {
      continue;
    }
    const point = context.s.athletes[index];
    const value = point.act === athleteActions.Ankles || point.act === athleteActions.Knocked || point.act === athleteActions.Stuffed;
    let result;
    if (aiming) {
      const value2 = playerDistance(passer, point) || 1;
      result = ((point.x - passer.x) * aimX + (point.z - passer.z) * aimZ) / (value2 * lengthXZ(aimX, aimZ)) - (value ? .5 : 0);
    } else {
      result = defenderSpace(context, index) * tuningPass.pickSpace - passRisk(context, passer, point) * tuningPass.pickRisk - distanceToHoop(context.men[index], point) * tuningPass.pickFar - (value ? 5 : 0) + (point.call > 0 ? tuningPass.pickCall : 0);
    }
    if (result > bestScore) {
      bestScore = result;
      bestTeammateId = index;
    }
  }
  return bestTeammateId;
}
const passAim = {
  x: 0,
  z: 0
};
// Fill a shared vector with aim at magnitude 0.28 or higher and movement otherwise, including when the router drops pointer aim after three seconds in free mode.
function commandAim(command) {
  const pointing = lengthXZ(command.ax, command.az) >= tuningInput.dead;
  passAim.x = pointing ? command.ax : command.mx;
  passAim.z = pointing ? command.az : command.mz;
  return passAim;
}
// Return -1 unless the athlete holds the ball, then use the same aim or movement and teammate scoring as a directional Pass to position the target marker.
function previewReceiver(state, config, athleteId, command) {
  if (!state.athletes[athleteId] || state.ball.mode !== ballModes.Held || state.ball.owner !== athleteId) {
    return -1;
  }
  const context = bindSimulationState(state, config);
  const aim = commandAim(command);
  return chooseReceiver(context, context.s.athletes[athleteId], aim.x, aim.z);
}
// Return Infinity for an ineligible receiver or add the sprint time to takeoff, a start delay reduced by motion toward the rim, preparation time and the first alley-oop variant's catch time.
function eligibleForOop(context, athleteId) {
  const player = context.men[athleteId];
  const athlete = context.s.athletes[athleteId];
  const distance = distanceToHoop(player, athlete);
  if (!isStanding(athlete) || athlete.act !== athleteActions.None && athlete.act !== athleteActions.Catch && athlete.act !== athleteActions.Land || distance > tuningLob.range || player.stats.dunk < alleyOops[0].need || Math.abs(athlete.x) > courtDimensions.boardX && Math.abs(athlete.z) < courtDimensions.boardHalfW + .4) {
    return 1 / 0;
  }
  const distanceToTakeoff = Math.max(0, distance - lobTakeoffDistance(distance));
  const approachSpeedFraction = saturate((athlete.vx * (attackHoopX(player) - athlete.x) - athlete.vz * athlete.z) / (distance || 1) / 4);
  const startDelaySeconds = tuningLob.start * (1 - approachSpeedFraction) * Math.min(1, distanceToTakeoff);
  return distanceToTakeoff / (topRunSpeed(context, athlete, player, false) * (athlete.sprinting ? 1 : tuningMove.turbo)) + startDelaySeconds + tuningLob.ready + alleyOops[0].catchAt;
}
const lobTakeoffDistance = time => clamp(time * tuningLob.takeoffAt, tuningLob.takeoff[0], tuningLob.takeoff[1]);
// Rank teammates who can catch within 1.6 seconds by dunk skill, space, time to catch and a bonus for a negative lob call, returning -1 if no score beats zero.
function chooseLobReceiver(context, passer) {
  const player = context.men[passer.id];
  let receiver = -1;
  let bestScore = 0;
  for (let index = player.own; index < player.own + teamSize; index++) {
    if (index === passer.id) {
      continue;
    }
    const value = eligibleForOop(context, index);
    if (value > tuningLob.time[1]) {
      continue;
    }
    const athlete = context.s.athletes[index];
    const value2 = 1 + effectiveRating(context, index, "dunk") + defenderSpace(context, index) * tuningLob.pickSpace - value * tuningLob.pickTime + (athlete.call < 0 ? tuningLob.pickCall : 0);
    if (value2 > bestScore) {
      bestScore = value2;
      receiver = index;
    }
  }
  return receiver;
}
function defenderInLane(context, passer, receiver) {
  const player = context.men[passer.id];
  const dx = receiver.x - passer.x;
  const dz = receiver.z - passer.z;
  const length = lengthXZ(dx, dz) || 1;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const point = context.s.athletes[index];
    const value = playerDistance(passer, point);
    if (value < tuningPass.lane && isStanding(point) && ((point.x - passer.x) * dx + (point.z - passer.z) * dz) / (value * length) > .6) {
      return true;
    }
  }
  return false;
}
function cuttingToBasket(player, athlete) {
  const distance = distanceToHoop(player, athlete);
  return distance < tuningPass.cutWithin && (athlete.vx * (attackHoopX(player) - athlete.x) - athlete.vz * athlete.z) / (distance || 1) > tuningPass.cutting;
}
// Resolve inbounds first, honor flashy requests beyond 1.6 metres using angle, seeded draws and passing skill, and choose ordinary variants by range, lane pressure and motion.
function selectPass(context, athlete, player, receiver, distance, angle, fancy) {
  const {
    s: state
  } = context;
  if (state.phase === matchPhases.Inbound) {
    if (distance < tuningPass.shovel) {
      return shovelPass;
    }
    if (passRisk(context, athlete, receiver) > tuningPass.inboundRisk) {
      return overheadPass;
    }
    if (distance > tuningPass.inboundFlat) {
      return chestPass;
    }
    const value = randomUnit(state);
    if (value < tuningPass.inbound[0]) {
      return bouncePass;
    }
    if (value < tuningPass.inbound[1]) {
      return overheadPass;
    }
    if (value < tuningPass.inbound[2]) {
      return shovelPass;
    }
    return chestPass;
  }
  if (fancy && distance > tuningPass.flashFrom) {
    if (angle > tuningPass.behindFrom) {
      return behindBackPass;
    }
    if (randomUnit(state) < tuningPass.elbow && player.stats.dish >= tuningPass.elbowDish) {
      return elbowPass;
    }
    if (randomUnit(state) < tuningPass.nolook) {
      return noLookPass;
    }
    return behindBackPass;
  }
  if (distance > tuningPass.over) {
    return overheadPass;
  }
  if (distance < tuningPass.shovel) {
    return shovelPass;
  }
  if (defenderInLane(context, athlete, receiver)) {
    if (distance < tuningPass.bounceMax) {
      return bouncePass;
    }
    return overheadPass;
  }
  if (horizontalSpeed(athlete) > tuningPass.onTheRun && angle > tuningPass.aside && distance < tuningPass.shovelRun) {
    return shovelPass;
  }
  if (distance < tuningPass.bounceMax && cuttingToBasket(player, receiver)) {
    return bouncePass;
  }
  return chestPass;
}
// Choose the pass variant with the absolute angle to the receiver, use the sign for the animation side and store the target ID on the ball for release.
function beginPass(context, athlete, player, target, fancy) {
  const receiver = context.s.athletes[target];
  const angle = passAngle(athlete, receiver);
  const pass = selectPass(context, athlete, player, receiver, playerDistance(athlete, receiver), Math.abs(angle), fancy);
  beginAction(athlete, athleteActions.Pass, pass, passes[pass].dur, angle >= 0 ? 1 : -1);
  context.s.ball.to = target;
}
// Start the lob animation with the best eligible alley-oop receiver and attacking hoop direction, or use directional teammate selection with a zero hoop flag for an ordinary high pass.
function beginLob(context, athlete, player, aimX, aimZ) {
  const ball = context.s.ball;
  const lobTarget = chooseLobReceiver(context, athlete);
  const receiver = lobTarget >= 0 ? lobTarget : chooseReceiver(context, athlete, aimX, aimZ);
  const receiver2 = context.s.athletes[receiver];
  beginAction(athlete, athleteActions.Pass, lobPass, passes[lobPass].dur, passAngle(athlete, receiver2) >= 0 ? 1 : -1);
  ball.to = receiver;
  ball.hoop = lobTarget >= 0 ? player.dir : 0;
}
const passAngle = (passer, receiver) => {
  const angle = yawFromDirection(receiver.x - passer.x, receiver.z - passer.z) - passer.yaw;
  return Math.atan2(Math.sin(angle), Math.cos(angle));
};
// Turn two-handed and shovel passes toward their target while the passer holds the ball, release at the variant's scheduled time and keep updating movement through recovery.
function advancePass(context, athlete, player) {
  const pass = passes[athlete.actVar];
  const ball = context.s.ball;
  runWithInput(context, athlete, player, context.inp[athlete.id], ownsBall(context, athlete) ? tuningGrip.pass : 1);
  if (ownsBall(context, athlete) && ball.to >= 0) {
    const point = context.s.athletes[ball.to];
    if (pass.hands === 2 || pass.id === "shovel") {
      turnToward(athlete, yawFromDirection(point.x - athlete.x, point.z - athlete.z), tuningMove.turnShot, context.dt);
    }
    if (athlete.actT >= pass.release) {
      releasePass(context, athlete, player);
    }
  }
  avoidBackboard(context, athlete);
  if (athlete.actT >= athlete.actDur) {
    clearAction(athlete);
  }
}
// Preserve the target when entering Pass mode and allow 0.2 seconds of extra catch time for a marked lob, otherwise refine the lead three times and apply seeded scatter (1.35× for positive volt) before computing direct or bounce flight.
function releasePass(context, athlete, player) {
  const state = context.s;
  const ball = state.ball;
  const pass = passes[athlete.actVar];
  const receiver = ball.to;
  const receiver2 = state.athletes[receiver];
  const passingSkill = effectiveRating(context, athlete.id, "dish");
  const isAlleyOop = ball.hoop !== 0 && eligibleForOop(context, receiver) <= tuningLob.time[1] + tuningLob.grace;
  releaseBall(context, ballModes.Pass, athlete.id);
  ball.to = receiver;
  if (state.phase === matchPhases.Inbound) {
    emitPlay(context, "inbound", player.team, athlete.id);
  }
  if (isAlleyOop) {
    const player2 = context.men[receiver];
    const value = clamp(approachAngle(player2, receiver2.x, receiver2.z), -tuningAir.sideMax, tuningAir.sideMax);
    const value2 = clamp(eligibleForOop(context, receiver), tuningLob.time[0], tuningLob.time[1]);
    ball.hoop = player2.dir;
    ball.dur = value2;
    ball.vx = (attackHoopX(player2) - player2.dir * tuningLob.out * Math.cos(value) - ball.x) / value2;
    ball.vz = (tuningLob.out * Math.sin(value) - ball.z) / value2;
    ball.vy = (courtDimensions.rimY + tuningLob.above - ball.y) / value2 + .5 * gravityMetersPerSecondSquared * value2;
    emitAction(context, "lob", athlete, receiver, lengthXZ(ball.vx, ball.vz), athlete.actVar);
    return;
  }
  const receiverHeight = context.men[receiver].def.body.height;
  const speedDivisor = athlete.actVar === overheadPass ? tuningPass.overSlow : athlete.actVar === lobPass ? tuningPass.lobSlow : 1;
  const passSpeed = Math.min(tuningPass.fastest, pass.speed * tuningBy(tuningPass.speed, passingSkill) * player.fx.passSpeed * (state.phase === matchPhases.Inbound ? tuningBy(tuningPass.outlet, saturate(playerDistance(athlete, receiver2) / tuningPass.outletAt)) : 1) / speedDivisor);
  let targetX = receiver2.x;
  let targetZ = receiver2.z;
  let flightSeconds = 0;
  for (let index = 0; index < 3; index++) {
    flightSeconds = clamp(lengthXZ(targetX - ball.x, targetZ - ball.z) / passSpeed, tuningPass.time[0], tuningPass.time[1]);
    targetX = receiver2.x + receiver2.vx * flightSeconds * tuningPass.lead;
    targetZ = receiver2.z + receiver2.vz * flightSeconds * tuningPass.lead;
  }
  const leadDistanceOrOne = lengthXZ(targetX - ball.x, targetZ - ball.z) || 1;
  const scatterScale = Math.max(0, tuningBy(tuningPass.scatter, passingSkill)) * Math.min(tuningPass.scatterMax, leadDistanceOrOne / tuningPass.scatterAt) * (pass.volt > 0 ? tuningPass.flashy : 1);
  targetX += bellCurve(state) * scatterScale;
  targetZ += bellCurve(state) * scatterScale;
  const handOffsetFraction = Math.min(tuningPass.handsOut, leadDistanceOrOne * .3) / leadDistanceOrOne;
  targetX += (ball.x - targetX) * handOffsetFraction;
  targetZ += (ball.z - targetZ) * handOffsetFraction;
  const horizontalDistance = lengthXZ(targetX - ball.x, targetZ - ball.z);
  if (athlete.actVar === bouncePass && horizontalDistance > tuningPass.bounceMin) {
    const value3 = passSpeed * tuningPass.bounceSlow;
    const ratio = tuningPass.bounceAt * horizontalDistance / value3;
    const ratio2 = (1 - tuningPass.bounceAt) * horizontalDistance / (value3 * tuningBounce.floorGrip);
    ball.vx = (targetX - ball.x) / horizontalDistance * value3;
    ball.vz = (targetZ - ball.z) / horizontalDistance * value3;
    ball.vy = (ballRadius - ball.y) / ratio + .5 * gravityMetersPerSecondSquared * ratio;
    flightSeconds = ratio + ratio2;
  } else {
    ball.vx = (targetX - ball.x) / flightSeconds;
    ball.vz = (targetZ - ball.z) / flightSeconds;
    ball.vy = (receiver2.y + receiverHeight * tuningPass.handsY - ball.y) / flightSeconds + .5 * gravityMetersPerSecondSquared * flightSeconds;
  }
  ball.dur = flightSeconds;
  addCharge(context, athlete.id, pass.volt);
  emitAction(context, "pass", athlete, receiver, passSpeed, athlete.actVar);
}
function teammateIndex(player, athlete, z) {
  let result = 0;
  for (let index = player.own; index < player.own + teamSize; index++) {
    if (index !== athlete && result++ === z) {
      return index;
    }
  }
  return -1;
}
const turboPressed = (context, athlete) => (context.inp[athlete.id].buttons & inputButtons.TURBO) !== 0;

export { advanceAlleyOop, advancePass, beginLob, beginPass, chooseLobReceiver, chooseReceiver, commandAim, defenderSpace, passRisk, previewReceiver, teammateIndex, turboPressed }
