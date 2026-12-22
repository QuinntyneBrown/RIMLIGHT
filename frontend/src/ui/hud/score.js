// HUD elements, team score and marker positions. See issues 092.

import { athleteCount, ballModes, courtDimensions, gravityMetersPerSecondSquared, matchPhases, teamLights, teamOf, teamSize } from '../../catalog/rules.js'
import { teamLabels } from '../../presentation/teams.js'
import { specialKinds, teamSpecials } from '../../catalog/lookups.js'
import { damp, saturate } from '../../match/math.js'
import { iconsHelper5, iconsHelper6 } from '../icons.js'
import { tuningVolt } from '../../match/attributes.js'
import { specialActive } from '../../match/context.js'
import { Vector3 } from 'three'

class ScoreController1 {
  constructor(node) {
    this.node = node;
  }
  last = null;
  set(value4) {
    if (value4 === this.last) {
      return false;
    }
    this.last = value4;
    this.node.textContent = value4;
    return true;
  }
}
class ScoreController2 {
  constructor(node, cls) {
    this.node = node;
    this.cls = cls;
  }
  last = null;
  set(last) {
    if (last === this.last) {
      return false;
    }
    this.last = last;
    this.node.classList.toggle(this.cls, last);
    return true;
  }
  get on() {
    return this.last === true;
  }
}
class ScoreController3 {
  constructor(node, prop) {
    this.node = node;
    this.prop = prop;
  }
  last = null;
  set(last) {
    if (last === this.last) {
      return false;
    }
    this.last = last;
    this.node.style.setProperty(this.prop, last);
    return true;
  }
}
class ScoreController4 {
  constructor(node) {
    this.node = node;
  }
  lx = NaN;
  ly = NaN;
  lk = NaN;
  lr = NaN;
  set(lx, ly, lk = 1, lr = 0) {
    lx = Math.round(lx * 10) / 10;
    ly = Math.round(ly * 10) / 10;
    lk = Math.round(lk * 200) / 200;
    if (!(lx === this.lx && ly === this.ly && lk === this.lk && lr === this.lr)) {
      this.lx = lx;
      this.ly = ly;
      this.lk = lk;
      this.lr = lr;
      this.node.style.transform = `translate3d(${lx}px,${ly}px,0)${lk !== 1 ? ` scale(${lk})` : ""}${lr ? ` rotate(${lr}deg)` : ""}`;
    }
  }
}
class ScoreController5 {
  constructor(node) {
    this.node = node;
  }
  last = -1;
  set(value4) {
    const last = Math.round(value4 * 50) / 50;
    if (last !== this.last) {
      if (last === 0 || this.last <= 0) {
        this.node.style.visibility = last === 0 ? "hidden" : "visible";
      }
      this.last = last;
      this.node.style.opacity = String(last);
    }
  }
  get value() {
    if (this.last < 0) {
      return 0;
    }
    return this.last;
  }
}
const scoreHelper1 = value => Math.min(2.4, Math.max(.62, window.innerHeight / 1080)) * value;
const scoreHelper2 = value => value.replace(/[&<>"']/g, value2 => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[value2]);
const scoreHelper3 = value => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, "0");
const scoreHelper4 = values => {
  const int = parseInt(values.slice(1), 16);
  return [int >> 16 & 255, int >> 8 & 255, int & 255];
};
const scoreHelper5 = (x, y, z) => `#${scoreHelper3(x)}${scoreHelper3(y)}${scoreHelper3(z)}`;
const scoreHelper6 = (x, y, z) => {
  const value = scoreHelper4(x);
  const value2 = scoreHelper4(y);
  return scoreHelper5(value[0] + (value2[0] - value[0]) * z, value[1] + (value2[1] - value[1]) * z, value[2] + (value2[2] - value[2]) * z);
};
const scoreHelper7 = (first, second) => {
  const [value, value2, value3] = scoreHelper4(first);
  return `rgba(${value},${value2},${value3},${second})`;
};
function scoreHelper8(x, y, z = 0) {
  const [value, value2, value3] = scoreHelper4(x);
  const ratio = value / 255;
  const ratio2 = value2 / 255;
  const ratio3 = value3 / 255;
  const maxValue = Math.max(ratio, ratio2, ratio3);
  const minValue = Math.min(ratio, ratio2, ratio3);
  const value4 = maxValue - minValue;
  let ratio4 = (maxValue + minValue) / 2;
  const value5 = value4 === 0 ? 0 : value4 / (1 - Math.abs(2 * ratio4 - 1));
  let result = value4 === 0 ? 0 : maxValue === ratio ? (ratio2 - ratio3) / value4 % 6 : maxValue === ratio2 ? (ratio3 - ratio) / value4 + 2 : (ratio - ratio2) / value4 + 4;
  result = ((result * 60 + y) % 360 + 360) % 360;
  ratio4 = Math.min(1, Math.max(0, ratio4 + z));
  const value6 = (1 - Math.abs(2 * ratio4 - 1)) * value5;
  const value7 = value6 * (1 - Math.abs(result / 60 % 2 - 1));
  const value8 = ratio4 - value6 / 2;
  const rounded = Math.floor(result / 60);
  const [value9, value10, value11] = rounded === 0 ? [value6, value7, 0] : rounded === 1 ? [value7, value6, 0] : rounded === 2 ? [0, value6, value7] : rounded === 3 ? [0, value7, value6] : rounded === 4 ? [value7, 0, value6] : [value6, 0, value7];
  return scoreHelper5((value9 + value8) * 255, (value10 + value8) * 255, (value11 + value8) * 255);
}
function scoreHelper9(app, state, z) {
  const value = state.athletes.slice(z * teamSize, z * teamSize + teamSize);
  const crew = value[0]?.crew;
  if (crew && value.every(item => item.crew === crew)) {
    const entry = app.crews.find(record => record.id === crew);
    if (entry) {
      return entry.name.toUpperCase();
    }
  }
  return teamLabels(app.profile.settings.colorblind)[z];
}
function scoreHelper10(x, y, z) {
  if (y.localAthletes.length < 2) {
    return x.input.active;
  }
  const value = x.input.devices();
  const setup = x.match?.setup;
  const value2 = y.localAthletes.indexOf(y.view.slots[z]?.athlete ?? -1);
  const value3 = setup ? setup.humans[z]?.device : x.onlineDevices?.[value2] ?? value[value2]?.id;
  return value.find(record => record.id === value3) ?? x.input.active;
}
function scoreHelper11(value) {
  const items = [];
  value.view.slots.forEach((item, index) => {
    if (value.localAthletes.includes(item.athlete)) {
      items.push(index);
    }
  });
  return items;
}
function scoreHelper12(x, y, z) {
  const value = y.slots[z]?.team ?? 0;
  let result = 0;
  for (let index = 0; index < z; index++) {
    if (y.slots[index].team === value) {
      result++;
    }
  }
  const value2 = x.team[value];
  if (result === 0) {
    return value2;
  }
  if (result === 1) {
    if (value === 0) {
      return scoreHelper8(value2, 19, .12);
    }
    return scoreHelper8(value2, -36, .08);
  }
  if (value === 0) {
    return scoreHelper8(value2, -26, .06);
  }
  return scoreHelper8(value2, 32, .09);
}
const scoreHelper13 = (state, second) => state.athletes[second]?.nick.toUpperCase() ?? "";
const scoreHelper14 = (first, second) => first.localAthletes.includes(second);
const scoreHelper15 = (first, second) => first.localAthletes.some(item => teamOf(item) === second);
function scoreHelper16(first, second) {
  second.forEach((item, index) => {
    first.style.setProperty(`--t${index}`, item);
    first.style.setProperty(`--t${index}-soft`, scoreHelper6(item, "#ffffff", .55));
    first.style.setProperty(`--t${index}-deep`, scoreHelper6(item, "#0b0a12", .45));
  });
}
const scoreHelper17 = () => [teamLights.hot, teamLights.cold];
const scoreSettings1 = {
  lmb: "l",
  rmb: "r",
  mmb: "m",
  mouse0: "l",
  mouse2: "r",
  mouse1: "m",
  "left mouse": "l",
  "right mouse": "r",
  "middle mouse": "m",
  "left click": "l",
  "right click": "r"
};
const scoreSettings2 = {
  cross: "M5 5 15 15M15 5 5 15",
  "✕": "M5 5 15 15M15 5 5 15",
  "×": "M5 5 15 15M15 5 5 15",
  circle: "M10 4.4A5.6 5.6 0 1 1 9.99 4.4Z",
  "○": "M10 4.4A5.6 5.6 0 1 1 9.99 4.4Z",
  "◯": "M10 4.4A5.6 5.6 0 1 1 9.99 4.4Z",
  square: "M5.2 5.2H14.8V14.8H5.2Z",
  "□": "M5.2 5.2H14.8V14.8H5.2Z",
  triangle: "M10 4.2 16 14.4H4Z",
  "△": "M10 4.2 16 14.4H4Z"
};
const scoreSettings3 = {
  up: 0,
  right: 90,
  down: 180,
  left: 270,
  "↑": 0,
  "→": 90,
  "↓": 180,
  "←": 270
};
const scoreHelper18 = value => `<svg viewBox="0 0 18 24" aria-hidden="true"><path class="gl-body" d="M9 1.2C4.6 1.2 1.6 4.4 1.6 9v6c0 4.6 3 7.8 7.4 7.8s7.4-3.2 7.4-7.8V9c0-4.6-3-7.8-7.4-7.8Z"/>${value === "l" ? '<path class="gl-hot" d="M8.2 2C4.8 2.3 2.4 5 2.4 9v1.6h5.8Z"/>' : value === "r" ? '<path class="gl-hot" d="M9.8 2c3.4.3 5.8 3 5.8 7v1.6H9.8Z"/>' : '<path class="gl-hot" d="M7.1 4.6h3.8v6H7.1Z"/>'}<path class="gl-line" d="M1.8 11.4h14.4M9 1.4v10"/></svg>`;
const scoreHelper19 = value => `<svg viewBox="0 0 22 22" aria-hidden="true"><path class="gl-body" d="M7.6 1.4h6.8v6.2h6.2v6.8h-6.2v6.2H7.6v-6.2H1.4V7.6h6.2Z"/><path class="gl-hot" transform="rotate(${value} 11 11)" d="M8.6 2.4h4.8v5.4L11 10.2 8.6 7.8Z"/></svg>`;
function scoreHelper20(first, second) {
  const values = first.trim();
  const value = values.toLowerCase();
  if (second.kind !== "pad") {
    if (scoreSettings1[value]) {
      return `<span class="gl gl-mouse" role="img" aria-label="${scoreHelper2(values)}">${scoreHelper18(scoreSettings1[value])}</span>`;
    }
    if (values in scoreSettings3 || scoreSettings3[value] !== undefined) {
      return `<span class="gl gl-key" role="img" aria-label="${scoreHelper2(values)}"><svg viewBox="0 0 12 12" style="transform:rotate(${scoreSettings3[value] ?? scoreSettings3[values]}deg)"><path class="gl-hot" d="M6 1.6 10.4 6.6H7.5V10.4H4.5V6.6H1.6Z"/></svg></span>`;
    }
    return `<span class="gl gl-key${values.length > 1 ? " gl-wide" : ""}">${scoreHelper2(values)}</span>`;
  }
  const value2 = scoreSettings2[value] ?? scoreSettings2[values];
  if (value2) {
    return `<span class="gl gl-face" role="img" aria-label="${scoreHelper2(values)}"><svg viewBox="0 0 20 20"><path class="gl-sym" d="${value2}"/></svg></span>`;
  }
  const value3 = value.replace(/^d-?pad[ -]?|^d-/, "");
  if (scoreSettings3[value3] !== undefined) {
    return `<span class="gl gl-dpad" role="img" aria-label="${scoreHelper2(values)}">${scoreHelper19(scoreSettings3[value3])}</span>`;
  }
  if (/^(lt|rt|l2|r2|zl|zr)$/.test(value)) {
    return `<span class="gl gl-trig">${scoreHelper2(values.toUpperCase())}</span>`;
  }
  if (/^(lb|rb|l1|r1|l|r)$/.test(value)) {
    return `<span class="gl gl-bump">${scoreHelper2(values.toUpperCase())}</span>`;
  }
  if (/^(ls|rs|l3|r3|left stick|right stick|stick)$/.test(value)) {
    return `<span class="gl gl-stick" role="img" aria-label="${scoreHelper2(values)}"><i></i><b>${value.startsWith("r") ? "R" : "L"}</b></span>`;
  }
  if (values.length === 1) {
    return `<span class="gl gl-face">${scoreHelper2(values.toUpperCase())}</span>`;
  }
  return `<span class="gl gl-key gl-wide">${scoreHelper2(values)}</span>`;
}
const scoreObject1 = new Map();
function scoreHelper21(x, y, z = x.input.active) {
  const value = x.input.glyph(y, z);
  const text = `${z.kind}|${z.glyphs}|${value}`;
  let result = scoreObject1.get(text);
  if (result === undefined) {
    result = value ? scoreHelper20(value, z) : "";
    scoreObject1.set(text, result);
  }
  return result;
}
function scoreHelper22(first, second = first.input.active) {
  if (second.kind === "pad") {
    return scoreHelper20("Left stick", second);
  }
  const items = ["up", "left", "down", "right"].map(item => first.input.glyph(item, second));
  return `<span class="gl gl-cluster" role="img" aria-label="${scoreHelper2(items.join(" "))}">${items.map(item => scoreHelper20(item, second)).join("")}</span>`;
}
const scoreSettings4 = {
  [specialKinds.Lights]: '<path d="M12 1.6a7.6 7.6 0 0 0-4.6 13.6c.9.7 1.3 1.4 1.3 2.3h6.6c0-.9.4-1.6 1.3-2.3A7.6 7.6 0 0 0 12 1.6Z"/><path d="M8.7 19h6.6v1.7H8.7zM10 21.6h4V23h-4z"/><path d="M3.2 21.8 20.8 2.2" fill="none" stroke="var(--sp-cut,#0b0a12)" stroke-width="4.4"/><path d="M3.2 21.8 20.8 2.2" fill="none" stroke="currentColor" stroke-width="2"/>',
  [specialKinds.Fire]: '<path d="M13.2.8c.7 4-1 5.7-2.9 7.9-.4-1.5-1.1-2.5-2.2-3.4.3 3.3-3.6 5.7-3.6 10.1 0 4.4 3.4 7.8 7.5 7.8s7.5-3.3 7.5-7.8c0-6-4.600-7.500-6.300-14.600Zm-1 20.200c-2 0-3.300-1.400-3.300-3.200 0-2.100 2-2.900 2.900-5.200 1.800 1.700 3.500 3.200 3.500 5.300 0 1.800-1.200 3.100-3.100 3.100Z" fill-rule="evenodd"/>',
  [specialKinds.Air]: '<path d="m12 1 9 9.300h-5.300v3.400H8.300v-3.400H3Z"/><path d="M8.300 15.600h7.400v2.900H8.300zM8.300 20.400h7.400V23H8.300z"/>',
  [specialKinds.Freeze]: '<path d="M12 1v22M2.500 6.500l19 11M21.500 6.500l-19 11M8.700 2.800 12 5.600l3.300-2.800M8.700 21.200l3.300-2.800 3.300 2.800M2.200 10.600l4.100-1.500-.7-4.300M21.800 13.400l-4.100 1.500.7 4.300M21.800 10.600l-4.100-1.500.7-4.300M2.200 13.400l4.100 1.500-.7 4.300" fill="none" stroke="currentColor" stroke-width="2.100"/>',
  [specialKinds.Quake]: '<path d="M1 9.200h8.200l2.500 3.300-2.900 3.400 3.300 3.300-1.300 3.300H1Z"/><path d="M12.600 9.200H23v13.300H13.900l1.500-3.600-3.300-3.200 3-3.300Z"/><path d="m12.900 1-4.100 4.700 3.300.300-1 2.400h2.100l2.200-4.200-3.200-.300 2.300-2.900Z"/>'
};
const scoreHelper23 = value => `<svg class="sp-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${scoreSettings4[value in scoreSettings4 ? value : 0]}</svg>`;
const scoreHelper24 = value => (teamSpecials[value] ?? teamSpecials[0]).name;
const scoreLimit1 = 3;
const scoreLimit2 = 4;
const scoreLimit3 = 11;
const scoreLimit4 = 96;
const scoreValue1 = 1 / 60;
const scoreHelper25 = (first, second) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(first));
  canvas.height = Math.max(1, Math.ceil(second));
  return [canvas, canvas.getContext("2d")];
};
class ScoreController6 {
  constructor(geo, seed) {
    this.geo = geo;
    [this.node, this.g] = scoreHelper25(1, 1);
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
      length: scoreLimit2 + 1
    }, () => {
      const [value5, value6] = scoreHelper25(geo * px, geo2 * px);
      return {
        c: value5,
        g: value6,
        of: null,
        to: -1
      };
    });
    const apply3 = callback => {
      const [value5, value6] = scoreHelper25(geo * px, geo2 * px);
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
    const value4 = scoreHelper6(color, "#ffffff", .88);
    this.glass = apply3(value5 => {
      apply4(value5, scoreLimit3 + 3.4, "rgba(6,5,11,0.92)");
      apply4(value5, scoreLimit3, "#1c1a28");
      apply4(value5, scoreLimit3 - 3, scoreHelper6("#262436", color, .12), 0, 0, .6);
      apply4(value5, scoreLimit3 - 7.5, "rgba(9,8,15,0.75)", .8, 0, .4);
      value5.setLineDash([74, 7, 21, 9]);
      apply4(value5, 1.3, "rgba(255,255,255,0.34)", 0, -.5, -scoreLimit3 * .27);
      value5.setLineDash([30, 42]);
      apply4(value5, .9, "rgba(255,255,255,0.13)", 0, .6, scoreLimit3 * .3);
      value5.setLineDash([]);
    });
    this.lit = apply3(value5 => {
      this.spill(value5, color, 1);
      apply4(value5, scoreLimit3 + 9, scoreHelper7(color, .42), 15);
      apply4(value5, scoreLimit3 + 3, scoreHelper7(color, .75), 6);
      apply4(value5, scoreLimit3, scoreHelper6(color, "#1a0a00", .16));
      apply4(value5, scoreLimit3 - 1.8, color);
      apply4(value5, scoreLimit3 - 4.4, scoreHelper6(color, "#ffffff", .5), 1);
      apply4(value5, 4.2, value4, .7);
      apply4(value5, 2.6, "#fffdf6");
    });
    this.risk = apply3(value5 => {
      this.spill(value5, color, .45);
      apply4(value5, scoreLimit3 + 2, scoreHelper7(color, .42), 7);
      apply4(value5, scoreLimit3 - 1.4, scoreHelper7(scoreHelper6(color, "#1a0a00", .3), .85));
      apply4(value5, scoreLimit3 - 5, color, .8);
      apply4(value5, 1.7, scoreHelper6(color, "#ffffff", .6), .4);
    });
    this.front = apply3(value5 => {
      for (const item29 of [.25, .5, .75]) {
        this.clip(value5, item29);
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
    panel.forEach(([item29, item30], index18) => index18 ? drawing.lineTo(item29, item30) : drawing.moveTo(item29, item30));
    drawing.closePath();
    drawing.clip();
    drawing.fillStyle = scoreHelper7(y, .95 * z);
    const value4 = 4.1;
    for (let index16 = 0; index16 * value4 * .5 < geo2; index16++) {
      const value5 = index16 * value4 * .5;
      for (let index17 = 0; index17 * value4 < geo; index17++) {
        const value6 = index17 * value4 + (index16 % 2 ? value4 / 2 : 0);
        const value7 = this.distance(value6, value5) - scoreLimit3 * .5;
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
    drawing.fillRect(-2.6, -scoreLimit3 / 2 - 3, 5.2, scoreLimit3 + 5.4);
    drawing.fillStyle = "#3a3748";
    drawing.fillRect(-1.6, -scoreLimit3 / 2 - 2, 3.2, scoreLimit3 + 3.4);
    drawing.fillStyle = "rgba(255,255,255,0.42)";
    drawing.fillRect(-1.6, -scoreLimit3 / 2 - 2, 1, scoreLimit3 + 3.4);
    drawing.restore();
  }
  boot(drawing, second) {
    drawing.save();
    this.frameAt(drawing, second);
    if (second === 1) {
      drawing.scale(-1, 1);
    }
    const value4 = scoreLimit3 / 2 + 1.6;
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
      this.sparks = this.sparks.filter(item29 => item29.t < item29.life);
    }
    const sig = this.charge > 0 || this.fizz > 0 || this.surge > 0 || this.head > .01 || value5 || matches || this.sparks.length > 0 ? "" : `${this.volt.toFixed(4)}|${this.level.toFixed(3)}`;
    this.due = Math.max(-scoreValue1, this.due - first);
    if (!(sig ? sig === this.sig : this.due > 0)) {
      this.due += scoreValue1;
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
      this.print(scoreLimit1, this.risk, this.volt + this.fizzLen, this.fizz * (w ? .6 : .25 + .75 * this.noise(1, 60)), 8);
    }
    if (this.volt > .002) {
      this.print(scoreLimit2, this.lit, this.volt, x, 10);
      if (y || z || this.surge > 0) {
        drawing.globalCompositeOperation = "lighter";
        this.print(scoreLimit2, this.lit, this.volt, (z ? .42 : y ? .26 : .5 * this.surge) * x, 10);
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
      radialGradient.addColorStop(.22, scoreHelper7(scoreHelper6(this.color, "#ffffff", .55), .8 * value8));
      radialGradient.addColorStop(1, scoreHelper7(this.color, 0));
      drawing.fillStyle = radialGradient;
      drawing.fillRect(value6 - value9, value7 - value9, value9 * 2, value9 * 2);
    }
    if (this.surge > 0 && !w) {
      const value10 = (1 - this.surge) * 1.25 * Math.max(.2, this.volt);
      if (value10 < this.volt) {
        const [value11, value12] = this.at(value10);
        const radialGradient2 = drawing.createRadialGradient(value11, value12, 0, value11, value12, 22);
        radialGradient2.addColorStop(0, `rgba(255,255,255,${.9 * this.surge})`);
        radialGradient2.addColorStop(1, scoreHelper7(this.color, 0));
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
    value4.lineWidth = scoreLimit4;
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
const scoreText1 = "400 100px 'Sedgwick Ave Display'";
const scoreText2 = "700 100px 'Archivo Variable'";
const scoreLimit5 = .875;
let scoreValue2 = null;
let scoreText3 = "";
const scoreObject2 = new Map();
const scoreObject3 = new Set();
function scoreHelper26(first, second) {
  const value = first[0] + second;
  let result = scoreObject2.get(value);
  if (result !== undefined) {
    return result;
  }
  scoreValue2 ??= document.createElement("canvas").getContext("2d");
  const value2 = scoreObject3.has(first) || document.fonts.check(first);
  if (scoreText3 !== first || !value2) {
    scoreValue2.font = scoreText3 = first;
  }
  result = scoreValue2.measureText(second).width / 100;
  if (value2) {
    scoreObject3.add(first);
    if (scoreObject2.size > 9e3) {
      scoreObject2.clear();
    }
    scoreObject2.set(value, result);
  }
  return result;
}
function scoreHelper27(first, values) {
  let result = 0;
  let result2 = 0;
  for (let index = values.indexOf(" "); index >= 0; index = values.indexOf(" ", result2)) {
    result += scoreHelper26(first, values.slice(result2, index)) + scoreHelper26(first, " ");
    result2 = index + 1;
  }
  return result + scoreHelper26(first, values.slice(result2));
}
function scoreHelper28(first, second) {
  for (const item of first) {
    scoreHelper29(scoreHelper31(item));
  }
  for (const item2 of second) {
    scoreHelper30(item2);
  }
}
const scoreHelper29 = value => scoreHelper27(scoreText1, value);
const scoreHelper30 = value => scoreHelper27(scoreText2, value) * scoreLimit5;
const scoreHelper31 = value => value.replace(/[pqyj]/g, value2 => value2.toUpperCase());
function scoreHelper32(values) {
  let items = [values];
  let ratio = 1 / 0;
  for (let index = values.indexOf(" "); index > 0; index = values.indexOf(" ", index + 1)) {
    const value = values.slice(0, index);
    const value2 = values.slice(index + 1);
    const value3 = Math.max(scoreHelper29(value), scoreHelper29(value2)) * (/[.?!]$/.test(value) ? .76 : 1);
    if (value3 < ratio) {
      ratio = value3;
      items = [value, value2];
    }
  }
  return items;
}
const scoreHelper33 = (first, second) => {
  const items = [];
  let text = "";
  for (const item of first) {
    const value = text ? `${text} ${item}` : item;
    if (text && scoreHelper30(value) > second) {
      items.push(text);
      text = item;
    } else {
      text = value;
    }
  }
  if (text) {
    items.push(text);
  }
  return items;
};
function scoreHelper34(first, second) {
  const value = first.split(" ");
  const values = scoreHelper33(value, second);
  if (values.length === 1) {
    return values;
  }
  let ratio = scoreHelper30(first) / values.length;
  let second2 = second;
  for (let index = 0; index < 6; index++) {
    const ratio2 = (ratio + second2) / 2;
    if (scoreHelper33(value, ratio2).length > values.length) {
      ratio = ratio2;
    } else {
      second2 = ratio2;
    }
  }
  return scoreHelper33(value, second2);
}
let scoreValue3 = null;
const scoreObject4 = new Map();
let scoreValue4 = null;
const scoreHelper35 = value => value < 80 ? "0.09em" : "0";
const scoreHelper36 = (element, [textContent, value, value2]) => {
  element.style.cssText = "position:absolute;left:0;top:0;white-space:pre;font-size:100px;line-height:1;font-family:'Archivo Variable'";
  element.style.fontStretch = `${value}%`;
  element.style.wordSpacing = scoreHelper35(value);
  element.style.fontWeight = String(value2);
  element.textContent = textContent;
};
const scoreHelper37 = () => {
  const value = iconsHelper5("co-probe", document.body);
  value.style.cssText = "position:fixed;left:-9999px;top:0;visibility:hidden;pointer-events:none";
  return value;
};
function scoreHelper38(x, y, z = 900, w = false) {
  if (w) {
    return scoreHelper29(x);
  }
  const text = `${y}|${z}|${x}`;
  let result = scoreObject4.get(text);
  if (result === undefined) {
    const items = [x, y, z];
    if (scoreValue4) {
      scoreValue4.set(text, items);
      return 1;
    }
    scoreValue3 ??= iconsHelper5("", scoreHelper37());
    scoreHelper36(scoreValue3, items);
    result = scoreValue3.offsetWidth / 100;
    scoreObject4.set(text, result);
  }
  return result;
}
function scoreHelper39() {
  scoreValue3?.parentElement?.remove();
  scoreValue3 = null;
}
function scoreHelper40(callback) {
  const lookup = new Map();
  scoreValue4 = lookup;
  try {
    callback();
  } finally {
    scoreValue4 = null;
  }
  if (!lookup.size) {
    return;
  }
  const value = scoreHelper37();
  const items = [...lookup].map(([item3, item4]) => {
    const value2 = iconsHelper5("", value);
    scoreHelper36(value2, item4);
    return [item3, value2];
  });
  for (const [item, item2] of items) {
    scoreObject4.set(item, item2.offsetWidth / 100);
  }
  value.remove();
}
const scoreHelper41 = (value, value2, value3, value4 = 900, value5 = 1e9) => Math.min(value5, value2 / Math.max(.2, scoreHelper38(value, value3, value4)));
class ScoreController7 {
  node;
  spans = [];
  count = 0;
  constructor(first, second) {
    this.node = iconsHelper5(second, first);
  }
  set(value4) {
    const values2 = [...value4];
    for (; this.spans.length < values2.length;) {
      this.spans.push(iconsHelper5("co-l", this.node, "span"));
    }
    this.count = values2.length;
    this.spans.forEach((element, index16) => {
      const value5 = values2[index16];
      element.style.display = value5 === undefined ? "none" : "";
      if (value5 === undefined) {
        return;
      }
      const value6 = value5 === " " ? " " : value5;
      if (element.textContent !== value6) {
        element.textContent = value6;
        element.dataset.t = value6;
        element.classList.toggle("is-gap", value5 === " ");
      }
    });
  }
}
function scoreHelper42(fillStyle, second = 9) {
  const rounded = Math.round(second * 14);
  const canvas = document.createElement("canvas");
  canvas.width = 28;
  canvas.height = rounded;
  const context = canvas.getContext("2d");
  context.fillStyle = fillStyle;
  for (let index = 0; index * 14 / 2 <= rounded; index++) {
    const value = rounded - index * 7;
    const value2 = 14 * .62 * Math.pow(1 - value / rounded < 0 ? 0 : value / rounded, 1.25);
    for (let index2 = -1; index2 <= 2; index2++) {
      context.beginPath();
      context.arc(index2 * 14 + (index % 2 ? 14 / 2 : 0), value, value2, 0, 6.283);
      context.fill();
    }
  }
  return `url(${canvas.toDataURL()})`;
}
const scoreObject5 = new Map();
function scoreHelper43(first, second) {
  const apply = (first2, second2) => {
    let result = scoreObject5.get(second2);
    if (!result) {
      scoreObject5.set(second2, result = scoreHelper42(second2));
    }
    for (const item of first) {
      item.style.setProperty(first2, result);
    }
  };
  second.forEach((item, index) => {
    apply(`--ht${index}`, item);
    apply(`--htd${index}`, scoreHelper6(item, "#0b0a12", .35));
  });
  apply("--ht-ink", "#0b0a12");
}
const scoreLimit6 = 372;
const scoreLimit7 = 132;
const scoreTable1 = [[36, 0], [342, 0], [316, 62], [308, 67.6], [36, 78]];
const scoreTable2 = [[-58, 0], [58, 0], [43, 89], [-43, 89]];
const scoreLimit8 = 30;
const scoreHelper44 = (items, second = 1) => items.map(([item, item2]) => `${item * second},${item2}`).join(" ");
const scoreHelper45 = value => {
  const value2 = scoreLimit6 - scoreLimit8;
  const apply = ([value3, value4]) => [value === 1 ? value3 - scoreLimit8 : value2 - (value3 - scoreLimit8), value4];
  return {
    w: value2,
    h: scoreLimit7,
    bend: 13,
    path: [[62, 77.4], [313.5, 67.4], [341, 6]].map(apply),
    panel: [[56, 0], [342, 0], [312, 66], [48, 76]].map(apply)
  };
};
class ScoreController8 {
  node;
  strip;
  n = 0;
  constructor(value4) {
    this.node = iconsHelper5("sb-digit", value4);
    this.strip = iconsHelper5("sb-strip", this.node);
    for (let index16 = 0; index16 < 20; index16++) {
      iconsHelper5("", this.strip, "span", String(index16 % 10));
    }
  }
  set(first, second) {
    if (first === this.n) {
      return;
    }
    const value4 = this.n;
    const value5 = first < value4 ? first + 10 : first;
    this.n = first;
    const apply3 = value6 => `translateY(${-value6 * 5}%)`;
    this.strip.style.transform = apply3(first);
    if (second) {
      this.strip.animate([{
        transform: apply3(value4)
      }, {
        transform: apply3(value5)
      }], {
        duration: 380 + 40 * (value5 - value4),
        easing: "cubic-bezier(.3,1.25,.4,1)"
      });
    }
  }
}
class ScoreController9 {
  constructor(first, team) {
    this.team = team;
    const value4 = team === 0 ? -1 : 1;
    this.root = iconsHelper5(`sb-wing sb-w${team}`, first);
    this.ball = new ScoreController2(this.root, "has-ball");
    this.dim = new ScoreController2(this.root, "is-dim");
    this.under = new ScoreController2(this.root, "is-full");
    this.flash = iconsHelper5("sb-flash", this.root);
    this.tube = new ScoreController6(scoreHelper45(value4), team * 3.7 + 1);
    this.tube.node.className = "sb-tube";
    this.root.appendChild(this.tube.node);
    this.name = new ScoreController1(iconsHelper5("sb-name", this.root));
    this.digits = iconsHelper5("sb-score rl-num", this.root);
    this.single = new ScoreController2(this.digits, "is-single");
    this.tens = new ScoreController8(this.digits);
    this.ones = new ScoreController8(this.digits);
    this.plus = iconsHelper5("sb-plus rl-tag", this.root);
    const value5 = iconsHelper5("sb-run", this.root);
    for (let index16 = 0; index16 < 10; index16++) {
      this.slashes.push(iconsHelper5("", value5, "i"));
    }
    this.tally = iconsHelper5("sb-tally", this.root);
    this.call = iconsHelper5("sb-call", this.root);
    this.callVis = new ScoreController5(this.call);
    this.callVis.set(0);
    this.callReady = new ScoreController2(this.call, "is-ready");
    this.callKey = iconsHelper5("sb-callkey", this.call);
    this.callIcon = iconsHelper5("sb-callicon", this.call);
    this.callText = new ScoreController1(iconsHelper5("sb-calltext", this.call));
    this.load = iconsHelper5("sb-load", this.root);
    this.loadVis = new ScoreController5(this.load);
    this.loadVis.set(0);
    this.loadOn = new ScoreController2(this.load, "is-on");
    this.loadIcon = iconsHelper5("sb-loadicon", this.load);
    this.loadText = new ScoreController1(iconsHelper5("sb-loadtext", this.load));
    this.loadKey = iconsHelper5("sb-loadkey", this.load);
  }
  root;
  tube;
  name;
  tens;
  ones;
  digits;
  single;
  slashes = [];
  tally;
  plus;
  flash;
  call;
  callVis;
  callKey;
  callText;
  callReady;
  ball;
  dim;
  under;
  load;
  loadVis;
  loadIcon;
  loadText;
  loadKey;
  loadOn;
  callIcon;
  score = -1;
  run = -1;
  series = -1;
  keyHtml = "";
  nextHtml = "";
  kind = -1;
  shown = -1;
  setName(value4) {
    this.name.set(value4);
    this.name.node.style.setProperty("--fs", Math.min(32, scoreHelper41(value4, 160, 62)).toFixed(1));
  }
  setScore(score, second) {
    if (score === this.score) {
      return;
    }
    const value4 = score - this.score;
    const matches = this.score < 0;
    this.score = score;
    this.single.set(score < 10);
    this.ones.set(score % 10, second && !matches);
    this.tens.set(Math.floor(score / 10) % 10, second && !matches);
    if (!(matches || !second || value4 <= 0)) {
      this.plus.textContent = `+${value4}`;
      this.plus.animate([{
        opacity: 0,
        transform: "translateY(-60%) rotate(-7deg) scale(.7)"
      }, {
        opacity: 1,
        transform: "translateY(0) rotate(-7deg)",
        offset: .14
      }, {
        opacity: 1,
        transform: "translateY(0) rotate(-7deg)",
        offset: .78
      }, {
        opacity: 0,
        transform: "translateY(30%) rotate(-7deg)"
      }], {
        duration: 1500,
        easing: "ease-out"
      });
      this.flash.animate([{
        opacity: .9
      }, {
        opacity: .25,
        offset: .35
      }, {
        opacity: 0
      }], {
        duration: 620,
        easing: "ease-out"
      });
    }
  }
  setRun(value4) {
    const run = value4 >= 3 ? Math.min(10, value4) : 0;
    if (run !== this.run) {
      this.run = run;
      this.slashes.forEach((element, index16) => element.classList.toggle("on", index16 < run));
    }
  }
  setSeries(series) {
    if (series === this.series) {
      return;
    }
    this.series = series;
    this.tally.replaceChildren();
    const minValue = Math.min(series, 10);
    for (let index16 = 0; index16 < Math.ceil(minValue / 5); index16++) {
      const minValue2 = Math.min(5, minValue - index16 * 5);
      const value4 = iconsHelper6("svg", {
        viewBox: "0 0 24 16",
        class: "sb-fives"
      }, this.tally);
      for (let index17 = 0; index17 < Math.min(4, minValue2); index17++) {
        iconsHelper6("path", {
          d: `M${4 + index17 * 5 + index17 % 2} ${2 - index17 % 2 * .8}L${3 + index17 * 5} 14`
        }, value4);
      }
      if (minValue2 === 5) {
        iconsHelper6("path", {
          d: "M0.5 12 23 3.4"
        }, value4);
      }
    }
  }
  get called() {
    return this.callVis.value > 0;
  }
  setCall(x, y, z, w) {
    this.callVis.set(x ? 1 : 0);
    if (x) {
      this.callReady.set(y);
      this.callText.set(z);
      if (w !== this.keyHtml) {
        this.keyHtml = w;
        this.callKey.innerHTML = w;
      }
    }
  }
  setLoad(value4, kind, value5, value6, value7) {
    this.loadVis.set(value4 ? 1 : 0);
    if (kind !== this.kind) {
      if (this.kind >= 0 && value4) {
        this.load.animate([{
          transform: "rotateX(-80deg)"
        }, {
          transform: "none"
        }], {
          duration: 190,
          easing: "ease-out"
        });
      }
      this.kind = kind;
      this.loadIcon.innerHTML = scoreHelper23(kind);
    }
    this.loadText.set(value7 ? "SWITCH" : scoreHelper24(kind));
    this.loadOn.set(value5);
    if (value6 !== this.nextHtml) {
      this.nextHtml = value6;
      this.loadKey.innerHTML = value6;
    }
  }
  setCallIcon(shown) {
    if (shown !== this.shown) {
      this.shown = shown;
      this.callIcon.innerHTML = shown < 0 ? "" : scoreHelper23(shown);
    }
  }
  reset() {
    this.score = -1;
    this.kind = -1;
    this.tube.reset(0);
    this.setCall(false, false, "", "");
    this.setLoad(false, 0, false, "", false);
  }
}
class ScoreController10 {
  constructor(first, env) {
    this.env = env;
    this.root = iconsHelper5("sb", first);
    this.lightsOn = new ScoreController2(this.root, "is-lightsout");
    this.off = new ScoreController2(this.root, "is-off");
    const value4 = iconsHelper6("svg", {
      viewBox: `${-scoreLimit6} 0 ${scoreLimit6 * 2} ${scoreLimit7}`,
      class: "sb-svg",
      "aria-hidden": "true"
    }, this.root);
    for (const item29 of [-1, 1]) {
      iconsHelper6("polygon", {
        points: scoreHelper44(scoreTable1, item29),
        class: "sb-panel"
      }, value4);
    }
    this.wings = [new ScoreController9(this.root, 0), new ScoreController9(this.root, 1)];
    this.spill = this.wings.map(item30 => new ScoreController3(item30.root, "--volt"));
    this.box = iconsHelper5("sb-box", this.root);
    const value5 = iconsHelper6("svg", {
      viewBox: `${-scoreLimit6} 0 ${scoreLimit6 * 2} ${scoreLimit7}`,
      class: "sb-svg",
      "aria-hidden": "true"
    }, this.box);
    iconsHelper6("polygon", {
      points: scoreHelper44(scoreTable2),
      class: "sb-panel sb-boxpanel"
    }, value5);
    iconsHelper6("path", {
      d: "M-43.6 88.4H43.6",
      class: "sb-boxedge"
    }, value5);
    this.target = new ScoreController1(iconsHelper5("sb-target", this.box));
    this.clockNode = iconsHelper5("sb-clock rl-num", this.box);
    this.clock = new ScoreController1(this.clockNode);
    this.puck = iconsHelper5("sb-puck", this.box);
    this.puck.innerHTML = '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.6"/><path d="M8 1.4v13.2M1.4 8h13.2M3.5 3.2c2.6 2.6 2.6 7 0 9.6M12.5 3.2c-2.6 2.6-2.6 7 0 9.6"/></svg>';
    this.late = new ScoreController2(this.box, "is-late");
    this.poss0 = new ScoreController2(this.box, "poss0");
    this.poss1 = new ScoreController2(this.box, "poss1");
    this.noClock = new ScoreController2(this.box, "no-clock");
  }
  root;
  wings;
  clock;
  clockNode;
  target;
  puck;
  box;
  late;
  poss0;
  poss1;
  noClock;
  lightsOn;
  off;
  spill;
  lastSec = -1;
  possession = -2;
  lightsDur = tuningVolt.lights;
  powDur = 1;
  practice = false;
  targetN = 21;
  get busyBelow() {
    return this.wings[0].called || this.wings[1].called;
  }
  begin(context) {
    const {
      app
    } = this.env;
    this.practice = context.cfg.rules.practice;
    this.targetN = context.cfg.rules.target;
    this.wings.forEach((item29, index16) => {
      item29.reset();
      item29.setName(scoreHelper9(app, context.cfg, index16));
      item29.tube.reset(context.view.volt[index16]);
    });
    this.possession = -2;
    this.lastSec = -1;
    this.lightsDur = Math.max(tuningVolt.lights * context.cfg.mods.lightsDur, context.view.lightsT, 1);
    this.powDur = Math.max(context.view.powT, 1);
    this.noClock.set(context.cfg.rules.shotClock <= 0);
    this.layout();
  }
  layout() {
    this.wings.forEach((item29, index16) => item29.tube.paint(this.env.u * this.env.dpr, this.env.team[index16]));
  }
  onEvent(event) {
    if (event.type === "chargeBank") {
      this.wings[event.k === 1 ? 1 : 0].tube.bank();
    } else {
      if (event.type === "turnover" && this.lastCharge[event.k] > .015) {
        this.wings[event.k === 1 ? 1 : 0].tube.lose(this.lastCharge[event.k], this.env.calm);
      } else {
        if (event.type === "lightsOut") {
          this.lightsDur = Math.max(1, event.v);
        } else {
          if (event.type === "special") {
            this.powDur = 1;
          }
        }
      }
    }
  }
  lastCharge = [0, 0];
  chargeAge = [0, 0];
  update(first, context) {
    const view = context.view;
    const matches = view.phase === matchPhases.Live;
    const value4 = view.phase <= matchPhases.TipOff ? -1 : view.poss;
    this.lightsOn.set(view.lightsTeam >= 0);
    for (let index16 = 0; index16 < 2; index16++) {
      const wing = this.wings[index16];
      wing.setScore(view.score[index16], true);
      wing.setRun(this.practice ? 0 : view.run[index16]);
      wing.ball.set(value4 === index16);
      wing.dim.set(view.lightsTeam >= 0 && view.lightsTeam !== index16);
      const matches2 = view.powTeam === index16;
      if (matches2) {
        this.powDur = Math.max(this.powDur, view.powT);
      }
      wing.tube.update(first, {
        volt: view.volt[index16],
        charge: view.charge[index16],
        lights: view.lightsTeam === index16 ? Math.min(1, view.lightsT / this.lightsDur) : matches2 ? Math.min(1, view.powT / this.powDur) : -1,
        dim: view.lightsTeam >= 0 && view.lightsTeam !== index16,
        calm: this.env.calm
      });
      this.spill[index16].set((view.lightsTeam === index16 ? 1 : Math.round(view.volt[index16] * 20) / 20).toString());
      const value5 = view.phase !== matchPhases.GameOver && view.phase !== matchPhases.Intro;
      const value6 = view.volt[index16] >= .999 && !specialActive(view) && value5;
      if (value6) {
        this.prompt(wing, context, index16, matches && value4 === index16);
      } else {
        wing.setCall(false, false, "", "");
      }
      const value7 = scoreHelper15(context, index16);
      const value8 = matches2 || view.lightsTeam === index16;
      const value9 = value7 ? scoreHelper11(context).find(item29 => teamOf(context.view.slots[item29].athlete) === index16) ?? 0 : -1;
      wing.setLoad(context.cfg.rules.lightsOut && value5 && (value7 || value8) && !(value6 && !value7), value8 ? matches2 ? view.powKind : 0 : view.pick[index16], value8, value7 && !value8 ? scoreHelper21(this.env.app, "next", scoreHelper10(this.env.app, context, value9)) : "", value6);
      wing.under.set(value6);
      if (view.charge[index16] > 0) {
        this.lastCharge[index16] = view.charge[index16];
        this.chargeAge[index16] = 0;
      } else {
        if ((this.chargeAge[index16] += first) > .5) {
          this.lastCharge[index16] = 0;
        }
      }
    }
    const lobby = this.env.app.net.lobby;
    const value10 = this.env.app.match?.mode === "online" && lobby ? lobby.series : null;
    this.wings[0].setSeries(value10 ? value10[0] : 0);
    this.wings[1].setSeries(value10 ? value10[1] : 0);
    if (value4 !== this.possession) {
      this.movePuck(value4);
    }
    this.center(context, matches);
  }
  prompt(x, y, z, w) {
    const {
      app
    } = this.env;
    const value4 = y.view.pick[z];
    if (!scoreHelper15(y, z)) {
      x.setCallIcon(value4);
      x.setCall(true, false, `${scoreHelper24(value4)} LOADED`, "");
      return;
    }
    x.setCallIcon(-1);
    if (!w) {
      x.setCall(true, false, "FULL. GET THE BALL.", "");
      return;
    }
    x.setCallIcon(value4);
    const value5 = scoreHelper11(y).find(item29 => teamOf(y.view.slots[item29].athlete) === z) ?? 0;
    x.setCall(true, true, scoreHelper24(value4), scoreHelper21(app, "lights", scoreHelper10(app, y, value5)));
  }
  movePuck(possession) {
    const possession2 = this.possession;
    this.possession = possession;
    this.poss0.set(possession === 0);
    this.poss1.set(possession === 1);
    const apply3 = value4 => value4 === 0 ? "translateX(-250%) rotate(-540deg)" : value4 === 1 ? "translateX(250%) rotate(540deg)" : "translateX(0)";
    this.puck.style.transform = apply3(possession);
    if (possession2 >= -1) {
      this.puck.animate([{
        transform: apply3(possession2)
      }, {
        transform: apply3(possession)
      }], {
        duration: 420,
        easing: "cubic-bezier(.4,0,.2,1)"
      });
    }
  }
  center(context, second) {
    const view = context.view;
    if (this.practice) {
      this.target.set("OPEN RUN");
      this.clock.set("");
      this.late.set(false);
      return;
    }
    const maxValue = Math.max(view.score[0], view.score[1]);
    const value4 = context.cfg.rules.winByTwo && maxValue >= this.targetN - 1 && Math.min(view.score[0], view.score[1]) >= this.targetN - 1;
    this.target.set(value4 ? "BY TWO" : `TO ${this.targetN}`);
    if (context.cfg.rules.shotClock <= 0) {
      return;
    }
    const lastSec = Math.max(0, Math.ceil(view.shotClock - .001));
    const value5 = second && view.shotClock < 8;
    this.late.set(value5);
    this.clock.set(second || view.phase === matchPhases.Inbound ? String(lastSec) : "");
    if (value5 && lastSec !== this.lastSec) {
      const matches = lastSec <= 3;
      this.clockNode.animate([{
        transform: `scale(${matches ? 1.5 : 1.24})`
      }, {
        transform: "scale(1)"
      }], {
        duration: matches ? 420 : 300,
        easing: "cubic-bezier(.2,.8,.2,1)"
      });
    }
    this.lastSec = lastSec;
  }
}
const scoreTable3 = [.12, .28, .46, .68, .92];
const scoreTable4 = [.18, .35];
const scoreHelper46 = (point, point2) => {
  const value = Math.min(point.x + point.w, point2.x + point2.w) - Math.max(point.x, point2.x);
  const value2 = Math.min(point.y + point.h, point2.y + point2.h) - Math.max(point.y, point2.y);
  if (value > 0 && value2 > 0) {
    return value * value2;
  }
  return 0;
};
const scoreSettings5 = {
  x: 0,
  y: 0,
  w: 0,
  h: 0
};
const scoreHelper47 = (x, y, z, w) => {
  scoreSettings5.x = x;
  scoreSettings5.y = y;
  scoreSettings5.w = z;
  scoreSettings5.h = w;
  return scoreSettings5;
};
class ScoreController11 {
  constructor(env) {
    this.env = env;
  }
  ball = {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  };
  ballOn = false;
  ballAt = {
    x: 0,
    y: 0
  };
  rims = [{
    x: 0,
    y: 0,
    w: 0,
    h: 0
  }, {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  }];
  head = Array.from({
    length: athleteCount
  }, () => ({
    x: 0,
    y: 0
  }));
  feet = Array.from({
    length: athleteCount
  }, () => ({
    x: 0,
    y: 0
  }));
  front = new Array(athleteCount).fill(false);
  ppm = new Array(athleteCount).fill(80);
  headV = Array.from({
    length: athleteCount
  }, () => ({
    x: 0,
    y: 0
  }));
  hoopV = [{
    x: 0,
    y: 0
  }, {
    x: 0,
    y: 0
  }];
  path = scoreTable3.map(() => ({
    x: 0,
    y: 0,
    w: 0,
    h: 0
  }));
  w = new Vector3();
  p = {
    x: 0,
    y: 0
  };
  q = {
    x: 0,
    y: 0
  };
  update(first, second) {
    const {
      w: target,
      p: point,
      q: point2
    } = this;
    const state = first.view;
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = (index16 === 0 ? 1 : -1) * courtDimensions.hoopX;
      const value5 = first.project(target.set(value4, courtDimensions.rimY, 0), point) && first.project(target.set(value4, courtDimensions.rimY + 1, 0), point2) ? Math.hypot(point.x - point2.x, point.y - point2.y) : 0;
      const point3 = this.rims[index16];
      const value6 = point3.x + point3.w / 2;
      const value7 = point3.y + point3.h / 2;
      this.set(point3, point.x - value5 * 1.05, point.y - value5 * 1.05, value5 * 2.1, value5 * 1.75);
      this.pace(this.hoopV[index16], point3.x + point3.w / 2 - value6, point3.y + point3.h / 2 - value7, second);
    }
    for (let index17 = 0; index17 < athleteCount; index17++) {
      const point4 = state.athletes[index17];
      first.bone(index17, "head", target);
      const value8 = target.y + .24;
      const point5 = this.head[index17];
      const value9 = point5.x;
      const value10 = point5.y;
      this.front[index17] = first.project(target.setY(value8), point5);
      this.pace(this.headV[index17], point5.x - value9, point5.y - value10, second);
      first.project(target.set(point4.x, point4.y, point4.z), this.feet[index17]);
      this.ppm[index17] = Math.max(8, (this.feet[index17].y - this.head[index17].y) / Math.max(.6, value8 - point4.y));
    }
    this.ballOn = first.project(first.ballPos, this.ballAt);
    const ball = state.ball;
    first.project(target.copy(first.ballPos).setY(first.ballPos.y + .5), point2);
    const maxValue = Math.max(6, Math.hypot(this.ballAt.x - point2.x, this.ballAt.y - point2.y) * 2);
    this.set(this.ball, this.ballAt.x - maxValue * .3, this.ballAt.y - maxValue * .3, maxValue * .6, maxValue * .6);
    const value11 = ball.mode === ballModes.Pass || ball.mode === ballModes.Shot || ball.mode === ballModes.Loose;
    const athlete = ball.owner >= 0 ? state.athletes[ball.owner] : null;
    scoreTable3.forEach((item29, index18) => {
      if (value11) {
        target.set(ball.x + ball.vx * item29, Math.max(.12, ball.y + ball.vy * item29 - .5 * gravityMetersPerSecondSquared * item29 * item29), ball.z + ball.vz * item29);
      } else {
        if (athlete) {
          target.set(first.ballPos.x + athlete.vx * item29 * .8, first.ballPos.y, first.ballPos.z + athlete.vz * item29 * .8);
        } else {
          target.copy(first.ballPos);
        }
      }
      first.project(target, point);
      this.set(this.path[index18], point.x - maxValue * .3, point.y - maxValue * .3, maxValue * .6, maxValue * .6);
    });
  }
  set(point, value4, value5, value6, value7) {
    point.x = value4;
    point.y = value5;
    point.w = value6;
    point.h = value7;
  }
  pace(point, y, z, w) {
    const value4 = this.env.w * .12;
    const minValue = Math.min(1, w * 14);
    if (!(w > 0) || Math.abs(y) > value4 || Math.abs(z) > value4) {
      point.x = point.y = 0;
      return;
    }
    point.x += (y / w - point.x) * minValue;
    point.y += (z / w - point.y) * minValue;
  }
  covers(value4) {
    return this.ballOn && scoreHelper46(value4, this.ball) > 0 || scoreHelper46(value4, this.rims[0]) > 0 || scoreHelper46(value4, this.rims[1]) > 0;
  }
  soon(point, second) {
    const point2 = this.headV[second];
    let result2 = 0;
    for (let index16 = 0; index16 < 2; index16++) {
      const rim = this.rims[index16];
      const point3 = this.hoopV[index16];
      if (rim.w > 0) {
        for (const item29 of scoreTable4) {
          if (scoreHelper46(scoreHelper47(point.x + (point2.x - point3.x) * item29, point.y + (point2.y - point3.y) * item29, point.w, point.h), rim) > 0) {
            result2 += .5;
          }
        }
      }
    }
    return result2;
  }
  cost(value4) {
    let result2 = 0;
    const maxValue = Math.max(1, value4.w * value4.h);
    if (this.ballOn && scoreHelper46(value4, this.ball) > 0) {
      result2 += 12;
    }
    for (let index16 = 0; index16 < this.path.length; index16++) {
      if (scoreHelper46(value4, this.path[index16]) > 0) {
        result2 += 7 - index16;
      }
    }
    for (const rim of this.rims) {
      if (rim.w > 0 && scoreHelper46(value4, rim) > 0) {
        result2 += 14;
      }
    }
    const {
      u: env
    } = this.env;
    if (scoreHelper46(value4, scoreHelper47(this.env.w / 2 - 380 * env, 0, 760 * env, 100 * env)) > 0) {
      result2 += 10;
    }
    for (let index17 = 0; index17 < athleteCount; index17++) {
      if (!this.front[index17]) {
        continue;
      }
      const value5 = this.ppm[index17];
      const value6 = scoreHelper46(value4, scoreHelper47(this.head[index17].x - value5 * .35, this.head[index17].y, value5 * .7, this.feet[index17].y - this.head[index17].y));
      result2 += value6 / maxValue * 9 + (value6 > 0 ? .35 : 0);
    }
    return result2;
  }
}

export { ScoreController1, ScoreController10, ScoreController11, ScoreController2, ScoreController3, ScoreController4, ScoreController5, ScoreController7, scoreHelper1, scoreHelper10, scoreHelper11, scoreHelper12, scoreHelper13, scoreHelper14, scoreHelper16, scoreHelper17, scoreHelper20, scoreHelper21, scoreHelper22, scoreHelper23, scoreHelper28, scoreHelper29, scoreHelper30, scoreHelper31, scoreHelper32, scoreHelper34, scoreHelper35, scoreHelper38, scoreHelper39, scoreHelper40, scoreHelper41, scoreHelper43, scoreHelper46, scoreHelper9, scoreText1 }
