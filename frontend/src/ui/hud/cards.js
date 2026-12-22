// Callout templates, labels and scheduling. See issues 093.

import { iconsHelper5, iconsHelper6 } from '../icons.js'
import { BrushStroke, PaintCloud, PaintDrips, cardEnter, cardExit, paintText, stripAccent } from './paint.js'
import { fitLabel, labelSpacing, measuredWidth } from './typography.js'
import { InkLetters } from './ink.js'
import { specialKinds } from '../../catalog/lookups.js'
import { specialIcon } from './specials.js'

class CalloutCard {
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
  enter(value4, value5, value6, value7 = 0, easing = cardEnter) {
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
const inkNode = (root, className) => iconsHelper5(`co-ink ${className}`, root);
const calloutStyles = ["wood", "spray", "stencil", "tape", "marker"];
const flourishes = {
  wood: "rays",
  spray: "star",
  stencil: "arrow",
  tape: "strike",
  marker: "swoosh"
};
class PosterCard extends CalloutCard {
  constructor(x, y, look) {
    super(x, y, `co-stack lk-${look}`);
    this.look = look;
    this.cloud = look === "spray" || look === "stencil" ? new PaintCloud(this.inner) : null;
    const apply3 = () => look === "tape" ? iconsHelper5("st-row", iconsHelper5("st-strip", this.inner)) : inkNode(this.inner, look === "marker" ? "st-row rl-tag" : "st-row");
    this.rows = [apply3(), apply3()];
    this.drips = look === "spray" ? this.rows.map(item29 => new PaintDrips(item29)) : [];
    this.mark = new BrushStroke(this.inner, flourishes[look], `st-mark st-${flourishes[look]}`);
    this.say = inkNode(this.inner, "st-say rl-tag");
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
    return measuredWidth(x, this.stretch(y, z), 900, this.look === "marker") + (this.look === "tape" ? .34 : 0);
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
    const value10 = measuredWidth(stripAccent(value9), 100, 400, true) * 36 + 10;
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
        element.style.wordSpacing = labelSpacing(value11);
      }
      this.drips[index16]?.set(index16 === items.length - 1 ? item29 : "", value11, value13, 40 + value4 * 14);
    });
    paintText(this.say, value9);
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
          }, .13, index16 * .05, cardExit);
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
class SignCard extends CalloutCard {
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
    this.arrow = new BrushStroke(this.inner, "arrow", "sg-arrow");
  }
  compose(value4) {
    paintText(this.text, value4.main);
    paintText(this.note, value4.sub ?? "");
    this.root.classList.toggle("is-black", (value4.luck ?? 0) > .5);
    const value5 = 600;
    const value6 = fitLabel(value4.main, value5 - 88, 88, 900, 122);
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
      easing: cardExit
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
class PasteCard extends CalloutCard {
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
    paintText(this.top, value4.main);
    paintText(this.star, value4.a ?? "");
    paintText(this.mid, value4.sub ?? "");
    paintText(this.who, value4.b ?? "");
    paintText(this.foot, value4.foot ?? "");
    this.star.style.setProperty("--fs", fitLabel(value4.a ?? "", 268, 62, 900, 118).toFixed(2));
    const value5 = measuredWidth(value4.sub ?? "", 100, 700) * 14 + 8;
    this.who.style.setProperty("--fs", Math.min(46, (268 - value5) / Math.max(.5, measuredWidth(value4.b ?? "", 62))).toFixed(2));
    this.top.style.setProperty("--fs", fitLabel(value4.main, 268, 125, 900, 44).toFixed(2));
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
      easing: cardExit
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
class LabelCard extends CalloutCard {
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
    paintText(this.head, value4.main);
    if (this.old.dataset.t !== value4.b) {
      this.old.dataset.t = value4.b ?? "";
      if (this.old.firstChild?.nodeType === 3) {
        this.old.firstChild.remove();
      }
      this.old.prepend(value4.b ?? "");
    }
    paintText(this.now, value4.a ?? "");
    const value5 = measuredWidth(value4.b ?? "", 62) * 52;
    const value6 = measuredWidth(value4.a ?? "", 100, 400, true) * 86;
    this.w = Math.max(value5 + 48, value6 + 62, measuredWidth(value4.main, 112) * 19 + 44, 262);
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
      easing: cardExit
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
class SlipCard extends CalloutCard {
  line;
  floor;
  sub;
  constructor(first, second) {
    super(first, second, "co-slip");
    this.line = new InkLetters(this.inner, "sl-line rl-tag");
    const value4 = iconsHelper6("svg", {
      viewBox: "0 0 400 20",
      preserveAspectRatio: "none",
      class: "sl-floor"
    }, this.inner);
    this.floor = iconsHelper6("path", {
      d: "M3 12C70 6 150 13 226 8S360 9 397 5",
      pathLength: 1
    }, value4);
    this.sub = inkNode(this.inner, "sl-sub");
  }
  compose(value4) {
    this.line.set(value4.main);
    paintText(this.sub, value4.sub ?? "");
    const minValue = Math.min(150, 420 / measuredWidth(value4.main, 100, 400, true));
    this.root.style.setProperty("--fs", minValue.toFixed(1));
    this.w = measuredWidth(value4.main, 100, 400, true) * minValue + 20;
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
class DotCard extends CalloutCard {
  ring;
  text;
  constructor(first, second) {
    super(first, second, "co-dot");
    this.ring = iconsHelper5("dt-ring", this.inner);
    this.text = inkNode(this.inner, "dt-text");
  }
  compose(value4) {
    paintText(this.text, value4.main);
    this.root.classList.toggle("is-off", value4.side !== 0);
    const value5 = value4.side === 0 ? 34 : 24;
    this.w = measuredWidth(value4.main, 118) * value5 + 44;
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
class TapeCard extends CalloutCard {
  blade;
  num;
  sub;
  constructor(first, second) {
    super(first, second, "co-tape");
    this.blade = iconsHelper5("tm-blade", this.inner);
    this.num = iconsHelper5("tm-num", this.blade);
    this.sub = inkNode(this.inner, "tm-sub rl-tag");
  }
  compose(value4) {
    paintText(this.num, value4.main);
    paintText(this.sub, value4.sub ?? "");
    this.w = Math.max(330, measuredWidth(value4.sub ?? "", 100, 400, true) * 32 + 14);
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
class ArcCard extends CalloutCard {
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
    this.back = new InkLetters(this.inner, "ar-line ar-back");
    this.line = new InkLetters(this.inner, "ar-line");
    this.sub = inkNode(this.inner, "ar-sub rl-tag");
  }
  at = [];
  compose(value4) {
    this.line.set(value4.main);
    this.back.set(value4.main);
    paintText(this.sub, value4.sub ?? "");
    const items = [...value4.main];
    const {
      u: env
    } = this.env;
    const minValue = Math.min(104, 560 / measuredWidth(value4.main, 62));
    this.root.style.setProperty("--fs", minValue.toFixed(1));
    const value5 = 560;
    const items2 = items.map(item29 => item29 === " " ? Math.max(24, measuredWidth(" ", 62) * minValue) : measuredWidth(item29, 62) * minValue * 1.03);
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
class LampCard extends CalloutCard {
  line;
  rim;
  sub;
  lever;
  knob;
  constructor(first, second) {
    super(first, second, "co-lamp");
    this.rim = new InkLetters(this.inner, "lm-line lm-rim");
    this.line = new InkLetters(this.inner, "lm-line lm-lit");
    this.sub = inkNode(this.inner, "lm-sub rl-tag");
    this.lever = iconsHelper5("lm-lever", this.inner);
    iconsHelper5("lm-slot", this.lever);
    this.knob = iconsHelper5("lm-knob", this.lever);
  }
  compose(collection) {
    this.line.set(collection.main);
    this.rim.set(collection.main);
    paintText(this.sub, collection.sub ?? "");
    const matches = collection.size !== 0;
    this.lever.style.display = matches ? "none" : "";
    this.root.classList.toggle("is-out", matches);
    const value4 = matches ? 960 : 640;
    const ratio = value4 / (measuredWidth(collection.main, 62) + .07);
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
class PowerCard extends CalloutCard {
  line;
  rim;
  sub;
  sign;
  constructor(first, second) {
    super(first, second, "co-power");
    this.sign = iconsHelper5("pw-sign", this.inner);
    this.rim = new InkLetters(this.inner, "pw-line pw-rim");
    this.line = new InkLetters(this.inner, "pw-line pw-lit");
    this.sub = inkNode(this.inner, "pw-sub rl-tag");
  }
  compose(collection) {
    this.line.set(collection.main);
    this.rim.set(collection.main);
    paintText(this.sub, collection.sub ?? "");
    const value4 = collection.size ?? specialKinds.Fire;
    if (this.sign.dataset.k !== String(value4)) {
      this.sign.dataset.k = String(value4);
      this.sign.innerHTML = specialIcon(value4);
    }
    const value5 = measuredWidth(collection.main, 62) + .07;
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
class WinCard extends CalloutCard {
  name;
  what;
  sub;
  cloud;
  drips;
  constructor(first, second) {
    super(first, second, "co-win");
    this.cloud = new PaintCloud(this.inner);
    this.name = inkNode(this.inner, "wn-name");
    this.name.append("");
    this.drips = new PaintDrips(this.name, 7);
    this.what = iconsHelper5("wn-what", this.inner);
    this.sub = inkNode(this.inner, "wn-sub rl-tag");
  }
  compose(value4) {
    if (this.name.dataset.t !== value4.main) {
      this.name.dataset.t = value4.main;
      this.name.firstChild.nodeValue = value4.main;
    }
    paintText(this.what, value4.a ?? "");
    paintText(this.sub, value4.sub ?? "");
    const minValue = Math.min(300, 900 / measuredWidth(value4.main, 62));
    this.name.style.setProperty("--fs", minValue.toFixed(1));
    const value5 = minValue * measuredWidth(value4.main, 62);
    const value6 = fitLabel(value4.a ?? "", value5 - 60, 125, 900, 62);
    const ratio = (value6 * measuredWidth(value4.a ?? "", 125) + 70) / 2;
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
    }, .16, .1, cardEnter);
    this.drips.fall(this.run, .3, 4.2);
    this.enter(this.what, {
      transform: "scaleX(0)"
    }, .2, .3, cardEnter);
    this.enter(this.sub, {
      clipPath: "inset(-40% 100% -40% 0)",
      transform: "rotate(-2deg)"
    }, .32, .62, "linear");
    this.leave(this.inner, {
      opacity: 0
    }, second - .3, .3);
  }
}
class RibbonCard extends CalloutCard {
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
    paintText(this.text, collection.main);
    paintText(this.sub, collection.sub ?? "");
    const matches = (collection.size ?? 1) > 1;
    this.root.classList.toggle("is-bad", collection.team < 0);
    const value4 = measuredWidth(collection.main, 62) * (matches ? 58 : 38);
    const value5 = collection.sub ? measuredWidth(collection.sub, 100, 400, true) * (matches ? 33 : 29) : 0;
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

export { ArcCard, DotCard, LabelCard, LampCard, PasteCard, PosterCard, PowerCard, RibbonCard, SignCard, SlipCard, TapeCard, WinCard, calloutStyles }
