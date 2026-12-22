// Body proportions, rig helpers and dimensions. See issues 073.

import { CanvasTexture, Color, DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, RGFormat, RedFormat, RepeatWrapping, SRGBColorSpace } from 'three'
import { shoeHeightMeters } from '../catalog/lookups.js'
import { bindArmAngle, bindLegAngle } from './rig.js'
import proportionsSettings4 from '../data/athletes/proportions/proportionsSettings4.json' with {type:'json'}
import proportionsSettings5 from '../data/athletes/proportions/proportionsSettings5.json' with {type:'json'}

const atlasPadding = 16;
const atlasGap = 3;
const athleteNumberFont = '"Archivo Variable"';
const colorHex = value => `#${value.getHexString()}`;
function shadeColor(color, factor, tint = factor < 1 ? "#1a1030" : "#fff4e0") {
  const value = new Color(color).convertLinearToSRGB();
  const value2 = new Color(tint).convertLinearToSRGB();
  return colorHex(value.lerp(value2, Math.min(1, Math.abs(1 - factor))).convertSRGBToLinear());
}
const colorBrightness = value => {
  const color = new Color(value).convertLinearToSRGB();
  return color.r * .3 + color.g * .59 + color.b * .11;
};
let AtlasPage = class {
  constructor(width, height) {
    this.W = width;
    this.H = height;
    this.tex.anisotropy = 8;
    this.tex.onUpdate = () => {
      this.canvas.width = this.canvas.height = 1;
    };
  }
  canvas = document.createElement("canvas");
  tex = new CanvasTexture(this.canvas);
  c = this.canvas.getContext("2d");
  open() {
    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.tex.needsUpdate = true;
    return this.c;
  }
};
const activeAthleteAtlases = new Set();
function repaintAthleteAtlases() {
  for (const activeAthleteAtlase of activeAthleteAtlases) {
    for (const item of activeAthleteAtlase.paint()) {
      ;
    }
  }
}
// Reserve swatch rows, pack the remaining patches at a common density multiplier and flip their V coordinates so the same UVs address the sRGB color texture and the two-channel relief data.
class AthleteAtlas {
  constructor(width, height, scale = 1) {
    this.W = width;
    this.H = height;
    this.finer = scale;
    this.color = new AtlasPage(width, height);
    this.color.tex.colorSpace = SRGBColorSpace;
    this.height = new AtlasPage(width, height);
    this.height.tex.format = RGFormat;
  }
  color;
  height;
  parts = [];
  sw = new Map();
  dead = false;
  get tex() {
    return this.color.tex;
  }
  get relief() {
    return this.height.tex;
  }
  cell(swatchIndex) {
    const cellsPerRow = Math.floor(this.W / atlasPadding);
    return [swatchIndex % cellsPerRow * atlasPadding, this.H - (Math.floor(swatchIndex / cellsPerRow) + 1) * atlasPadding];
  }
  swatch(color) {
    let swatchIndex = this.sw.get(color);
    if (swatchIndex === undefined) {
      this.sw.set(color, swatchIndex = this.sw.size);
    }
    const [leftPx, topPx] = this.cell(swatchIndex);
    return [(leftPx + atlasPadding / 2) / this.W, 1 - (topPx + atlasPadding / 2) / this.H];
  }
  rect(width, height, pixelsPerUnit, paintPatch) {
    const patch = {
      w: width,
      h: height,
      dens: pixelsPerUnit,
      x: 0,
      y: 0,
      k: 0
    };
    this.parts.push({
      r: patch,
      paint: paintPatch
    });
    return patch;
  }
  *finish(meshBuilders) {
    const swatchRows = Math.ceil(this.sw.size / Math.floor(this.W / atlasPadding)) || 1;
    const packingBottomPx = this.H - swatchRows * atlasPadding - atlasGap;
    const patchesByPixelHeight = this.parts.map(item29 => item29.r).sort((left, right) => right.h * right.dens - left.h * left.dens);
    for (let index16 = this.finer;; index16 *= .95) {
      let atlasGap2 = atlasGap;
      let atlasGap3 = atlasGap;
      let result2 = 0;
      let enabled2 = true;
      for (const item28 of patchesByPixelHeight) {
        item28.k = item28.dens * index16;
        const value4 = Math.ceil(item28.w * item28.k);
        const value5 = Math.ceil(item28.h * item28.k);
        if (atlasGap2 + value4 + atlasGap > this.W) {
          atlasGap2 = atlasGap;
          atlasGap3 += result2 + atlasGap * 2;
          result2 = 0;
        }
        if (atlasGap2 + value4 + atlasGap > this.W || atlasGap3 + value5 + atlasGap > packingBottomPx) {
          enabled2 = false;
          break;
        }
        item28.x = atlasGap2;
        item28.y = atlasGap3;
        atlasGap2 += value4 + atlasGap * 2;
        result2 = Math.max(result2, value5);
      }
      if (enabled2) {
        break;
      }
    }
    for (const meshBuilder of meshBuilders) {
      for (const {
        v0,
        v1,
        rect
      } of meshBuilder.mapped) {
        for (let index17 = v0; index17 < v1; index17++) {
          meshBuilder.uv[index17 * 2] = (rect.x + meshBuilder.uv[index17 * 2] * rect.k) / this.W;
          meshBuilder.uv[index17 * 2 + 1] = 1 - (rect.y + (rect.h - meshBuilder.uv[index17 * 2 + 1]) * rect.k) / this.H;
        }
      }
    }
    yield;
    yield* this.paint();
    if (!this.dead) {
      activeAthleteAtlases.add(this);
    }
    const fontSpec = `900 40px ${athleteNumberFont}`;
    if (typeof document !== "undefined" && document.fonts && !document.fonts.check(fontSpec)) {
      document.fonts.load(fontSpec).then(values2 => {
        if (values2.length && !this.dead) {
          for (const item29 of this.paint()) {
            ;
          }
        }
      }).catch(() => {});
    }
  }
  *paint() {
    const colorContext = this.color.open();
    const reliefContext = this.height.open();
    reliefContext.fillStyle = "#808080";
    reliefContext.fillRect(0, 0, this.W, this.H);
    for (const [item28, item29] of this.sw) {
      const [value4, value5] = this.cell(item29);
      colorContext.fillStyle = item28;
      colorContext.fillRect(value4, value5, atlasPadding, atlasPadding);
    }
    for (const {
      r: part,
      paint
    } of this.parts) {
      for (const item30 of [colorContext, reliefContext]) {
        item30.save();
        item30.beginPath();
        item30.rect(part.x - atlasGap, part.y - atlasGap, part.w * part.k + atlasGap * 2, part.h * part.k + atlasGap * 2);
        item30.clip();
        item30.setTransform(part.k, 0, 0, part.k, part.x, part.y);
      }
      const value6 = paint(colorContext, part, reliefContext);
      if (value6) {
        yield* value6;
      }
      colorContext.restore();
      reliefContext.restore();
      yield;
    }
  }
  dispose() {
    this.dead = true;
    activeAthleteAtlases.delete(this);
    this.color.tex.dispose();
    this.height.tex.dispose();
  }
}
function proportionsHelper1(drawing, y, fillStyle) {
  const ratio = (atlasGap + 1) / y.k;
  drawing.fillStyle = fillStyle;
  drawing.fillRect(-ratio, -ratio, y.w + ratio * 2, y.h + ratio * 2);
}
const proportionsSettings1 = {
  0: [[0, 0, .2, 24]],
  4: [[-.1, 1, .13, 11]],
  6: [[0, 14, .2, 12]],
  8: [[0, -16, .18, 9], [0, 15, .2, 11]],
  9: [[0, -14, .2, 12]]
};
function proportionsHelper2(drawing, values, value, value2, value3, value4, value5) {
  drawing.save();
  const ratio = value3 / 70;
  drawing.translate(value, value2);
  drawing.scale(ratio, ratio);
  drawing.font = `${value5.italic ? "italic " : ""}900 100px ${athleteNumberFont}, "Archivo", "Arial Black", Impact, sans-serif`;
  const drawing2 = drawing;
  if ("fontStretch" in drawing) {
    drawing2.fontStretch = (value5.stretch ?? 100) > 112 ? "expanded" : (value5.stretch ?? 100) < 85 ? "condensed" : "normal";
  }
  if ("letterSpacing" in drawing) {
    drawing2.letterSpacing = `${value5.gap ?? 0}px`;
  }
  drawing.textAlign = "center";
  drawing.textBaseline = "alphabetic";
  const value6 = drawing.measureText(values).width || 1;
  const minValue = Math.min(1, value4 / ratio / value6);
  drawing.scale(minValue, Math.max(value5.tall ?? .74, Math.sqrt(minValue)));
  drawing.lineJoin = "round";
  if (value5.stroke) {
    drawing.strokeStyle = value5.stroke;
    drawing.lineWidth = (value5.line ?? .01) * 2 / ratio;
    drawing.strokeText(values, 0, 35);
  }
  if (value5.hole) {
    drawing.fillStyle = value5.hole;
    for (let index = 0; index < values.length; index++) {
      for (const [item, item2, item3, item4] of proportionsSettings1[values[index]] ?? []) {
        const width = drawing.measureText(values[index]).width;
        drawing.beginPath();
        drawing.ellipse(drawing.measureText(values.slice(0, index)).width + (width - value6) / 2 + item * width, item2, item3 * width, item4, 0, 0, 7);
        drawing.fill();
      }
    }
  }
  drawing.fillStyle = value5.fill;
  drawing.fillText(values, 0, 35);
  drawing.restore();
  return value6 * minValue * ratio;
}
const proportionsLimit1 = 20;
const proportionsLimit2 = 0;
const proportionsLimit3 = 1;
const proportionsLimit4 = 2;
const proportionsLimit5 = 3;
const proportionsLimit6 = 4;
const proportionsLimit7 = 0;
const proportionsLimit8 = 1;
const proportionsHelper3 = (x, y, z) => x < y ? y : x > z ? z : x;
const proportionsHelper4 = value => value < 0 ? 0 : value > 1 ? 1 : value;
const proportionsHelper5 = (x, y, z) => x + (y - x) * z;
const proportionsHelper6 = (x, y, z) => {
  const value = proportionsHelper4((z - x) / (y - x));
  return value * value * (3 - 2 * value);
};
const proportionsHelper7 = (x, y, z) => {
  const value = 1 - Math.min(1, Math.abs(x - y) / z);
  return value * value * (3 - 2 * value);
};
const proportionsHelper8 = (x, y, z) => {
  const value = z - Math.abs(x - y);
  if (value > 0) {
    return Math.min(x, y) - value * value / (4 * z);
  }
  return Math.min(x, y);
};
const proportionsHelper9 = (x, y, z) => -proportionsHelper8(-x, -y, z);
// Evaluate ordered smooth unions, cuts and strokes over an optional base field, folding negative X onto positive X for symmetric surfaces and skipping primitives outside their bounds.
class BodyDistanceField {
  constructor(mirrorX = false, baseField = null) {
    this.sym = mirrorX;
    this.base = baseField;
  }
  n = 0;
  kind = new Uint8Array(16);
  op = new Uint8Array(16);
  p = new Float64Array(16 * proportionsLimit1);
  s = new Float64Array(64);
  slot(primitiveKind, operation, blendRadius) {
    if (this.n === this.kind.length) {
      const apply3 = (first, target) => {
        target.set(first);
        return target;
      };
      this.kind = apply3(this.kind, new Uint8Array(this.n * 2));
      this.op = apply3(this.op, new Uint8Array(this.n * 2));
      this.p = apply3(this.p, new Float64Array(this.n * 2 * proportionsLimit1));
      this.s = apply3(this.s, new Float64Array(this.n * 2 * 4));
    }
    const primitiveIndex = this.n++;
    this.kind[primitiveIndex] = primitiveKind;
    this.op[primitiveIndex] = operation;
    this.p[primitiveIndex * proportionsLimit1] = Math.max(blendRadius, 1e-6);
    return primitiveIndex * proportionsLimit1;
  }
  bound(centerX, centerY, centerZ, radius) {
    const primitiveIndex = this.n - 1;
    const bounds = this.s;
    bounds[primitiveIndex * 4] = centerX;
    bounds[primitiveIndex * 4 + 1] = centerY;
    bounds[primitiveIndex * 4 + 2] = centerZ;
    bounds[primitiveIndex * 4 + 3] = radius + (this.kind[primitiveIndex] === proportionsLimit6 ? 0 : this.p[primitiveIndex * proportionsLimit1]);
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
    const offset = this.slot(proportionsLimit2, subtract ? proportionsLimit8 : proportionsLimit7, blendRadius);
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
    const offset = this.slot(proportionsLimit3, subtract ? proportionsLimit8 : proportionsLimit7, blendRadius);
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
    const offset = this.slot(proportionsLimit4, proportionsLimit7, blendRadius);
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
    const offset = this.slot(proportionsLimit5, subtract ? proportionsLimit8 : proportionsLimit7, blendRadius);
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
    const offset = this.slot(proportionsLimit6, proportionsLimit7, 1);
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
    for (let index16 = 0, index17 = 0, index18 = 0; index16 < value6; index16++, index17 += proportionsLimit1, index18 += 4) {
      const value7 = kind[index16];
      const value8 = x - value5[index18];
      const value9 = y - value5[index18 + 1];
      const value10 = z - value5[index18 + 2];
      const value11 = value5[index18 + 3] + (value7 === proportionsLimit6 ? 0 : op[index16] === proportionsLimit7 ? result2 : -result2);
      if (value11 <= 0 || value8 * value8 + value9 * value9 + value10 * value10 > value11 * value11) {
        continue;
      }
      let result3 = x - value4[index17 + 2];
      let result4 = y - value4[index17 + 3];
      let result5 = z - value4[index17 + 4];
      let result6;
      if (value7 === proportionsLimit6 || value7 === proportionsLimit3) {
        let result7 = (result3 * value4[index17 + 5] + result4 * value4[index17 + 6] + result5 * value4[index17 + 7]) * value4[index17 + 1];
        result7 = result7 < 0 ? 0 : result7 > 1 ? 1 : result7;
        result3 -= value4[index17 + 5] * result7;
        result4 -= value4[index17 + 6] * result7;
        result5 -= value4[index17 + 7] * result7;
        const value12 = result3 * result3 + result4 * result4 + result5 * result5;
        if (value7 === proportionsLimit6) {
          const value13 = 1 - value12 * value4[index17 + 8];
          if (value13 > 0) {
            result2 -= value4[index17 + 9] * value13 * value13;
          }
          continue;
        }
        result6 = Math.sqrt(value12) - (value4[index17 + 8] + value4[index17 + 9] * result7 + value4[index17 + 10] * result7 * (1 - result7));
      } else if (value7 === proportionsLimit4) {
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
        if (value7 === proportionsLimit2) {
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
      if (op[index16] === proportionsLimit7) {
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
const proportionsHelper10 = value => {
  const value2 = Math.sin(value * 127.1 + 311.7) * 43758.5453;
  return value2 - Math.floor(value2);
};
class AppearanceRandom {
  constructor(value4) {
    this.s = value4;
  }
  next() {
    return proportionsHelper10(this.s += 1.37);
  }
  range(first, second) {
    return first + (second - first) * this.next();
  }
}
function proportionsHelper11(x, y, z) {
  const rounded = Math.floor(x);
  const rounded2 = Math.floor(y);
  const rounded3 = Math.floor(z);
  let result = x - rounded;
  let result2 = y - rounded2;
  let result3 = z - rounded3;
  result = result * result * (3 - 2 * result);
  result2 = result2 * result2 * (3 - 2 * result2);
  result3 = result3 * result3 * (3 - 2 * result3);
  const apply = (x2, y2, z2) => {
    let result4 = Math.imul(rounded + x2, 374761393) + Math.imul(rounded2 + y2, 668265263) + Math.imul(rounded3 + z2, 2147483647);
    result4 = Math.imul(result4 ^ result4 >>> 13, 1274126177);
    return ((result4 ^ result4 >>> 16) >>> 0) / 4294967296;
  };
  return proportionsHelper5(proportionsHelper5(proportionsHelper5(apply(0, 0, 0), apply(1, 0, 0), result), proportionsHelper5(apply(0, 1, 0), apply(1, 1, 0), result), result2), proportionsHelper5(proportionsHelper5(apply(0, 0, 1), apply(1, 0, 1), result), proportionsHelper5(apply(0, 1, 1), apply(1, 1, 1), result), result2), result3);
}
function proportionsHelper12(value, value2, value3, callback, value4, callback2, value5 = 4e-5) {
  const value6 = value3 + 1;
  const float32Array = new Float32Array((value2 + 1) * value6);
  const float64Array = new Float64Array(6);
  for (let index = 0; index <= value2; index++) {
    for (let index2 = 0; index2 <= value3; index2++) {
      callback(index, index2, float64Array);
      const value7 = index > 0 ? float32Array[(index - 1) * value6 + index2] : index2 > 0 ? float32Array[index2 - 1] : value4;
      const value8 = typeof callback2 == "number" ? callback2 : callback2(index, index2);
      float32Array[index * value6 + index2] = findSurfaceDistanceAlongRay(value, float64Array[0], float64Array[1], float64Array[2], float64Array[3], float64Array[4], float64Array[5], value7 * 1.02, value8, value5);
    }
  }
  return float32Array;
}
function proportionsHelper13(value, value2, value3, callback, value4 = NaN) {
  const float64Array = new Float64Array(201);
  for (let index = 1; index <= 200; index++) {
    float64Array[index] = float64Array[index - 1] + callback(value2 + (value3 - value2) * (index - .5) / 200);
  }
  const float64Array2 = new Float64Array(value + 1);
  let result = 0;
  for (let index2 = 0; index2 <= value; index2++) {
    const ratio = float64Array[200] * index2 / value;
    for (; result < 199 && float64Array[result + 1] < ratio;) {
      result++;
    }
    float64Array2[index2] = value2 + (value3 - value2) * (result + (ratio - float64Array[result]) / (float64Array[result + 1] - float64Array[result])) / 200;
  }
  float64Array2[0] = value2;
  float64Array2[value] = value3;
  if ((value4 - value2) * (value4 - value3) < 0) {
    let result2 = 1;
    for (let index3 = 2; index3 < value; index3++) {
      if (Math.abs(float64Array2[index3] - value4) < Math.abs(float64Array2[result2] - value4)) {
        result2 = index3;
      }
    }
    const value5 = value4 - float64Array2[result2];
    for (let index4 = 1; index4 < value; index4++) {
      float64Array2[index4] += value5 * Math.max(0, 1 - Math.abs(index4 - result2) / 4);
    }
  }
  return float64Array2;
}
const proportionsSettings2 = {
  plain: 0,
  mesh: 1,
  satin: 2,
  cotton: 3,
  fleece: 4,
  rib: 5,
  denim: 6,
  nylon: 7,
  leather: 8,
  knit: 9,
  hair: 10,
  skin: 11,
  tape: 12,
  rubber: 13,
  terry: 14,
  metal: 15
};
const proportionsLimit9 = 128;
const proportionsValue1 = Math.PI * 2;
const proportionsHelper14 = value => Math.min(1, Math.max(0, value));
const proportionsHelper15 = (x, y, z) => {
  const value = proportionsHelper14((z - x) / (y - x));
  return value * value * (3 - 2 * value);
};
const proportionsHelper16 = (first, second) => (first % second + second) % second;
const proportionsHelper17 = (x, y, z = 0) => {
  const value = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return value - Math.floor(value);
};
function proportionsHelper18(value, value2, value3, value4 = 0, value5 = value3) {
  const rounded = Math.floor(value * value3);
  const rounded2 = Math.floor(value2 * value5);
  const value6 = value * value3 - rounded;
  const value7 = value2 * value5 - rounded2;
  const value8 = value6 * value6 * (3 - 2 * value6);
  const value9 = value7 * value7 * (3 - 2 * value7);
  const apply = (first, second) => proportionsHelper17(proportionsHelper16(rounded + first, value3), proportionsHelper16(rounded2 + second, value5), value4);
  return (apply(0, 0) * (1 - value8) + apply(1, 0) * value8) * (1 - value9) + (apply(0, 1) * (1 - value8) + apply(1, 1) * value8) * value9;
}
function proportionsHelper19(x, y, z, w) {
  const rounded = Math.floor(x * z);
  const rounded2 = Math.floor(y * z);
  let result = 9;
  let result2 = 9;
  for (let index = -1; index <= 1; index++) {
    for (let index2 = -1; index2 <= 1; index2++) {
      const value = proportionsHelper16(rounded + index, z);
      const value2 = proportionsHelper16(rounded2 + index2, z);
      const distance = Math.hypot(rounded + index + .5 + (proportionsHelper17(value, value2) - .5) * w - x * z, rounded2 + index2 + .5 + (proportionsHelper17(value, value2, 9) - .5) * w - y * z);
      if (distance < result) {
        result2 = result;
        result = distance;
      } else {
        if (distance < result2) {
          result2 = distance;
        }
      }
    }
  }
  return [result, result2];
}
function proportionsHelper20(x, y, z, w) {
  const value = proportionsHelper16(x * z, 1);
  const value2 = value < .5 ? 1 : -1;
  const value3 = proportionsHelper16(y * w + value2 * (value < .5 ? value : 1 - value) * 1.1, 1);
  const value4 = Math.abs(value < .5 ? value - .25 : value - .75) * 4;
  return (1 - value4 * value4) * (.55 + .45 * Math.sin(value3 * Math.PI));
}
const proportionsSettings3 = {
  at: () => .5,
  size: 1,
  mm: 0,
  dark: 0
};
const proportionsTable1 = [proportionsSettings3, {
  size: .0312,
  mm: .7,
  dark: 1.25,
  at: (first, second) => {
    const rounded = Math.floor(second * 6);
    const value = proportionsHelper16(first * 6 + rounded % 2 * .5, 1) - .5;
    const value2 = proportionsHelper16(second * 6, 1) - .5;
    return proportionsHelper15(.2, .36, Math.hypot(value, value2 * 1.05));
  }
}, {
  size: .03,
  mm: .12,
  dark: .3,
  at: (first, second) => .5 + .5 * Math.sin((first * 14 + second * 14) * proportionsValue1) * (.7 + .3 * proportionsHelper18(first, second, 8))
}, {
  size: .026,
  mm: .28,
  dark: .55,
  at: (first, second) => proportionsHelper20(first, second, 10, 13)
}, {
  size: .05,
  mm: .7,
  dark: .7,
  at: (first, second) => .45 * proportionsHelper18(first, second, 14) + .35 * proportionsHelper18(first, second, 28, 3) + .2 * proportionsHelper18(first, second, 55, 5)
}, {
  size: .03,
  mm: .9,
  dark: 1.1,
  at: value => Math.pow(Math.abs(Math.sin(value * 7 * Math.PI)), .7)
}, {
  size: .03,
  mm: .35,
  dark: .85,
  at: (first, second) => .6 * (.5 + .5 * Math.sin((first * 11 - second * 11) * proportionsValue1)) + .4 * proportionsHelper18(first, second, 24, 0, 6)
}, {
  size: .03,
  mm: .25,
  dark: .6,
  at: (first, second) => {
    const apply = value => {
      const value2 = Math.abs(proportionsHelper16(value * 5, 1) - .5) * 2;
      return proportionsHelper15(.78, .95, value2);
    };
    return .35 + .65 * Math.max(apply(first), apply(second)) + .1 * proportionsHelper18(first, second, 6);
  }
}, {
  size: .04,
  mm: .35,
  dark: .8,
  at: (first, second) => {
    const [value, value2] = proportionsHelper19(first, second, 13, .85);
    return proportionsHelper15(.02, .24, value2 - value) * (.85 + .15 * proportionsHelper18(first, second, 26));
  }
}, {
  size: .034,
  mm: 1.5,
  dark: 1.2,
  at: (first, second) => proportionsHelper20(first, second, 5, 6)
}, {
  size: .03,
  mm: .55,
  dark: 1.2,
  at: (first, second) => {
    const value = first + .012 * Math.sin(second * proportionsValue1) + .008 * Math.sin(second * 2 * proportionsValue1 + 2);
    return .5 * proportionsHelper18(proportionsHelper16(value, 1), second, 24, 0, 3) + .3 * proportionsHelper18(proportionsHelper16(value, 1), second, 48, 2, 3) + .2 * proportionsHelper18(proportionsHelper16(value, 1), second, 12, 4, 2);
  }
}, {
  size: .024,
  mm: .05,
  dark: .12,
  at: (first, second) => {
    const [value, value2] = proportionsHelper19(first, second, 16, .9);
    return proportionsHelper15(0, .3, value2 - value) * .7 + .3 * proportionsHelper18(first, second, 9);
  }
}, {
  size: .02,
  mm: .35,
  dark: .8,
  at: (first, second) => .5 + .35 * Math.sin((second * 12 + .35 * proportionsHelper18(first, second, 7)) * proportionsValue1) + .15 * proportionsHelper18(first, second, 40)
}, {
  size: .016,
  mm: .5,
  dark: 1,
  at: (first, second) => {
    const value = Math.abs(proportionsHelper16((first + second) * 3, 1) - .5);
    const value2 = Math.abs(proportionsHelper16((first - second) * 3, 1) - .5);
    return 1 - proportionsHelper15(.36, .46, Math.max(value, value2));
  }
}, {
  size: .02,
  mm: .9,
  dark: 1,
  at: (first, second) => 1 - proportionsHelper15(.1, .62, proportionsHelper19(first, second, 9, .6)[0])
}, {
  size: .02,
  mm: .05,
  dark: .15,
  at: (first, second) => proportionsHelper18(first, second, 6, 0, 48)
}];
let proportionsValue2 = null;
function proportionsHelper21() {
  if (proportionsValue2) {
    return proportionsValue2;
  }
  const uint8Array = new Uint8Array(proportionsLimit9 * proportionsLimit9 * proportionsTable1.length);
  proportionsTable1.forEach((item, index) => {
    for (let index2 = 0; index2 < proportionsLimit9; index2++) {
      for (let index3 = 0; index3 < proportionsLimit9; index3++) {
        uint8Array[(index * proportionsLimit9 + index2) * proportionsLimit9 + index3] = 255 * proportionsHelper14(item.at((index3 + .5) / proportionsLimit9, (index2 + .5) / proportionsLimit9));
      }
    }
  });
  const dataArrayTexture = new DataArrayTexture(uint8Array, proportionsLimit9, proportionsLimit9, proportionsTable1.length);
  dataArrayTexture.format = RedFormat;
  dataArrayTexture.wrapS = dataArrayTexture.wrapT = RepeatWrapping;
  dataArrayTexture.magFilter = LinearFilter;
  dataArrayTexture.minFilter = LinearMipmapLinearFilter;
  dataArrayTexture.generateMipmaps = true;
  dataArrayTexture.anisotropy = 8;
  dataArrayTexture.needsUpdate = true;
  return proportionsValue2 = dataArrayTexture;
}
const proportionsHelper22 = value => value.toFixed(5);
const proportionsLimit10 = 5;
const proportionsSource1 = `
  attribute vec3 aCloth;
  varying vec2 vMet;
  flat varying float vMat;`;
const proportionsText1 = "vMet = aCloth.xy; vMat = aCloth.z;";
// Interpolate relief from red at rest to green in flexion, then sample the shared weave array by aCloth.xy in metres and layer aCloth.z for full specular and 30% diffuse perturbation.
const athleteReliefAndWeaveGLSL = `
  uniform sampler2D uRelief;
  uniform highp sampler2DArray uWeave;
  uniform vec2 uDetail;
  const vec3 RL_WEAVE[ ${proportionsTable1.length} ] = vec3[ ${proportionsTable1.length} ]( ${proportionsTable1.map(collection => `vec3( ${proportionsHelper22(1 / collection.size)}, ${proportionsHelper22(collection.mm / 1e3)}, ${proportionsHelper22(collection.dark)} )`).join(", ")} );
  /** Height at rest in the first channel, with the joint bent in the second. */
  float rlHigh( const in vec2 at, const in float blur ) { vec2 h = texture2D( uRelief, at, blur ).rg; return mix( h.r, h.g, gWork ); }
  vec3 rlDetail( const in vec3 n, inout vec3 paint, const in float much, out vec3 fine ) {
    vec2 big, small = vec2( 0.0 );
    float groove;
    {
      vec2 e = 1.0 / vec2( textureSize( uRelief, 0 ) );
      float h = rlHigh( vMapUv, 0.0 );
      vec2 g = 0.5 * vec2( rlHigh( vMapUv + vec2( e.x, 0.0 ), 0.0 ) - rlHigh( vMapUv - vec2( e.x, 0.0 ), 0.0 ), rlHigh( vMapUv + vec2( 0.0, e.y ), 0.0 ) - rlHigh( vMapUv - vec2( 0.0, e.y ), 0.0 ) ) / e * ${proportionsHelper22(proportionsLimit10 / 1e3)};
      big = vec2( dot( g, dFdx( vMapUv ) ), dot( g, dFdy( vMapUv ) ) ) * uDetail.x;
      groove = ( rlHigh( vMapUv, 2.0 ) - h ) * 3.2 * uDetail.x;
    }
    vec3 w = RL_WEAVE[ gMat ];
    // On pale soles every groove would be a black line.
    if ( gMat == ${proportionsSettings2.rubber} ) w.yz *= 1.0 - 0.55 * smoothstep( 0.1, 0.5, dot( paint, vec3( 0.3, 0.59, 0.11 ) ) );
    vec2 q = vMet * w.x, qx = dFdx( q ), qy = dFdy( q );
    if ( w.y > 0.0 ) {
      const float e = ${proportionsHelper22(1 / proportionsLimit9)};
      float h = textureGrad( uWeave, vec3( q, gMat ), qx, qy ).r;
      vec2 g = 0.5 * vec2( textureGrad( uWeave, vec3( q + vec2( e, 0.0 ), gMat ), qx, qy ).r - textureGrad( uWeave, vec3( q - vec2( e, 0.0 ), gMat ), qx, qy ).r,
        textureGrad( uWeave, vec3( q + vec2( 0.0, e ), gMat ), qx, qy ).r - textureGrad( uWeave, vec3( q - vec2( 0.0, e ), gMat ), qx, qy ).r ) / e * w.y;
      small = vec2( dot( g, qx ), dot( g, qy ) ) * uDetail.y;
      groove += ( textureGrad( uWeave, vec3( q, gMat ), qx * 8.0, qy * 8.0 ).r - h ) * w.z * 0.55 * uDetail.y;
      gThread = h;
    }
    paint *= 1.0 - clamp( groove * much, -0.22, 0.75 );
    vec3 P = - vViewPosition, p0 = dFdx( P ), p1 = dFdy( P ), r0 = cross( p1, n ), r1 = cross( n, p0 );
    float det = dot( p0, r0 );
    vec3 up = abs( det ) * n + n * 1e-12, sx = sign( det ) * much * r0, sy = sign( det ) * much * r1;
    vec2 s = big + small;
    fine = normalize( up - s.x * sx - s.y * sy );
    s = big + 0.3 * small;
    return normalize( up - s.x * sx - s.y * sy );
  }
  /** The way a thread, a strand or a brush stroke runs on the screen: where the second metric coordinate grows. */
  vec3 rlAlong() {
    vec3 P = - vViewPosition, p0 = dFdx( P ), p1 = dFdy( P );
    vec2 m0 = dFdx( vMet ), m1 = dFdy( vMet );
    vec3 t = ( p1 * m0.x - p0 * m1.x ) * sign( m0.x * m1.y - m0.y * m1.x );
    return t / max( length( t ), 1e-9 );
  }`;
const proportionsHelper23 = (first, second = 1) => {
  const rounded = Math.round(255 * proportionsHelper3(.5 + first / proportionsLimit10, 0, 1));
  return `rgba(${rounded},${rounded},${rounded},${second})`;
};
const proportionsHelper24 = (first, second = false) => drawing => {
  first.forEach(([item, item2], index) => {
    if (index) {
      drawing.lineTo(item, item2);
    } else {
      drawing.moveTo(item, item2);
    }
  });
  if (second) {
    drawing.closePath();
  }
};
const proportionsHelper25 = values => drawing => {
  drawing.moveTo(values[0][0], values[0][1]);
  for (let index = 1; index < values.length - 1; index++) {
    drawing.quadraticCurveTo(values[index][0], values[index][1], (values[index][0] + values[index + 1][0]) / 2, (values[index][1] + values[index + 1][1]) / 2);
  }
  drawing.lineTo(values[values.length - 1][0], values[values.length - 1][1]);
};
function proportionsHelper26(x, callback, strokeStyle, lineWidth) {
  x.strokeStyle = strokeStyle;
  x.lineWidth = lineWidth;
  x.lineCap = x.lineJoin = "round";
  x.beginPath();
  callback(x);
  x.stroke();
}
function proportionsHelper27(drawing, value, value2, value3, value4) {
  drawing.save();
  const value5 = 2e4;
  drawing.shadowColor = proportionsHelper23(value4);
  drawing.shadowBlur = value3 * value.k * .55;
  drawing.shadowOffsetX = value5;
  drawing.translate(-value5 / value.k, 0);
  proportionsHelper26(drawing, value2, "#000", value3 * .5);
  drawing.restore();
}
function proportionsHelper28(drawing, value, callback, value2, value3 = 8e-4) {
  drawing.save();
  const value4 = 2e4;
  drawing.shadowColor = proportionsHelper23(value2);
  drawing.shadowBlur = value3 * value.k * 2;
  drawing.shadowOffsetX = value4;
  drawing.translate(-value4 / value.k, 0);
  drawing.fillStyle = "#000";
  drawing.beginPath();
  callback(drawing);
  drawing.fill("evenodd");
  drawing.restore();
}
function proportionsHelper29(x, y, z, w = {}) {
  const {
    deep: value = .6,
    wide: value2 = .0022
  } = w;
  proportionsHelper26(y, z, proportionsHelper23(value * .45, .6), value2 * 3.2);
  proportionsHelper26(y, z, proportionsHelper23(value * .7, .8), value2 * 2);
  proportionsHelper26(y, z, proportionsHelper23(-value), value2 * .55);
  if (w.shade) {
    proportionsHelper26(x, z, w.shade, value2 * .5);
  }
}
function proportionsHelper30(value, value2, value3, value4, value5 = {}) {
  const {
    long: value52 = .0032,
    gap: value53 = .0014,
    wide: value54 = 9e-4,
    high: value55 = .35,
    pull: value56 = .35
  } = value5;
  if (value56) {
    proportionsHelper26(value2, value3, proportionsHelper23(-value56, .8), value54 * 3);
  }
  for (const [item, item2] of [[value, value4], [value2, proportionsHelper23(value55)]]) {
    item.save();
    item.setLineDash([Math.max(1e-5, value52 - value54), value53 + value54]);
    proportionsHelper26(item, value3, item2, value54);
    item.restore();
  }
}
function proportionsHelper31(value, value2, iterator, value3, value4, value5, value6, value7 = .7, value8 = .007) {
  for (let index = value3; index < value4; index += value8 * iterator.range(.7, 1.3)) {
    const value9 = value6 * iterator.range(.4, 1);
    const value10 = iterator.range(-.12, .12) * value9;
    proportionsHelper27(value, value2, value11 => {
      value11.moveTo(index, value5);
      value11.quadraticCurveTo(index + value10, value5 + value9 * .5, index + value10 * 2.4, value5 + value9);
    }, value8 * .8, iterator.next() < .5 ? value7 : -value7);
  }
}
const proportionsLimit11 = 1;
const proportionsLimit12 = 2;
const proportionsLimit13 = 3;
const proportionsLimit14 = 4;
const proportionsLimit15 = 5;
const proportionsLimit16 = 6;
const proportionsLimit17 = 7;
const proportionsLimit18 = 8;
const proportionsLimit19 = 16;
const proportionsLimit20 = 1.06;
const proportionsLimit21 = 1.06;
const proportionsHelper32 = value => proportionsHelper6(0, .2, value.chest);
const proportionsHelper33 = (first, second) => first.headH / 23.1 * proportionsHelper5(1.175, 1.125, proportionsHelper6(.94, 1.12, second.head));
// Use saved height in metres and rig landmarks to build skin and clothing profiles, limb distance fields and flex offsets, mapping the left limbs into the positive-X side of the bind pose.
function createAthleteBodyFields(athlete, dimensions) {
  const body = athlete.body;
  const height = body.height;
  const chestBlend = proportionsHelper32(body);
  const bulk = body.bulk;
  const muscle = body.muscle;
  const inverseMuscle = 1 - muscle;
  const faceLines = athlete.look.face.lines ?? 0;
  const muscleDefinition = proportionsHelper6(.3, .95, muscle) * (1 - .45 * body.belly) * (1 - .3 * proportionsHelper6(.6, 1, bulk));
  const boniness = proportionsHelper6(.42, .05, bulk) * (1 - .35 * muscle);
  const flesh = proportionsHelper4(proportionsHelper6(.5, 1, bulk) * inverseMuscle * 1.3 + .35 * body.belly);
  const massScale = proportionsHelper5(.84, 1.3, Math.pow(bulk, 1.15)) * proportionsHelper5(1, .9, chestBlend);
  const hipJointY = dimensions.hipsY - dimensions.hipDrop;
  const neckBaseY = shoeHeightMeters + .828 * height;
  const profileY = value9 => value9 >= .505 ? proportionsHelper5(hipJointY, neckBaseY, (value9 - .505) / .323) : hipJointY + (value9 - .505) * height;
  const jointProminence = Math.max(boniness, .8 * faceLines) * (1 - .6 * flesh);
  const jointScale = 1 + .16 * jointProminence - .05 * chestBlend;
  const leanness = proportionsHelper4(1 - flesh * 1.1) * proportionsHelper5(.55, 1, Math.max(boniness, muscleDefinition, faceLines * .8));
  const shoulderScale = body.shoulders;
  const hipScale = body.hips;
  const widthScale = proportionsHelper5(.9, 1.3, bulk);
  const depthScale = proportionsHelper5(.9, 1.34, bulk);
  const heightFractions = [.455, .48, .505, .54, .58, .62, .66, .7, .74, .775, .805, .83, .86];
  const baseProfile = {
    a: [.054, .071, .0765, .0755, .0705, .066, .0725, .0815, .085, .082, .067, .041, .03],
    f: [.03, .042, .046, .047, .0465, .047, .0505, .0545, .054, .048, .037, .027, .025],
    b: [.034, .05, .056, .052, .042, .0375, .0405, .0465, .051, .052, .046, .034, .027]
  };
  const fullChestProfile = {
    a: [.056, .076, .0835, .081, .0705, .06, .0635, .0705, .0745, .073, .061, .036, .027],
    f: [.03, .041, .045, .046, .044, .041, .044, .049, .05, .043, .033, .023, .022],
    b: [.034, .053, .061, .055, .04, .033, .0365, .043, .0475, .0475, .0415, .03, .024]
  };
  const profileHeights = heightFractions.map(profileY);
  const hipInfluence = value9 => 1 - proportionsHelper6(.56, .68, heightFractions[value9]);
  const scaleProfile = value9 => heightFractions.map((item4, index3) => {
    const value10 = proportionsHelper5(baseProfile[value9][index3], fullChestProfile[value9][index3], chestBlend) * height;
    const value11 = value9 === "a" ? widthScale * proportionsHelper5(proportionsHelper5(1, shoulderScale, .55), hipScale, hipInfluence(index3)) : depthScale;
    const value12 = 1 + Math.max(0, bulk - .5) * .36 * Math.exp(-(((item4 - .6) / .06) ** 2)) - muscle * .05 * Math.exp(-(((item4 - .61) / .04) ** 2));
    return value10 * value11 * value12;
  });
  const minProfileY = profileHeights[0];
  const maxProfileY = profileHeights[profileHeights.length - 1];
  const halfWidth = new CubicProfile(minProfileY, maxProfileY, profileHeights, scaleProfile("a"));
  const frontDepth = new CubicProfile(minProfileY, maxProfileY, profileHeights, scaleProfile("f"));
  const backDepth = new CubicProfile(minProfileY, maxProfileY, profileHeights, scaleProfile("b"));
  const torsoBaseField = (x, y, z) => {
    const value9 = y < minProfileY ? minProfileY : y > maxProfileY ? maxProfileY : y;
    const value10 = halfWidth.at(value9);
    const value11 = proportionsHelper6(-.02, .02, z);
    const value12 = proportionsHelper5(backDepth.at(value9), frontDepth.at(value9), value11);
    const ratio3 = x / value10;
    const ratio4 = z / value12;
    const magnitude = Math.sqrt(ratio3 * ratio3 + ratio4 * ratio4);
    const magnitude2 = Math.sqrt(Math.sqrt(ratio3 * ratio3 * ratio3 * ratio3 + ratio4 * ratio4 * ratio4 * ratio4));
    const value13 = magnitude * .6 + magnitude2 * .4;
    const magnitude3 = Math.sqrt(x * x + z * z);
    let result = value13 > 1e-6 ? magnitude3 - magnitude3 / value13 : -Math.min(value10, value12);
    const value14 = y - value9;
    if (value14 !== 0) {
      result = Math.sqrt(Math.max(result, 0) ** 2 + value14 * value14) + Math.min(result, 0);
    }
    return result;
  };
  const shoulderHalf = dimensions.shoulderHalf;
  const shoulderY = dimensions.shoulderY;
  const upperBodyMuscle = muscle * (1 - chestBlend * .45);
  const neckTaper = proportionsHelper6(.5, .15, bulk) * proportionsHelper6(1, 1.09, body.head);
  const neckRadiusFraction = proportionsHelper5(.0302, .0212, chestBlend) * proportionsHelper5(.87, 1.3, bulk) * proportionsHelper5(.95, 1.12, muscle * (1 - .6 * chestBlend)) * (1 - .13 * neckTaper);
  const armMuscleScale = proportionsHelper5(.74, 1.2, muscle) * massScale;
  const neckLandmarks = {
    collar: [],
    cords: [],
    pit: [0, 0, 0]
  };
  const buildTorso = value9 => {
    const bodyDistanceField = new BodyDistanceField(true, torsoBaseField);
    const apply = (first, second) => (value9 ? proportionsHelper5(first, second, muscleDefinition) : first * 1.15) * height;
    const apply2 = (x, y, z) => {
      const ratio4 = 1 / Math.hypot(...y);
      const value27 = findSurfaceDistanceAlongRay(bodyDistanceField.at, x[0], x[1], x[2], y[0] * ratio4, y[1] * ratio4, y[2] * ratio4, .05 * height, .25 * height) - z;
      return [x[0] + y[0] * ratio4 * value27, x[1] + y[1] * ratio4 * value27, x[2] + y[2] * ratio4 * value27];
    };
    bodyDistanceField.cap([0, profileY(.812), -.012 * height], [0, profileY(.828) + .09 * height, .0085 * height], neckRadiusFraction * height * 1.14, neckRadiusFraction * height * .9, .022 * height);
    const value10 = proportionsHelper5(.55, 1.25, upperBodyMuscle) * proportionsHelper5(.9, 1.25, bulk) * proportionsHelper5(1, .64, chestBlend) * (1 - .15 * neckTaper);
    const value11 = (Math.hypot(.0212 * armMuscleScale, .0274 * Math.sqrt(armMuscleScale)) - .015) * height;
    const value12 = .0135 * height * proportionsHelper5(.92, 1.15, bulk) * proportionsHelper5(1, .92, chestBlend);
    bodyDistanceField.cap([.014 * height, profileY(.828) + (.025 + .009 * upperBodyMuscle + .008 * proportionsHelper6(.5, 1, bulk)) * height, -.0145 * height], [shoulderHalf * .96, shoulderY + value11 - .005 * height - value12, -.004 * height], .0175 * height * value10, value12, .02 * height, proportionsHelper5(-.003, .0045, upperBodyMuscle) * height);
    bodyDistanceField.cap([.02 * height, profileY(.79), -.004 * height], [shoulderHalf * .9, shoulderY - .002 * height, 0], .03 * height * proportionsHelper5(.92, 1.15, bulk) * proportionsHelper5(1, .88, chestBlend), .0205 * height * massScale, .018 * height);
    bodyDistanceField.ell([.066 * height * widthScale * proportionsHelper5(1, shoulderScale, .5) * proportionsHelper5(1, .86, chestBlend), profileY(.7), -.016 * height], [.022 * height, .07 * height, .032 * height].map(item10 => item10 * proportionsHelper5(.72, 1.14, upperBodyMuscle)), apply(.022, .012), [0, 0, -.16]);
    bodyDistanceField.ell([.043 * height * shoulderScale, profileY(.752), -.0375 * height * depthScale], [.026 * height, .036 * height, .0165 * height * proportionsHelper5(.75, 1.12, upperBodyMuscle)], apply(.018, .007), [.14, 0, .2]);
    if (value9) {
      bodyDistanceField.cap([.02 * height, profileY(.78), -.0425 * height * depthScale], [shoulderHalf * .94, shoulderY + .004 * height, -.0175 * height], .0085 * height, .008 * height, proportionsHelper5(.014, .007, leanness) * height);
    }
    bodyDistanceField.cap([.0145 * height, profileY(.54), -.036 * height * depthScale], [.0135 * height, profileY(.71), -.0375 * height * depthScale], .0145 * height * proportionsHelper5(.8, 1.1, upperBodyMuscle), .0115 * height, .012 * height);
    bodyDistanceField.stroke([0, profileY(.79), -.05 * height * depthScale], [0, profileY(.555), -.046 * height * depthScale], .0165 * height, -.0062 * height * (.45 + muscle * .7) * (value9 ? 1 : .55));
    if (chestBlend < .5) {
      const value13 = proportionsHelper5(.72, 1.16, muscle) * proportionsHelper5(.95, 1.2, bulk);
      const value14 = apply(.016, .0065);
      bodyDistanceField.ell([.0385 * height * shoulderScale, profileY(.735), .0365 * height * depthScale], [.0425 * height * shoulderScale, .034 * height, .0262 * height * value13], value14, [-.1, .3, .1]);
      bodyDistanceField.cap([.018 * height, profileY(.79), .0265 * height * depthScale], [shoulderHalf * .86, shoulderY - .026 * height, .017 * height], .0135 * height * value13, .0135 * height * value13, apply(.016, .009));
      bodyDistanceField.cap([.052 * height * shoulderScale, profileY(.735), .0345 * height * depthScale], [shoulderHalf * .95, shoulderY - .031 * height, .012 * height], .0165 * height * value13, .0125 * height * value13, apply(.014, .007));
      bodyDistanceField.stroke([0, profileY(.79), .05 * height * depthScale], [0, profileY(.7), .066 * height * depthScale], .0165 * height, -.0056 * height * (.4 + muscle) * (value9 ? 1 : .6));
      if (value9 && flesh > .35) {
        bodyDistanceField.stroke([.014 * height, profileY(.699), .062 * height * depthScale], [.066 * height * shoulderScale, profileY(.706), .044 * height * depthScale], .014 * height, -.0075 * height * flesh);
      }
    } else {
      const value15 = .55 + body.chest * .75;
      bodyDistanceField.ell([.032 * height, profileY(.716), .034 * height * depthScale], [.036 * height, .033 * height, .03 * height * value15], .022 * height, [.18, .2, 0]);
      bodyDistanceField.cap([.02 * height, profileY(.784), .0215 * height * depthScale], [shoulderHalf * .88, shoulderY - .022 * height, .0135 * height], .0125 * height, .0115 * height, .014 * height);
      bodyDistanceField.cap([.05 * height, profileY(.742), .027 * height * depthScale], [shoulderHalf * .95, shoulderY - .029 * height, .01 * height], .0125 * height, .0105 * height, .012 * height);
    }
    const value16 = proportionsHelper5(.93, 1.07, chestBlend) * proportionsHelper5(.9, 1.22, bulk);
    bodyDistanceField.ell([.04 * height * hipScale, profileY(.492), -.032 * height], [.042 * height * value16, .047 * height * value16, .04 * height * value16], .018 * height, [.15, 0, 0]);
    if (body.belly > .02) {
      const belly = body.belly;
      bodyDistanceField.ell([0, profileY(.6) - .012 * height * belly, .024 * height * depthScale], [(.062 + .034 * belly) * height * widthScale * .92, (.066 + .03 * belly) * height, (.036 + .052 * belly) * height], .05 * height);
    }
    const ratio3 = proportionsHelper33(dimensions, body) / 1.06;
    const value17 = profileY(.828) + .04 * height;
    const apply3 = value27 => profileY(.828) + value27 * height;
    bodyDistanceField.ell([0, value17 + 9 * ratio3, -1.2 * ratio3], [4.6 * ratio3, 4.6 * ratio3, 4.9 * ratio3], 2 * ratio3);
    if (!value9) {
      return bodyDistanceField;
    }
    const value18 = proportionsHelper6(.42, .85, muscle) * (1 - body.belly) * proportionsHelper5(1, .72, chestBlend);
    if (value18 > .02) {
      const apply4 = value27 => frontDepth.at(profileY(value27)) - .0075 * height;
      for (const [item4, item5] of [[.669, .0125], [.64, .0145], [.609, .015], [.567, .027]]) {
        bodyDistanceField.ell([.0165 * height, profileY(item4), apply4(item4)], [.0158 * height, item5 * height, .0082 * height * proportionsHelper5(.75, 1.12, value18)], .0042 * height, [0, .12, 0]);
      }
      bodyDistanceField.ell([.058 * height * widthScale, profileY(.59), .012 * height], [.017 * height, .033 * height, .03 * height * depthScale], .009 * height, [0, 0, .1]);
      bodyDistanceField.stroke([.062 * height * widthScale, profileY(.561), .026 * height], [.024 * height, profileY(.524), .046 * height * depthScale], .013 * height, -.0062 * height * value18);
      for (const item6 of [0, 1, 2]) {
        bodyDistanceField.ell([(.066 - .0035 * item6) * height * widthScale * proportionsHelper5(1, shoulderScale, .5) * proportionsHelper5(1, .9, chestBlend), profileY(.688 - .0245 * item6), (.018 + .004 * item6) * height * depthScale], [.0085 * height, .0085 * height, .017 * height], .0045 * height, [.5, 0, 0]);
      }
    }
    bodyDistanceField.stroke([0, profileY(.594), frontDepth.at(profileY(.594)) + body.belly * .045 * height], [0, profileY(.59), frontDepth.at(profileY(.59)) + body.belly * .045 * height], proportionsHelper5(.0075, .012, body.belly) * height, -.0065 * height);
    if (flesh > .3) {
      bodyDistanceField.ell([.071 * height * widthScale * proportionsHelper5(1, hipScale, .6), profileY(.572), -.006 * height], [.018 * height, .021 * height, .034 * height], .012 * height, [.1, 0, -.1]);
    }
    const value19 = .0052 * height * proportionsHelper5(1, .88, chestBlend);
    const value20 = (8e-4 + .0036 * leanness) * height;
    const apply5 = value27 => proportionsHelper5(profileY(.79), shoulderY - .002 * height, proportionsHelper4((value27 - .02 * height) / (.9 * shoulderHalf - .02 * height)));
    const apply6 = (x, y, z = 1) => apply2([x, apply5(x), -.002 * height], [0, Math.sin(y), Math.cos(y)], value19 - value20 * z);
    const value21 = apply6(.0105 * height, .62, 1.25);
    const value22 = apply6(shoulderHalf * .36, .8);
    const value23 = apply6(shoulderHalf * .64, .98, .7);
    const value24 = apply6(shoulderHalf * .93, 1.12, -.6);
    for (const [item7, item8] of [[value21, value22], [value22, value23], [value23, value24]]) {
      bodyDistanceField.cap(item7, item8, value19, value19, .0045 * height);
    }
    bodyDistanceField.ell(value21, [.0068 * height, .006 * height, .006 * height], .004 * height);
    neckLandmarks.collar = [value21, value22, value23, value24];
    const value25 = neckLandmarks.pit = apply2([0, profileY(.812), -.004 * height], [0, .42, 1], 0);
    bodyDistanceField.stroke([.03 * height, value22[1] + .012 * height, value22[2] - .012 * height], [shoulderHalf * .62, value23[1] + .011 * height, value23[2] - .013 * height], .021 * height, -.0032 * height * leanness);
    bodyDistanceField.stroke(value25, [0, value25[1] + .005 * height, value25[2] - .002 * height], .0145 * height, -.0021 * height * proportionsHelper5(.4, 1, leanness));
    const apply7 = (first, second) => {
      const value27 = proportionsHelper5(.2, 1.85, Math.pow(first, .85));
      return apply2([0, apply3(proportionsHelper5(.004, .07, first)), proportionsHelper5(-.0065, .0055, first) * height], [Math.sin(value27), 0, Math.cos(value27)], second);
    };
    const value26 = .0062 * height * proportionsHelper5(.92, 1.12, muscle) * proportionsHelper5(1, .74, chestBlend) * (1 - .12 * neckTaper);
    const apply8 = value27 => value26 - (6e-4 + .0019 * leanness * value27) * (1 - .4 * Math.max(chestBlend, neckTaper)) * height;
    const items = [apply7(0, apply8(1)), apply7(.34, apply8(1)), apply7(.68, apply8(.9)), apply7(1, apply8(.5))];
    neckLandmarks.cords = [value21, ...items].map(([item10, item11, item12], index4) => [item10 + (index4 ? .0058 : .004) * height, item11, item12 - (index4 ? .0015 : 0) * height]);
    bodyDistanceField.cap(value21, items[0], .0046 * height, value26 * .85, .006 * height);
    for (let index3 = 0; index3 < 3; index3++) {
      bodyDistanceField.cap(items[index3], items[index3 + 1], value26 * (index3 ? 1 : .85), value26, .0066 * height);
    }
    if (chestBlend < .5) {
      bodyDistanceField.ell(apply2([0, apply3(.027), 0], [0, 0, 1], .0024 * height), [.0062 * height, .0095 * height, .0058 * height], .004 * height, [-.12, 0, 0]);
    }
    if (flesh > .3) {
      for (const item9 of [.036, .058]) {
        bodyDistanceField.ell(apply2([0, apply3(item9), -.004 * height], [0, .1, -1], .004 * height), [.021 * height, .0092 * height, .0105 * height * proportionsHelper5(.8, 1.1, flesh)], .0055 * height);
      }
    } else {
      bodyDistanceField.ell(apply2([0, apply3(-.006), -.012 * height], [0, .35, -1], .0038 * height), [.0072 * height, .0085 * height, .0058 * height * proportionsHelper5(.8, 1.25, jointProminence)], .005 * height);
    }
    return bodyDistanceField;
  };
  const skinTorso = buildTorso(true);
  const drapeTorso = buildTorso(false);
  const upperArmLength = dimensions.upperArm;
  const forearmLength = dimensions.foreArm;
  const armBlendRadius = proportionsHelper5(.012, .005, muscleDefinition) * height;
  const armGirthScale = massScale * proportionsHelper5(.9, 1.05, muscle) * (1 + .28 * flesh) * (1 - .07 * boniness);
  const armField = new BodyDistanceField();
  armField.cap([0, 0, 0], [0, -upperArmLength, 0], .0198 * height * armGirthScale, .0158 * height * armGirthScale, .01 * height);
  armField.ell([.0015 * height, -.024 * height, 0], [.0285 * height * armMuscleScale, .041 * height * Math.sqrt(armMuscleScale), .0328 * height * armMuscleScale], proportionsHelper5(.013, .005, muscleDefinition) * height, [0, 0, .08]);
  armField.cap([.0135 * height * armMuscleScale, -.04 * height, 5e-4 * height], [.0165 * height * armMuscleScale, -.6 * upperArmLength, .001 * height], .0182 * height * armMuscleScale, .006 * height * armMuscleScale, armBlendRadius);
  armField.ell([-.0035 * height, -.575 * upperArmLength, .0118 * height * armMuscleScale], [.0168 * height * armMuscleScale, .315 * upperArmLength, .0172 * height * armMuscleScale], armBlendRadius, [.03, 0, 0]);
  armField.cap([-.002 * height, -.8 * upperArmLength, .0115 * height * armMuscleScale], [0, -upperArmLength - .01 * height, .0085 * height * armGirthScale], .0092 * height * armMuscleScale, .0045 * height, .006 * height);
  armField.cap([.0115 * height * armMuscleScale, -.6 * upperArmLength, .0035 * height], [.0095 * height * armMuscleScale, -.95 * upperArmLength, .0062 * height], .0068 * height * armMuscleScale, .0075 * height * armMuscleScale, armBlendRadius);
  armField.ell([.0092 * height * armMuscleScale, -.4 * upperArmLength, -.0122 * height * armMuscleScale], [.0128 * height * armMuscleScale, .27 * upperArmLength, .0142 * height * armMuscleScale], armBlendRadius, [0, 0, .05]);
  armField.ell([-.0082 * height * armMuscleScale, -.47 * upperArmLength, -.0122 * height * armMuscleScale], [.0132 * height * armMuscleScale, .33 * upperArmLength, .0148 * height * armMuscleScale], armBlendRadius);
  armField.cap([0, -.68 * upperArmLength, -.0108 * height * armGirthScale], [0, -.97 * upperArmLength, -.0102 * height * armGirthScale], .0088 * height * armGirthScale, .0082 * height * armGirthScale, .006 * height);
  if (flesh > .3) {
    armField.ell([-.0045 * height * armGirthScale, -.56 * upperArmLength, -.0072 * height * armGirthScale], [.0205 * height * armGirthScale, .33 * upperArmLength, .0218 * height * armGirthScale * proportionsHelper5(.86, 1.08, flesh)], .0065 * height, [.05, 0, 0]);
    armField.ell([0, -upperArmLength - .3 * forearmLength, .001 * height], [.0192 * height * armGirthScale, .33 * forearmLength, .0205 * height * armGirthScale * proportionsHelper5(.9, 1.04, flesh)], .0065 * height);
  }
  armField.ell([0, -upperArmLength + .0015 * height, -.0118 * height * armGirthScale - .0016 * height * jointProminence], [.0082 * height * jointScale, .011 * height * jointScale, .0084 * height * jointScale], proportionsHelper5(.0055, .0035, jointProminence) * height);
  armField.ell([-.0148 * height * armGirthScale - .0022 * height * jointProminence, -upperArmLength + .004 * height, -.001 * height], [.0058 * height * jointScale, .0085 * height, .0068 * height * jointScale], proportionsHelper5(.006, .004, jointProminence) * height);
  armField.ell([.0128 * height * armGirthScale + .0022 * height * jointProminence, -upperArmLength + .001 * height, -.002 * height], [.0056 * height * jointScale, .0078 * height, .0062 * height * jointScale], proportionsHelper5(.006, .004, jointProminence) * height);
  armField.flat([0, -upperArmLength, 0], [0, -upperArmLength - forearmLength, 0], [.0156 * height * armGirthScale, .017 * height * armGirthScale], [.0088 * height * armGirthScale * jointScale, .0133 * height * armGirthScale * jointScale], .01 * height);
  armField.cap([.0122 * height * armMuscleScale, -.87 * upperArmLength, .0025 * height], [.0112 * height * armMuscleScale, -upperArmLength - .17 * forearmLength, .0082 * height * armMuscleScale], .0078 * height * armMuscleScale, .0116 * height * armMuscleScale, armBlendRadius);
  armField.cap([.0112 * height * armMuscleScale, -upperArmLength - .17 * forearmLength, .0082 * height * armMuscleScale], [.004 * height, -upperArmLength - .64 * forearmLength, .0098 * height * armGirthScale], .0116 * height * armMuscleScale, .0048 * height * armMuscleScale, armBlendRadius);
  armField.ell([.0088 * height * armMuscleScale, -upperArmLength - .29 * forearmLength, -.0062 * height * armMuscleScale], [.0102 * height * armMuscleScale, .285 * forearmLength, .011 * height * armMuscleScale], armBlendRadius, [.03, 0, -.03]);
  armField.ell([-.0086 * height * armMuscleScale, -upperArmLength - .25 * forearmLength, 5e-4 * height], [.0124 * height * armMuscleScale, .315 * forearmLength, .0152 * height * armMuscleScale], armBlendRadius, [0, 0, .05]);
  armField.cap([0, -upperArmLength - .02 * forearmLength, -.0128 * height * armGirthScale], [.0015 * height, -upperArmLength - .95 * forearmLength, -.0098 * height * armGirthScale], .0052 * height, .0046 * height, .006 * height);
  armField.ell([.0052 * height * armGirthScale + .001 * height * jointProminence, -upperArmLength - forearmLength + .0105 * height, -.0104 * height * armGirthScale - .0012 * height * jointProminence], [.0056 * height * jointScale, .0085 * height, .0058 * height * jointScale], .0038 * height);
  if (jointProminence > .3) {
    armField.stroke([.0105 * height * armGirthScale, -upperArmLength - .36 * forearmLength, -.0052 * height * armGirthScale], [.0092 * height * armGirthScale, -upperArmLength - .93 * forearmLength, -.0038 * height * armGirthScale], .0085 * height, -.0026 * height * jointProminence);
  }
  for (const item of [.0018, -.0034]) {
    armField.stroke([-.0092 * height * armGirthScale, -upperArmLength - .7 * forearmLength, item * height], [-.0088 * height * armGirthScale, -upperArmLength - forearmLength, item * .8 * height], .0042 * height, .0019 * height * leanness);
  }
  if (flesh > .3) {
    for (let index = 0; index < 6; index++) {
      const value = index / 6 * Math.PI * 2;
      const value2 = (index + 1) / 6 * Math.PI * 2;
      const value3 = .0125 * height * armGirthScale;
      const value4 = -upperArmLength - .9 * forearmLength;
      armField.stroke([Math.sin(value) * value3 * .75, value4, Math.cos(value) * value3], [Math.sin(value2) * value3 * .75, value4, Math.cos(value2) * value3], .0085 * height, -.0042 * height * flesh);
    }
    armField.stroke([.0105 * height * armGirthScale, -upperArmLength + .004 * height, -.0135 * height * armGirthScale], [.0115 * height * armGirthScale, -upperArmLength - .004 * height, -.0125 * height * armGirthScale], .008 * height, -.0035 * height * flesh);
  }
  const handScale = proportionsLimit20 * proportionsHelper5(1.14, 1, chestBlend) * proportionsHelper5(.96, 1.08, bulk);
  const wristY = -upperArmLength - forearmLength;
  const palmLength = dimensions.palm;
  const handSize = height * handScale;
  const digits = createHandDigits(dimensions, height, handScale, jointScale, flesh);
  const palmField = new BodyDistanceField();
  palmField.flat([0, wristY + .01 * height, 0], [0, wristY - .014 * height, 0], [.0086 * height * armGirthScale, .0135 * height * armGirthScale], [.0088 * handSize, .0165 * handSize], .01 * height);
  palmField.flat([.0012 * height, wristY - .2 * palmLength, 0], [.0016 * height, wristY - .99 * palmLength, -4e-4 * height], [.0088 * handSize, .0182 * handSize], [.0074 * handSize, .0226 * handSize], .008 * height);
  palmField.box([.0016 * height, wristY - .58 * palmLength, -3e-4 * height], [.0074 * handSize, .42 * palmLength, .02 * handSize], .006 * height, .006 * height);
  palmField.cap([-.004 * handSize, wristY - .12 * palmLength, .0075 * handSize], digits[4].o, .0095 * handSize, .0086 * handSize, .006 * height);
  palmField.ell([-.0068 * handSize, wristY - .42 * palmLength, .0122 * handSize], [.0104 * handSize, .4 * palmLength, .0114 * handSize], .0088 * height, [-.3, 0, .06]);
  palmField.ell([-.0052 * handSize, wristY - .5 * palmLength, -.0142 * handSize], [.0088 * handSize, .42 * palmLength, .0096 * handSize], .0088 * height);
  for (let index2 = 0; index2 < 4; index2++) {
    const [, value5, value6] = digits[index2].o;
    palmField.ell([-.0044 * handSize, value5 + .13 * palmLength, value6 * .98], [.0062 * handSize, .0082 * height, .0062 * handSize], .0035 * height);
    palmField.ell([.0048 * handSize, value5 + .002 * height, value6], [.0066 * handSize * jointScale, .0085 * height, .0058 * handSize * jointScale], .003 * height);
    if (index2 < 3) {
      const [, value7, value8] = digits[index2 + 1].o;
      const ratio = (value5 + value7) / 2;
      const ratio2 = (value6 + value8) / 2;
      palmField.cap([-4e-4 * handSize, ratio + .1 * palmLength, ratio2], [-8e-4 * handSize, ratio - .0085 * height, ratio2], .0058 * handSize, .0034 * handSize, .004 * height);
      palmField.stroke([.0102 * handSize, ratio + .2 * palmLength, ratio2], [.0092 * handSize, ratio - .004 * height, ratio2], .0084 * handSize, -.0013 * height);
    }
    palmField.stroke([.0096 * handSize, value5 + .16 * palmLength, value6 * .95], [.0098 * handSize, wristY - .06 * palmLength, value6 * .3], .0036 * handSize, .0011 * height * leanness);
  }
  palmField.stroke([-.0112 * handSize, wristY - .44 * palmLength, 2e-4 * handSize], [-.0108 * handSize, wristY - .72 * palmLength, -.0042 * handSize], .0142 * handSize, -.0024 * height);
  palmField.cap([digits[4].o[0] + .001 * height, digits[4].o[1] - .004 * height, digits[4].o[2] - .002 * height], [6e-4 * height, wristY - .8 * palmLength, .0202 * handSize], .0068 * handSize, .0066 * handSize, .006 * height);
  const thighLength = dimensions.thigh;
  const shinLength = dimensions.shin;
  const legBlendRadius = proportionsHelper5(.015, .0078, muscleDefinition) * height;
  const legGirthScale = massScale * proportionsHelper5(.93, 1.04, muscle) * proportionsHelper5(1, 1.06, chestBlend) * (1 + .18 * flesh) * (1 - .06 * boniness);
  const legMuscleScale = proportionsHelper5(.8, 1.17, muscle) * massScale * proportionsHelper5(1, 1.05, chestBlend) * (1 + .08 * flesh);
  const kneeScale = legGirthScale * jointScale * (1 + .05 * boniness);
  const legField = new BodyDistanceField();
  legField.cap([0, .012 * height, -.002 * height], [0, -thighLength, .002 * height], proportionsHelper5(.04, .0445, chestBlend) * height * legGirthScale, .0218 * height * legGirthScale, .018 * height);
  legField.ell([-.0135 * height, -.19 * thighLength, -.001 * height], [.031 * height * legGirthScale, .24 * thighLength, .037 * height * legGirthScale], .016 * height);
  legField.ell([.0025 * height, -.45 * thighLength, .0182 * height * legMuscleScale], [.0185 * height * legMuscleScale, .4 * thighLength, .0196 * height * legMuscleScale], legBlendRadius, [.03, 0, 0]);
  legField.ell([.0182 * height * legMuscleScale, -.5 * thighLength, .0062 * height], [.0188 * height * legMuscleScale, .375 * thighLength, .025 * height * legMuscleScale], legBlendRadius, [.02, 0, .02]);
  legField.ell([-.0132 * height * legMuscleScale, -.79 * thighLength, .0112 * height * legMuscleScale], [.0152 * height * legMuscleScale, .172 * thighLength, .0158 * height * legMuscleScale], legBlendRadius * .75, [0, 0, -.14]);
  legField.ell([.0092 * height * legMuscleScale, -.53 * thighLength, -.0165 * height * legMuscleScale], [.0172 * height * legMuscleScale, .36 * thighLength, .0182 * height * legMuscleScale], legBlendRadius);
  legField.ell([-.0098 * height * legMuscleScale, -.52 * thighLength, -.0165 * height * legMuscleScale], [.0178 * height * legMuscleScale, .37 * thighLength, .0186 * height * legMuscleScale], legBlendRadius);
  for (const [item2, item3] of [[.0152, -.0102], [-.0152, -.0108]]) {
    legField.cap([item2 * .9 * height * legGirthScale, -.8 * thighLength, (item3 - .004) * height * legGirthScale], [item2 * height * legGirthScale, -thighLength - .012 * height, item3 * height * legGirthScale], .0062 * height, .0046 * height, .006 * height);
  }
  legField.ell([0, -thighLength + .001 * height, .001 * height], [.0212 * height * kneeScale, .027 * height, .0202 * height * kneeScale], .01 * height);
  legField.ell([-.016 * height * kneeScale, -thighLength - .004 * height, .004 * height], [.0082 * height, .0155 * height, .0112 * height], .007 * height);
  legField.ell([-4e-4 * height, -thighLength + .0062 * height, .0188 * height * kneeScale], [.0136 * height * jointScale, .0158 * height * jointScale, .0088 * height * jointScale], proportionsHelper5(.0055, .0032, leanness) * height, [.1, 0, 0]);
  legField.cap([0, -thighLength - .007 * height, .0192 * height * kneeScale], [4e-4 * height, -thighLength - .034 * height, .0162 * height * kneeScale], .0054 * height, .006 * height, .0045 * height);
  legField.ell([4e-4 * height, -thighLength - .0365 * height, .0158 * height * kneeScale], [.0068 * height, .0085 * height, .0056 * height * jointScale], .005 * height);
  legField.ell([.016 * height * legGirthScale, -thighLength - .026 * height, -.004 * height], [.0058 * height * jointScale, .0082 * height, .006 * height], .006 * height);
  if (flesh > .3) {
    legField.ell([-.0015 * height, -.8 * thighLength, .0078 * height * legGirthScale], [.0268 * height * legGirthScale, .155 * thighLength, .0232 * height * legGirthScale * proportionsHelper5(.9, 1.05, flesh)], .005 * height, [-.06, 0, .05]);
    legField.ell([-.0165 * height * legGirthScale, -thighLength - .01 * height, .0035 * height], [.0122 * height, .0235 * height, .0145 * height].map(item4 => item4 * proportionsHelper5(.9, 1.1, flesh)), .0045 * height);
    legField.stroke([.019 * height * legGirthScale, -thighLength - .045 * height, .014 * height * legGirthScale], [-.02 * height * legGirthScale, -thighLength - .041 * height, .012 * height * legGirthScale], .013 * height, -.0048 * height * flesh);
  }
  legField.cap([0, -thighLength, -.001 * height], [0, -thighLength - shinLength, -.004 * height], .0205 * height * legGirthScale, .0112 * height * legGirthScale, .01 * height);
  legField.cap([-.002 * height, -thighLength - .09 * shinLength, .0128 * height * legGirthScale], [-.0015 * height, -thighLength - .92 * shinLength, .0052 * height], .0072 * height * legGirthScale, .0062 * height * legGirthScale, proportionsHelper5(.008, .0045, leanness) * height);
  legField.ell([.0082 * height * legGirthScale, -thighLength - .31 * shinLength, .0076 * height * legGirthScale], [.0098 * height * legMuscleScale, .29 * shinLength, .0112 * height * legMuscleScale], legBlendRadius * .8, [.02, 0, 0]);
  legField.cap([.0148 * height * legGirthScale, -thighLength - .12 * shinLength, -.0025 * height], [.0092 * height * legGirthScale, -thighLength - .78 * shinLength, -.0035 * height], .0068 * height * legMuscleScale, .0048 * height, legBlendRadius * .8);
  legField.ell([-.0112 * height * legMuscleScale, -thighLength - .285 * shinLength, -.0128 * height * legMuscleScale], [.0172 * height * legMuscleScale, .215 * shinLength, .0205 * height * legMuscleScale], legBlendRadius * .85, [.06, 0, .05]);
  legField.ell([.0108 * height * legMuscleScale, -thighLength - .245 * shinLength, -.0118 * height * legMuscleScale], [.0158 * height * legMuscleScale, .192 * shinLength, .0188 * height * legMuscleScale], legBlendRadius * .85, [.06, 0, -.05]);
  legField.ell([0, -thighLength - .48 * shinLength, -.0068 * height * legMuscleScale], [.0172 * height * legMuscleScale, .225 * shinLength, .0142 * height * legMuscleScale], .007 * height);
  legField.cap([0, -thighLength - .62 * shinLength, -.0122 * height], [0, -thighLength - shinLength, -.0158 * height], .0064 * height * legGirthScale, .0046 * height * jointScale, .0055 * height);
  legField.cap([0, -thighLength - shinLength + .01 * height, -.004 * height], [0, -thighLength - shinLength - .026 * height, -.002 * height], .0122 * height * legGirthScale, .0135 * height * legGirthScale, .008 * height);
  legField.ell([-.0112 * height * legGirthScale, -thighLength - shinLength + .0065 * height, 8e-4 * height], [.0062 * height * jointScale, .0088 * height, .008 * height], .0058 * height);
  legField.ell([.0112 * height * legGirthScale, -thighLength - shinLength + .001 * height, -.0025 * height], [.006 * height * jointScale, .0088 * height, .007 * height], .0058 * height);
  const armCos = Math.cos(bindArmAngle);
  const armSin = Math.sin(bindArmAngle);
  const legCos = Math.cos(bindLegAngle);
  const legSin = Math.sin(bindLegAngle);
  const hipHalf = dimensions.hipHalf;
  const sampleArmInBindPose = (x, y, z) => {
    const value9 = Math.abs(x) - shoulderHalf;
    const value10 = y - shoulderY;
    return armField.at(value9 * armCos + value10 * armSin, -value9 * armSin + value10 * armCos, z);
  };
  const sampleLegInBindPose = (x, y, z) => {
    const value9 = Math.abs(x) - hipHalf;
    const value10 = y - hipJointY;
    return legField.at(value9 * legCos + value10 * legSin, -value9 * legSin + value10 * legCos, z);
  };
  const armJoinRadius = .02 * height;
  const legJoinRadius = .022 * height;
  const flexScale = (proportionsHelper5(.42, 1.18, muscle) + .25 * flesh) * proportionsHelper5(1, .86, chestBlend) * height;
  const asymmetricFalloff = (x, y, z, w) => proportionsHelper6(1, 0, x < y ? (y - x) / z : (x - y) / w);
  const sampleLimbFlex = (value9, value10, value11, value12, value13 = false) => {
    const value14 = value9 < 0 ? -1 : 1;
    const matches = value10 > hipJointY + .04 * height;
    const value15 = Math.abs(value9) - (matches ? shoulderHalf : hipHalf);
    const value16 = value10 - (matches ? shoulderY : hipJointY);
    const value17 = matches ? armCos : legCos;
    const value18 = matches ? armSin : legSin;
    const value19 = value15 * value18 - value16 * value17;
    const value20 = value15 * value17 + value16 * value18;
    const value21 = Math.hypot(value20, value11) || 1;
    const ratio3 = value20 / value21;
    const ratio4 = value11 / value21;
    let result;
    let result2;
    let result3 = 0;
    let result4 = 0;
    let result5 = 0;
    let result6;
    if (matches) {
      const value22 = ratio4 * .97 - ratio3 * .24;
      result = (.0135 * asymmetricFalloff(value19, .52 * upperArmLength, .32 * upperArmLength, .27 * upperArmLength) - .0035 * asymmetricFalloff(value19, .88 * upperArmLength, .12 * upperArmLength, .1 * upperArmLength)) * proportionsHelper6(0, .95, value22) - .0045 * asymmetricFalloff(value19, .48 * upperArmLength, .34 * upperArmLength, .34 * upperArmLength) * proportionsHelper6(.1, .9, -value22) + .006 * asymmetricFalloff(value19, upperArmLength + .2 * forearmLength, .17 * forearmLength, .34 * forearmLength) * proportionsHelper6(-.1, .95, ratio4 * .6 + ratio3 * .8) + .0065 / proportionsHelper5(.42, 1.18, muscle) * asymmetricFalloff(value19, upperArmLength + .004 * height, .03 * height, .024 * height) * proportionsHelper6(.45, .95, -ratio4);
      result2 = .0085 * asymmetricFalloff(value19, .15 * upperArmLength, .44 * upperArmLength, .3 * upperArmLength) * proportionsHelper6(-.1, .9, ratio3);
      result6 = .7 * proportionsHelper7(value19, upperArmLength, .032 * height) * proportionsHelper6(.2, .85, value22);
      const value23 = halfWidth.at(Math.min(value10, profileY(.755)));
      const value24 = proportionsHelper4((value16 + .175 * height) / (.15 * height));
      const value25 = value13 ? 0 : proportionsHelper6(.45, 1, value24);
      const value26 = value24 * proportionsHelper6(.055 * height, -.03 * height, value16) * proportionsHelper6(.35, 1, Math.abs(value9) / value23) * (value13 ? 1 : proportionsHelper6(-.012 * height, -.034 * height, value20));
      result3 = Math.max(0, shoulderHalf + proportionsHelper5(.006, .03, value25) * height - value23) * value26;
      result4 = proportionsHelper5(.022, .04, value25) * height * value24 * value26;
      result5 = -.013 * height * proportionsHelper6(.062 * height, .012 * height, value19) * proportionsHelper6(-.05 * height, -.02 * height, value19) * proportionsHelper6(0, .8, -ratio4) * proportionsHelper6(-.044 * height, -.03 * height, value20);
    } else {
      result = .0085 * asymmetricFalloff(value19, .56 * thighLength, .36 * thighLength, .28 * thighLength) * proportionsHelper6(0, .9, ratio4) + .0075 * asymmetricFalloff(value19, .6 * thighLength, .34 * thighLength, .3 * thighLength) * proportionsHelper6(.1, .9, -ratio4) + .0095 * height / flexScale * (asymmetricFalloff(value19, thighLength - .024 * height, .03 * height, .022 * height) + asymmetricFalloff(value19, thighLength + .022 * height, .02 * height, .026 * height)) * proportionsHelper6(.35, .9, ratio4) + (.0052 + .004 * flesh) * height / flexScale * (proportionsHelper7(value19, thighLength - .034 * height, .022 * height) + proportionsHelper7(value19, thighLength + .034 * height, .022 * height)) * proportionsHelper6(.2, .9, -ratio4);
      result6 = proportionsHelper7(value19, thighLength + .004 * height, .042 * height) * proportionsHelper6(.1, .75, -ratio4);
      const value27 = thighLength + proportionsHelper5(.33, .27, proportionsHelper6(-.5, .5, ratio3)) * shinLength;
      result2 = (.0115 * asymmetricFalloff(value19, value27 - .02 * shinLength, .18 * shinLength, .18 * shinLength) * proportionsHelper5(1, .72, proportionsHelper6(.5, .1, Math.abs(ratio3))) - .0045 * asymmetricFalloff(value19, value27 + .27 * shinLength, .11 * shinLength, .3 * shinLength)) * proportionsHelper6(-.1, .75, -ratio4);
    }
    const value28 = result6 > .12 || Math.abs(result) >= Math.abs(result2);
    const value29 = (value28 ? result : result2) * flexScale;
    const distance = Math.hypot(result3, result4);
    value12[5] = 0;
    if (distance > Math.abs(value29)) {
      value12[0] = result3 / distance * value14;
      value12[1] = result4 / distance;
      value12[2] = 0;
      value12[3] = proportionsLimit18 + (value14 < 0 ? proportionsLimit19 : 0);
      value12[4] = 1;
      return distance;
    }
    value12[4] = 0;
    if (result5 < -Math.abs(value29)) {
      value12[0] = ratio3 * value17 * value14;
      value12[1] = ratio3 * value18;
      value12[2] = ratio4;
      value12[3] = proportionsLimit18 + (value14 < 0 ? proportionsLimit19 : 0);
      return result5;
    }
    value12[0] = ratio3 * value17 * value14;
    value12[1] = ratio3 * value18;
    value12[2] = ratio4;
    value12[3] = (matches ? value28 ? proportionsLimit11 : proportionsLimit12 : value28 ? proportionsLimit13 : proportionsLimit14) + (value14 < 0 ? proportionsLimit19 : 0);
    value12[5] = result6 > .12 ? result6 : 0;
    return value29;
  };
  return {
    spec: body,
    d: dimensions,
    h: height,
    fem: chestBlend,
    mass: massScale,
    cut: muscleDefinition,
    bony: boniness,
    flesh,
    old: faceLines,
    lean: leanness,
    knob: jointProminence,
    lines: neckLandmarks,
    y: profileY,
    torso: skinTorso.at,
    drape: drapeTorso.at,
    neckR: neckRadiusFraction * height,
    arm: armField.at,
    palm: palmField.at,
    hand: digits,
    leg: legField.at,
    armOut: (x, y, z, w) => {
      w[0] = shoulderHalf + x * armCos - y * armSin;
      w[1] = shoulderY + x * armSin + y * armCos;
      w[2] = z;
    },
    legOut: (x, y, z, w) => {
      w[0] = hipHalf + x * legCos - y * legSin;
      w[1] = hipJointY + x * legSin + y * legCos;
      w[2] = z;
    },
    armB: sampleArmInBindPose,
    legB: sampleLegInBindPose,
    work: sampleLimbFlex,
    whole: (x, y, z) => {
      let result = skinTorso.at(x, y, z);
      if (y > shoulderY - (upperArmLength + forearmLength + palmLength) * armCos - .1 && Math.abs(x) > shoulderHalf * .4) {
        result = proportionsHelper8(result, sampleArmInBindPose(x, y, z), armJoinRadius);
      }
      if (y < hipJointY + .12) {
        result = proportionsHelper8(result, sampleLegInBindPose(x, y, z), legJoinRadius);
      }
      return result;
    }
  };
}
// Construct the left index through little finger followed by the thumb, with a local basis, bent path and distance samplers in both digit and arm coordinates.
function createHandDigits(dimensions, height, handScale, jointScale, flesh) {
  const wristY = -(dimensions.upperArm + dimensions.foreArm);
  const palmLength = dimensions.palm;
  const fingerLength = dimensions.fingers * proportionsLimit20;
  const digits = [];
  const createDigit = (value, value2, value3, value4, value5, value6, items, thumb) => {
    const apply = value9 => {
      const ratio = 1 / Math.hypot(...value9);
      return [value9[0] * ratio, value9[1] * ratio, value9[2] * ratio];
    };
    const items2 = apply(value3).map(item7 => -item7);
    const value7 = value2[0] * items2[0] + value2[1] * items2[1] + value2[2] * items2[2];
    const value8 = apply([value2[0] - items2[0] * value7, value2[1] - items2[1] * value7, value2[2] - items2[2] * value7]);
    const items3 = [value8[1] * items2[2] - value8[2] * items2[1], value8[2] * items2[0] - value8[0] * items2[2], value8[0] * items2[1] - value8[1] * items2[0]];
    const items4 = [...value8, ...items2, ...items3];
    const to = value9 => [0, 1, 2].map(item7 => value[item7] + items4[item7] * value9[0] + items4[3 + item7] * value9[1] + items4[6 + item7] * value9[2]);
    const at = items.map(item7 => [-Math.sin(value6 * item7 * item7) * value4 * item7 * .62, -Math.cos(value6 * item7 * item7) * value4 * item7, 0]);
    const own = createDigitDistanceField(at, value5 * height * handScale, height, jointScale, flesh, thumb);
    return {
      o: value,
      m: items4,
      at,
      r: value5 * height * handScale,
      thumb,
      path: [to([0, .34 * palmLength, 0]), ...at.map(to)],
      to,
      own,
      arm: (x, y, z) => {
        x -= value[0];
        y -= value[1];
        z -= value[2];
        return own(x * items4[0] + y * items4[1] + z * items4[2], x * items4[3] + y * items4[4] + z * items4[5], x * items4[6] + y * items4[7] + z * items4[8]);
      }
    };
  };
  for (const [item, item2, item3, item4, item5, item6] of [[.04, .0166, .94, .0058, .16, .085], [0, .0056, 1.02, .006, .19, .02], [.045, -.0055, .95, .0057, .25, -.05], [.16, -.016, .77, .005, .32, -.13]]) {
    digits.push(createDigit([.0012 * height, wristY - palmLength * (1 - item), item2 * height * handScale], [1, 0, 0], [0, -1, item6], fingerLength * item3, item4, item5, [0, .43, .73, .92], false));
  }
  digits.push(createDigit([-palmLength * .1, wristY - palmLength * .35, palmLength * .45], [.72, 0, .7], [-.12, -.83, .55 * handScale], .049 * height * proportionsLimit20, .0069, .12, [0, .52, .9], true));
  return digits;
}
// Join tapered segments with pads and knuckles in digit space, using a separate three-point radius profile and an extra pad for the thumb.
function createDigitDistanceField(points, radius, height, jointScale, flesh, isThumb) {
  const field = new BodyDistanceField();
  const segmentCount = points.length - 1;
  const radiusFactors = isThumb ? [1.16, 1.02, .92] : [1.05, 1.01, .95, .84];
  const waistFactor = proportionsHelper5(.045, -.04, flesh);
  const knuckleScale = proportionsHelper5(jointScale, .96, flesh * .6);
  for (let index = 0; index < segmentCount; index++) {
    const point = points[index];
    const point2 = points[index + 1];
    const distance = Math.hypot(point2[0] - point[0], point2[1] - point[1]);
    const angle = Math.atan2(point2[0] - point[0], point[1] - point2[1]);
    const matches = index === segmentCount - 1;
    const value = matches ? .62 : .52;
    field.cap(point, point2, radiusFactors[index] * radius, radiusFactors[index + 1] * radius, .0014 * height, -waistFactor * radius);
    field.ell([proportionsHelper5(point[0], point2[0], value) - .26 * radius, proportionsHelper5(point[1], point2[1], value), 0], [(matches ? .8 : .84) * radius, (matches ? .6 : .46) * distance, (isThumb && matches ? 1.1 : .93) * radius], .0018 * height, [0, 0, angle]);
    if (index) {
      field.ell([point[0] + .2 * radius, point[1], 0], [.9 * radius * radiusFactors[index] * knuckleScale, 1.2 * radius, 1.035 * radius * radiusFactors[index] * knuckleScale], .0019 * height, [0, 0, angle]);
    }
  }
  if (isThumb) {
    field.ell([-.1 * radius, .4 * points[1][1], -1.35 * radius], [.78 * radius, -.62 * points[1][1], 1.45 * radius], .0025 * height);
  }
  return field.at;
}
const proportionsSettings6 = {
  round: {
    ew: 1.75,
    eu: 1.2,
    el: .86,
    ei: .5,
    eo: .5,
    tilt: -.03,
    open: 1
  },
  almond: {
    ew: 2.05,
    eu: .95,
    el: .52,
    ei: .7,
    eo: .95,
    tilt: .13
  },
  narrow: {
    ew: 2,
    eu: .63,
    el: .35,
    ei: .62,
    eo: .8,
    ep: .05,
    tilt: .08
  },
  hooded: {
    ew: 1.85,
    eu: .86,
    el: .52,
    ei: .55,
    eo: .6,
    tilt: -.07,
    ci: .36,
    co: -.34,
    open: .82
  },
  wide: {
    ew: 2.25,
    eu: 1.34,
    el: .86,
    ei: .5,
    eo: .58,
    tilt: .04,
    open: 1
  }
};
const proportionsSettings7 = {
  straight: {
    nr: 8.9,
    nb: .48,
    ny: 7.85,
    nt: .8,
    nx: 1.42
  },
  broad: {
    nr: 8.4,
    nb: .76,
    ny: 7.85,
    nz: 10.65,
    nt: 1.32,
    nx: 2.3,
    nw: 7.55
  },
  button: {
    nr: 8.15,
    nb: .46,
    hump: -.4,
    ny: 8.75,
    nz: 10.25,
    nt: .86,
    nx: 1.3,
    nw: 8.1
  },
  hook: {
    ry: 12.5,
    nr: 9.1,
    nb: .46,
    hump: .65,
    ny: 7.2,
    nz: 11.8,
    nt: .8,
    nx: 1.5,
    nw: 7.65
  },
  flat: {
    ry: 11.8,
    nr: 7.85,
    nb: .85,
    hump: -.15,
    ny: 8.25,
    nz: 9.85,
    nt: 1.15,
    nx: 2.05,
    nw: 7.8
  }
};
const proportionsSettings8 = {
  straight: {
    by: 13.35,
    bY: 13.5,
    arch: .08,
    bt: .8,
    taper: .5
  },
  arched: {
    by: 13.35,
    bY: 13.5,
    arch: .85,
    bt: .64,
    taper: .22
  },
  thick: {
    bx: .98,
    by: 13.25,
    bY: 13.35,
    arch: .32,
    bt: 1.2,
    taper: .6,
    bush: .75
  },
  thin: {
    by: 13.6,
    bY: 13.65,
    arch: .42,
    bt: .38
  },
  angry: {
    bx: .98,
    by: 12.85,
    bY: 14.25,
    arch: .14,
    bt: .94
  },
  slit: {
    by: 13.2,
    bY: 13.8,
    arch: .28,
    bt: .8
  }
};

export { AppearanceRandom, AthleteAtlas, BodyDistanceField, CubicProfile, athleteReliefAndWeaveGLSL, colorBrightness, createAthleteBodyFields, findSurfaceDistanceAlongRay, proportionsHelper1, proportionsHelper11, proportionsHelper12, proportionsHelper13, proportionsHelper2, proportionsHelper21, proportionsHelper23, proportionsHelper24, proportionsHelper25, proportionsHelper27, proportionsHelper28, proportionsHelper29, proportionsHelper3, proportionsHelper30, proportionsHelper31, proportionsHelper32, proportionsHelper33, proportionsHelper4, proportionsHelper5, proportionsHelper6, proportionsHelper7, proportionsHelper8, proportionsHelper9, proportionsLimit11, proportionsLimit12, proportionsLimit13, proportionsLimit15, proportionsLimit16, proportionsLimit17, proportionsLimit18, proportionsLimit19, proportionsLimit20, proportionsLimit21, proportionsSettings2, proportionsSettings4, proportionsSettings5, proportionsSettings6, proportionsSettings7, proportionsSettings8, proportionsSource1, proportionsText1, repaintAthleteAtlases, shadeColor }
