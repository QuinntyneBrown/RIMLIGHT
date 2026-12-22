// Result story, statistics and rematch controls. See issues 096, 120.

import { iconsHelper5, iconsHelper6 } from '../icons.js'
import { ClassFlag, ScreenTransform, StyleProperty, TextSlot, Visibility } from './dom.js'
import { announcerName } from './scripts.js'
import { balanceLabel, labelWidth } from './typography.js'
import { overlapArea } from './layout.js'

const commentaryRailInset = 396;
const maxCalloutLines = 5;
const microphoneWidth = 104;
const microphoneIcon = {
  box: "0 0 44 60",
  cap: "M9 14a13 13 0 0 1 26 0v12a13 13 0 0 1-26 0z",
  grille: "M10 13h24M10 19h24M10 25h24M22 2v36",
  arm: "M5 22v5a17 17 0 0 0 34 0v-5M22 44v9M13 56h18"
};
const stepKeyframes = stops => stops.map(([offset, item]) => ({
  ...item,
  offset,
  easing: "steps(1)"
}));
const microphonePop = stepKeyframes([[0, {
  transform: "none"
}], [.22, {
  transform: "scale(1.09,.93)"
}], [.4, {
  transform: "scale(.97,1.05) rotate(-3deg)"
}], [.66, {
  transform: "scale(1.06,.95) rotate(2deg)"
}], [.84, {
  transform: "rotate(1deg)"
}]]);
const microphoneBlink = stepKeyframes([[0, {
  opacity: 0
}], [.22, {
  opacity: 1
}], [.4, {
  opacity: .35
}], [.66, {
  opacity: 1
}], [.84, {
  opacity: 0
}]]);
const perforatedRule = {
  box: "0 0 700 7",
  d: `M0 0${"l7 7 7-7".repeat(50)}z`
};
const spokenLineSeconds = line => 1.7 + .046 * line.length;
let CommentaryBanner = class {
  constructor(host, env, field) {
    this.env = env;
    this.field = field;
    this.root = iconsHelper5("mb", host);
    this.pos = new ScreenTransform(this.root);
    this.vis = new Visibility(this.root);
    this.vis.set(0);
    this.inner = iconsHelper5("mb-in", this.root);
    const value4 = iconsHelper5("mb-stub", this.inner);
    const value5 = iconsHelper5("mb-mic", value4);
    const value6 = iconsHelper6("svg", {
      viewBox: microphoneIcon.box
    }, value5);
    iconsHelper6("path", {
      class: "mb-cap",
      d: microphoneIcon.cap
    }, value6);
    iconsHelper6("path", {
      class: "mb-grille",
      d: microphoneIcon.grille
    }, value6);
    iconsHelper6("path", {
      class: "mb-arm",
      d: microphoneIcon.arm
    }, value6);
    const value7 = iconsHelper5("mb-waves", value5);
    const options2 = {
      duration: 420,
      iterations: 1 / 0
    };
    this.lips = [value5.animate(microphonePop, options2), iconsHelper5("", value7, "i").animate(microphoneBlink, options2), iconsHelper5("", value7, "i").animate(microphoneBlink, options2)];
    for (const lip of this.lips) {
      lip.cancel();
    }
    iconsHelper5("mb-name rl-tag", value4, "div", announcerName);
    const value8 = iconsHelper5("mb-paper", this.inner);
    this.rows = Array.from({
      length: maxCalloutLines
    }, () => new TextSlot(iconsHelper5("mb-row", value8)));
    this.item = new TextSlot(iconsHelper5("mb-item", value8));
    iconsHelper6("path", {
      d: perforatedRule.d
    }, iconsHelper6("svg", {
      viewBox: perforatedRule.box,
      preserveAspectRatio: "xMinYMin slice",
      class: "mb-torn"
    }, value8));
    this.slim = new ClassFlag(this.root, "is-slim");
    this.dark = new ClassFlag(host, "is-dark");
    this.live = new ClassFlag(this.root, "is-live");
    this.size = new StyleProperty(value8, "--fs");
    this.width = new StyleProperty(this.inner, "width");
  }
  box = {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  };
  root;
  pos;
  vis;
  inner;
  lips;
  rows;
  item;
  slim;
  dark;
  live;
  size;
  width;
  t = 0;
  dur = 0;
  over = 0;
  on = false;
  leaving = null;
  wide = 0;
  high = 0;
  side = -1;
  count = 0;
  text = "";
  night = false;
  begin() {
    this.clear();
    this.count = 0;
  }
  rehearse(night) {
    this.night = night;
    this.show(night ? "Nobody told me about any of this. Nobody tells me anything, and then the lights go out, and who gets the phone calls? Me. Every single time." : "Mic check.");
  }
  prepare(text) {
    if (this.on || this.leaving) {
      return false;
    }
    if (this.text === text) {
      return true;
    }
    this.text = text;
    this.dark.set(this.night);
    const {
      w: env,
      u: env2
    } = this.env;
    const value4 = env / 2 / env2 - commentaryRailInset - 12;
    const matches = value4 < 400;
    const value5 = matches ? 24 : 27;
    const value6 = Math.min(matches ? 330 : 520, value4) - (matches ? 30 : microphoneWidth + 40);
    let values2 = balanceLabel(text, value6 / value5);
    let value52 = value5;
    if (values2.length > maxCalloutLines - (matches ? 0 : 1)) {
      value52 = value5 - 3;
      values2 = balanceLabel(text, value6 / value52).slice(0, maxCalloutLines);
    }
    this.rows.forEach((target, index16) => target.set(values2[index16] ?? ""));
    this.slim.set(matches);
    this.size.set(String(value52));
    const value7 = Math.max(...values2.map(labelWidth)) * value52 * 1.03;
    this.wide = matches ? Math.max(value7 + 30, 214) : value7 + microphoneWidth + 40;
    this.high = (matches ? 44 : 16) + values2.length * value52 * 1.08 + (matches ? 13 : 20);
    if (!matches) {
      this.high = Math.max(this.high, 88);
    }
    this.width.set(`calc(${this.wide.toFixed(1)} * var(--s))`);
    this.item.set(`ITEM ${this.count + 1}`);
    return false;
  }
  going(value4) {
    const value5 = value4.view.poss === 1 ? 1 : 0;
    const point = this.field.rims[value5];
    const point2 = this.field.rims[1 - value5];
    if (point.w > 0 && point2.w > 0 ? point.x + point.w / 2 >= point2.x + point2.w / 2 : value5 === 0) {
      return 1;
    }
    return -1;
  }
  room(value4) {
    this.fit();
    this.at(-this.going(value4));
    return !this.hoop();
  }
  speak(value4) {
    this.live.set(value4 && this.env.calm);
    for (const lip of this.lips) {
      if (value4 && !this.env.calm) {
        lip.play();
      } else {
        lip.cancel();
      }
    }
  }
  fit() {
    const {
      u: env
    } = this.env;
    this.box.w = this.wide * env;
    this.box.h = (this.high + 7) * env;
    this.box.y = 0;
  }
  show(first, second) {
    this.leaving?.cancel();
    this.leaving = null;
    this.prepare(first);
    this.dark.set(this.night);
    const {
      calm
    } = this.env;
    const {
      box
    } = this;
    this.on = true;
    this.t = 0;
    this.over = 0;
    this.dur = spokenLineSeconds(first);
    this.count++;
    this.fit();
    let ratio = 1 / 0;
    const value4 = second ? this.going(second) : 0;
    for (const side of [this.side, -this.side]) {
      this.at(side);
      const value5 = this.field.cost(box) + (side === this.side ? 0 : .5) + (side === value4 ? 6 : 0);
      if (value5 < ratio) {
        ratio = value5;
        this.side = side;
      }
    }
    this.at(this.side);
    this.pos.set(box.x, box.y);
    this.vis.set(1);
    this.speak(true);
    this.inner.animate(calm ? [{
      opacity: 0
    }, {
      opacity: 1
    }] : [{
      transform: "translateY(-104%)",
      easing: "steps(3)"
    }, {
      transform: "translateY(-38%)",
      offset: .45,
      easing: "steps(3)"
    }, {
      transform: "translateY(3%)",
      offset: .88,
      easing: "linear"
    }, {
      transform: "none"
    }], {
      duration: calm ? 140 : 300
    });
  }
  leave() {
    if (!this.on) {
      return;
    }
    this.on = false;
    this.text = "";
    this.speak(false);
    const value4 = this.leaving = this.inner.animate(this.env.calm ? [{
      opacity: 1
    }, {
      opacity: 0
    }] : [{
      transform: "none",
      opacity: 1
    }, {
      transform: `rotate(${(this.side * 1.6).toFixed(1)}deg) translateY(4%)`,
      opacity: 1,
      offset: .35
    }, {
      transform: `rotate(${(-this.side * 7).toFixed(1)}deg) translateY(-112%)`,
      opacity: .4
    }], {
      duration: this.env.calm ? 120 : 190,
      easing: "ease-in",
      fill: "forwards"
    });
    value4.onfinish = () => {
      if (this.leaving === value4) {
        this.vis.set(0);
        value4.cancel();
        this.leaving = null;
      }
    };
  }
  clear() {
    this.leaving?.cancel();
    this.leaving = null;
    this.on = false;
    this.text = "";
    this.speak(false);
    this.vis.set(0);
  }
  get up() {
    return this.on;
  }
  get read() {
    if (this.on) {
      return this.t;
    }
    return 0;
  }
  get talking() {
    return this.on && this.t < this.dur * .74 && this.over < .5;
  }
  boxes() {
    if (this.on && this.vis.value > .5) {
      return [{
        kind: "mc",
        box: {
          ...this.box
        }
      }];
    }
    return [];
  }
  hoop() {
    const {
      rims
    } = this.field;
    return overlapArea(this.box, rims[0]) > 0 || overlapArea(this.box, rims[1]) > 0;
  }
  at(value4) {
    const {
      u: env,
      w: env2
    } = this.env;
    this.box.x = value4 < 0 ? env2 / 2 - commentaryRailInset * env - this.box.w : env2 / 2 + commentaryRailInset * env;
  }
  update(x, y, z) {
    this.night = y.view.lightsTeam >= 0;
    if (this.on && !z) {
      this.dark.set(this.night);
    }
    if (!this.on) {
      return;
    }
    this.t += this.vis.value > .6 ? x : x * .35;
    this.at(this.side);
    this.over = this.hoop() ? this.over + x : 0;
    if (this.over > .2) {
      this.at(-this.side);
      if (this.hoop()) {
        this.at(this.side);
      } else {
        this.side = -this.side;
        this.over = 0;
      }
    }
    this.pos.set(this.box.x, 0);
    const value4 = this.field.covers(this.box);
    this.vis.set(value4 ? Math.max(.14, this.vis.value - x * 8) : Math.min(1, this.vis.value + x * 6));
    if (this.t >= this.dur) {
      this.leave();
    }
  }
};

export { CommentaryBanner, microphoneIcon, perforatedRule }
