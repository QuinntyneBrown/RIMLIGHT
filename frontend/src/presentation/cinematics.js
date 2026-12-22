// Match camera — cinematics. See issues 089, 094.

import { angleDelta, clamp, damp, lengthXZ, lerp, saturate, smoothstep } from '../match/math.js'
import { cinematicDepth, cinematicDuration, lensIsFinishing, minimumCameraHeight, radiansPerDegree, replayAngleStep, replayAngles, replayHands, replayResponse, replayVerticalLimit, smoothBound, smoothMinimum, smootherStep, visibleHeight } from './lens.js'
import { cameraStep } from '../input/bindings.js'
import { Vector3 } from 'three'
import { attackSign, ballModes, courtDimensions, teamOf, teamSize } from '../catalog/rules.js'
import { orientAxes, projectPoint } from './framing.js'

function lookAt(rig, pose, x, y, z, targetX, targetY, targetZ, fov, roll = 0) {
  pose.x = x;
  pose.y = y;
  pose.z = z;
  pose.roll = roll;
  pose.fov = fov;
  const deltaX = targetX - x;
  const deltaY = targetY - y;
  const deltaZ = targetZ - z;
  pose.yaw = Math.atan2(deltaX, deltaZ);
  pose.pitch = Math.atan2(deltaY, lengthXZ(deltaX, deltaZ));
}
function adjustFov(rig, fieldOfView) {
  return 2 * Math.atan(Math.tan(fieldOfView * radiansPerDegree * .5) / aspectScale(rig)) / radiansPerDegree;
}
function aspectScale(rig) {
  return Math.pow(clamp(rig.aspect, 1.3, 3.8) / 1.7778, .42);
}
function openingShot(rig, pose, target) {
  const progress = saturate(rig.cineT / cinematicDuration.intro);
  const landmark = rig.landmark;
  const landmarkSide = landmark.x < 0 ? -1 : 1;
  const pathProgress = .2 * progress * (2 - progress) + .8 * smootherStep(saturate((progress - .12) / .88));
  const remaining = 1 - pathProgress;
  const value4 = remaining * remaining * remaining;
  const value5 = 3 * remaining * remaining * pathProgress;
  const value6 = 3 * remaining * pathProgress * pathProgress;
  const value7 = pathProgress * pathProgress * pathProgress;
  const cameraX = value4 * -landmarkSide * 12 + value5 * -landmarkSide * 6 + value6 * (target.x - landmarkSide * 4.5) + value7 * target.x;
  const cameraY = value4 * 8.3 + value5 * 8.4 + value6 * Math.max(minimumCameraHeight, target.y - .5) + value7 * target.y;
  const cameraZ = value4 * 15.8 + value5 * 15.2 + value6 * target.z + value7 * target.z;
  const lookWeight2 = lerp(.3, 1, smootherStep(saturate((progress - .16) / .56)));
  lookAt(rig, pose, cameraX, cameraY, cameraZ, lerp(landmark.x, 0, lookWeight2), lerp(landmark.y, 1.4, lookWeight2), lerp(landmark.z, 0, lookWeight2), lerp(adjustFov(rig, 43), target.fov, smootherStep(saturate((progress - .2) / .8))), -landmarkSide * .06 * Math.sin(pathProgress * Math.PI));
  const alignment = smootherStep(saturate((progress - .66) / .34));
  pose.yaw += angleDelta(pose.yaw, target.yaw) * alignment;
  pose.pitch = lerp(pose.pitch, target.pitch, alignment);
  pose.roll *= 1 - alignment;
}
function occlusionPenalty(rig, state, config, athleteId, eyeX, eyeY, eyeZ, x, y, z, clearance, width) {
  const value4 = x - eyeX;
  const value5 = z - eyeZ;
  const value6 = value4 * value4 + value5 * value5;
  const magnitude = Math.sqrt(value6);
  const value7 = y + config.athletes[athleteId].body.height;
  let result2 = 0;
  for (const athlete of state.athletes) {
    if (athlete.id === athleteId) {
      continue;
    }
    const value8 = athlete.x - eyeX;
    const value9 = athlete.z - eyeZ;
    const ratio = (value8 * value4 + value9 * value5) / value6;
    if (!(ratio > .92)) {
      if (ratio > 0) {
        const value10 = eyeY + (y + .3 - eyeY) * ratio;
        const value11 = eyeY + (value7 - eyeY) * ratio;
        result2 += (1 - smoothstep(.3 * width, width, Math.abs(value8 * value5 - value9 * value4) / magnitude)) * (2.4 - ratio) * saturate((athlete.y + visibleHeight(athlete, config.athletes[athlete.id].body.height) - value10) / (value11 - value10));
      }
      if (ratio > -.2) {
        result2 += 3 * (1 - smoothstep(clearance * .5, clearance, lengthXZ(value8, value9)));
      }
    }
  }
  return result2;
}
function accumulateSpline(rig, points, target, index16, weight) {
  const value4 = clamp(index16, 0, points.length - 1);
  return target.addScaledVector(points[value4], 2 * weight).addScaledVector(points[clamp(2 * value4 - index16, 0, points.length - 1)], -weight);
}
function sampleSpline(rig, points, time, target) {
  const value4 = clamp(time / cameraStep, 0, points.length);
  const rounded = Math.floor(value4);
  const value5 = value4 - rounded;
  accumulateSpline(rig, points, target.set(0, 0, 0), rounded - 1, (1 - value5) ** 3 / 6);
  accumulateSpline(rig, points, target, rounded, (3 * value5 ** 3 - 6 * value5 * value5 + 4) / 6);
  return accumulateSpline(rig, points, accumulateSpline(rig, points, target, rounded + 1, (-3 * value5 ** 3 + 3 * value5 * value5 + 3 * value5 + 1) / 6), rounded + 2, value5 ** 3 / 6);
}
function smoothPath(rig, points, iterations) {
  for (let index16 = 0; index16 < iterations; index16++) {
    points = points.map((item26, index17) => accumulateSpline(rig, points, accumulateSpline(rig, points, accumulateSpline(rig, points, new Vector3(), index17 - 1, .25), index17, .5), index17 + 1, .25));
  }
  return points;
}
function orbitRadius(rig, progress) {
  return lerp(5.3, 3.4, smoothstep(.1, 1, progress)) * aspectScale(rig);
}
function orbitHeight(rig, progress, targetY) {
  return clamp(lerp(.75, 1.35, progress) + targetY * .45, .6, 5);
}
function planReplay(rig, star, config, {
  states: values2,
  head: value4,
  face: value5,
  moment: value6,
  other: value7,
  pair: value8
}) {
  const length = values2.length;
  const value9 = attackSign(teamOf(star));
  const value10 = value9 * courtDimensions.hoopX;
  const point = values2[Math.min(value6, length - 1)].athletes[star];
  const value11 = value8 || lengthXZ(value10 - point.x, point.z) < 3.2;
  rig.trail = smoothPath(rig, values2.map(state => new Vector3(state.athletes[star].x, state.athletes[star].y, state.athletes[star].z)), 2);
  rig.heads = smoothPath(rig, value4, 2);
  const items = values2.map((item26, index20) => sampleSpline(rig, rig.trail, index20 * cameraStep, new Vector3()));
  const length2 = Math.ceil(length / 2);
  const maxValue = Math.max(1, length - 1);
  let result2 = 0;
  let result3 = 0;
  const apply3 = (first, second) => {
    const ratio = first / maxValue;
    const sine = Math.sin(second);
    const cosine = Math.cos(second);
    const value14 = orbitRadius(rig, ratio);
    const point2 = items[first];
    const value15 = point2.x + sine * value14;
    const value16 = orbitHeight(rig, ratio, point2.y);
    const value17 = point2.z + cosine * value14;
    const state = values2[first];
    result2 = value5[first].x * sine + value5[first].z * cosine;
    result3 = occlusionPenalty(rig, state, config, star, value15, value16, value17, point2.x, point2.y, point2.z, 2.7, value8 ? 1 : lerp(1, 1.7, smoothstep(length - 14, length - 6, first)));
    let result6 = 2 * (Math.max(0, Math.abs(value15) - 12.9) + Math.max(0, value17 - cinematicDepth) + Math.max(0, -7.2 - value17)) + 3 * Math.max(0, .15 - cosine) + (Math.abs(value15) > 11 && Math.abs(value17) < 2.4 ? 1.5 : 0) + lerp(1, 1.8, smoothstep(value6 - 10, value6, first)) * result3 + (value8 ? .4 : lerp(.1, value11 ? 1.1 : .2, smoothstep(value6 - 9, value6 - 2, first)) + .6 * smoothstep(value6, value6 + 6, first)) * (1 - result2);
    if (value7 >= 0) {
      const point3 = state.athletes[value7];
      const dx = point3.x - point2.x;
      const dz = point3.z - point2.z;
      const value18 = lengthXZ(dx, dz);
      if (value18 > .4) {
        result6 += (value8 ? 1.2 : .4) * ((dx * sine + dz * cosine) / value18) ** 2;
      }
      if (value8) {
        result6 += occlusionPenalty(rig, state, config, value7, value15, orbitHeight(rig, ratio, 0), value17, point3.x, point3.y, point3.z, 2.7, .7);
      }
    }
    if (!value11 && first > value6 - 13 && first < value6 + 4) {
      return result6 + 2.5 * smoothstep(.75, .2, ((point2.x - value15) * (value10 - value15) - (point2.z - value17) * value17) / (value14 * lengthXZ(value10 - value15, value17)));
    }
    return result6;
  };
  const float64Array2 = new Float64Array(replayAngles);
  const float64Array3 = new Float64Array(replayAngles);
  const value12 = Array.from({
    length: length2
  }, () => new Uint8Array(replayAngles));
  const apply4 = value14 => (value14 - (replayAngles - 1) / 2) * replayAngleStep;
  for (let index16 = 0; index16 < length2; index16++) {
    for (let index17 = 0; index17 < replayAngles; index17++) {
      let result4 = index16 ? 1 / 0 : .1 * (apply4(index17) + .8 * value9) ** 2;
      if (index16) {
        for (let index18 = Math.max(0, index17 - 4); index18 <= Math.min(replayAngles - 1, index17 + 4); index18++) {
          const value13 = float64Array2[index18] + 2.5 * ((index17 - index18) * replayAngleStep) ** 2;
          if (value13 < result4) {
            result4 = value13;
            value12[index16][index17] = index18;
          }
        }
      }
      float64Array3[index17] = result4 + 4 / length2 * apply3(index16 * 2, apply4(index17));
    }
    float64Array2.set(float64Array3);
  }
  let result5 = float64Array2.indexOf(Math.min(...float64Array2));
  apply3((length2 - 1) * 2, apply4(result5));
  rig.near = value8 ? 0 : smoothstep(-.55, 0, result2) * smoothstep(1.4, .5, result3);
  const float64Array4 = new Float64Array(length2);
  for (let index19 = length2 - 1; index19 >= 0; index19--) {
    float64Array4[index19] = apply4(result5);
    result5 = value12[index19][result5];
  }
  rig.lane = smoothPath(rig, items.map((point2, index20) => {
    const value14 = lerp(float64Array4[index20 >> 1], float64Array4[Math.min(length2 - 1, index20 + 1 >> 1)], .5);
    const ratio = index20 / maxValue;
    const value15 = orbitRadius(rig, ratio);
    return new Vector3(point2.x + Math.sin(value14) * value15, orbitHeight(rig, ratio, point2.y), point2.z + Math.cos(value14) * value15);
  }), 8);
}
function followReplay(rig, pose, scene, dt) {
  const value4 = rig.cineSubject >= 0 ? rig.cineSubject : Math.max(0, scene.view.scorer);
  const value5 = rig.script ??= {
    states: [scene.view],
    head: [],
    face: [],
    moment: 0,
    other: -1,
    pair: false
  };
  const cineFresh = rig.cineFresh;
  const {
    u0,
    u1,
    w0,
    w1,
    aim
  } = rig;
  if (cineFresh) {
    rig.cineFresh = false;
    rig.gaze.set(0);
    rig.hand.set(0);
    for (const {
      athletes: {
        [value4]: item26
      }
    } of value5.states.slice(value5.face.length)) {
      value5.head.push(new Vector3(item26.x, item26.y + scene.cfg.athletes[value4].body.height * .88, item26.z));
      value5.face.push(new Vector3(Math.sin(item26.yaw), 0, Math.cos(item26.yaw)));
    }
    planReplay(rig, value4, scene.cfg, value5);
  }
  const athlete = scene.view.athletes[value4];
  const height = scene.cfg.athletes[value4].body.height;
  const point = scene.view.ball;
  const point2 = sampleSpline(rig, rig.trail, rig.cineT, rig.spot);
  const value6 = attackSign(teamOf(value4)) * courtDimensions.hoopX;
  const value7 = lengthXZ(value6 - point2.x, point2.z);
  const value8 = value5.states.length - 1;
  const value9 = point.mode === ballModes.Shot && point.from === value4 && !lensIsFinishing(athlete) ? smoothstep(.4, 1.6, point.y - athlete.y - height) * smoothstep(2.5, 5.5, value7) : 0;
  const value10 = rig.gaze.to(value9, 7, dt);
  const value11 = rig.hand.to(point.mode === ballModes.Held && point.owner === value4 ? clamp(point.y + .14 - athlete.y - height, 0, .9) : 0, 9, dt);
  const ratio = rig.cineT / cameraStep;
  const value12 = rig.near * (1 - value10) * smootherStep(saturate((ratio - value5.moment - 5) / Math.max(1, value8 - value5.moment - 7)));
  const value13 = clamp(ratio / Math.max(1, value8), 0, 1.1);
  const point3 = sampleSpline(rig, rig.lane, rig.cineT, rig.post);
  const point4 = rig.eye;
  point4.x = smoothBound(lerp(point2.x, point3.x, 1 + .3 * value10), 13, 1);
  point4.y = point3.y;
  point4.z = Math.max(-7.4, smoothMinimum(lerp(point2.z, point3.z, 1 + .3 * value10), cinematicDepth, 1));
  const dx = point2.x - point4.x;
  const dz = point2.z - point4.z;
  const value14 = lengthXZ(dx, dz);
  const apply3 = (x, y, z) => {
    const value22 = x - point4.x;
    const value23 = z - point4.z;
    const value24 = lengthXZ(value22, value23);
    return smoothstep(.2, .95, (dx * value22 + dz * value23) / (value14 * value24)) * smoothstep(1.2, .4, (y - point4.y) / value24);
  };
  const value15 = (1 - (1 - smootherStep(saturate((8.5 - value7) / 5))) * (1 - value10)) * apply3(value6, courtDimensions.rimY, 0) * (value5.pair ? 0 : 1 - value12);
  const value16 = value10 * apply3(point.x, point.y, point.z);
  point4.yaw = Math.atan2(dx, dz);
  point4.pitch = Math.atan2(point2.y + height * .5 - point4.y, value14);
  const point5 = sampleSpline(rig, rig.heads, rig.cineT, rig.brow);
  const value17 = lerp(point2.x, point5.x, value12);
  const value18 = lerp(point2.z, point5.z, value12);
  const value19 = lerp(point2.y - .12 - .42 * smoothstep(0, .6, point2.y), Math.max(point2.y - .05, point5.y - .38 * height), value12);
  const value20 = lerp(point2.y + height + .1 + value11, point5.y + .24 * height, value12);
  let result2 = 0;
  let result3 = 0;
  let result4 = 0;
  let result5 = 0;
  for (let index16 = 0; index16 < 6; index16++) {
    orientAxes(rig, point4);
    u0[0] = w0[0] = 9;
    u1[0] = w1[0] = -9;
    expandBounds(rig, point4, value17, value19, value18, .45, 1);
    expandBounds(rig, point4, value17, value20, value18, .45, 1);
    if (index16 > 2) {
      if (value5.pair) {
        const point6 = scene.view.athletes[value5.other];
        const value21 = smoothstep(4.5, 3, lengthXZ(point6.x - point2.x, point6.z - point2.z)) * smoothstep(1, 2.4, lengthXZ(point6.x - point4.x, point6.z - point4.z));
        expandBounds(rig, point4, point6.x, -.1, point6.z, .6, value21);
        expandBounds(rig, point4, point6.x, point6.y + visibleHeight(point6, height), point6.z, .6, value21);
      }
      expandBounds(rig, point4, value6, 2.9, 0, .3, value15);
      expandBounds(rig, point4, value6, 3.65, 0, .3, value15);
      expandBounds(rig, point4, point.x, point.y, point.z, .3, value16);
    }
    point4.yaw -= Math.atan((u0[0] + u1[0]) / 2);
    point4.pitch += Math.atan((w0[0] + w1[0]) / 2);
    result5 = Math.log(Math.max(lerp(.27, .19, value12), (w1[0] - w0[0]) / 2 / replayVerticalLimit, (u1[0] - u0[0]) / 2 / (.9 * rig.aspect)));
    if (index16 === 2) {
      result2 = point4.yaw;
      result3 = point4.pitch;
      result4 = result5;
    }
  }
  if (cineFresh) {
    aim[0].set(angleDelta(result2, point4.yaw));
    aim[1].set(point4.pitch - result3);
    aim[2].set(result5 - result4);
  }
  pose.x = point4.x;
  pose.y = point4.y;
  pose.z = point4.z;
  pose.yaw = result2 + aim[0].to(angleDelta(result2, point4.yaw), replayResponse, dt);
  pose.pitch = result3 + aim[1].to(point4.pitch - result3, replayResponse, dt);
  pose.roll = lerp(-.035, .02, value13) * Math.sign(value6);
  pose.fov = 2 * Math.atan(Math.exp(result4 + aim[2].to(result5 - result4, replayResponse, dt))) / radiansPerDegree;
}
function expandBounds(rig, eye, x, y, z, width, weight) {
  const {
    u0,
    u1,
    w0,
    w1
  } = rig;
  projectPoint(rig, eye, x, y, z);
  const {
    u: value4,
    w: value5
  } = rig;
  const ratio = width / rig.d;
  const apply3 = (first, second) => first > 8 ? second : lerp(first, smoothMinimum(first, second, .06), weight);
  u0[0] = apply3(u0[0], value4 - ratio);
  u1[0] = -apply3(-u1[0], -value4 - ratio);
  w0[0] = apply3(w0[0], value5);
  w1[0] = -apply3(-w1[0], -value5);
}
function winningAngle(rig, scene, teamStart, radius, height, centerX, centerZ, snap, dt) {
  const {
    blame,
    spot,
    brow
  } = rig;
  const state = scene.view;
  const ratio = (blame.length - 1) / 2;
  let result2 = 0;
  let ratio2 = 1 / 0;
  for (let index16 = 0; index16 < blame.length; index16++) {
    const value4 = (index16 - ratio) * .17;
    const sine = Math.sin(value4);
    const cosine = Math.cos(value4);
    const value5 = rig.cx.x + sine * radius;
    const value6 = rig.cz.x + cosine * radius;
    let result3 = .35 * Math.abs(value4) + 1.5 * Math.max(0, Math.abs(value5) - 12.4) + 1.2 * Math.max(0, value6 - cinematicDepth) + 1.5 * Math.max(0, centerX * sine + centerZ * cosine);
    for (let index17 = 0; index17 < teamSize; index17++) {
      const point = state.athletes[teamStart + index17];
      const point2 = rig.faces[teamStart + index17];
      const component = rig.near3.getComponent(index17);
      if (component < .01) {
        continue;
      }
      scene.bone(teamStart + index17, "head", spot);
      const value7 = value5 - spot.x;
      const value8 = height - spot.y;
      const value9 = value6 - spot.z;
      const distance = Math.hypot(value7, value8, value9);
      result3 += component * (occlusionPenalty(rig, state, scene.cfg, teamStart + index17, value5, height, value6, point.x, point.y, point.z, 2.4, 1.1) + 1.2 * (1 - (point2.x * value7 + point2.y * value8 + point2.z * value9) / distance));
      for (let index18 = teamStart; index18 < teamStart + teamSize; index18++) {
        for (const replayHand of replayHands) {
          scene.bone(index18, replayHand, brow).sub(spot);
          const ratio3 = (brow.x * value7 + brow.y * value8 + brow.z * value9) / distance;
          if (ratio3 > 0 && ratio3 < distance * .7) {
            result3 += .8 * component * (1 - smoothstep(.08, .3, Math.sqrt(Math.max(0, brow.lengthSq() - ratio3 * ratio3))));
          }
        }
      }
    }
    blame[index16] = snap ? result3 : damp(blame[index16], result3, 2, dt);
    result3 = blame[index16] + (snap ? 0 : .6 * Math.abs(value4 - rig.fan.x));
    if (result3 < ratio2) {
      ratio2 = result3;
      result2 = value4;
    }
  }
  if (snap) {
    rig.fan.set(result2);
    return result2;
  }
  return rig.fan.to(result2, 2.6, dt);
}
function winningShot(rig, pose, scene, dt) {
  const value4 = rig.cineSubject >= 0 ? rig.cineSubject : Math.max(0, scene.view.scorer);
  const value5 = teamOf(value4) * teamSize;
  const {
    athletes
  } = scene.view;
  const point = athletes[value4];
  const {
    u0,
    u1,
    w0,
    w1,
    near3,
    aim,
    eye
  } = rig;
  const cineFresh = rig.cineFresh;
  rig.cineFresh = false;
  let result2 = 0;
  let result3 = 0;
  let result4 = 0;
  let result5 = 0;
  let result6 = 0;
  let result7 = 0;
  let result8 = 0;
  for (let index16 = 0; index16 < teamSize; index16++) {
    const athlete = athletes[value5 + index16];
    const dx = athlete.x - point.x;
    const dz = athlete.z - point.z;
    const value6 = lengthXZ(dx, dz);
    const value7 = smoothstep(4.2, 1.9, value6);
    near3.setComponent(index16, value7);
    result2 += athlete.x * value7;
    result3 += athlete.z * value7;
    result4 += athlete.vx * value7;
    result5 += athlete.vz * value7;
    result8 += value7;
    if (value7 < 1) {
      result6 += dx / value6 * (1 - value7);
      result7 += dz / value6 * (1 - value7);
    }
  }
  result2 /= result8;
  result3 /= result8;
  result4 /= result8;
  result5 /= result8;
  const value8 = saturate((result8 - 1) / 1.6);
  if (cineFresh) {
    rig.cx.set(result2);
    rig.cy.set(point.y);
    rig.cz.set(result3);
    rig.cx.v = result4;
    rig.cz.v = result5;
    rig.gaze.set(value8);
  }
  rig.cx.to(result2 + result4 * .6, 5, dt);
  rig.cy.to(point.y, 6, dt);
  rig.cz.to(result3 + result5 * .6, 5, dt);
  const value9 = rig.gaze.to(value8, 4, dt);
  const value10 = saturate(rig.cineT / cinematicDuration.win);
  const value11 = 1 - Math.pow(1 - value10, 2);
  const value12 = lerp(2.9, lerp(4.8, 4, value11), value9) * aspectScale(rig);
  const value13 = winningAngle(rig, scene, value5, value12, lerp(.8, .95, value11), result6, result7, cineFresh, dt);
  eye.x = smoothBound(rig.cx.x + Math.sin(value13) * value12, 13, 1);
  eye.y = lerp(.8, .95, value11);
  eye.z = smoothMinimum(rig.cz.x + Math.cos(value13) * value12, cinematicDepth, 1);
  eye.yaw = Math.atan2(point.x - eye.x, point.z - eye.z);
  eye.pitch = .1;
  const value14 = lengthXZ(point.x - eye.x, point.z - eye.z);
  for (let index17 = 0; index17 < 2; index17++) {
    orientAxes(rig, eye);
    u0[0] = w0[0] = 9;
    u1[0] = w1[0] = -9;
    for (let index18 = 0; index18 < teamSize; index18++) {
      const point2 = athletes[value5 + (value4 - value5 + index18) % teamSize];
      const height = scene.cfg.athletes[point2.id].body.height;
      const value15 = index18 ? near3.getComponent(point2.id - value5) * smoothstep(value14 - 1.5, value14 - .7, lengthXZ(point2.x - eye.x, point2.z - eye.z)) : 1;
      expandBounds(rig, eye, point2.x, point2.y + lerp(.36 * height, -.08, value9), point2.z, .55, value15);
      expandBounds(rig, eye, point2.x, point2.y + height + lerp(.42, .62, value9), point2.z, .55, value15);
    }
    eye.yaw -= Math.atan((u0[0] + u1[0]) / 2);
    eye.pitch += Math.atan((w0[0] + w1[0]) / 2);
  }
  const angle = Math.atan2(rig.cx.x - eye.x, rig.cz.x - eye.z);
  const value16 = Math.log(Math.max((w1[0] - w0[0]) / 2 / replayVerticalLimit, (u1[0] - u0[0]) / 2 / (.95 * rig.aspect)));
  if (cineFresh) {
    aim[0].set(angleDelta(angle, eye.yaw));
    aim[1].set(eye.pitch);
    aim[2].set(value16);
  }
  pose.x = eye.x;
  pose.y = eye.y;
  pose.z = eye.z;
  pose.yaw = angle + aim[0].to(angleDelta(angle, eye.yaw), 6, dt);
  pose.pitch = aim[1].to(eye.pitch, 6, dt);
  pose.roll = .03 * (rig.cx.x > 0 ? -1 : 1) * (1 - value11);
  pose.fov = 2 * Math.atan(Math.exp(aim[2].to(value16, 6, dt))) / radiansPerDegree;
}
function blendShot(rig, pose, source, fraction) {
  const targetComponent = (point, second) => {
    const distance = Math.hypot(rig.cx.x - point.x, rig.cy.x + 1 - point.y, rig.cz.x - point.z);
    const value4 = Math.cos(point.pitch) * distance;
    if (second === 0) {
      return point.x + Math.sin(point.yaw) * value4;
    }
    if (second === 1) {
      return point.y + Math.sin(point.pitch) * distance;
    }
    return point.z + Math.cos(point.yaw) * value4;
  };
  const targetX = lerp(targetComponent(source, 0), targetComponent(pose, 0), fraction);
  const targetY = lerp(targetComponent(source, 1), targetComponent(pose, 1), fraction);
  const targetZ = lerp(targetComponent(source, 2), targetComponent(pose, 2), fraction);
  const fromLogTanHalfFov = Math.log(Math.tan(source.fov * radiansPerDegree / 2));
  lookAt(rig, pose, lerp(source.x, pose.x, fraction), lerp(source.y, pose.y, fraction * fraction), lerp(source.z, pose.z, fraction), targetX, targetY, targetZ, 2 * Math.atan(Math.exp(lerp(fromLogTanHalfFov, Math.log(Math.tan(pose.fov * radiansPerDegree / 2)), fraction))) / radiansPerDegree, pose.roll * fraction);
}

export { blendShot, followReplay, openingShot, winningShot }
