// Shared limb bands, pad shapes, labels and side selection. See issues 077.

import { clampBodyValue, findSurfaceDistanceAlongRay, mixBodyValue, smoothBodyFalloff, smoothFieldMinimum } from './fields.js'
import { sampleCatmullRom } from './head.js'
import { athleteBoneIndex } from './skeleton.js'
import { clothShadow } from './sweep.js'
import { colorBrightness, paintAthleteNumber, shadeColor } from './atlas.js'

const bandFullTurn = Math.PI * 2;
const bandFrontAngle = 0;
const bandOuterAngle = Math.PI / 2;
const bandBackAngle = Math.PI;
const bandInnerAngle = -Math.PI / 2;
class LimbBandBuilder {
  constructor(x, leg, below) {
    this.t = x;
    this.leg = leg;
    this.below = below;
    const {
      b: value4
    } = x;
    const value5 = this.h = value4.h;
    const value6 = value4.d.upperArm + value4.d.foreArm;
    const value7 = -value6 - value4.d.palm * .5;
    const items = value4.hand.filter(item26 => !item26.thumb);
    this.f = leg ? value4.leg : (x2, y, z) => {
      if (y > .03 * value5 - value6) {
        return value4.arm(x2, y, z);
      }
      let result2 = smoothFieldMinimum(value4.arm(x2, y, z), value4.palm(x2, y, z), .009 * value5);
      if (y < value7) {
        for (const item26 of items) {
          result2 = Math.min(result2, item26.arm(x2, y, z));
        }
      }
      return result2;
    };
  }
  h;
  f;
  back(value4) {
    const {
      thigh,
      shin
    } = this.t.b.d;
    if (this.leg) {
      return -.004 * this.h * smoothBodyFalloff(value4, thigh + shin * .28, shin * .5);
    }
    return 0;
  }
  r(x, y, z = .03 * this.h) {
    return findSurfaceDistanceAlongRay(this.f, 0, -x, this.back(x), Math.sin(y), 0, Math.cos(y), z, .1 * this.h, 4e-5) + this.below(x);
  }
  p(x, y, z = 0) {
    const value4 = this.r(x, y) + z;
    return [Math.sin(y) * value4, -x, this.back(x) + Math.cos(y) * value4];
  }
  tube(value4) {
    const {
      g: items,
      atlas,
      wraps
    } = this.t;
    const {
      rows,
      H: value42
    } = value4;
    const value5 = value4.cols ?? this.t.n(12, 8);
    const value6 = value5 + 1;
    const float64Array2 = new Float64Array(2);
    const value7 = new Float32Array(value6).fill(.03 * this.h);
    const apply3 = value12 => value4.vs ? value4.vs[value12] : value12 / rows;
    const value8 = items.grid(rows, value5, (x, y, z) => {
      const value12 = bandInnerAngle + y % value5 / value5 * bandFullTurn;
      value4.at(apply3(x), value12, float64Array2);
      const value13 = (value7[y] = this.r(float64Array2[0], value12, value7[y])) + float64Array2[1];
      z[0] = Math.sin(value12) * value13;
      z[1] = -float64Array2[0];
      z[2] = this.back(float64Array2[0]) + Math.cos(value12) * value13;
    });
    items.gridNormals(value8, rows, value5, true);
    const float32Array = new Float32Array(value6);
    const value9 = value8.v0 + (rows >> 1) * value6;
    for (let index16 = 1; index16 < value6; index16++) {
      const value10 = (value9 + index16) * 3;
      float32Array[index16] = float32Array[index16 - 1] + Math.hypot(items.pos[value10] - items.pos[value10 - 3], items.pos[value10 + 1] - items.pos[value10 - 2], items.pos[value10 + 2] - items.pos[value10 - 1]);
    }
    const apply4 = value12 => {
      const value13 = ((value12 - bandInnerAngle) / bandFullTurn % 1 + 1) % 1 * value5;
      const minValue = Math.min(value5 - 1, Math.floor(value13));
      return mixBodyValue(float32Array[minValue], float32Array[minValue + 1], value13 - minValue);
    };
    const value11 = atlas.rect(float32Array[value5], value42, value4.dens, (x, y, z) => value4.paint(x, y, z, apply4));
    items.map(value8, value11, (item26, index17, item27, item28, item29) => {
      const value12 = item26 - value8.v0;
      item29[0] = float32Array[value12 % value6];
      item29[1] = clampBodyValue(apply3(Math.floor(value12 / value6)), .002, .998) * value42;
    });
    if (value4.edge) {
      items.rim(items.rowEdges(value8, value5, 0, false), value4.edge, .007, .7);
      items.rim(items.rowEdges(value8, value5, rows, true), value4.edge, 0, .8);
      items.end(value8);
    }
    if (value4.worn) {
      wraps.push({
        limb: this.leg ? "leg" : "arm",
        side: value4.side,
        from: value4.worn[0],
        to: value4.worn[1]
      });
    }
    return value8;
  }
  band(value4) {
    const ratio = 2 / (value4.p ?? 3);
    const value5 = value4.low ?? -4e-4 * this.h;
    const value6 = value4.half * 2 + value4.high(0, .5) * 1.3;
    return this.tube({
      side: value4.side,
      rows: value4.rows ?? this.t.n(4, 4),
      cols: value4.cols,
      H: value6,
      dens: value4.dens,
      paint: value4.paint,
      worn: value4.worn === false ? undefined : [value4.mid - value4.half, value4.mid + value4.half],
      at: (x, y, z) => {
        const value7 = Math.PI * x;
        const cosine = Math.cos(value7);
        const sine = Math.sin(value7);
        z[0] = value4.mid + Math.sign(cosine) * Math.abs(cosine) ** ratio * value4.half;
        z[1] = value5 + (value4.high(y, x) - value5) * Math.max(0, sine) ** ratio;
      }
    });
  }
  pad(value4) {
    const {
      g: items,
      atlas
    } = this.t;
    const value5 = value4.seg ?? this.t.n(14, 10);
    const value6 = value4.rings ?? this.t.n(1.4, 1);
    const value7 = this.r(value4.s, value4.a) + value4.lift * .6;
    const value8 = value5 + 1;
    const items2 = [[1.05, -.12], [1, .45], [.95, .88], [.86, 1]];
    for (let index16 = 1; index16 <= value6; index16++) {
      items2.push([.86 * (1 - index16 / value6) + .02, 1]);
    }
    const apply3 = (first, second) => {
      const value14 = second % value5 / value5 * bandFullTurn;
      const value15 = items2[first][0] * value4.edge(value14);
      return [Math.cos(value14) * value15 * value4.w, Math.sin(value14) * value15 * value4.d];
    };
    const value9 = items.grid(items2.length - 1, value5, (x, y, z) => {
      const [value14, value15] = apply3(x, y);
      const [value16, value17] = items2[x];
      const value18 = this.p(value4.s - value15, value4.a + value14 / value7, (value4.base ?? 0) + value4.lift * value17 + (value4.dome ?? 0) * Math.max(0, 1 - value16 * value16));
      z[0] = value18[0];
      z[1] = value18[1];
      z[2] = value18[2];
    });
    items.gridNormals(value9, items2.length - 1, value5, true);
    const nrm = items.nrm;
    const value10 = value9.v0 + (items2.length - 1) * value8;
    const items3 = [0, 0, 0];
    for (let index17 = 0; index17 < value5; index17++) {
      for (let index18 = 0; index18 < 3; index18++) {
        items3[index18] += nrm[(value10 - value8 + index17) * 3 + index18];
      }
    }
    const value11 = Math.hypot(items3[0], items3[1], items3[2]) || 1;
    for (let index19 = 0; index19 < value8; index19++) {
      for (let index20 = 0; index20 < 3; index20++) {
        nrm[(value10 + index19) * 3 + index20] = items3[index20] / value11;
      }
    }
    const value12 = value4.w * 2.24;
    const value13 = value4.d * 2.24;
    items.map(value9, atlas.rect(value12, value13, value4.dens, value4.paint), (item26, index21, item27, item28, item29) => {
      const value14 = item26 - value9.v0;
      const [value15, value16] = apply3(Math.floor(value14 / value8), value14 % value8);
      item29[0] = value12 / 2 + value15;
      item29[1] = value13 / 2 + value16;
    });
    return value9;
  }
  ribbon(items, y, z, w) {
    const {
      g: items2,
      atlas,
      detail
    } = this.t;
    const value4 = this.h;
    const value5 = .022 * value4;
    const items3 = sampleCatmullRom(items.map(([item26, item27]) => [item27 * value5, item26, 0]), w.cols).map(item26 => [item26[1], item26[0] / value5]);
    const values2 = detail > 2 ? [-1, -.86, -.3, .3, .86, 1] : [-1, -.84, .84, 1];
    const value6 = values2.length - 1;
    const value7 = w.cols + 1;
    const items4 = items3.map(([item26, item27]) => this.r(item26, item27));
    const float32Array = new Float32Array(value7);
    for (let index16 = 1; index16 < value7; index16++) {
      float32Array[index16] = float32Array[index16 - 1] + Math.hypot((items3[index16][1] - items3[index16 - 1][1]) * items4[index16], items3[index16][0] - items3[index16 - 1][0]);
    }
    const value8 = items2.grid(value6, w.cols, (x, y2, z2) => {
      const value10 = items3[Math.max(0, y2 - 1)];
      const value11 = items3[Math.min(w.cols, y2 + 1)];
      const value12 = (value11[1] - value10[1]) * items4[y2];
      const value13 = value10[0] - value11[0];
      const value14 = Math.hypot(value12, value13) || 1;
      const value15 = values2[x] * y;
      const value16 = this.p(items3[y2][0] - value12 / value14 * value15, items3[y2][1] - value13 / value14 * value15 / items4[y2], (w.base ?? 0) + (Math.abs(values2[x]) < 1 ? z : 0) * (w.end?.(y2 / w.cols) ?? 1));
      z2[0] = value16[0];
      z2[1] = value16[1];
      z2[2] = value16[2];
    });
    items2.gridNormals(value8, value6, w.cols, false);
    const value9 = y * 2;
    items2.map(value8, atlas.rect(float32Array[w.cols], value9, w.dens, w.paint), (item26, index17, item27, item28, item29) => {
      const value10 = item26 - value8.v0;
      item29[0] = float32Array[value10 % value7];
      item29[1] = clampBodyValue(.5 + values2[Math.floor(value10 / value7)] * .5, .01, .99) * value9;
    });
    return value8;
  }
  wear(x, y, z) {
    const {
      t: value4
    } = this;
    const {
      g: value42
    } = value4;
    const float32Array = new Float32Array(8);
    value42.end(x);
    value42.each(x, (x2, y2, z2) => {
      if (this.leg) {
        value4.w.leg(z ?? -z2, 1, float32Array);
      } else {
        value4.w.arm(z ?? -z2, 1, float32Array);
      }
      for (let index16 = 0; index16 < 4; index16++) {
        value42.si[x2 * 4 + index16] = float32Array[index16 * 2];
        value42.sw[x2 * 4 + index16] = float32Array[index16 * 2 + 1];
      }
    });
    this.place(x, y);
  }
  place(first, second) {
    const {
      t: value4
    } = this;
    value4.g.move(first, value4.skel.bind[this.leg ? athleteBoneIndex.thighL : athleteBoneIndex.armL]);
    if (second === -1) {
      value4.flip(first);
    } else {
      if (!second) {
        value4.twin(first);
      }
    }
  }
}
const polygonBandRadius = (sides, phase, roundness) => value => {
  const value2 = ((value - phase) / bandFullTurn * sides % 1 + 1) % 1 - .5;
  const ratio = value2 * bandFullTurn / sides;
  const cosine = Math.cos(Math.PI / sides);
  return mixBodyValue(cosine / Math.cos(ratio), 1, roundness);
};
function paintPadShadow(ctx, x, y, width, height, edge, opacity = .5) {
  for (const [item, item2] of [[1.16, .35], [1.1, .5], [1.05, .8]]) {
    ctx.fillStyle = clothShadow(opacity * item2);
    ctx.beginPath();
    for (let index = 0; index <= 36; index++) {
      const value = index / 36 * bandFullTurn;
      const value2 = edge(value) * item;
      if (index) {
        ctx.lineTo(x + Math.cos(value) * value2 * width, y - Math.sin(value) * value2 * height + .0012);
      } else {
        ctx.moveTo(x + value2 * width, y);
      }
    }
    ctx.fill();
  }
}
const patchFullTurn = Math.PI * 2;
function forMatchingSides(both, left, right, apply) {
  if (both) {
    apply(both, undefined);
  } else {
    if (left && right && left.color === right.color && left.color2 === right.color2) {
      apply(left, undefined);
    } else {
      if (left) {
        apply(left, 1);
      }
      if (right) {
        apply(right, -1);
      }
    }
  }
}
const bandPattern = accessory => accessory.kind ?? "blade";
const bandAccent = (accessory, shade = .7) => accessory.color2 ?? shadeColor(accessory.color, colorBrightness(accessory.color) > .2 ? shade : 1.5);
function paintBandNumber(ctx, side, digits, x, y, height, width, color, italic = false) {
  ctx.save();
  ctx.translate(x, y);
  if (side === -1) {
    ctx.scale(-1, 1);
  }
  paintAthleteNumber(ctx, digits, 0, 0, height, width, {
    fill: color,
    italic,
    tall: 1
  });
  ctx.restore();
}
const accessorySides = side => side ? [side] : [1, -1];
const contrastTrim = (color, darken = .55, brighten = 1.6) => shadeColor(color, colorBrightness(color) > .45 ? darken : brighten);
const gloveCuffStyles = new Set(["dipped", "work"]);
const braceletSets = {
  rubber: ["rubber", "beads", "rubber"],
  pass: ["ticket", "rubber", "rubber"],
  shore: ["beads", "cord", "weave"],
  friends: ["weave", "cord", "weave", "beads"],
  ward: ["wood", "cuff", "ward"]
};

export { LimbBandBuilder, accessorySides, bandAccent, bandBackAngle, bandFrontAngle, bandInnerAngle, bandOuterAngle, bandPattern, braceletSets, contrastTrim, forMatchingSides, gloveCuffStyles, paintBandNumber, paintPadShadow, patchFullTurn, polygonBandRadius }
