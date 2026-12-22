// Head field, facial surface grid, ear mesh and texture coordinates. See issues 074.

import { CatmullRomCurve3, Vector3 } from 'three'
import { BodyDistanceField, CubicProfile, clampBodyValue, distributeByDensity, mixBodyValue, sampleSurfaceRadii, smoothBodyFalloff, smoothBodyStep, smoothFieldMaximum, smoothFieldMinimum, unitBodyValue } from './fields.js'
import { resolveFaceParameters } from './faces.js'
import { headScaleForBody } from './proportions.js'

function sampleCatmullRom(points, segments, closed = false) {
  const curve = new CatmullRomCurve3(points.map(item => new Vector3(item[0], item[1], item[2])), closed, "centripetal");
  const samples = [];
  const point = new Vector3();
  for (let index = 0; index < (closed ? segments : segments + 1); index++) {
    curve.getPoint(index / segments, point);
    samples.push([point.x, point.y, point.z]);
  }
  return samples;
}
const skullCenter = [0, 11.2, -.4];
const faceTextureMinY = -4;
const faceTextureMaxY = 25;
const faceTextureWidth = 52;
const findFrontSurfaceZ = (field, x, y) => {
  let low = 2;
  let high = 13.5;
  for (let index = 0; index < 14; index++) {
    const ratio = (low + high) / 2;
    if (field(x, y, ratio) < 0) {
      low = ratio;
    } else {
      high = ratio;
    }
  }
  return (low + high) / 2;
};
const faceBendOffset = (params, y, z) => params.bend * smoothBodyStep(8, 9.2, z) * smoothBodyFalloff(y, 10.1, 2.5);
// Build symmetric and bent head surfaces, facial landmarks and a smoother field for normals, converting bind-space samples from metres to head units and distances back to metres.
function createHeadFields(athlete, body) {
  const {
    face
  } = athlete.look;
  const dimensions = body.d;
  const femininity = body.fem;
  const params = resolveFaceParameters(athlete, femininity);
  const lines = face.lines ?? 0;
  const metresPerUnit = headScaleForBody(dimensions, athlete.body);
  const originY = dimensions.hipsY + dimensions.spine + dimensions.chest + dimensions.neck + dimensions.head;
  const chinY = params.chinY;
  const mouthY = params.my;
  const cranium = new BodyDistanceField(true).ell([0, 14.5, -1 - .5 * params.back], [params.skull, 8 + params.top, 9.3 + .5 * params.back], 1, [-.13 * params.slope, 0, 0]).ell([(.43 + .05 * params.boxy) * params.skull, 14.9 + .5 * params.top, -2.6 - .6 * params.back], [4.4, 5.3 + .4 * params.top + .9 * params.boxy, 6.7 + .4 * params.back], 2.6);
  const axisZ = 1;
  const profileMinY = chinY - 1.2;
  const profileMaxY = 19.6;
  const chinHalfWidth = params.chinW * 1.5 + mixBodyValue(.95, .6, femininity);
  const meanBrowY = (params.by + params.bY) / 2;
  const halfWidthProfile = new CubicProfile(profileMinY, profileMaxY, [profileMinY, chinY + .5, (chinY + .5 + params.jawY) / 2, params.jawY, (params.jawY + params.cheekY) / 2, params.cheekY, params.ey + .35, params.ey + 2, 16.6, profileMaxY], [params.chinW * 1.35 + .7, chinHalfWidth, mixBodyValue(chinHalfWidth, params.jawW, .52) + (params.chinR < 1 ? .5 : .36), params.jawW, mixBodyValue(params.jawW, params.cheekW, .55) - .55 * params.hollow + .35 * params.full, params.cheekW, Math.min(params.cheekW, params.temple) - .3 * params.notch, params.temple, params.skull - .25, params.skull - 1], 60);
  const frontZProfile = new CubicProfile(profileMinY, profileMaxY, [profileMinY, chinY + .7, mouthY - 1.3, mouthY + .4, params.nw + .4, params.cheekY + .4, params.ey + .75, meanBrowY, meanBrowY + 2.2, 17.8, profileMaxY], [params.chinZ - 1.9, params.chinZ - .5, 7.95 + (params.chinZ - 8.8) * .5 + .35 * params.muz, 8.4 + .5 * params.muz, 8.05 + .25 * params.muz, 7.9, 8.05, 8.4 + .3 * params.ridge, 8.6 - .3 * params.slope, 8.15 - .85 * params.slope, 7.15 - 1.3 * params.slope], 60);
  const sectionExponent = new CubicProfile(profileMinY, profileMaxY, [chinY, params.jawY, params.cheekY, 13.1, 16.5], [2.1, params.box - .1, params.box, params.box - .1, 2.25 + .2 * params.boxy], 30);
  const faceTurnProfile = new CubicProfile(-1, 19, [chinY - .4, chinY + 1.4, mouthY - .2, Math.min(mouthY + 2.2, params.cheekY - 1.6), params.cheekY - 1.3, params.cheekY + .3, params.ey + .5, meanBrowY + .4, Math.max(meanBrowY + 1.6, 15.8), 17.6, 19], [params.chinW * .9 + .5, params.chinW + 1.05, (params.mw + params.jawW) / 2 - .45, (params.mw + params.cheekW) / 2 - .35 - .3 * params.hollow + .5 * params.full, params.cheekW - 1.8 + .6 * params.full, params.cheekW - .8 + .2 * params.full, Math.min(params.ex + .9 * params.ew + .45, params.temple - .75), Math.min(params.bX + .15, params.temple - .7), params.temple - 1.25, params.temple - 1.8, params.temple - 2.8], 40);
  const rearDepthProfile = new CubicProfile(profileMinY, profileMaxY, [0, params.jawY, 7, 9.5, 13, 17], [2.2, 2.6, 3.4, 5.6, 7.2, 6.5], 30);
  const jawFrontZ = params.chinZ - 1.7;
  const jawSlope = (params.jawY - .95 - chinY) / (jawFrontZ - .2);
  const jawNormalScale = 1 / Math.hypot(1, jawSlope);
  const jawSmoothing = .35 + 1.35 * params.jawR;
  const baseHeadField = (x, y, z) => {
    const value = cranium.at(x, y, z);
    if (y > 21 || y < profileMinY - 3) {
      return value;
    }
    const value2 = Math.abs(x);
    const value3 = z - axisZ;
    const ratio = value2 / halfWidthProfile.at(y);
    const value4 = value3 > 0 ? value3 / (frontZProfile.at(y) - axisZ) : -value3 / rearDepthProfile.at(y);
    const maxValue = Math.max(ratio, value4);
    let result = -5;
    if (maxValue > 1e-4) {
      const value5 = sectionExponent.at(y);
      const value6 = maxValue * Math.pow(1 + Math.pow(Math.min(ratio, value4) / maxValue, value5), 1 / value5);
      result = Math.sqrt(value2 * value2 + value3 * value3) * (1 - 1 / value6);
    }
    result = smoothFieldMaximum(result, (chinY - .05 + (jawFrontZ - z) * jawSlope - y) * jawNormalScale, jawSmoothing);
    return smoothFieldMinimum(value, smoothFieldMaximum(result, (y - 18.4) * .8, 2.5), 2.2);
  };
  const noseWingRadius = .36 * params.nx + .12;
  const noseBaseZ = frontZProfile.at(params.nw);
  const noseWingZ = mixBodyValue(noseBaseZ, params.nz, .38) - .1;
  const bridgeZProfile = new CubicProfile(params.ny - 1.2, params.ry + 1.8, [params.ny - 1.2, params.ny, (params.ny + params.ry) / 2, params.ry, params.ry + 1.8], [params.nz - .4, params.nz - .12, (params.nz + params.nr) / 2 + .55 * params.hump, params.nr, params.nr - .15], 40);
  const bridgeTopY = params.ry + 2.6;
  const noseSideSlope = (params.nx - .8 * noseWingRadius - .6 * params.nt) / Math.max(.8, params.nz - noseBaseZ - .4);
  const noseFloorY = params.nw - .72 * noseWingRadius;
  const noseFloorZ = noseBaseZ + .2;
  const noseFloorSlope = (params.ny - .8 * params.nt - noseFloorY) / Math.max(.6, params.nz - .5 * params.nt - noseFloorZ);
  const floorNormalScale = 1 / Math.hypot(1, noseFloorSlope);
  const nostrilZ = mixBodyValue(noseFloorZ, params.nz - .5 * params.nt, .4);
  const bridgeField = (x, y, z) => {
    if (y > bridgeTopY || y < params.ny - 2.6 || z < 5) {
      return 5;
    }
    const value = bridgeZProfile.at(y);
    const value2 = smoothBodyStep(11, params.ny + .4, y);
    const value3 = mixBodyValue(params.nb, .6 * params.nt, value2);
    const value4 = mixBodyValue(.55, noseSideSlope, value2);
    let result = smoothFieldMaximum((Math.abs(x) - value3 - (value - z) * value4) / Math.sqrt(1 + value4 * value4), (z - value) * .93, .32);
    result = smoothFieldMaximum(result, (noseFloorY + (z - noseFloorZ) * noseFloorSlope - y) * floorNormalScale, .3);
    return smoothFieldMaximum(result, y - bridgeTopY + .9, .8);
  };
  const headWithBridge = (x, y, z) => {
    const value = baseHeadField(x, y, z);
    if (z > 5 && y < bridgeTopY) {
      return smoothFieldMinimum(value, bridgeField(x, y, z), .55);
    }
    return value;
  };
  const surfacePoint = (x, y, z = 0) => [x, y, findFrontSurfaceZ(baseHeadField, x, y) + z];
  const eyeRadius = params.ew * .95 + .08;
  const eyeFrontZ = findFrontSurfaceZ(baseHeadField, params.ex, params.ey) - .2 - .42 * params.deep;
  const makeFaceField = value => {
    const bodyDistanceField = new BodyDistanceField(true, headWithBridge);
    bodyDistanceField.stroke(surfacePoint(params.bx - .5, params.by), surfacePoint(4.8, params.bY - .25), 1.35, .1 + .62 * params.ridge);
    bodyDistanceField.ell([params.ex - .05, params.ey + .3, eyeFrontZ + 1.6], [2.6, 1.9, 2.05], .8, undefined, true);
    bodyDistanceField.ell([params.ex, params.ey - .03, eyeFrontZ - eyeRadius], [params.ew * 1.08 + .12, eyeRadius * .94, eyeRadius], .32);
    bodyDistanceField.stroke(surfacePoint(5.5, params.ey + .2), surfacePoint(6.3, params.ey + .5), 1.35, -.42 * params.notch);
    bodyDistanceField.stroke(surfacePoint(params.cheekW - .75, params.cheekY + .2), surfacePoint(params.cheekW - 2.7, params.cheekY - .75), value ? 2 : 1.5, .12 + (value ? .22 : .5) * params.bone);
    if (params.hollow > .02 && !value) {
      bodyDistanceField.stroke(surfacePoint(params.cheekW - .9, params.cheekY - 3.1), surfacePoint(3.8, mouthY + .7), 1.9, -.72 * params.hollow);
    }
    if (params.full > .02 && !value) {
      bodyDistanceField.stroke(surfacePoint(4.2, 6.9), surfacePoint(4.2, 6.6), 2.7, .62 * params.full);
    }
    bodyDistanceField.stroke(surfacePoint(5.9, 13.9), surfacePoint(6.2, 15.7), 2.1, (value ? -.25 : -.7) * params.dent);
    const value2 = .55 * params.muz;
    bodyDistanceField.ell([0, mouthY + .35, 5.8], [2.8, 2.4, 3.1 + value2], 1.6);
    bodyDistanceField.cap([.4, mouthY + .16 + params.lu * .5, 8.72 - .3 * params.lu + value2], [params.mw * .82, mouthY + .05, 8 + .5 * value2], .26 + .42 * params.lu, .12, .4);
    bodyDistanceField.cap([0, mouthY - .16 - params.ll * .45, 8.62 - .3 * params.ll + .9 * value2], [params.mw * .76, mouthY - .05, 7.95 + .5 * value2], .28 + .42 * params.ll, .14, .4);
    bodyDistanceField.stroke([0, mouthY, 9.25 + value2], [params.mw - .35, mouthY, 8.3 + .5 * value2], .42, -.3);
    bodyDistanceField.stroke(surfacePoint(0, mouthY - 1.55 - .3 * params.ll, .5), surfacePoint(1.4, mouthY - 1.5 - .3 * params.ll, .4), 1, -.34);
    bodyDistanceField.stroke(surfacePoint(0, mouthY + 1.9, .7), surfacePoint(0, mouthY + 1.1 + .4 * params.lu, .8), .45, -.14);
    if (params.chinR < 1) {
      bodyDistanceField.box([0, chinY + 1.05, params.chinZ - 1.35], [params.chinW, 1.2, 1.35], .8, 1.1);
    } else {
      bodyDistanceField.ell([0, chinY + 1.22, params.chinZ - 1.5], [params.chinW * .9 + mixBodyValue(.95, .6, femininity), 1.3, 1.5], 1.5);
    }
    if (params.cleft > 0) {
      bodyDistanceField.stroke([0, chinY + 1.9, params.chinZ], [0, chinY + .4, params.chinZ - .2], .6, -.34 * params.cleft);
    }
    if (params.under > .1 && !value) {
      bodyDistanceField.ell([0, chinY + .75 - .95 * params.under, 4.1], [4.3, 1.9, 4.1], 2);
    }
    bodyDistanceField.ell([0, params.ny, params.nz - .95 * params.nt], [params.nt, .86 * params.nt, params.nt], .5);
    bodyDistanceField.ell([params.nx - .8 * noseWingRadius, params.nw, noseWingZ], [.8 * noseWingRadius, .86 * noseWingRadius, 1.2 * noseWingRadius], .28, [0, .3, 0]);
    const value3 = value ? .5 : 1;
    if (params.jowl > .05) {
      bodyDistanceField.stroke(surfacePoint(params.chinW + 2.1, chinY + 2.3), surfacePoint(params.jawW - .7, params.jawY + .4), 1.9, .62 * value3 * params.jowl).stroke(surfacePoint(params.chinW + .95, chinY + 1.7), surfacePoint(params.chinW + .85, chinY + .6), .9, -.34 * value3 * params.jowl);
    }
    if (params.fold > .3) {
      bodyDistanceField.stroke(surfacePoint(params.nx + 1.6, params.nw - .4), surfacePoint(params.mw + 1.75, mouthY + .3), 1.2, .34 * value3 * params.fold);
    }
    if (!value) {
      if (params.fold > .05) {
        bodyDistanceField.stroke(surfacePoint(params.nx + .3, params.nw + .1), surfacePoint(params.mw + .75, mouthY), .75, -.26 * params.fold);
      }
      if (params.bag > .05) {
        bodyDistanceField.stroke(surfacePoint(params.ex - .9, params.ey - 1.45, -.3), surfacePoint(params.ex + 1.1, params.ey - 1.4, -.3), .75, .36 * params.bag);
      }
    }
    return bodyDistanceField.at;
  };
  const symmetricFace = makeFaceField(false);
  const smoothedFace = makeFaceField(true);
  const skullField = params.bend === 0 ? symmetricFace : (x, y, z) => symmetricFace(x - faceBendOffset(params, y, z), y, z);
  const unitsPerMetre = 1 / metresPerUnit;
  return {
    sc: metresPerUnit,
    oy: originY,
    fem: femininity,
    D: params,
    age: lines,
    soft: unitBodyValue(params.full),
    framed: ["beard", "full_beard", "muttonchops"].includes(athlete.look.facialHair) ? 1 : 0,
    skull: skullField,
    half: symmetricFace,
    form: smoothedFace,
    cran: baseHeadField,
    z: (first, second) => findFrontSurfaceZ(skullField, first, second),
    turn: faceTurnProfile,
    bind: (x, y, z) => skullField(x * unitsPerMetre, (y - originY) * unitsPerMetre, z * unitsPerMetre) * metresPerUnit,
    eye: {
      x: params.ex,
      y: params.ey,
      w: params.ew,
      hu: params.eu / params.ew,
      hl: params.el / params.ew,
      a: params.eo,
      tilt: params.tilt,
      skew: params.ep,
      r: eyeRadius,
      z: eyeFrontZ - eyeRadius
    },
    mouth: {
      y: mouthY,
      w: params.mw
    },
    nose: [params.ny, params.nt, params.nx, params.nw],
    nostril: [.47 * params.nx, noseFloorY + (nostrilZ - noseFloorZ) * noseFloorSlope + .04, nostrilZ],
    brow: params.by,
    lips: value => {
      const minValue = Math.min(1.25, Math.abs(value) / params.mw);
      return (params.mc + (value > 0 ? params.ms : -.2 * params.ms)) * minValue * minValue * smoothBodyStep(2.2, 1.25, Math.abs(value) / params.mw) - .05 * Math.exp(-((value / .5) ** 2));
    }
  };
}
function sampleHeadGrid(head, detail) {
  const params = head.D;
  const columns = [10, 15, 23, 44][detail];
  const rowCounts = [[3, 2, 7, 4], [4, 3, 11, 6], [6, 6, 20, 8], [9, 11, 40, 13]][detail];
  const chinY = params.chinY + 2.2;
  const browY = 15.2;
  let originZ = skullCenter[2];
  for (; head.skull(0, chinY - .6, originZ) > -.7 && originZ < 6;) {
    originZ += .2;
  }
  const centerZ = value11 => mixBodyValue(originZ + .6, skullCenter[2], smoothBodyStep(chinY, chinY + 4.4, value11));
  const mouthRadius = findFrontSurfaceZ(head.skull, params.mw, params.my) - centerZ(params.my);
  const value = distributeByDensity(columns, 0, Math.PI, value11 => 1 + 2.6 * smoothBodyStep(1.25, .6, value11) + 1.4 * smoothBodyFalloff(value11, 0, .3), Math.atan2(params.mw, mouthRadius));
  const th = new Float64Array(2 * columns + 1);
  let corner = 0;
  for (let index = 0; index <= columns; index++) {
    th[columns + index] = value[index];
    th[columns - index] = -value[index];
    if (Math.abs(value[index] - Math.atan2(params.mw, mouthRadius)) < 1e-6) {
      corner = index;
    }
  }
  const value2 = rowCounts[0] + rowCounts[1] + rowCounts[2] + rowCounts[3] + 1;
  const items = new Float64Array(value2 + 1).fill(chinY);
  const float64Array = new Float64Array(value2 + 1);
  const float64Array2 = new Float64Array(value2 + 1);
  const slit = rowCounts[0] + rowCounts[1];
  const apply = value11 => Math.atan2(value11 - skullCenter[1], 8.6);
  const value3 = .006;
  const value4 = distributeByDensity(rowCounts[0], -1.25, 0, value11 => 1 + 2 * smoothBodyStep(-.7, -.2, value11));
  const value5 = distributeByDensity(rowCounts[1], chinY, params.my, value11 => 1 + 1.6 * smoothBodyStep(params.my - 2, params.my - .4, value11));
  const value6 = distributeByDensity(rowCounts[2], params.my, browY, value11 => 1 + 1.3 * smoothBodyStep(params.my + 1.6, params.my + .5, value11) + .7 * smoothBodyFalloff(value11, params.nw - .5, 1) + 1.1 * smoothBodyFalloff(value11, params.ey, 2.2));
  const value7 = distributeByDensity(rowCounts[3], 0, Math.PI / 2, () => 1);
  for (let index2 = 0; index2 <= rowCounts[0]; index2++) {
    float64Array[index2] = value4[index2];
    float64Array2[index2] = mixBodyValue(-1.15, apply(chinY), index2 / rowCounts[0]);
  }
  for (let index3 = 1; index3 <= rowCounts[1]; index3++) {
    const value8 = rowCounts[0] + index3;
    items[value8] = value5[index3];
    float64Array2[value8] = apply(value5[index3]);
  }
  items[slit] -= value3;
  for (let index4 = 0; index4 <= rowCounts[2]; index4++) {
    const value9 = slit + 1 + index4;
    items[value9] = value6[index4];
    float64Array2[value9] = apply(value6[index4]);
  }
  items[slit + 1] += value3;
  for (let index5 = 1; index5 <= rowCounts[3]; index5++) {
    const value10 = slit + 1 + rowCounts[2] + index5;
    items[value10] = browY;
    float64Array[value10] = value7[index5];
    float64Array2[value10] = mixBodyValue(apply(browY), Math.PI / 2, index5 / rowCounts[3]);
  }
  return {
    th,
    Y: items,
    F: float64Array,
    B: float64Array2,
    O: items.map(centerZ),
    slit,
    corner
  };
}
// Mirror the sampled half-head, refine normals near the nose and lips, then cut covered triangles and the mouth slit before lining the opening without an outline.
function* buildHeadSkin(mesh, head, detail, faceRect, isHiddenByHairOrHat) {
  mesh.unit = head.sc;
  const {
    D: params
  } = head;
  const {
    th: azimuths,
    Y: rowHeights,
    F: frontElevations,
    B: backElevations,
    O: rowDepths,
    slit: lowerLipRow,
    corner: mouthHalfColumns
  } = sampleHeadGrid(head, detail);
  const columns = azimuths.length - 1;
  const rows = rowHeights.length - 1;
  const stride = columns + 1;
  const middleColumn = columns / 2;
  const writeRay = (x, y, z) => {
    const azimuth = azimuths[middleColumn + y];
    const value = smoothBodyStep(1.5, 2.3, azimuth);
    const value2 = mixBodyValue(frontElevations[x], backElevations[x], value);
    const cosine = Math.cos(value2);
    z[0] = 0;
    z[1] = mixBodyValue(rowHeights[x], skullCenter[1], value);
    z[2] = mixBodyValue(rowDepths[x], skullCenter[2], value);
    z[3] = Math.sin(azimuth) * cosine;
    z[4] = Math.sin(value2);
    z[5] = Math.cos(azimuth) * cosine;
  };
  const useCraniumAtBack = value => (x, y, z) => (z < -2 ? head.cran : value)(x, y, z);
  const halfRadii = sampleSurfaceRadii(useCraniumAtBack(head.half), rows, middleColumn, writeRay, 9, 15, .006);
  const ray = new Float64Array(6);
  const headRange = mesh.grid(rows, columns, (x, y, z) => {
    const value = Math.abs(y - middleColumn);
    const value2 = halfRadii[x * (middleColumn + 1) + value];
    writeRay(x, value, ray);
    z[0] = (ray[0] + ray[3] * value2) * (y < middleColumn ? -1 : 1);
    z[1] = ray[1] + ray[4] * value2;
    z[2] = ray[2] + ray[5] * value2;
  });
  yield;
  const normals = mesh.nrm;
  const positions2 = mesh.pos;
  const fineNormalWeights = new Float32Array(headRange.v1 - headRange.v0);
  const normalStep = detail > 2 ? 2 : 1;
  const rowOf = value => Math.floor((value - headRange.v0) / stride);
  const relativeColumn = value => (value - headRange.v0) % stride - middleColumn;
  mesh.fieldNormals(headRange, useCraniumAtBack(head.form), .52, value => relativeColumn(value) >= 0 && relativeColumn(value) % normalStep === 0 && rowOf(value) % normalStep === 0);
  const averageNormal = (first, second) => {
    for (let index = first * 3; index < first * 3 + 3; index++) {
      normals[index] = (normals[index - second * 3] + normals[index + second * 3]) / 2;
    }
  };
  if (normalStep > 1) {
    for (const item of [false, true]) {
      mesh.each(headRange, value => {
        if (relativeColumn(value) >= 0) {
          if (item) {
            if (rowOf(value) % 2) {
              averageNormal(value, stride);
            }
          } else {
            if (rowOf(value) % 2 === 0 && relativeColumn(value) % 2) {
              averageNormal(value, 1);
            }
          }
        }
      });
    }
  }
  mesh.each(headRange, (x, y, z, w) => {
    if (relativeColumn(x) >= 0 && w > 3) {
      fineNormalWeights[x - headRange.v0] = Math.max(smoothBodyFalloff(y, 0, 2.6) * smoothBodyStep(params.ny - 2, params.ny - 1, z) * smoothBodyStep(params.ry + 1.3, params.ry - .7, z), .7 * smoothBodyFalloff(z, params.my, 1.6) * smoothBodyStep(params.mw + 1, params.mw - .5, y)) * smoothBodyStep(3, 6, w);
    }
  });
  yield;
  const coarseNormals = normals.slice(headRange.v0 * 3, headRange.v1 * 3);
  mesh.fieldNormals(headRange, head.form, .1, value => fineNormalWeights[value - headRange.v0] > .02);
  mesh.each(headRange, (x, y, z, w) => {
    if (relativeColumn(x) < 0) {
      return;
    }
    const value = x * 3;
    const value2 = value - headRange.v0 * 3;
    const value3 = (x - 2 * relativeColumn(x)) * 3;
    const value4 = fineNormalWeights[x - headRange.v0] > .02 ? fineNormalWeights[x - headRange.v0] : 0;
    const value5 = mixBodyValue(coarseNormals[value2], normals[value], value4);
    let result = mixBodyValue(coarseNormals[value2 + 1], normals[value + 1], value4);
    let result2 = mixBodyValue(coarseNormals[value2 + 2], normals[value + 2], value4);
    if (!detail && result < -.25 && w > 7 && z > params.my - 1) {
      result = -.25;
      result2 = Math.max(result2, .6);
    }
    const ratio = 1 / (Math.hypot(value5, result, result2) || 1);
    normals[value] = value5 * ratio;
    normals[value + 1] = normals[value3 + 1] = result * ratio;
    normals[value + 2] = normals[value3 + 2] = result2 * ratio;
    normals[value3] = value3 === value ? normals[value] : -normals[value];
  });
  yield;
  mesh.each(headRange, (x, y, z, w) => {
    positions2[x * 3] += faceBendOffset(params, z, w);
    if (frontElevations[rowOf(x)] === 0 && w > 2) {
      positions2[x * 3 + 1] += head.lips(y) * smoothBodyFalloff(rowHeights[rowOf(x)], params.my, 2.4);
    }
  });
  mesh.map(headRange, faceRect, (item2, index, item3, item4, item5) => {
    const azimuth = azimuths[(item2 - headRange.v0) % stride];
    const angle = Math.atan2(index - skullCenter[0], item4 - skullCenter[2]);
    item5[0] = ((Math.abs(azimuth) > 3 ? azimuth : angle) / (Math.PI * 2) + .5) * faceRect.w;
    item5[1] = clampBodyValue((item3 - faceTextureMinY) / (faceTextureMaxY - faceTextureMinY), 0, 1) * faceRect.h;
  });
  mesh.each(headRange, (x, y, z, w) => {
    const value = x * 4;
    mesh.aux[value] = smoothBodyStep(0, 2, w);
    mesh.aux[value + 1] = y;
    mesh.aux[value + 2] = frontElevations[rowOf(x)] === 0 && Math.abs(azimuths[(x - headRange.v0) % stride]) < 1.5 ? rowHeights[rowOf(x)] : z;
    mesh.srf[x * 3] = 0;
    mesh.ink[x] = .62 - .3 * smoothBodyStep(3, 8, w) + .14 * smoothBodyStep(8.6, 9.6, w);
    const value2 = smoothBodyStep(4.8, 3.8, Math.abs(y)) * smoothBodyStep(params.my + .5, params.my + 1.8, z) * smoothBodyStep(params.by + 2.2, params.by + 1, z) * smoothBodyStep(5, 6, w);
    if (value2 > 0) {
      mesh.ink[x] *= 1 - value2 * smoothBodyStep(.8, .25, head.cran(y, z, w));
    }
  });
  const covered = new Uint8Array(headRange.v1 - headRange.v0);
  const onMouthSlit = value => (rowOf(value) === lowerLipRow || rowOf(value) === lowerLipRow + 1) && Math.abs(relativeColumn(value)) <= mouthHalfColumns;
  mesh.each(headRange, (x, y, z, w) => {
    covered[x - headRange.v0] = isHiddenByHairOrHat(y, z, w) ? 1 : 0;
  });
  mesh.cull(headRange, value => covered[value - headRange.v0] === 1);
  mesh.cull(headRange, onMouthSlit);
  const savedHull = mesh.hull;
  mesh.hull = false;
  const firstLipVertex = headRange.v0 + lowerLipRow * stride + middleColumn - mouthHalfColumns;
  const liningProfile = [[0, 0], [0, 1], [stride, 1], [stride, 0]];
  const mouthLining = mesh.grid(3, mouthHalfColumns * 2, (x, y, z) => {
    const value = (firstLipVertex + y + liningProfile[x][0]) * 3;
    const ratio = (y - mouthHalfColumns) / mouthHalfColumns;
    const value2 = liningProfile[x][1] * (.12 + .75 * (1 - ratio * ratio));
    z[0] = positions2[value] * (1 - .05 * liningProfile[x][1]);
    z[1] = positions2[value + 1];
    z[2] = positions2[value + 2] - value2;
  });
  mesh.hull = savedHull;
  mesh.each(mouthLining, value => {
    const value2 = (value - mouthLining.v0) % (mouthHalfColumns * 2 + 1);
    const value3 = firstLipVertex + value2;
    mesh.nrm[value * 3] = 0;
    mesh.nrm[value * 3 + 1] = 0;
    mesh.nrm[value * 3 + 2] = 1;
    mesh.aux[value * 4] = 1;
    mesh.aux[value * 4 + 1] = mesh.pos[value3 * 3];
    mesh.aux[value * 4 + 2] = mesh.aux[(value - mouthLining.v0 < 2 * (mouthHalfColumns * 2 + 1) ? value3 : value3 + stride) * 4 + 2];
    mesh.aux[value * 4 + 3] = 1;
    mesh.ink[value] = 0;
    mesh.srf[value * 3] = 0;
  });
  return headRange;
}
const earTextureWidth = 4.8;
const earTextureHeight = 7.2;
const earTextureOrigin = [1.6, 3.6];
const earOutline = [[-.95, .9, 0], [-.85, 1.9, 0], [-.3, 2.7, 0], [.6, 3, 0], [1.45, 2.6, 0], [1.9, 1.65, 0], [1.92, .55, 0], [1.62, -.6, 0], [1.12, -1.6, 0], [.72, -2.45, 0], [.1, -3, 0], [-.52, -2.75, 0], [-.9, -1.95, 0], [-1.05, -1, 0], [-1.1, 0, 0]];
const earCrossSection = [[.8, -1], [1, -.12], [.98, .2], [.88, .26], [.77, -.06], [.68, -.12], [.56, .2], [.44, .06], [.33, -.55], [.15, -.72]];
const earProfileSteps = [[0, 1, 3, 6, 8], [0, 1, 3, 5, 6, 8], [0, 1, 2, 3, 5, 6, 7, 8], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]];
function buildEarMesh(mesh, head, detail, patch) {
  const {
    D: params
  } = head;
  const earScale = params.ear * mixBodyValue(1, .92, head.fem);
  const earY = 6.85 + 3 * earScale + params.earY;
  const earZ = -.95;
  const segments = [9, 13, 22, 36][detail];
  const sectionSteps = earProfileSteps[detail];
  const apply = value11 => {
    let result = 7;
    for (let index5 = 0; index5 < 12; index5++) {
      result -= head.skull(result, earY - .5, value11) * .9;
    }
    return result;
  };
  const value = apply(earZ + 1);
  const value2 = apply(earZ - 1.6);
  const value3 = .5 * params.out + (value2 - value) / 2.6;
  const value4 = sampleCatmullRom(earOutline.map(([item, item2]) => [item, item2 < -1 ? -1 + (item2 + 1) * mixBodyValue(1, params.lobe, .35) : item2, 0]), segments, true);
  const value5 = .25;
  const value6 = mesh.begin();
  const nv = mesh.nv;
  const lookup = new Map();
  const apply2 = (first, second) => {
    const [value11, value12] = value4[first];
    const value13 = second[0];
    const value14 = smoothBodyStep(-.1, -.9, value11);
    const value15 = smoothBodyStep(-1.5, -2.4, value12);
    const value16 = value5 - .3 * (1 - value13);
    const value17 = .1 - .35 * (1 - value13);
    const value18 = value16 + (value11 - value16) * value13;
    const value19 = value17 + (value12 - value17) * value13;
    const value20 = Math.max(0, value18 + 1.05) * value3;
    const value21 = second[1] > 0 && value13 > .7 ? 1 - .75 * value14 : 1;
    const value22 = .42 * smoothBodyFalloff(value13, .7, .4) * value14 * smoothBodyFalloff(value19, -.45, 1.1);
    const value23 = params.swell * smoothBodyFalloff(value19, 1.4, 2.6) * smoothBodyStep(.1, .6, value13) * smoothBodyStep(1.05, .85, value13);
    const value24 = second[1] === -1 ? -.5 : value20 + mixBodyValue(mixBodyValue(second[1] * value21, second[1] > 0 ? .12 : 0, value15 * (value13 > .4 ? 1 : 0)), .42 + .1 * Math.sin(first * 1.9), value23) + value22;
    const {
      lean
    } = params;
    const value25 = mesh.vtx(value - .12 + (second[1] === -1 ? Math.min(value20 * .35, .5) - .45 : value24) * 1, earY + (value19 * Math.cos(lean) - value18 * Math.sin(lean) * -.2) * earScale, earZ - (value18 + value19 * lean) * earScale);
    mesh.ink[value25] = .55;
    mesh.srf[value25 * 3] = 0;
    mesh.aux[value25 * 4 + 3] = value13 < .9 ? .5 : 0;
    lookup.set(value25, [value18 + earTextureOrigin[0], value19 + earTextureOrigin[1]]);
    return value25;
  };
  for (const sectionStep of sectionSteps) {
    for (let index = 0; index < segments; index++) {
      apply2(index, earCrossSection[sectionStep]);
    }
  }
  const value7 = apply2(0, [0, -.75]);
  for (let index2 = 0; index2 + 1 < sectionSteps.length; index2++) {
    for (let index3 = 0; index3 < segments; index3++) {
      const value8 = nv + index2 * segments + index3;
      const value9 = nv + index2 * segments + (index3 + 1) % segments;
      mesh.quad(value9, value8, value8 + segments, value9 + segments);
    }
  }
  const value10 = nv + (sectionSteps.length - 1) * segments;
  for (let index4 = 0; index4 < segments; index4++) {
    mesh.tri(value10 + (index4 + 1) % segments, value10 + index4, value7);
  }
  mesh.end(value6);
  mesh.meshNormals(value6);
  mesh.map(value6, patch, (item, index5, item2, item3, item4) => {
    const value11 = lookup.get(item);
    item4[0] = value11[0];
    item4[1] = value11[1];
  });
  return value6;
}

export { buildEarMesh, buildHeadSkin, createHeadFields, earTextureHeight, earTextureOrigin, earTextureWidth, faceTextureMaxY, faceTextureMinY, faceTextureWidth, sampleCatmullRom, skullCenter }
