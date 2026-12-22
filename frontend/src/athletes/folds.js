// Quadratic fold sampling, displacement, grid normals and shading. See issues 075.

import { mixBodyValue, smoothBodyStep } from './fields.js'
import { reliefColor } from './seams.js'

const foldSegments = 6;
const foldRecordStride = 18;
const foldEase = t => t * t * (3 - 2 * t);
const foldSlope = t => 6 * t * (1 - t);
const foldUndershoot = .4;
const foldPeak = lean => .36 * Math.abs(lean);
const foldShoulder = peak => peak + (1 - peak) * .74;
const foldExtent = shoulder => shoulder + .55;
let GarmentFoldField = class {
  folds;
  S;
  F;
  n = 0;
  constructor(items, y, z) {
    this.folds = items.map(item27 => {
      const value5 = foldPeak(item27.lean);
      const ratio = mixBodyValue(1.2, 1.7, item27.crisp) * z / (foldShoulder(value5) - value5);
      const items2 = [Math.max(item27.w[0], ratio), Math.max(item27.w[1], ratio)];
      return {
        ...item27,
        w: items2,
        h: item27.h * Math.sqrt((item27.w[0] + item27.w[1]) / (items2[0] + items2[1]))
      };
    });
    const value4 = items.length * (y ? 2 : 1);
    this.S = new Float64Array(value4 * (foldSegments + 1) * 2);
    this.F = new Float64Array(value4 * foldRecordStride);
    for (const fold of this.folds) {
      for (const item26 of y ? [-y, 0, y] : [0]) {
        this.put(fold, item26, y);
      }
    }
  }
  put(x, y, z) {
    const value4 = sampleFoldCurve(x, foldSegments);
    const value5 = Math.max(x.w[0], x.w[1]) * foldExtent(foldShoulder(foldPeak(x.lean)));
    let result2 = 1e9;
    let result3 = -1e9;
    let result4 = 1e9;
    let result5 = -1e9;
    let result6 = 0;
    for (let index16 = 0; index16 <= foldSegments; index16++) {
      const value6 = value4[index16][0] + y;
      const value7 = value4[index16][1];
      result2 = Math.min(result2, value6 - value5);
      result3 = Math.max(result3, value6 + value5);
      result4 = Math.min(result4, value7 - value5);
      result5 = Math.max(result5, value7 + value5);
      if (index16) {
        result6 += Math.hypot(value4[index16][0] - value4[index16 - 1][0], value4[index16][1] - value4[index16 - 1][1]);
      }
    }
    if (z && (result3 < 0 || result2 > z) || (this.n + 1) * foldRecordStride > this.F.length) {
      return;
    }
    const value8 = this.n * foldRecordStride;
    const value9 = this.n * (foldSegments + 1) * 2;
    for (let index17 = 0; index17 <= foldSegments; index17++) {
      this.S[value9 + index17 * 2] = value4[index17][0] + y;
      this.S[value9 + index17 * 2 + 1] = value4[index17][1];
    }
    const value10 = foldPeak(x.lean);
    const value11 = foldShoulder(value10);
    this.F.set([result2, result3, result4, result5, x.w[0], x.w[1], x.h, x.lean < 0 ? -1 : 1, x.crisp, x.from, x.to, Math.min(.98, Math.max(.02, x.top)), value10, value11, foldExtent(value11), result6, x.line, 0], value8);
    this.n++;
  }
  at(x, y, z) {
    const {
      S: value4,
      F: value5,
      n: value6
    } = this;
    let result2 = 0;
    let result3 = 0;
    let result4 = 0;
    let result5 = 0;
    for (let index16 = 0, index17 = 0, index18 = 0; index16 < value6; index16++, index17 += foldRecordStride, index18 += (foldSegments + 1) * 2) {
      if (x < value5[index17] || x > value5[index17 + 1] || y < value5[index17 + 2] || y > value5[index17 + 3]) {
        continue;
      }
      let result6 = 1e9;
      let result7 = 0;
      let result8 = 0;
      let result9 = 1;
      let result10 = 0;
      let result11 = 0;
      let enabled2 = false;
      for (let index19 = 0; index19 < foldSegments; index19++) {
        const value7 = index18 + index19 * 2;
        const value8 = value4[value7];
        const value9 = value4[value7 + 1];
        const value10 = value4[value7 + 2] - value8;
        const value11 = value4[value7 + 3] - value9;
        const value12 = value10 * value10 + value11 * value11 || 1e-12;
        const ratio = ((x - value8) * value10 + (y - value9) * value11) / value12;
        const value13 = ratio < 0 ? 0 : ratio > 1 ? 1 : ratio;
        const value14 = x - value8 - value10 * value13;
        const value15 = y - value9 - value11 * value13;
        const value16 = value14 * value14 + value15 * value15;
        if (value16 < result6) {
          const ratio2 = 1 / Math.sqrt(value12);
          result6 = value16;
          result7 = value14;
          result8 = value15;
          result9 = value10 * ratio2;
          result10 = value11 * ratio2;
          result11 = (index19 + value13) / foldSegments;
          enabled2 = (index19 > 0 || ratio > 0) && (index19 < foldSegments - 1 || ratio < 1);
        }
      }
      const value17 = mixBodyValue(value5[index17 + 4], value5[index17 + 5], result11);
      const magnitude = Math.sqrt(result6);
      const value18 = value5[index17 + 12];
      const value19 = value5[index17 + 13];
      const value20 = value5[index17 + 14];
      const value21 = (result9 * result8 - result10 * result7 < 0 ? -1 : 1) * value5[index17 + 7];
      const ratio3 = value21 * magnitude / value17;
      if (ratio3 <= -1 || ratio3 >= value20) {
        continue;
      }
      const value22 = value5[index17 + 8];
      let result12;
      let result13;
      let result14;
      let result15;
      let result16 = 0;
      if (ratio3 < value18) {
        const ratio4 = (ratio3 + 1) / (1 + value18);
        const ratio5 = 1 / (1 + value18);
        result14 = foldEase(ratio4);
        result15 = foldSlope(ratio4) * ratio5;
        result12 = mixBodyValue(result14, Math.pow(ratio4, 1.4), value22);
        result13 = mixBodyValue(result15, 1.4 * Math.pow(ratio4, .4) * ratio5, value22);
      } else if (ratio3 < value19) {
        const ratio6 = 1 / (value19 - value18);
        const value23 = (ratio3 - value18) * ratio6;
        result12 = 1 - (1 + foldUndershoot) * mixBodyValue(Math.pow(value23, 1.7), value23, value22);
        result13 = -1.4 * mixBodyValue(1.7 * Math.pow(value23, .7), 1, value22) * ratio6;
        result14 = 1;
        result15 = 0;
        result16 = value23 * value23;
      } else {
        const ratio7 = 1 / (value20 - value19);
        const value24 = (ratio3 - value19) * ratio7;
        const value25 = foldEase(value24);
        result12 = -foldUndershoot * (1 - value25);
        result13 = foldUndershoot * foldSlope(value24) * ratio7;
        result14 = 1 - value25;
        result15 = -foldSlope(value24) * ratio7;
        result16 = result14;
      }
      const value26 = value5[index17 + 11];
      const matches = result11 < value26;
      const value27 = matches ? result11 / value26 : (1 - result11) / (1 - value26);
      const value28 = value5[index17 + (matches ? 9 : 10)];
      const value29 = value28 + (1 - value28) * foldEase(value27);
      const value30 = enabled2 ? (matches ? 1 : -1) * (1 - value28) * foldSlope(value27) / ((matches ? value26 : 1 - value26) * value5[index17 + 15]) : 0;
      const value31 = value5[index17 + 6];
      const value32 = magnitude > 1e-6 ? value21 / (magnitude * value17) : 0;
      const value33 = value32 ? result7 * value32 : -result10 * value5[index17 + 7] / value17;
      const value34 = value32 ? result8 * value32 : result9 * value5[index17 + 7] / value17;
      const value35 = .85 * value29 * result14;
      const value36 = 1 - value35;
      result3 = result3 * value36 - .85 * result2 * (value30 * result14 * result9 + value29 * result15 * value33) + value31 * (value30 * result12 * result9 + value29 * result13 * value33);
      result4 = result4 * value36 - .85 * result2 * (value30 * result14 * result10 + value29 * result15 * value34) + value31 * (value30 * result12 * result10 + value29 * result13 * value34);
      result2 = result2 * value36 + value31 * value29 * result12;
      result5 = Math.max(result5 * value36, value29 * result16 * value5[index17 + 16]);
    }
    z[0] = result2;
    z[1] = result3;
    z[2] = result4;
    z[3] = result5;
  }
};
function sampleFoldCurve(fold, segments) {
  const [start, control, end] = fold.p;
  return Array.from({
    length: segments + 1
  }, (first, second) => {
    const ratio = second / segments;
    const value = (1 - ratio) * (1 - ratio);
    const value2 = 2 * ratio * (1 - ratio);
    const value3 = ratio * ratio;
    return [start[0] * value + control[0] * value2 + end[0] * value3, start[1] * value + control[1] * value2 + end[1] * value3];
  });
}
const foldNormalGain = 1.55;
const foldShadowRGB = [.4, .5, .3];
function applyGarmentFolds(mesh, part, rows, columns, wrapWidth, folds, writeUV, strength, callback = () => 0) {
  const stride = columns + 1;
  const count = (rows + 1) * stride;
  const displacements = new Float32Array(count * 2);
  const gradients = new Float32Array(count * 3);
  const sample = new Float64Array(4);
  const uv = sampleGarmentUV(count, writeUV);
  const positions2 = mesh.pos.slice(part.v0 * 3, (part.v0 + count) * 3);
  for (let index = 0; index <= rows; index++) {
    for (let index2 = 0; index2 <= columns; index2++) {
      const value = index * stride + index2;
      const value2 = strength(value);
      if (value2 <= .002) {
        continue;
      }
      folds.at(uv[value * 2], uv[value * 2 + 1], sample);
      displacements[value] = sample[0] * value2;
      displacements[count + value] = sample[3] * value2;
      const value3 = (part.v0 + value) * 3;
      const value4 = sample[3] * value2;
      for (let index3 = 0; index3 < 3; index3++) {
        mesh.col[value3 + index3] *= 1 - foldShadowRGB[index3] * value4;
      }
      if (sample[1] || sample[2]) {
        writeFoldGradient(positions2, uv, rows, columns, wrapWidth, index, index2, sample[1] * value2, sample[2] * value2, gradients, value * 3);
      }
    }
  }
  for (let index4 = 0; index4 < count; index4++) {
    const value5 = (part.v0 + index4) * 3;
    const nrm = mesh.nrm;
    for (let index5 = 0; index5 < 3; index5++) {
      mesh.pos[value5 + index5] += nrm[value5 + index5] * displacements[index4];
      mesh.smo[value5 + index5] = nrm[value5 + index5];
    }
    mesh.pos[value5 + 1] -= callback(index4) * displacements[index4];
    const value6 = nrm[value5] - foldNormalGain * gradients[index4 * 3];
    const value7 = nrm[value5 + 1] - foldNormalGain * gradients[index4 * 3 + 1];
    const value8 = nrm[value5 + 2] - foldNormalGain * gradients[index4 * 3 + 2];
    const ratio = 1 / (Math.hypot(value6, value7, value8) || 1);
    nrm[value5] = value6 * ratio;
    nrm[value5 + 1] = value7 * ratio;
    nrm[value5 + 2] = value8 * ratio;
  }
  smoothGridNormals(mesh, part, rows, columns, !!wrapWidth);
  alignGridDiagonals(mesh, part, rows, columns);
  return displacements;
}
const sampleGarmentUV = (count, writeUV) => {
  const coordinates = new Float32Array(count * 2);
  const pair = new Float64Array(2);
  for (let index = 0; index < count; index++) {
    writeUV(index, pair);
    coordinates[index * 2] = pair[0];
    coordinates[index * 2 + 1] = pair[1];
  }
  return coordinates;
};
function writeFoldGradient(positions2, uv, rows, columns, wrapWidth, row, column, value, value2, value3, value4) {
  const value5 = columns + 1;
  const value6 = row * value5 + column;
  const value7 = column > 0 ? value6 - 1 : wrapWidth ? value6 + columns - 1 : value6;
  const value8 = column < columns ? value6 + 1 : wrapWidth ? value6 - columns + 1 : value6;
  const value9 = row > 0 ? value6 - value5 : value6;
  const value10 = row < rows ? value6 + value5 : value6;
  const value11 = wrapWidth && (column === 0 || column === columns) ? wrapWidth : 0;
  const value12 = positions2[value8 * 3] - positions2[value7 * 3];
  const value13 = positions2[value8 * 3 + 1] - positions2[value7 * 3 + 1];
  const value14 = positions2[value8 * 3 + 2] - positions2[value7 * 3 + 2];
  const value15 = positions2[value10 * 3] - positions2[value9 * 3];
  const value16 = positions2[value10 * 3 + 1] - positions2[value9 * 3 + 1];
  const value17 = positions2[value10 * 3 + 2] - positions2[value9 * 3 + 2];
  const value18 = value * (uv[value8 * 2] - uv[value7 * 2] + value11) + value2 * (uv[value8 * 2 + 1] - uv[value7 * 2 + 1]);
  const value19 = value * (uv[value10 * 2] - uv[value9 * 2]) + value2 * (uv[value10 * 2 + 1] - uv[value9 * 2 + 1]);
  const value20 = value12 * value12 + value13 * value13 + value14 * value14;
  const value21 = value15 * value15 + value16 * value16 + value17 * value17;
  const value22 = value12 * value15 + value13 * value16 + value14 * value17;
  const ratio = 1 / Math.max(value20 * value21 - value22 * value22, .05 * value20 * value21, 1e-16);
  const value23 = (value18 * value21 - value19 * value22) * ratio;
  const value24 = (value19 * value20 - value18 * value22) * ratio;
  value3[value4] = value12 * value23 + value15 * value24;
  value3[value4 + 1] = value13 * value23 + value16 * value24;
  value3[value4 + 2] = value14 * value23 + value17 * value24;
}
function* buildGarmentFlex(mesh, part, rows, columns, wrapWidth, displacements, writeUV, flex) {
  const stride = columns + 1;
  const count = (rows + 1) * stride;
  const uv = sampleGarmentUV(count, writeUV);
  const positions2 = mesh.pos.slice(part.v0 * 3, (part.v0 + count) * 3);
  const float64Array = new Float64Array(6);
  const float64Array2 = new Float64Array(4);
  const float64Array3 = new Float64Array(3);
  const float64Array4 = new Float64Array(8);
  const {
    smo,
    nrm
  } = mesh;
  for (let index = 0; index <= rows; index++) {
    for (let index2 = 0; index2 <= columns; index2++) {
      const value = index * stride + index2;
      const value2 = (part.v0 + value) * 3;
      if (value % 700 === 699) {
        yield;
      }
      float64Array.fill(0);
      flex.at(value, float64Array);
      const value3 = flex.body(positions2[value * 3], positions2[value * 3 + 1], positions2[value * 3 + 2], float64Array4);
      const value4 = value3 !== 0 && float64Array4[3] !== float64Array[0];
      const value5 = value4 ? smoothBodyStep(.004, .001, Math.abs(value3)) : 1;
      const value6 = value4 && value5 === 0 ? float64Array4[3] : float64Array[0];
      const value7 = value6 === float64Array4[3] ? value3 : 0;
      const value8 = float64Array[1] * value5;
      const value9 = (1 - float64Array[2]) * value5;
      if (!value6 || value8 < .002 && value9 < .002 && !float64Array[4] && !(value7 && float64Array4[4] > 1)) {
        continue;
      }
      float64Array2.fill(0);
      float64Array3.fill(0);
      if (value8 > .002) {
        flex.cloth.at(uv[value * 2], uv[value * 2 + 1], float64Array2);
        if (float64Array2[1] || float64Array2[2]) {
          writeFoldGradient(positions2, uv, rows, columns, wrapWidth, index, index2, float64Array2[1] * value8, float64Array2[2] * value8, float64Array3, 0);
        }
      }
      const value10 = float64Array2[0] * value8 - displacements[value] * value9;
      const value11 = nrm[value2] + (smo[value2] - nrm[value2]) * value9 - foldNormalGain * float64Array3[0];
      const value12 = nrm[value2 + 1] + (smo[value2 + 1] - nrm[value2 + 1]) * value9 - foldNormalGain * float64Array3[1];
      const value13 = nrm[value2 + 2] + (smo[value2 + 2] - nrm[value2 + 2]) * value9 - foldNormalGain * float64Array3[2];
      const ratio = 1 / (Math.hypot(value11, value12, value13) || 1);
      mesh.gives.set(part.v0 + value, [smo[value2] * value10 + float64Array[3] + float64Array4[0] * value7, smo[value2 + 1] * value10 + float64Array[4] + float64Array4[1] * value7, smo[value2 + 2] * value10 + float64Array[5] + float64Array4[2] * value7, value6, value11 * ratio - nrm[value2], value12 * ratio - nrm[value2 + 1], value13 * ratio - nrm[value2 + 2], .8 * float64Array2[3] * value8 - .6 * displacements[count + value] * value9]);
    }
  }
}
function alignGridDiagonals(mesh, part, rows, columns) {
  const stride = columns + 1;
  const normals = mesh.nrm;
  const dot = (first, second) => normals[first * 3] * normals[second * 3] + normals[first * 3 + 1] * normals[second * 3 + 1] + normals[first * 3 + 2] * normals[second * 3 + 2];
  const matches = mesh.idx[part.i0 + 1] === part.v0 + stride;
  for (let index = 0, index2 = part.i0; index < rows; index++) {
    for (let index3 = 0; index3 < columns; index3++, index2 += 6) {
      const value = part.v0 + index * stride + index3;
      const value2 = value + stride + 1;
      const value3 = matches ? value + stride : value + 1;
      const value4 = matches ? value + 1 : value + stride;
      mesh.idx.set(dot(value, value2) >= dot(value3, value4) ? [value, value3, value2, value, value2, value4] : [value, value3, value4, value3, value2, value4], index2);
    }
  }
}
function smoothGridNormals(mesh, part, rows, columns, closed) {
  const stride = columns + 1;
  const normals = mesh.smo;
  const start = part.v0 * 3;
  const scratch = new Float32Array((rows + 1) * stride * 3);
  for (let index = Math.round(columns / 14); index > 0; index--) {
    scratch.set(normals.subarray(start, start + scratch.length));
    for (let index2 = 0; index2 <= rows; index2++) {
      for (let index3 = 0; index3 <= columns; index3++) {
        const value = index2 * stride + index3;
        const value2 = index3 > 0 ? value - 1 : closed ? value + columns - 1 : value;
        const value3 = index3 < columns ? value + 1 : closed ? value - columns + 1 : value;
        const value4 = index2 > 0 ? value - stride : value;
        const value5 = index2 < rows ? value + stride : value;
        const apply = value11 => Math.min(1, Math.max(0, 5 * (scratch[value * 3] * scratch[value11 * 3] + scratch[value * 3 + 1] * scratch[value11 * 3 + 1] + scratch[value * 3 + 2] * scratch[value11 * 3 + 2]) - 3.6));
        const value6 = 2 * apply(value2);
        const value7 = 2 * apply(value3);
        const value8 = apply(value4);
        const value9 = apply(value5);
        let result = 0;
        for (let index4 = 0; index4 < 3; index4++) {
          const value10 = 2 * scratch[value * 3 + index4] + value6 * scratch[value2 * 3 + index4] + value7 * scratch[value3 * 3 + index4] + value8 * scratch[value4 * 3 + index4] + value9 * scratch[value5 * 3 + index4];
          normals[start + value * 3 + index4] = value10;
          result += value10 * value10;
        }
        result = 1 / (Math.sqrt(result) || 1);
        for (let index5 = 0; index5 < 3; index5++) {
          normals[start + value * 3 + index5] *= result;
        }
      }
    }
  }
}
function paintFoldShadows(colorCtx, reliefCtx, patch, folds, intensity2 = 1) {
  colorCtx.save();
  colorCtx.globalCompositeOperation = "multiply";
  const width = patch.w;
  for (const fold of folds) {
    if (fold.line <= .05) {
      continue;
    }
    const value = 16;
    const items = sampleFoldCurve(fold, value);
    const value2 = foldShoulder(foldPeak(fold.lean));
    const value3 = fold.lean < 0 ? -1 : 1;
    const apply = value5 => {
      const item = items[Math.max(0, value5 - 1)];
      const item2 = items[Math.min(value, value5 + 1)];
      const value6 = Math.hypot(item2[0] - item[0], item2[1] - item[1]) || 1;
      const value7 = -(item2[1] - item[1]) / value6 * value3;
      const value8 = (item2[0] - item[0]) / value6 * value3;
      const ratio2 = value5 / value;
      const value9 = mixBodyValue(fold.w[0], fold.w[1], ratio2);
      const value10 = ratio2 < fold.top ? ratio2 / fold.top : (1 - ratio2) / (1 - fold.top || 1);
      const value11 = ratio2 < fold.top ? fold.from : fold.to;
      const value12 = (fold.from > .99 ? 1 : foldEase(Math.min(1, ratio2 * 5))) * (fold.to > .99 ? 1 : foldEase(Math.min(1, (1 - ratio2) * 5)));
      return [items[value5][0] + value7 * value2 * value9, patch.h - (items[value5][1] + value8 * value2 * value9), value7, -value8, (value11 + (1 - value11) * foldEase(Math.min(1, value10))) * value12];
    };
    const items2 = items.map((item, index) => apply(index));
    const apply2 = (value5, value6, value7, value8, value9 = 1) => {
      const apply3 = (first, second) => {
        const [value14, value15, value16, value17, value18] = items2[first];
        const value19 = second * Math.max(0, (value18 - value8) / (1 - value8)) ** value9;
        return [value14 + value16 * value19, value15 + value17 * value19];
      };
      for (const item of [0, -width, width]) {
        if (!(item && items2.every(item2 => item2[0] + item < -.03 || item2[0] + item > width + .03))) {
          value5.beginPath();
          for (let index = 0; index <= value; index++) {
            const [value10, value11] = apply3(index, value6);
            value5.lineTo(value10 + item, value11);
          }
          for (let index2 = value; index2 >= 0; index2--) {
            const [value12, value13] = apply3(index2, value7);
            value5.lineTo(value12 + item, value13);
          }
          value5.fill();
        }
      }
    };
    const value4 = fold.line * intensity2;
    const ratio = (fold.w[0] + fold.w[1]) / 2;
    colorCtx.fillStyle = `rgba(74,50,110,${(.36 * Math.sqrt(value4) * Math.min(1, intensity2 + .1)).toFixed(3)})`;
    apply2(colorCtx, -.44 * ratio, .0012, .08, 1.7);
    colorCtx.fillStyle = `rgba(52,32,84,${(.62 * value4).toFixed(3)})`;
    apply2(colorCtx, -.0012, .0012, .22);
    reliefCtx.fillStyle = reliefColor(-.7 * value4);
    apply2(reliefCtx, -.0012, .0012, .2);
  }
  colorCtx.restore();
}
function paintBendShadows(reliefCtx, patch, folds) {
  reliefCtx.save();
  reliefCtx.globalCompositeOperation = "multiply";
  for (const fold of folds) {
    if (fold.line <= .05) {
      continue;
    }
    const value = 16;
    const value2 = sampleFoldCurve(fold, value);
    const value3 = foldShoulder(foldPeak(fold.lean));
    const value4 = fold.lean < 0 ? -1 : 1;
    const items = [];
    const items2 = [];
    for (let index = 0; index <= value; index++) {
      const value5 = value2[Math.max(0, index - 1)];
      const value6 = value2[Math.min(value, index + 1)];
      const value7 = Math.hypot(value6[0] - value5[0], value6[1] - value5[1]) || 1;
      const value8 = -(value6[1] - value5[1]) / value7 * value4;
      const value9 = (value6[0] - value5[0]) / value7 * value4;
      const ratio = index / value;
      const value10 = value3 * mixBodyValue(fold.w[0], fold.w[1], ratio);
      const value11 = .0015 * foldEase(Math.min(1, ratio * 4)) * foldEase(Math.min(1, (1 - ratio) * 3));
      items.push([value2[index][0] + value8 * (value10 - value11), patch.h - value2[index][1] - value9 * (value10 - value11)]);
      items2.push([value2[index][0] + value8 * (value10 + value11), patch.h - value2[index][1] - value9 * (value10 + value11)]);
    }
    reliefCtx.fillStyle = `rgb(255,${Math.round(255 - 92 * fold.line)},255)`;
    for (const item of [0, -patch.w, patch.w]) {
      reliefCtx.beginPath();
      for (const [item2, item3] of items) {
        reliefCtx.lineTo(item2 + item, item3);
      }
      for (const [item4, item5] of items2.reverse()) {
        reliefCtx.lineTo(item4 + item, item5);
      }
      items2.reverse();
      reliefCtx.fill();
    }
  }
  reliefCtx.restore();
}
function makeFoldLayout(at, style, random, scale, jitter2 = 0) {
  const folds = [];
  return {
    folds,
    draw: (x, y, z = {}) => {
      const items = [random.next(), random.next(), random.next(), random.next(), random.next()];
      const apply = (first, second) => jitter2 ? at(first[0] + jitter2 * mixBodyValue(.17, .05, second) * random.range(-1, 1), first[1] + (second < .9 ? jitter2 * mixBodyValue(.022, .006, second) : 0) * random.range(-1, 1)) : at(first[0], first[1]);
      const value = apply(x, z.from ?? 0);
      const value2 = apply(y, z.to ?? 0);
      if (items[0] > (z.maybe ?? 1)) {
        return;
      }
      const value3 = value2[0] - value[0];
      const value4 = value2[1] - value[1];
      const value5 = Math.hypot(value3, value4) || 1;
      const value6 = (z.bow ?? 0) * value5 * mixBodyValue(.7, 1.3, items[1]);
      const value7 = mixBodyValue(.84, 1.18, items[2]);
      const value8 = z.drop ?? [0, -1];
      const value9 = -value4 * value8[0] + value3 * value8[1] < 0 ? -1 : 1;
      const value10 = -value4 / value5 * value9;
      const value11 = value3 / value5 * value9;
      folds.push({
        p: [value, [(value[0] + value2[0]) / 2 + value10 * value6 + (items[3] - .5) * .06 * value5, (value[1] + value2[1]) / 2 + value11 * value6 + (items[4] - .5) * .06 * value5], value2],
        w: [(z.w?.[0] ?? 1) * style.wide * scale * value7, (z.w?.[1] ?? .6) * style.wide * scale * value7],
        h: (z.h ?? 1) * style.high * scale * mixBodyValue(.85, 1.15, items[3]),
        lean: value9 * (1 - (z.both ?? 0)),
        crisp: style.crisp,
        from: z.from ?? 0,
        to: z.to ?? 0,
        top: z.top ?? .4,
        line: z.line ?? .8
      });
    }
  };
}

export { GarmentFoldField, alignGridDiagonals, applyGarmentFolds, buildGarmentFlex, makeFoldLayout, paintBendShadows, paintFoldShadows, smoothGridNormals }
