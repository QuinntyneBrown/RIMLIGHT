// Clothing and footwear generation. See issues 075.

import { AppearanceRandom, CubicProfile, colorBrightness, proportionsHelper1, proportionsHelper12, proportionsHelper13, proportionsHelper2, proportionsHelper23, proportionsHelper24, proportionsHelper27, proportionsHelper28, proportionsHelper29, proportionsHelper3, proportionsHelper30, proportionsHelper31, proportionsHelper4, proportionsHelper5, proportionsHelper6, proportionsHelper7, proportionsHelper8, proportionsLimit12, proportionsLimit13, proportionsLimit15, proportionsLimit16, proportionsLimit18, proportionsLimit19, proportionsLimit21, proportionsSettings2, shadeColor } from './proportions.js'
import { FeaturesController3, featuresHelper100, featuresHelper56, featuresHelper69, featuresHelper72, featuresHelper73, featuresHelper74, featuresHelper75, featuresHelper76, featuresHelper80, featuresHelper81, featuresHelper84, featuresHelper85, featuresHelper86, featuresHelper87, featuresHelper88, featuresHelper89, featuresHelper90, featuresHelper93, featuresHelper97, featuresHelper98, featuresLimit10, featuresLimit11, featuresLimit12, featuresLimit13, featuresSettings7 } from './features.js'
import { facesHelper5, facesSettings3, facesValue1 } from './faces.js'
import { bindArmAngle, bindLegAngle } from './rig.js'
import { skeletonHelper3, skeletonHelper6, skeletonHelper8 } from './skeleton.js'
import { Color, Vector3 } from 'three'
import clothingSettings1 from '../data/athletes/clothing/clothingSettings1.json' with {type:'json'}
import clothingSettings5 from '../data/athletes/clothing/clothingSettings5.json' with {type:'json'}
import clothingSettings7 from '../data/athletes/clothing/clothingSettings7.json' with {type:'json'}
import clothingSettings9 from '../data/athletes/clothing/clothingSettings9.json' with {type:'json'}

const clothingHelper1 = (x, y, z, w = .012) => proportionsHelper6(-w * x, .012 * x, y) * proportionsHelper6(.046 * x, .014 * x, Math.abs(z + .004 * x));
const clothingHelper2 = (value, value2, value3, value4, value5) => .038 * value * proportionsHelper5(proportionsHelper3((value2 - .26) / .68, 0, 1), proportionsHelper6(.26, .94, value2), .4) * proportionsHelper6(value5 + .18, value5, value2) * clothingHelper1(value, value3, value4, .022) * proportionsHelper6(.1 * value, .04 * value, value3);
const clothingHelper3 = value => (value2, value3, value4, value5, value6) => {
  const {
    h: value7,
    d: value8
  } = value;
  const value9 = value2 < 0 ? -1 : 1;
  const ratio = Math.abs(value2) / value8.shoulderHalf;
  const value10 = value3 - value8.shoulderY;
  const value11 = value.work(value2, value3, value4, value5, value6);
  const value12 = clothingHelper2(value7, ratio, value10, value4, 1.04);
  const value13 = .02 * value7 * proportionsHelper6(.98, 1.14, ratio) * clothingHelper1(value7, value10, value4);
  const value14 = value5[4] && value5[3] % proportionsLimit19 === proportionsLimit18;
  if (value12 > Math.max(value13, Math.abs(value11))) {
    value5[0] = -.2 * value9;
    value5[1] = .98;
    value5[2] = 0;
    value5[3] = featuresLimit13 + (value9 < 0 ? proportionsLimit19 : 0);
    value5[4] = 1;
    value5[5] = 0;
    return value12;
  }
  if (!value14 && value13 <= Math.abs(value11)) {
    return value11;
  }
  const value15 = value14 ? value11 * proportionsHelper5(1, .7, proportionsHelper6(-.01 * value7, .03 * value7, value4)) : 0;
  const value16 = value15 * value5[0] * value9 - value13;
  const value17 = value15 * value5[1];
  const distance = Math.hypot(value16, value17);
  if (distance < 1e-6) {
    return 0;
  }
  value5[0] = value16 / distance * value9;
  value5[1] = value17 / distance;
  value5[2] = 0;
  value5[3] = proportionsLimit18 + (value9 < 0 ? proportionsLimit19 : 0);
  value5[4] = 1;
  value5[5] = 0;
  return distance;
};
const clothingResult1 = [0, .8, 1.6].map(item => [Math.cos(item), Math.sin(item)]);
const clothingObject1 = new Set([facesSettings3.shoL, facesSettings3.shoR]);
const clothingObject2 = new Set([facesValue1.hips, facesValue1.spine, facesValue1.chest, facesValue1.neck, facesValue1.head, facesValue1.clavL, facesValue1.clavR, facesSettings3.girL, facesSettings3.girR]);
const clothingHelper4 = (first, second = 0) => (value, value2, value3, value4, value5) => {
  const {
    h: first2,
    d: first3
  } = first;
  const value6 = value < 0 ? -1 : 1;
  const value7 = Math.abs(value) - first3.shoulderHalf;
  const value8 = value2 - first3.shoulderY;
  if (Math.abs(value3) > .05 * first2 || value7 < -.74 * first3.shoulderHalf || value7 * value7 + value8 * value8 > .02 * first2 * first2) {
    return 0;
  }
  let result = 0;
  let result2 = 0;
  for (let index = 0; index < 8; index += 2) {
    const value9 = clothingResult1[clothingObject2.has(value4[index]) ? 0 : clothingObject1.has(value4[index]) ? 1 : 2];
    result += value4[index + 1] * value9[0];
    result2 += value4[index + 1] * value9[1];
  }
  const value10 = clothingHelper2(first2, (value7 * result - value8 * result2) / first3.shoulderHalf + 1, value7 * result2 + value8 * result, value3, 1.04 + second * result2);
  if (value10 < 1e-4) {
    return 0;
  }
  const value11 = result * result + result2 * result2;
  const ratio = value10 * (.98 * result2 - .2 * result) / value11;
  const ratio2 = value10 * (.98 * result + .2 * result2) / value11;
  const distance = Math.hypot(ratio, ratio2);
  value5[0] = ratio / distance * value6;
  value5[1] = ratio2 / distance;
  value5[2] = 0;
  value5[3] = featuresLimit13 + (value6 < 0 ? proportionsLimit19 : 0);
  value5[4] = 1;
  value5[5] = 0;
  return distance;
};
const clothingHelper5 = (first, second) => second[3] % proportionsLimit19 === proportionsLimit12 ? first * ((second[3] > proportionsLimit19 ? -second[0] : second[0]) * Math.cos(bindArmAngle) + second[1] * Math.sin(bindArmAngle)) : 0;
function clothingHelper6(x, y, z, callback) {
  const callback2 = clothingHelper4(z);
  const float64Array = new Float64Array(8);
  const float64Array2 = new Float64Array(6);
  const float64Array3 = new Float64Array(3);
  x.each(y, (x2, y2, z2, w) => {
    for (let index = 0; index < 4; index++) {
      float64Array[index * 2] = x.si[x2 * 4 + index];
      float64Array[index * 2 + 1] = x.sw[x2 * 4 + index];
    }
    callback(y2, z2, w, float64Array3);
    const value = callback2(float64Array3[0], float64Array3[1], float64Array3[2], float64Array, float64Array2) - .0018 * z.h;
    if (value < .004) {
      return;
    }
    const value2 = float64Array2[0] * value;
    const value3 = float64Array2[1] * value;
    const value4 = float64Array2[3];
    x.gives.set(x2, [value2, value3, clothingHelper5(z.work(float64Array3[0], float64Array3[1], float64Array3[2], float64Array2), float64Array2) * skeletonHelper6(float64Array), value4, 0, 0, 0]);
  });
}
function* clothingHelper7(items, value, value2, value3, callback, callback2, value4) {
  const value5 = [16, 24, 34, 56][value3];
  const value6 = [13, 18, 26, 44][value3];
  const value7 = proportionsHelper13(value6, 0, 1, value11 => 1 + .8 * proportionsHelper7(value11, .86, .2));
  const apply = (x, y, z) => {
    const [value11, value12] = featuresHelper97(value, value7[x]);
    const value13 = featuresHelper100(y, value5);
    const cosine = Math.cos(value12);
    z[0] = 0;
    z[1] = value11;
    z[2] = -.006 * value.h * proportionsHelper6(.7, 1, value7[x]);
    z[3] = Math.sin(value13) * cosine;
    z[4] = Math.sin(value12);
    z[5] = Math.cos(value13) * cosine;
  };
  const value8 = proportionsHelper12(value.torso, value6, value5, apply, .1, .32);
  const float64Array = new Float64Array(6);
  const value9 = items.grid(value6, value5, (x, y, z) => {
    apply(x, y, float64Array);
    const value11 = value8[x * (value5 + 1) + y];
    z[0] = float64Array[0] + float64Array[3] * value11;
    z[1] = float64Array[1] + float64Array[4] * value11;
    z[2] = float64Array[2] + float64Array[5] * value11;
  });
  items.work = clothingHelper3(value);
  yield;
  const value10 = featuresHelper98(value);
  const apply2 = value11 => value11 > value.y(.68);
  items.fieldNormals(value9, value.torso, featuresLimit11);
  yield;
  featuresHelper89(items, value9, value.armB, value10, apply2, .1, [0, 1, 0]);
  items.fieldNormals(value9, (x, y, z) => proportionsHelper8(value.torso(x, y, z), value.armB(x, y, z), value10), featuresLimit11, value11 => apply2(items.pos[value11 * 3 + 1]));
  yield;
  items.each(value9, (x, y, z, w) => {
    const value11 = value.h;
    const value12 = x * 3;
    const nrm = items.nrm;
    const value13 = w - proportionsHelper5(-.012 * value11, .009 * value11, (z - value.y(.812)) / (.11 * value11));
    const value14 = Math.hypot(y, value13) || 1;
    const value15 = proportionsHelper5(.66, .9, value.flesh) * proportionsHelper6(value.y(.782), value.y(.808), z) * proportionsHelper6(value.neckR * 1.75, value.neckR * 1.2, Math.abs(y)) * proportionsHelper6(-.9 * value.neckR, -.1 * value.neckR, value13);
    if (value15 <= 0) {
      return;
    }
    const value16 = proportionsHelper5(nrm[value12 + 1], .04, value15);
    const ratio = Math.sqrt(1 - value16 * value16) / value14;
    const value17 = proportionsHelper5(nrm[value12], y * ratio, value15);
    const value18 = proportionsHelper5(nrm[value12 + 2], value13 * ratio, value15);
    const ratio2 = 1 / (Math.hypot(value17, value16, value18) || 1);
    nrm[value12] = value17 * ratio2;
    nrm[value12 + 1] = value16 * ratio2;
    nrm[value12 + 2] = value18 * ratio2;
  });
  items.each(value9, (x, y, z, w) => {
    const value11 = value.h;
    const value12 = x * 3;
    const nrm = items.nrm;
    const value13 = proportionsHelper5(-.0145, -.002, Math.abs(y) / value.d.shoulderHalf) * value11;
    const value14 = .9 * proportionsHelper6(value.y(.77), value.y(.785), z) * proportionsHelper6(.002 * value11, .009 * value11, w - value13) * proportionsHelper6(.25, .65, nrm[value12 + 1]);
    if (value14) {
      const value15 = Math.max(nrm[value12 + 2], 0) + value14;
      const distance = Math.hypot(nrm[value12], nrm[value12 + 1], value15);
      items.smo[value12] = nrm[value12] / distance;
      items.smo[value12 + 1] = nrm[value12 + 1] / distance;
      items.smo[value12 + 2] = value15 / distance;
    }
  });
  items.weigh(value9, value2.torso(0));
  clothingHelper6(items, value9, value, (x, y, z, w) => {
    w[0] = x;
    w[1] = y;
    w[2] = z;
  });
  if (value4) {
    items.map(value9, value4, (item, index, item2, item3, item4) => {
      const value11 = item - value9.v0;
      item4[0] = value11 % (value5 + 1) / value5 * value4.w;
      item4[1] = value7[Math.floor(value11 / (value5 + 1))] * value4.h;
    });
  }
  const uint8Array = new Uint8Array(value9.v1 - value9.v0);
  items.each(value9, (x, y, z, w) => {
    const value11 = x - value9.v0;
    uint8Array[value11] = callback(value7[Math.floor(value11 / (value5 + 1))], featuresHelper100(value11 % (value5 + 1), value5), y, z, w) ? 1 : 0;
  });
  items.cull(value9, value11 => uint8Array[value11 - value9.v0] === 1);
  yield;
  featuresHelper85(items, value9, value.torso, value.h, (first, second) => uint8Array[first - value9.v0] ? 0 : .8 * proportionsHelper6(value.y(.778), value.y(.742), second));
  items.each(value9, (x, y, z, w) => {
    const value11 = x - value9.v0;
    const value12 = x * 3;
    const value13 = callback2(value7[Math.floor(value11 / (value5 + 1))], featuresHelper100(value11 % (value5 + 1), value5), y, z, w);
    for (let index = 0; index < 3; index++) {
      items.pos[value12 + index] -= items.nrm[value12 + index] * value13;
    }
    items.lie[x] = 4 * value13;
  });
  return value9;
}
const clothingHelper8 = value => value.d.upperArm + value.d.foreArm + value.d.palm + .0055 * value.h;
function* clothingHelper9(items, value, value2, value3, value4, value5, value6) {
  const matches = value5 < 0;
  const value7 = matches ? -.03 * value.h : value5;
  const value8 = [8, 12, 18, 30][value3];
  const {
    upperArm,
    foreArm,
    palm
  } = value.d;
  const value9 = value.h;
  const value10 = clothingHelper8(value);
  const value11 = -(upperArm + foreArm);
  const maxValue = Math.max(6, Math.round([13, 19, 28, 52][value3] * ((value10 - value7) / value10)));
  const value12 = proportionsHelper13(maxValue, value10, value7, value19 => 1 + 1.1 * proportionsHelper7(value19, upperArm, .05 * value9) + .8 * proportionsHelper7(value19, upperArm + foreArm, .03 * value9) + 1.5 * proportionsHelper6(upperArm + foreArm, upperArm + foreArm + .02 * value9, value19) + 1.2 * proportionsHelper7(value19, value10, .014 * value9) + .4 * proportionsHelper7(value19, 0, .05 * value9), upperArm + .004 * value9);
  const float64Array = new Float64Array(3);
  const apply = (x, y, z) => {
    value.armOut(x, y, z, float64Array);
    return value.torso(float64Array[0], float64Array[1], float64Array[2]);
  };
  const value13 = .009 * value9;
  const value14 = featuresHelper98(value);
  const apply2 = (x, y, z) => y < -(upperArm + foreArm) + .03 * value9 ? proportionsHelper8(value.arm(x, y, z), value.palm(x, y, z), value13) : value.arm(x, y, z);
  const apply3 = value19 => proportionsHelper5(1, .52, proportionsHelper6(upperArm + foreArm * .7, upperArm + foreArm + palm * .2, value19));
  const apply4 = (x, y, z) => {
    const value19 = value12[x];
    const value20 = -Math.PI / 2 + y / value8 * Math.PI * 2;
    if (value19 < 0) {
      const value21 = value19 / value7 * Math.PI * .5;
      const cosine = Math.cos(value21);
      z[0] = z[1] = z[2] = 0;
      z[3] = Math.sin(value20) * cosine;
      z[4] = Math.sin(value21);
      z[5] = Math.cos(value20) * cosine;
      return;
    }
    const value22 = apply3(value19);
    const value23 = Math.sin(value20) * value22;
    const cosine2 = Math.cos(value20);
    const distance = Math.hypot(value23, cosine2);
    z[0] = .0015 * value9 * proportionsHelper6(upperArm + foreArm, upperArm + foreArm + palm * .3, value19);
    z[1] = -value19;
    z[2] = 0;
    z[3] = value23 / distance;
    z[4] = 0;
    z[5] = cosine2 / distance;
  };
  const value15 = proportionsHelper12(apply2, maxValue, value8, apply4, .03 * value9, .1 * value9);
  const float64Array2 = new Float64Array(6);
  const value16 = items.grid(maxValue, value8, (x, y, z) => {
    apply4(x, y, float64Array2);
    const value19 = x === 0 ? value15[value8 + 1 + y] * .45 : value15[x * (value8 + 1) + y];
    z[0] = float64Array2[0] + float64Array2[3] * value19;
    z[1] = float64Array2[1] + float64Array2[4] * value19;
    z[2] = float64Array2[2] + float64Array2[5] * value19;
  });
  const v1 = items.vtx(.0012 * value9, -value10 - .0015 * value9, 0, 0, -1, 0);
  for (let index = 0; index < value8; index++) {
    items.tri(v1, value16.v0 + index + 1, value16.v0 + index);
  }
  items.end(value16);
  yield;
  const options2 = {
    ...value16,
    v1
  };
  const apply5 = value19 => value19 > -.11 * value9;
  items.fieldNormals(options2, apply2, featuresLimit11);
  if (matches) {
    featuresHelper89(items, options2, apply, value14, apply5, .1, [Math.sin(bindArmAngle), Math.cos(bindArmAngle), 0]);
    items.fieldNormals(options2, (x, y, z) => proportionsHelper8(value.arm(x, y, z), apply(x, y, z), value14), featuresLimit11, value19 => apply5(items.pos[value19 * 3 + 1]));
  }
  yield;
  const value17 = featuresLimit10 * value9;
  const apply6 = (x, y, z) => {
    let result = 1;
    for (const item of value.hand) {
      result = Math.min(result, item.arm(x, y, z));
    }
    return result;
  };
  const apply7 = value19 => value19 < value11 - .15 * palm;
  featuresHelper89(items, options2, apply6, value17, apply7, .09);
  items.fieldNormals(options2, (x, y, z) => proportionsHelper8(apply2(x, y, z), apply6(x, y, z), value17), featuresLimit12, value19 => apply7(items.pos[value19 * 3 + 1]));
  yield;
  featuresHelper86(items, options2, value19 => [0, apply3(-value19), .75 * proportionsHelper6(0, .03 * value9, -value19)]);
  featuresHelper85(items, options2, apply2, value9, (first, second) => proportionsHelper6(value11 - .62 * palm, value11 - .2 * palm, second) * (1 - proportionsHelper6(.2, -.3, items.nrm[first * 3]) * proportionsHelper6(value11 + .03 * value9, value11 + .012 * value9, second)));
  items.each(value16, (x, y, z, w) => {
    const value19 = proportionsHelper6(value11 + .012 * value9, value11 - .008 * value9, z);
    if (!value19) {
      return;
    }
    const value20 = proportionsHelper6(.35, -.3, items.nrm[x * 3]) * value19;
    featuresHelper90(items, x, value20, 0, value6);
    items.srf[x * 3] *= 1 - value19;
    items.srf[x * 3 + 2] += .09 * value20 * proportionsHelper6(.018 * value9, .012 * value9, Math.abs(w));
    featuresHelper87(items, x, .3 * proportionsHelper6(.008 * value9, .001 * value9, value.hand[4].arm(y, z, w)) * proportionsHelper6(-.35, .3, -items.nrm[x * 3 + 1]));
    if (z > value11 - .7 * palm) {
      return;
    }
    let result = 1;
    let result2 = 1;
    for (const item of value.hand) {
      if (!item.thumb) {
        const value21 = item.arm(y, z, w);
        if (value21 < result) {
          result2 = result;
          result = value21;
        } else {
          if (value21 < result2) {
            result2 = value21;
          }
        }
      }
    }
    featuresHelper88(items, x, proportionsHelper6(.0042 * value9, 4e-4 * value9, result2));
  });
  yield;
  const float32Array = new Float32Array(8);
  const float32Array2 = new Float32Array(8);
  const callback = value2.torso(0);
  items.each(value16, (x, y, z, w) => {
    if (apply7(z)) {
      featuresHelper93(value, y, z, w, float32Array);
    } else {
      value2.arm(-z, 1, float32Array);
    }
    for (let index2 = 0; index2 < 4; index2++) {
      items.si[x * 4 + index2] = float32Array[index2 * 2];
      items.sw[x * 4 + index2] = float32Array[index2 * 2 + 1];
    }
    const value19 = Math.hypot(y, w) || 1;
    const value20 = matches ? Math.max(proportionsHelper6(-.2, .7, -y / value19), .92 * proportionsHelper6(0, .85, -w / value19)) * proportionsHelper6(.075 * value9, .006 * value9, -z) : 0;
    const value21 = matches ? (1 - value20) * proportionsHelper6(.026 * value9, -.012 * value9, -z) * proportionsHelper6(-.1, .5, y / value19) : 0;
    if (value20 + value21 <= 0) {
      return;
    }
    value.armOut(y, z, w, float64Array);
    callback(float64Array[0], float64Array[1], float64Array[2], float32Array2);
    const lookup = new Map([[facesSettings3.girL, value21]]);
    for (let index3 = 0; index3 < 4; index3++) {
      for (const [item, item2] of [[float32Array, 1 - value20 - value21], [float32Array2, value20]]) {
        lookup.set(item[index3 * 2], (lookup.get(item[index3 * 2]) ?? 0) + item[index3 * 2 + 1] * item2);
      }
    }
    const value22 = [...lookup].sort((left, right) => right[1] - left[1]);
    for (let index4 = 0; index4 < 4; index4++) {
      items.si[x * 4 + index4] = value22[index4]?.[0] ?? 0;
      items.sw[x * 4 + index4] = value22[index4]?.[1] ?? 0;
    }
  });
  if (matches) {
    clothingHelper6(items, value16, value, value.armOut);
  }
  if (value4) {
    const value18 = value8 + 1;
    items.map(value16, value4, (item, index2, item2, item3, item4) => {
      const value19 = item === v1 ? value8 / 2 : (item - value16.v0) % value18;
      item4[0] = value19 / value8 * value4.w;
      item4[1] = proportionsHelper3(value10 + item2, 0, value4.h);
    });
  }
  return value16;
}
function clothingHelper10(value, value2, value3, value4, value5) {
  const color = new Color(value4);
  const color2 = new Color(value5);
  const items = [color2.r / Math.max(color.r, .001), color2.g / Math.max(color.g, .001), color2.b / Math.max(color.b, .001)];
  value.each(value2, value6 => {
    const value7 = value3[value6 - value2.v0];
    const value8 = value6 * 3;
    for (let index = 0; index < 3; index++) {
      value.col[value8 + index] *= proportionsHelper5(1, items[index], value7);
    }
    value.srf[value8 + 2] *= 1 - value7;
  });
}
function* clothingHelper11(items, value, value2, value3, value4, value5, value6, value7, value8) {
  const value9 = [8, 12, 16, 30][value3];
  const value10 = value.h;
  const {
    thigh,
    shin
  } = value.d;
  const callback = items.work ?? value.work;
  if (value6 < thigh + .5 * shin) {
    items.work = (x, y, z, w) => x < 0 && y < value.y(.505) - thigh * .96 ? w[5] = 0 : callback(x, y, z, w);
  }
  const maxValue = Math.max(5, Math.round([8, 13, 22, 38][value3] * ((value6 - value5) / (shin + thigh * .5))));
  const value11 = proportionsHelper13(maxValue, value6, value5, value14 => 1 + 1.3 * proportionsHelper7(value14, thigh, .05 * value10) + .5 * proportionsHelper7(value14, thigh + shin, .04 * value10), thigh);
  const apply = (x, y, z) => {
    const value14 = -Math.PI / 2 + y / value9 * Math.PI * 2;
    z[0] = 0;
    z[1] = -value11[x];
    z[2] = -.004 * value10 * proportionsHelper7(value11[x], thigh + shin * .28, shin * .5);
    z[3] = Math.sin(value14);
    z[4] = 0;
    z[5] = Math.cos(value14);
  };
  const value12 = proportionsHelper12(value.leg, maxValue, value9, apply, .03 * value10, .09 * value10);
  const float64Array = new Float64Array(6);
  const value13 = items.grid(maxValue, value9, (x, y, z) => {
    apply(x, y, float64Array);
    const value14 = value12[x * (value9 + 1) + y] - .018 * value10 * proportionsHelper6(value7 - .002 * value10, value7 - .032 * value10, value11[x]) + (.0011 + .0016 * value.flesh) * value10 * proportionsHelper7(value11[x], value6 - .013 * value10, .012 * value10) - .0066 * value10 * proportionsHelper6(thigh - .045 * value10, thigh - .012 * value10, value11[x]) * proportionsHelper6(value7 + value8 - .002 * value10, value7 + value8 - .014 * value10, value11[x]);
    z[0] = float64Array[0] + float64Array[3] * value14;
    z[1] = float64Array[1];
    z[2] = float64Array[2] + float64Array[5] * value14;
  });
  yield;
  items.fieldNormals(value13, value.leg, featuresLimit11);
  yield;
  featuresHelper85(items, value13, value.leg, value10, (first, second) => 1 - .85 * proportionsHelper7(-second, thigh + .008 * value10, .05 * value10));
  featuresHelper86(items, value13, value14 => [-.004 * value10 * proportionsHelper7(-value14, thigh + shin * .28, shin * .5), 1, .75]);
  if (value4) {
    items.map(value13, value4, (item, index, item2, item3, item4) => {
      item4[0] = (item - value13.v0) % (value9 + 1) / value9 * value4.w;
      item4[1] = value6 + item2;
    });
  }
  const float32Array = new Float32Array(8);
  items.each(value13, (x, y, z) => {
    value2.leg(-z, 1, float32Array);
    for (let index = 0; index < 4; index++) {
      items.si[x * 4 + index] = float32Array[index * 2];
      items.sw[x * 4 + index] = float32Array[index * 2 + 1];
    }
  });
  return value13;
}
const clothingValue1 = Math.PI * 2;
// Blend lower torso rows toward their convex hull, interpolate radii across rows and wrapped columns and measure texture height along the front.
class TorsoSurface {
  constructor(body, detail) {
    this.b = body;
    this.cols = [20, 28, 40, 60][detail];
    this.rows = [22, 28, 38, 54][detail];
    this.T = proportionsHelper13(this.rows, TorsoSurface.T0, 1, value5 => 1 + .5 * proportionsHelper7(value5, .8, .25));
    const ray = new Float64Array(6);
    const hipBlendY = body.y(.545);
    const blendRadius = .03 * body.h;
    const drapeField = (x, y, z) => y < hipBlendY ? proportionsHelper8(body.drape(x, y, z), body.legB(x, y, z), blendRadius) : body.drape(x, y, z);
    this.R = proportionsHelper12(drapeField, this.rows, this.cols, (x, y, z) => this.ray(this.T[x], featuresHelper100(y, this.cols), z), .1, .32, 1e-4);
    for (let index16 = 0; index16 <= this.rows; index16++) {
      if (this.T[index16] < .16) {
        this.span(index16, proportionsHelper6(.16, .02, this.T[index16]));
      }
    }
    this.V = new Float64Array(this.rows + 1);
    const stride = this.cols + 1;
    const previous = new Float64Array(3);
    const point = new Float64Array(3);
    const frontColumn = Math.round(this.cols / 4);
    for (let index17 = 0; index17 <= this.rows; index17++) {
      this.ray(this.T[index17], featuresHelper100(frontColumn, this.cols), ray);
      const value4 = this.R[index17 * stride + frontColumn];
      for (let index18 = 0; index18 < 3; index18++) {
        point[index18] = ray[index18] + ray[index18 + 3] * value4;
      }
      if (index17) {
        this.V[index17] = this.V[index17 - 1] + (this.T[index17] < .5 ? point[1] - previous[1] : Math.hypot(point[0] - previous[0], point[1] - previous[1], point[2] - previous[2]));
      }
      previous.set(point);
    }
  }
  rows;
  cols;
  T;
  R;
  V;
  static T0 = -.22;
  span(row, strength) {
    const columns = this.cols;
    const rowStart = row * (columns + 1);
    const radii = this.R;
    const points = [];
    for (let index16 = 0; index16 < columns; index16++) {
      const value4 = featuresHelper100(index16, columns);
      points.push([Math.sin(value4) * radii[rowStart + index16], Math.cos(value4) * radii[rowStart + index16], index16]);
    }
    let leftmost = 0;
    for (let index17 = 1; index17 < columns; index17++) {
      if (points[index17][0] < points[leftmost][0]) {
        leftmost = index17;
      }
    }
    const hull = [];
    let current = leftmost;
    do {
      hull.push(current);
      let result2 = (current + 1) % columns;
      for (let index18 = 0; index18 < columns; index18++) {
        if ((points[result2][0] - points[current][0]) * (points[index18][1] - points[current][1]) - (points[result2][1] - points[current][1]) * (points[index18][0] - points[current][0]) > 1e-12) {
          result2 = index18;
        }
      }
      current = result2;
    } while (current !== leftmost && hull.length <= columns);
    for (let index19 = 0; index19 < hull.length; index19++) {
      const point = points[hull[index19]];
      const point2 = points[hull[(index19 + 1) % hull.length]];
      for (let index20 = (point[2] + 1) % columns; index20 !== point2[2]; index20 = (index20 + 1) % columns) {
        const value5 = featuresHelper100(index20, columns);
        const sine = Math.sin(value5);
        const cosine = Math.cos(value5);
        const value6 = point2[0] - point[0];
        const value7 = point2[1] - point[1];
        const ratio = (point[0] * value7 - point[1] * value6) / (sine * value7 - cosine * value6);
        if (ratio > radii[rowStart + index20]) {
          radii[rowStart + index20] = proportionsHelper5(radii[rowStart + index20], ratio, strength);
        }
      }
    }
    radii[rowStart + columns] = radii[rowStart];
  }
  ray(level, angle, out) {
    const [originY, tilt] = featuresHelper97(this.b, level);
    const cosTilt = Math.cos(tilt);
    out[0] = 0;
    out[1] = originY;
    out[2] = -.006 * this.b.h * proportionsHelper6(.7, 1, level);
    out[3] = Math.sin(angle) * cosTilt;
    out[4] = Math.sin(tilt);
    out[5] = Math.cos(angle) * cosTilt;
  }
  tOf(y) {
    return (y - this.b.y(.5)) / (this.b.y(.752) - this.b.y(.5)) * .56;
  }
  get unit() {
    return (this.b.y(.752) - this.b.y(.5)) / .56;
  }
  where(x, y, z) {
    const angle = Math.atan2(x, z);
    const level = this.tOf(y);
    if (level <= .56) {
      return [level, angle];
    }
    const radius = Math.hypot(x, z);
    let low = .56;
    let high = 1;
    for (let index16 = 0; index16 < 11; index16++) {
      const ratio = (low + high) / 2;
      const [value4, value5] = featuresHelper97(this.b, ratio);
      if (value4 + radius * Math.tan(value5) < y) {
        low = ratio;
      } else {
        high = ratio;
      }
    }
    return [(low + high) / 2, angle];
  }
  seek(level) {
    const levels = this.T;
    const rowCount = this.rows;
    let middle = 0;
    let low = 0;
    let high = rowCount;
    for (; high - low > 1;) {
      middle = low + high >> 1;
      if (levels[middle] <= level) {
        low = middle;
      } else {
        high = middle;
      }
    }
    return [low, proportionsHelper4((level - levels[low]) / (levels[low + 1] - levels[low]))];
  }
  r(level, angle) {
    const [row, rowMix] = this.seek(level);
    const stride = this.cols + 1;
    const column = ((angle + Math.PI / 2) / clothingValue1 % 1 + 1) % 1 * this.cols;
    const leftColumn = Math.min(this.cols - 1, Math.floor(column));
    const colMix = column - leftColumn;
    const index16 = row * stride + leftColumn;
    return proportionsHelper5(proportionsHelper5(this.R[index16], this.R[index16 + 1], colMix), proportionsHelper5(this.R[index16 + stride], this.R[index16 + stride + 1], colMix), rowMix);
  }
  v(level) {
    const [row, rowMix] = this.seek(level);
    return proportionsHelper5(this.V[row], this.V[row + 1], rowMix);
  }
}
const clothingLimit1 = .012;
const clothingHelper12 = value => 1 - Math.pow(Math.abs(Math.sin(value)), .62);
// Fit shirts and sleeves to the body, blend up to four bone weights per vertex and stitch each sleeve to the armhole on its own side.
class ClothingBuilder {
  constructor(geometry, body, weights, skeleton, dynamics, atlas, torso, detail, seed) {
    this.g = geometry;
    this.b = body;
    this.w = weights;
    this.skel = skeleton;
    this.springs = dynamics;
    this.atlas = atlas;
    this.trunk = torso;
    this.detail = detail;
    this.seed = seed;
    this.rnd = new AppearanceRandom(seed);
  }
  rnd;
  wraps = [];
  hem = null;
  n(segments, minimum = 3) {
    return Math.max(minimum, Math.round(segments * [.55, .8, 1.3, 2.4][this.detail]));
  }
  dye(color, specular = 0, gloss = .3, ink = 1, material = proportionsSettings2.plain) {
    const [u, v] = this.atlas.swatch(color);
    Object.assign(this.g.pen, {
      u,
      v,
      r: 1,
      g: 1,
      b: 1,
      spec: specular,
      gloss,
      skin: 0,
      ink,
      mat: material
    });
  }
  shirt(cut, density, paint) {
    const steps = this.shirtSoon(cut, density, paint);
    for (;;) {
      const iterator = steps.next();
      if (iterator.done) {
        return iterator.value;
      }
    }
  }
  *shirtSoon(cut, density, paint) {
    const {
      g: mesh,
      b: body,
      trunk
    } = this;
    const height = body.h;
    const random = this.dice();
    const columns = Math.round(this.n(cut.cols ?? 48, 24) / 4) * 4;
    const rows = this.n(cut.rows ?? 24, 9);
    const stride = columns + 1;
    const vertexCount = (rows + 1) * stride;
    const radii = new Float32Array(vertexCount);
    const levels = new Float32Array(vertexCount);
    const ray = new Float64Array(6);
    const frontHem = cut.hem(0);
    const frontNeck = cut.top(0);
    const upperRadius = value31 => {
      let result9 = 0;
      for (const item28 of [.3, .38, .46, .54]) {
        result9 = Math.max(result9, trunk.r(item28, value31));
      }
      return proportionsHelper5(result9, trunk.r(.4, value31), proportionsHelper6(.55, .85, Math.abs(Math.sin(value31))));
    };
    const tuckAt = cut.tuck ?? (() => 0);
    const hemBlend = (x, y, z) => Math.max(cut.rib ? proportionsHelper6(y + cut.rib, y + cut.rib * .72, z) : 0, cut.tuck ? tuckAt(x) * proportionsHelper6(y + .062, y + .036, z) : 0);
    const beltBlend = value31 => cut.belt ? Math.min(1, 1.3 * proportionsHelper7(value31, cut.belt.t, .055)) : 0;
    for (let index16 = 0; index16 <= columns; index16++) {
      const value4 = featuresHelper100(index16 % columns, columns);
      const value5 = cut.top(value4);
      const value6 = cut.hem(value4);
      const value7 = upperRadius(value4);
      let result2 = 0;
      let result3 = 0;
      let rows2 = rows;
      for (let index17 = rows; index17 >= 0; index17--) {
        const value8 = index17 * stride + index16;
        const value9 = levels[value8] = proportionsHelper5(value6, value5, index17 / rows);
        trunk.ray(value9, value4, ray);
        const value10 = Math.asin(ray[4]);
        const cosine = Math.cos(value10);
        const ratio = cut.ease(value9, value4) / proportionsHelper5(1, .72, proportionsHelper6(.2, .8, value10) * Math.abs(Math.sin(value4)));
        let result4 = trunk.r(value9, value4) + ratio;
        const value11 = ray[1] + result4 * ray[4];
        if (index17 < rows && value9 < .6) {
          const minValue = Math.min(result2, value7 + ratio);
          const value12 = minValue - cut.slope * Math.max(0, result3 - value11);
          if (value12 > result4 * cosine) {
            result4 = value12 / cosine;
          }
        }
        if (value9 >= .45) {
          rows2 = index17;
        }
        result2 = result4 * cosine;
        result3 = value11;
        radii[value8] = result4;
      }
      const value13 = radii[index16];
      const value14 = radii[rows2 * stride + index16];
      const level = levels[index16];
      const level2 = levels[rows2 * stride + index16];
      const value15 = cut.drape ?? 0;
      for (let index18 = 0; index18 <= rows; index18++) {
        const value16 = index18 * stride + index16;
        const level3 = levels[value16];
        if (value15 && index18 < rows2) {
          radii[value16] += Math.max(0, proportionsHelper5(value13, value14, (level3 - level) / (level2 - level)) - radii[value16]) * value15;
        }
        const value17 = hemBlend(value4, value6, level3);
        const value18 = beltBlend(level3);
        if (value17 > 0) {
          radii[value16] = proportionsHelper5(radii[value16], trunk.r(level3, value4) + (cut.rib ? .007 : proportionsHelper5(-.004, .0058, proportionsHelper6(value6 + .014, value6 + .033, level3))) * height, value17);
        }
        if (value18 > .01) {
          radii[value16] = proportionsHelper5(radii[value16], trunk.r(level3, value4) + cut.belt.ease, value18);
        }
      }
    }
    const arc = new Float32Array(stride);
    {
      let result5 = 0;
      let result6 = 0;
      for (let index19 = 0; index19 <= columns; index19++) {
        const value19 = featuresHelper100(index19, columns);
        const value20 = trunk.r(.42, value19) + cut.ease(.42, value19);
        const value21 = Math.sin(value19) * value20;
        const value22 = Math.cos(value19) * value20;
        if (index19) {
          arc[index19] = arc[index19 - 1] + Math.hypot(value21 - result5, value22 - result6);
        }
        result5 = value21;
        result6 = value22;
      }
    }
    const width = arc[columns];
    let minV = 1e9;
    let maxV = -1e9;
    for (let index20 = 0; index20 <= columns; index20++) {
      const value23 = featuresHelper100(index20, columns);
      minV = Math.min(minV, trunk.v(cut.hem(value23)));
      maxV = Math.max(maxV, trunk.v(cut.top(value23)));
    }
    const padding = .004;
    const atlasHeight = maxV - minV + padding * 2;
    const vAt = value31 => trunk.v(value31) - minV + padding;
    const sampleGrid = (value31, value32, value33, value34, value35) => {
      const value36 = ((value34 + Math.PI / 2) / clothingValue1 % 1 + 1) % 1 * columns;
      const minValue2 = Math.min(columns - 1, Math.floor(value36));
      const value37 = value36 - minValue2;
      const value38 = cut.hem(value34);
      const value39 = proportionsHelper4((value33 - value38) / (cut.top(value34) - value38)) * rows;
      const minValue3 = Math.min(rows - 1, Math.floor(value39));
      const value40 = (minValue3 * stride + minValue2) * value32 + value35;
      const value41 = value40 + stride * value32;
      return proportionsHelper5(proportionsHelper5(value31[value40], value31[value40 + value32], value37), proportionsHelper5(value31[value41], value31[value41 + value32], value37), value39 - minValue3);
    };
    const uAt = value31 => {
      const value32 = ((value31 + Math.PI / 2) / clothingValue1 % 1 + 1) % 1 * columns;
      const minValue2 = Math.min(columns - 1, Math.floor(value32));
      return proportionsHelper5(arc[minValue2], arc[minValue2 + 1], value32 - minValue2);
    };
    const shirt = mesh.grid(rows, columns, (x, y, z) => {
      const value31 = x * stride + y;
      trunk.ray(levels[value31], featuresHelper100(y, columns), ray);
      z[0] = ray[0] + ray[3] * radii[value31];
      z[1] = ray[1] + ray[4] * radii[value31];
      z[2] = ray[2] + ray[5] * radii[value31];
    });
    const restRadii = radii.slice();
    let positions2 = new Float32Array(0);
    const restPoint = (x, y, z) => {
      const value31 = sampleGrid(restRadii, 1, x, y, 0);
      trunk.ray(x, y, ray);
      z[0] = ray[0] + ray[3] * value31;
      z[1] = ray[1] + ray[4] * value31;
      z[2] = ray[2] + ray[5] * value31;
    };
    const pointAt = (x, y, z) => {
      for (let index24 = 0; index24 < 3; index24++) {
        z[index24] = sampleGrid(positions2, 3, x, y, index24);
      }
    };
    const radiusAt = (first, second) => first > cut.top(second) + .01 || first < cut.hem(second) - .02 ? 0 : sampleGrid(radii, 1, first, second, 0);
    const weigh = cut.weigh ?? this.w.torso(1);
    const surface = {
      W: width,
      H: atlasHeight,
      u: uAt,
      v: vAt,
      at: pointAt,
      r0: radiusAt,
      hemAt: cut.hem,
      tuck: tuckAt,
      joint: null,
      weigh,
      cling: (first, second) => {
        if (!second) {
          mesh.weigh(first, weigh);
        }
      },
      flank: 0,
      front: arc[columns >> 2],
      left: arc[columns >> 1],
      back: arc[columns * 3 >> 2]
    };
    const foldLayout = {
      at: (first, second) => [uAt(first) + width * Math.floor((first + Math.PI / 2) / clothingValue1), vAt(second)],
      rnd: random,
      hem: cut.hem
    };
    const folds = new FeaturesController3(typeof cut.folds == "function" ? cut.folds(foldLayout) : featuresHelper81(foldLayout.at, featuresSettings7.cotton, random, height / 1.93, frontNeck, frontHem, cut.folds ?? 1), width, .9 * Math.max(width / columns, atlasHeight / rows));
    const bends = cut.bends && new FeaturesController3(cut.bends(foldLayout), width, .9 * Math.max(width / columns, atlasHeight / rows));
    const rect = this.atlas.rect(width, atlasHeight, density, (x, y, z) => {
      paint(x, y, surface, z);
      featuresHelper75(x, z, y, folds.folds, cut.drawn);
      if (bends) {
        featuresHelper76(z, y, bends.folds);
      }
    });
    mesh.gridNormals(shirt, rows, columns, true);
    const writeUV = (first, second) => {
      second[0] = arc[first % stride];
      second[1] = vAt(levels[first]);
    };
    mesh.map(shirt, rect, (item28, index24, item29, item30, item31) => writeUV(item28 - shirt.v0, item31));
    mesh.tint(shirt, (x, y, z, w) => proportionsHelper5(.9, 1.03, proportionsHelper6(-.05, .7, levels[w - shirt.v0])));
    yield;
    if (cut.arm) {
      const value24 = surface.joint = this.shoulder(cut, cut.arm);
      this.melt(shirt, value24, value24.arm);
      yield;
    }
    const displacements = featuresHelper69(mesh, shirt, rows, columns, width, folds, writeUV, value31 => {
      const level4 = levels[value31];
      const value32 = featuresHelper100(value31 % stride, columns);
      return (1 - .92 * hemBlend(value32, cut.hem(value32), level4)) * (1 - .7 * beltBlend(level4)) * proportionsHelper5(.2, 1, proportionsHelper6(0, .07, cut.top(value32) - level4)) * (cut.calm?.(level4, value32) ?? 1);
    }, value31 => cut.rib ? 0 : .6 * proportionsHelper6(.26, -.02, levels[value31]));
    for (let index21 = 0; index21 < vertexCount; index21++) {
      radii[index21] += displacements[index21];
    }
    positions2 = mesh.pos.slice(shirt.v0 * 3, (shirt.v0 + vertexCount) * 3);
    if (bends) {
      yield;
      const value25 = surface.joint?.sewn ? surface.joint : null;
      yield* featuresHelper72(mesh, shirt, rows, columns, width, displacements, writeUV, {
        cloth: bends,
        body: this.swell(weigh, !!cut.arm),
        at: (first, second) => {
          const level4 = levels[first];
          const value31 = featuresHelper100(first % stride, columns);
          const value32 = first * 3;
          const value33 = positions2[value32];
          const value34 = positions2[value32 + 1];
          const value35 = positions2[value32 + 2];
          const value36 = cut.hem(value31);
          const value37 = (1 - hemBlend(value31, value36, level4)) * (1 - beltBlend(level4)) * (cut.calm?.(level4, value31) ?? 1) * proportionsHelper6(0, .09, cut.top(value31) - level4) * proportionsHelper6(0, -.035 * height, Math.max(cut.hole?.(value33, value34, value35) ?? -1, cut.open?.(value33, value34, value35) ?? -1, value25 ? value25.seam(value33, value34, value35) : -1));
          featuresHelper80(value31, level4, value36, second);
          second[1] *= value37;
          second[2] = proportionsHelper5(1, second[2], value37);
          second[4] *= cut.hang && !tuckAt(value31) ? height / 1.9 : 0;
        }
      });
    }
    if (cut.tuck) {
      for (let index22 = 0; index22 < vertexCount; index22++) {
        const value26 = featuresHelper100(index22 % stride, columns);
        mesh.ink[shirt.v0 + index22] *= 1 - hemBlend(value26, cut.hem(value26), levels[index22]);
      }
    }
    yield;
    if (cut.open) {
      mesh.clip(shirt, cut.open, stride);
    }
    if (cut.hole) {
      mesh.clip(shirt, cut.hole, stride);
    }
    if (cut.hang) {
      const {
        from,
        at: angles,
        o: hang,
        shape
      } = cut.hang;
      const bones = this.panels("hem", angles, (x, y, z) => restPoint(proportionsHelper5(from, cut.hem(y), x), y, z), weigh, hang, shape, undefined, undefined, true);
      this.hem = {
        bones,
        angles
      };
      surface.cling = (first, second) => {
        if (!second) {
          mesh.weigh(first, weigh);
        }
        this.join(first, bones, angles, value31 => {
          const [value32, value33] = trunk.where(mesh.pos[value31 * 3], mesh.pos[value31 * 3 + 1], mesh.pos[value31 * 3 + 2]);
          return [(from - value32) / (from - cut.hem(value33)), value33];
        }, second);
      };
    }
    surface.cling(shirt);
    yield;
    const border = this.border(shirt, width);
    const neckEdges = [];
    const hemEdges = [];
    const cutEdges = [];
    for (let index23 = 0; index23 < border.length; index23 += 2) {
      const value27 = border[index23] - shirt.v0;
      const value28 = border[index23 + 1] - shirt.v0;
      const value29 = value27 < vertexCount ? Math.floor(value27 / stride) : -1;
      const value30 = value28 < vertexCount ? Math.floor(value28 / stride) : -1;
      (value29 === 0 && value30 === 0 ? hemEdges : value29 === rows && value30 === rows ? neckEdges : cutEdges).push(border[index23], border[index23 + 1]);
    }
    surface.r = shirt;
    surface.rect = rect;
    surface.open = {
      neck: this.chains(neckEdges),
      cut: this.chains(cutEdges)
    };
    surface.neck = this.lines(neckEdges);
    surface.hem = this.lines(hemEdges);
    surface.cut = this.lines(cutEdges);
    const thickness = (cut.thick ?? .0042) * (height / 1.9);
    if (hemEdges.length) {
      mesh.rim(hemEdges, thickness, cut.hang ? 0 : cut.lining ?? .05, .72);
    }
    if (cut.hang) {
      let result7 = 2;
      for (; result7 < rows - 2 && levels[result7 * stride] < cut.hang.from + .04;) {
        result7++;
      }
      this.inside(shirt, columns, result7, thickness);
    }
    if (cut.into !== undefined) {
      let result8 = 1;
      for (; result8 < rows - 2 && levels[result8 * stride] < cut.into;) {
        result8++;
      }
      this.inside(shirt, columns, rows, thickness, false, -1, result8);
    }
    if (neckEdges.length && !cut.bound?.neck) {
      mesh.rim(neckEdges, thickness, .012, .72);
    }
    if (cutEdges.length && !cut.arm?.sewn && !cut.bound?.cut) {
      mesh.rim(cutEdges, thickness, .036, .72);
    }
    surface.all = {
      v0: shirt.v0,
      v1: mesh.nv,
      i0: shirt.i0,
      i1: mesh.ni
    };
    return surface;
  }
  swell(weigh, includeShoulder = false) {
    const float32Array = new Float32Array(8);
    const float64Array2 = new Float64Array(6);
    const float64Array3 = new Float64Array(6);
    const callback = clothingHelper3(this.b);
    const callback2 = clothingHelper4(this.b, .3);
    return (x, y, z, target) => {
      const value4 = callback(x, y, z, target, true);
      if (Math.abs(value4) < 5e-4 && !includeShoulder) {
        return 0;
      }
      weigh(x, y, z, float32Array);
      const value5 = value4 * (target[4] ? 1 - skeletonHelper6(float32Array) : skeletonHelper6(float32Array));
      const value6 = includeShoulder ? callback2(x, y, z, float32Array, float64Array2) : 0;
      if (value6 < .004) {
        return value5;
      }
      const value7 = clothingHelper5(this.b.work(x, y, z, target, true), target) * skeletonHelper6(float32Array);
      const value8 = callback(x, y, z, float64Array3) * (1 - skeletonHelper6(float32Array));
      const value9 = float64Array3[4] ? proportionsHelper6(.1, .6, value6 / (value6 + Math.abs(value8))) : 1;
      target.set(float64Array2);
      target[2] = value7 / value6;
      target[4] = 2;
      if (value9 === 1) {
        return value6;
      }
      const value10 = proportionsHelper5(value8 * float64Array3[0], value6 * float64Array2[0], value9);
      const value11 = proportionsHelper5(value8 * float64Array3[1], value6 * float64Array2[1], value9);
      const value12 = Math.hypot(value10, value11) || 1;
      target[0] = value10 / value12;
      target[1] = value11 / value12;
      target[2] = value9 > .5 ? value7 / value12 : 0;
      target[3] = value9 > .5 ? float64Array2[3] : float64Array3[3];
      return value12;
    };
  }
  dice() {
    return new AppearanceRandom(this.rnd.range(0, 6) * 100);
  }
  press(seedOffset) {
    return new AppearanceRandom(this.seed + seedOffset);
  }
  shoulder(shirt, sleeve) {
    const {
      b: body,
      trunk
    } = this;
    const blendRadius = .03 * body.h;
    const sine = Math.sin(bindArmAngle);
    const value4 = -Math.cos(bindArmAngle);
    const {
      shoulderHalf,
      shoulderY
    } = body.d;
    const trunk2 = (x, y, z) => body.drape(x, y, z) - shirt.ease(Math.min(.6, trunk.tOf(y)), 0);
    const arm = (x, y, z) => body.armB(x, y, z) - sleeve.ease(Math.max(0, (Math.abs(x) - shoulderHalf) * sine + (y - shoulderY) * value4));
    return {
      trunk: trunk2,
      arm,
      whole: (x, y, z) => proportionsHelper8(trunk2(x, y, z), arm(x, y, z), blendRadius),
      k: blendRadius,
      seam: (x, y, z) => trunk2(x, y, z) - arm(x, y, z) + Math.abs(x) - shoulderHalf,
      sewn: sleeve.sewn
    };
  }
  melt(part, joint, otherField) {
    const {
      g: value4
    } = this;
    const value5 = this.b.y(.67);
    value4.each(part, (x, y, z, w) => {
      if (z < value5) {
        return;
      }
      const value6 = otherField(y, z, w);
      this.settle(x, joint.whole, proportionsHelper6(joint.k * 1.1, joint.k * .7, value6));
      value4.ink[x] *= 1 - proportionsHelper6(1.2 * joint.k, .3 * joint.k, value6) * proportionsHelper6(.35, -.1, value4.nrm[x * 3 + 1]);
    });
  }
  settle(vertex, field, strength = 1) {
    if (strength <= 0) {
      return;
    }
    const {
      pos,
      nrm
    } = this.g;
    const value4 = vertex * 3;
    const value5 = .002;
    let result2 = 0;
    let result3 = 0;
    let result4 = 0;
    for (let index16 = 0; index16 < 3; index16++) {
      const value6 = field(pos[value4], pos[value4 + 1], pos[value4 + 2]);
      result2 = field(pos[value4] + value5, pos[value4 + 1], pos[value4 + 2]) - value6;
      result3 = field(pos[value4], pos[value4 + 1] + value5, pos[value4 + 2]) - value6;
      result4 = field(pos[value4], pos[value4 + 1], pos[value4 + 2] + value5) - value6;
      const ratio = 1 / (Math.hypot(result2, result3, result4) || 1);
      result2 *= ratio;
      result3 *= ratio;
      result4 *= ratio;
      if (index16 < 2) {
        pos[value4] -= result2 * value6 * strength;
        pos[value4 + 1] -= result3 * value6 * strength;
        pos[value4 + 2] -= result4 * value6 * strength;
      }
    }
    result2 = proportionsHelper5(nrm[value4], result2, strength);
    result3 = proportionsHelper5(nrm[value4 + 1], result3, strength);
    result4 = proportionsHelper5(nrm[value4 + 2], result4, strength);
    const ratio2 = 1 / (Math.hypot(result2, result3, result4) || 1);
    nrm[value4] = result2 * ratio2;
    nrm[value4 + 1] = result3 * ratio2;
    nrm[value4 + 2] = result4 * ratio2;
  }
  sew(shirt, cutEdges, vertexOffset, side) {
    const {
      g: mesh,
      b: value4
    } = this;
    const sleeveRing = this.ring(cutEdges, vertexOffset, side).map(item30 => item30[0]);
    const sleeveCount = sleeveRing.length;
    if (sleeveCount < 3) {
      return;
    }
    let centerY = 0;
    let centerZ = 0;
    for (const item28 of sleeveRing) {
      centerY += mesh.pos[item28 * 3 + 1] / sleeveCount;
      centerZ += mesh.pos[item28 * 3 + 2] / sleeveCount;
    }
    const apply3 = value13 => mesh.pos[value13 * 3 + 1] - centerY;
    const apply4 = value13 => mesh.pos[value13 * 3 + 2] - centerZ;
    const apply5 = value13 => Math.atan2(Math.sin(value13), Math.cos(value13));
    const v0 = mesh.nv;
    const armhole = this.armhole(shirt, sleeveRing.map(item30 => [Math.atan2(apply4(item30), apply3(item30)), Math.hypot(apply3(item30), apply4(item30)) + clothingLimit1 * value4.h, Math.abs(mesh.pos[item30 * 3])]), centerY, centerZ, side);
    const holeCount = armhole.length;
    if (holeCount < 3) {
      return;
    }
    const winding = values2 => Math.sign(values2.reduce((x, y, z) => x + apply3(y) * apply4(values2[(z + 1) % values2.length]) - apply3(values2[(z + 1) % values2.length]) * apply4(y), 0));
    const value5 = winding(armhole.map(item30 => item30[0]));
    const apply6 = value13 => value5 * Math.atan2(apply4(value13), apply3(value13));
    const value6 = apply6(armhole[0][0]);
    if (winding(sleeveRing) !== value5) {
      sleeveRing.reverse();
    }
    let result2 = 0;
    for (let index16 = 1; index16 < sleeveCount; index16++) {
      if (Math.abs(apply5(apply6(sleeveRing[index16]) - value6)) < Math.abs(apply5(apply6(sleeveRing[result2]) - value6))) {
        result2 = index16;
      }
    }
    const orderedSleeve = [...sleeveRing.slice(result2), ...sleeveRing.slice(0, result2)];
    const apply7 = value13 => {
      let value62 = value6;
      return [...value13, value13[0]].map(item30 => value62 += apply5(apply6(item30) - value62));
    };
    const holeAngles = apply7(armhole.map(item30 => item30[0]));
    const sleeveAngles = apply7(orderedSleeve);
    const sleeveUV = orderedSleeve.map(item30 => {
      const [value13, value14] = this.trunk.where(mesh.pos[item30 * 3], mesh.pos[item30 * 3 + 1], mesh.pos[item30 * 3 + 2]);
      return [shirt.u(value14), proportionsHelper3(shirt.v(value13), 0, shirt.H)];
    });
    for (const [item29] of sleeveUV) {
      shirt.flank = Math.max(shirt.flank, side > 0 ? Math.abs(item29 - shirt.left) : Math.min(item29, shirt.W - item29));
    }
    const lookup2 = new Map();
    const seamVertex = (first, second) => {
      const value13 = mesh.uv[second * 2];
      const [value14, value15] = sleeveUV[first];
      const value16 = value14 - value13 > shirt.W / 2 ? 1 : value13 - value14 > shirt.W / 2 ? 2 : 0;
      const value17 = lookup2.get(first * 3 + value16);
      if (value17 !== undefined) {
        return value17;
      }
      const value18 = mesh.dup(second);
      const value19 = orderedSleeve[first];
      const value20 = mesh.gives.get(value19);
      if (value20) {
        mesh.gives.set(value18, value20);
      } else {
        mesh.gives.delete(value18);
      }
      for (let index19 = 0; index19 < 3; index19++) {
        mesh.pos[value18 * 3 + index19] = mesh.pos[value19 * 3 + index19];
        mesh.nrm[value18 * 3 + index19] = mesh.nrm[value19 * 3 + index19];
        mesh.smo[value18 * 3 + index19] = mesh.smo[value19 * 3 + index19];
        mesh.col[value18 * 3 + index19] = mesh.col[value19 * 3 + index19];
      }
      for (let index20 = 0; index20 < 4; index20++) {
        mesh.si[value18 * 4 + index20] = mesh.si[value19 * 4 + index20];
        mesh.sw[value18 * 4 + index20] = mesh.sw[value19 * 4 + index20];
      }
      mesh.uv[value18 * 2] = value16 === 1 ? 0 : value16 === 2 ? shirt.W : value14;
      mesh.uv[value18 * 2 + 1] = value15;
      lookup2.set(first * 3 + value16, value18);
      return value18;
    };
    for (let index17 = 0, index18 = 0; index17 < holeCount || index18 < sleeveCount;) {
      if (index18 >= sleeveCount || index17 < holeCount && holeAngles[index17] + holeAngles[index17 + 1] <= sleeveAngles[index18] + sleeveAngles[index18 + 1]) {
        const [value7, value8] = armhole[index17++];
        mesh.tri(value8, value7, seamVertex(index18 % sleeveCount, value7));
        continue;
      }
      const value9 = armhole[index17 % holeCount][0];
      const value10 = armhole[(index17 + holeCount - 1) % holeCount][1];
      const value11 = sleeveUV[index18 % sleeveCount][0];
      const value12 = Math.abs(mesh.uv[value9 * 2] - value11) < Math.abs(mesh.uv[value10 * 2] - value11) ? value9 : value10;
      mesh.tri(seamVertex(index18 % sleeveCount, value12), seamVertex((index18 + 1) % sleeveCount, value12), value12);
      index18++;
    }
    mesh.mapped.push({
      v0,
      v1: mesh.nv,
      rect: shirt.rect
    });
  }
  armhole(shirt, profile, centerY, centerZ, side) {
    const {
      g: mesh,
      b: value4
    } = this;
    const {
      r: part
    } = shirt;
    const value5 = .4 * value4.d.shoulderHalf;
    const value6 = .13 * value4.h;
    const weights = new Float32Array(8);
    profile.sort((left, right) => left[0] - right[0]);
    const cutField = (x, y, z) => {
      const angle = Math.atan2(z - centerZ, y - centerY);
      const index18 = profile.findIndex(item30 => item30[0] > angle);
      const value10 = profile[Math.max(0, index18)];
      const value11 = profile[index18 > 0 ? index18 - 1 : profile.length - 1];
      const ratio = (angle - value11[0] + clothingValue1) % clothingValue1 / ((value10[0] - value11[0] + clothingValue1) % clothingValue1 || 1);
      return proportionsHelper5(value11[1], value10[1], ratio) - Math.hypot(y - centerY, z - centerZ) - .6 * Math.max(0, proportionsHelper5(value11[2], value10[2], ratio) - Math.abs(x));
    };
    const apply3 = (x, y, z) => {
      const pos2 = mesh.pos;
      return cutField(proportionsHelper5(pos2[x * 3], pos2[y * 3], z), proportionsHelper5(pos2[x * 3 + 1], pos2[y * 3 + 1], z), proportionsHelper5(pos2[x * 3 + 2], pos2[y * 3 + 2], z));
    };
    const insideCache = new Map();
    const edgeCache = new Map();
    const boundary = [];
    const isInside = value10 => {
      let result2 = insideCache.get(value10);
      if (result2 === undefined) {
        insideCache.set(value10, result2 = apply3(value10, value10, 0) > 0);
      }
      return result2;
    };
    const splitEdge = (x, y, z, callback) => {
      const value10 = (x * 2097152 + y) * 2 + (callback ? 1 : 0);
      let result2 = edgeCache.get(value10);
      if (result2 !== undefined) {
        return result2;
      }
      if (callback) {
        z = callback();
      }
      if (z === 0) {
        result2 = x;
      } else {
        result2 = mesh.between(x, y, z);
        shirt.weigh(mesh.pos[result2 * 3], mesh.pos[result2 * 3 + 1], mesh.pos[result2 * 3 + 2], weights);
        for (let index18 = 0; index18 < 4; index18++) {
          mesh.si[result2 * 4 + index18] = weights[index18 * 2];
          mesh.sw[result2 * 4 + index18] = weights[index18 * 2 + 1];
        }
      }
      edgeCache.set(value10, result2);
      return result2;
    };
    const intersection = (first, second) => splitEdge(first, second, 0, () => {
      let result2 = 0;
      let result3 = 1;
      for (let index18 = 0; index18 < 6; index18++) {
        const ratio = (result2 + result3) / 2;
        if (apply3(first, second, ratio) > 0) {
          result3 = ratio;
        } else {
          result2 = ratio;
        }
      }
      if (result2 < .1) {
        return 0;
      }
      return result2;
    });
    const clipTriangle = value10 => {
      const values2 = [];
      let result2 = -1;
      let result3 = -1;
      const apply4 = value16 => {
        if (values2[values2.length - 1] !== value16 && values2[0] !== value16) {
          values2.push(value16);
        }
      };
      for (let index18 = 0; index18 < 3; index18++) {
        const value11 = value10[index18];
        const value12 = value10[(index18 + 1) % 3];
        const value13 = isInside(value11);
        const value14 = isInside(value12);
        if (!value13) {
          apply4(value11);
        }
        if (value13 !== value14) {
          const value15 = value13 ? intersection(value12, value11) : intersection(value11, value12);
          apply4(value15);
          if (value14) {
            result2 = value15;
          } else {
            result3 = value15;
          }
        }
      }
      if (values2.length === 4) {
        mesh.quad(values2[0], values2[1], values2[2], values2[3]);
      } else {
        if (values2.length === 3) {
          mesh.tri(values2[0], values2[1], values2[2]);
        }
      }
      if (result2 !== result3) {
        boundary.push(result2, result3);
      }
    };
    for (let index16 = part.i0; index16 < part.i1; index16 += 3) {
      const items = [mesh.idx[index16], mesh.idx[index16 + 1], mesh.idx[index16 + 2]];
      const pos = mesh.pos;
      if (items[0] === items[1] || Math.max(...items.map(item30 => pos[item30 * 3] * side)) < value5 || Math.min(...items.map(item30 => Math.abs(pos[item30 * 3 + 1] - centerY))) > value6) {
        continue;
      }
      const items2 = [0, 1, 2].map(item30 => {
        const item31 = items[item30];
        const item32 = items[(item30 + 1) % 3];
        return !isInside(item31) && !isInside(item32) && apply3(item31, item32, .5) > 0;
      });
      const value7 = items.every(isInside);
      if (!value7 && !items2.some(item30 => item30) && !items.some(isInside) || (mesh.idx[index16 + 1] = mesh.idx[index16 + 2] = mesh.idx[index16], value7)) {
        continue;
      }
      if (!items2.some(item30 => item30)) {
        clipTriangle(items);
        continue;
      }
      const value8 = splitEdge(splitEdge(Math.min(items[0], items[1]), Math.max(items[0], items[1]), .5), items[2], 1 / 3);
      for (let index17 = 0; index17 < 3; index17++) {
        const item28 = items[index17];
        const item29 = items[(index17 + 1) % 3];
        if (!items2[index17]) {
          clipTriangle([item28, item29, value8]);
          continue;
        }
        const value9 = splitEdge(Math.min(item28, item29), Math.max(item28, item29), .5);
        insideCache.set(value9, true);
        clipTriangle([item28, value9, value8]);
        clipTriangle([value9, item29, value8]);
      }
    }
    return this.ring(boundary, 0, side);
  }
  name(vertex) {
    const pos = this.g.pos;
    return `${Math.round(pos[vertex * 3] * 2e4)},${Math.round(pos[vertex * 3 + 1] * 2e4)},${Math.round(pos[vertex * 3 + 2] * 2e4)}`;
  }
  ring(edges, vertexOffset, side) {
    const pos = this.g.pos;
    const lookup2 = new Map();
    for (let index16 = 0; index16 < edges.length; index16 += 2) {
      const value4 = edges[index16] + vertexOffset;
      const value5 = edges[index16 + 1] + vertexOffset;
      const value6 = this.name(value4);
      if (pos[value4 * 3] * side <= 0 || value6 === this.name(value5)) {
        continue;
      }
      const items = lookup2.get(value6);
      if (items) {
        items.push([value4, value5]);
      } else {
        lookup2.set(value6, [[value4, value5]]);
      }
    }
    let items2 = [];
    let result2 = 0;
    for (const [item28, item29] of lookup2) {
      for (; item29.length;) {
        const items3 = [];
        let item282 = item28;
        let result3 = 0;
        do {
          const value7 = lookup2.get(item282)?.pop();
          if (!value7) {
            break;
          }
          items3.push(value7);
          item282 = this.name(value7[1]);
          result3 += Math.hypot(pos[value7[1] * 3] - pos[value7[0] * 3], pos[value7[1] * 3 + 1] - pos[value7[0] * 3 + 1], pos[value7[1] * 3 + 2] - pos[value7[0] * 3 + 2]);
        } while (item282 !== item28);
        if (item282 === item28 && result3 > result2) {
          items2 = items3;
          result2 = result3;
        }
      }
    }
    return items2;
  }
  border(part, width) {
    const {
      g: mesh
    } = this;
    const unpaired = new Map();
    const edges = [];
    const value4 = 2097152;
    for (let index16 = part.i0; index16 < part.i1; index16 += 3) {
      for (let index17 = 0; index17 < 3; index17++) {
        const value5 = mesh.idx[index16 + index17];
        const value6 = mesh.idx[index16 + (index17 + 1) % 3];
        const value7 = value6 * value4 + value5;
        if (unpaired.has(value7)) {
          unpaired.delete(value7);
        } else {
          unpaired.set(value5 * value4 + value6, 1);
        }
      }
    }
    for (const item28 of unpaired.keys()) {
      const rounded = Math.floor(item28 / value4);
      const value8 = item28 % value4;
      const value9 = mesh.uv[rounded * 2];
      const value10 = mesh.uv[value8 * 2];
      if (!(value9 < 1e-6 && value10 < 1e-6 || value9 > width - 1e-5 && value10 > width - 1e-5)) {
        edges.push(rounded, value8);
      }
    }
    return edges;
  }
  chains(edges) {
    const outgoing = new Map();
    const incoming = new Map();
    const items = [];
    for (let index16 = 0; index16 < edges.length; index16 += 2) {
      const edge = edges[index16];
      const edge2 = edges[index16 + 1];
      const value4 = this.name(edge);
      const value5 = this.name(edge2);
      const items2 = outgoing.get(value4);
      if (value4 !== value5) {
        if (items2) {
          items2.push([edge, edge2]);
        } else {
          outgoing.set(value4, [[edge, edge2]]);
        }
        incoming.set(value5, (incoming.get(value5) ?? 0) + 1);
      }
    }
    const apply3 = value6 => {
      const items3 = [];
      for (let index17 = outgoing.get(value6)?.pop(); index17; index17 = outgoing.get(this.name(index17[1]))?.pop()) {
        items3.push(index17);
      }
      if (items3.length) {
        items.push(items3);
      }
    };
    for (const [item28, item29] of outgoing) {
      if (item29.length > (incoming.get(item28) ?? 0)) {
        apply3(item28);
      }
    }
    for (const [item30, item31] of outgoing) {
      for (; item31.length;) {
        apply3(item30);
      }
    }
    return items;
  }
  lines(edges) {
    const vertices = this.chains(edges).flat(2);
    const float32Array = new Float32Array(vertices.length * 2);
    for (let index16 = 0; index16 < vertices.length; index16++) {
      float32Array[index16 * 2] = this.g.uv[vertices[index16] * 2];
      float32Array[index16 * 2 + 1] = this.g.uv[vertices[index16] * 2 + 1];
    }
    return float32Array;
  }
  inside(part, columns, endRow, thickness, isLeg = false, uvRow = -1, startRow = 0) {
    const {
      g: value4
    } = this;
    const value5 = columns + 1;
    const rounded = Math.round(columns / 2);
    const value6 = Array.from({
      length: rounded + 1
    }, (first, second) => Math.round(second * columns / rounded));
    const minValue = Math.min(startRow ? 9 : isLeg ? 7 : 5, endRow - startRow);
    const values2 = Array.from({
      length: minValue + 1
    }, (first, second) => startRow + Math.round(second / minValue * (endRow - startRow)));
    const value7 = values2.length - 1;
    const uint8Array = new Uint8Array(value5 * (endRow + 1));
    const v0 = value4.nv;
    const value8 = value4.mapped.find(item28 => part.v0 >= item28.v0 && part.v0 < item28.v1);
    for (let index16 = part.i0; index16 < part.i1; index16++) {
      if (value4.idx[index16] - part.v0 < uint8Array.length) {
        uint8Array[value4.idx[index16] - part.v0] = 1;
      }
    }
    const apply3 = (first, second) => {
      const items = [];
      for (let index22 = 0; index22 <= columns; index22++) {
        const value14 = values2[first] * value5 + index22;
        if (first && !value6.includes(index22)) {
          continue;
        }
        if (!isLeg && !uint8Array[value14]) {
          items.push(-1);
          continue;
        }
        const value15 = value4.dup(part.v0 + value14);
        const value16 = value15 * 3;
        if (uvRow >= 0) {
          for (let index23 = 0; index23 < 2; index23++) {
            value4.uv[value15 * 2 + index23] = value4.uv[(part.v0 + uvRow * value5 + index22) * 2 + index23];
          }
        }
        if (startRow) {
          value4.uv[value15 * 2] = value4.pen.u;
          value4.uv[value15 * 2 + 1] = value4.pen.v;
        }
        for (let index24 = value16; index24 < value16 + 3; index24++) {
          value4.pos[index24] -= value4.nrm[index24] * (thickness + (first || startRow ? .01 * this.b.h : 0));
          value4.nrm[index24] *= -1;
          value4.smo[index24] *= -1;
          value4.col[index24] *= second;
        }
        value4.srf[value16 + 2] = -1;
        if (isLeg && value4.pos[value16] < 1e-5) {
          value4.pos[value16] = 0;
          this.middle(value15);
        }
        items.push(value15);
      }
      return items;
    };
    const apply4 = (x, y, z) => {
      if (x < 0 || y < 0 || z < 0) {
        return;
      }
      const pos = value4.pos;
      const value14 = x * 3;
      const value15 = y * 3;
      const value16 = z * 3;
      const value17 = pos[value15] - pos[value14];
      const value18 = pos[value15 + 1] - pos[value14 + 1];
      const value19 = pos[value15 + 2] - pos[value14 + 2];
      const value20 = pos[value16] - pos[value14];
      const value21 = pos[value16 + 1] - pos[value14 + 1];
      const value22 = pos[value16 + 2] - pos[value14 + 2];
      if ((value18 * value22 - value19 * value21) * value4.nrm[value14] + (value19 * value20 - value17 * value22) * value4.nrm[value14 + 1] + (value17 * value21 - value18 * value20) * value4.nrm[value14 + 2] > 0) {
        value4.tri(x, y, z, 1);
      } else {
        value4.tri(x, z, y, 1);
      }
    };
    const apply5 = value14 => startRow ? .6 : proportionsHelper5(.62, .34, value14);
    let result2 = apply3(0, apply5(0));
    for (let index17 = 1; index17 <= value7; index17++) {
      const value9 = apply3(index17, apply5(index17 / value7));
      for (let index18 = 0; index18 < rounded; index18++) {
        const value10 = index17 > 1 ? index18 : value6[index18];
        const value11 = index17 > 1 ? index18 + 1 : value6[index18 + 1];
        for (let index19 = value10; index19 < value11; index19++) {
          apply4(result2[index19], result2[index19 + 1], value9[index18]);
        }
        apply4(result2[value11], value9[index18 + 1], value9[index18]);
      }
      result2 = value9;
    }
    if (!startRow) {
      const values3 = result2.filter(item28 => item28 >= 0);
      const value12 = value4.dup(values3[0]);
      const value13 = value12 * 3;
      for (let index20 = 0; index20 < 3; index20++) {
        value4.pos[value13 + index20] = values3.reduce((first, second) => first + value4.pos[second * 3 + index20], 0) / values3.length;
        value4.nrm[value13 + index20] = index20 === 1 ? -1 : 0;
      }
      for (let index21 = 0; index21 < rounded; index21++) {
        apply4(value12, result2[index21], result2[index21 + 1]);
      }
    }
    if (value8 && !startRow) {
      value4.mapped.push({
        v0,
        v1: value4.nv,
        rect: value8.rect
      });
    }
  }
  panels(kind, angles, sample, weigh, dynamics, shape, sides, tipWeights, trackThighOverlap = false) {
    const sampleFractions = kind === "sleeve" ? [] : [.4, .7];
    const bendAt = dynamics.bend?.at ?? 1;
    const float64Array2 = new Float64Array(3);
    const float64Array3 = new Float64Array(3);
    const float64Array4 = new Float64Array(3);
    const float64Array5 = new Float64Array(3);
    const float64Array6 = new Float64Array(3);
    const items = [];
    const apply3 = (x, y, items2) => angles.map(item29 => {
      sample(x, item29, float64Array2);
      sample(y, item29, float64Array4);
      sample(y, item29 - .2, float64Array5);
      sample(y, item29 + .2, float64Array6);
      const items3 = [float64Array4[0] - float64Array2[0], float64Array4[1] - float64Array2[1], float64Array4[2] - float64Array2[2]];
      const items4 = [float64Array6[0] - float64Array5[0], float64Array6[1] - float64Array5[1], float64Array6[2] - float64Array5[2]];
      const items5 = [items3[1] * items4[2] - items3[2] * items4[1], items3[2] * items4[0] - items3[0] * items4[2], items3[0] * items4[1] - items3[1] * items4[0]];
      const ratio = 1 / Math.hypot(...items5);
      return {
        root: [float64Array2[0], float64Array2[1], float64Array2[2]],
        tip: [float64Array4[0], float64Array4[1], float64Array4[2]],
        out: [items5[0] * ratio, items5[1] * ratio, items5[2] * ratio],
        mid: items2.map(item30 => {
          sample(proportionsHelper5(x, y, item30), item29, float64Array3);
          return [float64Array3[0], float64Array3[1], float64Array3[2]];
        }),
        ...shape?.(item29)
      };
    });
    const value4 = bendAt < 1 ? [apply3(0, bendAt, sampleFractions), apply3(bendAt, 1, sampleFractions)] : [apply3(0, 1, sampleFractions)];
    const length = angles.length;
    for (const item28 of sides ? [1, -1] : [1]) {
      const apply4 = value5 => [value5[0] * item28, value5[1], value5[2]];
      let result2 = -1;
      value4.forEach((items2, index16) => {
        const items3 = items2.map((item30, index17) => this.skel.loose(`${kind}${sides ? item28 > 0 ? "L" : "R" : ""}${index16 ? "b" : ""}${index17}`));
        if (kind === "sleeve") {
          for (const item29 of items3) {
            this.g.hung[item29] = item28 > 0 ? facesSettings3.elbL : facesSettings3.elbR;
          }
        }
        if (item28 > 0) {
          items.push(...items3);
        } else {
          items3.forEach((item30, index17) => {
            this.pair.set(items[index16 * length + index17], item30);
            this.pair.set(item30, items[index16 * length + index17]);
          });
        }
        if (!sides || sides.includes(item28)) {
          result2 = this.springs.ring(items3, items2.map(item30 => ({
            ...item30,
            root: apply4(item30.root),
            tip: apply4(item30.tip),
            out: apply4(item30.out),
            mid: item30.mid?.map(apply4)
          })), clothingHelper14(angles), weigh, dynamics, index16 || bendAt === 1 ? tipWeights : weigh, trackThighOverlap, result2);
        }
      });
    }
    if (bendAt < 1) {
      this.halves.set(items[0], bendAt);
    }
    return items;
  }
  halves = new Map();
  join(part, bones, angles, coordinates, influence = () => 1) {
    const {
      si: indices,
      sw: weights
    } = this.g;
    const count = angles.length;
    const spacing = angles[1] - angles[0];
    const center = (angles[0] + angles[count - 1]) / 2;
    const closed = clothingHelper14(angles);
    const split = this.halves.get(bones[0]) ?? 0;
    for (let index16 = part.v0; index16 < part.v1; index16++) {
      const [value4, value5] = coordinates(index16);
      const value6 = clothingHelper13(split ? value4 / (.8 * split) : value4) * influence(value5);
      const value7 = split ? proportionsHelper6(.6 * split, 1.4 * split, value4) : 0;
      const value8 = index16 * 4;
      if (value6 <= .003) {
        continue;
      }
      const ratio = (value5 - angles[0] + clothingValue1 * Math.round((center - value5) / clothingValue1)) / spacing;
      const value9 = closed ? (ratio % count + count) % count : proportionsHelper3(ratio, 0, count - 1);
      const rounded = Math.round(value9);
      const value10 = value9 - rounded;
      let result2 = 0;
      for (let index17 = 0; index17 < 4; index17++) {
        clothingObject3[index17] = indices[value8 + index17];
        clothingObject4[index17] = weights[value8 + index17] * (1 - value6);
      }
      for (let index18 = -1; index18 < 2; index18++) {
        const value11 = closed ? (rounded + index18 + count) % count : proportionsHelper3(rounded + index18, 0, count - 1);
        const value12 = value6 * (index18 ? .5 * (.5 + index18 * value10) ** 2 : .75 - value10 * value10);
        clothingObject3[5 + index18] = bones[value11];
        clothingObject4[5 + index18] = value12 * (1 - value7);
        clothingObject3[8 + index18] = bones[split ? count + value11 : value11];
        clothingObject4[8 + index18] = value12 * value7;
      }
      if (!closed && (rounded === 0 || rounded === count - 1)) {
        for (const item28 of [5, 8]) {
          const value13 = rounded ? item28 + 1 : item28 - 1;
          clothingObject4[item28] += clothingObject4[value13];
          clothingObject4[value13] = 0;
        }
      }
      for (let index19 = 0; index19 < 4; index19++) {
        let result3 = 0;
        for (let index20 = 1; index20 < 10; index20++) {
          if (clothingObject4[index20] > clothingObject4[result3]) {
            result3 = index20;
          }
        }
        clothingObject5[index19] = result3;
        indices[value8 + index19] = clothingObject3[result3];
        weights[value8 + index19] = clothingObject4[result3];
        clothingObject4[result3] = -1;
      }
      for (let index21 = 0; index21 < 4; index21++) {
        const value14 = clothingObject5[index21];
        const value15 = value14 > 6 ? value14 - 3 : value14 + 3;
        if (value14 > 3 && clothingObject4[value15] > 0) {
          weights[value8 + index21] += clothingObject4[value15];
        }
        result2 += weights[value8 + index21];
      }
      for (let index22 = 0; index22 < 4; index22++) {
        weights[value8 + index22] /= result2;
      }
    }
  }
  share(mesh, part, bone, weightAt) {
    for (let index16 = part.v0; index16 < part.v1; index16++) {
      const value4 = weightAt(index16);
      const value5 = index16 * 4;
      if (value4 <= .003) {
        continue;
      }
      let result2 = 0;
      for (let index17 = 1; index17 < 4; index17++) {
        if (mesh.sw[value5 + index17] < mesh.sw[value5 + result2]) {
          result2 = index17;
        }
      }
      let result3 = 0;
      for (let index18 = 0; index18 < 4; index18++) {
        if (index18 !== result2) {
          result3 += mesh.sw[value5 + index18];
        }
      }
      for (let index19 = 0; index19 < 4; index19++) {
        if (index19 !== result2) {
          mesh.sw[value5 + index19] *= (1 - value4) / (result3 || 1);
        }
      }
      mesh.si[value5 + result2] = bone;
      mesh.sw[value5 + result2] = value4;
    }
  }
  middle(vertex) {
    const {
      g: value4
    } = this;
    const value5 = vertex * 4;
    const lookup2 = new Map();
    const items = [];
    for (let index16 = 0; index16 < 4; index16++) {
      for (const item28 of [value4.si[value5 + index16], this.other(value4.si[value5 + index16])]) {
        if (value4.sw[value5 + index16] > 0) {
          lookup2.set(item28, (lookup2.get(item28) ?? 0) + value4.sw[value5 + index16] / 2);
        }
      }
    }
    for (const [item29, item30] of [...lookup2].sort((left, right) => right[1] - left[1])) {
      const value6 = this.other(item29);
      const values2 = value6 === item29 ? [item29] : [item29, value6];
      if (!(items.some(item32 => item32[0] === item29) || items.length + values2.length > 4)) {
        for (const item31 of values2) {
          items.push([item31, item30]);
        }
      }
    }
    const value7 = items.reduce((first, second) => first + second[1], 0) || 1;
    for (let index17 = 0; index17 < 4; index17++) {
      value4.si[value5 + index17] = items[index17]?.[0] ?? 0;
      value4.sw[value5 + index17] = (items[index17]?.[1] ?? 0) / value7;
    }
  }
  *sleeve(cut) {
    const {
      g: mesh,
      b: body
    } = this;
    const height = body.h;
    const {
      upperArm
    } = body.d;
    const start = cut.from ?? 0;
    const joint = cut.on?.joint ?? null;
    const attached = !!joint;
    const columns = this.n(cut.cols ?? 13, 8);
    const rows = this.n(cut.rows ?? 7, 4);
    const stride = columns + 1;
    const gridStart = attached ? -.034 * height : start;
    if (!cut.on) {
      this.wraps.push({
        limb: "arm",
        side: cut.side,
        from: start,
        to: cut.to
      });
    }
    const distances = proportionsHelper13(rows, cut.to, gridStart, value18 => 1 + .9 * proportionsHelper7(value18, upperArm, .06 * height) + (joint ? 1.1 * proportionsHelper6(.05 * height, .01 * height, value18) : 0) + (cut.cuff ? 1.2 * proportionsHelper7(value18, cut.cuff, .05 * height) : 0));
    const armField = cut.wrist ? (x, y, z) => proportionsHelper8(body.arm(x, y, z), body.palm(x, y, z), .009 * height) : body.arm;
    const angleAt = value18 => -Math.PI / 2 + value18 / columns * clothingValue1;
    const writeRay = (x, y, z) => {
      const distance2 = distances[x];
      const value18 = angleAt(y);
      if (distance2 < 0) {
        const value19 = distance2 / gridStart * Math.PI * .5;
        const cosine = Math.cos(value19);
        z[0] = z[1] = z[2] = 0;
        z[3] = Math.sin(value18) * cosine;
        z[4] = Math.sin(value19);
        z[5] = Math.cos(value18) * cosine;
        return;
      }
      z[0] = 0;
      z[1] = -distance2;
      z[2] = 0;
      z[3] = Math.sin(value18);
      z[4] = 0;
      z[5] = Math.cos(value18);
    };
    const radii = proportionsHelper12(armField, rows, columns, writeRay, .03 * height, .1 * height);
    const float64Array2 = new Float64Array(6);
    const float32Array = new Float32Array(radii.length);
    let result2 = 0;
    let result3 = 0;
    for (let index16 = rows; index16 >= 0; index16--) {
      for (let index17 = 0; index17 <= columns; index17++) {
        const value4 = index16 * stride + index17;
        const distance = distances[index16];
        radii[value4] += cut.ease(Math.max(0, distance), angleAt(index17));
        if (cut.slope && index16 < rows && distances[index16 + 1] >= 0) {
          radii[value4] = Math.max(radii[value4], radii[value4 + stride] - cut.slope(angleAt(index17)) * (distance - distances[index16 + 1]));
        }
        if (distance > 0) {
          result2 += radii[value4];
          result3++;
        }
      }
    }
    const {
      folds = .6
    } = cut;
    const random = this.dice();
    const value5 = this.rnd.range(0, 6);
    const value6 = typeof folds == "number" ? folds * .004 * height : 0;
    const width = joint ? clothingValue1 * result2 / result3 : .03 * height * clothingValue1 * 1.06;
    const atlasHeight = cut.to - Math.max(0, gridStart) + (attached ? .045 * height : 0) + .006;
    const apply3 = (first, second) => [(first + Math.PI / 2) / clothingValue1 * width, cut.to - second + .003];
    const value7 = .9 * Math.max(width / columns, atlasHeight / rows);
    const cloth = typeof folds == "function" ? new FeaturesController3(folds(apply3, random), width, value7) : null;
    const bends = cloth && cut.bends ? new FeaturesController3(cut.bends(apply3, random), width, value7) : null;
    let seamUV = new Float32Array(0);
    const rect = cut.paint ? this.atlas.rect(width, atlasHeight, cut.dens, (x, y, z) => {
      cut.paint(x, y, seamUV, z);
      if (cloth) {
        featuresHelper75(x, z, y, cloth.folds, cut.drawn);
      }
      if (bends) {
        featuresHelper76(z, y, bends.folds);
      }
    }) : null;
    const sleeve = mesh.grid(rows, columns, (x, y, z) => {
      writeRay(x, y, float64Array2);
      const distance2 = distances[x];
      const value18 = angleAt(y);
      const value19 = x * stride + y;
      const value20 = value6 ? clothingHelper12(distance2 * 55 / height * 1.9 + Math.sin(value18 + value5) * 1.6 + value5) * (.35 + proportionsHelper7(distance2, upperArm, .09 * height) + .7 * proportionsHelper7(distance2, cut.to, .05 * height)) * proportionsHelper6(.02 * height, .06 * height, distance2) : 0;
      float32Array[value19] = value20;
      const value21 = radii[value19] - value6 * value20;
      z[0] = float64Array2[0] + float64Array2[3] * value21;
      z[1] = float64Array2[1] + float64Array2[4] * value21 - (distance2 > 0 ? (cut.slant ?? 0) * Math.sin(value18) * (distance2 / cut.to) ** 2 : 0);
      z[2] = float64Array2[2] + float64Array2[5] * value21;
    });
    mesh.gridNormals(sleeve, rows, columns, true);
    if (attached) {
      for (let index18 = 0; index18 <= columns; index18++) {
        const value8 = (sleeve.v0 + rows * stride + index18) * 3;
        mesh.nrm[value8] = 0;
        mesh.nrm[value8 + 1] = 1;
        mesh.nrm[value8 + 2] = 0;
      }
    }
    const apply4 = (first, second) => {
      second[0] = first % stride / columns * width;
      second[1] = proportionsHelper3(cut.to - distances[Math.floor(first / stride)] + .003, 0, atlasHeight);
    };
    if (rect) {
      mesh.map(sleeve, rect, (item28, index21, item29, item30, item31) => apply4(item28 - sleeve.v0, item31));
    }
    if (value6) {
      mesh.tint(sleeve, (x, y, z, w) => 1 - .28 * proportionsHelper4(float32Array[w - sleeve.v0]));
    }
    const sine = Math.sin(bindArmAngle);
    const value9 = -Math.cos(bindArmAngle);
    const apply5 = (first, second) => (Math.abs(first) - body.d.shoulderHalf) * sine + (second - body.d.shoulderY) * value9;
    const weigh = joint ? (x, y, z, w) => this.w.sleeve(x, y, z, apply5(x, y), 1 - proportionsHelper6(0, .05 * height, joint.trunk(x, y, z) - joint.arm(x, y, z)), w) : (x, y, z, w) => this.w.arm(-y, 1, w);
    let cutEdges = [];
    yield;
    if (joint) {
      mesh.move(sleeve, this.skel.bind[facesValue1.armL]);
      this.melt(sleeve, joint, joint.trunk);
      yield;
      const value10 = cloth && featuresHelper69(mesh, sleeve, rows, columns, width, cloth, apply4, value18 => {
        const value19 = (sleeve.v0 + value18) * 3;
        const distance2 = distances[Math.floor(value18 / stride)];
        if (distance2 < 0) {
          return .3;
        }
        return proportionsHelper5(.4, 1, proportionsHelper6(0, .03 * height, joint.seam(mesh.pos[value19], mesh.pos[value19 + 1], mesh.pos[value19 + 2]))) * (cut.cuff ? proportionsHelper6(cut.cuff + .012 * height, cut.cuff - .004 * height, distance2) : 1);
      });
      if (value10 && bends) {
        yield* featuresHelper72(mesh, sleeve, rows, columns, width, value10, apply4, {
          cloth: bends,
          body: this.swell(weigh, true),
          at: (first, second) => featuresHelper84(angleAt(first % stride), distances[Math.floor(first / stride)], upperArm, second)
        });
      }
      yield;
      cutEdges = mesh.clip(sleeve, (x, y, z) => -joint.seam(x, y, z), stride);
      seamUV = this.lines(cutEdges);
      mesh.tint(sleeve, (x, y, z, w) => 1 - .34 * proportionsHelper6(.05 * height, 0, joint.trunk(x, y, z) - joint.arm(x, y, z)) * proportionsHelper6(.1, -.7, mesh.nrm[w * 3 + 1]));
    }
    mesh.weigh(sleeve, weigh);
    if (joint && cut.swing) {
      const value11 = this.skel.bind[facesValue1.armL];
      const value12 = value11.clone().invert();
      const vector3 = new Vector3();
      const clothingResult32 = clothingResult3;
      const value13 = cut.to * .3;
      const value14 = this.panels("sleeve", clothingResult32, (x, y, z) => {
        const value18 = proportionsHelper5(value13, cut.to, x);
        const value19 = ((y + Math.PI / 2) / clothingValue1 % 1 + 1) % 1 * columns;
        const minValue = Math.min(columns - 1, Math.floor(value19));
        let result5 = 0;
        for (; result5 < rows - 1 && distances[result5 + 1] > value18;) {
          result5++;
        }
        const value20 = proportionsHelper4((distances[result5] - value18) / (distances[result5] - distances[result5 + 1]));
        const value21 = result5 * stride + minValue;
        const value22 = proportionsHelper5(proportionsHelper5(radii[value21], radii[value21 + 1], value19 - minValue), proportionsHelper5(radii[value21 + stride], radii[value21 + stride + 1], value19 - minValue), value20);
        vector3.set(Math.sin(y) * value22, -value18, Math.cos(y) * value22).applyMatrix4(value11).toArray(z);
      }, weigh, cut.swing, value18 => ({
        flare: Math.sin(value18) < -.5 ? .4 : 1
      }), cut.side ? [cut.side] : [1, -1]);
      this.join(sleeve, value14, clothingResult32, value18 => {
        vector3.fromArray(mesh.pos, value18 * 3).applyMatrix4(value12);
        return [(-vector3.y - value13) / (cut.to - value13), Math.atan2(vector3.x, vector3.z)];
      });
    }
    const thickness = (cut.thick ?? .004) * (height / 1.9);
    if (joint && cut.swing) {
      let result4 = 2;
      for (; result4 < rows - 2 && distances[result4 + 1] > Math.max(.45 * cut.to, .062 * height);) {
        result4++;
      }
      this.inside(sleeve, columns, result4, thickness, false, result4);
    }
    if (cut.roll && joint) {
      const {
        wide,
        dye
      } = cut.roll;
      const value15 = 5;
      const items = [-.012, 6e-4, -.0034, 0, wide * .5, wide];
      const items2 = [-thickness * 1.6, -thickness, thickness * .6, thickness * 1.7, thickness * 1.9, thickness * 1.5];
      const float64Array3 = new Float64Array(3);
      const float64Array4 = new Float64Array(3);
      const apply6 = (first, second) => {
        let result5 = 0;
        for (; result5 < rows - 1 && distances[result5 + 1] > first;) {
          result5++;
        }
        const value18 = proportionsHelper4((distances[result5] - first) / (distances[result5] - distances[result5 + 1]));
        const value19 = (sleeve.v0 + result5 * stride + second) * 3;
        const value20 = value19 + stride * 3;
        for (let index21 = 0; index21 < 3; index21++) {
          float64Array3[index21] = proportionsHelper5(mesh.pos[value19 + index21], mesh.pos[value20 + index21], value18);
          float64Array4[index21] = proportionsHelper5(mesh.nrm[value19 + index21], mesh.nrm[value20 + index21], value18) * .5 + proportionsHelper5(mesh.smo[value19 + index21], mesh.smo[value20 + index21], value18) * .5;
        }
      };
      dye();
      const value16 = mesh.grid(value15, columns, (x, y, z) => {
        apply6(cut.to - Math.max(0, items[x]), y);
        const [float64Array32, float64Array33, float64Array34] = float64Array3;
        const ratio = 1 / (Math.hypot(float64Array4[0], float64Array4[1], float64Array4[2]) || 1);
        const [items3, items4, items5] = [float64Array4[0] * ratio, float64Array4[1] * ratio, float64Array4[2] * ratio];
        let result5 = 0;
        let result6 = 0;
        let result7 = 0;
        if (items[x] < 0) {
          apply6(cut.to - .01, y);
          const ratio2 = -items[x] / .01;
          result5 = (float64Array32 - float64Array3[0]) * ratio2;
          result6 = (float64Array33 - float64Array3[1]) * ratio2;
          result7 = (float64Array34 - float64Array3[2]) * ratio2;
          if (!x) {
            result5 *= -1;
            result6 *= -1;
            result7 *= -1;
          }
        }
        z[0] = float64Array32 + items3 * items2[x] + result5;
        z[1] = float64Array33 + items4 * items2[x] + result6;
        z[2] = float64Array34 + items5 * items2[x] + result7;
      });
      mesh.gridNormals(value16, value15, columns, true);
      mesh.tint(value16, (x, y, z, w) => [.45, .62, .8, 1, 1, .96][Math.floor((w - value16.v0) / stride)]);
      for (let index19 = value16.v0; index19 < value16.v1; index19++) {
        const value17 = (index19 - value16.v0) % stride;
        for (let index20 = 0; index20 < 4; index20++) {
          mesh.si[index19 * 4 + index20] = mesh.si[(sleeve.v0 + value17) * 4 + index20];
          mesh.sw[index19 * 4 + index20] = mesh.sw[(sleeve.v0 + value17) * 4 + index20];
        }
      }
      mesh.rim(mesh.rowEdges(value16, columns, value15, true), thickness * .8, 0, .7);
    } else {
      mesh.rim(mesh.rowEdges(sleeve, columns, 0, false), thickness, joint && cut.swing ? 0 : cut.lining ?? .03, .7);
    }
    if (!joint) {
      mesh.rim(mesh.rowEdges(sleeve, columns, rows, true), thickness, 0, .8);
    }
    sleeve.v1 = mesh.nv;
    sleeve.i1 = mesh.ni;
    yield;
    if (!joint) {
      mesh.move(sleeve, this.skel.bind[facesValue1.armL]);
    }
    const mirror = cut.side === undefined ? this.twin(sleeve) : null;
    if (cut.side === -1) {
      this.flip(sleeve);
    }
    if (cut.on && joint) {
      this.sew(cut.on, cutEdges, 0, cut.side ?? 1);
      if (mirror) {
        this.sew(cut.on, cutEdges, mirror.v0 - sleeve.v0, -1);
      }
    }
  }
  legs = null;
  front(distance) {
    const float64Array2 = new Float64Array(3);
    this.legs?.at(Math.min(distance, this.legs.to), 0, float64Array2);
    return float64Array2[2];
  }
  aside(distance) {
    const float64Array2 = new Float64Array(3);
    const {
      b: value4,
      legs
    } = this;
    const value5 = value4.d.hipHalf + Math.sin(bindLegAngle) * distance;
    let result2 = 1;
    if (legs) {
      for (const item28 of [.5, .9, 1.3, 1.6]) {
        legs.at(Math.min(distance, legs.to), item28, float64Array2);
        result2 = Math.max(result2, Math.hypot(float64Array2[0] - value5, float64Array2[2]) / Math.max(.02, this.front(distance)));
      }
    }
    return Math.min(1.7, result2);
  }
  outline() {
    if (!this.legs) {
      return () => 0;
    }
    const {
      at: sampleLeg,
      to: length
    } = this.legs;
    const {
      b: value4,
      trunk
    } = this;
    const value5 = 40;
    const value6 = 14;
    const value7 = trunk.tOf(value4.y(.5) - Math.min(length, value4.d.thigh * .9));
    const value8 = trunk.tOf(value4.y(.58));
    const float32Array = new Float32Array(value5 * (value6 + 1));
    const float64Array2 = new Float64Array(3);
    for (let index16 = 0; index16 <= 36; index16++) {
      for (let index17 = 0; index17 < 60; index17++) {
        sampleLeg(proportionsHelper5(-.02 * value4.h, length, index16 / 36), index17 / 60 * clothingValue1, float64Array2);
        if (float64Array2[0] < 0) {
          continue;
        }
        const rounded = Math.round((trunk.tOf(float64Array2[1]) - value7) / (value8 - value7) * value6);
        const distance = Math.hypot(float64Array2[0], float64Array2[2]);
        if (!(rounded < 0 || rounded > value6)) {
          for (const item28 of [1, -1]) {
            for (let index18 = -1; index18 <= 1; index18++) {
              const value9 = (Math.round(Math.atan2(float64Array2[0] * item28, float64Array2[2]) / clothingValue1 * value5) + index18 + value5 * 2) % value5;
              float32Array[rounded * value5 + value9] = Math.max(float32Array[rounded * value5 + value9], distance);
            }
          }
        }
      }
    }
    return (first, second) => {
      const value10 = proportionsHelper3((first - value7) / (value8 - value7) * value6, 0, value6 - 1e-4);
      const value11 = (second / clothingValue1 % 1 + 1) % 1 * value5;
      const rounded2 = Math.floor(value10);
      const value12 = Math.floor(value11) % value5;
      const value13 = (value12 + 1) % value5;
      const value14 = value11 - Math.floor(value11);
      return proportionsHelper5(proportionsHelper5(float32Array[rounded2 * value5 + value12], float32Array[rounded2 * value5 + value13], value14), proportionsHelper5(float32Array[rounded2 * value5 + value5 + value12], float32Array[rounded2 * value5 + value5 + value13], value14), value10 - rounded2);
    };
  }
  patch(sample, rowRange, colRange, options2) {
    const {
      g: items
    } = this;
    const value4 = this.n(options2.rows ?? 4, 2);
    const value5 = this.n(options2.cols ?? 5, 2);
    const float64Array2 = new Float64Array(3);
    const float64Array3 = new Float64Array(3);
    const float64Array4 = new Float64Array(3);
    const value6 = options2.paint && options2.size ? this.atlas.rect(options2.size[0], options2.size[1], options2.dens ?? 700, options2.paint) : null;
    const value7 = items.grid(value4, value5, (x, y, z) => {
      const ratio = x / value4;
      const ratio2 = y / value5;
      const value9 = proportionsHelper5(rowRange[0], rowRange[1], ratio);
      const value10 = proportionsHelper5(colRange[0], colRange[1], ratio2);
      const value11 = .001;
      sample(value9, value10, float64Array2);
      sample(value9 + value11, value10, float64Array3);
      sample(value9, value10 + value11, float64Array4);
      let result2 = (float64Array4[1] - float64Array2[1]) * (float64Array3[2] - float64Array2[2]) - (float64Array4[2] - float64Array2[2]) * (float64Array3[1] - float64Array2[1]);
      let result3 = (float64Array4[2] - float64Array2[2]) * (float64Array3[0] - float64Array2[0]) - (float64Array4[0] - float64Array2[0]) * (float64Array3[2] - float64Array2[2]);
      let result4 = (float64Array4[0] - float64Array2[0]) * (float64Array3[1] - float64Array2[1]) - (float64Array4[1] - float64Array2[1]) * (float64Array3[0] - float64Array2[0]);
      const value12 = result2 * float64Array2[0] + result4 * float64Array2[2] < 0 ? -1 : 1;
      const ratio3 = value12 / (Math.hypot(result2, result3, result4) || 1);
      result2 *= ratio3;
      result3 *= ratio3;
      result4 *= ratio3;
      const value13 = options2.lift + (options2.puff ?? 0) * Math.sin(Math.PI * ratio) * Math.sin(Math.PI * ratio2);
      z[0] = float64Array2[0] + result2 * value13;
      z[1] = float64Array2[1] + result3 * value13;
      z[2] = float64Array2[2] + result4 * value13;
    }, options2.flip);
    items.gridNormals(value7, value4, value5, false, options2.flip);
    if (value6) {
      items.map(value7, value6, (item28, index16, item29, item30, item31) => {
        const value9 = item28 - value7.v0;
        item31[0] = value9 % (value5 + 1) / value5 * value6.w;
        item31[1] = Math.floor(value9 / (value5 + 1)) / value4 * value6.h;
      });
    }
    options2.weigh(value7);
    const value8 = options2.shape ? items.clip(value7, (x, y, z, w) => {
      const value9 = w - value7.v0;
      return options2.shape(Math.floor(value9 / (value5 + 1)) / value4, value9 % (value5 + 1) / value5);
    }) : this.border(value7, 1e9);
    items.rim(value8, options2.lift + .004, 0, .6);
    value7.v1 = items.nv;
    value7.i1 = items.ni;
    if (options2.both) {
      this.twin(value7);
    }
    return value7;
  }
  cord(points, radiusX, radiusY, sides, weigh, options2 = {}) {
    const {
      g: value4
    } = this;
    const hull = value4.hull;
    value4.hull = options2.hull ?? true;
    const value5 = value4.sweep(points, () => [radiusX, radiusY], sides, {
      up: options2.up,
      round: options2.round,
      closed: options2.closed,
      sq: options2.sq
    });
    value4.hull = hull;
    weigh(value5);
    return value5;
  }
  pairOf(prefix, parent, points, dynamics) {
    const items = [];
    for (const item28 of [1, -1]) {
      const apply3 = value4 => [value4[0] * item28, value4[1], value4[2]];
      const items2 = [];
      let result2 = item28 > 0 ? parent : this.other(parent);
      for (let index16 = 0; index16 + 1 < points.length; index16++) {
        result2 = this.skel.add(`${prefix}${item28 > 0 ? "L" : "R"}${index16}`, result2, apply3(points[index16]));
        items2.push(result2);
        if (item28 > 0) {
          items.push(result2);
        } else {
          this.pair.set(items[index16], result2);
          this.pair.set(result2, items[index16]);
        }
      }
      this.springs.add(items2, apply3(points[points.length - 1]), {
        ...dynamics,
        wall: dynamics.wall && apply3(dynamics.wall),
        wave: dynamics.wave && apply3(dynamics.wave)
      });
    }
    return items;
  }
  pair = new Map();
  other = value4 => this.pair.get(value4) ?? facesHelper5(value4);
  twin(part) {
    return this.g.mirror(part, this.other);
  }
  flip(part) {
    const {
      g: mesh
    } = this;
    for (let index16 = part.v0; index16 < part.v1; index16++) {
      mesh.pos[index16 * 3] *= -1;
      mesh.nrm[index16 * 3] *= -1;
      mesh.smo[index16 * 3] *= -1;
      for (let index17 = 0; index17 < 4; index17++) {
        mesh.si[index16 * 4 + index17] = this.other(mesh.si[index16 * 4 + index17]);
      }
      mesh.swap(index16);
    }
    for (let index18 = part.i0; index18 < part.i1; index18 += 3) {
      const value4 = mesh.idx[index18 + 1];
      mesh.idx[index18 + 1] = mesh.idx[index18 + 2];
      mesh.idx[index18 + 2] = value4;
    }
  }
}
const clothingResult2 = [0, 1, 2, 3, 4, 5].map(item => item * clothingValue1 / 6);
const clothingResult3 = [0, 1, 2, 3].map(item => item * clothingValue1 / 4);
const clothingObject3 = new Uint16Array(10);
const clothingObject4 = new Float64Array(10);
const clothingObject5 = new Uint8Array(4);
const clothingHelper13 = value => {
  const ratio = value / .6;
  if (value <= 0) {
    return 0;
  }
  return Math.min(1, (ratio < 1 ? ratio * ratio * (1 - ratio / 2) : 1 - .6 / 2 / value) / (1 - .6 / 2));
};
const clothingHelper14 = values => Math.abs(values.length * (values[1] - values[0]) - clothingValue1) < .01;
function clothingHelper15(value, value2, value3, value4, value5 = 0) {
  const elements = value.bind[value2].elements;
  return [elements[0] * value3 + elements[4] * value4 + elements[8] * value5 + elements[12], elements[1] * value3 + elements[5] * value4 + elements[9] * value5 + elements[13], elements[2] * value3 + elements[6] * value4 + elements[10] * value5 + elements[14]];
}
const clothingValue2 = Math.PI;
const clothingValue3 = clothingValue2 * 2;
const clothingValue4 = .03 * clothingValue3;
function clothingHelper16(first, second) {
  const {
    g: items,
    b: first2
  } = first;
  const value = first2.h;
  const value2 = first.n(12, 8);
  const value3 = first.n(second.rows ?? 6, 3);
  first.wraps.push({
    limb: "leg",
    side: second.side,
    from: second.from,
    to: second.to
  });
  const value4 = proportionsHelper13(value3, second.to, second.from, value12 => 1 + 1.1 * proportionsHelper7(value12, first2.d.thigh, .05 * value));
  const apply = (x, y, z) => {
    const value12 = -Math.PI / 2 + y / value2 * clothingValue3;
    z[0] = 0;
    z[1] = -value4[x];
    z[2] = -.004 * value * proportionsHelper7(value4[x], first2.d.thigh + first2.d.shin * .28, first2.d.shin * .5);
    z[3] = Math.sin(value12);
    z[4] = 0;
    z[5] = Math.cos(value12);
  };
  const values = proportionsHelper12(first2.leg, value3, value2, apply, .03 * value, .09 * value);
  const float64Array = new Float64Array(6);
  const value5 = clothingValue4 * value;
  const value6 = second.to - second.from + .004;
  const value7 = first.rnd.range(0, 6);
  const value8 = (second.folds ?? 0) * .0035 * value;
  const float32Array = new Float32Array(values.length);
  const value9 = second.paint ? first.atlas.rect(value5, value6, second.dens ?? 500, second.paint) : null;
  const value10 = items.grid(value3, value2, (x, y, z) => {
    apply(x, y, float64Array);
    const value12 = x * (value2 + 1) + y;
    const value13 = y / value2 * clothingValue3;
    const value14 = value8 ? clothingHelper12(value4[x] * 90 / value + Math.sin(value13 + value7) * 1.4 + value7) : 0;
    const value15 = second.wrinkles ? second.wrinkles.drape.at(y / value2 * value5, value4[x] - second.from + .002) : 0;
    const value16 = values[value12] + second.ease(value4[x], value13 - Math.PI / 2) - value8 * value14 - (second.wrinkles?.deep ?? 0) * value15;
    float32Array[value12] = value14;
    z[0] = float64Array[0] + float64Array[3] * value16;
    z[1] = float64Array[1];
    z[2] = float64Array[2] + float64Array[5] * value16;
  });
  items.gridNormals(value10, value3, value2, true);
  if (value9) {
    items.map(value10, value9, (item, index, item2, item3, item4) => {
      item4[0] = (item - value10.v0) % (value2 + 1) / value2 * value5;
      item4[1] = proportionsHelper3(second.to + item2 + .002, 0, value6);
    });
  }
  const float32Array2 = new Float32Array(8);
  items.each(value10, (x, y, z) => {
    first.w.leg(-z, 1, float32Array2);
    for (let index = 0; index < 4; index++) {
      items.si[x * 4 + index] = float32Array2[index * 2];
      items.sw[x * 4 + index] = float32Array2[index * 2 + 1];
    }
  });
  if (value8) {
    items.tint(value10, (x, y, z, w) => 1 - .25 * float32Array[w - value10.v0]);
  }
  const value11 = (second.thick ?? .003) * (value / 1.9);
  if (second.end !== false) {
    items.rim(items.rowEdges(value10, value2, 0, false), value11, .012, .7);
  }
  if (second.top !== false) {
    items.rim(items.rowEdges(value10, value2, value3, true), value11, .012, .75);
  }
  value10.v1 = items.nv;
  value10.i1 = items.ni;
  items.move(value10, first.skel.bind[facesValue1.thighL]);
  if (second.side === -1) {
    first.flip(value10);
  } else {
    if (second.side === undefined) {
      first.twin(value10);
    }
  }
}
const clothingLimit2 = 10;
class ClothingController1 {
  constructor(values2, value4, value5, top, crisp) {
    this.W = value4;
    this.top = top;
    this.crisp = crisp;
    this.K = new Float64Array(values2.length * clothingLimit2);
    values2.forEach((item28, index16) => {
      const apply3 = value7 => (value7 + Math.PI / 2) / clothingValue3 * value4;
      let result2 = apply3(item28.from[0]);
      let result3 = item28.from[1] * value5 + top;
      let result4 = apply3(item28.to[0]);
      let result5 = item28.to[1] * value5 + top;
      let result6 = (item28.bow ?? 0) * value5;
      const value6 = item28.kind !== "open" && result4 < result2;
      if (value6) {
        [result2, result3, result4, result5] = [result4, result5, result2, result3];
        result6 = -result6;
      }
      const distance = Math.hypot(result4 - result2, result5 - result3);
      this.K.set([(result2 + result4) / 2, (result3 + result5) / 2, (result4 - result2) / distance, (result5 - result3) / distance, distance, result6, item28.w * value5, item28.d, item28.kind === "open" ? 1 : item28.kind === "even" ? 0 : value6 ? 3 : 2, item28.kind === "open" && result6 < 0 ? -1 : 1], index16 * clothingLimit2);
    });
  }
  K;
  xy(first, second) {
    return [(first + Math.PI / 2) / clothingValue3 * this.W, second + this.top];
  }
  at(first, second) {
    const {
      K: values2,
      W: value4
    } = this;
    let result2 = 0;
    for (let index16 = 0; index16 < values2.length; index16 += clothingLimit2) {
      const value5 = first - values2[index16] - value4 * Math.round((first - values2[index16]) / value4);
      const value6 = second - values2[index16 + 1];
      const value7 = .5 + (value5 * values2[index16 + 2] + value6 * values2[index16 + 3]) / values2[index16 + 4];
      if (value7 < 0 || value7 > 1.02) {
        continue;
      }
      const value8 = (value5 * values2[index16 + 3] - value6 * values2[index16 + 2] - values2[index16 + 5] * 4 * value7 * (1 - value7)) * values2[index16 + 9];
      const value9 = 1 - (value8 > 0 ? value8 : value8 * -clothingLimit3) / values2[index16 + 6];
      if (value9 > 0) {
        result2 += (1 - result2) * values2[index16 + 7] * clothingHelper17(value7, values2[index16 + 8]) * Math.pow(value9, this.crisp);
      }
    }
    return result2;
  }
  etch(drawing, second) {
    const {
      K: values2,
      W: value4
    } = this;
    const value5 = 12;
    drawing.save();
    drawing.globalCompositeOperation = "multiply";
    for (let index16 = 0; index16 < values2.length; index16 += clothingLimit2) {
      const [value6, value7, value8, value9, value10, value11,, value12, value13] = values2.subarray(index16, index16 + clothingLimit2);
      const value14 = Array.from({
        length: value5 + 1
      }, (first, second2) => {
        const ratio = second2 / value5;
        const value18 = value11 * 4 * ratio * (1 - ratio);
        const value19 = (ratio - .5) * value10;
        return [value6 + value8 * value19 + value9 * value18, value7 + value9 * value19 - value8 * value18, .0016 * clothingHelper17(Math.min(1, ratio), value13)];
      });
      drawing.fillStyle = `rgb(255,${Math.round(255 - 95 * Math.min(1, value12))},255)`;
      for (const item28 of [-second.w, 0, second.w]) {
        drawing.beginPath();
        for (const [item29, item30, item31] of value14) {
          drawing.lineTo(item29 + item28 + value9 * item31, item30 - value8 * item31);
        }
        for (let index17 = value5; index17 >= 0; index17--) {
          const [value15, value16, value17] = value14[index17];
          drawing.lineTo(value15 + item28 - value9 * value17, value16 + value8 * value17);
        }
        drawing.fill();
      }
    }
    drawing.restore();
  }
  draw(drawing, drawing2, value4, value5, value6 = .4) {
    const {
      K: values2,
      W: value7
    } = this;
    const value8 = 12;
    const value9 = shadeColor(value5, .45);
    const value10 = 9e-4;
    drawing.save();
    drawing2.save();
    drawing.beginPath();
    drawing.rect(-.01, -.01, value4.w + .02, value4.h + .02);
    drawing.clip();
    for (let index16 = 0; index16 < values2.length; index16 += clothingLimit2) {
      const [value11, value12, value13, value14, value15, value16, value17, value18, value19, value20] = values2.subarray(index16, index16 + clothingLimit2);
      const value21 = Math.abs(value13) * value15 / 2 + value17 + Math.abs(value16);
      const value22 = Array.from({
        length: value8 + 1
      }, (first, second) => {
        const ratio = second / value8;
        const value23 = value16 * 4 * ratio * (1 - ratio);
        const value24 = (ratio - .5) * value15;
        const value25 = clothingHelper17(Math.min(1, ratio), value19);
        return [value11 + value13 * value24 + value14 * value23, value12 + value14 * value24 - value13 * value23, value25, value19 === 1 ? value25 * proportionsHelper6(1.04, .72, ratio) : value25];
      });
      const apply3 = (value23, value24, value25, value26, value27) => {
        value23.beginPath();
        for (const [item32, item33, ...item34] of value22) {
          value23.lineTo(item32 + value24 + value14 * value25 * item34[value27 - 2], item33 - value13 * value25 * item34[value27 - 2]);
        }
        for (let index17 = value8; index17 >= 0; index17--) {
          const value28 = value22[index17][value27];
          value23.lineTo(value22[index17][0] + value24 + value14 * value26 * value28, value22[index17][1] - value13 * value26 * value28);
        }
        value23.fill();
      };
      for (const item28 of [-value7, 0, value7]) {
        if (!(value11 + item28 + value21 < 0 || value11 + item28 - value21 > value7)) {
          drawing.globalCompositeOperation = "multiply";
          drawing.fillStyle = `rgba(70,48,104,${value6 * Math.min(1, .35 + .65 * value18)})`;
          apply3(drawing, item28, 0, -value20 * value17 * .7 / clothingLimit3, 2);
          drawing.globalCompositeOperation = "screen";
          drawing.fillStyle = `rgba(255,232,190,${.12 * Math.min(1, value18)})`;
          apply3(drawing, item28, -value20 * value17 * .7 / clothingLimit3, -value20 * value17 * 1.25 / clothingLimit3, 2);
          drawing.globalCompositeOperation = "source-over";
          drawing.fillStyle = value9;
          apply3(drawing, item28, -value10 * (.7 + .6 * value18), value10 * (.7 + .6 * value18), 3);
          for (const [item29, item30, item31] of [[.5 * value18, value17 * .5, value17 * .35], [-.8 * value18, .005, .005], [-1.7 * value18, .0018, .0018]]) {
            drawing2.fillStyle = proportionsHelper23(item29, .7);
            apply3(drawing2, item28, item30, -item31, 2);
          }
        }
      }
    }
    drawing.restore();
    drawing2.restore();
  }
}
const clothingLimit3 = 2;
const clothingHelper17 = (first, second) => {
  if (second === 1) {
    return proportionsHelper6(0, .6, first);
  }
  if (second === 0) {
    return proportionsHelper6(0, .42, first) * proportionsHelper6(1, .58, first);
  }
  const value = second === 3 ? 1 - first : first;
  return proportionsHelper6(0, .16, value) * Math.pow(Math.max(0, 1 - value), .8);
};
// Build the bottoms from waist to hem and mirror the first leg only below detail 2 when opposite shirt tuck samples differ by at most 0.05.
function* buildBottomMesh(outfit, cut) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const height = body.h;
  const dims = body.d;
  const hipY2 = dims.hipsY - dims.hipDrop;
  const hipHalf = dims.hipHalf;
  const legAngle = Math.PI / 30;
  const hipPadding = .035 * height;
  const fullLength = cut.to > dims.thigh * 1.5;
  const trunk = outfit.trunk;
  const waistY = body.y(cut.waist ?? .575);
  const paddedWaistToHip = waistY - (hipY2 - hipPadding);
  const waistToHip = paddedWaistToHip - hipPadding;
  const length = waistToHip + cut.to;
  const tuckAngles = [0, .4, .8, 1.2, 1.6, 2, 2.4, 2.8, clothingValue2];
  const lowestShirtHemY = Math.min(9, ...cut.under.flatMap(value8 => tuckAngles.flatMap(value9 => [value9, -value9]).map(item2 => body.y(.5) + value8.hemAt(item2) * trunk.unit)));
  const cullAboveY = Math.max(lowestShirtHemY + .05 * height, cut.bare);
  const columns = outfit.n(cut.cols ?? 28, 14);
  const rows = outfit.n(cut.rows ?? 18, 8);
  const stride = columns + 1;
  const cuff = cut.cuff ?? 0;
  const distances = proportionsHelper13(rows, length, 0, value8 => (waistY - value8 > cullAboveY ? .45 : 1) * (1 + .6 * proportionsHelper7(value8, paddedWaistToHip, .05 * height)) + (fullLength ? .8 * proportionsHelper7(value8, waistToHip + dims.thigh, .07 * height) + 1.3 * proportionsHelper6(length - .12 * height, length - .05 * height, value8) : .5 * proportionsHelper6(length - .05 * height, length, value8)), cuff ? length - cuff : NaN);
  const crotchY = hipY2 - (cut.crotch ?? .062) * height;
  const cosLeg = Math.cos(legAngle);
  const sinLeg = Math.sin(legAngle);
  const angleAt = value8 => -Math.PI / 2 + value8 % columns / columns * clothingValue3;
  const bodyField = (x, y, z) => {
    let result2 = y > hipY2 - .12 * height ? Math.min(body.torso(x, y, z), body.drape(x, y, z)) : 1;
    if (y < hipY2 + .06 * height) {
      result2 = proportionsHelper8(result2, body.legB(x, y, z), .03 * height);
    }
    return result2;
  };
  const axisAt = value8 => {
    const maxValue = Math.max(0, value8 - waistToHip);
    const value9 = legAngle * proportionsHelper6(paddedWaistToHip - .035 * height, paddedWaistToHip + .05 * height, value8);
    return [hipHalf + (maxValue > 0 ? sinLeg * maxValue : 0), maxValue > 0 ? hipY2 - cosLeg * maxValue : waistY - value8, value9];
  };
  const writeRay = (x, y, z) => {
    const [value8, value9, value10] = axisAt(x);
    const sine = Math.sin(y);
    z[0] = value8;
    z[1] = value9;
    z[2] = 0;
    z[3] = sine * Math.cos(value10);
    z[4] = sine * Math.sin(value10);
    z[5] = Math.cos(y);
    if (sine < -.05) {
      return (value8 + (value9 > crotchY ? .014 * height : -.0012 * height)) / -sine;
    }
    return .2 * height;
  };
  const ray = new Float64Array(6);
  const bodyRadii = proportionsHelper12(bodyField, rows, columns, (x, y, z) => {
    writeRay(distances[x], angleAt(y), z);
  }, .05 * height, (first, second) => Math.min(.2 * height, writeRay(distances[first], angleAt(second), ray)), 1e-4);
  if (cut.over) {
    for (let index = 0; index < bodyRadii.length; index++) {
      bodyRadii[index] += cut.over(distances[Math.floor(index / stride)] - waistToHip, angleAt(index % stride));
    }
  }
  yield;
  const radii = new Float32Array(bodyRadii.length);
  for (let index2 = 0; index2 <= columns; index2++) {
    const value = angleAt(index2);
    const value2 = cut.slope(value);
    let result = 0;
    for (let index3 = rows; index3 >= 0; index3--) {
      const value3 = index3 * stride + index2;
      const value4 = cuff ? proportionsHelper6(length - cuff - .001 * height, length - cuff + .004 * height, distances[index3]) : 0;
      result = Math.max(bodyRadii[value3] + cut.ease(distances[index3] - waistToHip, value), index3 < rows ? result - value2 * (distances[index3] - distances[index3 + 1]) : 0);
      radii[value3] = result = proportionsHelper5(result, bodyRadii[value3] + .0032 * height, value4);
    }
  }
  const massScale = (.052 * body.mass + .02) / .072;
  const width = massScale * .072 * height * clothingValue3 * .92;
  const atlasHeight = length + .008;
  const foldScale = Math.min(1.2, Math.pow(massScale, 1.3));
  const foldDepth = cut.deep * foldScale;
  const rowExtrema = Array.from({
    length: rows + 1
  }, (first, second) => {
    const items = [0, 0, 0, 0];
    for (let index4 = 0; index4 <= columns; index4++) {
      const value8 = second * stride + index4;
      const minValue = Math.min(radii[value8], writeRay(distances[second], angleAt(index4), ray));
      const value9 = ray[0] + ray[3] * minValue;
      const value10 = ray[5] * minValue;
      if (value10 > items[1]) {
        items[0] = value9;
        items[1] = value10;
      }
      if (value10 < items[3]) {
        items[2] = value9;
        items[3] = value10;
      }
    }
    return items;
  });
  const sampleGrid = (x, y, z) => {
    const value8 = ((z + Math.PI / 2) / clothingValue3 % 1 + 1) % 1 * columns;
    const minValue = Math.min(columns - 1, Math.floor(value8));
    const value9 = value8 - minValue;
    let result2 = 0;
    for (; result2 < rows - 1 && distances[result2 + 1] > y;) {
      result2++;
    }
    const value10 = proportionsHelper4((distances[result2] - y) / (distances[result2] - distances[result2 + 1]));
    const value11 = result2 * stride + minValue;
    return proportionsHelper5(proportionsHelper5(x[value11], x[value11 + 1], value9), proportionsHelper5(x[value11 + stride], x[value11 + stride + 1], value9), value10);
  };
  const makeSurface = (first, second) => (x, y, z) => {
    const value8 = x + waistToHip;
    const value9 = sampleGrid(first, value8, y);
    const [value10, value11, value12] = axisAt(second ? sampleGrid(second, value8, y) : value8);
    const sine = Math.sin(y);
    z[0] = value10 + sine * Math.cos(value12) * value9;
    z[1] = value11 + sine * Math.sin(value12) * value9;
    z[2] = Math.cos(y) * value9;
  };
  const restSurface = makeSurface(radii);
  outfit.legs = {
    at: makeSurface(radii.map((item2, index4) => item2 + .36 * foldDepth * proportionsHelper6(.03 * height, .1 * height, distances[Math.floor(index4 / stride)]))),
    to: cut.to
  };
  const baseWeights = outfit.w.bottom(lowestShirtHemY, hipY2 - crotchY);
  const ankleLimitY = hipY2 - (dims.thigh + dims.shin - .034 * height) * cosLeg;
  const weigh = fullLength ? (x, y, z, w) => baseWeights(x, Math.max(y, ankleLimitY), z, w) : baseWeights;
  const shortCutFactor = proportionsHelper6(.8, .65, cut.to / dims.thigh);
  let bindPart = value8 => mesh.weigh(value8, weigh);
  if (cut.swing) {
    const {
      from,
      o: swing
    } = cut.swing;
    const thigh = dims.thigh;
    const apply = value8 => Math.max(proportionsHelper6(.25, -.5, Math.sin(value8)), proportionsHelper6(.1, .6, Math.cos(value8)));
    const apply2 = value8 => proportionsHelper5(from, Math.max(from, hipY2 - crotchY + .014 * height), apply(value8));
    const value5 = proportionsHelper6(-.01 * height, .04 * height, cut.to - thigh);
    const value6 = fullLength ? weigh : (x, y, z, w) => weigh(x, Math.max(y, hipY2 - thigh + proportionsHelper5(.045 * height * (1 - value5), -.02 * height, proportionsHelper6(.02 * height, -.04 * height, z))), z, w);
    const value7 = outfit.panels("leg", clothingResult2, (x, y, z) => {
      restSurface(proportionsHelper5(apply2(y), cut.to, x), y, z);
      z[0] = Math.max(z[0], .002 * height);
    }, weigh, swing, value8 => {
      const value9 = proportionsHelper6(.2, -.8, Math.sin(value8));
      const value10 = proportionsHelper6(.2, .8, Math.cos(value8));
      const value11 = proportionsHelper6(.2, .8, -Math.cos(value8));
      return {
        flare: proportionsHelper5(1, .45, value9) * proportionsHelper5(1, .5, value10) * proportionsHelper5(1, .45, value11 * shortCutFactor),
        give: proportionsHelper5(1, .6, value9) * proportionsHelper5(1, proportionsHelper5(.15, .6, value5), value10)
      };
    }, [1, -1], value6);
    bindPart = value8 => {
      mesh.weigh(value8, weigh);
      outfit.join(value8, value7, clothingResult2, value9 => {
        const value10 = value9 * 3;
        const ratio = (hipY2 - mesh.pos[value10 + 1]) / cosLeg;
        const angle = Math.atan2(mesh.pos[value10] - hipHalf - sinLeg * Math.max(0, ratio), mesh.pos[value10 + 2]);
        const value11 = apply2(angle);
        return [(ratio - value11) / (cut.to - value11), angle];
      });
    };
  }
  const canMirror = outfit.detail < 2 && !cut.under.some(item2 => tuckAngles.some(item3 => Math.abs(item2.tuck(item3) - item2.tuck(-item3)) > .05));
  const tuckBlend = (first, second) => proportionsHelper6(.7, .96, first.tuck(second));
  const frontDepth = new Float32Array(rows + 1);
  const vertexRanges = [];
  const buildLeg = function* (value8) {
    const value9 = canMirror ? [1, -1] : [value8 ? -1 : 1];
    const clothingController1 = new ClothingController1(cut.folds[value8].map(item2 => ({
      ...item2,
      w: item2.w * foldScale
    })), width, height, waistToHip + .004, cut.crisp);
    const float32Array = new Float32Array(bodyRadii.length);
    const float32Array2 = new Float32Array(bodyRadii.length);
    const float32Array3 = new Float32Array(bodyRadii.length);
    const values = new Float32Array(bodyRadii.length).fill(1);
    const float32Array4 = new Float32Array(bodyRadii.length * 3);
    const value10 = Array.from({
      length: stride
    }, (first, second) => {
      let result3 = 0;
      for (const item2 of [-2, -1, 0, 1, 2]) {
        result3 += clothingController1.at((second + columns + item2 * columns / 60) % columns / columns * width, length + .004) / 5;
      }
      return (cut.lift?.(value8, angleAt(second)) ?? 0) + .6 * foldDepth * result3 * proportionsHelper5(.35, 1, proportionsHelper6(-.9, 0, Math.sin(angleAt(second))));
    });
    const float32Array5 = new Float32Array(0);
    const options2 = {
      hem: float32Array5,
      slit: float32Array5,
      middle: float32Array5
    };
    const value11 = cut.bends && new ClothingController1(cut.bends[value8].map(item2 => ({
      ...item2,
      w: item2.w * foldScale
    })), width, height, waistToHip + .004, cut.crisp);
    const value12 = outfit.atlas.rect(width, atlasHeight, cut.dens, (x, y, z) => {
      cut.paint(x, y, z, options2, clothingController1, value8);
      value11?.etch(z, y);
    });
    const value13 = mesh.grid(rows, columns, (x, y, z) => {
      const value39 = x * stride + y;
      const value40 = angleAt(y);
      const value41 = fullLength ? 0 : value10[y] * proportionsHelper6(.075 * height, cut.to, distances[x] - waistToHip);
      const value42 = float32Array2[value39] = distances[x] - value41;
      const value43 = writeRay(value42, value40, ray);
      const value44 = value41 ? sampleGrid(bodyRadii, value42, value40) : bodyRadii[value39];
      const maxValue3 = Math.max(radii[value39], value44 + .0025 * height);
      const value45 = ray[1] < crotchY ? Math.max(Math.min(value43, value44), proportionsHelper8(maxValue3, value43, .03 * height)) : Math.min(value43, maxValue3);
      z[0] = ray[0] + ray[3] * value45;
      z[1] = ray[1] + ray[4] * value45;
      z[2] = ray[2] + ray[5] * value45;
      const value46 = proportionsHelper6(crotchY - .04 * height, crotchY + .01 * height, z[1]);
      const value47 = z[2] > 0 ? 0 : 2;
      const value48 = rowExtrema[x][value47 + 1];
      if (value46 > 0 && z[0] < rowExtrema[x][value47]) {
        z[2] = proportionsHelper5(z[2], value48 * proportionsHelper5(.985, 1, proportionsHelper6(crotchY + .03 * height, crotchY + .08 * height, z[1])), value46 * (value47 ? .8 : 1) * proportionsHelper6(.02, .42, z[2] / value48));
      }
      const value49 = float32Array3[value39] = clothingController1.at(y / columns * width, distances[x] + .004) * (cut.calm?.(distances[x] - waistToHip, value40) ?? 1) * proportionsHelper5(proportionsHelper6(0, .03 * height, z[0]), 1, proportionsHelper6(crotchY + .012 * height, crotchY - .02 * height, z[1]));
      const maxValue4 = Math.max(foldDepth * (.36 * proportionsHelper4((value45 - value44) / (.014 * height)) * proportionsHelper6(.03 * height, .1 * height, distances[x]) - value49), value44 + (fullLength ? .002 : proportionsHelper5(.002, .0075, proportionsHelper6(.04 * height, .16 * height, distances[x] - waistToHip))) * height - value45);
      float32Array[value39] = value45 + maxValue4;
      const items5 = [z[0] + ray[3] * maxValue4, z[1] + ray[4] * maxValue4, z[2] + ray[5] * maxValue4];
      if (z[1] < crotchY) {
        items5[0] = Math.max(items5[0], .0012 * height);
      }
      for (const item2 of cut.under) {
        const [value50, value51] = trunk.where(items5[0], items5[1], items5[2]);
        for (const item3 of value9) {
          const value52 = value51 * item3;
          const value53 = item2.hemAt(value52);
          const distance = Math.hypot(items5[0], items5[2]);
          const value54 = tuckBlend(item2, value52);
          const value55 = item2.r0(Math.max(value50, value53), value52) - .009 * height + Math.max(0, (value53 - value50) * trunk.unit - .016 * height) + .06 * height * value54;
          if (value55 > .02 * height && distance > value55) {
            items5[0] *= value55 / distance;
            items5[2] *= value55 / distance;
          }
          values[value39] = Math.min(values[value39], (value53 - value50) * trunk.unit + value54);
        }
      }
      float32Array4.set(items5, value39 * 3);
      if (items5[0] < .034 * height) {
        frontDepth[x] = Math.max(frontDepth[x], items5[2]);
      }
    });
    for (let index4 = 0; index4 < values.length; index4++) {
      mesh.lie[value13.v0 + index4] = skeletonHelper3(-values[index4]);
    }
    yield;
    mesh.gridNormals(value13, rows, columns, true);
    mesh.smo.set(mesh.nrm.subarray(value13.v0 * 3, value13.v1 * 3), value13.v0 * 3);
    featuresHelper74(mesh, value13, rows, columns, true);
    mesh.pos.set(float32Array4, value13.v0 * 3);
    mesh.gridNormals(value13, rows, columns, true);
    featuresHelper73(mesh, value13, rows, columns);
    mesh.map(value13, value12, (item2, index10, item3, item4, item5) => {
      const value39 = item2 - value13.v0;
      item5[0] = value39 % stride / columns * width;
      item5[1] = proportionsHelper3(length - distances[Math.floor(value39 / stride)] + .004, 0, atlasHeight);
    });
    bindPart(value13);
    yield;
    const apply3 = (x, y, z) => 1 - Math.max(.36 * proportionsHelper6(.03 * height, 0, x), .34 * proportionsHelper6(.1, -.6, z) * proportionsHelper5(1, .3, proportionsHelper6(crotchY - .06 * height, crotchY - .3 * height, y))) * proportionsHelper6(crotchY + .03 * height, crotchY - .02 * height, y);
    mesh.tint(value13, (x, y, z, w) => {
      const value39 = w - value13.v0;
      return (1 - .16 * float32Array3[value39]) * apply3(x, y, mesh.nrm[w * 3]) * proportionsHelper5(.68, 1, proportionsHelper6(-.002 * height, .018 * height, values[value39]));
    });
    if (value11) {
      const length2 = bodyRadii.length;
      const value14 = mesh.nrm.slice(value13.v0 * 3, (value13.v0 + length2) * 3);
      const value15 = .8 * dims.thigh;
      const apply4 = value39 => fullLength && distances[Math.floor(value39 / stride)] - waistToHip > value15 ? proportionsLimit13 : proportionsLimit16;
      const float64Array = new Float64Array(8);
      const float32Array6 = new Float32Array(length2);
      for (let index5 = 0; index5 < length2; index5++) {
        if (index5 % 700 === 699) {
          yield;
        }
        const value16 = distances[Math.floor(index5 / stride)] - waistToHip;
        const value17 = angleAt(index5 % stride);
        const cosine = Math.cos(value17);
        const value18 = float32Array4[index5 * 3];
        const value19 = index5 * 3;
        const value20 = proportionsHelper6(-.03 * height, .012 * height, value16) * proportionsHelper6(.002 * height, .03 * height, value18) * (fullLength ? proportionsHelper6(0, .05 * height, Math.abs(value16 - value15)) : 1) * (cut.calm?.(value16, value17) ?? 1);
        const value21 = value11.at(index5 % stride / columns * width, distances[Math.floor(index5 / stride)] + .004) * value20;
        const maxValue = Math.max(0, float32Array[index5] - bodyRadii[index5] - (fullLength ? .004 : proportionsHelper5(.004, .0145, proportionsHelper6(cut.to - .15 * height, cut.to - .1 * height, value16))) * height);
        const value22 = values[index5] < 1 ? proportionsHelper6(.22 * height, .08 * height, values[index5]) : 0;
        const value23 = apply4(index5) === proportionsLimit13 ? .7 * proportionsHelper6(.08 * height, .02 * height, Math.abs(value16 - dims.thigh)) : proportionsHelper5(.4, 1, value22) * proportionsHelper6(.95 * dims.thigh, .7 * dims.thigh, value16);
        const value24 = apply4(index5) === proportionsLimit16 ? (fullLength ? proportionsHelper5(.017, .03, value22) * height * proportionsHelper6(.12 * height, .04 * height, value16) : .017 * height * proportionsHelper6(.075 * height, .03 * height, value16) * proportionsHelper6(.12 * height, .17 * height, cut.to - value16)) * proportionsHelper6(-.03 * height, 0, value16) * proportionsHelper6(-.1, .5, cosine) * proportionsHelper6(.006 * height, .035 * height, value18) : 0;
        const value25 = Math.max(-maxValue, foldDepth * (.6 * value20 * float32Array3[index5] - 1.2 * value21) - maxValue * value23 * proportionsHelper6(-.5, .35, cosine) * proportionsHelper6(.002 * height, .03 * height, value18)) - value24;
        const value26 = fullLength ? 0 : height * proportionsHelper6(.09 * height, 0, cut.to - value16) * proportionsHelper5(.022 * proportionsHelper6(.5, -.3, Math.sin(value17)) * proportionsHelper6(-.7, 0, cosine), -.03 * proportionsHelper6(-.1, .6, cosine), shortCutFactor);
        writeRay(float32Array2[index5], value17, ray);
        const value27 = body.work(float32Array4[value19], float32Array4[value19 + 1], float32Array4[value19 + 2], float64Array);
        const value28 = value27 && float64Array[3] === apply4(index5) ? value27 : 0;
        for (let index6 = 0; index6 < 3; index6++) {
          mesh.pos[(value13.v0 + index5) * 3 + index6] = float32Array4[value19 + index6] + ray[3 + index6] * value25 + float64Array[index6] * value28;
        }
        mesh.pos[(value13.v0 + index5) * 3] -= sinLeg * value26;
        mesh.pos[(value13.v0 + index5) * 3 + 1] += cosLeg * value26;
        float32Array6[index5] = .35 * value21 - .15 * float32Array3[index5] * value20;
      }
      mesh.gridNormals(value13, rows, columns, true);
      for (let index7 = 0; index7 < length2; index7++) {
        const value29 = index7 * 3;
        const value30 = (value13.v0 + index7) * 3;
        const nrm = mesh.nrm;
        const pos = mesh.pos;
        mesh.gives.set(value13.v0 + index7, [pos[value30] - float32Array4[value29], pos[value30 + 1] - float32Array4[value29 + 1], pos[value30 + 2] - float32Array4[value29 + 2], apply4(index7), nrm[value30] - value14[value29], nrm[value30 + 1] - value14[value29 + 1], nrm[value30 + 2] - value14[value29 + 2], float32Array6[index7]]);
      }
      mesh.pos.set(float32Array4, value13.v0 * 3);
      mesh.nrm.set(value14, value13.v0 * 3);
      yield;
    }
    mesh.each(value13, (x, y, z) => {
      const value39 = mesh.smo[x * 3];
      if (y < .05 * height && Math.abs(z - crotchY + .04 * height) < .07 * height && value39 < .15 || !fullLength && z < crotchY && value39 < -.3) {
        mesh.srf[x * 3 + 2] = -1;
      }
    });
    mesh.clip(value13, value39 => -value39, stride);
    const value31 = cut.slit?.(value8);
    if (value31) {
      const value32 = (value31[0] + Math.PI / 2) / clothingValue3 * width;
      mesh.clip(value13, (x, y, z, w) => value31[1] * (1 - ((mesh.uv[w * 2 + 1] - .004) / value31[2]) ** 1.4) - Math.abs(mesh.uv[w * 2] - value32), stride);
    }
    mesh.each(value13, (first, second) => {
      if (second < 1e-5) {
        const value39 = first * 3;
        mesh.pos[value39] = 0;
        mesh.nrm[value39] = 0;
        const ratio = 1 / (Math.hypot(mesh.nrm[value39 + 1], mesh.nrm[value39 + 2]) || 1);
        mesh.nrm[value39 + 1] *= ratio;
        mesh.nrm[value39 + 2] *= ratio;
        outfit.middle(first);
      }
    });
    const values2 = outfit.border(value13, width).slice();
    const items = [];
    const items2 = [];
    const items3 = [];
    const items4 = [];
    for (let index8 = 0; index8 < values2.length; index8 += 2) {
      const value33 = values2[index8];
      const value34 = values2[index8 + 1];
      const maxValue2 = Math.max(mesh.uv[value33 * 2 + 1], mesh.uv[value34 * 2 + 1]);
      if (mesh.pos[value33 * 3] < 1e-5 && mesh.pos[value34 * 3] < 1e-5) {
        items4.push(value33, value34);
        continue;
      }
      items.push(value33, value34);
      if (maxValue2 < .0042) {
        items2.push(value33, value34);
      } else {
        if (maxValue2 < atlasHeight * .6) {
          items3.push(value33, value34);
        }
      }
    }
    options2.hem = outfit.lines(items2);
    options2.slit = outfit.lines(items3);
    options2.middle = outfit.lines(items4);
    const value35 = (cut.thick ?? .0055) * (height / 1.9);
    const value36 = cut.swing && !fullLength ? paddedWaistToHip - .035 * height : fullLength && value31 ? length - value31[2] - .05 * height : 0;
    mesh.rim(items, value35, value36 ? 0 : cut.lining ?? .07, .7);
    if (value36) {
      let result2 = 2;
      for (; result2 < rows - 2 && distances[result2] > value36;) {
        result2++;
      }
      const value37 = mesh.nv * 3;
      outfit.inside(value13, columns, result2, value35, true);
      const value38 = hipY2 - (value36 - waistToHip) * cosLeg;
      for (let index9 = value37; index9 < mesh.nv * 3; index9++) {
        mesh.col[index9] = Math.min(1, mesh.col[index9] * proportionsHelper5(1.3, .03, proportionsHelper6(value38 - .075 * height, value38 - .012 * height, mesh.pos[index9 - index9 % 3 + 1])));
      }
    }
    value13.v1 = mesh.nv;
    value13.i1 = mesh.ni;
    mesh.each(value13, (x, y, z, w) => {
      let result3 = 0;
      if (z > lowestShirtHemY - .014 * height) {
        for (const item2 of cut.under) {
          for (const item3 of value9) {
            const value39 = Math.atan2(y, w) * item3;
            const value40 = body.y(.5) + item2.hemAt(value39) * trunk.unit;
            result3 = Math.max(result3, proportionsHelper6(value40 - .014 * height, value40 + .002 * height, z) * (1 - tuckBlend(item2, value39)));
          }
        }
      }
      mesh.ink[x] *= (1 - result3) * proportionsHelper6(.02 * height, .06 * height, Math.hypot(y, (z - crotchY) * .8, w * .5));
    });
    mesh.drop(value13, value39 => mesh.pos[value39 * 3 + 1] > cullAboveY);
    vertexRanges[value8] = [value13.v0, value13.v0 + bodyRadii.length];
    if (value8) {
      outfit.flip(value13);
    } else {
      if (canMirror) {
        outfit.twin(value13);
      }
    }
    return makeSurface(float32Array, float32Array2);
  };
  const surfaces = [];
  for (const item of canMirror ? [0] : [0, 1]) {
    surfaces.push(yield* buildLeg(item));
    yield;
  }
  const frontAtY = value8 => {
    const value9 = value8 > hipY2 ? waistY - value8 : waistToHip + (hipY2 - value8) / cosLeg;
    let result2 = 0;
    for (; result2 < rows - 1 && distances[result2 + 1] > value9;) {
      result2++;
    }
    return proportionsHelper5(frontDepth[result2], frontDepth[result2 + 1], proportionsHelper4((distances[result2] - value9) / (distances[result2] - distances[result2 + 1])));
  };
  return {
    at: surfaces[0],
    cling: bindPart,
    front: frontAtY,
    both: callback => surfaces.forEach((item2, index4) => {
      const value8 = callback(item2, index4);
      if (index4) {
        outfit.flip(value8);
      }
      mesh.ride(value8, ...vertexRanges[index4]);
      if (surfaces.length < 2) {
        outfit.twin(value8);
      }
    })
  };
}
// Fill the base color first and position trim and accent motifs from the panel layout, using seeded randomness for scattered prints.
function paintGarmentPattern(colorCtx, rect, pattern, palette, layout, random, reliefCtx) {
  const {
    base,
    trim,
    accent
  } = palette;
  const width = rect.w;
  const hem = layout.hem;
  proportionsHelper1(colorCtx, rect, base);
  const fillPolygon = (first, fillStyle) => {
    colorCtx.fillStyle = fillStyle;
    colorCtx.beginPath();
    for (const [item9, item10] of first) {
      colorCtx.lineTo(item9, item10);
    }
    colorCtx.closePath();
    colorCtx.fill();
  };
  const fillBand = (x, y, fillStyle) => {
    colorCtx.fillStyle = fillStyle;
    colorCtx.fillRect(-.01, x, width + .02, y);
  };
  const eachPanel = callback => {
    for (const item9 of layout.bottom ? layout.sides : [layout.front, layout.back]) {
      callback(item9, item9 === layout.back ? -1 : 1);
    }
  };
  switch (pattern) {
    case "solid":
      if (layout.bottom && hem > .8) {
        for (const side of layout.sides) {
          for (const item of side < .01 ? [0, width] : [side]) {
            for (const item2 of [-.033, .013]) {
              colorCtx.fillStyle = trim;
              colorCtx.fillRect(item + item2, -.01, .02, rect.h + .02);
            }
          }
        }
      }
      break;
    case "sides":
      {
        const value = layout.flank ? layout.flank + .007 : layout.bottom ? .058 : .05;
        const value2 = layout.flank ? Math.max(.09, value * 1.3) : value * 1.75;
        const value3 = .01;
        const value4 = .012;
        const value5 = trim === base ? accent : trim;
        for (const side2 of layout.sides) {
          for (const item3 of side2 < .01 ? [0, width] : [side2]) {
            fillPolygon([[item3 - value, -.01], [item3 + value, -.01], [item3 + value2, hem + .02], [item3 - value2, hem + .02]], accent);
            for (const item4 of [1, -1]) {
              fillPolygon([[item3 + item4 * (value + value3), -.01], [item3 + item4 * (value + value3 + value4), -.01], [item3 + item4 * (value2 + value3 + value4), hem + .02], [item3 + item4 * (value2 + value3), hem + .02]], value5);
              if (reliefCtx) {
                paintGarmentSeam(colorCtx, reliefCtx, proportionsHelper24([[item3 + item4 * value, -.01], [item3 + item4 * value2, hem + .02]]), base);
              }
            }
          }
        }
        break;
      }
    case "hoops":
      {
        const value6 = layout.bottom ? 2 : 4;
        const value7 = .056;
        const value8 = layout.bottom ? hem - .24 : layout.chest - .056;
        for (let index = 0; index < value6; index++) {
          fillBand(value8 + index * .122 - .007, value7 + .014, trim);
          fillBand(value8 + index * .122, value7, accent);
        }
        break;
      }
    case "pinstripes":
      colorCtx.fillStyle = accent;
      for (let index2 = .026; index2 < width; index2 += .052) {
        colorCtx.fillRect(index2, -.01, .009, rect.h + .02);
      }
      break;
    case "chestband":
      {
        const value9 = layout.bottom ? hem - .15 : layout.chest - .08;
        const value10 = layout.bottom ? .07 : .35;
        fillBand(value9 - .024, value10 + .048, trim);
        fillBand(value9 - .011, value10 + .022, base);
        fillBand(value9, value10, accent);
        break;
      }
    case "sash":
      eachPanel((first, second) => {
        const apply9 = (first2, second2) => {
          const value35 = first - second * .17;
          const value36 = first + second * .2;
          return [[value35 + second * first2, -.02], [value35 + second * (first2 + second2), -.02], [value36 + second * (first2 + second2), hem + .02], [value36 + second * first2, hem + .02]];
        };
        fillPolygon(apply9(-.034, .198), trim);
        fillPolygon(apply9(-.02, .17), accent);
      });
      break;
    case "halves":
      {
        const value11 = layout.bottom ? width * .5 : layout.front;
        const value12 = layout.bottom ? width : layout.back;
        colorCtx.fillStyle = accent;
        colorCtx.fillRect(value11, -.01, value12 - value11, rect.h + .02);
        colorCtx.fillStyle = trim;
        for (const item5 of [value11, value12]) {
          colorCtx.fillRect(item5 - .005, -.01, .01, rect.h + .02);
        }
        break;
      }
    case "checker":
      {
        const value13 = Math.ceil(hem / .06);
        colorCtx.fillStyle = accent;
        for (let index3 = 0; index3 < value13; index3++) {
          const value14 = proportionsHelper3(1.25 - index3 / (value13 * (layout.bottom ? .9 : .62)), 0, 1) * .06;
          if (value14 > .004) {
            for (let index4 = index3 % 2 * .06; index4 < width + .06; index4 += .06 * 2) {
              colorCtx.fillRect(index4 + (.06 - value14) / 2, hem - (index3 + 1) * .06 + (.06 - value14) / 2, value14 + 4e-4, value14 + 4e-4);
            }
          }
        }
        break;
      }
    case "zigzag":
      {
        const apply = (x, y, z) => {
          const items2 = [];
          const maxValue = Math.max(2, Math.round(width / .082 / 2) * 2);
          const ratio = width / maxValue;
          for (let index28 = -1; index28 <= maxValue + 1; index28++) {
            items2.push([index28 * ratio, x + (index28 % 2 ? 0 : .066)]);
          }
          for (let index29 = maxValue + 1; index29 >= -1; index29--) {
            items2.push([index29 * ratio, x + y + (index29 % 2 ? 0 : .066)]);
          }
          fillPolygon(items2, z);
        };
        const value15 = layout.bottom ? hem - .23 : hem - .26;
        apply(value15, .018, trim);
        apply(value15 + .034, .062, accent);
        apply(value15 + .112, .018, trim);
        if (!layout.bottom) {
          apply(layout.chest - .2, .022, accent);
        }
        break;
      }
    case "fade":
      {
        const value16 = layout.bottom ? .25 : .42;
        const value17 = .86;
        const value18 = .026;
        colorCtx.fillStyle = accent;
        colorCtx.fillRect(-.01, hem * value17, width + .02, rect.h);
        for (let index5 = hem * value16, index6 = 0; index5 < hem * value17 + value18; index5 += value18 * .866, index6++) {
          const value19 = Math.sqrt(proportionsHelper3((index5 - hem * value16) / (hem * (value17 - value16)), 0, 1)) * value18 * .66;
          for (let index7 = index6 % 2 * value18 * .5; index7 < width + value18; index7 += value18) {
            colorCtx.beginPath();
            colorCtx.arc(index7, index5, value19, 0, 7);
            colorCtx.fill();
          }
        }
        break;
      }
    case "splatter":
      {
        const apply2 = (x, y, z, fillStyle) => {
          colorCtx.fillStyle = fillStyle;
          colorCtx.beginPath();
          const value35 = 13;
          for (let index28 = 0; index28 <= value35; index28++) {
            const value36 = index28 / value35 * Math.PI * 2;
            const value37 = z * (index28 % 2 ? random.range(.55, .78) : random.range(.95, 1.35));
            colorCtx.lineTo(x + Math.cos(value36) * value37, y + Math.sin(value36) * value37);
          }
          colorCtx.fill();
          for (let index29 = 0; index29 < 9; index29++) {
            const value38 = random.next() * 6.28;
            const value39 = z * random.range(1.4, 2.6);
            const value40 = z * random.range(.06, .2);
            colorCtx.beginPath();
            colorCtx.ellipse(x + Math.cos(value38) * value39, y + Math.sin(value38) * value39, value40 * 1.6, value40, value38, 0, 7);
            colorCtx.fill();
          }
          if (random.next() < .5) {
            colorCtx.fillRect(x - z * .1, y, z * .16, z * random.range(1.6, 2.8));
          }
        };
        const value20 = random.next();
        const value21 = random.next();
        for (let index8 = 0; index8 < (layout.bottom ? 8 : 15); index8++) {
          apply2((value20 + index8 * .7549) % 1 * width, proportionsHelper5(.04, hem, Math.pow((value21 + index8 * .5698) % 1, .8)), index8 % 3 ? random.range(.02, .034) : random.range(.052, .075), index8 % 3 === 2 ? trim : accent);
        }
        break;
      }
    case "waves":
      {
        const apply3 = (value35, value36, value37, value38, fillStyle) => {
          const maxValue = Math.max(2, Math.round(width / value37));
          const ratio = width / maxValue;
          colorCtx.fillStyle = fillStyle;
          colorCtx.beginPath();
          colorCtx.moveTo(-.01, rect.h + .01);
          for (let index28 = -1; index28 <= maxValue; index28++) {
            const value39 = (index28 + value38) * ratio;
            colorCtx.lineTo(value39, value35 + value36);
            colorCtx.bezierCurveTo(value39 + ratio * .35, value35 + value36, value39 + ratio * .55, value35, value39 + ratio * .8, value35 - value36 * .2);
            colorCtx.bezierCurveTo(value39 + ratio * .68, value35 + value36 * .3, value39 + ratio * .75, value35 + value36 * .8, value39 + ratio, value35 + value36);
          }
          colorCtx.lineTo(width + .02, rect.h + .01);
          colorCtx.fill();
        };
        const value22 = hem - (layout.bottom ? .23 : .27);
        apply3(value22, .056, .19, 0, accent);
        apply3(value22 + .068, .05, .17, .4, base);
        apply3(value22 + .1, .05, .17, .4, trim === accent ? shadeColor(accent, .8) : trim);
        apply3(value22 + .155, .04, .15, .15, shadeColor(base, .82));
        break;
      }
    case "flames":
      {
        const apply4 = value35 => layout.bottom ? .8 : proportionsHelper3(hem / .5, .7, 1) * proportionsHelper5(.3, 1.1, proportionsHelper6(.3 * layout.panel, .62 * layout.panel, Math.min(Math.abs(value35 - layout.front), Math.abs(value35 - layout.back))));
        const apply5 = (x, fillStyle, z) => {
          const appearanceRandom = new AppearanceRandom(z);
          const rounded = Math.round(width / .115);
          const ratio = width / rounded;
          colorCtx.fillStyle = fillStyle;
          colorCtx.beginPath();
          colorCtx.moveTo(-.01, rect.h + .01);
          colorCtx.lineTo(-.01, hem - .03);
          for (let index28 = 0; index28 < rounded; index28++) {
            const value35 = index28 * ratio;
            const value36 = (index28 % 2 ? appearanceRandom.range(.1, .14) : appearanceRandom.range(.18, .25)) * x * apply4(value35 + ratio * .4);
            const value37 = appearanceRandom.range(-.012, .018);
            colorCtx.bezierCurveTo(value35 + ratio * .1, hem - value36 * .35, value35 + ratio * .42 + value37, hem - value36 * .45, value35 + ratio * .36 + value37, hem - value36);
            colorCtx.bezierCurveTo(value35 + ratio * .8 + value37, hem - value36 * .6, value35 + ratio * .7, hem - value36 * .25, value35 + ratio, hem - .03);
          }
          colorCtx.lineTo(width + .01, rect.h + .01);
          colorCtx.fill();
        };
        apply5(1, trim, 5);
        apply5(.82, accent, 5);
        apply5(.42, shadeColor(accent, 1.45, "#fff6cf"), 5);
        break;
      }
    case "leaves":
      {
        const apply6 = (value35, value36, value37, value38, fillStyle) => {
          colorCtx.save();
          colorCtx.translate(value35, value36);
          colorCtx.rotate(value38);
          colorCtx.fillStyle = fillStyle;
          colorCtx.beginPath();
          colorCtx.moveTo(0, -value37);
          colorCtx.quadraticCurveTo(value37 * .62, -value37 * .15, 0, value37);
          colorCtx.quadraticCurveTo(-value37 * .62, -value37 * .15, 0, -value37);
          colorCtx.fill();
          colorCtx.strokeStyle = base;
          colorCtx.lineWidth = value37 * .07;
          colorCtx.beginPath();
          colorCtx.moveTo(0, -value37 * .8);
          colorCtx.lineTo(0, value37 * 1.15);
          for (const item9 of [-.4, 0, .4]) {
            colorCtx.moveTo(-value37 * .3, (item9 - .25) * value37);
            colorCtx.lineTo(0, item9 * value37);
            colorCtx.lineTo(value37 * .3, (item9 - .25) * value37);
          }
          colorCtx.stroke();
          colorCtx.restore();
        };
        for (let index9 = .02, index10 = 0; index9 < rect.h + .05; index9 += .145 * .8, index10++) {
          for (let index11 = index10 % 2 * .145 * .5; index11 < width + .03; index11 += .145) {
            apply6(index11 + random.range(-.012, .012), index9 + random.range(-.012, .012), random.range(.052, .07), random.next() * 6.28, (index10 + Math.round(index11 / .145)) % 3 === 0 && trim !== base ? shadeColor(accent, 1.2) : accent);
          }
        }
        break;
      }
    case "bolts":
      {
        const apply7 = (value35, value36, value37, value38, value39) => fillPolygon([[-.12, -1], [.42, -1], [.14, -.22], [.5, -.22], [-.3, 1], [-.06, .08], [-.42, .08]].map(([item9, item10]) => [value35 + item9 * value37 * value38, value36 + item10 * value37]), value39);
        const items = [];
        const apply8 = (x, y, z) => {
          apply7(x, y, z * 1.13, 1, trim);
          apply7(x, y, z, 1, accent);
          items.push([x, y, z]);
        };
        if (layout.bottom) {
          for (const side3 of layout.sides) {
            apply8(side3 < .01 ? width * .02 : side3, hem - .17, .15);
          }
        } else {
          for (const side4 of layout.sides) {
            for (const item6 of side4 < .01 ? [.012, width + .012] : [side4]) {
              apply8(item6, hem * .64, .26);
            }
          }
        }
        for (let index12 = 0, index13 = 0; index12 < 60 && index13 < (layout.bottom ? 4 : 6); index12++) {
          const value23 = random.range(.02, width - .02);
          const value24 = random.range(.05, hem - .04);
          const value25 = random.range(.036, .05);
          const value26 = random.next() < .5 ? 1 : -1;
          if (!(!layout.bottom && value24 > layout.chest - .12 && value24 < layout.chest + .33 && Math.min(Math.abs(value23 - layout.front), Math.abs(value23 - layout.back)) < layout.panel * .62 || items.some(([item9, item10, item11]) => Math.abs(value23 - item9) < (value25 + item11) * .6 && Math.abs(value24 - item10) < (value25 + item11) * 1.1))) {
            apply7(value23, value24, value25, value26, index13++ % 3 ? accent : trim);
            items.push([value23, value24, value25 * 2]);
          }
        }
        break;
      }
    case "tiles":
      {
        for (let index14 = hem - Math.ceil(hem / .07) * .07, index15 = 0; index14 < rect.h; index14 += .07, index15++) {
          for (let index16 = 0, index17 = 0; index16 < width; index16 += .07, index17++) {
            const value27 = random.next();
            colorCtx.fillStyle = value27 < .24 ? accent : value27 < .42 ? shadeColor(base, 1.24) : value27 < .54 ? shadeColor(base, .86) : base;
            colorCtx.fillRect(index16, index14, .07, .07);
          }
        }
        colorCtx.fillStyle = shadeColor(base, 1.4, "#ffffff");
        for (let index18 = 0; index18 < width; index18 += .07) {
          colorCtx.fillRect(index18 - .0028, -.01, .0056, rect.h + .02);
        }
        for (let index19 = hem - Math.ceil(hem / .07) * .07; index19 < rect.h; index19 += .07) {
          colorCtx.fillRect(-.01, index19 - .0028, width + .02, .0056);
        }
        break;
      }
    case "grid":
      {
        colorCtx.fillStyle = accent;
        for (let index20 = .076 / 2; index20 < width; index20 += .076) {
          colorCtx.fillRect(index20 - .0036, -.01, .0072, rect.h + .02);
        }
        for (let index21 = 0; index21 < rect.h; index21 += .076) {
          colorCtx.fillRect(-.01, index21 - .0036, width + .02, .0072);
        }
        colorCtx.fillStyle = trim;
        for (let index22 = 0, index23 = 0; index22 < rect.h; index22 += .076, index23++) {
          for (let index24 = .076 / 2, index25 = 0; index24 < width; index24 += .076, index25++) {
            if ((index23 + index25 * 2) % 5 === 0) {
              colorCtx.fillRect(index24 - .011, index22 - .011, .022, .022);
            }
          }
        }
        break;
      }
    case "camo":
      for (const [item7, item8] of [[accent, 17], [shadeColor(base, .7), 13], [trim, 8]]) {
        colorCtx.fillStyle = item7;
        for (let index26 = 0; index26 < item8 * (width / 1.1); index26++) {
          const value28 = random.next() * width;
          const value29 = random.next() * rect.h;
          const value30 = random.range(.03, .06) * (item7 === trim ? .6 : 1);
          colorCtx.beginPath();
          for (let index27 = 0; index27 <= 8; index27++) {
            const value31 = index27 / 8 * 6.283;
            const value32 = value30 * random.range(.6, 1.35);
            const value33 = value28 + Math.cos(value31) * value32 * 1.7;
            const value34 = value29 + Math.sin(value31) * value32;
            if (index27) {
              colorCtx.quadraticCurveTo(value28 + Math.cos(value31 - .4) * value32 * 2.2, value29 + Math.sin(value31 - .4) * value32 * 1.2, value33, value34);
            } else {
              colorCtx.moveTo(value33, value34);
            }
          }
          colorCtx.fill();
        }
      }
      break;
    case "rays":
      eachPanel(value35 => {
        const value36 = layout.bottom ? hem + .02 : hem - .05;
        const value37 = 15;
        const value38 = layout.bottom ? width * .5 : width * .25;
        colorCtx.save();
        colorCtx.beginPath();
        colorCtx.rect(value35 - value38, -.02, value38 * 2, rect.h + .04);
        colorCtx.clip();
        for (let index28 = 0; index28 < value37; index28 += 2) {
          const value39 = Math.PI + index28 / value37 * Math.PI;
          const value40 = Math.PI + (index28 + 1) / value37 * Math.PI;
          fillPolygon([[value35, value36], [value35 + Math.cos(value39) * 1.2, value36 + Math.sin(value39) * 1.2], [value35 + Math.cos(value40) * 1.2, value36 + Math.sin(value40) * 1.2]], accent);
        }
        for (const [item9, item10] of [[base, .1], [trim, .082]]) {
          colorCtx.fillStyle = item9;
          colorCtx.beginPath();
          colorCtx.arc(value35, value36, item10, Math.PI, 0);
          colorCtx.fill();
        }
        colorCtx.restore();
      });
      break;
  }
}
// Choose contrasting fill and outline colors and fit lettering and numbers to the available front and back panels above the hem.
function paintJerseyLettering(colorCtx, layout, lettering) {
  const {
    base,
    trim,
    accent
  } = lettering.dye;
  const scale = lettering.size;
  const simplePattern = lettering.pattern === "solid" || lettering.pattern === "sides" || lettering.pattern === "pinstripes";
  const contrast = value5 => Math.abs(colorBrightness(value5) - colorBrightness(lettering.base));
  const bestDye = [trim, accent, base].reduce((first, second) => contrast(second) > contrast(first) + .12 ? second : first, trim);
  const darker = colorBrightness(bestDye) < colorBrightness(lettering.base);
  const ink = darker && contrast(bestDye) < .3 ? shadeColor(bestDye, .72) : bestDye;
  const outline = lettering.pattern === "halves" || lettering.pattern === "sash" ? darker ? "#fbf6ea" : shadeColor(ink, .3) : [accent, trim, base].find(item2 => contrast(item2) > .12 && Math.abs(colorBrightness(item2) - colorBrightness(ink)) > .12) ?? (darker ? shadeColor(ink, .45) : shadeColor(colorBrightness(lettering.base) > .35 ? lettering.base : ink, .55));
  const drawText = (values2, value5, value6, value7, value8, value9) => {
    const value10 = value7 * (value9 ? .062 : .08);
    const stretch = values2.length > (value9 ? 1 : 5) ? 80 : 118;
    const tall = .9;
    const gap = value9 ? 0 : 3;
    if (!simplePattern) {
      proportionsHelper2(colorCtx, values2, value5 + value10 * .5, value6 + value10 * .5, value7, value8, {
        fill: base,
        stroke: lettering.base,
        line: value10 * 2,
        stretch,
        tall,
        gap
      });
    }
    proportionsHelper2(colorCtx, values2, value5 + value10, value6 + value10, value7, value8, {
      fill: outline,
      stroke: value9 ? outline : undefined,
      line: value10 * .8,
      stretch,
      tall,
      gap
    });
    if (value9) {
      proportionsHelper2(colorCtx, values2, value5, value6, value7, value8, {
        fill: outline,
        stroke: outline,
        line: value10 * .8,
        stretch,
        tall,
        gap
      });
    }
    proportionsHelper2(colorCtx, values2, value5, value6, value7, value8, {
      fill: ink,
      stretch,
      tall,
      gap,
      hole: value9 ? lettering.base : undefined
    });
    if (lettering.e) {
      proportionsHelper2(lettering.e, values2, value5, value6, value7, value8, {
        fill: proportionsHelper23(.3),
        stroke: proportionsHelper23(.3),
        line: value10 * .8,
        stretch,
        tall,
        gap
      });
      proportionsHelper2(lettering.e, values2, value5, value6, value7, value8, {
        fill: proportionsHelper23(.65),
        stretch,
        tall,
        gap,
        hole: value9 ? proportionsHelper23(0) : undefined
      });
    }
  };
  const drawNumber = (x, y, z, w) => {
    const minValue = Math.min(z, layout.hem - .026 - y);
    drawText(lettering.number, x, y + minValue * .5, minValue, w, true);
  };
  const chest = layout.chest;
  if (layout.front > 0) {
    if (lettering.hood && lettering.low && lettering.text) {
      drawText(lettering.text, layout.front, chest + .232 * scale, .07 * scale, layout.panel * .94, false);
      if (lettering.number) {
        drawText(lettering.number, layout.front + .115 * scale, chest + .03 * scale, .085 * scale, .09 * scale, true);
      }
    } else if (lettering.low && !lettering.small) {
      if (lettering.text) {
        drawText(lettering.text, layout.front, Math.min(chest + .335 * scale, layout.hem - .1 * scale), .058 * scale, layout.panel * .79, false);
      }
      if (lettering.number) {
        drawNumber(layout.front, chest + (lettering.text ? .085 : .32) * scale, (lettering.text ? .165 : .205) * scale, layout.panel * .84);
      }
    } else if (lettering.small) {
      if (lettering.number) {
        drawText(lettering.number, layout.front, chest - .01 * scale, .18 * scale * lettering.small, layout.panel * .42, false);
      }
    } else if (lettering.text) {
      const values = lettering.text.length > 7 ? lettering.text.split(" ") : [lettering.text];
      const value = values.length > 1 ? .066 : 0;
      const value2 = lettering.hood ? .064 : 0;
      values.forEach((item2, index) => drawText(item2, layout.front, chest + ((value ? -.03 : -.012) + value * index + value2) * scale, (value ? .058 : .07) * scale, layout.panel * .9, false));
      if (lettering.number) {
        drawNumber(layout.front, chest + ((value ? .02 : .044) + value + value2) * scale, (value ? .16 : lettering.hood ? .15 : .175) * scale, layout.panel * .86);
      }
    } else {
      if (lettering.number) {
        drawNumber(layout.front, chest + (lettering.hood ? .027 : -.028) * scale, (lettering.hood ? .205 : .225) * scale, layout.panel * .92);
      }
    }
  }
  const backTop = chest + (lettering.hood ? .08 : -.068) * scale;
  const backBand = layout.front < 0 && lettering.pattern === "chestband";
  if (backBand) {
    const apply = (...value5) => {
      for (const [item2, item3, item4] of value5) {
        colorCtx.fillStyle = item4;
        colorCtx.fillRect(-.01, item2, 9, item3 - item2);
      }
    };
    const value3 = chest + .012 * scale;
    const value4 = layout.hem - .13;
    apply([value3, chest + .3, base], [value3 + .011, value3 + .024, trim], [value4 - .024, value4 + .084, trim], [value4 - .011, value4 + .071, base], [value4, value4 + .06, accent]);
  }
  const nameShift = lettering.low && lettering.small ? .055 : 0;
  if (lettering.number) {
    drawNumber(layout.back, backTop + (backBand ? .118 : lettering.name ? .072 - nameShift : .02) * scale, (nameShift ? .225 : .255) * scale, layout.panel * 1.02);
  }
  if (lettering.name) {
    drawText(lettering.name, layout.back, backTop + (nameShift ? .292 : .028) * scale, .056 * scale, layout.panel * .86, false);
  }
  if (lettering.worn) {
    for (const item of [layout.front, layout.back]) {
      clothingHelper18(colorCtx, lettering.e, lettering.worn, item, chest + .11 * scale, layout.panel * .46, .16 * scale, lettering.base);
    }
  }
}
function clothingHelper18(drawing, value, iterator, value2, value3, value4, value5, fillStyle) {
  const apply = drawing2 => {
    for (const [item3, item4, item5] of items) {
      drawing2.moveTo(item3, item4);
      for (const [item6, item7] of item5) {
        drawing2.lineTo(item3 + item6, item4 + item7);
      }
    }
  };
  const items = [];
  for (let index = 0; index < 64; index++) {
    const items2 = [];
    const value6 = iterator.next() < .6 ? 0 : 1.3;
    const value7 = 3 + Math.floor(iterator.next() * 4);
    for (let index2 = 0, index3 = 0, index4 = 0; index2 < value7; index2++) {
      const value8 = value6 + iterator.range(-.7, .7);
      const value9 = iterator.range(.004, .011);
      items2.push([index3 += Math.cos(value8) * value9, index4 += Math.sin(value8) * value9]);
    }
    items.push([value2 + iterator.range(-value4, value4), value3 + iterator.range(-value5, value5), items2]);
  }
  for (const [item, item2] of [[drawing, fillStyle], [value, proportionsHelper23(0)]]) {
    if (item) {
      item.strokeStyle = item2;
      item.lineWidth = .0017;
      item.lineCap = "butt";
      item.lineJoin = "miter";
      item.beginPath();
      apply(item);
      item.stroke();
    }
  }
  drawing.fillStyle = fillStyle;
  for (let index5 = 0; index5 < 26; index5++) {
    const value10 = value2 + iterator.range(-value4, value4);
    const value11 = value3 + iterator.range(-value5, value5);
    const value12 = iterator.range(.0012, .0036);
    drawing.beginPath();
    for (let index6 = 0; index6 < 5; index6++) {
      drawing.lineTo(value10 + Math.cos(index6 * 1.26) * value12 * iterator.range(.5, 1.3), value11 + Math.sin(index6 * 1.26) * value12 * iterator.range(.5, 1.3));
    }
    drawing.fill();
  }
}
// Split UV segments at gaps and wrap crossings, then offset each run along its normal while converting to canvas coordinates.
function createOffsetSeamPath(rect, segments, offset = 0) {
  const runs = [];
  let run = [];
  let lastU = NaN;
  let lastV = NaN;
  for (let index = 0; index < segments.length; index += 4) {
    if (Math.abs(segments[index] - segments[index + 2]) > rect.w * .5) {
      lastU = NaN;
      continue;
    }
    if (Math.hypot(segments[index] - lastU, segments[index + 1] - lastV) > 1e-4 || lastU !== lastU) {
      runs.push(run = [[segments[index], segments[index + 1]]]);
    }
    run.push([lastU = segments[index + 2], lastV = segments[index + 3]]);
  }
  const paths = runs.map(items => proportionsHelper24(items.map(([item, item2], index2) => {
    const item3 = items[Math.max(0, index2 - 1)];
    const item4 = items[Math.min(items.length - 1, index2 + 1)];
    const value = item4[0] - item3[0];
    const value2 = item4[1] - item3[1];
    const ratio = offset / (Math.hypot(value, value2) || 1);
    return [item - value2 * ratio, rect.h - item2 - value * ratio];
  })));
  return value => {
    for (const path of paths) {
      path(value);
    }
  };
}
// Shade the seam and indent the relief map before painting extra rows of stitches in a contrasting thread color.
function paintGarmentSeam(colorCtx, reliefCtx, path, fabric, stitchPaths = []) {
  proportionsHelper29(colorCtx, reliefCtx, path, {
    deep: .75,
    wide: .0026,
    shade: shadeColor(fabric, colorBrightness(fabric) > .3 ? .72 : .5)
  });
  for (const stitchPath of stitchPaths) {
    proportionsHelper30(colorCtx, reliefCtx, stitchPath, shadeColor(fabric, colorBrightness(fabric) > .5 ? .8 : 1.28));
  }
}
// Invert UV height for the canvas and skip segments spanning more than half the panel width so strokes stop at the wrap seam.
function strokeGarmentEdges(context, rect, segments, width, color, extraWidth = 0) {
  context.strokeStyle = color;
  context.lineWidth = (width * (width < .01 ? 1 : 1.5) + extraWidth) * 2;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  for (let index = 0; index < segments.length; index += 4) {
    if (!(Math.abs(segments[index] - segments[index + 2]) > rect.w * .5)) {
      context.moveTo(segments[index], rect.h - segments[index + 1]);
      context.lineTo(segments[index + 2], rect.h - segments[index + 3]);
    }
  }
  context.stroke();
}
// Stroke the optional outer stripe before the main trim and layer progressively narrower relief strokes along the same edges.
function paintGarmentTrim(colorCtx, reliefCtx, rect, segments, width, trim, outerStripe) {
  if (outerStripe) {
    strokeGarmentEdges(colorCtx, rect, segments, width, outerStripe, .0055);
  }
  strokeGarmentEdges(colorCtx, rect, segments, width, trim);
  strokeGarmentEdges(reliefCtx, rect, segments, width, proportionsHelper23(-.8), outerStripe ? .0068 : .0012);
  if (outerStripe) {
    strokeGarmentEdges(reliefCtx, rect, segments, width, proportionsHelper23(.25), .0055);
  }
  strokeGarmentEdges(reliefCtx, rect, segments, width, proportionsHelper23(-.3), 4e-4);
  strokeGarmentEdges(reliefCtx, rect, segments, width, proportionsHelper23(.55), -6e-4);
}
function clothingHelper19(drawing, value, value2, value3, value4, value5, value6, fillStyle, value7, callback) {
  const apply = value8 => value8.rect(value3 - value5 / 2, value4 - value6 / 2, value5, value6);
  drawing.fillStyle = "rgba(50,30,80,.35)";
  drawing.fillRect(value3 - value5 / 2 - .0012, value4 - value6 / 2 - 8e-4, value5 + .0032, value6 + .0036);
  drawing.fillStyle = fillStyle;
  drawing.beginPath();
  apply(drawing);
  drawing.fill();
  proportionsHelper28(value, value2, apply, .7, 6e-4);
  drawing.strokeStyle = value7;
  drawing.lineWidth = .0011;
  drawing.strokeRect(value3 - value5 / 2 + .003, value4 - value6 / 2 + .003, value5 - .006, value6 - .006);
  if (typeof callback == "string") {
    proportionsHelper2(drawing, callback, value3, value4, value6 * .42, value5 * .74, {
      fill: value7,
      tall: .9
    });
  } else {
    drawing.fillStyle = value7;
    drawing.beginPath();
    callback(drawing);
    drawing.fill("evenodd");
  }
}
function clothingHelper20(drawing, value, value2, strokeStyle, value3) {
  if (value3) {
    for (const item of [0, .0042]) {
      proportionsHelper30(drawing, value3, proportionsHelper24([[-.01, value2 + item], [value.w + .01, value2 + item]]), strokeStyle);
    }
    return;
  }
  drawing.save();
  drawing.strokeStyle = strokeStyle;
  drawing.lineWidth = .0016;
  drawing.setLineDash([.006, .004]);
  drawing.beginPath();
  drawing.moveTo(0, value2);
  drawing.lineTo(value.w, value2);
  drawing.stroke();
  drawing.restore();
}
const clothingTable1 = [[0, -9.3], [-2.95, -8.35], [-4.6, -5.6], [-4.8, -1.6], [-4.4, 2.6], [-4.8, 6.8], [-5.75, 11.2], [-6.05, 15.4], [-5.1, 19.9], [-2.95, 23.2], [-.5, 24.3], [2.5, 23.1], [5.2, 19.8], [6.5, 15.5], [6.65, 11.3], [6, 7], [5.3, 2.6], [5.1, -1.5], [4.8, -5.6], [3, -8.4]];
const clothingLimit4 = 128;
const clothingLimit5 = 24;
const clothingValue5 = (clothingLimit5 + 1) * 3;
const clothingLimit6 = 12;
function clothingHelper21(values, second = false) {
  const length = values.length;
  const value = second ? -1 : 1;
  const items = values.map(item => item[0]);
  const items2 = values.map(item => item[1]);
  const cubicProfile = new CubicProfile(-items[1], 2 - items[length - 2], [-items[1], ...items, 2 - items[length - 2]], [value * items2[1], ...items2, value * items2[length - 2]], 60);
  return value2 => cubicProfile.at(value2);
}
const clothingHelper22 = value => {
  const value2 = value - Math.floor(value);
  if (value2 < .5) {
    return value2 * 2;
  }
  return 2 - value2 * 2;
};
const clothingHelper23 = value => value - Math.floor(value) < .5 ? -1 : 1;
// Fit the upper to the leg in foot space using 128 samples around the sole and 24 intervals from sole to collar.
class ShoeLast {
  constructor(form, metersPerCm, floorY, soleRise, fitCollar2, legField) {
    this.u = metersPerCm;
    this.yb = floorY;
    this.spring = soleRise;
    this.leg = legField;
    const outline = skeletonHelper8(clothingTable1.map(([item28, item29]) => [item28, 0, item29]), clothingTable1.length * clothingLimit6, true);
    const halfCount = outline.length / 2;
    const arcLengths = [0, 1].map(item28 => {
      const items7 = [0];
      for (let index28 = 1; index28 <= halfCount; index28++) {
        const value32 = outline[item28 * halfCount + index28 - 1];
        const value33 = outline[(item28 * halfCount + index28) % outline.length];
        items7.push(items7[index28 - 1] + Math.hypot(value33[0] - value32[0], value33[2] - value32[2]));
      }
      return items7;
    });
    this.per = (arcLengths[0][halfCount] + arcLengths[1][halfCount]) * metersPerCm;
    for (let index16 = 0; index16 < clothingLimit4; index16++) {
      const value4 = index16 < clothingLimit4 / 2 ? 0 : 1;
      const arcLength = arcLengths[value4];
      const value5 = (index16 - value4 * (clothingLimit4 / 2)) / (clothingLimit4 / 2) * arcLength[halfCount];
      let result2 = 1;
      for (; arcLength[result2] < value5;) {
        result2++;
      }
      const ratio = (value5 - arcLength[result2 - 1]) / (arcLength[result2] - arcLength[result2 - 1]);
      const value6 = outline[value4 * halfCount + result2 - 1];
      const value7 = outline[(value4 * halfCount + result2) % outline.length];
      this.rim[index16 * 4] = proportionsHelper5(value6[0], value7[0], ratio);
      this.rim[index16 * 4 + 1] = proportionsHelper5(value6[2], value7[2], ratio);
    }
    for (let index17 = 0; index17 < clothingLimit4; index17++) {
      const value8 = (index17 + clothingLimit4 - 1) % clothingLimit4 * 4;
      const value9 = (index17 + 1) % clothingLimit4 * 4;
      const value10 = this.rim[value9] - this.rim[value8];
      const value11 = this.rim[value9 + 1] - this.rim[value8 + 1];
      const distance = Math.hypot(value10, value11);
      this.rim[index17 * 4 + 2] = -value11 / distance;
      this.rim[index17 * 4 + 3] = value10 / distance;
    }
    this.lip = clothingHelper21(form.lip);
    this.pad = clothingHelper21(form.pad);
    const makeProfile = (first, second = false) => clothingHelper21(form.net.map(item28 => [item28[0], item28[first]]), second);
    const profiles = [1, 2, 3, 4, 5, 6].map(item28 => makeProfile(item28));
    const fittedCollar = [-1, 1].map(item28 => {
      const items7 = form.net.map(item29 => item29[0] > .31 ? [item29[7] * item28, item29[9]] : fitCollar2(item29[7] * item28, item29[8], item29[9], this.pad(item29[0])));
      return [clothingHelper21(items7.map((item29, index28) => [form.net[index28][0], item29[0]]), true), clothingHelper21(items7.map((item29, index28) => [form.net[index28][0], item29[1]]))];
    });
    const collarX = makeProfile(7, true);
    const collarY = makeProfile(8);
    const collarZ = makeProfile(9);
    const controls = Array.from({
      length: 5
    }, () => new Float64Array(3));
    const tangents = Array.from({
      length: 5
    }, () => new Float64Array(3));
    const samples = new Float64Array(99);
    for (let index18 = 0; index18 < clothingLimit4; index18++) {
      const ratio2 = index18 / clothingLimit4;
      const value12 = clothingHelper22(ratio2);
      const value13 = clothingHelper23(ratio2);
      const [items, items2, items3, items4] = [this.rim[index18 * 4], this.rim[index18 * 4 + 1], this.rim[index18 * 4 + 2], this.rim[index18 * 4 + 3]];
      const items5 = profiles.map(callback3 => callback3(value12));
      const [callback, callback2] = fittedCollar[value13 < 0 ? 0 : 1];
      const value14 = callback(value12);
      const value15 = callback2(value12);
      const value16 = value14 - collarX(value12) * value13;
      const value17 = value15 - collarZ(value12);
      controls[0][0] = items - items3 * .55;
      controls[0][1] = this.lip(value12) - .6;
      controls[0][2] = items2 - items4 * .55;
      controls[4][0] = value14;
      controls[4][1] = collarY(value12);
      controls[4][2] = value15;
      const value18 = value14 - controls[0][0];
      const value19 = value15 - controls[0][2];
      const value20 = -value18 * items4 + value19 * items3;
      for (let index19 = 1; index19 < 4; index19++) {
        const value21 = items5[index19 * 2 - 2];
        const value22 = value20 * [0, .1, .34, .68][index19];
        const value23 = [0, 0, .1, .5][index19];
        controls[index19][0] = controls[0][0] + items3 * value21 - items4 * value22 + value16 * value23;
        controls[index19][1] = controls[0][1] + items5[index19 * 2 - 1];
        controls[index19][2] = controls[0][2] + items4 * value21 + items3 * value22 + value17 * value23;
      }
      const items6 = [0, 1, 2, 3].map(item28 => Math.hypot(controls[item28 + 1][0] - controls[item28][0], controls[item28 + 1][1] - controls[item28][1], controls[item28 + 1][2] - controls[item28][2]) || 1e-6);
      for (let index20 = 0; index20 < 3; index20++) {
        for (let index21 = 1; index21 < 4; index21++) {
          tangents[index21][index20] = (controls[index21 + 1][index20] - controls[index21][index20]) / items6[index21] * (items6[index21 - 1] / (items6[index21] + items6[index21 - 1])) + (controls[index21][index20] - controls[index21 - 1][index20]) / items6[index21 - 1] * (items6[index21] / (items6[index21] + items6[index21 - 1]));
        }
        tangents[0][index20] = 1.5 * (controls[1][index20] - controls[0][index20]) / items6[0] - .5 * tangents[1][index20];
        tangents[4][index20] = 1.5 * (controls[4][index20] - controls[3][index20]) / items6[3] - .5 * tangents[3][index20];
      }
      for (let index22 = 0; index22 <= 32; index22++) {
        const minValue = Math.min(3, index22 >> 3);
        const value24 = index22 / 8 - minValue;
        const value25 = value24 * value24;
        const value26 = value25 * value24;
        for (let index23 = 0; index23 < 3; index23++) {
          samples[index22 * 3 + index23] = (2 * value26 - 3 * value25 + 1) * controls[minValue][index23] + (value26 - 2 * value25 + value24) * items6[minValue] * tangents[minValue][index23] + (3 * value25 - 2 * value26) * controls[minValue + 1][index23] + (value26 - value25) * items6[minValue] * tangents[minValue + 1][index23];
        }
      }
      const float64Array2 = new Float64Array(33);
      for (let index24 = 1; index24 <= 32; index24++) {
        float64Array2[index24] = float64Array2[index24 - 1] + Math.hypot(samples[index24 * 3] - samples[index24 * 3 - 3], samples[index24 * 3 + 1] - samples[index24 * 3 - 2], samples[index24 * 3 + 2] - samples[index24 * 3 - 1]);
      }
      this.len[index18] = float64Array2[32] * metersPerCm;
      for (let index25 = 0, index26 = 1; index25 <= clothingLimit5; index25++) {
        const ratio3 = float64Array2[32] * index25 / clothingLimit5;
        for (; index26 < 32 && float64Array2[index26] < ratio3;) {
          index26++;
        }
        const value27 = proportionsHelper4((ratio3 - float64Array2[index26 - 1]) / (float64Array2[index26] - float64Array2[index26 - 1] || 1));
        const value28 = index18 * clothingValue5 + index25 * 3;
        for (let index27 = 0; index27 < 3; index27++) {
          this.p[value28 + index27] = proportionsHelper5(samples[index26 * 3 - 3 + index27], samples[index26 * 3 + index27], value27) * metersPerCm;
        }
        this.p[value28 + 1] += floorY;
        if (value12 > .5 || index25 < clothingLimit5 * .3) {
          continue;
        }
        const value29 = .3 * metersPerCm;
        const value30 = ((.95 + 2 * this.pad(value12) * index25 / clothingLimit5) * metersPerCm - legField(this.p[value28], this.p[value28 + 1], this.p[value28 + 2])) * proportionsHelper6(.5, .36, value12);
        const value31 = value30 > value29 ? value30 : value30 > -value29 ? (value30 + value29) ** 2 / (4 * value29) : 0;
        this.p[value28] += items3 * value31;
        this.p[value28 + 2] += items4 * value31;
      }
    }
  }
  per;
  lip;
  pad;
  p = new Float64Array(clothingLimit4 * clothingValue5);
  len = new Float64Array(clothingLimit4);
  rim = new Float64Array(clothingLimit4 * 4);
  at(perimeter, rise, out) {
    const value4 = (perimeter - Math.floor(perimeter)) * clothingLimit4;
    const rounded = Math.floor(value4);
    const value5 = Math.min(.999999, Math.max(0, rise)) * clothingLimit5;
    const rounded2 = Math.floor(value5);
    const value6 = clothingHelper24(value4 - rounded, clothingObject11);
    const value7 = clothingHelper24(value5 - rounded2, clothingObject12);
    const value8 = this.p;
    out[0] = out[1] = out[2] = 0;
    for (let index16 = 0; index16 < 4; index16++) {
      const value9 = (rounded + index16 - 1 + clothingLimit4) % clothingLimit4 * clothingValue5;
      for (let index17 = 0; index17 < 4; index17++) {
        const value10 = rounded2 + index17 - 1;
        const value11 = value6[index16] * value7[index17];
        if (value10 < 0) {
          for (let index18 = 0; index18 < 3; index18++) {
            out[index18] += value11 * (2 * value8[value9 + index18] - value8[value9 + 3 + index18]);
          }
        } else if (value10 > clothingLimit5) {
          for (let index19 = 0; index19 < 3; index19++) {
            out[index19] += value11 * (2 * value8[value9 + clothingLimit5 * 3 + index19] - value8[value9 + clothingLimit5 * 3 - 3 + index19]);
          }
        } else {
          for (let index20 = 0; index20 < 3; index20++) {
            out[index20] += value11 * value8[value9 + value10 * 3 + index20];
          }
        }
      }
    }
  }
  frame(perimeter, rise, out) {
    this.at(perimeter, rise, clothingObject6);
    this.at(perimeter - .004, rise, clothingObject7);
    this.at(perimeter + .004, rise, clothingObject8);
    this.at(perimeter, Math.max(0, rise - .02), clothingObject9);
    this.at(perimeter, Math.min(1, rise + .02), clothingObject10);
    const value4 = clothingObject8[0] - clothingObject7[0];
    const value5 = clothingObject8[1] - clothingObject7[1];
    const value6 = clothingObject8[2] - clothingObject7[2];
    let result2 = clothingObject10[0] - clothingObject9[0];
    let result3 = clothingObject10[1] - clothingObject9[1];
    let result4 = clothingObject10[2] - clothingObject9[2];
    let ratio = 1 / (Math.hypot(result2, result3, result4) || 1);
    result2 *= ratio;
    result3 *= ratio;
    result4 *= ratio;
    let result5 = value5 * result4 - value6 * result3;
    let result6 = value6 * result2 - value4 * result4;
    let result7 = value4 * result3 - value5 * result2;
    ratio = 1 / (Math.hypot(result5, result6, result7) || 1);
    result5 *= ratio;
    result6 *= ratio;
    result7 *= ratio;
    out[0] = clothingObject6[0];
    out[1] = clothingObject6[1];
    out[2] = clothingObject6[2];
    out[3] = result2;
    out[4] = result3;
    out[5] = result4;
    out[6] = result5;
    out[7] = result6;
    out[8] = result7;
  }
  across(z, bow = 0, slope = 0) {
    const items = [];
    const float64Array2 = new Float64Array(3);
    for (let index16 = 0; index16 <= 20; index16++) {
      const value4 = proportionsHelper5(.5, 1.5, index16 / 20);
      const value5 = 2 * (value4 - 1);
      const value6 = (z - bow * value5 * value5 + slope * value5) * this.u;
      this.at(value4 / 2, 0, float64Array2);
      if (float64Array2[2] < value6) {
        continue;
      }
      let result2 = 0;
      let result3 = 1;
      for (let index17 = 0; index17 < 12; index17++) {
        const ratio = (result2 + result3) / 2;
        this.at(value4 / 2, ratio, float64Array2);
        if (float64Array2[2] > value6) {
          result2 = ratio;
        } else {
          result3 = ratio;
        }
      }
      items.push([value4, result2]);
    }
    return items;
  }
  length(perimeter) {
    const value4 = (perimeter - Math.floor(perimeter)) * clothingLimit4;
    const rounded = Math.floor(value4);
    return proportionsHelper5(this.len[rounded], this.len[(rounded + 1) % clothingLimit4], value4 - rounded);
  }
  plan(perimeter, out) {
    const value4 = (perimeter - Math.floor(perimeter)) * clothingLimit4;
    const rounded = Math.floor(value4);
    const value5 = rounded * 4;
    const value6 = (rounded + 1) % clothingLimit4 * 4;
    const value7 = value4 - rounded;
    const rim = this.rim;
    out[0] = proportionsHelper5(rim[value5], rim[value6], value7) * this.u;
    out[1] = proportionsHelper5(rim[value5 + 1], rim[value6 + 1], value7) * this.u;
    const value8 = proportionsHelper5(rim[value5 + 2], rim[value6 + 2], value7);
    const value9 = proportionsHelper5(rim[value5 + 3], rim[value6 + 3], value7);
    const ratio = 1 / Math.hypot(value8, value9);
    out[2] = value8 * ratio;
    out[3] = value9 * ratio;
  }
  floor(z) {
    return this.spring(z);
  }
}
const clothingObject6 = new Float64Array(3);
const clothingObject7 = new Float64Array(3);
const clothingObject8 = new Float64Array(3);
const clothingObject9 = new Float64Array(3);
const clothingObject10 = new Float64Array(3);
const clothingObject11 = new Float64Array(4);
const clothingObject12 = new Float64Array(4);
function clothingHelper24(first, second) {
  const value = first * first;
  const value2 = value * first;
  second[0] = -.5 * value2 + value - .5 * first;
  second[1] = 1.5 * value2 - 2.5 * value + 1;
  second[2] = -1.5 * value2 + 2 * value + .5 * first;
  second[3] = .5 * value2 - .5 * value;
  return second;
}
const clothingText1 = "26,14,46";
const clothingHelper25 = value => value === "both" ? [-1, 1] : value === "in" ? [-1] : [1];
function clothingHelper26(x, y, z = 7) {
  const values = [];
  const items = [];
  for (const item of x) {
    const value = values[values.length - 1];
    if (value && value[0] === item[0] && value[1] === item[1] && (value[2] ?? 0) === (item[2] ?? 0)) {
      items[values.length - 1] = true;
    } else {
      values.push(item);
      items.push(false);
    }
  }
  const length = values.length;
  const items2 = [];
  const apply = value6 => values[y ? (value6 + length) % length : Math.min(length - 1, Math.max(0, value6))];
  for (let index = 0; index < (y ? length : length - 1); index++) {
    const value2 = apply(index);
    const value3 = apply(index + 1);
    const value4 = items[index % length] ? value2 : apply(index - 1);
    const value5 = items[(index + 1) % length] ? value3 : apply(index + 2);
    for (let index2 = 0; index2 < z; index2++) {
      const ratio = index2 / z;
      const apply2 = value6 => {
        const [items3, items4, items5, items6] = [value4[value6] ?? 0, value2[value6] ?? 0, value3[value6] ?? 0, value5[value6] ?? 0];
        return .5 * (2 * items4 + (items5 - items3) * ratio + (2 * items3 - 5 * items4 + 4 * items5 - items6) * ratio * ratio + (3 * items4 - items3 - 3 * items5 + items6) * ratio * ratio * ratio);
      };
      items2.push([apply2(0), apply2(1), apply2(2)]);
    }
  }
  if (!y) {
    items2.push(values[length - 1]);
  }
  return items2;
}
function clothingHelper27(values, second) {
  const length = values.length;
  let result = 0;
  for (let index = 0; index < length; index++) {
    const value = values[index];
    const value2 = values[(index + 1) % length];
    result += value[0] * value2[1] - value[1] * value2[0];
  }
  const value3 = result > 0 ? second : -second;
  const items = [];
  let items2 = [];
  for (let index2 = 0; index2 <= length; index2++) {
    const value4 = values[(index2 + length - 1) % length];
    const value5 = values[index2 % length];
    const value6 = values[(index2 + 1) % length];
    const value7 = value6[0] - value4[0];
    const value8 = value6[1] - value4[1];
    const value9 = Math.hypot(value7, value8) || 1;
    const items3 = [value5[0] - value8 / value9 * value3, value5[1] + value7 / value9 * value3];
    let enabled = true;
    for (let index3 = 0; index3 < length && enabled; index3++) {
      const value10 = values[index3];
      const value11 = values[(index3 + 1) % length];
      const value12 = value11[0] - value10[0];
      const value13 = value11[1] - value10[1];
      const minValue = Math.min(1, Math.max(0, ((items3[0] - value10[0]) * value12 + (items3[1] - value10[1]) * value13) / (value12 * value12 + value13 * value13 || 1)));
      enabled = (items3[0] - value10[0] - value12 * minValue) ** 2 + (items3[1] - value10[1] - value13 * minValue) ** 2 > (second * .93) ** 2;
    }
    if (enabled) {
      items2.push(items3);
    } else {
      if (items2.length > 2) {
        items.push(items2);
      }
      items2 = [];
    }
  }
  if (items2.length > 2) {
    items.push(items2);
  }
  return items;
}
class ClothingController2 {
  constructor(value4, value5, value6, last, fine) {
    this.c = value4;
    this.e = value5;
    this.r = value6;
    this.last = last;
    this.fine = fine;
  }
  get cm() {
    return this.last.u;
  }
  pt(x, y, z, w = 0) {
    const value4 = x < 0 ? y / 2 : 1 - y / 2;
    return [value4 * this.last.per, this.r.h - z * this.last.length(value4) - w * this.cm];
  }
  way(x, y, z = false) {
    return clothingHelper26(y, z).map(([item28, item29, item30]) => this.pt(x, item28, item29, item30));
  }
  wrap(items, callback) {
    const per = this.last.per;
    let ratio = 1 / 0;
    let ratio2 = -1 / 0;
    for (const [item28] of items) {
      ratio = Math.min(ratio, item28);
      ratio2 = Math.max(ratio2, item28);
    }
    callback(items);
    if (ratio < .004) {
      callback(items.map(([item29, item30]) => [item29 + per, item30]));
    }
    if (ratio2 > per - .004) {
      callback(items.map(([item29, item30]) => [item29 - per, item30]));
    }
  }
  line(value4, strokeStyle, lineWidth, value5 = false, value6 = 0) {
    const {
      c: drawing
    } = this;
    drawing.strokeStyle = strokeStyle;
    drawing.lineWidth = lineWidth;
    drawing.lineJoin = drawing.lineCap = "round";
    drawing.beginPath();
    value4.forEach(([item28, item29], index16) => index16 ? drawing.lineTo(item28, item29 + value6) : drawing.moveTo(item28, item29 + value6));
    if (value5) {
      drawing.closePath();
    }
    drawing.stroke();
  }
  across(x, y = 0, z = -.3) {
    const values2 = this.last.across(x, y);
    const items = [values2[0][0] - .02, z];
    const items2 = [values2[values2.length - 1][0] + .02, z];
    return [items, items, ...values2, items2, items2];
  }
  outer(callback, callback2) {
    const {
      c: value4,
      e: value5,
      last,
      r: value6
    } = this;
    const value7 = 96;
    for (const item28 of [value4, value5]) {
      item28.save();
      item28.beginPath();
      item28.moveTo(-.02, value6.h + .02);
      for (let index16 = 0; index16 <= value7; index16++) {
        const ratio = index16 / value7;
        item28.lineTo(ratio * last.per + (index16 ? index16 === value7 ? .02 : 0 : -.02), value6.h - callback2(ratio));
      }
      item28.lineTo(last.per + .02, value6.h + .02);
      item28.clip();
    }
    callback();
    value4.restore();
    value5.restore();
  }
  layer(x, fillStyle, z = {}) {
    const {
      c: drawing,
      e: drawing2,
      r: value4
    } = this;
    const {
      on: value5 = "both",
      high: value6 = 1,
      rows: value7 = 1
    } = z;
    for (const item28 of clothingHelper25(value5)) {
      this.wrap(this.way(item28, x, true), value8 => {
        for (const [item29, item30] of [[.0105, .12], [.0068, .16], [.0042, .24]]) {
          this.line(value8, `rgba(${clothingText1},${item30})`, item29, true, .0014);
        }
        this.line(value8, z.edge ?? shadeColor(fillStyle, .4), .0026, true, 5e-4);
        drawing.fillStyle = fillStyle;
        drawing.beginPath();
        proportionsHelper24(value8, true)(drawing);
        drawing.fill();
        proportionsHelper28(drawing2, value4, proportionsHelper24(value8, true), value6, 7e-4);
        drawing.save();
        drawing.beginPath();
        proportionsHelper24(value8, true)(drawing);
        drawing.clip();
        this.line(value8, shadeColor(fillStyle, 1.45), .003, true, .0011);
        this.line(value8, shadeColor(fillStyle, .8), .003, true, -8e-4);
        drawing.restore();
        if (z.puff) {
          drawing2.save();
          drawing2.beginPath();
          proportionsHelper24(value8, true)(drawing2);
          drawing2.clip();
          proportionsHelper28(drawing2, value4, proportionsHelper24(value8, true), value6 + z.puff, .0042);
          drawing2.restore();
        }
        if (z.sewn && this.fine) {
          for (let index16 = 0; index16 < value7; index16++) {
            for (const item31 of clothingHelper27(value8, .0036 + index16 * .0034)) {
              proportionsHelper30(drawing, drawing2, proportionsHelper24(item31), z.sewn, {
                high: value6 + .4,
                pull: .3 - value6,
                long: .0036,
                gap: .0016,
                wide: .0011
              });
            }
          }
        }
      });
    }
  }
  tone(x, fillStyle, z = "both") {
    const {
      c: value4
    } = this;
    for (const item28 of clothingHelper25(z)) {
      this.wrap(this.way(item28, x, true), value5 => {
        value4.fillStyle = fillStyle;
        value4.beginPath();
        proportionsHelper24(value5, true)(value4);
        value4.fill();
      });
    }
  }
  window(x, fillStyle, z = {}) {
    const {
      c: drawing,
      e: value4,
      r: value5
    } = this;
    for (const item28 of clothingHelper25(z.on ?? "both")) {
      this.wrap(this.way(item28, x, true), value6 => {
        this.line(value6, "rgba(255,250,235,0.55)", .0036, true, .0012);
        drawing.fillStyle = fillStyle;
        drawing.beginPath();
        proportionsHelper24(value6, true)(drawing);
        drawing.fill();
        proportionsHelper28(value4, value5, proportionsHelper24(value6, true), -(z.deep ?? .9), 7e-4);
        drawing.save();
        drawing.beginPath();
        proportionsHelper24(value6, true)(drawing);
        drawing.clip();
        z.inside?.(value6);
        for (const [item29, item30] of [[.012, .2], [.007, .28], [.003, .5]]) {
          this.line(value6, `rgba(${clothingText1},${item30})`, item29, true, .0014);
        }
        drawing.restore();
      });
    }
  }
  stroke(x, y, z, w = "both") {
    for (const item28 of clothingHelper25(w)) {
      this.wrap(this.way(item28, x), value4 => this.taper(value4, y, z));
    }
  }
  taper(values2, y, fillStyle) {
    const {
      c: value4
    } = this;
    const length = values2.length;
    const items = [];
    const items2 = [];
    values2.forEach(([item28, item29], index16) => {
      const value5 = values2[Math.max(0, index16 - 1)];
      const value6 = values2[Math.min(length - 1, index16 + 1)];
      const value7 = Math.hypot(value6[0] - value5[0], value6[1] - value5[1]) || 1;
      const ratio = .5 * y * Math.sin(Math.PI * (.06 + .88 * index16 / (length - 1))) / value7;
      items.push([item28 - (value6[1] - value5[1]) * ratio, item29 + (value6[0] - value5[0]) * ratio]);
      items2.push([item28 + (value6[1] - value5[1]) * ratio, item29 - (value6[0] - value5[0]) * ratio]);
    });
    value4.fillStyle = fillStyle;
    value4.beginPath();
    proportionsHelper24([...items, ...items2.reverse()], true)(value4);
    value4.fill();
  }
  seam(x, y, z = {}) {
    const {
      c: value4,
      e: value5,
      r: value6
    } = this;
    for (const item28 of clothingHelper25(z.on ?? "both")) {
      this.wrap(this.way(item28, x), items => {
        proportionsHelper27(value5, value6, proportionsHelper24(items), .004, -(z.deep ?? .8));
        this.line(items, `rgba(${clothingText1},0.22)`, .005, false, .001);
        this.line(items, shadeColor(y, .42), .0022);
        if (z.sewn && this.fine) {
          for (const item29 of [1, -1]) {
            const items2 = items.map(([item30, item31], index16) => {
              const item32 = items[Math.max(0, index16 - 1)];
              const item33 = items[Math.min(items.length - 1, index16 + 1)];
              const value7 = Math.hypot(item33[0] - item32[0], item33[1] - item32[1]) || 1;
              return [item30 - (item33[1] - item32[1]) / value7 * .0032 * item29, item31 + (item33[0] - item32[0]) / value7 * .0032 * item29];
            });
            proportionsHelper30(value4, value5, proportionsHelper24(items2), z.sewn, {
              high: .5,
              pull: .2,
              long: .0036,
              gap: .0016,
              wide: .0011
            });
          }
        }
      });
    }
  }
  fold(x, y, z, w = "both") {
    const {
      e: value4,
      r: value5
    } = this;
    for (const item28 of clothingHelper25(w)) {
      this.wrap(this.way(item28, x), items => {
        proportionsHelper27(value4, value5, proportionsHelper24(items.map(([item29, item30]) => [item29, item30 - .0042])), .007, y * .6);
        proportionsHelper27(value4, value5, proportionsHelper24(items.map(([item29, item30]) => [item29, item30 + .0042])), .007, y * .6);
        proportionsHelper27(value4, value5, proportionsHelper24(items), .0055, -y);
        this.taper(items, .0036, z);
      });
    }
  }
  ground() {
    const {
      c: drawing,
      r: value4,
      last
    } = this;
    const value5 = value4.h - .55 * this.cm;
    drawing.fillStyle = `rgba(${clothingText1},0.6)`;
    drawing.fillRect(-.02, value5, last.per + .04, .03);
    for (const [item28, item29] of [[.016, .14], [.009, .2], [.0045, .3]]) {
      this.line([[-.02, value5], [last.per + .02, value5]], `rgba(${clothingText1},${item29})`, item28);
    }
  }
  rim(callback) {
    const {
      e: value4,
      r: value5,
      last
    } = this;
    const value6 = 96;
    const value7 = Array.from({
      length: value6 + 1
    }, (first, second) => [second / value6 * last.per, value5.h - callback(second / value6)]);
    this.line(value7, `rgba(${clothingText1},0.6)`, .0022);
    proportionsHelper27(value4, value5, proportionsHelper24(value7), .004, -.8);
  }
  wide(x, y, z) {
    const {
      last
    } = this;
    const value4 = x < 0 ? y / 2 : 1 - y / 2;
    const value5 = .006;
    last.at(value4 - value5, z, clothingObject13);
    last.at(value4 + value5, z, clothingObject14);
    return Math.min(6, last.per * 2 * value5 / (Math.hypot(clothingObject13[0] - clothingObject14[0], clothingObject13[1] - clothingObject14[1], clothingObject13[2] - clothingObject14[2]) || 1e-6));
  }
  dot(value4, value5, value6, value7, value8, value9, value10) {
    const {
      c: value11,
      e: value12
    } = this;
    const [value13, value14] = this.pt(value4, value5, value6, value7);
    const value15 = value8 * this.cm * .5;
    const value16 = value15 * this.wide(value4, value5, value6);
    for (const [item28, item29] of [[value11, value9], [value12, proportionsHelper23(value10)]]) {
      item28.fillStyle = item29;
      item28.beginPath();
      item28.ellipse(value13, value14, value16, value15, 0, 0, 7);
      item28.fill();
    }
  }
  eyelet(value4, value5, value6, value7, value8) {
    this.dot(value4, value5, 1, value6 - .05, 1.08, `rgba(${clothingText1},0.34)`, value8);
    this.dot(value4, value5, 1, value6, .9, value7, value8 + .7);
    this.dot(value4, value5, 1, value6 + .03, .62, shadeColor(value7, .55), value8 + .5);
    this.dot(value4, value5, 1, value6, .5, "#120c1c", value8 - 1.6);
  }
  mark(value4, value5, value6, value7, callback) {
    const {
      c: value8,
      e: value9
    } = this;
    const [value10, value11] = this.pt(value4, value5, value6, value7);
    const value12 = this.wide(value4, value5, value6) * this.cm;
    for (const item28 of [value8, value9]) {
      item28.save();
      item28.translate(value10, value11);
      item28.scale(value12, this.cm);
    }
    callback(value8, value9);
    value8.restore();
    value9.restore();
  }
}
const clothingObject13 = new Float64Array(3);
const clothingObject14 = new Float64Array(3);
function clothingHelper28(value, value2, value3, value4, value5, value6) {
  const callback = featuresHelper56(value3, 0, 0, value4);
  for (const [item, item2] of [[value, value5], [value2, proportionsHelper23(value6)]]) {
    item.fillStyle = item2;
    item.beginPath();
    callback(item);
    item.fill("evenodd");
  }
}
class ClothingController3 {
  constructor(x, y, z, last) {
    this.c = x;
    this.e = y;
    this.r = z;
    this.last = last;
  }
  pt(x, y, z) {
    return [(x < 0 ? y / 2 : 1 - y / 2) * this.last.per, this.r.h - z * this.last.u];
  }
  shape(x, fillStyle, z, w = {}) {
    const {
      c: value4,
      e: value5,
      r: value6,
      last
    } = this;
    const items = clothingHelper26(x, true);
    for (const item28 of clothingHelper25(w.on ?? "both")) {
      for (const item29 of [-last.per, 0, last.per]) {
        const items2 = items.map(([item30, item31]) => {
          const [value7, value8] = this.pt(item28, item30, item31);
          return [value7 + item29, value8];
        });
        if (!(Math.max(...items2.map(item30 => item30[0])) < 0 || Math.min(...items2.map(item30 => item30[0])) > last.per)) {
          if (fillStyle) {
            value4.fillStyle = fillStyle;
            value4.beginPath();
            proportionsHelper24(items2, true)(value4);
            value4.fill();
          }
          if (z) {
            proportionsHelper28(value5, value6, proportionsHelper24(items2, true), z, 8e-4);
          }
          if (w.edge) {
            value4.strokeStyle = w.edge;
            value4.lineWidth = .0018;
            value4.lineJoin = "round";
            value4.beginPath();
            proportionsHelper24(items2, true)(value4);
            value4.stroke();
          }
        }
      }
    }
  }
  window(x, y, z, on = "both") {
    const {
      c: drawing,
      last
    } = this;
    const items = clothingHelper26(x, true);
    this.shape(x, y, -z, {
      on
    });
    for (const item28 of clothingHelper25(on)) {
      for (const item29 of [-last.per, 0, last.per]) {
        const items2 = items.map(([item32, item33]) => {
          const [value4, value5] = this.pt(item28, item32, item33);
          return [value4 + item29, value5];
        });
        if (!(Math.max(...items2.map(item32 => item32[0])) < 0 || Math.min(...items2.map(item32 => item32[0])) > last.per)) {
          drawing.lineJoin = "round";
          drawing.save();
          drawing.beginPath();
          proportionsHelper24(items2, true)(drawing);
          drawing.clip();
          for (const [item30, item31] of [[.009, .22], [.005, .3], [.0022, .6]]) {
            drawing.strokeStyle = `rgba(${clothingText1},${item31})`;
            drawing.lineWidth = item30;
            drawing.beginPath();
            proportionsHelper24(items2.map(([item32, item33]) => [item32, item33 + .0011]), true)(drawing);
            drawing.stroke();
          }
          drawing.restore();
        }
      }
    }
  }
  round(callback, strokeStyle, lineWidth, w = 0) {
    const {
      c: value4,
      e: value5,
      r: value6,
      last
    } = this;
    const value7 = 96;
    const items = [];
    for (let index16 = 0; index16 <= value7; index16++) {
      const ratio = index16 / value7;
      items.push([ratio * last.per + (index16 === 0 ? -.02 : index16 === value7 ? .02 : 0), value6.h - callback(ratio < .5 ? ratio * 2 : 2 - ratio * 2) * last.u]);
    }
    if (strokeStyle) {
      value4.strokeStyle = strokeStyle;
      value4.lineWidth = lineWidth;
      value4.lineCap = value4.lineJoin = "round";
      value4.beginPath();
      proportionsHelper24(items)(value4);
      value4.stroke();
    }
    if (w) {
      proportionsHelper27(value5, value6, proportionsHelper24(items), lineWidth * 1.6, w);
    }
  }
  slots(x, y, z) {
    const {
      c: value4,
      e: value5,
      r: value6,
      last
    } = this;
    for (const [item28, item29] of x) {
      for (const [item30, item31] of [[value4, z], [value5, proportionsHelper23(-2)]]) {
        item30.fillStyle = item31;
        item30.beginPath();
        proportionsHelper24([[item28 * last.per, value6.h + .02], [item29 * last.per, value6.h + .02], [proportionsHelper5(item29, item28, .15) * last.per, value6.h - y * last.u], [proportionsHelper5(item28, item29, .15) * last.per, value6.h - y * last.u]], true)(item30);
        item30.fill();
      }
    }
  }
  stitch(callback, y, long = .0044) {
    const {
      c: value4,
      e: value5,
      r: value6,
      last
    } = this;
    const value7 = 96;
    proportionsHelper30(value4, value5, proportionsHelper24(Array.from({
      length: value7 + 1
    }, (first, second) => [second / value7 * last.per, value6.h - callback(second / value7 < .5 ? second / value7 * 2 : 2 - second / value7 * 2) * last.u])), y, {
      high: 1,
      pull: .3,
      long,
      gap: .0018,
      wide: .0016
    });
  }
  below(callback, fillStyle, z = 0) {
    const {
      c: value4,
      e: value5,
      r: value6,
      last
    } = this;
    const value7 = 96;
    const items = [[-.02, value6.h + .02]];
    for (let index16 = 0; index16 <= value7; index16++) {
      const ratio = index16 / value7;
      items.push([ratio * last.per + (index16 === 0 ? -.02 : index16 === value7 ? .02 : 0), value6.h - callback(ratio < .5 ? ratio * 2 : 2 - ratio * 2) * last.u]);
    }
    items.push([last.per + .02, value6.h + .02]);
    value4.fillStyle = fillStyle;
    value4.beginPath();
    proportionsHelper24(items, true)(value4);
    value4.fill();
    if (z) {
      proportionsHelper28(value5, value6, proportionsHelper24(items, true), z, 8e-4);
    }
  }
}
const clothingLimit7 = .3;
const clothingLimit8 = 40;
const clothingLimit9 = 7;
// Sample the shoe last at the requested detail and use the opening centerline to place the tongue, eyelets, laces and straps above the sole.
class ShoeMeshBuilder {
  constructor(outfit, last, lean) {
    this.t = outfit;
    this.last = last;
    this.lean = lean;
    this.u = last.u;
    this.cols = proportionsHelper13(outfit.n(31, 18), 0, 1, value11 => {
      const value12 = clothingHelper22(value11);
      return 1 + .6 * proportionsHelper7(value12, .66, .2) + .8 * proportionsHelper7(value12, 0, .16) + .6 * proportionsHelper7(value12, 1, .2);
    });
    const samples = 64;
    const inner = new Float64Array(3);
    const outer = new Float64Array(3);
    const centers = [];
    const lengths = [0];
    for (let index16 = 0; index16 <= samples; index16++) {
      const value4 = proportionsHelper5(1, clothingLimit7, index16 / samples);
      last.at(value4 / 2, 1, inner);
      last.at(1 - value4 / 2, 1, outer);
      centers.push([(inner[0] + outer[0]) / 2, (inner[1] + outer[1]) / 2, (inner[2] + outer[2]) / 2, (outer[0] - inner[0]) / 2, value4]);
      if (index16) {
        lengths.push(lengths[index16 - 1] + Math.hypot(centers[index16][1] - centers[index16 - 1][1], centers[index16][2] - centers[index16 - 1][2]));
      }
    }
    this.open = lengths[samples];
    const throat = this.mid;
    for (let index17 = 0, index18 = 1; index17 <= clothingLimit8; index17++) {
      const ratio = this.open * index17 / clothingLimit8;
      for (; index18 < samples && lengths[index18] < ratio;) {
        index18++;
      }
      const value5 = proportionsHelper4((ratio - lengths[index18 - 1]) / (lengths[index18] - lengths[index18 - 1] || 1));
      for (let index19 = 0; index19 < 5; index19++) {
        throat[index17 * clothingLimit9 + index19] = proportionsHelper5(centers[index18 - 1][index19], centers[index18][index19], value5);
      }
    }
    for (let index20 = 0; index20 <= clothingLimit8; index20++) {
      const value6 = Math.max(0, index20 - 3) * clothingLimit9;
      const value7 = Math.min(clothingLimit8, index20 + 3) * clothingLimit9;
      const value8 = throat[value7 + 1] - throat[value6 + 1];
      const value9 = throat[value7 + 2] - throat[value6 + 2];
      const value10 = Math.hypot(value8, value9) || 1;
      throat[index20 * clothingLimit9 + 5] = value8 / value10;
      throat[index20 * clothingLimit9 + 6] = value9 / value10;
    }
  }
  u;
  cols;
  open;
  mid = new Float64Array((clothingLimit8 + 1) * clothingLimit9);
  o = new Float64Array(9);
  throat(distance, out) {
    const centers = this.mid;
    const value4 = proportionsHelper3(distance / this.open, 0, 1) * clothingLimit8;
    const minValue = Math.min(clothingLimit8 - 1, Math.floor(value4));
    const value5 = value4 - minValue;
    const value6 = minValue * clothingLimit9;
    const value7 = value6 + clothingLimit9;
    const apply3 = value12 => proportionsHelper5(centers[value6 + value12], centers[value7 + value12], value5);
    let tangentY = apply3(5);
    let tangentZ = apply3(6);
    const ratio = 1 / Math.hypot(tangentY, tangentZ);
    const excess = distance - this.open;
    tangentY *= ratio;
    tangentZ *= ratio;
    out[0] = apply3(0);
    out[1] = apply3(1);
    out[2] = apply3(2);
    out[7] = apply3(3);
    out[8] = apply3(4);
    if (excess !== 0 && (excess > 0 || distance < 0)) {
      const value8 = excess > 0 ? excess : distance;
      const value9 = excess > 0 ? this.lean * excess / (excess + .8 * this.u) : 0;
      const cosine = Math.cos(value9);
      const sine = Math.sin(value9);
      const value10 = tangentY * cosine - tangentZ * sine;
      const value11 = tangentZ * cosine + tangentY * sine;
      tangentY = value10;
      tangentZ = value11;
      out[1] += tangentY * value8;
      out[2] += tangentZ * value8;
    }
    out[3] = -tangentZ;
    out[4] = tangentY;
    out[5] = tangentY;
    out[6] = tangentZ;
  }
  arch(offset, halfWidth) {
    const maxValue = Math.max(halfWidth, 1.2 * this.u);
    return -.42 * this.u + maxValue * maxValue / (9 * this.u) * (1 - (offset / maxValue) ** 2);
  }
  over(offset, distance, lift) {
    const value4 = this.o;
    this.throat(distance, value4);
    return [value4[0] + offset, value4[1] + value4[3] * lift, value4[2] + value4[4] * lift];
  }
  upper(lining, density, paint, materialAt) {
    const {
      t: outfit,
      last,
      u: unit,
      cols: columns
    } = this;
    const {
      g: mesh
    } = outfit;
    const segments = columns.length - 1;
    const outerRows = outfit.n(4.6, 3);
    const collarRows = [1, 1, 3, 4][outfit.detail];
    const rows = outerRows + collarRows + 1;
    const value4 = Array.from({
      length: segments
    }, (first, second) => {
      const float64Array2 = new Float64Array(9);
      last.frame(columns[second], 1, float64Array2);
      return float64Array2;
    });
    const apply3 = value5 => last.pad(clothingHelper22(value5)) * unit;
    const apply4 = value5 => proportionsHelper5(2.3, .7, proportionsHelper6(.26, .36, clothingHelper22(value5))) * unit;
    let result2 = 0;
    for (let index16 = 0; index16 < segments; index16++) {
      result2 = Math.max(result2, last.length(columns[index16]) + Math.PI * apply3(columns[index16]) + apply4(columns[index16]));
    }
    const rect = outfit.atlas.rect(last.per, result2, density, (x, y, z) => {
      proportionsHelper1(x, y, lining);
      const clothingController2 = new ClothingController2(x, z, y, last, outfit.detail > 1);
      const apply5 = value5 => last.length(value5) + 1.5 * apply3(value5);
      clothingController2.outer(() => {
        paint(clothingController2);
        clothingController2.ground();
      }, apply5);
      clothingController2.rim(apply5);
    });
    const upper = mesh.grid(rows, segments, (x, y, z) => {
      if (x <= outerRows) {
        last.at(columns[y], x / outerRows, z);
        return;
      }
      const value5 = value4[y % segments];
      const value6 = apply3(columns[y]);
      const value7 = Math.min(1, (x - outerRows) / collarRows) * Math.PI;
      const value8 = value6 * (Math.cos(value7) - 1);
      const value9 = value6 * Math.sin(value7) - (x > outerRows + collarRows ? apply4(columns[y]) : 0);
      for (let index18 = 0; index18 < 3; index18++) {
        z[index18] = value5[index18] + value5[6 + index18] * value8 + value5[3 + index18] * value9;
      }
    });
    mesh.gridNormals(upper, rows, segments, true);
    mesh.smo.set(mesh.nrm.subarray(upper.v0 * 3, (upper.v0 + (outerRows + 1) * (segments + 1)) * 3), upper.v0 * 3);
    for (let index17 = 0; index17 < 2; index17++) {
      featuresHelper74(mesh, upper, outerRows, segments, true);
    }
    mesh.map(upper, rect, (item28, index18, item29, item30, item31) => {
      const value5 = item28 - upper.v0;
      const rounded = Math.floor(value5 / (segments + 1));
      const column = columns[value5 % (segments + 1)];
      const value6 = last.length(column);
      item31[0] = column * last.per;
      item31[1] = rounded <= outerRows ? value6 * rounded / outerRows : value6 + apply3(column) * Math.PI * Math.min(1, (rounded - outerRows) / collarRows) + (rounded > outerRows + collarRows ? apply4(column) : 0);
    });
    this.weave(upper, value5 => columns[(value5 - upper.v0) % (segments + 1)]);
    mesh.tint(upper, (x, y, z, w) => {
      const value5 = Math.floor((w - upper.v0) / (segments + 1)) - outerRows;
      if (value5 <= collarRows * .5) {
        return 1;
      }
      if (value5 <= collarRows) {
        return .62;
      }
      return .22;
    });
    if (materialAt) {
      mesh.each(upper, value5 => {
        const value6 = value5 - upper.v0;
        const value7 = materialAt(clothingHelper22(columns[value6 % (segments + 1)]), Math.floor(value6 / (segments + 1)) / outerRows);
        if (value7 !== undefined) {
          mesh.met[value5 * 3 + 2] = value7;
        }
      });
    }
    mesh.noHull.fill(1, upper.i1 / 3 - segments * 2 * (1 + Math.ceil(collarRows / 2)), upper.i1 / 3);
    return upper;
  }
  weave(part, perimeterAt) {
    const {
      last,
      u: value4,
      t: {
        g: value5
      }
    } = this;
    const float64Array2 = new Float64Array(4);
    const float64Array3 = new Float64Array(4);
    const value6 = .58;
    const value7 = 1.45;
    for (let index16 = part.v0; index16 < part.v1; index16++) {
      const value8 = perimeterAt(index16);
      const value9 = clothingHelper22(value8);
      const value10 = clothingHelper23(value8);
      const value11 = index16 * 3;
      const value12 = .85 * (last.yb + 9 * value4 - value5.pos[value11 + 1]);
      const value13 = proportionsHelper6(.5, .68, value9);
      last.plan(value8, float64Array2);
      last.plan(value10 < 0 ? value6 / 2 : 1 - value6 / 2, float64Array3);
      value5.met[value11] = proportionsHelper5(float64Array3[0] + value10 * value12, value5.pos[value11] + float64Array2[2] * value12, value13) * value7;
      value5.met[value11 + 1] = proportionsHelper5(float64Array3[1] - (value6 - value9) / 2 * last.per, value5.pos[value11 + 2] + float64Array2[3] * value12, value13) * value7;
    }
  }
  gap(column) {
    const value4 = this.cols.length - 1;
    const rounded = Math.round(value4 / 4);
    return column % value4 * rounded / value4 % 1 >= .5;
  }
  gaps() {
    const {
      cols: columns
    } = this;
    const segments = columns.length - 1;
    const intervals = [];
    for (let index16 = 1; index16 < segments; index16++) {
      if (this.gap(index16) && !this.gap(index16 - 1)) {
        let index162 = index16;
        for (; index162 < segments && this.gap(index162);) {
          index162++;
        }
        intervals.push([proportionsHelper5(columns[index16 - 1], columns[index16], .6), proportionsHelper5(columns[index162 - 1], columns[Math.min(index162, segments)], .4)]);
      }
    }
    return intervals;
  }
  wall(profile, perimeter, rise, outset, out) {
    const {
      last,
      u: value4
    } = this;
    const clothingObject152 = clothingObject15;
    const value5 = clothingHelper22(perimeter);
    last.plan(perimeter, clothingObject152);
    const value6 = last.floor(clothingObject152[1]) + (profile.arch?.(value5) ?? 0) * value4;
    const value7 = last.lip(value5) * value4;
    const value8 = (profile.out(value5, rise, clothingHelper23(perimeter)) + outset) * value4;
    out[0] = clothingObject152[0] + clothingObject152[2] * value8;
    out[1] = last.yb + proportionsHelper5(value6, value7, rise);
    out[2] = clothingObject152[1] + clothingObject152[3] * value8;
    out[3] = clothingObject152[2];
    out[4] = 0;
    out[5] = clothingObject152[3];
  }
  sole(profile, density, paint) {
    const {
      t: outfit,
      last,
      u: unit,
      cols: columns
    } = this;
    const {
      g: mesh
    } = outfit;
    const segments = columns.length - 1;
    const wallRows = [1, 1, 3, 5][outfit.detail];
    const float64Array2 = new Float64Array(6);
    let result2 = 0;
    for (const column of columns) {
      result2 = Math.max(result2, last.lip(clothingHelper22(column)) * unit);
    }
    result2 += .9 * unit;
    const rect = outfit.atlas.rect(last.per, result2, density, (x, y, z) => paint(new ClothingController3(x, z, y, last)));
    const section = outfit.detail ? [[0, 0, -.28], [0, .32, 0]] : [[0, 0, -.1]];
    for (let index16 = 1; index16 <= wallRows; index16++) {
      section.push([proportionsHelper5(.08, .94, index16 / (wallRows + 1)), 0, 0]);
    }
    if (outfit.detail) {
      section.push([1, -.24, .03]);
    }
    section.push([1, 0, -.16], [1, -.04, -1.3]);
    const length = section.length;
    const sole = mesh.grid(length - 1, segments, (x, y, z) => {
      const [value4, value5, value6] = section[x];
      const value7 = profile.lugs && x < 3 && outfit.detail > 1 && this.gap(y) ? profile.lugs : 0;
      this.wall(profile, columns[y], value4, value6 - value7, float64Array2);
      z[0] = float64Array2[0];
      z[1] = float64Array2[1] + value5 * unit;
      z[2] = float64Array2[2];
    });
    if (profile.lugs) {
      mesh.each(sole, value4 => {
        const value5 = value4 - sole.v0;
        if (value5 < (segments + 1) * 3) {
          mesh.ink[value4] *= .6;
          if (this.gap(value5 % (segments + 1))) {
            mesh.srf[value4 * 3 + 2] = -1;
          }
        }
      });
    }
    mesh.noHull.fill(1, sole.i1 / 3 - segments * 2, sole.i1 / 3);
    mesh.gridNormals(sole, length - 1, segments, true);
    mesh.map(sole, rect, (item28, index17, item29, item30, item31) => {
      const value4 = item28 - sole.v0;
      const rounded = Math.floor(value4 / (segments + 1));
      const column2 = columns[value4 % (segments + 1)];
      const [value5, value6] = section[rounded];
      last.plan(column2, clothingObject15);
      item31[0] = column2 * last.per;
      item31[1] = proportionsHelper3(proportionsHelper5(last.floor(clothingObject15[1]) + (profile.arch?.(clothingHelper22(column2)) ?? 0) * unit, last.lip(clothingHelper22(column2)) * unit, value5) + (value6 + (rounded === length - 1 ? .7 : rounded === length - 2 ? .12 : 0)) * unit, 4e-4, result2 - 4e-4);
    });
    return sole;
  }
  tread(sole, density, paint) {
    const {
      t: value4,
      cols
    } = this;
    const {
      g: items
    } = value4;
    const value5 = cols.length - 1;
    const nv = items.nv;
    const hull = items.hull;
    const value6 = 14 * this.u;
    const value7 = 36 * this.u;
    const value8 = value4.atlas.rect(value6, value7, density, paint);
    const value9 = items.begin();
    for (let index16 = 0; index16 < value5; index16++) {
      const value10 = (sole.v0 + index16) * 3;
      items.vtx(items.pos[value10], items.pos[value10 + 1], items.pos[value10 + 2], 0, -1, 0);
    }
    items.hull = false;
    for (let index17 = 0; index17 < value5 >> 1; index17++) {
      const value11 = nv + index17;
      const value12 = nv + (value5 - index17) % value5;
      const value13 = nv + value5 - 1 - index17;
      const value14 = nv + index17 + 1;
      if (value11 !== value12) {
        items.tri(value11, value12, value13);
      }
      if (value14 !== value13) {
        items.tri(value11, value13, value14);
      }
    }
    items.hull = hull;
    items.map(items.end(value9), value8, (item28, index18, item29, item30, item31) => {
      item31[0] = value6 / 2 + index18;
      item31[1] = proportionsHelper3(item30 + 10.5 * this.u, .001, value7 - .001);
    });
  }
  tongue(options2) {
    const {
      t: outfit,
      u: unit,
      open: opening
    } = this;
    const {
      g: mesh
    } = outfit;
    const float64Array2 = new Float64Array(9);
    const baseRows = outfit.n(4, 2);
    const tipRows = Math.max(1, Math.round(outfit.n(1.3, 1)));
    const rows = baseRows + tipRows + 2;
    const columns = outfit.n(3, 2) + 2;
    const length = opening + options2.out * unit;
    const value4 = 5.4 * unit;
    const value5 = outfit.atlas.rect(value4 * 2, length + 1.6 * unit, options2.dens, (x, y, z) => options2.paint({
      c: x,
      e: z,
      r: y,
      x: value4,
      top: 1.6 * unit
    }));
    const uv = new Float64Array((rows + 1) * (columns + 1) * 2);
    let clearance = 0;
    const value6 = mesh.grid(rows, columns, (x, y, z) => {
      const matches = x > baseRows + tipRows;
      const value7 = y === 0 ? -1 : y === columns ? 1 : 0;
      const value8 = value7 || (y - 1) / (columns - 2) * 2 - 1;
      let result2 = x <= baseRows ? proportionsHelper5(.25 * unit, opening, x / baseRows) : x <= baseRows + tipRows ? proportionsHelper5(opening, length - .3 * unit, (x - baseRows) / tipRows) : x === rows - 1 ? length : length - 1.6 * unit;
      if (x > baseRows) {
        result2 -= .55 * unit * Math.abs(value8) ** 3 * proportionsHelper4((result2 - opening) / unit);
      }
      this.throat(result2, float64Array2);
      const value9 = proportionsHelper6(-.8 * unit, .8 * unit, result2 - opening);
      const value10 = float64Array2[7];
      const value11 = proportionsHelper5(value10 + .9 * unit, value10 * (options2.wide ?? 1) - .1 * unit, value9);
      const value12 = proportionsHelper5(.3, options2.thick, value9) * unit;
      if (y === 0 && (clearance = 0, value9 > 0)) {
        for (const item28 of [-.85, -.45, 0, .45, .85]) {
          const value13 = this.arch(value11 * item28, value10) + .32 * unit * (1 - item28 * item28) - value12;
          clearance = Math.max(clearance, 1.05 * unit - this.last.leg(float64Array2[0] + value11 * item28, float64Array2[1] + float64Array2[3] * value13, float64Array2[2] + float64Array2[4] * value13));
        }
      }
      const value14 = value11 * value8 * (value7 ? .97 : 1);
      const value15 = clearance * value9 + this.arch(value14, value10) + value9 * .32 * unit * (1 - value8 * value8) - (value7 ? value12 * .75 : 0) - (x === rows - 1 ? value12 * .45 : matches ? value12 : 0);
      z[0] = float64Array2[0] + value14;
      z[1] = float64Array2[1] + float64Array2[3] * value15;
      z[2] = float64Array2[2] + float64Array2[4] * value15;
      const value16 = (x * (columns + 1) + y) * 2;
      uv[value16] = proportionsHelper3(value4 + value11 * value8 + value7 * value12 * .75, 5e-4, 2 * value4 - 5e-4);
      uv[value16 + 1] = x === rows - 1 ? length + .3 * unit : matches ? length + 1.4 * unit : result2;
    });
    mesh.gridNormals(value6, rows, columns, false);
    mesh.map(value6, value5, (item28, index16, item29, item30, item31) => {
      const value7 = (item28 - value6.v0) * 2;
      item31[0] = uv[value7];
      item31[1] = uv[value7 + 1];
    });
    mesh.tint(value6, (x, y, z, w) => {
      const rounded = Math.floor((w - value6.v0) / (columns + 1));
      const value7 = (w - value6.v0) % (columns + 1);
      return (rounded > baseRows + tipRows ? rounded === rows ? .35 : .72 : 1) * (rounded < baseRows && (value7 === 0 || value7 === columns) ? .5 : 1);
    });
    return value6;
  }
  holes(count, startMargin = 1, endMargin = .8, inset = .95) {
    const {
      last,
      u: value4,
      open
    } = this;
    const float64Array2 = new Float64Array(9);
    return Array.from({
      length: count
    }, (first, second) => {
      const value5 = proportionsHelper5(startMargin * value4, open - endMargin * value4, count > 1 ? second / (count - 1) : 0);
      this.throat(value5, float64Array2);
      const value6 = float64Array2[8];
      const items = [value6 / 2, 1 - value6 / 2].map(item28 => {
        const float64Array3 = new Float64Array(9);
        last.frame(item28, 1 - inset * value4 / last.length(item28), float64Array3);
        return float64Array3;
      });
      return {
        w: value6,
        q: value5,
        e: [items[0], items[1]]
      };
    });
  }
  lace(startRow, endRow, fromSide, lift, width, thickness) {
    const {
      t: value4,
      u: value5
    } = this;
    const float64Array2 = new Float64Array(9);
    const segments = [2, 3, 4, 6][value4.detail];
    const points = [];
    const normals = [];
    const project = (first, second) => {
      this.throat(first.q, float64Array2);
      const value6 = second[1] - float64Array2[1];
      const value7 = second[2] - float64Array2[2];
      return [second[0] - float64Array2[0], first.q + value6 * float64Array2[5] + value7 * float64Array2[6], value6 * float64Array2[3] + value7 * float64Array2[4]];
    };
    const start = project(startRow, startRow.e[fromSide]);
    const end = project(endRow, endRow.e[1 - fromSide]);
    const addPoint = (first, second) => {
      const value6 = first * 2 - 1;
      const minValue = Math.min(1, value6 ** 4);
      const value7 = proportionsHelper5(start[0], end[0], first);
      const value8 = proportionsHelper5(start[1], end[1], first);
      this.throat(value8, float64Array2);
      const value9 = this.arch(0, float64Array2[7]) + (.28 + lift * (1 - Math.abs(value6))) * value5;
      points.push(this.over(value7, value8, proportionsHelper5(Math.max(value9, .24 * value5), proportionsHelper5(start[2], end[2], first) + .16 * value5, minValue) - second * value5));
      normals.push([0, this.o[3], this.o[4]]);
    };
    if (value4.detail > 1) {
      addPoint(-.035, .42);
    }
    for (let index16 = 0; index16 <= segments; index16++) {
      addPoint(index16 / segments, 0);
    }
    if (value4.detail > 1) {
      addPoint(1.035, .42);
    }
    const hull = value4.g.hull;
    if (value4.detail < 2) {
      value4.g.hull = false;
    }
    this.band(points, normals, () => width, thickness);
    value4.g.hull = hull;
  }
  band(points, normals, widthAt, thickness) {
    const {
      t: {
        g: value4,
        detail: value5
      },
      u: value6
    } = this;
    const value7 = value5 > 2 ? 8 : 4;
    const value8 = value4.sweep(points, value9 => [widthAt(value9) * value6 / 2, thickness * value6 / 2], value7, {
      ups: normals
    });
    value4.each(value8, value9 => {
      const value10 = value9 - value8.v0;
      const value11 = value10 % value7 / value7 * Math.PI * 2;
      const value12 = value10 >= points.length * value7 ? .7 : (1 - .6 * proportionsHelper6(.8, 1, Math.abs(Math.cos(value11)))) * (Math.sin(value11) < -.1 ? .55 : 1);
      const value13 = value9 * 3;
      value4.col[value13] *= value12;
      value4.col[value13 + 1] *= value12;
      value4.col[value13 + 2] *= value12;
    });
    return value8;
  }
  bow(distance, width, dyeTips, size = 1) {
    const {
      t: value4,
      u: value5
    } = this;
    const {
      g: value42
    } = value4;
    const float64Array2 = new Float64Array(9);
    const value6 = [2, 3, 5, 9][value4.detail];
    const hull = value42.hull;
    if (value4.detail < 2) {
      value42.hull = false;
    }
    const apply3 = (x, y, z) => {
      this.throat(distance + z * value5, float64Array2);
      return this.over(x * value5, distance + z * value5, this.arch(0, float64Array2[7]) + (.62 + y - x * x / 9) * value5);
    };
    const value7 = apply3(0, 0, 0);
    const up = [0, this.o[3], this.o[4]];
    const apply4 = (first, second) => ([value13, value14, value15]) => apply3(value13 * first * second, value14, value15 * second);
    const apply5 = (first, second) => {
      const items2 = skeletonHelper8(first, second);
      return [items2, items2.map(() => up)];
    };
    for (const [item28, item29] of [[1, size], [-1, size * .9]]) {
      const callback = apply4(item28, item29);
      const value8 = apply5([[0, 0, 0], [1.4, .75, .75], [3.1, .75, .55], [4.35, .15, -.9], [3.75, -.15, -2.2], [2, .3, -1.35], [0, .1, -.15]].map(callback), value6 + 4);
      const value9 = callback([2.3, .3, -.6]);
      this.band(value8[0], value8[0].map((item32, index16, values2) => {
        const ratio = index16 / (values2.length - 1);
        const value13 = Math.sin(Math.PI * ratio) * 1.5;
        const items2 = [0, 1, 2].map(item33 => item32[item33] - value9[item33]);
        const value14 = Math.hypot(items2[0], items2[1], items2[2]) || 1;
        return [up[0] + items2[0] / value14 * value13, up[1] + items2[1] / value14 * value13, up[2] + items2[2] / value14 * value13];
      }), () => width, .2);
    }
    const items = [1, -1].map(item32 => [[0, .1, 0], [.75, .6, -1.2], [1.5, .45, -2.9], [item32 > 0 ? 2.3 : 1.5, .1, item32 > 0 ? -4.5 : -4.9]].map(apply4(item32, size)));
    for (const item30 of items) {
      const value10 = apply5(item30, value6);
      this.band(value10[0], value10[1], () => width * .9, .2);
    }
    this.band([[value7[0] - .62 * value5, value7[1], value7[2]], [value7[0] - .3 * value5, value7[1] + up[1] * .1 * value5, value7[2] + up[2] * .1 * value5], [value7[0] + .3 * value5, value7[1] + up[1] * .1 * value5, value7[2] + up[2] * .1 * value5], [value7[0] + .62 * value5, value7[1], value7[2]]], [up, up, up, up], value13 => value13 > .2 && value13 < .8 ? 1.05 : .6, .62);
    dyeTips();
    if (value4.detail > 1) {
      for (const item31 of items) {
        const value11 = item31[3];
        const value12 = item31[2];
        const distance2 = Math.hypot(value11[0] - value12[0], value11[1] - value12[1], value11[2] - value12[2]);
        const apply6 = value13 => [value11[0] + (value11[0] - value12[0]) / distance2 * value13 * value5, value11[1] + (value11[1] - value12[1]) / distance2 * value13 * value5, value11[2] + (value11[2] - value12[2]) / distance2 * value13 * value5];
        value42.sweep([apply6(-.1), apply6(1.05)], () => [width * .36 * value5, .17 * value5], 5, {
          up,
          round: "end"
        });
      }
    }
    value42.hull = hull;
  }
  knot(perimeter, rise, lift) {
    const value4 = this.o;
    this.last.frame(perimeter, rise, value4);
    const value5 = lift * this.u;
    return {
      p: [value4[0] + value4[6] * value5, value4[1] + value4[7] * value5, value4[2] + value4[8] * value5],
      n: [value4[6], value4[7], value4[8]]
    };
  }
  above(across, distance, lift) {
    const value4 = this.o;
    this.throat(distance, value4);
    const value5 = this.over(across * value4[7], distance, this.arch(across * value4[7], value4[7]) + lift * this.u);
    const value6 = across * .5;
    return {
      p: value5,
      n: [value6, value4[3], value4[4]]
    };
  }
  strap(anchors, segments, widthAt, thickness, options2 = {}) {
    const {
      t: {
        g: items,
        atlas: value4,
        detail: value5
      },
      u: value6
    } = this;
    const matches = widthAt(.5) < 1.7;
    const value7 = value5 > 2 ? options2.cols ?? 6 : matches ? 4 : 6;
    const items2 = [];
    const ups = [];
    const length = anchors.length;
    const hull = items.hull;
    if (value5 < 2 && matches) {
      items.hull = false;
    }
    for (let index16 = 0; index16 <= segments; index16++) {
      const value8 = index16 / segments * (length - 1);
      const minValue = Math.min(length - 2, Math.floor(value8));
      const value9 = value8 - minValue;
      const anchor = anchors[Math.max(0, minValue - 1)];
      const anchor2 = anchors[minValue];
      const anchor3 = anchors[minValue + 1];
      const anchor4 = anchors[Math.min(length - 1, minValue + 2)];
      const apply3 = (first, second) => .5 * (2 * anchor2[first][second] + (anchor3[first][second] - anchor[first][second]) * value9 + (2 * anchor[first][second] - 5 * anchor2[first][second] + 4 * anchor3[first][second] - anchor4[first][second]) * value9 * value9 + (3 * anchor2[first][second] - anchor[first][second] - 3 * anchor3[first][second] + anchor4[first][second]) * value9 * value9 * value9);
      items2.push([apply3("p", 0), apply3("p", 1), apply3("p", 2)]);
      ups.push([apply3("n", 0), apply3("n", 1), apply3("n", 2)]);
    }
    const value10 = items.sweep(items2, value12 => [widthAt(value12) * value6 / 2, thickness * value6 / 2], value7, {
      ups,
      sq: options2.sq
    });
    items.hull = hull;
    if (options2.paint) {
      let result2 = 0;
      const items3 = items2.map((item28, index17) => index17 ? result2 += Math.hypot(item28[0] - items2[index17 - 1][0], item28[1] - items2[index17 - 1][1], item28[2] - items2[index17 - 1][2]) : 0);
      const value11 = widthAt(.5) * value6;
      items.map(value10, value4.rect(result2, value11, options2.dens ?? 700, options2.paint), (item28, index17, item29, item30, item31) => {
        const value12 = item28 - value10.v0;
        const value13 = value12 % value7 / value7 * Math.PI * 2;
        item31[0] = items3[Math.floor(value12 / value7)];
        item31[1] = value11 * proportionsHelper3(.5 - .5 * Math.cos(value13), .01, .99);
      });
    }
    return value10;
  }
  wrap(z, slope, width, lift) {
    const {
      t: value4,
      t: {
        g: value5
      },
      last,
      u: value6
    } = this;
    const value7 = value4.n(7, 5);
    const items = [-.5, 0, .5].map(item28 => last.across(z + item28 * width, .6, slope));
    const float64Array2 = new Float64Array(9);
    const value8 = value5.grid(2, value7, (x, y, z2) => {
      const values2 = items[x];
      const value9 = y / value7 * (values2.length - 1);
      const minValue = Math.min(values2.length - 2, Math.floor(value9));
      last.frame(proportionsHelper5(values2[minValue][0], values2[minValue + 1][0], value9 - minValue) / 2, y % value7 ? proportionsHelper5(values2[minValue][1], values2[minValue + 1][1], value9 - minValue) : 0, float64Array2);
      for (let index16 = 0; index16 < 3; index16++) {
        z2[index16] = float64Array2[index16] + float64Array2[6 + index16] * lift * value6;
      }
    }, true);
    value5.gridNormals(value8, 2, value7, false, true);
    value5.rim(value4.border(value8, 1e9), lift * 1.5 * value6, 0, .5);
  }
  piece(corners, side, thickness, paint) {
    const {
      t: {
        g: items,
        atlas: value4
      },
      last,
      u: value5
    } = this;
    const value6 = this.t.n(3, 3);
    const float64Array2 = new Float64Array(9);
    const apply3 = value10 => side < 0 ? value10 / 2 : 1 - value10 / 2;
    const apply4 = (x, y, z) => {
      const ratio = y / value6;
      const ratio2 = x / value6;
      const value10 = proportionsHelper5(proportionsHelper5(corners[0][0], corners[1][0], ratio), proportionsHelper5(corners[3][0], corners[2][0], ratio), ratio2);
      const value11 = proportionsHelper5(proportionsHelper5(corners[0][1], corners[1][1], ratio), proportionsHelper5(corners[3][1], corners[2][1], ratio), ratio2);
      const value12 = (thickness + .05) * value5;
      last.frame(apply3(value10), value11, float64Array2);
      for (let index16 = 0; index16 < 3; index16++) {
        z[index16] = float64Array2[index16] + float64Array2[6 + index16] * value12;
      }
    };
    const value7 = items.grid(value6, value6, apply4, side > 0);
    const value8 = 3.6 * value5;
    const value9 = 3.4 * value5;
    items.gridNormals(value7, value6, value6, false, side > 0);
    items.map(value7, value4.rect(value8, value9, 640, paint), (item28, index16, item29, item30, item31) => {
      const value10 = item28 - value7.v0;
      item31[0] = value10 % (value6 + 1) / value6 * value8;
      item31[1] = Math.floor(value10 / (value6 + 1)) / value6 * value9;
    });
    items.rim(this.t.border(value7, 1e9), thickness * 2 * value5, 0, .5);
    value7.v1 = items.nv;
    value7.i1 = items.ni;
    return value7;
  }
}
const clothingObject15 = new Float64Array(4);
const clothingHelper29 = (first, second = 1) => shadeColor(first, colorBrightness(first) > .35 ? 1 - .17 * second : 1 + .2 * second);
const clothingHelper30 = value => shadeColor(value, colorBrightness(value) > .42 ? .58 : 1.5);
const clothingHelper31 = value => shadeColor(value, colorBrightness(value) > .2 ? .4 : .7);
const clothingHelper32 = (first, second) => Math.abs(colorBrightness(first) - colorBrightness(second)) > .22;
const clothingText2 = "#f6f1e8";
const clothingText3 = "#241d33";
const clothingText4 = "#e0b04a";
const clothingText5 = "#c9ced8";
const clothingHelper33 = (...values) => [...values, ...values.slice(0, -1).reverse().map(([item, item2, item3]) => [2 - item, item2, item3])];
const clothingHelper34 = (...values) => [...values.slice(1).reverse().map(([item, item2, item3]) => [-item, item2, item3]), ...values];
const clothingHelper35 = (x, y, z = 0) => [[x, y, z], [x, y, z]];
const clothingLimit10 = 1.5;
const clothingHelper36 = callback => [callback(0), callback(1), callback(2)];
// Apply the shoe palette and crew emblem, omit laces above the hem limit and reserve patch and tape for the left shoe.
class ShoeStyleBuilder {
  constructor(outfit, builder, last, shoes, crew, hemLimitY) {
    this.t = outfit;
    this.k = builder;
    this.last = last;
    this.s = shoes;
    this.crew = crew;
    this.over = hemLimitY;
    this.u = last.u;
    this.main = shoes.base;
    this.trim = shoes.accent;
    this.tone = clothingHelper29(shoes.base);
    this.dark = clothingHelper31(shoes.accent);
    this.thread = clothingHelper30(shoes.base);
    this.lining = clothingHelper32(shoes.accent, shoes.sock) ? clothingHelper29(shoes.accent, 1.2) : clothingHelper32(shoes.base, shoes.sock) ? clothingHelper29(shoes.base, 1.6) : clothingHelper31(shoes.base);
  }
  u;
  main;
  tone;
  trim;
  dark;
  thread;
  lining;
  sole(profile, sideColor, treadColor, pattern, paintSide) {
    const {
      t: value4,
      k: value5
    } = this;
    value4.dye(sideColor, .06, .35, 1, proportionsSettings2.rubber);
    const value6 = value5.sole(profile, 640, value7 => {
      proportionsHelper1(value7.c, value7.r, sideColor);
      paintSide(value7);
    });
    value4.dye(treadColor, 0, .3, 1, proportionsSettings2.rubber);
    value5.tread(value6, 420, this.tread(treadColor, pattern));
  }
  tread(color, pattern) {
    const {
      last,
      u: value4,
      trim,
      crew
    } = this;
    return (drawing, y, drawing2) => {
      const float64Array2 = new Float64Array(4);
      const apply3 = (first, second) => [(7 + first) * value4, (25.5 - second) * value4];
      const value5 = Array.from({
        length: 64
      }, (first, second) => {
        last.plan(second / 64, float64Array2);
        return apply3(float64Array2[0] / value4, float64Array2[1] / value4);
      });
      const apply4 = (callback, value12, value13 = color, value14 = 1.2, lineCap = "butt") => {
        for (const [item37, item38] of [[drawing, value13], [drawing2, proportionsHelper23(value14)]]) {
          item37.strokeStyle = item38;
          item37.lineWidth = value12 * value4;
          item37.lineJoin = "miter";
          item37.lineCap = lineCap;
          item37.beginPath();
          callback(item37);
          item37.stroke();
        }
      };
      proportionsHelper1(drawing, y, shadeColor(color, .6));
      const apply5 = (x, y2, callback, w = true) => {
        for (let index21 = -9; index21 < 25; index21 += x) {
          if (!w || index21 < -1.2 || index21 > 5.6) {
            apply4(callback(index21), y2);
          }
        }
      };
      if (pattern === "chevron") {
        apply5(1.35, .62, value12 => proportionsHelper24([-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6].map((item37, index21) => apply3(item37, value12 + (index21 % 2 ? .9 : 0)))));
      }
      if (pattern === "wave") {
        apply5(1.3, .55, value12 => proportionsHelper24(Array.from({
          length: 27
        }, (first, second) => apply3(-6.5 + second * .5, value12 + .5 * Math.sin(second * .9)))), false);
      }
      if (pattern === "lug") {
        for (let index16 = -8.6, index17 = 0; index16 < 25; index16 += 2.5, index17++) {
          if (index16 < -2 || index16 > 4.4) {
            for (const item28 of [-1, 1]) {
              apply4(proportionsHelper24([apply3(item28 * .8, index16 + .9), apply3(item28 * 3.1, index16), apply3(item28 * 6.6, index16 + (index17 % 2 ? .7 : 0))]), 1.3, color, 2.2);
            }
          }
        }
      }
      if (pattern === "dot") {
        for (let index18 = -8.6, index19 = 0; index18 < 25; index18 += 1.25, index19++) {
          for (let index20 = -6 + index19 % 2 * .7; index20 < 7; index20 += 1.4) {
            const [value6, value7] = apply3(index20, index18);
            for (const [item29, item30] of [[drawing, color], [drawing2, proportionsHelper23(1.2)]]) {
              item29.fillStyle = item30;
              item29.beginPath();
              item29.arc(value6, value7, .42 * value4, 0, 7);
              item29.fill();
            }
          }
        }
      }
      if (pattern === "chevron" || pattern === "dot") {
        for (const [item31, item32, item33, item34] of [[2.5, .5, trim, 1.4], [1.5, .45, color, 1.2], [.6, .5, trim, 1.4]]) {
          const [value8, value9] = apply3(-.6, 14.6);
          if (item31 === 2.5) {
            for (const [item35, item36] of [[drawing, shadeColor(color, .6)], [drawing2, proportionsHelper23(0)]]) {
              item35.fillStyle = item36;
              item35.beginPath();
              item35.arc(value8, value9, 2.9 * value4, 0, 7);
              item35.fill();
            }
          }
          apply4(value12 => {
            value12.moveTo(value8 + item31 * value4, value9);
            value12.arc(value8, value9, item31 * value4, 0, 7);
          }, item32, item33, item34);
        }
      }
      if (pattern !== "wave") {
        const [value10, value11] = apply3(.2, 2.2);
        drawing.save();
        drawing2.save();
        drawing.translate(value10, value11);
        drawing2.translate(value10, value11);
        clothingHelper28(drawing, drawing2, crew, 1.5 * value4, clothingHelper32(trim, color) ? trim : clothingHelper29(color, 2), 1);
        drawing.restore();
        drawing2.restore();
      }
      apply4(proportionsHelper24(value5, true), pattern === "lug" ? 1.5 : 1.9);
    };
  }
  upper(paint, options2 = {}) {
    const {
      t: value4,
      k: value5,
      s: value6
    } = this;
    value4.dye(this.main, options2.spec ?? .05, .4, 1, options2.mat ?? proportionsSettings2.leather);
    value5.upper(options2.lining ?? this.lining, 600, value7 => {
      proportionsHelper1(value7.c, value7.r, this.main);
      paint(value7);
      if (value6.scuff) {
        for (let index16 = 0; index16 < value6.scuff; index16++) {
          const value8 = this.t.rnd.range(.86, 1.14);
          const value9 = this.t.rnd.range(.12, .34);
          const value10 = this.t.rnd.range(.012, .03);
          value7.stroke([[value8 - value10, value9], [value8, value9 + .02], [value8 + value10, value9 - .01]], .0024, shadeColor(this.main, colorBrightness(this.main) > .5 ? .7 : 1.6), "in");
        }
      }
    }, options2.stuff);
  }
  single() {
    const {
      t: outfit,
      k: builder,
      s: shoes
    } = this;
    if (shoes.patch) {
      const patch = shoes.patch;
      const value4 = clothingHelper30(patch);
      outfit.dye(patch, 0, .3, .7, proportionsSettings2.denim);
      builder.piece([[.565, .1], [.7, .13], [.69, .5], [.575, .46]], 1, .07, (x, y, z) => {
        proportionsHelper1(x, y, patch);
        for (const [item28, item29] of [[x, shadeColor(patch, .7)], [z, proportionsHelper23(-.6)]]) {
          item28.strokeStyle = item29;
          item28.lineWidth = .0012;
          for (let index16 = 1; index16 < 6; index16++) {
            item28.beginPath();
            item28.moveTo(y.w * index16 / 6, 0);
            item28.lineTo(y.w * index16 / 6, y.h);
            item28.stroke();
          }
        }
        proportionsHelper30(x, z, proportionsHelper24([[.0032, .0032], [y.w - .0032, .0032], [y.w - .0032, y.h - .0032], [.0032, y.h - .0032]], true), value4, {
          long: .006,
          gap: .002,
          wide: .0016
        });
      });
    }
    if (shoes.tape) {
      outfit.dye(shoes.tape, 0, .3, .7, proportionsSettings2.tape);
      builder.wrap(17.2, .9, 2.6, .1);
      builder.wrap(19.8, -.7, 2.6, .18);
    }
  }
  rows(eyelets, options2 = {}) {
    const rows = [{
      a: eyelets[0],
      b: eyelets[0],
      from: 0,
      lift: .1,
      odd: false
    }];
    const count = Math.max(3, eyelets.length - (this.s.loose ?? 0));
    for (let index16 = 0; index16 < count - 1; index16++) {
      if (options2.bars) {
        rows.push({
          a: eyelets[index16 + 1],
          b: eyelets[index16 + 1],
          from: index16 % 2 ? 0 : 1,
          lift: .12,
          odd: index16 % 2 === 0
        });
      } else {
        for (const from of [0, 1]) {
          rows.push({
            a: eyelets[index16],
            b: eyelets[index16 + 1],
            from,
            lift: (from + index16) % 2 ? .42 : .12,
            odd: from === 1
          });
        }
      }
    }
    const maxY = value4 => Math.max(value4.e[0][1], value4.e[1][1]);
    return rows.filter(item28 => Math.max(maxY(item28.a), maxY(item28.b)) < this.over - .5 * this.u);
  }
  laces(rows, color, options2 = {}) {
    const {
      t: value4,
      k: value5,
      s: value6,
      u: value7
    } = this;
    const {
      g: value42
    } = value4;
    const savedHull = value42.hull;
    const {
      wide: width = 1
    } = options2;
    const bowDistance = options2.bow === undefined ? value5.open - .3 * value7 : options2.bow;
    value42.hull = false;
    for (const row of rows) {
      value4.dye(value6.lace2 && row.odd ? value6.lace2 : color, 0, .3, .6, proportionsSettings2.cotton);
      value5.lace(row.a, row.b, row.from, row.lift, width, .22);
    }
    value42.hull = savedHull;
    if (bowDistance === false) {
      return;
    }
    const float64Array2 = new Float64Array(9);
    value5.throat(bowDistance, float64Array2);
    if (!(float64Array2[1] > this.over - 1.6 * value7)) {
      value4.dye(color, 0, .3, .55, proportionsSettings2.cotton);
      value5.bow(bowDistance, width * .92, () => value4.dye(options2.tip ?? (clothingHelper32(this.trim, color) ? this.trim : clothingText3), .1, .5, .5, proportionsSettings2.plain), options2.size);
    }
  }
  tongue(rows, color, options2 = {}) {
    const {
      t: value4,
      k: value5,
      u: value6,
      crew
    } = this;
    const {
      out: extension = 2.6,
      label = this.trim
    } = options2;
    const mark = options2.mark ?? (colorBrightness(label) > .5 ? clothingText3 : clothingText2);
    const thread = clothingHelper30(color);
    const float64Array2 = new Float64Array(9);
    value4.dye(color, 0, .3, 1, options2.mat ?? proportionsSettings2.cotton);
    value5.tongue({
      out: extension,
      thick: options2.thick ?? 1,
      wide: options2.wide,
      dens: 600,
      paint: ({
        c: drawing,
        e: drawing2,
        r: value7,
        x: value8,
        top: value9
      }) => {
        proportionsHelper1(drawing, value7, color);
        const value10 = (extension + .6) * value6;
        if (options2.edge) {
          drawing.strokeStyle = options2.edge;
          drawing.lineWidth = .9 * value6;
          drawing.strokeRect(value8 - 3.4 * value6, value9 - .1 * value6, 6.8 * value6, value7.h);
        }
        for (const item28 of [-1, 1]) {
          const value11 = proportionsHelper24([[value8 + item28 * 1.25 * value6, value9 + value10], [value8 + item28 * .95 * value6, value7.h]]);
          proportionsHelper27(drawing2, value7, value11, .004, -1);
          proportionsHelper30(drawing, drawing2, value11, thread, {
            high: .3
          });
        }
        for (const row of rows) {
          value5.throat(row.a.q, float64Array2);
          const value12 = float64Array2[7];
          const value13 = value7.h - row.a.q;
          value5.throat(row.b.q, float64Array2);
          const value14 = float64Array2[7];
          const value15 = value7.h - row.b.q;
          const value16 = row.from ? 1 : -1;
          drawing.strokeStyle = "rgba(26,14,46,0.42)";
          drawing.lineWidth = 1.15 * value6;
          drawing.lineCap = "butt";
          drawing.beginPath();
          drawing.moveTo(value8 + value16 * value12, value13 + .32 * value6);
          drawing.lineTo(value8 - value16 * value14, value15 + .32 * value6);
          drawing.stroke();
        }
        const value17 = value9 + .4 * value6;
        const value18 = Math.max(1.5, extension - .35) * value6;
        const value19 = 1.75 * value6;
        const apply3 = drawing3 => {
          drawing3.moveTo(value8 - value19, value17);
          drawing3.lineTo(value8 + value19, value17);
          drawing3.lineTo(value8 + value19 * .86, value17 + value18);
          drawing3.lineTo(value8 - value19 * .86, value17 + value18);
          drawing3.closePath();
        };
        for (const [item29, item30] of [[drawing, shadeColor(color, .45)], [drawing2, proportionsHelper23(.4)]]) {
          item29.strokeStyle = item30;
          item29.lineWidth = .0028;
          item29.lineJoin = "round";
          item29.beginPath();
          apply3(item29);
          item29.stroke();
        }
        for (const [item31, item32] of [[drawing, label], [drawing2, proportionsHelper23(1.1)]]) {
          item31.fillStyle = item32;
          item31.beginPath();
          apply3(item31);
          item31.fill();
        }
        drawing.save();
        drawing2.save();
        drawing.translate(value8, value17 + value18 * .5);
        drawing2.translate(value8, value17 + value18 * .5);
        clothingHelper28(drawing, drawing2, crew, value18 * .36, mark, 1.9);
        drawing.restore();
        drawing2.restore();
      }
    });
  }
  loop(color, width = 1.7, height = 1.3) {
    const {
      t: value4,
      k: value5,
      last,
      u: value6
    } = this;
    const float64Array2 = new Float64Array(9);
    const ratio = last.length(0) / value6;
    const value7 = last.pad(0);
    last.frame(0, 1, float64Array2);
    const apply3 = (x, y, z) => ({
      p: clothingHelper36(value8 => float64Array2[value8] + (float64Array2[3 + value8] * x + float64Array2[6 + value8] * y) * value6),
      n: clothingHelper36(value8 => float64Array2[6 + value8] * Math.cos(z) + float64Array2[3 + value8] * Math.sin(z))
    });
    if (!(float64Array2[1] > this.over)) {
      value4.dye(color, 0, .3, .7, proportionsSettings2.rib);
      value5.strap([value5.knot(0, 1 - 3 / ratio, .12), value5.knot(0, 1 - 1.4 / ratio, .24), apply3(height * .65, .35, .2), apply3(height, -value7, 1.57), apply3(height * .5, -2 * value7 - .3, 2.9), apply3(-1.2, -2 * value7 - .12, 3.14)], value4.n(4.6, 4), () => width, .22, {
        cols: 6,
        sq: .5
      });
    }
  }
}
function clothingHelper37(x, y, z, w = {}) {
  const value = w.from ?? .3;
  const value2 = w.end ?? z * .85;
  x.layer([...clothingHelper33(...clothingHelper35(value, 1, -z), [proportionsHelper5(value, 1, .3), 1, -z], [proportionsHelper5(value, 1, .65), 1, -z], [.93, 1, -value2], [1, 1, -value2 * 1.05]), ...clothingHelper35(2 - value, 1, clothingLimit10), [1.35, 1, clothingLimit10], [1, 1, clothingLimit10], [.65, 1, clothingLimit10], ...clothingHelper35(value, 1, clothingLimit10)], y, {
    on: "in",
    ...w
  });
}
function clothingHelper38(x, y, z, w = 1.4) {
  for (const item of y) {
    for (const item2 of [-1, 1]) {
      x.eyelet(item2, item.w, -.95, z, w);
    }
  }
}
function clothingHelper39(x, y, z, w = {}) {
  const value = w.to ?? .29;
  const value2 = w.dip ?? .03;
  x.layer(clothingHelper34([0, y + .02], [.1, y], [.2, y - value2], ...clothingHelper35(value, y + .02), ...clothingHelper35(value, 1, clothingLimit10), [.15, 1, clothingLimit10], [0, 1, clothingLimit10]), z, {
    on: "in",
    puff: .9,
    ...w
  });
}
function clothingHelper40(x, y, z, w = [13.7, 15.2]) {
  const value = shadeColor(y, .5);
  w.forEach((item, index) => {
    const values = x.across(item, 1 + index * .5).slice(3, -3);
    const length = values.length;
    const rounded = Math.floor(length * .42);
    x.fold(values.slice(0, rounded), z, value, "in");
    x.fold(values.slice(length - rounded - index % 2), z, value, "in");
  });
}
function clothingHelper41(value, value2, value3, value4, value5, value6, value7, value8, value9 = [-1, 1]) {
  for (const item of value9) {
    for (let index = 0; index < value7; index++) {
      for (let index2 = 0; index2 < value4 - index % 2; index2++) {
        value.dot(item, proportionsHelper5(value2, value3, (index2 + index % 2 * .5) / (value4 - 1)), proportionsHelper5(value5, value6, value7 > 1 ? index / (value7 - 1) : 0), 0, .3, value8, -1.3);
      }
    }
  }
}
function clothingHelper42(value, callback, value2, value3, value4 = .35, value5 = .7) {
  value.below(callback, value2, .7);
  for (let index = 0; index < value3; index++) {
    const ratio = (index + .5) / value3;
    const ratio2 = value4 * .5 / value3;
    value.shape([...clothingHelper43(ratio - ratio2, -.2), ...clothingHelper43(ratio + ratio2, -.2), ...clothingHelper43(ratio + ratio2 * .8, callback(ratio) * value5), ...clothingHelper43(ratio - ratio2 * .8, callback(ratio) * value5)], shadeColor(value2, .45), -1.4);
  }
  value.round(callback, shadeColor(value2, .5), .0016);
}
const clothingHelper43 = (first, second) => [[first, second], [first, second]];
function clothingHelper44(value, value2, value3, value4, callback, callback2, value5, value6, value7, value8 = .55) {
  const ratio = (value3 - value2) / value4;
  const ratio2 = ratio * value8 / 2;
  for (let index = 0; index < value4; index++) {
    const value9 = value2 + (index + .5) * ratio;
    value.shape([...clothingHelper43(value9 - ratio2, callback(value9)), ...clothingHelper43(value9 + ratio2, callback(value9)), ...clothingHelper43(value9 + ratio2 + value5, callback2(value9)), ...clothingHelper43(value9 - ratio2 + value5, callback2(value9))], value6, value7, {
      edge: shadeColor(value6, .5)
    });
  }
}
const clothingHelper45 = value => Math.sin(Math.PI * Math.min(1, value * 1.04));
const clothingHelper46 = (first, second) => (second < 0 ? .55 : .28) * proportionsHelper7(first, .42, .15);
const clothingHelper47 = (x, y, z) => z * proportionsHelper7(x, 0, .19) * (1 - y);
const clothingHelper48 = value => (first, second) => second > value && first < .32 ? proportionsSettings2.rib : undefined;
const clothingSettings2 = {
  net: clothingSettings1.net.map((item, index) => index === 0 ? [0, .6, 1.6, .5, 3.7, -2.3, 8.4, 0, 20.2, -6.5] : index === 1 ? [.1, .55, 1.6, .45, 3.7, -1.2, 8.3, 3.2, 20, -4.7] : index === 2 ? [.2, .5, 1.6, .4, 3.9, -.1, 7.8, 4.7, 19.2, -.9] : index === 3 ? [.3, .45, 1.5, .2, 3.8, -.6, 7.9, 3.5, 19.4, 3.1] : item),
  lip: [[0, 6.6], [.12, 6.2], [.28, 4.7], [.45, 4.1], [.6, 4.7], [.72, 5.2], [.86, 5], [1, 6]],
  pad: [[0, .42], [.2, .42], [.3, .36], [.38, .2], [1, .18]]
};
const clothingSettings3 = {
  net: [[0, .6, 1.6, .45, 3.5, -2.4, 7.4, 0, 17, -6.7], [.1, .55, 1.6, .4, 3.5, -1.2, 7, 3.1, 15.9, -4.8], [.2, .5, 1.6, .4, 3.4, .15, 5.9, 4.85, 13, -1.1], [.3, .45, 1.5, .2, 3.5, -.5, 6.2, 3.7, 14.2, 3.2], [.43, .4, 1.5, 0, 3.4, -1.2, 6.1, 2.6, 12.6, 5], [.56, .4, 1.4, -.2, 3.1, -1.65, 5.2, 2.3, 10.9, 7.2], [.7, .35, 1.35, -.45, 2.85, -2.1, 4.4, 1.85, 9.4, 9.8], [.84, .35, 1.4, -.6, 2.9, -3, 3.95, 1.15, 8.7, 11.6], [1, .4, 1.4, -.8, 3, -5, 3.7, 0, 8.55, 12.2]],
  lip: clothingSettings1.lip,
  pad: [[0, .68], [.2, .68], [.3, .52], [.38, .2], [1, .18]]
};
const clothingSettings4 = {
  ...clothingSettings3,
  lip: [[0, 8.4], [.09, 7.9], [.2, 5.4], [.3, 4.5], [.45, 4.2], [.6, 4.1], [.75, 4.4], [.9, 5.3], [1, 6]]
};
const clothingSettings6 = {
  ...clothingSettings5,
  lip: [[0, 5.9], [.12, 5.4], [.28, 3.9], [.42, 4], [.56, 5], [.68, 4.7], [.8, 4.3], [.92, 5.4], [1, 6.2]]
};
const clothingSettings8 = {
  ...clothingSettings7,
  lip: [[0, 6.4], [.15, 6], [.3, 5], [.45, 4.6], [.6, 4.5], [.75, 4.7], [.9, 5.6], [1, 6.6]]
};
const clothingSettings10 = {
  form: clothingSettings1,
  lean: .4,
  make(value) {
    const {
      k: value2,
      t: value3,
      u: value4,
      main,
      trim,
      s: value5
    } = value;
    const value6 = clothingHelper31(main);
    const value7 = value2.holes(5, 1, 4.4);
    const value8 = value.rows(value7);
    const value9 = clothingHelper32(value5.sole, trim) ? trim : clothingText3;
    value.sole({
      out: (x, y, z) => .42 + .3 * clothingHelper45(y) + clothingHelper47(x, y, .9) - clothingHelper46(x, z) * clothingHelper45(y) - .5 * proportionsHelper7(x, .15, .09) * proportionsHelper7(y, .5, .26) + .35 * proportionsHelper7(x, .66, .1) * clothingHelper45(y)
    }, value5.sole, value9, "chevron", value11 => {
      clothingHelper42(value11, () => 1.5, value9, 30);
      value11.shape(clothingHelper33([.7, 1.5], [.7, 1.5], [.8, 3.1], [.9, 4.2], [1, 4.5]), clothingHelper29(value5.sole), 1.2, {
        on: "in",
        edge: shadeColor(value5.sole, .5)
      });
      clothingHelper44(value11, .86, 1.14, 9, () => 2, () => 3.3, 0, shadeColor(value5.sole, .7), -1.1, .4);
      value11.window([[.05, 2], [.05, 2], [.07, 3.9], [.16, 4], [.25, 3.4], [.25, 3.4], [.21, 2], [.21, 2]], value9, 2);
      clothingHelper44(value11, .075, .225, 4, () => 2.1, value12 => proportionsHelper5(3.8, 3.3, value12 * 4), .012, value5.sole, .8, .34);
      clothingHelper44(value11, .52, .66, 4, () => 1.9, () => 3, .012, shadeColor(value5.sole, .62), -1.3, .42);
      value11.round(value12 => proportionsHelper5(4.7, 3.6, proportionsHelper6(.1, .4, value12)) + .7 * proportionsHelper6(.6, .95, value12), shadeColor(value5.sole, .55), .0018, -1);
    });
    value.upper(value11 => {
      const sewn = value.thread;
      proportionsHelper1(value11.c, value11.r, value6);
      value11.layer(value11.across(14.9, 2.2), main, {
        on: "in",
        high: 1.2,
        sewn
      });
      clothingHelper40(value11, main, .9, [16.4]);
      value11.layer(clothingHelper33(...clothingHelper35(.68, -.3), [.71, .1], [.82, .24], [1, .29]).concat([...clothingHelper35(1.32, -.3)]), value.tone, {
        on: "in",
        high: 1.9,
        sewn
      });
      value11.layer([...clothingHelper35(.255, -.3), ...clothingHelper35(.275, .42), ...clothingHelper35(.345, .62), [.47, .72], ...clothingHelper35(.62, .72), [.665, .4], ...clothingHelper35(.655, -.3)], main, {
        high: 1.3,
        sewn
      });
      for (let index = 0; index < 4; index++) {
        const value12 = .36 + index * .062;
        value11.window([...clothingHelper35(value12, .18), ...clothingHelper35(value12 + .024, .18), ...clothingHelper35(value12 + .05, .5), ...clothingHelper35(value12 + .026, .5)], trim, {
          deep: 1
        });
      }
      value11.layer(clothingHelper34([0, .64], [.1, .62], ...clothingHelper35(.215, .52), ...clothingHelper35(.235, -.3), [0, -.3]), trim, {
        on: "in",
        high: 1.9,
        sewn: clothingHelper30(trim)
      });
      value11.mark(-1, .03, .34, 0, (first, second) => clothingHelper28(first, second, value.crew, .01, trim, 2));
      clothingHelper39(value11, .7, value.tone, {
        sewn,
        high: 1.2
      });
      value11.layer(clothingHelper34(...clothingHelper35(.055, .64), ...clothingHelper35(.06, 1, clothingLimit10), [0, 1, clothingLimit10]).concat([[0, .64]]), main, {
        on: "in",
        high: 1.8,
        sewn
      });
      clothingHelper37(value11, value.tone, 1.75, {
        sewn,
        high: 1.7
      });
      clothingHelper38(value11, value7, colorBrightness(value5.sole) > .5 ? value5.sole : clothingText5, 1.7);
    });
    value.tongue(value8, clothingHelper29(main, 2.2), {
      out: 3,
      thick: 1.15
    });
    value.laces(value8, clothingHelper32(clothingText2, main) ? clothingText2 : value5.sole, {
      bow: false
    });
    value3.dye(trim, .05, .4, 1, proportionsSettings2.nylon);
    const value10 = value2.open - 1.9 * value4;
    if (value2.above(0, value10, 1).p[1] < value.over - 1.5 * value4) {
      value2.strap([value2.knot(.105, .6, .3), value2.knot(.14, .72, .5), value2.above(-.95, value10 - .2 * value4, .75), value2.above(0, value10, .72), value2.above(.95, value10 - .2 * value4, .75), value2.knot(.865, .72, .5), value2.knot(.9, .6, .42), value2.knot(.945, .52, .36)], value3.n(11, 9), value11 => 2.7 - .5 * proportionsHelper6(.8, 1, value11), .42, {
        cols: 8,
        sq: .5,
        paint: (drawing, y, drawing2) => {
          proportionsHelper1(drawing, y, trim);
          for (const item of [.16, .84]) {
            proportionsHelper30(drawing, drawing2, proportionsHelper24([[.004, y.h * item], [y.w - .004, y.h * item]]), clothingHelper30(trim), {
              long: .004
            });
          }
          for (const [item2, item3] of [[drawing, value.dark], [drawing2, proportionsHelper23(1.2)]]) {
            item2.fillStyle = item3;
            item2.fillRect(y.w * .8, y.h * .12, y.w * .2, y.h * .76);
          }
          drawing.save();
          drawing2.save();
          drawing.translate(y.w * .67, y.h * .5);
          drawing2.translate(y.w * .67, y.h * .5);
          clothingHelper28(drawing, drawing2, value.crew, y.h * .26, colorBrightness(trim) > .45 ? clothingText3 : clothingText2, 1.3);
          drawing.restore();
          drawing2.restore();
        }
      });
    }
    value.loop(value.dark);
  }
};
const clothingSettings11 = {
  form: clothingSettings1,
  lean: .42,
  make(value) {
    const {
      k: value2,
      main,
      trim,
      s: value3
    } = value;
    const value4 = value2.holes(7, 1, .9);
    const value5 = value.rows(value4);
    const sewn = value.thread;
    const value6 = clothingHelper32(value3.sole, trim) ? trim : clothingHelper31(trim);
    value.sole({
      out: (x, y, z) => .45 + .16 * clothingHelper45(y) + clothingHelper47(x, y, .5) - clothingHelper46(x, z) * clothingHelper45(y) * .8
    }, value3.sole, value6, "dot", value7 => {
      clothingHelper42(value7, () => 1.2, value6, 44, .3, .6);
      value7.round(value10 => proportionsHelper5(3.9, 3, proportionsHelper6(.05, .4, value10)) + 1 * proportionsHelper6(.65, 1, value10), trim, .0052, .6);
      value7.round(value10 => proportionsHelper5(4.75, 3.7, proportionsHelper6(.05, .4, value10)) + .9 * proportionsHelper6(.65, 1, value10), shadeColor(value3.sole, .5), .0014, -.9);
      value7.shape(clothingHelper34([0, 1.25], ...clothingHelper35(.118, 1.25), ...clothingHelper35(.118, 2.3), ...clothingHelper35(.079, 2.3), ...clothingHelper35(.079, 3.35), ...clothingHelper35(.04, 3.35), ...clothingHelper35(.04, 4.45), [0, 4.45]).map(([item3, item4]) => [item3, item4]), trim, 1.3, {
        on: "in",
        edge: shadeColor(trim, .4)
      });
      for (const [item, item2] of [[.079, 2.3], [.04, 3.35]]) {
        value7.shape([...clothingHelper43(-item, item2 - .09), ...clothingHelper43(item, item2 - .09), ...clothingHelper43(item, item2 + .09), ...clothingHelper43(-item, item2 + .09)], shadeColor(trim, .5), -.8, {
          on: "in"
        });
      }
      value7.shape(clothingHelper33([.74, 1.2], [.74, 1.2], [.82, 3], [.91, 4.2], [1, 4.5]), clothingHelper29(value3.sole, .7), 1, {
        on: "in",
        edge: shadeColor(value3.sole, .5)
      });
      for (let index = 0; index < 13; index++) {
        for (let index2 = 0; index2 < 4 - Math.abs(index - 6) / 3; index2++) {
          const value8 = .85 + index * .025;
          const value9 = 1.75 + index2 * .62;
          value7.shape([[value8 - .009, value9], [value8, value9 + .24], [value8 + .009, value9], [value8, value9 - .24]].flatMap(([value10, value11]) => clothingHelper43(value10, value11)), shadeColor(value3.sole, .66), 1.7, {
            on: "in"
          });
        }
      }
    });
    value.upper(value7 => {
      clothingHelper41(value7, .8, .97, 5, .52, .8, 4, shadeColor(main, .35));
      clothingHelper40(value7, main, 1.1);
      value7.layer(value7.across(17.6, 2.4), value.tone, {
        on: "in",
        high: 1.3,
        sewn,
        rows: 2
      });
      value7.layer(clothingHelper34([0, .5], ...clothingHelper35(.17, .5), ...clothingHelper35(.2, .38), ...clothingHelper35(.34, .38), ...clothingHelper35(.375, .24), ...clothingHelper35(.56, .24), ...clothingHelper35(.6, .1), [.72, .08], ...clothingHelper35(.78, -.3)), value.tone, {
        on: "in",
        high: 1.2,
        sewn
      });
      value7.layer([...clothingHelper35(.21, .44), ...clothingHelper35(.27, .44), ...clothingHelper35(.42, .86), ...clothingHelper35(.355, .88)], trim, {
        high: 1.5,
        sewn: clothingHelper30(trim)
      });
      value7.layer([...clothingHelper35(.395, .32), ...clothingHelper35(.45, .32), ...clothingHelper35(.55, .62), ...clothingHelper35(.495, .68)], trim, {
        high: 1.5,
        sewn: clothingHelper30(trim)
      });
      clothingHelper39(value7, .72, trim, {
        sewn: clothingHelper30(trim),
        high: 1.3
      });
      value7.seam([[.02, .86], [.1, .84], [.2, .82], [.29, .86]], trim, {
        deep: 1.4
      });
      value7.layer(clothingHelper34(...clothingHelper35(.05, .42), ...clothingHelper35(.065, 1, clothingLimit10), [0, 1, clothingLimit10]).concat([[0, .42]]), main, {
        on: "in",
        high: 2,
        sewn
      });
      value7.mark(-1, 0, .86, 0, (first, second) => clothingHelper28(first, second, value.crew, .95, trim, 2.3));
      value7.mark(1, 0, .86, 0, (first, second) => clothingHelper28(first, second, value.crew, .95, trim, 2.3));
      clothingHelper37(value7, main, 1.8, {
        sewn,
        high: 1.8,
        from: .305
      });
      clothingHelper38(value7, value4, clothingHelper32(value3.sole, main) ? value3.sole : clothingHelper29(main, 2), 1.8);
    });
    value.tongue(value5, clothingHelper32(trim, main) ? clothingHelper29(main, 1.2) : clothingHelper29(main, 2), {
      out: 3.2,
      thick: 1.1
    });
    value.laces(value5, clothingHelper32(value3.sole, main) ? value3.sole : clothingText2);
  }
};
const clothingSettings12 = {
  form: clothingSettings2,
  lean: .35,
  make(value) {
    const {
      k: value2,
      u: value3,
      main,
      trim,
      s: value4,
      last
    } = value;
    const value5 = value2.holes(5, 1.1, 2.6);
    const value6 = value.rows(value5);
    const value7 = clothingHelper32(value4.sole, trim) ? trim : clothingText3;
    value.sole({
      out: (x, y, z) => .36 + .34 * clothingHelper45(y) + clothingHelper47(x, y, .7) - clothingHelper46(x, z) * clothingHelper45(y) + .5 * proportionsHelper7(x, .68, .09) * proportionsHelper7(y, .45, .4) * (z > 0 ? 1.3 : .6)
    }, value4.sole, value7, "chevron", value8 => {
      clothingHelper42(value8, value11 => 1.3 + .7 * proportionsHelper7(value11, .7, .12), value7, 34);
      for (let index = 0; index < 6; index++) {
        const value9 = .03 + index * .052;
        const value10 = proportionsHelper5(5.6, 3.9, index / 5);
        value8.shape([...clothingHelper43(value9, 1.7), ...clothingHelper43(value9 + .044, 1.7), ...clothingHelper43(value9 + .03, value10)], index % 2 ? clothingHelper29(value4.sole, 1.4) : clothingHelper29(value4.sole, .7), index % 2 ? -.9 : 1.2);
      }
      value8.window([[.36, 1.9], [.36, 1.9], [.42, 2.9], [.54, 3.1], [.58, 2], [.58, 2]], value7, 1.6);
      value8.round(value11 => last.lip(value11) - .75, shadeColor(value4.sole, .55), .0016, -.9);
    });
    const mat = proportionsSettings2.knit;
    value.upper(value8 => {
      for (const item of [-1, 1]) {
        for (let index = 0; index < 15; index++) {
          const value9 = .3 + index * .05;
          const value10 = proportionsHelper6(.3, .95, value9);
          if (!(value10 < .05)) {
            value8.tone([...clothingHelper35(value9, 0), ...clothingHelper35(value9 + .02 * value10 + .004, 0), ...clothingHelper35(value9 + .02 * value10 + .05, .5), ...clothingHelper35(value9 + .02 * value10 + .004, 1), ...clothingHelper35(value9, 1), ...clothingHelper35(value9 + .046, .5)], clothingHelper29(main, 1.3), item < 0 ? "in" : "out");
          }
        }
      }
      clothingHelper39(value8, .66, clothingHelper29(main, 2.4), {
        high: .5,
        puff: 0,
        dip: 0
      });
      for (const item2 of [.74, .8]) {
        value8.tone(clothingHelper34([0, item2], [.15, item2], ...clothingHelper35(.31, item2), ...clothingHelper35(.31, item2 + .035), [.15, item2 + .035], [0, item2 + .035]), trim, "in");
      }
      value8.layer(clothingHelper34([0, .6], [.08, .56], [.15, .4], [.2, .16], ...clothingHelper35(.24, -.3), [0, -.3]), trim, {
        on: "in",
        high: 2,
        edge: shadeColor(trim, .35)
      });
      for (let index2 = 0; index2 < 4; index2++) {
        value8.stroke([[-.15 + index2 * .012, .12 + index2 * .1], [0, .17 + index2 * .105], [.15 - index2 * .012, .12 + index2 * .1]], .0034, shadeColor(trim, .5), "in");
      }
      value8.layer(clothingHelper33(...clothingHelper35(.74, -.3), [.78, .12], [.88, .3], [1, .36]).concat(clothingHelper35(1.26, -.3)), trim, {
        on: "in",
        high: 1.9,
        edge: shadeColor(trim, .35)
      });
      clothingHelper41(value8, .88, .98, 4, .12, .24, 2, shadeColor(trim, .4));
      clothingHelper40(value8, main, .8, [14.4, 16]);
      clothingHelper37(value8, clothingHelper29(main, 2.4), 1.3, {
        high: .9
      });
      const items = [...clothingHelper35(.35, -.3), [.352, .1]];
      const items2 = [];
      [value5[4].w, value5[2].w, value5[0].w].forEach((item4, index3) => {
        const value11 = .405 + index3 * .1;
        const apply = (first, second) => [proportionsHelper5(value11, item4, second) + first * proportionsHelper5(.036, .026, second), second];
        items.push(apply(-1, .34), apply(-1, .7), [item4 - .02, 1, -.42], [item4 + .02, 1, -.42], apply(1, .7), apply(1, .34), index3 < 2 ? [value11 + .05, .13] : [.66, .1]);
        items2.push([apply(0, .16), apply(0, .45), apply(0, .8)]);
      });
      value8.layer([...items, ...clothingHelper35(.662, -.3)], trim, {
        high: 2.3,
        edge: shadeColor(trim, .35)
      });
      if (value8.fine) {
        for (const item3 of items2) {
          value8.stroke(item3, .0042, shadeColor(trim, colorBrightness(trim) > .2 ? .62 : 1.9));
        }
      }
      clothingHelper38(value8, value5, trim, 2);
    }, {
      mat,
      stuff: clothingHelper48(.66),
      lining: clothingHelper29(main, 2.6)
    });
    value.tongue(value6, clothingHelper29(main, 2.4), {
      out: 2.6,
      thick: .7,
      mat: proportionsSettings2.rib,
      wide: 1.1
    });
    value.laces(value6, clothingHelper32(trim, main) && colorBrightness(trim) > .4 ? clothingText2 : value4.sole, {
      bow: value2.open - 2.2 * value3
    });
    value.loop(trim, 1.6);
  }
};
const clothingSettings13 = {
  form: clothingSettings4,
  lean: .4,
  make(value) {
    const {
      k: value2,
      main,
      trim,
      s: value3,
      last,
      u: value4
    } = value;
    const value5 = value2.holes(6, 1, .8);
    const value6 = value.rows(value5);
    const sewn = value.thread;
    const value7 = clothingHelper32(value3.sole, trim) ? trim : clothingText3;
    const apply = (value8, items, value9, fillStyle, value10) => {
      const {
        c: drawing,
        e: value82
      } = value8;
      const items2 = items.map(item3 => item3[0]);
      const items3 = items.map(item3 => item3[1]);
      const minValue = Math.min(...items2);
      const maxValue = Math.max(...items2);
      const minValue2 = Math.min(...items3);
      const maxValue2 = Math.max(...items3);
      drawing.fillStyle = fillStyle;
      drawing.fillRect(minValue, minValue2, maxValue - minValue, maxValue2 - minValue2);
      for (let index = 0, index2 = minValue2; index2 < maxValue2 + value9; index2 += value9 * .866, index++) {
        for (let index3 = minValue + index % 2 * value9 * .5; index3 < maxValue + value9; index3 += value9) {
          for (const [item, item2] of [[drawing, value10], [value82, proportionsHelper23(.6)]]) {
            item.strokeStyle = item2;
            item.lineWidth = value9 * .2;
            item.beginPath();
            for (let index4 = 0; index4 < 6; index4++) {
              const ratio = (index4 + .5) * Math.PI / 3;
              if (index4) {
                item.lineTo(index3 + Math.cos(ratio) * value9 * .56, index2 + Math.sin(ratio) * value9 * .56);
              } else {
                item.moveTo(index3 + Math.cos(ratio) * value9 * .56, index2 + Math.sin(ratio) * value9 * .56);
              }
            }
            item.closePath();
            item.stroke();
          }
        }
      }
    };
    value.sole({
      out: (x, y, z) => .4 + .3 * clothingHelper45(y) + clothingHelper47(x, y, .7) - clothingHelper46(x, z) * clothingHelper45(y) - .45 * proportionsHelper7(x, .14, .1) * proportionsHelper7(y, .42, .2)
    }, value3.sole, value7, "chevron", value8 => {
      clothingHelper42(value8, () => 1.4, value7, 36);
      const items = [[.04, 2.1], [.04, 2.1], [.055, 4], [.055, 4], [.13, 4.2], [.21, 3.5], [.21, 3.5], [.24, 2.1], [.24, 2.1]];
      value8.window(items, shadeColor(value7, .7), 1.8);
      for (const item of [-1, 1]) {
        const items2 = items.map(([item3, item4]) => value8.pt(item, item3, item4));
        value8.c.save();
        value8.e.save();
        for (const item2 of [value8.c, value8.e]) {
          item2.beginPath();
          proportionsHelper24(items2.filter((item3, index) => !index || items2[index][0] !== items2[index - 1][0]), true)(item2);
          item2.clip();
        }
        apply(value8, items2, .75 * value4, shadeColor(value7, .62), clothingHelper29(value7, -.4));
        value8.c.restore();
        value8.e.restore();
      }
      value8.window(items, "rgba(0,0,0,0)", 0);
      clothingHelper44(value8, .5, .72, 6, () => 1.9, () => 3.1, .014, shadeColor(value3.sole, .66), -1.3, .4);
      value8.round(value9 => last.lip(value9) - .8, shadeColor(value3.sole, .55), .0016, -.9);
      value8.shape(clothingHelper33([.78, 1.4], [.78, 1.4], [.86, 3.4], [.93, 4.6], [1, 4.9]), value7, 1.2, {
        on: "in",
        edge: shadeColor(value7, .5)
      });
    });
    value.upper(value8 => {
      value8.layer(value8.across(16.4, 2.6), trim, {
        on: "in",
        high: 1.3,
        sewn: clothingHelper30(trim)
      });
      clothingHelper41(value8, .86, .98, 4, .56, .76, 3, shadeColor(main, .35));
      clothingHelper40(value8, main, 1, [14.2]);
      value8.layer([...clothingHelper35(.235, -.3), ...clothingHelper35(.25, .3), ...clothingHelper35(.31, .82), [.45, .8], ...clothingHelper35(.62, .8), ...clothingHelper35(.7, .3), ...clothingHelper35(.68, -.3)], value.tone, {
        high: 1.1,
        sewn
      });
      value8.layer([...clothingHelper35(.275, .4), ...clothingHelper35(.33, .72), ...clothingHelper35(.5, .74), ...clothingHelper35(.6, .42), ...clothingHelper35(.54, .1), ...clothingHelper35(.345, .1)], trim, {
        high: 1.7,
        sewn: clothingHelper30(trim)
      });
      value8.window([...clothingHelper35(.315, .4), ...clothingHelper35(.355, .62), ...clothingHelper35(.485, .64), ...clothingHelper35(.555, .42), ...clothingHelper35(.515, .2), ...clothingHelper35(.365, .2)], value.dark, {
        deep: 1.2,
        inside: value9 => apply(value8, value9, .95 * value4, clothingHelper31(main), clothingHelper32(main, clothingHelper31(main)) ? main : trim)
      });
      clothingHelper39(value8, .62, main, {
        sewn,
        high: 1.3,
        puff: 1.1
      });
      value8.seam([[.02, .8], [.12, .78], [.29, .82]], main, {
        deep: 1.4
      });
      value8.layer(clothingHelper34(...clothingHelper35(.06, .5), ...clothingHelper35(.055, 1, clothingLimit10), [0, 1, clothingLimit10]).concat([[0, .48]]), trim, {
        on: "in",
        high: 2,
        sewn: clothingHelper30(trim)
      });
      clothingHelper37(value8, main, 1.7, {
        sewn,
        high: 1.7
      });
      clothingHelper38(value8, value5, trim, 1.7);
    });
    value.tongue(value6, clothingHelper29(main, 1.8), {
      out: 2.8,
      thick: 1.15
    });
    value.laces(value6, clothingHelper32(value3.sole, main) ? value3.sole : clothingHelper32(trim, main) ? trim : clothingText3);
    value.loop(value.dark, 1.5);
  }
};
const clothingSettings14 = {
  form: clothingSettings3,
  lean: .42,
  make(value) {
    const {
      k: value2,
      main,
      trim,
      s: value3
    } = value;
    const value4 = value2.holes(6, 1, .8);
    const value5 = value.rows(value4);
    const sewn = value.thread;
    const value6 = clothingHelper32(value3.sole, trim) ? trim : clothingHelper32(value3.sole, main) ? main : clothingText3;
    value.sole({
      out: (x, y, z) => .44 + .2 * clothingHelper45(y) + clothingHelper47(x, y, .45) - clothingHelper46(x, z) * clothingHelper45(y) - .2 * proportionsHelper7(y, .46, .1)
    }, value3.sole, value6, "wave", value7 => {
      value7.below(value12 => proportionsHelper5(2.5, 2.1, proportionsHelper6(0, .4, value12)) + .5 * proportionsHelper6(.7, 1, value12), value6, .8);
      for (let index = 0; index < 40; index++) {
        const ratio = (index + .5) / 40;
        const value8 = proportionsHelper5(2.5, 2.1, proportionsHelper6(0, .4, ratio)) + .5 * proportionsHelper6(.7, 1, ratio);
        value7.shape([...clothingHelper43(ratio - .0125, value8 - .5), ...clothingHelper43(ratio, value8 - .05), ...clothingHelper43(ratio + .0125, value8 - .5)], value3.sole, .4);
      }
      clothingHelper42(value7, () => .9, shadeColor(value6, .7), 40, .4, .8);
      value7.round(value12 => proportionsHelper5(4.8, 3.6, proportionsHelper6(.05, .4, value12)) + proportionsHelper6(.65, 1, value12), trim === value6 ? main : trim, .004, .6);
      value7.round(value12 => proportionsHelper5(4.3, 3.15, proportionsHelper6(.05, .4, value12)) + proportionsHelper6(.65, 1, value12), shadeColor(value3.sole, .55), .0014, -.9);
      const value9 = clothingHelper32(value3.sole, main) ? main : trim;
      value7.shape(clothingHelper34([0, .95], ...clothingHelper35(.062, .95), ...clothingHelper35(.09, 4.5), [0, 4.85]).map(([item3, item4]) => [item3, item4]), value9, 1.5, {
        on: "in",
        edge: shadeColor(value9, .4)
      });
      for (const item of [-1, 1]) {
        const [value10, value11] = value7.pt(item, 0, 2.95);
        for (const item2 of [value7.c, value7.e]) {
          item2.save();
          item2.translate(value10, value11);
          item2.scale(value.u, value.u);
        }
        clothingHelper28(value7.c, value7.e, value.crew, 1.05, clothingHelper32(value3.sole, value9) ? value3.sole : clothingText3, 2.4);
        value7.c.restore();
        value7.e.restore();
      }
    });
    value.upper(value7 => {
      clothingHelper40(value7, main, 1.2);
      value7.layer(value7.across(18.4, 1.8), value.tone, {
        on: "in",
        high: 1.2,
        sewn
      });
      value7.layer(clothingHelper33(...clothingHelper35(.66, -.3), [.72, .07], [.84, .17], [1, .2]).concat(clothingHelper35(1.34, -.3)), trim, {
        on: "in",
        high: 1.6,
        sewn: clothingHelper30(trim)
      });
      value7.layer([...clothingHelper35(.29, -.3), [.31, .3], ...clothingHelper35(.36, .9), ...clothingHelper35(.36, 1, clothingLimit10), ...clothingHelper35(.66, 1, clothingLimit10), ...clothingHelper35(.67, .8), [.61, .35], ...clothingHelper35(.585, -.3)], trim, {
        high: 1.6,
        sewn: clothingHelper30(trim),
        rows: 2
      });
      for (const item of [-1, 1]) {
        value7.mark(item, .462, .4, 0, (first, second) => clothingHelper28(first, second, value.crew, 1.45, clothingHelper32(value3.sole, trim) ? value3.sole : main, 2.4));
      }
      value7.layer(clothingHelper34([0, .56], [.09, .55], ...clothingHelper35(.18, .46), ...clothingHelper35(.2, -.3), [0, -.3]), value.tone, {
        on: "in",
        high: 1.4,
        sewn
      });
      clothingHelper39(value7, .66, main, {
        sewn,
        high: 1.2,
        puff: 1.2
      });
      value7.layer(clothingHelper34(...clothingHelper35(.07, .62), ...clothingHelper35(.045, 1, clothingLimit10), [0, 1, clothingLimit10]).concat([[0, .6]]), trim, {
        on: "in",
        high: 2,
        sewn: clothingHelper30(trim)
      });
      value7.mark(-1, 0, .8, 0, (first, second) => clothingHelper28(first, second, value.crew, .8, colorBrightness(trim) > .5 ? clothingText3 : clothingText2, 2.4));
      value7.mark(1, 0, .8, 0, (first, second) => clothingHelper28(first, second, value.crew, .8, colorBrightness(trim) > .5 ? clothingText3 : clothingText2, 2.4));
      clothingHelper38(value7, value4, clothingHelper32(value3.sole, trim) ? value3.sole : clothingText4, 1.6);
    });
    value.tongue(value5, clothingHelper29(main, .9), {
      out: 2.8,
      thick: 1.1,
      mat: proportionsSettings2.terry
    });
    value.laces(value5, clothingHelper32(value3.sole, trim) ? value3.sole : clothingHelper32(main, trim) ? main : clothingText3, {
      wide: 1.15
    });
  }
};
const clothingSettings15 = {
  form: clothingSettings5,
  lean: .38,
  make(value) {
    const {
      k: value2,
      main,
      trim: tip,
      s: value3,
      last
    } = value;
    const value4 = value2.holes(6, .9, .7);
    const value5 = value.rows(value4, {
      bars: true
    });
    const sewn = value.thread;
    value.sole({
      out: (x, y, z) => .42 + .08 * clothingHelper45(y) + clothingHelper47(x, y, .3) - clothingHelper46(x, z) * clothingHelper45(y) * .7
    }, value3.sole, clothingHelper29(value3.sole, 1.4), "dot", value6 => {
      const edge = shadeColor(value3.sole, .55);
      clothingHelper42(value6, () => .8, clothingHelper29(value3.sole, 1.4), 56, .35, .8);
      value6.round(value7 => last.lip(value7) - .62, edge, .0016, -1);
      value6.stitch(value7 => last.lip(value7) - 1, clothingHelper29(value3.sole, -2.4));
      value6.round(value7 => last.lip(value7) - 1.4, edge, .0016, -1);
      value6.shape(clothingHelper33([.72, .8], [.72, .8], [.76, 2.4], [.88, 3], [1, 3.5]), clothingHelper29(value3.sole, .6), .8, {
        on: "in",
        edge
      });
      clothingHelper44(value6, .76, 1.24, 22, () => 1, value7 => proportionsHelper5(3.1, 2.3, Math.abs(value7 - 1) * 4), 0, edge, -1, .36);
      clothingHelper44(value6, -.2, .2, 14, () => 1.1, () => 2.6, 0, edge, -1, .3);
    });
    value.upper(value6 => {
      clothingHelper41(value6, .82, .98, 5, .46, .8, 4, shadeColor(main, .35));
      clothingHelper40(value6, main, 1);
      value6.layer(clothingHelper33(...clothingHelper35(.6, -.3), [.67, .18], [.79, .34], [.9, .42], [1, .44]).concat(clothingHelper35(1.4, -.3)), value.tone, {
        on: "in",
        high: 1.3,
        sewn,
        rows: 2
      });
      value6.layer([...clothingHelper35(.2, .1), ...clothingHelper35(.225, .48), ...clothingHelper35(.56, .42), ...clothingHelper35(.5, .28), ...clothingHelper35(.58, .16)], tip, {
        high: 1.5,
        sewn: clothingHelper30(tip)
      });
      value6.mark(1, .285, .29, 0, (first, second) => clothingHelper28(first, second, value.crew, .62, colorBrightness(tip) > .5 ? clothingText3 : clothingText2, 2));
      value6.mark(-1, .285, .29, 0, (first, second) => clothingHelper28(first, second, value.crew, .62, colorBrightness(tip) > .5 ? clothingText3 : clothingText2, 2));
      value6.layer(clothingHelper34([0, .6], [.08, .58], ...clothingHelper35(.16, .5), ...clothingHelper35(.185, -.3), [0, -.3]), value.tone, {
        on: "in",
        high: 1.4,
        sewn
      });
      clothingHelper39(value6, .64, main, {
        sewn,
        high: 1.1,
        puff: 1.1
      });
      value6.layer(clothingHelper34(...clothingHelper35(.06, .52), ...clothingHelper35(.055, 1, clothingLimit10), [0, 1, clothingLimit10]).concat([[0, .5]]), tip, {
        on: "in",
        high: 1.9,
        sewn: clothingHelper30(tip)
      });
      clothingHelper37(value6, main, 1.6, {
        sewn,
        high: 1.6
      });
      clothingHelper38(value6, value4, tip, 1.6);
    });
    value.tongue(value5, clothingHelper29(main, .8), {
      out: 2.6,
      thick: 1.05,
      mat: proportionsSettings2.terry
    });
    value.laces(value5, clothingHelper32(clothingText2, main) ? tip : clothingHelper32(main, clothingText2) ? main : clothingText2, {
      wide: 1.05,
      tip
    });
  }
};
const clothingSettings16 = {
  form: clothingSettings6,
  lean: .36,
  make(value) {
    const {
      k: value2,
      main,
      trim,
      s: value3,
      last
    } = value;
    const value4 = value2.holes(6, .9, .7);
    const values = value.rows(value4);
    const sewn = value.thread;
    const apply = value6 => proportionsHelper5(2.5, 2.9, value6) + .95 * Math.sin(value6 * 11.5 + 1.1);
    value.sole({
      out: (x, y, z) => .38 + .34 * clothingHelper45(y) + clothingHelper47(x, y, .6) - clothingHelper46(x, z) * clothingHelper45(y) * .7 + .22 * Math.sin(x * 11.5 + 1.1 + y * 2) * clothingHelper45(y)
    }, value3.sole, trim, "wave", value6 => {
      value6.below(apply, trim, 1.4);
      value6.round(apply, shadeColor(trim, .45), .002);
      value6.round(value7 => apply(value7) + .5, shadeColor(value3.sole, .7), .0018, -.8);
      value6.round(value7 => apply(value7) - .75, clothingHelper29(trim, -1.6), .0024, .6);
      value6.round(value7 => apply(value7) - 1.25, shadeColor(trim, .62), .0016, -.8);
      clothingHelper42(value6, () => .6, shadeColor(trim, .7), 40, .4, .8);
      value6.round(value7 => last.lip(value7) - .6, shadeColor(value3.sole, .6), .0014, -.8);
    });
    value.upper(value6 => {
      clothingHelper40(value6, main, 1.5, [13.4, 14.9, 16.4]);
      const apply2 = value7 => .17 + .1 * Math.sin(value7 * 11.5 + 1.4);
      const items = [];
      for (let index = 0; index <= 12; index++) {
        const ratio = index / 12;
        items.push([ratio, apply2(ratio) + .14 * proportionsHelper6(.8, 1, ratio) + .2 * proportionsHelper6(.22, 0, ratio)]);
      }
      value6.layer(clothingHelper34(...items, ...clothingHelper35(1, -.3)), value.tone, {
        on: "both",
        high: 1.2,
        sewn
      });
      for (const item of [-1, 1]) {
        value6.mark(item, .34, .5, 0, (first, second) => clothingHelper28(first, second, value.crew, 2, trim, 1.5));
      }
      clothingHelper39(value6, .62, main, {
        sewn,
        high: 1,
        puff: 1.2
      });
      value6.layer(clothingHelper34([0, 1, clothingLimit10], [.03, 1, clothingLimit10], ...clothingHelper35(.075, 1, clothingLimit10), [.07, .72], [.04, .5], [0, .44]), trim, {
        on: "in",
        high: 1.8,
        sewn: clothingHelper30(trim)
      });
      clothingHelper37(value6, value.tone, 1.6, {
        sewn,
        high: 1.5
      });
      clothingHelper38(value6, value4, clothingHelper32(value3.sole, main) ? value3.sole : clothingText4, 1.5);
    }, {
      mat: proportionsSettings2.fleece
    });
    value.tongue(values, clothingHelper29(main, .6), {
      out: 2.5,
      thick: .9,
      mat: proportionsSettings2.cotton
    });
    const value5 = values[values.length - 1];
    value.laces(values, clothingHelper32(value3.sole, main) ? value3.sole : trim, {
      bow: value5 ? value5.b.q + .75 * value.u : false,
      size: value.s.loose ? 1.18 : 1
    });
  }
};
const clothingSettings17 = {
  form: clothingSettings7,
  lean: .35,
  make(value) {
    const {
      k: value2,
      main,
      trim: mark,
      s: value3,
      last
    } = value;
    const value4 = value2.holes(6, .9, .7);
    const value5 = value.rows(value4);
    const apply = value6 => .5 * last.lip(value6) + .5 * proportionsHelper7(value6, 0, .07);
    value.sole({
      out: (x, y, z) => .3 + .42 * clothingHelper45(y) - clothingHelper46(x, z) * clothingHelper45(y) + 1.5 * proportionsHelper7(x, 0, .14) * (.35 + .65 * clothingHelper45(.12 + y * .7)) - .95 * proportionsHelper6(.5, .36, x) * proportionsHelper7(y, .5, .07)
    }, value3.sole, mark, "chevron", value6 => {
      value6.below(value7 => apply(value7) * proportionsHelper6(.62, .4, value7) + 1.3 * proportionsHelper6(.4, .62, value7), mark, .6);
      clothingHelper42(value6, () => 1, clothingText3, 34, .4, .8);
      const items = Array.from({
        length: 9
      }, (first, second) => second * .0575);
      value6.shape([...items.map(item => [item, apply(item) + .34 * proportionsHelper6(.47, .3, item)]), ...items.slice().reverse().map(item => [item, apply(item) - .3 * proportionsHelper6(.47, .3, item)])], "#1b1226", -2.2);
      for (let index = 0; index < 5; index++) {
        value6.round(value7 => apply(value7) - .5 - index * .34, shadeColor(mark, .72), .0014 * proportionsHelper6(5, 0, index), -.7);
      }
      clothingHelper44(value6, .56, .9, 9, () => 1.4, value7 => 2.9 + proportionsHelper6(.7, .95, value7) * .8, .02, clothingHelper29(value3.sole, 1), -1, .4);
      value6.round(value7 => last.lip(value7) - .7, shadeColor(value3.sole, .6), .0014, -.9);
    });
    value.upper(value6 => {
      for (const item of [-1, 1]) {
        for (let index = 0; index < 17; index++) {
          for (let index2 = 0; index2 < 5; index2++) {
            const value7 = .34 + index * .038 + index2 % 2 * .019;
            const value8 = .12 + index2 * .15;
            if (value7 < .98) {
              value6.dot(item, value7, value8, 0, proportionsHelper5(.2, .46, proportionsHelper6(.4, .9, value7)), shadeColor(main, .62), -.7);
            }
          }
        }
      }
      clothingHelper40(value6, main, .8, [14.6]);
      value6.layer([...clothingHelper35(.02, .2), ...clothingHelper35(.03, .56), ...clothingHelper35(.27, .5), ...clothingHelper35(.235, .3), ...clothingHelper35(.42, .24), ...clothingHelper35(.4, .1), ...clothingHelper35(.6, .06), ...clothingHelper35(.57, -.3), ...clothingHelper35(.1, -.3)], mark, {
        high: 1.1
      });
      for (let index3 = 0; index3 < 5; index3++) {
        const value9 = .305 + index3 * .072;
        const value10 = .05 - index3 * .007;
        const value11 = .36 - index3 * .045;
        const value12 = .3 - index3 * .04;
        value6.layer([...clothingHelper35(value9, value11), ...clothingHelper35(value9 + value10, value11), ...clothingHelper35(value9 + value10 + .03, value11 + value12), ...clothingHelper35(value9 + .03, value11 + value12)], index3 % 2 ? mark : value3.sole, {
          high: 1.2
        });
      }
      value6.layer(clothingHelper33(...clothingHelper35(.72, -.3), [.77, .08], [.88, .2], [1, .26]).concat(clothingHelper35(1.28, -.3)), mark, {
        on: "in",
        high: 1.3
      });
      value6.layer(clothingHelper34([0, .62], [.06, .6], [.11, .42], ...clothingHelper35(.15, -.3), [0, -.3]), value3.sole, {
        on: "in",
        high: 1.8,
        edge: shadeColor(value3.sole, .4)
      });
      for (let index4 = 0; index4 < 4; index4++) {
        value6.stroke([[-.1 + index4 * .01, .1 + index4 * .12], [0, .14 + index4 * .12], [.1 - index4 * .01, .1 + index4 * .12]], .0032, mark, "in");
      }
      clothingHelper39(value6, .7, main, {
        high: .9,
        puff: 1.1
      });
      clothingHelper37(value6, value3.sole, 1.35, {
        high: 1.3,
        edge: shadeColor(value3.sole, .4)
      });
      clothingHelper38(value6, value4, shadeColor(value3.sole, .6), 1.3);
    }, {
      mat: proportionsSettings2.mesh
    });
    value.tongue(value5, mark, {
      out: 2.5,
      thick: .75,
      label: value3.sole,
      mark,
      mat: proportionsSettings2.mesh
    });
    value.laces(value5, clothingHelper32(value3.sole, mark) ? clothingText2 : clothingText3, {
      wide: .85
    });
    value.loop(mark, 1.4, 1.6);
  }
};
const clothingSettings18 = {
  form: clothingSettings8,
  lean: .35,
  make(value) {
    const {
      k: value2,
      t: value3,
      main,
      trim,
      s: value4,
      last
    } = value;
    const value5 = value2.holes(6, .9, .9);
    const value6 = value.rows(value5);
    const sewn = value.thread;
    const value7 = clothingHelper32(value4.sole, trim) ? trim : clothingText3;
    value.sole({
      out: (x, y, z) => .45 + .3 * clothingHelper45(y) + clothingHelper47(x, y, .9) - clothingHelper46(x, z) * clothingHelper45(y) + .3 * proportionsHelper7(x, .68, .12) * (1 - y),
      lugs: .55
    }, value4.sole, value7, "lug", value10 => {
      value10.below(() => 1.9, value7, .8);
      value10.round(() => 1.9, shadeColor(value7, .45), .002);
      value10.slots(value2.gaps(), 1.3, shadeColor(value7, .35));
      for (let index = 0; index < 3; index++) {
        value10.round(value11 => proportionsHelper5(3.9, 3, proportionsHelper6(0, .4, value11)) - index * .42 + .35 * Math.sin(value11 * 9 + index * .7) + .6 * proportionsHelper6(.7, 1, value11), shadeColor(value4.sole, .66), .0015, -.8);
      }
      value10.round(value11 => last.lip(value11) - .6, shadeColor(value4.sole, .5), .0014, -.9);
    });
    value.upper(value10 => {
      clothingHelper40(value10, main, 1, [13.8, 15.4]);
      value10.layer(clothingHelper33(...clothingHelper35(.62, -.3), [.68, .16], [.78, .36], [.88, .48], ...clothingHelper35(.94, .4), ...clothingHelper35(1, .62)).concat(clothingHelper35(1.38, -.3)), value7, {
        on: "in",
        high: 2,
        edge: shadeColor(value7, .4)
      });
      clothingHelper41(value10, .8, .97, 5, .12, .3, 2, shadeColor(value7, .5));
      value10.layer([...clothingHelper35(.2, -.3), ...clothingHelper35(.22, .3), ...clothingHelper35(.31, .44), ...clothingHelper35(.38, .28), ...clothingHelper35(.46, .5), ...clothingHelper35(.54, .28), ...clothingHelper35(.6, .34), ...clothingHelper35(.63, -.3)], value.tone, {
        high: 1.3,
        sewn
      });
      value10.layer(clothingHelper34([0, .6], [.07, .58], [.13, .46], ...clothingHelper35(.19, -.3), [0, -.3]), value7, {
        on: "in",
        high: 1.8,
        sewn: clothingHelper30(value7)
      });
      clothingHelper39(value10, .66, value.tone, {
        high: 1,
        puff: 1.2,
        sewn
      });
      clothingHelper37(value10, clothingHelper29(main, 1.7), .8, {
        high: 1.1
      });
    }, {
      mat: proportionsSettings2.nylon
    });
    value3.dye(value7, 0, .3, .7, proportionsSettings2.rib);
    for (const item of value5) {
      for (const item2 of [-1, 1]) {
        const value8 = item2 < 0 ? item.w / 2 : 1 - item.w / 2;
        const ratio = last.length(value8) / value.u;
        const value9 = 1 - Math.min(.62, 3.1 / ratio);
        if (!(item.e[0][1] > value.over)) {
          value2.strap([value2.knot(value8, value9, .02), value2.knot(value8, proportionsHelper5(value9, 1, .5), .14), value2.knot(value8, 1 - .75 / ratio, .4), value2.knot(value8, 1 - .5 / ratio, .1)], [2, 3, 3, 4][value3.detail], () => .62, .16, {
            cols: 4
          });
        }
      }
    }
    value.tongue(value6, clothingHelper29(main, 1.7), {
      out: 2.6,
      thick: .85,
      label: value7
    });
    value.laces(value6, clothingHelper32(value4.sole, main) ? value4.sole : trim, {
      wide: .72,
      tip: value7
    });
    value.loop(value7, 1.5, 1.7);
  }
};
const clothingHelper49 = ({
  s: value,
  last: value2,
  k: value3
}, second) => [{
  out: (x, y, z) => .5 + .18 * clothingHelper45(y * .9) + clothingHelper47(x, y, .35) - clothingHelper46(x, z) * .7 + .42 * proportionsHelper6(.8, .9, y) - .25 * proportionsHelper7(y, .72, .09),
  lugs: .5,
  arch: value4 => 1.15 * proportionsHelper6(.235, .275, value4) * proportionsHelper6(.47, .39, value4)
}, value4 => {
  const value5 = shadeColor(value.sole, .5);
  value4.below(value6 => value2.lip(value6) - 1.35, shadeColor(value.sole, .82), 0);
  value4.slots(value3.gaps(), 1.75, shadeColor(value.sole, .35));
  value4.round(() => 2.1, value5, .0016, -.9);
  value4.round(value6 => value2.lip(value6) - .32, second, .0095, .8);
  value4.round(value6 => value2.lip(value6) - .92, shadeColor(value.sole, .4), .003, -1.2);
  value4.stitch(value6 => value2.lip(value6) - .3, shadeColor(second, colorBrightness(second) > .4 ? .5 : 1.7), .006);
}];
function clothingHelper50(first, second) {
  const value = shadeColor(second, .48);
  for (const [item, item2, item3, item4] of [[.4, .06, .4, .05], [.49, .16, .42, .06], [.57, .1, .36, .04]]) {
    first.fold([[item2, item + .02], [proportionsHelper5(item2, item3, .35), item - item4], [proportionsHelper5(item2, item3, .7), item - item4 * .6], [item3, item + .05]], 1.4, value);
  }
}
const clothingSettings19 = {
  form: clothingSettings9,
  lean: .3,
  make(value) {
    const {
      k: value2,
      t: value3,
      u: value4,
      main,
      trim,
      s: value5,
      last
    } = value;
    const values = value2.holes(8, 1, 1);
    const value6 = value.rows(values);
    const sewn = clothingHelper32(trim, main) ? trim : value.thread;
    const [value7, value8] = clothingHelper49(value, clothingHelper32(value5.sole, main) ? clothingHelper29(value5.sole, 1.8) : trim);
    value.sole(value7, value5.sole, shadeColor(value5.sole, .8), "lug", value8);
    value.upper(value11 => {
      clothingHelper40(value11, main, 1.6, [13.2]);
      value11.layer(value11.across(16, 2.6), value.tone, {
        on: "in",
        high: 1.5,
        sewn,
        rows: 2
      });
      value11.layer([...clothingHelper35(.24, -.3), [.25, .14], [.31, .3], ...clothingHelper35(.385, .5), ...clothingHelper35(.385, 1, clothingLimit10), ...clothingHelper35(.29, 1, clothingLimit10), ...clothingHelper35(.285, .62), [.2, .4], ...clothingHelper35(.1, .32), ...clothingHelper35(.08, -.3)], value.tone, {
        high: 1.2,
        sewn,
        rows: 2
      });
      clothingHelper50(value11, main);
      value11.layer(clothingHelper34([0, .36], [.08, .34], ...clothingHelper35(.155, .24), ...clothingHelper35(.17, -.3), [0, -.3]), value.tone, {
        on: "in",
        high: 1.8,
        sewn
      });
      value11.layer(clothingHelper34(...clothingHelper35(.035, .32), ...clothingHelper35(.045, 1, clothingLimit10), [0, 1, clothingLimit10]).concat([[0, .32]]), clothingHelper29(main, 1.8), {
        on: "in",
        high: 1.8,
        sewn
      });
      clothingHelper39(value11, .86, clothingHelper29(main, 2.2), {
        sewn,
        high: 1.6,
        puff: .9,
        dip: 0
      });
      clothingHelper37(value11, value.tone, 1.9, {
        sewn,
        high: 1.8,
        rows: 2
      });
      clothingHelper38(value11, values.slice(0, 5), clothingText4, 1.8);
      value11.mark(1, .17, .72, 0, (first, second) => clothingHelper28(first, second, value.crew, 1.15, trim, 1.2));
      value11.mark(-1, .17, .72, 0, (first, second) => clothingHelper28(first, second, value.crew, 1.15, trim, 1.2));
    }, {
      spec: .06
    });
    value3.dye(clothingText4, .7, .8, .6, proportionsSettings2.metal);
    if (value3.detail) {
      for (const item of values.slice(5)) {
        for (const item2 of [0, 1]) {
          const value9 = item.e[item2];
          const value10 = item2 ? 1 : -1;
          const apply = (first, second) => [value9[0] + value10 * first * value4 + value9[6] * second * value4, value9[1] + value9[7] * second * value4, value9[2] + value9[8] * second * value4];
          if (value9[1] < value.over - value4) {
            value3.g.sweep([apply(-.42, .05), apply(-.36, .3), apply(-.1, .42), apply(.2, .34), apply(.42, .62)], value11 => [proportionsHelper5(.4, .3, value11) * value4, .13 * value4], 4, {
              up: [value9[6], value9[7], value9[8]]
            });
          }
        }
      }
    }
    value.tongue(value6, clothingHelper29(main, 1.6), {
      out: 2.6,
      thick: .7,
      mat: proportionsSettings2.leather,
      label: clothingHelper32(trim, main) ? trim : value5.sole
    });
    value.laces(value6, clothingHelper32(trim, main) ? trim : clothingText2, {
      wide: .72,
      tip: clothingText4
    });
    value.loop(clothingHelper32(trim, main) ? trim : value5.sole, 1.8, 1.6);
  }
};
const clothingSettings20 = {
  form: clothingSettings9,
  lean: .3,
  make(value) {
    const {
      k: value2,
      t: value3,
      u: value4,
      main,
      trim: mark,
      s: value5,
      last
    } = value;
    const value6 = value2.holes(5, .9, 7);
    const value7 = value.rows(value6);
    const sewn = clothingHelper32(mark, main) ? mark : value.thread;
    const value8 = shadeColor(value5.sole, colorBrightness(value5.sole) > .4 ? .8 : 1.7);
    value.sole({
      out: (x, y, z) => .5 + .12 * clothingHelper45(y) + clothingHelper47(x, y, .3) - clothingHelper46(x, z) * .6 * clothingHelper45(y) + .3 * proportionsHelper6(.84, .92, y)
    }, value5.sole, shadeColor(value5.sole, .75), "wave", value15 => {
      const apply2 = value17 => 1.75 + .5 * proportionsHelper6(.7, 1, value17);
      const edge = shadeColor(value5.sole, .45);
      value15.below(apply2, shadeColor(value5.sole, .86), 0);
      for (let index = 0; index < 28; index++) {
        const ratio = (index + .5) / 28;
        const value16 = .0155;
        value15.shape([[ratio - value16, .1], [ratio - value16 * .9, apply2(ratio) - .5], [ratio, apply2(ratio)], [ratio + value16 * .9, apply2(ratio) - .5], [ratio + value16, .1], [ratio, -.3]], clothingHelper29(value5.sole, index % 2 ? .5 : .8), 1.6, {
          edge
        });
      }
      value15.round(value17 => proportionsHelper5(apply2(value17), last.lip(value17) - .9, .5), value8, .0085, .5);
      value15.round(value17 => last.lip(value17) - .95, edge, .0026, -1.2);
      value15.round(value17 => last.lip(value17) - .36, value8, .0095, .7);
      value15.stitch(value17 => last.lip(value17) - .34, shadeColor(value8, colorBrightness(value8) > .4 ? .5 : 1.8), .0055);
    });
    value.upper(value15 => {
      const value16 = clothingHelper33([.66, .78], [.72, .5], [.82, .42], [.92, .42], [1, .43]);
      for (let index = 0; index < 25; index++) {
        const value17 = .74 + index / 24 * .52;
        const value18 = .42 + .12 * proportionsHelper6(.12, .26, Math.abs(value17 - 1));
        value15.fold([[value17, value18 - .1], [value17, value18 - .05], [value17, value18 - .005]], .9, shadeColor(main, .6), "in");
      }
      value15.layer(value16.concat([[1.3, 1, -1], [1, 1, -1], [.7, 1, -1]]), value.tone, {
        on: "in",
        high: 1.4,
        sewn,
        rows: 2
      });
      clothingHelper40(value15, main, 1.4, [13.2]);
      value15.layer(clothingHelper34([0, .4], [.1, .38], ...clothingHelper35(.2, .26), ...clothingHelper35(.23, -.3), [0, -.3]), value.tone, {
        on: "in",
        high: 1.6,
        sewn,
        rows: 2
      });
      value15.layer([...clothingHelper35(.29, -.3), [.31, .2], ...clothingHelper35(.36, .5), ...clothingHelper35(.36, 1, clothingLimit10), ...clothingHelper35(.7, 1, clothingLimit10), ...clothingHelper35(.68, .7), [.63, .34], ...clothingHelper35(.62, -.3)], main, {
        high: 1.3,
        sewn
      });
      clothingHelper50(value15, main);
      clothingHelper39(value15, .88, clothingHelper29(main, 1.7), {
        sewn,
        high: 1.4,
        puff: .8,
        dip: 0
      });
      value15.layer(clothingHelper34(...clothingHelper35(.03, .36), ...clothingHelper35(.036, 1, clothingLimit10), [0, 1, clothingLimit10]).concat([[0, .36]]), value.tone, {
        on: "in",
        high: 1.9,
        sewn
      });
      clothingHelper38(value15, value6, clothingText4, 1.3);
    }, {
      spec: .05
    });
    value.tongue(value7, clothingHelper29(main, 1.3), {
      out: 2.4,
      thick: .8,
      mat: proportionsSettings2.leather,
      label: value5.sole,
      mark
    });
    value.laces(value7, mark, {
      wide: .7,
      tip: clothingText4,
      bow: false
    });
    if (value2.above(0, value2.open - 4.9 * value4, 1).p[1] <= value.over - 1.4 * value4) {
      value3.dye(main, .08, .5, .95, proportionsSettings2.leather);
      value2.strap([value2.knot(0, .5, .12), value2.knot(0, .545, .62), value2.knot(0, .63, .5), value2.knot(0, .72, .66), value2.knot(0, .785, .62), value2.knot(0, .82, .12)], value3.n(5, 4), () => 1.5, .3, {
        cols: 6,
        sq: .5
      });
    }
    for (const [item, item2] of [[4.9, .6], [2, .77]]) {
      const value9 = value2.open - item * value4;
      if (value2.above(0, value9, 1).p[1] > value.over - 1.4 * value4) {
        continue;
      }
      value3.dye(mark, .1, .5, .6, proportionsSettings2.leather);
      value2.strap([value2.knot(0, item2 - .03, .26), value2.knot(.045, item2 - .02, .28), value2.knot(.09, item2, .32), value2.knot(.142, item2 + .04, .4), value2.above(-.9, value9, .6), value2.above(0, value9, .55), value2.above(.9, value9, .6), value2.knot(.858, item2 + .04, .42), value2.knot(.91, item2, .34), value2.knot(.955, item2 - .02, .28), value2.knot(1, item2 - .03, .26)], value3.n(12, 10), () => 1.75, .34, {
        cols: 6,
        sq: .5,
        paint: (x, y, z) => {
          proportionsHelper1(x, y, mark);
          for (const item3 of [.2, .8]) {
            proportionsHelper30(x, z, proportionsHelper24([[0, y.h * item3], [y.w, y.h * item3]]), clothingHelper30(mark), {
              long: .0042
            });
          }
          for (let index = 0; index < 5; index++) {
            for (const [item4, item5] of [[x, "#120c1c"], [z, proportionsHelper23(-1.4)]]) {
              item4.fillStyle = item5;
              item4.beginPath();
              item4.arc(y.w * (.72 + index * .05), y.h * .5, .0017, 0, 7);
              item4.fill();
            }
          }
        }
      });
      const value10 = value2.knot(.875, item2 + .03, .72);
      const value11 = value2.knot(.86, item2 + .03, .72);
      const value12 = value2.knot(.875, item2 + .08, .72);
      const value13 = clothingHelper36(value15 => value11.p[value15] - value10.p[value15]);
      const value14 = clothingHelper36(value15 => value12.p[value15] - value10.p[value15]);
      const distance = Math.hypot(...value13);
      const distance2 = Math.hypot(...value14);
      const apply = (first, second) => clothingHelper36(value15 => value10.p[value15] + (value13[value15] / distance * first + value14[value15] / distance2 * second) * value4);
      value3.dye(clothingText4, .7, .8, .6, proportionsSettings2.metal);
      value3.g.sweep([apply(-.8, -1.2), apply(.8, -1.2), apply(.8, 1.2), apply(-.8, 1.2)], () => [.2 * value4, .16 * value4], 5, {
        up: value10.n,
        closed: true
      });
      value3.g.sweep([apply(-.8, 0), apply(.95, 0)], () => [.13 * value4, .13 * value4], 5, {
        up: value10.n,
        round: true
      });
    }
  }
};
const clothingSettings21 = {
  high: [clothingSettings10, clothingSettings11, clothingSettings12],
  mid: [clothingSettings13, clothingSettings14],
  low: [clothingSettings15, clothingSettings16],
  runner: [clothingSettings17, clothingSettings18],
  boot: [clothingSettings19, clothingSettings20]
};
const clothingValue6 = Math.PI * 2;
function clothingHelper51(x, y, z) {
  const {
    thigh,
    shin
  } = x.b.d;
  const maxValue = Math.max(thigh + shin * (.97 - y.sockH * .92), z - .05 * x.b.h);
  if (y.sockH <= .01 || maxValue > thigh + shin * .98) {
    return 1 / 0;
  }
  return maxValue;
}
const clothingLimit11 = .03;
const clothingSettings22 = {
  high: .042,
  mid: .0165,
  low: -.0025,
  runner: -5e-4,
  boot: .067
};
const clothingHelper52 = (x, y, z) => value => value.rect(-.01, x, z + .02, y);
const clothingHelper53 = (x, y, callback) => value => {
  for (let index = 0; index < x; index++) {
    callback((index + .5) * y / x, y / x, value);
  }
};
const clothingHelper54 = (value, value2, value3, value4, value5) => value6 => {
  const items = [];
  for (let index = 0; index <= value4 * 2; index++) {
    items.push([index * value5 / (value4 * 2), value + (index % 2 ? 0 : value2)]);
  }
  for (let index2 = value4 * 2; index2 >= 0; index2--) {
    items.push([index2 * value5 / (value4 * 2), value + (index2 % 2 ? 0 : value2) + value3]);
  }
  proportionsHelper24(items, true)(value6);
};
const clothingSettings23 = {
  lifeguards: (callback, value, value2, value3, value4) => {
    callback(value3, clothingHelper52(value, .024, value2));
    callback(value4, clothingHelper53(9, value2, (x, y, z) => {
      z.moveTo(x + y * .27, value + .012);
      z.arc(x, value + .012, y * .27, 0, 7);
    }));
    callback(value3, clothingHelper53(9, value2, (x, y, z) => {
      z.moveTo(x + y * .12, value + .012);
      z.arc(x, value + .012, y * .12, 0, 7);
    }));
  },
  "third-rail": (callback, y, z, w) => {
    callback(w, clothingHelper54(y, .013, .0095, 8, z));
    callback(w, clothingHelper52(y + .031, .0035, z));
  },
  "roof-rats": (callback, y, z, w) => {
    for (const item of [0, .017]) {
      callback(w, clothingHelper53(7, z, (x, y2, z2) => proportionsHelper24([[x - y2 * .42, y + item + .012], [x, y + item], [x + y2 * .42, y + item + .012], [x + y2 * .42, y + item + .02], [x, y + item + .008], [x - y2 * .42, y + item + .02]], true)(z2)));
    }
  },
  "high-tide": (callback, y, z, w) => {
    const apply = (first, second) => value => {
      const items = [];
      for (let index = 0; index <= 60; index++) {
        items.push([index * z / 60, y + first + .0055 * Math.sin(index / 60 * clothingValue6 * 6)]);
      }
      for (let index2 = 60; index2 >= 0; index2--) {
        items.push([index2 * z / 60, y + first + second + .0055 * Math.sin(index2 / 60 * clothingValue6 * 6)]);
      }
      proportionsHelper24(items, true)(value);
    };
    callback(w, apply(.006, .011));
    callback(w, apply(.023, .004));
  },
  "kite-club": (callback, value, value2, value3, value4) => {
    callback(value3, clothingHelper53(8, value2, (x, y, z) => proportionsHelper24([[x, value], [x + y * .44, value + .014], [x, value + .028], [x - y * .44, value + .014]], true)(z)));
    callback(value4, clothingHelper53(8, value2, (x, y, z) => proportionsHelper24([[x, value + .008], [x + y * .19, value + .014], [x, value + .02], [x - y * .19, value + .014]], true)(z)));
  },
  "dust-devils": (callback, y, z, w) => {
    callback(w, clothingHelper52(y, .013, z));
    callback(w, clothingHelper52(y + .02, .005, z));
  },
  "cold-storage": (callback, value, value2, value3, value4) => {
    callback(value3, clothingHelper52(value, .026, value2));
    callback(value4, clothingHelper52(value + .011, .004, value2));
  },
  "midnight-snack": (callback, y, z, w) => {
    for (const item of [0, 1]) {
      callback(w, clothingHelper53(12, z, (x, y2, z2) => z2.rect(x - y2 * .5 + (item ? y2 * .5 : 0), y + item * .0115, y2 * .5, .0115)));
    }
    callback(w, clothingHelper52(y + .029, .0035, z));
  },
  nightshade: (callback, y, z, w) => {
    callback(w, clothingHelper52(y - .004, .0045, z));
    for (const item of [0, .25, .5, .75, 1]) {
      callback(w, featuresHelper56("nightshade", item * z, y + .019, .0145));
    }
  },
  kilowatt: (callback, y, z, w) => {
    callback(w, clothingHelper52(y, .01, z));
    callback(w, clothingHelper53(10, z, (x, y2, z2) => {
      z2.moveTo(x + y2 * .24, y + .02);
      z2.arc(x, y + .02, y2 * .24, 0, 7);
    }));
  }
};
const clothingResult4 = Object.keys(clothingSettings23);
// Cap right sock slip at 45% of exposed length, build it separately if offset and return the leg coverage limit from the hip.
function buildAthleteSocks(outfit, athlete, hemDistance, includeRight) {
  const shoes = athlete.look.shoes;
  const {
    b: body
  } = outfit;
  const {
    thigh,
    shin
  } = body.d;
  const height = body.h;
  const sockStart = clothingHelper51(outfit, shoes, hemDistance);
  const underHem = sockStart < hemDistance;
  if (sockStart === 1 / 0) {
    return thigh + shin + .022 * height;
  }
  let idHash = 0;
  for (const item of athlete.id) {
    idHash = (idHash * 31 + item.charCodeAt(0)) % 9973;
  }
  const [slouch, slip] = underHem ? [0, 0] : shoes.slouch !== undefined ? [shoes.slouch, shoes.slip ?? 0] : [idHash % 5 / 4, shoes.slip ?? (idHash % 3 ? 0 : .03)];
  const legCovered = athlete.look.bottom.type === "tights_shorts" || athlete.look.acc.some(event => event.type.startsWith("legsleeve") || event.type.startsWith("knee"));
  const pattern = clothingSettings23[athlete.crew] ?? clothingSettings23[clothingResult4[idHash % clothingResult4.length]];
  const exposedLength = thigh + shin - clothingSettings22[shoes.type] * height - sockStart;
  const slipDistance = includeRight && !legCovered ? Math.min(slip * height, exposedLength * .45) : 0;
  buildSockMesh(outfit, shoes, sockStart, slouch, pattern, underHem, slipDistance || !includeRight ? 1 : undefined);
  if (slipDistance) {
    buildSockMesh(outfit, shoes, sockStart + slipDistance, Math.min(1, slouch + .25), pattern, underHem, -1);
  }
  return sockStart + slipDistance + .02 * height;
}
// Fit ribbed sock rows to the leg with seeded folds above the shoe, then transform from the left thigh and flip or duplicate according to side.
function buildSockMesh(outfit, shoes, start, slouch, paintPattern, underHem, side) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const {
    thigh,
    shin
  } = body.d;
  const height = body.h;
  const end = thigh + shin + .018 * height;
  const shoeTop = thigh + shin - clothingSettings22[shoes.type] * height;
  const exposedLength = shoeTop - start;
  const cuffWidth = .021 * height;
  outfit.wraps.push({
    limb: "leg",
    side,
    from: start,
    to: end
  });
  const foldSpacing = .0132 * height;
  const foldCount = slouch > .1 ? Math.max(0, Math.min(Math.round(1.4 + slouch * 3), Math.floor((exposedLength - cuffWidth - .006 * height) / foldSpacing))) : 0;
  const foldSpan = foldCount * foldSpacing;
  const folds = Array.from({
    length: foldCount
  }, (first, second) => ({
    at: (second + .55) * foldSpacing * outfit.rnd.range(.95, 1.05),
    tilt: foldSpacing * outfit.rnd.range(.25, .6),
    turn: outfit.rnd.range(0, clothingValue6),
    high: height * .0088 * (.5 + .5 * slouch) * (1 - .5 * (second / foldCount)) * outfit.rnd.range(.8, 1.15),
    gap: outfit.rnd.range(0, clothingValue6)
  }));
  const columns = outfit.n(12, 8);
  const rows = Math.round(outfit.n(3 + 5 * shoes.sockH, 4) + foldCount * [0, 1, 2, 3][outfit.detail]);
  const distances = proportionsHelper13(rows, end, start, value => 1 + 2.6 * (foldCount ? proportionsHelper6(.004 * height, -.002 * height, value - shoeTop) * proportionsHelper6(-.012 * height, 0, value - shoeTop + foldSpan) : 0) + 1.2 * proportionsHelper7(value, start, .02 * height));
  const writeRay = (x, y, z) => {
    const value = -Math.PI / 2 + y / columns * clothingValue6;
    z[0] = 0;
    z[1] = -distances[x];
    z[2] = -.004 * height * proportionsHelper7(distances[x], thigh + shin * .28, shin * .5);
    z[3] = Math.sin(value);
    z[4] = 0;
    z[5] = Math.cos(value);
  };
  const radii = proportionsHelper12(body.leg, rows, columns, writeRay, .03 * height, .09 * height);
  const ray = new Float64Array(6);
  const width = .03 * height * clothingValue6;
  const atlasHeight = end - start + .004;
  const stride = columns + 1;
  const shadows = new Float32Array(radii.length);
  const sockColor = shoes.sock;
  const edgeColor = shadeColor(sockColor, colorBrightness(sockColor) > .3 ? .8 : 1.35);
  const patternColor = Math.abs(colorBrightness(shoes.accent) - colorBrightness(sockColor)) > .13 ? shoes.accent : Math.abs(colorBrightness(shoes.base) - colorBrightness(sockColor)) > .13 ? shoes.base : shadeColor(sockColor, colorBrightness(sockColor) > .4 ? .5 : 1.7);
  outfit.dye(sockColor, 0, .25, 1, proportionsSettings2.rib);
  const rect = outfit.atlas.rect(width, atlasHeight, 470, (x, y, z) => paintSock(x, y, z));
  const sock = mesh.grid(rows, columns, (x, y, z) => {
    writeRay(x, y, ray);
    const value = x * stride + y;
    const value2 = y / columns * clothingValue6 - Math.PI / 2;
    const value3 = shoeTop - distances[x];
    const value4 = distances[x] - start;
    let result = radii[value] + height * (underHem ? .0014 : proportionsHelper5(.0026, .0042, proportionsHelper6(0, .006 * height, value3)) + .0012 * proportionsHelper6(cuffWidth * 1.25, cuffWidth * .9, value4));
    let result2 = 0;
    let result3 = 0;
    const value5 = 1 - .85 * proportionsHelper6(.3, .75, Math.cos(value2)) * proportionsHelper6(.036 * height, .02 * height, value3);
    if (foldCount && value3 > -.004 * height) {
      for (const fold of folds) {
        const ratio = (value3 - fold.at - fold.tilt * Math.sin(value2 + fold.turn)) / (foldSpacing * .62);
        const value6 = Math.abs(ratio) < 1 ? (1 - ratio * ratio) ** 2 : 0;
        const value7 = value6 * (.72 + .28 * Math.sin(2 * value2 + fold.gap)) * value5;
        result += fold.high * value7;
        result2 += fold.high * value7 * .55;
        result3 = Math.max(result3, value6);
      }
    }
    shadows[value] = foldCount ? (1 - result3) * proportionsHelper6(-.002 * height, .003 * height, value3) * proportionsHelper6(foldSpan + foldSpacing * .4, foldSpan - foldSpacing * .3, value3) : 0;
    z[0] = ray[0] + ray[3] * result;
    z[1] = ray[1] - result2;
    z[2] = ray[2] + ray[5] * result;
  });
  mesh.gridNormals(sock, rows, columns, true);
  mesh.map(sock, rect, (item, index, item2, item3, item4) => {
    const value = item - sock.v0;
    item4[0] = value % stride / columns * width;
    item4[1] = proportionsHelper3(end - distances[Math.floor(value / stride)] + .002, 0, atlasHeight);
  });
  const weights = new Float32Array(8);
  mesh.each(sock, (x, y, z) => {
    outfit.w.leg(-z, 1, weights);
    for (let index = 0; index < 4; index++) {
      mesh.si[x * 4 + index] = weights[index * 2];
      mesh.sw[x * 4 + index] = weights[index * 2 + 1];
    }
  });
  mesh.tint(sock, (x, y, z, w) => {
    const value = w - sock.v0;
    return (1 - .42 * shadows[value]) * proportionsHelper5(.55, 1, proportionsHelper6(-.001 * height, .009 * height, shoeTop - distances[Math.floor(value / stride)]));
  });
  mesh.rim(mesh.rowEdges(sock, columns, rows, true), (underHem ? .001 : .006) * (height / 1.9), .012, .75);
  sock.v1 = mesh.nv;
  sock.i1 = mesh.ni;
  mesh.move(sock, outfit.skel.bind[facesValue1.thighL]);
  if (side === -1) {
    outfit.flip(sock);
  } else {
    if (side === undefined) {
      outfit.twin(sock);
    }
  }
  function paintSock(drawing, y, drawing2) {
    proportionsHelper1(drawing, y, sockColor);
    const apply = (fillStyle, callback) => {
      drawing.fillStyle = fillStyle;
      drawing.beginPath();
      callback(drawing);
      drawing.fill("evenodd");
    };
    if (!underHem && exposedLength > .056 * height) {
      paintPattern(apply, cuffWidth + .007, width, patternColor, sockColor);
    }
    drawing.fillStyle = "rgba(38,22,66,0.17)";
    for (let index = 0, index2 = width / 40; index < width; index += index2) {
      drawing.fillRect(index, cuffWidth, index2 * .3, y.h);
    }
    for (let index3 = 0, index4 = width / 64; index3 < width; index3 += index4) {
      drawing.fillRect(index3, 0, index4 * .36, cuffWidth);
    }
    if (underHem) {
      return;
    }
    drawing.fillStyle = "rgba(38,22,66,0.3)";
    drawing.fillRect(-.01, cuffWidth, y.w + .02, .0018);
    drawing.fillStyle = edgeColor;
    drawing.fillRect(-.01, 0, y.w + .02, .0022);
    drawing2.fillStyle = proportionsHelper23(.7);
    drawing2.fillRect(-.01, 0, y.w + .02, cuffWidth);
    drawing2.fillStyle = proportionsHelper23(-.8);
    drawing2.fillRect(-.01, cuffWidth, y.w + .02, .0022);
    proportionsHelper31(drawing2, y, outfit.rnd, 0, width, cuffWidth + .003, .02, .5, .009);
    const value = shoeTop - start;
    for (let index5 = 0; index5 < Math.round(5 + slouch * 9); index5++) {
      const value2 = outfit.rnd.range(0, width);
      const value3 = value - outfit.rnd.range(.004, Math.max(.03, foldSpan * 1.25));
      const value4 = outfit.rnd.range(.012, .032);
      const value5 = outfit.rnd.range(-.4, .4) * value4;
      const apply2 = value6 => {
        value6.moveTo(value2 - value4 * .5, value3 - value5 * .5);
        value6.quadraticCurveTo(value2, value3 + .004, value2 + value4 * .5, value3 + value5 * .5);
      };
      proportionsHelper27(drawing2, y, apply2, .006, -1.3);
      drawing.strokeStyle = "rgba(38,22,66,0.26)";
      drawing.lineWidth = .0019;
      drawing.lineCap = "round";
      drawing.beginPath();
      apply2(drawing);
      drawing.stroke();
    }
  }
}
// Weight the shoe to the foot, toe and shin in local space, transform by the left foot bind matrix and optionally mirror before adding single-side details and toe flex.
function* buildAthleteShoes(outfit, athlete, hemDistance, includeRight) {
  const {
    g: mesh,
    b: body
  } = outfit;
  const shoes = athlete.look.shoes;
  const height = body.h;
  const scale = proportionsLimit21 * height / 1.9;
  const metersPerCm = .01 * scale;
  const footLength = body.d.footLen;
  const floorY = -body.d.ankleH;
  const footBind = outfit.skel.bind[facesValue1.footL];
  const savedPen = {
    ...mesh.pen
  };
  const soleRise = value => {
    const ratio = value / (footLength * proportionsLimit21);
    return .021 * scale * Math.max(0, (ratio - .42) / .34) ** 2 + .008 * scale * Math.max(0, (-ratio - .19) / .095) ** 2;
  };
  const footToThigh = outfit.skel.bind[facesValue1.thighL].clone().invert().multiply(footBind).elements;
  const legField = (x, y, z) => body.leg(footToThigh[0] * x + footToThigh[4] * y + footToThigh[8] * z + footToThigh[12], footToThigh[1] * x + footToThigh[5] * y + footToThigh[9] * z + footToThigh[13], footToThigh[2] * x + footToThigh[6] * y + footToThigh[10] * z + footToThigh[14]);
  const fitCollar2 = (x, y, z, w) => {
    const value = floorY + y * metersPerCm;
    let result = x * metersPerCm;
    let result2 = z * metersPerCm;
    for (let index = 0; index < 4; index++) {
      const value2 = legField(result, value, result2);
      const ratio = (legField(result + .002, value, result2) - legField(result - .002, value, result2)) / (2 * .002);
      const ratio2 = (legField(result, value, result2 + .002) - legField(result, value, result2 - .002)) / (2 * .002);
      const value3 = Math.hypot(ratio, ratio2) || 1;
      const value4 = (2 * w + .75) * metersPerCm - value2;
      const ratio3 = proportionsHelper3(value4 > 0 ? value4 : value4 * .5, -.4 * metersPerCm, 1.2 * metersPerCm) / (value3 * value3);
      if (x) {
        result += ratio * ratio3;
      }
      result2 += ratio2 * ratio3;
      if (value4 < 0) {
        break;
      }
    }
    return [result / metersPerCm, result2 / metersPerCm];
  };
  const shinBlendFraction = shoes.type === "boot" ? .05 : .034;
  let idHash = 0;
  for (const item of athlete.id) {
    idHash = (idHash * 31 + item.charCodeAt(0)) % 9973;
  }
  const models = clothingSettings21[shoes.type];
  const model = models[(shoes.model ?? idHash) % models.length];
  const last = new ShoeLast(model.form, metersPerCm, floorY, soleRise, fitCollar2, legField);
  const thigh = body.d.thigh;
  const shin = body.d.shin;
  const hemLimitY = hemDistance > thigh + shin * .5 ? thigh + shin - hemDistance - .003 * height : 9;
  const style = new ShoeStyleBuilder(outfit, new ShoeMeshBuilder(outfit, last, model.lean), last, shoes, athlete.crew, hemLimitY);
  const buildPart = callback => {
    const value = mesh.begin();
    callback();
    mesh.end(value);
    if (hemLimitY < 9) {
      mesh.drop(value, value2 => mesh.pos[value2 * 3 + 1] > hemLimitY);
    }
    skinPart(value);
    mesh.move(value, footBind);
    return value;
  };
  const sharedShoe = buildPart(() => model.make(style));
  yield;
  if (includeRight) {
    outfit.twin(sharedShoe);
  }
  writeFlex(sharedShoe.v0, buildPart(() => style.single()).v1);
  Object.assign(mesh.pen, savedPen);
  function writeFlex(first, second) {
    const elements = footBind.elements;
    const value = 1.9 * metersPerCm;
    const value2 = .9 * metersPerCm;
    const apply = value12 => {
      const ratio3 = (value12 - 13.4 * metersPerCm) / value;
      if (Math.abs(ratio3) < 2) {
        return value2 * Math.cos(Math.PI * ratio3) * (1 - (ratio3 / 2) ** 2) ** 2;
      }
      return 0;
    };
    const value3 = .001;
    for (let index = first; index < second; index++) {
      const value4 = index * 3;
      const value5 = mesh.pos[value4] < 0 ? -1 : 1;
      const value6 = mesh.pos[value4] - elements[12] * value5;
      const value7 = mesh.pos[value4 + 1] - elements[13] - floorY;
      const value8 = mesh.pos[value4 + 2] - elements[14];
      const value9 = apply(value8);
      const value10 = proportionsHelper6(4.6 * metersPerCm, 7 * metersPerCm, value7);
      if (!value9 || !value10) {
        continue;
      }
      const distance = Math.hypot(.7 * value6, value7 - 3 * metersPerCm);
      const ratio = .7 * value6 / distance;
      const ratio2 = (value7 - 3 * metersPerCm) / distance;
      const [items, items2, items3] = [mesh.nrm[value4], mesh.nrm[value4 + 1], mesh.nrm[value4 + 2]];
      const value11 = -1.35 * (apply(value8 + value3) - apply(value8 - value3)) / (2 * value3) * value10 * (ratio * items + ratio2 * items2);
      mesh.gives.set(index, [ratio * value9 * value10, ratio2 * value9 * value10, 0, proportionsLimit15 + (value5 < 0 ? proportionsLimit19 : 0), -value11 * items3 * items, -value11 * items3 * items2, value11 * (1 - items3 * items3), .7 * value10 * Math.max(0, -value9 / value2)]);
    }
  }
  function skinPart(value) {
    mesh.each(value, (x, y, z, w) => {
      const value2 = x * 4;
      const value3 = proportionsHelper6(.34 * footLength, .6 * footLength, w);
      const value4 = proportionsHelper6(-.006 * height, shinBlendFraction * height, z);
      mesh.si[value2] = facesValue1.footL;
      mesh.si[value2 + 1] = facesValue1.toeL;
      mesh.si[value2 + 2] = facesValue1.shinL;
      mesh.si[value2 + 3] = 0;
      mesh.sw[value2] = (1 - value3) * (1 - value4);
      mesh.sw[value2 + 1] = value3 * (1 - value4);
      mesh.sw[value2 + 2] = value4;
      mesh.sw[value2 + 3] = 0;
    });
  }
}
const clothingValue7 = Math.PI;
const clothingText6 = "#dfe6ea";
const clothingHelper55 = (first, second) => {
  const sine = Math.sin(second);
  const cosine = Math.cos(second);
  return sine * sine * (sine > 0 ? first.out : first.inn) + cosine * cosine * (cosine > 0 ? first.front : first.back) + (sine > 0 ? first.edge * 4 * sine * sine * cosine * cosine : 0);
};
const clothingHelper56 = (x, y, z) => y + x.range(-z, z);
const clothingTable2 = [[.95, -.55, .015], [1.05, .34, .035], [1.4, 1.2, .06], [2.05, 2.05, .05], [2.6, 2.9, .07], [3.3, 3.9, .085]];
const clothingHelper57 = (iterator, y, z) => {
  const value = iterator.next() < .6 ? 0 : 1;
  const value2 = 2 + Math.floor(iterator.range(0, 3.99));
  return clothingTable2.map(([item, item2, item3], index) => {
    const value3 = index === value ? 1.3 : index === value2 ? 1 : iterator.range(.4, .7);
    return {
      from: [clothingHelper56(iterator, item, .14), clothingHelper56(iterator, item3, .012)],
      to: [clothingHelper56(iterator, item2, .17), y],
      w: z * proportionsHelper5(.8, 1.2, value3),
      d: value3,
      bow: iterator.range(-.012, .012),
      kind: "open"
    };
  });
};
const clothingHelper58 = (iterator, y, z, w) => {
  const value = iterator.next() < .5 ? 1 : -1;
  const value2 = iterator.range(.008, .024) * value;
  return {
    from: [clothingHelper56(iterator, .45 + .25 * value, .2), y + value2],
    to: [clothingHelper56(iterator, 2.45 + .25 * value, .2), y - value2],
    w: z,
    d: w,
    bow: iterator.range(-.012, -.004),
    kind: "even"
  };
};
const clothingHelper59 = (first, second) => [{
  from: [clothingHelper56(first, .1, .2), second - .012],
  to: [clothingHelper56(first, 1.9, .2), second + .014],
  w: .02,
  d: 1,
  bow: -.008,
  kind: "even"
}, {
  from: [clothingHelper56(first, 1.1, .2), second + .052],
  to: [clothingHelper56(first, 2.9, .2), second + .022],
  w: .017,
  d: .85,
  bow: -.006,
  kind: "even"
}];
const clothingHelper60 = (x, y, z, length) => {
  const value = x.range(0, 6.28);
  return Array.from({
    length
  }, (first, second) => {
    const value2 = value + (second + x.range(-.25, .25)) * 6.28 / length;
    return {
      from: [value2 + x.range(-.12, .12), y - x.range(.05, .085)],
      to: [value2, y],
      w: z * x.range(.8, 1.2),
      d: x.range(.4, .7),
      kind: "open"
    };
  });
};
const clothingHelper61 = (first, second) => [{
  from: [-1.25, clothingHelper56(first, .06, .005)],
  to: [clothingHelper56(first, .35, .25), clothingHelper56(first, .028, .012)],
  w: second,
  d: first.range(.6, .95),
  bow: .008
}, {
  from: [-1.15, clothingHelper56(first, .078, .005)],
  to: [clothingHelper56(first, .15, .25), clothingHelper56(first, .09, .012)],
  w: second,
  d: first.range(.5, .85),
  bow: .006
}, {
  from: [4.3, clothingHelper56(first, .064, .005)],
  to: [clothingHelper56(first, 2.7, .25), clothingHelper56(first, .045, .012)],
  w: second * 1.2,
  d: first.range(.6, .95),
  bow: -.01
}];
const clothingHelper62 = (x, y, z) => [{
  from: [-1.05, clothingHelper56(x, .056, .004)],
  to: [clothingHelper56(x, 1.25, .15), clothingHelper56(x, -.006, .006)],
  w: y * 1.15,
  d: 1.35,
  bow: .012,
  kind: "even"
}, {
  from: [-.95, clothingHelper56(x, .086, .004)],
  to: [clothingHelper56(x, 1.2, .2), clothingHelper56(x, .036, .008)],
  w: y,
  d: 1.05,
  bow: .012
}, {
  from: [-.85, clothingHelper56(x, .12, .006)],
  to: [clothingHelper56(x, .95, .2), clothingHelper56(x, .085, .01)],
  w: y,
  d: .75,
  bow: .01
}, {
  from: [clothingHelper56(x, 1, .15), .004],
  to: [clothingHelper56(x, 2.7, .2), clothingHelper56(x, .082, .012)],
  w: y * 1.2,
  d: .95,
  bow: -.012
}, {
  from: [clothingHelper56(x, 1.15, .15), .045],
  to: [clothingHelper56(x, 2.6, .2), clothingHelper56(x, z ? .17 : .14, .012)],
  w: y * 1.2,
  d: .75,
  bow: -.012
}];
const clothingHelper63 = (x, y, z) => [{
  from: [1.95, clothingHelper56(x, y - .03, .004)],
  to: [4.3, clothingHelper56(x, y - .024, .006)],
  w: z * 1.1,
  d: 1.1,
  bow: .006,
  kind: "even"
}, {
  from: [1.8, clothingHelper56(x, y - .004, .004)],
  to: [4.4, clothingHelper56(x, y + .002, .006)],
  w: z * 1.2,
  d: 1.5,
  bow: .006,
  kind: "even"
}, {
  from: [1.95, clothingHelper56(x, y + .026, .004)],
  to: [4.25, clothingHelper56(x, y + .02, .006)],
  w: z * 1.1,
  d: 1.2,
  bow: .006,
  kind: "even"
}, {
  from: [.55, y - .004],
  to: [clothingHelper56(x, 2.2, .2), clothingHelper56(x, y - .075, .01)],
  w: z * 1.4,
  d: .75,
  bow: -.01
}, {
  from: [.55, y + .012],
  to: [clothingHelper56(x, 2.1, .2), clothingHelper56(x, y + .08, .01)],
  w: z * 1.4,
  d: .75,
  bow: .01
}, {
  from: [-.55, y - .004],
  to: [clothingHelper56(x, -1.8, .2), clothingHelper56(x, y - .07, .01)],
  w: z * 1.3,
  d: .65,
  bow: .01
}, {
  from: [-.55, y + .012],
  to: [clothingHelper56(x, -1.8, .2), clothingHelper56(x, y + .075, .01)],
  w: z * 1.3,
  d: .65,
  bow: -.01
}];
const clothingHelper64 = (x, y, z) => [{
  from: [2.1, clothingHelper56(x, y - .004, .004)],
  to: [4.1, clothingHelper56(x, y + .004, .006)],
  w: z,
  d: .9,
  bow: .004,
  kind: "even"
}, {
  from: [2.2, clothingHelper56(x, y + .022, .004)],
  to: [3.9, clothingHelper56(x, y + .016, .006)],
  w: z,
  d: .75,
  bow: .004,
  kind: "even"
}, {
  from: [2.5, clothingHelper56(x, y - .016, .006)],
  to: [clothingHelper56(x, .6, .2), clothingHelper56(x, y - .06, .012)],
  w: z * 1.5,
  d: x.range(.65, .95),
  bow: -.008
}, {
  from: [2.4, clothingHelper56(x, y + .028, .006)],
  to: [clothingHelper56(x, .35, .2), clothingHelper56(x, y + .055, .012)],
  w: z * 1.5,
  d: x.range(.65, 1),
  bow: .01
}, {
  from: [-2.4, clothingHelper56(x, y + .022, .006)],
  to: [clothingHelper56(x, -.5, .2), clothingHelper56(x, y + .05, .01)],
  w: z * 1.3,
  d: x.range(.5, .85),
  bow: -.008
}];
const clothingHelper65 = (value, value2, value3, length, value4) => Array.from({
  length
}, (first, second) => {
  const value5 = second * 2.3 + value.range(-.4, .4);
  const value6 = value.range(1.1, 1.6);
  const value7 = value.range(.004, .011) * (second % 2 ? 1 : -1);
  const value8 = value2 - value3 * second * (1 + .12 * second);
  return {
    from: [value5 - value6, value8 - value7],
    to: [value5 + value6, value8 + value7],
    w: value4 * (1 + .1 * second),
    d: 1.05 - .6 * second / length,
    bow: value.range(-.008, .002),
    kind: "even"
  };
});

export { ClothingBuilder, ClothingController1, TorsoSurface, buildAthleteShoes, buildAthleteSocks, buildBottomMesh, clothingHelper10, clothingHelper11, clothingHelper15, clothingHelper16, clothingHelper19, clothingHelper20, clothingHelper51, clothingHelper55, clothingHelper56, clothingHelper57, clothingHelper58, clothingHelper59, clothingHelper60, clothingHelper61, clothingHelper62, clothingHelper63, clothingHelper64, clothingHelper65, clothingHelper7, clothingHelper8, clothingHelper9, clothingLimit11, clothingText6, clothingValue4, clothingValue7, createOffsetSeamPath, paintGarmentPattern, paintGarmentSeam, paintGarmentTrim, paintJerseyLettering, strokeGarmentEdges }
