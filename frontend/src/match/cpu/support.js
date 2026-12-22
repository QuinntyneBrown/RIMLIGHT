// Computer support, positioning and recovery. See issues 036.

import { athleteActions, ballModes, courtDimensions, gravityMetersPerSecondSquared, inputButtons, teamOf, teamSize } from '../../catalog/rules.js'
import { canSprint, coast, cpuPlan, distanceAlongCourt, humanControlled, memoryIndex, moveToward, pressButton, steerTo } from './steering.js'
import { attackHoopX, distanceToHoop, effectiveRating, finishReleaseTime, horizontalSpeed, isStanding, ownsBall, playerDistance } from '../context.js'
import { angleDelta, bellCurve, clamp, lengthXZ, lerp, randomRange, randomUnit, saturate, smoothstep } from '../math.js'
import { contestPenalty, contestWeight, shotSkill } from '../actions/shoot.js'
import { tuningBoards, tuningBy, tuningShoot, tuningStrip, tuningTempo } from '../attributes.js'
import { ballFocus, occupiedDefender, speedToHoop } from './evaluation.js'
import { canTransition } from '../actions/controls.js'
import { evadingSteal } from '../actions/tricks.js'
import { blockHeight, canDive, chooseBlockHeight, shoveChance, stealChance, timeToBlock } from '../actions/defense.js'
import { jumpShots } from '../../catalog/moves.js'
import { hangingScorer } from '../movement.js'

const defensiveAssignments = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
const matchupCosts = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
// Evaluate six assignments in order, switching only for a cost improvement above 0.000001 and recording the opponent ID plus one and initial tracking coordinates when the mark changes.
function assignDefender(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory
  } = decision;
  for (let index = 0; index < teamSize; index++) {
    const athlete2 = state.athletes[player.own + index];
    const player2 = context.men[player.own + index];
    const value = humanControlled(context, athlete2);
    for (let index2 = 0; index2 < teamSize; index2++) {
      const athlete3 = state.athletes[player.opp + index2];
      const player3 = context.men[player.opp + index2];
      let result = Math.min(9, playerDistance(athlete2, athlete3)) * (value ? 1.6 : 1) + (isStanding(athlete2) ? 0 : 1.5);
      if (!value) {
        result += Math.abs(player2.def.body.height - player3.def.body.height) * 5 + Math.max(0, player3.stats.speed - player2.stats.speed) * .02;
        if (athlete2.ai[memoryIndex.MARK] === player.opp + index2 + 1) {
          result -= 2.6;
        }
      }
      matchupCosts[index][index2] = result;
    }
  }
  let bestAssignment = 0;
  let leastCost = 1 / 0;
  for (let index3 = 0; index3 < defensiveAssignments.length; index3++) {
    const [defensiveAssignment, defensiveAssignment2, defensiveAssignment3] = defensiveAssignments[index3];
    const value2 = matchupCosts[0][defensiveAssignment] + matchupCosts[1][defensiveAssignment2] + matchupCosts[2][defensiveAssignment3];
    if (value2 < leastCost - 1e-6) {
      leastCost = value2;
      bestAssignment = index3;
    }
  }
  const mark = player.opp + defensiveAssignments[bestAssignment][athlete.id - player.own];
  if (memory[memoryIndex.MARK] !== mark + 1) {
    memory[memoryIndex.MARK] = mark + 1;
    memory[memoryIndex.SEE_X] = state.athletes[mark].x;
    memory[memoryIndex.SEE_Z] = state.athletes[mark].z;
  }
  return mark;
}
const hoopBearing = {
  x: 0,
  z: 0,
  d: 0
};
function measureDirection(player, x, z) {
  const value = attackHoopX(player) - x;
  const value2 = -z;
  hoopBearing.d = lengthXZ(value, value2) || 1;
  hoopBearing.x = value / hoopBearing.d;
  hoopBearing.z = value2 / hoopBearing.d;
}
const expectedPoints = (context, athlete, distance) => (distance > courtDimensions.arcR ? 2 : 1) * (shotSkill(context, athlete.id, distance, true) + tuningShoot.hand);
// Track the assigned opponent with exponential lag, then handle shot contests, dunk clearance and pass reactions before guarding the ball, helping on a drive or shading the mark toward the ball.
function guardOpponent(decision) {
  const {
    c: context,
    s: state,
    a: defender,
    mem: memory,
    L: difficulty,
    N: traits,
    dt: stepSeconds
  } = decision;
  const ball = state.ball;
  const mark = assignDefender(decision);
  const opponent = state.athletes[mark];
  const opponentInfo = context.men[mark];
  if (memory[memoryIndex.PLAN] !== cpuPlan.GUARD) {
    memory[memoryIndex.PLAN] = cpuPlan.GUARD;
    memory[memoryIndex.HANDS] = memory[memoryIndex.HELP] = memory[memoryIndex.DOWN] = 0;
  }
  memory[memoryIndex.HANDS] = Math.max(0, memory[memoryIndex.HANDS] - stepSeconds);
  memory[memoryIndex.HELP] = Math.max(0, memory[memoryIndex.HELP] - stepSeconds);
  const trackingFraction = 1 - Math.exp(-stepSeconds / difficulty.lag);
  const trackedVelocityX = (opponent.x - memory[memoryIndex.SEE_X]) / difficulty.lag;
  const trackedVelocityZ = (opponent.z - memory[memoryIndex.SEE_Z]) / difficulty.lag;
  memory[memoryIndex.SEE_X] += (opponent.x - memory[memoryIndex.SEE_X]) * trackingFraction;
  memory[memoryIndex.SEE_Z] += (opponent.z - memory[memoryIndex.SEE_Z]) * trackingFraction;
  const ballFocus2 = ballFocus(context);
  if (contestRelease(decision, ballFocus2) || avoidFinisher(decision, ballFocus2) || ball.mode === ballModes.Pass && (ball.hoop === 0 ? challengePass(decision) : defendLob(decision))) {
    return;
  }
  if (ballFocus2.id === mark) {
    guardBallHandler(decision, opponent, opponentInfo, trackedVelocityX, trackedVelocityZ);
    return;
  }
  if (ball.mode === ballModes.Held && offerHelp(decision, ballFocus2)) {
    return;
  }
  const focusInfo = context.men[ballFocus2.id];
  const separationFactor = saturate((playerDistance(opponent, ballFocus2) - 2.5) / 5);
  const markToRimDistance = distanceToHoop(opponentInfo, opponent);
  const cushion = Math.min(markToRimDistance * .5, lerp(.9, 1.9, separationFactor) + clamp(.85 - expectedPoints(context, opponent, markToRimDistance), -.25, .6) * 1.4 + Math.max(0, difficulty.gap));
  measureDirection(opponentInfo, memory[memoryIndex.SEE_X], memory[memoryIndex.SEE_Z]);
  const focusProximityToRim = smoothstep(11, 8, distanceToHoop(focusInfo, ballFocus2));
  const perimeterThreat = markToRimDistance > courtDimensions.arcR ? focusProximityToRim * saturate((expectedPoints(context, opponent, markToRimDistance) * contestPenalty(.55, contestWeight(context, mark, true)) - .66) * 6) : 0;
  const shadeTowardBall = Math.max(.12 * separationFactor * lerp(.4, 1, focusProximityToRim), perimeterThreat * 1.1 / Math.max(2, playerDistance(opponent, ballFocus2)));
  const driveThreat = smoothstep(2, 4, speedToHoop(opponentInfo, opponent)) * smoothstep(9, 7, markToRimDistance);
  const targetX = memory[memoryIndex.SEE_X] + hoopBearing.x * cushion + (ballFocus2.x - opponent.x) * shadeTowardBall + opponent.vx * driveThreat * .2;
  const targetZ = memory[memoryIndex.SEE_Z] + hoopBearing.z * cushion + (ballFocus2.z - opponent.z) * shadeTowardBall + opponent.vz * driveThreat * .2;
  const recoveryUrgency = saturate((distanceToHoop(opponentInfo, defender) - markToRimDistance) / 1.5);
  const moveIntensity = Math.max(driveThreat, recoveryUrgency, .4 + .3 * focusProximityToRim * smoothstep(.8, 2.5, lengthXZ(targetX - defender.x, targetZ - defender.z)), state.rush > 0 ? .65 : 0);
  const followMarkVelocity = lengthXZ(trackedVelocityX, trackedVelocityZ) > tuningTempo.along || Math.max(driveThreat, recoveryUrgency) > .3;
  const targetDistance = lengthXZ(targetX - defender.x, targetZ - defender.z);
  const stanceCheckDistance = allowRest(decision, targetDistance < tuningTempo.far && Math.max(driveThreat, recoveryUrgency) < .3 && state.rush <= 0) ? targetDistance : steerTo(decision, targetX, targetZ, moveIntensity, driveThreat > .5 || recoveryUrgency > .7 ? .7 : 3.4, followMarkVelocity ? trackedVelocityX : 0, followMarkVelocity ? trackedVelocityZ : 0, tuningBy(tuningTempo.wrong, traits.calm));
  const distanceToMark = playerDistance(defender, opponent);
  maintainStance(decision, stanceCheckDistance < .5 && distanceToMark < 2 && horizontalSpeed(opponent) < 2, distanceToMark < 2.8 && horizontalSpeed(opponent) < 3);
}
function avoidFinisher(decision, finisher) {
  const {
    a: athlete
  } = decision;
  if (finisher.act !== athleteActions.Dunk && finisher.act !== athleteActions.Oop || finisher.y < .3 || !isStanding(athlete)) {
    return false;
  }
  const value = finisher.tx - finisher.x;
  const value2 = finisher.tz - finisher.z;
  const value3 = saturate(((athlete.x - finisher.x) * value + (athlete.z - finisher.z) * value2) / (value * value + value2 * value2 || 1));
  const value4 = finisher.x + value * value3;
  const value5 = finisher.z + value2 * value3;
  const value6 = athlete.x - value4;
  const value7 = athlete.z - value5;
  const value8 = lengthXZ(value6, value7);
  if (value8 > tuningTempo.under) {
    return false;
  }
  const value9 = Math.abs(value7) > .1 ? Math.sign(value7) : athlete.id % 2 ? 1 : -1;
  const value10 = value8 > .1 ? value6 / value8 : 0;
  const value11 = value8 > .1 ? value7 / value8 : value9;
  const matches = value10 * Math.sign(finisher.tx) > .3;
  steerTo(decision, value4 + (matches ? 0 : value10) * (tuningTempo.under + .5), value5 + (matches ? value9 : value11) * (tuningTempo.under + .5), .75);
  return true;
}
function allowRest({
  a: value,
  mem: value2
}, allow) {
  if (horizontalSpeed(value) >= .5) {
    value2[memoryIndex.REST] = tuningTempo.rest;
  }
  return allow && horizontalSpeed(value) < .5 && value2[memoryIndex.REST] > 0;
}
function maintainStance({
  a: value,
  mem: value2,
  out: input,
  dt: value3
}, force, hold) {
  if (value.stance) {
    value2[memoryIndex.DOWN] = Math.max(0, value2[memoryIndex.DOWN] - value3);
  } else {
    value2[memoryIndex.DOWN] = tuningTempo.down;
  }
  if ((input.buttons & inputButtons.TURBO) === 0 && (force || value.stance && (hold || value2[memoryIndex.DOWN] > 0))) {
    input.buttons |= inputButtons.STANCE;
  }
}
const hesitationPressure = athlete => smoothstep(tuningTempo.dawdle[0], tuningTempo.dawdle[1], athlete.sinceCatch) * smoothstep(1.4, .5, horizontalSpeed(athlete));
function guardBallHandler(decision, opponent, opponentInfo, value, value2) {
  const {
    c: context,
    a: athlete,
    mem: memory,
    L: difficulty
  } = decision;
  const value3 = distanceToHoop(opponentInfo, opponent);
  const value4 = playerDistance(athlete, opponent);
  const value5 = speedToHoop(opponentInfo, opponent);
  measureDirection(opponentInfo, opponent.x, opponent.z);
  if (distanceToHoop(opponentInfo, athlete) > value3 + .1 && value3 < 10) {
    const minValue = Math.min(value3 * .55, .9 + Math.max(0, value5) * .32);
    steerTo(decision, opponent.x + hoopBearing.x * minValue + opponent.vx * .12, opponent.z + hoopBearing.z * minValue + opponent.vz * .12, 1, .35, opponent.vx, opponent.vz);
  } else {
    const value6 = (effectiveRating(context, opponent.id, "speed") - effectiveRating(context, athlete.id, "speed")) * .3;
    const value7 = .92 + difficulty.gap + clamp(.72 - expectedPoints(context, opponent, value3), -.15, .55) * 1.1 + value6 + saturate((value3 - 8) / 3) * 1.4 * (1 - hesitationPressure(opponent));
    const value8 = clamp(value7, .8, value3 * .6);
    measureDirection(opponentInfo, memory[memoryIndex.SEE_X], memory[memoryIndex.SEE_Z]);
    const value9 = lerp(.06, .2, smoothstep(1.6, 3.2, value5));
    const maxValue = Math.max(.6, smoothstep(.5, 2.5, value5), smoothstep(value8 + .2, value8 + 1.2, value4) * smoothstep(9.5, 7.5, value3));
    const value10 = memory[memoryIndex.SEE_X] + hoopBearing.x * value8 + opponent.vx * value9;
    const value11 = memory[memoryIndex.SEE_Z] + hoopBearing.z * value8 + opponent.vz * value9;
    const value12 = lengthXZ(value10 - athlete.x, value11 - athlete.z);
    const value13 = allowRest(decision, value12 < .7 && horizontalSpeed(opponent) < 1.6 && value5 < .8) ? value12 : steerTo(decision, value10, value11, maxValue, value5 > 4.2 ? .4 : 2, value, value2, horizontalSpeed(opponent) < 1.2 ? .32 : .18);
    maintainStance(decision, value4 < 3 && value13 < 1.2 && horizontalSpeed(opponent) < 2.8, value4 < 3.6 && horizontalSpeed(opponent) < 4.2);
  }
  considerReach(decision, opponent, value4);
}
function offerHelp(decision, opponent) {
  const {
    c: context,
    s: state,
    a: athlete,
    mem: memory,
    L: difficulty
  } = decision;
  const player = context.men[opponent.id];
  const value = distanceToHoop(player, opponent);
  const matches = memory[memoryIndex.HELP] > 0;
  const value2 = speedToHoop(player, opponent);
  if (value > lerp(3.4, 6.6, difficulty.help) + Math.max(0, value2 - 5) * .6 + (matches ? 1.5 : 0) || value2 < (matches ? -1 : .8)) {
    return false;
  }
  measureDirection(player, opponent.x, opponent.z);
  const minValue = Math.min(value * .55, 2.2);
  const value3 = opponent.x + opponent.vx * .22 + hoopBearing.x * minValue;
  const value4 = opponent.z + opponent.vz * .22 + hoopBearing.z * minValue;
  if (!matches) {
    let result = -1;
    let ratio = 1 / 0;
    for (let index = player.opp; index < player.opp + teamSize; index++) {
      const point = state.athletes[index];
      if (occupiedDefender(point)) {
        continue;
      }
      if (index !== athlete.id && (distanceToHoop(player, point) < value - .1 && playerDistance(point, opponent) < 1.9 || !humanControlled(context, point) && point.ai[memoryIndex.PLAN] === cpuPlan.GUARD && point.ai[memoryIndex.HELP] > 0)) {
        return false;
      }
      const value5 = humanControlled(context, point) ? null : state.athletes[point.ai[memoryIndex.MARK] - 1];
      const value6 = lengthXZ(point.x - value3, point.z - value4) - .5 * effectiveRating(context, index, "swat") + (value5 ? 1.4 * expectedPoints(context, value5, distanceToHoop(player, value5)) : .8);
      if (value6 < ratio) {
        ratio = value6;
        result = index;
      }
    }
    if (result !== athlete.id) {
      return false;
    }
    memory[memoryIndex.HELP] = .5;
  }
  const value7 = playerDistance(athlete, opponent);
  steerTo(decision, value3, value4, 1, 1);
  maintainStance(decision, value7 < 2, value7 < 2.6);
  considerReach(decision, opponent, value7);
  return true;
}
function considerReach(decision, opponent, distance) {
  const {
    c: context,
    s: state,
    a: athlete,
    mem: memory,
    out: command,
    L: difficulty,
    N: tendencies2,
    dt
  } = decision;
  if (memory[memoryIndex.HANDS] > 0 || distance > 1.75 || !canTransition(context, athlete) || opponent.y > 0) {
    return;
  }
  const value = (state.lightsTeam === context.men[opponent.id].team ? .05 : 0) + decision.heart * .03;
  const value2 = (opponent.act === athleteActions.None || opponent.act === athleteActions.Trick) && horizontalSpeed(opponent) < 3 ? lerp(tuningTempo.respect, 1, hesitationPressure(opponent)) : 1;
  if (athlete.cdSteal <= 0 && playerDistance(athlete, state.ball) < tuningBy(tuningStrip.reach, effectiveRating(context, athlete.id, "lock")) + .45 && !evadingSteal(context.men[opponent.id], opponent)) {
    const value3 = stealChance(context, athlete, opponent) + value - difficulty.odds;
    if (value3 > 0 && randomUnit(state) < (.35 + value3 * 9) * (.5 + tendencies2.nerve) * difficulty.hands * value2 * dt) {
      pressButton(decision, inputButtons.TRICK);
      command.buttons &= -33;
      memory[memoryIndex.HANDS] = randomRange(state, .9, 2.4) / difficulty.hands;
      return;
    }
  }
  if (distance > 1.25 || athlete.cdShove > 0 || !ownsBall(context, opponent)) {
    return;
  }
  const value4 = shoveChance(context, athlete, opponent) + value - .38;
  if (value4 > 0 && randomUnit(state) < value4 * 3 * (.5 + tendencies2.nerve) * difficulty.hands * value2 * dt) {
    pressButton(decision, inputButtons.LOB);
    command.buttons &= -33;
    memory[memoryIndex.HANDS] = randomRange(state, 1.6, 3.6);
  }
}
function challengePass(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    mem: memory,
    L: difficulty,
    N: tendencies2
  } = decision;
  const ball = state.ball;
  const remaining = ball.dur - ball.t;
  if (ball.t < difficulty.react * .8 || remaining < .05) {
    return false;
  }
  const value = ball.vx * ball.vx + ball.vz * ball.vz || 1;
  const value2 = clamp(((athlete.x - ball.x) * ball.vx + (athlete.z - ball.z) * ball.vz) / value, 0, remaining);
  const value3 = ball.x + ball.vx * value2;
  const value4 = ball.z + ball.vz * value2;
  const value5 = lengthXZ(value3 - athlete.x, value4 - athlete.z);
  if (value5 > 1.4 || value5 > .35 + value2 * 5) {
    return false;
  }
  steerTo(decision, value3, value4, 1, .6);
  if (value2 < .2 && value5 < .95 && memory[memoryIndex.HANDS] <= 0 && athlete.cdSteal <= 0) {
    memory[memoryIndex.HANDS] = .5;
    if (randomUnit(state) < (.1 + .4 * effectiveRating(context, athlete.id, "lock")) * (.5 + tendencies2.nerve) * difficulty.hands) {
      pressButton(decision, inputButtons.TRICK);
    }
  }
  return true;
}
function defendLob(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    L: difficulty
  } = decision;
  const ball = state.ball;
  if (ball.t < difficulty.react) {
    return false;
  }
  const value = ball.hoop * (courtDimensions.hoopX - .9);
  let result = -1;
  let result2 = 4.5;
  for (let index = player.own; index < player.own + teamSize; index++) {
    const point = state.athletes[index];
    const value2 = lengthXZ(point.x - value, point.z) - 1.5 * effectiveRating(context, index, "swat");
    if (!occupiedDefender(point) && value2 < result2) {
      result2 = value2;
      result = index;
    }
  }
  if (result !== athlete.id) {
    return false;
  }
  steerTo(decision, value, state.athletes[ball.to].z * .2, .9, .8);
  return true;
}
function contestRelease(decision, opponent) {
  const {
    c: context,
    s: state,
    a: athlete,
    mem: memory,
    out: command,
    L: difficulty,
    N: tendencies2
  } = decision;
  const matches = opponent.act === athleteActions.Shot;
  const matches2 = opponent.act === athleteActions.Pump;
  const matches3 = opponent.act === athleteActions.Layup;
  const value = opponent.act === athleteActions.Dunk || opponent.act === athleteActions.Oop;
  if (!matches && !matches2 && !matches3 && !value) {
    return false;
  }
  const player = context.men[opponent.id];
  const value2 = playerDistance(athlete, opponent);
  const value3 = opponent.id * 65536 + opponent.actSeq + 1;
  if (memory[memoryIndex.READ] !== value3) {
    memory[memoryIndex.READ] = value3;
    const value4 = effectiveRating(context, athlete.id, "swat");
    let result = matches2 ? difficulty.bite * (.6 + .8 * tendencies2.nerve) : difficulty.jump * ((matches ? .25 : .2) + .5 * value4);
    if (value2 > (value || matches3 ? 3.2 : 2.5)) {
      result = 0;
    }
    if (!value && !matches3 && distanceToHoop(player, athlete) > distanceToHoop(player, opponent) + .5) {
      result *= .5;
    }
    memory[memoryIndex.JUMP] = randomUnit(state) < result ? Math.max(0, difficulty.react * randomRange(state, .7, 1.4)) : randomUnit(state) < difficulty.doze ? -2 : -1;
    memory[memoryIndex.HOLD] = bellCurve(state) * difficulty.timing;
  }
  if (memory[memoryIndex.JUMP] < 0) {
    if (memory[memoryIndex.JUMP] < -1 || opponent.id !== memory[memoryIndex.MARK] - 1 || value || matches3 || value2 > 4 || opponent.actT < difficulty.react) {
      return false;
    }
    if (value2 > .95) {
      moveToward(decision, opponent.x, opponent.z, value2 > 1.3 ? 1 : .5);
    }
    maintainStance(decision, value2 < 1.8, value2 < 2.6);
    return true;
  }
  const value5 = matches || matches2;
  steerTo(decision, value5 ? opponent.x : (opponent.tx + attackHoopX(player)) / 2, value5 ? opponent.z : opponent.tz * .6, 1, 1);
  const value6 = matches ? jumpShots[opponent.actVar].ideal / player.pace + .05 : finishReleaseTime(opponent);
  const maxValue = Math.max(memory[memoryIndex.JUMP], (matches2 ? opponent.actDur : value6) - timeToBlock(chooseBlockHeight(context, athlete)) + memory[memoryIndex.HOLD]);
  if (opponent.actT >= maxValue && opponent.actT < value6 + .05 && value2 < 2.4 && canTransition(context, athlete)) {
    pressButton(decision, inputButtons.SHOOT);
  }
  return true;
}
// Ease off movement until ball time reaches the reaction delay in seconds, then position for a shot in flight or pursue a loose ball using the possession side.
function reactToFlight(decision) {
  const {
    s: state,
    m: athleteInfo,
    L: difficulty
  } = decision;
  if (state.ball.t < difficulty.react) {
    coast(decision);
  } else {
    if (state.ball.mode === ballModes.Shot) {
      anticipateRebound(decision, state.poss === athleteInfo.team);
    } else {
      chaseLooseBall(decision, state.poss === athleteInfo.team);
    }
  }
}
const glassStrength = player => player.stats.glass + player.def.body.height * 20;
function reboundingRank(context, player) {
  let result = 0;
  for (let index = player.own; index < player.own + teamSize; index++) {
    if (glassStrength(context.men[index]) > glassStrength(player) || glassStrength(context.men[index]) === glassStrength(player) && index < player.id) {
      result++;
    }
  }
  return result;
}
function crashBoards(decision) {
  const {
    c: context,
    a: athlete,
    m: player,
    mem: memory,
    N: tendencies2
  } = decision;
  const value = reboundingRank(context, player);
  const value2 = distanceToHoop(player, athlete);
  return value === 0 || value === 1 && (value2 < 4 || tendencies2.motor * .6 + effectiveRating(context, athlete.id, "glass") * .5 > .35 + .5 * memory[memoryIndex.MOOD]) || value2 < 2.6;
}
// Let a distant shooter watch briefly, send some teammates back or box out on defense, and draw six values for angle noise followed by one for radius only when entering CRASH.
function anticipateRebound(decision, offense) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: athleteInfo,
    mem: memory,
    out: commands
  } = decision;
  const ball = state.ball;
  const rimX = ball.hoop * courtDimensions.hoopX;
  if (!(ball.from === athlete.id && offense && ball.t < tuningBoards.watch[0] + tuningBoards.watch[1] * memory[memoryIndex.MOOD] && distanceToHoop(athleteInfo, athlete) > tuningBoards.watchFrom)) {
    if (offense && !crashBoards(decision)) {
      steerTo(decision, rimX - ball.hoop * 8.2, athlete.z * .5, .45);
      return;
    }
    if (!offense) {
      const athlete2 = state.athletes[assignDefender(decision)];
      const value = lengthXZ(rimX - athlete2.x, athlete2.z);
      const ratio = ((rimX - athlete2.x) * athlete2.vx - athlete2.z * athlete2.vz) / (value || 1);
      if (value < (reboundingRank(context, athleteInfo) === 0 ? 3 : 7.5) && isStanding(athlete2) && (value < 4 || ratio > 1.5)) {
        const ratio2 = Math.max(1.5, value - .7 - Math.max(0, ratio) * .25) / value;
        if (steerTo(decision, rimX - (rimX - athlete2.x) * ratio2, athlete2.z * ratio2, .75, 1.6, athlete2.vx * .8, athlete2.vz * .8) < (athlete.stance ? .9 : .6)) {
          commands.buttons |= inputButtons.STANCE;
        }
        return;
      }
    }
    if (memory[memoryIndex.PLAN] !== cpuPlan.CRASH) {
      memory[memoryIndex.PLAN] = cpuPlan.CRASH;
      const point = ball.from >= 0 ? state.athletes[ball.from] : athlete;
      const value2 = Math.atan2(-point.z, Math.abs(rimX - point.x) * .4) + bellCurve(state) * .6;
      const angle = Math.atan2(athlete.z, (rimX - athlete.x) * ball.hoop);
      const value3 = angle + angleDelta(angle, value2) * .35;
      const value4 = randomRange(state, 1.6, 2.5);
      memory[memoryIndex.X] = rimX - ball.hoop * value4 * Math.max(.1, Math.cos(value3));
      memory[memoryIndex.Z] = value4 * Math.sin(value3);
    }
    steerTo(decision, memory[memoryIndex.X], memory[memoryIndex.Z], .8, 2.6);
  }
}
// Project the ball 0.05 to 1.2 seconds ahead, compare nearby teammates and opponents to decide whether to yield or box out, then test a contested dive before a rebound jump if still pursuing.
function chaseLooseBall(decision, offense) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: athleteInfo,
    mem: memory,
    out: commands,
    L: difficulty,
    N: traits
  } = decision;
  const ball = state.ball;
  const interceptHeight = ball.y > 1.4 ? athleteInfo.reach + .2 : .3;
  const discriminant = ball.vy * ball.vy + 2 * gravityMetersPerSecondSquared * Math.max(0, ball.y - interceptHeight);
  const predictionSeconds = clamp((ball.vy + Math.sqrt(discriminant)) / gravityMetersPerSecondSquared, .05, 1.2);
  const interceptX = clamp(ball.x + ball.vx * predictionSeconds, -13.2, 13.2);
  const interceptZ = clamp(ball.z + ball.vz * predictionSeconds, -7.8, 7.8);
  const distanceToIntercept = lengthXZ(athlete.x - interceptX, athlete.z - interceptZ);
  let closerTeammates = 0;
  let nearestOpponentDistance = 1 / 0;
  let nearestTeammateDistance2 = 1 / 0;
  let teammatesGoingUp = 0;
  let nearestOpponentId = -1;
  for (let index = 0; index < 2 * teamSize; index++) {
    const point = state.athletes[index];
    if (index === athlete.id || (index >= athleteInfo.own && index < athleteInfo.own + teamSize && point.act === athleteActions.Block && point.actT < tuningBoards.goesUp && teammatesGoingUp++, occupiedDefender(point))) {
      continue;
    }
    const value = lengthXZ(point.x - interceptX, point.z - interceptZ);
    if (index < athleteInfo.own || index >= athleteInfo.own + teamSize) {
      if (value < nearestOpponentDistance) {
        nearestOpponentDistance = value;
        nearestOpponentId = index;
      }
      continue;
    }
    nearestTeammateDistance2 = Math.min(nearestTeammateDistance2, value);
    if (value < distanceToIntercept) {
      closerTeammates++;
    }
  }
  if ((ball.worth > 0 ? offense ? closerTeammates >= 1 && !crashBoards(decision) : closerTeammates >= 2 && distanceToIntercept > 3 : closerTeammates >= 2) || closerTeammates >= 1 && nearestTeammateDistance2 < nearestOpponentDistance - 1.6 && distanceToIntercept > 2.5) {
    if (offense) {
      steerTo(decision, distanceAlongCourt(athleteInfo, 7.6), athlete.z * .6, .45);
    } else if (nearestTeammateDistance2 < nearestOpponentDistance - 1) {
      steerTo(decision, clamp(athlete.x + athleteInfo.dir * 3, -7, 7), clamp(athlete.z * 1.3, -5, 5), .65);
    } else {
      const point2 = state.athletes[assignDefender(decision)];
      steerTo(decision, (point2.x - athleteInfo.dir * courtDimensions.hoopX) / 2, point2.z * .5, .75);
    }
    return;
  }
  if (teammatesGoingUp > 0 && ball.y > 1.7 && distanceToIntercept > .5 && nearestOpponentId >= 0 && memory[memoryIndex.MOOD] < tuningBoards.seals) {
    const athlete2 = state.athletes[nearestOpponentId];
    const value2 = lengthXZ(athlete2.x - interceptX, athlete2.z - interceptZ) || 1;
    const ratio = Math.max(.6, value2 - .65) / value2;
    if (steerTo(decision, interceptX + (athlete2.x - interceptX) * ratio, interceptZ + (athlete2.z - interceptZ) * ratio, .8, 1.4, athlete2.vx * .7, athlete2.vz * .7) < (athlete.stance ? .9 : .6)) {
      commands.buttons |= inputButtons.STANCE;
    }
    return;
  }
  steerTo(decision, interceptX, interceptZ, 1, 1.3, ball.vx * .5, ball.vz * .5);
  if (!canTransition(context, athlete)) {
    return;
  }
  if (canDive(athlete, ball) && nearestOpponentDistance < distanceToIntercept + .5 && randomUnit(state) < .09 * traits.motor * difficulty.wit && canSprint(context, athlete, 0)) {
    pressButton(decision, inputButtons.TRICK);
    return;
  }
  if (ball.y < 1.7) {
    return;
  }
  const jumpCheckSeconds = timeToBlock(chooseBlockHeight(context, athlete)) - .07;
  const projectedBallHeight = ball.y + ball.vy * jumpCheckSeconds - .5 * gravityMetersPerSecondSquared * jumpCheckSeconds * jumpCheckSeconds;
  const jumpReach = Math.min(tuningBoards.highest, athleteInfo.reach + .94 * blockHeight(context, athlete.id));
  const projectedSeparation = lengthXZ(ball.x + ball.vx * jumpCheckSeconds - athlete.x - athlete.vx * jumpCheckSeconds * .7, ball.z + ball.vz * jumpCheckSeconds - athlete.z - athlete.vz * jumpCheckSeconds * .7);
  const jumpChanceScale = teammatesGoingUp > 1 ? 0 : teammatesGoingUp === 1 ? tuningBoards.second : closerTeammates > 0 ? tuningBoards.waits : 1;
  if (projectedBallHeight > athleteInfo.reach - .25 && projectedBallHeight < jumpReach + tuningBy(tuningBoards.high, effectiveRating(context, athlete.id, "glass")) && projectedSeparation < tuningBy(tuningBoards.wide, effectiveRating(context, athlete.id, "glass")) + .12 && ball.vy < 2 && jumpChanceScale > 0 && randomUnit(state) < lerp(.16, .6, difficulty.wit) * jumpChanceScale) {
    commands.buttons &= -33;
    pressButton(decision, inputButtons.SHOOT);
  }
}
function retreatOnDefense(decision, second) {
  const {
    s: state,
    a: athlete,
    m: player
  } = decision;
  const point = state.athletes[assignDefender(decision)];
  const value = saturate(((point.x - athlete.x) * -player.dir + 1) / 3) * smoothstep(2, 4.5, point.vx * -player.dir);
  const value2 = clamp(point.x - player.dir * 3, -7.5, 7.5);
  steerTo(decision, player.dir > 0 ? Math.min(value2, -1.2) : Math.max(value2, 1.2), point.z * .65, Math.max(tuningTempo.back, value) * second, value > .5 ? 3 : 7);
}
// For an idle athlete within 1.6 of the toss, sample a jump lead in seconds if HOLD is nonpositive and tap Shoot when the ball is predicted to descend into reach sooner than that.
function contestTip(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: athleteInfo,
    mem: memory,
    L: difficulty
  } = decision;
  const ball = state.ball;
  if (playerDistance(athlete, ball) > 1.6 || athlete.act !== athleteActions.None) {
    return;
  }
  const jumpHeight = .88 * blockHeight(context, athlete.id);
  if (memory[memoryIndex.HOLD] <= 0) {
    memory[memoryIndex.HOLD] = timeToBlock(jumpHeight) - .02 + bellCurve(state) * difficulty.timing * .8;
  }
  const tipReach = athleteInfo.reach + .94 * jumpHeight;
  const discriminant = ball.vy * ball.vy + 2 * gravityMetersPerSecondSquared * (ball.y - tipReach);
  if (!(ball.y < .5 || discriminant < 0)) {
    if ((ball.vy + Math.sqrt(discriminant)) / gravityMetersPerSecondSquared < memory[memoryIndex.HOLD]) {
      pressButton(decision, inputButtons.SHOOT);
    }
  }
}
function reactToBasket(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory
  } = decision;
  if (!(avoidHangingScorer(decision) || state.scorer >= 0 && state.scorer !== athlete.id && avoidFinisher(decision, state.athletes[state.scorer]))) {
    if (teamOf(state.scorer) !== player.team || context.cfg.rules.makeItTakeIt) {
      getOpenForInbound(decision);
      return;
    }
    if (state.scorer === athlete.id && memory[memoryIndex.MOOD] < .35 - decision.heart * .3 && state.phaseT > .35) {
      if (state.phaseT < .5) {
        pressButton(decision, inputButtons.EMOTE);
      }
      return;
    }
    if (state.phaseT > .3) {
      retreatOnDefense(decision, smoothstep(.3, .8, state.phaseT));
    }
  }
}
function avoidHangingScorer(decision) {
  const {
    s: state,
    a: athlete
  } = decision;
  const point = state.athletes[hangingScorer(state)];
  if (!point || point.id === athlete.id) {
    return false;
  }
  const dx = athlete.x - point.x;
  const dz = athlete.z - point.z;
  const value = .9 + .3 * dz;
  if (dz > -.4 && dz < 6 && Math.abs(dx) < value) {
    steerTo(decision, point.x + (dx < 0 ? -1 : 1) * (value + 1), athlete.z, .7);
  }
  return true;
}
// Give the scorer clearance first, then send defenders back toward their matchups and position teammates for the outlet while leaving the ball holder to the inbound routine.
function runInbound(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: athleteInfo
  } = decision;
  if (!avoidHangingScorer(decision)) {
    if (state.poss !== athleteInfo.team) {
      retreatOnDefense(decision, 1);
      return;
    }
    if (!ownsBall(context, athlete)) {
      getOpenForInbound(decision);
    }
  }
}
function getOpenForInbound(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory,
    L: difficulty
  } = decision;
  const ball = state.ball;
  const value = ball.mode === ballModes.Held ? ball.owner : ball.to;
  if (value === athlete.id) {
    return;
  }
  let result = -1;
  let result2 = -1;
  for (let index = player.own; index < player.own + teamSize; index++) {
    if (index !== value && context.men[index].stats.handle > result2) {
      result2 = context.men[index].stats.handle;
      result = index;
    }
  }
  const value2 = value >= 0 ? state.athletes[value].x : -player.dir * courtDimensions.hoopX;
  const value3 = value >= 0 ? state.athletes[value].z : 0;
  if (result === athlete.id && ball.mode === ballModes.Held) {
    steerTo(decision, player.dir * 6, clamp(athlete.z, -5, 5), difficulty.up * tuningTempo.off);
  } else {
    if (result === athlete.id) {
      steerTo(decision, value2 + (Math.abs(value2) > 6 ? -Math.sign(value2) * 4.4 : player.dir * 3), clamp(value3 * .5 + (athlete.z > value3 ? 1.6 : -1.6), -5, 5), .5);
    } else {
      steerTo(decision, player.dir * 2.5, (memory[memoryIndex.MOOD] > .5 ? 1 : -1) * 4, .45);
    }
  }
}

export { contestTip, guardOpponent, reactToBasket, reactToFlight, runInbound }
