// Callout templates, labels and scheduling. See issues 093.

import { damp, hashText, lengthXZ, randomUnit } from '../../match/math.js'
import { iconsHelper5, iconsHelper6 } from '../icons.js'
import { ScoreController3, ScoreController4, ScoreController5, ScoreController7, scoreHelper13, scoreHelper14, scoreHelper23, scoreHelper35, scoreHelper38, scoreHelper39, scoreHelper40, scoreHelper41, scoreHelper46, scoreHelper9 } from './score.js'
import { specialKinds, teamSpecials } from '../../catalog/lookups.js'
import { perks } from '../../catalog/roster.js'
import { brokenAnkles, dunks, jumpShots, tricks } from '../../catalog/moves.js'
import { athleteActions, attackSign, courtDimensions, matchPhases, teamOf } from '../../catalog/rules.js'
import { Vector3 } from 'three'

const calloutsHelper1 = value => hashText(value).toString(36);
const calloutsHelper2 = value => value.key.charCodeAt(0) === 35 ? parseInt(value.key.slice(1), 36) >>> 0 : hashText(value.key);
const calloutsHelper3 = value => value.trim().replace(/(^|[\s(])"/g, "$1“").replace(/"/g, "”").replace(/(^|[\s(])'/g, "$1‘").replace(/'/g, "’");
function calloutsHelper4(value) {
  const options2 = {};
  for (const item of value.split(`
`)) {
    const value2 = /^\s*(\S+)\s+(.+)$/.exec(item);
    if (!value2) {
      continue;
    }
    const [text, back] = value2[2].split(" // ").map(calloutsHelper3);
    (options2[value2[1]] ??= []).push({
      id: calloutsHelper1(text),
      text,
      ...(back ? {
        back
      } : {})
    });
  }
  return options2;
}
const calloutsValue1 = /\b(ankles?|pairs?|knees?|legs?|feet|foot|toes?|heels?|shoes?|sneakers?|laces?|socks?|running|hop(s|ped|ping)?|limp\w*)\b/i;
const calloutsHelper5 = value => calloutsValue1.test(value.text) || value.back !== undefined && calloutsValue1.test(value.back);
const calloutsHelper6 = value => value.some(item => item.look.acc.some(event => event.type === "blade_r"));
const calloutsHelper7 = (first, second) => first.replace(/\{(\w)\}/g, (first2, second2) => second[second2] ?? "");
const calloutsLimit1 = 440;
const calloutsLimit2 = 200;
const calloutsObject1 = new Map();
function calloutsHelper8(fillStyle) {
  let canvas = calloutsObject1.get(fillStyle);
  if (canvas) {
    return canvas;
  }
  canvas = document.createElement("canvas");
  canvas.width = calloutsLimit1;
  canvas.height = calloutsLimit2;
  const drawing = canvas.getContext("2d");
  let result = 7;
  const apply = () => {
    result = result * 1103515245 + 12345 & 2147483647;
    return result / 2147483647;
  };
  for (let index = 0; index < 40; index++) {
    const value = calloutsLimit1 * (.13 + .74 * (index * .381 % 1));
    const value2 = calloutsLimit2 * (.5 + (apply() - .5) * .36);
    const value3 = 30 + apply() * 26;
    const radialGradient = drawing.createRadialGradient(value, value2, 0, value, value2, value3);
    radialGradient.addColorStop(0, `${fillStyle}30`);
    radialGradient.addColorStop(.55, `${fillStyle}16`);
    radialGradient.addColorStop(1, `${fillStyle}00`);
    drawing.fillStyle = radialGradient;
    drawing.fillRect(value - value3, value2 - value3, value3 * 2, value3 * 2);
  }
  drawing.fillStyle = fillStyle;
  for (let index2 = 0; index2 < 2300; index2++) {
    const value4 = apply() * 6.283;
    const value5 = Math.pow(apply(), .7);
    drawing.globalAlpha = (.2 + apply() * .55) * (1.15 - value5 * .7);
    const value6 = .35 + Math.pow(apply(), 12) * 2.3;
    drawing.beginPath();
    drawing.arc(calloutsLimit1 / 2 + Math.cos(value4) * value5 * calloutsLimit1 * .49, calloutsLimit2 / 2 + Math.sin(value4) * value5 * calloutsLimit2 * .48, value6, 0, 6.283);
    drawing.fill();
  }
  calloutsObject1.set(fillStyle, canvas);
  return canvas;
}
class CalloutsController1 {
  node;
  color = "";
  constructor(value4) {
    this.node = iconsHelper5("pt-cloud", value4, "canvas");
    this.node.width = calloutsLimit1;
    this.node.height = calloutsLimit2;
  }
  paint(color) {
    if (color === this.color) {
      return;
    }
    this.color = color;
    const context = this.node.getContext("2d");
    context.clearRect(0, 0, calloutsLimit1, calloutsLimit2);
    context.drawImage(calloutsHelper8(color), 0, 0);
  }
  hiss(callback) {
    callback(this.node, [{
      opacity: 0,
      transform: "scale(.7,.82)"
    }, {
      opacity: 1,
      transform: "none"
    }], .16, .02, "ease-out");
  }
}
const calloutsSettings1 = {
  A: [.14, .86],
  B: [.34],
  C: [.55],
  D: [.36],
  E: [.36, .7],
  F: [.27],
  G: [.55],
  H: [.24, .78],
  I: [.5],
  J: [.42],
  K: [.24, .84],
  L: [.34, .72],
  M: [.17, .83],
  N: [.22, .8],
  O: [.5],
  P: [.27],
  Q: [.5],
  R: [.24, .82],
  S: [.5],
  T: [.5],
  U: [.5],
  V: [.5],
  W: [.3, .7],
  X: [.17, .83],
  Y: [.5],
  Z: [.36, .74]
};
class CalloutsController2 {
  all = [];
  count = 0;
  constructor(first, second = 5) {
    for (let index16 = 0; index16 < second; index16++) {
      const node = iconsHelper5("pt-drip", first, "i");
      this.all.push({
        node,
        bar: iconsHelper5("", node, "b")
      });
    }
  }
  set(values2, value4, value5, value6, value7 = 0, value8 = 0) {
    const items = [];
    let result2 = 0;
    for (const item29 of values2) {
      const value9 = scoreHelper38(item29 === " " ? " " : item29, value4);
      for (const item30 of calloutsSettings1[item29] ?? []) {
        items.push(result2 + value9 * item30);
      }
      result2 += value9;
    }
    let result3 = values2.length * 31 + values2.charCodeAt(0);
    const apply3 = () => {
      result3 = result3 * 1103515245 + 12345 & 2147483647;
      return result3 / 2147483647;
    };
    let result4 = -9;
    this.count = 0;
    const maxValue = Math.max(.24, result2 / (this.all.length + 1.5));
    for (const item31 of items) {
      if (this.count === this.all.length) {
        break;
      }
      if (item31 - result4 < maxValue || item31 * value5 > value7 && item31 * value5 < value8 || apply3() < .2) {
        continue;
      }
      result4 = item31;
      const {
        node
      } = this.all[this.count++];
      node.style.cssText = `left:${item31.toFixed(3)}em;--l:${(value6 * (.35 + apply3() * .65)).toFixed(1)};--b:${((.042 + apply3() * .03) * value5).toFixed(1)}`;
    }
    this.all.forEach((item32, index16) => {
      if (index16 >= this.count) {
        item32.node.style.cssText = "display:none";
      }
    });
  }
  fall(callback, y, z = 1) {
    for (let index16 = 0; index16 < this.count; index16++) {
      callback(this.all[index16].bar, [{
        transform: "translateY(-101%)"
      }, {
        transform: "none"
      }], (.42 + index16 * 5 % 4 * .13) * z, y + index16 * 3 % 4 * .05, "cubic-bezier(.3,.1,.5,1)");
    }
  }
}
const calloutsSettings2 = {
  under: {
    w: 300,
    h: 34,
    d: ["M3 14C58 5 160 2 296 9", "M34 29C96 19 196 17 262 23"]
  },
  strike: {
    w: 300,
    h: 40,
    d: ["M2 20C70 8 190 6 298 14", "M22 32C100 22 200 20 276 27"]
  },
  swoosh: {
    w: 300,
    h: 40,
    d: ["M4 12C96 1 226 0 296 9C214 8 116 14 62 26C120 20 176 21 214 33"]
  },
  arrow: {
    w: 120,
    h: 92,
    d: ["M6 9C44 2 94 18 100 76", "M76 56L101 81L117 48"]
  },
  rays: {
    w: 104,
    h: 58,
    d: ["M12 54L3 24", "M35 40L31 4", "M59 38L72 7", "M76 50L100 31"]
  },
  star: {
    w: 100,
    h: 94,
    d: ["M17 88L49 5L77 89L5 36L95 33L15 86"]
  }
};
class CalloutsController3 {
  constructor(x, mark, z) {
    this.mark = mark;
    const value4 = calloutsSettings2[mark];
    this.node = iconsHelper6("svg", {
      viewBox: `0 0 ${value4.w} ${value4.h}`,
      class: `pt-mark ${z}`,
      ...(mark === "under" || mark === "strike" || mark === "swoosh" ? {
        preserveAspectRatio: "none"
      } : {})
    }, x);
    for (const item29 of ["pt-ink", "pt-ln"]) {
      for (const item30 of value4.d) {
        this.lines.push(iconsHelper6("path", {
          d: item30,
          pathLength: 1,
          class: item29
        }, this.node));
      }
    }
  }
  node;
  lines = [];
  draw(callback, y, z = .12) {
    const ratio = this.lines.length / 2;
    this.lines.forEach((item29, index16) => callback(item29, [{
      strokeDashoffset: 1.02
    }, {
      strokeDashoffset: 0
    }], z, y + index16 % ratio * z * .55, "cubic-bezier(.4,0,.5,1)"));
  }
}
function calloutsHelper9(element, second) {
  if (element.dataset.t !== second) {
    element.dataset.t = second;
    if (!second.includes("~")) {
      element.textContent = second;
      return;
    }
    element.textContent = "";
    second.split("~").forEach((item, index) => {
      if (item) {
        element.append(index % 2 ? iconsHelper5("pt-no", null, "s", item) : item);
      }
    });
  }
}
const calloutsHelper10 = value => value.replace(/~/g, "");
const calloutsText1 = "cubic-bezier(.12,.86,.24,1)";
const calloutsText2 = "cubic-bezier(.5,0,.9,.6)";
class CalloutsController4 {
  constructor(x, env, z) {
    this.env = env;
    this.root = iconsHelper5(`co ${z}`, x);
    this.inner = iconsHelper5("co-in", this.root);
  }
  root;
  inner;
  w = 0;
  h = 0;
  busy = false;
  live = [];
  said = null;
  time = 0;
  moves = new Map();
  same(first, second) {
    return "";
  }
  turn(value4) {}
  write(said) {
    this.stop();
    this.turn(said.side);
    this.root.style.setProperty("--c", `var(--t${said.team})`);
    this.root.style.setProperty("--c-soft", `var(--t${said.team}-soft)`);
    this.root.style.setProperty("--ht", `var(--ht${said.team})`);
    this.root.classList.toggle("is-dark", !!said.dark);
    this.said = said;
    return this.time = this.compose(said);
  }
  play(first, side = first.side) {
    const value4 = this.said === first && !this.busy ? this.time : this.write(first);
    this.turn(side);
    this.busy = true;
    this.root.classList.add("on");
    if (this.env.calm) {
      this.run(this.inner, [{
        opacity: 0
      }, {
        opacity: 1
      }], .12);
      this.run(this.inner, [{
        opacity: 1
      }, {
        opacity: 0
      }], .16, value4 - .16);
    } else {
      const value5 = side === first.side ? first : {
        ...first,
        side
      };
      const value6 = this.same(value5, value4);
      const value7 = this.moves.get(value6);
      if (value7) {
        for (const item29 of value7) {
          item29.play();
        }
        this.live.push(...value7);
      } else {
        this.move(value5, value4);
        if (value6) {
          this.moves.set(value6, [...this.live]);
        }
      }
    }
    return value4;
  }
  cut() {
    this.run(this.inner, [{
      opacity: 1
    }, {
      opacity: 0
    }], .09);
    return .09;
  }
  stop() {
    for (const item29 of this.live) {
      item29.cancel();
    }
    this.live.length = 0;
    this.root.classList.remove("on");
    this.busy = false;
  }
  run = (value4, value5, value6, value7 = 0, easing = "linear") => {
    this.live.push(value4.animate(value5, {
      duration: value6 * 1e3,
      delay: Math.max(0, value7) * 1e3,
      easing,
      fill: "both"
    }));
  };
  enter(value4, value5, value6, value7 = 0, easing = calloutsText1) {
    const options2 = {};
    for (const item29 of Object.keys(value5)) {
      if (item29 !== "easing" && item29 !== "offset") {
        options2[item29] = item29 === "opacity" ? 1 : item29 === "clipPath" ? "inset(-60% -60% -60% -60%)" : "none";
      }
    }
    const value8 = value4.animate([value5, options2], {
      duration: value6 * 1e3,
      delay: value7 * 1e3,
      easing,
      fill: "backwards"
    });
    this.live.push(value8);
  }
  leave(value4, value5, value6, value7, easing = "cubic-bezier(.6,0,1,.5)") {
    const options2 = {};
    for (const item29 of Object.keys(value5)) {
      options2[item29] = item29 === "opacity" ? 1 : item29 === "clipPath" ? "inset(-60% -60% -60% -60%)" : "none";
    }
    this.live.push(value4.animate([options2, value5], {
      duration: value7 * 1e3,
      delay: value6 * 1e3,
      easing,
      fill: "forwards"
    }));
  }
}
const calloutsHelper11 = (first, second) => iconsHelper5(`co-ink ${second}`, first);
const calloutsTable1 = ["wood", "spray", "stencil", "tape", "marker"];
const calloutsSettings3 = {
  wood: "rays",
  spray: "star",
  stencil: "arrow",
  tape: "strike",
  marker: "swoosh"
};
class CalloutsController5 extends CalloutsController4 {
  constructor(x, y, look) {
    super(x, y, `co-stack lk-${look}`);
    this.look = look;
    this.cloud = look === "spray" || look === "stencil" ? new CalloutsController1(this.inner) : null;
    const apply3 = () => look === "tape" ? iconsHelper5("st-row", iconsHelper5("st-strip", this.inner)) : calloutsHelper11(this.inner, look === "marker" ? "st-row rl-tag" : "st-row");
    this.rows = [apply3(), apply3()];
    this.drips = look === "spray" ? this.rows.map(item29 => new CalloutsController2(item29)) : [];
    this.mark = new CalloutsController3(this.inner, calloutsSettings3[look], `st-mark st-${calloutsSettings3[look]}`);
    this.say = calloutsHelper11(this.inner, "st-say rl-tag");
  }
  rows;
  say;
  cloud;
  drips;
  mark;
  ready(values2) {
    values2.forEach((item29, index16) => this.em(item29, index16, values2.length));
  }
  stretch(first, second) {
    if (second > 1 && first === 0) {
      return 125;
    }
    return 62;
  }
  em(x, y, z) {
    return scoreHelper38(x, this.stretch(y, z), 900, this.look === "marker") + (this.look === "tape" ? .34 : 0);
  }
  compose(collection) {
    const items = collection.lines ?? [collection.main];
    const value4 = collection.size ?? 3;
    const {
      look
    } = this;
    const matches = look === "marker";
    const value5 = matches ? .8 : look === "tape" ? .94 : .745;
    const value6 = [0, 330, 430, 520, 610, 700][value4];
    const value7 = [0, 110, 170, 235, 275, 310][value4];
    const items2 = items.map((item29, index16) => 1 / this.em(item29, index16, items.length));
    const value8 = items2.reduce((first, second) => first + second * value5, 0);
    const minValue = Math.min(value6, value7 / value8);
    const value9 = collection.sub ?? "";
    const value10 = scoreHelper38(calloutsHelper10(value9), 100, 400, true) * 36 + 10;
    this.rows.forEach((element, index16) => {
      const item29 = items[index16];
      (look === "tape" ? element.parentElement : element).style.display = item29 ? "" : "none";
      if (!item29) {
        return;
      }
      const value11 = this.stretch(index16, items.length);
      const value12 = items.length > 1 && index16 === 0;
      const value13 = minValue * items2[index16];
      if (element.dataset.t !== item29) {
        element.dataset.t = item29;
        if (element.firstChild?.nodeType === 3) {
          element.firstChild.nodeValue = item29;
        } else {
          element.prepend(item29);
        }
      }
      element.classList.toggle("is-lead", value12);
      element.style.setProperty("--fs", value13.toFixed(2));
      if (!matches) {
        element.style.fontStretch = `${value11}%`;
        element.style.wordSpacing = scoreHelper35(value11);
      }
      this.drips[index16]?.set(index16 === items.length - 1 ? item29 : "", value11, value13, 40 + value4 * 14);
    });
    calloutsHelper9(this.say, value9);
    this.cloud?.paint(this.env.team[collection.team]);
    this.w = Math.max(minValue, value10);
    this.h = minValue * value8 + 46;
    this.root.style.setProperty("--w", String(minValue));
    return [0, .8, 1, 1.15, 1.3, 1.4][value4];
  }
  move(first, second) {
    const side = first.side;
    const {
      look
    } = this;
    this.rows.forEach((item29, index16) => {
      const value4 = index16 % 2 ? -side : side;
      const value5 = look === "tape" ? item29.parentElement : item29;
      if (look === "tape") {
        this.run(value5, [{
          clipPath: "inset(-20% 100% -20% 0)",
          transform: `rotate(${value4 * 5}deg)`
        }, {
          clipPath: "inset(-20% -4% -20% 0)",
          transform: "none"
        }], .12, index16 * .07, "cubic-bezier(.4,0,.5,1)");
        this.leave(value5, {
          transform: `rotate(${value4 * 14}deg) translateY(60%)`,
          opacity: 0
        }, second - .16, .16);
      } else {
        if (look === "wood" || look === "stencil") {
          this.enter(item29, {
            transform: `translateX(${value4 * 70}%) skewX(${-value4 * 24}deg)`,
            opacity: 0
          }, .13, index16 * .05, calloutsText2);
          this.leave(item29, {
            transform: `translateX(${-value4 * 26}%) skewX(${value4 * 18}deg)`,
            opacity: 0
          }, second - .15, .15);
        } else {
          this.enter(item29, {
            clipPath: "inset(-40% 100% -90% -10%)"
          }, .16, index16 * .08, "cubic-bezier(.3,0,.6,1)");
          this.leave(item29, {
            opacity: 0
          }, second - .13, .13);
        }
      }
    });
    this.run(this.inner, [{
      transform: "scale(1)",
      offset: 0
    }, {
      transform: "scale(1)",
      offset: .13 / second
    }, {
      transform: "scale(1.09) rotate(-1.2deg)",
      offset: .155 / second
    }, {
      transform: "scale(1)",
      offset: .24 / second
    }, {
      transform: "scale(1.025)",
      offset: 1
    }], second);
    if (this.cloud) {
      this.cloud.hiss(this.run);
      this.leave(this.inner, {
        opacity: 0
      }, second - .12, .12);
    }
    for (const drip of this.drips) {
      drip.fall(this.run, .2);
    }
    this.mark.draw(this.run, .24);
    this.enter(this.say, {
      clipPath: "inset(-40% 100% -40% 0)",
      transform: "rotate(-3deg)"
    }, .22, .26, "linear");
    this.leave(this.say, {
      opacity: 0
    }, second - .15, .1);
    this.leave(this.mark.node, {
      opacity: 0
    }, second - .15, .1);
  }
}
class CalloutsController6 extends CalloutsController4 {
  plate;
  text;
  note;
  arrow;
  print;
  constructor(first, second) {
    super(first, second, "co-sign");
    this.plate = iconsHelper5("sg-plate", this.inner);
    this.print = iconsHelper6("svg", {
      viewBox: "0 0 100 100",
      class: "sg-print"
    }, this.plate);
    iconsHelper6("path", {
      d: "M50 3a47 47 0 1 0 .1 0M50 3v94M3 50h94M17 16c18 18 18 50 0 68M83 16c-18 18-18 50 0 68"
    }, this.print);
    for (const item29 of ["a", "b", "c", "d"]) {
      iconsHelper5(`sg-bolt sg-${item29}`, this.plate);
    }
    this.text = iconsHelper5("sg-text", this.plate);
    this.note = iconsHelper5("sg-note rl-tag", this.inner);
    this.arrow = new CalloutsController3(this.inner, "arrow", "sg-arrow");
  }
  compose(value4) {
    calloutsHelper9(this.text, value4.main);
    calloutsHelper9(this.note, value4.sub ?? "");
    this.root.classList.toggle("is-black", (value4.luck ?? 0) > .5);
    const value5 = 600;
    const value6 = scoreHelper41(value4.main, value5 - 88, 88, 900, 122);
    this.text.style.setProperty("--fs", value6.toFixed(2));
    this.w = value5;
    this.h = value6 * .8 + 116;
    return 1.25;
  }
  turn(value4) {
    this.root.classList.toggle("is-flip", value4 > 0);
  }
  same(first, second) {
    return `${first.side} ${second}`;
  }
  move(first, second) {
    const side = first.side;
    const apply3 = value5 => value5 / second;
    this.run(this.print, [{
      opacity: 0,
      transform: "rotate(-24deg) scale(1.9)"
    }, {
      opacity: 1,
      transform: "rotate(-24deg) scale(1)"
    }], .07, .2, "ease-in");
    this.run(this.plate, [{
      transform: `translateY(-120%) rotate(${side * 10}deg)`,
      opacity: 0,
      offset: 0,
      easing: calloutsText2
    }, {
      transform: `translateY(0) rotate(${side * -4.5}deg)`,
      opacity: 1,
      offset: apply3(.13),
      easing: "ease-out"
    }, {
      transform: `translateY(-5%) rotate(${side * 3}deg)`,
      offset: apply3(.24),
      easing: "ease-in-out"
    }, {
      transform: `translateY(0) rotate(${side * -2.2}deg)`,
      offset: apply3(.38),
      easing: "ease-in-out"
    }, {
      transform: `translateY(0) rotate(${side * -.6}deg)`,
      offset: apply3(.54),
      easing: "linear"
    }, {
      transform: `translateY(0) rotate(${side * -1.2}deg)`,
      opacity: 1,
      offset: apply3(second - .2),
      easing: "cubic-bezier(.6,0,1,.5)"
    }, {
      transform: `translateY(90%) rotate(${side * 9}deg)`,
      opacity: 0,
      offset: 1
    }], second);
    const value4 = side * -3;
    this.run(this.note, [{
      transform: `translateX(${side * 30}%) rotate(${value4 - side * 12}deg) scale(1.5)`,
      opacity: 0
    }, {
      transform: `rotate(${value4}deg) scale(.95)`,
      opacity: 1,
      offset: .7
    }, {
      transform: `rotate(${value4}deg)`,
      opacity: 1
    }], .15, .36, "cubic-bezier(.5,0,.7,1)");
    this.leave(this.note, {
      opacity: 0
    }, second - .16, .12);
    this.arrow.draw(this.run, .5);
    this.leave(this.arrow.node, {
      opacity: 0
    }, second - .16, .12);
  }
}
class CalloutsController7 extends CalloutsController4 {
  sheet;
  top;
  star;
  mid;
  who;
  foot;
  pic;
  wet;
  constructor(first, second) {
    super(first, second, "co-paste");
    this.sheet = iconsHelper5("pp-sheet", this.inner);
    this.top = iconsHelper5("pp-top", this.sheet);
    const value4 = iconsHelper5("pp-art", this.sheet);
    this.pic = iconsHelper5("pp-pic", value4, "img");
    this.pic.alt = "";
    iconsHelper5("pp-dots", value4);
    this.star = iconsHelper5("pp-star", this.sheet);
    const value5 = iconsHelper5("pp-row", this.sheet);
    this.mid = iconsHelper5("pp-mid", value5);
    this.who = iconsHelper5("pp-who", value5);
    this.foot = iconsHelper5("pp-foot", this.sheet);
    this.wet = iconsHelper5("pp-wet", this.sheet);
    iconsHelper5("pp-tape pp-t1", this.inner);
    iconsHelper5("pp-tape pp-t2", this.inner);
  }
  compose(value4) {
    calloutsHelper9(this.top, value4.main);
    calloutsHelper9(this.star, value4.a ?? "");
    calloutsHelper9(this.mid, value4.sub ?? "");
    calloutsHelper9(this.who, value4.b ?? "");
    calloutsHelper9(this.foot, value4.foot ?? "");
    this.star.style.setProperty("--fs", scoreHelper41(value4.a ?? "", 268, 62, 900, 118).toFixed(2));
    const value5 = scoreHelper38(value4.sub ?? "", 100, 700) * 14 + 8;
    this.who.style.setProperty("--fs", Math.min(46, (268 - value5) / Math.max(.5, scoreHelper38(value4.b ?? "", 62))).toFixed(2));
    this.top.style.setProperty("--fs", scoreHelper41(value4.main, 268, 125, 900, 44).toFixed(2));
    this.sheet.classList.toggle("no-pic", !value4.img);
    if (value4.img && this.pic.getAttribute("src") !== value4.img) {
      this.pic.src = value4.img;
    }
    this.w = 310;
    this.h = 420;
    return 1.4;
  }
  same(first, second) {
    return `${first.side} ${second}`;
  }
  move(first, second) {
    const side = first.side;
    const apply3 = value4 => value4 / second;
    this.run(this.inner, [{
      transform: `translate(${side * 40}%,-30%) rotate(${side * 26}deg) scale(1.5)`,
      opacity: 0,
      offset: 0,
      easing: calloutsText2
    }, {
      transform: `rotate(${side * -3}deg) scale(.97)`,
      opacity: 1,
      offset: apply3(.13),
      easing: "ease-out"
    }, {
      transform: `rotate(${side * 4}deg) scale(1)`,
      offset: apply3(.24),
      easing: "linear"
    }, {
      transform: `rotate(${side * 3.4}deg) scale(1.015)`,
      opacity: 1,
      offset: apply3(second - .24),
      easing: "cubic-bezier(.6,0,1,.5)"
    }, {
      transform: `translate(${side * 8}%,60%) rotate(${side * 22}deg) scale(1)`,
      opacity: 0,
      offset: 1
    }], second);
    this.run(this.wet, [{
      transform: "translateY(-110%) skewY(-8deg)"
    }, {
      transform: "translateY(420%) skewY(-8deg)"
    }], .34, .16, "ease-in");
  }
}
class CalloutsController8 extends CalloutsController4 {
  head;
  old;
  now;
  strike;
  constructor(first, second) {
    super(first, second, "co-label");
    const value4 = iconsHelper5("lb-card", this.inner);
    this.head = iconsHelper5("lb-head", value4);
    const value5 = iconsHelper5("lb-body", value4);
    this.old = iconsHelper5("lb-old", value5);
    const value6 = iconsHelper6("svg", {
      viewBox: "0 0 300 60",
      preserveAspectRatio: "none",
      class: "lb-cross"
    }, this.old);
    this.strike = iconsHelper6("path", {
      d: "M4 38C60 30 118 34 170 26S268 24 296 14C250 30 190 34 128 40S40 52 14 50",
      pathLength: 1
    }, value6);
    this.now = iconsHelper5("lb-now rl-tag", value5);
  }
  compose(value4) {
    calloutsHelper9(this.head, value4.main);
    if (this.old.dataset.t !== value4.b) {
      this.old.dataset.t = value4.b ?? "";
      if (this.old.firstChild?.nodeType === 3) {
        this.old.firstChild.remove();
      }
      this.old.prepend(value4.b ?? "");
    }
    calloutsHelper9(this.now, value4.a ?? "");
    const value5 = scoreHelper38(value4.b ?? "", 62) * 52;
    const value6 = scoreHelper38(value4.a ?? "", 100, 400, true) * 86;
    this.w = Math.max(value5 + 48, value6 + 62, scoreHelper38(value4.main, 112) * 19 + 44, 262);
    this.h = 208;
    this.root.style.setProperty("--w", this.w.toFixed(0));
    return 1.15;
  }
  same(first, second) {
    return `${first.side} ${second}`;
  }
  move(first, second) {
    const side = first.side;
    const apply3 = value4 => value4 / second;
    this.run(this.inner, [{
      transform: `translateX(${side * 46}%) rotate(${side * 19}deg) scale(1.55)`,
      opacity: 0,
      offset: 0,
      easing: calloutsText2
    }, {
      transform: `rotate(${side * -4.6}deg) scale(.95)`,
      opacity: 1,
      offset: apply3(.12),
      easing: "ease-out"
    }, {
      transform: `rotate(${side * -2.6}deg)`,
      opacity: 1,
      offset: apply3(.2)
    }, {
      transform: `rotate(${side * -2.6}deg)`,
      opacity: 1,
      offset: apply3(second - .16),
      easing: "cubic-bezier(.6,0,1,.5)"
    }, {
      transform: `translateX(${side * 34}%) rotate(${side * 16}deg)`,
      opacity: 0,
      offset: 1
    }], second);
    this.run(this.strike, [{
      strokeDashoffset: 1
    }, {
      strokeDashoffset: 0
    }], .15, .2, "cubic-bezier(.5,0,.4,1)");
    this.enter(this.now, {
      clipPath: "inset(-30% 100% -30% 0)",
      transform: "rotate(-9deg)"
    }, .18, .33, "cubic-bezier(.3,0,.5,1)");
  }
}
class CalloutsController9 extends CalloutsController4 {
  line;
  floor;
  sub;
  constructor(first, second) {
    super(first, second, "co-slip");
    this.line = new ScoreController7(this.inner, "sl-line rl-tag");
    const value4 = iconsHelper6("svg", {
      viewBox: "0 0 400 20",
      preserveAspectRatio: "none",
      class: "sl-floor"
    }, this.inner);
    this.floor = iconsHelper6("path", {
      d: "M3 12C70 6 150 13 226 8S360 9 397 5",
      pathLength: 1
    }, value4);
    this.sub = calloutsHelper11(this.inner, "sl-sub");
  }
  compose(value4) {
    this.line.set(value4.main);
    calloutsHelper9(this.sub, value4.sub ?? "");
    const minValue = Math.min(150, 420 / scoreHelper38(value4.main, 100, 400, true));
    this.root.style.setProperty("--fs", minValue.toFixed(1));
    this.w = scoreHelper38(value4.main, 100, 400, true) * minValue + 20;
    this.h = minValue * .9 + 52;
    this.root.style.setProperty("--w", this.w.toFixed(0));
    return 1.8;
  }
  move(first, second) {
    const count = this.line.count;
    this.enter(this.inner, {
      transform: "scale(1.18)",
      opacity: 0
    }, .1);
    this.run(this.floor, [{
      strokeDashoffset: 1
    }, {
      strokeDashoffset: 0
    }], .2, .06, "ease-out");
    this.line.spans.slice(0, count).forEach((item29, index16) => {
      if (index16 === 0 || item29.textContent === " ") {
        return;
      }
      const value4 = first.side * (index16 * 7 % 3 === 0 ? -1 : 1);
      const value5 = .92 + index16 * .03;
      const value6 = value4 * (24 + index16 * 37 % 52);
      const apply3 = value7 => (value7 - value5) / (second - value5);
      this.run(item29, [{
        transform: "none",
        offset: 0,
        easing: "cubic-bezier(.5,0,1,.6)"
      }, {
        transform: `translateY(3%) rotate(${value4 * 14}deg)`,
        offset: apply3(value5 + .09),
        easing: "cubic-bezier(.4,0,1,.7)"
      }, {
        transform: `translate(${value4 * 6}%,14%) rotate(${value6}deg)`,
        offset: apply3(value5 + .22),
        easing: "ease-out"
      }, {
        transform: `translate(${value4 * 8}%,8%) rotate(${value6 - value4 * 8}deg)`,
        offset: apply3(value5 + .29),
        easing: "ease-in"
      }, {
        transform: `translate(${value4 * 9}%,14%) rotate(${value6}deg)`,
        offset: apply3(value5 + .37)
      }, {
        transform: `translate(${value4 * 9}%,14%) rotate(${value6}deg)`,
        offset: 1
      }], second - value5, value5);
    });
    this.enter(this.sub, {
      transform: "translateY(40%)",
      opacity: 0
    }, .14, .24);
    this.leave(this.inner, {
      transform: "translateY(14%)",
      opacity: 0
    }, second - .18, .18);
  }
}
class CalloutsController10 extends CalloutsController4 {
  ring;
  text;
  constructor(first, second) {
    super(first, second, "co-dot");
    this.ring = iconsHelper5("dt-ring", this.inner);
    this.text = calloutsHelper11(this.inner, "dt-text");
  }
  compose(value4) {
    calloutsHelper9(this.text, value4.main);
    this.root.classList.toggle("is-off", value4.side !== 0);
    const value5 = value4.side === 0 ? 34 : 24;
    this.w = scoreHelper38(value4.main, 118) * value5 + 44;
    this.h = 44;
    if (value4.side === 0) {
      return .8;
    }
    return .6;
  }
  same(first, second) {
    return `${first.side} ${second}`;
  }
  move(first, second) {
    const transform = first.side === 0 ? "scale(1)" : first.side < 0 ? "scale(1.5)" : "scale(.6)";
    this.run(this.ring, [{
      transform: "scale(3.4)",
      opacity: 0
    }, {
      transform,
      opacity: 1,
      offset: .7
    }, {
      transform
    }], .2, 0, "cubic-bezier(.3,0,.2,1)");
    this.enter(this.text, {
      clipPath: "inset(-40% 100% -40% 0)"
    }, .14, .08, "ease-out");
    this.leave(this.inner, {
      opacity: 0
    }, second - .14, .14);
  }
}
class CalloutsController11 extends CalloutsController4 {
  blade;
  num;
  sub;
  constructor(first, second) {
    super(first, second, "co-tape");
    this.blade = iconsHelper5("tm-blade", this.inner);
    this.num = iconsHelper5("tm-num", this.blade);
    this.sub = calloutsHelper11(this.inner, "tm-sub rl-tag");
  }
  compose(value4) {
    calloutsHelper9(this.num, value4.main);
    calloutsHelper9(this.sub, value4.sub ?? "");
    this.w = Math.max(330, scoreHelper38(value4.sub ?? "", 100, 400, true) * 32 + 14);
    this.h = 112;
    return 1.2;
  }
  same(first, second) {
    return `${first.side} ${second}`;
  }
  move(first, second) {
    const clipPath = first.side > 0 ? "inset(-10% 0 -10% 100%)" : "inset(-10% 100% -10% 0)";
    this.enter(this.blade, {
      clipPath
    }, .24, 0, "cubic-bezier(.2,.7,.2,1)");
    this.enter(this.sub, {
      clipPath: "inset(-40% 100% -40% 0)",
      transform: "rotate(-2deg)"
    }, .22, .26, "linear");
    this.leave(this.blade, {
      clipPath
    }, second - .1, .1, "ease-in");
    this.leave(this.sub, {
      opacity: 0
    }, second - .14, .1);
  }
}
class CalloutsController12 extends CalloutsController4 {
  line;
  back;
  sub;
  path;
  constructor(first, second) {
    super(first, second, "co-arc");
    const value4 = iconsHelper6("svg", {
      viewBox: "0 0 560 210",
      class: "ar-path"
    }, this.inner);
    this.path = iconsHelper6("path", {
      d: "M12 204C110 30 420 6 548 128",
      pathLength: 1
    }, value4);
    this.back = new ScoreController7(this.inner, "ar-line ar-back");
    this.line = new ScoreController7(this.inner, "ar-line");
    this.sub = calloutsHelper11(this.inner, "ar-sub rl-tag");
  }
  at = [];
  compose(value4) {
    this.line.set(value4.main);
    this.back.set(value4.main);
    calloutsHelper9(this.sub, value4.sub ?? "");
    const items = [...value4.main];
    const {
      u: env
    } = this.env;
    const minValue = Math.min(104, 560 / scoreHelper38(value4.main, 62));
    this.root.style.setProperty("--fs", minValue.toFixed(1));
    const value5 = 560;
    const items2 = items.map(item29 => item29 === " " ? Math.max(24, scoreHelper38(" ", 62) * minValue) : scoreHelper38(item29, 62) * minValue * 1.03);
    let ratio = -items2.reduce((first, second) => first + second, 0) / 2;
    const value6 = value4.side > 0 ? 1 : -1;
    items2.forEach((item29, index16) => {
      const ratio2 = (ratio + item29 / 2) / value5;
      ratio += item29;
      const value7 = Math.sin(ratio2) * value5;
      const value8 = (1 - Math.cos(ratio2)) * value5;
      const text = `translate(calc(${(value7 * env).toFixed(1)}px - 50%), ${((value8 + value6 * value7 * .06) * env).toFixed(1)}px) rotate(${(ratio2 * 180 / Math.PI + value6 * 3.4).toFixed(2)}deg)`;
      this.at[index16] = text;
      this.line.spans[index16].style.transform = text;
      this.back.spans[index16].style.transform = text;
    });
    this.path.parentElement.style.transform = value6 < 0 ? "scaleX(-1)" : "";
    this.w = 580;
    this.h = 220;
    return 1.25;
  }
  move(first, second) {
    const count = this.line.count;
    this.run(this.path, [{
      strokeDashoffset: 1
    }, {
      strokeDashoffset: 0,
      offset: .6
    }, {
      strokeDashoffset: -1
    }], .62, 0, "cubic-bezier(.3,.3,.4,1)");
    for (let index16 = 0; index16 < count; index16++) {
      const value4 = first.side > 0 ? index16 : count - 1 - index16;
      for (const item29 of [this.back, this.line]) {
        this.run(item29.spans[index16], [{
          transform: `${this.at[index16]} translateY(46%) scale(.4)`,
          opacity: 0
        }, {
          transform: `${this.at[index16]} translateY(-16%) scale(1.12)`,
          opacity: 1,
          offset: .62
        }, {
          transform: this.at[index16],
          opacity: 1
        }], .19, .04 + value4 * .026, "ease-out");
      }
    }
    this.enter(this.sub, {
      clipPath: "inset(-40% 100% -40% 0)",
      transform: "rotate(-2deg)"
    }, .24, .42, "linear");
    this.leave(this.inner, {
      transform: "translateY(-10%)",
      opacity: 0
    }, second - .16, .16);
  }
}
class CalloutsController13 extends CalloutsController4 {
  line;
  rim;
  sub;
  lever;
  knob;
  constructor(first, second) {
    super(first, second, "co-lamp");
    this.rim = new ScoreController7(this.inner, "lm-line lm-rim");
    this.line = new ScoreController7(this.inner, "lm-line lm-lit");
    this.sub = calloutsHelper11(this.inner, "lm-sub rl-tag");
    this.lever = iconsHelper5("lm-lever", this.inner);
    iconsHelper5("lm-slot", this.lever);
    this.knob = iconsHelper5("lm-knob", this.lever);
  }
  compose(collection) {
    this.line.set(collection.main);
    this.rim.set(collection.main);
    calloutsHelper9(this.sub, collection.sub ?? "");
    const matches = collection.size !== 0;
    this.lever.style.display = matches ? "none" : "";
    this.root.classList.toggle("is-out", matches);
    const value4 = matches ? 960 : 640;
    const ratio = value4 / (scoreHelper38(collection.main, 62) + .07);
    this.root.style.setProperty("--fs", ratio.toFixed(1));
    this.w = value4 + (matches ? 0 : 130);
    this.h = ratio * .76 + 54;
    return 1.4;
  }
  same(collection) {
    if (collection.size !== 0) {
      return "out";
    }
    return "on";
  }
  move(collection, second) {
    const count = this.line.count;
    const apply3 = value6 => Math.min(1, value6 / second);
    const spans = this.line.spans;
    const spans2 = this.rim.spans;
    if (collection.size !== 0) {
      this.run(this.inner, [{
        transform: "scale(1.1)"
      }, {
        transform: "scale(1)",
        offset: apply3(.12)
      }, {
        transform: "scale(1)",
        offset: apply3(.6)
      }, {
        transform: "scale(1.03)"
      }], second, 0, "ease-out");
      for (let index16 = 0; index16 < count; index16++) {
        const value4 = .14 + index16 * .034;
        this.run(spans[index16], [{
          opacity: 0,
          offset: 0
        }, {
          opacity: 1,
          offset: apply3(.04)
        }, {
          opacity: 1,
          offset: apply3(value4)
        }, {
          opacity: .15,
          offset: apply3(value4 + .02)
        }, {
          opacity: .85,
          offset: apply3(value4 + .05)
        }, {
          opacity: 0,
          offset: apply3(value4 + .07)
        }, {
          opacity: 0,
          offset: 1
        }], second);
        const value5 = .62 + index16 * 5 % 7 * .012;
        this.run(spans2[index16], [{
          opacity: 1,
          offset: 0
        }, {
          opacity: 1,
          offset: apply3(value4)
        }, {
          opacity: .1,
          offset: apply3(value4 + .07)
        }, {
          opacity: .1,
          offset: apply3(value5)
        }, {
          opacity: 1,
          offset: apply3(value5 + .02)
        }, {
          opacity: .35,
          offset: apply3(value5 + .05)
        }, {
          opacity: 1,
          offset: apply3(value5 + .08)
        }, {
          opacity: 1,
          offset: apply3(second - .12)
        }, {
          opacity: 0,
          offset: 1
        }], second);
      }
      this.enter(this.sub, {
        clipPath: "inset(-40% 100% -40% 0)",
        transform: "rotate(-2deg)"
      }, .24, .74, "linear");
      this.leave(this.sub, {
        opacity: 0
      }, second - .12, .12);
      return;
    }
    this.run(this.knob, [{
      transform: "translateY(100%)"
    }, {
      transform: "translateY(100%)",
      offset: .45,
      easing: "cubic-bezier(.7,0,1,.6)"
    }, {
      transform: "translateY(0)"
    }], .17);
    this.enter(this.lever, {
      opacity: 0,
      transform: "scale(1.3)"
    }, .08);
    for (let index17 = 0; index17 < count; index17++) {
      this.run(spans[index17], [{
        opacity: 0,
        offset: 0
      }, {
        opacity: 0,
        offset: apply3(.16)
      }, {
        opacity: 1,
        offset: apply3(.17)
      }, {
        opacity: .25,
        offset: apply3(.21)
      }, {
        opacity: 1,
        offset: apply3(.25)
      }, {
        opacity: 1,
        offset: 1
      }], second);
      this.run(spans2[index17], [{
        opacity: .4,
        offset: 0
      }, {
        opacity: .4,
        offset: apply3(.16)
      }, {
        opacity: 1,
        offset: apply3(.17)
      }, {
        opacity: 1,
        offset: 1
      }], second);
    }
    this.run(this.inner, [{
      transform: "scale(1)"
    }, {
      transform: "scale(1)",
      offset: apply3(.16)
    }, {
      transform: "scale(1.07)",
      offset: apply3(.18)
    }, {
      transform: "scale(1)",
      offset: apply3(.3)
    }, {
      transform: "scale(1.015)"
    }], second);
    this.enter(this.sub, {
      clipPath: "inset(-40% 100% -40% 0)",
      transform: "rotate(-2deg)"
    }, .24, .36, "linear");
    this.leave(this.inner, {
      opacity: 0
    }, second - .14, .14);
  }
}
class CalloutsController14 extends CalloutsController4 {
  line;
  rim;
  sub;
  sign;
  constructor(first, second) {
    super(first, second, "co-power");
    this.sign = iconsHelper5("pw-sign", this.inner);
    this.rim = new ScoreController7(this.inner, "pw-line pw-rim");
    this.line = new ScoreController7(this.inner, "pw-line pw-lit");
    this.sub = calloutsHelper11(this.inner, "pw-sub rl-tag");
  }
  compose(collection) {
    this.line.set(collection.main);
    this.rim.set(collection.main);
    calloutsHelper9(this.sub, collection.sub ?? "");
    const value4 = collection.size ?? specialKinds.Fire;
    if (this.sign.dataset.k !== String(value4)) {
      this.sign.dataset.k = String(value4);
      this.sign.innerHTML = scoreHelper23(value4);
    }
    const value5 = scoreHelper38(collection.main, 62) + .07;
    const minValue = Math.min(230, 820 / value5);
    this.root.style.setProperty("--fs", minValue.toFixed(1));
    this.w = minValue * value5 + minValue * .76 + 24;
    this.h = minValue * .76 + 54;
    return 1.5;
  }
  same(collection) {
    return `${collection.size}:${collection.main.length}`;
  }
  move(collection, second) {
    const count = this.line.count;
    const apply3 = value4 => Math.min(1, value4 / second);
    const items = [this.sign, ...this.line.spans.slice(0, count)];
    const values2 = [this.sign, ...this.rim.spans.slice(0, count)];
    const apply4 = (first, callback) => {
      callback(items[first]);
      if (first > 0) {
        callback(values2[first]);
      }
    };
    if (collection.size === specialKinds.Air) {
      for (let index16 = 0; index16 <= count; index16++) {
        apply4(index16, value4 => {
          this.enter(value4, {
            transform: "translateY(120%) scale(.7)",
            opacity: 0
          }, .42, .02 * index16, "cubic-bezier(.2,.9,.3,1)");
          this.leave(value4, {
            transform: `translateY(${-150 - index16 % 3 * 40}%) rotate(${(index16 % 2 ? 1 : -1) * 9}deg)`,
            opacity: 0
          }, second - .42 + .01 * index16, .3);
        });
      }
    } else if (collection.size === specialKinds.Freeze) {
      for (let index17 = 0; index17 <= count; index17++) {
        apply4(index17, value4 => this.enter(value4, {
          transform: "translateX(70%) skewX(-24deg)",
          opacity: 0
        }, .14, .012 * index17, "cubic-bezier(.1,1,.2,1)"));
      }
      for (let index18 = 0; index18 <= count; index18++) {
        apply4(index18, value4 => this.leave(value4, {
          transform: `translateY(${60 + index18 * 37 % 50}%) rotate(${index18 * 53 % 40 - 20}deg)`,
          opacity: 0
        }, second - .34, .32));
      }
    } else if (collection.size === specialKinds.Quake) {
      this.run(this.inner, [{
        transform: "translateY(-60%) scale(1.25)",
        opacity: 0,
        offset: 0,
        easing: "cubic-bezier(.7,0,1,.6)"
      }, {
        transform: "none",
        opacity: 1,
        offset: apply3(.16)
      }, {
        transform: "translate(-1.2%, 5%) rotate(-1.6deg)",
        offset: apply3(.22)
      }, {
        transform: "translate(1%, -3%) rotate(1.2deg)",
        offset: apply3(.3)
      }, {
        transform: "translate(-.7%, 2%) rotate(-.8deg)",
        offset: apply3(.38)
      }, {
        transform: "translate(.4%, -1%) rotate(.4deg)",
        offset: apply3(.47)
      }, {
        transform: "none",
        offset: apply3(.58)
      }, {
        transform: "none",
        offset: 1
      }], second);
      for (let index19 = 0; index19 <= count; index19++) {
        apply4(index19, value4 => this.run(value4, [{
          transform: "none"
        }, {
          transform: "none",
          offset: .1
        }, {
          transform: `translateY(${index19 * 5 % 7 - 3}%) rotate(${index19 * 7 % 9 - 4}deg)`,
          offset: .24
        }, {
          transform: `translateY(${index19 * 5 % 7 - 3}%) rotate(${index19 * 7 % 9 - 4}deg)`
        }], second));
      }
      this.leave(this.sub, {
        opacity: 0
      }, second - .16, .16);
      for (const item29 of items.concat(values2.slice(1))) {
        this.leave(item29, {
          opacity: 0
        }, second - .16, .16);
      }
    } else {
      for (let index20 = 0; index20 <= count; index20++) {
        apply4(index20, value4 => {
          this.enter(value4, {
            transform: "translateY(60%) scaleY(.2)",
            opacity: 0
          }, .24, .018 * (index20 * 5 % 7), "cubic-bezier(.2,1.5,.4,1)");
          this.leave(value4, {
            transform: "translateY(-50%) scaleY(1.5)",
            opacity: 0
          }, second - .24 + .006 * (index20 * 3 % 7), .18);
        });
      }
    }
    if (collection.size !== specialKinds.Quake) {
      this.leave(this.sub, {
        opacity: 0
      }, second - .24, .16);
    }
    this.enter(this.sub, {
      clipPath: "inset(-40% 100% -40% 0)",
      transform: "rotate(-2deg)"
    }, .24, .42, "linear");
  }
}
class CalloutsController15 extends CalloutsController4 {
  name;
  what;
  sub;
  cloud;
  drips;
  constructor(first, second) {
    super(first, second, "co-win");
    this.cloud = new CalloutsController1(this.inner);
    this.name = calloutsHelper11(this.inner, "wn-name");
    this.name.append("");
    this.drips = new CalloutsController2(this.name, 7);
    this.what = iconsHelper5("wn-what", this.inner);
    this.sub = calloutsHelper11(this.inner, "wn-sub rl-tag");
  }
  compose(value4) {
    if (this.name.dataset.t !== value4.main) {
      this.name.dataset.t = value4.main;
      this.name.firstChild.nodeValue = value4.main;
    }
    calloutsHelper9(this.what, value4.a ?? "");
    calloutsHelper9(this.sub, value4.sub ?? "");
    const minValue = Math.min(300, 900 / scoreHelper38(value4.main, 62));
    this.name.style.setProperty("--fs", minValue.toFixed(1));
    const value5 = minValue * scoreHelper38(value4.main, 62);
    const value6 = scoreHelper41(value4.a ?? "", value5 - 60, 125, 900, 62);
    const ratio = (value6 * scoreHelper38(value4.a ?? "", 125) + 70) / 2;
    this.what.style.setProperty("--fs", value6.toFixed(1));
    this.drips.set(value4.main, 62, minValue, 150, value5 / 2 - ratio, value5 / 2 + ratio);
    this.root.style.setProperty("--w", value5.toFixed(0));
    this.cloud.paint(this.env.team[value4.team]);
    this.w = value5;
    this.h = minValue * .74 + 150;
    return 4.4;
  }
  move(first, second) {
    this.cloud.hiss(this.run);
    this.enter(this.name, {
      transform: "translateY(34%) scale(1.06)",
      opacity: 0
    }, .16, .1, calloutsText1);
    this.drips.fall(this.run, .3, 4.2);
    this.enter(this.what, {
      transform: "scaleX(0)"
    }, .2, .3, calloutsText1);
    this.enter(this.sub, {
      clipPath: "inset(-40% 100% -40% 0)",
      transform: "rotate(-2deg)"
    }, .32, .62, "linear");
    this.leave(this.inner, {
      opacity: 0
    }, second - .3, .3);
  }
}
class CalloutsController16 extends CalloutsController4 {
  bar;
  text;
  sub;
  constructor(first, second) {
    super(first, second, "co-ribbon");
    this.bar = iconsHelper5("rb-bar", this.inner);
    this.text = iconsHelper5("rb-text", this.bar);
    this.sub = iconsHelper5("rb-sub rl-tag", this.bar);
  }
  compose(collection) {
    calloutsHelper9(this.text, collection.main);
    calloutsHelper9(this.sub, collection.sub ?? "");
    const matches = (collection.size ?? 1) > 1;
    this.root.classList.toggle("is-bad", collection.team < 0);
    const value4 = scoreHelper38(collection.main, 62) * (matches ? 58 : 38);
    const value5 = collection.sub ? scoreHelper38(collection.sub, 100, 400, true) * (matches ? 33 : 29) : 0;
    const value6 = value5 > 0 && (matches || value4 + value5 > 520);
    this.root.classList.toggle("is-big", matches);
    this.root.classList.toggle("is-two", value6);
    this.w = (value6 ? Math.max(value4, value5) : value4 + (value5 && value5 + 18)) + 64;
    this.h = matches ? value6 ? 108 : 70 : value6 ? 84 : 48;
    if (matches) {
      return 1.4;
    }
    return 1.2;
  }
  same(first, second) {
    return String(second);
  }
  move(first, second) {
    const apply3 = value4 => value4 / second;
    this.run(this.bar, [{
      clipPath: "inset(-20% 100% -20% 0)",
      transform: "rotate(-3.4deg)",
      opacity: 1,
      offset: 0,
      easing: "cubic-bezier(.4,0,.4,1)"
    }, {
      clipPath: "inset(-20% -4% -20% 0)",
      transform: "rotate(-.7deg)",
      opacity: 1,
      offset: apply3(.15)
    }, {
      clipPath: "inset(-20% -4% -20% 0)",
      transform: "rotate(-.7deg)",
      opacity: 1,
      offset: apply3(second - .16),
      easing: "ease-in"
    }, {
      clipPath: "inset(-20% -4% -20% 0)",
      transform: "translateY(40%) rotate(5deg)",
      opacity: 0,
      offset: 1
    }], second);
    this.enter(this.sub, {
      clipPath: "inset(-40% 100% -40% 0)"
    }, .22, .16, "linear");
  }
}
const calloutsLimit3 = 3;
const calloutsLimit4 = 1.25;
const calloutsLimit5 = 2.5;
const calloutsLimit6 = 5;
const calloutsLimit7 = 7;
const calloutsHelper12 = value => value < calloutsLimit6 ? 1 + .07 * (value - 1) : value < calloutsLimit7 ? 1.7 + .1 * (value - 1) : 2.6;
const calloutsLimit8 = 1.45;
class CalloutsController17 {
  constructor(x, env, field) {
    this.env = env;
    this.field = field;
    this.root = iconsHelper5("ch", x);
    this.pos = new ScoreController4(this.root);
    this.vis = new ScoreController5(this.root);
    this.vis.set(0);
    this.mult = iconsHelper5("ch-mult rl-tag co-ink", this.root);
    const value4 = iconsHelper5("ch-list", this.root);
    for (let index16 = 0; index16 < calloutsLimit3; index16++) {
      const node = iconsHelper5("ch-row", value4);
      this.rows.push({
        node,
        text: iconsHelper5("ch-name co-ink", node)
      });
    }
  }
  root;
  pos;
  vis;
  rows = [];
  mult;
  names = [];
  who = -1;
  links = 0;
  last = -1;
  factor = 1;
  age = 9;
  x = 0;
  y = 0;
  side = -1;
  fresh = true;
  gone = 0;
  high = false;
  pick = true;
  due = 0;
  big = false;
  get loud() {
    return this.links >= calloutsLimit6 && this.factor >= 1;
  }
  box = {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  };
  reset() {
    this.names = [];
    this.links = 0;
    this.who = -1;
    this.age = 9;
    this.vis.set(0);
    this.gone = this.due = 0;
  }
  step(context, second) {
    return .25 + context.cfg.mods.chain + (context.cfg.athletes[second]?.perk === "extra_ball" ? perks.extra_ball.v : 0);
  }
  letter(context, callback) {
    this.who = 0;
    for (const item29 of new Set(context.cfg.athletes.map((item30, index16) => this.step(context, index16)))) {
      for (this.links = 2; this.links <= calloutsLimit7; this.links++) {
        this.factor = Math.min(calloutsLimit5, 1 + item29 * (this.links - 1));
        this.write(true);
        callback(this.root);
      }
    }
    for (const trick of tricks) {
      for (const links of [2, calloutsLimit7]) {
        this.links = links;
        this.names = [trick.name, trick.name, trick.name];
        this.write(true);
        callback(this.root);
      }
    }
    this.links = 2;
    this.factor = .5;
    this.write(true);
    callback(this.root);
    this.reset();
  }
  rehearse() {
    this.names = tricks.slice(0, calloutsLimit3).map(entry => entry.name);
    this.who = 0;
    this.links = 2;
    this.factor = 1.5;
    this.write(true);
    this.vis.set(1);
  }
  get active() {
    return this.vis.value > 0;
  }
  get count() {
    if (this.factor < 1) {
      return 0;
    }
    return this.links;
  }
  get team() {
    if (this.who < 0) {
      return -1;
    }
    return teamOf(this.who);
  }
  onTrick(first, second) {
    const entry = tricks[first.k];
    if (!entry) {
      return;
    }
    const value4 = first.a === this.who && first.k === this.last;
    if (!value4 && (first.a !== this.who || first.v <= 1)) {
      this.names = [];
      this.links = 0;
      this.last = -1;
      this.factor = 1;
      this.fresh = this.fresh || first.a !== this.who;
    }
    this.who = first.a;
    this.links = Math.max(1, Math.round(first.v));
    this.factor = value4 ? .5 : Math.min(calloutsLimit5, 1 + this.step(second, first.a) * (this.links - 1));
    this.last = first.k;
    this.names.unshift(entry.name);
    this.names.length = Math.min(this.names.length, calloutsLimit3);
    if (!(this.links < 2 && !value4 && !entry.turbo)) {
      this.age = 0;
      this.gone = 0;
      this.pick = true;
      this.due = 2;
      this.big = entry.turbo;
    }
  }
  drop(value4 = false) {
    this.due = 0;
    this.age = calloutsLimit4;
    if (this.active) {
      if (value4) {
        this.vis.set(0);
        this.gone = 0;
        this.fresh = true;
      } else {
        if (this.gone <= 0) {
          this.gone = .12;
        }
      }
    }
  }
  write(value4) {
    const value5 = teamOf(this.who);
    this.root.style.setProperty("--c", `var(--t${value5})`);
    this.root.style.setProperty("--c-soft", `var(--t${value5}-soft)`);
    this.root.style.setProperty("--k", calloutsHelper12(this.factor < 1 ? 1 : this.links).toFixed(3));
    this.root.style.setProperty("--n", String(this.loud ? calloutsLimit8 : 1));
    this.rows.forEach((item29, index16) => {
      const value7 = this.names[index16] ?? "";
      if (item29.text.dataset.t !== value7) {
        item29.text.dataset.t = value7;
        item29.text.textContent = value7;
      }
      item29.node.style.visibility = value7 ? "visible" : "hidden";
    });
    const value6 = this.links >= 2 || this.factor < 1 ? `×${this.factor.toFixed(2).replace(/0$/, "").replace(/\.0?$/, "")}` : "";
    if (this.mult.dataset.t !== value6) {
      this.mult.dataset.t = value6;
      this.mult.textContent = value6;
    }
    this.mult.classList.toggle("is-spoiled", this.factor < 1);
    if (!this.env.calm) {
      this.rows[0].node.animate([{
        transform: `translateX(${this.side * 26}%) skewX(${this.side * -16}deg)`,
        opacity: 0
      }, {
        transform: "none",
        opacity: 1
      }], {
        duration: 130,
        easing: "cubic-bezier(.12,.86,.24,1)"
      });
      this.rows.slice(1).forEach(item29 => item29.node.animate([{
        transform: "translateY(70%)"
      }, {
        transform: "none"
      }], {
        duration: 130,
        easing: "cubic-bezier(.12,.86,.24,1)"
      }));
      this.mult.animate([{
        transform: `scale(${value4 ? 1.5 : 1.28}) rotate(-12deg)`
      }, {
        transform: "scale(.94) rotate(-6deg)",
        offset: .5
      }, {
        transform: "scale(1) rotate(-6deg)"
      }], {
        duration: 210,
        easing: "ease-out"
      });
    }
  }
  settle(value4) {
    if (!(!this.active || this.gone > 0)) {
      this.gone = .24;
      if (!this.env.calm) {
        this.root.firstElementChild.parentElement.querySelectorAll(".ch-list,.ch-mult").forEach(item29 => item29.animate(value4 ? [{
          transform: "none"
        }, {
          transform: "translateY(-60%) scale(.7)"
        }] : [{
          transform: "none"
        }, {
          transform: "translateY(50%) rotate(7deg)"
        }], {
          duration: 240,
          easing: "cubic-bezier(.5,0,1,.6)",
          fill: "forwards"
        }));
      }
    }
  }
  update(value4, value5, value6, value7, value8 = null) {
    this.age += value4;
    if (this.who >= 0 && value5.view.athletes[this.who].chain === 0) {
      this.last = -1;
    }
    if (this.gone > 0) {
      this.gone -= value4;
      this.vis.set(Math.max(0, this.gone / .24));
      if (this.gone <= 0) {
        this.root.getAnimations({
          subtree: true
        }).forEach(item29 => item29.cancel());
        this.vis.set(0);
        this.age = 9;
        this.fresh = true;
      }
      return;
    }
    const value9 = this.age < calloutsLimit4 && !value6 && this.who >= 0;
    if (!value9 && !this.active) {
      this.fresh = true;
      return;
    }
    if (this.due > 0 && --this.due === 0) {
      this.write(this.big);
    } else if (this.due > 0 && (!this.active || this.fresh)) {
      return;
    }
    const value10 = value9 && this.place(value4, value5, value7, value8) ? Math.min(1, (calloutsLimit4 - this.age) / .2) : 0;
    this.vis.set(value9 ? value10 : Math.max(0, this.vis.value - value4 * 8));
  }
  place(x, y, z, w) {
    const {
      env,
      field
    } = this;
    const who = this.who;
    if (!field.front[who]) {
      return false;
    }
    const value4 = field.ppm[who];
    const value5 = env.u;
    const point = field.head[who];
    const value6 = y.view.athletes[who].vx * (this.screenRight(y) ? 1 : -1);
    const {
      loud
    } = this;
    const value7 = 62 * calloutsHelper12(this.links) * value5;
    const value8 = (loud ? calloutsLimit8 : 1) * value5;
    const maxValue = Math.max(Math.max(...this.names.map(item29 => scoreHelper38(item29, 62))) * 38 * (loud ? 1.1 : 1.42) * value8, loud ? value7 * 2.6 : 0);
    const value9 = y.view.athletes[who].slot >= 0 ? 136 * value5 : 92 * value5;
    const apply3 = (first, second) => second ? [point.x + first * value4 * .24, point.y - value4 * .46 - value9 - (value8 - value5) * 90] : loud ? [point.x + first * (value4 * 1.15 + 26 * value5), point.y + value4 * .5] : [point.x + first * (value4 * .52 + 12 * value5), point.y + value4 * .24];
    const value10 = Math.abs(value6) < .6 ? this.side : value6 >= 0 ? -1 : 1;
    const apply4 = (x2, y2, z2) => ({
      x: x2 < 0 ? y2 - maxValue : y2,
      y: z2 - value7,
      w: maxValue,
      h: value7 + 90 * value8
    });
    const apply5 = value15 => z !== null && scoreHelper46(value15, z) > 0;
    const apply6 = value15 => w !== null && scoreHelper46(value15, w) > 0;
    const apply7 = point4 => env.app.match?.mode === "tutorial" && point4.x < env.left + 440 * value5 && point4.y < 450 * value5 && point4.y + point4.h > 160 * value5;
    const apply8 = (first, second) => {
      const value15 = apply4(first, ...apply3(first, second));
      return field.cost(value15) + (first === value10 ? 0 : loud ? .7 : 1.4) + (second ? 1.2 : 0) + (apply5(value15) ? 20 : 0) + (apply6(value15) ? 6 : 0) + (value15.y < 104 * value5 ? 5 : 0) + (apply7(value15) ? 12 : 0);
    };
    const value11 = apply4(this.side, this.x, this.y);
    if (this.pick || field.covers(value11) || apply5(value11) || apply6(value11) || apply7(value11)) {
      let result2 = apply8(this.side, this.high) - .6;
      const side = this.side;
      const high = this.high;
      for (const side2 of [-1, 1]) {
        for (const high2 of [false, true]) {
          const value12 = apply8(side2, high2);
          if (value12 < result2) {
            result2 = value12;
            this.side = side2;
            this.high = high2;
          }
        }
      }
      if (this.side !== side || this.high !== high) {
        this.fresh = true;
      }
      this.pick = false;
    }
    const [value13, value14] = apply3(this.side, this.high);
    if (this.fresh) {
      this.x = value13;
      this.y = value14;
      this.fresh = false;
    } else {
      this.x = damp(this.x, value13, 16, x);
      this.y = damp(this.y, value14, 12, x);
    }
    this.root.classList.toggle("to-left", this.side < 0);
    const minValue = Math.min(Math.max(this.x, env.left + (this.side < 0 ? maxValue : 0)), env.right - (this.side > 0 ? maxValue : 0));
    this.pos.set(minValue, this.y);
    const point2 = apply4(this.side, minValue, this.y);
    const point3 = this.box;
    point3.x = point2.x;
    point3.y = point2.y;
    point3.w = point2.w;
    point3.h = point2.h;
    return !apply5(point2);
  }
  screenRight(value4) {
    return value4.camera.matrixWorld.elements[0] >= 0;
  }
}
const calloutsTable2 = [];
class CalloutsController18 {
  constructor(all) {
    this.all = all;
    calloutsTable2.push(this);
  }
  left = [];
  last;
  next(value4 = Math.random()) {
    if (!this.left.length) {
      this.left = [...this.all];
    }
    const length = this.left.length;
    let minValue = Math.min(length - 1, Math.floor(value4 * length));
    if (length > 1 && this.left[minValue] === this.last) {
      minValue = (minValue + 1) % length;
    }
    this.last = this.left[minValue];
    this.left.splice(minValue, 1);
    return this.last;
  }
  refill() {
    this.left = [];
    this.last = undefined;
  }
}
const calloutsHelper13 = () => {
  for (const item of calloutsTable2) {
    item.refill();
  }
};
const calloutsHelper14 = (first, second) => first.replace(/\{(\w)\}/g, (first2, second2) => second[second2] ?? "");
const calloutsHelper15 = (...value) => new CalloutsController18(value);
const calloutsSettings4 = {
  ankles: calloutsHelper15("ANKLES", "SIT DOWN", "COOKED", "TIMBER", "GET UP", "NO REFUNDS", "FLOOR SEATS", "STAY DOWN", "WRONG WAY", "BYE, KNEES", "TWISTED", "HELLO, FLOOR"),
  anklesSub: calloutsHelper15("{a} said left. {a} lied.", "{b} folded like a lawn chair", "one dribble. {b} is furniture now.", "{b} bought that fake, paid cash", "mop, please. {b} spilled.", "{b} ~slipped~ got cooked", "nobody even touched {b}", "{b} is still guarding the first move", "buy {b} a handrail", "{b} took the stairs. All of them.", "{b} needs a map and a nap", "somebody help {b} up. Not you, {a}.", "{b} is down there looking for change"),
  block: calloutsHelper15({
    t: "NO DUMPING",
    s: "this means you, {b}"
  }, {
    t: "NO LITTERING",
    s: "{b}, pick that up"
  }, {
    t: "BEWARE OF {a}",
    s: "doesn’t even bark"
  }, {
    t: "WEAK",
    s: "signed, {a}"
  }, {
    t: "NOT TODAY",
    s: "tomorrow looks bad too, {b}"
  }, {
    t: "GET THAT OUT",
    s: "{a} just cleaned in here"
  }, {
    t: "TAKE IT HOME",
    s: "practice there, {b}"
  }, {
    t: "POST NO BRICKS",
    s: "or {a} takes them down"
  }, {
    t: "LOW CEILING",
    s: "{a} is the ceiling"
  }, {
    t: "ROAD CLOSED",
    s: "so is the sky, {b}"
  }, {
    t: "OUT OF ORDER",
    s: "like that shot, {b}"
  }, {
    t: "AIR RIGHTS",
    s: "sold to {a}"
  }, {
    t: "STAND BACK",
    s: "{a} is throwing things"
  }, {
    t: "DENIED",
    s: "next window, {b}"
  }, {
    t: "DO NOT FEED {a}",
    s: "too late, {b}"
  }, {
    t: "NO PARKING",
    s: "{b} got towed"
  }, {
    t: "NO VACANCY",
    s: "try the fence, {b}"
  }, {
    t: "NO TRESPASSING",
    s: "{a} lives up here"
  }),
  steal: calloutsHelper15("THIS BALL BELONGS TO", "UNDER NEW MANAGEMENT", "GRIP SOLD SEPARATELY", "THANKS FOR HOLDING IT", "FINDERS KEEPERS", "YOU LEFT THIS OPEN", "REPOSSESSED", "SAY GOODBYE TO IT", "NOT YOURS ANYMORE"),
  intercept: calloutsHelper15("WRONG NUMBER", "LOUDEST PASS IN TOWN", "READ IT LIKE A MENU", "WHO WAS THAT TO", "THAT WAS FOR ME, RIGHT", "GIFT RECEIVED", "CHANGE OF ADDRESS", "SAW THAT LAST WEEK"),
  perfect: calloutsHelper15("BUTTER", "CLEAN", "STUPID CLEAN", "SMOOTH", "DEAD ON", "SILK", "ON THE DOT", "GREEN", "RIGHT THERE"),
  cash: calloutsHelper15("MONEY", "CASH", "IN THE BANK", "ALL NET", "NO NOTES", "TOO EASY", "KEEP THE CHANGE", "PAID", "RENT’S PAID", "RECEIPT?"),
  deepSub: calloutsHelper15("from the bus stop", "{a} shot that from tomorrow", "disrespectful from there", "different zip code", "nobody guards the parking lot", "the rim had to squint", "bad shot, until it wasn’t", "{a} gets mail out there", "from outside the pizza place", "who left {a} out there", "damn, {a}. From THERE?", "that arc had a layover"),
  oop: calloutsHelper15("ROOM SERVICE", "TOP SHELF", "STILL WARM", "GOING UP", "ROOF PARTY", "AIR MAIL", "NEVER LANDED", "ORDER UP", "OVER YOUR HEADS"),
  oopSub: calloutsHelper15("{b} threw it away. {a} didn’t.", "{b} cooked, {a} ate", "{b} tossed, {a} bossed", "{a} was up there waiting", "nobody invited {o}", "{o} watched the whole delivery", "{b} to {a}, no stops"),
  moon: calloutsHelper15("MOONSHOT"),
  moonSub: calloutsHelper15("came down with snow on it", "{a} called it in from orbit", "tracked by two airports", "{o} had time to pray about it", "up so long it needed a passport", "ground control says hi, {o}", "gravity wants an apology"),
  brokeSub: calloutsHelper15("first the ankles, then the roof", "{b} is still down there", "{b}, you missed the good part", "sit, {b}. Stay. Watch.", "two crimes, one possession", "{b} heard it from the floor"),
  stoleSub: calloutsHelper15("stolen goods, express delivery", "from your hands to your rim", "{o} packed that lunch. {a} ate it.", "took it down there, left it up here", "thanks for carrying it this far, {o}", "borrowed it, broke it", "evidence is hanging on the rim"),
  lead: calloutsHelper15({
    t: "{c} ON TOP",
    s: "by {n}, and loud about it"
  }, {
    t: "{c} IN FRONT",
    s: "somebody tell {o}"
  }, {
    t: "MOVE OVER, {o}",
    s: "{c} by {n}"
  }, {
    t: "{c} WENT PAST",
    s: "no signal, no sorry"
  }, {
    t: "{c} TOOK THE KEYS",
    s: "up {n}"
  }, {
    t: "NEW BOSS",
    s: "{c} by {n}"
  }, {
    t: "{c} GOT IT",
    s: "{o} had it a minute ago"
  }),
  run: calloutsHelper15("{n}–0 RUN"),
  runSub: calloutsHelper15("no timeouts out here", "{o}, say something", "somebody wake {o} up", "it’s getting rude", "{c} can smell breakfast", "{o}, call somebody", "cover the kids’ eyes", "this court tilts", "mercy costs extra", "lights are still on, {o}"),
  gamePoint: calloutsHelper15("GAME POINT"),
  gamePointSub: calloutsHelper15("{o}, find a miracle", "one more and everybody goes home", "last call, {o}", "next bucket pays for everything", "{o}, now would be good", "jokes are over. One more."),
  gamePointDeep: calloutsHelper15("one from deep ends it", "{o}, hands up out there", "somebody guard the arc", "range ends this one"),
  clock: calloutsHelper15("TOO SLOW", "TIME’S UP", "EXPIRED", "CLOCK’S DEAD"),
  clockSub: calloutsHelper15("whole clock, zero ideas", "that was a nap with a ball in it", "the clock ate it", "ball goes to whoever is awake", "you had all night", "shoot it. That’s the job.", "sorry, did we wake you"),
  powerBack: calloutsHelper15("POWER’S BACK", "LIGHTS ARE BACK"),
  lightsOutSub: calloutsHelper15("every bucket counts two more. Sorry, {o}.", "{a} did that on purpose", "{o}, hold hands", "run, {o}", "{c} can see in the dark", "night shift starts now", "{o}, start guessing"),
  special: {
    lights: calloutsHelper15("{o}, hold hands"),
    fire: calloutsHelper15("{c} can’t miss. {o} can’t watch.", "somebody call {o}’s insurance", "guard them with a hose, {o}", "smells like {o}", "every bucket pays one more", "hot hands, cold {o}"),
    air: calloutsHelper15("gravity took the night off", "{o}, bring a ladder", "{c} left the building", "the rim is the floor now", "{o}, look up", "planes, watch out for {c}"),
    freeze: calloutsHelper15("{o} forgot how legs work", "{o}, stay right there", "somebody defrost {o}", "{c} turned off the heating", "nice statue, {o}", "chill, {o}. No, really."),
    quake: calloutsHelper15("{o}, mind the floor", "timber", "{c} moved the neighborhood", "everybody sit down, {o}", "{o} found the ground", "check on the building")
  },
  plug: calloutsHelper15("PLUG PULLED", "SHUT IT DOWN", "PARTY’S OVER"),
  plugSub: calloutsHelper15("{a} sent it back", "{o} still owes for that", "{a} is no fun at all", "refunds? no, {o}"),
  lightsOnSub: calloutsHelper15("{a} killed the mood", "party’s over. {a} did it.", "{o} can see their mistakes now", "{a} don’t do darkness", "{a} paid the bill", "show’s over, {o}"),
  seven: calloutsHelper15("SEVEN PIECE", "SEVEN DEEP"),
  sevenSub: calloutsHelper15("extra sauce, no napkins", "{a} forgot there is a rim", "{o} is dizzy just watching", "somebody check that ball for strings", "one for every day of the week", "{a}, leave some for tomorrow"),
  winMain: calloutsHelper15("OUR COURT", "WINNERS STAY", "WHO’S NEXT", "RENT IS PAID", "CLASS DISMISSED", "SWEEP UP"),
  winSub: calloutsHelper15("{o} can walk home quietly", "{o}, thanks for the exercise", "{o} will say it was the lights", "{o}, leave the ball", "the fence is that way, {o}", "wash those shirts and come back, {o}", "next crew, bring snacks"),
  call: calloutsHelper15("HERE", "OPEN", "YO", "OVER HERE", "SWING IT", "I’M FREE", "ROCK", "HELLO?", "FEED ME", "WIDE OPEN", "WAKE UP"),
  callLob: calloutsHelper15("LOB IT", "UP TOP", "THROW IT UP", "SKY", "AT THE RIM", "PUT IT UP THERE")
};
const calloutsResult1 = calloutsHelper15({
  top: "LOST",
  star: "b",
  mid: "LAST SEEN BELOW",
  foot: "NO REWARD"
}, {
  top: "NOW SHOWING",
  star: "a",
  mid: "FEATURING",
  foot: "AS THE FLOOR"
}, {
  top: "SAY CHEESE",
  star: "a",
  mid: "STANDING ON",
  foot: "WALLET SIZES AVAILABLE"
}, {
  top: "LIVE ON THIS CORNER",
  star: "a",
  mid: "WITH",
  foot: "IN THE WAY"
}, {
  top: "WEATHER WARNING",
  star: "a",
  mid: "FALLING ON",
  foot: "STAY INDOORS"
}, {
  top: "BY POPULAR DEMAND",
  star: "a",
  mid: "VERSUS",
  foot: "NO REMATCH PLANNED"
}, {
  top: "NEW FLOOR BY",
  star: "a",
  mid: "MATERIAL:",
  foot: "FREE ESTIMATES"
}, {
  top: "SPACE RESERVED FOR",
  star: "a",
  mid: "ABOVE",
  foot: "UNTIL FURTHER NOTICE"
}, {
  top: "ART SHOW TONIGHT",
  star: "a",
  mid: "MIXED MEDIA ON",
  foot: "BRING A HELMET"
}, {
  top: "ANYBODY KNOW THIS FACE",
  star: "b",
  mid: "FELL OFF",
  foot: "KEEP IT"
});
const calloutsResult2 = calloutsHelper15("{b} jumped. Cute.", "stay seated next time, {b}", "{b} got the best view in town", "excuse me, {b}", "{b} held the door", "{b} was in the way. Was.", "{b} makes a good doormat", "through {b}, no toll", "hold still, {b}");
const calloutsSettings5 = {
  slam: {
    lines: ["SLAM"],
    say: calloutsHelper15("nothing fancy, just rude", "quick and disrespectful", "no paperwork", "that was the polite one", "wiped both feet on the rim")
  },
  hammer: {
    lines: ["TWO-HAND", "HAMMER"],
    say: calloutsHelper15("both hands, one opinion", "the rim wants a lawyer", "two hands, zero manners", "nailed it shut, {o}")
  },
  tomahawk: {
    lines: ["TOMA", "HAWK"],
    say: calloutsHelper15("from behind the ear", "started that one last week", "chopped, stacked, delivered", "{a} buried that")
  },
  reverse: {
    lines: ["REVERSE"],
    say: calloutsHelper15("backwards and still better", "back door, front page", "watched your face the whole way", "{a} knows the rim by heart")
  },
  pump: {
    lines: ["DOUBLE", "PUMP"],
    say: calloutsHelper15("yes, no, yes", "the second one was just mean", "up there long enough to pay rent", "hung up there reading the paper")
  },
  windmill: {
    lines: ["WIND", "MILL"],
    say: calloutsHelper15("free power for the block", "somebody turn {a} off", "unplug {a}", "went around like gossip", "hold on to your hats")
  },
  turn: {
    lines: ["FULL", "TURN"],
    say: calloutsHelper15("checked on {o} halfway", "took the scenic route", "lost everybody at the first corner", "{a} came back around")
  },
  cradle: {
    lines: ["ROCK-A", "BYE"],
    say: calloutsHelper15("sleep well, {o}", "rocked it, then dropped it", "no bedtime story", "shh")
  },
  sidedoor: {
    lines: ["SIDE", "DOOR"],
    say: calloutsHelper15("no knock, no shoes off", "came in with the groceries", "slid in owing rent", "nobody locked it")
  },
  underpass: {
    lines: ["UNDER", "PASS"],
    say: calloutsHelper15("that’s not what pants are for", "through the legs, over the top", "low bridge, high opinion", "shortcut")
  },
  glass: {
    lines: ["OFF THE", "GLASS"],
    say: calloutsHelper15("{a} passes to {a}", "only {a} was worth passing to", "best teammate is a wall", "asked the backboard first")
  },
  cyclone: {
    lines: ["CYCLONE"],
    say: calloutsHelper15("tie down your garbage cans", "twice around, once through", "two full turns, no ticket", "still dizzy down here")
  },
  scorpion: {
    lines: ["SCORPION"],
    say: calloutsHelper15("spine like a question mark", "sting in the tail", "bent over backwards for you, {o}")
  },
  comet: {
    lines: ["COMET"],
    say: calloutsHelper15("came in from another park", "make a wish, {o}", "left the ground last week")
  },
  breaker: {
    lines: ["CIRCUIT", "BREAKER"],
    say: calloutsHelper15("that’s the whole street", "warranty void", "call the power company", "fuse box is that way")
  },
  stairwell: {
    lines: ["STAIR", "WELL"],
    say: calloutsHelper15("third floor, no elevator", "used {o} as a step", "took them two at a time")
  },
  eclipse: {
    lines: ["ECLIPSE"],
    say: calloutsHelper15("don’t look straight at it", "bring a flashlight, {o}", "dark in the middle of the dark")
  },
  meteor: {
    lines: ["METEOR"],
    say: calloutsHelper15("dinosaurs had it easier", "check the street for cracks", "there will be a crater")
  }
};
const calloutsTable3 = ["banner", "near", "aim", "board"];
const calloutsSettings6 = {
  slam: 9,
  steal: 2.2,
  block: 1.2,
  tape: 6,
  lead: 5,
  run: 6,
  ankles: 1.5,
  oop: 1
};
const calloutsLimit9 = .1;
const calloutsLimit10 = 1.2;
const calloutsSettings7 = {
  dunk: [0, 0, 0, .03, .06, .09],
  oop: .06,
  poster: .16,
  block: .03
};
const calloutsObject2 = new Set(["block", "dunk", "oop", "poster"]);
const calloutsLimit11 = 7;
const calloutsLimit12 = 6;
class CalloutsController19 {
  now = null;
  next = null;
  queue = [];
  rest = 0;
  clear() {
    this.now?.job.card.stop();
    this.now = this.next = null;
    this.queue.length = 0;
    this.rest = 0;
  }
}
class CalloutsController20 {
  constructor(value4, value5, value6, env, field) {
    this.env = env;
    this.field = field;
    this.chain = new CalloutsController17(value4, env, field);
    const apply3 = value7 => {
      this.pos.set(value7, {
        pos: new ScoreController4(value7.root),
        fade: new ScoreController3(value7.root, "opacity")
      });
      return value7;
    };
    this.slip = apply3(new CalloutsController9(value4, env));
    this.dot = apply3(new CalloutsController10(value4, env));
    this.tape = apply3(new CalloutsController11(value4, env));
    this.stacks = calloutsTable1.map(item29 => apply3(new CalloutsController5(value5, env, item29)));
    this.looks = new CalloutsController18(this.stacks);
    this.stack = this.stacks[0];
    this.sign = apply3(new CalloutsController6(value5, env));
    this.paste = apply3(new CalloutsController7(value5, env));
    this.label = apply3(new CalloutsController8(value5, env));
    this.arc = apply3(new CalloutsController12(value5, env));
    this.lamp = apply3(new CalloutsController13(value5, env));
    this.lampOn = apply3(new CalloutsController13(value5, env));
    this.power = apply3(new CalloutsController14(value5, env));
    this.winner = apply3(new CalloutsController15(value5, env));
    this.ribbon = apply3(new CalloutsController16(value6, env));
  }
  lanes = {
    banner: new CalloutsController19(),
    near: new CalloutsController19(),
    aim: new CalloutsController19(),
    board: new CalloutsController19()
  };
  inbox = [];
  heard = [];
  held = [];
  chain;
  pos = new Map();
  last = new Map();
  stacks;
  sign;
  paste;
  label;
  slip;
  dot;
  tape;
  arc;
  lamp;
  lampOn;
  power;
  winner;
  ribbon;
  clock = 0;
  hush = 0;
  strip = {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  };
  stood = 0;
  free = 0;
  looks;
  stack;
  dice = {
    rng: 1
  };
  roll = () => randomUnit(this.dice);
  leader = -1;
  posterBy = -1;
  posterAt = -9;
  sky = -1;
  broke = {
    by: -1,
    who: -1,
    at: -9
  };
  took = {
    team: -1,
    at: -9
  };
  from = Array.from({
    length: 6
  }, () => ({
    x: 0,
    z: 0,
    at: -9,
    pure: false
  }));
  crews = ["ORANGE", "BLUE"];
  w = new Vector3();
  p = {
    x: 0,
    y: 0
  };
  frame = {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  };
  heap = null;
  boardDrop = 0;
  spoken = null;
  begin(first, context) {
    this.clear();
    this.crews = [scoreHelper9(first, context.cfg, 0), scoreHelper9(first, context.cfg, 1)];
    this.leader = Math.sign(context.view.score[0] - context.view.score[1]);
    this.last.clear();
    this.sky = -1;
    this.broke.at = this.took.at = -calloutsLimit12;
    if (first.match?.mode === "online") {
      calloutsHelper13();
    }
    scoreHelper40(() => this.lookUp(context));
    for (const item29 of this.env.team) {
      calloutsHelper8(item29);
    }
  }
  lookUp(value4) {
    const {
      cfg
    } = value4;
    const items = cfg.athletes.map((item41, index17) => scoreHelper13(cfg, index17));
    for (const item29 of items) {
      scoreHelper38(item29, 62);
      for (const item30 of calloutsSettings4.block.all) {
        if (item30.t.includes("{a}")) {
          scoreHelper38(calloutsHelper14(item30.t, {
            a: item29
          }), 88);
        }
      }
    }
    for (const item31 of calloutsSettings4.block.all) {
      if (!item31.t.includes("{")) {
        scoreHelper38(item31.t, 88);
      }
    }
    for (const item32 of calloutsResult1.all) {
      scoreHelper38(item32.top, 125);
      scoreHelper38(item32.mid, 100, 700);
    }
    for (const item33 of [...calloutsSettings4.perfect.all, ...calloutsSettings4.cash.all]) {
      scoreHelper38(item33, 118);
    }
    for (const item34 of calloutsSettings4.winMain.all) {
      scoreHelper38(item34, 125);
    }
    for (const item35 of [...calloutsSettings4.steal.all, ...calloutsSettings4.intercept.all]) {
      scoreHelper38(item35, 112);
    }
    for (const item36 of [...teamSpecials.map(entry => entry.name), "LIGHTS ON", "EARLY", "LATE", ...this.crews, ...calloutsSettings4.oop.all, ...calloutsSettings4.moon.all, ...calloutsSettings4.clock.all, ...calloutsSettings4.powerBack.all, ...calloutsSettings4.gamePoint.all]) {
      scoreHelper38(item36, 62);
    }
    for (const item37 of [0, 1]) {
      const options2 = {
        c: this.crews[item37],
        o: this.crews[1 - item37]
      };
      for (const item38 of calloutsSettings4.lead.all) {
        scoreHelper38(calloutsHelper14(item38.t, options2), 62);
      }
      for (const item39 of calloutsSettings4.run.all) {
        for (let index16 = 6; index16 < 22; index16++) {
          scoreHelper38(calloutsHelper14(item39, {
            ...options2,
            n: String(index16)
          }), 62);
        }
      }
    }
    for (const item40 of new Set([...calloutsSettings4.oop.all, ...calloutsSettings4.moon.all, ...Object.values(calloutsSettings5).flatMap(value5 => value5.lines), ...this.crews].join(""))) {
      scoreHelper38(item40 === " " ? " " : item40, 62);
    }
    for (const trick of tricks) {
      scoreHelper38(trick.name, 62);
    }
  }
  rehearse(context, dark) {
    if (!dark) {
      this.letter(context);
    }
    const {
      mid,
      foot
    } = calloutsResult1.all[0];
    const collection = {
      team: dark ? 1 : 0,
      side: dark ? -1 : 1,
      main: "LIGHTS OUT",
      lines: ["LIGHTS", "OUT"],
      sub: `${mid} ~out~`,
      a: scoreHelper13(context.cfg, 0),
      b: scoreHelper13(context.cfg, 3),
      foot,
      img: this.env.app.portrait(context.cfg.athletes[0].id),
      dark,
      luck: dark ? 1 : 0,
      size: 3
    };
    const {
      w: env,
      h: env2
    } = this.env;
    let result2 = 0;
    for (const [item29, {
      pos: item30,
      fade: item31
    }] of this.pos) {
      item29.play(item29 === this.lampOn ? {
        ...collection,
        main: "LIGHTS ON",
        size: 0
      } : dark && item29 === this.ribbon ? {
        ...collection,
        size: 0
      } : collection);
      item30.set(result2 % 4 * env / 4, (result2++ >> 2) * env2 / 4);
      item31.set(dark ? "0.5" : "1");
    }
    this.chain.rehearse();
    return () => {
      for (const item32 of this.pos.keys()) {
        item32.stop();
      }
      this.chain.reset();
      this.heap?.classList.add("is-shut");
    };
  }
  letter(value4) {
    const {
      cfg
    } = value4;
    const items = cfg.athletes.map((item35, index16) => scoreHelper13(cfg, index16));
    const items2 = [];
    const apply3 = (x, y, z = {}) => {
      for (const main of y) {
        items2.push([x, {
          team: 0,
          side: 1,
          main,
          a: items[0],
          b: items[3],
          sub: calloutsResult1.all[0].mid,
          ...z
        }]);
      }
    };
    apply3(this.slip, calloutsSettings4.ankles.all);
    apply3(this.arc, [...calloutsSettings4.oop.all, ...calloutsSettings4.moon.all]);
    apply3(this.dot, [...calloutsSettings4.perfect.all, ...calloutsSettings4.cash.all], {
      side: 0
    });
    apply3(this.dot, ["EARLY", "LATE"]);
    apply3(this.sign, calloutsSettings4.block.all.flatMap(value6 => value6.t.includes("{a}") ? items.map(item35 => calloutsHelper14(value6.t, {
      a: item35
    })) : value6.t));
    for (const item29 of calloutsResult1.all) {
      apply3(this.paste, [item29.top], {
        sub: item29.mid
      });
    }
    for (const item30 of items) {
      apply3(this.paste, [calloutsResult1.all[0].top], {
        a: item30,
        b: item30
      });
      apply3(this.label, [""], {
        a: item30,
        b: item30
      });
    }
    for (const item31 of calloutsSettings4.winMain.all) {
      apply3(this.winner, this.crews, {
        a: item31
      });
    }
    for (const stack of this.stacks) {
      for (const dunk of dunks) {
        apply3(stack, [""], {
          lines: calloutsSettings5[dunk.id]?.lines ?? [dunk.name.toUpperCase()],
          size: dunk.tier
        });
      }
      for (const item32 of calloutsSettings4.seven.all) {
        apply3(stack, [""], {
          lines: item32.split(" "),
          size: 4
        });
      }
    }
    scoreHelper40(() => {
      for (const [item35, item36] of items2) {
        item35.write(item36);
      }
    });
    this.heap?.remove();
    const value5 = this.heap = iconsHelper5("hud hud-heap", this.env.root.parentElement);
    const apply4 = value6 => {
      value5.append(value6.cloneNode(true));
    };
    for (const [item33, item34] of items2) {
      item33.write(item34);
      apply4(item33.root);
    }
    this.chain.letter(value4, apply4);
    value5.offsetWidth;
  }
  clear() {
    for (const item29 of calloutsTable3) {
      this.lanes[item29].clear();
    }
    this.inbox.length = this.heard.length = this.held.length = 0;
    this.chain.reset();
    this.hush = 0;
  }
  interrupt() {
    const {
      board
    } = this.lanes;
    const {
      now
    } = board;
    const job = now && now.t < .9 ? now.job : board.next ?? board.queue[0]?.job;
    this.clear();
    if (job && job.wait > 1) {
      board.queue.push({
        job,
        age: 0
      });
    }
  }
  dispose() {
    this.clear();
    this.heap?.remove();
    scoreHelper39();
  }
  get idle() {
    return !this.chain.active && !this.inbox.length && !this.heard.length && !this.held.length && calloutsTable3.every(item29 => !this.lanes[item29].now && !this.lanes[item29].next && !this.lanes[item29].queue.length);
  }
  get loud() {
    return this.hush > 0;
  }
  get calling() {
    const {
      banner,
      near,
      board
    } = this.lanes;
    const value4 = board.next ?? (board.now && board.now.t < .7 ? board.now.job : null);
    return !!value4 && value4.prio >= 80 || this.inbox.length > 0 || this.heard.length > 0 || this.held.length > 0 || !!banner.next || !!near.next || !!banner.now && banner.now.t < banner.now.dur - .3 || !!near.now && near.now.t < near.now.dur - .45;
  }
  get news() {
    const {
      now,
      next
    } = this.lanes.board;
    return !!next || !!now && now.t < now.dur - .25;
  }
  hits(value4) {
    if (this.chain.active && scoreHelper46(value4, this.chain.box) > 0) {
      return true;
    }
    for (const item29 of calloutsTable3) {
      const now = this.lanes[item29].now;
      if (now && !now.faded && scoreHelper46(value4, now.box) > 0) {
        return true;
      }
    }
    return false;
  }
  boxes() {
    return calloutsTable3.flatMap(value4 => {
      const now = this.lanes[value4].now;
      if (now && !now.faded) {
        return [{
          kind: now.job.kind,
          box: {
            ...now.box
          }
        }];
      }
      return [];
    });
  }
  onEvent(point, context) {
    const state = context.view;
    const dark = state.lightsTeam >= 0;
    const apply3 = (x, y = point.a, z = point.b, w = 0) => ({
      a: y >= 0 ? scoreHelper13(context.cfg, y) : "",
      b: z >= 0 ? scoreHelper13(context.cfg, z) : "",
      c: this.crews[x],
      o: this.crews[1 - x],
      n: String(w)
    });
    const away = this.screenX(context, point.x, point.y, point.z);
    this.dice.rng = (context.cfg.seed ^ calloutsHelper2(point)) >>> 0;
    const {
      roll
    } = this;
    switch (point.type) {
      case "trick":
        {
          this.chain.onTrick(point, context);
          if (this.chain.count !== calloutsLimit11) {
            break;
          }
          const team = teamOf(point.a);
          const main = calloutsSettings4.seven.next(roll());
          this.stack = this.looks.next(roll());
          this.say("banner", {
            kind: "seven",
            prio: 72,
            wait: .5,
            card: this.stack,
            away,
            star: point.a,
            data: {
              team,
              side: 1,
              main,
              lines: main.split(" "),
              sub: calloutsHelper14(calloutsSettings4.sevenSub.next(roll()), apply3(team)),
              size: 4,
              dark
            }
          });
          break;
        }
      case "lob":
        this.chain.drop();
        break;
      case "shoot":
        this.sky = jumpShots[point.k]?.id === "sky" ? point.a : -1;
        break;
      case "miss":
        this.sky = -1;
        break;
      case "ankles":
        {
          this.broke.by = point.a;
          this.broke.who = point.b;
          this.broke.at = this.clock;
          this.chain.drop(true);
          const team2 = point.a >= 0 ? teamOf(point.a) : 1 - teamOf(point.b);
          const value4 = calloutsHelper6([context.cfg.athletes[point.b]]);
          const apply4 = (iterator2, second) => {
            let result2 = iterator2.next(roll());
            for (let index16 = 0; value4 && second.test(result2) && index16 < 9; index16++) {
              result2 = iterator2.next(roll());
            }
            return result2;
          };
          this.later("near", {
            kind: "ankles",
            prio: 74,
            wait: .5,
            card: this.slip,
            who: point.b,
            other: point.a,
            low: true,
            data: {
              team: team2,
              side: away < .5 ? -1 : 1,
              main: apply4(calloutsSettings4.ankles, /ANKLES|KNEES|TWISTED/),
              sub: calloutsHelper14(apply4(calloutsSettings4.anklesSub, /handrail|stairs|shoes/), apply3(team2)),
              dark
            }
          }, 1.2, value15 => {
            const athlete = value15.view.athletes[point.b];
            return athlete.act !== athleteActions.Ankles || athlete.actT >= brokenAnkles.downAt;
          });
          break;
        }
      case "release":
        {
          this.from[point.a] = {
            x: state.athletes[point.a].x,
            z: state.athletes[point.a].z,
            at: this.clock,
            pure: point.k === 0
          };
          if (point.k === 1 || !scoreHelper14(context, point.a)) {
            break;
          }
          this.say("aim", {
            kind: "aim",
            prio: 30,
            wait: 0,
            card: this.dot,
            who: point.a,
            data: {
              team: teamOf(point.a),
              side: point.k === 0 ? 0 : point.k === 2 ? -1 : 1,
              main: point.k === 0 ? calloutsSettings4.perfect.next(roll()) : point.k === 2 ? "EARLY" : "LATE",
              dark
            }
          });
          break;
        }
      case "dunkStart":
        {
          if (point.v >= .6) {
            this.chain.drop();
          }
          const record = dunks[point.k];
          const value5 = record && calloutsSettings5[record.id];
          this.stack = this.looks.next(roll());
          if (value5) {
            this.stack.ready(value5.lines);
          }
          break;
        }
      case "poster":
        {
          this.posterBy = point.a;
          this.posterAt = this.clock;
          const value6 = calloutsResult1.next(roll());
          const team3 = teamOf(point.a);
          const [value7, value8] = value6.star === "a" ? [point.a, point.b] : [point.b, point.a];
          this.shout(calloutsSettings7.poster, {
            kind: "poster",
            prio: 86,
            wait: .6,
            card: this.paste,
            away,
            star: point.a,
            other: point.b,
            data: {
              team: team3,
              side: 1,
              main: value6.top,
              a: scoreHelper13(context.cfg, value7),
              sub: value6.mid,
              b: scoreHelper13(context.cfg, value8),
              foot: value6.foot,
              img: this.env.app.portrait(context.cfg.athletes[value7].id),
              dark
            }
          });
          break;
        }
      case "dunk":
        {
          const record2 = dunks[point.k];
          this.from[point.a].at = -9;
          if (!record2 || this.posterBy === point.a && this.clock - this.posterAt < .4) {
            break;
          }
          const value9 = calloutsSettings5[record2.id] ?? {
            lines: [record2.name.toUpperCase()],
            say: calloutsSettings5.slam.say
          };
          const team4 = teamOf(point.a);
          const value10 = this.broke.by === point.a && this.clock - this.broke.at < calloutsLimit12;
          const value11 = this.took.team === team4 && this.clock - this.took.at < calloutsLimit12;
          const iterator = value10 ? calloutsSettings4.brokeSub : value11 ? calloutsSettings4.stoleSub : point.b >= 0 && roll() < .6 ? calloutsResult2 : value9.say;
          this.shout(calloutsSettings7.dunk[record2.tier], {
            kind: record2.tier === 1 ? "slam" : "dunk",
            prio: 34 + record2.tier * 9,
            wait: record2.tier > 2 ? .5 : 0,
            card: this.stack,
            away,
            star: point.a,
            other: point.b,
            data: {
              team: team4,
              side: 1,
              main: record2.name.toUpperCase(),
              lines: value9.lines,
              sub: calloutsHelper14(iterator.next(roll()), apply3(team4, point.a, value10 ? this.broke.who : point.b)),
              size: record2.tier,
              dark
            }
          });
          break;
        }
      case "oop":
        {
          const team5 = teamOf(point.a);
          this.from[point.a].at = -9;
          this.shout(calloutsSettings7.oop, {
            kind: "oop",
            prio: 77,
            wait: .5,
            card: this.arc,
            away,
            star: point.a,
            data: {
              team: team5,
              side: attackSign(team5),
              main: calloutsSettings4.oop.next(roll()),
              sub: calloutsHelper14(calloutsSettings4.oopSub.next(roll()), apply3(team5)),
              dark
            }
          });
          break;
        }
      case "block":
        {
          this.sky = -1;
          const team6 = teamOf(point.a);
          const value12 = calloutsSettings4.block.next(roll());
          this.took.team = team6;
          this.took.at = this.clock;
          this.shout(point.k === 1 ? calloutsSettings7.block : 0, {
            kind: "block",
            prio: 75,
            wait: .5,
            card: this.sign,
            away,
            star: point.a,
            other: point.b,
            data: {
              team: team6,
              side: 1,
              main: calloutsHelper14(value12.t, apply3(team6)),
              sub: calloutsHelper14(value12.s, apply3(team6)),
              luck: roll(),
              dark
            }
          });
          break;
        }
      case "steal":
      case "intercept":
        {
          if (point.b < 0) {
            break;
          }
          const team7 = teamOf(point.a);
          const matches = point.type === "intercept";
          this.took.team = team7;
          this.took.at = this.clock;
          this.say("banner", {
            kind: "steal",
            prio: 60,
            wait: .35,
            card: this.label,
            away,
            data: {
              team: team7,
              side: 1,
              main: (matches ? calloutsSettings4.intercept : calloutsSettings4.steal).next(roll()),
              a: scoreHelper13(context.cfg, point.a),
              b: scoreHelper13(context.cfg, point.b),
              dark
            }
          });
          break;
        }
      case "turnover":
        this.chain.settle(false);
        break;
      case "chargeBank":
        if (point.k === this.chain.team) {
          this.chain.settle(true);
        }
        break;
      case "shotClock":
        this.say("board", {
          kind: "clock",
          prio: 58,
          wait: .5,
          card: this.ribbon,
          data: {
            team: -1,
            side: 1,
            main: calloutsSettings4.clock.next(roll()),
            sub: calloutsSettings4.clockSub.next(roll()),
            dark
          }
        });
        break;
      case "score":
        this.onScore(point, context, apply3, dark);
        break;
      case "gamePoint":
        {
          const team8 = point.k === 1 ? 1 : 0;
          const value13 = Math.min(state.score[0], state.score[1]) >= context.cfg.rules.target - 1 && context.cfg.rules.winByTwo;
          this.say("board", {
            kind: "gamepoint",
            prio: 80,
            wait: 3.5,
            card: this.ribbon,
            data: {
              team: team8,
              side: 1,
              main: calloutsSettings4.gamePoint.next(),
              sub: value13 ? "win by two, no favors" : calloutsHelper14((point.v === 2 ? calloutsSettings4.gamePointDeep : calloutsSettings4.gamePointSub).next(roll()), apply3(team8)),
              size: 2,
              dark
            }
          });
          break;
        }
      case "lightsOut":
        {
          const team9 = point.k === 1 ? 1 : 0;
          this.quiet(1.5);
          this.say("banner", {
            kind: "lightsout",
            prio: 95,
            wait: .4,
            card: this.lamp,
            centre: true,
            data: {
              team: team9,
              side: 1,
              main: "LIGHTS OUT",
              sub: calloutsHelper14(calloutsSettings4.lightsOutSub.next(roll()), apply3(team9)),
              size: 1,
              dark: true
            }
          });
          break;
        }
      case "special":
        {
          const team10 = point.k === 1 ? 1 : 0;
          const entry = teamSpecials[point.v];
          if (!entry) {
            break;
          }
          this.quiet(1.2);
          this.say("banner", {
            kind: "special",
            prio: 95,
            wait: .4,
            card: this.power,
            centre: true,
            data: {
              team: team10,
              side: 1,
              main: entry.name,
              sub: calloutsHelper14(calloutsSettings4.special[entry.id].next(roll()), apply3(team10)),
              size: point.v,
              dark
            }
          });
          break;
        }
      case "specialEnd":
        {
          if (context.view.phase === matchPhases.GameOver) {
            break;
          }
          const team11 = point.k === 1 ? 1 : 0;
          const value14 = teamSpecials[point.v]?.name ?? "";
          if (point.a < 0) {
            this.say("board", {
              kind: "power",
              prio: 20,
              wait: .6,
              card: this.ribbon,
              data: {
                team: team11,
                side: 1,
                main: `${value14} IS OVER`
              }
            });
          } else {
            this.say("board", {
              kind: "power",
              prio: 60,
              wait: .8,
              card: this.ribbon,
              data: {
                team: 1 - team11,
                side: 1,
                main: calloutsSettings4.plug.next(roll()),
                sub: calloutsHelper14(calloutsSettings4.plugSub.next(roll()), apply3(1 - team11))
              }
            });
          }
          break;
        }
      case "lightsOn":
        {
          const team12 = point.k === 1 ? 1 : 0;
          if (context.view.phase === matchPhases.GameOver) {
            break;
          }
          if (point.v < .5) {
            this.say("board", {
              kind: "power",
              prio: 20,
              wait: .6,
              card: this.ribbon,
              data: {
                team: team12,
                side: 1,
                main: calloutsSettings4.powerBack.next(roll())
              }
            });
            break;
          }
          const team13 = 1 - team12;
          this.say("banner", {
            kind: "lightson",
            prio: 94,
            wait: .4,
            card: this.lampOn,
            centre: true,
            hush: 1.2,
            data: {
              team: team13,
              side: 1,
              main: "LIGHTS ON",
              sub: calloutsHelper14(calloutsSettings4.lightsOnSub.next(roll()), apply3(team13)),
              size: 0
            }
          });
          break;
        }
      case "win":
        {
          const team14 = point.k === 1 ? 1 : 0;
          this.lanes.board.clear();
          this.inbox = this.inbox.filter(record3 => record3.id !== "board");
          if ((context.replayIn ?? -1) >= 0) {
            break;
          }
          const centre = state.phaseT > .6;
          const options2 = {
            kind: "win",
            prio: 100,
            wait: 2,
            card: this.winner,
            centre,
            away,
            star: state.scorer,
            hush: 3,
            data: {
              team: team14,
              side: 1,
              main: this.crews[team14],
              a: calloutsSettings4.winMain.next(roll()),
              sub: calloutsHelper14(calloutsSettings4.winSub.next(roll()), apply3(team14)),
              dark
            }
          };
          if (centre) {
            this.say("banner", options2);
          } else {
            this.later("banner", options2, 1.2);
          }
          break;
        }
    }
  }
  onScore(point, context, callback, dark) {
    if (context.cfg.rules.practice) {
      return;
    }
    const view = context.view;
    const team = point.k === 1 ? 1 : 0;
    const [items, items2] = [view.score[team], view.score[1 - team]];
    if (point.a >= 0 && point.a === this.sky) {
      this.say("banner", {
        kind: "moon",
        prio: 78,
        wait: .5,
        card: this.arc,
        away: this.screenX(context, point.x, point.y, point.z),
        star: point.a,
        data: {
          team,
          side: attackSign(team),
          main: calloutsSettings4.moon.next(),
          sub: calloutsHelper14(calloutsSettings4.moonSub.next(this.roll()), callback(team)),
          dark
        }
      });
    }
    this.sky = -1;
    const point2 = this.from[point.a];
    const value4 = point2 && this.clock - point2.at < 4 ? lengthXZ(attackSign(team) * courtDimensions.hoopX - point2.x, point2.z) : 0;
    if (value4 > 8.3) {
      this.say("near", {
        kind: "tape",
        prio: 45,
        wait: .4,
        card: this.tape,
        who: point.a,
        data: {
          team,
          side: -attackSign(team),
          main: `${value4.toFixed(1)} M`,
          sub: calloutsHelper14(calloutsSettings4.deepSub.next(this.roll()), callback(team)),
          dark
        }
      });
    } else {
      if (value4 > 0 && point2.pure && scoreHelper14(context, point.a)) {
        this.say("aim", {
          kind: "cash",
          prio: 32,
          wait: .3,
          card: this.dot,
          who: point.a,
          data: {
            team,
            side: 0,
            main: calloutsSettings4.cash.next(this.roll()),
            dark
          }
        });
      }
    }
    const leader = Math.sign(view.score[0] - view.score[1]);
    if (leader !== 0 && this.leader !== 0 && leader !== this.leader && items + items2 >= 6 && items < context.cfg.rules.target) {
      const value5 = calloutsSettings4.lead.next(this.roll());
      const value6 = callback(team, -1, -1, items - items2);
      this.say("board", {
        kind: "lead",
        prio: 50,
        wait: 2.6,
        card: this.ribbon,
        data: {
          team,
          side: 1,
          main: calloutsHelper14(value5.t, value6),
          sub: calloutsHelper14(value5.s, value6),
          dark
        }
      });
    }
    if (leader !== 0) {
      this.leader = leader;
    }
    const value7 = view.run[team];
    if (value7 >= 6 && value7 - point.v < Math.floor(value7 / 3) * 3) {
      this.say("board", {
        kind: "run",
        prio: 52,
        wait: 2.6,
        card: this.ribbon,
        data: {
          team,
          side: 1,
          main: calloutsHelper14(calloutsSettings4.run.next(), callback(team, -1, -1, value7)),
          sub: calloutsHelper14(calloutsSettings4.runSub.next(this.roll()), callback(team)),
          dark
        }
      });
    }
  }
  quiet(value4) {
    this.hush = Math.max(this.hush, value4);
    this.lanes.near.clear();
    this.lanes.aim.clear();
    const {
      board
    } = this.lanes;
    board.queue.length = 0;
    if (board.next && board.next.prio < 80) {
      board.next = null;
    }
  }
  say(id, job) {
    this.inbox.push({
      id,
      job
    });
  }
  shout(first, second) {
    if (first > 0 && !this.env.calm) {
      this.later("banner", second, first);
    } else {
      this.say("banner", second);
    }
  }
  later(id, job, left, when) {
    this.held.push({
      id,
      job,
      left,
      when
    });
  }
  admit(first, job) {
    const value4 = this.last.get(job.kind) ?? -99;
    if (this.clock - value4 < (calloutsSettings6[job.kind] ?? 0) || this.hush > 0 && job.prio < 80) {
      return;
    }
    if (job.hush) {
      this.quiet(job.hush);
    }
    const iterator = this.lanes[first];
    const now = iterator.now;
    if (now && job.prio > now.job.prio + 6 && now.t < now.dur - .12) {
      now.dur = now.t + now.job.card.cut();
      iterator.queue.length = 0;
    } else if (!now && (iterator.next ? job.prio > iterator.next.prio + 6 : !iterator.queue.length && iterator.rest <= 0)) {
      this.write(first, job);
      return;
    }
    iterator.queue.push({
      job,
      age: 0
    });
    iterator.queue.sort((left, right) => right.job.prio - left.job.prio);
    iterator.queue.length = Math.min(iterator.queue.length, 2);
  }
  write(x, next, stood = 0) {
    this.lanes[x].next = next;
    if (x === "board") {
      this.stood = stood;
      this.free = 0;
    }
    this.last.set(next.kind, this.clock);
    next.card.write(next.data);
  }
  start(first, job) {
    const iterator = this.lanes[first];
    const {
      card,
      data
    } = job;
    const {
      u: env
    } = this.env;
    const box = {
      x: 0,
      y: 0,
      w: card.w * env,
      h: card.h * env
    };
    const items = {
      job,
      t: 0,
      dur: 0,
      box,
      dx: 0,
      dy: 0,
      y: 0,
      push: 0,
      faded: false
    };
    let {
      side
    } = data;
    if (first === "banner") {
      const value4 = this.placeBanner(box, job);
      if (card !== this.arc) {
        side = value4;
      }
    } else {
      if (first !== "board") {
        this.placeNear(items);
      } else {
        this.placeBoard(box);
      }
    }
    items.y = box.y;
    items.dur = card.play(data, side);
    iterator.now = items;
    iterator.next = null;
    this.pos.get(card).fade.set("1");
    this.pos.get(card).pos.set(box.x, box.y);
  }
  placeBanner(point, second) {
    const {
      w: env,
      h: env2,
      u: env3,
      left,
      right
    } = this.env;
    const value4 = 40 * env3;
    const value5 = env2 - point.h - 92 * env3;
    const value6 = second.centre && second.kind === "win" ? [value5 + 30 * env3] : second.centre ? [value5, env2 * .5 - point.h * .3, env2 * .2] : [value5 - 30 * env3, env2 * .56 - point.h / 2, env2 * .4 - point.h / 2, 150 * env3];
    const value7 = second.centre ? [[(env - point.w) / 2, 0]] : [[left + value4 * .4, -1], [right - point.w - value4 * .4, 1], [env * .5 - point.w / 2, 0], [env * .5 - point.w - value4 * 4, -1], [env * .5 + value4 * 4, 1]];
    const value8 = second.away ?? .5;
    let ratio = 1 / 0;
    let result2 = value7[0][0];
    let result3 = value6[0];
    let result4 = 1;
    for (const [item29, [item30, item31]] of value7.entries()) {
      for (const [item32, item33] of value6.entries()) {
        const point2 = {
          x: item30,
          y: item33,
          w: point.w,
          h: point.h
        };
        if (item33 < 110 * env3 || item33 + point.h > env2 - 20 * env3 || item30 < 0 || item30 + point.w > env) {
          continue;
        }
        const value9 = Math.abs((item30 + point.w / 2) / env - value8);
        const value10 = this.field.cost(point2) + 26 * this.over(point2, second.star) + 8 * this.over(point2, second.other) + this.taken(point2, "banner", second.kind !== "seven") + (this.rimAt(point2, item30, 0, 0) ? 24 : 0) + item32 * .55 + (item29 > 1 ? .6 : 0) + (value9 < .3 && !second.centre ? 2.2 : 0);
        if (value10 < ratio) {
          ratio = value10;
          result2 = item30;
          result3 = item33;
          result4 = item31 || (value8 < .5 ? 1 : -1);
        }
      }
    }
    point.x = result2;
    point.y = result3;
    return result4;
  }
  placeNear(value4) {
    const {
      u: env
    } = this.env;
    const {
      field
    } = this;
    const {
      job,
      box
    } = value4;
    const value5 = job.who ?? 0;
    const value6 = field.ppm[value5];
    const point = job.low ? field.feet[value5] : field.head[value5];
    const point2 = this.body(value5);
    const value7 = job.other !== undefined && job.other >= 0 && field.head[job.other].x > point.x ? -1 : 1;
    const apply3 = value10 => [value10 > 0 ? point2.x + point2.w - point.x + 14 * env : point2.x - point.x - box.w - 14 * env, point2.y + point2.h - point.y - box.h];
    const value8 = job.low ? [apply3(value7), apply3(-value7), [-box.w / 2, point2.y + point2.h - point.y + 10 * env], [-box.w / 2, point2.y - point.y - box.h - 30 * env]] : [[value6 * .42, -box.h * .2], [-value6 * .42 - box.w, -box.h * .2], [-box.w / 2, -box.h - value6 * .5], [value6 * .5, value6 * .7], [-value6 * .5 - box.w, value6 * .7]];
    let ratio = 1 / 0;
    for (const [item29, [item30, item31]] of value8.entries()) {
      const point3 = this.clamp({
        x: point.x + item30,
        y: point.y + item31,
        w: box.w,
        h: box.h
      });
      const value9 = field.cost(point3) + this.taken(point3, "near") + (job.low ? 20 * this.over(point3, value5) + 6 * this.over(point3, job.other) : 0) + item29 * .5 + Math.hypot(point3.x - point.x - item30, point3.y - point.y - item31) / (60 * env);
      if (value9 < ratio) {
        ratio = value9;
        value4.dx = point3.x - point.x;
        value4.dy = point3.y - point.y;
        box.x = point3.x;
        box.y = point3.y;
      }
    }
  }
  taken(x, y, z = true) {
    let result2 = z && this.chain.active && scoreHelper46(x, this.chain.box) > 0 ? 6 : 0;
    for (const item29 of calloutsTable3) {
      const now = this.lanes[item29].now;
      if (item29 !== y && now && !now.faded && scoreHelper46(x, now.box) > 0) {
        result2 += 9;
      }
    }
    return result2;
  }
  body(value4) {
    const {
      field,
      frame
    } = this;
    const point = field.head[value4];
    const point2 = field.feet[value4];
    const minValue = Math.min(field.ppm[value4], this.env.h * .4);
    frame.x = Math.min(point.x, point2.x) - minValue * .36;
    frame.y = Math.min(point.y - minValue * .3, point2.y - minValue * .55);
    frame.w = Math.abs(point.x - point2.x) + minValue * .72;
    frame.h = Math.max(point.y, point2.y) + minValue * .12 - frame.y;
    return frame;
  }
  over(first, second = -1) {
    if (second < 0 || !this.field.front[second]) {
      return 0;
    }
    const value4 = this.body(second);
    return scoreHelper46(first, value4) / Math.max(1, value4.w * value4.h);
  }
  placeBoard(point) {
    point.x = (this.env.w - point.w) / 2;
    point.y = (104 + this.boardDrop) * this.env.u;
    point.x = this.pass(point, 1 / 0, 110 * this.env.u);
  }
  pass(point, y, z = 0) {
    const {
      u: env,
      left,
      right
    } = this.env;
    let result2 = point.x;
    let result3 = y;
    if (!this.rimAt(point, point.x, 38 * env, z)) {
      return result2;
    }
    for (let index16 = 48 * env; result3 === y && index16 > 0; index16 -= 34 * env) {
      for (const rim of this.field.rims) {
        for (let index17 = 0; index17 < 2; index17++) {
          const value4 = index17 ? rim.x + rim.w + index16 : rim.x - index16 - point.w;
          const value5 = Math.abs(value4 - point.x);
          if (rim.w > 0 && value5 < result3 && value4 > left + 16 * env && value4 + point.w < right - 16 * env && !this.rimAt(point, value4, index16 * .8, z)) {
            result3 = value5;
            result2 = value4;
          }
        }
      }
    }
    return result2;
  }
  rimAt(point, y, z, w) {
    for (const rim of this.field.rims) {
      if (rim.w > 0 && point.y < rim.y + rim.h + w && point.y + point.h > rim.y - w && y < rim.x + rim.w + z && y + point.w > rim.x - z) {
        return true;
      }
    }
    return false;
  }
  queues(first, stood) {
    const {
      strip,
      spoken
    } = this;
    const {
      banner
    } = this.lanes;
    const {
      u: env
    } = this.env;
    strip.w = first.card.w * env;
    strip.h = first.card.h * env;
    this.placeBoard(strip);
    this.stood += stood;
    this.free = spoken || banner.now || banner.next || this.field.covers(strip) ? -.12 : this.free + stood;
    return this.free < 0 && this.stood < first.wait;
  }
  clamp(point) {
    const {
      u: env,
      h: env2,
      left,
      right
    } = this.env;
    point.x = Math.min(Math.max(point.x, left), right - point.w);
    point.y = Math.min(Math.max(point.y, 108 * env), env2 - point.h - 24 * env);
    return point;
  }
  screenX(x, y, z, w) {
    x.project(this.w.set(y, z, w), this.p);
    return this.p.x / this.env.w;
  }
  update(first, second) {
    this.clock += first;
    this.hush = Math.max(0, this.hush - first);
    for (const item29 of calloutsTable3) {
      const {
        next
      } = this.lanes[item29];
      if (next && !(item29 === "board" && this.queues(next, first))) {
        this.start(item29, next);
      }
    }
    const {
      heard: inbox,
      held
    } = this;
    for (let index16 = held.length; index16-- > 0;) {
      const value4 = held[index16];
      if (!((value4.left -= first) > 0 && !value4.when?.(second))) {
        held.splice(index16, 1);
        this.inbox.push(value4);
      }
    }
    if (inbox.length) {
      const index17 = inbox.findIndex(item32 => item32.job.kind === "lightson");
      if (index17 >= 0 && [...inbox, ...held, ...this.inbox].some(item32 => calloutsObject2.has(item32.job.kind))) {
        const {
          id,
          job
        } = inbox.splice(index17, 1)[0];
        this.later(id, job, calloutsLimit10);
      }
      inbox.sort((left, right) => right.job.prio - left.job.prio);
      for (const {
        id: id2,
        job: job2
      } of inbox) {
        this.admit(id2, job2);
      }
      inbox.length = 0;
    }
    this.heard = this.inbox;
    this.inbox = inbox;
    for (const item30 of calloutsTable3) {
      const iterator = this.lanes[item30];
      iterator.rest = Math.max(0, iterator.rest - first);
      for (const item31 of iterator.queue) {
        item31.age += first;
      }
      const now = iterator.now;
      if (now) {
        now.t += first;
        if (now.t >= now.dur) {
          now.job.card.stop();
          iterator.now = null;
          iterator.rest = calloutsLimit9;
        } else {
          this.track(item30, now, first);
        }
      }
      if (!iterator.now && !iterator.next && iterator.rest <= 0) {
        let result2 = iterator.queue.shift();
        for (; result2 && result2.age > result2.job.wait + .2;) {
          result2 = iterator.queue.shift();
        }
        if (result2) {
          this.write(item30, result2.job, result2.age);
        }
      }
    }
    const now2 = this.lanes.near.now;
    const {
      now: now3,
      next: next2
    } = this.lanes.banner;
    this.chain.update(first, second, this.hush > 0 || (now3 ?? next2 ? (now3?.job ?? next2).kind === "seven" : false), now2 && !now2.faded ? now2.box : null, this.spoken);
  }
  track(x, items, z) {
    const {
      box,
      job
    } = items;
    const value4 = this.pos.get(job.card);
    if ((x === "near" || x === "aim") && !job.low) {
      const point = this.field.head[job.who ?? 0];
      box.x = point.x + items.dx;
      box.y = point.y + items.dy;
      this.clamp(box);
    } else {
      if (job.low) {
        const point2 = this.field.feet[job.who ?? 0];
        const value5 = 1 - Math.exp(-12 * z);
        const {
          u: env,
          h: env2
        } = this.env;
        const point3 = this.lanes.banner.now?.box;
        const value6 = 12 * env;
        box.x += (point2.x + items.dx - box.x) * value5;
        items.y += (point2.y + items.dy - items.y) * value5;
        let result2 = 0;
        if (point3 && box.x < point3.x + point3.w && box.x + box.w > point3.x && items.y < point3.y + point3.h + value6 && items.y + box.h > point3.y - value6) {
          const value7 = point3.y + point3.h + value6;
          result2 = (box.y + box.h / 2 > point3.y + point3.h / 2 && value7 + box.h * .8 < env2 - 24 * env ? value7 : point3.y - value6 - box.h) - items.y;
        }
        items.push += (result2 - items.push) * value5;
        box.y = items.y + items.push;
        this.clamp(box);
      }
      if (x === "board") {
        box.y = (104 + this.boardDrop) * this.env.u;
      }
      if (!this.env.calm && items.t < items.dur - .25) {
        box.x += (this.pass(box, 260 * this.env.u) - box.x) * (1 - Math.exp(-26 * z));
      }
    }
    value4.pos.set(box.x, box.y);
    items.faded = job.kind !== "win" && this.field.covers(box);
    value4.fade.set(items.faded ? "0.14" : "1");
  }
}

export { CalloutsController18, CalloutsController20, CalloutsController3, calloutsHelper1, calloutsHelper2, calloutsHelper4, calloutsHelper5, calloutsHelper6, calloutsHelper7, calloutsSettings4, calloutsValue1 }
