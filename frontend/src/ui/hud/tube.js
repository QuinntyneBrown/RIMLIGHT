// HUD elements, team score and marker positions. See issues 092.

import { damp, saturate } from '../../match/math.js'
import { mixHex, rgbaCss } from './palette.js'

const surgeLayer = 3;
const tubeSegments = 4;
const tubeWidth = 11;
const brushWidth = 96;
const tubeStep = 1 / 60;
const tubeCanvas = (width, height) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  return [canvas, canvas.getContext("2d")];
};
class VoltageTube {
  constructor(geo, seed) {
    this.geo = geo;
    [this.node, this.g] = tubeCanvas(1, 1);
    this.seed = seed;
    const values2 = geo.path;
    this.line.moveTo(values2[0][0], values2[0][1]);
    this.pts.push([values2[0][0], values2[0][1]]);
    for (let index16 = 1; index16 < values2.length; index16++) {
      if (index16 === values2.length - 1) {
        this.line.lineTo(values2[index16][0], values2[index16][1]);
        this.pts.push([values2[index16][0], values2[index16][1]]);
        break;
      }
      const [value4, value5] = values2[index16 - 1];
      const [value6, value7] = values2[index16];
      const [value8, value9] = values2[index16 + 1];
      const distance = Math.hypot(value4 - value6, value5 - value7);
      const distance2 = Math.hypot(value8 - value6, value9 - value7);
      const bend = geo.bend;
      const items = [value6 + (value4 - value6) / distance * bend, value7 + (value5 - value7) / distance * bend];
      const items2 = [value6 + (value8 - value6) / distance2 * bend, value7 + (value9 - value7) / distance2 * bend];
      this.line.lineTo(items[0], items[1]);
      this.line.quadraticCurveTo(value6, value7, items2[0], items2[1]);
      for (let index17 = 0; index17 <= 8; index17++) {
        const ratio = index17 / 8;
        const value10 = 1 - ratio;
        this.pts.push([value10 * value10 * items[0] + 2 * value10 * ratio * value6 + ratio * ratio * items2[0], value10 * value10 * items[1] + 2 * value10 * ratio * value7 + ratio * ratio * items2[1]]);
      }
    }
    for (let index18 = 1; index18 < this.pts.length; index18++) {
      this.cum.push(this.cum[index18 - 1] + Math.hypot(this.pts[index18][0] - this.pts[index18 - 1][0], this.pts[index18][1] - this.pts[index18 - 1][1]));
    }
    this.len = this.cum[this.cum.length - 1];
  }
  node;
  g;
  pieces = [];
  glass;
  lit;
  risk;
  front;
  line = new Path2D();
  pts = [];
  cum = [0];
  len;
  px = 0;
  color = "";
  volt = 0;
  charge = 0;
  t = 0;
  level = 1;
  head = 0;
  fizz = 0;
  fizzLen = 0;
  surge = 0;
  sparks = [];
  sig = "";
  due = 0;
  seed;
  at(value4) {
    const value5 = saturate(value4) * this.len;
    let result2 = 1;
    for (; result2 < this.cum.length - 1 && this.cum[result2] < value5;) {
      result2++;
    }
    const ratio = (value5 - this.cum[result2 - 1]) / Math.max(1e-6, this.cum[result2] - this.cum[result2 - 1]);
    return [this.pts[result2 - 1][0] + (this.pts[result2][0] - this.pts[result2 - 1][0]) * ratio, this.pts[result2 - 1][1] + (this.pts[result2][1] - this.pts[result2 - 1][1]) * ratio];
  }
  paint(px, color) {
    if (px === this.px && color === this.color) {
      return;
    }
    this.px = px;
    this.color = color;
    this.sig = "";
    const {
      w: geo,
      h: geo2
    } = this.geo;
    this.node.width = Math.ceil(geo * px);
    this.node.height = Math.ceil(geo2 * px);
    this.pieces = Array.from({
      length: tubeSegments + 1
    }, () => {
      const [value5, value6] = tubeCanvas(geo * px, geo2 * px);
      return {
        c: value5,
        g: value6,
        of: null,
        to: -1
      };
    });
    const apply3 = callback => {
      const [value5, value6] = tubeCanvas(geo * px, geo2 * px);
      value6.scale(px, px);
      value6.lineCap = "butt";
      value6.lineJoin = "round";
      callback(value6);
      return value5;
    };
    const apply4 = (drawing, lineWidth, strokeStyle, value5 = 0, value6 = 0, value7 = 0) => {
      drawing.save();
      if (value5) {
        drawing.filter = `blur(${(value5 * px).toFixed(2)}px)`;
      }
      drawing.translate(value6, value7);
      drawing.lineWidth = lineWidth;
      drawing.strokeStyle = strokeStyle;
      drawing.stroke(this.line);
      drawing.restore();
    };
    const value4 = mixHex(color, "#ffffff", .88);
    this.glass = apply3(value5 => {
      apply4(value5, tubeWidth + 3.4, "rgba(6,5,11,0.92)");
      apply4(value5, tubeWidth, "#1c1a28");
      apply4(value5, tubeWidth - 3, mixHex("#262436", color, .12), 0, 0, .6);
      apply4(value5, tubeWidth - 7.5, "rgba(9,8,15,0.75)", .8, 0, .4);
      value5.setLineDash([74, 7, 21, 9]);
      apply4(value5, 1.3, "rgba(255,255,255,0.34)", 0, -.5, -tubeWidth * .27);
      value5.setLineDash([30, 42]);
      apply4(value5, .9, "rgba(255,255,255,0.13)", 0, .6, tubeWidth * .3);
      value5.setLineDash([]);
    });
    this.lit = apply3(value5 => {
      this.spill(value5, color, 1);
      apply4(value5, tubeWidth + 9, rgbaCss(color, .42), 15);
      apply4(value5, tubeWidth + 3, rgbaCss(color, .75), 6);
      apply4(value5, tubeWidth, mixHex(color, "#1a0a00", .16));
      apply4(value5, tubeWidth - 1.8, color);
      apply4(value5, tubeWidth - 4.4, mixHex(color, "#ffffff", .5), 1);
      apply4(value5, 4.2, value4, .7);
      apply4(value5, 2.6, "#fffdf6");
    });
    this.risk = apply3(value5 => {
      this.spill(value5, color, .45);
      apply4(value5, tubeWidth + 2, rgbaCss(color, .42), 7);
      apply4(value5, tubeWidth - 1.4, rgbaCss(mixHex(color, "#1a0a00", .3), .85));
      apply4(value5, tubeWidth - 5, color, .8);
      apply4(value5, 1.7, mixHex(color, "#ffffff", .6), .4);
    });
    this.front = apply3(value5 => {
      for (const item28 of [.25, .5, .75]) {
        this.clip(value5, item28);
      }
      this.boot(value5, 0);
      this.boot(value5, 1);
    });
  }
  spill(drawing, y, z) {
    const {
      panel,
      w: geo,
      h: geo2
    } = this.geo;
    drawing.save();
    drawing.beginPath();
    panel.forEach(([item28, item29], index18) => index18 ? drawing.lineTo(item28, item29) : drawing.moveTo(item28, item29));
    drawing.closePath();
    drawing.clip();
    drawing.fillStyle = rgbaCss(y, .95 * z);
    const value4 = 4.1;
    for (let index16 = 0; index16 * value4 * .5 < geo2; index16++) {
      const value5 = index16 * value4 * .5;
      for (let index17 = 0; index17 * value4 < geo; index17++) {
        const value6 = index17 * value4 + (index16 % 2 ? value4 / 2 : 0);
        const value7 = this.distance(value6, value5) - tubeWidth * .5;
        const value8 = 1.75 * Math.pow(saturate(1 - value7 / 38), 1.7);
        if (value8 > .16) {
          drawing.beginPath();
          drawing.arc(value6, value5, value8, 0, 6.283);
          drawing.fill();
        }
      }
    }
    drawing.restore();
  }
  distance(first, second) {
    let result2 = 1e9;
    for (let index16 = 1; index16 < this.pts.length; index16++) {
      const [value4, value5] = this.pts[index16 - 1];
      const [value6, value7] = this.pts[index16];
      const value8 = value6 - value4;
      const value9 = value7 - value5;
      const value10 = saturate(((first - value4) * value8 + (second - value5) * value9) / Math.max(1e-6, value8 * value8 + value9 * value9));
      result2 = Math.min(result2, Math.hypot(first - value4 - value8 * value10, second - value5 - value9 * value10));
    }
    return result2;
  }
  frameAt(first, second) {
    const [value4, value5] = this.at(second);
    const value6 = this.at(Math.max(0, second - .01));
    const value7 = this.at(Math.min(1, second + .01));
    first.translate(value4, value5);
    first.rotate(Math.atan2(value7[1] - value6[1], value7[0] - value6[0]));
  }
  clip(drawing, second) {
    drawing.save();
    this.frameAt(drawing, second);
    drawing.fillStyle = "#07060c";
    drawing.fillRect(-2.6, -tubeWidth / 2 - 3, 5.2, tubeWidth + 5.4);
    drawing.fillStyle = "#3a3748";
    drawing.fillRect(-1.6, -tubeWidth / 2 - 2, 3.2, tubeWidth + 3.4);
    drawing.fillStyle = "rgba(255,255,255,0.42)";
    drawing.fillRect(-1.6, -tubeWidth / 2 - 2, 1, tubeWidth + 3.4);
    drawing.restore();
  }
  boot(drawing, second) {
    drawing.save();
    this.frameAt(drawing, second);
    if (second === 1) {
      drawing.scale(-1, 1);
    }
    const value4 = tubeWidth / 2 + 1.6;
    drawing.fillStyle = "#07060c";
    drawing.fillRect(-9, -value4 - 1, 21, value4 * 2 + 2);
    drawing.fillStyle = "#24212f";
    drawing.fillRect(-8, -value4, 15, value4 * 2);
    drawing.fillStyle = "rgba(255,255,255,0.18)";
    drawing.fillRect(-8, -value4 + 1, 15, 1.6);
    drawing.fillStyle = "#8f8b9c";
    drawing.fillRect(7, -value4, 3.4, value4 * 2);
    drawing.fillStyle = "rgba(255,255,255,0.75)";
    drawing.fillRect(7, -value4 + 1.2, 3.4, 1.8);
    drawing.fillStyle = "rgba(0,0,0,0.45)";
    drawing.fillRect(7, value4 - 3, 3.4, 3);
    drawing.restore();
  }
  bank() {
    this.surge = 1;
  }
  lose(first, second) {
    this.fizz = 1;
    this.fizzLen = Math.max(.04, first);
    if (!second) {
      this.burst(saturate(this.volt + first * .6), 12, first);
    }
  }
  burst(x, y, z) {
    for (let index16 = 0; index16 < y && this.sparks.length < 28; index16++) {
      const [value4, value5] = this.at(x + (Math.random() - .5) * z);
      this.sparks.push({
        x: value4,
        y: value5,
        vx: (Math.random() - .5) * 150,
        vy: -30 - Math.random() * 90,
        t: 0,
        life: .28 + Math.random() * .34,
        white: Math.random() < .4
      });
    }
  }
  reset(volt) {
    this.volt = volt;
    this.charge = 0;
    this.fizz = 0;
    this.surge = 0;
    this.sparks.length = 0;
    this.sig = "";
  }
  noise(first, second) {
    const value4 = this.t * second + this.seed * 7.3 + first * 2.1;
    return .5 + .5 * Math.sin(value4) * Math.sin(value4 * 1.63 + 1.7);
  }
  update(first, second) {
    if (!this.px) {
      return;
    }
    this.t += first;
    const matches = second.lights >= 0;
    const volt = matches ? second.lights : second.volt;
    const volt2 = this.volt;
    this.volt = damp(this.volt, volt, matches ? 14 : volt > this.volt ? 8 : 12, first);
    if (Math.abs(this.volt - volt) < .0015) {
      this.volt = volt;
    }
    const value4 = matches ? 0 : Math.min(second.charge, 1 - this.volt);
    this.charge = damp(this.charge, value4, value4 > this.charge ? 16 : 9, first);
    if (this.charge < .002) {
      this.charge = value4 > .002 ? this.charge : 0;
    }
    this.head = damp(this.head, this.volt - volt2 > 6e-4 && !matches ? 1 : 0, this.volt - volt2 > 6e-4 ? 30 : 7, first);
    this.surge = Math.max(0, this.surge - first * 1.9);
    this.fizz = Math.max(0, this.fizz - first * 2.6);
    this.level = damp(this.level, second.dim ? .3 : 1, 9, first);
    const value5 = !matches && second.volt >= .999;
    let level = this.level;
    if (value5) {
      if (second.calm) {
        level *= .94 + .06 * Math.sin(this.t * 2.2);
      } else {
        level *= .93 + .07 * Math.sin(this.t * 46);
        if ((this.t * .55 + this.seed) % 1 > .955) {
          level *= .62;
        }
      }
    }
    if (matches && second.lights < .25 && !second.calm) {
      level *= .72 + .28 * this.noise(3, 34);
    }
    for (const spark of this.sparks) {
      spark.t += first;
      spark.vy += 620 * first;
      spark.x += spark.vx * first;
      spark.y += spark.vy * first;
    }
    if (this.sparks.length) {
      this.sparks = this.sparks.filter(item28 => item28.t < item28.life);
    }
    const sig = this.charge > 0 || this.fizz > 0 || this.surge > 0 || this.head > .01 || value5 || matches || this.sparks.length > 0 ? "" : `${this.volt.toFixed(4)}|${this.level.toFixed(3)}`;
    this.due = Math.max(-tubeStep, this.due - first);
    if (!(sig ? sig === this.sig : this.due > 0)) {
      this.due += tubeStep;
      this.sig = sig;
      this.draw(level, value5, matches, second.calm);
    }
  }
  draw(x, y, z, w) {
    const {
      g: drawing,
      px
    } = this;
    const width = this.node.width;
    const height = this.node.height;
    drawing.setTransform(1, 0, 0, 1, 0, 0);
    drawing.globalCompositeOperation = "source-over";
    drawing.globalAlpha = 1;
    drawing.clearRect(0, 0, width, height);
    drawing.drawImage(this.glass, 0, 0);
    const maxValue = Math.max(this.charge, 0);
    if (maxValue > .002) {
      for (let index16 = 0; index16 < 3; index16++) {
        const value4 = this.volt + maxValue * [1, .72, .42][index16];
        const value5 = w ? .36 + .04 * Math.sin(this.t * 3 + index16) : .18 + .46 * this.noise(index16, [31, 23, 17][index16]) * (this.noise(index16 + 5, 5.1) > .2 ? 1 : .25);
        this.print(index16, this.risk, value4, value5 * this.level, 8);
      }
    }
    if (this.fizz > 0) {
      this.print(surgeLayer, this.risk, this.volt + this.fizzLen, this.fizz * (w ? .6 : .25 + .75 * this.noise(1, 60)), 8);
    }
    if (this.volt > .002) {
      this.print(tubeSegments, this.lit, this.volt, x, 10);
      if (y || z || this.surge > 0) {
        drawing.globalCompositeOperation = "lighter";
        this.print(tubeSegments, this.lit, this.volt, (z ? .42 : y ? .26 : .5 * this.surge) * x, 10);
        drawing.globalCompositeOperation = "source-over";
      }
    }
    drawing.drawImage(this.front, 0, 0);
    drawing.setTransform(px, 0, 0, px, 0, 0);
    if (this.head > .02 || z && this.volt > .01) {
      const [value6, value7] = this.at(this.volt);
      const value8 = z ? .6 : this.head;
      const value9 = 13 + 8 * value8;
      const radialGradient = drawing.createRadialGradient(value6, value7, 0, value6, value7, value9);
      radialGradient.addColorStop(0, `rgba(255,255,255,${.95 * value8})`);
      radialGradient.addColorStop(.22, rgbaCss(mixHex(this.color, "#ffffff", .55), .8 * value8));
      radialGradient.addColorStop(1, rgbaCss(this.color, 0));
      drawing.fillStyle = radialGradient;
      drawing.fillRect(value6 - value9, value7 - value9, value9 * 2, value9 * 2);
    }
    if (this.surge > 0 && !w) {
      const value10 = (1 - this.surge) * 1.25 * Math.max(.2, this.volt);
      if (value10 < this.volt) {
        const [value11, value12] = this.at(value10);
        const radialGradient2 = drawing.createRadialGradient(value11, value12, 0, value11, value12, 22);
        radialGradient2.addColorStop(0, `rgba(255,255,255,${.9 * this.surge})`);
        radialGradient2.addColorStop(1, rgbaCss(this.color, 0));
        drawing.fillStyle = radialGradient2;
        drawing.fillRect(value11 - 22, value12 - 22, 44, 44);
      }
    }
    for (const spark of this.sparks) {
      drawing.globalAlpha = 1 - spark.t / spark.life;
      drawing.strokeStyle = spark.white ? "#fffaf0" : this.color;
      drawing.lineWidth = 1.5;
      drawing.beginPath();
      drawing.moveTo(spark.x, spark.y);
      drawing.lineTo(spark.x - spark.vx * .022, spark.y - spark.vy * .022);
      drawing.stroke();
    }
    drawing.globalAlpha = 1;
  }
  print(value4, value5, value6, value7, value8) {
    const piece = this.pieces[value4];
    const value9 = saturate(value6) * this.len;
    if (!(value9 < .3 || value7 <= .004)) {
      if (piece.of !== value5 || Math.abs(piece.to - value9) * this.px > .1) {
        this.cut(piece, value5, value9, value8);
      }
      this.g.globalAlpha = Math.min(1, value7);
      this.g.drawImage(piece.c, 0, 0);
      this.g.globalAlpha = 1;
    }
  }
  cut(x, of, to, w) {
    const {
      px,
      len
    } = this;
    const {
      g: value4
    } = x;
    x.of = of;
    x.to = to;
    value4.setTransform(1, 0, 0, 1, 0, 0);
    value4.globalCompositeOperation = "source-over";
    value4.clearRect(0, 0, x.c.width, x.c.height);
    value4.setTransform(px, 0, 0, px, 0, 0);
    value4.lineWidth = brushWidth;
    value4.lineCap = "butt";
    value4.lineJoin = "round";
    const value5 = w && to < len - 1 ? 3 : 1;
    value4.strokeStyle = value5 === 3 ? "rgba(255,255,255,0.45)" : "#fff";
    for (let index16 = 0; index16 < value5; index16++) {
      const value6 = to - w / 2 * index16;
      if (value6 <= 0) {
        break;
      }
      value4.setLineDash([value6, len * 2]);
      value4.stroke(this.line);
    }
    if (value5 === 3) {
      value4.strokeStyle = "#fff";
      value4.setLineDash([Math.max(0, to - w), len * 2]);
      value4.stroke(this.line);
    }
    value4.setLineDash([]);
    value4.setTransform(1, 0, 0, 1, 0, 0);
    value4.globalCompositeOperation = "source-in";
    value4.drawImage(of, 0, 0);
  }
}

export { VoltageTube }
