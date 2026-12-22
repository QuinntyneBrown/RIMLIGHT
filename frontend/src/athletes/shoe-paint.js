// Draw panels, crests and sole details on the shoe atlas. See issues 075.

import { shadeColor } from './atlas.js'
import { blurReliefFill, blurReliefStroke, paintClothStitches, polylinePath, reliefColor } from './seams.js'
import { crewCrestPath } from './trim.js'
import { mixBodyValue } from './fields.js'

const shoeShadowRGB = "26,14,46";
const shoeSides = side => side === "both" ? [-1, 1] : side === "in" ? [-1] : [1];
function samplePanelCurve(points, closed, steps = 7) {
  const values = [];
  const items = [];
  for (const point of points) {
    const value = values[values.length - 1];
    if (value && value[0] === point[0] && value[1] === point[1] && (value[2] ?? 0) === (point[2] ?? 0)) {
      items[values.length - 1] = true;
    } else {
      values.push(point);
      items.push(false);
    }
  }
  const length = values.length;
  const items2 = [];
  const apply = value6 => values[closed ? (value6 + length) % length : Math.min(length - 1, Math.max(0, value6))];
  for (let index = 0; index < (closed ? length : length - 1); index++) {
    const value2 = apply(index);
    const value3 = apply(index + 1);
    const value4 = items[index % length] ? value2 : apply(index - 1);
    const value5 = items[(index + 1) % length] ? value3 : apply(index + 2);
    for (let index2 = 0; index2 < steps; index2++) {
      const ratio = index2 / steps;
      const apply2 = value6 => {
        const [items3, items4, items5, items6] = [value4[value6] ?? 0, value2[value6] ?? 0, value3[value6] ?? 0, value5[value6] ?? 0];
        return .5 * (2 * items4 + (items5 - items3) * ratio + (2 * items3 - 5 * items4 + 4 * items5 - items6) * ratio * ratio + (3 * items4 - items3 - 3 * items5 + items6) * ratio * ratio * ratio);
      };
      items2.push([apply2(0), apply2(1), apply2(2)]);
    }
  }
  if (!closed) {
    items2.push(values[length - 1]);
  }
  return items2;
}
function insetPanelPaths(points, inset) {
  const count = points.length;
  let result = 0;
  for (let index = 0; index < count; index++) {
    const point = points[index];
    const point2 = points[(index + 1) % count];
    result += point[0] * point2[1] - point[1] * point2[0];
  }
  const value = result > 0 ? inset : -inset;
  const items = [];
  let items2 = [];
  for (let index2 = 0; index2 <= count; index2++) {
    const point3 = points[(index2 + count - 1) % count];
    const point4 = points[index2 % count];
    const point5 = points[(index2 + 1) % count];
    const value2 = point5[0] - point3[0];
    const value3 = point5[1] - point3[1];
    const value4 = Math.hypot(value2, value3) || 1;
    const items3 = [point4[0] - value3 / value4 * value, point4[1] + value2 / value4 * value];
    let enabled = true;
    for (let index3 = 0; index3 < count && enabled; index3++) {
      const point6 = points[index3];
      const point7 = points[(index3 + 1) % count];
      const value5 = point7[0] - point6[0];
      const value6 = point7[1] - point6[1];
      const minValue = Math.min(1, Math.max(0, ((items3[0] - point6[0]) * value5 + (items3[1] - point6[1]) * value6) / (value5 * value5 + value6 * value6 || 1)));
      enabled = (items3[0] - point6[0] - value5 * minValue) ** 2 + (items3[1] - point6[1] - value6 * minValue) ** 2 > (inset * .93) ** 2;
    }
    if (enabled) {
      items2.push(items3);
    } else {
      if (items2.length > 2) {
        items.push(items2);
      }
      items2 = [];
    }
  }
  if (items2.length > 2) {
    items.push(items2);
  }
  return items;
}
class ShoeUpperPainter {
  constructor(value4, value5, value6, last, fine) {
    this.c = value4;
    this.e = value5;
    this.r = value6;
    this.last = last;
    this.fine = fine;
  }
  get cm() {
    return this.last.u;
  }
  pt(x, y, z, w = 0) {
    const value4 = x < 0 ? y / 2 : 1 - y / 2;
    return [value4 * this.last.per, this.r.h - z * this.last.length(value4) - w * this.cm];
  }
  way(x, y, z = false) {
    return samplePanelCurve(y, z).map(([item26, item27, item28]) => this.pt(x, item26, item27, item28));
  }
  wrap(items, callback) {
    const per = this.last.per;
    let ratio = 1 / 0;
    let ratio2 = -1 / 0;
    for (const [item26] of items) {
      ratio = Math.min(ratio, item26);
      ratio2 = Math.max(ratio2, item26);
    }
    callback(items);
    if (ratio < .004) {
      callback(items.map(([item27, item28]) => [item27 + per, item28]));
    }
    if (ratio2 > per - .004) {
      callback(items.map(([item27, item28]) => [item27 - per, item28]));
    }
  }
  line(value4, strokeStyle, lineWidth, value5 = false, value6 = 0) {
    const {
      c: drawing
    } = this;
    drawing.strokeStyle = strokeStyle;
    drawing.lineWidth = lineWidth;
    drawing.lineJoin = drawing.lineCap = "round";
    drawing.beginPath();
    value4.forEach(([item26, item27], index16) => index16 ? drawing.lineTo(item26, item27 + value6) : drawing.moveTo(item26, item27 + value6));
    if (value5) {
      drawing.closePath();
    }
    drawing.stroke();
  }
  across(x, y = 0, z = -.3) {
    const values2 = this.last.across(x, y);
    const items = [values2[0][0] - .02, z];
    const items2 = [values2[values2.length - 1][0] + .02, z];
    return [items, items, ...values2, items2, items2];
  }
  outer(callback, callback2) {
    const {
      c: value4,
      e: value5,
      last,
      r: value6
    } = this;
    const value7 = 96;
    for (const item26 of [value4, value5]) {
      item26.save();
      item26.beginPath();
      item26.moveTo(-.02, value6.h + .02);
      for (let index16 = 0; index16 <= value7; index16++) {
        const ratio = index16 / value7;
        item26.lineTo(ratio * last.per + (index16 ? index16 === value7 ? .02 : 0 : -.02), value6.h - callback2(ratio));
      }
      item26.lineTo(last.per + .02, value6.h + .02);
      item26.clip();
    }
    callback();
    value4.restore();
    value5.restore();
  }
  layer(x, fillStyle, z = {}) {
    const {
      c: drawing,
      e: drawing2,
      r: value4
    } = this;
    const {
      on: value5 = "both",
      high: value6 = 1,
      rows: value7 = 1
    } = z;
    for (const item26 of shoeSides(value5)) {
      this.wrap(this.way(item26, x, true), value8 => {
        for (const [item27, item28] of [[.0105, .12], [.0068, .16], [.0042, .24]]) {
          this.line(value8, `rgba(${shoeShadowRGB},${item28})`, item27, true, .0014);
        }
        this.line(value8, z.edge ?? shadeColor(fillStyle, .4), .0026, true, 5e-4);
        drawing.fillStyle = fillStyle;
        drawing.beginPath();
        polylinePath(value8, true)(drawing);
        drawing.fill();
        blurReliefFill(drawing2, value4, polylinePath(value8, true), value6, 7e-4);
        drawing.save();
        drawing.beginPath();
        polylinePath(value8, true)(drawing);
        drawing.clip();
        this.line(value8, shadeColor(fillStyle, 1.45), .003, true, .0011);
        this.line(value8, shadeColor(fillStyle, .8), .003, true, -8e-4);
        drawing.restore();
        if (z.puff) {
          drawing2.save();
          drawing2.beginPath();
          polylinePath(value8, true)(drawing2);
          drawing2.clip();
          blurReliefFill(drawing2, value4, polylinePath(value8, true), value6 + z.puff, .0042);
          drawing2.restore();
        }
        if (z.sewn && this.fine) {
          for (let index16 = 0; index16 < value7; index16++) {
            for (const item29 of insetPanelPaths(value8, .0036 + index16 * .0034)) {
              paintClothStitches(drawing, drawing2, polylinePath(item29), z.sewn, {
                high: value6 + .4,
                pull: .3 - value6,
                long: .0036,
                gap: .0016,
                wide: .0011
              });
            }
          }
        }
      });
    }
  }
  tone(x, fillStyle, z = "both") {
    const {
      c: value4
    } = this;
    for (const item26 of shoeSides(z)) {
      this.wrap(this.way(item26, x, true), value5 => {
        value4.fillStyle = fillStyle;
        value4.beginPath();
        polylinePath(value5, true)(value4);
        value4.fill();
      });
    }
  }
  window(x, fillStyle, z = {}) {
    const {
      c: drawing,
      e: value4,
      r: value5
    } = this;
    for (const item26 of shoeSides(z.on ?? "both")) {
      this.wrap(this.way(item26, x, true), value6 => {
        this.line(value6, "rgba(255,250,235,0.55)", .0036, true, .0012);
        drawing.fillStyle = fillStyle;
        drawing.beginPath();
        polylinePath(value6, true)(drawing);
        drawing.fill();
        blurReliefFill(value4, value5, polylinePath(value6, true), -(z.deep ?? .9), 7e-4);
        drawing.save();
        drawing.beginPath();
        polylinePath(value6, true)(drawing);
        drawing.clip();
        z.inside?.(value6);
        for (const [item27, item28] of [[.012, .2], [.007, .28], [.003, .5]]) {
          this.line(value6, `rgba(${shoeShadowRGB},${item28})`, item27, true, .0014);
        }
        drawing.restore();
      });
    }
  }
  stroke(x, y, z, w = "both") {
    for (const item26 of shoeSides(w)) {
      this.wrap(this.way(item26, x), value4 => this.taper(value4, y, z));
    }
  }
  taper(values2, y, fillStyle) {
    const {
      c: value4
    } = this;
    const length = values2.length;
    const items = [];
    const items2 = [];
    values2.forEach(([item26, item27], index16) => {
      const value5 = values2[Math.max(0, index16 - 1)];
      const value6 = values2[Math.min(length - 1, index16 + 1)];
      const value7 = Math.hypot(value6[0] - value5[0], value6[1] - value5[1]) || 1;
      const ratio = .5 * y * Math.sin(Math.PI * (.06 + .88 * index16 / (length - 1))) / value7;
      items.push([item26 - (value6[1] - value5[1]) * ratio, item27 + (value6[0] - value5[0]) * ratio]);
      items2.push([item26 + (value6[1] - value5[1]) * ratio, item27 - (value6[0] - value5[0]) * ratio]);
    });
    value4.fillStyle = fillStyle;
    value4.beginPath();
    polylinePath([...items, ...items2.reverse()], true)(value4);
    value4.fill();
  }
  seam(x, y, z = {}) {
    const {
      c: value4,
      e: value5,
      r: value6
    } = this;
    for (const item26 of shoeSides(z.on ?? "both")) {
      this.wrap(this.way(item26, x), items => {
        blurReliefStroke(value5, value6, polylinePath(items), .004, -(z.deep ?? .8));
        this.line(items, `rgba(${shoeShadowRGB},0.22)`, .005, false, .001);
        this.line(items, shadeColor(y, .42), .0022);
        if (z.sewn && this.fine) {
          for (const item27 of [1, -1]) {
            const items2 = items.map(([item28, item29], index16) => {
              const item30 = items[Math.max(0, index16 - 1)];
              const item31 = items[Math.min(items.length - 1, index16 + 1)];
              const value7 = Math.hypot(item31[0] - item30[0], item31[1] - item30[1]) || 1;
              return [item28 - (item31[1] - item30[1]) / value7 * .0032 * item27, item29 + (item31[0] - item30[0]) / value7 * .0032 * item27];
            });
            paintClothStitches(value4, value5, polylinePath(items2), z.sewn, {
              high: .5,
              pull: .2,
              long: .0036,
              gap: .0016,
              wide: .0011
            });
          }
        }
      });
    }
  }
  fold(x, y, z, w = "both") {
    const {
      e: value4,
      r: value5
    } = this;
    for (const item26 of shoeSides(w)) {
      this.wrap(this.way(item26, x), items => {
        blurReliefStroke(value4, value5, polylinePath(items.map(([item27, item28]) => [item27, item28 - .0042])), .007, y * .6);
        blurReliefStroke(value4, value5, polylinePath(items.map(([item27, item28]) => [item27, item28 + .0042])), .007, y * .6);
        blurReliefStroke(value4, value5, polylinePath(items), .0055, -y);
        this.taper(items, .0036, z);
      });
    }
  }
  ground() {
    const {
      c: drawing,
      r: value4,
      last
    } = this;
    const value5 = value4.h - .55 * this.cm;
    drawing.fillStyle = `rgba(${shoeShadowRGB},0.6)`;
    drawing.fillRect(-.02, value5, last.per + .04, .03);
    for (const [item26, item27] of [[.016, .14], [.009, .2], [.0045, .3]]) {
      this.line([[-.02, value5], [last.per + .02, value5]], `rgba(${shoeShadowRGB},${item27})`, item26);
    }
  }
  rim(callback) {
    const {
      e: value4,
      r: value5,
      last
    } = this;
    const value6 = 96;
    const value7 = Array.from({
      length: value6 + 1
    }, (first, second) => [second / value6 * last.per, value5.h - callback(second / value6)]);
    this.line(value7, `rgba(${shoeShadowRGB},0.6)`, .0022);
    blurReliefStroke(value4, value5, polylinePath(value7), .004, -.8);
  }
  wide(x, y, z) {
    const {
      last
    } = this;
    const value4 = x < 0 ? y / 2 : 1 - y / 2;
    const value5 = .006;
    last.at(value4 - value5, z, upperEdgeStart);
    last.at(value4 + value5, z, upperEdgeEnd);
    return Math.min(6, last.per * 2 * value5 / (Math.hypot(upperEdgeStart[0] - upperEdgeEnd[0], upperEdgeStart[1] - upperEdgeEnd[1], upperEdgeStart[2] - upperEdgeEnd[2]) || 1e-6));
  }
  dot(value4, value5, value6, value7, value8, value9, value10) {
    const {
      c: value11,
      e: value12
    } = this;
    const [value13, value14] = this.pt(value4, value5, value6, value7);
    const value15 = value8 * this.cm * .5;
    const value16 = value15 * this.wide(value4, value5, value6);
    for (const [item26, item27] of [[value11, value9], [value12, reliefColor(value10)]]) {
      item26.fillStyle = item27;
      item26.beginPath();
      item26.ellipse(value13, value14, value16, value15, 0, 0, 7);
      item26.fill();
    }
  }
  eyelet(value4, value5, value6, value7, value8) {
    this.dot(value4, value5, 1, value6 - .05, 1.08, `rgba(${shoeShadowRGB},0.34)`, value8);
    this.dot(value4, value5, 1, value6, .9, value7, value8 + .7);
    this.dot(value4, value5, 1, value6 + .03, .62, shadeColor(value7, .55), value8 + .5);
    this.dot(value4, value5, 1, value6, .5, "#120c1c", value8 - 1.6);
  }
  mark(value4, value5, value6, value7, callback) {
    const {
      c: value8,
      e: value9
    } = this;
    const [value10, value11] = this.pt(value4, value5, value6, value7);
    const value12 = this.wide(value4, value5, value6) * this.cm;
    for (const item26 of [value8, value9]) {
      item26.save();
      item26.translate(value10, value11);
      item26.scale(value12, this.cm);
    }
    callback(value8, value9);
    value8.restore();
    value9.restore();
  }
}
const upperEdgeStart = new Float64Array(3);
const upperEdgeEnd = new Float64Array(3);
function paintShoeCrest(colorCtx, reliefCtx, crew, size, color, depth) {
  const path = crewCrestPath(crew, 0, 0, size);
  for (const [item, item2] of [[colorCtx, color], [reliefCtx, reliefColor(depth)]]) {
    item.fillStyle = item2;
    item.beginPath();
    path(item);
    item.fill("evenodd");
  }
}
class SolePainter {
  constructor(x, y, z, last) {
    this.c = x;
    this.e = y;
    this.r = z;
    this.last = last;
  }
  pt(x, y, z) {
    return [(x < 0 ? y / 2 : 1 - y / 2) * this.last.per, this.r.h - z * this.last.u];
  }
  shape(x, fillStyle, z, w = {}) {
    const {
      c: value4,
      e: value5,
      r: value6,
      last
    } = this;
    const items = samplePanelCurve(x, true);
    for (const item26 of shoeSides(w.on ?? "both")) {
      for (const item27 of [-last.per, 0, last.per]) {
        const items2 = items.map(([item28, item29]) => {
          const [value7, value8] = this.pt(item26, item28, item29);
          return [value7 + item27, value8];
        });
        if (!(Math.max(...items2.map(item28 => item28[0])) < 0 || Math.min(...items2.map(item28 => item28[0])) > last.per)) {
          if (fillStyle) {
            value4.fillStyle = fillStyle;
            value4.beginPath();
            polylinePath(items2, true)(value4);
            value4.fill();
          }
          if (z) {
            blurReliefFill(value5, value6, polylinePath(items2, true), z, 8e-4);
          }
          if (w.edge) {
            value4.strokeStyle = w.edge;
            value4.lineWidth = .0018;
            value4.lineJoin = "round";
            value4.beginPath();
            polylinePath(items2, true)(value4);
            value4.stroke();
          }
        }
      }
    }
  }
  window(x, y, z, on = "both") {
    const {
      c: drawing,
      last
    } = this;
    const items = samplePanelCurve(x, true);
    this.shape(x, y, -z, {
      on
    });
    for (const item26 of shoeSides(on)) {
      for (const item27 of [-last.per, 0, last.per]) {
        const items2 = items.map(([item30, item31]) => {
          const [value4, value5] = this.pt(item26, item30, item31);
          return [value4 + item27, value5];
        });
        if (!(Math.max(...items2.map(item30 => item30[0])) < 0 || Math.min(...items2.map(item30 => item30[0])) > last.per)) {
          drawing.lineJoin = "round";
          drawing.save();
          drawing.beginPath();
          polylinePath(items2, true)(drawing);
          drawing.clip();
          for (const [item28, item29] of [[.009, .22], [.005, .3], [.0022, .6]]) {
            drawing.strokeStyle = `rgba(${shoeShadowRGB},${item29})`;
            drawing.lineWidth = item28;
            drawing.beginPath();
            polylinePath(items2.map(([item30, item31]) => [item30, item31 + .0011]), true)(drawing);
            drawing.stroke();
          }
          drawing.restore();
        }
      }
    }
  }
  round(callback, strokeStyle, lineWidth, w = 0) {
    const {
      c: value4,
      e: value5,
      r: value6,
      last
    } = this;
    const value7 = 96;
    const items = [];
    for (let index16 = 0; index16 <= value7; index16++) {
      const ratio = index16 / value7;
      items.push([ratio * last.per + (index16 === 0 ? -.02 : index16 === value7 ? .02 : 0), value6.h - callback(ratio < .5 ? ratio * 2 : 2 - ratio * 2) * last.u]);
    }
    if (strokeStyle) {
      value4.strokeStyle = strokeStyle;
      value4.lineWidth = lineWidth;
      value4.lineCap = value4.lineJoin = "round";
      value4.beginPath();
      polylinePath(items)(value4);
      value4.stroke();
    }
    if (w) {
      blurReliefStroke(value5, value6, polylinePath(items), lineWidth * 1.6, w);
    }
  }
  slots(x, y, z) {
    const {
      c: value4,
      e: value5,
      r: value6,
      last
    } = this;
    for (const [item26, item27] of x) {
      for (const [item28, item29] of [[value4, z], [value5, reliefColor(-2)]]) {
        item28.fillStyle = item29;
        item28.beginPath();
        polylinePath([[item26 * last.per, value6.h + .02], [item27 * last.per, value6.h + .02], [mixBodyValue(item27, item26, .15) * last.per, value6.h - y * last.u], [mixBodyValue(item26, item27, .15) * last.per, value6.h - y * last.u]], true)(item28);
        item28.fill();
      }
    }
  }
  stitch(callback, y, long = .0044) {
    const {
      c: value4,
      e: value5,
      r: value6,
      last
    } = this;
    const value7 = 96;
    paintClothStitches(value4, value5, polylinePath(Array.from({
      length: value7 + 1
    }, (first, second) => [second / value7 * last.per, value6.h - callback(second / value7 < .5 ? second / value7 * 2 : 2 - second / value7 * 2) * last.u])), y, {
      high: 1,
      pull: .3,
      long,
      gap: .0018,
      wide: .0016
    });
  }
  below(callback, fillStyle, z = 0) {
    const {
      c: value4,
      e: value5,
      r: value6,
      last
    } = this;
    const value7 = 96;
    const items = [[-.02, value6.h + .02]];
    for (let index16 = 0; index16 <= value7; index16++) {
      const ratio = index16 / value7;
      items.push([ratio * last.per + (index16 === 0 ? -.02 : index16 === value7 ? .02 : 0), value6.h - callback(ratio < .5 ? ratio * 2 : 2 - ratio * 2) * last.u]);
    }
    items.push([last.per + .02, value6.h + .02]);
    value4.fillStyle = fillStyle;
    value4.beginPath();
    polylinePath(items, true)(value4);
    value4.fill();
    if (z) {
      blurReliefFill(value5, value6, polylinePath(items, true), z, 8e-4);
    }
  }
}

export { ShoeUpperPainter, SolePainter, paintShoeCrest }
