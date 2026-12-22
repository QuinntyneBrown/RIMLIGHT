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
  const value4 = plan.grip?.[hand];
  if (value4 === null || !value4 && plan.hands === 1 && hand === 0) {
    return 0;
  }
  const value5 = value4 ? value4[0] : plan.contact;
  const value6 = value4 ? value4[1] : plan.off;
  return (value5 > plan.contact ? motionSmoothstep(value5 - .12, value5, time) : 1) * (1 - motionSmoothstep(value6 - .01, value6 + motionClamp(plan.free ?? 0, .15, .27), time));
}
function swingAngle(animator, plan, time) {
  const value4 = time - plan.contact;
  return plan.swing * Math.sin(value4 * 6.4) * Math.exp(-value4 * 1.1);
}
function applyRimSwing(animator, plan, time, athlete) {
  const value4 = hangWeight(animator, plan, time, athlete);
  if (value4 <= 0) {
    return;
  }
  const value5 = swingAngle(animator, plan, time) * value4;
  const value6 = animator.fin[pelvisYaw] * toRadians;
  animator.fin[pelvisPitch] -= value5 * Math.cos(value6);
  animator.fin[pelvisRoll] += value5 * Math.sin(value6);
}
function reachRim(animator, athlete, context, time, plan, mirror, hasBall) {
  const point = animator.ring;
  const solver = animator.solver;
  const value4 = solver.P;
  const fin = animator.fin;
  const value5 = animator.t;
  const value6 = mirror ? 0 : 1;
  const sine = Math.sin(athlete.yaw);
  const cosine = Math.cos(athlete.yaw);
  const value7 = context.hoopX - athlete.x;
  const value8 = -athlete.z;
  point.x = value7 * cosine - value8 * sine;
  point.z = value7 * sine + value8 * cosine;
  point.y = courtDimensions.rimY - athlete.y;
  let result2 = value4[0] - point.x;
  let result3 = value4[2] - point.z;
  const value9 = Math.hypot(result2, result3) || 1;
  result2 /= value9;
  result3 /= value9;
  point.ux = result2;
  point.uz = result3;
  point.hands = plan.hands;
  point.lead = value6;
  const cosine2 = Math.cos(fin[pelvisYaw] * toRadians);
  if (animator.fresh || plan !== animator.plan || time <= animator.rims[0]) {
    animator.rims[1] = 1;
  } else {
    if (context.dt > 1e-4) {
      animator.rims[1] = Math.max(animator.rims[1], Math.min(2.2, (time - animator.rims[0]) / context.dt));
    }
  }
  animator.rims[0] = time;
  animator.plan = plan;
  const maxValue = Math.max(plan.lead, (plan.lead < .16 ? .14 : .24) * animator.rims[1]);
  point.face = time < plan.contact - maxValue ? Math.sign(cosine2) || 1 : point.face + ((cosine2 > .2 ? 1 : cosine2 < -.2 ? -1 : point.face) - point.face) * dampingFactor(14, context.dt);
  if (hasBall && time < plan.contact + .05) {
    const value10 = motionUnit((time - (plan.contact - maxValue)) / maxValue);
    const value11 = 1 - value10 ** 3;
    point.pull = motionSmoothstep(0, 1, value10);
    if (time <= plan.contact - .3) {
      stretchBody(animator, 0, 0, 0, context.dt, 60, 13);
      return;
    }
    const value12 = (.24 + Math.max(0, value9 - .5)) * value11;
    point.bx = point.x + result2 * value12;
    point.by = point.y + .03 + plan.over * value11;
    point.bz = point.z + result3 * value12;
    for (let index16 = 0; index16 < 2; index16++) {
      const value13 = index16 * 3;
      const value14 = (index16 ? -1 : 1) * (plan.hands === 2 ? .85 : .12) * point.face;
      animator.rn[value13] = result2 * .45 - result3 * value14;
      animator.rn[value13 + 1] = plan.hands === 2 ? .62 : .85;
      animator.rn[value13 + 2] = result3 * .45 + result2 * value14;
      animator.rf[value13] = -result2;
      animator.rf[value13 + 1] = -.15;
      animator.rf[value13 + 2] = -result3;
    }
    solver.wristOn(value6, point.bx, point.by, point.bz, animator.rn, animator.rf, value6 * 3, value5);
    const value15 = solver.reachGap(value6, value5[0], value5[1], value5[2], fin);
    const value16 = solver.shoulder(value6);
    const value17 = value5[0] - value4[value16];
    const value18 = value5[1] - value4[value16 + 1];
    const value19 = value5[2] - value4[value16 + 2];
    const ratio = motionClamp(value15, 0, .55) * motionSmoothstep(-.3, -.07, time - plan.contact) / (Math.hypot(value17, value18, value19) || 1);
    const top = animator.top;
    const dt = context.dt;
    top[1] = value18 * ratio >= top[0] ? 0 : top[1] + 24 * dt;
    top[0] = Math.max(value18 * ratio, top[0] - top[1] * dt);
    stretchBody(animator, value17 * ratio, top[0], value19 * ratio, dt, 70, 24);
    suspendBody(animator, plan, dt, false, 0);
    return;
  }
  animator.top.fill(0);
  if (time >= plan.contact && athlete.actK >= 0) {
    for (let index17 = 0; index17 < 2; index17++) {
      point.on[index17] = gripWeight(animator, plan, mirror ? 1 - index17 : index17, time);
    }
  }
  point.hang = Math.max(point.on[0], point.on[1]);
  if (athlete.actK < 0 || point.on[0] + point.on[1] <= 0) {
    animator.dangles = 0;
    stretchBody(animator, 0, 0, 0, context.dt, 60, 13);
    return;
  }
  const under = animator.under;
  const value20 = suspendBody(animator, plan, context.dt, true, swingAngle(animator, plan, time) * toRadians, plan.pull ? sampleKeyCurve(plan.pull, time) : 1);
  const value21 = Math.min(1, .9 / (Math.hypot(value20[0] + under[0], value20[1] + under[1], value20[2] + under[2]) || 1)) * (1 - motionSmoothstep(plan.off, plan.off + (plan.free ?? .12), time));
  stretchBody(animator, (value20[0] + under[0]) * value21, (value20[1] + under[1]) * value21, (value20[2] + under[2]) * value21, context.dt, 100, 22);
}
function suspendBody(animator, plan, dt, active, angle, pull = 1) {
  const {
    solver,
    ring,
    under,
    grips,
    fin,
    t: value4
  } = animator;
  const value5 = solver.P;
  const value6 = active ? ring.on[0] : plan.hands === 2 || ring.lead === 0 ? 1 : 0;
  const value7 = active ? ring.on[1] : plan.hands === 2 || ring.lead === 1 ? 1 : 0;
  const value8 = value6 + value7;
  grips[0] = grips[1] = grips[2] = 0;
  for (let index16 = 0; index16 < 2; index16++) {
    const ratio = (index16 ? value7 : value6) / value8;
    if (ratio <= 0) {
      continue;
    }
    rimGrip(animator, index16, value4);
    const value9 = value4[0];
    const value10 = value4[1] - solver.d.palm;
    const value11 = value4[2];
    solver.reachGap(index16, value9, value10, value11, fin);
    const value12 = solver.shoulder(index16);
    grips[0] += (value9 - value5[value12]) * ratio;
    grips[1] += (value10 - value5[value12 + 1]) * ratio;
    grips[2] += (value11 - value5[value12 + 2]) * ratio;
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
  const value13 = solver.armLen * .965 * pull;
  const value14 = Math.sin(angle) * value13;
  if (animator.dangles < 2) {
    under[0] = -ring.ux * value14;
    under[1] = -Math.cos(angle) * value13;
    under[2] = -ring.uz * value14;
    under[3] = under[4] = under[5] = 0;
    animator.dangles = 2;
    return grips;
  }
  let result2 = hangResponse * hangResponse * (-ring.ux * value14 - under[0]) - 2 * hangResponse * under[3];
  let result3 = hangResponse * hangResponse * (-Math.cos(angle) * value13 - under[1]) - 2 * hangResponse * under[4];
  let result4 = hangResponse * hangResponse * (-ring.uz * value14 - under[2]) - 2 * hangResponse * under[5];
  const value15 = Math.min(1, hangAccelerationLimit / (Math.hypot(result2, result3, result4) || 1)) * dt;
  result2 *= value15;
  result3 *= value15;
  result4 *= value15;
  under[0] += (under[3] + result2 * .5) * dt;
  under[1] += (under[4] + result3 * .5) * dt;
  under[2] += (under[5] + result4 * .5) * dt;
  under[3] += result2;
  under[4] += result3;
  under[5] += result4;
  return grips;
}
function stretchBody(animator, x, y, z, dt, stiffness, damping) {
  const pulled = animator.pulled;
  const spun = animator.spun;
  if (spun !== 0) {
    const cosine = Math.cos(spun);
    const sine = Math.sin(spun);
    for (let index16 = 0; index16 < 12; index16 += 3) {
      const value4 = pulled[index16];
      const value5 = pulled[index16 + 2];
      pulled[index16] = value4 * cosine - value5 * sine;
      pulled[index16 + 2] = value4 * sine + value5 * cosine;
    }
  }
  if (dt > 1e-4) {
    smoothPoseVector(pulled, 0, x, y, z, stiffness, damping, dt);
  }
  x = pulled[0] + pulled[6];
  y = pulled[1] + pulled[7];
  z = pulled[2] + pulled[8];
  if (x * x + y * y + z * z > 1e-8) {
    animator.solver.shift(x, y, z);
  }
}
function rimGrip(animator, hand, target) {
  const point = animator.ring;
  const value4 = (hand ? -1 : 1) * point.face * (point.hands === 2 ? .52 : hand === point.lead ? .16 : .75);
  const cosine = Math.cos(value4);
  const sine = Math.sin(value4);
  const value5 = courtDimensions.rimR + courtDimensions.rimTube * .8;
  target[0] = point.x + (point.ux * cosine - point.uz * sine) * value5;
  target[1] = point.y + courtDimensions.rimTube;
  target[2] = point.z + (point.uz * cosine + point.ux * sine) * value5;
}

export { applyRimSwing, reachRim, rimGrip, stretchBody }
