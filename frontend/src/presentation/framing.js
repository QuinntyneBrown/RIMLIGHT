// Match camera — framing. See issues 089, 094.

import { clamp, damp, lengthXZ, lerp, smoothstep } from '../match/math.js'
import { correctOverflow, edgeHeight, edgeThreshold, farHoopX, focusScale, framingHeight, framingPresets, lensScale, minLens, minLensWidth, nearHoopX, radiansPerDegree, safeBottom, safeHalfWidth, safeTop, smoothMinimum, trailingHoopX, weightOverflow } from './lens.js'
import { ballModes, courtDimensions, matchPhases } from '../catalog/rules.js'

function orientAxes(rig, pose) {
  rig.sy = Math.sin(pose.yaw);
  rig.cyw = Math.cos(pose.yaw);
  rig.sp = Math.sin(pose.pitch);
  rig.cp = Math.cos(pose.pitch);
}
function projectPoint(rig, eye, x, y, z) {
  const value4 = x - eye.x;
  const value5 = y - eye.y;
  const value6 = z - eye.z;
  const {
    sy,
    cyw,
    sp,
    cp
  } = rig;
  const value7 = rig.d = Math.max(.9, value4 * sy * cp + value5 * sp + value6 * cyw * cp);
  rig.u = (value6 * sy - value4 * cyw) / value7;
  rig.w = (value5 * cp - (value4 * sy + value6 * cyw) * sp) / value7;
}
function fitSubjects(rig, eye, direction, targetSize, minimumSize, hang) {
  const {
    cols,
    n: value4,
    u0,
    u1,
    w0,
    w1,
    ask,
    bid,
    aspect
  } = rig;
  const value5 = direction < 0 ? -1 : 1;
  orientAxes(rig, eye);
  for (let index16 = 0; index16 < value4; index16++) {
    const point = cols[index16];
    projectPoint(rig, eye, point.x, point.low, point.z);
    const value6 = rig.u * value5;
    const ratio = point.wide / rig.d;
    w0[index16] = rig.w;
    projectPoint(rig, eye, point.x, point.high, point.z);
    const value7 = rig.u * value5;
    const ratio2 = point.wide / rig.d;
    w1[index16] = rig.w;
    u0[index16] = Math.atan(Math.min(value6 - ratio, value7 - ratio2));
    u1[index16] = Math.atan(Math.max(value6 + ratio, value7 + ratio2));
    const value8 = smoothstep(1.2, 3.5, rig.d);
    ask[index16] = point.want * value8;
    bid[index16] = point.must * value8;
  }
  projectPoint(rig, eye, rig.hx, 1.1, rig.hz);
  const value9 = Math.atan(rig.u * value5);
  const value10 = rig.w;
  const value11 = rig.d;
  if (direction) {
    projectPoint(rig, eye, 0, 1, 0);
  }
  const value12 = rig.d;
  const apply3 = (first, second) => framingHeight * rig.cp / (2 * first * value12 * Math.pow(value11 / value12, second));
  const value13 = apply3(targetSize, .35);
  const maxValue = Math.max(value13, apply3(minimumSize, .8));
  let result2 = 0;
  let result3 = 0;
  let result4 = 0;
  if (direction) {
    projectPoint(rig, eye, value5 * lerp(nearHoopX, farHoopX, smoothstep(5, 11, rig.hx * value5)), 1.6, 0);
    result2 = Math.atan(rig.u * value5);
    projectPoint(rig, eye, -value5 * trailingHoopX, 1.6, 0);
    result3 = Math.atan(rig.u * value5);
    projectPoint(rig, eye, value5 * courtDimensions.hoopX, 2.4, 0);
    result4 = Math.atan(rig.u * value5);
  }
  projectPoint(rig, eye, eye.c, 4, 0);
  const value14 = rig.w;
  projectPoint(rig, eye, eye.c, 0, 6);
  const value15 = rig.w;
  const apply4 = value23 => Math.atan(value23 * aspect * safeHalfWidth);
  const apply5 = value23 => Math.tan(Math.min(value23, 1.3)) / (aspect * safeHalfWidth);
  const apply6 = value23 => {
    if (!direction) {
      return clamp(value9 * .6, value9 - .5 * value23, value9 + .5 * value23);
    }
    if (result2 - result3 < 2 * value23) {
      return (result2 + result3) / 2;
    }
    const maxValue2 = Math.max(result3 + value23, smoothMinimum(result2 - value23, value9 + rig.lead * value23, .1));
    return lerp(maxValue2, result4 - lerp(.6, rig.ring, rig.stage) * value23, rig.stage);
  };
  const apply7 = value23 => {
    const value24 = value14 - value23 * safeTop;
    return lerp(value10 + .24 * value23, Math.max(value24, lerp(value24, value15 + value23 * safeBottom, .85)), hang);
  };
  const apply8 = (x, y, z) => lerp(edgeHeight, safeTop, smoothstep(edgeThreshold - .06, edgeThreshold + .06, Math.abs((u0[x] + u1[x]) / 2 - z) / y));
  let value92 = value9;
  let value93 = value9;
  let value102 = value10;
  let value103 = value10;
  for (let index17 = 0; index17 < value4; index17++) {
    const value16 = bid[index17];
    value92 = Math.min(value92, lerp(value9, u0[index17], value16));
    value93 = Math.max(value93, lerp(value9, u1[index17], value16));
    value102 = Math.min(value102, lerp(value10, w0[index17], value16));
    value103 = Math.max(value103, lerp(value10, w1[index17], value16));
  }
  const minValue = Math.min(Math.max(minLens, minLensWidth / aspect), Math.max(maxValue, apply5((value93 - value92) / 2), (value103 - value102) / (safeTop + safeBottom)));
  let value132 = value13;
  let result5 = 0;
  let result6 = 0;
  for (let index18 = 0; index18 < 4; index18++) {
    const value17 = apply4(value132);
    const matches = index18 === 3;
    result5 = apply6(value17);
    result6 = apply7(value132);
    let result7 = -9;
    let result8 = -9;
    let result9 = -9;
    let result10 = -9;
    for (let index19 = 0; index19 < value4; index19++) {
      const value18 = ask[index19];
      if (value18 < .02) {
        continue;
      }
      const value19 = (1 - value18) * rig.stage;
      const value20 = value19 * value132;
      const value21 = value19 * value17;
      result7 = Math.max(result7, weightOverflow(w1[index19] - (result6 + value132 * apply8(index19, value17, result5)) - value20, value18));
      result8 = Math.max(result8, weightOverflow(result6 - value132 * safeBottom - w0[index19] - value20, value18));
      result9 = Math.max(result9, weightOverflow(u1[index19] - (result5 + value17) - value21, value18));
      result10 = Math.max(result10, weightOverflow(result5 - value17 - u0[index19] - value21, value18));
    }
    if (!matches) {
      value132 = clamp(Math.max(apply5(value17 + (result9 + result10) / 2), value132 + (result7 + result8) / (safeTop + safeBottom)), value132, minValue);
      if (index18 === 2) {
        eye.need = value132;
        value132 = Math.max(value132, rig.open);
      }
    } else {
      result5 += correctOverflow(result9, result10);
      result6 += correctOverflow(result7, result8);
      let result11 = -9;
      let result12 = -9;
      let result13 = -9;
      let result14 = -9;
      for (let index20 = 0; index20 < value4; index20++) {
        const value22 = bid[index20];
        if (!(value22 < .02)) {
          result11 = Math.max(result11, weightOverflow(u1[index20] - (result5 + value17), value22));
          result12 = Math.max(result12, weightOverflow(result5 - value17 - u0[index20], value22));
          result13 = Math.max(result13, weightOverflow(w1[index20] - (result6 + value132 * apply8(index20, value17, result5)), value22));
          result14 = Math.max(result14, weightOverflow(result6 - value132 * safeBottom - w0[index20], value22));
        }
      }
      result5 += correctOverflow(result11, result12);
      result6 += correctOverflow(result13, result14);
    }
  }
  eye.yaw -= result5 * value5;
  eye.pitch = Math.max(-.95, eye.pitch + Math.atan(result6));
  eye.t = value132;
}
function fitSideline(rig, direction, preset, iterations) {
  const point = rig.eyes[direction > 0 ? 1 : 0];
  const stage = rig.stage;
  const value4 = focusScale[rig.distance] * Math.pow(rig.aspect / 1.7778, rig.aspect < 1.7778 ? .8 : .08);
  const value5 = lerp(lerp(preset.run, preset.set, rig.half), Math.max(.42, preset.set * 1.9), stage) * value4;
  const value6 = lerp(preset.least, preset.run * .8, (1 - rig.half) * rig.running) * value4;
  point.x = rig.px.x;
  point.y = rig.py.x;
  point.z = rig.pz.x;
  point.yaw = Math.PI - Math.atan((point.c - point.x) / point.z);
  for (let index16 = 0; index16 < iterations; index16++) {
    fitSubjects(rig, point, direction, value5, value6, preset.hang);
  }
  point.t *= lensScale[rig.distance];
  point.c = clamp(point.x + point.z * Math.tan(clamp(Math.PI - point.yaw, -1.1, 1.1)), -24, 24);
  return point;
}
function solveSideline(rig, dt, scene, snap) {
  const point = framingPresets[rig._mode];
  const value4 = snap ? 12 : 2;
  const value5 = smoothstep(-1, 1, rig.lean);
  const {
    px,
    py,
    pz,
    qx,
    qy,
    lens
  } = rig;
  const maxValue = Math.max(rig.stage, rig.night * .6);
  const apply3 = value26 => value26 * smoothMinimum(point.to, -smoothMinimum(-point.from, -rig.hx * value26, 2), 2);
  const value6 = lerp(apply3(-1), apply3(1), value5);
  const value7 = lerp(point.y, point.low, Math.max(maxValue, rig.distance === "near" ? .5 : 0));
  const value8 = lerp(point.z, point.near, maxValue);
  if (snap) {
    px.set(value6);
    py.set(value7);
    pz.set(value8);
  } else {
    const value9 = lerp(3.8, 6.5, smoothstep(0, .3, rig.stage));
    px.to(value6, 2.4, dt);
    py.to(value7, value9, dt);
    pz.to(value8, value9, dt);
  }
  const value10 = value5 < .999 ? fitSideline(rig, -1, point, value4) : null;
  const value11 = value5 > .001 ? fitSideline(rig, 1, point, value4) : null;
  const value12 = value10 ?? value11;
  const value13 = value11 ?? value10;
  const apply4 = point2 => point2.y + Math.hypot(point2.c - point2.x, point2.z) * Math.tan(point2.pitch);
  const value14 = lerp(value12.c, value13.c, value5);
  const value15 = lerp(apply4(value12), apply4(value13), value5);
  const value16 = Math.exp(lerp(Math.log(value12.t), Math.log(value13.t), value5));
  smoothOpenness(rig, lerp(value12.need, value13.need, value5), dt, snap);
  if (snap) {
    qx.set(value14);
    qy.set(value15);
    lens.set(Math.log(value16));
  } else {
    const {
      phase,
      ball
    } = scene.view;
    const value17 = phase === matchPhases.Scored || phase === matchPhases.Inbound && ball.mode !== ballModes.Pass;
    const value18 = value17 ? 4.2 : phase === matchPhases.Inbound ? 10 : 8;
    const value19 = Math.exp(lens.x) * pz.x;
    const value20 = motionUrgency(rig, scene);
    const apply5 = (first, second) => Math.min(first, 8.6 / Math.sqrt(Math.max(second, .1)));
    const apply6 = value26 => apply5(lerp(3.4, value18, smoothstep(.08, .32, value26)) + value20, value26);
    const value21 = apply6(Math.abs(value14 - qx.x) / (value19 * rig.aspect));
    qx.to(value14, value21, dt);
    qy.to(value15, apply6(Math.abs(value15 - qy.x) / value19), dt);
    const value22 = Math.log(value16);
    const value23 = lens.x - value22;
    const value24 = lerp(lerp(4, 6.5, smoothstep(.05, .35, value23)), 8, maxValue);
    const value25 = lerp(3.4, Math.max(value21, value17 ? 2.6 : 5), smoothstep(0, .05, -value23));
    lens.to(value22, value23 > 0 ? value24 : apply5(value25, -value23 * 1.4), dt);
  }
  targetPose(rig, rig.cur, px.x, py.x, pz.x, qx.x, qy.x, 0, lens.x);
}
function smoothOpenness(rig, openness, dt, snap) {
  if (snap) {
    rig.open = 0;
  } else {
    if (openness > rig.open) {
      rig.open = openness;
    } else {
      rig.open = damp(rig.open, openness, lerp(3, 5, smoothstep(.08, .35, Math.log(rig.open / openness))) + 14 * rig.stage, dt);
    }
  }
}
function motionUrgency(rig, scene) {
  const state = scene.view;
  const point = rig.cur;
  const value4 = Math.tan(point.fov * radiansPerDegree * .5);
  const value5 = value4 * rig.aspect;
  const value6 = state.slow || 1;
  const point2 = rig.eye;
  point2.x = point.x;
  point2.y = point.y;
  point2.z = point.z;
  point2.yaw = point.yaw;
  point2.pitch = point.pitch;
  orientAxes(rig, point2);
  let result2 = 0;
  for (let index16 = 0; index16 < 7; index16++) {
    const point3 = index16 < 6 ? state.athletes[index16] : state.ball;
    const value7 = index16 < 6 ? rig.must[index16] : 1;
    if (value7 < .05) {
      continue;
    }
    const value8 = point3.x + point3.vx * .25 * value6;
    const value9 = point3.z + point3.vz * .25 * value6;
    const value10 = index16 < 6 ? scene.cfg.athletes[index16].body.height : .1;
    projectPoint(rig, point2, value8, point3.y, value9);
    const value11 = rig.u;
    const value12 = rig.w;
    projectPoint(rig, point2, value8, point3.y + value10, value9);
    result2 = Math.max(result2, value7 * Math.max(Math.abs(value11) / value5, -value12 / value4, rig.w / value4));
  }
  return 4.5 * smoothstep(.86, 1.06, result2);
}
function targetPose(rig, pose, x, y, z, targetX, targetY, targetZ, logLens) {
  const value4 = targetX - x;
  const value5 = targetZ - z;
  pose.x = x;
  pose.y = y;
  pose.z = z;
  pose.roll = 0;
  pose.yaw = Math.atan2(value4, value5);
  if (pose.yaw < 0) {
    pose.yaw += Math.PI * 2;
  }
  pose.pitch = Math.atan2(targetY - y, lengthXZ(value4, value5));
  pose.fov = 2 * Math.atan(Math.exp(logLens)) / radiansPerDegree;
}

export { fitSubjects, motionUrgency, orientAxes, projectPoint, smoothOpenness, solveSideline, targetPose }
