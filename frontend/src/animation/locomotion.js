// Athlete animation — locomotion. See issues 071.

import { dampingFactor, decaySpring, futureSeconds, hipY, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, pelvisYaw, signedAngle, spinePitch, toRadians, unitsPerMeter } from '../motion/decoder.js'
import { athleteActions, ballModes, courtDimensions, matchPhases } from '../catalog/rules.js'
import { beatTolerance, boxOutSpring, brakeRate, callSpring, contestSpring, disappointmentSpring, gaitSpring, hipYawResponse, hypeSpring, pelvisSpring, receiveSpring, stanceSpring } from './parameters.js'
import { layups } from '../catalog/moves.js'

function requestStride(animator, athlete, dt) {
  const ask = animator.ask;
  const value4 = animator.m;
  const command = value4.drive;
  const value5 = animator.solver.d;
  const value6 = athlete.yaw + animator.pelvis + animator.behind[0];
  const sine = Math.sin(value6);
  const cosine = Math.cos(value6);
  const {
    vx,
    vz
  } = animator;
  const distance = Math.hypot(vx, vz);
  const hipsY = value5.hipsY;
  ask.going = animator.gaiting;
  ask.fresh = animator.fresh;
  ask.pose = animator.shown;
  ask.guard = Math.max(value4.stance, .8 * value4.wide);
  ask.ball = value4.ball ? athlete.hand : 0;
  ask.time = value4.time;
  ask.blaze = approachWeight(animator, ask.blaze, value4.sprint * motionSmoothstep(5, 6.6, distance) * motionLerp(.45, 1, motionSmoothstep(.35, .9, value4.fire)), 5, dt);
  const value7 = distance > .05 && command.along < -9 && Math.abs(command.across) < 9;
  const value8 = command.along > 7 && distance < 3.6;
  const maxValue = Math.max(distance, value4.stance > .5 ? 3.6 : animator.m.sprint > .5 ? 7 : 5.3);
  for (let index16 = 0; index16 < 4; index16++) {
    const value9 = index16 ? futureSeconds[index16 - 1] : 0;
    const ratio = (1 - Math.exp(-5.5 * value9)) / 5.5;
    let vx2 = vx;
    let vz2 = vz;
    if (value7) {
      const maxValue2 = Math.max(0, 1 + Math.min(command.along, -15) * value9 / distance);
      vx2 *= maxValue2;
      vz2 *= maxValue2;
    } else if (value8) {
      const ratio2 = Math.min(maxValue, distance + command.along * value9) / distance;
      vx2 *= ratio2;
      vz2 *= ratio2;
    } else {
      vx2 += command.ax * ratio;
      vz2 += command.az * ratio;
      const distance2 = Math.hypot(vx2, vz2);
      if (distance2 > maxValue) {
        vx2 *= maxValue / distance2;
        vz2 *= maxValue / distance2;
      }
    }
    ask.way[index16 * 2] = (vx2 * sine + vz2 * cosine) / hipsY;
    ask.way[index16 * 2 + 1] = (vx2 * cosine - vz2 * sine) / hipsY;
    if (index16) {
      ask.turn[index16 - 1] = motionClamp(animator.wish.spin * (1 - Math.exp(-8 * value9)) / 8, -1.6, 1.6);
    }
  }
  for (let index17 = 0; index17 < 2; index17++) {
    const point = animator.feet.f[index17];
    const value10 = point.x + Math.sin(point.yaw) * value5.toeFwd - athlete.x;
    const value11 = point.z + Math.cos(point.yaw) * value5.toeFwd - athlete.z;
    const value12 = point.down ? 0 : 1 / hipsY;
    const value13 = index17 * 2;
    const shoe = ask.shoe;
    shoe[value13] = (value10 * cosine - value11 * sine) / hipsY;
    shoe[value13 + 1] = (value10 * sine + value11 * cosine) / hipsY;
    shoe[4 + index17] = Math.max(0, point.lift - point.more) / hipsY;
    const value14 = Math.min(1, Math.max(7, 2.3 * distance) / Math.max(.001, Math.hypot(point.wx, point.wz))) * value12;
    shoe[6 + value13] = (point.wx * cosine - point.wz * sine) * value14;
    shoe[7 + value13] = (point.wx * sine + point.wz * cosine) * value14;
    shoe[10 + index17] = (point.wy - point.moreV) * value12;
    ask.down[index17] = point.down;
    ask.tip[index17] = point.pitch - point.moreTip;
  }
  ask.hip = (animator.shown[hipY] + value4.sunk) / unitsPerMeter;
  ask.rise = animator.shownV[hipY] / unitsPerMeter;
  ask.bow = (animator.shown[pelvisPitch] + animator.shown[spinePitch] - value4.into) * toRadians;
  ask.yaw = animator.shown[pelvisYaw] * toRadians - animator.pelvis;
}
function estimateVelocity(animator, athlete, fresh, dt) {
  let vx = athlete.vx;
  let vz = athlete.vz;
  if (athlete.act !== athleteActions.None && !fresh && dt > 1e-4) {
    const value4 = dampingFactor(38, dt);
    vx = animator.vx + ((athlete.x - animator.last.x) / dt - animator.vx) * value4;
    vz = animator.vz + ((athlete.z - animator.last.z) / dt - animator.vz) * value4;
  }
  const rawX = vx;
  const rawZ = vz;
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
    animator.rawX = rawX;
    animator.rawZ = rawZ;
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
  const value4 = animator.m;
  const sine = Math.sin(athlete.yaw);
  const cosine = Math.cos(athlete.yaw);
  const value5 = mirror ? -1 : 1;
  const {
    vx,
    vz
  } = animator;
  value4.time = context.time;
  value4.flip = mirror;
  value4.wide = 0;
  const value6 = vx * sine + vz * cosine;
  const value7 = vx * cosine - vz * sine;
  const distance = Math.hypot(value6, value7);
  value4.speed = distance;
  value4.turn = approachWeight(animator, value4.turn, animator.turned * value5, 18, dt);
  value4.pace = approachWeight(animator, value4.pace, distance, distance > value4.pace ? 26 : 13, dt);
  value4.fwd = approachWeight(animator, value4.fwd, value6, 16, dt);
  value4.lat = approachWeight(animator, value4.lat, value7 * value5, 16, dt);
  value4.back = approachWeight(animator, value4.back, motionSmoothstep(-.3, -1.6, value6), 11, dt);
  const matches = athlete.y < .03;
  animator.gaiting = matches && (animator.gaiting ? distance > .42 : distance > .6);
  value4.gait = motionUnit(springWeight(animator, gaitSpring, value4.gait, animator.gaiting || !matches && value4.gait > .5 ? motionSmoothstep(.3, 1.4, distance) : 0, 30, dt));
  value4.sprint = approachWeight(animator, value4.sprint, athlete.sprinting && distance > 3 ? 1 : 0, 8, dt);
  value4.stance = motionUnit(springWeight(animator, stanceSpring, value4.stance, athlete.stance ? 1 : 0, 25, dt));
  const drive = value4.drive;
  if (animator.fresh) {
    drive.reset(vx, vz);
  }
  drive.front = animator.feet.first ? -1 : 1;
  drive.caught = animator.feet.caught;
  drive.step(animator.fresh ? 0 : dt, value4, vx, vz, animator.style, matches && athlete.act === athleteActions.None);
  animator.halt.step(animator.fresh ? 0 : dt, drive, vx, vz, athlete.yaw, animator.style.heavy, matches && athlete.act === athleteActions.None);
  const value8 = matches && athlete.act === athleteActions.None && !athlete.stance && distance > 6 && drive.along > -7 && Math.abs(drive.across) < 15;
  animator.flat = animator.fresh ? 0 : value8 ? Math.min(1, animator.flat + dt) : Math.max(0, animator.flat - 6 * dt);
  value4.tall = approachWeight(animator, value4.tall, motionSmoothstep(.1, .4, animator.flat) * motionSmoothstep(6, 7.6, distance), value8 ? 7 : 11, dt);
  const angle = Math.atan2(value7, value6);
  const value9 = Math.abs(angle);
  if (animator.backing ? value9 < 1.55 : value9 > 1.95) {
    animator.backing = !animator.backing;
  }
  let result2 = 0;
  if (distance > .5) {
    result2 = animator.backing ? motionClamp(signedAngle(angle - Math.sign(angle) * Math.PI) * .6, -.75, .75) : motionClamp(angle * .72, -1.05, 1.05);
    result2 *= motionSmoothstep(.7, 2.2, distance) * (1 - value4.stance * .8);
  }
  const pelvis = animator.pelvis;
  animator.pelvis = springWeight(animator, pelvisSpring, pelvis, result2, hipYawResponse, dt);
  const value10 = animator.pelvis - pelvis;
  const value11 = brakeRate * dt;
  const value12 = motionClamp(value10, -value11 - animator.hipsTurned, value11 - animator.hipsTurned);
  if (value12 !== value10 && !animator.fresh && dt > 1e-4) {
    animator.pelvis = pelvis + value12;
    animator.aheadV[pelvisSpring] = value12 / dt;
  }
  value4.pelvis = animator.pelvis * value5;
  const value13 = animator.ax * sine + animator.az * cosine;
  const value14 = animator.ax * cosine - animator.az * sine;
  const value15 = motionClamp(value13 * 1.05, -19, 21) * (value13 < 0 ? 1 - animator.jostle.into : 1);
  const value16 = 31 * Math.tanh(value14 / 17);
  let dt2 = dt;
  for (; dt2 > 1e-5;) {
    const minValue = Math.min(dt2, .011111111111111112);
    dt2 -= minValue;
    for (let index16 = 0; index16 < 2; index16++) {
      animator.leanV[index16] += (((index16 ? value16 : value15) - animator.lean[index16]) * 380 - animator.leanV[index16] * 23) * minValue;
      animator.lean[index16] += animator.leanV[index16] * minValue;
    }
  }
  value4.leanF = animator.lean[0];
  value4.leanL = animator.lean[1] * value5;
  const value17 = distance > .3 ? -(animator.ax * vx + animator.az * vz) / Math.max(distance, 1) : 0;
  const value18 = matches ? motionSmoothstep(8, 18, value17) : 0;
  value4.brake = animator.fresh ? 0 : value4.brake + (value18 - value4.brake) * dampingFactor(value18 > value4.brake ? 22 : 6.5, dt);
  animator.still = Math.abs(athlete.dribble - animator.last.dribble) > 1e-6 ? 0 : animator.still + dt;
  value4.ball = hasBall;
  value4.dribble = athlete.dribble;
  value4.prop = animator.show.active && !animator.show.playing;
  const matches2 = context.phase === matchPhases.Live;
  value4.hold = approachWeight(animator, value4.hold, hasBall && (athlete.dribble === 0 || animator.still > .12) ? 1 : 0, 16, dt);
  value4.busy = approachWeight(animator, value4.busy, athlete.act === athleteActions.Trick ? 1 : 0, athlete.act === athleteActions.Trick ? 30 : 5, dt);
  const dx = context.opp.x - athlete.x;
  const dz = context.opp.z - athlete.z;
  const dist = context.opp.dist;
  const value19 = dist < 50 ? (dx * cosine - dz * sine) / Math.max(.4, Math.hypot(dx, dz)) : 0;
  value4.oppSide = approachWeight(animator, value4.oppSide, value19 * value5, 10, dt);
  value4.oppNear = approachWeight(animator, value4.oppNear, matches2 ? motionSmoothstep(2.6, 1.1, dist) : 0, 9, dt);
  const value20 = hasBall && !value4.prop && athlete.act === athleteActions.None ? 1 - Math.max(matches2 ? motionSmoothstep(3.6, 2.1, dist) : 0, value4.sprint, value4.stance, drive.launch) : 0;
  value4.ease = approachWeight(animator, value4.ease, value20, value20 > value4.ease ? 3.2 : 9, dt);
  value4.oppBack = approachWeight(animator, value4.oppBack, dist < 3.2 && dx * sine + dz * cosine < -.35 * dist ? 1 : 0, 10, dt);
  const point = context.ball;
  const distance2 = Math.hypot(point.x - athlete.x, point.z - athlete.z);
  value4.alert = approachWeight(animator, value4.alert, matches2 || context.phase === matchPhases.TipOff ? motionLerp(.6, 1, motionSmoothstep(11, 6, distance2)) : context.phase === matchPhases.Inbound ? .45 : 0, 5, dt);
  value4.defend = approachWeight(animator, value4.defend, matches2 && !context.teamHasBall ? 1 : 0, 6, dt);
  value4.contest = motionUnit(springWeight(animator, contestSpring, value4.contest, context.contest, context.contest > value4.contest ? 24 : 13, dt));
  const value21 = point.mode === ballModes.Pass && point.to === athlete.id;
  const value22 = point.mode === ballModes.Loose && matches2 && point.y > .7 ? motionSmoothstep(2.1, 1.3, distance2) * motionSmoothstep(4, 3.3, point.y) : 0;
  value4.receive = motionUnit(springWeight(animator, receiveSpring, value4.receive, value21 ? motionSmoothstep(9, 5, distance2) : value22, value21 || value22 ? 19 : 15, dt));
  const value23 = matches2 && context.teamHasBall && !hasBall && dist > 2 && point.mode === ballModes.Held;
  const value24 = Math.sin(context.time * .83 + animator.style.seed * 31) + .5 * Math.sin(context.time * .47 + animator.style.seed * 17);
  value4.call = motionUnit(springWeight(animator, callSpring, value4.call, value23 && value24 > .45 ? 1 : 0, 16, dt));
  const value25 = point.mode === ballModes.Shot || point.mode === ballModes.Loose;
  const value26 = Math.abs(Math.abs(athlete.x) - courtDimensions.hoopX) + Math.abs(athlete.z);
  value4.box = motionUnit(springWeight(animator, boxOutSpring, value4.box, matches2 && value25 && dist < 1.35 && value26 < 5.5 && distance < 2.6 ? 1 : 0, 18, dt));
  value4.tired = approachWeight(animator, value4.tired, motionSmoothstep(.28, .04, athlete.turbo), 2.5, dt);
  value4.fire = approachWeight(animator, value4.fire, motionUnit(Math.max(context.lights > 0 ? 1 : 0, athlete.heat / 12, athlete.chain / 7)), 4, dt);
  const dx2 = point.x - athlete.x;
  const dz2 = point.z - athlete.z;
  const value27 = context.hoopX - athlete.x;
  const value28 = -athlete.z;
  const point2 = context.mate;
  value4.ballX = (dx2 * cosine - dz2 * sine) * value5;
  value4.ballY = point.y - athlete.y;
  value4.ballZ = dx2 * sine + dz2 * cosine;
  value4.ballDist = distance2;
  value4.hoopX = (value27 * cosine - value28 * sine) * value5;
  value4.hoopZ = value27 * sine + value28 * cosine;
  const athlete2 = context.opp;
  value4.oppDist = dist;
  if (dist < 50) {
    value4.oppX = (dx * cosine - dz * sine) * value5;
    value4.oppZ = dx * sine + dz * cosine;
    value4.oppVX = (athlete2.vx * cosine - athlete2.vz * sine) * value5;
    value4.oppVZ = athlete2.vx * sine + athlete2.vz * cosine;
  }
  value4.mateDist = point2 ? point2.dist : 1 / 0;
  if (point2) {
    const dx3 = point2.x - athlete.x;
    const dz3 = point2.z - athlete.z;
    value4.mateX = (dx3 * cosine - dz3 * sine) * value5;
    value4.mateZ = dx3 * sine + dz3 * cosine;
  }
  const value29 = context.phase === matchPhases.Scored || context.phase === matchPhases.GameOver || context.phase === matchPhases.Inbound;
  value4.hype = motionUnit(springWeight(animator, hypeSpring, value4.hype, value29 && context.mood === "hype" ? 1 : 0, 12, dt));
  value4.down = motionUnit(springWeight(animator, disappointmentSpring, value4.down, value29 && context.mood === "down" ? 1 : 0, 10, dt));
  value4.menace = approachWeight(animator, value4.menace, context.lights > 0 ? 1 : 0, 5, dt);
  value4.dread = approachWeight(animator, value4.dread, context.lights < 0 ? 1 : 0, 5, dt);
  let result3 = animator.feet.phase - animator.beat;
  result3 -= Math.round(result3);
  const value30 = animator.gaiting ? animator.wish.cadence * dt : 0;
  const beat = animator.fresh || animator.feet.began ? result3 : motionClamp(result3, value30 - beatTolerance * dt, value30 + beatTolerance * dt);
  value4.rate = animator.fresh || !animator.gaiting ? 1.6 : dt > 1e-4 && !animator.feet.began ? value4.rate + (beat / dt - value4.rate) * dampingFactor(30, dt) : value4.rate;
  animator.beat += beat;
  animator.beat -= Math.floor(animator.beat);
  let result4 = animator.beat + (mirror ? .5 : 0);
  result4 -= Math.floor(result4);
  value4.phase = result4;
}
function updateLean(animator, side) {
  const value4 = animator.m;
  const tape = animator.tape;
  if (tape.acts) {
    value4.leanF *= .45;
    value4.leanL *= .45;
    return;
  }
  const value5 = animator.pelvis + animator.behind[0];
  const cosine = Math.cos(value5);
  const sine = Math.sin(value5);
  const hipsY = animator.solver.d.hipsY;
  const value6 = tape.lacks[0] * hipsY;
  const value7 = tape.lacks[1] * hipsY;
  const value8 = .85;
  value4.leanF = value8 * motionClamp((value6 * cosine - value7 * sine) * 1.05, -19, 21);
  value4.leanL = value8 * side * 31 * Math.tanh((value6 * sine + value7 * cosine) / 17);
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
