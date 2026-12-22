// Drape garments over the body and attach weighted panels to the rig. See issues 075.

import { AppearanceRandom, clampBodyValue, distributeByDensity, mixBodyValue, sampleSurfaceRadii, smoothBodyFalloff, smoothBodyStep, smoothFieldMinimum, unitBodyValue } from './fields.js'
import { fabricIndex } from './weave.js'
import { torsoAzimuth } from './neck.js'
import { bodyFullTurn } from './torso.js'
import { GarmentFoldField, applyGarmentFolds, buildGarmentFlex, paintBendShadows, paintFoldShadows } from './folds.js'
import { gatheredFolds, writeElbowFlex, writeTorsoFlex } from './shirt-folds.js'
import { foldStyles } from './fabric.js'
import { makeShoulderBlend, makeShoulderField, shoulderArmShift } from './body.js'
import { limbWeightFraction } from './mesh.js'
import { bindArmAngle, bindLegAngle } from './rig.js'
import { athleteBoneIndex, helperBoneIndex, mirrorBoneIndex } from './skeleton.js'
import { Vector3 } from 'three'

const armholeClearanceFactor = .012;
const sleeveRipple = angle => 1 - Math.pow(Math.abs(Math.sin(angle)), .62);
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
  dye(color, specular = 0, gloss = .3, ink = 1, material = fabricIndex.plain) {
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
      for (const item26 of [.3, .38, .46, .54]) {
        result9 = Math.max(result9, trunk.r(item26, value31));
      }
      return mixBodyValue(result9, trunk.r(.4, value31), smoothBodyStep(.55, .85, Math.abs(Math.sin(value31))));
    };
    const tuckAt = cut.tuck ?? (() => 0);
    const hemBlend = (x, y, z) => Math.max(cut.rib ? smoothBodyStep(y + cut.rib, y + cut.rib * .72, z) : 0, cut.tuck ? tuckAt(x) * smoothBodyStep(y + .062, y + .036, z) : 0);
    const beltBlend = value31 => cut.belt ? Math.min(1, 1.3 * smoothBodyFalloff(value31, cut.belt.t, .055)) : 0;
    for (let index16 = 0; index16 <= columns; index16++) {
      const value4 = torsoAzimuth(index16 % columns, columns);
      const value5 = cut.top(value4);
      const value6 = cut.hem(value4);
      const value7 = upperRadius(value4);
      let result2 = 0;
      let result3 = 0;
      let rows2 = rows;
      for (let index17 = rows; index17 >= 0; index17--) {
        const value8 = index17 * stride + index16;
        const value9 = levels[value8] = mixBodyValue(value6, value5, index17 / rows);
        trunk.ray(value9, value4, ray);
        const value10 = Math.asin(ray[4]);
        const cosine = Math.cos(value10);
        const ratio = cut.ease(value9, value4) / mixBodyValue(1, .72, smoothBodyStep(.2, .8, value10) * Math.abs(Math.sin(value4)));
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
          radii[value16] += Math.max(0, mixBodyValue(value13, value14, (level3 - level) / (level2 - level)) - radii[value16]) * value15;
        }
        const value17 = hemBlend(value4, value6, level3);
        const value18 = beltBlend(level3);
        if (value17 > 0) {
          radii[value16] = mixBodyValue(radii[value16], trunk.r(level3, value4) + (cut.rib ? .007 : mixBodyValue(-.004, .0058, smoothBodyStep(value6 + .014, value6 + .033, level3))) * height, value17);
        }
        if (value18 > .01) {
          radii[value16] = mixBodyValue(radii[value16], trunk.r(level3, value4) + cut.belt.ease, value18);
        }
      }
    }
    const arc = new Float32Array(stride);
    {
      let result5 = 0;
      let result6 = 0;
      for (let index19 = 0; index19 <= columns; index19++) {
        const value19 = torsoAzimuth(index19, columns);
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
      const value23 = torsoAzimuth(index20, columns);
      minV = Math.min(minV, trunk.v(cut.hem(value23)));
      maxV = Math.max(maxV, trunk.v(cut.top(value23)));
    }
    const padding = .004;
    const atlasHeight = maxV - minV + padding * 2;
    const vAt = value31 => trunk.v(value31) - minV + padding;
    const sampleGrid = (value31, value32, value33, value34, value35) => {
      const value36 = ((value34 + Math.PI / 2) / bodyFullTurn % 1 + 1) % 1 * columns;
      const minValue2 = Math.min(columns - 1, Math.floor(value36));
      const value37 = value36 - minValue2;
      const value38 = cut.hem(value34);
      const value39 = unitBodyValue((value33 - value38) / (cut.top(value34) - value38)) * rows;
      const minValue3 = Math.min(rows - 1, Math.floor(value39));
      const value40 = (minValue3 * stride + minValue2) * value32 + value35;
      const value41 = value40 + stride * value32;
      return mixBodyValue(mixBodyValue(value31[value40], value31[value40 + value32], value37), mixBodyValue(value31[value41], value31[value41 + value32], value37), value39 - minValue3);
    };
    const uAt = value31 => {
      const value32 = ((value31 + Math.PI / 2) / bodyFullTurn % 1 + 1) % 1 * columns;
      const minValue2 = Math.min(columns - 1, Math.floor(value32));
      return mixBodyValue(arc[minValue2], arc[minValue2 + 1], value32 - minValue2);
    };
    const shirt = mesh.grid(rows, columns, (x, y, z) => {
      const value31 = x * stride + y;
      trunk.ray(levels[value31], torsoAzimuth(y, columns), ray);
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
      at: (first, second) => [uAt(first) + width * Math.floor((first + Math.PI / 2) / bodyFullTurn), vAt(second)],
      rnd: random,
      hem: cut.hem
    };
    const folds = new GarmentFoldField(typeof cut.folds == "function" ? cut.folds(foldLayout) : gatheredFolds(foldLayout.at, foldStyles.cotton, random, height / 1.93, frontNeck, frontHem, cut.folds ?? 1), width, .9 * Math.max(width / columns, atlasHeight / rows));
    const bends = cut.bends && new GarmentFoldField(cut.bends(foldLayout), width, .9 * Math.max(width / columns, atlasHeight / rows));
    const rect = this.atlas.rect(width, atlasHeight, density, (x, y, z) => {
      paint(x, y, surface, z);
      paintFoldShadows(x, z, y, folds.folds, cut.drawn);
      if (bends) {
        paintBendShadows(z, y, bends.folds);
      }
    });
    mesh.gridNormals(shirt, rows, columns, true);
    const writeUV = (first, second) => {
      second[0] = arc[first % stride];
      second[1] = vAt(levels[first]);
    };
    mesh.map(shirt, rect, (item26, index24, item27, item28, item29) => writeUV(item26 - shirt.v0, item29));
    mesh.tint(shirt, (x, y, z, w) => mixBodyValue(.9, 1.03, smoothBodyStep(-.05, .7, levels[w - shirt.v0])));
    yield;
    if (cut.arm) {
      const value24 = surface.joint = this.shoulder(cut, cut.arm);
      this.melt(shirt, value24, value24.arm);
      yield;
    }
    const displacements = applyGarmentFolds(mesh, shirt, rows, columns, width, folds, writeUV, value31 => {
      const level4 = levels[value31];
      const value32 = torsoAzimuth(value31 % stride, columns);
      return (1 - .92 * hemBlend(value32, cut.hem(value32), level4)) * (1 - .7 * beltBlend(level4)) * mixBodyValue(.2, 1, smoothBodyStep(0, .07, cut.top(value32) - level4)) * (cut.calm?.(level4, value32) ?? 1);
    }, value31 => cut.rib ? 0 : .6 * smoothBodyStep(.26, -.02, levels[value31]));
    for (let index21 = 0; index21 < vertexCount; index21++) {
      radii[index21] += displacements[index21];
    }
    positions2 = mesh.pos.slice(shirt.v0 * 3, (shirt.v0 + vertexCount) * 3);
    if (bends) {
      yield;
      const value25 = surface.joint?.sewn ? surface.joint : null;
      yield* buildGarmentFlex(mesh, shirt, rows, columns, width, displacements, writeUV, {
        cloth: bends,
        body: this.swell(weigh, !!cut.arm),
        at: (first, second) => {
          const level4 = levels[first];
          const value31 = torsoAzimuth(first % stride, columns);
          const value32 = first * 3;
          const value33 = positions2[value32];
          const value34 = positions2[value32 + 1];
          const value35 = positions2[value32 + 2];
          const value36 = cut.hem(value31);
          const value37 = (1 - hemBlend(value31, value36, level4)) * (1 - beltBlend(level4)) * (cut.calm?.(level4, value31) ?? 1) * smoothBodyStep(0, .09, cut.top(value31) - level4) * smoothBodyStep(0, -.035 * height, Math.max(cut.hole?.(value33, value34, value35) ?? -1, cut.open?.(value33, value34, value35) ?? -1, value25 ? value25.seam(value33, value34, value35) : -1));
          writeTorsoFlex(value31, level4, value36, second);
          second[1] *= value37;
          second[2] = mixBodyValue(1, second[2], value37);
          second[4] *= cut.hang && !tuckAt(value31) ? height / 1.9 : 0;
        }
      });
    }
    if (cut.tuck) {
      for (let index22 = 0; index22 < vertexCount; index22++) {
        const value26 = torsoAzimuth(index22 % stride, columns);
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
      const bones = this.panels("hem", angles, (x, y, z) => restPoint(mixBodyValue(from, cut.hem(y), x), y, z), weigh, hang, shape, undefined, undefined, true);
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
    const shoulderField = makeShoulderField(this.b);
    const shoulderBlend = makeShoulderBlend(this.b, .3);
    return (x, y, z, target) => {
      const value4 = shoulderField(x, y, z, target, true);
      if (Math.abs(value4) < 5e-4 && !includeShoulder) {
        return 0;
      }
      weigh(x, y, z, float32Array);
      const value5 = value4 * (target[4] ? 1 - limbWeightFraction(float32Array) : limbWeightFraction(float32Array));
      const value6 = includeShoulder ? shoulderBlend(x, y, z, float32Array, float64Array2) : 0;
      if (value6 < .004) {
        return value5;
      }
      const value7 = shoulderArmShift(this.b.work(x, y, z, target, true), target) * limbWeightFraction(float32Array);
      const value8 = shoulderField(x, y, z, float64Array3) * (1 - limbWeightFraction(float32Array));
      const value9 = float64Array3[4] ? smoothBodyStep(.1, .6, value6 / (value6 + Math.abs(value8))) : 1;
      target.set(float64Array2);
      target[2] = value7 / value6;
      target[4] = 2;
      if (value9 === 1) {
        return value6;
      }
      const value10 = mixBodyValue(value8 * float64Array3[0], value6 * float64Array2[0], value9);
      const value11 = mixBodyValue(value8 * float64Array3[1], value6 * float64Array2[1], value9);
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
      whole: (x, y, z) => smoothFieldMinimum(trunk2(x, y, z), arm(x, y, z), blendRadius),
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
      this.settle(x, joint.whole, smoothBodyStep(joint.k * 1.1, joint.k * .7, value6));
      value4.ink[x] *= 1 - smoothBodyStep(1.2 * joint.k, .3 * joint.k, value6) * smoothBodyStep(.35, -.1, value4.nrm[x * 3 + 1]);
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
    result2 = mixBodyValue(nrm[value4], result2, strength);
    result3 = mixBodyValue(nrm[value4 + 1], result3, strength);
    result4 = mixBodyValue(nrm[value4 + 2], result4, strength);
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
    const sleeveRing = this.ring(cutEdges, vertexOffset, side).map(item28 => item28[0]);
    const sleeveCount = sleeveRing.length;
    if (sleeveCount < 3) {
      return;
    }
    let centerY = 0;
    let centerZ = 0;
    for (const item26 of sleeveRing) {
      centerY += mesh.pos[item26 * 3 + 1] / sleeveCount;
      centerZ += mesh.pos[item26 * 3 + 2] / sleeveCount;
    }
    const apply3 = value13 => mesh.pos[value13 * 3 + 1] - centerY;
    const apply4 = value13 => mesh.pos[value13 * 3 + 2] - centerZ;
    const apply5 = value13 => Math.atan2(Math.sin(value13), Math.cos(value13));
    const v0 = mesh.nv;
    const armhole = this.armhole(shirt, sleeveRing.map(item28 => [Math.atan2(apply4(item28), apply3(item28)), Math.hypot(apply3(item28), apply4(item28)) + armholeClearanceFactor * value4.h, Math.abs(mesh.pos[item28 * 3])]), centerY, centerZ, side);
    const holeCount = armhole.length;
    if (holeCount < 3) {
      return;
    }
    const winding = values2 => Math.sign(values2.reduce((x, y, z) => x + apply3(y) * apply4(values2[(z + 1) % values2.length]) - apply3(values2[(z + 1) % values2.length]) * apply4(y), 0));
    const value5 = winding(armhole.map(item28 => item28[0]));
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
      return [...value13, value13[0]].map(item28 => value62 += apply5(apply6(item28) - value62));
    };
    const holeAngles = apply7(armhole.map(item28 => item28[0]));
    const sleeveAngles = apply7(orderedSleeve);
    const sleeveUV = orderedSleeve.map(item28 => {
      const [value13, value14] = this.trunk.where(mesh.pos[item28 * 3], mesh.pos[item28 * 3 + 1], mesh.pos[item28 * 3 + 2]);
      return [shirt.u(value14), clampBodyValue(shirt.v(value13), 0, shirt.H)];
    });
    for (const [item27] of sleeveUV) {
      shirt.flank = Math.max(shirt.flank, side > 0 ? Math.abs(item27 - shirt.left) : Math.min(item27, shirt.W - item27));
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
      const index18 = profile.findIndex(item28 => item28[0] > angle);
      const value10 = profile[Math.max(0, index18)];
      const value11 = profile[index18 > 0 ? index18 - 1 : profile.length - 1];
      const ratio = (angle - value11[0] + bodyFullTurn) % bodyFullTurn / ((value10[0] - value11[0] + bodyFullTurn) % bodyFullTurn || 1);
      return mixBodyValue(value11[1], value10[1], ratio) - Math.hypot(y - centerY, z - centerZ) - .6 * Math.max(0, mixBodyValue(value11[2], value10[2], ratio) - Math.abs(x));
    };
    const apply3 = (x, y, z) => {
      const pos2 = mesh.pos;
      return cutField(mixBodyValue(pos2[x * 3], pos2[y * 3], z), mixBodyValue(pos2[x * 3 + 1], pos2[y * 3 + 1], z), mixBodyValue(pos2[x * 3 + 2], pos2[y * 3 + 2], z));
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
      if (items[0] === items[1] || Math.max(...items.map(item28 => pos[item28 * 3] * side)) < value5 || Math.min(...items.map(item28 => Math.abs(pos[item28 * 3 + 1] - centerY))) > value6) {
        continue;
      }
      const items2 = [0, 1, 2].map(item28 => {
        const item29 = items[item28];
        const item30 = items[(item28 + 1) % 3];
        return !isInside(item29) && !isInside(item30) && apply3(item29, item30, .5) > 0;
      });
      const value7 = items.every(isInside);
      if (!value7 && !items2.some(item28 => item28) && !items.some(isInside) || (mesh.idx[index16 + 1] = mesh.idx[index16 + 2] = mesh.idx[index16], value7)) {
        continue;
      }
      if (!items2.some(item28 => item28)) {
        clipTriangle(items);
        continue;
      }
      const value8 = splitEdge(splitEdge(Math.min(items[0], items[1]), Math.max(items[0], items[1]), .5), items[2], 1 / 3);
      for (let index17 = 0; index17 < 3; index17++) {
        const item26 = items[index17];
        const item27 = items[(index17 + 1) % 3];
        if (!items2[index17]) {
          clipTriangle([item26, item27, value8]);
          continue;
        }
        const value9 = splitEdge(Math.min(item26, item27), Math.max(item26, item27), .5);
        insideCache.set(value9, true);
        clipTriangle([item26, value9, value8]);
        clipTriangle([value9, item27, value8]);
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
    for (const [item26, item27] of lookup2) {
      for (; item27.length;) {
        const items3 = [];
        let item262 = item26;
        let result3 = 0;
        do {
          const value7 = lookup2.get(item262)?.pop();
          if (!value7) {
            break;
          }
          items3.push(value7);
          item262 = this.name(value7[1]);
          result3 += Math.hypot(pos[value7[1] * 3] - pos[value7[0] * 3], pos[value7[1] * 3 + 1] - pos[value7[0] * 3 + 1], pos[value7[1] * 3 + 2] - pos[value7[0] * 3 + 2]);
        } while (item262 !== item26);
        if (item262 === item26 && result3 > result2) {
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
    for (const item26 of unpaired.keys()) {
      const rounded = Math.floor(item26 / value4);
      const value8 = item26 % value4;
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
    for (const [item26, item27] of outgoing) {
      if (item27.length > (incoming.get(item26) ?? 0)) {
        apply3(item26);
      }
    }
    for (const [item28, item29] of outgoing) {
      for (; item29.length;) {
        apply3(item28);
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
    const value8 = value4.mapped.find(item26 => part.v0 >= item26.v0 && part.v0 < item26.v1);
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
    const apply5 = value14 => startRow ? .6 : mixBodyValue(.62, .34, value14);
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
      const values3 = result2.filter(item26 => item26 >= 0);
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
    const apply3 = (x, y, items2) => angles.map(item27 => {
      sample(x, item27, float64Array2);
      sample(y, item27, float64Array4);
      sample(y, item27 - .2, float64Array5);
      sample(y, item27 + .2, float64Array6);
      const items3 = [float64Array4[0] - float64Array2[0], float64Array4[1] - float64Array2[1], float64Array4[2] - float64Array2[2]];
      const items4 = [float64Array6[0] - float64Array5[0], float64Array6[1] - float64Array5[1], float64Array6[2] - float64Array5[2]];
      const items5 = [items3[1] * items4[2] - items3[2] * items4[1], items3[2] * items4[0] - items3[0] * items4[2], items3[0] * items4[1] - items3[1] * items4[0]];
      const ratio = 1 / Math.hypot(...items5);
      return {
        root: [float64Array2[0], float64Array2[1], float64Array2[2]],
        tip: [float64Array4[0], float64Array4[1], float64Array4[2]],
        out: [items5[0] * ratio, items5[1] * ratio, items5[2] * ratio],
        mid: items2.map(item28 => {
          sample(mixBodyValue(x, y, item28), item27, float64Array3);
          return [float64Array3[0], float64Array3[1], float64Array3[2]];
        }),
        ...shape?.(item27)
      };
    });
    const value4 = bendAt < 1 ? [apply3(0, bendAt, sampleFractions), apply3(bendAt, 1, sampleFractions)] : [apply3(0, 1, sampleFractions)];
    const length = angles.length;
    for (const item26 of sides ? [1, -1] : [1]) {
      const apply4 = value5 => [value5[0] * item26, value5[1], value5[2]];
      let result2 = -1;
      value4.forEach((items2, index16) => {
        const items3 = items2.map((item28, index17) => this.skel.loose(`${kind}${sides ? item26 > 0 ? "L" : "R" : ""}${index16 ? "b" : ""}${index17}`));
        if (kind === "sleeve") {
          for (const item27 of items3) {
            this.g.hung[item27] = item26 > 0 ? helperBoneIndex.elbL : helperBoneIndex.elbR;
          }
        }
        if (item26 > 0) {
          items.push(...items3);
        } else {
          items3.forEach((item28, index17) => {
            this.pair.set(items[index16 * length + index17], item28);
            this.pair.set(item28, items[index16 * length + index17]);
          });
        }
        if (!sides || sides.includes(item26)) {
          result2 = this.springs.ring(items3, items2.map(item28 => ({
            ...item28,
            root: apply4(item28.root),
            tip: apply4(item28.tip),
            out: apply4(item28.out),
            mid: item28.mid?.map(apply4)
          })), isClosedRing(angles), weigh, dynamics, index16 || bendAt === 1 ? tipWeights : weigh, trackThighOverlap, result2);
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
    const closed = isClosedRing(angles);
    const split = this.halves.get(bones[0]) ?? 0;
    for (let index16 = part.v0; index16 < part.v1; index16++) {
      const [value4, value5] = coordinates(index16);
      const value6 = panelEase(split ? value4 / (.8 * split) : value4) * influence(value5);
      const value7 = split ? smoothBodyStep(.6 * split, 1.4 * split, value4) : 0;
      const value8 = index16 * 4;
      if (value6 <= .003) {
        continue;
      }
      const ratio = (value5 - angles[0] + bodyFullTurn * Math.round((center - value5) / bodyFullTurn)) / spacing;
      const value9 = closed ? (ratio % count + count) % count : clampBodyValue(ratio, 0, count - 1);
      const rounded = Math.round(value9);
      const value10 = value9 - rounded;
      let result2 = 0;
      for (let index17 = 0; index17 < 4; index17++) {
        panelBoneIndices[index17] = indices[value8 + index17];
        panelBoneWeights[index17] = weights[value8 + index17] * (1 - value6);
      }
      for (let index18 = -1; index18 < 2; index18++) {
        const value11 = closed ? (rounded + index18 + count) % count : clampBodyValue(rounded + index18, 0, count - 1);
        const value12 = value6 * (index18 ? .5 * (.5 + index18 * value10) ** 2 : .75 - value10 * value10);
        panelBoneIndices[5 + index18] = bones[value11];
        panelBoneWeights[5 + index18] = value12 * (1 - value7);
        panelBoneIndices[8 + index18] = bones[split ? count + value11 : value11];
        panelBoneWeights[8 + index18] = value12 * value7;
      }
      if (!closed && (rounded === 0 || rounded === count - 1)) {
        for (const item26 of [5, 8]) {
          const value13 = rounded ? item26 + 1 : item26 - 1;
          panelBoneWeights[item26] += panelBoneWeights[value13];
          panelBoneWeights[value13] = 0;
        }
      }
      for (let index19 = 0; index19 < 4; index19++) {
        let result3 = 0;
        for (let index20 = 1; index20 < 10; index20++) {
          if (panelBoneWeights[index20] > panelBoneWeights[result3]) {
            result3 = index20;
          }
        }
        panelInfluences[index19] = result3;
        indices[value8 + index19] = panelBoneIndices[result3];
        weights[value8 + index19] = panelBoneWeights[result3];
        panelBoneWeights[result3] = -1;
      }
      for (let index21 = 0; index21 < 4; index21++) {
        const panelInfluence = panelInfluences[index21];
        const value14 = panelInfluence > 6 ? panelInfluence - 3 : panelInfluence + 3;
        if (panelInfluence > 3 && panelBoneWeights[value14] > 0) {
          weights[value8 + index21] += panelBoneWeights[value14];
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
      for (const item26 of [value4.si[value5 + index16], this.other(value4.si[value5 + index16])]) {
        if (value4.sw[value5 + index16] > 0) {
          lookup2.set(item26, (lookup2.get(item26) ?? 0) + value4.sw[value5 + index16] / 2);
        }
      }
    }
    for (const [item27, item28] of [...lookup2].sort((left, right) => right[1] - left[1])) {
      const value6 = this.other(item27);
      const values2 = value6 === item27 ? [item27] : [item27, value6];
      if (!(items.some(item30 => item30[0] === item27) || items.length + values2.length > 4)) {
        for (const item29 of values2) {
          items.push([item29, item28]);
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
    const distances = distributeByDensity(rows, cut.to, gridStart, value18 => 1 + .9 * smoothBodyFalloff(value18, upperArm, .06 * height) + (joint ? 1.1 * smoothBodyStep(.05 * height, .01 * height, value18) : 0) + (cut.cuff ? 1.2 * smoothBodyFalloff(value18, cut.cuff, .05 * height) : 0));
    const armField = cut.wrist ? (x, y, z) => smoothFieldMinimum(body.arm(x, y, z), body.palm(x, y, z), .009 * height) : body.arm;
    const angleAt = value18 => -Math.PI / 2 + value18 / columns * bodyFullTurn;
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
    const radii = sampleSurfaceRadii(armField, rows, columns, writeRay, .03 * height, .1 * height);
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
    const width = joint ? bodyFullTurn * result2 / result3 : .03 * height * bodyFullTurn * 1.06;
    const atlasHeight = cut.to - Math.max(0, gridStart) + (attached ? .045 * height : 0) + .006;
    const apply3 = (first, second) => [(first + Math.PI / 2) / bodyFullTurn * width, cut.to - second + .003];
    const value7 = .9 * Math.max(width / columns, atlasHeight / rows);
    const cloth = typeof folds == "function" ? new GarmentFoldField(folds(apply3, random), width, value7) : null;
    const bends = cloth && cut.bends ? new GarmentFoldField(cut.bends(apply3, random), width, value7) : null;
    let seamUV = new Float32Array(0);
    const rect = cut.paint ? this.atlas.rect(width, atlasHeight, cut.dens, (x, y, z) => {
      cut.paint(x, y, seamUV, z);
      if (cloth) {
        paintFoldShadows(x, z, y, cloth.folds, cut.drawn);
      }
      if (bends) {
        paintBendShadows(z, y, bends.folds);
      }
    }) : null;
    const sleeve = mesh.grid(rows, columns, (x, y, z) => {
      writeRay(x, y, float64Array2);
      const distance2 = distances[x];
      const value18 = angleAt(y);
      const value19 = x * stride + y;
      const value20 = value6 ? sleeveRipple(distance2 * 55 / height * 1.9 + Math.sin(value18 + value5) * 1.6 + value5) * (.35 + smoothBodyFalloff(distance2, upperArm, .09 * height) + .7 * smoothBodyFalloff(distance2, cut.to, .05 * height)) * smoothBodyStep(.02 * height, .06 * height, distance2) : 0;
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
      second[1] = clampBodyValue(cut.to - distances[Math.floor(first / stride)] + .003, 0, atlasHeight);
    };
    if (rect) {
      mesh.map(sleeve, rect, (item26, index21, item27, item28, item29) => apply4(item26 - sleeve.v0, item29));
    }
    if (value6) {
      mesh.tint(sleeve, (x, y, z, w) => 1 - .28 * unitBodyValue(float32Array[w - sleeve.v0]));
    }
    const sine = Math.sin(bindArmAngle);
    const value9 = -Math.cos(bindArmAngle);
    const apply5 = (first, second) => (Math.abs(first) - body.d.shoulderHalf) * sine + (second - body.d.shoulderY) * value9;
    const weigh = joint ? (x, y, z, w) => this.w.sleeve(x, y, z, apply5(x, y), 1 - smoothBodyStep(0, .05 * height, joint.trunk(x, y, z) - joint.arm(x, y, z)), w) : (x, y, z, w) => this.w.arm(-y, 1, w);
    let cutEdges = [];
    yield;
    if (joint) {
      mesh.move(sleeve, this.skel.bind[athleteBoneIndex.armL]);
      this.melt(sleeve, joint, joint.trunk);
      yield;
      const value10 = cloth && applyGarmentFolds(mesh, sleeve, rows, columns, width, cloth, apply4, value18 => {
        const value19 = (sleeve.v0 + value18) * 3;
        const distance2 = distances[Math.floor(value18 / stride)];
        if (distance2 < 0) {
          return .3;
        }
        return mixBodyValue(.4, 1, smoothBodyStep(0, .03 * height, joint.seam(mesh.pos[value19], mesh.pos[value19 + 1], mesh.pos[value19 + 2]))) * (cut.cuff ? smoothBodyStep(cut.cuff + .012 * height, cut.cuff - .004 * height, distance2) : 1);
      });
      if (value10 && bends) {
        yield* buildGarmentFlex(mesh, sleeve, rows, columns, width, value10, apply4, {
          cloth: bends,
          body: this.swell(weigh, true),
          at: (first, second) => writeElbowFlex(angleAt(first % stride), distances[Math.floor(first / stride)], upperArm, second)
        });
      }
      yield;
      cutEdges = mesh.clip(sleeve, (x, y, z) => -joint.seam(x, y, z), stride);
      seamUV = this.lines(cutEdges);
      mesh.tint(sleeve, (x, y, z, w) => 1 - .34 * smoothBodyStep(.05 * height, 0, joint.trunk(x, y, z) - joint.arm(x, y, z)) * smoothBodyStep(.1, -.7, mesh.nrm[w * 3 + 1]));
    }
    mesh.weigh(sleeve, weigh);
    if (joint && cut.swing) {
      const value11 = this.skel.bind[athleteBoneIndex.armL];
      const value12 = value11.clone().invert();
      const vector3 = new Vector3();
      const sleevePanelAngles2 = sleevePanelAngles;
      const value13 = cut.to * .3;
      const value14 = this.panels("sleeve", sleevePanelAngles2, (x, y, z) => {
        const value18 = mixBodyValue(value13, cut.to, x);
        const value19 = ((y + Math.PI / 2) / bodyFullTurn % 1 + 1) % 1 * columns;
        const minValue = Math.min(columns - 1, Math.floor(value19));
        let result5 = 0;
        for (; result5 < rows - 1 && distances[result5 + 1] > value18;) {
          result5++;
        }
        const value20 = unitBodyValue((distances[result5] - value18) / (distances[result5] - distances[result5 + 1]));
        const value21 = result5 * stride + minValue;
        const value22 = mixBodyValue(mixBodyValue(radii[value21], radii[value21 + 1], value19 - minValue), mixBodyValue(radii[value21 + stride], radii[value21 + stride + 1], value19 - minValue), value20);
        vector3.set(Math.sin(y) * value22, -value18, Math.cos(y) * value22).applyMatrix4(value11).toArray(z);
      }, weigh, cut.swing, value18 => ({
        flare: Math.sin(value18) < -.5 ? .4 : 1
      }), cut.side ? [cut.side] : [1, -1]);
      this.join(sleeve, value14, sleevePanelAngles2, value18 => {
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
        const value18 = unitBodyValue((distances[result5] - first) / (distances[result5] - distances[result5 + 1]));
        const value19 = (sleeve.v0 + result5 * stride + second) * 3;
        const value20 = value19 + stride * 3;
        for (let index21 = 0; index21 < 3; index21++) {
          float64Array3[index21] = mixBodyValue(mesh.pos[value19 + index21], mesh.pos[value20 + index21], value18);
          float64Array4[index21] = mixBodyValue(mesh.nrm[value19 + index21], mesh.nrm[value20 + index21], value18) * .5 + mixBodyValue(mesh.smo[value19 + index21], mesh.smo[value20 + index21], value18) * .5;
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
      mesh.move(sleeve, this.skel.bind[athleteBoneIndex.armL]);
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
      for (const item26 of [.5, .9, 1.3, 1.6]) {
        legs.at(Math.min(distance, legs.to), item26, float64Array2);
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
        sampleLeg(mixBodyValue(-.02 * value4.h, length, index16 / 36), index17 / 60 * bodyFullTurn, float64Array2);
        if (float64Array2[0] < 0) {
          continue;
        }
        const rounded = Math.round((trunk.tOf(float64Array2[1]) - value7) / (value8 - value7) * value6);
        const distance = Math.hypot(float64Array2[0], float64Array2[2]);
        if (!(rounded < 0 || rounded > value6)) {
          for (const item26 of [1, -1]) {
            for (let index18 = -1; index18 <= 1; index18++) {
              const value9 = (Math.round(Math.atan2(float64Array2[0] * item26, float64Array2[2]) / bodyFullTurn * value5) + index18 + value5 * 2) % value5;
              float32Array[rounded * value5 + value9] = Math.max(float32Array[rounded * value5 + value9], distance);
            }
          }
        }
      }
    }
    return (first, second) => {
      const value10 = clampBodyValue((first - value7) / (value8 - value7) * value6, 0, value6 - 1e-4);
      const value11 = (second / bodyFullTurn % 1 + 1) % 1 * value5;
      const rounded2 = Math.floor(value10);
      const value12 = Math.floor(value11) % value5;
      const value13 = (value12 + 1) % value5;
      const value14 = value11 - Math.floor(value11);
      return mixBodyValue(mixBodyValue(float32Array[rounded2 * value5 + value12], float32Array[rounded2 * value5 + value13], value14), mixBodyValue(float32Array[rounded2 * value5 + value5 + value12], float32Array[rounded2 * value5 + value5 + value13], value14), value10 - rounded2);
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
      const value9 = mixBodyValue(rowRange[0], rowRange[1], ratio);
      const value10 = mixBodyValue(colRange[0], colRange[1], ratio2);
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
      items.map(value7, value6, (item26, index16, item27, item28, item29) => {
        const value9 = item26 - value7.v0;
        item29[0] = value9 % (value5 + 1) / value5 * value6.w;
        item29[1] = Math.floor(value9 / (value5 + 1)) / value4 * value6.h;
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
    for (const item26 of [1, -1]) {
      const apply3 = value4 => [value4[0] * item26, value4[1], value4[2]];
      const items2 = [];
      let result2 = item26 > 0 ? parent : this.other(parent);
      for (let index16 = 0; index16 + 1 < points.length; index16++) {
        result2 = this.skel.add(`${prefix}${item26 > 0 ? "L" : "R"}${index16}`, result2, apply3(points[index16]));
        items2.push(result2);
        if (item26 > 0) {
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
  other = value4 => this.pair.get(value4) ?? mirrorBoneIndex(value4);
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
const legPanelAngles = [0, 1, 2, 3, 4, 5].map(item => item * bodyFullTurn / 6);
const sleevePanelAngles = [0, 1, 2, 3].map(item => item * bodyFullTurn / 4);
const panelBoneIndices = new Uint16Array(10);
const panelBoneWeights = new Float64Array(10);
const panelInfluences = new Uint8Array(4);
const panelEase = value => {
  const fraction = value / .6;
  if (value <= 0) {
    return 0;
  }
  return Math.min(1, (fraction < 1 ? fraction * fraction * (1 - fraction / 2) : 1 - .6 / 2 / value) / (1 - .6 / 2));
};
const isClosedRing = angles => Math.abs(angles.length * (angles[1] - angles[0]) - bodyFullTurn) < .01;
function bindSpacePoint(skeleton, bone, x, y, z = 0) {
  const matrix = skeleton.bind[bone].elements;
  return [matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12], matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13], matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]];
}

export { ClothingBuilder, bindSpacePoint, legPanelAngles, sleeveRipple }
