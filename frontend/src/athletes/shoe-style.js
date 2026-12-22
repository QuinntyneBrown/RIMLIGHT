// Assemble shoe panels, laces, perforations and tread. See issues 075.

import { colorBrightness, fillAtlasPatch, shadeColor } from './atlas.js'
import { fabricIndex } from './weave.js'
import { blurReliefStroke, paintClothStitches, polylinePath, reliefColor } from './seams.js'
import { paintShoeCrest } from './shoe-paint.js'
import { mixBodyValue, smoothBodyFalloff } from './fields.js'

const shoeTone = (color, strength = 1) => shadeColor(color, colorBrightness(color) > .35 ? 1 - .17 * strength : 1 + .2 * strength);
const shoeThreadColor = color => shadeColor(color, colorBrightness(color) > .42 ? .58 : 1.5);
const shoeDarkColor = color => shadeColor(color, colorBrightness(color) > .2 ? .4 : .7);
const hasShoeContrast = (a, b) => Math.abs(colorBrightness(a) - colorBrightness(b)) > .22;
const ivoryTrim = "#f6f1e8";
const midnightTrim = "#241d33";
const goldTrim = "#e0b04a";
const silverTrim = "#c9ced8";
const mirrorHeelPanel = (...points) => [...points, ...points.slice(0, -1).reverse().map(([item, item2, item3]) => [2 - item, item2, item3])];
const mirrorToePanel = (...points) => [...points.slice(1).reverse().map(([item, item2, item3]) => [-item, item2, item3]), ...points];
const pinPanelCorner = (x, y, z = 0) => [[x, y, z], [x, y, z]];
const shoePanelRise = 1.5;
const sampleXYZ = sample => [sample(0), sample(1), sample(2)];
// Apply the shoe palette and crew emblem, omit laces above the hem limit and reserve patch and tape for the left shoe.
class ShoeStyleBuilder {
  constructor(outfit, builder, last, shoes, crew, hemLimitY) {
    this.t = outfit;
    this.k = builder;
    this.last = last;
    this.s = shoes;
    this.crew = crew;
    this.over = hemLimitY;
    this.u = last.u;
    this.main = shoes.base;
    this.trim = shoes.accent;
    this.tone = shoeTone(shoes.base);
    this.dark = shoeDarkColor(shoes.accent);
    this.thread = shoeThreadColor(shoes.base);
    this.lining = hasShoeContrast(shoes.accent, shoes.sock) ? shoeTone(shoes.accent, 1.2) : hasShoeContrast(shoes.base, shoes.sock) ? shoeTone(shoes.base, 1.6) : shoeDarkColor(shoes.base);
  }
  u;
  main;
  tone;
  trim;
  dark;
  thread;
  lining;
  sole(profile, sideColor, treadColor, pattern, paintSide) {
    const {
      t: value4,
      k: value5
    } = this;
    value4.dye(sideColor, .06, .35, 1, fabricIndex.rubber);
    const value6 = value5.sole(profile, 640, value7 => {
      fillAtlasPatch(value7.c, value7.r, sideColor);
      paintSide(value7);
    });
    value4.dye(treadColor, 0, .3, 1, fabricIndex.rubber);
    value5.tread(value6, 420, this.tread(treadColor, pattern));
  }
  tread(color, pattern) {
    const {
      last,
      u: value4,
      trim,
      crew
    } = this;
    return (drawing, y, drawing2) => {
      const float64Array2 = new Float64Array(4);
      const apply3 = (first, second) => [(7 + first) * value4, (25.5 - second) * value4];
      const value5 = Array.from({
        length: 64
      }, (first, second) => {
        last.plan(second / 64, float64Array2);
        return apply3(float64Array2[0] / value4, float64Array2[1] / value4);
      });
      const apply4 = (callback, value12, value13 = color, value14 = 1.2, lineCap = "butt") => {
        for (const [item35, item36] of [[drawing, value13], [drawing2, reliefColor(value14)]]) {
          item35.strokeStyle = item36;
          item35.lineWidth = value12 * value4;
          item35.lineJoin = "miter";
          item35.lineCap = lineCap;
          item35.beginPath();
          callback(item35);
          item35.stroke();
        }
      };
      fillAtlasPatch(drawing, y, shadeColor(color, .6));
      const apply5 = (x, y2, callback, w = true) => {
        for (let index21 = -9; index21 < 25; index21 += x) {
          if (!w || index21 < -1.2 || index21 > 5.6) {
            apply4(callback(index21), y2);
          }
        }
      };
      if (pattern === "chevron") {
        apply5(1.35, .62, value12 => polylinePath([-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6].map((item35, index21) => apply3(item35, value12 + (index21 % 2 ? .9 : 0)))));
      }
      if (pattern === "wave") {
        apply5(1.3, .55, value12 => polylinePath(Array.from({
          length: 27
        }, (first, second) => apply3(-6.5 + second * .5, value12 + .5 * Math.sin(second * .9)))), false);
      }
      if (pattern === "lug") {
        for (let index16 = -8.6, index17 = 0; index16 < 25; index16 += 2.5, index17++) {
          if (index16 < -2 || index16 > 4.4) {
            for (const item26 of [-1, 1]) {
              apply4(polylinePath([apply3(item26 * .8, index16 + .9), apply3(item26 * 3.1, index16), apply3(item26 * 6.6, index16 + (index17 % 2 ? .7 : 0))]), 1.3, color, 2.2);
            }
          }
        }
      }
      if (pattern === "dot") {
        for (let index18 = -8.6, index19 = 0; index18 < 25; index18 += 1.25, index19++) {
          for (let index20 = -6 + index19 % 2 * .7; index20 < 7; index20 += 1.4) {
            const [value6, value7] = apply3(index20, index18);
            for (const [item27, item28] of [[drawing, color], [drawing2, reliefColor(1.2)]]) {
              item27.fillStyle = item28;
              item27.beginPath();
              item27.arc(value6, value7, .42 * value4, 0, 7);
              item27.fill();
            }
          }
        }
      }
      if (pattern === "chevron" || pattern === "dot") {
        for (const [item29, item30, item31, item32] of [[2.5, .5, trim, 1.4], [1.5, .45, color, 1.2], [.6, .5, trim, 1.4]]) {
          const [value8, value9] = apply3(-.6, 14.6);
          if (item29 === 2.5) {
            for (const [item33, item34] of [[drawing, shadeColor(color, .6)], [drawing2, reliefColor(0)]]) {
              item33.fillStyle = item34;
              item33.beginPath();
              item33.arc(value8, value9, 2.9 * value4, 0, 7);
              item33.fill();
            }
          }
          apply4(value12 => {
            value12.moveTo(value8 + item29 * value4, value9);
            value12.arc(value8, value9, item29 * value4, 0, 7);
          }, item30, item31, item32);
        }
      }
      if (pattern !== "wave") {
        const [value10, value11] = apply3(.2, 2.2);
        drawing.save();
        drawing2.save();
        drawing.translate(value10, value11);
        drawing2.translate(value10, value11);
        paintShoeCrest(drawing, drawing2, crew, 1.5 * value4, hasShoeContrast(trim, color) ? trim : shoeTone(color, 2), 1);
        drawing.restore();
        drawing2.restore();
      }
      apply4(polylinePath(value5, true), pattern === "lug" ? 1.5 : 1.9);
    };
  }
  upper(paint, options2 = {}) {
    const {
      t: value4,
      k: value5,
      s: value6
    } = this;
    value4.dye(this.main, options2.spec ?? .05, .4, 1, options2.mat ?? fabricIndex.leather);
    value5.upper(options2.lining ?? this.lining, 600, value7 => {
      fillAtlasPatch(value7.c, value7.r, this.main);
      paint(value7);
      if (value6.scuff) {
        for (let index16 = 0; index16 < value6.scuff; index16++) {
          const value8 = this.t.rnd.range(.86, 1.14);
          const value9 = this.t.rnd.range(.12, .34);
          const value10 = this.t.rnd.range(.012, .03);
          value7.stroke([[value8 - value10, value9], [value8, value9 + .02], [value8 + value10, value9 - .01]], .0024, shadeColor(this.main, colorBrightness(this.main) > .5 ? .7 : 1.6), "in");
        }
      }
    }, options2.stuff);
  }
  single() {
    const {
      t: outfit,
      k: builder,
      s: shoes
    } = this;
    if (shoes.patch) {
      const patch = shoes.patch;
      const value4 = shoeThreadColor(patch);
      outfit.dye(patch, 0, .3, .7, fabricIndex.denim);
      builder.piece([[.565, .1], [.7, .13], [.69, .5], [.575, .46]], 1, .07, (x, y, z) => {
        fillAtlasPatch(x, y, patch);
        for (const [item26, item27] of [[x, shadeColor(patch, .7)], [z, reliefColor(-.6)]]) {
          item26.strokeStyle = item27;
          item26.lineWidth = .0012;
          for (let index16 = 1; index16 < 6; index16++) {
            item26.beginPath();
            item26.moveTo(y.w * index16 / 6, 0);
            item26.lineTo(y.w * index16 / 6, y.h);
            item26.stroke();
          }
        }
        paintClothStitches(x, z, polylinePath([[.0032, .0032], [y.w - .0032, .0032], [y.w - .0032, y.h - .0032], [.0032, y.h - .0032]], true), value4, {
          long: .006,
          gap: .002,
          wide: .0016
        });
      });
    }
    if (shoes.tape) {
      outfit.dye(shoes.tape, 0, .3, .7, fabricIndex.tape);
      builder.wrap(17.2, .9, 2.6, .1);
      builder.wrap(19.8, -.7, 2.6, .18);
    }
  }
  rows(eyelets, options2 = {}) {
    const rows = [{
      a: eyelets[0],
      b: eyelets[0],
      from: 0,
      lift: .1,
      odd: false
    }];
    const count = Math.max(3, eyelets.length - (this.s.loose ?? 0));
    for (let index16 = 0; index16 < count - 1; index16++) {
      if (options2.bars) {
        rows.push({
          a: eyelets[index16 + 1],
          b: eyelets[index16 + 1],
          from: index16 % 2 ? 0 : 1,
          lift: .12,
          odd: index16 % 2 === 0
        });
      } else {
        for (const from of [0, 1]) {
          rows.push({
            a: eyelets[index16],
            b: eyelets[index16 + 1],
            from,
            lift: (from + index16) % 2 ? .42 : .12,
            odd: from === 1
          });
        }
      }
    }
    const maxY = value4 => Math.max(value4.e[0][1], value4.e[1][1]);
    return rows.filter(item26 => Math.max(maxY(item26.a), maxY(item26.b)) < this.over - .5 * this.u);
  }
  laces(rows, color, options2 = {}) {
    const {
      t: value4,
      k: value5,
      s: value6,
      u: value7
    } = this;
    const {
      g: value42
    } = value4;
    const savedHull = value42.hull;
    const {
      wide: width = 1
    } = options2;
    const bowDistance = options2.bow === undefined ? value5.open - .3 * value7 : options2.bow;
    value42.hull = false;
    for (const row of rows) {
      value4.dye(value6.lace2 && row.odd ? value6.lace2 : color, 0, .3, .6, fabricIndex.cotton);
      value5.lace(row.a, row.b, row.from, row.lift, width, .22);
    }
    value42.hull = savedHull;
    if (bowDistance === false) {
      return;
    }
    const float64Array2 = new Float64Array(9);
    value5.throat(bowDistance, float64Array2);
    if (!(float64Array2[1] > this.over - 1.6 * value7)) {
      value4.dye(color, 0, .3, .55, fabricIndex.cotton);
      value5.bow(bowDistance, width * .92, () => value4.dye(options2.tip ?? (hasShoeContrast(this.trim, color) ? this.trim : midnightTrim), .1, .5, .5, fabricIndex.plain), options2.size);
    }
  }
  tongue(rows, color, options2 = {}) {
    const {
      t: value4,
      k: value5,
      u: value6,
      crew
    } = this;
    const {
      out: extension = 2.6,
      label = this.trim
    } = options2;
    const mark = options2.mark ?? (colorBrightness(label) > .5 ? midnightTrim : ivoryTrim);
    const thread = shoeThreadColor(color);
    const float64Array2 = new Float64Array(9);
    value4.dye(color, 0, .3, 1, options2.mat ?? fabricIndex.cotton);
    value5.tongue({
      out: extension,
      thick: options2.thick ?? 1,
      wide: options2.wide,
      dens: 600,
      paint: ({
        c: drawing,
        e: drawing2,
        r: value7,
        x: value8,
        top: value9
      }) => {
        fillAtlasPatch(drawing, value7, color);
        const value10 = (extension + .6) * value6;
        if (options2.edge) {
          drawing.strokeStyle = options2.edge;
          drawing.lineWidth = .9 * value6;
          drawing.strokeRect(value8 - 3.4 * value6, value9 - .1 * value6, 6.8 * value6, value7.h);
        }
        for (const item26 of [-1, 1]) {
          const value11 = polylinePath([[value8 + item26 * 1.25 * value6, value9 + value10], [value8 + item26 * .95 * value6, value7.h]]);
          blurReliefStroke(drawing2, value7, value11, .004, -1);
          paintClothStitches(drawing, drawing2, value11, thread, {
            high: .3
          });
        }
        for (const row of rows) {
          value5.throat(row.a.q, float64Array2);
          const value12 = float64Array2[7];
          const value13 = value7.h - row.a.q;
          value5.throat(row.b.q, float64Array2);
          const value14 = float64Array2[7];
          const value15 = value7.h - row.b.q;
          const value16 = row.from ? 1 : -1;
          drawing.strokeStyle = "rgba(26,14,46,0.42)";
          drawing.lineWidth = 1.15 * value6;
          drawing.lineCap = "butt";
          drawing.beginPath();
          drawing.moveTo(value8 + value16 * value12, value13 + .32 * value6);
          drawing.lineTo(value8 - value16 * value14, value15 + .32 * value6);
          drawing.stroke();
        }
        const value17 = value9 + .4 * value6;
        const value18 = Math.max(1.5, extension - .35) * value6;
        const value19 = 1.75 * value6;
        const apply3 = drawing3 => {
          drawing3.moveTo(value8 - value19, value17);
          drawing3.lineTo(value8 + value19, value17);
          drawing3.lineTo(value8 + value19 * .86, value17 + value18);
          drawing3.lineTo(value8 - value19 * .86, value17 + value18);
          drawing3.closePath();
        };
        for (const [item27, item28] of [[drawing, shadeColor(color, .45)], [drawing2, reliefColor(.4)]]) {
          item27.strokeStyle = item28;
          item27.lineWidth = .0028;
          item27.lineJoin = "round";
          item27.beginPath();
          apply3(item27);
          item27.stroke();
        }
        for (const [item29, item30] of [[drawing, label], [drawing2, reliefColor(1.1)]]) {
          item29.fillStyle = item30;
          item29.beginPath();
          apply3(item29);
          item29.fill();
        }
        drawing.save();
        drawing2.save();
        drawing.translate(value8, value17 + value18 * .5);
        drawing2.translate(value8, value17 + value18 * .5);
        paintShoeCrest(drawing, drawing2, crew, value18 * .36, mark, 1.9);
        drawing.restore();
        drawing2.restore();
      }
    });
  }
  loop(color, width = 1.7, height = 1.3) {
    const {
      t: value4,
      k: value5,
      last,
      u: value6
    } = this;
    const float64Array2 = new Float64Array(9);
    const ratio = last.length(0) / value6;
    const value7 = last.pad(0);
    last.frame(0, 1, float64Array2);
    const apply3 = (x, y, z) => ({
      p: sampleXYZ(value8 => float64Array2[value8] + (float64Array2[3 + value8] * x + float64Array2[6 + value8] * y) * value6),
      n: sampleXYZ(value8 => float64Array2[6 + value8] * Math.cos(z) + float64Array2[3 + value8] * Math.sin(z))
    });
    if (!(float64Array2[1] > this.over)) {
      value4.dye(color, 0, .3, .7, fabricIndex.rib);
      value5.strap([value5.knot(0, 1 - 3 / ratio, .12), value5.knot(0, 1 - 1.4 / ratio, .24), apply3(height * .65, .35, .2), apply3(height, -value7, 1.57), apply3(height * .5, -2 * value7 - .3, 2.9), apply3(-1.2, -2 * value7 - .12, 3.14)], value4.n(4.6, 4), () => width, .22, {
        cols: 6,
        sq: .5
      });
    }
  }
}
function paintCollarBand(panel, color, depth, options2 = {}) {
  const start = options2.from ?? .3;
  const end = options2.end ?? depth * .85;
  panel.layer([...mirrorHeelPanel(...pinPanelCorner(start, 1, -depth), [mixBodyValue(start, 1, .3), 1, -depth], [mixBodyValue(start, 1, .65), 1, -depth], [.93, 1, -end], [1, 1, -end * 1.05]), ...pinPanelCorner(2 - start, 1, shoePanelRise), [1.35, 1, shoePanelRise], [1, 1, shoePanelRise], [.65, 1, shoePanelRise], ...pinPanelCorner(start, 1, shoePanelRise)], color, {
    on: "in",
    ...options2
  });
}
function paintEyeletPairs(panel, eyelets, color, radius = 1.4) {
  for (const eyelet of eyelets) {
    for (const item of [-1, 1]) {
      panel.eyelet(item, eyelet.w, -.95, color, radius);
    }
  }
}
function paintToeCap(panel, height, color, options2 = {}) {
  const end = options2.to ?? .29;
  const dip = options2.dip ?? .03;
  panel.layer(mirrorToePanel([0, height + .02], [.1, height], [.2, height - dip], ...pinPanelCorner(end, height + .02), ...pinPanelCorner(end, 1, shoePanelRise), [.15, 1, shoePanelRise], [0, 1, shoePanelRise]), color, {
    on: "in",
    puff: .9,
    ...options2
  });
}
function paintUpperCreases(panel, color, depth, positions2 = [13.7, 15.2]) {
  const shadow = shadeColor(color, .5);
  positions2.forEach((item, index) => {
    const values = panel.across(item, 1 + index * .5).slice(3, -3);
    const length = values.length;
    const rounded = Math.floor(length * .42);
    panel.fold(values.slice(0, rounded), depth, shadow, "in");
    panel.fold(values.slice(length - rounded - index % 2), depth, shadow, "in");
  });
}
function perforatePanel(panel, left, right, columns, top, bottom, rows, color, sides = [-1, 1]) {
  for (const side of sides) {
    for (let index = 0; index < rows; index++) {
      for (let index2 = 0; index2 < columns - index % 2; index2++) {
        panel.dot(side, mixBodyValue(left, right, (index2 + index % 2 * .5) / (columns - 1)), mixBodyValue(top, bottom, rows > 1 ? index / (rows - 1) : 0), 0, .3, color, -1.3);
      }
    }
  }
}
function paintSoleTread(sole, edge, color, count, width = .35, height = .7) {
  sole.below(edge, color, .7);
  for (let index = 0; index < count; index++) {
    const ratio = (index + .5) / count;
    const ratio2 = width * .5 / count;
    sole.shape([...pinSoleCorner(ratio - ratio2, -.2), ...pinSoleCorner(ratio + ratio2, -.2), ...pinSoleCorner(ratio + ratio2 * .8, edge(ratio) * height), ...pinSoleCorner(ratio - ratio2 * .8, edge(ratio) * height)], shadeColor(color, .45), -1.4);
  }
  sole.round(edge, shadeColor(color, .5), .0016);
}
const pinSoleCorner = (x, y) => [[x, y], [x, y]];
function paintSoleRidges(sole, start, end, count, lower, upper, lean, color, depth, fill = .55) {
  const step = (end - start) / count;
  const halfWidth = step * fill / 2;
  for (let index = 0; index < count; index++) {
    const value = start + (index + .5) * step;
    sole.shape([...pinSoleCorner(value - halfWidth, lower(value)), ...pinSoleCorner(value + halfWidth, lower(value)), ...pinSoleCorner(value + halfWidth + lean, upper(value)), ...pinSoleCorner(value - halfWidth + lean, upper(value))], color, depth, {
      edge: shadeColor(color, .5)
    });
  }
}
const sidewallArch = height => Math.sin(Math.PI * Math.min(1, height * 1.04));
const instepInset = (position, side) => (side < 0 ? .55 : .28) * smoothBodyFalloff(position, .42, .15);
const toeFlare = (position, height, amplitude) => amplitude * smoothBodyFalloff(position, 0, .19) * (1 - height);
const ribbedToeMaterial = start => (first, second) => second > start && first < .32 ? fabricIndex.rib : undefined;

export { ShoeStyleBuilder, goldTrim, hasShoeContrast, instepInset, ivoryTrim, midnightTrim, mirrorHeelPanel, mirrorToePanel, paintCollarBand, paintEyeletPairs, paintSoleRidges, paintSoleTread, paintToeCap, paintUpperCreases, perforatePanel, pinPanelCorner, pinSoleCorner, ribbedToeMaterial, sampleXYZ, shoeDarkColor, shoePanelRise, shoeThreadColor, shoeTone, sidewallArch, silverTrim, toeFlare }
