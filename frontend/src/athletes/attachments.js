// Extruded outlines and skin weights for attached pieces. See issues 077.

import { addScaledPoint, crossPoints, normalizePoint } from './vectors.js'
import { ShapeUtils, Vector2 } from 'three'

function extrudeOutline(mesh, center, axisU, axisV, outline, value, value2, value3) {
  const count = outline.length;
  const normal = normalizePoint(crossPoints(axisU, axisV));
  const part = mesh.begin();
  const signedArea = outline.reduce((x, y, z) => {
    const value7 = outline[(z + 1) % count];
    return x + y[0] * value7[1] - value7[0] * y[1];
  }, 0);
  const items = signedArea > 0 ? outline : [...outline].reverse();
  const items2 = items.map((item4, index) => {
    const item5 = items[(index + count - 1) % count];
    const item6 = items[(index + 1) % count];
    const value7 = item6[0] - item5[0];
    const value8 = item6[1] - item5[1];
    const value9 = Math.hypot(value7, value8) || 1;
    return [value8 / value9, -value7 / value9];
  });
  const items3 = [];
  const apply = (value7, value8, value9, value10, value11) => {
    const [value12, value13] = items2[value7];
    const value14 = items[value7][0] - value12 * value8;
    const value15 = items[value7][1] - value13 * value8;
    const value16 = addScaledPoint(addScaledPoint(addScaledPoint(center, axisU, value14), axisV, value15), normal, value9);
    const value17 = normalizePoint(addScaledPoint(addScaledPoint([0, 0, 0], normal, value11), addScaledPoint([0, 0, 0], addScaledPoint(addScaledPoint([0, 0, 0], axisU, value12), axisV, value13)), value10));
    items3.push([value14, value15]);
    const value18 = mesh.vtx(value16[0], value16[1], value16[2], value17[0], value17[1], value17[2]);
    const value19 = normalizePoint(addScaledPoint(addScaledPoint(addScaledPoint([0, 0, 0], axisU, value12), axisV, value13), normal, value9 > 0 ? .7 : -.7));
    for (let index = 0; index < 3; index++) {
      mesh.smo[value18 * 3 + index] = value19[index];
    }
    return value18;
  };
  const apply2 = (x, y, z, w) => items.map((item4, index) => apply(index, x, y, z, w));
  const apply3 = (first, second) => {
    for (let index = 0; index < count; index++) {
      const value7 = (index + 1) % count;
      mesh.quad(first[index], first[value7], second[value7], second[index]);
    }
  };
  const value4 = ShapeUtils.triangulateShape(items.map(item4 => new Vector2(item4[0], item4[1])), []);
  const value5 = apply2(value2, value, 0, 1);
  const value6 = apply2(0, -value, 0, -1);
  for (const [item, item2, item3] of value4) {
    mesh.tri(value5[item], value5[item2], value5[item3]);
    mesh.tri(value6[item], value6[item3], value6[item2]);
  }
  apply3(apply2(0, value - value2, .7, .7), apply2(value2, value, .7, .7));
  apply3(apply2(0, -value, 1, 0), apply2(0, value - value2, 1, 0));
  mesh.end(part);
  if (value3) {
    mesh.map(part, value3, (item4, index, item5, item6, item7) => {
      const [value7, value8] = items3[item4 - part.v0];
      item7[0] = value3.w / 2 + value7;
      item7[1] = value3.h / 2 + value8;
    });
  }
  return part;
}
class SurfaceWeightSampler {
  constructor(value4, value5, value6, value7, value8 = 1e3) {
    this.g = value4;
    const {
      pos
    } = value4;
    const items = [];
    const items2 = [];
    const items3 = [];
    const value9 = Math.ceil((value6 - value5) / .03);
    const float32Array = new Float32Array(41 * value9);
    for (let index16 = 0; index16 < value4.nv; index16++) {
      const value10 = pos[index16 * 3 + 1];
      if (value10 <= value5 || value10 >= value6 || value7 && index16 >= value7.v0 && index16 < value7.v1) {
        continue;
      }
      const value11 = pos[index16 * 3];
      const value12 = pos[index16 * 3 + 2];
      const magnitude = Math.sqrt(value11 * value11 + value12 * value12);
      const value13 = Math.floor((Math.atan2(value11, value12) / Math.PI + 1) * 20) * value9 + Math.floor((value10 - value5) / .03);
      items.push(index16);
      items2.push(magnitude);
      items3.push(value13);
      if (magnitude > float32Array[value13]) {
        float32Array[value13] = magnitude;
      }
    }
    const values2 = items.filter((item26, index17) => items2[index17] > float32Array[items3[index17]] - .012);
    const maxValue = Math.max(1, Math.floor(values2.length / value8));
    this.at = values2.filter((item26, index17) => index17 % maxValue === 0).sort((left, right) => pos[left * 3 + 1] - pos[right * 3 + 1]);
    this.spot = new Float32Array(this.at.length * 3);
    this.at.forEach((item26, index17) => {
      for (let index18 = 0; index18 < 3; index18++) {
        this.spot[index17 * 3 + index18] = pos[item26 * 3 + index18];
      }
    });
    this.bones = this.at.reduce((first, second) => Math.max(first, value4.si[second * 4], value4.si[second * 4 + 1], value4.si[second * 4 + 2], value4.si[second * 4 + 3]), 0) + 1;
  }
  at;
  spot;
  bones;
  lay(first, second) {
    const {
      at,
      spot
    } = this;
    const {
      pos,
      si,
      sw
    } = this.g;
    const length = at.length;
    const value4 = second * second;
    const float32Array = new Float32Array(this.bones);
    const items = [];
    if (!length) {
      return;
    }
    const apply3 = (first2, second2) => {
      for (let index20 = at[first2] * 4, index21 = index20 + 4; index20 < index21; index20++) {
        if (sw[index20] > 0) {
          if (!float32Array[si[index20]]) {
            items.push(si[index20]);
          }
          float32Array[si[index20]] += second2 * sw[index20];
        }
      }
    };
    for (let index16 = first.v0; index16 < first.v1; index16++) {
      const value5 = pos[index16 * 3];
      const value6 = pos[index16 * 3 + 1];
      const value7 = pos[index16 * 3 + 2];
      let result2 = 0;
      let length2 = length;
      let result3 = -1;
      let ratio = 1 / 0;
      for (; result2 < length2;) {
        const value8 = result2 + length2 >> 1;
        if (spot[value8 * 3 + 1] < value6 - second * 2) {
          result2 = value8 + 1;
        } else {
          length2 = value8;
        }
      }
      for (let index17 = Math.min(result2, length - 1); index17 < length && (result3 < 0 || spot[index17 * 3 + 1] < value6 + second * 2); index17++) {
        const value9 = spot[index17 * 3] - value5;
        const value10 = spot[index17 * 3 + 1] - value6;
        const value11 = spot[index17 * 3 + 2] - value7;
        const value12 = value9 * value9 + value10 * value10 + value11 * value11;
        if (value12 < ratio) {
          ratio = value12;
          result3 = index17;
        }
        if (value12 < 4 * value4) {
          apply3(index17, Math.exp(-value12 / value4));
        }
      }
      if (!items.length) {
        apply3(result3, 1);
      }
      items.sort((left, right) => float32Array[right] - float32Array[left]);
      const value13 = items.length > 4 ? float32Array[items[4]] : 0;
      let result4 = 0;
      for (let index18 = 0; index18 < 4 && index18 < items.length; index18++) {
        result4 += float32Array[items[index18]] - value13;
      }
      for (let index19 = 0; index19 < 4; index19++) {
        const value14 = index19 < items.length && result4 > 1e-9;
        si[index16 * 4 + index19] = value14 ? items[index19] : items[0];
        sw[index16 * 4 + index19] = value14 ? (float32Array[items[index19]] - value13) / result4 : index19 ? 0 : 1;
      }
      for (const item26 of items) {
        float32Array[item26] = 0;
      }
      items.length = 0;
    }
  }
}

export { SurfaceWeightSampler, extrudeOutline }
