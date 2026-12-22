// Jumper selection, release, contest and launch. See issues 031.

import { attackHoopX, beginAction, bindSimulationState, clearAction, distanceToHoop, effectiveRating, emitAction, emitBallAction, hasHeatWave, horizontalSpeed, isFrozen, jumpMultiplier, ownsBall, playerDistance, turnToward } from '../context.js'
import { tuningAir, tuningArc, tuningBounce, tuningBy, tuningContest, tuningFlow, tuningLayup, tuningMove, tuningPass, tuningPower, tuningShoot, tuningVolt } from '../attributes.js'
import { athleteActions, ballModes, ballRadius, courtDimensions, gravityMetersPerSecondSquared, inputButtons, teamSize } from '../../catalog/rules.js'
import { bellCurve, clamp, lengthXZ, lerp, randomRange, randomUnit, saturate, smoothstep, yawFromDirection } from '../math.js'
import { jumpShots, layupIndex, pumpFake, shotIndex } from '../../catalog/moves.js'
import { createShotPrediction, traceShot } from '../ball/physics.js'
import { directionToHoop } from './tricks.js'
import { canWinWithBasket, releaseBall } from '../possession.js'
import { addCharge } from '../energy.js'
import { accelerateToward, approachAngle, avoidBackboard, landAthlete, movingWithInput, steerFacing } from '../movement.js'

function shotSkill(context, athleteId, distance, setFeet) {
  const {
    fx,
    team
  } = context.men[athleteId];
  const value = hasHeatWave(context, team) ? tuningPower.fire.hand : isFrozen(context, team) ? -tuningPower.cold.shot : 0;
  if (distance <= courtDimensions.arcR) {
    const value2 = tuningShoot.insideAt - distance;
    return value + tuningBy(tuningShoot.inside, effectiveRating(context, athleteId, "shoot") + (setFeet ? fx.setShoot / 98 : 0)) + value2 * (value2 > 0 ? tuningShoot.closer : tuningShoot.farther);
  }
  const value3 = effectiveRating(context, athleteId, "deep");
  return value + tuningBy(tuningShoot.outside, value3) + context.cfg.mods.deepAcc - Math.max(0, distance - tuningShoot.rangeFrom) * tuningShoot.range * lerp(1, tuningShoot.rangeDeep, clamp(value3, 0, 1.2)) - Math.max(0, distance - tuningShoot.heaveFrom) * tuningShoot.heave;
}
const closestContest = {
  id: -1
};
function contestStrength(context, shooter, defender) {
  if (defender.act === athleteActions.Ankles || defender.act === athleteActions.Knocked || defender.act === athleteActions.Stuffed || defender.act === athleteActions.Dive) {
    return 0;
  }
  const player = context.men[defender.id];
  const player2 = context.men[shooter.id];
  const contestRange = player.fx.contestRange;
  const value = playerDistance(shooter, defender);
  if (value > tuningContest.range * contestRange) {
    return 0;
  }
  const value2 = 1 - smoothstep(tuningContest.full * contestRange, tuningContest.range * contestRange, value);
  const value3 = defender.act === athleteActions.Block && (shooter.act === athleteActions.Shot || shooter.act === athleteActions.Layup) ? smoothstep(tuningContest.fooled[0], tuningContest.fooled[1], defender.actT - shooter.actT) : 0;
  const value4 = defender.y > .08 ? lerp(tuningContest.jumping, tuningContest.standing, value3) : defender.stance ? tuningContest.stance : tuningContest.standing;
  const value5 = isFrozen(context, player.team) || defender.stun > 0 || defender.act === athleteActions.Stumble || defender.act === athleteActions.Steal || defender.act === athleteActions.Shove ? tuningContest.busy : lerp(1, tuningContest.busy, value3);
  const value6 = attackHoopX(player2) - shooter.x;
  const value7 = -shooter.z;
  const value8 = Math.sqrt(value6 * value6 + value7 * value7) || 1;
  const value9 = value > .05 ? ((defender.x - shooter.x) * value6 + (defender.z - shooter.z) * value7) / (value8 * value) : 1;
  const value10 = clamp((player.reach - player2.reach) * tuningContest.tall, tuningContest.tallMin, tuningContest.tallMax);
  return value2 * value5 * saturate(value4 * tuningBy(tuningContest.swat, effectiveRating(context, defender.id, "swat")) + value10 * value2) * lerp(tuningContest.behind, 1, smoothstep(tuningContest.side[0], tuningContest.side[1], value9));
}
function shotContest(context, shooter) {
  const player = context.men[shooter.id];
  let strongest = 0;
  let others = 0;
  closestContest.id = -1;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const value = contestStrength(context, shooter, context.s.athletes[index]);
    if (value > strongest) {
      others += strongest;
      strongest = value;
      closestContest.id = index;
    } else {
      others += value;
    }
  }
  return saturate(strongest + others * tuningContest.second);
}
const shotGrades = {
  bonus: 0,
  saves: 0,
  quality: 0,
  grade: 0
};
// Measure the stored takeoff coordinates sx and sz from the attacking hoop in metres, counting only distances strictly greater than 6.2 as deep.
const launchedDeep = (player, athlete) => lengthXZ(attackHoopX(player) - athlete.sx, athlete.sz) > courtDimensions.arcR;
// Interpolate the perfect half-window in seconds from the shoot or deep rating, then apply the athlete modifier and a 1.6× Lights Out or 2× Heat Wave multiplier.
function perfectWindow(context, player, deep) {
  return tuningBy(deep ? tuningShoot.perfectDeep : tuningShoot.perfect, saturate(effectiveRating(context, player.id, deep ? "deep" : "shoot"))) * player.fx.perfectWindow * (context.s.lightsTeam === player.team ? tuningShoot.lightsWindow : hasHeatWave(context, player.team) ? tuningPower.fire.window : 1);
}
// Write the shared accuracy adjustment, miss recovery fraction, quality and grade from seconds relative to ideal, using inclusive perfect (0) and good (1) windows before distinguishing early (2) from late (3).
function gradeRelease(context, player, deep, error) {
  const absoluteError = Math.abs(error);
  const perfect = perfectWindow(context, player, deep);
  const good = Math.max(tuningShoot.good, perfect + tuningShoot.goodMin);
  shotGrades.saves = 0;
  if (absoluteError <= perfect) {
    shotGrades.bonus = 0;
    shotGrades.saves = tuningShoot.perfectSaves[deep ? 1 : 0];
    shotGrades.quality = 1;
    shotGrades.grade = 0;
  } else if (absoluteError <= good) {
    const ratio = (absoluteError - perfect) / (good - perfect);
    shotGrades.bonus = lerp(tuningShoot.goodBonus, 0, ratio);
    shotGrades.quality = lerp(tuningShoot.goodLook[0], tuningShoot.goodLook[1], ratio);
    shotGrades.grade = 1;
  } else {
    const value = saturate((absoluteError - good) / (tuningShoot.badAt - good));
    shotGrades.bonus = -tuningShoot.badLoss * value;
    shotGrades.quality = lerp(tuningShoot.badLook[0], tuningShoot.badLook[1], value);
    shotGrades.grade = error < 0 ? 2 : 3;
  }
}
function gradeTap() {
  shotGrades.bonus = tuningShoot.tap;
  shotGrades.saves = 0;
  shotGrades.quality = tuningShoot.tapLook;
  shotGrades.grade = 1;
}
// Add the timing bonus, then recover a fraction of the remaining miss probability on perfect releases, tapering that fraction linearly from full strength at 7.2 m to zero at 12 m.
function applyReleaseGrade(accuracy, distance) {
  const adjusted = accuracy + shotGrades.bonus;
  return adjusted + (1 - adjusted) * shotGrades.saves * saturate((tuningShoot.perfectReach[1] - distance) / (tuningShoot.perfectReach[1] - tuningShoot.perfectReach[0]));
}
const contestPenalty = (pressure, weight) => lerp(1, tuningContest.worst, saturate(pressure * weight));
// Weight deep contests by 0.9 times the athlete modifier and closer contests by shooting skill, scaling either weight to 40% during Heat Wave.
const contestWeight = (context, athleteId, deep) => (deep ? tuningContest.deep * context.men[athleteId].fx.deepContest : tuningBy(tuningContest.close, effectiveRating(context, athleteId, "shoot"))) * (hasHeatWave(context, context.men[athleteId].team) ? tuningPower.fire.guarded : 1);
// Return elapsed time, pace-adjusted ideal and automatic release times and both timing windows in seconds while a shot is pending, including a queued tap with actK below zero.
function shotMeter(state, config, athleteId) {
  const athlete = state.athletes[athleteId];
  if (!athlete || athlete.act !== athleteActions.Shot || athlete.actK > 0) {
    return null;
  }
  const context = bindSimulationState(state, config);
  const player = context.men[athleteId];
  const shot = jumpShots[athlete.actVar];
  const perfectWindow2 = perfectWindow(context, player, launchedDeep(player, athlete));
  return {
    t: athlete.actT,
    ideal: shot.ideal / player.pace,
    perfect: perfectWindow2,
    good: Math.max(tuningShoot.good, perfectWindow2 + tuningShoot.goodMin),
    auto: shot.auto / player.pace
  };
}
const shotGravity = gravityMetersPerSecondSquared;
const trialBall = {
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0
};
const shotPrediction = createShotPrediction();
const aimAttempts = 4;
const boardFromRim = courtDimensions.boardX - ballRadius - courtDimensions.hoopX;
const arcHeight = distance => clamp(tuningArc.base + tuningArc.perM * distance, tuningArc.min, tuningArc.max);
function solveArc(ball, targetX, targetZ, above) {
  const apex = Math.max(courtDimensions.rimY + above, ball.y + .12);
  ball.vy = Math.sqrt(2 * shotGravity * (apex - ball.y));
  const duration = ball.vy / shotGravity + Math.sqrt(2 * (apex - courtDimensions.rimY) / shotGravity);
  ball.vx = (targetX - ball.x) / duration;
  ball.vz = (targetZ - ball.z) / duration;
  return duration;
}
function solveBank(ball, end, time, offset, z) {
  const value = ball.x * end;
  const value2 = courtDimensions.boardX - ballRadius - value;
  if (value2 < .12) {
    return 0;
  }
  const ratio = value2 / time;
  const ratio2 = (boardFromRim + offset) / (tuningBounce.board * ratio);
  const boardGrip = tuningBounce.boardGrip;
  const ratio3 = (z - ball.z) / (time + boardGrip * ratio2);
  const ratio4 = (courtDimensions.rimY - ball.y + .5 * shotGravity * time * time + boardGrip * shotGravity * time * ratio2 + .5 * shotGravity * ratio2 * ratio2) / (time + boardGrip * ratio2);
  const value3 = ball.y + ratio4 * time - .5 * shotGravity * time * time;
  if (boardGrip * (ratio4 - shotGravity * time) - shotGravity * ratio2 > -.9 || value3 < courtDimensions.rimY + .16 || value3 > courtDimensions.boardY1 - .12 || Math.abs(ball.z + ratio3 * time) > courtDimensions.boardHalfW - .12) {
    return 0;
  }
  ball.vx = ratio * end;
  ball.vy = ratio4;
  ball.vz = ratio3;
  return time + ratio2;
}
function resetTrial(ball) {
  trialBall.x = ball.x;
  trialBall.y = ball.y;
  trialBall.z = ball.z;
  return trialBall;
}
function commitTrajectory(ball, duration, good) {
  ball.vx = trialBall.vx;
  ball.vy = trialBall.vy;
  ball.vz = trialBall.vz;
  ball.dur = duration;
  ball.willScore = good;
}
// Try trajectories for the requested make or miss first, then on failure aim at hoop centre with 0.5 m extra arc and set willScore from a flight simulation capped at four seconds.
function planShotTrajectory(state, ball, plan) {
  if (plan.good ? aimMake(state, ball, plan) : aimMiss(state, ball, plan)) {
    return;
  }
  const flightSeconds = solveArc(resetTrial(ball), plan.hoop * courtDimensions.hoopX, 0, plan.above + .5);
  commitTrajectory(ball, flightSeconds, traceShot(trialBall, plan.hoop, plan.lively, aimAttempts, shotPrediction).good);
}
function aimMake(state, ball, plan) {
  const value = plan.hoop * courtDimensions.hoopX;
  if (plan.glass) {
    for (let index = 0; index < 6; index++) {
      const value2 = solveBank(resetTrial(ball), plan.hoop, tuningArc.bankTime + index * .05, 0, 0);
      if (value2 > 0 && traceShot(trialBall, plan.hoop, plan.lively, aimAttempts, shotPrediction).good) {
        commitTrajectory(ball, value2, true);
        return true;
      }
    }
  }
  if (plan.quality < .97 && randomUnit(state) < tuningArc.rattle) {
    for (let index2 = 0; index2 < 3; index2++) {
      const value3 = randomRange(state, tuningArc.rattleOff[0], tuningArc.rattleOff[1]);
      const value4 = randomUnit(state) * Math.PI * 2;
      const value5 = solveArc(resetTrial(ball), value + Math.cos(value4) * value3, Math.sin(value4) * value3, plan.above);
      if (traceShot(trialBall, plan.hoop, plan.lively, aimAttempts, shotPrediction).good && shotPrediction.t < value5 + tuningArc.rattleTime) {
        commitTrajectory(ball, value5, true);
        return true;
      }
    }
  }
  const value6 = randomUnit(state) * tuningArc.swish;
  const value7 = randomUnit(state) * Math.PI * 2;
  for (let index3 = 0; index3 < 6; index3++) {
    const value8 = index3 === 0 ? value6 : 0;
    const value9 = solveArc(resetTrial(ball), value + Math.cos(value7) * value8, Math.sin(value7) * value8, plan.above + Math.max(0, index3 - 1) * .45);
    if (traceShot(trialBall, plan.hoop, plan.lively, aimAttempts, shotPrediction).good) {
      commitTrajectory(ball, value9, true);
      return true;
    }
  }
  return false;
}
function aimMiss(state, ball, plan) {
  const value = plan.hoop * courtDimensions.hoopX;
  const value2 = value - ball.x;
  const value3 = Math.sqrt(value2 * value2 + ball.z * ball.z) || 1;
  const ratio = value2 / value3;
  const ratio2 = -ball.z / value3;
  const value4 = plan.quality < tuningArc.airQuality && !plan.glass && randomUnit(state) < tuningArc.airChance;
  for (let index = 0; index < 9; index++) {
    const value5 = randomRange(state, tuningArc.missNear[0], tuningArc.missNear[1]);
    const value6 = randomRange(state, tuningArc.missFar[0], tuningArc.missFar[1]);
    const value7 = lerp(value6, value5, clamp(plan.quality, 0, 1)) + index * .012;
    let result;
    let result2;
    if (value4) {
      result = -tuningBy(tuningArc.airShort, randomUnit(state));
      result2 = bellCurve(state) * tuningArc.airWide;
    } else if (plan.lean !== 0) {
      result = plan.lean * value7 * randomRange(state, .75, 1);
      result2 = bellCurve(state) * value7 * tuningArc.missWide;
    } else {
      const value8 = randomUnit(state) * Math.PI * 2;
      result = Math.cos(value8) * value7;
      result2 = Math.sin(value8) * value7;
    }
    let result3 = 0;
    if (plan.glass && index < 5) {
      result3 = solveBank(resetTrial(ball), plan.hoop, tuningArc.bankTime + randomUnit(state) * .12, result, result2);
    }
    if (result3 === 0) {
      result3 = solveArc(resetTrial(ball), value + ratio * result - ratio2 * result2, ratio2 * result + ratio * result2, plan.above);
    }
    traceShot(trialBall, plan.hoop, plan.lively, aimAttempts, shotPrediction);
    if (!shotPrediction.good && (shotPrediction.touches > 0 || value4)) {
      commitTrajectory(ball, result3, false);
      return true;
    }
  }
  return false;
}
const jumperShot = shotIndex("jumper");
const fadeawayShot = shotIndex("fade");
const floaterShot = shotIndex("floater");
const hookShot = shotIndex("hook");
const moonshot = shotIndex("sky");
const fingerRoll = layupIndex("finger");
const scoopLayup = layupIndex("scoop");
const reverseLayup = layupIndex("reverse");
const euroStep = layupIndex("euro");
const approachSpeed = (player, athlete) => {
  const forward = directionToHoop(player, athlete);
  return athlete.vx * forward.x + athlete.vz * forward.z;
};
const assistSource = (context, athlete) => context.s.ball.feed !== athlete.id && athlete.sinceCatch < tuningFlow.assist ? context.s.ball.feed : -1;
const passAccuracy = (context, passer) => passer < 0 ? 0 : tuningBy(tuningPass.served, effectiveRating(context, passer, "dish"));
const offensiveBoardBoost = (player, athlete) => player.fx.boardAccT > 0 && athlete.perkT > 0 ? player.fx.boardAcc : 0;
const shotPlan = {
  hoop: 1,
  good: false,
  quality: 0,
  lean: 0,
  above: 0,
  glass: false,
  lively: 1
};
// Detach the ball, record the passer, base points and target hoop, draw the seeded outcome before planning flight with court bounce, then record one attempt and a two-point attempt when applicable.
function launchShot(context, athlete, player, accuracy, points, assist) {
  const ball = context.s.ball;
  releaseBall(context, ballModes.Shot, athlete.id);
  ball.feed = assist;
  ball.worth = points;
  ball.hoop = player.dir;
  shotPlan.hoop = player.dir;
  shotPlan.good = randomUnit(context.s) < accuracy;
  shotPlan.lively = context.cfg.mods.bounce;
  planShotTrajectory(context.s, ball, shotPlan);
  ball.quality = shotPlan.quality;
  const shooterStats = context.s.stats[athlete.id];
  shooterStats.fga++;
  if (points === 2) {
    shooterStats.twoa++;
  }
}
function awardCraft(context, athlete, points, assist, value) {
  if (assist >= 0 && athlete.chain === 0 && athlete.sinceCatch - athlete.actT < tuningVolt.fed || value) {
    addCharge(context, athlete.id, Math.max(0, tuningVolt.craft - (points === 2 ? tuningVolt.deep : 0) - (assist >= 0 ? tuningVolt.assist : 0)));
  }
}
// Check a close hook for a big, shielded or hook-boosted shooter first, then a fadeaway from retreating speed or stick input, then a floater above 1.5 m/s toward the hoop between 1.7 and 4.4 m, defaulting to a jumper.
function standardShot(context, athlete, player) {
  const command = context.inp[athlete.id];
  const forward = directionToHoop(player, athlete);
  const distance = distanceToHoop(player, athlete);
  const speed = approachSpeed(player, athlete);
  const stick = command.mx * forward.x + command.mz * forward.z;
  if (distance < tuningShoot.hookTo && distance > tuningLayup.close && speed < tuningShoot.hookMoving && (player.def.pos === "BIG" || athlete.stance || player.fx.hookAcc > 0)) {
    return hookShot;
  }
  if (distance < tuningShoot.fadeTo && (speed < -tuningShoot.fadeMoving || stick < -tuningShoot.fadeStick) && player.stats.shoot > tuningShoot.fadeNeed) {
    return fadeawayShot;
  }
  if (speed > tuningShoot.floaterMoving && distance > tuningShoot.floaterFrom && distance < tuningShoot.floaterTo) {
    return floaterShot;
  }
  return jumperShot;
}
// At the current position return 1 for a potential deep winner under Lights Out, 0.8 for any other potential winner, 0.7 for other deep shots under Lights Out or Heat Wave and zero otherwise.
function moonshotIntensity(context, athlete, player) {
  const lights = context.s.lightsTeam === player.team;
  const deep = distanceToHoop(player, athlete) > courtDimensions.arcR;
  const charged = deep && (lights || hasHeatWave(context, player.team));
  if (canWinWithBasket(context, player.team, deep ? 2 : 1)) {
    if (charged && lights) {
      return 1;
    }
    return tuningShoot.winner;
  }
  if (charged) {
    return tuningShoot.lit;
  }
  return 0;
}
function selectJumper(context, athlete, player) {
  const shot = standardShot(context, athlete, player);
  if (shot === jumperShot && moonshotIntensity(context, athlete, player) > 0) {
    return moonshot;
  }
  return shot;
}
// Start the pace-scaled variant, upgrading only a standard jumper with a positive factor to Moonshot, save the gather origin separately from takeoff and emit shoot with factor in v and variant index in k.
function beginJumper(context, athlete, player) {
  const shot = selectJumper(context, athlete, player);
  const intensity2 = moonshotIntensity(context, athlete, player);
  beginAction(athlete, athleteActions.Shot, shot, jumpShots[shot].dur / player.pace, shot === hookShot ? player.hand : 0);
  athlete.big = intensity2;
  athlete.tx = athlete.x;
  athlete.ty = 0;
  athlete.tz = athlete.z;
  athlete.sx = athlete.x;
  athlete.sy = 0;
  athlete.sz = athlete.z;
  emitAction(context, "shoot", athlete, -1, intensity2, shot);
}
// Save takeoff before movement on the first tick past liftoff, convert a manual release before liftoff to a pump fake, queue releases in the first 50 ms from liftoff for grade 1 at ideal time and grade a held shot at the automatic deadline.
function advanceJumper(context, athlete, player) {
  const shot = jumpShots[athlete.actVar];
  const dt = context.dt;
  const time = athlete.actT;
  const liftoffSeconds = shot.liftoff / player.pace;
  const landingSeconds = (shot.dur - tuningAir.settle) / player.pace;
  const idealSeconds = shot.ideal / player.pace;
  const autoReleaseSeconds = shot.auto / player.pace;
  const toHoopX = attackHoopX(player) - athlete.x;
  const toHoopZ = -athlete.z;
  const distanceOrOne = lengthXZ(toHoopX, toHoopZ) || 1;
  if (ownsBall(context, athlete)) {
    steerFacing(athlete, yawFromDirection(toHoopX, toHoopZ) + (athlete.actVar === hookShot ? athlete.actDir * tuningShoot.hookTurn : 0), time, liftoffSeconds * tuningShoot.square, dt);
  }
  if (time <= liftoffSeconds) {
    const value = athlete.actVar === fadeawayShot ? -tuningShoot.fadeSpeed : athlete.actVar === floaterShot ? Math.min(tuningShoot.floaterSpeed, Math.max(0, approachSpeed(player, athlete))) : 0;
    accelerateToward(athlete, toHoopX / distanceOrOne * value, toHoopZ / distanceOrOne * value, tuningShoot.gather * context.cfg.mods.traction, dt);
  } else {
    if (time - dt <= liftoffSeconds) {
      athlete.sx = athlete.x;
      athlete.sy = athlete.y;
      athlete.sz = athlete.z;
      emitAction(context, "jump", athlete, -1, .35);
    }
    const ratio = (time - liftoffSeconds) / (landingSeconds - liftoffSeconds);
    if (ratio < 1) {
      const value2 = shot.hop * tuningBy(tuningShoot.hop, effectiveRating(context, athlete.id, "dunk")) * jumpMultiplier(context, player.team);
      athlete.y = 4 * value2 * ratio * (1 - ratio);
      athlete.vy = 4 * value2 * (1 - 2 * ratio) / (landingSeconds - liftoffSeconds);
      if (!ownsBall(context, athlete)) {
        movingWithInput(context, athlete);
      }
    } else {
      if (athlete.y > 0) {
        landAthlete(context, athlete);
      }
      if (ownsBall(context, athlete) || !movingWithInput(context, athlete)) {
        accelerateToward(athlete, 0, 0, tuningMove.brake, dt);
      }
    }
  }
  avoidBackboard(context, athlete);
  if (ownsBall(context, athlete)) {
    const matches = (context.inp[athlete.id].buttons & inputButtons.SHOOT) !== 0;
    if (athlete.actK === 0 && !matches && time < liftoffSeconds && context.soft[athlete.id] <= 0) {
      switchToPump(context, athlete);
      return;
    }
    if (athlete.actK === 0 && !matches) {
      if (time < liftoffSeconds + tuningShoot.earliest) {
        athlete.actK = -1;
      } else {
        gradeRelease(context, player, launchedDeep(player, athlete), time - idealSeconds);
        releaseJumper(context, athlete, player);
      }
    } else {
      if (athlete.actK < 0 && time >= idealSeconds) {
        gradeTap();
        releaseJumper(context, athlete, player);
      } else {
        if (time >= autoReleaseSeconds) {
          gradeRelease(context, player, launchedDeep(player, athlete), autoReleaseSeconds - idealSeconds);
          releaseJumper(context, athlete, player);
        }
      }
    }
  }
  if (time >= athlete.actDur) {
    clearAction(athlete);
  }
}
// Use takeoff range and gather displacement for base accuracy, apply shot, perk and pass modifiers, exempt fades and floaters from the movement penalty, then apply timing and weighted pressure before clamping to 0.02–0.985.
function jumperAccuracy(context, athlete, player, pressure) {
  const shot = jumpShots[athlete.actVar];
  const effects = player.fx;
  const distance = lengthXZ(attackHoopX(player) - athlete.sx, athlete.sz);
  const deep = distance > courtDimensions.arcR;
  const setFeet = lengthXZ(athlete.sx - athlete.tx, athlete.sz - athlete.tz) <= effects.setSpeed * effects.setSpeed / (2 * tuningShoot.gather) + .012;
  let baseChance = shotSkill(context, athlete.id, distance, setFeet) + shot.acc + offensiveBoardBoost(player, athlete) + passAccuracy(context, assistSource(context, athlete)) + (athlete.actVar === hookShot ? effects.hookAcc : 0);
  baseChance -= tuningShoot.moving * Math.max(0, horizontalSpeed(athlete) - tuningShoot.movingFrom) * (athlete.actVar === fadeawayShot || athlete.actVar === floaterShot ? 0 : 1);
  return clamp(applyReleaseGrade(baseChance, distance) * contestPenalty(pressure, shot.contest * contestWeight(context, athlete.id, deep)), tuningShoot.floor, tuningShoot.ceiling);
}
// Record the strongest defender and add 35% of all other pressure to the strongest contest, then allow a 65% blend toward lower catch pressure for a valid feed with no trick chain and less than 0.5 s between catch and gather.
function jumperContest(context, athlete) {
  const pressure = shotContest(context, athlete);
  if (assistSource(context, athlete) >= 0 && athlete.chain === 0 && athlete.sinceCatch - athlete.actT < tuningShoot.offCatch) {
    return Math.min(pressure, lerp(pressure, context.s.ball.crowd, tuningShoot.asCaught));
  }
  return pressure;
}
// Value the shot at two points only beyond 6.2 m at takeoff, set miss direction, arc and bank eligibility, award style before launch and emit release at the ball with defender in b, quality in v and grade in k.
function releaseJumper(context, athlete, player) {
  const pressure = jumperContest(context, athlete);
  const defender = closestContest.id;
  const {
    quality,
    grade
  } = shotGrades;
  const accuracy = jumperAccuracy(context, athlete, player, pressure);
  const distance = lengthXZ(attackHoopX(player) - athlete.sx, athlete.sz);
  const points = distance > courtDimensions.arcR ? 2 : 1;
  const assist = assistSource(context, athlete);
  shotPlan.quality = quality;
  shotPlan.lean = grade === 2 ? -1 : grade === 3 ? 1 : pressure > tuningShoot.shortFrom ? -1 : 0;
  shotPlan.above = arcHeight(distance) + (athlete.actVar === floaterShot ? tuningArc.floater : athlete.actVar === hookShot ? tuningArc.hook : 0) + tuningArc.sky * athlete.big;
  const absoluteHoopAngleRadians = Math.abs(approachAngle(player, athlete.x, athlete.z));
  shotPlan.glass = distance < tuningShoot.bankWithin && athlete.actVar !== hookShot && absoluteHoopAngleRadians > tuningShoot.bankAngle[0] && absoluteHoopAngleRadians < tuningShoot.bankAngle[1];
  awardCraft(context, athlete, points, assist, athlete.actVar !== floaterShot && pressure < tuningVolt.clean && (athlete.cdTrick > 0 || lengthXZ(athlete.sx - athlete.tx, athlete.sz - athlete.tz) > tuningVolt.slid));
  launchShot(context, athlete, player, accuracy, points, assist);
  athlete.actK = Math.max(.05, quality);
  emitBallAction(context, "release", athlete, defender, quality, grade);
}
function switchToPump(context, athlete) {
  const time = athlete.actT;
  beginPump(context, athlete);
  athlete.actT = time;
}
function beginPump(context, athlete) {
  beginAction(athlete, athleteActions.Pump, 0, pumpFake.dur / tuningShoot.tempo);
  emitAction(context, "pump", athlete);
}
function advancePump(context, athlete, player) {
  turnToward(athlete, yawFromDirection(attackHoopX(player) - athlete.x, -athlete.z), tuningMove.turnShot, context.dt);
  accelerateToward(athlete, 0, 0, tuningShoot.gather, context.dt);
  avoidBackboard(context, athlete);
  if (athlete.actT >= athlete.actDur) {
    clearAction(athlete);
  }
}

export { advanceJumper, advancePump, applyReleaseGrade, approachSpeed, assistSource, awardCraft, beginJumper, beginPump, closestContest, contestPenalty, contestWeight, euroStep, fingerRoll, gradeRelease, launchShot, offensiveBoardBoost, passAccuracy, reverseLayup, scoopLayup, selectJumper, shotContest, shotMeter, shotPlan, shotSkill, switchToPump }
