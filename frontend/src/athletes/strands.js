// Hair mesh builder and strand textures. See issues 077.

import { Color } from 'three'
import { distanceToHairline, tintLightHair } from './hairline.js'
import { AppearanceRandom, bodyNoise3D, clampBodyValue, mixBodyValue, smoothBodyFalloff, smoothBodyStep, smoothFieldMaximum, unitBodyValue } from './fields.js'
import { athleteBoneIndex } from './skeleton.js'
import { fabricIndex } from './weave.js'
import { addScaledPoint, angleAroundAxis, crossPoints, mixPoints, normalizePoint, pointDistance, polylineLength, strandSampleFractions } from './vectors.js'
import { skullAzimuth } from './features.js'
import { reliefColor } from './seams.js'

const hairFullCircle = Math.PI * 2;
const strandTextureSpacing = 8;
// Fit hair and facial hair to the head field at the selected detail, compress strands beneath headwear and attach moving sections to spring bones.
class HairMeshBuilder {
  constructor(mesh, head, body, skeleton, springs, atlas, detail, rootColor, tipColor, seed, headwear2, coatClearance) {
    this.g = mesh;
    this.H = head;
    this.b = body;
    this.skel = skeleton;
    this.springs = springs;
    this.atlas = atlas;
    this.detail = detail;
    this.hat = headwear2;
    this.coat = coatClearance;
    this.cran = head.cran;
    const toRGB = value4 => {
      const color = new Color(value4);
      return [color.r, color.g, color.b];
    };
    this.root = toRGB(tintLightHair(rootColor));
    this.tip = tipColor ? toRGB(tipColor) : this.root;
    this.rnd = new AppearanceRandom(seed);
    mesh.pen = {
      ...mesh.pen,
      r: this.root[0],
      g: this.root[1],
      b: this.root[2],
      spec: .34,
      gloss: .55,
      skin: 0,
      ink: .85,
      bone: athleteBoneIndex.head,
      mat: fabricIndex.hair
    };
    mesh.pen.u = mesh.pen.v = 0;
  }
  cran;
  root;
  tip;
  rnd;
  rects = new Map();
  painted(key, width, height, density, paint) {
    let rect = this.rects.get(key);
    if (!rect) {
      this.rects.set(key, rect = this.atlas.rect(width, height, density, paint));
    }
    return rect;
  }
  get streak() {
    return this.painted("streak", .2, .2, 1200, paintHairStreaks);
  }
  get rope() {
    return this.painted("rope", .02, .36, 1400, paintHairRope);
  }
  get plait() {
    return this.painted("plait", .024, .36, 1400, paintHairPlait);
  }
  get curl() {
    return this.painted("curl", .13, .13, 1300, paintHairCurls);
  }
  get lock() {
    return this.painted("lock", .1, .13, 1100, paintHairLocks);
  }
  get nap() {
    return this.painted("nap", .12, .12, 1100, paintHairNap);
  }
  plain(outUV) {
    outUV[0] = this.streak.w * .985;
    outUV[1] = this.streak.h * .5;
  }
  across(phase) {
    return Math.abs((phase % 2 + 2) % 2 - 1) * this.streak.w * .955;
  }
  n(baseCount, minimum = 1) {
    return Math.max(minimum, Math.round(baseCount * [.5, .72, 1.2, 2][this.detail]));
  }
  over(azimuth, y) {
    return distanceToHairline(this.H, azimuth, y);
  }
  press(azimuth, y) {
    let retainedScale = 1;
    const {
      lid,
      band,
      bandH: bandHeight = 1.6
    } = this.hat;
    if (lid) {
      retainedScale *= smoothBodyStep(lid(azimuth) + .4, lid(azimuth) - 3.4, y);
    }
    if (band) {
      retainedScale *= mixBodyValue(.08, 1, smoothBodyStep(bandHeight * .7, bandHeight + 2.6, Math.abs(y - band(azimuth))));
    }
    return retainedScale;
  }
  tuck(point, azimuth) {
    const retainedScale = this.press(azimuth, point[1]);
    const cranium = this.cran;
    const step = .25;
    if (retainedScale >= 1) {
      return;
    }
    const targetDistance = mixBodyValue(.1, cranium(point[0], point[1], point[2]), retainedScale);
    for (let index16 = 0; index16 < 4; index16++) {
      const value4 = cranium(point[0], point[1], point[2]);
      const value5 = normalizePoint([cranium(point[0] + step, point[1], point[2]) - value4, cranium(point[0], point[1] + step, point[2]) - value4, cranium(point[0], point[1], point[2] + step) - value4]);
      for (let index17 = 0; index17 < 3; index17++) {
        point[index17] -= value5[index17] * (value4 - targetDistance);
      }
    }
  }
  hidden(azimuth, y) {
    return !!this.hat.lid && y > this.hat.lid(azimuth) + .7;
  }
  color(range, sampleColor) {
    const colors = this.g.col;
    const rootRGB = this.root;
    const tipRGB = this.tip;
    this.g.each(range, (x, y, z, w) => {
      const [value4, value5] = sampleColor(x, y, z, w);
      const value6 = unitBodyValue(value4);
      for (let index16 = 0; index16 < 3; index16++) {
        colors[x * 3 + index16] = mixBodyValue(rootRGB[index16], tipRGB[index16], value6) * value5;
      }
    });
  }
  whole(range, directionAt = (x, y, z) => [x, Math.max(y - 12, 0), z + 1.2], strength = 1) {
    const {
      pos: positions2,
      aux: faceAttributes,
      ink
    } = this.g;
    const {
      band
    } = this.hat;
    for (let index16 = range.v0; index16 < range.v1; index16++) {
      if (faceAttributes[index16 * 4] < 0) {
        continue;
      }
      const value4 = positions2[index16 * 3];
      const value5 = positions2[index16 * 3 + 1];
      const value6 = positions2[index16 * 3 + 2];
      const value7 = normalizePoint(directionAt(value4, value5, value6));
      const value8 = band ? this.press(skullAzimuth(value4, value6), value5) : 1;
      if (value8 < .99 && this.cran(value4, value5, value6) < 2) {
        ink[index16] *= smoothBodyStep(.72, .99, value8);
      }
      faceAttributes[index16 * 4] = -1;
      faceAttributes[index16 * 4 + 1] = value7[0] * strength;
      faceAttributes[index16 * 4 + 2] = value7[1] * strength;
      faceAttributes[index16 * 4 + 3] = value7[2] * strength;
      this.g.srf[index16 * 3] *= smoothBodyStep(.16, .6, value7[1] + .36 * (bodyNoise3D(40 + 7 * Math.atan2(value7[0], value7[2]), 5, 5) - .5));
    }
  }
  shell(options2) {
    const {
      g: mesh
    } = this;
    const rings = this.detail > 1 ? options2.rings : undefined;
    const softness = options2.soft ?? 1.7;
    const minLift = [.2, .15, .08, .05][this.detail];
    const columns = this.n(options2.cols ?? 38, 20);
    const rows = rings ? this.n(22) : this.n(options2.rows ?? 16, 9);
    const savedHull = mesh.hull;
    mesh.hull = savedHull && options2.ink !== false;
    const center = [0, 11.6, -.8];
    const minElevation = -.98;
    const lineOffset = options2.line ?? 0;
    const cosPole = Math.cos(options2.pole ?? 0);
    const sinPole = Math.sin(options2.pole ?? 0);
    const grooves = options2.grooves ? Math.min(options2.grooves, columns / 6) : 0;
    const flowTarget = options2.flow ?? [0, 9, -40];
    const flowAngle = angleAroundAxis(center, flowTarget);
    const angleAt = options2.sym ? (x, y, z) => flowAngle(Math.abs(x), y, z) : flowAngle;
    const stride = columns + 1;
    const surfaceData = new Float32Array((rows + 1) * stride * 2);
    const hairlineMargin = (x, y, z) => {
      let result2 = this.over(x, z) - lineOffset;
      if (options2.keep) {
        result2 = Math.min(result2, -options2.keep(x, z));
      }
      if (options2.keepX) {
        result2 = Math.min(result2, options2.keepX - Math.abs(y));
      }
      return result2;
    };
    let lastRadius = 8.6;
    const writePoint = (x, y, z) => {
      const ratio = x / rows;
      const value5 = (y / columns - .5) * hairFullCircle;
      const value6 = rings ? Math.PI / 2 - (rows - x) * rings[0] * (1 + .05 * Math.sin(value5 * 3) + .035 * Math.sin(value5 * 7 + 1)) : mixBodyValue(minElevation, Math.PI / 2, ratio * (1.12 - .12 * ratio));
      const cosine = Math.cos(value6);
      const value7 = Math.sin(value5) * cosine;
      const sine = Math.sin(value6);
      const value8 = Math.cos(value5) * cosine;
      const value9 = sine * cosPole + value8 * sinPole;
      const value10 = value8 * cosPole - sine * sinPole;
      if (!y) {
        lastRadius = 8.6;
      }
      let lastRadius2 = lastRadius;
      for (let index17 = y ? 3 : 7; index17 > 0; index17--) {
        lastRadius2 -= this.cran(center[0] + value7 * lastRadius2, center[1] + value9 * lastRadius2, center[2] + value10 * lastRadius2) * .92;
      }
      lastRadius = lastRadius2;
      const value11 = center[0] + value7 * lastRadius2;
      const value12 = center[1] + value9 * lastRadius2;
      const value13 = center[2] + value10 * lastRadius2;
      const value14 = skullAzimuth(value11, value13);
      const value15 = hairlineMargin(value14, value11, value12);
      const value16 = grooves ? Math.abs(Math.sin(angleAt(value11, value12, value13) * grooves)) : 1;
      const value17 = rings ? 1 - (rows - x) % 2 : grooves ? Math.pow(value16, .7) : 1;
      const value18 = smoothBodyStep(-.1, softness, value15);
      const value19 = minLift + value18 * Math.max(0, (options2.rise(value14, value12, value15, value11, value13) + (rings ? value17 * rings[1] : 0)) * this.press(value14, value12) * mixBodyValue(1, value17, options2.depth ?? .25) - minLift);
      surfaceData[(x * stride + y) * 2] = value15;
      surfaceData[(x * stride + y) * 2 + 1] = value17;
      z[0] = value11 + value7 * value19;
      z[1] = value12 + value9 * value19;
      z[2] = value13 + value10 * value19;
    };
    const shellRange = mesh.grid(rows, columns, writePoint);
    mesh.gridNormals(shellRange, rows, columns, true);
    for (let index16 = 0; index16 <= columns; index16++) {
      const value4 = (shellRange.v0 + rows * stride + index16) * 3;
      mesh.nrm[value4] = 0;
      mesh.nrm[value4 + 1] = cosPole;
      mesh.nrm[value4 + 2] = -sinPole;
    }
    if (options2.nap) {
      this.naps(shellRange);
    } else {
      mesh.map(shellRange, this.streak, (item26, index17, item27, item28, item29) => {
        item29[0] = this.across(angleAt(index17, item27, item28) * 2 / Math.PI);
        item29[1] = this.streak.h * unitBodyValue(Math.hypot((options2.sym ? Math.abs(index17) : index17) - flowTarget[0], item27 - flowTarget[1], item28 - flowTarget[2]) / 34);
      });
    }
    this.color(shellRange, (x, y, z) => {
      const value5 = (x - shellRange.v0) * 2;
      const value6 = surfaceData[value5];
      const value7 = smoothBodyStep(.2, 1.5, value6);
      return [options2.tips ? options2.tips(0, z, value6) : 0, mixBodyValue(1, mixBodyValue(.62, 1.05, surfaceData[value5 + 1]), value7) * (options2.tone ?? 1)];
    });
    const shine = options2.shine ?? 1;
    mesh.each(shellRange, (x, y, z, w) => {
      const value5 = surfaceData[(x - shellRange.v0) * 2 + 1];
      const value6 = surfaceData[(x - shellRange.v0) * 2];
      const value7 = angleAt(y, z, w);
      const value8 = shine * smoothBodyFalloff(z, 18.6 + Math.sin(value7 * 5) * .6 - Math.abs(y) * .22, 1.5) * smoothBodyStep(-6, 1, w) * smoothBodyStep(.25, .8, value5) * smoothBodyStep(.4, 1.6, value6);
      for (let index17 = 0; index17 < 3; index17++) {
        mesh.col[x * 3 + index17] += value8 * (.035 + this.root[index17] * .85);
      }
      mesh.srf[x * 3] = 0;
      mesh.ink[x] *= smoothBodyStep(.5, softness * .8 + .5, value6);
    });
    mesh.clip(shellRange, (x, y, z, w) => {
      const value5 = skullAzimuth(x, z);
      const value6 = w - shellRange.v0;
      let result2 = -(value6 < surfaceData.length / 2 ? surfaceData[value6 * 2] : hairlineMargin(value5, x, y));
      if (this.hat.lid) {
        result2 = Math.max(result2, y - this.hat.lid(value5) - .9);
      }
      return result2;
    }, stride);
    mesh.hull = savedHull;
    return shellRange;
  }
  naps(range) {
    const {
      g: mesh,
      nap: napRect
    } = this;
    const foldUV = value4 => Math.abs((value4 % 2 + 2) % 2 - 1) * .12;
    mesh.map(range, napRect, (item26, index16, item27, item28, item29) => {
      item29[0] = foldUV(skullAzimuth(index16, item28) * 1.45);
      item29[1] = foldUV((item27 + Math.hypot(index16, item28) * -.6) / 7.5);
    });
  }
  loft(path, rows, columns, outwardAt, writeSection) {
    const {
      g: mesh
    } = this;
    const lastPoint = path.length - 1;
    const normals = [];
    const binormals = [];
    const pathFractions = new Float32Array((rows + 1) * (columns + 1));
    const section = new Float64Array(3);
    for (let index16 = 0; index16 <= lastPoint; index16++) {
      const value4 = path[Math.max(0, index16 - 1)];
      const value5 = path[Math.min(lastPoint, index16 + 1)];
      const value6 = normalizePoint([value5[0] - value4[0], value5[1] - value4[1], value5[2] - value4[2]]);
      const value7 = outwardAt(path[index16], index16 / lastPoint);
      const apply3 = value9 => {
        const value10 = value9[0] * value6[0] + value9[1] * value6[1] + value9[2] * value6[2];
        return [value9[0] - value6[0] * value10, value9[1] - value6[1] * value10, value9[2] - value6[2] * value10];
      };
      let result2 = apply3(normalizePoint(value7));
      const distance = Math.hypot(...result2);
      const value8 = smoothBodyStep(.15, .5, distance);
      if (index16 && value8 < 1) {
        result2 = mixPoints(apply3(normals[index16 - 1]), normalizePoint(result2), value8);
      }
      result2 = normalizePoint(result2);
      normals.push(result2);
      binormals.push(crossPoints(value6, result2));
    }
    const {
      lid,
      band
    } = this.hat;
    const compression = lid || band ? path.map(item26 => this.cran(...item26) < 1.7 ? mixBodyValue(.25, 1, this.press(skullAzimuth(item26[0], item26[2]), item26[1])) : 1) : undefined;
    const range = mesh.grid(rows, columns, (x, y, z) => {
      writeSection(x, y % columns, section);
      const value9 = clampBodyValue(section[2] * lastPoint, 0, lastPoint - 1e-6);
      const rounded = Math.floor(value9);
      const value10 = value9 - rounded;
      const value11 = path[Math.max(0, rounded - 1)];
      const value12 = path[rounded];
      const value13 = path[rounded + 1];
      const value14 = path[Math.min(lastPoint, rounded + 2)];
      pathFractions[x * (columns + 1) + y] = section[2];
      const value15 = compression ? mixBodyValue(compression[rounded], compression[rounded + 1], value10) : 1;
      for (let index17 = 0; index17 < 3; index17++) {
        z[index17] = value12[index17] + .5 * value10 * (value13[index17] - value11[index17] + value10 * (2 * value11[index17] - 5 * value12[index17] + 4 * value13[index17] - value14[index17] + value10 * (3 * (value12[index17] - value13[index17]) + value14[index17] - value11[index17]))) + mixBodyValue(binormals[rounded][index17], binormals[rounded + 1][index17], value10) * section[0] + mixBodyValue(normals[rounded][index17], normals[rounded + 1][index17], value10) * section[1] * value15;
      }
    });
    mesh.gridNormals(range, rows, columns, true);
    return {
      r: range,
      t: pathFractions,
      N: normals
    };
  }
  clump(path, halfWidth, depth, options2 = {}) {
    const {
      g: mesh,
      rnd: random,
      detail
    } = this;
    const ridges = Math.max(1, options2.ridges ?? [1, 1, 2, 3][detail]);
    const backSegments = detail > 2 ? 2 : 1;
    const rows = options2.rows ?? [3, 5, 7, 12][detail];
    const frontSamples = 2 * ridges + 1;
    const columns = frontSamples + backSegments;
    const laidFlat = options2.merge || options2.laid;
    const widestAt = options2.belly ?? .36;
    const rootScale = options2.root ?? (laidFlat ? .2 : .5);
    const tipScale = options2.tip ?? .34;
    const items = [];
    const items2 = [];
    const items3 = [];
    const value4 = !options2.roll && !options2.even && !options2.spike;
    const tipOffset = value4 && !options2.laid ? halfWidth * random.range(.25, .75) * (random.next() < .5 ? 1 : -1) : 0;
    for (let index16 = 0; index16 < frontSamples; index16++) {
      const value5 = index16 / ridges - 1 + (value4 && index16 && index16 < frontSamples - 1 ? random.range(-.32, .32) / ridges : 0);
      const magnitude = Math.sqrt(1 - value5 * value5);
      items.push(value5);
      items2.push(index16 % 2 ? Math.max(.72, magnitude) : .58 * magnitude);
      items3.push(index16 % 2 ? random.range(.86, 1) : 0);
    }
    for (let index17 = 0; index17 < frontSamples; index17 += 2) {
      items3[index17] = Math.min(items3[index17 - 1] ?? 1, items3[index17 + 1] ?? 1) - (index17 === 0 || index17 === frontSamples - 1 ? .16 : .12);
    }
    for (let index18 = 1; index18 <= backSegments; index18++) {
      items.push(1 - 2 * index18 / (backSegments + 1));
      items2.push(-.28);
      items3.push(.84);
    }
    if (options2.even) {
      for (let index19 = 0; index19 < items3.length; index19++) {
        items3[index19] = mixBodyValue(1, items3[index19], .3);
      }
    }
    const tipFraction = value10 => (value10 - widestAt) / (1 - widestAt);
    const widthAt = value10 => value10 < widestAt ? mixBodyValue(rootScale, 1, Math.sin(value10 / widestAt * Math.PI * .5)) : mixBodyValue(tipScale, 1, options2.spike ? 1 - tipFraction(value10) : Math.pow(Math.cos(tipFraction(value10) * Math.PI * .5), .85));
    const depthAt = value10 => value10 < widestAt ? mixBodyValue(laidFlat ? .06 : .7, 1, Math.sin(value10 / widestAt * Math.PI * .5)) : options2.spike ? 1 - tipFraction(value10) : Math.sqrt(Math.max(0, 1 - Math.pow(tipFraction(value10), 2.3)));
    const outward = options2.out;
    const outwardAt = typeof outward == "function" ? outward : outward ? () => outward : value10 => [value10[0], Math.max((value10[1] - 11) * .9, 0), value10[2] + 1];
    const phase = random.next() * hairFullCircle;
    const pathSamples = options2.roll ? undefined : strandSampleFractions(path, rows);
    const bandScales = this.hat.band && path.map(item26 => this.cran(...item26) < 1.6 ? mixBodyValue(.2, 1, this.press(skullAzimuth(item26[0], item26[2]), item26[1])) : 1);
    const {
      r: range,
      t: pathFractions,
      N: normals
    } = this.loft(path, rows, columns, outwardAt, (x, y, z) => {
      const value10 = pathSamples ? pathSamples[x] : x / rows;
      const value11 = items[y] * halfWidth * widthAt(value10) + tipOffset * Math.max(0, tipFraction(value10)) ** 2;
      const value12 = items2[y] * depth * depthAt(value10) * (bandScales ? bandScales[Math.round(value10 * (path.length - 1))] : 1);
      const value13 = options2.roll ? phase + options2.roll * hairFullCircle * value10 : 0;
      z[0] = options2.roll ? value11 * Math.cos(value13) - value12 * Math.sin(value13) : value11;
      z[1] = options2.roll ? value11 * Math.sin(value13) + value12 * Math.cos(value13) : value12;
      z[2] = value10 * mixBodyValue(1, items3[y], value10 * value10);
    });
    const length = polylineLength(path);
    const stride = columns + 1;
    const columnOf = value10 => (value10 - range.v0) % stride % columns;
    const value6 = random.next() < .5 ? 0 : .5;
    const flipUV = random.next() < .5;
    const {
      lock: lockRect
    } = this;
    const metresPerUnit = this.H.sc;
    const normalBlend = options2.even ? .8 : options2.laid ? .5 : options2.roll ? 0 : .28;
    const lastPoint = path.length - 1;
    if (normalBlend) {
      for (let index20 = range.v0; index20 < range.v0 + (rows + 1) * stride; index20++) {
        if (columnOf(index20) < frontSamples) {
          const value7 = index20 * 3;
          const normal = normals[Math.min(lastPoint, Math.round(pathFractions[index20 - range.v0] * lastPoint))];
          const value8 = normalizePoint([mixBodyValue(mesh.nrm[value7], normal[0], normalBlend), mixBodyValue(mesh.nrm[value7 + 1], normal[1], normalBlend), mixBodyValue(mesh.nrm[value7 + 2], normal[2], normalBlend)]);
          mesh.nrm[value7] = value8[0];
          mesh.nrm[value7 + 1] = value8[1];
          mesh.nrm[value7 + 2] = value8[2];
        }
      }
    }
    for (let index21 = 0; index21 <= columns; index21++) {
      const value9 = (range.v0 + rows * stride + index21) * 3;
      for (let index22 = 0; index22 < 3; index22++) {
        mesh.nrm[value9 + index22] = mesh.nrm[value9 - stride * 3 + index22];
      }
    }
    mesh.map(range, lockRect, (item26, index23, item27, item28, item29) => {
      const ratio = (items[columnOf(item26)] + 1) / 2;
      item29[0] = lockRect.w * (value6 + mixBodyValue(.015, .485, flipUV ? 1 - ratio : ratio));
      item29[1] = lockRect.h * mixBodyValue(.01, .99, pathFractions[item26 - range.v0]);
    });
    const light = options2.light ?? 1;
    const shadow = options2.deep ?? .64;
    this.color(range, value10 => {
      const value11 = columnOf(value10);
      const pathFraction = pathFractions[value10 - range.v0];
      const value12 = value11 < frontSamples && value11 % 2 === 0;
      mesh.met[value10 * 3] = (items[value11] + 1) * halfWidth * metresPerUnit;
      mesh.met[value10 * 3 + 1] = pathFraction * length * metresPerUnit;
      mesh.srf[value10 * 3] = value11 < frontSamples ? options2.spike ? .05 : options2.laid ? .1 : .16 : 0;
      mesh.ink[value10] = (options2.ink ?? .5) * (laidFlat ? smoothBodyStep(.12, .5, pathFraction) : mixBodyValue(.55, 1, smoothBodyStep(0, .3, pathFraction))) * (options2.laid ? smoothBodyStep(1, .7, pathFraction) : 1);
      return [options2.tips ? options2.tips(pathFraction) : 0, light * mixBodyValue(shadow, 1.03, smoothBodyStep(0, .34, pathFraction)) * (value11 >= frontSamples ? .62 : value12 ? .8 : 1.05)];
    });
    if (options2.chain) {
      this.hang(range, options2.chain, value10 => pathFractions[value10 - range.v0] * length + (options2.from ?? 0));
    }
    return range;
  }
  *cloud(options2) {
    const {
      g: mesh
    } = this;
    const savedHull = mesh.hull;
    const fromDirection = normalizePoint(options2.from);
    const toDirection = normalizePoint(options2.to);
    const value4 = normalizePoint(addScaledPoint(fromDirection, toDirection));
    const value5 = normalizePoint(addScaledPoint(fromDirection, toDirection, -1));
    const value6 = crossPoints(value4, value5);
    const ratio = 1 / Math.tan(Math.acos(clampBodyValue(fromDirection[0] * value4[0] + fromDirection[1] * value4[1] + fromDirection[2] * value4[2], -1, 1)) / 2);
    const directionAt = (first, second) => {
      const value27 = 2 * Math.atan2(ratio * Math.sin(first / 2), Math.cos(first / 2));
      const value28 = Math.exp(second);
      const value29 = value28 * Math.cos(value27);
      const value30 = value28 * Math.sin(value27);
      const value31 = 1 - value29;
      const ratio4 = ratio / (value31 * value31 + value30 * value30);
      const value32 = ((1 + value29) * value31 - value30 * value30) * ratio4;
      const value33 = (value30 * value31 + (1 + value29) * value30) * ratio4;
      const value34 = value32 * value32 + value33 * value33;
      const ratio5 = 1 / (1 + value34);
      const value35 = 2 * value32 * ratio5;
      const value36 = 2 * value33 * ratio5;
      const value37 = (value34 - 1) * ratio5;
      return [value5[0] * value35 + value6[0] * value36 + value4[0] * value37, value5[1] * value35 + value6[1] * value36 + value4[1] * value37, value5[2] * value35 + value6[2] * value36 + value4[2] * value37];
    };
    const {
      rows,
      cols: columns
    } = options2;
    const [value7, value8] = options2.reach ?? [-1.35, 1.3];
    const halfArc = options2.arc / 360 * Math.PI;
    const stride = columns + 1;
    const vertexCount = (rows + 1) * stride;
    const heights = new Float32Array(vertexCount);
    const valleyWeights = new Float32Array(vertexCount);
    const positions2 = new Float32Array(vertexCount * 3);
    const lobes = options2.lobes.map(({
      p: item26,
      r: item27
    }) => {
      const value27 = addScaledPoint(item26, options2.c, -1);
      return {
        x: value27,
        q: value27[0] * value27[0] + value27[1] * value27[1] + value27[2] * value27[2] - item27 * item27
      };
    });
    const value9 = directionAt(Math.PI, 0);
    const value10 = addScaledPoint(directionAt(Math.PI + .01, 0), value9, -1);
    const value11 = addScaledPoint(directionAt(Math.PI, .01), value9, -1);
    const value12 = crossPoints(value10, value11);
    const flipWinding = value12[0] * value9[0] + value12[1] * value9[1] + value12[2] * value9[2] < 0;
    for (let index16 = 0; index16 < vertexCount; index16++) {
      const value13 = index16 % stride;
      const ratio2 = (index16 - value13) / stride;
      const value14 = directionAt(Math.PI + mixBodyValue(-halfArc, halfArc, value13 / columns), mixBodyValue(value7, value8, ratio2 / rows));
      const [value15, value16] = options2.ground(value14);
      if (index16 % 1200 === 1199) {
        yield;
      }
      let result2 = value15 + value16;
      let result22 = result2;
      let result3 = result2 - 9;
      for (const {
        x: lobe,
        q: lobe2
      } of lobes) {
        const value17 = value14[0] * lobe[0] + value14[1] * lobe[1] + value14[2] * lobe[2];
        const value18 = value17 * value17 - lobe2;
        if (value17 <= 0 || value18 <= 0) {
          continue;
        }
        const value19 = value17 + Math.sqrt(value18);
        result2 = smoothFieldMaximum(result2, value19, .55);
        if (value19 > result22) {
          result3 = result22;
          result22 = value19;
        } else {
          if (value19 > result3) {
            result3 = value19;
          }
        }
      }
      heights[index16] = result2 - value15;
      valleyWeights[index16] = 1 - unitBodyValue((result22 - result3) / 1.15);
      for (let index17 = 0; index17 < 3; index17++) {
        positions2[index16 * 3 + index17] = options2.c[index17] + value14[index17] * value15;
      }
    }
    if (this.detail < 2) {
      const value20 = heights.slice();
      for (let index18 = 0; index18 < vertexCount; index18++) {
        const value21 = index18 % stride;
        heights[index18] = Math.min(value20[index18], (value20[value21 ? index18 - 1 : index18] + value20[value21 < columns ? index18 + 1 : index18] + value20[index18 >= stride ? index18 - stride : index18] + value20[index18 < vertexCount - stride ? index18 + stride : index18]) / 4 + .45);
      }
    }
    for (let index19 = 0; index19 < vertexCount; index19++) {
      const value22 = normalizePoint([positions2[index19 * 3] - options2.c[0], positions2[index19 * 3 + 1] - options2.c[1], positions2[index19 * 3 + 2] - options2.c[2]]);
      for (let index20 = 0; index20 < 3; index20++) {
        positions2[index19 * 3 + index20] += value22[index20] * heights[index19];
      }
    }
    yield;
    mesh.hull = savedHull && !options2.under;
    const range = mesh.grid(rows, columns, (x, y, z) => {
      const value27 = (x * stride + y) * 3;
      z[0] = positions2[value27];
      z[1] = positions2[value27 + 1];
      z[2] = positions2[value27 + 2];
    }, flipWinding);
    mesh.gridNormals(range, rows, columns, false, flipWinding);
    mesh.each(range, (x, y, z, w) => {
      const value27 = x * 3;
      const value28 = normalizePoint([y - options2.c[0], z - options2.c[1], w - options2.c[2]]);
      const value29 = normalizePoint([mesh.nrm[value27] * .62 + value28[0] * .45, mesh.nrm[value27 + 1] * .62 + value28[1] * .45, mesh.nrm[value27 + 2] * .62 + value28[2] * .45]);
      mesh.nrm[value27] = value29[0];
      mesh.nrm[value27 + 1] = value29[1];
      mesh.nrm[value27 + 2] = value29[2];
    });
    const {
      curl: curlRect
    } = this;
    const columnLengths = new Float32Array(stride);
    const rowLengths = new Float32Array(rows + 1);
    const apply3 = value27 => Math.abs(value27 % 2 - 1);
    const vertexDistance = (first, second) => Math.hypot(mesh.pos[first * 3] - mesh.pos[second * 3], mesh.pos[first * 3 + 1] - mesh.pos[second * 3 + 1], mesh.pos[first * 3 + 2] - mesh.pos[second * 3 + 2]);
    for (let index21 = 0; index21 < vertexCount; index21++) {
      const value23 = index21 % stride;
      const ratio3 = (index21 - value23) / stride;
      const value24 = range.v0 + index21;
      if (value23) {
        columnLengths[value23] += vertexDistance(value24, value24 - 1) / (rows + 1);
      }
      if (ratio3) {
        rowLengths[ratio3] += vertexDistance(value24, value24 - stride) / stride;
      }
    }
    const apply4 = values2 => {
      const value27 = values2.length - 1;
      const float32Array = new Float32Array(value27 + 1);
      for (let index22 = 1; index22 <= value27; index22++) {
        values2[index22] += values2[index22 - 1];
      }
      const value28 = 1 + 2 * Math.max(1, Math.round((values2[value27] / strandTextureSpacing - 1) / 2));
      for (let index23 = 1, index24 = 0, index25 = 0; index23 <= value28; index23++, index24 = index25) {
        for (index25 = index23 < value28 ? index24 + 1 : value27; index23 < value28 && index25 < value27 - value28 + index23 && values2[index25] < values2[value27] * index23 / value28;) {
          index25++;
        }
        for (let index26 = index24; index26 <= index25; index26++) {
          float32Array[index26] = index23 - 1 + (values2[index26] - values2[index24]) / (values2[index25] - values2[index24] || 1);
        }
      }
      return float32Array;
    };
    const value25 = apply4(columnLengths);
    const value26 = apply4(rowLengths);
    mesh.map(range, curlRect, (item26, index22, item27, item28, item29) => {
      const value27 = item26 - range.v0;
      item29[0] = apply3(value25[value27 % stride]) * curlRect.w;
      item29[1] = apply3(value26[Math.floor(value27 / stride)]) * curlRect.h;
    });
    this.color(range, (x, y, z, w) => {
      const value27 = x - range.v0;
      mesh.srf[x * 3] = .05;
      mesh.ink[x] *= smoothBodyStep(.5, 1.5, heights[value27]);
      return [options2.tips ? options2.tips(y, z, w) : 0, mixBodyValue(1.06, .5, Math.pow(valleyWeights[value27], 1.3)) * mixBodyValue(.8, 1, smoothBodyStep(0, 1.6, heights[value27])) * (options2.under ?? 1)];
    });
    mesh.cull(range, value27 => heights[value27 - range.v0] < -.1);
    mesh.hull = savedHull;
    return range;
  }
  twist(path, radius, options2) {
    const {
      g: mesh,
      rnd: random
    } = this;
    const length = polylineLength(path);
    const desiredRows = length / options2.turn * [2, 3, 4, 6][this.detail];
    const rows = Math.max(3, Math.min([4, 6, options2.laid ? 15 : 10, 30][this.detail], Math.round(desiredRows)));
    const columns = [4, 4, 5, 6][this.detail];
    const matches = rows * options2.turn > 2.6 * length;
    const depthScale = matches ? mixBodyValue(.94, options2.flat ?? .66, smoothBodyStep(.55, .9, rows / desiredRows)) : .94;
    const phase = random.next() * hairFullCircle;
    const tipFraction = Math.min(.4, radius / length);
    const metresPerUnit = this.H.sc;
    const taper = value6 => (options2.shape ? options2.shape(value6) : 1) * (value6 > 1 - tipFraction ? Math.sqrt(Math.max(0, 1 - ((value6 - 1 + tipFraction) / tipFraction) ** 2)) : 1);
    const pathSamples = matches ? undefined : strandSampleFractions(path, rows - 1);
    const {
      r: range,
      t: pathFractions
    } = this.loft(path, rows, columns, value6 => [value6[0], (value6[1] - 11) * .9, value6[2] + 1], (x, y, z) => {
      const value6 = x === rows ? 1 : x === rows - 1 ? 1 - tipFraction * .4 : (pathSamples ? pathSamples[x] : x / (rows - 1)) * (1 - tipFraction * .4);
      const value7 = y / columns * hairFullCircle + Math.PI / 6;
      const value8 = matches ? phase + value6 * length * hairFullCircle / options2.turn : 0;
      const value9 = -Math.cos(value7) * radius * taper(value6);
      const value10 = Math.sin(value7) * radius * depthScale * taper(value6);
      z[0] = value9 * Math.cos(value8) - value10 * Math.sin(value8);
      z[1] = value9 * Math.sin(value8) + value10 * Math.cos(value8);
      z[2] = value6;
    });
    const useLock = depthScale < .8;
    const {
      rope: ropeRect,
      lock: lockRect
    } = this;
    const stride = columns + 1;
    for (let index16 = 0; index16 <= columns; index16++) {
      const value4 = (range.v0 + rows * stride + index16) * 3;
      const value5 = normalizePoint(addScaledPoint(path[path.length - 1], path[path.length - 2], -1));
      for (let index17 = 0; index17 < 3; index17++) {
        mesh.nrm[value4 + index17] = value5[index17];
      }
    }
    const apply3 = value6 => Math.abs((value6 - range.v0) % stride / columns * 2 - 1);
    if (useLock) {
      mesh.map(range, lockRect, (item26, index18, item27, item28, item29) => {
        item29[0] = lockRect.w * .5 * mixBodyValue(.05, .95, apply3(item26));
        item29[1] = lockRect.h * mixBodyValue(.05, .8, pathFractions[item26 - range.v0]);
      });
    } else {
      mesh.map(range, ropeRect, (item26, index18, item27, item28, item29) => {
        item29[0] = ropeRect.w * apply3(item26);
        item29[1] = clampBodyValue(pathFractions[item26 - range.v0] * length * (options2.laid ? .0135 : .0085), .002, .358);
      });
    }
    this.color(range, value6 => {
      const pathFraction = pathFractions[value6 - range.v0];
      const value7 = Math.abs(Math.sin((value6 - range.v0) % stride / columns * hairFullCircle + Math.PI / 6));
      mesh.met[value6 * 3] = apply3(value6) * radius * 3 * metresPerUnit;
      mesh.met[value6 * 3 + 1] = pathFraction * length * metresPerUnit;
      mesh.srf[value6 * 3] = .05;
      mesh.ink[value6] = (options2.ink ?? .5) * (options2.laid ? smoothBodyStep(.05, .3, pathFraction) : 1);
      return [options2.tips ? options2.tips(pathFraction) : 0, (options2.light ?? 1) * mixBodyValue(options2.laid ? 1 : .66, 1.03, smoothBodyStep(0, .3, pathFraction)) * (useLock ? mixBodyValue(1.06, .6, value7 * value7) : options2.laid ? mixBodyValue(.55, 1.05, smoothBodyStep(.05, .75, value7)) : 1)];
    });
    if (options2.chain) {
      this.hang(range, options2.chain, value6 => pathFractions[value6 - range.v0] * length + (options2.from ?? 0));
    }
    return range;
  }
  braid(path, radius, options2) {
    const {
      g: mesh
    } = this;
    const length = polylineLength(path);
    const linkLength = options2.link ?? radius * 1.2;
    const links = length / linkLength;
    const rows = Math.max(3, Math.min([5, 8, 14, 46][this.detail], Math.round(links * (this.detail > 2 ? 1.5 : 1))));
    const columns = [4, 4, 5, 6][this.detail];
    const weaveAmount = .26 * smoothBodyStep(.75, 1, rows / links);
    const tipFraction = Math.min(.3, radius * 1.4 / length);
    const metresPerUnit = this.H.sc;
    const {
      plait: plaitRect
    } = this;
    const stride = columns + 1;
    const taper = value4 => (options2.shape ? options2.shape(value4) : 1) * (value4 > 1 - tipFraction ? mixBodyValue(1, .35, (value4 - 1 + tipFraction) / tipFraction) : 1);
    const cosines = new Float32Array((rows + 1) * stride);
    const pathSamples = weaveAmount < .02 ? strandSampleFractions(path, rows) : undefined;
    const {
      r: range,
      t: pathFractions
    } = this.loft(path, rows, columns, value4 => [value4[0], (value4[1] - 11) * .9, value4[2] + 1], (x, y, z) => {
      const value4 = pathSamples ? pathSamples[x] : x / rows;
      const value5 = y / columns * hairFullCircle;
      const cosine = Math.cos(value5);
      const value6 = taper(value4);
      cosines[x * stride + y] = cosine;
      if (y === 0) {
        cosines[x * stride + columns] = 1;
      }
      z[0] = -cosine * radius * value6 * (1 + Math.sign(cosine) * weaveAmount * Math.cos(Math.PI * value4 * length / linkLength));
      z[1] = Math.sin(value5) * radius * .72 * value6;
      z[2] = value4;
    });
    mesh.map(range, plaitRect, (item26, index16, item27, item28, item29) => {
      const value4 = item26 - range.v0;
      item29[0] = plaitRect.w * (.5 - .49 * cosines[value4]);
      item29[1] = clampBodyValue(plaitRect.h - .0064 * (2 + pathFractions[value4] * length / linkLength), .001, .359);
    });
    this.color(range, value4 => {
      const pathFraction = pathFractions[value4 - range.v0];
      mesh.met[value4 * 3 + 1] = pathFraction * length * metresPerUnit;
      mesh.srf[value4 * 3] = .05;
      mesh.ink[value4] = (options2.ink ?? .5) * (options2.laid ? smoothBodyStep(0, .12, pathFraction) : 1);
      return [options2.tips ? options2.tips(pathFraction) : 0, (options2.light ?? 1) * mixBodyValue(options2.laid ? .95 : .7, 1.04, smoothBodyStep(0, .25, pathFraction)) * mixBodyValue(.86, 1, 1 - Math.abs(cosines[value4 - range.v0]) ** 3)];
    });
    if (options2.chain) {
      this.hang(range, options2.chain, value4 => pathFractions[value4 - range.v0] * length + (options2.from ?? 0));
    }
    return range;
  }
  cuff(path, fraction, radius, width, color, metal, chain, offset = 0) {
    const {
      g: mesh
    } = this;
    const savedPen = {
      ...mesh.pen
    };
    const [swatchU, swatchV] = this.atlas.swatch(color);
    const lastPoint = path.length - 1;
    const length = polylineLength(path);
    const margin = width * .55 * lastPoint / length;
    const center = clampBodyValue(fraction * lastPoint, margin, lastPoint - margin);
    const pointAtOffset = value4 => {
      const value5 = clampBodyValue(center + value4 * lastPoint / length, 0, lastPoint - 1e-6);
      const rounded = Math.floor(value5);
      return mixPoints(path[rounded], path[rounded + 1], value5 - rounded);
    };
    Object.assign(mesh.pen, {
      u: swatchU,
      v: swatchV,
      r: 1,
      g: 1,
      b: 1,
      spec: metal ? .9 : .2,
      gloss: metal ? .85 : .5,
      ink: .45,
      mat: metal ? fabricIndex.metal : fabricIndex.plain
    });
    const range = mesh.sweep([-1, -.72, .72, 1].map(item26 => pointAtOffset(item26 * width / 2)), value4 => {
      const value5 = radius * (value4 > .1 && value4 < .9 ? 1 : .86);
      return [value5, value5 * .92];
    }, this.n(5, 5), {
      up: normalizePoint([pointAtOffset(0)[0], .1, pointAtOffset(0)[2] + 1])
    });
    if (chain) {
      this.hang(range, chain, () => fraction * length + offset);
    }
    Object.assign(mesh.pen, savedPen);
  }
  ball(center, axis, radius, halfLength, brightness = .7, tipMix = 0) {
    const {
      g: mesh
    } = this;
    const direction = normalizePoint(axis);
    const rows = this.n(5, 4);
    const path = Array.from({
      length: rows + 1
    }, (first, second) => addScaledPoint(center, direction, -halfLength * Math.cos(Math.PI * second / rows)));
    const range = mesh.sweep(path, (first, second) => {
      const value4 = radius * Math.sin(Math.PI * second / rows);
      return [value4, value4];
    }, this.n(8, 6), {
      up: Math.abs(direction[1]) < .9 ? [0, 1, 0] : [0, 0, 1]
    });
    mesh.map(range, this.lock, (item26, index16, item27, item28, item29) => {
      item29[0] = this.lock.w * .25;
      item29[1] = this.lock.h * .5;
    });
    this.color(range, value4 => {
      mesh.srf[value4 * 3] = 0;
      mesh.ink[value4] = 0;
      return [tipMix, brightness];
    });
    return range;
  }
  fall(start, initialDirection, length, steps, options2 = {}) {
    const path = [start];
    const stepLength = length / steps;
    let direction = normalizePoint(initialDirection);
    let [currentX, currentY, currentZ] = start;
    const {
      sc: metresPerUnit,
      oy: originY
    } = this.H;
    const clearance = options2.off ?? .5;
    for (let index16 = 1; index16 <= steps; index16++) {
      const ratio = index16 / steps;
      direction = normalizePoint([direction[0] + (options2.pull?.[0] ?? 0) * stepLength, direction[1] - (options2.g ?? .12) * stepLength + (options2.pull?.[1] ?? 0) * stepLength, direction[2] + (options2.pull?.[2] ?? 0) * stepLength]);
      currentX += direction[0] * stepLength;
      currentY += direction[1] * stepLength;
      currentZ += direction[2] * stepLength;
      for (let index17 = 0; index17 < 2; index17++) {
        const value4 = this.cran(currentX, currentY, currentZ);
        const value5 = clearance * smoothBodyStep(0, .25, ratio);
        if (value4 < value5) {
          const value6 = this.cran(currentX + .2, currentY, currentZ) - value4;
          const value7 = this.cran(currentX, currentY + .2, currentZ) - value4;
          const value8 = this.cran(currentX, currentY, currentZ + .2) - value4;
          const ratio2 = (value5 - value4) / (Math.hypot(value6, value7, value8) || 1);
          currentX += value6 * ratio2;
          currentY += value7 * ratio2;
          currentZ += value8 * ratio2;
        }
        if (options2.body && currentY < 5) {
          const ratio3 = this.b.torso(currentX * metresPerUnit, currentY * metresPerUnit + originY, currentZ * metresPerUnit) / metresPerUnit;
          if (ratio3 < clearance + this.coat) {
            const apply3 = (x, y, z) => this.b.torso(x * metresPerUnit, y * metresPerUnit + originY, z * metresPerUnit) / metresPerUnit - ratio3;
            const value9 = apply3(currentX + .4, currentY, currentZ);
            const value10 = apply3(currentX, currentY + .4, currentZ);
            const value11 = apply3(currentX, currentY, currentZ + .4);
            const ratio4 = (clearance + this.coat - ratio3) / (Math.hypot(value9, value10, value11) || 1);
            currentX += value9 * ratio4;
            currentY += value10 * ratio4;
            currentZ += value11 * ratio4;
          }
        }
      }
      const value12 = path[index16 - 1];
      direction = normalizePoint([currentX - value12[0], currentY - value12[1], currentZ - value12[2]]);
      path.push([currentX, currentY, currentZ]);
    }
    for (let index18 = 0; index18 < 2; index18++) {
      for (let index19 = 1, index20 = path[0]; index19 < steps; index19++) {
        const value13 = path[index19];
        path[index19] = mixPoints(value13, mixPoints(index20, path[index19 + 1], .5), .5);
        index20 = value13;
      }
    }
    if (options2.curl) {
      for (let index21 = 1; index21 <= steps; index21++) {
        const ratio5 = index21 / steps;
        const value14 = (options2.phase ?? 0) + ratio5 * length * .9;
        const value15 = path[index21];
        const value16 = options2.curl * smoothBodyStep(0, .4, ratio5);
        path[index21] = [value15[0] + Math.cos(value14) * value16, value15[1], value15[2] + Math.sin(value14) * value16];
      }
    }
    return path;
  }
  chain(namePrefix, path, options2) {
    const {
      sc: metresPerUnit,
      oy: originY
    } = this.H;
    const toBindSpace = value4 => [value4[0] * metresPerUnit, value4[1] * metresPerUnit + originY, value4[2] * metresPerUnit];
    const bones = [];
    const distances = [0];
    let parent = options2.parent ?? athleteBoneIndex.head;
    for (let index16 = 0; index16 + 1 < path.length; index16++) {
      parent = this.skel.add(`${namePrefix}${index16}`, parent, toBindSpace(path[index16]));
      bones.push(parent);
      distances.push(distances[index16] + pointDistance(path[index16 + 1], path[index16]));
    }
    this.springs.add(bones, toBindSpace(path[path.length - 1]), {
      limit: 1.1,
      ...options2,
      radius: (options2.radius ?? .8) * metresPerUnit
    });
    return {
      bones,
      at: distances
    };
  }
  bounce(name, range, pivot, massOptions, influenceAt) {
    const {
      g: mesh
    } = this;
    const {
      sc: metresPerUnit,
      oy: originY
    } = this.H;
    const bone = this.skel.add(name, athleteBoneIndex.head, [pivot[0] * metresPerUnit, pivot[1] * metresPerUnit + originY, pivot[2] * metresPerUnit]);
    this.springs.mass(bone, massOptions);
    mesh.each(range, (x, y, z, w) => {
      const value4 = unitBodyValue(influenceAt(y, z, w, x));
      const value5 = x * 4;
      if (value4 > .004) {
        mesh.si[value5] = bone;
        mesh.sw[value5] = value4;
        mesh.si[value5 + 1] = athleteBoneIndex.head;
        mesh.sw[value5 + 1] = 1 - value4;
      }
    });
  }
  bell(namePrefix, range, angles, rootY, tipYAt, pointAt, options2, coordinatesOf) {
    const {
      g: mesh
    } = this;
    const {
      sc: metresPerUnit,
      oy: originY
    } = this.H;
    const toBindSpace = value4 => [value4[0] * metresPerUnit, value4[1] * metresPerUnit + originY, value4[2] * metresPerUnit];
    const count = angles.length;
    const angleStep = angles[1] - angles[0];
    const bones = angles.map((item26, index16) => this.skel.loose(`${namePrefix}${index16}`));
    this.springs.ring(bones, angles.map(item26 => ({
      root: toBindSpace(pointAt(item26, rootY)),
      tip: toBindSpace(pointAt(item26, tipYAt(item26))),
      out: [Math.sin(item26), 0, Math.cos(item26)]
    })), false, (x, y, z, w) => {
      w.fill(0);
      w[0] = athleteBoneIndex.head;
      w[1] = 1;
    }, options2);
    mesh.each(range, value4 => {
      const [value5, value6] = coordinatesOf(value4);
      const value7 = smoothBodyStep(0, .75, (rootY - value6) / (rootY - tipYAt(value5)));
      const value8 = clampBodyValue((value5 - angles[0]) / angleStep, 0, count - 1);
      const minValue = Math.min(count - 2, Math.floor(value8));
      const value9 = value4 * 4;
      if (value7 > .004) {
        mesh.si[value9] = bones[minValue];
        mesh.sw[value9] = value7 * (1 - value8 + minValue);
        mesh.si[value9 + 1] = bones[minValue + 1];
        mesh.sw[value9 + 1] = value7 * (value8 - minValue);
        mesh.si[value9 + 2] = athleteBoneIndex.head;
        mesh.sw[value9 + 2] = 1 - value7;
      }
    });
  }
  hang(range, chain, distanceOf) {
    const {
      g: mesh
    } = this;
    const boneCount = chain.bones.length;
    this.g.each(range, value4 => {
      const value5 = distanceOf(value4);
      let result2 = 0;
      for (; result2 < boneCount - 1 && value5 > chain.at[result2 + 1];) {
        result2++;
      }
      const value6 = unitBodyValue((value5 - chain.at[result2]) / (chain.at[result2 + 1] - chain.at[result2]));
      const value7 = value4 * 4;
      const value8 = result2 > 0 ? chain.bones[result2 - 1] : athleteBoneIndex.head;
      const value9 = (result2 ? .5 : 1) * (1 - value6) ** 2;
      const value10 = result2 < boneCount - 1 ? .5 * value6 * value6 : 0;
      mesh.si[value7] = chain.bones[result2];
      mesh.sw[value7] = 1 - value9 - value10;
      mesh.si[value7 + 1] = value8;
      mesh.sw[value7 + 1] = value9;
      mesh.si[value7 + 2] = result2 < boneCount - 1 ? chain.bones[result2 + 1] : 0;
      mesh.sw[value7 + 2] = value10;
      mesh.si[value7 + 3] = 0;
      mesh.sw[value7 + 3] = 0;
    });
  }
  drape(range, chains, coordinatesOf) {
    const {
      g: mesh
    } = this;
    this.g.each(range, value4 => {
      const value5 = coordinatesOf(value4);
      const value6 = value4 * 4;
      if (!value5) {
        return;
      }
      const [value52, value53] = value5;
      const minValue = Math.min(chains.length - 1, Math.floor(value53));
      const value7 = value53 - minValue;
      let result2 = 0;
      const apply3 = (first, second) => {
        mesh.si[value6 + result2] = first;
        mesh.sw[value6 + result2] = second;
        result2++;
      };
      for (const [item26, item27] of [[chains[minValue], 1 - value7], [chains[Math.min(chains.length - 1, minValue + 1)], value7]]) {
        const length = item26.bones.length;
        const apply4 = value9 => (item26.at[value9] + item26.at[value9 + 1]) / 2;
        let result3 = -1;
        for (; result3 < length - 1 && value52 > apply4(result3 + 1);) {
          result3++;
        }
        const value8 = result3 < 0 ? smoothBodyStep(0, 1, value52 / apply4(0)) : result3 < length - 1 ? (value52 - apply4(result3)) / (apply4(result3 + 1) - apply4(result3)) : 0;
        apply3(result3 < 0 ? athleteBoneIndex.head : item26.bones[result3], item27 * (1 - value8));
        apply3(item26.bones[Math.min(length - 1, result3 + 1)], item27 * value8);
      }
    });
  }
  scalp(azimuth, elevation, offset = 0) {
    const cosElevation = Math.cos(elevation);
    const direction = [Math.sin(azimuth) * cosElevation, Math.sin(elevation), Math.cos(azimuth) * cosElevation];
    const center = [0, 12.4, -1.2];
    let radius = 8.4;
    for (let index16 = 0; index16 < 7; index16++) {
      radius -= this.cran(center[0] + direction[0] * radius, center[1] + direction[1] * radius, center[2] + direction[2] * radius) * .92;
    }
    const point = [center[0] + direction[0] * (radius + offset), center[1] + direction[1] * (radius + offset), center[2] + direction[2] * (radius + offset)];
    const step = .25;
    const distance = this.cran(...point);
    return {
      p: point,
      n: normalizePoint([this.cran(point[0] + step, point[1], point[2]) - distance, this.cran(point[0], point[1] + step, point[2]) - distance, this.cran(point[0], point[1], point[2] + step) - distance])
    };
  }
  roots(count, options2 = {}) {
    const roots = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const minSin = Math.sin(options2.phMin ?? -.75);
    const maxSin = Math.sin(options2.phMax ?? 1.45);
    const candidates = Math.round(count * 1.5);
    for (let index16 = 0; index16 < candidates; index16++) {
      const value4 = mixBodyValue(maxSin, minSin, (index16 + .5) / candidates);
      const value5 = Math.asin(value4);
      const value6 = (index16 * goldenAngle % hairFullCircle + hairFullCircle) % hairFullCircle - Math.PI;
      const {
        p: value7,
        n: value8
      } = this.scalp(value6, value5);
      const th = skullAzimuth(value7[0], value7[2]);
      if (!(this.over(th, value7[1]) < (options2.inset ?? .5) || this.hidden(th, value7[1]) || options2.keep && !options2.keep(th, value7[1]))) {
        roots.push({
          p: value7,
          n: value8,
          th,
          y: value7[1]
        });
      }
    }
    return roots;
  }
  tie(center, axis, radius, thickness, color) {
    const {
      g: mesh
    } = this;
    const tieColor = new Color(color);
    const savedPen = {
      ...mesh.pen
    };
    Object.assign(mesh.pen, {
      r: tieColor.r,
      g: tieColor.g,
      b: tieColor.b,
      spec: .2,
      gloss: .4,
      ink: .7
    });
    const normal = normalizePoint(axis);
    const tangent = normalizePoint(Math.abs(normal[1]) < .9 ? crossPoints(normal, [0, 1, 0]) : crossPoints(normal, [1, 0, 0]));
    const bitangent = crossPoints(normal, tangent);
    const segments = this.n(14, 8);
    const path = [];
    for (let index16 = 0; index16 < segments; index16++) {
      const value4 = index16 / segments * hairFullCircle;
      path.push([center[0] + (tangent[0] * Math.cos(value4) + bitangent[0] * Math.sin(value4)) * radius, center[1] + (tangent[1] * Math.cos(value4) + bitangent[1] * Math.sin(value4)) * radius, center[2] + (tangent[2] * Math.cos(value4) + bitangent[2] * Math.sin(value4)) * radius]);
    }
    const range = mesh.sweep(path, () => [thickness * .55, thickness], 5, {
      closed: true,
      up: normal
    });
    mesh.map(range, this.streak, (item26, index17, item27, item28, item29) => this.plain(item29));
    Object.assign(mesh.pen, savedPen);
  }
}
const greyShade = intensity2 => {
  const channel = Math.round(255 * clampBodyValue(intensity2, 0, 1));
  return `rgb(${channel},${channel},${channel})`;
};
const fillHairPatch = (ctx, patch, intensity2) => {
  ctx.fillStyle = greyShade(intensity2);
  ctx.fillRect(-.01, -.01, patch.w + .02, patch.h + .02);
};
const makeStrandPainter = (colorCtx, reliefCtx) => (value, value2, value3, value4, value5, value6, value7, value8) => {
  const value9 = (value + value3) / 2 + value6;
  const ratio = (value2 + value4) / 2;
  for (const [item, item2] of [[colorCtx, greyShade(value7)], [reliefCtx, reliefColor(value8)]]) {
    item.fillStyle = item2;
    item.beginPath();
    item.moveTo(value - value5, value2);
    item.quadraticCurveTo(value9 - value5 * .7, ratio, value3, value4);
    item.quadraticCurveTo(value9 + value5 * .7, ratio, value + value5, value2);
    item.fill();
  }
};
function paintHairStreaks(colorCtx, patch, reliefCtx) {
  const random = new AppearanceRandom(41);
  const value = patch.w * .965;
  const value2 = 11;
  const ratio = value / value2;
  const strandPainter = makeStrandPainter(colorCtx, reliefCtx);
  fillHairPatch(colorCtx, patch, .97);
  for (let index = 0; index < 110; index++) {
    const value3 = random.range(0, value);
    const value4 = random.range(-.1, 1) * patch.h;
    strandPainter(value3, value4, value3 + random.range(-.3, .3) * ratio, value4 + random.range(.1, .3) * patch.h, ratio * .035, 0, .88, -.25);
  }
  for (let index2 = 0; index2 < value2; index2++) {
    for (let index3 = 0; index3 < 4; index3++) {
      if (random.next() < .22) {
        continue;
      }
      const value5 = (index2 + .5 + index3 % 2 * .5 + random.range(-.22, .22)) * ratio;
      const value6 = (index3 * .26 + random.range(-.09, .07)) * patch.h;
      const value7 = random.range(.2, .36) * patch.h;
      const value8 = random.range(-.4, .4) * ratio;
      const matches = random.next() < .5;
      const [value9, value10] = matches ? [value6 + value7, value6] : [value6, value6 + value7];
      strandPainter(value5, value9, value5 + value8 * .3, value10, ratio * random.range(.06, .11), value8, random.range(.6, .72), -.9);
      for (const item of [-1, 1]) {
        if (random.next() < .6) {
          strandPainter(value5 + item * ratio * .22, mixBodyValue(value9, value10, random.range(.05, .3)), value5 + item * ratio * .2 + value8 * .3, mixBodyValue(value9, value10, random.range(.6, .9)), ratio * .035, value8, .8, -.45);
        }
      }
    }
  }
  colorCtx.fillStyle = greyShade(.96);
  colorCtx.fillRect(value, -.01, patch.w - value + .01, patch.h + .02);
  reliefCtx.fillStyle = reliefColor(0);
  reliefCtx.fillRect(value, -.01, patch.w - value + .01, patch.h + .02);
}
function* paintHairCurls(colorCtx, patch, reliefCtx) {
  const random = new AppearanceRandom(23);
  const value = 11;
  const ratio = patch.w / value;
  const value2 = 14;
  fillHairPatch(colorCtx, patch, .68);
  reliefCtx.fillStyle = reliefColor(-1.6);
  reliefCtx.fillRect(-.01, -.01, patch.w + .02, patch.h + .02);
  colorCtx.lineCap = reliefCtx.lineCap = "round";
  const apply = (first, second) => Float64Array.from({
    length: 3 * (value2 + 1)
  }, (first2, second2) => {
    const value14 = mixBodyValue(first, second, Math.floor(second2 / 3) / value2);
    return [value14 - .5, Math.sin(value14 * hairFullCircle * .9), .5 * Math.pow(Math.sin(Math.PI * mixBodyValue(.06, .94, value14)), .6)][second2 % 3];
  });
  const value3 = apply(0, 1);
  const value4 = apply(.12, .88);
  const value5 = apply(.1, .9);
  const value6 = apply(.25, .7);
  const value7 = apply(.2, .75);
  const value8 = Array.from({
    length: value * value * 2
  }, (first, second) => ({
    x: (second % value + random.range(-.3, 1.3)) * ratio,
    y: (Math.floor(second / value) % value + random.range(-.3, 1.3)) * ratio,
    z: random.next()
  })).sort((left, right) => left.z - right.z);
  for (const [item, {
    x: item2,
    y: item3,
    z: item4
  }] of value8.entries()) {
    if (item % 60 === 59) {
      yield;
    }
    const value9 = random.range(-1.15, 1.15) + (random.next() < .5 ? 0 : Math.PI);
    const value10 = ratio * random.range(1.5, 2.7);
    const value11 = ratio * random.range(.42, .72);
    const value12 = random.range(.35, .8) * (random.next() < .5 ? 1 : -1);
    const sine = Math.sin(value9);
    const cosine = Math.cos(value9);
    const value13 = mixBodyValue(.86, 1, item4);
    const apply2 = (drawing, fillStyle, value14, value15, value16 = value3) => {
      drawing.fillStyle = fillStyle;
      drawing.beginPath();
      for (let index = 0; index < 2 * (value2 + 1); index++) {
        const value17 = 3 * (index > value2 ? 2 * value2 + 1 - index : index);
        const value18 = value16[value17] * value10;
        const value19 = (value16[value17 + 1] * value12 * 1.15 + (index > value2 ? value15 : value14) * value16[value17 + 2]) * value11;
        drawing.lineTo(item2 + cosine * value19 + sine * value18, item3 - sine * value19 + cosine * value18);
      }
      drawing.fill();
    };
    apply2(colorCtx, greyShade(.62), -1.3, 1.3);
    apply2(colorCtx, greyShade(.93 * value13), -1, 1);
    apply2(colorCtx, greyShade(value13), -.75, -.15, value4);
    apply2(colorCtx, greyShade(.78 * value13), .52, .72, value5);
    apply2(colorCtx, greyShade(.86 * value13), .02, .14, value6);
    apply2(reliefCtx, reliefColor(-1.4), -1.35, 1.35);
    apply2(reliefCtx, reliefColor(.1), -1, 1);
    apply2(reliefCtx, reliefColor(1.1), -.72, .6);
    apply2(reliefCtx, reliefColor(.5), .02, .16, value7);
  }
}
function paintHairLocks(colorCtx, patch, reliefCtx) {
  const random = new AppearanceRandom(17);
  const {
    h: patch2
  } = patch;
  const ratio = patch.w / 2;
  const strandPainter = makeStrandPainter(colorCtx, reliefCtx);
  fillHairPatch(colorCtx, patch, .99);
  for (const item of [0, ratio]) {
    for (let index = 0; index < 9; index++) {
      const value = item + ratio * (index + random.range(.2, .8)) / 9;
      strandPainter(value, patch2 * 1.02, value + ratio * random.range(-.05, .05), patch2 * (1 - random.range(.2, .66)), ratio * random.range(.012, .03), ratio * random.range(-.04, .04), random.range(.56, .74), -.8);
    }
    for (let index2 = 0; index2 < 8; index2++) {
      const value2 = item + ratio * (index2 + random.range(.2, .8)) / 8;
      strandPainter(value2, -.02 * patch2, value2 + ratio * random.range(-.06, .06), patch2 * random.range(.14, .42), ratio * random.range(.012, .03), ratio * random.range(-.05, .05), random.range(.6, .78), -.7);
    }
    for (let index3 = 0; index3 < 4; index3++) {
      const value3 = item + ratio * random.range(.1, .9);
      const value4 = patch2 * random.range(.35, .6);
      strandPainter(value3, value4, value3 + ratio * random.range(-.05, .05), value4 - patch2 * random.range(.15, .3), ratio * .01, 0, .84, -.35);
    }
  }
}
function paintHairNap(colorCtx, patch, reliefCtx) {
  const random = new AppearanceRandom(5);
  fillHairPatch(colorCtx, patch, .95);
  for (let index = 0; index < 1500; index++) {
    const value = random.range(0, patch.w);
    const value2 = random.range(0, patch.h);
    const value3 = random.range(7e-4, .0013);
    const matches = random.next() < .5;
    colorCtx.fillStyle = greyShade(matches ? 1 : .76);
    reliefCtx.fillStyle = reliefColor(matches ? .55 : -.5);
    for (const item of [colorCtx, reliefCtx]) {
      item.beginPath();
      item.ellipse(value, value2, value3, value3 * 1.5, random.next() * 3, 0, 7);
      item.fill();
    }
  }
}
function paintHairRope(colorCtx, patch, reliefCtx) {
  const apply = (drawing, fillStyle, value, value2, value3) => {
    drawing.fillStyle = fillStyle;
    drawing.beginPath();
    drawing.moveTo(-.002, value + value2);
    drawing.lineTo(patch.w + .002, value + value2 + .0095);
    drawing.lineTo(patch.w + .002, value + value3 + .0095);
    drawing.lineTo(-.002, value + value3);
    drawing.fill();
  };
  fillHairPatch(colorCtx, patch, .98);
  for (let index = -.027; index < patch.h + .02; index += .0135) {
    apply(colorCtx, greyShade(.86), index, .0022, .005);
    apply(colorCtx, greyShade(.6), index, 0, .0024);
    apply(reliefCtx, reliefColor(.5), index, .0035, .013);
    apply(reliefCtx, reliefColor(1.1), index, .0055, .0105);
    apply(reliefCtx, reliefColor(-1.4), index, 0, .0024);
    for (const item of [.006, .0085, .0105]) {
      apply(colorCtx, greyShade(.86), index, item, item + 6e-4);
      apply(reliefCtx, reliefColor(.6), index, item, item + 6e-4);
    }
  }
}
function paintHairPlait(colorCtx, patch, reliefCtx) {
  const value = patch.w;
  const value2 = .0064;
  fillHairPatch(colorCtx, patch, .5);
  reliefCtx.fillStyle = reliefColor(-1.5);
  reliefCtx.fillRect(-.01, -.01, value + .02, patch.h + .02);
  for (let index = -2; index * value2 < patch.h + .02; index++) {
    const value3 = index % 2 ? 1 : -1;
    const value4 = value * (.5 + value3 * .23);
    const value5 = index * value2;
    for (const item of [colorCtx, reliefCtx]) {
      item.save();
      item.translate(value4, value5);
      item.rotate(value3 * .72);
      const apply = (fillStyle, y, z, w = 0) => {
        item.fillStyle = fillStyle;
        item.beginPath();
        item.ellipse(0, w, y, z, 0, 0, 7);
        item.fill();
      };
      if (item === colorCtx) {
        apply(greyShade(.5), value * .44, value2 * .98);
        apply(greyShade(.99), value * .41, value2 * .8);
        for (const item2 of [-.36, 0, .36]) {
          apply(greyShade(.8), value * .3, value2 * .05, item2 * value2);
        }
      } else {
        apply(reliefColor(-1.5), value * .44, value2 * .98);
        apply(reliefColor(.1), value * .41, value2 * .82);
        apply(reliefColor(.9), value * .35, value2 * .56);
        for (const item3 of [-.36, 0, .36]) {
          apply(reliefColor(.3), value * .3, value2 * .06, item3 * value2);
        }
      }
      item.restore();
    }
  }
}

export { HairMeshBuilder }
