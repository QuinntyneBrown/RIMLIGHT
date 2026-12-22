// Directional tricks, linked rewards and their effects. See issues 034.

import { trickIndex, tricks } from '../../catalog/moves.js'
import { attackHoopX, beginAction, clearAction, effectiveRating, emitAction, horizontalSpeed, isStanding, playerDistance, turnToward } from '../context.js'
import { angleDelta, chance, clamp, lengthXZ, lerp, randomUnit, saturate, smoothstep, yawFromDirection } from '../math.js'
import { athleteActions, inputButtons, teamSize } from '../../catalog/rules.js'
import { tuningAnkle, tuningInput, tuningMove, tuningSlow, tuningTrick, tuningVolt } from '../attributes.js'
import { accelerateToward, addVelocityPulse, avoidBackboard, orientRunner, removeVelocityPulse, topRunSpeed } from '../movement.js'
import { addCharge, awardEnergy, triggerSlowMotion } from '../energy.js'
import { fumbleBall, knockDown, stumble } from '../possession.js'

const crossoverTrick = trickIndex("cross");
const legsTrick = trickIndex("legs");
const behindBackTrick = trickIndex("back");
const hesitationTrick = trickIndex("hesi");
const inOutTrick = trickIndex("inout");
const stepBackTrick = trickIndex("stepback");
const spinTrick = trickIndex("spin");
const doubleTrick = trickIndex("double");
const keyholeTrick = trickIndex("keyhole");
const orbitTrick = trickIndex("orbit");
const snatchTrick = trickIndex("snatch");
const hoopVector = {
  x: 1,
  z: 0
};
// Write the unit vector toward the attacking hoop into a shared object, using the team's attack direction when the rim is less than 0.6 court units away.
function directionToHoop(player, athlete) {
  const dx = attackHoopX(player) - athlete.x;
  const dz = -athlete.z;
  const distance = lengthXZ(dx, dz);
  if (distance < .6) {
    hoopVector.x = player.dir;
    hoopVector.z = 0;
  } else {
    hoopVector.x = dx / distance;
    hoopVector.z = dz / distance;
  }
  return hoopVector;
}
// Look for an eligible opponent strictly between 0.1 and 1.9 court units away and less than 0.95 radians off the line to the hoop.
function keyholeDefender(context, athlete, player) {
  const direction = directionToHoop(player, athlete);
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const point = context.s.athletes[index];
    const value = playerDistance(athlete, point);
    if (value < tuningTrick.keyholeR && value > .1 && isStanding(point) && ((point.x - athlete.x) * direction.x + (point.z - athlete.z) * direction.z) / value > Math.cos(tuningTrick.keyholeCone)) {
      return true;
    }
  }
  return false;
}
// Check for an eligible opponent ahead within 2.4 court units and more than 0.1 units to the dribbling hand's side of the hoop line.
function wrapDefender(context, athlete, player) {
  const direction = directionToHoop(player, athlete);
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const point = context.s.athletes[index];
    const dx = point.x - athlete.x;
    const dz = point.z - athlete.z;
    if (lengthXZ(dx, dz) < tuningTrick.wrapR && isStanding(point) && dx * direction.x + dz * direction.z > 0 && (dx * direction.z - dz * direction.x) * athlete.hand > tuningTrick.wrapSide) {
      return true;
    }
  }
  return false;
}
// Continue the Crossover → Between the Legs → Behind the Back cycle or start with Between the Legs on same-hand input, Behind the Back for a skilled wrap above 2.4 units per second, and Crossover otherwise.
function chooseCrossover(context, athlete, player, side) {
  if (athlete.lastTrick === crossoverTrick) {
    return legsTrick;
  }
  if (athlete.lastTrick === legsTrick) {
    return behindBackTrick;
  }
  if (athlete.lastTrick === behindBackTrick) {
    return crossoverTrick;
  }
  if (athlete.hand === side) {
    return legsTrick;
  }
  if (horizontalSpeed(athlete) > tuningTrick.wrapSpeed && player.stats.handle >= tricks[behindBackTrick].need && wrapDefender(context, athlete, player)) {
    return behindBackTrick;
  }
  return crossoverTrick;
}
const trickSide = {
  dir: 0
};
// Use hoop-relative input to choose the trick and side, allowing powered moves only with Turbo held and either sufficient stamina, Lights Out or a refill perk, and requiring two links for a neutral signature.
function selectTrick(context, athlete, player, turbo, mx, mz) {
  const forward = directionToHoop(player, athlete);
  const along = mx * forward.x + mz * forward.z;
  const lateral = mx * forward.z - mz * forward.x;
  const angle = Math.atan2(lateral, along);
  const opposite = -athlete.hand;
  const canPower = value => turbo && (context.s.lightsTeam === player.team || athlete.turbo >= tricks[value].cost || player.fx.trickRefill >= 0);
  if (lengthXZ(mx, mz) < tuningInput.dead) {
    trickSide.dir = opposite;
    if (athlete.chain >= tuningTrick.signatureAt && canPower(player.sigTrick)) {
      return player.sigTrick;
    }
    return hesitationTrick;
  }
  if (Math.abs(angle) < tuningInput.forwardCone) {
    trickSide.dir = Math.abs(lateral) > .2 ? Math.sign(lateral) : athlete.hand;
    if (canPower(keyholeTrick) && keyholeDefender(context, athlete, player)) {
      return keyholeTrick;
    }
    if (canPower(orbitTrick)) {
      return orbitTrick;
    }
    return inOutTrick;
  }
  if (Math.abs(angle) > tuningInput.backCone) {
    trickSide.dir = opposite;
    if (canPower(snatchTrick)) {
      return snatchTrick;
    }
    return stepBackTrick;
  }
  trickSide.dir = Math.sign(angle);
  if (canPower(spinTrick)) {
    if (athlete.lastTrick === spinTrick) {
      return doubleTrick;
    }
    return spinTrick;
  }
  return chooseCrossover(context, athlete, player, trickSide.dir);
}
// Return 0.5 for an exact repeat or add 0.25 plus the court and perk adjustments per extra link, starting at 1 and capping at 2.5.
function chainMultiplier(context, player, length, repeated) {
  if (repeated) {
    return tuningTrick.repeat;
  }
  return Math.min(tuningTrick.linkMax, 1 + (tuningTrick.link + context.cfg.mods.chain + player.fx.chainStep) * (length - 1));
}
// Check whether any rival is strictly closer than 2.8 court units for full trick credit, including airborne and recovering opponents.
function isContestedTrick(context, athlete, player) {
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    if (playerDistance(athlete, context.s.athletes[index]) < tuningVolt.near) {
      return true;
    }
  }
  return false;
}
// Start the selected action using the current Turbo button and buffered direction, zero the side for moves without lateral travel and project the move's displacement along and across the hoop line.
function beginTrick(context, athlete, player, mx, mz) {
  const move = selectTrick(context, athlete, player, (context.inp[athlete.id].buttons & inputButtons.TURBO) !== 0, mx, mz);
  const trick = tricks[move];
  beginAction(athlete, athleteActions.Trick, move, trick.dur, trick.lat === 0 ? 0 : trickSide.dir);
  const towardHoop = directionToHoop(player, athlete);
  athlete.sx = athlete.x;
  athlete.sy = 0;
  athlete.sz = athlete.z;
  athlete.tx = athlete.x + towardHoop.x * trick.fwd + towardHoop.z * athlete.actDir * trick.lat;
  athlete.tz = athlete.z + towardHoop.z * trick.fwd - towardHoop.x * athlete.actDir * trick.lat;
  athlete.ty = 0;
}
// When early input changes the move or its lateral direction, remove the old motion contribution and apply the replacement at the same elapsed action time.
function chainBufferedTrick(context, athlete, player) {
  const nextTrickId = selectTrick(context, athlete, player, (context.inp[athlete.id].buttons & inputButtons.TURBO) !== 0, athlete.bufX, athlete.bufZ);
  const elapsedSeconds = athlete.actT;
  if (!(nextTrickId === athlete.actVar && (tricks[nextTrickId].lat === 0 || trickSide.dir === athlete.actDir))) {
    removeVelocityPulse(athlete, athlete.tx - athlete.sx, athlete.tz - athlete.sz, athlete.actDur, 0);
    beginTrick(context, athlete, player, athlete.bufX, athlete.bufZ);
    athlete.actT = elapsedSeconds;
    addVelocityPulse(athlete, athlete.tx - athlete.sx, athlete.tz - athlete.sz, athlete.actDur);
  }
}
// Reset repeats to one link or extend the chain, apply the turbo rules and award pending charge at 30% when alone, then set the cooldown, emit the trick event and update slow motion and perk timers.
function rewardTrick(context, athlete, player, trick, move) {
  const repeated = athlete.lastTrick === trick;
  const fresh = firstTrickAfterCatch(player, athlete);
  const length = repeated ? 1 : athlete.chain + 1;
  const remaining = move.dur - athlete.actT;
  athlete.chain = length;
  athlete.lastTrick = trick;
  if (player.fx.trickRefill >= 0) {
    athlete.turbo = Math.min(1, athlete.turbo + player.fx.trickRefill);
  } else {
    if (context.s.lightsTeam !== player.team) {
      athlete.turbo = Math.max(0, athlete.turbo - move.cost);
    }
  }
  addCharge(context, athlete.id, move.volt * chainMultiplier(context, player, length, repeated) * (isContestedTrick(context, athlete, player) ? 1 : tuningVolt.alone));
  athlete.cdTrick = remaining + tuningVolt.outOf;
  emitAction(context, "trick", athlete, -1, length, trick);
  if (length === tuningSlow.link) {
    triggerSlowMotion(context, tuningSlow.chain);
  }
  if (player.fx.freshT > 0) {
    athlete.perkT = fresh ? remaining : 0;
  }
  if (player.fx.hesiT > 0) {
    athlete.perkT = trick === hesitationTrick ? remaining + player.fx.hesiT : athlete.perkT > 0 ? move.breakAt - athlete.actT + .1 : 0;
  }
}
const firstTrickAfterCatch = (player, athlete) => athlete.lastTrick < 0 && athlete.sinceCatch - athlete.actT <= player.fx.freshT;
const protectedTrick = (player, athlete) => athlete.act === athleteActions.Trick && player.fx.freshT > 0 && (athlete.actT < tuningInput.late ? firstTrickAfterCatch(player, athlete) : athlete.perkT > 0);
const crossedTime = (context, athlete, time) => athlete.actT > time - 1e-6 && athlete.actT - context.dt <= time - 1e-6;
// Commit at 0.066 seconds, blend steering with trick motion and resolve hand swaps and ankle breaks at their scheduled times, testing for a fumble at the swap or at the break for a non-swapping move.
function advanceTrick(context, athlete, player) {
  const trick = tricks[athlete.actVar];
  const dt = context.dt;
  const input = context.inp[athlete.id];
  const travelX = athlete.tx - athlete.sx;
  const travelZ = athlete.tz - athlete.sz;
  const towardHoop = directionToHoop(player, athlete);
  if (crossedTime(context, athlete, tuningInput.late)) {
    rewardTrick(context, athlete, player, athlete.actVar, trick);
  }
  const canChain = athlete.actT >= trick.chainAt;
  if (canChain) {
    orientRunner(context, athlete, player, 1, true);
  } else {
    turnToward(athlete, yawFromDirection(towardHoop.x, towardHoop.z), tuningMove.turnTrick, dt);
  }
  removeVelocityPulse(athlete, travelX, travelZ, trick.dur, dt);
  const inputMagnitude = lengthXZ(input.mx, input.mz);
  const hasTrickRefill = player.fx.trickRefill >= 0;
  const steeringSpeed = topRunSpeed(context, athlete, player, true) * (hasTrickRefill ? 1 : lerp(tuningTrick.steer, 1, smoothstep(trick.chainAt * .6, trick.chainAt, athlete.actT)));
  let targetVelocityX = input.mx * steeringSpeed;
  let targetVelocityZ = input.mz * steeringSpeed;
  if (inputMagnitude < tuningInput.dead) {
    targetVelocityX = targetVelocityZ = 0;
  }
  if (trick.fwd < 0 && !canChain) {
    const value = targetVelocityX * towardHoop.x + targetVelocityZ * towardHoop.z;
    if (value > 0) {
      targetVelocityX -= towardHoop.x * value;
      targetVelocityZ -= towardHoop.z * value;
    }
    accelerateToward(athlete, targetVelocityX, targetVelocityZ, tuningTrick.backBrake, dt);
  } else {
    if (!hasTrickRefill || inputMagnitude > tuningInput.dead) {
      accelerateToward(athlete, targetVelocityX, targetVelocityZ, tuningTrick.accel, dt);
    }
  }
  addVelocityPulse(athlete, travelX, travelZ, trick.dur);
  avoidBackboard(context, athlete);
  if (trick.swap && crossedTime(context, athlete, trick.swapAt)) {
    athlete.hand = -athlete.hand;
  }
  if (crossedTime(context, athlete, trick.breakAt)) {
    tryBreakAnkles(context, athlete, player, trick);
  }
  if (crossedTime(context, athlete, trick.swap ? trick.swapAt : trick.breakAt) && trickFumbles(context, athlete, player, trick)) {
    fumbleBall(context, athlete);
    return;
  }
  if (athlete.actT >= athlete.actDur) {
    clearAction(athlete);
  }
}
// Draw only for a positive shortfall in heat-adjusted handle, capping the chance at 0.30 before applying the court's slip multiplier.
function trickFumbles(context, athlete, player, trick) {
  const shortfall = trick.need - (player.stats.handle + athlete.heat * player.heats.handle);
  return shortfall > 0 && chance(context.s, Math.min(tuningTrick.fumbleMax, shortfall * tuningTrick.fumble) * context.cfg.mods.slipBall);
}
// Combine move power, handle versus lock, up to five extra links and defender movement or stance, then apply court, distance and perk factors and clamp the chance of a stumble or fall to [0, 0.8].
function ankleChance(context, athlete, player, trick, defender) {
  const distance = playerDistance(athlete, defender);
  let chanceToBreak = tuningAnkle.base + tuningAnkle.power * trick.ankle + tuningAnkle.skill * (effectiveRating(context, athlete.id, "handle") - effectiveRating(context, defender.id, "lock"));
  chanceToBreak += tuningAnkle.link * Math.min(tuningAnkle.linkMax, athlete.chain - 1);
  if (defender.act === athleteActions.Steal || defender.act === athleteActions.Shove) {
    chanceToBreak += tuningAnkle.lunging;
  }
  if (defender.sprinting) {
    chanceToBreak += tuningAnkle.sprinting;
  }
  if (defender.stance) {
    chanceToBreak -= tuningAnkle.stance;
  }
  const defenderSpeed = horizontalSpeed(defender);
  const travelX = athlete.tx - athlete.sx;
  const travelZ = athlete.tz - athlete.sz;
  const travelDistance = lengthXZ(travelX, travelZ);
  if (defenderSpeed > tuningAnkle.wrongSpeed && travelDistance > .2 && (defender.vx * travelX + defender.vz * travelZ) / (defenderSpeed * travelDistance) < tuningAnkle.wrongCos) {
    chanceToBreak += tuningAnkle.wrongWay;
  }
  chanceToBreak *= context.cfg.mods.ankle * lerp(1, tuningAnkle.far, smoothstep(tuningAnkle.near, tuningAnkle.range, distance));
  if (athlete.perkT > 0) {
    chanceToBreak *= player.fx.freshT > 0 ? player.fx.freshTrick : player.fx.hesiT > 0 && athlete.actVar !== hesitationTrick ? player.fx.hesiTrick : 1;
  }
  return clamp(chanceToBreak, 0, tuningAnkle.max);
}
// Use one draw for the nearest eligible rival inside 2.2 court units, reserving the lowest 30% of successful rolls for permitted falls and awarding immediate volt after the fall or stumble.
function tryBreakAnkles(context, athlete, player, trick) {
  let defenderId = -1;
  let nearestDistance = tuningAnkle.range;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const athlete2 = context.s.athletes[index];
    const value = playerDistance(athlete, athlete2);
    if (value < nearestDistance && isStanding(athlete2)) {
      nearestDistance = value;
      defenderId = index;
    }
  }
  if (defenderId < 0) {
    return;
  }
  const defender = context.s.athletes[defenderId];
  const chance2 = ankleChance(context, athlete, player, trick, defender);
  if (player.fx.hesiT > 0 && athlete.actVar !== hesitationTrick) {
    athlete.perkT = 0;
  }
  const roll = randomUnit(context.s);
  if (roll >= chance2) {
    return;
  }
  const severity = saturate(trick.ankle * tuningAnkle.hurt + (athlete.chain - 1) * tuningAnkle.hurtLink);
  if (roll < chance2 * tuningAnkle.fall && context.men[defenderId].fx.worstFall >= 2) {
    knockDown(context, defender, athleteActions.Ankles, athlete.id, severity);
    defender.big = severity;
    if (severity >= tuningSlow.hurt) {
      triggerSlowMotion(context, tuningSlow.slip);
    }
    awardEnergy(context, athlete.id, tuningVolt.ankles);
  } else {
    stumble(context, defender, athlete.id, severity);
    defender.stun = Math.max(defender.stun, defender.actDur + tuningAnkle.daze * context.men[defenderId].fx.stun);
    awardEnergy(context, athlete.id, tuningVolt.stumble);
  }
}
// Block steals during the trick's inclusive evasion window or when the first trick starts soon enough after the catch to qualify for the perk.
function evadingSteal(player, athlete) {
  if (athlete.act !== athleteActions.Trick) {
    return false;
  }
  const [evadeStart, evadeEnd] = tricks[athlete.actVar].evade;
  return athlete.actT >= evadeStart && athlete.actT <= evadeEnd || protectedTrick(player, athlete);
}
const facingError = (athlete, x, z) => Math.abs(angleDelta(athlete.yaw, yawFromDirection(x - athlete.x, z - athlete.z)));
function targetLunge(athlete, x, z, range, gap) {
  const value = x - athlete.x;
  const value2 = z - athlete.z;
  const value3 = lengthXZ(value, value2) || 1;
  const value4 = clamp(value3 - gap, .1, range);
  athlete.sx = athlete.x;
  athlete.sy = 0;
  athlete.sz = athlete.z;
  athlete.tx = athlete.x + value / value3 * value4;
  athlete.ty = 0;
  athlete.tz = athlete.z + value2 / value3 * value4;
}

export { advanceTrick, beginTrick, chainBufferedTrick, chooseCrossover, crossedTime, directionToHoop, evadingSteal, facingError, targetLunge }
