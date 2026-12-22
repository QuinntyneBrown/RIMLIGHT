// Athlete animation — rim. See issues 071.

import { dampingFactor, motionClamp, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, pelvisYaw, toRadians } from '../motion/decoder.js'
import { courtDimensions } from '../catalog/rules.js'
import { hangAccelerationLimit, hangResponse, sampleKeyCurve } from './parameters.js'
import { smoothPoseVector } from './inertia.js'

function hangWeight(animator, plan, time, athlete) {
  if (athlete.actK < 0) {
    return 0;
  }
  return motionSmoothstep(plan.contact, plan.contact + .1, time) * (1 - motionSmoothstep(plan.off, plan.off + (plan.free ?? .12), time));
}
function gripWeight(animator, plan, hand, time) {
  const grip = plan.grip?.[hand];
  if (grip === null || !grip && plan.hands === 1 && hand === 0) {
    return 0;
  }
  const start = grip ? grip[0] : plan.contact;
  const end = grip ? grip[1] : plan.off;
  return (start > plan.contact ? motionSmoothstep(start - .12, start, time) : 1) * (1 - motionSmoothstep(end - .01, end + motionClamp(plan.free ?? 0, .15, .27), time));
}
function swingAngle(animator, plan, time) {
  const elapsed = time - plan.contact;
  return plan.swing * Math.sin(elapsed * 6.4) * Math.exp(-elapsed * 1.1);
}
function applyRimSwing(animator, plan, time, athlete) {
  const hang = hangWeight(animator, plan, time, athlete);
  if (hang <= 0) {
    return;
  }
  const angle = swingAngle(animator, plan, time) * hang;
  const yaw = animator.fin[pelvisYaw] * toRadians;
  animator.fin[pelvisPitch] -= angle * Math.cos(yaw);
  animator.fin[pelvisRoll] += angle * Math.sin(yaw);
}
function reachRim(animator, athlete, context, time, plan, mirror, hasBall) {
  const ring = animator.ring;
  const solver = animator.solver;
  const joints = solver.P;
  const pose = animator.fin;
  const temp = animator.t;
  const lead = mirror ? 0 : 1;
  const sinYaw = Math.sin(athlete.yaw);
  const cosYaw = Math.cos(athlete.yaw);
  const dx = context.hoopX - athlete.x;
  const dz = -athlete.z;
  ring.x = dx * cosYaw - dz * sinYaw;
  ring.z = dx * sinYaw + dz * cosYaw;
  ring.y = courtDimensions.rimY - athlete.y;
  let radialX = joints[0] - ring.x;
  let radialZ = joints[2] - ring.z;
  const distance = Math.hypot(radialX, radialZ) || 1;
  radialX /= distance;
  radialZ /= distance;
  ring.ux = radialX;
  ring.uz = radialZ;
  ring.hands = plan.hands;
  ring.lead = lead;
  const facing = Math.cos(pose[pelvisYaw] * toRadians);
  if (animator.fresh || plan !== animator.plan || time <= animator.rims[0]) {
    animator.rims[1] = 1;
  } else {
    if (context.dt > 1e-4) {
      animator.rims[1] = Math.max(animator.rims[1], Math.min(2.2, (time - animator.rims[0]) / context.dt));
    }
  }
  animator.rims[0] = time;
  animator.plan = plan;
  const leadTime = Math.max(plan.lead, (plan.lead < .16 ? .14 : .24) * animator.rims[1]);
  ring.face = time < plan.contact - leadTime ? Math.sign(facing) || 1 : ring.face + ((facing > .2 ? 1 : facing < -.2 ? -1 : ring.face) - ring.face) * dampingFactor(14, context.dt);
  if (hasBall && time < plan.contact + .05) {
    const value4 = motionUnit((time - (plan.contact - leadTime)) / leadTime);
    const value5 = 1 - value4 ** 3;
    ring.pull = motionSmoothstep(0, 1, value4);
    if (time <= plan.contact - .3) {
      stretchBody(animator, 0, 0, 0, context.dt, 60, 13);
      return;
    }
    const value6 = (.24 + Math.max(0, distance - .5)) * value5;
    ring.bx = ring.x + radialX * value6;
    ring.by = ring.y + .03 + plan.over * value5;
    ring.bz = ring.z + radialZ * value6;
    for (let index16 = 0; index16 < 2; index16++) {
      const value7 = index16 * 3;
      const value8 = (index16 ? -1 : 1) * (plan.hands === 2 ? .85 : .12) * ring.face;
      animator.rn[value7] = radialX * .45 - radialZ * value8;
      animator.rn[value7 + 1] = plan.hands === 2 ? .62 : .85;
      animator.rn[value7 + 2] = radialZ * .45 + radialX * value8;
      animator.rf[value7] = -radialX;
      animator.rf[value7 + 1] = -.15;
      animator.rf[value7 + 2] = -radialZ;
    }
    solver.wristOn(lead, ring.bx, ring.by, ring.bz, animator.rn, animator.rf, lead * 3, temp);
    const value9 = solver.reachGap(lead, temp[0], temp[1], temp[2], pose);
    const value10 = solver.shoulder(lead);
    const value11 = temp[0] - joints[value10];
    const value12 = temp[1] - joints[value10 + 1];
    const value13 = temp[2] - joints[value10 + 2];
    const ratio = motionClamp(value9, 0, .55) * motionSmoothstep(-.3, -.07, time - plan.contact) / (Math.hypot(value11, value12, value13) || 1);
    const top = animator.top;
    const dt = context.dt;
    top[1] = value12 * ratio >= top[0] ? 0 : top[1] + 24 * dt;
    top[0] = Math.max(value12 * ratio, top[0] - top[1] * dt);
    stretchBody(animator, value11 * ratio, top[0], value13 * ratio, dt, 70, 24);
    suspendBody(animator, plan, dt, false, 0);
    return;
  }
  animator.top.fill(0);
  if (time >= plan.contact && athlete.actK >= 0) {
    for (let index17 = 0; index17 < 2; index17++) {
      ring.on[index17] = gripWeight(animator, plan, mirror ? 1 - index17 : index17, time);
    }
  }
  ring.hang = Math.max(ring.on[0], ring.on[1]);
  if (athlete.actK < 0 || ring.on[0] + ring.on[1] <= 0) {
    animator.dangles = 0;
    stretchBody(animator, 0, 0, 0, context.dt, 60, 13);
    return;
  }
  const under = animator.under;
  const gripOffset = suspendBody(animator, plan, context.dt, true, swingAngle(animator, plan, time) * toRadians, plan.pull ? sampleKeyCurve(plan.pull, time) : 1);
  const scale = Math.min(1, .9 / (Math.hypot(gripOffset[0] + under[0], gripOffset[1] + under[1], gripOffset[2] + under[2]) || 1)) * (1 - motionSmoothstep(plan.off, plan.off + (plan.free ?? .12), time));
  stretchBody(animator, (gripOffset[0] + under[0]) * scale, (gripOffset[1] + under[1]) * scale, (gripOffset[2] + under[2]) * scale, context.dt, 100, 22);
}
function suspendBody(animator, plan, dt, active, angle, pull = 1) {
  const {
    solver,
    ring,
    under,
    grips,
    fin: pose,
    t: temp
  } = animator;
  const joints = solver.P;
  const left = active ? ring.on[0] : plan.hands === 2 || ring.lead === 0 ? 1 : 0;
  const right = active ? ring.on[1] : plan.hands === 2 || ring.lead === 1 ? 1 : 0;
  const total = left + right;
  grips[0] = grips[1] = grips[2] = 0;
  for (let index16 = 0; index16 < 2; index16++) {
    const ratio = (index16 ? right : left) / total;
    if (ratio <= 0) {
      continue;
    }
    rimGrip(animator, index16, temp);
    const value4 = temp[0];
    const value5 = temp[1] - solver.d.palm;
    const value6 = temp[2];
    solver.reachGap(index16, value4, value5, value6, pose);
    const value7 = solver.shoulder(index16);
    grips[0] += (value4 - joints[value7]) * ratio;
    grips[1] += (value5 - joints[value7 + 1]) * ratio;
    grips[2] += (value6 - joints[value7 + 2]) * ratio;
  }
  if (dt < 1e-4) {
    return grips;
  }
  if (!active) {
    for (let index17 = 0; index17 < 3; index17++) {
      under[index17 + 3] = animator.dangles ? (-grips[index17] - under[index17]) / dt : 0;
      under[index17] = -grips[index17];
    }
    animator.dangles = Math.min(2, animator.dangles + 1);
    return grips;
  }
  const length = solver.armLen * .965 * pull;
  const swing = Math.sin(angle) * length;
  if (animator.dangles < 2) {
    under[0] = -ring.ux * swing;
    under[1] = -Math.cos(angle) * length;
    under[2] = -ring.uz * swing;
    under[3] = under[4] = under[5] = 0;
    animator.dangles = 2;
    return grips;
  }
  let ax = hangResponse * hangResponse * (-ring.ux * swing - under[0]) - 2 * hangResponse * under[3];
  let ay = hangResponse * hangResponse * (-Math.cos(angle) * length - under[1]) - 2 * hangResponse * under[4];
  let az = hangResponse * hangResponse * (-ring.uz * swing - under[2]) - 2 * hangResponse * under[5];
  const scale = Math.min(1, hangAccelerationLimit / (Math.hypot(ax, ay, az) || 1)) * dt;
  ax *= scale;
  ay *= scale;
  az *= scale;
  under[0] += (under[3] + ax * .5) * dt;
  under[1] += (under[4] + ay * .5) * dt;
  under[2] += (under[5] + az * .5) * dt;
  under[3] += ax;
  under[4] += ay;
  under[5] += az;
  return grips;
}
function stretchBody(animator, x, y, z, dt, stiffness, damping) {
  const offset = animator.pulled;
  const yawDelta = animator.spun;
  if (yawDelta !== 0) {
    const cosine = Math.cos(yawDelta);
    const sine = Math.sin(yawDelta);
    for (let index16 = 0; index16 < 12; index16 += 3) {
      const value4 = offset[index16];
      const value5 = offset[index16 + 2];
      offset[index16] = value4 * cosine - value5 * sine;
      offset[index16 + 2] = value4 * sine + value5 * cosine;
    }
  }
  if (dt > 1e-4) {
    smoothPoseVector(offset, 0, x, y, z, stiffness, damping, dt);
  }
  x = offset[0] + offset[6];
  y = offset[1] + offset[7];
  z = offset[2] + offset[8];
  if (x * x + y * y + z * z > 1e-8) {
    animator.solver.shift(x, y, z);
  }
}
function rimGrip(animator, hand, target) {
  const ring = animator.ring;
  const angle = (hand ? -1 : 1) * ring.face * (ring.hands === 2 ? .52 : hand === ring.lead ? .16 : .75);
  const cosAngle = Math.cos(angle);
  const sinAngle = Math.sin(angle);
  const radius = courtDimensions.rimR + courtDimensions.rimTube * .8;
  target[0] = ring.x + (ring.ux * cosAngle - ring.uz * sinAngle) * radius;
  target[1] = ring.y + courtDimensions.rimTube;
  target[2] = ring.z + (ring.uz * cosAngle + ring.ux * sinAngle) * radius;
}

export { applyRimSwing, reachRim, rimGrip, stretchBody }
