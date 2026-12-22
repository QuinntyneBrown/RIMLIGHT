// Build shoe geometry and interpolate the throat across the upper. See issues 075.

import { clampBodyValue, distributeByDensity, mixBodyValue, smoothBodyFalloff, smoothBodyStep, unitBodyValue } from './fields.js'
import { shoeSideProgress, shoeSideSign } from './shoe-last.js'
import { fillAtlasPatch } from './atlas.js'
import { ShoeUpperPainter, SolePainter } from './shoe-paint.js'
import { smoothGridNormals } from './folds.js'
import { sampleCatmullRom } from './head.js'

const throatEndFraction = .3;
const throatRows = 40;
const throatStride = 7;
// Sample the shoe last at the requested detail and use the opening centerline to place the tongue, eyelets, laces and straps above the sole.
class ShoeMeshBuilder {
  constructor(outfit, last, lean) {
    this.t = outfit;
    this.last = last;
    this.lean = lean;
    this.u = last.u;
    this.cols = distributeByDensity(outfit.n(31, 18), 0, 1, value11 => {
      const value12 = shoeSideProgress(value11);
      return 1 + .6 * smoothBodyFalloff(value12, .66, .2) + .8 * smoothBodyFalloff(value12, 0, .16) + .6 * smoothBodyFalloff(value12, 1, .2);
    });
    const samples = 64;
    const inner = new Float64Array(3);
    const outer = new Float64Array(3);
    const centers = [];
    const lengths = [0];
    for (let index16 = 0; index16 <= samples; index16++) {
      const value4 = mixBodyValue(1, throatEndFraction, index16 / samples);
      last.at(value4 / 2, 1, inner);
      last.at(1 - value4 / 2, 1, outer);
      centers.push([(inner[0] + outer[0]) / 2, (inner[1] + outer[1]) / 2, (inner[2] + outer[2]) / 2, (outer[0] - inner[0]) / 2, value4]);
      if (index16) {
        lengths.push(lengths[index16 - 1] + Math.hypot(centers[index16][1] - centers[index16 - 1][1], centers[index16][2] - centers[index16 - 1][2]));
      }
    }
    this.open = lengths[samples];
    const throat = this.mid;
    for (let index17 = 0, index18 = 1; index17 <= throatRows; index17++) {
      const ratio = this.open * index17 / throatRows;
      for (; index18 < samples && lengths[index18] < ratio;) {
        index18++;
      }
      const value5 = unitBodyValue((ratio - lengths[index18 - 1]) / (lengths[index18] - lengths[index18 - 1] || 1));
      for (let index19 = 0; index19 < 5; index19++) {
        throat[index17 * throatStride + index19] = mixBodyValue(centers[index18 - 1][index19], centers[index18][index19], value5);
      }
    }
    for (let index20 = 0; index20 <= throatRows; index20++) {
      const value6 = Math.max(0, index20 - 3) * throatStride;
      const value7 = Math.min(throatRows, index20 + 3) * throatStride;
      const value8 = throat[value7 + 1] - throat[value6 + 1];
      const value9 = throat[value7 + 2] - throat[value6 + 2];
      const value10 = Math.hypot(value8, value9) || 1;
      throat[index20 * throatStride + 5] = value8 / value10;
      throat[index20 * throatStride + 6] = value9 / value10;
    }
  }
  u;
  cols;
  open;
  mid = new Float64Array((throatRows + 1) * throatStride);
  o = new Float64Array(9);
  throat(distance, out) {
    const centers = this.mid;
    const value4 = clampBodyValue(distance / this.open, 0, 1) * throatRows;
    const minValue = Math.min(throatRows - 1, Math.floor(value4));
    const value5 = value4 - minValue;
    const value6 = minValue * throatStride;
    const value7 = value6 + throatStride;
    const apply3 = value12 => mixBodyValue(centers[value6 + value12], centers[value7 + value12], value5);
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
    const apply3 = value5 => last.pad(shoeSideProgress(value5)) * unit;
    const apply4 = value5 => mixBodyValue(2.3, .7, smoothBodyStep(.26, .36, shoeSideProgress(value5))) * unit;
    let result2 = 0;
    for (let index16 = 0; index16 < segments; index16++) {
      result2 = Math.max(result2, last.length(columns[index16]) + Math.PI * apply3(columns[index16]) + apply4(columns[index16]));
    }
    const rect = outfit.atlas.rect(last.per, result2, density, (x, y, z) => {
      fillAtlasPatch(x, y, lining);
      const shoeUpperPainter = new ShoeUpperPainter(x, z, y, last, outfit.detail > 1);
      const apply5 = value5 => last.length(value5) + 1.5 * apply3(value5);
      shoeUpperPainter.outer(() => {
        paint(shoeUpperPainter);
        shoeUpperPainter.ground();
      }, apply5);
      shoeUpperPainter.rim(apply5);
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
      smoothGridNormals(mesh, upper, outerRows, segments, true);
    }
    mesh.map(upper, rect, (item26, index18, item27, item28, item29) => {
      const value5 = item26 - upper.v0;
      const rounded = Math.floor(value5 / (segments + 1));
      const column = columns[value5 % (segments + 1)];
      const value6 = last.length(column);
      item29[0] = column * last.per;
      item29[1] = rounded <= outerRows ? value6 * rounded / outerRows : value6 + apply3(column) * Math.PI * Math.min(1, (rounded - outerRows) / collarRows) + (rounded > outerRows + collarRows ? apply4(column) : 0);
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
        const value7 = materialAt(shoeSideProgress(columns[value6 % (segments + 1)]), Math.floor(value6 / (segments + 1)) / outerRows);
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
      const value9 = shoeSideProgress(value8);
      const value10 = shoeSideSign(value8);
      const value11 = index16 * 3;
      const value12 = .85 * (last.yb + 9 * value4 - value5.pos[value11 + 1]);
      const value13 = smoothBodyStep(.5, .68, value9);
      last.plan(value8, float64Array2);
      last.plan(value10 < 0 ? value6 / 2 : 1 - value6 / 2, float64Array3);
      value5.met[value11] = mixBodyValue(float64Array3[0] + value10 * value12, value5.pos[value11] + float64Array2[2] * value12, value13) * value7;
      value5.met[value11 + 1] = mixBodyValue(float64Array3[1] - (value6 - value9) / 2 * last.per, value5.pos[value11 + 2] + float64Array2[3] * value12, value13) * value7;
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
        intervals.push([mixBodyValue(columns[index16 - 1], columns[index16], .6), mixBodyValue(columns[index162 - 1], columns[Math.min(index162, segments)], .4)]);
      }
    }
    return intervals;
  }
  wall(profile, perimeter, rise, outset, out) {
    const {
      last,
      u: value4
    } = this;
    const throatWeights2 = throatWeights;
    const value5 = shoeSideProgress(perimeter);
    last.plan(perimeter, throatWeights2);
    const value6 = last.floor(throatWeights2[1]) + (profile.arch?.(value5) ?? 0) * value4;
    const value7 = last.lip(value5) * value4;
    const value8 = (profile.out(value5, rise, shoeSideSign(perimeter)) + outset) * value4;
    out[0] = throatWeights2[0] + throatWeights2[2] * value8;
    out[1] = last.yb + mixBodyValue(value6, value7, rise);
    out[2] = throatWeights2[1] + throatWeights2[3] * value8;
    out[3] = throatWeights2[2];
    out[4] = 0;
    out[5] = throatWeights2[3];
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
      result2 = Math.max(result2, last.lip(shoeSideProgress(column)) * unit);
    }
    result2 += .9 * unit;
    const rect = outfit.atlas.rect(last.per, result2, density, (x, y, z) => paint(new SolePainter(x, z, y, last)));
    const section = outfit.detail ? [[0, 0, -.28], [0, .32, 0]] : [[0, 0, -.1]];
    for (let index16 = 1; index16 <= wallRows; index16++) {
      section.push([mixBodyValue(.08, .94, index16 / (wallRows + 1)), 0, 0]);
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
    mesh.map(sole, rect, (item26, index17, item27, item28, item29) => {
      const value4 = item26 - sole.v0;
      const rounded = Math.floor(value4 / (segments + 1));
      const column2 = columns[value4 % (segments + 1)];
      const [value5, value6] = section[rounded];
      last.plan(column2, throatWeights);
      item29[0] = column2 * last.per;
      item29[1] = clampBodyValue(mixBodyValue(last.floor(throatWeights[1]) + (profile.arch?.(shoeSideProgress(column2)) ?? 0) * unit, last.lip(shoeSideProgress(column2)) * unit, value5) + (value6 + (rounded === length - 1 ? .7 : rounded === length - 2 ? .12 : 0)) * unit, 4e-4, result2 - 4e-4);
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
    items.map(items.end(value9), value8, (item26, index18, item27, item28, item29) => {
      item29[0] = value6 / 2 + index18;
      item29[1] = clampBodyValue(item28 + 10.5 * this.u, .001, value7 - .001);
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
      let result2 = x <= baseRows ? mixBodyValue(.25 * unit, opening, x / baseRows) : x <= baseRows + tipRows ? mixBodyValue(opening, length - .3 * unit, (x - baseRows) / tipRows) : x === rows - 1 ? length : length - 1.6 * unit;
      if (x > baseRows) {
        result2 -= .55 * unit * Math.abs(value8) ** 3 * unitBodyValue((result2 - opening) / unit);
      }
      this.throat(result2, float64Array2);
      const value9 = smoothBodyStep(-.8 * unit, .8 * unit, result2 - opening);
      const value10 = float64Array2[7];
      const value11 = mixBodyValue(value10 + .9 * unit, value10 * (options2.wide ?? 1) - .1 * unit, value9);
      const value12 = mixBodyValue(.3, options2.thick, value9) * unit;
      if (y === 0 && (clearance = 0, value9 > 0)) {
        for (const item26 of [-.85, -.45, 0, .45, .85]) {
          const value13 = this.arch(value11 * item26, value10) + .32 * unit * (1 - item26 * item26) - value12;
          clearance = Math.max(clearance, 1.05 * unit - this.last.leg(float64Array2[0] + value11 * item26, float64Array2[1] + float64Array2[3] * value13, float64Array2[2] + float64Array2[4] * value13));
        }
      }
      const value14 = value11 * value8 * (value7 ? .97 : 1);
      const value15 = clearance * value9 + this.arch(value14, value10) + value9 * .32 * unit * (1 - value8 * value8) - (value7 ? value12 * .75 : 0) - (x === rows - 1 ? value12 * .45 : matches ? value12 : 0);
      z[0] = float64Array2[0] + value14;
      z[1] = float64Array2[1] + float64Array2[3] * value15;
      z[2] = float64Array2[2] + float64Array2[4] * value15;
      const value16 = (x * (columns + 1) + y) * 2;
      uv[value16] = clampBodyValue(value4 + value11 * value8 + value7 * value12 * .75, 5e-4, 2 * value4 - 5e-4);
      uv[value16 + 1] = x === rows - 1 ? length + .3 * unit : matches ? length + 1.4 * unit : result2;
    });
    mesh.gridNormals(value6, rows, columns, false);
    mesh.map(value6, value5, (item26, index16, item27, item28, item29) => {
      const value7 = (item26 - value6.v0) * 2;
      item29[0] = uv[value7];
      item29[1] = uv[value7 + 1];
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
      const value5 = mixBodyValue(startMargin * value4, open - endMargin * value4, count > 1 ? second / (count - 1) : 0);
      this.throat(value5, float64Array2);
      const value6 = float64Array2[8];
      const items = [value6 / 2, 1 - value6 / 2].map(item26 => {
        const float64Array3 = new Float64Array(9);
        last.frame(item26, 1 - inset * value4 / last.length(item26), float64Array3);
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
      const value7 = mixBodyValue(start[0], end[0], first);
      const value8 = mixBodyValue(start[1], end[1], first);
      this.throat(value8, float64Array2);
      const value9 = this.arch(0, float64Array2[7]) + (.28 + lift * (1 - Math.abs(value6))) * value5;
      points.push(this.over(value7, value8, mixBodyValue(Math.max(value9, .24 * value5), mixBodyValue(start[2], end[2], first) + .16 * value5, minValue) - second * value5));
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
      const value12 = value10 >= points.length * value7 ? .7 : (1 - .6 * smoothBodyStep(.8, 1, Math.abs(Math.cos(value11)))) * (Math.sin(value11) < -.1 ? .55 : 1);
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
      const items2 = sampleCatmullRom(first, second);
      return [items2, items2.map(() => up)];
    };
    for (const [item26, item27] of [[1, size], [-1, size * .9]]) {
      const callback = apply4(item26, item27);
      const value8 = apply5([[0, 0, 0], [1.4, .75, .75], [3.1, .75, .55], [4.35, .15, -.9], [3.75, -.15, -2.2], [2, .3, -1.35], [0, .1, -.15]].map(callback), value6 + 4);
      const value9 = callback([2.3, .3, -.6]);
      this.band(value8[0], value8[0].map((item30, index16, values2) => {
        const ratio = index16 / (values2.length - 1);
        const value13 = Math.sin(Math.PI * ratio) * 1.5;
        const items2 = [0, 1, 2].map(item31 => item30[item31] - value9[item31]);
        const value14 = Math.hypot(items2[0], items2[1], items2[2]) || 1;
        return [up[0] + items2[0] / value14 * value13, up[1] + items2[1] / value14 * value13, up[2] + items2[2] / value14 * value13];
      }), () => width, .2);
    }
    const items = [1, -1].map(item30 => [[0, .1, 0], [.75, .6, -1.2], [1.5, .45, -2.9], [item30 > 0 ? 2.3 : 1.5, .1, item30 > 0 ? -4.5 : -4.9]].map(apply4(item30, size)));
    for (const item28 of items) {
      const value10 = apply5(item28, value6);
      this.band(value10[0], value10[1], () => width * .9, .2);
    }
    this.band([[value7[0] - .62 * value5, value7[1], value7[2]], [value7[0] - .3 * value5, value7[1] + up[1] * .1 * value5, value7[2] + up[2] * .1 * value5], [value7[0] + .3 * value5, value7[1] + up[1] * .1 * value5, value7[2] + up[2] * .1 * value5], [value7[0] + .62 * value5, value7[1], value7[2]]], [up, up, up, up], value13 => value13 > .2 && value13 < .8 ? 1.05 : .6, .62);
    dyeTips();
    if (value4.detail > 1) {
      for (const item29 of items) {
        const value11 = item29[3];
        const value12 = item29[2];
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
      const items3 = items2.map((item26, index17) => index17 ? result2 += Math.hypot(item26[0] - items2[index17 - 1][0], item26[1] - items2[index17 - 1][1], item26[2] - items2[index17 - 1][2]) : 0);
      const value11 = widthAt(.5) * value6;
      items.map(value10, value4.rect(result2, value11, options2.dens ?? 700, options2.paint), (item26, index17, item27, item28, item29) => {
        const value12 = item26 - value10.v0;
        const value13 = value12 % value7 / value7 * Math.PI * 2;
        item29[0] = items3[Math.floor(value12 / value7)];
        item29[1] = value11 * clampBodyValue(.5 - .5 * Math.cos(value13), .01, .99);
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
    const items = [-.5, 0, .5].map(item26 => last.across(z + item26 * width, .6, slope));
    const float64Array2 = new Float64Array(9);
    const value8 = value5.grid(2, value7, (x, y, z2) => {
      const values2 = items[x];
      const value9 = y / value7 * (values2.length - 1);
      const minValue = Math.min(values2.length - 2, Math.floor(value9));
      last.frame(mixBodyValue(values2[minValue][0], values2[minValue + 1][0], value9 - minValue) / 2, y % value7 ? mixBodyValue(values2[minValue][1], values2[minValue + 1][1], value9 - minValue) : 0, float64Array2);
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
      const value10 = mixBodyValue(mixBodyValue(corners[0][0], corners[1][0], ratio), mixBodyValue(corners[3][0], corners[2][0], ratio), ratio2);
      const value11 = mixBodyValue(mixBodyValue(corners[0][1], corners[1][1], ratio), mixBodyValue(corners[3][1], corners[2][1], ratio), ratio2);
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
    items.map(value7, value4.rect(value8, value9, 640, paint), (item26, index16, item27, item28, item29) => {
      const value10 = item26 - value7.v0;
      item29[0] = value10 % (value6 + 1) / value6 * value8;
      item29[1] = Math.floor(value10 / (value6 + 1)) / value6 * value9;
    });
    items.rim(this.t.border(value7, 1e9), thickness * 2 * value5, 0, .5);
    value7.v1 = items.nv;
    value7.i1 = items.ni;
    return value7;
  }
}
const throatWeights = new Float64Array(4);

export { ShoeMeshBuilder }
