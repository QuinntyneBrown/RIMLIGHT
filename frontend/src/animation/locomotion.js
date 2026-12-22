// Athlete animation — locomotion. See issues 071.

import { dampingFactor, decaySpring, futureSeconds, hipY, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, pelvisYaw, signedAngle, spinePitch, toRadians, unitsPerMeter } from '../motion/decoder.js'
import { athleteActions, ballModes, courtDimensions, matchPhases } from '../catalog/rules.js'
import { beatTolerance, boxOutSpring, brakeRate, callSpring, contestSpring, disappointmentSpring, gaitSpring, hipYawResponse, hypeSpring, pelvisSpring, receiveSpring, stanceSpring } from './parameters.js'
import { layups } from '../catalog/moves.js'

function requestStride(animator, athlete, dt) {
  const request = animator.ask;
  const motion = animator.m;
  const drive = motion.drive;
  const dims = animator.solver.d;
  const yaw = athlete.yaw + animator.pelvis + animator.behind[0];
  const sinYaw = Math.sin(yaw);
  const cosYaw = Math.cos(yaw);
  const {
    vx,
    vz
  } = animator;
  const speed = Math.hypot(vx, vz);
  const hipHeight = dims.hipsY;
  request.going = animator.gaiting;
  request.fresh = animator.fresh;
  request.pose = animator.shown;
  request.guard = Math.max(motion.stance, .8 * motion.wide);
  request.ball = motion.ball ? athlete.hand : 0;
  request.time = motion.time;
  request.blaze = approachWeight(animator, request.blaze, motion.sprint * motionSmoothstep(5, 6.6, speed) * motionLerp(.45, 1, motionSmoothstep(.35, .9, motion.fire)), 5, dt);
  const braking = speed > .05 && drive.along < -9 && Math.abs(drive.across) < 9;
  const launching = drive.along > 7 && speed < 3.6;
  const speedCap = Math.max(speed, motion.stance > .5 ? 3.6 : animator.m.sprint > .5 ? 7 : 5.3);
  for (let index16 = 0; index16 < 4; index16++) {
    const value4 = index16 ? futureSeconds[index16 - 1] : 0;
    const ratio = (1 - Math.exp(-5.5 * value4)) / 5.5;
    let vx2 = vx;
    let vz2 = vz;
    if (braking) {
      const maxValue = Math.max(0, 1 + Math.min(drive.along, -15) * value4 / speed);
      vx2 *= maxValue;
      vz2 *= maxValue;
    } else if (launching) {
      const ratio2 = Math.min(speedCap, speed + drive.along * value4) / speed;
      vx2 *= ratio2;
      vz2 *= ratio2;
    } else {
      vx2 += drive.ax * ratio;
      vz2 += drive.az * ratio;
      const distance = Math.hypot(vx2, vz2);
      if (distance > speedCap) {
        vx2 *= speedCap / distance;
        vz2 *= speedCap / distance;
      }
    }
    request.way[index16 * 2] = (vx2 * sinYaw + vz2 * cosYaw) / hipHeight;
    request.way[index16 * 2 + 1] = (vx2 * cosYaw - vz2 * sinYaw) / hipHeight;
    if (index16) {
      request.turn[index16 - 1] = motionClamp(animator.wish.spin * (1 - Math.exp(-8 * value4)) / 8, -1.6, 1.6);
    }
  }
  for (let index17 = 0; index17 < 2; index17++) {
    const point = animator.feet.f[index17];
    const value5 = point.x + Math.sin(point.yaw) * dims.toeFwd - athlete.x;
    const value6 = point.z + Math.cos(point.yaw) * dims.toeFwd - athlete.z;
    const value7 = point.down ? 0 : 1 / hipHeight;
    const value8 = index17 * 2;
    const shoe = request.shoe;
    shoe[value8] = (value5 * cosYaw - value6 * sinYaw) / hipHeight;
    shoe[value8 + 1] = (value5 * sinYaw + value6 * cosYaw) / hipHeight;
    shoe[4 + index17] = Math.max(0, point.lift - point.more) / hipHeight;
    const value9 = Math.min(1, Math.max(7, 2.3 * speed) / Math.max(.001, Math.hypot(point.wx, point.wz))) * value7;
    shoe[6 + value8] = (point.wx * cosYaw - point.wz * sinYaw) * value9;
    shoe[7 + value8] = (point.wx * sinYaw + point.wz * cosYaw) * value9;
    shoe[10 + index17] = (point.wy - point.moreV) * value7;
    request.down[index17] = point.down;
    request.tip[index17] = point.pitch - point.moreTip;
  }
  request.hip = (animator.shown[hipY] + motion.sunk) / unitsPerMeter;
  request.rise = animator.shownV[hipY] / unitsPerMeter;
  request.bow = (animator.shown[pelvisPitch] + animator.shown[spinePitch] - motion.into) * toRadians;
  request.yaw = animator.shown[pelvisYaw] * toRadians - animator.pelvis;
}
function estimateVelocity(animator, athlete, fresh, dt) {
  let vx = athlete.vx;
  let vz = athlete.vz;
  if (athlete.act !== athleteActions.None && !fresh && dt > 1e-4) {
    const value4 = dampingFactor(38, dt);
    vx = animator.vx + ((athlete.x - animator.last.x) / dt - animator.vx) * value4;
    vz = animator.vz + ((athlete.z - animator.last.z) / dt - animator.vz) * value4;
  }
  const rawVX = vx;
  const rawVZ = vz;
  if (fresh) {
    animator.vx = vx;
    animator.vz = vz;
  } else {
    if (dt > 1e-4) {
      vx = (vx + animator.rawX) / 2;
      vz = (vz + animator.rawZ) / 2;
    }
  }
  if (fresh || dt > 1e-4) {
    animator.rawX = rawVX;
    animator.rawZ = rawVZ;
  }
  if (dt > 1e-4) {
    const value5 = dampingFactor(17, dt);
    const value6 = 42;
    animator.ax += (motionClamp((vx - animator.vx) / dt, -value6, value6) - animator.ax) * value5;
    animator.az += (motionClamp((vz - animator.vz) / dt, -value6, value6) - animator.az) * value5;
  }
  animator.vx = vx;
  animator.vz = vz;
}
function approachWeight(animator, current, target, rate, dt) {
  if (animator.fresh) {
    return target;
  }
  return current + (target - current) * dampingFactor(rate, dt);
}
function springWeight(animator, channel, current, target, response, dt) {
  if (animator.fresh) {
    return target;
  }
  animator.ahead[channel] = current - target;
  decaySpring(animator.ahead, animator.aheadV, channel, response, dt);
  return target + animator.ahead[channel];
}
function updateLocomotion(animator, athlete, context, dt, hasBall, mirror) {
  const motion = animator.m;
  const sinYaw = Math.sin(athlete.yaw);
  const cosYaw = Math.cos(athlete.yaw);
  const side = mirror ? -1 : 1;
  const {
    vx,
    vz
  } = animator;
  motion.time = context.time;
  motion.flip = mirror;
  motion.wide = 0;
  const forward = vx * sinYaw + vz * cosYaw;
  const lateral = vx * cosYaw - vz * sinYaw;
  const speed = Math.hypot(forward, lateral);
  motion.speed = speed;
  motion.turn = approachWeight(animator, motion.turn, animator.turned * side, 18, dt);
  motion.pace = approachWeight(animator, motion.pace, speed, speed > motion.pace ? 26 : 13, dt);
  motion.fwd = approachWeight(animator, motion.fwd, forward, 16, dt);
  motion.lat = approachWeight(animator, motion.lat, lateral * side, 16, dt);
  motion.back = approachWeight(animator, motion.back, motionSmoothstep(-.3, -1.6, forward), 11, dt);
  const grounded = athlete.y < .03;
  animator.gaiting = grounded && (animator.gaiting ? speed > .42 : speed > .6);
  motion.gait = motionUnit(springWeight(animator, gaitSpring, motion.gait, animator.gaiting || !grounded && motion.gait > .5 ? motionSmoothstep(.3, 1.4, speed) : 0, 30, dt));
  motion.sprint = approachWeight(animator, motion.sprint, athlete.sprinting && speed > 3 ? 1 : 0, 8, dt);
  motion.stance = motionUnit(springWeight(animator, stanceSpring, motion.stance, athlete.stance ? 1 : 0, 25, dt));
  const drive = motion.drive;
  if (animator.fresh) {
    drive.reset(vx, vz);
  }
  drive.front = animator.feet.first ? -1 : 1;
  drive.caught = animator.feet.caught;
  drive.step(animator.fresh ? 0 : dt, motion, vx, vz, animator.style, grounded && athlete.act === athleteActions.None);
  animator.halt.step(animator.fresh ? 0 : dt, drive, vx, vz, athlete.yaw, animator.style.heavy, grounded && athlete.act === athleteActions.None);
  const cruising = grounded && athlete.act === athleteActions.None && !athlete.stance && speed > 6 && drive.along > -7 && Math.abs(drive.across) < 15;
  animator.flat = animator.fresh ? 0 : cruising ? Math.min(1, animator.flat + dt) : Math.max(0, animator.flat - 6 * dt);
  motion.tall = approachWeight(animator, motion.tall, motionSmoothstep(.1, .4, animator.flat) * motionSmoothstep(6, 7.6, speed), cruising ? 7 : 11, dt);
  const heading = Math.atan2(lateral, forward);
  const absHeading = Math.abs(heading);
  if (animator.backing ? absHeading < 1.55 : absHeading > 1.95) {
    animator.backing = !animator.backing;
  }
  let pelvisTarget = 0;
  if (speed > .5) {
    pelvisTarget = animator.backing ? motionClamp(signedAngle(heading - Math.sign(heading) * Math.PI) * .6, -.75, .75) : motionClamp(heading * .72, -1.05, 1.05);
    pelvisTarget *= motionSmoothstep(.7, 2.2, speed) * (1 - motion.stance * .8);
  }
  const oldPelvis = animator.pelvis;
  animator.pelvis = springWeight(animator, pelvisSpring, oldPelvis, pelvisTarget, hipYawResponse, dt);
  const pelvisDelta = animator.pelvis - oldPelvis;
  const turnLimit = brakeRate * dt;
  const limitedTurn = motionClamp(pelvisDelta, -turnLimit - animator.hipsTurned, turnLimit - animator.hipsTurned);
  if (limitedTurn !== pelvisDelta && !animator.fresh && dt > 1e-4) {
    animator.pelvis = oldPelvis + limitedTurn;
    animator.aheadV[pelvisSpring] = limitedTurn / dt;
  }
  motion.pelvis = animator.pelvis * side;
  const forwardAccel = animator.ax * sinYaw + animator.az * cosYaw;
  const lateralAccel = animator.ax * cosYaw - animator.az * sinYaw;
  const leanForward = motionClamp(forwardAccel * 1.05, -19, 21) * (forwardAccel < 0 ? 1 - animator.jostle.into : 1);
  const leanSide = 31 * Math.tanh(lateralAccel / 17);
  let remaining = dt;
  for (; remaining > 1e-5;) {
    const minValue = Math.min(remaining, .011111111111111112);
    remaining -= minValue;
    for (let index16 = 0; index16 < 2; index16++) {
      animator.leanV[index16] += (((index16 ? leanSide : leanForward) - animator.lean[index16]) * 380 - animator.leanV[index16] * 23) * minValue;
      animator.lean[index16] += animator.leanV[index16] * minValue;
    }
  }
  motion.leanF = animator.lean[0];
  motion.leanL = animator.lean[1] * side;
  const deceleration = speed > .3 ? -(animator.ax * vx + animator.az * vz) / Math.max(speed, 1) : 0;
  const brakeTarget = grounded ? motionSmoothstep(8, 18, deceleration) : 0;
  motion.brake = animator.fresh ? 0 : motion.brake + (brakeTarget - motion.brake) * dampingFactor(brakeTarget > motion.brake ? 22 : 6.5, dt);
  animator.still = Math.abs(athlete.dribble - animator.last.dribble) > 1e-6 ? 0 : animator.still + dt;
  motion.ball = hasBall;
  motion.dribble = athlete.dribble;
  motion.prop = animator.show.active && !animator.show.playing;
  const live = context.phase === matchPhases.Live;
  motion.hold = approachWeight(animator, motion.hold, hasBall && (athlete.dribble === 0 || animator.still > .12) ? 1 : 0, 16, dt);
  motion.busy = approachWeight(animator, motion.busy, athlete.act === athleteActions.Trick ? 1 : 0, athlete.act === athleteActions.Trick ? 30 : 5, dt);
  const oppDX = context.opp.x - athlete.x;
  const oppDZ = context.opp.z - athlete.z;
  const oppDist = context.opp.dist;
  const oppSide = oppDist < 50 ? (oppDX * cosYaw - oppDZ * sinYaw) / Math.max(.4, Math.hypot(oppDX, oppDZ)) : 0;
  motion.oppSide = approachWeight(animator, motion.oppSide, oppSide * side, 10, dt);
  motion.oppNear = approachWeight(animator, motion.oppNear, live ? motionSmoothstep(2.6, 1.1, oppDist) : 0, 9, dt);
  const easeTarget = hasBall && !motion.prop && athlete.act === athleteActions.None ? 1 - Math.max(live ? motionSmoothstep(3.6, 2.1, oppDist) : 0, motion.sprint, motion.stance, drive.launch) : 0;
  motion.ease = approachWeight(animator, motion.ease, easeTarget, easeTarget > motion.ease ? 3.2 : 9, dt);
  motion.oppBack = approachWeight(animator, motion.oppBack, oppDist < 3.2 && oppDX * sinYaw + oppDZ * cosYaw < -.35 * oppDist ? 1 : 0, 10, dt);
  const ball = context.ball;
  const ballDist = Math.hypot(ball.x - athlete.x, ball.z - athlete.z);
  motion.alert = approachWeight(animator, motion.alert, live || context.phase === matchPhases.TipOff ? motionLerp(.6, 1, motionSmoothstep(11, 6, ballDist)) : context.phase === matchPhases.Inbound ? .45 : 0, 5, dt);
  motion.defend = approachWeight(animator, motion.defend, live && !context.teamHasBall ? 1 : 0, 6, dt);
  motion.contest = motionUnit(springWeight(animator, contestSpring, motion.contest, context.contest, context.contest > motion.contest ? 24 : 13, dt));
  const passTarget = ball.mode === ballModes.Pass && ball.to === athlete.id;
  const looseReach = ball.mode === ballModes.Loose && live && ball.y > .7 ? motionSmoothstep(2.1, 1.3, ballDist) * motionSmoothstep(4, 3.3, ball.y) : 0;
  motion.receive = motionUnit(springWeight(animator, receiveSpring, motion.receive, passTarget ? motionSmoothstep(9, 5, ballDist) : looseReach, passTarget || looseReach ? 19 : 15, dt));
  const canCall = live && context.teamHasBall && !hasBall && oppDist > 2 && ball.mode === ballModes.Held;
  const callWave = Math.sin(context.time * .83 + animator.style.seed * 31) + .5 * Math.sin(context.time * .47 + animator.style.seed * 17);
  motion.call = motionUnit(springWeight(animator, callSpring, motion.call, canCall && callWave > .45 ? 1 : 0, 16, dt));
  const canRebound = ball.mode === ballModes.Shot || ball.mode === ballModes.Loose;
  const hoopManhattanDist = Math.abs(Math.abs(athlete.x) - courtDimensions.hoopX) + Math.abs(athlete.z);
  motion.box = motionUnit(springWeight(animator, boxOutSpring, motion.box, live && canRebound && oppDist < 1.35 && hoopManhattanDist < 5.5 && speed < 2.6 ? 1 : 0, 18, dt));
  motion.tired = approachWeight(animator, motion.tired, motionSmoothstep(.28, .04, athlete.turbo), 2.5, dt);
  motion.fire = approachWeight(animator, motion.fire, motionUnit(Math.max(context.lights > 0 ? 1 : 0, athlete.heat / 12, athlete.chain / 7)), 4, dt);
  const ballDX = ball.x - athlete.x;
  const ballDZ = ball.z - athlete.z;
  const hoopDX = context.hoopX - athlete.x;
  const hoopDZ = -athlete.z;
  const mate = context.mate;
  motion.ballX = (ballDX * cosYaw - ballDZ * sinYaw) * side;
  motion.ballY = ball.y - athlete.y;
  motion.ballZ = ballDX * sinYaw + ballDZ * cosYaw;
  motion.ballDist = ballDist;
  motion.hoopX = (hoopDX * cosYaw - hoopDZ * sinYaw) * side;
  motion.hoopZ = hoopDX * sinYaw + hoopDZ * cosYaw;
  const opponent = context.opp;
  motion.oppDist = oppDist;
  if (oppDist < 50) {
    motion.oppX = (oppDX * cosYaw - oppDZ * sinYaw) * side;
    motion.oppZ = oppDX * sinYaw + oppDZ * cosYaw;
    motion.oppVX = (opponent.vx * cosYaw - opponent.vz * sinYaw) * side;
    motion.oppVZ = opponent.vx * sinYaw + opponent.vz * cosYaw;
  }
  motion.mateDist = mate ? mate.dist : 1 / 0;
  if (mate) {
    const dx = mate.x - athlete.x;
    const dz = mate.z - athlete.z;
    motion.mateX = (dx * cosYaw - dz * sinYaw) * side;
    motion.mateZ = dx * sinYaw + dz * cosYaw;
  }
  const reacting = context.phase === matchPhases.Scored || context.phase === matchPhases.GameOver || context.phase === matchPhases.Inbound;
  motion.hype = motionUnit(springWeight(animator, hypeSpring, motion.hype, reacting && context.mood === "hype" ? 1 : 0, 12, dt));
  motion.down = motionUnit(springWeight(animator, disappointmentSpring, motion.down, reacting && context.mood === "down" ? 1 : 0, 10, dt));
  motion.menace = approachWeight(animator, motion.menace, context.lights > 0 ? 1 : 0, 5, dt);
  motion.dread = approachWeight(animator, motion.dread, context.lights < 0 ? 1 : 0, 5, dt);
  let phaseError = animator.feet.phase - animator.beat;
  phaseError -= Math.round(phaseError);
  const expectedStep = animator.gaiting ? animator.wish.cadence * dt : 0;
  const phaseStep = animator.fresh || animator.feet.began ? phaseError : motionClamp(phaseError, expectedStep - beatTolerance * dt, expectedStep + beatTolerance * dt);
  motion.rate = animator.fresh || !animator.gaiting ? 1.6 : dt > 1e-4 && !animator.feet.began ? motion.rate + (phaseStep / dt - motion.rate) * dampingFactor(30, dt) : motion.rate;
  animator.beat += phaseStep;
  animator.beat -= Math.floor(animator.beat);
  let phase = animator.beat + (mirror ? .5 : 0);
  phase -= Math.floor(phase);
  motion.phase = phase;
}
function updateLean(animator, side) {
  const motion = animator.m;
  const tape = animator.tape;
  if (tape.acts) {
    motion.leanF *= .45;
    motion.leanL *= .45;
    return;
  }
  const yaw = animator.pelvis + animator.behind[0];
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const hipHeight = animator.solver.d.hipsY;
  const forward = tape.lacks[0] * hipHeight;
  const lateral = tape.lacks[1] * hipHeight;
  const scale = .85;
  motion.leanF = scale * motionClamp((forward * cosYaw - lateral * sinYaw) * 1.05, -19, 21);
  motion.leanL = scale * side * 31 * Math.tanh((forward * sinYaw + lateral * cosYaw) / 17);
}
function mirrorAction(animator, athlete) {
  switch (athlete.act) {
    case athleteActions.Trick:
    case athleteActions.Dunk:
    case athleteActions.Oop:
      return animator.startHand > 0;
    case athleteActions.Layup:
      if (layups[athlete.actVar].id === "reverse") {
        return !animator.rimRight;
      }
      return animator.startHand > 0;
    case athleteActions.Shot:
    case athleteActions.Pump:
    case athleteActions.Block:
    case athleteActions.Emote:
    case athleteActions.Shove:
      return animator.def.hand === "L";
    case athleteActions.Steal:
      return athlete.actDir > 0;
    case athleteActions.Stumble:
    case athleteActions.Ankles:
      return athlete.actDir < 0;
    default:
      return athlete.hand > 0;
  }
}

export { approachWeight, estimateVelocity, mirrorAction, requestStride, updateLean, updateLocomotion }
