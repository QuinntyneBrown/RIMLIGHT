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
  const deltaX = x - eye.x;
  const deltaY = y - eye.y;
  const deltaZ = z - eye.z;
  const {
    sy: sinYaw,
    cyw: cosYaw,
    sp: sinPitch,
    cp: cosPitch
  } = rig;
  const depth = rig.d = Math.max(.9, deltaX * sinYaw * cosPitch + deltaY * sinPitch + deltaZ * cosYaw * cosPitch);
  rig.u = (deltaZ * sinYaw - deltaX * cosYaw) / depth;
  rig.w = (deltaY * cosPitch - (deltaX * sinYaw + deltaZ * cosYaw) * sinPitch) / depth;
}
function fitSubjects(rig, eye, direction, targetSize, minimumSize, hang) {
  const {
    cols: columns,
    n: columnCount,
    u0: leftAngles,
    u1: rightAngles,
    w0: lowerSlopes,
    w1: upperSlopes,
    ask: desiredWeights,
    bid: requiredWeights,
    aspect: aspectRatio
  } = rig;
  const mirrorSign = direction < 0 ? -1 : 1;
  orientAxes(rig, eye);
  for (let index16 = 0; index16 < columnCount; index16++) {
    const point = columns[index16];
    projectPoint(rig, eye, point.x, point.low, point.z);
    const value4 = rig.u * mirrorSign;
    const ratio = point.wide / rig.d;
    lowerSlopes[index16] = rig.w;
    projectPoint(rig, eye, point.x, point.high, point.z);
    const value5 = rig.u * mirrorSign;
    const ratio2 = point.wide / rig.d;
    upperSlopes[index16] = rig.w;
    leftAngles[index16] = Math.atan(Math.min(value4 - ratio, value5 - ratio2));
    rightAngles[index16] = Math.atan(Math.max(value4 + ratio, value5 + ratio2));
    const value6 = smoothstep(1.2, 3.5, rig.d);
    desiredWeights[index16] = point.want * value6;
    requiredWeights[index16] = point.must * value6;
  }
  projectPoint(rig, eye, rig.hx, 1.1, rig.hz);
  const focusAngle = Math.atan(rig.u * mirrorSign);
  const focusSlope = rig.w;
  const focusDepth = rig.d;
  if (direction) {
    projectPoint(rig, eye, 0, 1, 0);
  }
  const referenceDepth = rig.d;
  const tanHalfFovForHeight = (first, second) => framingHeight * rig.cp / (2 * first * referenceDepth * Math.pow(focusDepth / referenceDepth, second));
  const targetTanHalfFov = tanHalfFovForHeight(targetSize, .35);
  const tanHalfFovAtMinimumSize = Math.max(targetTanHalfFov, tanHalfFovForHeight(minimumSize, .8));
  let frontAngle = 0;
  let backAngle = 0;
  let rimAngle = 0;
  if (direction) {
    projectPoint(rig, eye, mirrorSign * lerp(nearHoopX, farHoopX, smoothstep(5, 11, rig.hx * mirrorSign)), 1.6, 0);
    frontAngle = Math.atan(rig.u * mirrorSign);
    projectPoint(rig, eye, -mirrorSign * trailingHoopX, 1.6, 0);
    backAngle = Math.atan(rig.u * mirrorSign);
    projectPoint(rig, eye, mirrorSign * courtDimensions.hoopX, 2.4, 0);
    rimAngle = Math.atan(rig.u * mirrorSign);
  }
  projectPoint(rig, eye, eye.c, 4, 0);
  const courtTopSlope = rig.w;
  projectPoint(rig, eye, eye.c, 0, 6);
  const courtBottomSlope = rig.w;
  const horizontalHalfAngle = value11 => Math.atan(value11 * aspectRatio * safeHalfWidth);
  const verticalTanHalfFov = value11 => Math.tan(Math.min(value11, 1.3)) / (aspectRatio * safeHalfWidth);
  const chooseHorizontalCenter = value11 => {
    if (!direction) {
      return clamp(focusAngle * .6, focusAngle - .5 * value11, focusAngle + .5 * value11);
    }
    if (frontAngle - backAngle < 2 * value11) {
      return (frontAngle + backAngle) / 2;
    }
    const maxValue = Math.max(backAngle + value11, smoothMinimum(frontAngle - value11, focusAngle + rig.lead * value11, .1));
    return lerp(maxValue, rimAngle - lerp(.6, rig.ring, rig.stage) * value11, rig.stage);
  };
  const chooseVerticalCenter = value11 => {
    const value12 = courtTopSlope - value11 * safeTop;
    return lerp(focusSlope + .24 * value11, Math.max(value12, lerp(value12, courtBottomSlope + value11 * safeBottom, .85)), hang);
  };
  const topMarginFactor = (x, y, z) => lerp(edgeHeight, safeTop, smoothstep(edgeThreshold - .06, edgeThreshold + .06, Math.abs((leftAngles[x] + rightAngles[x]) / 2 - z) / y));
  let requiredLeft = focusAngle;
  let requiredRight = focusAngle;
  let requiredBottom = focusSlope;
  let requiredTop = focusSlope;
  for (let index17 = 0; index17 < columnCount; index17++) {
    const requiredWeight = requiredWeights[index17];
    requiredLeft = Math.min(requiredLeft, lerp(focusAngle, leftAngles[index17], requiredWeight));
    requiredRight = Math.max(requiredRight, lerp(focusAngle, rightAngles[index17], requiredWeight));
    requiredBottom = Math.min(requiredBottom, lerp(focusSlope, lowerSlopes[index17], requiredWeight));
    requiredTop = Math.max(requiredTop, lerp(focusSlope, upperSlopes[index17], requiredWeight));
  }
  const maxTanHalfFov = Math.min(Math.max(minLens, minLensWidth / aspectRatio), Math.max(tanHalfFovAtMinimumSize, verticalTanHalfFov((requiredRight - requiredLeft) / 2), (requiredTop - requiredBottom) / (safeTop + safeBottom)));
  let tanHalfFov = targetTanHalfFov;
  let centerAngle = 0;
  let centerSlope = 0;
  for (let index18 = 0; index18 < 4; index18++) {
    const value7 = horizontalHalfAngle(tanHalfFov);
    const matches = index18 === 3;
    centerAngle = chooseHorizontalCenter(value7);
    centerSlope = chooseVerticalCenter(tanHalfFov);
    let result2 = -9;
    let result3 = -9;
    let result4 = -9;
    let result5 = -9;
    for (let index19 = 0; index19 < columnCount; index19++) {
      const desiredWeight = desiredWeights[index19];
      if (desiredWeight < .02) {
        continue;
      }
      const value8 = (1 - desiredWeight) * rig.stage;
      const value9 = value8 * tanHalfFov;
      const value10 = value8 * value7;
      result2 = Math.max(result2, weightOverflow(upperSlopes[index19] - (centerSlope + tanHalfFov * topMarginFactor(index19, value7, centerAngle)) - value9, desiredWeight));
      result3 = Math.max(result3, weightOverflow(centerSlope - tanHalfFov * safeBottom - lowerSlopes[index19] - value9, desiredWeight));
      result4 = Math.max(result4, weightOverflow(rightAngles[index19] - (centerAngle + value7) - value10, desiredWeight));
      result5 = Math.max(result5, weightOverflow(centerAngle - value7 - leftAngles[index19] - value10, desiredWeight));
    }
    if (!matches) {
      tanHalfFov = clamp(Math.max(verticalTanHalfFov(value7 + (result4 + result5) / 2), tanHalfFov + (result2 + result3) / (safeTop + safeBottom)), tanHalfFov, maxTanHalfFov);
      if (index18 === 2) {
        eye.need = tanHalfFov;
        tanHalfFov = Math.max(tanHalfFov, rig.open);
      }
    } else {
      centerAngle += correctOverflow(result4, result5);
      centerSlope += correctOverflow(result2, result3);
      let result6 = -9;
      let result7 = -9;
      let result8 = -9;
      let result9 = -9;
      for (let index20 = 0; index20 < columnCount; index20++) {
        const requiredWeight2 = requiredWeights[index20];
        if (!(requiredWeight2 < .02)) {
          result6 = Math.max(result6, weightOverflow(rightAngles[index20] - (centerAngle + value7), requiredWeight2));
          result7 = Math.max(result7, weightOverflow(centerAngle - value7 - leftAngles[index20], requiredWeight2));
          result8 = Math.max(result8, weightOverflow(upperSlopes[index20] - (centerSlope + tanHalfFov * topMarginFactor(index20, value7, centerAngle)), requiredWeight2));
          result9 = Math.max(result9, weightOverflow(centerSlope - tanHalfFov * safeBottom - lowerSlopes[index20], requiredWeight2));
        }
      }
      centerAngle += correctOverflow(result6, result7);
      centerSlope += correctOverflow(result8, result9);
    }
  }
  eye.yaw -= centerAngle * mirrorSign;
  eye.pitch = Math.max(-.95, eye.pitch + Math.atan(centerSlope));
  eye.t = tanHalfFov;
}
function fitSideline(rig, direction, preset, iterations) {
  const eyePose = rig.eyes[direction > 0 ? 1 : 0];
  const emphasis = rig.stage;
  const subjectScale = focusScale[rig.distance] * Math.pow(rig.aspect / 1.7778, rig.aspect < 1.7778 ? .8 : .08);
  const targetHeightFraction = lerp(lerp(preset.run, preset.set, rig.half), Math.max(.42, preset.set * 1.9), emphasis) * subjectScale;
  const minimumHeightFraction = lerp(preset.least, preset.run * .8, (1 - rig.half) * rig.running) * subjectScale;
  eyePose.x = rig.px.x;
  eyePose.y = rig.py.x;
  eyePose.z = rig.pz.x;
  eyePose.yaw = Math.PI - Math.atan((eyePose.c - eyePose.x) / eyePose.z);
  for (let index16 = 0; index16 < iterations; index16++) {
    fitSubjects(rig, eyePose, direction, targetHeightFraction, minimumHeightFraction, preset.hang);
  }
  eyePose.t *= lensScale[rig.distance];
  eyePose.c = clamp(eyePose.x + eyePose.z * Math.tan(clamp(Math.PI - eyePose.yaw, -1.1, 1.1)), -24, 24);
  return eyePose;
}
function solveSideline(rig, dt, scene, snap) {
  const preset = framingPresets[rig._mode];
  const iterations = snap ? 12 : 2;
  const positiveSideWeight = smoothstep(-1, 1, rig.lean);
  const {
    px: cameraX,
    py: cameraY,
    pz: cameraZ,
    qx: aimX,
    qy: aimY,
    lens: logTanHalfFov
  } = rig;
  const emphasis = Math.max(rig.stage, rig.night * .6);
  const cameraXForSide = value14 => value14 * smoothMinimum(preset.to, -smoothMinimum(-preset.from, -rig.hx * value14, 2), 2);
  const desiredCameraX = lerp(cameraXForSide(-1), cameraXForSide(1), positiveSideWeight);
  const desiredCameraY = lerp(preset.y, preset.low, Math.max(emphasis, rig.distance === "near" ? .5 : 0));
  const desiredCameraZ = lerp(preset.z, preset.near, emphasis);
  if (snap) {
    cameraX.set(desiredCameraX);
    cameraY.set(desiredCameraY);
    cameraZ.set(desiredCameraZ);
  } else {
    const value4 = lerp(3.8, 6.5, smoothstep(0, .3, rig.stage));
    cameraX.to(desiredCameraX, 2.4, dt);
    cameraY.to(desiredCameraY, value4, dt);
    cameraZ.to(desiredCameraZ, value4, dt);
  }
  const negativeSide = positiveSideWeight < .999 ? fitSideline(rig, -1, preset, iterations) : null;
  const positiveSide = positiveSideWeight > .001 ? fitSideline(rig, 1, preset, iterations) : null;
  const startEye = negativeSide ?? positiveSide;
  const endEye = positiveSide ?? negativeSide;
  const aimHeight = point => point.y + Math.hypot(point.c - point.x, point.z) * Math.tan(point.pitch);
  const desiredAimX = lerp(startEye.c, endEye.c, positiveSideWeight);
  const desiredAimY = lerp(aimHeight(startEye), aimHeight(endEye), positiveSideWeight);
  const desiredTanHalfFov = Math.exp(lerp(Math.log(startEye.t), Math.log(endEye.t), positiveSideWeight));
  smoothOpenness(rig, lerp(startEye.need, endEye.need, positiveSideWeight), dt, snap);
  if (snap) {
    aimX.set(desiredAimX);
    aimY.set(desiredAimY);
    logTanHalfFov.set(Math.log(desiredTanHalfFov));
  } else {
    const {
      phase,
      ball
    } = scene.view;
    const value5 = phase === matchPhases.Scored || phase === matchPhases.Inbound && ball.mode !== ballModes.Pass;
    const value6 = value5 ? 4.2 : phase === matchPhases.Inbound ? 10 : 8;
    const value7 = Math.exp(logTanHalfFov.x) * cameraZ.x;
    const value8 = motionUrgency(rig, scene);
    const apply3 = (first, second) => Math.min(first, 8.6 / Math.sqrt(Math.max(second, .1)));
    const apply4 = value14 => apply3(lerp(3.4, value6, smoothstep(.08, .32, value14)) + value8, value14);
    const value9 = apply4(Math.abs(desiredAimX - aimX.x) / (value7 * rig.aspect));
    aimX.to(desiredAimX, value9, dt);
    aimY.to(desiredAimY, apply4(Math.abs(desiredAimY - aimY.x) / value7), dt);
    const value10 = Math.log(desiredTanHalfFov);
    const value11 = logTanHalfFov.x - value10;
    const value12 = lerp(lerp(4, 6.5, smoothstep(.05, .35, value11)), 8, emphasis);
    const value13 = lerp(3.4, Math.max(value9, value5 ? 2.6 : 5), smoothstep(0, .05, -value11));
    logTanHalfFov.to(value10, value11 > 0 ? value12 : apply3(value13, -value11 * 1.4), dt);
  }
  targetPose(rig, rig.cur, cameraX.x, cameraY.x, cameraZ.x, aimX.x, aimY.x, 0, logTanHalfFov.x);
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
  const pose = rig.cur;
  const verticalTanHalfFov = Math.tan(pose.fov * radiansPerDegree * .5);
  const horizontalTanHalfFov = verticalTanHalfFov * rig.aspect;
  const timeScale = state.slow || 1;
  const eyePose = rig.eye;
  eyePose.x = pose.x;
  eyePose.y = pose.y;
  eyePose.z = pose.z;
  eyePose.yaw = pose.yaw;
  eyePose.pitch = pose.pitch;
  orientAxes(rig, eyePose);
  let maxEdgeRatio = 0;
  for (let index16 = 0; index16 < 7; index16++) {
    const point = index16 < 6 ? state.athletes[index16] : state.ball;
    const value4 = index16 < 6 ? rig.must[index16] : 1;
    if (value4 < .05) {
      continue;
    }
    const value5 = point.x + point.vx * .25 * timeScale;
    const value6 = point.z + point.vz * .25 * timeScale;
    const value7 = index16 < 6 ? scene.cfg.athletes[index16].body.height : .1;
    projectPoint(rig, eyePose, value5, point.y, value6);
    const value8 = rig.u;
    const value9 = rig.w;
    projectPoint(rig, eyePose, value5, point.y + value7, value6);
    maxEdgeRatio = Math.max(maxEdgeRatio, value4 * Math.max(Math.abs(value8) / horizontalTanHalfFov, -value9 / verticalTanHalfFov, rig.w / verticalTanHalfFov));
  }
  return 4.5 * smoothstep(.86, 1.06, maxEdgeRatio);
}
function targetPose(rig, pose, x, y, z, targetX, targetY, targetZ, logLens) {
  const deltaX = targetX - x;
  const deltaZ = targetZ - z;
  pose.x = x;
  pose.y = y;
  pose.z = z;
  pose.roll = 0;
  pose.yaw = Math.atan2(deltaX, deltaZ);
  if (pose.yaw < 0) {
    pose.yaw += Math.PI * 2;
  }
  pose.pitch = Math.atan2(targetY - y, lengthXZ(deltaX, deltaZ));
  pose.fov = 2 * Math.atan(Math.exp(logLens)) / radiansPerDegree;
}

export { fitSubjects, motionUrgency, orientAxes, projectPoint, smoothOpenness, solveSideline, targetPose }
