// Layup, dunk and finish contact. See issues 032.

import { crossedTime, directionToHoop } from './tricks.js'
import { athleteActions, ballModes, courtDimensions, inputButtons, teamSize, tickSeconds } from '../../catalog/rules.js'
import { attackHoopX, beginAction, clearAction, distanceToHoop, duelStrength, effectiveRating, emitAction, emitBallAction, emitContact, hasBigAir, hasUnlimitedTurbo, horizontalSpeed, isStanding, jumpMultiplier, ownsBall, playerDistance } from '../context.js'
import { tuningAir, tuningArc, tuningBy, tuningContest, tuningDuel, tuningDunk, tuningHype, tuningInput, tuningLayup, tuningPower, tuningShoot, tuningSlow, tuningStyle, tuningThrow, tuningVolt } from '../attributes.js'
import { approachSpeed, assistSource, awardCraft, closestContest, euroStep, fingerRoll, launchShot, offensiveBoardBoost, passAccuracy, reverseLayup, scoopLayup, shotContest, shotPlan, switchToPump } from './shoot.js'
import { advanceDunk, advanceLayup, approachAngle, constrainBoardCrossing, dunkApexTime, hangsOnRim, layupLeap, targetDunk, targetLayup } from '../movement.js'
import { bellCurve, clamp, lengthXZ, lerp, randomUnit, saturate, smoothstep } from '../math.js'
import { alleyOops, bigStepTime, dunkDecisionTime, dunkIndex, dunkRiseByTier, dunks, layups } from '../../catalog/moves.js'
import { awardEnergy, triggerSlowMotion } from '../energy.js'
import { knockDown, releaseBall, stuffFinisher, stumble } from '../possession.js'
import { createShotPrediction, traceShot } from '../ball/physics.js'
import { deflectShot } from './defense.js'

function nearestRimDefender(context, athlete, player, range) {
  const direction = directionToHoop(player, athlete);
  let nearest = -1;
  let distance = range;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const point = context.s.athletes[index];
    const value = playerDistance(athlete, point);
    if (value < distance && isStanding(point) && (point.x - athlete.x) * direction.x + (point.z - athlete.z) * direction.z > .35 * value) {
      distance = value;
      nearest = index;
    }
  }
  return nearest;
}
function canLayup(player, athlete) {
  const distance = distanceToHoop(player, athlete);
  if (distance > tuningLayup.range || distance > tuningLayup.close && approachSpeed(player, athlete) < tuningLayup.moving) {
    return false;
  }
  return !constrainBoardCrossing(player, athlete.x, athlete.z, attackHoopX(player) - player.dir * .4, Math.sign(athlete.z || 1) * .5);
}
// Prioritize a reverse above 1.12 radians and below 2.8 m, otherwise choosing a finger roll, scoop or Euro step with only the Euro step overriding hand direction to follow the stick or evade a defender.
function beginLayup(context, athlete, player) {
  const state = context.s;
  const distance = distanceToHoop(player, athlete);
  const absoluteApproachAngle = Math.abs(approachAngle(player, athlete.x, athlete.z));
  const defenderId = nearestRimDefender(context, athlete, player, tuningLayup.seek);
  const rimDirection = directionToHoop(player, athlete);
  const input = context.inp[athlete.id];
  const lateralInput = input.mx * rimDirection.z - input.mz * rimDirection.x;
  let layupIndex2 = fingerRoll;
  if (absoluteApproachAngle > tuningLayup.reverseFrom && distance < tuningLayup.reverseWithin) {
    layupIndex2 = reverseLayup;
  } else {
    if (defenderId >= 0) {
      layupIndex2 = distance > tuningLayup.euroFrom && (Math.abs(lateralInput) > tuningLayup.euroStick || randomUnit(state) < tuningLayup.euro) ? euroStep : scoopLayup;
    }
  }
  const layup = layups[layupIndex2];
  let stepDirection = athlete.hand;
  if (layupIndex2 === euroStep) {
    const point = state.athletes[defenderId];
    const value = (point.x - athlete.x) * rimDirection.z - (point.z - athlete.z) * rimDirection.x;
    stepDirection = Math.abs(lateralInput) > tuningLayup.euroStick ? Math.sign(lateralInput) : value > 0 ? -1 : 1;
  }
  beginAction(athlete, athleteActions.Layup, layupIndex2, layup.dur, stepDirection);
  athlete.sx = athlete.x;
  athlete.sy = 0;
  athlete.sz = athlete.z;
  targetLayup(context, player, athlete, layupIndex2 === reverseLayup, layupLeap(effectiveRating(context, athlete.id, "dunk")));
  emitAction(context, "layup", athlete, -1, 0, layupIndex2);
}
function standingLayup(context, athlete, player) {
  const command = context.inp[athlete.id];
  const dx = attackHoopX(player) - athlete.sx;
  const dz = -athlete.sz;
  const distance = lengthXZ(dx, dz);
  return distance <= tuningLayup.close && command.mx * dx + command.mz * dz < tuningInput.dead * distance;
}
function advanceLayupAction(context, athlete, player) {
  const move = layups[athlete.actVar];
  if (athlete.actT < move.liftoff && (context.inp[athlete.id].buttons & inputButtons.SHOOT) === 0 && context.soft[athlete.id] <= 0 && ownsBall(context, athlete) && standingLayup(context, athlete, player)) {
    switchToPump(context, athlete);
    return;
  }
  let result = 0;
  let result2 = 0;
  if (move.lat > 0 && athlete.actT <= move.liftoff && athlete.actVar === euroStep) {
    const value = athlete.tx - athlete.sx;
    const value2 = athlete.tz - athlete.sz;
    const value3 = lengthXZ(value, value2) || 1;
    result = value2 / value3 * athlete.actDir * move.lat;
    result2 = -value / value3 * athlete.actDir * move.lat;
  }
  advanceLayup(context, player, athlete, move.liftoff, move.release, athlete.actDur, result, result2);
  if (ownsBall(context, athlete) && athlete.actT >= move.release) {
    const value4 = shotContest(context, athlete);
    const id = closestContest.id;
    const ratio = (effectiveRating(context, athlete.id, "shoot") + effectiveRating(context, athlete.id, "dunk")) / 2;
    const value5 = assistSource(context, athlete);
    const value6 = clamp((tuningBy(tuningLayup.chance, ratio) + move.acc + offensiveBoardBoost(player, athlete) + passAccuracy(context, value5)) * lerp(1, tuningLayup.worst, saturate(value4 * move.contest)), tuningShoot.floor, tuningShoot.ceiling);
    const value7 = Math.abs(approachAngle(player, context.s.ball.x, context.s.ball.z));
    shotPlan.quality = saturate(1 - value4 * tuningContest.standing);
    shotPlan.lean = 0;
    shotPlan.above = tuningArc.layup;
    shotPlan.glass = athlete.actVar !== reverseLayup && value7 > tuningArc.bankFrom && value7 < tuningArc.bankTo;
    awardCraft(context, athlete, 1, value5, false);
    launchShot(context, athlete, player, value6, 1, value5);
    athlete.actK = 1;
    emitBallAction(context, "release", athlete, id, shotPlan.quality, 1);
  }
  if (athlete.actT >= athlete.actDur && athlete.y <= 0) {
    clearAction(athlete);
  }
}
const basicDunk = dunkIndex("slam");
const glassDunk = dunkIndex("glass");
const normalLiftoff = dunks[basicDunk].liftoff;
const storedDunkTier = athlete => Math.round(athlete.big / bigStepTime);
const finishTimeline = {
  lift: 0,
  contact: 0,
  hang: 0,
  dur: 0,
  peak: 0,
  over: 0
};
const glassTimes = {
  from: .34,
  glass: .62,
  back: .92
};
const isOffGlass = athlete => athlete.act === athleteActions.Dunk && athlete.actVar === glassDunk && athlete.actT > glassTimes.from && athlete.actT < glassTimes.back;
const runningDunk = (player, athlete) => athlete.act === athleteActions.Dunk ? athlete.perkT > 0 : horizontalSpeed(athlete) >= player.fx.dunkRunSpeed;
const minimumDunkRatings = [0, 1, 2, 3, 4, 5].map(item => dunks.reduce((first, second) => second.tier === item ? Math.min(first, second.need) : first, 99));
const ratingForTier = (rating, tier) => rating >= minimumDunkRatings[tier] ? rating : minimumDunkRatings[tier] + tuningDunk.dare;
const dunkEligibility = {
  tier: 0,
  need: 0
};
// Set the shared tier and rating limits from skill, heat and the running perk, counting the boldness bonus toward tier 5 under Big Air but excluding it from the Lights Out test.
function evaluateDunkRatings(context, player, athlete, bonus = 0) {
  const rating = player.stats.dunk + athlete.heat * player.heats.dunk + bonus;
  dunkEligibility.tier = 0;
  dunkEligibility.need = rating;
  for (let index = 1; index < 5; index++) {
    if (minimumDunkRatings[index] <= rating) {
      dunkEligibility.tier = index;
    }
  }
  if (dunkEligibility.tier > 0 && dunkEligibility.tier < 4 && player.fx.dunkTiers > 0 && runningDunk(player, athlete)) {
    dunkEligibility.tier = Math.min(4, dunkEligibility.tier + player.fx.dunkTiers);
    dunkEligibility.need = ratingForTier(rating, dunkEligibility.tier);
  }
  if (context.s.lightsTeam === player.team && rating - bonus >= minimumDunkRatings[5]) {
    dunkEligibility.tier = 5;
  }
  if (hasBigAir(context, player.team)) {
    dunkEligibility.tier = rating >= minimumDunkRatings[5] ? 5 : 4;
    dunkEligibility.need = Math.max(dunkEligibility.need, minimumDunkRatings[dunkEligibility.tier]);
  }
}
const meetsDunkRequirements = move => move.tier <= dunkEligibility.tier && move.need <= dunkEligibility.need;
function dunkRange(context, player, athlete, move) {
  let result = tuningBy(tuningDunk.range, effectiveRating(context, athlete.id, "dunk")) + move.range;
  if (athlete.sprinting) {
    result += tuningDunk.turbo;
  }
  if (runningDunk(player, athlete)) {
    result += player.fx.dunkRange;
  }
  if (hasUnlimitedTurbo(context, player.team) && move.tier < 5) {
    result += tuningDunk.lights + (context.s.lightsTeam === player.team ? 0 : tuningPower.air.range);
  }
  return result * (1 - tuningAir.jumpRange + tuningAir.jumpRange * jumpMultiplier(context, player.team));
}
function canReachDunk(context, player, athlete, move, distance, remaining, value) {
  return distance <= dunkRange(context, player, athlete, move) && remaining <= (move.contact - value) * tuningAir.cover;
}
function highestReachableTier(context, player, athlete, distance, speed) {
  const takeoffDistance = Math.max(.2, distance - Math.max(0, speed) * normalLiftoff);
  let tier = 0;
  for (const dunk of dunks) {
    if (dunk.tier > tier && meetsDunkRequirements(dunk) && canReachDunk(context, player, athlete, dunk, takeoffDistance, Math.max(0, distance - .45), 0)) {
      tier = dunk.tier;
    }
  }
  return tier;
}
// Combine charge, space ahead, speed, a close game near the target score and the team's scoring run into a value from 0 to 1, returning 1 immediately during Lights Out or Big Air.
function dunkFlair(context, athlete, player) {
  const state = context.s;
  if (hasUnlimitedTurbo(context, player.team)) {
    return 1;
  }
  let space = 1 / 0;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const athlete2 = state.athletes[index];
    if ((athlete2.x - athlete.x) * player.dir > -.3) {
      space = Math.min(space, playerDistance(athlete, athlete2));
    }
  }
  const pointsToTarget = context.cfg.rules.practice ? 1 / 0 : context.cfg.rules.target - Math.max(state.score[0], state.score[1]);
  return saturate(Math.min(tuningHype.charged, state.charge[player.team] * tuningHype.charge) + tuningHype.open * smoothstep(tuningHype.road[0], tuningHype.road[1], space) + tuningHype.fast * saturate((horizontalSpeed(athlete) - tuningHype.run[0]) / (tuningHype.run[1] - tuningHype.run[0])) + (pointsToTarget <= tuningHype.late && Math.abs(state.score[0] - state.score[1]) <= tuningHype.close ? tuningHype.finish : 0) + Math.min(tuningHype.streaks, state.run[player.team] * tuningHype.streak));
}
// Outside Lights Out and Big Air, require 54 dunk rating plus contest and run-up penalties, waiving the speed penalty and scaling contest by 0.8 for a feed caught less than 0.9 s ago.
function hasDunkRunup(context, athlete, player) {
  if (hasUnlimitedTurbo(context, player.team)) {
    return true;
  }
  const fed = assistSource(context, athlete) >= 0 && athlete.sinceCatch < tuningDunk.fedFor;
  const runUp = fed ? 1 : saturate((horizontalSpeed(athlete) - tuningDunk.runUp[0]) / (tuningDunk.runUp[1] - tuningDunk.runUp[0]));
  return player.stats.dunk + athlete.heat * player.heats.dunk >= tuningDunk.earned + tuningDunk.crowd * shotContest(context, athlete) * (fed ? tuningDunk.fed : 1) + tuningDunk.stood * (1 - runUp);
}
function canApproachDunk(context, athlete, player) {
  evaluateDunkRatings(context, player, athlete);
  return dunkEligibility.tier > 0 && distanceToHoop(player, athlete) > tuningDunk.close && hasDunkRunup(context, athlete, player);
}
// Return the highest reachable dunk tier, or zero if the rating, approach speed, projected range, time to contact or backboard clearance fails its check.
function chooseDunkTier(context, athlete, player) {
  evaluateDunkRatings(context, player, athlete);
  if (dunkEligibility.tier === 0 || !hasDunkRunup(context, athlete, player)) {
    return 0;
  }
  const speed = approachSpeed(player, athlete);
  const distance = distanceToHoop(player, athlete);
  if (speed < -tuningDunk.away || speed < tuningDunk.moving && distance > tuningDunk.close) {
    return 0;
  }
  const tier = highestReachableTier(context, player, athlete, distance, speed);
  if (tier === 0) {
    return 0;
  }
  const rimX = attackHoopX(player);
  const clampedApproachAngle = clamp(approachAngle(player, athlete.x, athlete.z), -tuningAir.sideMax, tuningAir.sideMax);
  if (constrainBoardCrossing(player, athlete.x, athlete.z, rimX - player.dir * .45 * Math.cos(clampedApproachAngle), .45 * Math.sin(clampedApproachAngle))) {
    return 0;
  }
  return tier;
}
// Recompute reach with up to 8 bonus rating points, lower tiers 4 and 3 on failed draws and capture run-up eligibility as the provisional slam or off-the-glass gather begins.
function beginDunk(context, athlete, player) {
  const state = context.s;
  const distance = distanceToHoop(player, athlete);
  const speed = approachSpeed(player, athlete);
  const flair = dunkFlair(context, athlete, player);
  evaluateDunkRatings(context, player, athlete, tuningHype.bold * flair);
  let plannedTier = Math.max(1, highestReachableTier(context, player, athlete, distance, speed));
  for (; plannedTier > 2 && plannedTier < 5 && randomUnit(state) >= tuningBy(tuningHype.dare[plannedTier - 3], flair);) {
    plannedTier--;
  }
  let initialDunkIndex = basicDunk;
  const glassDunk2 = dunks[glassDunk];
  if (plannedTier === glassDunk2.tier && meetsDunkRequirements(glassDunk2) && distance > tuningDunk.glassFrom && Math.abs(approachAngle(player, athlete.x, athlete.z)) < tuningDunk.glassAngle && canReachDunk(context, player, athlete, glassDunk2, distance - Math.max(0, speed) * glassDunk2.liftoff, distance, 0) && randomUnit(state) < (player.sigDunk === glassDunk ? tuningDunk.signature : tuningDunk.glass)) {
    initialDunkIndex = glassDunk;
  }
  const metRunSpeed = runningDunk(player, athlete);
  beginAction(athlete, athleteActions.Dunk, initialDunkIndex, dunks[initialDunkIndex].dur, athlete.hand);
  athlete.big = plannedTier * bigStepTime;
  if (player.fx.dunkTiers > 0) {
    athlete.perkT = metRunSpeed ? 1 : 0;
  }
  athlete.sx = athlete.x;
  athlete.sy = 0;
  athlete.sz = athlete.z;
  targetDunk(player, athlete, initialDunkIndex === glassDunk ? glassDunk2.over : dunkRiseByTier[plannedTier].over);
}
// Cap ordinary taps at tier 1 before the reach fallback, try a signature on extended attempts, then favor reverse moves for backward input, spins for lateral input and two-hand finishes for bigs.
function selectDunk(context, athlete, player) {
  const state = context.s;
  const command = context.inp[athlete.id];
  const held = (command.buttons & inputButtons.SHOOT) !== 0 || hasUnlimitedTurbo(context, player.team);
  const distance = lengthXZ(attackHoopX(player) - athlete.sx, athlete.sz) - .2;
  const remaining = lengthXZ(athlete.tx - athlete.x, athlete.tz - athlete.z);
  evaluateDunkRatings(context, player, athlete);
  if (held) {
    dunkEligibility.tier = storedDunkTier(athlete);
    dunkEligibility.need = ratingForTier(dunkEligibility.need, dunkEligibility.tier);
  } else {
    dunkEligibility.tier = Math.min(1, dunkEligibility.tier);
  }
  let selectedTier = 0;
  let lowestReachableTier = 9;
  for (const dunk of dunks) {
    if (!(dunk === dunks[glassDunk] || !canReachDunk(context, player, athlete, dunk, distance, remaining, dunkDecisionTime))) {
      if (dunk.tier > selectedTier && meetsDunkRequirements(dunk)) {
        selectedTier = dunk.tier;
      }
      if (dunk.tier < lowestReachableTier) {
        lowestReachableTier = dunk.tier;
      }
    }
  }
  const useReachFallback = selectedTier === 0;
  if (useReachFallback) {
    selectedTier = lowestReachableTier === 9 ? 1 : lowestReachableTier;
  }
  const signatureDunk = dunks[player.sigDunk];
  if (held && player.sigDunk !== glassDunk && meetsDunkRequirements(signatureDunk) && signatureDunk.tier <= selectedTier && signatureDunk.tier >= selectedTier - 1 && canReachDunk(context, player, athlete, signatureDunk, distance, remaining, dunkDecisionTime) && randomUnit(state) < tuningDunk.signature) {
    return player.sigDunk;
  }
  const rimDirection = directionToHoop(player, athlete);
  const forwardInput = command.mx * rimDirection.x + command.mz * rimDirection.z;
  const lateralMagnitude = Math.abs(command.mx * rimDirection.z - command.mz * rimDirection.x);
  let totalWeight = 0;
  for (let index = 0; index < 2; index++) {
    let result = index ? randomUnit(state) * totalWeight : 0;
    for (let index2 = 0; index2 < dunks.length; index2++) {
      const dunk2 = dunks[index2];
      if (dunk2.tier !== selectedTier || index2 === glassDunk || !useReachFallback && !meetsDunkRequirements(dunk2) || !canReachDunk(context, player, athlete, dunk2, distance, remaining, dunkDecisionTime)) {
        continue;
      }
      const value = dunk2.spin > 0 && dunk2.spin <= .5;
      const matches = dunk2.spin > .5;
      let result2 = 1;
      if (forwardInput < -tuningStyle.back) {
        result2 = value ? tuningStyle.half : tuningStyle.notHalf;
      } else {
        if (lateralMagnitude > tuningStyle.side) {
          result2 = matches ? tuningStyle.spin : tuningStyle.notSpin;
        } else {
          if (forwardInput > tuningStyle.on) {
            result2 = dunk2.spin === 0 ? tuningStyle.straight : tuningStyle.notStraight;
          }
        }
      }
      if (dunk2.hands === 2 && player.def.pos === "BIG") {
        result2 *= tuningStyle.big;
      }
      if (index === 0) {
        totalWeight += result2;
      } else if ((result -= result2) <= 0) {
        return index2;
      }
    }
  }
  return basicDunk;
}
function setDunkTimeline(timeline, athlete, multiplier) {
  const move = dunks[athlete.actVar];
  const glass = athlete.actVar === glassDunk;
  const value = glass || athlete.actT >= dunkDecisionTime ? move : dunkRiseByTier[storedDunkTier(athlete)];
  timeline.lift = glass ? move.liftoff : normalLiftoff;
  timeline.contact = value.contact;
  timeline.hang = move.hang;
  timeline.dur = move.dur;
  timeline.over = value.over;
  timeline.peak = (athlete.ty + value.rise) * (1 - tuningAir.jumpPeak + tuningAir.jumpPeak * multiplier);
}
function setOopTimeline(timeline, athlete, multiplier) {
  const move = alleyOops[athlete.actVar];
  timeline.lift = tuningAir.oopLift;
  timeline.contact = move.contact;
  timeline.hang = move.hang;
  timeline.dur = move.dur;
  timeline.over = move.over;
  timeline.peak = (athlete.ty + move.rise) * (1 - tuningAir.jumpPeak + tuningAir.jumpPeak * multiplier);
}
function changeDunk(athlete, move) {
  if (athlete.actVar !== glassDunk) {
    athlete.ty += dunks[move].over - dunkRiseByTier[storedDunkTier(athlete)].over;
  }
  athlete.actVar = move;
  athlete.actDur = dunks[move].dur;
  athlete.big = dunks[move].tier * bigStepTime;
}
// Commit the variant at 0.24 s or restart a released glass attempt as a slam, then advance the flight and check for a block 0.05 s before contact while in possession.
function advanceDunkAction(context, athlete, player) {
  if (!(athlete.actT - context.dt >= dunkDecisionTime) && athlete.actT >= dunkDecisionTime) {
    const matches = (context.inp[athlete.id].buttons & inputButtons.SHOOT) === 0;
    if (athlete.actVar === glassDunk && matches) {
      beginAction(athlete, athleteActions.Dunk, basicDunk, dunks[basicDunk].dur, athlete.hand);
      athlete.actT = context.dt;
      athlete.big = bigStepTime;
      targetDunk(player, athlete);
    } else {
      changeDunk(athlete, athlete.actVar === glassDunk ? glassDunk : selectDunk(context, athlete, player));
      emitAction(context, "dunkStart", athlete, -1, athlete.big, athlete.actVar);
    }
  }
  const dunk = dunks[athlete.actVar];
  setDunkTimeline(finishTimeline, athlete, jumpMultiplier(context, context.men[athlete.id].team));
  advanceDunk(context, player, athlete, finishTimeline, athlete.actK < 0);
  if (dunk.tier === 5 && ownsBall(context, athlete) && crossedTime(context, athlete, dunkApexTime(finishTimeline, athlete.ty) - tuningSlow.before)) {
    triggerSlowMotion(context, tuningSlow.top);
  }
  if (athlete.actVar === glassDunk && ownsBall(context, athlete) && crossedTime(context, athlete, glassTimes.glass)) {
    emitContact(context, "board", athlete.id, -1, 4.5, player.dir);
  }
  if (!ownsBall(context, athlete)) {
    if (athlete.actT >= athlete.actDur + (hangsOnRim(athlete) ? tuningDunk.pose : 0) && athlete.y <= 0) {
      clearAction(athlete);
    }
    return;
  }
  if (!(crossedTime(context, athlete, dunk.contact - tuningDuel.lead) && !resolveDunkContest(context, athlete, player, dunk.tier, powerFinish(context, athlete, dunk)))) {
    if (athlete.actT >= dunk.contact) {
      dunkChance(context, athlete, player, dunk);
    }
  }
}
const powerFinish = (context, athlete, move) => move.tier >= 3 && move.tier < 5 && (context.inp[athlete.id].buttons & inputButtons.SHOOT) !== 0;
// Adjust the make chance for height above the rim, power, contest and the risk of holding Shoot through tier 3 or 4 contact, skipping the roll for a guaranteed basket or lost contest.
function dunkChance(context, athlete, player, timeline) {
  const pressure = shotContest(context, athlete);
  const contestScale = 1 - tuningDunk.above * saturate(timeline.over / tuningDunk.aboveAt);
  let makeChance = tuningDunk.chance + offensiveBoardBoost(player, athlete) - pressure * contestScale * tuningDunk.contest * (tuningDunk.brace - tuningDunk.bracePower * saturate(duelStrength(context, athlete.id)));
  if (pressure > tuningDunk.crowded) {
    makeChance -= timeline.risk * contestScale;
  }
  if (powerFinish(context, athlete, timeline)) {
    makeChance -= tuningDunk.forced + timeline.risk * tuningDunk.forcedRisk;
  }
  if (!context.s.ball.willScore && (athlete.actK < 0 || randomUnit(context.s) >= makeChance)) {
    missDunk(context, athlete, player, athlete.actVar);
    return;
  }
  const challengerId = hasBeatenDefender(context, player);
  const finishPower = clamp(tuningDunk.power + timeline.tier * tuningDunk.powerTier + tuningDunk.powerSkill * effectiveRating(context, athlete.id, "dunk"), .2, 1);
  const passerId = assistSource(context, athlete);
  slamBall(context, athlete, player, passerId, finishPower);
  awardEnergy(context, athlete.id, timeline.volt);
  emitBallAction(context, "dunk", athlete, challengerId, finishPower, athlete.actVar);
  if (timeline.tier >= 4) {
    triggerSlowMotion(context);
  }
}
// Drive the ball down at 6.4 m/s for a one-point base attempt, retain the passer, count the dunk and apply any shock to nearby grounded defenders before scoring bonuses are resolved at the net.
function slamBall(context, athlete, player, assist, finishPower) {
  const ball = context.s.ball;
  releaseBall(context, ballModes.Shot, athlete.id);
  ball.feed = assist;
  ball.worth = 1;
  ball.hoop = player.dir;
  ball.willScore = true;
  ball.quality = 1;
  const nominalSecondsToRim = tuningAir.above / tuningDunk.slam;
  ball.vx = clamp((attackHoopX(player) - ball.x) / nominalSecondsToRim, -3, 3);
  ball.vz = clamp(-ball.z / nominalSecondsToRim, -3, 3);
  ball.vy = -tuningDunk.slam;
  athlete.actK = finishPower;
  const stats = context.s.stats[athlete.id];
  stats.fga++;
  stats.dunks++;
  const triggersTierShock = athlete.big >= 1 || hasUnlimitedTurbo(context, player.team) && athlete.big >= 3 * bigStepTime;
  const shockRadius = Math.max(player.fx.dunkShock, triggersTierShock ? tuningDunk.shock : 0);
  if (!(shockRadius <= 0)) {
    for (let index = player.opp; index < player.opp + teamSize; index++) {
      const point = context.s.athletes[index];
      const value = lengthXZ(point.x - attackHoopX(player), point.z);
      if (!(point.y > 0 || !isStanding(point) || value > shockRadius)) {
        if (triggersTierShock && value < tuningDunk.flat && context.men[index].fx.worstFall >= 2) {
          knockDown(context, point, athleteActions.Knocked, athlete.id, .9, 1, tuningThrow.quake);
        } else {
          stumble(context, point, athlete.id, .8);
        }
        if (triggersTierShock) {
          point.big = athlete.big;
        }
      }
    }
  }
}
const missedDunkBall = {
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0
};
const missedDunkPrediction = createShotPrediction();
// Keep the feed and sample up to eight rim trajectories at 6.5 m/s, taking the first predicted miss or the last sample before counting one attempt and emitting dunkMiss.
function missDunk(context, athlete, player, eventVariant) {
  const state = context.s;
  const ball = state.ball;
  const assist = ball.feed;
  releaseBall(context, ballModes.Shot, athlete.id);
  ball.feed = assist;
  ball.worth = 1;
  ball.hoop = player.dir;
  ball.quality = .2;
  for (let index = 0; index < 8; index++) {
    const value = (randomUnit(state) - .5) * 2.6 + (index > 3 ? Math.PI * .5 * index : 0);
    const value2 = attackHoopX(player) + player.dir * Math.cos(value) * courtDimensions.rimR - ball.x;
    const value3 = Math.sin(value) * courtDimensions.rimR - ball.z;
    const value4 = courtDimensions.rimY - ball.y;
    const ratio = tuningDunk.clank / (Math.sqrt(value2 * value2 + value4 * value4 + value3 * value3) || 1);
    missedDunkBall.x = ball.x;
    missedDunkBall.y = ball.y;
    missedDunkBall.z = ball.z;
    missedDunkBall.vx = value2 * ratio;
    missedDunkBall.vy = value4 * ratio;
    missedDunkBall.vz = value3 * ratio;
    if (!traceShot(missedDunkBall, player.dir, context.cfg.mods.bounce, 3, missedDunkPrediction).good) {
      break;
    }
  }
  ball.vx = missedDunkBall.vx;
  ball.vy = missedDunkBall.vy;
  ball.vz = missedDunkBall.vz;
  athlete.actK = -1;
  state.stats[athlete.id].fga++;
  emitBallAction(context, "dunkMiss", athlete, hasBeatenDefender(context, player), .5, eventVariant);
}
function nearestBlocker(context, player) {
  const ball = context.s.ball;
  let nearest = -1;
  let distance = tuningDuel.reach;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const athlete = context.s.athletes[index];
    if (athlete.act !== athleteActions.Block || athlete.y < tuningDuel.high || athlete.actK !== 0) {
      continue;
    }
    const player2 = context.men[index];
    const value = athlete.y + player2.reach;
    const value2 = ball.y > value ? ball.y - value : 0;
    const maxValue = Math.max(0, playerDistance(athlete, ball) - tuningDuel.arm);
    const magnitude = Math.sqrt(value2 * value2 + maxValue * maxValue);
    if (magnitude < distance) {
      distance = magnitude;
      nearest = index;
    }
  }
  return nearest;
}
function hasBeatenDefender(context, player) {
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const athlete = context.s.athletes[index];
    const value = athlete.act === athleteActions.Knocked || athlete.act === athleteActions.Stumble;
    if ((athlete.act === athleteActions.Block ? athlete.y > 0 && athlete.actK < 0 : value && athlete.actT <= tuningDuel.lead + 2 * tickSeconds) && playerDistance(athlete, context.s.ball) < tuningDuel.reach + tuningDuel.arm + .4) {
      return index;
    }
  }
  return -1;
}
// Weigh dunk strength and the 0.13 Big Air bonus against block strength and apex timing with seeded variation, returning false only for a clean block.
function resolveDunkContest(context, athlete, player, tier, forced) {
  const state = context.s;
  const blockerId = nearestBlocker(context, player);
  if (blockerId < 0) {
    return true;
  }
  const blocker = state.athletes[blockerId];
  const dunkStrength = tuningDuel.dunk * effectiveRating(context, athlete.id, "dunk") + tuningDuel.power * duelStrength(context, athlete.id) + tuningDuel.tier * (tier - 1) - (forced ? tuningDuel.forced : 0) + (hasBigAir(context, player.team) ? tuningPower.air.strong : 0);
  const apexProximity = 1 - saturate(Math.abs(blocker.vy) / tuningDuel.apex[blocker.actVar]);
  const blockStrength = tuningDuel.swat * effectiveRating(context, blockerId, "swat") + tuningDuel.sky * blocker.big + tuningDuel.body * duelStrength(context, blockerId) + tuningDuel.timing * apexProximity;
  const dunkMargin = dunkStrength - blockStrength + tuningDuel.edge + bellCurve(state) * tuningDuel.luck;
  if (dunkMargin < -tuningDuel.clean) {
    deflectShot(context, blocker, athlete, clamp(.5 - dunkMargin, .4, 1));
    stuffFinisher(context, athlete, blocker);
    return false;
  }
  blocker.actK = -1;
  if (dunkMargin > tuningDuel.poster) {
    emitAction(context, "poster", athlete, blockerId);
    state.ball.willScore = true;
    awardEnergy(context, athlete.id, tuningVolt.poster);
    if (context.men[blockerId].fx.worstPoster >= 2) {
      knockDown(context, blocker, athleteActions.Knocked, athlete.id, clamp(.5 + dunkMargin, .4, 1), 1, tuningThrow.poster * lerp(1, tuningThrow.posterBig, athlete.big));
    } else {
      stumble(context, blocker, athlete.id, .7);
    }
    blocker.big = athlete.big;
    triggerSlowMotion(context);
  } else {
    if (dunkMargin < tuningDuel.lost) {
      athlete.actK = -1;
    }
  }
  return true;
}
const oopHeightThreshold = .8;
function selectAlleyOop(context, athlete, player) {
  const rating = player.stats.dunk + athlete.heat * player.heats.dunk;
  let result = 0;
  for (const alleyOop of alleyOops) {
    if (alleyOop.need <= rating) {
      result++;
    }
  }
  if (result <= 1) {
    return 0;
  }
  if (randomUnit(context.s) < .5) {
    return result - 1;
  }
  return Math.floor(randomUnit(context.s) * result);
}
function beginAlleyOop(context, athlete, player) {
  const move = selectAlleyOop(context, athlete, player);
  beginAction(athlete, athleteActions.Oop, move, alleyOops[move].dur, athlete.hand);
  athlete.big = oopHeightThreshold;
  athlete.sx = athlete.x;
  athlete.sy = 0;
  athlete.sz = athlete.z;
  targetDunk(player, athlete, alleyOops[move].over);
}

export { advanceDunkAction, advanceLayupAction, beginAlleyOop, beginDunk, beginLayup, canApproachDunk, canLayup, chooseDunkTier, finishTimeline, glassTimes, isOffGlass, missDunk, resolveDunkContest, setOopTimeline, slamBall }
