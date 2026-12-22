// Vertex attributes, mirrored geometry, normals and indexed draws. See issues 073.

import { athleteBoneIndex, helperBoneIndex } from './skeleton.js'
import { rightFlexFlag } from './flex.js'
import { packArmDepthAttribute } from './arm-depth.js'
import { BufferAttribute, BufferGeometry } from 'three'

const maxFlexOffset = .08;
const thinStrokeRadius = .0055;
const limbBoneIndices = new Set([athleteBoneIndex.armL, athleteBoneIndex.foreL, athleteBoneIndex.armR, athleteBoneIndex.foreR, athleteBoneIndex.thighL, athleteBoneIndex.shinL, athleteBoneIndex.thighR, athleteBoneIndex.shinR, helperBoneIndex.shoL, helperBoneIndex.elbL, helperBoneIndex.twiL, helperBoneIndex.shoR, helperBoneIndex.elbR, helperBoneIndex.twiR, helperBoneIndex.hipL, helperBoneIndex.kneL, helperBoneIndex.hipR, helperBoneIndex.kneR]);
const limbWeightFraction = weights => {
  let limbWeight = 0;
  let totalWeight = 0;
  for (let index = 0; index < 8; index += 2) {
    totalWeight += weights[index + 1];
    if (limbBoneIndices.has(weights[index])) {
      limbWeight += weights[index + 1];
    }
  }
  if (totalWeight) {
    return limbWeight / totalWeight;
  }
  return 0;
};
const growMeshBuffer = (buffer, capacity) => {
  const expanded = new Float32Array(capacity);
  expanded.set(buffer.subarray(0, Math.min(buffer.length, capacity)));
  return expanded;
};
// Reverse triangle winding and remap bones when reflecting across X, then compact surface and ink vertices in first-use order with four Uint16 bone indices, four Float32 weights normalized for nonzero sums, and either head aFace or body aLie data.
class AthleteMeshBuilder {
  nv = 0;
  ni = 0;
  pos;
  nrm;
  uv;
  col;
  srf;
  ink;
  smo;
  si;
  sw;
  met;
  aux;
  idx;
  noHull;
  hull = true;
  lie;
  unit = 1;
  pen = {
    u: 0,
    v: 0,
    r: 1,
    g: 1,
    b: 1,
    spec: .06,
    gloss: .3,
    skin: 0,
    ink: 1,
    bone: 0,
    mat: 0
  };
  mapped = [];
  work = null;
  below = new Set();
  gives = new Map();
  hung = Uint8Array.from({
    length: 128
  }, (first, second) => second);
  constructor(vertexCapacity = 16e3, indexCapacity = 72e3) {
    this.pos = new Float32Array(vertexCapacity * 3);
    this.nrm = new Float32Array(vertexCapacity * 3);
    this.uv = new Float32Array(vertexCapacity * 2);
    this.col = new Float32Array(vertexCapacity * 3);
    this.srf = new Float32Array(vertexCapacity * 3);
    this.ink = new Float32Array(vertexCapacity);
    this.smo = new Float32Array(vertexCapacity * 3);
    this.si = new Uint16Array(vertexCapacity * 4);
    this.sw = new Float32Array(vertexCapacity * 4);
    this.aux = new Float32Array(vertexCapacity * 4);
    this.met = new Float32Array(vertexCapacity * 3);
    this.lie = new Float32Array(vertexCapacity);
    this.idx = new Uint32Array(indexCapacity);
    this.noHull = new Uint8Array(indexCapacity / 3);
  }
  room(extraVertices, extraIndices) {
    if (this.nv + extraVertices > this.ink.length) {
      const maxValue = Math.max(this.nv + extraVertices, this.ink.length * 2);
      this.pos = growMeshBuffer(this.pos, maxValue * 3);
      this.nrm = growMeshBuffer(this.nrm, maxValue * 3);
      this.uv = growMeshBuffer(this.uv, maxValue * 2);
      this.col = growMeshBuffer(this.col, maxValue * 3);
      this.srf = growMeshBuffer(this.srf, maxValue * 3);
      this.ink = growMeshBuffer(this.ink, maxValue);
      this.smo = growMeshBuffer(this.smo, maxValue * 3);
      this.sw = growMeshBuffer(this.sw, maxValue * 4);
      this.aux = growMeshBuffer(this.aux, maxValue * 4);
      this.met = growMeshBuffer(this.met, maxValue * 3);
      this.lie = growMeshBuffer(this.lie, maxValue);
      const si = new Uint16Array(maxValue * 4);
      si.set(this.si);
      this.si = si;
    }
    if (this.ni + extraIndices > this.idx.length) {
      const maxValue2 = Math.max(this.ni + extraIndices, this.idx.length * 2);
      const idx = new Uint32Array(maxValue2);
      idx.set(this.idx);
      this.idx = idx;
      const noHull = new Uint8Array(Math.ceil(maxValue2 / 3));
      noHull.set(this.noHull);
      this.noHull = noHull;
    }
  }
  begin() {
    return {
      v0: this.nv,
      v1: this.nv,
      i0: this.ni,
      i1: this.ni
    };
  }
  end(part) {
    part.v1 = this.nv;
    part.i1 = this.ni;
    return part;
  }
  vtx(x, y, z, normalX = 0, normalY = 1, normalZ = 0) {
    this.room(1, 0);
    const vertex = this.nv++;
    const pen = this.pen;
    const offset3 = vertex * 3;
    const offset2 = vertex * 2;
    const offset4 = vertex * 4;
    this.pos[offset3] = x;
    this.pos[offset3 + 1] = y;
    this.pos[offset3 + 2] = z;
    this.nrm[offset3] = normalX;
    this.nrm[offset3 + 1] = normalY;
    this.nrm[offset3 + 2] = normalZ;
    this.smo[offset3] = this.smo[offset3 + 1] = this.smo[offset3 + 2] = 0;
    this.uv[offset2] = pen.u;
    this.uv[offset2 + 1] = pen.v;
    this.col[offset3] = pen.r;
    this.col[offset3 + 1] = pen.g;
    this.col[offset3 + 2] = pen.b;
    this.srf[offset3] = pen.spec;
    this.srf[offset3 + 1] = pen.gloss;
    this.srf[offset3 + 2] = pen.skin;
    this.ink[vertex] = pen.ink;
    this.lie[vertex] = 0;
    this.si[offset4] = pen.bone;
    this.si[offset4 + 1] = this.si[offset4 + 2] = this.si[offset4 + 3] = 0;
    this.sw[offset4] = 1;
    this.sw[offset4 + 1] = this.sw[offset4 + 2] = this.sw[offset4 + 3] = 0;
    this.aux[offset4] = this.aux[offset4 + 1] = this.aux[offset4 + 2] = this.aux[offset4 + 3] = 0;
    this.met[offset3] = (x + z) * this.unit;
    this.met[offset3 + 1] = y * this.unit;
    this.met[offset3 + 2] = pen.mat;
    return vertex;
  }
  dup(sourceVertex) {
    return this.between(sourceVertex, sourceVertex, 0);
  }
  between(startVertex, endVertex, fraction) {
    const vertex = this.vtx(0, 0, 0);
    this.lerpInto(vertex, startVertex, endVertex, fraction);
    return vertex;
  }
  lerpInto(targetVertex, startVertex, endVertex, fraction) {
    const interpolateAttribute = (first, second) => {
      for (let index17 = 0; index17 < second; index17++) {
        first[targetVertex * second + index17] = first[startVertex * second + index17] + (first[endVertex * second + index17] - first[startVertex * second + index17]) * fraction;
      }
    };
    interpolateAttribute(this.pos, 3);
    interpolateAttribute(this.nrm, 3);
    interpolateAttribute(this.uv, 2);
    interpolateAttribute(this.col, 3);
    interpolateAttribute(this.srf, 3);
    interpolateAttribute(this.ink, 1);
    interpolateAttribute(this.aux, 4);
    interpolateAttribute(this.smo, 3);
    interpolateAttribute(this.met, 3);
    interpolateAttribute(this.lie, 1);
    const nearestVertex = fraction < .5 ? startVertex : endVertex;
    this.met[targetVertex * 3 + 2] = this.met[nearestVertex * 3 + 2];
    for (let index16 = 0; index16 < 4; index16++) {
      this.si[targetVertex * 4 + index16] = this.si[nearestVertex * 4 + index16];
      this.sw[targetVertex * 4 + index16] = this.sw[nearestVertex * 4 + index16];
    }
    if (this.gives.size) {
      this.blend(targetVertex, startVertex, endVertex, fraction);
    }
  }
  blend(targetVertex, startVertex, endVertex, fraction) {
    const startFlex = this.gives.get(startVertex);
    const endFlex = this.gives.get(endVertex);
    const referenceFlex = fraction < .5 ? startFlex ?? endFlex : endFlex ?? startFlex;
    if (!referenceFlex) {
      return;
    }
    const blendedFlex = [0, 0, 0, referenceFlex[3], 0, 0, 0, 0];
    for (const [item26, item27] of [[startFlex, 1 - fraction], [endFlex, fraction]]) {
      if (item26 && item26[3] === referenceFlex[3]) {
        for (let index16 = 0; index16 < 8; index16++) {
          if (index16 !== 3) {
            blendedFlex[index16] += item27 * (item26[index16] ?? 0);
          }
        }
      }
    }
    this.gives.set(targetVertex, blendedFlex);
  }
  swap(vertex) {
    const flex = this.gives.get(vertex);
    if (flex) {
      this.gives.set(vertex, [-flex[0], flex[1], flex[2], flex[3] > rightFlexFlag ? flex[3] - rightFlexFlag : flex[3] + rightFlexFlag, -flex[4], flex[5], flex[6], flex[7]]);
    }
  }
  ride(targetPart, sourceStart, sourceEnd) {
    const positions2 = this.pos;
    const radius = .075;
    const radiusSquared = radius * radius;
    const flexByGroup = new Float64Array(128);
    const minBounds = [1e3, 1e3, 1e3];
    const maxBounds = [-1e3, -1e3, -1e3];
    const samples = [];
    const occupiedCells = new Set();
    for (let index16 = targetPart.v0 * 3; index16 < targetPart.v1 * 3; index16++) {
      minBounds[index16 % 3] = Math.min(minBounds[index16 % 3], positions2[index16] - radius);
      maxBounds[index16 % 3] = Math.max(maxBounds[index16 % 3], positions2[index16] + radius);
    }
    for (let index17 = sourceStart; index17 < sourceEnd; index17++) {
      const value4 = positions2[index17 * 3];
      const value5 = positions2[index17 * 3 + 1];
      const value6 = positions2[index17 * 3 + 2];
      if (value4 < minBounds[0] || value4 > maxBounds[0] || value5 < minBounds[1] || value5 > maxBounds[1] || value6 < minBounds[2] || value6 > maxBounds[2]) {
        continue;
      }
      const value7 = Math.floor((value4 - minBounds[0]) / .015) + 128 * (Math.floor((value5 - minBounds[1]) / .015) + 256 * Math.floor((value6 - minBounds[2]) / .015));
      if (occupiedCells.has(value7)) {
        continue;
      }
      occupiedCells.add(value7);
      const value8 = this.gives.get(index17);
      samples.push(value4, value5, value6, value8 ? value8[0] : 0, value8 ? value8[1] : 0, value8 ? value8[2] : 0, value8 ? value8[3] * 4 : -4, this.lie[index17]);
    }
    this.each(targetPart, (x, y, z, w) => {
      flexByGroup.fill(0);
      let result2 = 0;
      let result3 = 0;
      let result4 = 0;
      let result5 = 0;
      for (let index18 = 0; index18 < samples.length; index18 += 8) {
        const value9 = samples[index18] - y;
        const value10 = samples[index18 + 1] - z;
        const value11 = samples[index18 + 2] - w;
        const value12 = value9 * value9 + value10 * value10 + value11 * value11;
        if (value12 > radiusSquared) {
          continue;
        }
        const ratio = (1 - value12 / radiusSquared) ** 2 / (value12 + 2e-5);
        const sample = samples[index18 + 6];
        result2 += ratio;
        result5 += ratio * samples[index18 + 7];
        if (!(sample < 0)) {
          result3 += ratio;
          for (let index19 = 0; index19 < 3; index19++) {
            flexByGroup[sample + index19] += ratio * samples[index18 + 3 + index19];
          }
          flexByGroup[sample + 3] += ratio;
          if (flexByGroup[sample + 3] > flexByGroup[result4 + 3]) {
            result4 = sample;
          }
        }
      }
      if (result2) {
        this.lie[x] = result5 / result2;
      }
      if (this.gives.has(x)) {
        return;
      }
      const value13 = flexByGroup[result4 + 3];
      const value14 = value13 && result3 / (result2 * value13);
      if (value14) {
        this.gives.set(x, [flexByGroup[result4] * value14, flexByGroup[result4 + 1] * value14, flexByGroup[result4 + 2] * value14, result4 / 4, 0, 0, 0]);
      }
    });
  }
  tri(vertexA, vertexB, vertexC, hullMode = this.hull ? 0 : 1) {
    this.room(0, 3);
    this.noHull[this.ni / 3] = hullMode;
    this.idx[this.ni++] = vertexA;
    this.idx[this.ni++] = vertexB;
    this.idx[this.ni++] = vertexC;
  }
  quad(vertexA, vertexB, vertexC, vertexD) {
    const positions2 = this.pos;
    const distanceSquared = (first, second) => (positions2[first * 3] - positions2[second * 3]) ** 2 + (positions2[first * 3 + 1] - positions2[second * 3 + 1]) ** 2 + (positions2[first * 3 + 2] - positions2[second * 3 + 2]) ** 2;
    if (distanceSquared(vertexA, vertexC) <= distanceSquared(vertexB, vertexD)) {
      this.tri(vertexA, vertexB, vertexC);
      this.tri(vertexA, vertexC, vertexD);
    } else {
      this.tri(vertexA, vertexB, vertexD);
      this.tri(vertexB, vertexC, vertexD);
    }
  }
  grid(rowSegments, columnSegments, samplePosition, reverseWinding = false) {
    const part = this.begin();
    const point = new Float64Array(3);
    for (let index16 = 0; index16 <= rowSegments; index16++) {
      for (let index17 = 0; index17 <= columnSegments; index17++) {
        samplePosition(index16, index17, point);
        this.vtx(point[0], point[1], point[2]);
      }
    }
    const rowStride = columnSegments + 1;
    for (let index18 = 0; index18 < rowSegments; index18++) {
      for (let index19 = 0; index19 < columnSegments; index19++) {
        const value4 = part.v0 + index18 * rowStride + index19;
        if (reverseWinding) {
          this.quad(value4, value4 + rowStride, value4 + rowStride + 1, value4 + 1);
        } else {
          this.quad(value4, value4 + 1, value4 + rowStride + 1, value4 + rowStride);
        }
      }
    }
    this.lay(rowSegments + 1, rowStride, (first, second) => part.v0 + first * rowStride + second);
    return this.end(part);
  }
  lay(rowCount, columnCount, vertexAt) {
    const positions2 = this.pos;
    const cloth = this.met;
    const unitScale = this.unit;
    const middleRow = rowCount >> 1;
    const middleColumn = columnCount >> 1;
    const edgeLength = (first, second) => unitScale * Math.hypot(positions2[first * 3] - positions2[second * 3], positions2[first * 3 + 1] - positions2[second * 3 + 1], positions2[first * 3 + 2] - positions2[second * 3 + 2]);
    const columnDistances = new Float64Array(columnCount);
    const rowDistances = new Float64Array(rowCount);
    for (let index16 = 1; index16 < columnCount; index16++) {
      columnDistances[index16] = columnDistances[index16 - 1] + edgeLength(vertexAt(middleRow, index16 - 1), vertexAt(middleRow, index16));
    }
    for (let index17 = 1; index17 < rowCount; index17++) {
      rowDistances[index17] = rowDistances[index17 - 1] + edgeLength(vertexAt(index17 - 1, middleColumn), vertexAt(index17, middleColumn));
    }
    for (let index18 = 0; index18 < rowCount; index18++) {
      for (let index19 = 0; index19 < columnCount; index19++) {
        const value4 = vertexAt(index18, index19) * 3;
        cloth[value4] = columnDistances[index19];
        cloth[value4 + 1] = rowDistances[index18];
      }
    }
  }
  gridNormals(part, rowSegments, columnSegments, wrapColumns, flipNormals = false) {
    const rowStride = columnSegments + 1;
    const positions2 = this.pos;
    const normals = this.nrm;
    const sign = flipNormals ? -1 : 1;
    for (let index16 = 0; index16 <= rowSegments; index16++) {
      for (let index17 = 0; index17 <= columnSegments; index17++) {
        const value4 = (part.v0 + index16 * rowStride + index17) * 3;
        const value5 = index17 > 0 ? index17 - 1 : wrapColumns ? columnSegments - 1 : 0;
        const value6 = index17 < columnSegments ? index17 + 1 : wrapColumns ? 1 : columnSegments;
        const value7 = index16 > 0 ? index16 - 1 : 0;
        const value8 = index16 < rowSegments ? index16 + 1 : rowSegments;
        const value9 = (part.v0 + index16 * rowStride + value5) * 3;
        const value10 = (part.v0 + index16 * rowStride + value6) * 3;
        const value11 = (part.v0 + value7 * rowStride + index17) * 3;
        const value12 = (part.v0 + value8 * rowStride + index17) * 3;
        const value13 = positions2[value10] - positions2[value9];
        const value14 = positions2[value10 + 1] - positions2[value9 + 1];
        const value15 = positions2[value10 + 2] - positions2[value9 + 2];
        const value16 = positions2[value12] - positions2[value11];
        const value17 = positions2[value12 + 1] - positions2[value11 + 1];
        const value18 = positions2[value12 + 2] - positions2[value11 + 2];
        let result2 = value14 * value18 - value15 * value17;
        let result3 = value15 * value16 - value13 * value18;
        let result4 = value13 * value17 - value14 * value16;
        const ratio = sign / (Math.hypot(result2, result3, result4) || 1);
        result2 *= ratio;
        result3 *= ratio;
        result4 *= ratio;
        normals[value4] = result2;
        normals[value4 + 1] = result3;
        normals[value4 + 2] = result4;
      }
    }
  }
  fieldNormals(part, field, sampleOffset = .0012, includeVertex) {
    const positions2 = this.pos;
    const normals = this.nrm;
    for (let index16 = part.v0; index16 < part.v1; index16++) {
      if (includeVertex && !includeVertex(index16)) {
        continue;
      }
      const value4 = index16 * 3;
      const value5 = positions2[value4];
      const value6 = positions2[value4 + 1];
      const value7 = positions2[value4 + 2];
      const value8 = field(value5 + sampleOffset, value6 - sampleOffset, value7 - sampleOffset);
      const value9 = field(value5 - sampleOffset, value6 - sampleOffset, value7 + sampleOffset);
      const value10 = field(value5 - sampleOffset, value6 + sampleOffset, value7 - sampleOffset);
      const value11 = field(value5 + sampleOffset, value6 + sampleOffset, value7 + sampleOffset);
      const value12 = value8 - value9 - value10 + value11;
      const value13 = -value8 - value9 + value10 + value11;
      const value14 = -value8 + value9 - value10 + value11;
      const ratio = 1 / (Math.hypot(value12, value13, value14) || 1);
      normals[value4] = value12 * ratio;
      normals[value4 + 1] = value13 * ratio;
      normals[value4 + 2] = value14 * ratio;
    }
  }
  meshNormals(part) {
    const positions2 = this.pos;
    const normals = this.nrm;
    const indices = this.idx;
    normals.fill(0, part.v0 * 3, part.v1 * 3);
    for (let index16 = part.i0; index16 < part.i1; index16 += 3) {
      const value4 = indices[index16] * 3;
      const value5 = indices[index16 + 1] * 3;
      const value6 = indices[index16 + 2] * 3;
      const value7 = positions2[value5] - positions2[value4];
      const value8 = positions2[value5 + 1] - positions2[value4 + 1];
      const value9 = positions2[value5 + 2] - positions2[value4 + 2];
      const value10 = positions2[value6] - positions2[value4];
      const value11 = positions2[value6 + 1] - positions2[value4 + 1];
      const value12 = positions2[value6 + 2] - positions2[value4 + 2];
      const value13 = value8 * value12 - value9 * value11;
      const value14 = value9 * value10 - value7 * value12;
      const value15 = value7 * value11 - value8 * value10;
      for (const item26 of [value4, value5, value6]) {
        normals[item26] += value13;
        normals[item26 + 1] += value14;
        normals[item26 + 2] += value15;
      }
    }
    for (let index17 = part.v0 * 3; index17 < part.v1 * 3; index17 += 3) {
      const ratio = 1 / (Math.hypot(normals[index17], normals[index17 + 1], normals[index17 + 2]) || 1);
      normals[index17] *= ratio;
      normals[index17 + 1] *= ratio;
      normals[index17 + 2] *= ratio;
    }
  }
  each(part, visitVertex) {
    const positions2 = this.pos;
    for (let index16 = part.v0; index16 < part.v1; index16++) {
      visitVertex(index16, positions2[index16 * 3], positions2[index16 * 3 + 1], positions2[index16 * 3 + 2]);
    }
  }
  move(part, matrix) {
    const elements = matrix.elements;
    const positions2 = this.pos;
    const normals = this.nrm;
    const smoothNormals = this.smo;
    for (let index16 = part.v0 * 3; index16 < part.v1 * 3; index16 += 3) {
      const value4 = positions2[index16];
      const value5 = positions2[index16 + 1];
      const value6 = positions2[index16 + 2];
      positions2[index16] = elements[0] * value4 + elements[4] * value5 + elements[8] * value6 + elements[12];
      positions2[index16 + 1] = elements[1] * value4 + elements[5] * value5 + elements[9] * value6 + elements[13];
      positions2[index16 + 2] = elements[2] * value4 + elements[6] * value5 + elements[10] * value6 + elements[14];
      for (const item26 of [normals, smoothNormals]) {
        const value7 = item26[index16];
        const value8 = item26[index16 + 1];
        const value9 = item26[index16 + 2];
        const value10 = elements[0] * value7 + elements[4] * value8 + elements[8] * value9;
        const value11 = elements[1] * value7 + elements[5] * value8 + elements[9] * value9;
        const value12 = elements[2] * value7 + elements[6] * value8 + elements[10] * value9;
        const ratio = 1 / (Math.hypot(value10, value11, value12) || 1);
        item26[index16] = value10 * ratio;
        item26[index16 + 1] = value11 * ratio;
        item26[index16 + 2] = value12 * ratio;
      }
    }
  }
  map(part, atlasRect, sampleUV) {
    const uv = new Float64Array(2);
    const metricScale = atlasRect.dens < 100 ? this.unit : 1;
    this.each(part, (x, y, z, w) => {
      sampleUV(x, y, z, w, uv);
      this.uv[x * 2] = uv[0];
      this.uv[x * 2 + 1] = uv[1];
      this.met[x * 3] = uv[0] * metricScale;
      this.met[x * 3 + 1] = uv[1] * metricScale;
    });
    this.mapped = this.mapped.filter(item26 => item26.v0 < part.v0 || item26.v1 > part.v1);
    this.mapped.push({
      v0: part.v0,
      v1: part.v1,
      rect: atlasRect
    });
  }
  weigh(part, sampleWeights) {
    const influencePairs = new Float32Array(8);
    this.each(part, (x, y, z, w) => {
      sampleWeights(y, z, w, influencePairs);
      const value4 = x * 4;
      for (let index16 = 0; index16 < 4; index16++) {
        this.si[value4 + index16] = influencePairs[index16 * 2];
        this.sw[value4 + index16] = influencePairs[index16 * 2 + 1];
      }
    });
  }
  mirror(sourcePart, mirrorBone, atlasOverride) {
    const mirroredPart = this.begin();
    const vertexOffset = this.nv - sourcePart.v0;
    const overlappingMappings = this.mapped.filter(item26 => item26.v0 < sourcePart.v1 && item26.v1 > sourcePart.v0);
    for (let index16 = sourcePart.v0; index16 < sourcePart.v1; index16++) {
      const value4 = this.dup(index16);
      this.pos[value4 * 3] *= -1;
      this.nrm[value4 * 3] *= -1;
      this.smo[value4 * 3] *= -1;
      this.aux[value4 * 4] *= -1;
      for (let index17 = 0; index17 < 4; index17++) {
        this.si[value4 * 4 + index17] = mirrorBone(this.si[value4 * 4 + index17]);
      }
      this.swap(value4);
    }
    for (let index18 = sourcePart.i0; index18 < sourcePart.i1; index18 += 3) {
      this.tri(this.idx[index18] + vertexOffset, this.idx[index18 + 2] + vertexOffset, this.idx[index18 + 1] + vertexOffset, this.noHull[index18 / 3]);
    }
    this.end(mirroredPart);
    for (const overlappingMapping of overlappingMappings) {
      this.mapped.push({
        v0: Math.max(overlappingMapping.v0, sourcePart.v0) + vertexOffset,
        v1: Math.min(overlappingMapping.v1, sourcePart.v1) + vertexOffset,
        rect: atlasOverride ?? overlappingMapping.rect
      });
    }
    return mirroredPart;
  }
  clip(part, signedDistance, rowStride = 0) {
    const vertexCount = part.v1 - part.v0;
    const distances = new Float64Array(vertexCount);
    this.each(part, (x, y, z, w) => {
      distances[x - part.v0] = signedDistance(y, z, w, x);
    });
    const originalDistances = distances.slice();
    const snapThreshold = .18;
    const isSeamVertex = value11 => rowStride > 0 && ((value11 - part.v0) % rowStride === 0 || (value11 - part.v0) % rowStride === rowStride - 1);
    for (let index16 = part.i0; index16 < part.i1; index16++) {
      const value4 = index16 - (index16 - part.i0) % 3;
      const value5 = this.idx[index16];
      const value6 = this.idx[value4 + (index16 - value4 + 1) % 3];
      const distance = distances[value5 - part.v0];
      const distance2 = distances[value6 - part.v0];
      if (distance * distance2 >= 0) {
        continue;
      }
      const ratio = distance / (distance - distance2);
      if (ratio < snapThreshold) {
        if (!isSeamVertex(value5)) {
          this.lerpInto(value5, value5, value6, ratio);
          distances[value5 - part.v0] = 0;
        }
      } else {
        if (ratio > 1 - snapThreshold && !isSeamVertex(value6)) {
          this.lerpInto(value6, value5, value6, ratio);
          distances[value6 - part.v0] = 0;
        }
      }
    }
    const originalIndices = this.idx.slice(part.i0, part.i1);
    const hullModes = this.noHull.slice(part.i0 / 3, part.i1 / 3);
    this.ni = part.i0;
    const edgeIntersections = new Map();
    const boundaryVertices = new Set();
    for (let index17 = 0; index17 < vertexCount; index17++) {
      if (distances[index17] === 0) {
        boundaryVertices.add(part.v0 + index17);
      }
    }
    const boundaryEdges = [];
    const intersectionVertex = (first, second) => {
      const [value11, value12] = first < second ? [first, second] : [second, first];
      const value13 = value11 * 1048576 + value12;
      let result2 = edgeIntersections.get(value13);
      if (result2 === undefined) {
        result2 = this.vtx(0, 0, 0);
        const distance3 = distances[value11 - part.v0];
        const distance4 = distances[value12 - part.v0];
        this.lerpInto(result2, value11, value12, distance3 / (distance3 - distance4));
        edgeIntersections.set(value13, result2);
        boundaryVertices.add(result2);
      }
      return result2;
    };
    const polygon = [];
    for (let index18 = 0; index18 < originalIndices.length; index18 += 3) {
      const items = [originalIndices[index18], originalIndices[index18 + 1], originalIndices[index18 + 2]];
      const items2 = items.map(item28 => distances[item28 - part.v0]);
      if (!(items2[0] === 0 && items2[1] === 0 && items2[2] === 0 ? originalDistances[items[0] - part.v0] + originalDistances[items[1] - part.v0] + originalDistances[items[2] - part.v0] >= 0 : items2[0] >= 0 && items2[1] >= 0 && items2[2] >= 0)) {
        polygon.length = 0;
        for (let index19 = 0; index19 < 3; index19++) {
          const item26 = items[index19];
          const item27 = items[(index19 + 1) % 3];
          const value7 = items2[index19];
          const value8 = items2[(index19 + 1) % 3];
          if (value7 <= 0) {
            polygon.push(item26);
          }
          if (value7 * value8 < 0) {
            polygon.push(intersectionVertex(item26, item27));
          }
        }
        for (let index20 = 1; index20 + 1 < polygon.length; index20++) {
          this.tri(polygon[0], polygon[index20], polygon[index20 + 1], hullModes[index18 / 3]);
        }
        for (let index21 = 0; index21 < polygon.length; index21++) {
          const value9 = polygon[index21];
          const value10 = polygon[(index21 + 1) % polygon.length];
          if (boundaryVertices.has(value9) && boundaryVertices.has(value10)) {
            boundaryEdges.push(value9, value10);
          }
        }
      }
    }
    const directedEdges = new Set();
    for (let index22 = 0; index22 < boundaryEdges.length; index22 += 2) {
      directedEdges.add(boundaryEdges[index22] * 1048576 + boundaryEdges[index22 + 1]);
    }
    let writeOffset = 0;
    for (let index23 = 0; index23 < boundaryEdges.length; index23 += 2) {
      if (!directedEdges.has(boundaryEdges[index23 + 1] * 1048576 + boundaryEdges[index23])) {
        boundaryEdges[writeOffset++] = boundaryEdges[index23];
        boundaryEdges[writeOffset++] = boundaryEdges[index23 + 1];
      }
    }
    boundaryEdges.length = writeOffset;
    this.end(part);
    const lastMapping = this.mapped[this.mapped.length - 1];
    if (lastMapping && lastMapping.v0 === part.v0) {
      lastMapping.v1 = part.v1;
    }
    return boundaryEdges;
  }
  rowEdges(part, columnSegments, row, reverse) {
    const edges = [];
    const rowStart = part.v0 + row * (columnSegments + 1);
    for (let index16 = 0; index16 < columnSegments; index16++) {
      if (reverse) {
        edges.push(rowStart + index16 + 1, rowStart + index16);
      } else {
        edges.push(rowStart + index16, rowStart + index16 + 1);
      }
    }
    return edges;
  }
  rim(edges, thickness, inset = 0, innerTint = .8, inheritMapping = true) {
    const part = this.begin();
    const positions2 = this.pos;
    const normals = this.nrm;
    const directionsByOffset = new Map();
    for (let index16 = 0; index16 < edges.length; index16 += 2) {
      const value4 = edges[index16] * 3;
      const value5 = edges[index16 + 1] * 3;
      const value6 = positions2[value5] - positions2[value4];
      const value7 = positions2[value5 + 1] - positions2[value4 + 1];
      const value8 = positions2[value5 + 2] - positions2[value4 + 2];
      for (const item26 of [value4, value5]) {
        const value9 = directionsByOffset.get(item26) ?? [0, 0, 0];
        value9[0] += value7 * normals[item26 + 2] - value8 * normals[item26 + 1];
        value9[1] += value8 * normals[item26] - value6 * normals[item26 + 2];
        value9[2] += value6 * normals[item26 + 1] - value7 * normals[item26];
        directionsByOffset.set(item26, value9);
      }
    }
    const directionsByPosition = new Map();
    const positionKey = value27 => `${Math.round(this.pos[value27] * 2e4)},${Math.round(this.pos[value27 + 1] * 2e4)},${Math.round(this.pos[value27 + 2] * 2e4)}`;
    for (const [item27, item28] of directionsByOffset) {
      const value10 = positionKey(item27);
      const value11 = directionsByPosition.get(value10);
      if (value11) {
        value11[0] += item28[0];
        value11[1] += item28[1];
        value11[2] += item28[2];
      } else {
        directionsByPosition.set(value10, [item28[0], item28[1], item28[2]]);
      }
    }
    const rimVertices = new Map();
    const includeHull = this.hull;
    for (const item29 of directionsByOffset.keys()) {
      const value12 = directionsByPosition.get(positionKey(item29));
      const ratio = 1 / (Math.hypot(value12[0], value12[1], value12[2]) || 1);
      const value13 = value12[0] * ratio;
      const value14 = value12[1] * ratio;
      const value15 = value12[2] * ratio;
      const ratio2 = item29 / 3;
      const value16 = this.nrm[item29];
      const value17 = this.nrm[item29 + 1];
      const value18 = this.nrm[item29 + 2];
      const value19 = this.dup(ratio2);
      const value20 = this.dup(ratio2);
      const pos = this.pos;
      const nrm = this.nrm;
      const col = this.col;
      const apply3 = (x, y, z) => {
        const value27 = value13 * y + value16 * z;
        const value28 = value14 * y + value17 * z;
        const value29 = value15 * y + value18 * z;
        const ratio3 = 1 / (Math.hypot(value27, value28, value29) || 1);
        this.smo[x * 3] = value27 * ratio3;
        this.smo[x * 3 + 1] = value28 * ratio3;
        this.smo[x * 3 + 2] = value29 * ratio3;
      };
      apply3(ratio2, .7, .7);
      apply3(value19, .7, .7);
      apply3(value20, .7, -.7);
      for (const item30 of [value19, value20]) {
        nrm[item30 * 3] = value13;
        nrm[item30 * 3 + 1] = value14;
        nrm[item30 * 3 + 2] = value15;
      }
      pos[value20 * 3] -= value16 * thickness;
      pos[value20 * 3 + 1] -= value17 * thickness;
      pos[value20 * 3 + 2] -= value18 * thickness;
      for (let index17 = 0; index17 < 3; index17++) {
        col[value19 * 3 + index17] *= .94;
        col[value20 * 3 + index17] *= innerTint;
      }
      this.srf[value19 * 3 + 2] = this.srf[value20 * 3 + 2] = -1;
      let result2 = 0;
      let result3 = 0;
      if (inset > 0) {
        result2 = this.dup(value20);
        result3 = this.dup(value20);
        for (const item31 of [result2, result3]) {
          this.nrm[item31 * 3] = -value16;
          this.nrm[item31 * 3 + 1] = -value17;
          this.nrm[item31 * 3 + 2] = -value18;
          for (let index18 = 0; index18 < 3; index18++) {
            this.col[item31 * 3 + index18] *= item31 === result3 ? .35 : .6;
          }
        }
        const value21 = inset * .3;
        this.pos[result3 * 3] -= value13 * inset + value16 * value21;
        this.pos[result3 * 3 + 1] -= value14 * inset + value17 * value21;
        this.pos[result3 * 3 + 2] -= value15 * inset + value18 * value21;
      }
      const items = [];
      if (includeHull) {
        for (const item32 of [0, .8]) {
          const value22 = this.dup(ratio2);
          for (let index19 = 0; index19 < 3; index19++) {
            this.pos[value22 * 3 + index19] += this.nrm[item29 + index19] * .0012;
          }
          apply3(value22, .87, -.5);
          this.ink[value22] *= item32;
          items.push(value22);
        }
      }
      rimVertices.set(ratio2, [value19, value20, result2, result3, ...items]);
    }
    for (let index20 = 0; index20 < edges.length; index20 += 2) {
      const value23 = rimVertices.get(edges[index20]);
      const value24 = rimVertices.get(edges[index20 + 1]);
      const value25 = includeHull ? 3 : 1;
      this.tri(value23[0], value23[1], value24[1], value25);
      this.tri(value23[0], value24[1], value24[0], value25);
      if (inset > 0) {
        this.tri(value23[2], value23[3], value24[3], 1);
        this.tri(value23[2], value24[3], value24[2], 1);
      }
      if (includeHull) {
        this.tri(value23[4], value24[4], value24[5], 2);
        this.tri(value23[4], value24[5], value23[5], 2);
      }
    }
    this.end(part);
    if (inheritMapping && edges.length) {
      const value26 = this.mapped.find(item33 => edges[0] >= item33.v0 && edges[0] < item33.v1);
      if (value26) {
        this.mapped.push({
          v0: part.v0,
          v1: part.v1,
          rect: value26.rect
        });
      }
    }
    return part;
  }
  measure(ringStarts, sides) {
    const positions2 = this.pos;
    const cloth = this.met;
    const unitScale = this.unit;
    const center = new Float64Array(3);
    const previousCenter = new Float64Array(3);
    let pathLength = 0;
    for (let index16 = 0; index16 < ringStarts.length; index16++) {
      const matches = ringStarts[index16] < 0;
      const value4 = matches ? -ringStarts[index16] - 1 : ringStarts[index16];
      const value5 = matches ? 1 : sides;
      center.fill(0);
      for (let index17 = 0; index17 < value5 * 3; index17++) {
        center[index17 % 3] += positions2[value4 * 3 + index17] / value5;
      }
      if (index16) {
        pathLength += unitScale * Math.hypot(center[0] - previousCenter[0], center[1] - previousCenter[1], center[2] - previousCenter[2]);
      }
      previousCenter.set(center);
      const value6 = matches ? 0 : unitScale * Math.PI * 2 * Math.hypot(positions2[value4 * 3] - center[0], positions2[value4 * 3 + 1] - center[1], positions2[value4 * 3 + 2] - center[2]);
      for (let index18 = 0; index18 < value5; index18++) {
        cloth[(value4 + index18) * 3] = value6 * index18 / sides;
        cloth[(value4 + index18) * 3 + 1] = pathLength;
      }
    }
  }
  sweep(path, sampleRadii, sides, options2 = {}) {
    const part = this.begin();
    const pointCount = path.length;
    const tangents = new Array(pointCount);
    for (let index16 = 0; index16 < pointCount; index16++) {
      const value4 = path[index16 > 0 ? index16 - 1 : options2.closed ? pointCount - 1 : 0];
      const value5 = path[index16 < pointCount - 1 ? index16 + 1 : options2.closed ? 0 : pointCount - 1];
      const ratio = 1 / (Math.hypot(value5[0] - value4[0], value5[1] - value4[1], value5[2] - value4[2]) || 1);
      tangents[index16] = [(value5[0] - value4[0]) * ratio, (value5[1] - value4[1]) * ratio, (value5[2] - value4[2]) * ratio];
    }
    let up = options2.up ?? (Math.abs(tangents[0][1]) < .9 ? [0, 1, 0] : [0, 0, 1]);
    const ringStarts = [];
    const appendRing = (value14, value15, value16, value17, value18, value19) => {
      if (value17 < 1e-6) {
        ringStarts.push(-this.vtx(value14[0], value14[1], value14[2], value15[0] * value19, value15[1] * value19, value15[2] * value19) - 1);
        return;
      }
      const items = [value16[1] * value15[2] - value16[2] * value15[1], value16[2] * value15[0] - value16[0] * value15[2], value16[0] * value15[1] - value16[1] * value15[0]];
      ringStarts.push(this.nv);
      for (let index21 = 0; index21 < sides; index21++) {
        const value20 = index21 / sides * Math.PI * 2 + (options2.twist ?? 0);
        let cosine = Math.cos(value20);
        let sine = Math.sin(value20);
        if (options2.sq) {
          const ratio3 = 1 / Math.pow(Math.abs(cosine) ** (2 + options2.sq * 6) + Math.abs(sine) ** (2 + options2.sq * 6), 1 / (2 + options2.sq * 6));
          cosine *= ratio3;
          sine *= ratio3;
        }
        const ratio4 = cosine / value17;
        const ratio5 = sine / value18;
        const ratio6 = 1 / Math.hypot(ratio4, ratio5);
        const value21 = ratio4 * ratio6;
        const value22 = ratio5 * ratio6;
        let result5 = items[0] * value21 + value16[0] * value22 + value15[0] * value19;
        let result6 = items[1] * value21 + value16[1] * value22 + value15[1] * value19;
        let result7 = items[2] * value21 + value16[2] * value22 + value15[2] * value19;
        const ratio7 = 1 / Math.hypot(result5, result6, result7);
        result5 *= ratio7;
        result6 *= ratio7;
        result7 *= ratio7;
        this.vtx(value14[0] + items[0] * cosine * value17 + value16[0] * sine * value18, value14[1] + items[1] * cosine * value17 + value16[1] * sine * value18, value14[2] + items[2] * cosine * value17 + value16[2] * sine * value18, result5, result6, result7);
      }
    };
    for (let index17 = 0; index17 < pointCount; index17++) {
      const tangent = tangents[index17];
      if (options2.ups) {
        up = options2.ups[index17];
      }
      const value6 = up[0] * tangent[0] + up[1] * tangent[1] + up[2] * tangent[2];
      let result2 = up[0] - tangent[0] * value6;
      let result3 = up[1] - tangent[1] * value6;
      let result4 = up[2] - tangent[2] * value6;
      const ratio2 = 1 / (Math.hypot(result2, result3, result4) || 1);
      result2 *= ratio2;
      result3 *= ratio2;
      result4 *= ratio2;
      up = [result2, result3, result4];
      const value7 = pointCount > 1 ? index17 / (pointCount - 1) : 0;
      const [value8, value9] = sampleRadii(value7, index17);
      const maxValue = Math.max(0, index17 - 1);
      const minValue = Math.min(pointCount - 1, index17 + 1);
      const value10 = Math.hypot(path[minValue][0] - path[maxValue][0], path[minValue][1] - path[maxValue][1], path[minValue][2] - path[maxValue][2]) || 1;
      const value11 = options2.closed ? 0 : -(sampleRadii(minValue / (pointCount - 1), minValue)[0] - sampleRadii(maxValue / (pointCount - 1), maxValue)[0]) / value10;
      if (options2.round === true && !options2.closed && index17 === 0 && value8 > 1e-6) {
        appendRing([path[0][0] - tangent[0] * value8, path[0][1] - tangent[1] * value8, path[0][2] - tangent[2] * value8], tangent, up, 0, 0, -1);
        appendRing([path[0][0] - tangent[0] * value8 * .6, path[0][1] - tangent[1] * value8 * .6, path[0][2] - tangent[2] * value8 * .6], tangent, up, value8 * .75, value9 * .75, -.8);
      }
      appendRing(path[index17], tangent, up, value8, value9, value8 < 1e-6 ? index17 === 0 ? -1 : 1 : value11);
      if (options2.round && !options2.closed && index17 === pointCount - 1 && value8 > 1e-6) {
        const value12 = path[index17];
        appendRing([value12[0] + tangent[0] * value8 * .6, value12[1] + tangent[1] * value8 * .6, value12[2] + tangent[2] * value8 * .6], tangent, up, value8 * .75, value9 * .75, .8);
        appendRing([value12[0] + tangent[0] * value8, value12[1] + tangent[1] * value8, value12[2] + tangent[2] * value8], tangent, up, 0, 0, 1);
      }
    }
    this.measure(ringStarts, sides);
    if (options2.closed) {
      ringStarts.push(ringStarts[0]);
    }
    for (let index18 = 0; index18 + 1 < ringStarts.length; index18++) {
      const ringStart = ringStarts[index18];
      const ringStart2 = ringStarts[index18 + 1];
      for (let index19 = 0; index19 < sides; index19++) {
        const value13 = (index19 + 1) % sides;
        if (!(ringStart < 0 && ringStart2 < 0)) {
          if (ringStart < 0) {
            this.tri(-ringStart - 1, ringStart2 + value13, ringStart2 + index19);
          } else {
            if (ringStart2 < 0) {
              this.tri(ringStart + index19, ringStart + value13, -ringStart2 - 1);
            } else {
              this.quad(ringStart + index19, ringStart + value13, ringStart2 + value13, ringStart2 + index19);
            }
          }
        }
      }
    }
    if (Math.min(...sampleRadii(.5, pointCount >> 1)) * this.unit < thinStrokeRadius) {
      for (let index20 = part.v0; index20 < this.nv; index20++) {
        if (this.srf[index20 * 3 + 2] === 0) {
          this.srf[index20 * 3 + 2] = -.25;
        }
        this.ink[index20] = Math.min(this.ink[index20], .6);
      }
    }
    return this.end(part);
  }
  disc(center, normal, radiusU, radiusV, segments, up = [0, 1, 0]) {
    const part = this.begin();
    let axisUX = up[1] * normal[2] - up[2] * normal[1];
    let axisUY = up[2] * normal[0] - up[0] * normal[2];
    let axisUZ = up[0] * normal[1] - up[1] * normal[0];
    const inverseLength = 1 / (Math.hypot(axisUX, axisUY, axisUZ) || 1);
    axisUX *= inverseLength;
    axisUY *= inverseLength;
    axisUZ *= inverseLength;
    const axisVX = normal[1] * axisUZ - normal[2] * axisUY;
    const axisVY = normal[2] * axisUX - normal[0] * axisUZ;
    const axisVZ = normal[0] * axisUY - normal[1] * axisUX;
    const centerVertex = this.vtx(center[0], center[1], center[2], normal[0], normal[1], normal[2]);
    for (let index16 = 0; index16 < segments; index16++) {
      const value4 = index16 / segments * Math.PI * 2;
      const value5 = Math.cos(value4) * radiusU;
      const value6 = Math.sin(value4) * radiusV;
      this.vtx(center[0] + axisUX * value5 + axisVX * value6, center[1] + axisUY * value5 + axisVY * value6, center[2] + axisUZ * value5 + axisVZ * value6, normal[0], normal[1], normal[2]);
    }
    for (let index17 = 0; index17 < segments; index17++) {
      this.tri(centerVertex, centerVertex + 1 + index17, centerVertex + 1 + (index17 + 1) % segments);
    }
    return this.end(part);
  }
  block(center, halfSize, topScale = 1, matrix) {
    const part = this.begin();
    const faceBases = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]];
    for (const [faceBase, faceBase2, faceBase3] of faceBases) {
      const items = [];
      for (const [item26, item27] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const value4 = faceBase[0] + faceBase2[0] * item26 + faceBase3[0] * item27;
        const value5 = faceBase[1] + faceBase2[1] * item26 + faceBase3[1] * item27;
        const value6 = faceBase[2] + faceBase2[2] * item26 + faceBase3[2] * item27;
        const value7 = value5 > 0 ? topScale : 1;
        const value8 = this.vtx(center[0] + value4 * halfSize[0] * value7, center[1] + value5 * halfSize[1], center[2] + value6 * halfSize[2] * value7, faceBase[0], faceBase[1], faceBase[2]);
        const ratio = 1 / Math.sqrt(3);
        this.smo[value8 * 3] = value4 * ratio;
        this.smo[value8 * 3 + 1] = value5 * ratio;
        this.smo[value8 * 3 + 2] = value6 * ratio;
        items.push(value8);
      }
      this.tri(items[0], items[1], items[2]);
      this.tri(items[0], items[2], items[3]);
    }
    this.end(part);
    if (matrix) {
      this.move(part, matrix);
    }
    return part;
  }
  occlude(part, field, sampleRange, strength, tint = [.55, .42, .5]) {
    const positions2 = this.pos;
    const normals = this.nrm;
    const colors = this.col;
    for (let index16 = part.v0; index16 < part.v1; index16++) {
      const value4 = index16 * 3;
      let result2 = 0;
      let result3 = 1;
      let result4 = 0;
      for (let index17 = 1; index17 <= 3; index17++) {
        const value5 = sampleRange * (index17 / 3) ** 1.4;
        const value6 = field(positions2[value4] + normals[value4] * value5, positions2[value4 + 1] + normals[value4 + 1] * value5, positions2[value4 + 2] + normals[value4 + 2] * value5);
        result2 += Math.min(1, Math.max(0, (value5 - value6) / value5)) * result3;
        result4 += result3;
        result3 *= .8;
      }
      const minValue = Math.min(1, result2 / result4 * strength);
      colors[value4] *= 1 + (tint[0] - 1) * minValue;
      colors[value4 + 1] *= 1 + (tint[1] - 1) * minValue;
      colors[value4 + 2] *= 1 + (tint[2] - 1) * minValue;
    }
  }
  tint(part, sampleTint) {
    this.each(part, (x, y, z, w) => {
      const value4 = sampleTint(y, z, w, x);
      const value5 = x * 3;
      if (typeof value4 == "number") {
        this.col[value5] *= value4;
        this.col[value5 + 1] *= value4;
        this.col[value5 + 2] *= value4;
      } else {
        this.col[value5] *= value4[0];
        this.col[value5 + 1] *= value4[1];
        this.col[value5 + 2] *= value4[2];
      }
    });
  }
  cull(part, isHidden) {
    if (part.i1 !== this.ni) {
      throw new Error("cull: part is not the last one");
    }
    let writeOffset = part.i0;
    for (let index16 = part.i0; index16 < part.i1; index16 += 3) {
      const value4 = this.idx[index16];
      const value5 = this.idx[index16 + 1];
      const value6 = this.idx[index16 + 2];
      if (!(isHidden(value4) && isHidden(value5) && isHidden(value6))) {
        this.noHull[writeOffset / 3] = this.noHull[index16 / 3];
        this.idx[writeOffset++] = value4;
        this.idx[writeOffset++] = value5;
        this.idx[writeOffset++] = value6;
      }
    }
    this.ni = part.i1 = writeOffset;
  }
  drop(part, isBelow) {
    for (let index16 = part.i0; index16 < part.i1; index16 += 3) {
      const values2 = [this.idx[index16], this.idx[index16 + 1], this.idx[index16 + 2]].filter(isBelow);
      if (values2.length === 3) {
        this.idx[index16 + 1] = this.idx[index16 + 2] = this.idx[index16];
      } else {
        for (const item26 of values2) {
          this.below.add(item26);
        }
      }
    }
  }
  pack() {
    let writeOffset = 0;
    for (let index16 = 0; index16 < this.ni; index16 += 3) {
      const value4 = this.idx[index16];
      const value5 = this.idx[index16 + 1];
      const value6 = this.idx[index16 + 2];
      if (!(value4 === value5 && value5 === value6)) {
        this.noHull[writeOffset / 3] = this.noHull[index16 / 3];
        this.idx[writeOffset++] = value4;
        this.idx[writeOffset++] = value5;
        this.idx[writeOffset++] = value6;
      }
    }
    this.ni = writeOffset;
  }
  *flexed(remap, vertexCount) {
    const packedFlex = new Int8Array(vertexCount * 4);
    const packedTilt = new Int8Array(vertexCount * 4);
    const sampleFlex = this.work;
    const flexSample = new Float64Array(6);
    const neighborSample = new Float64Array(6);
    const sampleOffset = .004;
    if (!sampleFlex) {
      return [packedFlex, packedTilt];
    }
    const toSignedByte = value17 => Math.round(Math.max(-1, Math.min(1, value17)) * 127);
    for (let index16 = 0; index16 < this.nv; index16++) {
      if (index16 % 6e3 === 5999) {
        yield;
      }
      const value4 = remap[index16] * 4;
      const value5 = index16 * 3;
      if (value4 < 0) {
        continue;
      }
      const value6 = this.gives.get(index16);
      if (value6) {
        for (let index17 = 0; index17 < 3; index17++) {
          packedFlex[value4 + index17] = toSignedByte(value6[index17] / maxFlexOffset);
          packedTilt[value4 + index17] = toSignedByte(value6[4 + index17]);
        }
        packedFlex[value4 + 3] = value6[3];
        packedTilt[value4 + 3] = toSignedByte(value6[7] ?? 0);
        continue;
      }
      const value7 = this.pos[value5];
      const value8 = this.pos[value5 + 1];
      const value9 = this.pos[value5 + 2];
      const value10 = sampleFlex(value7, value8, value9, flexSample);
      const value11 = this.below.has(index16) ? .5 * Math.abs(value10) : 0;
      if (Math.abs(value10) < 1e-5 && !flexSample[5]) {
        continue;
      }
      let result2 = 0;
      let result3 = 0;
      for (let index18 = 0; index18 < 4; index18++) {
        const value12 = this.sw[index16 * 4 + index18];
        result3 += value12;
        if (limbBoneIndices.has(this.si[index16 * 4 + index18])) {
          result2 += value12;
        }
      }
      result2 = flexSample[4] ? 1 - result2 / result3 : result2 / result3;
      if (result2 < .05) {
        continue;
      }
      const items = [sampleFlex(value7 + sampleOffset, value8, value9, neighborSample) - value10, sampleFlex(value7, value8 + sampleOffset, value9, neighborSample) - value10, sampleFlex(value7, value8, value9 + sampleOffset, neighborSample) - value10];
      const value13 = this.nrm[value5];
      const value14 = this.nrm[value5 + 1];
      const value15 = this.nrm[value5 + 2];
      const value16 = items[0] * value13 + items[1] * value14 + items[2] * value15;
      const ratio = -1.35 * result2 * (flexSample[0] * value13 + flexSample[1] * value14 + flexSample[2] * value15) / sampleOffset;
      for (let index19 = 0; index19 < 3; index19++) {
        packedFlex[value4 + index19] = toSignedByte(flexSample[index19] * (value10 - value11) * result2 / maxFlexOffset);
        packedTilt[value4 + index19] = toSignedByte((items[index19] - value16 * this.nrm[value5 + index19]) * ratio);
      }
      packedFlex[value4 + 3] = flexSample[3];
      packedTilt[value4 + 3] = toSignedByte(flexSample[5] * result2);
    }
    return [packedFlex, packedTilt];
  }
  *finish(isHead) {
    this.pack();
    const remap = new Int32Array(this.nv).fill(-1);
    const hullModes = this.noHull;
    const extraHullMode = isHead ? 3 : 2;
    const collectIndices = callback => {
      const items = [];
      for (let index20 = 0; index20 < this.ni; index20 += 3) {
        if (callback(hullModes[index20 / 3])) {
          items.push(this.idx[index20], this.idx[index20 + 1], this.idx[index20 + 2]);
        }
      }
      return items;
    };
    const surfaceIndices = collectIndices(value8 => value8 !== 2);
    const hullIndices = collectIndices(value8 => value8 === 0 || value8 === extraHullMode);
    let vertexCount = 0;
    for (const item26 of [surfaceIndices, hullIndices]) {
      for (const item27 of item26) {
        if (remap[item27] < 0) {
          remap[item27] = vertexCount++;
        }
      }
    }
    const positions2 = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    const colors = new Float32Array(vertexCount * 3);
    const surfaceProperties = new Float32Array(vertexCount * 3);
    const ink = new Float32Array(vertexCount);
    const smoothNormals = new Float32Array(vertexCount * 3);
    const skinIndices = new Uint16Array(vertexCount * 4);
    const skinWeights = new Float32Array(vertexCount * 4);
    const faceData = isHead ? new Float32Array(vertexCount * 4) : null;
    const clothData = new Float32Array(vertexCount * 3);
    const packedDepth = isHead ? null : new Int8Array(vertexCount * 4);
    yield;
    for (let index16 = 0; index16 < this.nv; index16++) {
      const value4 = remap[index16];
      if (value4 < 0) {
        continue;
      }
      const value5 = index16 * 3;
      const value6 = value4 * 3;
      const value7 = this.smo[value5] === 0 && this.smo[value5 + 1] === 0 && this.smo[value5 + 2] === 0;
      if (!(this.nrm[value5] ** 2 + this.nrm[value5 + 1] ** 2 + this.nrm[value5 + 2] ** 2 > .01)) {
        this.nrm[value5] = 0;
        this.nrm[value5 + 1] = 1;
        this.nrm[value5 + 2] = 0;
      }
      for (let index17 = 0; index17 < 3; index17++) {
        positions2[value6 + index17] = this.pos[value5 + index17];
        normals[value6 + index17] = this.nrm[value5 + index17];
        colors[value6 + index17] = this.col[value5 + index17];
        surfaceProperties[value6 + index17] = this.srf[value5 + index17];
        clothData[value6 + index17] = this.met[value5 + index17];
        smoothNormals[value6 + index17] = value7 ? this.nrm[value5 + index17] : this.smo[value5 + index17];
      }
      uvs[value4 * 2] = this.uv[index16 * 2];
      uvs[value4 * 2 + 1] = this.uv[index16 * 2 + 1];
      ink[value4] = this.ink[index16];
      let result2 = 0;
      for (let index18 = 0; index18 < 4; index18++) {
        result2 += this.sw[index16 * 4 + index18];
      }
      result2 = 1 / (result2 || 1);
      for (let index19 = 0; index19 < 4; index19++) {
        skinIndices[value4 * 4 + index19] = this.si[index16 * 4 + index19];
        skinWeights[value4 * 4 + index19] = this.sw[index16 * 4 + index19] * result2;
        if (faceData) {
          faceData[value4 * 4 + index19] = this.aux[index16 * 4 + index19];
        }
      }
      if (packedDepth) {
        packArmDepthAttribute(this.lie[index16], skinIndices, skinWeights, value4, packedDepth, this.hung);
      }
    }
    yield;
    const [packedFlex, packedTilt] = yield* this.flexed(remap, vertexCount);
    yield;
    const createIndexAttribute = values2 => {
      const value8 = vertexCount < 65536 ? new Uint16Array(values2.length) : new Uint32Array(values2.length);
      for (let index20 = 0; index20 < values2.length; index20++) {
        value8[index20] = remap[values2[index20]];
      }
      return new BufferAttribute(value8, 1);
    };
    const surfaceGeometry = new BufferGeometry();
    const hullGeometry = new BufferGeometry();
    const attachAttribute = (x, y, z) => {
      surfaceGeometry.setAttribute(x, y);
      if (z) {
        hullGeometry.setAttribute(x, y);
      }
    };
    attachAttribute("position", new BufferAttribute(positions2, 3), true);
    attachAttribute("normal", new BufferAttribute(normals, 3), true);
    attachAttribute("skinIndex", new BufferAttribute(skinIndices, 4), true);
    attachAttribute("skinWeight", new BufferAttribute(skinWeights, 4), true);
    attachAttribute("uv", new BufferAttribute(uvs, 2), false);
    attachAttribute("color", new BufferAttribute(colors, 3), false);
    attachAttribute("aSurf", new BufferAttribute(surfaceProperties, 3), false);
    attachAttribute("aCloth", new BufferAttribute(clothData, 3), false);
    if (faceData) {
      attachAttribute("aFace", new BufferAttribute(faceData, 4), true);
    }
    if (packedDepth) {
      attachAttribute("aLie", new BufferAttribute(packedDepth, 4, true), true);
    }
    attachAttribute("aFlex", new BufferAttribute(packedFlex, 4, true), true);
    if (!isHead) {
      attachAttribute("aTilt", new BufferAttribute(packedTilt, 4, true), false);
    }
    hullGeometry.setAttribute("aSmooth", new BufferAttribute(smoothNormals, 3));
    if (!isHead) {
      surfaceGeometry.setAttribute("aSmooth", hullGeometry.getAttribute("aSmooth"));
    }
    hullGeometry.setAttribute("aInk", new BufferAttribute(ink, 1));
    surfaceGeometry.setIndex(createIndexAttribute(surfaceIndices));
    hullGeometry.setIndex(createIndexAttribute(hullIndices));
    return {
      geo: surfaceGeometry,
      hull: hullGeometry,
      remap
    };
  }
}
// Replace each head ink value in place with -1 minus that value, then append body attributes and offset body indices to share one surface index across two draw ranges and keep a separate ink index.
function combineAthleteGeometry(head, body) {
  const headVertexCount = head.geo.getAttribute("position").count;
  const vertexCount = headVertexCount + body.geo.getAttribute("position").count;
  const attributes = new Map();
  const geometries = {
    head: new BufferGeometry(),
    body: new BufferGeometry(),
    ink: new BufferGeometry()
  };
  const headInk = head.hull.getAttribute("aInk").array;
  for (let index = 0; index < headInk.length; index++) {
    headInk[index] = -1 - headInk[index];
  }
  for (const [item, item2, item3] of [[head.geo, [geometries.head], 0], [head.hull, [geometries.ink], 0], [body.geo, [geometries.body], headVertexCount], [body.hull, [geometries.ink], headVertexCount]]) {
    for (const [item4, item5] of Object.entries(item.attributes)) {
      let result = attributes.get(item4);
      if (!result) {
        attributes.set(item4, result = new BufferAttribute(new item5.array.constructor(vertexCount * item5.itemSize), item5.itemSize, item5.normalized));
      }
      result.array.set(item5.array, item3 * item5.itemSize);
      for (const item6 of item2) {
        item6.setAttribute(item4, result);
      }
    }
  }
  const combineIndices = (first, second) => {
    const index2 = first.index;
    const index3 = second.index;
    const target = new (vertexCount < 65536 ? Uint16Array : Uint32Array)(index2.count + index3.count);
    target.set(index2.array);
    for (let index4 = 0; index4 < index3.count; index4++) {
      target[index2.count + index4] = index3.array[index4] + headVertexCount;
    }
    return new BufferAttribute(target, 1);
  };
  const surfaceIndex = combineIndices(head.geo, body.geo);
  const headIndexCount = head.geo.index.count;
  geometries.head.setIndex(surfaceIndex);
  geometries.head.setDrawRange(0, headIndexCount);
  geometries.body.setIndex(surfaceIndex);
  geometries.body.setDrawRange(headIndexCount, surfaceIndex.count - headIndexCount);
  geometries.ink.setIndex(combineIndices(head.hull, body.hull));
  return {
    ...geometries,
    whole: surfaceIndex.count
  };
}

export { AthleteMeshBuilder, combineAthleteGeometry, limbWeightFraction, maxFlexOffset }
