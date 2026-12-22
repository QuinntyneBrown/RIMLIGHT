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
// Show up to three trick names beside the athlete, cap the multiplier at 2.5 and mark a repeated move as spoiled with a 0.5 multiplier.
class ComboCard {
  constructor(parent, hud, field) {
    this.env = hud;
    this.field = field;
    this.root = htmlElement("ch", parent);
    this.pos = new ScreenTransform(this.root);
    this.vis = new Visibility(this.root);
    this.vis.set(0);
    this.mult = htmlElement("ch-mult rl-tag co-ink", this.root);
    const list = htmlElement("ch-list", this.root);
    for (let index16 = 0; index16 < trickRows; index16++) {
      const node = htmlElement("ch-row", list);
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
    for (const item26 of new Set(context.cfg.athletes.map((item27, index16) => this.step(context, index16)))) {
      for (this.links = 2; this.links <= longChain; this.links++) {
        this.factor = Math.min(maximumMultiplier, 1 + item26 * (this.links - 1));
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
    const trick = tricks[event.k];
    if (!trick) {
      return;
    }
    const repeatedMove = event.a === this.who && event.k === this.last;
    if (!repeatedMove && (event.a !== this.who || event.v <= 1)) {
      this.names = [];
      this.links = 0;
      this.last = -1;
      this.factor = 1;
      this.fresh = this.fresh || event.a !== this.who;
    }
    this.who = event.a;
    this.links = Math.max(1, Math.round(event.v));
    this.factor = repeatedMove ? .5 : Math.min(maximumMultiplier, 1 + this.step(scene, event.a) * (this.links - 1));
    this.last = event.k;
    this.names.unshift(trick.name);
    this.names.length = Math.min(this.names.length, trickRows);
    if (!(this.links < 2 && !repeatedMove && !trick.turbo)) {
      this.age = 0;
      this.gone = 0;
      this.pick = true;
      this.due = 2;
      this.big = trick.turbo;
    }
  }
  drop(immediate = false) {
    this.due = 0;
    this.age = chainLifetime;
    if (this.active) {
      if (immediate) {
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
  write(emphasize) {
    const team = teamOf(this.who);
    this.root.style.setProperty("--c", `var(--t${team})`);
    this.root.style.setProperty("--c-soft", `var(--t${team}-soft)`);
    this.root.style.setProperty("--k", chainScale(this.factor < 1 ? 1 : this.links).toFixed(3));
    this.root.style.setProperty("--n", String(this.loud ? maximumChainScale : 1));
    this.rows.forEach((item26, index16) => {
      const value4 = this.names[index16] ?? "";
      if (item26.text.dataset.t !== value4) {
        item26.text.dataset.t = value4;
        item26.text.textContent = value4;
      }
      item26.node.style.visibility = value4 ? "visible" : "hidden";
    });
    const multiplierText = this.links >= 2 || this.factor < 1 ? `×${this.factor.toFixed(2).replace(/0$/, "").replace(/\.0?$/, "")}` : "";
    if (this.mult.dataset.t !== multiplierText) {
      this.mult.dataset.t = multiplierText;
      this.mult.textContent = multiplierText;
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
      this.rows.slice(1).forEach(item26 => item26.node.animate([{
        transform: "translateY(70%)"
      }, {
        transform: "none"
      }], {
        duration: 130,
        easing: "cubic-bezier(.12,.86,.24,1)"
      }));
      this.mult.animate([{
        transform: `scale(${emphasize ? 1.5 : 1.28}) rotate(-12deg)`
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
  settle(banked) {
    if (!(!this.active || this.gone > 0)) {
      this.gone = .24;
      if (!this.env.calm) {
        this.root.firstElementChild.parentElement.querySelectorAll(".ch-list,.ch-mult").forEach(item26 => item26.animate(banked ? [{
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
  update(elapsedSeconds, frame, suppressed, nearCalloutBox, speechBox = null) {
    this.age += elapsedSeconds;
    if (this.who >= 0 && frame.view.athletes[this.who].chain === 0) {
      this.last = -1;
    }
    if (this.gone > 0) {
      this.gone -= elapsedSeconds;
      this.vis.set(Math.max(0, this.gone / .24));
      if (this.gone <= 0) {
        this.root.getAnimations({
          subtree: true
        }).forEach(item26 => item26.cancel());
        this.vis.set(0);
        this.age = 9;
        this.fresh = true;
      }
      return;
    }
    const shouldShow = this.age < chainLifetime && !suppressed && this.who >= 0;
    if (!shouldShow && !this.active) {
      this.fresh = true;
      return;
    }
    if (this.due > 0 && --this.due === 0) {
      this.write(this.big);
    } else if (this.due > 0 && (!this.active || this.fresh)) {
      return;
    }
    const opacity = shouldShow && this.place(elapsedSeconds, frame, nearCalloutBox, speechBox) ? Math.min(1, (chainLifetime - this.age) / .2) : 0;
    this.vis.set(shouldShow ? opacity : Math.max(0, this.vis.value - elapsedSeconds * 8));
  }
  place(elapsedSeconds, frame, nearCalloutBox, speechBox) {
    const {
      env,
      field
    } = this;
    const athleteIndex = this.who;
    if (!field.front[athleteIndex]) {
      return false;
    }
    const value4 = field.ppm[athleteIndex];
    const value5 = env.u;
    const point = field.head[athleteIndex];
    const value6 = frame.view.athletes[athleteIndex].vx * (this.screenRight(frame) ? 1 : -1);
    const {
      loud
    } = this;
    const value7 = 62 * chainScale(this.links) * value5;
    const value8 = (loud ? maximumChainScale : 1) * value5;
    const maxValue = Math.max(Math.max(...this.names.map(item26 => measuredWidth(item26, 62))) * 38 * (loud ? 1.1 : 1.42) * value8, loud ? value7 * 2.6 : 0);
    const value9 = frame.view.athletes[athleteIndex].slot >= 0 ? 136 * value5 : 92 * value5;
    const apply3 = (first, second) => second ? [point.x + first * value4 * .24, point.y - value4 * .46 - value9 - (value8 - value5) * 90] : loud ? [point.x + first * (value4 * 1.15 + 26 * value5), point.y + value4 * .5] : [point.x + first * (value4 * .52 + 12 * value5), point.y + value4 * .24];
    const preferredSide = Math.abs(value6) < .6 ? this.side : value6 >= 0 ? -1 : 1;
    const apply4 = (x, y, z) => ({
      x: x < 0 ? y - maxValue : y,
      y: z - value7,
      w: maxValue,
      h: value7 + 90 * value8
    });
    const hitsCallout = value14 => nearCalloutBox !== null && overlapArea(value14, nearCalloutBox) > 0;
    const hitsSpeech = value14 => speechBox !== null && overlapArea(value14, speechBox) > 0;
    const hitsTutorial = point4 => env.app.match?.mode === "tutorial" && point4.x < env.left + 440 * value5 && point4.y < 450 * value5 && point4.y + point4.h > 160 * value5;
    const placementCost = (first, second) => {
      const value14 = apply4(first, ...apply3(first, second));
      return field.cost(value14) + (first === preferredSide ? 0 : loud ? .7 : 1.4) + (second ? 1.2 : 0) + (hitsCallout(value14) ? 20 : 0) + (hitsSpeech(value14) ? 6 : 0) + (value14.y < 104 * value5 ? 5 : 0) + (hitsTutorial(value14) ? 12 : 0);
    };
    const value10 = apply4(this.side, this.x, this.y);
    if (this.pick || field.covers(value10) || hitsCallout(value10) || hitsSpeech(value10) || hitsTutorial(value10)) {
      let result2 = placementCost(this.side, this.high) - .6;
      const side = this.side;
      const high = this.high;
      for (const side2 of [-1, 1]) {
        for (const high2 of [false, true]) {
          const value11 = placementCost(side2, high2);
          if (value11 < result2) {
            result2 = value11;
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
    const [value12, value13] = apply3(this.side, this.high);
    if (this.fresh) {
      this.x = value12;
      this.y = value13;
      this.fresh = false;
    } else {
      this.x = damp(this.x, value12, 16, elapsedSeconds);
      this.y = damp(this.y, value13, 12, elapsedSeconds);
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
    return !hitsCallout(point2);
  }
  screenRight(frame) {
    return frame.camera.matrixWorld.elements[0] >= 0;
  }
}

export { ComboCard }
