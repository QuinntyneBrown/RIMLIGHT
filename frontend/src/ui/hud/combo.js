// Callout templates, labels and scheduling. See issues 093.

import { htmlElement } from '../shared/elements.js'
import { ScreenTransform, Visibility } from './dom.js'
import { perks } from '../../catalog/roster.js'
import { tricks } from '../../catalog/moves.js'
import { teamOf } from '../../catalog/rules.js'
import { measuredWidth } from './typography.js'
import { overlapArea } from './layout.js'
import { damp } from '../../match/math.js'

const trickRows = 3;
const chainLifetime = 1.25;
const maximumMultiplier = 2.5;
const mediumChain = 5;
const longChain = 7;
const chainScale = value => value < mediumChain ? 1 + .07 * (value - 1) : value < longChain ? 1.7 + .1 * (value - 1) : 2.6;
const maximumChainScale = 1.45;
class ComboCard {
  constructor(x, env, field) {
    this.env = env;
    this.field = field;
    this.root = htmlElement("ch", x);
    this.pos = new ScreenTransform(this.root);
    this.vis = new Visibility(this.root);
    this.vis.set(0);
    this.mult = htmlElement("ch-mult rl-tag co-ink", this.root);
    const value4 = htmlElement("ch-list", this.root);
    for (let index16 = 0; index16 < trickRows; index16++) {
      const node = htmlElement("ch-row", value4);
      this.rows.push({
        node,
        text: htmlElement("ch-name co-ink", node)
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
    return this.links >= mediumChain && this.factor >= 1;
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
  step(scene, id) {
    return .25 + scene.cfg.mods.chain + (scene.cfg.athletes[id]?.perk === "extra_ball" ? perks.extra_ball.v : 0);
  }
  letter(context, callback) {
    this.who = 0;
    for (const item28 of new Set(context.cfg.athletes.map((item29, index16) => this.step(context, index16)))) {
      for (this.links = 2; this.links <= longChain; this.links++) {
        this.factor = Math.min(maximumMultiplier, 1 + item28 * (this.links - 1));
        this.write(true);
        callback(this.root);
      }
    }
    for (const trick of tricks) {
      for (const links of [2, longChain]) {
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
    this.names = tricks.slice(0, trickRows).map(entry => entry.name);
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
  onTrick(event, scene) {
    const entry = tricks[event.k];
    if (!entry) {
      return;
    }
    const value4 = event.a === this.who && event.k === this.last;
    if (!value4 && (event.a !== this.who || event.v <= 1)) {
      this.names = [];
      this.links = 0;
      this.last = -1;
      this.factor = 1;
      this.fresh = this.fresh || event.a !== this.who;
    }
    this.who = event.a;
    this.links = Math.max(1, Math.round(event.v));
    this.factor = value4 ? .5 : Math.min(maximumMultiplier, 1 + this.step(scene, event.a) * (this.links - 1));
    this.last = event.k;
    this.names.unshift(entry.name);
    this.names.length = Math.min(this.names.length, trickRows);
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
    this.age = chainLifetime;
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
    this.root.style.setProperty("--k", chainScale(this.factor < 1 ? 1 : this.links).toFixed(3));
    this.root.style.setProperty("--n", String(this.loud ? maximumChainScale : 1));
    this.rows.forEach((item28, index16) => {
      const value7 = this.names[index16] ?? "";
      if (item28.text.dataset.t !== value7) {
        item28.text.dataset.t = value7;
        item28.text.textContent = value7;
      }
      item28.node.style.visibility = value7 ? "visible" : "hidden";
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
      this.rows.slice(1).forEach(item28 => item28.node.animate([{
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
        this.root.firstElementChild.parentElement.querySelectorAll(".ch-list,.ch-mult").forEach(item28 => item28.animate(value4 ? [{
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
        }).forEach(item28 => item28.cancel());
        this.vis.set(0);
        this.age = 9;
        this.fresh = true;
      }
      return;
    }
    const value9 = this.age < chainLifetime && !value6 && this.who >= 0;
    if (!value9 && !this.active) {
      this.fresh = true;
      return;
    }
    if (this.due > 0 && --this.due === 0) {
      this.write(this.big);
    } else if (this.due > 0 && (!this.active || this.fresh)) {
      return;
    }
    const value10 = value9 && this.place(value4, value5, value7, value8) ? Math.min(1, (chainLifetime - this.age) / .2) : 0;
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
    const value7 = 62 * chainScale(this.links) * value5;
    const value8 = (loud ? maximumChainScale : 1) * value5;
    const maxValue = Math.max(Math.max(...this.names.map(item28 => measuredWidth(item28, 62))) * 38 * (loud ? 1.1 : 1.42) * value8, loud ? value7 * 2.6 : 0);
    const value9 = y.view.athletes[who].slot >= 0 ? 136 * value5 : 92 * value5;
    const apply3 = (first, second) => second ? [point.x + first * value4 * .24, point.y - value4 * .46 - value9 - (value8 - value5) * 90] : loud ? [point.x + first * (value4 * 1.15 + 26 * value5), point.y + value4 * .5] : [point.x + first * (value4 * .52 + 12 * value5), point.y + value4 * .24];
    const value10 = Math.abs(value6) < .6 ? this.side : value6 >= 0 ? -1 : 1;
    const apply4 = (x2, y2, z2) => ({
      x: x2 < 0 ? y2 - maxValue : y2,
      y: z2 - value7,
      w: maxValue,
      h: value7 + 90 * value8
    });
    const apply5 = value15 => z !== null && overlapArea(value15, z) > 0;
    const apply6 = value15 => w !== null && overlapArea(value15, w) > 0;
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

export { ComboCard }
