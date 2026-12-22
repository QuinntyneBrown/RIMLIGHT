// Movement constraints and athlete collisions. See issues 023, 035.

import { attackHoopX, closestTeammate, cubicMotion, duelStrength, effectiveRating, emitAction, horizontalSpeed, isFinishing, isFrozen, isStanding, jumpMultiplier, motionSample, ownsBall, playerDistance, turnToward, winningAthlete, wrapTurn } from './context.js'
import { tuningAir, tuningBody, tuningBy, tuningDunk, tuningGrip, tuningInput, tuningLayup, tuningMove, tuningPower, tuningTurbo } from './attributes.js'
import { angleDelta, clamp, lengthXZ, lerp, saturate, smoothstep, yawFromDirection } from './math.js'
import { athleteActions, athleteCount, ballModes, courtDimensions, gravityMetersPerSecondSquared, inputButtons, matchPhases, teamOf, teamSize } from '../catalog/rules.js'
import { brokenAnkles, tricks } from '../catalog/moves.js'

function steerFacing(athlete, targetYaw, time, duration, dt) {
  const remaining = value => {
    const minValue = Math.min(1, Math.max(0, value / duration));
    return 1 - minValue * minValue * (3 - 2 * minValue);
  };
  const before = remaining(time - dt);
  const after = remaining(time);
  if (before < .02) {
    turnToward(athlete, targetYaw, tuningMove.turnShot, dt);
    return;
  }
  athlete.yaw = wrapTurn(athlete.yaw + clamp(angleDelta(athlete.yaw, targetYaw) * (1 - after / before), -tuningMove.turnShot * dt, tuningMove.turnShot * dt));
}
function accelerateToward(athlete, vx, vz, acceleration, dt) {
  const dx = vx - athlete.vx;
  const dz = vz - athlete.vz;
  const distance = lengthXZ(dx, dz);
  const limit = acceleration * dt;
  const scale = distance > limit ? limit / distance : 1;
  athlete.vx += dx * scale;
  athlete.vz += dz * scale;
}
// Only unassisted movement above 0.4 input magnitude returns true and steers toward up to half the rated run speed with acceleration capped at 10 court units per second squared.
function movingWithInput(context, athlete) {
  const command = context.inp[athlete.id];
  const strength = lengthXZ(command.mx, command.mz);
  if (context.soft[athlete.id] > 0 || strength <= tuningInput.walkOff) {
    return false;
  }
  const velocityScale = tuningAir.stray * tuningBy(tuningMove.run, effectiveRating(context, athlete.id, "speed")) / Math.max(1, strength);
  accelerateToward(athlete, command.mx * velocityScale, command.mz * velocityScale, tuningAir.swerve, context.dt);
  return true;
}
const speedEnvelope = progress => progress <= 0 || progress >= 1 ? 0 : 12 * progress * (1 - progress) * (1 - progress);
function removeVelocityPulse(athlete, dx, dz, duration, delay) {
  const ratio = speedEnvelope((athlete.actT - delay) / duration) / duration;
  athlete.vx -= dx * ratio;
  athlete.vz -= dz * ratio;
}
function addVelocityPulse(athlete, dx, dz, duration) {
  const ratio = speedEnvelope(athlete.actT / duration) / duration;
  athlete.vx += dx * ratio;
  athlete.vz += dz * ratio;
}
function integrateJump(context, athlete) {
  if (athlete.y <= 0 && athlete.vy <= 0) {
    athlete.y = 0;
    athlete.vy = 0;
    return;
  }
  const dt = context.dt;
  athlete.y += (athlete.vy - .5 * gravityMetersPerSecondSquared * dt) * dt;
  athlete.vy -= gravityMetersPerSecondSquared * dt;
  if (athlete.y <= 0) {
    landAthlete(context, athlete);
  }
}
function landAthlete(context, athlete) {
  athlete.y = 0;
  emitAction(context, "land", athlete, -1, clamp(-athlete.vy / 6, .1, 1));
  athlete.vy = 0;
}
const approachAngle = (player, x, z) => Math.atan2(z, (attackHoopX(player) - x) * player.dir);
function minimumDunkHeight(dimensions, distance) {
  const value = tuningAir.extend * dimensions.arm;
  return Math.max(tuningAir.least, courtDimensions.rimY + tuningAir.above - dimensions.shoulder - Math.sqrt(Math.max(.01, value * value - distance * distance)));
}
const dunkStandOff = dimensions => clamp(tuningAir.stand * dimensions.arm, tuningAir.standMin, tuningAir.standMax);
function targetDunk(player, athlete, offset = 0) {
  const value = dunkStandOff(player);
  const value2 = value + offset * tuningAir.standOver;
  const value3 = clamp(approachAngle(player, athlete.x, athlete.z), -tuningAir.sideMax, tuningAir.sideMax);
  athlete.tx = attackHoopX(player) - player.dir * value2 * Math.cos(value3);
  athlete.tz = value2 * Math.sin(value3);
  athlete.ty = minimumDunkHeight(player, value) + offset;
}
function constrainBoardCrossing(player, x, z, fromX, fromZ) {
  const value = x * player.dir;
  const value2 = fromX * player.dir;
  const value3 = courtDimensions.boardX - .12;
  if (value <= value3) {
    return false;
  }
  const ratio = (value - value3) / (value - value2);
  return Math.abs(z + (fromZ - z) * ratio) < courtDimensions.boardHalfW + tuningAir.glassGap;
}
function targetLayup(context, player, athlete, reverse, value) {
  const value2 = attackHoopX(player);
  let result = clamp(approachAngle(player, athlete.x, athlete.z), -tuningAir.sideMax, tuningAir.sideMax);
  if (Math.abs(result) < tuningLayup.straight) {
    const value3 = athlete.vz * .12 + athlete.z * .6;
    result = (Math.abs(value3) > .05 ? Math.sign(value3) : -player.hand * player.dir) * Math.max(tuningLayup.straight, Math.atan2(tuningLayup.beside, tuningLayup.stand) + Math.abs(result) * .5);
  }
  if (reverse) {
    result = -Math.sign(result) * tuningLayup.through;
  }
  athlete.tx = value2 - player.dir * tuningLayup.stand * Math.cos(result);
  athlete.tz = tuningLayup.stand * Math.sin(result);
  athlete.ty = value * jumpMultiplier(context, player.team);
}
function velocityToTarget(athlete, time, z, w) {
  const ratio = 1 / (time + z / 1.5);
  let result = (athlete.tx - athlete.x) * ratio;
  let result2 = (athlete.tz - athlete.z) * ratio;
  const value = lengthXZ(result, result2);
  if (value > tuningAir.speed) {
    result *= tuningAir.speed / value;
    result2 *= tuningAir.speed / value;
  }
  accelerateToward(athlete, result, result2, tuningAir.gather, w);
}
const dunkDiveTime = (finish, height) => Math.min((finish.contact - finish.lift) * tuningAir.diveMost, Math.sqrt(2 * Math.max(.01, finish.peak - height) / (gravityMetersPerSecondSquared * tuningAir.dive)));
const dunkApexTime = (finish, height) => finish.contact - dunkDiveTime(finish, height);
// Face the rim during the gather and flight, use cubic interpolation through the peak to the dunk or alley-oop contact point, then either fall under gravity or hang and descend to a timed landing.
function advanceDunk(context, player, athlete, timeline, skipHang) {
  const deltaSeconds = context.dt;
  const actionTime = athlete.actT;
  const rimX = attackHoopX(player);
  if (actionTime <= timeline.contact + 1e-6) {
    turnToward(athlete, yawFromDirection(rimX - athlete.x, -athlete.z), tuningMove.turnShot, deltaSeconds);
  }
  if (actionTime <= timeline.lift) {
    velocityToTarget(athlete, timeline.lift - actionTime, timeline.contact - timeline.lift, deltaSeconds);
    athlete.x += athlete.vx * deltaSeconds;
    athlete.z += athlete.vz * deltaSeconds;
    return;
  }
  const descentToContactSeconds = dunkDiveTime(timeline, athlete.ty);
  const peakTime = timeline.contact - descentToContactSeconds;
  if (actionTime - deltaSeconds <= timeline.lift) {
    athlete.sx = athlete.x;
    athlete.sy = athlete.y;
    athlete.sz = athlete.z;
    const ratio = timeline.peak / (peakTime - timeline.lift);
    athlete.vy = clamp(Math.sqrt(2 * gravityMetersPerSecondSquared * timeline.peak), tuningAir.leap[0] * ratio, tuningAir.leap[1] * ratio);
    emitAction(context, "jump", athlete, -1, clamp(timeline.peak / 1.3, .2, 1));
  }
  if (actionTime - deltaSeconds < timeline.contact) {
    const value = timeline.contact - actionTime + deltaSeconds;
    const value2 = timeline.contact - timeline.lift;
    const minValue = Math.min(tuningAir.arrive / value2, tuningAir.arriveMost / (lengthXZ(athlete.tx - athlete.sx, athlete.tz - athlete.sz) || 1));
    cubicMotion(athlete.x, athlete.vx, athlete.tx, (athlete.tx - athlete.sx) * minValue, value, deltaSeconds);
    athlete.x = motionSample.p;
    athlete.vx = motionSample.v;
    cubicMotion(athlete.z, athlete.vz, athlete.tz, (athlete.tz - athlete.sz) * minValue, value, deltaSeconds);
    athlete.z = motionSample.p;
    athlete.vz = motionSample.v;
    if (actionTime <= peakTime) {
      cubicMotion(athlete.y, athlete.vy, timeline.peak, 0, peakTime - actionTime + deltaSeconds, deltaSeconds);
    } else {
      cubicMotion(athlete.y, athlete.vy, athlete.ty, -2 * Math.max(0, timeline.peak - athlete.ty) / descentToContactSeconds, value, deltaSeconds);
    }
    athlete.y = Math.max(0, motionSample.p);
    athlete.vy = motionSample.v;
    return;
  }
  const targetOffsetX = athlete.tx - rimX;
  const targetOffsetZ = athlete.tz;
  const offsetLengthOrOne = lengthXZ(targetOffsetX, targetOffsetZ) || 1;
  if (skipHang) {
    if (!movingWithInput(context, athlete)) {
      accelerateToward(athlete, targetOffsetX / offsetLengthOrOne * tuningAir.leave, targetOffsetZ / offsetLengthOrOne * tuningAir.leave, tuningAir.slip, deltaSeconds);
    }
    athlete.x += athlete.vx * deltaSeconds;
    athlete.z += athlete.vz * deltaSeconds;
    integrateJump(context, athlete);
    return;
  }
  const hangEndTime = timeline.contact + timeline.hang;
  if (actionTime <= hangEndTime) {
    cubicMotion(athlete.y, athlete.vy, athlete.ty - (timeline.over ?? 0) - tuningAir.sag, 0, hangEndTime - actionTime + deltaSeconds, deltaSeconds);
    athlete.y = Math.max(0, motionSample.p);
    athlete.vy = motionSample.v;
    accelerateToward(athlete, 0, 0, tuningAir.grip, deltaSeconds);
    athlete.x += athlete.vx * deltaSeconds;
    athlete.z += athlete.vz * deltaSeconds;
    return;
  }
  if (athlete.y <= 0 && hangsOnRim(athlete)) {
    accelerateToward(athlete, 0, 0, tuningMove.brake, deltaSeconds);
  } else {
    if (hangsOnRim(athlete) || !movingWithInput(context, athlete)) {
      accelerateToward(athlete, targetOffsetX / offsetLengthOrOne * tuningAir.leave, targetOffsetZ / offsetLengthOrOne * tuningAir.leave, tuningAir.swing, deltaSeconds);
    }
  }
  athlete.x += athlete.vx * deltaSeconds;
  athlete.z += athlete.vz * deltaSeconds;
  settleJump(context, athlete, timeline.dur - tuningAir.settle);
}
const hangsOnRim = athlete => athlete.actK > 0 && athlete.big > tuningDunk.proud;
const hangingScorer = state => state.scorer >= 0 && isFinishing(state.athletes[state.scorer]) && hangsOnRim(state.athletes[state.scorer]) ? state.scorer : -1;
function settleJump(context, athlete, time) {
  if (athlete.y <= 0) {
    athlete.y = 0;
    athlete.vy = 0;
    return;
  }
  const dt = context.dt;
  const value = time - athlete.actT + dt;
  if (value <= dt) {
    athlete.vy = Math.min(athlete.vy, -1.5);
    landAthlete(context, athlete);
    return;
  }
  const value2 = -athlete.y / value + .5 * gravityMetersPerSecondSquared * value;
  athlete.y = Math.max(0, athlete.y + (value2 - .5 * gravityMetersPerSecondSquared * dt) * dt);
  athlete.vy = value2 - gravityMetersPerSecondSquared * dt;
}
function advanceLayup(context, player, athlete, value, value2, value3, value4, value5) {
  const dt = context.dt;
  const actT = athlete.actT;
  if (actT <= value) {
    turnToward(athlete, yawFromDirection(attackHoopX(player) - athlete.x, -athlete.z), tuningMove.turnShot, dt);
    removeVelocityPulse(athlete, value4, value5, value, dt);
    velocityToTarget(athlete, value - actT, value2 - value, dt);
    addVelocityPulse(athlete, value4, value5, value);
    athlete.x += athlete.vx * dt;
    athlete.z += athlete.vz * dt;
    return;
  }
  if (actT - dt <= value) {
    athlete.sx = athlete.x;
    athlete.sy = athlete.y;
    athlete.sz = athlete.z;
    emitAction(context, "jump", athlete, -1, clamp(athlete.ty / 1.1, .2, .9));
  }
  if (actT - dt < value2) {
    turnToward(athlete, yawFromDirection(attackHoopX(player) - athlete.x, -athlete.z), tuningMove.turnShot, dt);
    const value6 = value2 - actT + dt;
    const value7 = athlete.tx - athlete.sx;
    const value8 = athlete.tz - athlete.sz;
    const value9 = lengthXZ(value7, value8) || 1;
    const minValue = Math.min(tuningLayup.carry, value9 / (value2 - value));
    cubicMotion(athlete.x, athlete.vx, athlete.tx, value7 / value9 * minValue, value6, dt);
    athlete.x = motionSample.p;
    athlete.vx = motionSample.v;
    cubicMotion(athlete.z, athlete.vz, athlete.tz, value8 / value9 * minValue, value6, dt);
    athlete.z = motionSample.p;
    athlete.vz = motionSample.v;
    cubicMotion(athlete.y, athlete.vy, athlete.ty, 0, value6, dt);
    athlete.y = Math.max(0, motionSample.p);
    athlete.vy = motionSample.v;
    return;
  }
  if (athlete.y > 0) {
    movingWithInput(context, athlete);
  }
  athlete.x += athlete.vx * dt;
  athlete.z += athlete.vz * dt;
  if (athlete.y > 0) {
    settleJump(context, athlete, value3 - tuningAir.settle);
  } else {
    accelerateToward(athlete, 0, 0, tuningMove.brake, dt);
  }
}
const layupLeap = rating => tuningBy(tuningLayup.leap, rating);
function openLane(context, athlete, player, clearance) {
  const dx = attackHoopX(player) - athlete.x;
  const dz = -athlete.z;
  const length = lengthXZ(dx, dz) || 1;
  for (let index = player.opp; index < player.opp + teamSize; index++) {
    const point = context.s.athletes[index];
    const dx2 = point.x - athlete.x;
    const dz2 = point.z - athlete.z;
    const ratio = (dx2 * dx + dz2 * dz) / length;
    if (ratio > 0 && ratio < length && Math.abs(dx2 * dz - dz2 * dx) / length < clearance) {
      return false;
    }
  }
  return true;
}
// Adjust run speed for sprint and live control, apply handling and either shielding (half speed) or the open-lane bonus for a carrier, scale off-ball stance by the lock rating, then apply team effects, rush, stun and lean.
function topRunSpeed(context, athlete, player, carrying) {
  const state = context.s;
  let speed = tuningBy(tuningMove.run, effectiveRating(context, athlete.id, "speed"));
  if (athlete.sprinting) {
    speed *= tuningMove.turbo;
  }
  if (athlete.slot >= 0 && state.slots[athlete.slot].live === 1) {
    speed *= tuningMove.ledTop;
  }
  if (carrying) {
    speed *= Math.min(1, tuningBy(tuningMove.withBall, effectiveRating(context, athlete.id, "handle")));
    if (athlete.stance) {
      speed *= tuningMove.shield;
    } else {
      if (player.fx.openLane !== 1 && openLane(context, athlete, player, player.fx.openLaneW)) {
        speed *= player.fx.openLane;
      }
    }
  } else {
    if (athlete.stance) {
      speed *= Math.min(tuningMove.stanceMax, tuningBy(tuningMove.stance, effectiveRating(context, athlete.id, "lock")));
    }
  }
  if (state.lightsTeam === player.team) {
    speed *= tuningMove.lights;
  } else {
    if (isFrozen(context, player.team)) {
      speed *= tuningPower.cold.speed;
    }
  }
  if (state.rush > 0 && state.poss === player.team) {
    speed *= context.cfg.mods.breakSpeed;
  }
  if (athlete.stun > 0) {
    speed *= tuningMove.stunned;
  }
  return speed * lerp(1, tuningBody.lean, context.lean[athlete.id]);
}
// Require Turbo and movement above 0.5 to start or 0.25 to continue, check the reserve before draining it unless Lights Out grants free sprinting, and wait until a tick starts with no rest remaining to refill.
function updateTurbo(context, athlete, player, command, allowed) {
  const lights = context.s.lightsTeam === player.team;
  const turboHeld = allowed && (command.buttons & inputButtons.TURBO) !== 0 && athlete.stun <= 0 && !isFrozen(context, player.team) && lengthXZ(command.mx, command.mz) > tuningInput.sprint * (athlete.sprinting ? .5 : 1);
  athlete.sprinting = turboHeld && (lights || athlete.turbo > (athlete.sprinting ? 0 : context.down[athlete.id] & inputButtons.TURBO ? tuningTurbo.start : tuningTurbo.again));
  const modifiers = context.cfg.mods;
  if (athlete.sprinting) {
    if (!lights) {
      athlete.turbo = Math.max(0, athlete.turbo - tuningTurbo.drain * modifiers.turboDrain * player.fx.turboDrain * context.dt);
    }
    athlete.rest = tuningTurbo.rest;
  } else {
    if (athlete.rest > 0) {
      athlete.rest = Math.max(0, athlete.rest - context.dt);
    } else {
      athlete.turbo = Math.min(1, athlete.turbo + tuningTurbo.refill * modifiers.turboRegen * context.dt);
    }
  }
}
function decelerateUncontrolled(context, athlete, z) {
  const value = tuningBy(tuningMove.accel, effectiveRating(context, athlete.id, "speed")) * tuningMove.cut * tuningMove.unled;
  const value2 = horizontalSpeed(athlete);
  if (value2 >= tuningMove.rolls[1]) {
    return value;
  }
  const value3 = closestTeammate(context, z.opp, athlete.x, athlete.z, -1, isStanding);
  return lerp(value3 >= 0 && playerDistance(athlete, context.s.athletes[value3]) < tuningMove.duelAt ? tuningMove.duel : tuningMove.first, value, smoothstep(tuningMove.rolls[0], tuningMove.rolls[1], value2));
}
const massRatio = player => saturate((player.mass - tuningMove.mass[0]) / (tuningMove.mass[1] - tuningMove.mass[0]));
// Resolve a target velocity from analog input and action grip, choose braking, coasting or cut acceleration, then apply easing, control limits, court traction and grip to cap the vector change per tick before checking for a shoe squeak.
function runWithInput(context, athlete, player, command, carrying) {
  const dt = context.dt;
  const strength = lengthXZ(command.mx, command.mz);
  const idle = strength < tuningInput.still;
  const targetSpeed2 = idle ? 0 : topRunSpeed(context, athlete, player, ownsBall(context, athlete)) * Math.min(1, strength) * lerp(tuningGrip.least, 1, carrying);
  const targetVx = idle ? 0 : command.mx / strength * targetSpeed2;
  const targetVz = idle ? 0 : command.mz / strength * targetSpeed2;
  const initialSpeed = horizontalSpeed(athlete);
  const velocityErrorMagnitude = lengthXZ(targetVx - athlete.vx, targetVz - athlete.vz);
  const velocityDotTarget = targetVx * athlete.vx + targetVz * athlete.vz;
  const coastWeight = targetSpeed2 < initialSpeed && velocityDotTarget > 0 ? smoothstep(.7, 1, strength) * smoothstep(.7, .95, velocityDotTarget / (initialSpeed * targetSpeed2)) : 0;
  const isAssisted = context.soft[athlete.id] > 0;
  const isSlowingWithoutReversing = targetSpeed2 < initialSpeed && velocityDotTarget >= 0;
  const brakeRate2 = isAssisted ? tuningBy(tuningMove.stops, massRatio(player)) : tuningMove.brake;
  let acceleration = isSlowingWithoutReversing ? lerp(brakeRate2, tuningMove.coast, coastWeight) : tuningBy(tuningMove.accel, effectiveRating(context, athlete.id, "speed")) * (athlete.sprinting ? tuningMove.burst : 1) * lerp(1, tuningMove.cut, smoothstep(tuningMove.cutAt[0], tuningMove.cutAt[1], velocityErrorMagnitude / Math.max(targetSpeed2, initialSpeed, 1)));
  acceleration = Math.min(acceleration, velocityErrorMagnitude * (idle ? tuningMove.easeStop : tuningMove.ease));
  acceleration = isAssisted ? Math.min(acceleration * tuningMove.unled, context.soft[athlete.id] * (isSlowingWithoutReversing ? brakeRate2 / tuningMove.brake : 1)) : acceleration * tuningMove.led;
  accelerateToward(athlete, targetVx, targetVz, acceleration * context.cfg.mods.traction * carrying, dt);
  const finalSpeed = horizontalSpeed(athlete);
  if (initialSpeed > tuningMove.squeakSpeed && finalSpeed <= tuningMove.squeakSpeed && athlete.y <= 0 && (idle || velocityDotTarget < initialSpeed * targetSpeed2 * Math.cos(tuningMove.squeakTurn))) {
    emitAction(context, "squeak", athlete, -1, saturate(.35 + initialSpeed / 14), 0, `:${context.s.tick >> 4}`);
  }
}
// Choose a heading from phase, possession, motion and optional input lead (away from a nearby defender when shielding, toward the ball in defensive stance), then ease the shortest turn and wrap yaw into (−π, π].
function orientRunner(context, athlete, player, turnRateScale = 1, leadWithInput = false) {
  const state = context.s;
  const ball = state.ball;
  let facingSpeed = horizontalSpeed(athlete);
  let headingX = athlete.vx;
  let headingZ = athlete.vz;
  let inputSpeed = 0;
  if (leadWithInput) {
    const command = context.inp[athlete.id];
    const value = lengthXZ(command.mx, command.mz);
    inputSpeed = value < tuningInput.still ? 0 : topRunSpeed(context, athlete, player, ownsBall(context, athlete)) * Math.min(1, value);
    if (inputSpeed > 0) {
      headingX += command.mx / value * inputSpeed * tuningMove.lead;
      headingZ += command.mz / value * inputSpeed * tuningMove.lead;
    }
    facingSpeed = lerp(facingSpeed, inputSpeed, tuningMove.intent);
  }
  let targetYaw = athlete.yaw;
  if (state.phase === matchPhases.GameOver) {
    if (facingSpeed > .9) {
      targetYaw = yawFromDirection(headingX, headingZ);
    } else {
      if (state.phaseT > 1) {
        targetYaw = player.team === state.winner ? clamp((state.athletes[winningAthlete(state)].x - athlete.x) * .3, -.45, .45) : athlete.x < 0 ? -2.2 : 2.2;
      }
    }
  } else if (ownsBall(context, athlete)) {
    const value2 = yawFromDirection(attackHoopX(player) - athlete.x, -athlete.z);
    if (state.phase === matchPhases.Inbound) {
      const point = ball.to >= 0 ? state.athletes[ball.to] : null;
      targetYaw = point ? yawFromDirection(point.x - athlete.x, point.z - athlete.z) : value2;
    } else if (athlete.stance) {
      const value3 = closestTeammate(context, player.opp, athlete.x, athlete.z, -1, isStanding);
      targetYaw = value3 >= 0 && playerDistance(athlete, state.athletes[value3]) < 3 ? yawFromDirection(athlete.x - state.athletes[value3].x, athlete.z - state.athletes[value3].z) : value2;
    } else if (facingSpeed < 1) {
      targetYaw = value2;
    } else {
      const value4 = yawFromDirection(headingX, headingZ);
      const value5 = angleDelta(value4, value2);
      targetYaw = Math.abs(value5) < 2.3 && !athlete.sprinting ? value4 + value5 * tuningMove.openChest * smoothstep(tuningMove.openAt[1], tuningMove.openAt[0], facingSpeed) : value4;
    }
  } else {
    const value6 = yawFromDirection(ball.x - athlete.x, ball.z - athlete.z);
    const value7 = lengthXZ(ball.x - athlete.x, ball.z - athlete.z);
    if (athlete.stance) {
      targetYaw = value6;
    } else if (facingSpeed > 1.2) {
      const value8 = yawFromDirection(headingX, headingZ);
      const value9 = angleDelta(value8, value6);
      const [value10, value11] = state.poss === player.team ? tuningMove.stroll : tuningMove.shuffle;
      targetYaw = value8 + value9 * smoothstep(value11, value10, facingSpeed) * (value7 < 9 ? 1 : .4);
    } else if (value7 > .3) {
      const value12 = angleDelta(athlete.yaw, value6);
      targetYaw = value6 - (value12 > tuningMove.glance ? tuningMove.glance : value12 < -tuningMove.glance ? -tuningMove.glance : value12);
    }
  }
  const isShielding = athlete.stance && ownsBall(context, athlete);
  const isMoving = inputSpeed > 0 || facingSpeed > 1;
  const turnRate = isShielding ? tuningMove.turnShield : isMoving ? tuningBy(tuningMove.turn, effectiveRating(context, athlete.id, "speed")) * (context.soft[athlete.id] > 0 ? tuningMove.unled : 1) : tuningMove.look;
  turnToward(athlete, targetYaw, turnRate * turnRateScale, context.dt, isShielding ? tuningMove.easeAct : isMoving ? tuningMove.easeTurn : tuningMove.easeLook);
}
function avoidBackboard(context, athlete) {
  if (athlete.y > 0 && athlete.y + context.men[athlete.id].dims.H > courtDimensions.boardY0 && Math.abs(athlete.z) < courtDimensions.boardHalfW + tuningBody.glass) {
    const value = athlete.x < 0 ? -1 : 1;
    const value2 = athlete.x * value - courtDimensions.boardX;
    const value3 = athlete.vx * value;
    const maxValue = Math.max(-tuningBody.glassPush, (Math.abs(value2) - tuningBody.glass) * tuningBody.glassBrake);
    if (value2 < 0 ? value3 > maxValue : value3 < -maxValue) {
      athlete.vx = (value2 < 0 ? maxValue : -maxValue) * value;
    }
  }
  athlete.x += athlete.vx * context.dt;
  athlete.z += athlete.vz * context.dt;
}
const isPlanted = athlete => isStanding(athlete) && (athlete.stance || horizontalSpeed(athlete) < tuningBody.setSpeed);
function evadingTrick(athlete) {
  if (athlete.act !== athleteActions.Trick) {
    return false;
  }
  const [evade, evade2] = tricks[athlete.actVar].evade;
  return athlete.actT >= evade && athlete.actT <= evade2;
}
function collisionHeight(athlete) {
  if (athlete.act === athleteActions.Ankles) {
    return tuningBody.sits * smoothstep(.1, .7, athlete.actT) * smoothstep(brokenAnkles.getUpAt + .65, brokenAnkles.getUpAt, athlete.actT);
  }
  return tuningBy(tuningBody.ahead, Math.min(1, horizontalSpeed(athlete) / tuningBody.aheadAt)) * (1 - saturate(athlete.y * 3));
}
function computeLeans(context) {
  const athletes = context.s.athletes;
  for (let index = 0; index < athleteCount; index++) {
    context.lean[index] = 0;
    const point = athletes[index];
    if (point.y > 0 || point.act !== athleteActions.None && point.act !== athleteActions.Catch && point.act !== athleteActions.Pass) {
      continue;
    }
    const command = context.inp[index];
    const value = lengthXZ(command.mx, command.mz);
    if (value < tuningInput.still) {
      continue;
    }
    const player = context.men[index];
    const value2 = collisionHeight(point);
    const value3 = point.x + Math.sin(point.yaw) * value2;
    const value4 = point.z + Math.cos(point.yaw) * value2;
    for (let index2 = player.opp; index2 < player.opp + teamSize; index2++) {
      const athlete = athletes[index2];
      if (!isPlanted(athlete)) {
        continue;
      }
      const value5 = collisionHeight(athlete);
      const value6 = athlete.x + Math.sin(athlete.yaw) * value5 - value3;
      const value7 = athlete.z + Math.cos(athlete.yaw) * value5 - value4;
      const value8 = lengthXZ(value6, value7) || 1;
      const value9 = value8 - player.radius - context.men[index2].radius - (athlete.stance ? tuningBody.stanceWide : 0);
      if (value9 > tuningBody.leanGap) {
        continue;
      }
      const ratio = (value6 * command.mx + value7 * command.mz) / (value8 * value);
      const value10 = saturate(tuningBody.leanEven + (duelStrength(context, index2) - duelStrength(context, index)) * tuningBody.leanPower);
      context.lean[index] = Math.max(context.lean[index], smoothstep(.1, .8, ratio) * smoothstep(tuningBody.leanGap, .02, value9) * value10);
    }
  }
}
function inbounderId(context) {
  const ball = context.s.ball;
  if (context.s.phase !== matchPhases.Inbound) {
    return -1;
  }
  if (ball.mode === ballModes.Held) {
    return ball.owner;
  }
  if (ball.mode === ballModes.Dead) {
    return ball.to;
  }
  return -1;
}
// Visit pairs in ascending ID order, add stance width against opponents, split separation and braking by mobility, then report carrier contact across teams only after braking, using the original closing speed.
function resolveAthleteCollisions(context, onContact) {
  const athletes = context.s.athletes;
  const dt = context.dt;
  const inbounder = inbounderId(context);
  for (let index = 0; index < athleteCount - 1; index++) {
    for (let index2 = index + 1; index2 < athleteCount; index2++) {
      const athlete = athletes[index];
      const athlete2 = athletes[index2];
      if (Math.abs(athlete.x - athlete2.x) > 3 || Math.abs(athlete.z - athlete2.z) > 3 || Math.abs(athlete.y - athlete2.y) > tuningBody.over) {
        continue;
      }
      const value = collisionHeight(athlete);
      const value2 = collisionHeight(athlete2);
      const value3 = athlete.x + Math.sin(athlete.yaw) * value - athlete2.x - Math.sin(athlete2.yaw) * value2;
      const value4 = athlete.z + Math.cos(athlete.yaw) * value - athlete2.z - Math.cos(athlete2.yaw) * value2;
      const player = context.men[index];
      const player2 = context.men[index2];
      const matches = teamOf(index) !== teamOf(index2);
      const value5 = player.radius + player2.radius + (matches ? (athlete.stance ? tuningBody.stanceWide : 0) + (athlete2.stance ? tuningBody.stanceWide : 0) : 0);
      const value6 = lengthXZ(value3, value4);
      const value7 = athlete.vx - athlete2.vx;
      const value8 = athlete.vz - athlete2.vz;
      const value9 = lengthXZ(value7, value8);
      const value10 = value9 > 1e-6 ? Math.abs(value3 * value8 - value4 * value7) / value9 : value5;
      const value11 = value10 < value5 ? Math.sqrt(1 - value10 / value5 * (value10 / value5)) : 0;
      if (value6 >= value5 && value11 === 0) {
        continue;
      }
      const value12 = value6 > 1e-4 ? value3 / value6 : 1;
      const value13 = value6 > 1e-4 ? value4 / value6 : 0;
      const value14 = ownsBall(context, athlete) || ownsBall(context, athlete2);
      let result = matches ? 1 : tuningBody.mates;
      if (evadingTrick(athlete) || evadingTrick(athlete2)) {
        result *= tuningBody.slippery;
      }
      if (!canBrace(athlete) || !canBrace(athlete2)) {
        result *= value14 ? tuningBody.passed : tuningBody.fallen;
      }
      let result2 = collisionResistance(context, athlete, player);
      let result3 = collisionResistance(context, athlete2, player2);
      if ((matches ? index === inbounder : ownsBall(context, athlete)) && result3 > 0) {
        result2 = 0;
      }
      if ((matches ? index2 === inbounder : ownsBall(context, athlete2)) && result2 > 0) {
        result3 = 0;
      }
      if (result2 + result3 < 1e-6) {
        if (isFinishing(athlete) || isFinishing(athlete2)) {
          continue;
        }
        result2 = result3 = 1;
      }
      const ratio = result2 / (result2 + result3);
      if (value6 < value5) {
        const value15 = Math.min(tuningBody.pushMax, (value5 - value6) * tuningBody.solve) * result * dt;
        athlete.x += value12 * value15 * ratio;
        athlete.z += value13 * value15 * ratio;
        athlete2.x -= value12 * value15 * (1 - ratio);
        athlete2.z -= value13 * value15 * (1 - ratio);
      }
      const value16 = -(value7 * value12 + value8 * value13);
      if (value16 <= 0) {
        continue;
      }
      const ratio2 = tuningBody.stops / Math.max(ratio, 1 - ratio);
      const value17 = value6 < value5 ? value6 - value5 : value6 * value16 / value9 - value5 * value11;
      const value18 = Math.min((value6 < value5 ? value16 : value9 * value11) - Math.sqrt(2 * ratio2 * Math.max(0, value17 + tuningBody.gives)), ratio2 * dt) * result;
      if (!(value18 <= 0)) {
        athlete.vx += value12 * value18 * ratio;
        athlete.vz += value13 * value18 * ratio;
        athlete2.vx -= value12 * value18 * (1 - ratio);
        athlete2.vz -= value13 * value18 * (1 - ratio);
        if (matches && value14) {
          if (ownsBall(context, athlete)) {
            onContact(context, athlete, athlete2, value16);
          } else {
            onContact(context, athlete2, athlete, value16);
          }
        }
      }
    }
  }
}
const canBrace = athlete => athlete.act !== athleteActions.Ankles && athlete.act !== athleteActions.Knocked && athlete.act !== athleteActions.Dive;
// Give finishers zero mobility and scale other athletes' inverse mass by push and duel perks, with a 0.3 factor for dives, Ankles, Knocked or a grounded noncarrier who is braced or moving below 1.4 units per second.
function collisionResistance(context, athlete, profile) {
  if (isFinishing(athlete)) {
    return 0;
  }
  const mobilityFactor = isPlanted(athlete) && !ownsBall(context, athlete) || !canBrace(athlete) ? tuningBody.set : 1;
  return profile.fx.pushed * mobilityFactor / (profile.mass * (1 + tuningBody.power * profile.fx.duelPower / 99));
}
const limitWallSpeed = (speed, distance) => Math.min(speed, tuningMove.wallSpeed + Math.max(0, distance) * tuningMove.wallEase);
// Cap speed toward each fence at 0.5 plus eight times the nonnegative clearance, then clamp position to the bounds inset by the athlete’s radius plus 0.06 and zero only outward velocity on a crossed axis.
function constrainToCourt(athlete, player) {
  const limitX = courtDimensions.boundX - player.radius - tuningMove.wallGap;
  const limitZ = courtDimensions.boundZ - player.radius - tuningMove.wallGap;
  athlete.vx = athlete.vx > 0 ? limitWallSpeed(athlete.vx, limitX - athlete.x) : -limitWallSpeed(-athlete.vx, limitX + athlete.x);
  athlete.vz = athlete.vz > 0 ? limitWallSpeed(athlete.vz, limitZ - athlete.z) : -limitWallSpeed(-athlete.vz, limitZ + athlete.z);
  if (athlete.x > limitX) {
    athlete.x = limitX;
    if (athlete.vx > 0) {
      athlete.vx = 0;
    }
  } else {
    if (athlete.x < -limitX) {
      athlete.x = -limitX;
      if (athlete.vx < 0) {
        athlete.vx = 0;
      }
    }
  }
  if (athlete.z > limitZ) {
    athlete.z = limitZ;
    if (athlete.vz > 0) {
      athlete.vz = 0;
    }
  } else {
    if (athlete.z < -limitZ) {
      athlete.z = -limitZ;
      if (athlete.vz < 0) {
        athlete.vz = 0;
      }
    }
  }
}

export { accelerateToward, addVelocityPulse, advanceDunk, advanceLayup, approachAngle, avoidBackboard, computeLeans, constrainBoardCrossing, constrainToCourt, decelerateUncontrolled, dunkApexTime, hangingScorer, hangsOnRim, integrateJump, landAthlete, layupLeap, massRatio, movingWithInput, orientRunner, removeVelocityPulse, resolveAthleteCollisions, runWithInput, steerFacing, targetDunk, targetLayup, topRunSpeed, updateTurbo }
