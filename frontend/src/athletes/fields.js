// Signed distance fields, interpolation and radial surface samples. See issues 073.

const fieldParameterStride = 20;
const ellipsoidFieldKind = 0;
const capsuleFieldKind = 1;
const flatFieldKind = 2;
const boxFieldKind = 3;
const strokeFieldKind = 4;
const unionFieldOp = 0;
const subtractFieldOp = 1;
const clampBodyValue = (value, lower, upper) => value < lower ? lower : value > upper ? upper : value;
const unitBodyValue = value => value < 0 ? 0 : value > 1 ? 1 : value;
const mixBodyValue = (start, end, fraction) => start + (end - start) * fraction;
const smoothBodyStep = (start, end, value) => {
  const fraction = unitBodyValue((value - start) / (end - start));
  return fraction * fraction * (3 - 2 * fraction);
};
const smoothBodyFalloff = (value, center, radius) => {
  const fraction = 1 - Math.min(1, Math.abs(value - center) / radius);
  return fraction * fraction * (3 - 2 * fraction);
};
const smoothFieldMinimum = (first, second, radius) => {
  const overlap = radius - Math.abs(first - second);
  if (overlap > 0) {
    return Math.min(first, second) - overlap * overlap / (4 * radius);
  }
  return Math.min(first, second);
};
const smoothFieldMaximum = (first, second, radius) => -smoothFieldMinimum(-first, -second, radius);
// Evaluate ordered smooth unions, cuts and strokes over an optional base field, folding negative X onto positive X for symmetric surfaces and skipping primitives outside their bounds.
class BodyDistanceField {
  constructor(mirrorX = false, baseField = null) {
    this.sym = mirrorX;
    this.base = baseField;
  }
  n = 0;
  kind = new Uint8Array(16);
  op = new Uint8Array(16);
  p = new Float64Array(16 * fieldParameterStride);
  s = new Float64Array(64);
  slot(primitiveKind, operation, blendRadius) {
    if (this.n === this.kind.length) {
      const apply3 = (first, target) => {
        target.set(first);
        return target;
      };
      this.kind = apply3(this.kind, new Uint8Array(this.n * 2));
      this.op = apply3(this.op, new Uint8Array(this.n * 2));
      this.p = apply3(this.p, new Float64Array(this.n * 2 * fieldParameterStride));
      this.s = apply3(this.s, new Float64Array(this.n * 2 * 4));
    }
    const primitiveIndex = this.n++;
    this.kind[primitiveIndex] = primitiveKind;
    this.op[primitiveIndex] = operation;
    this.p[primitiveIndex * fieldParameterStride] = Math.max(blendRadius, 1e-6);
    return primitiveIndex * fieldParameterStride;
  }
  bound(centerX, centerY, centerZ, radius) {
    const primitiveIndex = this.n - 1;
    const bounds = this.s;
    bounds[primitiveIndex * 4] = centerX;
    bounds[primitiveIndex * 4 + 1] = centerY;
    bounds[primitiveIndex * 4 + 2] = centerZ;
    bounds[primitiveIndex * 4 + 3] = radius + (this.kind[primitiveIndex] === strokeFieldKind ? 0 : this.p[primitiveIndex * fieldParameterStride]);
  }
  rot(offset, angles) {
    const parameters = this.p;
    if (!angles) {
      parameters[offset + 1] = 0;
      return;
    }
    const [cosX, sinX, cosY, sinY, cosZ, sinZ] = [Math.cos(angles[0]), Math.sin(angles[0]), Math.cos(angles[1]), Math.sin(angles[1]), Math.cos(angles[2]), Math.sin(angles[2])];
    parameters[offset + 1] = 1;
    parameters[offset + 11] = cosZ * cosY;
    parameters[offset + 12] = sinZ * cosY;
    parameters[offset + 13] = -sinY;
    parameters[offset + 14] = cosZ * sinY * sinX - sinZ * cosX;
    parameters[offset + 15] = sinZ * sinY * sinX + cosZ * cosX;
    parameters[offset + 16] = cosY * sinX;
    parameters[offset + 17] = cosZ * sinY * cosX + sinZ * sinX;
    parameters[offset + 18] = sinZ * sinY * cosX - cosZ * sinX;
    parameters[offset + 19] = cosY * cosX;
  }
  ell(center, radii, blendRadius, angles, subtract = false) {
    const offset = this.slot(ellipsoidFieldKind, subtract ? subtractFieldOp : unionFieldOp, blendRadius);
    const parameters = this.p;
    parameters[offset + 2] = center[0];
    parameters[offset + 3] = center[1];
    parameters[offset + 4] = center[2];
    parameters[offset + 5] = 1 / radii[0];
    parameters[offset + 6] = 1 / radii[1];
    parameters[offset + 7] = 1 / radii[2];
    this.bound(center[0], center[1], center[2], Math.max(radii[0], radii[1], radii[2]));
    this.rot(offset, angles);
    return this;
  }
  cap(start, end, startRadius, endRadius, blendRadius, bulge = 0, subtract = false) {
    const offset = this.slot(capsuleFieldKind, subtract ? subtractFieldOp : unionFieldOp, blendRadius);
    const parameters = this.p;
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const dz = end[2] - start[2];
    parameters[offset + 1] = 1 / Math.max(1e-12, dx * dx + dy * dy + dz * dz);
    parameters[offset + 2] = start[0];
    parameters[offset + 3] = start[1];
    parameters[offset + 4] = start[2];
    parameters[offset + 5] = dx;
    parameters[offset + 6] = dy;
    parameters[offset + 7] = dz;
    parameters[offset + 8] = startRadius;
    parameters[offset + 9] = endRadius - startRadius;
    parameters[offset + 10] = bulge * 4;
    this.bound(start[0] + dx / 2, start[1] + dy / 2, start[2] + dz / 2, Math.hypot(dx, dy, dz) / 2 + Math.max(startRadius, endRadius) + Math.max(0, bulge));
    return this;
  }
  flat(start, end, startRadii, endRadii, blendRadius) {
    const offset = this.slot(flatFieldKind, unionFieldOp, blendRadius);
    const parameters = this.p;
    parameters[offset + 2] = start[0];
    parameters[offset + 3] = start[1];
    parameters[offset + 4] = start[2];
    parameters[offset + 5] = end[0] - start[0];
    parameters[offset + 6] = end[1] - start[1];
    parameters[offset + 7] = end[2] - start[2];
    parameters[offset + 1] = 1 / Math.max(1e-12, parameters[offset + 5] ** 2 + parameters[offset + 6] ** 2 + parameters[offset + 7] ** 2);
    parameters[offset + 8] = startRadii[0];
    parameters[offset + 9] = endRadii[0] - startRadii[0];
    parameters[offset + 10] = startRadii[1];
    parameters[offset + 11] = endRadii[1] - startRadii[1];
    this.bound((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (start[2] + end[2]) / 2, Math.hypot(parameters[offset + 5], parameters[offset + 6], parameters[offset + 7]) / 2 + Math.max(startRadii[0], startRadii[1], endRadii[0], endRadii[1]));
    return this;
  }
  box(center, halfSize, cornerRadius, blendRadius, angles, subtract = false) {
    const offset = this.slot(boxFieldKind, subtract ? subtractFieldOp : unionFieldOp, blendRadius);
    const parameters = this.p;
    parameters[offset + 2] = center[0];
    parameters[offset + 3] = center[1];
    parameters[offset + 4] = center[2];
    parameters[offset + 5] = halfSize[0] - cornerRadius;
    parameters[offset + 6] = halfSize[1] - cornerRadius;
    parameters[offset + 7] = halfSize[2] - cornerRadius;
    parameters[offset + 8] = cornerRadius;
    this.bound(center[0], center[1], center[2], Math.hypot(halfSize[0], halfSize[1], halfSize[2]));
    this.rot(offset, angles);
    return this;
  }
  carveEll(center, radii, blendRadius, angles) {
    return this.ell(center, radii, blendRadius, angles, true);
  }
  stroke(start, end, radius, displacement) {
    const offset = this.slot(strokeFieldKind, unionFieldOp, 1);
    const parameters = this.p;
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const dz = end[2] - start[2];
    parameters[offset + 1] = 1 / Math.max(1e-12, dx * dx + dy * dy + dz * dz);
    parameters[offset + 2] = start[0];
    parameters[offset + 3] = start[1];
    parameters[offset + 4] = start[2];
    parameters[offset + 5] = dx;
    parameters[offset + 6] = dy;
    parameters[offset + 7] = dz;
    parameters[offset + 8] = 1 / (radius * radius);
    parameters[offset + 9] = displacement;
    this.bound(start[0] + dx / 2, start[1] + dy / 2, start[2] + dz / 2, Math.hypot(dx, dy, dz) / 2 + radius);
    return this;
  }
  at = (x, y, z) => {
    if (this.sym && x < 0) {
      x = -x;
    }
    const {
      p: value4,
      s: value5,
      kind,
      op,
      n: value6
    } = this;
    let result2 = this.base ? this.base(x, y, z) : 1e3;
    for (let index16 = 0, index17 = 0, index18 = 0; index16 < value6; index16++, index17 += fieldParameterStride, index18 += 4) {
      const value7 = kind[index16];
      const value8 = x - value5[index18];
      const value9 = y - value5[index18 + 1];
      const value10 = z - value5[index18 + 2];
      const value11 = value5[index18 + 3] + (value7 === strokeFieldKind ? 0 : op[index16] === unionFieldOp ? result2 : -result2);
      if (value11 <= 0 || value8 * value8 + value9 * value9 + value10 * value10 > value11 * value11) {
        continue;
      }
      let result3 = x - value4[index17 + 2];
      let result4 = y - value4[index17 + 3];
      let result5 = z - value4[index17 + 4];
      let result6;
      if (value7 === strokeFieldKind || value7 === capsuleFieldKind) {
        let result7 = (result3 * value4[index17 + 5] + result4 * value4[index17 + 6] + result5 * value4[index17 + 7]) * value4[index17 + 1];
        result7 = result7 < 0 ? 0 : result7 > 1 ? 1 : result7;
        result3 -= value4[index17 + 5] * result7;
        result4 -= value4[index17 + 6] * result7;
        result5 -= value4[index17 + 7] * result7;
        const value12 = result3 * result3 + result4 * result4 + result5 * result5;
        if (value7 === strokeFieldKind) {
          const value13 = 1 - value12 * value4[index17 + 8];
          if (value13 > 0) {
            result2 -= value4[index17 + 9] * value13 * value13;
          }
          continue;
        }
        result6 = Math.sqrt(value12) - (value4[index17 + 8] + value4[index17 + 9] * result7 + value4[index17 + 10] * result7 * (1 - result7));
      } else if (value7 === flatFieldKind) {
        let result8 = (result3 * value4[index17 + 5] + result4 * value4[index17 + 6] + result5 * value4[index17 + 7]) * value4[index17 + 1];
        result8 = result8 < 0 ? 0 : result8 > 1 ? 1 : result8;
        result3 -= value4[index17 + 5] * result8;
        result4 -= value4[index17 + 6] * result8;
        result5 -= value4[index17 + 7] * result8;
        const value14 = value4[index17 + 8] + value4[index17 + 9] * result8;
        const value15 = value4[index17 + 10] + value4[index17 + 11] * result8;
        const value16 = value14 < value15 ? value14 : value15;
        result3 /= value14;
        result4 /= value16;
        result5 /= value15;
        const magnitude = Math.sqrt(result3 * result3 + result4 * result4 + result5 * result5);
        result3 /= value14;
        result4 /= value16;
        result5 /= value15;
        result6 = magnitude * (magnitude - 1) / Math.sqrt(result3 * result3 + result4 * result4 + result5 * result5 + 1e-12);
      } else {
        if (value4[index17 + 1] !== 0) {
          const value17 = result3 * value4[index17 + 11] + result4 * value4[index17 + 12] + result5 * value4[index17 + 13];
          const value18 = result3 * value4[index17 + 14] + result4 * value4[index17 + 15] + result5 * value4[index17 + 16];
          result5 = result3 * value4[index17 + 17] + result4 * value4[index17 + 18] + result5 * value4[index17 + 19];
          result3 = value17;
          result4 = value18;
        }
        if (value7 === ellipsoidFieldKind) {
          const value19 = value4[index17 + 5];
          const value20 = value4[index17 + 6];
          const value21 = value4[index17 + 7];
          result3 *= value19;
          result4 *= value20;
          result5 *= value21;
          const magnitude2 = Math.sqrt(result3 * result3 + result4 * result4 + result5 * result5);
          result3 *= value19;
          result4 *= value20;
          result5 *= value21;
          result6 = magnitude2 * (magnitude2 - 1) / Math.sqrt(result3 * result3 + result4 * result4 + result5 * result5 + 1e-12);
        } else {
          result3 = Math.abs(result3) - value4[index17 + 5];
          result4 = Math.abs(result4) - value4[index17 + 6];
          result5 = Math.abs(result5) - value4[index17 + 7];
          const value22 = result3 > 0 ? result3 : 0;
          const value23 = result4 > 0 ? result4 : 0;
          const value24 = result5 > 0 ? result5 : 0;
          result6 = Math.sqrt(value22 * value22 + value23 * value23 + value24 * value24) + Math.min(Math.max(result3, result4, result5), 0) - value4[index17 + 8];
        }
      }
      const value25 = value4[index17];
      if (op[index16] === unionFieldOp) {
        const value26 = value25 - Math.abs(result2 - result6);
        result2 = result2 < result6 ? result2 : result6;
        if (value26 > 0) {
          result2 -= value26 * value26 / (4 * value25);
        }
      } else {
        const value27 = -result6;
        const value28 = value25 - Math.abs(result2 - value27);
        result2 = result2 > value27 ? result2 : value27;
        if (value28 > 0) {
          result2 += value28 * value28 / (4 * value25);
        }
      }
    }
    return result2;
  };
}
// Set interior tangents to zero at slope reversals and precompute four Hermite coefficients per uniform interval for clamped profile lookups.
class CubicProfile {
  constructor(domainStart, domainEnd, knots, values2, segmentCount = 40) {
    this.x0 = domainStart;
    this.x1 = domainEnd;
    this.seg = segmentCount;
    const knotCount = knots.length;
    const tangents = new Array(knotCount).fill(0);
    const slopes = [];
    for (let index16 = 0; index16 < knotCount - 1; index16++) {
      slopes.push((values2[index16 + 1] - values2[index16]) / (knots[index16 + 1] - knots[index16]));
    }
    for (let index17 = 1; index17 < knotCount - 1; index17++) {
      tangents[index17] = slopes[index17 - 1] * slopes[index17] <= 0 ? 0 : 2 * slopes[index17 - 1] * slopes[index17] / (slopes[index17 - 1] + slopes[index17]);
    }
    tangents[0] = slopes[0];
    tangents[knotCount - 1] = slopes[knotCount - 2];
    const sampleValueAndSlope = value9 => {
      if (value9 <= knots[0]) {
        return [values2[0], 0];
      }
      if (value9 >= knots[knotCount - 1]) {
        return [values2[knotCount - 1], 0];
      }
      let result2 = 0;
      for (; value9 > knots[result2 + 1];) {
        result2++;
      }
      const value10 = knots[result2 + 1] - knots[result2];
      const ratio = (value9 - knots[result2]) / value10;
      const value11 = ratio * ratio;
      const value12 = value11 * ratio;
      const value13 = (2 * value12 - 3 * value11 + 1) * values2[result2] + (value12 - 2 * value11 + ratio) * value10 * tangents[result2] + (-2 * value12 + 3 * value11) * values2[result2 + 1] + (value12 - value11) * value10 * tangents[result2 + 1];
      const value14 = ((6 * value11 - 6 * ratio) * values2[result2] + (-6 * value11 + 6 * ratio) * values2[result2 + 1]) / value10 + (3 * value11 - 4 * ratio + 1) * tangents[result2] + (3 * value11 - 2 * ratio) * tangents[result2 + 1];
      return [value13, value14];
    };
    this.c = new Float64Array(segmentCount * 4);
    const segmentWidth = (domainEnd - domainStart) / segmentCount;
    this.inv = 1 / segmentWidth;
    for (let index18 = 0; index18 < segmentCount; index18++) {
      const [value4, value5] = sampleValueAndSlope(domainStart + segmentWidth * index18);
      const [value6, value7] = sampleValueAndSlope(domainStart + segmentWidth * (index18 + 1));
      const value8 = index18 * 4;
      this.c[value8] = value4;
      this.c[value8 + 1] = value5 * segmentWidth;
      this.c[value8 + 2] = 3 * (value6 - value4) - (2 * value5 + value7) * segmentWidth;
      this.c[value8 + 3] = 2 * (value4 - value6) + (value5 + value7) * segmentWidth;
    }
  }
  c;
  inv;
  at(coordinate) {
    let segmentPosition = ((coordinate < this.x0 ? this.x0 : coordinate > this.x1 ? this.x1 : coordinate) - this.x0) * this.inv;
    let segmentIndex = segmentPosition | 0;
    if (segmentIndex >= this.seg) {
      segmentIndex = this.seg - 1;
    }
    segmentPosition -= segmentIndex;
    const offset = segmentIndex * 4;
    const coefficients = this.c;
    return coefficients[offset] + segmentPosition * (coefficients[offset + 1] + segmentPosition * (coefficients[offset + 2] + segmentPosition * coefficients[offset + 3]));
  }
}
// Refine a ray distance to the field's zero crossing for up to 14 iterations, bisecting when a step leaves the bracket and returning the far limit if it is still inside on overshoot.
function findSurfaceDistanceAlongRay(field, originX, originY, originZ, directionX, directionY, directionZ, initialDistance, maxDistance, tolerance = 1e-5) {
  let lowerBound = 0;
  let upperBound = maxDistance;
  let distance = initialDistance < maxDistance ? initialDistance : maxDistance * .9;
  let fieldValue = field(originX + directionX * distance, originY + directionY * distance, originZ + directionZ * distance);
  let previousDistance = 0;
  let previousValue = 0;
  for (let index = 0; index < 14; index++) {
    if (fieldValue < tolerance && fieldValue > -tolerance) {
      return distance;
    }
    if (fieldValue < 0) {
      lowerBound = distance;
    } else {
      upperBound = distance;
    }
    let result = index === 0 || fieldValue === previousValue ? distance - fieldValue : distance - fieldValue * (distance - previousDistance) / (fieldValue - previousValue);
    if (!(result > lowerBound && result < upperBound)) {
      if (result >= upperBound && upperBound === maxDistance && field(originX + directionX * maxDistance, originY + directionY * maxDistance, originZ + directionZ * maxDistance) < 0) {
        return maxDistance;
      }
      result = (lowerBound + upperBound) * .5;
    }
    previousDistance = distance;
    previousValue = fieldValue;
    distance = result;
    if (upperBound - lowerBound < tolerance) {
      return distance;
    }
    fieldValue = field(originX + directionX * distance, originY + directionY * distance, originZ + directionZ * distance);
  }
  return distance;
}
const hashAppearanceSample = seed => {
  const hash = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return hash - Math.floor(hash);
};
class AppearanceRandom {
  constructor(value4) {
    this.s = value4;
  }
  next() {
    return hashAppearanceSample(this.s += 1.37);
  }
  range(first, second) {
    return first + (second - first) * this.next();
  }
}
function bodyNoise3D(x, y, z) {
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);
  const cellZ = Math.floor(z);
  let blendX = x - cellX;
  let blendY = y - cellY;
  let blendZ = z - cellZ;
  blendX = blendX * blendX * (3 - 2 * blendX);
  blendY = blendY * blendY * (3 - 2 * blendY);
  blendZ = blendZ * blendZ * (3 - 2 * blendZ);
  const cornerNoise = (x2, y2, z2) => {
    let result = Math.imul(cellX + x2, 374761393) + Math.imul(cellY + y2, 668265263) + Math.imul(cellZ + z2, 2147483647);
    result = Math.imul(result ^ result >>> 13, 1274126177);
    return ((result ^ result >>> 16) >>> 0) / 4294967296;
  };
  return mixBodyValue(mixBodyValue(mixBodyValue(cornerNoise(0, 0, 0), cornerNoise(1, 0, 0), blendX), mixBodyValue(cornerNoise(0, 1, 0), cornerNoise(1, 1, 0), blendX), blendY), mixBodyValue(mixBodyValue(cornerNoise(0, 0, 1), cornerNoise(1, 0, 1), blendX), mixBodyValue(cornerNoise(0, 1, 1), cornerNoise(1, 1, 1), blendX), blendY), blendZ);
}
function sampleSurfaceRadii(field, rows, columns, sampleRay, initialRadius, limit, tolerance = 4e-5) {
  const stride = columns + 1;
  const radii = new Float32Array((rows + 1) * stride);
  const ray = new Float64Array(6);
  for (let index = 0; index <= rows; index++) {
    for (let index2 = 0; index2 <= columns; index2++) {
      sampleRay(index, index2, ray);
      const value = index > 0 ? radii[(index - 1) * stride + index2] : index2 > 0 ? radii[index2 - 1] : initialRadius;
      const value2 = typeof limit == "number" ? limit : limit(index, index2);
      radii[index * stride + index2] = findSurfaceDistanceAlongRay(field, ray[0], ray[1], ray[2], ray[3], ray[4], ray[5], value * 1.02, value2, tolerance);
    }
  }
  return radii;
}
function distributeByDensity(segments, start, end, density, anchor = NaN) {
  const weights = new Float64Array(201);
  for (let index = 1; index <= 200; index++) {
    weights[index] = weights[index - 1] + density(start + (end - start) * (index - .5) / 200);
  }
  const samples = new Float64Array(segments + 1);
  let bucket = 0;
  for (let index2 = 0; index2 <= segments; index2++) {
    const ratio = weights[200] * index2 / segments;
    for (; bucket < 199 && weights[bucket + 1] < ratio;) {
      bucket++;
    }
    samples[index2] = start + (end - start) * (bucket + (ratio - weights[bucket]) / (weights[bucket + 1] - weights[bucket])) / 200;
  }
  samples[0] = start;
  samples[segments] = end;
  if ((anchor - start) * (anchor - end) < 0) {
    let result = 1;
    for (let index3 = 2; index3 < segments; index3++) {
      if (Math.abs(samples[index3] - anchor) < Math.abs(samples[result] - anchor)) {
        result = index3;
      }
    }
    const value = anchor - samples[result];
    for (let index4 = 1; index4 < segments; index4++) {
      samples[index4] += value * Math.max(0, 1 - Math.abs(index4 - result) / 4);
    }
  }
  return samples;
}

export { AppearanceRandom, BodyDistanceField, CubicProfile, bodyNoise3D, clampBodyValue, distributeByDensity, findSurfaceDistanceAlongRay, mixBodyValue, sampleSurfaceRadii, smoothBodyFalloff, smoothBodyStep, smoothFieldMaximum, smoothFieldMinimum, unitBodyValue }
