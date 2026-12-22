// Blend the neck seam and sample torso rings by azimuth. See issues 074.

import { mixBodyValue, smoothBodyStep, smoothFieldMinimum } from './fields.js'
import { blendSkinSurface } from './skin.js'

function torsoSection(body, level) {
  const {
    y
  } = body;
  if (level < .56) {
    return [mixBodyValue(y(.5), y(.752), level / .56), 0];
  }
  if (level < .84) {
    const ratio = (level - .56) / .28;
    return [mixBodyValue(y(.752), y(.792), ratio), ratio * .88];
  }
  const minValue = Math.min(1, (level - .84) / .16);
  const value = .88 * Math.pow(1 - minValue, 1.25);
  return [mixBodyValue(y(.792) + body.neckR * 1.21, y(.828) + .084 * body.h, minValue) + .012 * body.h * minValue ** 6 - body.neckR * Math.tan(value), value];
}
const skinNormalStep = .0038;
const handNormalStep = .0018;
const shoulderBlendDistance = body => mixBodyValue(.021, .0125, body.cut) * body.h;
function* blendNeckAndHead(bodyMesh, bodyPart, headMesh, headPart, body, head) {
  const {
    sc: scale,
    oy: offsetY
  } = head;
  const value = .02 * body.h;
  const ratio = value / scale;
  const apply = value3 => ratio * smoothBodyStep(-2.2, 1.2, value3);
  const apply2 = (x, y, z) => head.bind(x, y, z) + apply(z / scale) * scale;
  const apply3 = value3 => value3 > offsetY - .03 * body.h;
  blendSkinSurface(bodyMesh, bodyPart, apply2, value, apply3);
  bodyMesh.fieldNormals(bodyPart, (x, y, z) => smoothFieldMinimum(body.torso(x, y, z), apply2(x, y, z), value), .002, value3 => apply3(bodyMesh.pos[value3 * 3 + 1]));
  bodyMesh.each(bodyPart, (x, y, z, w) => {
    const ratio2 = (z - offsetY) / scale;
    const ratio3 = w / scale;
    const value3 = smoothBodyStep(3.2, 4.6, ratio2) * smoothBodyStep(-.5, 1.5, ratio3);
    if (value3 <= 0) {
      return;
    }
    const value4 = head.bind(y, z, w);
    const value5 = .1 * scale;
    const value6 = (value4 + .7 * scale) * value3;
    bodyMesh.ink[x] *= 1 - value3;
    if (value6 <= 0) {
      return;
    }
    const value7 = head.bind(y + value5, z, w) - value4;
    const value8 = head.bind(y, z + value5, w) - value4;
    const value9 = head.bind(y, z, w + value5) - value4;
    const ratio4 = value6 / (Math.hypot(value7, value8, value9) || 1);
    const value10 = x * 3;
    bodyMesh.pos[value10] -= value7 * ratio4;
    bodyMesh.pos[value10 + 1] -= value8 * ratio4;
    bodyMesh.pos[value10 + 2] -= value9 * ratio4;
  });
  yield;
  const apply4 = (x, y, z) => body.torso(x * scale, y * scale + offsetY, z * scale) / scale + apply(z);
  const apply5 = value3 => value3 < 10;
  blendSkinSurface(headMesh, headPart, apply4, ratio, apply5);
  const values = headMesh.nrm;
  const value2 = values.slice(headPart.v0 * 3, headPart.v1 * 3);
  const float32Array = new Float32Array(headPart.v1 - headPart.v0);
  headMesh.each(headPart, (x, y, z, w) => {
    if (apply5(z)) {
      float32Array[x - headPart.v0] = smoothBodyStep(ratio * 1.1, ratio * .35, apply4(y, z, w));
    }
  });
  headMesh.fieldNormals(headPart, (x, y, z) => smoothFieldMinimum(head.skull(x, y, z), apply4(x, y, z), ratio), .15, value3 => float32Array[value3 - headPart.v0] > 0);
  headMesh.each(headPart, value3 => {
    const value4 = float32Array[value3 - headPart.v0];
    const value5 = value3 * 3;
    const value6 = (value3 - headPart.v0) * 3;
    if (value4 <= 0) {
      return;
    }
    const value7 = mixBodyValue(value2[value6], values[value5], value4);
    const value8 = mixBodyValue(value2[value6 + 1], values[value5 + 1], value4);
    const value9 = mixBodyValue(value2[value6 + 2], values[value5 + 2], value4);
    const ratio2 = 1 / (Math.hypot(value7, value8, value9) || 1);
    values[value5] = value7 * ratio2;
    values[value5 + 1] = value8 * ratio2;
    values[value5 + 2] = value9 * ratio2;
  });
}
const torsoAzimuth = (column, columns) => -Math.PI / 2 + column / columns * Math.PI * 2;
const shoulderNeckFlex = 9;

export { blendNeckAndHead, handNormalStep, shoulderBlendDistance, shoulderNeckFlex, skinNormalStep, torsoAzimuth, torsoSection }
