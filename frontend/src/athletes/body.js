// Build torso, arm and leg skin with shoulder blending and glove tint. See issues 074.

import { clampBodyValue, distributeByDensity, mixBodyValue, sampleSurfaceRadii, smoothBodyFalloff, smoothBodyStep, smoothFieldMinimum } from './fields.js'
import { raisedArmFlex, rightFlexFlag, shoulderFlex } from './flex.js'
import { handNormalStep, shoulderBlendDistance, shoulderNeckFlex, skinNormalStep, torsoAzimuth, torsoSection } from './neck.js'
import { athleteBoneIndex, helperBoneIndex } from './skeleton.js'
import { bindArmAngle } from './rig.js'
import { limbWeightFraction } from './mesh.js'
import { blendRadialNormals, blendSkinSurface, shadeFinger, shadeSurfaceCurvature, tintPalm, tintSkinCrease } from './skin.js'
import { palmBlendFactor, writePalmWeights } from './fingers.js'
import { Color } from 'three'

const shoulderMask = (height, y, z, falloff = .012) => smoothBodyStep(-falloff * height, .012 * height, y) * smoothBodyStep(.046 * height, .014 * height, Math.abs(z + .004 * height));
const shoulderBulge = (height, span, y, z, end) => .038 * height * mixBodyValue(clampBodyValue((span - .26) / .68, 0, 1), smoothBodyStep(.26, .94, span), .4) * smoothBodyStep(end + .18, end, span) * shoulderMask(height, y, z, .022) * smoothBodyStep(.1 * height, .04 * height, y);
const makeShoulderField = body => (value, value2, value3, value4, value5) => {
  const {
    h: body2,
    d: body3
  } = body;
  const value6 = value < 0 ? -1 : 1;
  const ratio = Math.abs(value) / body3.shoulderHalf;
  const value7 = value2 - body3.shoulderY;
  const value8 = body.work(value, value2, value3, value4, value5);
  const value9 = shoulderBulge(body2, ratio, value7, value3, 1.04);
  const value10 = .02 * body2 * smoothBodyStep(.98, 1.14, ratio) * shoulderMask(body2, value7, value3);
  const value11 = value4[4] && value4[3] % rightFlexFlag === raisedArmFlex;
  if (value9 > Math.max(value10, Math.abs(value8))) {
    value4[0] = -.2 * value6;
    value4[1] = .98;
    value4[2] = 0;
    value4[3] = shoulderNeckFlex + (value6 < 0 ? rightFlexFlag : 0);
    value4[4] = 1;
    value4[5] = 0;
    return value9;
  }
  if (!value11 && value10 <= Math.abs(value8)) {
    return value8;
  }
  const value12 = value11 ? value8 * mixBodyValue(1, .7, smoothBodyStep(-.01 * body2, .03 * body2, value3)) : 0;
  const value13 = value12 * value4[0] * value6 - value10;
  const value14 = value12 * value4[1];
  const distance = Math.hypot(value13, value14);
  if (distance < 1e-6) {
    return 0;
  }
  value4[0] = value13 / distance * value6;
  value4[1] = value14 / distance;
  value4[2] = 0;
  value4[3] = raisedArmFlex + (value6 < 0 ? rightFlexFlag : 0);
  value4[4] = 1;
  value4[5] = 0;
  return distance;
};
const shoulderBlendAxes = [0, .8, 1.6].map(item => [Math.cos(item), Math.sin(item)]);
const shoulderHelpers = new Set([helperBoneIndex.shoL, helperBoneIndex.shoR]);
const pelvisHelpers = new Set([athleteBoneIndex.hips, athleteBoneIndex.spine, athleteBoneIndex.chest, athleteBoneIndex.neck, athleteBoneIndex.head, athleteBoneIndex.clavL, athleteBoneIndex.clavR, helperBoneIndex.girL, helperBoneIndex.girR]);
const makeShoulderBlend = (body, extension = 0) => (value, value2, value3, value4, value5) => {
  const {
    h: body2,
    d: body3
  } = body;
  const value6 = value < 0 ? -1 : 1;
  const value7 = Math.abs(value) - body3.shoulderHalf;
  const value8 = value2 - body3.shoulderY;
  if (Math.abs(value3) > .05 * body2 || value7 < -.74 * body3.shoulderHalf || value7 * value7 + value8 * value8 > .02 * body2 * body2) {
    return 0;
  }
  let result = 0;
  let result2 = 0;
  for (let index = 0; index < 8; index += 2) {
    const shoulderBlendAxe = shoulderBlendAxes[pelvisHelpers.has(value4[index]) ? 0 : shoulderHelpers.has(value4[index]) ? 1 : 2];
    result += value4[index + 1] * shoulderBlendAxe[0];
    result2 += value4[index + 1] * shoulderBlendAxe[1];
  }
  const value9 = shoulderBulge(body2, (value7 * result - value8 * result2) / body3.shoulderHalf + 1, value7 * result2 + value8 * result, value3, 1.04 + extension * result2);
  if (value9 < 1e-4) {
    return 0;
  }
  const value10 = result * result + result2 * result2;
  const ratio = value9 * (.98 * result2 - .2 * result) / value10;
  const ratio2 = value9 * (.98 * result + .2 * result2) / value10;
  const distance = Math.hypot(ratio, ratio2);
  value5[0] = ratio / distance * value6;
  value5[1] = ratio2 / distance;
  value5[2] = 0;
  value5[3] = shoulderNeckFlex + (value6 < 0 ? rightFlexFlag : 0);
  value5[4] = 1;
  value5[5] = 0;
  return distance;
};
const shoulderArmShift = (amount, flex) => flex[3] % rightFlexFlag === shoulderFlex ? amount * ((flex[3] > rightFlexFlag ? -flex[0] : flex[0]) * Math.cos(bindArmAngle) + flex[1] * Math.sin(bindArmAngle)) : 0;
function applyShoulderFlex(mesh, part, body, sample) {
  const blend = makeShoulderBlend(body);
  const weights = new Float64Array(8);
  const response = new Float64Array(6);
  const offset = new Float64Array(3);
  mesh.each(part, (x, y, z, w) => {
    for (let index = 0; index < 4; index++) {
      weights[index * 2] = mesh.si[x * 4 + index];
      weights[index * 2 + 1] = mesh.sw[x * 4 + index];
    }
    sample(y, z, w, offset);
    const value = blend(offset[0], offset[1], offset[2], weights, response) - .0018 * body.h;
    if (value < .004) {
      return;
    }
    const value2 = response[0] * value;
    const value3 = response[1] * value;
    const value4 = response[3];
    mesh.gives.set(x, [value2, value3, shoulderArmShift(body.work(offset[0], offset[1], offset[2], response), response) * limbWeightFraction(weights), value4, 0, 0, 0]);
  });
}
function* buildTorsoMesh(mesh, body, weights, detail, callback, clearance, patch) {
  const columns = [16, 24, 34, 56][detail];
  const rows = [13, 18, 26, 44][detail];
  const levels = distributeByDensity(rows, 0, 1, value4 => 1 + .8 * smoothBodyFalloff(value4, .86, .2));
  const apply = (x, y, z) => {
    const [value4, value5] = torsoSection(body, levels[x]);
    const value6 = torsoAzimuth(y, columns);
    const cosine = Math.cos(value5);
    z[0] = 0;
    z[1] = value4;
    z[2] = -.006 * body.h * smoothBodyStep(.7, 1, levels[x]);
    z[3] = Math.sin(value6) * cosine;
    z[4] = Math.sin(value5);
    z[5] = Math.cos(value6) * cosine;
  };
  const value = sampleSurfaceRadii(body.torso, rows, columns, apply, .1, .32);
  const float64Array = new Float64Array(6);
  const value2 = mesh.grid(rows, columns, (x, y, z) => {
    apply(x, y, float64Array);
    const value4 = value[x * (columns + 1) + y];
    z[0] = float64Array[0] + float64Array[3] * value4;
    z[1] = float64Array[1] + float64Array[4] * value4;
    z[2] = float64Array[2] + float64Array[5] * value4;
  });
  mesh.work = makeShoulderField(body);
  yield;
  const value3 = shoulderBlendDistance(body);
  const apply2 = value4 => value4 > body.y(.68);
  mesh.fieldNormals(value2, body.torso, skinNormalStep);
  yield;
  blendSkinSurface(mesh, value2, body.armB, value3, apply2, .1, [0, 1, 0]);
  mesh.fieldNormals(value2, (x, y, z) => smoothFieldMinimum(body.torso(x, y, z), body.armB(x, y, z), value3), skinNormalStep, value4 => apply2(mesh.pos[value4 * 3 + 1]));
  yield;
  mesh.each(value2, (x, y, z, w) => {
    const value4 = body.h;
    const value5 = x * 3;
    const nrm = mesh.nrm;
    const value6 = w - mixBodyValue(-.012 * value4, .009 * value4, (z - body.y(.812)) / (.11 * value4));
    const value7 = Math.hypot(y, value6) || 1;
    const value8 = mixBodyValue(.66, .9, body.flesh) * smoothBodyStep(body.y(.782), body.y(.808), z) * smoothBodyStep(body.neckR * 1.75, body.neckR * 1.2, Math.abs(y)) * smoothBodyStep(-.9 * body.neckR, -.1 * body.neckR, value6);
    if (value8 <= 0) {
      return;
    }
    const value9 = mixBodyValue(nrm[value5 + 1], .04, value8);
    const ratio = Math.sqrt(1 - value9 * value9) / value7;
    const value10 = mixBodyValue(nrm[value5], y * ratio, value8);
    const value11 = mixBodyValue(nrm[value5 + 2], value6 * ratio, value8);
    const ratio2 = 1 / (Math.hypot(value10, value9, value11) || 1);
    nrm[value5] = value10 * ratio2;
    nrm[value5 + 1] = value9 * ratio2;
    nrm[value5 + 2] = value11 * ratio2;
  });
  mesh.each(value2, (x, y, z, w) => {
    const value4 = body.h;
    const value5 = x * 3;
    const nrm = mesh.nrm;
    const value6 = mixBodyValue(-.0145, -.002, Math.abs(y) / body.d.shoulderHalf) * value4;
    const value7 = .9 * smoothBodyStep(body.y(.77), body.y(.785), z) * smoothBodyStep(.002 * value4, .009 * value4, w - value6) * smoothBodyStep(.25, .65, nrm[value5 + 1]);
    if (value7) {
      const value8 = Math.max(nrm[value5 + 2], 0) + value7;
      const distance = Math.hypot(nrm[value5], nrm[value5 + 1], value8);
      mesh.smo[value5] = nrm[value5] / distance;
      mesh.smo[value5 + 1] = nrm[value5 + 1] / distance;
      mesh.smo[value5 + 2] = value8 / distance;
    }
  });
  mesh.weigh(value2, weights.torso(0));
  applyShoulderFlex(mesh, value2, body, (x, y, z, w) => {
    w[0] = x;
    w[1] = y;
    w[2] = z;
  });
  if (patch) {
    mesh.map(value2, patch, (item, index, item2, item3, item4) => {
      const value4 = item - value2.v0;
      item4[0] = value4 % (columns + 1) / columns * patch.w;
      item4[1] = levels[Math.floor(value4 / (columns + 1))] * patch.h;
    });
  }
  const uint8Array = new Uint8Array(value2.v1 - value2.v0);
  mesh.each(value2, (x, y, z, w) => {
    const value4 = x - value2.v0;
    uint8Array[value4] = callback(levels[Math.floor(value4 / (columns + 1))], torsoAzimuth(value4 % (columns + 1), columns), y, z, w) ? 1 : 0;
  });
  mesh.cull(value2, value4 => uint8Array[value4 - value2.v0] === 1);
  yield;
  shadeSurfaceCurvature(mesh, value2, body.torso, body.h, (first, second) => uint8Array[first - value2.v0] ? 0 : .8 * smoothBodyStep(body.y(.778), body.y(.742), second));
  mesh.each(value2, (x, y, z, w) => {
    const value4 = x - value2.v0;
    const value5 = x * 3;
    const value6 = clearance(levels[Math.floor(value4 / (columns + 1))], torsoAzimuth(value4 % (columns + 1), columns), y, z, w);
    for (let index = 0; index < 3; index++) {
      mesh.pos[value5 + index] -= mesh.nrm[value5 + index] * value6;
    }
    mesh.lie[x] = 4 * value6;
  });
  return value2;
}
const armToPalmLength = body => body.d.upperArm + body.d.foreArm + body.d.palm + .0055 * body.h;
function* buildArmMesh(mesh, body, weights, detail, patch, sleeveLength, handPatch) {
  const bare = sleeveLength < 0;
  const start = bare ? -.03 * body.h : sleeveLength;
  const columns = [8, 12, 18, 30][detail];
  const {
    upperArm,
    foreArm,
    palm
  } = body.d;
  const height = body.h;
  const reach = armToPalmLength(body);
  const wristY = -(upperArm + foreArm);
  const rows = Math.max(6, Math.round([13, 19, 28, 52][detail] * ((reach - start) / reach)));
  const levels = distributeByDensity(rows, reach, start, value7 => 1 + 1.1 * smoothBodyFalloff(value7, upperArm, .05 * height) + .8 * smoothBodyFalloff(value7, upperArm + foreArm, .03 * height) + 1.5 * smoothBodyStep(upperArm + foreArm, upperArm + foreArm + .02 * height, value7) + 1.2 * smoothBodyFalloff(value7, reach, .014 * height) + .4 * smoothBodyFalloff(value7, 0, .05 * height), upperArm + .004 * height);
  const float64Array = new Float64Array(3);
  const apply = (x, y, z) => {
    body.armOut(x, y, z, float64Array);
    return body.torso(float64Array[0], float64Array[1], float64Array[2]);
  };
  const value = .009 * height;
  const value2 = shoulderBlendDistance(body);
  const apply2 = (x, y, z) => y < -(upperArm + foreArm) + .03 * height ? smoothFieldMinimum(body.arm(x, y, z), body.palm(x, y, z), value) : body.arm(x, y, z);
  const apply3 = value7 => mixBodyValue(1, .52, smoothBodyStep(upperArm + foreArm * .7, upperArm + foreArm + palm * .2, value7));
  const apply4 = (x, y, z) => {
    const level = levels[x];
    const value7 = -Math.PI / 2 + y / columns * Math.PI * 2;
    if (level < 0) {
      const value8 = level / start * Math.PI * .5;
      const cosine = Math.cos(value8);
      z[0] = z[1] = z[2] = 0;
      z[3] = Math.sin(value7) * cosine;
      z[4] = Math.sin(value8);
      z[5] = Math.cos(value7) * cosine;
      return;
    }
    const value9 = apply3(level);
    const value10 = Math.sin(value7) * value9;
    const cosine2 = Math.cos(value7);
    const distance = Math.hypot(value10, cosine2);
    z[0] = .0015 * height * smoothBodyStep(upperArm + foreArm, upperArm + foreArm + palm * .3, level);
    z[1] = -level;
    z[2] = 0;
    z[3] = value10 / distance;
    z[4] = 0;
    z[5] = cosine2 / distance;
  };
  const value3 = sampleSurfaceRadii(apply2, rows, columns, apply4, .03 * height, .1 * height);
  const float64Array2 = new Float64Array(6);
  const value4 = mesh.grid(rows, columns, (x, y, z) => {
    apply4(x, y, float64Array2);
    const value7 = x === 0 ? value3[columns + 1 + y] * .45 : value3[x * (columns + 1) + y];
    z[0] = float64Array2[0] + float64Array2[3] * value7;
    z[1] = float64Array2[1] + float64Array2[4] * value7;
    z[2] = float64Array2[2] + float64Array2[5] * value7;
  });
  const v1 = mesh.vtx(.0012 * height, -reach - .0015 * height, 0, 0, -1, 0);
  for (let index = 0; index < columns; index++) {
    mesh.tri(v1, value4.v0 + index + 1, value4.v0 + index);
  }
  mesh.end(value4);
  yield;
  const options2 = {
    ...value4,
    v1
  };
  const apply5 = value7 => value7 > -.11 * height;
  mesh.fieldNormals(options2, apply2, skinNormalStep);
  if (bare) {
    blendSkinSurface(mesh, options2, apply, value2, apply5, .1, [Math.sin(bindArmAngle), Math.cos(bindArmAngle), 0]);
    mesh.fieldNormals(options2, (x, y, z) => smoothFieldMinimum(body.arm(x, y, z), apply(x, y, z), value2), skinNormalStep, value7 => apply5(mesh.pos[value7 * 3 + 1]));
  }
  yield;
  const value5 = palmBlendFactor * height;
  const apply6 = (x, y, z) => {
    let result = 1;
    for (const item of body.hand) {
      result = Math.min(result, item.arm(x, y, z));
    }
    return result;
  };
  const apply7 = value7 => value7 < wristY - .15 * palm;
  blendSkinSurface(mesh, options2, apply6, value5, apply7, .09);
  mesh.fieldNormals(options2, (x, y, z) => smoothFieldMinimum(apply2(x, y, z), apply6(x, y, z), value5), handNormalStep, value7 => apply7(mesh.pos[value7 * 3 + 1]));
  yield;
  blendRadialNormals(mesh, options2, value7 => [0, apply3(-value7), .75 * smoothBodyStep(0, .03 * height, -value7)]);
  shadeSurfaceCurvature(mesh, options2, apply2, height, (first, second) => smoothBodyStep(wristY - .62 * palm, wristY - .2 * palm, second) * (1 - smoothBodyStep(.2, -.3, mesh.nrm[first * 3]) * smoothBodyStep(wristY + .03 * height, wristY + .012 * height, second)));
  mesh.each(value4, (x, y, z, w) => {
    const value7 = smoothBodyStep(wristY + .012 * height, wristY - .008 * height, z);
    if (!value7) {
      return;
    }
    const value8 = smoothBodyStep(.35, -.3, mesh.nrm[x * 3]) * value7;
    tintPalm(mesh, x, value8, 0, handPatch);
    mesh.srf[x * 3] *= 1 - value7;
    mesh.srf[x * 3 + 2] += .09 * value8 * smoothBodyStep(.018 * height, .012 * height, Math.abs(w));
    tintSkinCrease(mesh, x, .3 * smoothBodyStep(.008 * height, .001 * height, body.hand[4].arm(y, z, w)) * smoothBodyStep(-.35, .3, -mesh.nrm[x * 3 + 1]));
    if (z > wristY - .7 * palm) {
      return;
    }
    let result = 1;
    let result2 = 1;
    for (const item of body.hand) {
      if (!item.thumb) {
        const value9 = item.arm(y, z, w);
        if (value9 < result) {
          result2 = result;
          result = value9;
        } else {
          if (value9 < result2) {
            result2 = value9;
          }
        }
      }
    }
    shadeFinger(mesh, x, smoothBodyStep(.0042 * height, 4e-4 * height, result2));
  });
  yield;
  const float32Array = new Float32Array(8);
  const float32Array2 = new Float32Array(8);
  const callback = weights.torso(0);
  mesh.each(value4, (x, y, z, w) => {
    if (apply7(z)) {
      writePalmWeights(body, y, z, w, float32Array);
    } else {
      weights.arm(-z, 1, float32Array);
    }
    for (let index2 = 0; index2 < 4; index2++) {
      mesh.si[x * 4 + index2] = float32Array[index2 * 2];
      mesh.sw[x * 4 + index2] = float32Array[index2 * 2 + 1];
    }
    const value7 = Math.hypot(y, w) || 1;
    const value8 = bare ? Math.max(smoothBodyStep(-.2, .7, -y / value7), .92 * smoothBodyStep(0, .85, -w / value7)) * smoothBodyStep(.075 * height, .006 * height, -z) : 0;
    const value9 = bare ? (1 - value8) * smoothBodyStep(.026 * height, -.012 * height, -z) * smoothBodyStep(-.1, .5, y / value7) : 0;
    if (value8 + value9 <= 0) {
      return;
    }
    body.armOut(y, z, w, float64Array);
    callback(float64Array[0], float64Array[1], float64Array[2], float32Array2);
    const lookup = new Map([[helperBoneIndex.girL, value9]]);
    for (let index3 = 0; index3 < 4; index3++) {
      for (const [item, item2] of [[float32Array, 1 - value8 - value9], [float32Array2, value8]]) {
        lookup.set(item[index3 * 2], (lookup.get(item[index3 * 2]) ?? 0) + item[index3 * 2 + 1] * item2);
      }
    }
    const value10 = [...lookup].sort((left, right) => right[1] - left[1]);
    for (let index4 = 0; index4 < 4; index4++) {
      mesh.si[x * 4 + index4] = value10[index4]?.[0] ?? 0;
      mesh.sw[x * 4 + index4] = value10[index4]?.[1] ?? 0;
    }
  });
  if (bare) {
    applyShoulderFlex(mesh, value4, body, body.armOut);
  }
  if (patch) {
    const value6 = columns + 1;
    mesh.map(value4, patch, (item, index2, item2, item3, item4) => {
      const value7 = item === v1 ? columns / 2 : (item - value4.v0) % value6;
      item4[0] = value7 / columns * patch.w;
      item4[1] = clampBodyValue(reach + item2, 0, patch.h);
    });
  }
  return value4;
}
function tintGlove(mesh, part, coverage, skinColor, gloveColor) {
  const skin = new Color(skinColor);
  const glove = new Color(gloveColor);
  const tint = [glove.r / Math.max(skin.r, .001), glove.g / Math.max(skin.g, .001), glove.b / Math.max(skin.b, .001)];
  mesh.each(part, value => {
    const value2 = coverage[value - part.v0];
    const value3 = value * 3;
    for (let index = 0; index < 3; index++) {
      mesh.col[value3 + index] *= mixBodyValue(1, tint[index], value2);
    }
    mesh.srf[value3 + 2] *= 1 - value2;
  });
}
function* buildLegMesh(mesh, body, weights, detail, patch, start, end, hem, opening) {
  const columns = [8, 12, 16, 30][detail];
  const height = body.h;
  const {
    thigh,
    shin
  } = body.d;
  const callback = mesh.work ?? body.work;
  if (end < thigh + .5 * shin) {
    mesh.work = (x, y, z, w) => x < 0 && y < body.y(.505) - thigh * .96 ? w[5] = 0 : callback(x, y, z, w);
  }
  const maxValue = Math.max(5, Math.round([8, 13, 22, 38][detail] * ((end - start) / (shin + thigh * .5))));
  const value = distributeByDensity(maxValue, end, start, value4 => 1 + 1.3 * smoothBodyFalloff(value4, thigh, .05 * height) + .5 * smoothBodyFalloff(value4, thigh + shin, .04 * height), thigh);
  const apply = (x, y, z) => {
    const value4 = -Math.PI / 2 + y / columns * Math.PI * 2;
    z[0] = 0;
    z[1] = -value[x];
    z[2] = -.004 * height * smoothBodyFalloff(value[x], thigh + shin * .28, shin * .5);
    z[3] = Math.sin(value4);
    z[4] = 0;
    z[5] = Math.cos(value4);
  };
  const value2 = sampleSurfaceRadii(body.leg, maxValue, columns, apply, .03 * height, .09 * height);
  const float64Array = new Float64Array(6);
  const value3 = mesh.grid(maxValue, columns, (x, y, z) => {
    apply(x, y, float64Array);
    const value4 = value2[x * (columns + 1) + y] - .018 * height * smoothBodyStep(hem - .002 * height, hem - .032 * height, value[x]) + (.0011 + .0016 * body.flesh) * height * smoothBodyFalloff(value[x], end - .013 * height, .012 * height) - .0066 * height * smoothBodyStep(thigh - .045 * height, thigh - .012 * height, value[x]) * smoothBodyStep(hem + opening - .002 * height, hem + opening - .014 * height, value[x]);
    z[0] = float64Array[0] + float64Array[3] * value4;
    z[1] = float64Array[1];
    z[2] = float64Array[2] + float64Array[5] * value4;
  });
  yield;
  mesh.fieldNormals(value3, body.leg, skinNormalStep);
  yield;
  shadeSurfaceCurvature(mesh, value3, body.leg, height, (first, second) => 1 - .85 * smoothBodyFalloff(-second, thigh + .008 * height, .05 * height));
  blendRadialNormals(mesh, value3, value4 => [-.004 * height * smoothBodyFalloff(-value4, thigh + shin * .28, shin * .5), 1, .75]);
  if (patch) {
    mesh.map(value3, patch, (item, index, item2, item3, item4) => {
      item4[0] = (item - value3.v0) % (columns + 1) / columns * patch.w;
      item4[1] = end + item2;
    });
  }
  const float32Array = new Float32Array(8);
  mesh.each(value3, (x, y, z) => {
    weights.leg(-z, 1, float32Array);
    for (let index = 0; index < 4; index++) {
      mesh.si[x * 4 + index] = float32Array[index * 2];
      mesh.sw[x * 4 + index] = float32Array[index * 2 + 1];
    }
  });
  return value3;
}

export { armToPalmLength, buildArmMesh, buildLegMesh, buildTorsoMesh, makeShoulderBlend, makeShoulderField, shoulderArmShift, tintGlove }
