// Computer attacks, receiver decisions and role dispatch. See issues 037, 036.

import { dunkDecisionTime, jumpShots, shotIndex, trickIndex, tricks } from '../../catalog/moves.js'
import { tuningAnkle, tuningBy, tuningPower, tuningShoot, tuningTempo, tuningTrick } from '../attributes.js'
import { attackHoopX, bindSimulationState, distanceToHoop, duelStrength, effectiveRating, hasUnlimitedTurbo, horizontalSpeed, isFinishing, isStanding, isTeamDown, ownsBall, playerDistance, specialActive } from '../context.js'
import { athleteActions, ballModes, courtDimensions, inputButtons, matchPhases, teamSize, tickSeconds } from '../../catalog/rules.js'
import { bellCurve, clamp, lengthXZ, lerp, randomRange, randomUnit, saturate, smoothstep } from '../math.js'
import { chooseCrossover, directionToHoop } from '../actions/tricks.js'
import { aimCommand, applySteering, canSprint, cpuPlan, distanceAlongCourt, humanControlled, memoryIndex, moveToward, predictReceiver, prepareDecision, pressButton, steerTo, teamHasLights, teamHasSpecial } from './steering.js'
import { ballFocus, basketValue, distanceToLane, estimatePassRisk, evaluateDrive, evaluateFinish, evaluateJumper, evaluateLob, frontDefender, laneOpenness, occupiedDefender, plantedForShot, receiverValue, rimProtection, shotAssessment, speedToHoop, timingError } from './evaluation.js'
import { canTransition, teamControlsBall } from '../actions/controls.js'
import { chooseLobReceiver, defenderSpace, passRisk, teammateIndex } from '../actions/pass.js'
import { canLayup, chooseDunkTier } from '../actions/finish.js'
import { shotContest, shotSkill } from '../actions/shoot.js'
import { specialKinds } from '../../catalog/lookups.js'
import { decelerateUncontrolled } from '../movement.js'
import { contestTip, guardOpponent, reactToBasket, reactToFlight, runInbound } from './support.js'

const cpuHesitation = trickIndex("hesi");
const cpuInOut = trickIndex("inout");
const cpuStepBack = trickIndex("stepback");
const cpuSpin = trickIndex("spin");
const cpuDouble = trickIndex("double");
const cpuKeyhole = trickIndex("keyhole");
const cpuOrbit = trickIndex("orbit");
const cpuSnatch = trickIndex("snatch");
const trickPreferences = {
  own: .24,
  today: .12,
  keyhole: .11,
  spin: .07
};
const fractionalPart = value => value - Math.floor(value);
const trickIntent = {
  WAY: 0,
  ROOM: 1,
  SHOW: 2,
  SIZE: 3
};
const chosenTrick = {
  k: -1,
  ahead: 0,
  side: 0,
  turbo: false,
  shake: 0,
  slip: 0
};
function estimateAnkleChance(context, athlete, player, trick, athlete2, value) {
  const fx = player.fx;
  let result = tuningAnkle.base + tuningAnkle.power * tricks[trick].ankle + tuningAnkle.skill * (effectiveRating(context, athlete.id, "handle") - effectiveRating(context, athlete2.id, "lock"));
  result += tuningAnkle.link * Math.min(tuningAnkle.linkMax, athlete.lastTrick === trick ? 0 : athlete.chain);
  if (athlete2.act === athleteActions.Steal || athlete2.act === athleteActions.Shove) {
    result += tuningAnkle.lunging;
  }
  if (athlete2.sprinting) {
    result += tuningAnkle.sprinting;
  }
  if (athlete2.stance) {
    result -= tuningAnkle.stance;
  }
  if (value) {
    result += tuningAnkle.wrongWay;
  }
  if (fx.freshT > 0 && athlete.lastTrick < 0 && athlete.sinceCatch <= fx.freshT) {
    result *= fx.freshTrick;
  }
  if (fx.hesiT > 0 && athlete.lastTrick === cpuHesitation && trick !== cpuHesitation && athlete.perkT > 0) {
    result *= fx.hesiTrick;
  }
  return clamp(result * context.cfg.mods.ankle * lerp(1, tuningAnkle.far, smoothstep(tuningAnkle.near, tuningAnkle.range, playerDistance(athlete, athlete2))), 0, tuningAnkle.max);
}
function considerTrick(decision, athlete, z) {
  const {
    c: context,
    s: state,
    a: athlete2,
    m: player,
    mem: memory,
    L: difficulty,
    N: tendencies2
  } = decision;
  const point = directionToHoop(player, athlete2);
  const value = teamHasLights(context, player.team) || player.fx.trickRefill >= 0;
  const value2 = athlete ? (athlete.x + athlete.vx * .22 - athlete2.x) * point.z - (athlete.z + athlete.vz * .22 - athlete2.z) * point.x : 0;
  const value3 = Math.abs(value2) > .22 ? -Math.sign(value2) : memory[memoryIndex.SIDE] > 0 ? -1 : 1;
  const value4 = athlete ? (athlete.x - athlete2.x) * point.x + (athlete.z - athlete2.z) * point.z : 0;
  const value5 = athlete ? (athlete.vx * point.z - athlete.vz * point.x) * value3 : 0;
  const value6 = athlete !== null && value4 > .6 * playerDistance(athlete2, athlete) && playerDistance(athlete2, athlete) < tuningTrick.keyholeR;
  const value7 = chooseCrossover(context, athlete2, player, value3);
  chosenTrick.k = -1;
  let result = 0;
  const apply = (x, ahead, z2, turbo) => {
    const trick = tricks[x];
    if (x === athlete2.lastTrick || turbo && !value && athlete2.turbo < trick.cost + .05) {
      return;
    }
    const value8 = Math.min(tuningTrick.fumbleMax, Math.max(0, trick.need - player.stats.handle) * tuningTrick.fumble) * context.cfg.mods.slipBall;
    if (value8 > .07) {
      return;
    }
    const value9 = athlete ? estimateAnkleChance(context, athlete2, player, x, athlete, z2 !== 0 && value5 < -tuningAnkle.wrongSpeed && horizontalSpeed(athlete) > tuningAnkle.wrongSpeed) : 0;
    let result2 = value9 * (z === trickIntent.WAY ? 1 : .6) + trick.volt * (z === trickIntent.SHOW ? 5 : 1) - value8 * 1.5 - (value ? 0 : trick.cost * .4);
    if (z === trickIntent.WAY) {
      result2 += trick.fwd > 0 ? .05 + trick.fwd * .03 : -.2;
    } else {
      if (z === trickIntent.ROOM) {
        result2 += trick.fwd < 0 ? .32 - trick.fwd * .05 : x === cpuHesitation ? .08 : -.1;
      }
    }
    result2 += tendencies2.likes[x] * trickPreferences.own + (fractionalPart(memory[memoryIndex.MOOD] * 997 + x * .618) - .5) * trickPreferences.today + randomUnit(state) * (.08 + .16 * tendencies2.flash + .2 * (1 - difficulty.wit));
    result2 -= x === cpuKeyhole ? trickPreferences.keyhole : x === cpuSpin ? trickPreferences.spin : 0;
    if (!(result2 <= result)) {
      result = result2;
      chosenTrick.k = x;
      chosenTrick.ahead = ahead;
      chosenTrick.side = z2 * value3;
      chosenTrick.turbo = turbo;
      chosenTrick.shake = value9;
      chosenTrick.slip = value8;
    }
  };
  apply(value7, .25, 1, false);
  apply(cpuInOut, 1, 0, false);
  apply(cpuHesitation, 0, 0, false);
  if (z < trickIntent.SHOW) {
    apply(cpuStepBack, -1, 0, false);
  }
  if (z !== trickIntent.SIZE && (athlete || athlete2.turbo > .6 || value)) {
    apply(athlete2.lastTrick === cpuSpin ? cpuDouble : cpuSpin, .1, 1, true);
    apply(value6 ? cpuKeyhole : cpuOrbit, 1, 0, true);
    if (z === trickIntent.ROOM) {
      apply(cpuSnatch, -1, 0, true);
    }
    if (athlete2.chain >= tuningTrick.signatureAt) {
      apply(player.sigTrick, 0, 0, true);
    }
  }
  if (chosenTrick.k >= 0) {
    memory[memoryIndex.SIDE] = value3;
  }
  return result;
}
function commitTrick(decision) {
  const {
    a: athlete,
    m: player,
    out: command
  } = decision;
  const point = directionToHoop(player, athlete);
  if (chosenTrick.turbo) {
    command.buttons |= inputButtons.TURBO;
  } else {
    command.buttons &= -2;
  }
  command.buttons &= -33;
  if (chosenTrick.ahead === 0 && chosenTrick.side === 0) {
    command.mx = command.mz = command.ax = command.az = 0;
  } else {
    aimCommand(decision, point.x * chosenTrick.ahead + point.z * chosenTrick.side, point.z * chosenTrick.ahead - point.x * chosenTrick.side);
  }
  pressButton(decision, inputButtons.TRICK);
}
const cpuFadeaway = shotIndex("fade");
const desperationRange = 9.2;
const attackChoice = {
  KEEP: 0,
  SHOOT: 1,
  DRIVE: 2,
  POST: 3,
  PASS: 4,
  LOB: 5,
  TRICK: 6
};
function planWithBall(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory,
    L: difficulty,
    dt
  } = decision;
  memory[memoryIndex.BEAT] -= dt;
  if (memory[memoryIndex.PLAN] === cpuPlan.FACE) {
    memory[memoryIndex.FACE] -= dt;
  }
  if (followAction(decision) || respondToCall(decision)) {
    return;
  }
  if (memory[memoryIndex.PLAN] === cpuPlan.CATCH) {
    if (athlete.buf === inputButtons.SHOOT && athlete.sinceCatch < .1) {
      decision.out.buttons |= inputButtons.SHOOT;
      return;
    }
    startProbe(decision);
  }
  const value = distanceToHoop(player, athlete);
  if (value < 9 && isTeamDown(context, 1 - player.team)) {
    memory[memoryIndex.PLAN] = cpuPlan.DRIVE;
    if (considerFinish(decision, value)) {
      return;
    }
    moveToward(decision, attackHoopX(player), 0, 1);
    if (canSprint(context, athlete, .03)) {
      decision.out.buttons |= inputButtons.TURBO;
    }
    return;
  }
  if (value < 4.8 && considerFinish(decision, value)) {
    return;
  }
  if (memory[memoryIndex.PLAN] !== cpuPlan.PROBE && memory[memoryIndex.PLAN] !== cpuPlan.DRIVE && memory[memoryIndex.PLAN] !== cpuPlan.POST && memory[memoryIndex.PLAN] !== cpuPlan.FACE) {
    startProbe(decision);
  }
  if (memory[memoryIndex.PLAN] === cpuPlan.FACE || canFaceUp(decision, value)) {
    attackDefender(decision, value);
    return;
  }
  if ((value > desperationRange || memory[memoryIndex.FACE] > 0 && memory[memoryIndex.BEAT] <= 0 && state.rush <= 0 && !reachedProbe(decision, value)) && memory[memoryIndex.PLAN] !== cpuPlan.DRIVE && !(state.rush > 0 && laneOpenness(context, athlete, player) > .7)) {
    advanceAttack(decision);
    return;
  }
  if (memory[memoryIndex.PLAN] === cpuPlan.DRIVE) {
    moveToward(decision, attackHoopX(player), 0, 1);
    if (canSprint(context, athlete, athlete.sprinting ? .03 : .12)) {
      decision.out.buttons |= inputButtons.TURBO;
    }
    applySteering(decision, false, memory[memoryIndex.SIDE]);
  } else if (memory[memoryIndex.PLAN] === cpuPlan.POST) {
    moveToward(decision, attackHoopX(player), 0, .9);
    decision.out.buttons |= inputButtons.STANCE;
  } else {
    steerTo(decision, memory[memoryIndex.X], memory[memoryIndex.Z], .4);
    const value2 = frontDefender(context, athlete, player, 2.6);
    if (value2 >= 0 && occupiedDefender(state.athletes[value2])) {
      memory[memoryIndex.WAIT] = Math.min(memory[memoryIndex.WAIT], difficulty.react);
    } else {
      if (value2 >= 0 && player.stats.handle < 60 && playerDistance(athlete, state.athletes[value2]) < (athlete.stance ? 1.6 : 1.15)) {
        decision.out.buttons |= inputButtons.STANCE;
      }
    }
  }
  if (memory[memoryIndex.WAIT] <= 0 && canTransition(context, athlete)) {
    chooseAttack(decision, value);
  }
}
function followAction(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory,
    out: command,
    L: difficulty
  } = decision;
  const matches = memory[memoryIndex.OWN] !== athlete.actSeq;
  switch (athlete.act) {
    case athleteActions.Shot:
      if (matches) {
        memory[memoryIndex.OWN] = athlete.actSeq;
        memory[memoryIndex.HOLD] = jumpShots[athlete.actVar].ideal / player.pace - 1.5 * tickSeconds + bellCurve(state) * timingError(difficulty.timing, effectiveRating(context, athlete.id, distanceToHoop(player, athlete) > courtDimensions.arcR ? "deep" : "shoot"));
      }
      if (athlete.actT < memory[memoryIndex.HOLD]) {
        command.buttons |= inputButtons.SHOOT;
      }
      if (athlete.actVar === cpuFadeaway) {
        moveToward(decision, attackHoopX(player), 0, -1);
      }
      return true;
    case athleteActions.Dunk:
      if (matches) {
        memory[memoryIndex.OWN] = athlete.actSeq;
        const matches2 = randomUnit(state) < .25 + .5 * player.stats.dunk / 99 - decision.heart * .12;
        memory[memoryIndex.HOLD] = matches2 ? randomUnit(state) < .2 * (1.15 - difficulty.wit) ? 2 : dunkDecisionTime + .06 : .1;
        const value = randomRange(state, -1, 1);
        const value2 = randomRange(state, -1, 1);
        const maxValue = Math.max(1, lengthXZ(value, value2));
        memory[memoryIndex.X] = value / maxValue;
        memory[memoryIndex.Z] = value2 / maxValue;
      }
      if (athlete.actT < memory[memoryIndex.HOLD]) {
        command.buttons |= inputButtons.SHOOT;
      }
      command.mx = memory[memoryIndex.X];
      command.mz = memory[memoryIndex.Z];
      return true;
    case athleteActions.Layup:
    case athleteActions.Oop:
    case athleteActions.Pass:
    case athleteActions.Stumble:
    case athleteActions.Fumble:
      return true;
    case athleteActions.Pump:
      return !canTransition(context, athlete);
    case athleteActions.Trick:
      {
        if (matches) {
          memory[memoryIndex.OWN] = athlete.actSeq;
          memory[memoryIndex.WAIT] = tricks[athlete.actVar].chainAt + randomRange(state, 0, .25) * difficulty.react;
        }
        const value3 = frontDefender(context, athlete, player, 3);
        if (value3 >= 0 && occupiedDefender(state.athletes[value3])) {
          memory[memoryIndex.WAIT] = 0;
        }
        if (memory[memoryIndex.PLAN] === cpuPlan.FACE) {
          memory[memoryIndex.X] = athlete.x;
          memory[memoryIndex.Z] = athlete.z;
        } else {
          if (tricks[athlete.actVar].fwd >= 0) {
            moveToward(decision, athlete.tx + (attackHoopX(player) - athlete.x) * .3, athlete.tz - athlete.z * .3, 1);
          }
        }
        return !canTransition(context, athlete);
      }
    default:
      return false;
  }
}
function respondToCall(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player
  } = decision;
  for (let index = player.own; index < player.own + teamSize; index++) {
    const point = state.athletes[index];
    if (!(index === athlete.id || point.call === 0 || point.slot < 0 || !canTransition(context, athlete))) {
      if (point.call < 0) {
        if (chooseLobReceiver(context, athlete) !== index && point.call < -.6) {
          continue;
        }
        aimCommand(decision, point.x - athlete.x, point.z - athlete.z);
        pressButton(decision, inputButtons.LOB);
        return true;
      }
      if (!(passRisk(context, athlete, point) > .55)) {
        directPass(decision, index, false);
        return true;
      }
    }
  }
  return false;
}
function directPass(decision, target, turbo) {
  const {
    a: athlete,
    m: player,
    out: command
  } = decision;
  if (turbo) {
    command.buttons |= inputButtons.TURBO;
  } else {
    command.buttons &= -2;
  }
  pressButton(decision, teammateIndex(player, athlete.id, 0) === target ? inputButtons.MATE1 : inputButtons.MATE2);
}
function considerFinish(decision, second) {
  const {
    c: context,
    a: athlete,
    m: player,
    mem: memory,
    out: command
  } = decision;
  if (!canTransition(context, athlete) || memory[memoryIndex.PLAN] !== cpuPlan.DRIVE && second > 2.4) {
    return false;
  }
  const value = hasUnlimitedTurbo(context, player.team);
  const value2 = (athlete.turbo > .06 || value) && (memory[memoryIndex.FLAIR] > 0 || value) && chooseDunkTier(context, athlete, player) > 0;
  if (!value2 && !canLayup(player, athlete)) {
    return false;
  }
  const value3 = shotContest(context, athlete);
  if (second > (value2 ? 1.9 : 2.2) && value3 < (value2 ? .25 : .35) && !(value2 && (memory[memoryIndex.MOOD] > .3 || laneOpenness(context, athlete, player) < .55))) {
    return false;
  }
  if (value3 > .5 && second > 1.2 && memory[memoryIndex.WAIT] <= 0 && (memory[memoryIndex.WAIT] = .2, evaluateTeammates(decision), bestPass.to >= 0 && bestPass.worth > evaluateFinish(context, athlete, player, Math.max(value3, rimProtection(context, player))) + .08)) {
    directPass(decision, bestPass.to, false);
    return true;
  }
  moveToward(decision, attackHoopX(player), 0, 1);
  command.buttons &= -34;
  if (value2) {
    command.buttons |= inputButtons.TURBO;
  }
  pressButton(decision, inputButtons.SHOOT);
  return true;
}
function keepValue(decision, athlete) {
  const {
    c: context,
    s: state,
    m: player,
    L: difficulty,
    N: tendencies2
  } = decision;
  const value = state.shotClock > 0 ? state.shotClock : 14;
  const value2 = .13 * effectiveRating(context, athlete.id, "handle") + .12 * effectiveRating(context, athlete.id, "shoot") + .12 * effectiveRating(context, athlete.id, "dunk") + .04 * Math.min(2.5, defenderSpace(context, athlete.id));
  return (.22 + .06 * difficulty.wit + .05 * tendencies2.calm + value2) * basketValue(context, player.team, false) * smoothstep(.4, 5, value);
}
function choiceNoise(decision, choice) {
  const value = decision.mem[memoryIndex.MOOD] * 997 + choice * .618;
  return (value - Math.floor(value) - .5) * (.06 + .7 * (1 - decision.L.wit));
}
const bestPass = {
  to: -1,
  worth: 0,
  now: 0
};
function evaluateTeammates(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player
  } = decision;
  bestPass.to = -1;
  bestPass.worth = bestPass.now = 0;
  for (let index = player.own; index < player.own + teamSize; index++) {
    const athlete2 = state.athletes[index];
    if (index === athlete.id || occupiedDefender(athlete2) || playerDistance(athlete, athlete2) < 1.5 || distanceToHoop(player, athlete2) > 10.5) {
      continue;
    }
    const value = estimatePassRisk(context, athlete, athlete2);
    const value2 = receiverValue(context, athlete, athlete2);
    const value3 = keepValue(decision, athlete2);
    let result = (value2 > value3 ? lerp(value3, value2, .65) : value3 - .02) * (1 - value) - value * .1 + choiceNoise(decision, attackChoice.PASS);
    if (index === state.ball.feed && athlete.sinceCatch < 3) {
      result -= .1;
    }
    if (humanControlled(context, athlete2)) {
      result += .08;
    }
    if (result > bestPass.worth) {
      bestPass.worth = result;
      bestPass.to = index;
      bestPass.now = value2;
    }
  }
}
const bestAttack = {
  what: 0,
  worth: 0
};
const considerChoice = (action, worth) => {
  if (worth > bestAttack.worth) {
    bestAttack.worth = worth;
    bestAttack.what = action;
  }
};
function chooseAttack(decision, distance, urgency = 0) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory,
    out: command,
    L: difficulty,
    N: tendencies2
  } = decision;
  const plan = memory[memoryIndex.PLAN];
  const driving = plan === cpuPlan.DRIVE;
  const remaining = state.shotClock > 0 ? state.shotClock : 14;
  memory[memoryIndex.WAIT] = difficulty.pause * randomRange(state, .7, 1.4) * (driving ? .6 : 1);
  const defenderId = frontDefender(context, athlete, player, 2.6);
  const defender = defenderId < 0 ? null : state.athletes[defenderId];
  const gap = defender ? playerDistance(athlete, defender) : 9;
  const points = basketValue(context, player.team, false);
  const keep = keepValue(decision, athlete);
  const greed = (tendencies2.greed - .5) * .12 * points;
  bestAttack.what = attackChoice.KEEP;
  bestAttack.worth = keep - urgency * points + (defender && remaining > 5 && screenComing(context, athlete) ? .07 * points : 0);
  const range = remaining < 3 ? desperationRange : (urgency > 0 ? 8 : 7.2) + 3.2 * saturate(effectiveRating(context, athlete.id, "deep") - .6);
  const jumper = distance < range ? evaluateJumper(context, athlete) + greed : 0;
  const available = shotAssessment.on;
  if (distance > 1.4) {
    considerChoice(attackChoice.SHOOT, jumper + choiceNoise(decision, attackChoice.SHOOT));
  }
  const drive = evaluateDrive(context, athlete, player) + greed * .5 + screenBonus(context, athlete, defender) * .2;
  considerChoice(attackChoice.DRIVE, drive + (driving ? .1 : memory[memoryIndex.MOOD] * .05) + choiceNoise(decision, attackChoice.DRIVE));
  evaluateTeammates(decision);
  if (bestPass.to >= 0) {
    considerChoice(attackChoice.PASS, bestPass.worth - (driving ? 0 : .02));
  }
  if (distance > 2.8) {
    const value = considerLob(decision);
    if (value >= 0) {
      considerChoice(attackChoice.LOB, evaluateLob(context, value) + .03 * (.5 + tendencies2.flash) * points + choiceNoise(decision, attackChoice.LOB));
    }
  }
  if (defender && gap < 1.7 && distance < 7.5 && distance > 1.8 && !driving) {
    const value2 = duelStrength(context, athlete.id) - duelStrength(context, defender.id);
    if (player.stats.power > 66 && value2 > 0) {
      considerChoice(attackChoice.POST, (.46 + .35 * Math.min(.5, value2) + .15 * effectiveRating(context, athlete.id, "dunk") - .2 * rimProtection(context, player) + (plan === cpuPlan.POST ? .06 : 0)) * points * (remaining > 3 ? 1 : .5) + choiceNoise(decision, attackChoice.POST) * .5);
    }
  }
  if (defender && gap < 2.2 && memory[memoryIndex.COMBO] > 0 && remaining > 1.5 && distance > 1.8) {
    const value3 = !driving && evaluateJumper(context, athlete, -2) > Math.max(.8 * points, drive);
    if (considerTrick(decision, defender, value3 ? trickIntent.ROOM : trickIntent.WAY) > 0) {
      const value4 = value3 && tricks[chosenTrick.k].fwd < 0 ? .5 * (keep + evaluateJumper(context, athlete, -.8)) : Math.max(keep, driving ? drive : 0);
      considerChoice(attackChoice.TRICK, (chosenTrick.shake * .95 * points + (1 - chosenTrick.shake) * (value4 - .06)) * (1 - chosenTrick.slip) + .08 * tendencies2.flash + choiceNoise(decision, attackChoice.TRICK) * .4);
    }
  }
  switch (bestAttack.what) {
    case attackChoice.SHOOT:
      if (remaining > 3 && gap < 1.9 && athlete.act !== athleteActions.Pump && defender && defender.act === athleteActions.None && !driving && randomUnit(state) < .22 * difficulty.wit) {
        pressButton(decision, inputButtons.FAKE);
        memory[memoryIndex.WAIT] = 0;
        return;
      }
      command.buttons &= -34;
      if (player.fx.setShoot > 0 && distance < courtDimensions.arcR && !available && !plantedForShot(player, athlete)) {
        command.mx = command.mz = 0;
        memory[memoryIndex.WAIT] = 0;
        return;
      }
      if (available) {
        moveToward(decision, attackHoopX(player), 0, -1);
      }
      pressButton(decision, inputButtons.SHOOT);
      return;
    case attackChoice.DRIVE:
      if (!driving) {
        startDrive(decision, defender);
      }
      return;
    case attackChoice.POST:
      memory[memoryIndex.PLAN] = cpuPlan.POST;
      return;
    case attackChoice.PASS:
      directPass(decision, bestPass.to, fancyPass(decision, bestPass.to));
      return;
    case attackChoice.LOB:
      aimLob(decision, chooseLobReceiver(context, athlete));
      return;
    case attackChoice.TRICK:
      memory[memoryIndex.COMBO]--;
      commitTrick(decision);
      return;
    default:
      steerAttack(decision, distance, gap, remaining, urgency > 0);
  }
}
function considerLob(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    L: difficulty
  } = decision;
  if (randomUnit(state) >= .9 * difficulty.wit * (.4 + .6 * effectiveRating(context, athlete.id, "dish"))) {
    return -1;
  }
  const value = chooseLobReceiver(context, athlete);
  if (value >= 0 && laneOpenness(context, state.athletes[value], player) > .45) {
    return value;
  }
  return -1;
}
function aimLob(decision, target) {
  const {
    s: state,
    a: athlete
  } = decision;
  aimCommand(decision, state.athletes[target].x - athlete.x, state.athletes[target].z - athlete.z);
  pressButton(decision, inputButtons.LOB);
}
function fancyPass(decision, target) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    N: tendencies2
  } = decision;
  if (player.stats.dish < 56 || athlete.sinceCatch < .4 || passRisk(context, athlete, state.athletes[target]) > .35) {
    return false;
  }
  return randomUnit(state) < .08 + .5 * saturate((player.stats.dish - 56) / 40) + .2 * tendencies2.flash - decision.heart * .15;
}
function screenBonus(context, athlete, defender) {
  if (!defender) {
    return 0;
  }
  const player = context.men[athlete.id];
  for (let index = player.own; index < player.own + teamSize; index++) {
    const athlete2 = context.s.athletes[index];
    if (index !== athlete.id && athlete2.stance && playerDistance(athlete2, defender) < 1.25) {
      return 1;
    }
  }
  return 0;
}
function screenComing(context, athlete) {
  const player = context.men[athlete.id];
  for (let index = player.own; index < player.own + teamSize; index++) {
    const athlete2 = context.s.athletes[index];
    if (index !== athlete.id && !humanControlled(context, athlete2) && athlete2.ai[memoryIndex.PLAN] === cpuPlan.SCREEN && !athlete2.stance && playerDistance(athlete2, athlete) < 5) {
      return true;
    }
  }
  return false;
}
function startDrive(decision, athlete) {
  const {
    s: state,
    a: athlete2,
    m: player,
    mem: memory,
    out: command
  } = decision;
  memory[memoryIndex.PLAN] = cpuPlan.DRIVE;
  memory[memoryIndex.WAIT] = .3;
  memory[memoryIndex.FLAIR] = randomUnit(state) < clamp((player.stats.dunk - 36) / 34, .04, .97) ? 1 : 0;
  if (athlete) {
    const value = attackHoopX(player) - athlete2.x;
    const value2 = -athlete2.z;
    let ratio = ((athlete.x + athlete.vx * .2 - athlete2.x) * value2 - (athlete.z + athlete.vz * .2 - athlete2.z) * value) / (lengthXZ(value, value2) || 1);
    for (let index = player.own; index < player.own + teamSize; index++) {
      const point = state.athletes[index];
      if (index !== athlete2.id && point.stance && playerDistance(point, athlete) < 1.25) {
        ratio = -((point.x - athlete.x) * value2 - (point.z - athlete.z) * value);
      }
    }
    if (Math.abs(ratio) > .12) {
      memory[memoryIndex.SIDE] = -Math.sign(ratio);
    }
  }
  moveToward(decision, attackHoopX(player), 0, 1);
  command.buttons |= inputButtons.TURBO;
  applySteering(decision, false, memory[memoryIndex.SIDE]);
}
function defendersInside(context, player, range) {
  let result = 0;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    if (distanceToHoop(player, context.s.athletes[index]) < range) {
      result++;
    }
  }
  return result;
}
const reachedProbe = ({
  a: point,
  mem: value
}, distance) => distance < tuningBy(tuningTempo.to, fractionalPart(value[memoryIndex.MOOD] * 37)) || distance < desperationRange && lengthXZ(value[memoryIndex.X] - point.x, value[memoryIndex.Z] - point.z) < 1;
function canFaceUp(decision, distance) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory
  } = decision;
  if (memory[memoryIndex.PLAN] !== cpuPlan.PROBE || memory[memoryIndex.FACE] <= 0 || memory[memoryIndex.BEAT] > 0 || distance < tuningTempo.from || !reachedProbe(decision, distance) || !canTransition(context, athlete) || state.rush > 0 && defendersInside(context, player, distance) < teamSize || state.shotClock > 0 && state.shotClock < tuningTempo.clock || teamHasSpecial(context, player.team) || frontDefender(context, athlete, player, tuningTempo.meet + horizontalSpeed(athlete) * tuningTempo.stops) < 0) {
    return false;
  }
  memory[memoryIndex.PLAN] = cpuPlan.FACE;
  memory[memoryIndex.BEAT] = randomRange(state, tuningTempo.first[0], tuningTempo.first[1]);
  memory[memoryIndex.X] = athlete.x + athlete.vx * tuningTempo.stops * .5;
  memory[memoryIndex.Z] = athlete.z + athlete.vz * tuningTempo.stops * .5;
  return true;
}
function attackDefender(decision, distance) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory,
    out: command,
    L: difficulty,
    N: tendencies2
  } = decision;
  const value = frontDefender(context, athlete, player, tuningTempo.lost);
  const value2 = value < 0 ? null : state.athletes[value];
  if (horizontalSpeed(athlete) > 1 && memory[memoryIndex.FACE] > 0) {
    command.mx = command.mz = 0;
  } else {
    steerTo(decision, memory[memoryIndex.X], memory[memoryIndex.Z], .3, 1 / 0, 0, 0, .3);
  }
  const value3 = !value2 || occupiedDefender(value2) || screenBonus(context, athlete, value2) > 0;
  if (value3) {
    memory[memoryIndex.WAIT] = Math.min(memory[memoryIndex.WAIT], difficulty.react);
  }
  if (!canTransition(context, athlete)) {
    return;
  }
  if (memory[memoryIndex.WAIT] <= 0) {
    const value4 = memory[memoryIndex.FACE] <= (screenComing(context, athlete) ? -.7 : 0) || state.shotClock > 0 && state.shotClock < tuningTempo.clock - 2;
    if (value3 || value4) {
      memory[memoryIndex.PLAN] = cpuPlan.PROBE;
      memory[memoryIndex.FACE] = 0;
      chooseAttack(decision, distance, tuningTempo.goes);
      return;
    }
    memory[memoryIndex.WAIT] = difficulty.pause * randomRange(state, .7, 1.3);
    evaluateTeammates(decision);
    if (bestPass.to >= 0 && bestPass.worth > keepValue(decision, athlete) + tuningTempo.sees) {
      directPass(decision, bestPass.to, fancyPass(decision, bestPass.to));
      return;
    }
  }
  if (memory[memoryIndex.BEAT] > 0 || !value2) {
    return;
  }
  memory[memoryIndex.BEAT] = randomRange(state, tuningTempo.next[0], tuningTempo.next[1]);
  if (memory[memoryIndex.FACE] > .3 && (memory[memoryIndex.COMBO] > 0 || athlete.lastTrick < 0) && randomUnit(state) < tuningBy(tuningTempo.shows, tendencies2.flash) && considerTrick(decision, value2, trickIntent.SIZE) > 0) {
    memory[memoryIndex.COMBO]--;
    commitTrick(decision);
    return;
  }
  const value5 = randomRange(state, tuningTempo.rock[0], tuningTempo.rock[1]) * (randomUnit(state) < .5 ? -1 : 1);
  const value6 = attackHoopX(player) - athlete.x;
  const value7 = lengthXZ(value6, athlete.z) || 1;
  memory[memoryIndex.X] = athlete.x - athlete.z / value7 * value5;
  memory[memoryIndex.Z] = athlete.z - value6 / value7 * value5;
}
function steerAttack(decision, value, value2, value3, value4) {
  const {
    s: state,
    a: athlete,
    m: player,
    mem: memory,
    L: difficulty,
    N: tendencies2
  } = decision;
  if (value4 || memory[memoryIndex.PLAN] !== cpuPlan.PROBE) {
    startProbe(decision);
    if (value4) {
      memory[memoryIndex.BEAT] = randomRange(state, .7, 1.3);
    }
    return;
  }
  if (value2 > 2.5 && memory[memoryIndex.COMBO] > 0 && value3 > 6 && state.volt[player.team] < 1 && randomUnit(state) < .45 * tendencies2.flash - decision.heart * .1 && considerTrick(decision, null, trickIntent.SHOW) > 0) {
    memory[memoryIndex.COMBO]--;
    commitTrick(decision);
    return;
  }
  if (!(lengthXZ(memory[memoryIndex.X] - athlete.x, memory[memoryIndex.Z] - athlete.z) > .7)) {
    memory[memoryIndex.WAIT] = Math.max(memory[memoryIndex.WAIT], difficulty.pause);
    probeTarget(decision, value);
  }
}
function startProbe(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory,
    L: difficulty,
    N: tendencies2
  } = decision;
  memory[memoryIndex.PLAN] = cpuPlan.PROBE;
  memory[memoryIndex.COMBO] = Math.round(lerp(.3, 3.3, effectiveRating(context, athlete.id, "handle")) * (.5 + randomUnit(state)) * (.7 + .6 * tendencies2.flash));
  memory[memoryIndex.WAIT] = athlete.sinceCatch < .3 ? difficulty.pause * .3 : .1;
  if (memory[memoryIndex.SIDE] === 0) {
    memory[memoryIndex.SIDE] = randomUnit(state) < .5 ? 1 : -1;
  }
  const value = distanceToHoop(player, athlete);
  const value2 = tuningBy(value > desperationRange ? tuningTempo.face : athlete.sinceCatch < .5 ? tuningTempo.faceCaught : tuningTempo.faceAgain, tendencies2.flash) * (context.people[player.team] > 0 ? tuningTempo.helper : 1);
  memory[memoryIndex.FACE] = randomUnit(state) < value2 ? randomRange(state, tuningTempo.stand[0], tuningTempo.stand[1]) : 0;
  memory[memoryIndex.BEAT] = 0;
  probeTarget(decision, value);
}
function probeTarget(decision, second) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory
  } = decision;
  const value = player.fx.hookAcc > 0 ? 4.1 : player.stats.deep > 58 ? 7 : player.def.pos === "BIG" ? 5 : 5.9;
  const angle = Math.atan2(athlete.z, player.dir * (attackHoopX(player) - athlete.x));
  let ratio = -1 / 0;
  for (let index = 0; index < 4; index++) {
    const value2 = clamp(angle + randomRange(state, -.75, .75), -1.15, 1.15);
    const value3 = lerp(Math.min(second, 8), value, .7) + randomRange(state, -.5, .5);
    const value4 = distanceAlongCourt(player, value3 * Math.cos(value2));
    const value5 = clamp(value3 * Math.sin(value2), -5.8, 5.8);
    let result = -Math.abs(value2) * .4 + randomUnit(state) * .5;
    for (let index2 = 0; index2 < 2 * teamSize; index2++) {
      if (index2 === athlete.id) {
        continue;
      }
      const value6 = index2 >= player.own && index2 < player.own + teamSize;
      const point = value6 ? predictReceiver(context, state.athletes[index2], false) : state.athletes[index2];
      result -= Math.max(0, (value6 ? 3.4 : 2.2) - lengthXZ(point.x - value4, point.z - value5)) * .5;
    }
    if (result > ratio) {
      ratio = result;
      memory[memoryIndex.X] = value4;
      memory[memoryIndex.Z] = value5;
    }
  }
}
function advanceAttack(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory,
    L: difficulty,
    N: tendencies2
  } = decision;
  const matches = state.rush > 0;
  const value = distanceToHoop(player, athlete);
  const value2 = difficulty.up * tuningBy(tuningTempo.up, .4 * (1 - tendencies2.calm) + .6 * fractionalPart(memory[memoryIndex.MOOD] * 61));
  const value3 = difficulty.up > .8 && athlete.turbo > (athlete.sprinting ? .35 : .6) && frontDefender(context, athlete, player, tuningTempo.road) < 0;
  if (matches) {
    steerTo(decision, memory[memoryIndex.X], memory[memoryIndex.Z], 1, 2);
  } else {
    steerTo(decision, memory[memoryIndex.X], memory[memoryIndex.Z], value2 * lerp(1, tuningTempo.look, smoothstep(tuningTempo.looks[1], tuningTempo.looks[0], value)), value3 ? tuningTempo.sprint : 1 / 0);
  }
  applySteering(decision, false, memory[memoryIndex.SIDE]);
  if (memory[memoryIndex.WAIT] > 0 || !canTransition(context, athlete)) {
    return;
  }
  memory[memoryIndex.WAIT] = difficulty.pause * 1.1;
  const matches2 = frontDefender(context, athlete, player, 1.5) >= 0;
  const value4 = matches ? considerLob(decision) : -1;
  if (value4 >= 0 && evaluateLob(context, value4) > keepValue(decision, athlete)) {
    aimLob(decision, value4);
    return;
  }
  evaluateTeammates(decision);
  if (bestPass.to < 0) {
    return;
  }
  const value5 = bestPass.worth - keepValue(decision, athlete);
  if (value - distanceToHoop(player, state.athletes[bestPass.to]) > 2.5 ? value5 > .06 : matches2 && value5 > -.04) {
    directPass(decision, bestPass.to, false);
  }
}
const spotUpLocations = [[6.8, 0], [5.9, 3.4], [5.9, -3.4], [3.7, 5.7], [3.7, -5.7], [.7, 6.35], [.7, -6.35], [4.3, 2.1], [4.3, -2.1], [2.3, 4.2], [2.3, -4.2], [1.3, 2.5], [1.3, -2.5], [2.2, 1.1], [2.2, -1.1]];
const spacingRadius = 4.2;
// Maintain spacing, cuts and screens around the handler or receiver, counting down a spot's stay only within 0.7 of its target and choosing a new spot when a cut arrives or expires.
function moveOffBall(decision) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: athleteInfo,
    mem: memory,
    N: traits,
    dt: stepSeconds
  } = decision;
  const ballFocus2 = ballFocus(context);
  const previousPlan = memory[memoryIndex.PLAN];
  if (previousPlan !== cpuPlan.SPOT || lengthXZ(memory[memoryIndex.X] - athlete.x, memory[memoryIndex.Z] - athlete.z) < .7) {
    memory[memoryIndex.STAY] -= stepSeconds;
  }
  const hasSupportPlan = previousPlan === cpuPlan.SPOT || previousPlan === cpuPlan.CUT || previousPlan === cpuPlan.SCREEN;
  memory[memoryIndex.WAIT] = Math.max(memory[memoryIndex.WAIT], -.4);
  if (!hasSupportPlan) {
    planOffBall(decision, ballFocus2);
  } else if (isFinishing(ballFocus2)) {
    const matches = ballFocus2.big > .5;
    if (matches) {
      avoidBaseline(decision);
    }
    steerTo(decision, memory[memoryIndex.X], memory[memoryIndex.Z], matches ? .9 : .6, 5);
    return;
  } else {
    if (memory[memoryIndex.WAIT] <= 0) {
      adjustSpacing(decision, ballFocus2);
    }
  }
  if (memory[memoryIndex.PLAN] === cpuPlan.SCREEN) {
    runScreen(decision, ballFocus2);
    return;
  }
  const isDriving2 = isDriving(context, ballFocus2);
  if (memory[memoryIndex.PLAN] === cpuPlan.CUT && isDriving2 && state.rush <= 0 && distanceToHoop(athleteInfo, ballFocus2) > 1.5 && distanceToLane(athleteInfo, ballFocus2, memory[memoryIndex.X], memory[memoryIndex.Z]) < 1.3) {
    chooseSpot(decision, ballFocus2);
  }
  const isCutting = memory[memoryIndex.PLAN] === cpuPlan.CUT;
  const catchUpBoost = smoothstep(1, 5, distanceToHoop(athleteInfo, athlete) - distanceToHoop(athleteInfo, ballFocus2)) * .35;
  const laneClearanceUrgency = isDriving2 && distanceToHoop(athleteInfo, ballFocus2) > 1.5 ? 1 - smoothstep(.9, 2, distanceToLane(athleteInfo, ballFocus2, athlete.x, athlete.z)) : 0;
  const advanceUrgency = distanceToHoop(athleteInfo, ballFocus2) > deepScreenRange ? .54 * smoothstep(1, 3, lengthXZ(memory[memoryIndex.X] - athlete.x, memory[memoryIndex.Z] - athlete.z)) : 0;
  const moveIntensity = isCutting ? 1 : state.rush > 0 ? .9 : Math.max(laneClearanceUrgency, isDriving2 ? .6 : .32 + .14 * traits.motor + catchUpBoost, advanceUrgency, .75 * (1 - smoothstep(1.3, 2.1, nearestTeammateDistance(context, athlete, athleteInfo))));
  const distanceToTarget = steerTo(decision, memory[memoryIndex.X], memory[memoryIndex.Z], moveIntensity, isCutting || state.rush > 0 ? 1.4 : 6);
  if (isCutting && (distanceToTarget < .7 || memory[memoryIndex.STAY] <= 0)) {
    chooseSpot(decision, ballFocus2);
    return;
  }
  applySteering(decision, true, memory[memoryIndex.SIDE] || 1);
  if (!isCutting && distanceToTarget < (athlete.stance ? .8 : .5) && distanceToHoop(athleteInfo, athlete) < 3.4 && defenderSpace(context, athlete.id) < (athlete.stance ? 2 : 1.2) && athleteInfo.stats.power > 60) {
    decision.out.buttons |= inputButtons.STANCE;
  }
}
function avoidBaseline({
  a: point,
  m: value,
  mem: value2
}) {
  const apply = (first, second) => second < -.4 || second > 7 ? 9 : value.dir * (value.dir * courtDimensions.hoopX - first) - (.7 + .3 * second);
  const value3 = apply(point.x, point.z);
  const value4 = apply(value2[memoryIndex.X], value2[memoryIndex.Z]);
  if (Math.abs(value3) > 1.5 && Math.abs(value4) > 1.5 && value3 * value4 > 0) {
    return;
  }
  const maxValue = Math.max(point.z, 1);
  value2[memoryIndex.X] = distanceAlongCourt(value, Math.max(-.9, .7 + .3 * maxValue + (value3 > -.4 ? 2.3 : -2.1)));
  value2[memoryIndex.Z] = maxValue;
}
function nearestTeammateDistance(context, athlete, player) {
  let result = 9;
  for (let index = player.own; index < player.own + teamSize; index++) {
    if (index !== athlete.id) {
      result = Math.min(result, playerDistance(athlete, context.s.athletes[index]));
    }
  }
  return result;
}
// Use WAIT to limit an eligible non-lob receiver to one shot evaluation with 0.03 to 0.12 seconds left, tapping Shoot on commitment and holding it on subsequent CATCH ticks.
function receivePass(decision) {
  const {
    c: context,
    s: state,
    a: receiver,
    m: receiverInfo,
    mem: memory,
    out: commands,
    L: difficulty,
    N: traits
  } = decision;
  const ball = state.ball;
  if (memory[memoryIndex.PLAN] === cpuPlan.CATCH) {
    commands.buttons |= inputButtons.SHOOT;
    return;
  }
  const secondsRemaining = ball.dur - ball.t;
  if (!(ball.hoop !== 0 || secondsRemaining > .12 || secondsRemaining < .03 || memory[memoryIndex.WAIT] < -.5 || distanceToHoop(receiverInfo, receiver) < 3 || horizontalSpeed(receiver) > 2.5)) {
    memory[memoryIndex.WAIT] = -1;
    if (randomUnit(state) < difficulty.wit && evaluateJumper(context, receiver) > (.76 - .08 * traits.greed) * basketValue(context, receiverInfo.team, false)) {
      memory[memoryIndex.PLAN] = cpuPlan.CATCH;
      pressButton(decision, inputButtons.SHOOT);
    }
  }
}
function isDriving(context, athlete) {
  const player = context.men[athlete.id];
  return athlete.act === athleteActions.Layup || athlete.act === athleteActions.Dunk || (humanControlled(context, athlete) ? speedToHoop(player, athlete) > 2.6 : athlete.ai[memoryIndex.PLAN] === cpuPlan.DRIVE) || athlete.sprinting && speedToHoop(player, athlete) > 3 && (context.s.rush > 0 || distanceToHoop(player, athlete) < 9.2);
}
function planOffBall(decision, handler) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory,
    L: difficulty,
    N: tendencies2
  } = decision;
  const value = (memory[memoryIndex.PLAN] === cpuPlan.PROBE || memory[memoryIndex.PLAN] === cpuPlan.DRIVE || memory[memoryIndex.PLAN] === cpuPlan.POST || memory[memoryIndex.PLAN] === cpuPlan.FACE) && state.ball.from === athlete.id;
  memory[memoryIndex.GOES] = isDriving(context, handler) ? 1 : 0;
  if (value && distanceToHoop(player, athlete) > 3 && laneOpenness(context, athlete, player) > .35 && canSprint(context, athlete, .25) && randomUnit(state) < .25 + .5 * tendencies2.motor * difficulty.wit) {
    startCut(decision);
    return;
  }
  chooseSpot(decision, handler);
}
// Draw a delay of 0.3 to 0.5 seconds even for cuts and screens, then for SPOT prioritize clearing a drive lane or occupied target before considering a cut, a screen or a change of spot.
function adjustSpacing(decision, handler) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: athleteInfo,
    mem: memory,
    L: difficulty,
    N: traits
  } = decision;
  memory[memoryIndex.WAIT] = randomRange(state, .3, .5);
  if (memory[memoryIndex.PLAN] !== cpuPlan.SPOT) {
    return;
  }
  const isDriving2 = isDriving(context, handler);
  const distanceToRim = distanceToHoop(athleteInfo, athlete);
  let mustRelocate = isDriving2 && distanceToLane(athleteInfo, handler, memory[memoryIndex.X], memory[memoryIndex.Z]) < 1.5 && distanceToHoop(athleteInfo, handler) > 2;
  for (let index = athleteInfo.own; index < athleteInfo.own + teamSize; index++) {
    const point = state.athletes[index];
    if (index === athlete.id || !(humanControlled(context, point) || index < athlete.id || index === handler.id)) {
      continue;
    }
    const point2 = predictReceiver(context, point, index === handler.id);
    if (Math.min(lengthXZ(point.x - memory[memoryIndex.X], point.z - memory[memoryIndex.Z]), lengthXZ(point2.x - memory[memoryIndex.X], point2.z - memory[memoryIndex.Z])) < 1.8) {
      mustRelocate = true;
    }
  }
  if (mustRelocate) {
    chooseSpot(decision, handler);
    return;
  }
  if (state.ball.mode !== ballModes.Held || handler.id === athlete.id) {
    return;
  }
  if (!isDriving2 && canSprint(context, athlete, .3)) {
    if (distanceToRim > 3.4 && (passRisk(context, handler, athlete) > .6 || frontDefender(context, athlete, athleteInfo, 2.4) < 0) && laneOpenness(context, athlete, athleteInfo) > .5 && distanceToHoop(athleteInfo, handler) < 9.5 && randomUnit(state) < (.12 + .4 * traits.motor + .3 * saturate((effectiveRating(context, athlete.id, "dunk") - .45) / .4)) * difficulty.wit) {
      startCut(decision);
      return;
    }
    if (considerScreen(decision, handler) && randomUnit(state) < .25) {
      memory[memoryIndex.PLAN] = cpuPlan.SCREEN;
      memory[memoryIndex.STAY] = 2.4;
      return;
    }
  }
  const handlerMovement = isDriving2 ? 1 : readyForScreen(context, handler, memory[memoryIndex.GOES] < 0) ? -1 : 0;
  const movementChanged = handlerMovement !== memory[memoryIndex.GOES];
  memory[memoryIndex.GOES] = handlerMovement;
  if (movementChanged && (isDriving2 || handlerMovement < 0 && lengthXZ(memory[memoryIndex.X] - athlete.x, memory[memoryIndex.Z] - athlete.z) > 1)) {
    chooseSpot(decision, handler);
    return;
  }
  if (handler.z * memory[memoryIndex.BALL_Z] <= 0 && Math.abs(handler.z - memory[memoryIndex.BALL_Z]) > tuningTempo.across) {
    chooseSpot(decision, handler, true);
    return;
  }
  if (!(memory[memoryIndex.STAY] > 0)) {
    if (!isDriving2 && anotherCutter(decision, handler)) {
      memory[memoryIndex.STAY] = .25;
      return;
    }
    if (!isDriving2 && canSprint(context, athlete, .3) && distanceToRim > 3 && laneOpenness(context, athlete, athleteInfo) > .4 && randomUnit(state) < tuningBy(tuningTempo.turn, traits.motor)) {
      startCut(decision);
    } else {
      chooseSpot(decision, handler, true);
    }
  }
}
const readyForScreen = (context, athlete, z) => context.s.ball.mode === ballModes.Held && (humanControlled(context, athlete) ? horizontalSpeed(athlete) < (z ? 3 : 1.4) : athlete.ai[memoryIndex.PLAN] === cpuPlan.FACE);
function anotherCutter({
  c: value,
  s: state,
  a: record,
  m: value2
}, record2) {
  for (let index = value2.own; index < value2.own + teamSize; index++) {
    const athlete = state.athletes[index];
    if (index !== record.id && index !== record2.id && !humanControlled(value, athlete) && (athlete.ai[memoryIndex.PLAN] === cpuPlan.CUT || horizontalSpeed(athlete) > 1.6)) {
      return true;
    }
  }
  return false;
}
function startCut(decision) {
  const {
    a: athlete,
    m: player,
    mem: memory
  } = decision;
  memory[memoryIndex.PLAN] = cpuPlan.CUT;
  memory[memoryIndex.X] = distanceAlongCourt(player, 1.4);
  memory[memoryIndex.Z] = clamp(athlete.z * .25, -1.1, 1.1);
  memory[memoryIndex.STAY] = 1.5;
  memory[memoryIndex.WAIT] = .5;
}
function spotRating(x, player, x2, z) {
  const value = lengthXZ(x2, z);
  const {
    dunk,
    glass,
    power
  } = player.stats;
  if (value < 3) {
    return .45 + .42 * ((dunk * 1.4 + glass + power * .6) / 300);
  }
  const matches = value > courtDimensions.arcR;
  return Math.max(.3, shotSkill(x, player.id, value, true) + tuningShoot.hand) * (matches ? 2 : 1) * (matches ? 1 : 1.1);
}
function chooseSpot(decision, handler, z = false) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory,
    L: difficulty
  } = decision;
  const value = memory[memoryIndex.X];
  const value2 = memory[memoryIndex.Z];
  memory[memoryIndex.PLAN] = cpuPlan.SPOT;
  memory[memoryIndex.WAIT] = randomRange(state, .3, .6);
  memory[memoryIndex.STAY] = randomRange(state, tuningTempo.stay[0], tuningTempo.stay[1]);
  memory[memoryIndex.BALL_Z] = handler.z;
  if (state.rush > 0 && considerCut(decision, handler)) {
    return;
  }
  const value3 = isDriving(context, handler);
  for (let index = 0; index < teamSize; index++) {
    if (player.own + index !== athlete.id) {
      const point = predictReceiver(context, state.athletes[player.own + index], player.own + index === handler.id);
      spacingTargets[index].x = point.x;
      spacingTargets[index].z = point.z;
    }
  }
  const value4 = player.dir * (player.dir * courtDimensions.hoopX - athlete.x);
  const value5 = !z && !value3 && value4 > .5 && distanceToHoop(player, athlete) < 7.6 ? 1 : 0;
  let ratio = -1 / 0;
  for (let index2 = -value5; index2 < spotUpLocations.length; index2++) {
    const value6 = index2 < 0 ? value4 : spotUpLocations[index2][0];
    const value7 = index2 < 0 ? athlete.z : spotUpLocations[index2][1];
    const value8 = distanceAlongCourt(player, value6);
    let result = spotRating(context, player, value6, value7) * 1.5 + (index2 < 0 ? tuningTempo.here : (randomUnit(state) - .5) * (.35 + .5 * (1 - difficulty.wit)));
    for (let index3 = 0; index3 < teamSize; index3++) {
      if (player.own + index3 !== athlete.id) {
        result -= Math.max(0, spacingRadius - lengthXZ(spacingTargets[index3].x - value8, spacingTargets[index3].z - value7)) * .4;
      }
    }
    let result2 = 3;
    for (let index4 = player.opp; index4 < player.opp + teamSize; index4++) {
      result2 = Math.min(result2, lengthXZ(state.athletes[index4].x - value8, state.athletes[index4].z - value7));
    }
    result += result2 * .12 - lengthXZ(athlete.x - value8, athlete.z - value7) * .07;
    const value9 = distanceToLane(player, handler, value8, value7);
    if (value9 < 1.7) {
      result -= (value3 ? .9 : .35) * (1.7 - value9);
    }
    if (value3 && lanePenalty(player, handler, athlete, value8, value7)) {
      result -= .6;
    }
    spotCandidate.x = value8;
    spotCandidate.z = value7;
    result -= .35 * passRisk(context, handler, spotCandidate);
    if (z && lengthXZ(value8 - value, value7 - value2) < 1) {
      result -= .45;
    }
    if (result > ratio) {
      ratio = result;
      memory[memoryIndex.X] = value8;
      memory[memoryIndex.Z] = value7;
    }
  }
}
function lanePenalty(player, handler, point, value, value2) {
  const value3 = player.dir * courtDimensions.hoopX - handler.x;
  const value4 = -handler.z;
  const value5 = value3 * (point.z - handler.z) - value4 * (point.x - handler.x);
  const value6 = value3 * (value2 - handler.z) - value4 * (value - handler.x);
  if (value5 * value6 >= 0) {
    return false;
  }
  const ratio = value5 / (value5 - value6);
  const value7 = (point.x + (value - point.x) * ratio - handler.x) * value3 + (point.z + (value2 - point.z) * ratio - handler.z) * value4;
  return value7 > 0 && value7 < value3 * value3 + value4 * value4;
}
const spotCandidate = {
  x: 0,
  z: 0
};
const spacingTargets = [{
  x: 0,
  z: 0
}, {
  x: 0,
  z: 0
}, {
  x: 0,
  z: 0
}];
function considerCut(decision, handler) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory
  } = decision;
  const value = distanceToHoop(player, athlete);
  if (value < 2.5 || distanceToHoop(player, handler) < 4) {
    return false;
  }
  let enabled = true;
  let result = null;
  for (let index = player.own; index < player.own + teamSize; index++) {
    if (!(index === athlete.id || index === handler.id)) {
      result = state.athletes[index];
      if (distanceToHoop(player, result) < value) {
        enabled = false;
      }
    }
  }
  const value2 = enabled || !result ? Math.abs(handler.z) > 1 ? -Math.sign(handler.z) : athlete.z >= 0 ? 1 : -1 : result.ai[memoryIndex.Z] > 0 ? -1 : 1;
  if (!enabled && context.men[athlete.id].stats.deep > 60) {
    memory[memoryIndex.X] = distanceAlongCourt(player, 4.6);
    memory[memoryIndex.Z] = value2 * 5;
    return true;
  }
  if (value > 7) {
    memory[memoryIndex.X] = distanceAlongCourt(player, 5.6);
    memory[memoryIndex.Z] = value2 * 4.3;
    memory[memoryIndex.WAIT] = .25;
    memory[memoryIndex.STAY] = 0;
    return true;
  }
  memory[memoryIndex.PLAN] = cpuPlan.CUT;
  memory[memoryIndex.X] = distanceAlongCourt(player, 1.4);
  memory[memoryIndex.Z] = value2 * 1.2;
  memory[memoryIndex.STAY] = 1.4;
  return true;
}
const deepScreenRange = 8.6;
function considerScreen(decision, handler) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    N: tendencies2
  } = decision;
  const value = distanceToHoop(player, handler);
  if (value < 4.5 || value > 12 || state.shotClock > 0 && state.shotClock < 5 || state.rush > 0 || player.stats.power < 42 + 25 * tendencies2.greed || value < deepScreenRange && horizontalSpeed(handler) > 3.4) {
    return false;
  }
  const value2 = frontDefender(context, handler, player, value < deepScreenRange ? 1.9 : 6);
  if (value2 < 0 || playerDistance(athlete, handler) > 8 || duelStrength(context, athlete.id) < duelStrength(context, value2) - .25) {
    return false;
  }
  for (let index = player.own; index < player.own + teamSize; index++) {
    if (index !== athlete.id && state.athletes[index].ai[memoryIndex.PLAN] === cpuPlan.SCREEN && state.athletes[index].slot < 0) {
      return false;
    }
  }
  return true;
}
function runScreen(decision, handler) {
  const {
    c: context,
    s: state,
    a: athlete,
    m: player,
    mem: memory,
    out: command
  } = decision;
  const matches = distanceToHoop(player, handler) > deepScreenRange;
  const value = frontDefender(context, handler, player, matches ? 6 : 2.6);
  if (value < 0 || memory[memoryIndex.STAY] <= 0 || !isStanding(athlete) || state.ball.mode !== ballModes.Held || athlete.stance && memory[memoryIndex.STAY] < 1.6 && isDriving(context, handler)) {
    if (effectiveRating(context, athlete.id, "dunk") > .45 && laneOpenness(context, athlete, player) > .3) {
      startCut(decision);
    } else {
      chooseSpot(decision, handler);
    }
    return;
  }
  const point = state.athletes[value];
  if (occupiedDefender(point)) {
    startCut(decision);
    return;
  }
  const point2 = matches ? predictReceiver(context, handler, true) : handler;
  const value2 = player.dir * courtDimensions.hoopX - point2.x;
  const value3 = -point2.z;
  const value4 = lengthXZ(value2, value3) || 1;
  const value5 = matches ? point2.x + value2 / value4 * 1.5 : point.x;
  const value6 = matches ? point2.z + value3 / value4 * 1.5 : point.z;
  const ratio = ((athlete.x - value5) * value3 - (athlete.z - value6) * value2) / value4;
  const value7 = Math.abs(ratio) > .3 ? Math.sign(ratio) : handler.ai[memoryIndex.SIDE] || 1;
  const value8 = value5 + value3 / value4 * value7 * .82;
  const value9 = value6 - value2 / value4 * value7 * .82;
  const value10 = steerTo(decision, value8, value9, .5);
  if (value10 < (athlete.stance ? .8 : .5)) {
    command.mx = command.mz = 0;
    command.buttons |= inputButtons.STANCE;
  } else {
    if (matches || memory[memoryIndex.STAY] > 1.8) {
      memory[memoryIndex.STAY] = 1.8 + Math.min(.6, value10 * .2);
    }
  }
}
function shouldActivateSpecial(decision) {
  const {
    c: context,
    m: player,
    a: athlete
  } = decision;
  if (context.s.pick[player.team] !== specialKinds.Quake) {
    return true;
  }
  let result = 0;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    if (isStanding(context.s.athletes[index]) && playerDistance(athlete, context.s.athletes[index]) < tuningPower.quake.flat) {
      result++;
    }
  }
  return result >= 2 && athlete.act === athleteActions.None && distanceToHoop(player, athlete) < 7.5;
}
function decideCpuCommand(state, config, athleteId, command) {
  const context = bindSimulationState(state, config);
  const decision = prepareDecision(context, athleteId, command, tickSeconds * state.slow);
  const {
    a: athlete,
    m: player,
    mem: memory
  } = decision;
  switch (context.soft[athleteId] = decelerateUncontrolled(context, athlete, player), memory[memoryIndex.WAIT] = Math.max(-1, memory[memoryIndex.WAIT] - decision.dt), memory[memoryIndex.PLAY] !== context.s.play && (memory[memoryIndex.PLAY] = context.s.play, memory[memoryIndex.PLAN] = cpuPlan.NONE, memory[memoryIndex.STAY] = memory[memoryIndex.FACE] = memory[memoryIndex.BEAT] = 0, memory[memoryIndex.WAIT] = ownsBall(context, athlete) && athlete.act === athleteActions.Steal ? .35 : 0, memory[memoryIndex.MOOD] = randomUnit(state)), state.phase) {
    case matchPhases.TipOff:
      contestTip(decision);
      return;
    case matchPhases.Scored:
      reactToBasket(decision);
      return;
    case matchPhases.Inbound:
      runInbound(decision);
      return;
    case matchPhases.Live:
      break;
    default:
      return;
  }
  const ball = state.ball;
  if (teamControlsBall(context, player.team)) {
    if (ownsBall(context, athlete)) {
      if (state.volt[player.team] >= 1 && !specialActive(state) && context.people[player.team] === 0 && state.shotClock > 8 && distanceToHoop(player, athlete) < 13 && shouldActivateSpecial(decision)) {
        pressButton(decision, inputButtons.LIGHTS);
      }
      planWithBall(decision);
    } else {
      if (ball.to === athleteId) {
        receivePass(decision);
      } else {
        moveOffBall(decision);
      }
    }
  } else {
    if (ball.mode === ballModes.Shot || ball.mode === ballModes.Loose) {
      reactToFlight(decision);
    } else {
      guardOpponent(decision);
    }
  }
}

export { decideCpuCommand }
