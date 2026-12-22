// Commentary data, rivalries and introductions. See issues 093.

import { balanceScript, liftDescenders, scriptWidth } from './typography.js'
import { htmlElement } from '../shared/elements.js'
import { ClassFlag, ScreenTransform, StyleProperty, TextSlot, Visibility } from './dom.js'
import { teamOf } from '../../catalog/rules.js'
import { clamp, damp, hashText } from '../../match/math.js'
import { overlapArea } from './layout.js'

const displaySeconds = text => 1.1 + .031 * text.length;
const readSeconds = text => .6 + .02 * text.length;
const balloonHeading = 25;
const balloonPadding = 19;
const balloonTail = 17;
const balloonLeading = .98;
const balloonOffsets = [[0, 0], [1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const balloonSides = [.95, -.95, 1.4, -1.4];
function layoutSpeech(text) {
  const value = liftDescenders(text);
  const value2 = scriptWidth(value);
  let size = value2 * 54 <= 170 ? 54 : value2 * 45 <= 262 ? 45 : 39;
  let rows = [value];
  if (size === 39 && value2 * 39 > 280) {
    rows = balanceScript(value);
    if (Math.max(...rows.map(scriptWidth)) * 39 > 300) {
      size = 34;
    }
  }
  return {
    size,
    rows
  };
}
class SpeechBubble {
  constructor(value4, env, field, tags, calls, full) {
    this.env = env;
    this.field = field;
    this.tags = tags;
    this.calls = calls;
    this.full = full;
    this.root = htmlElement("tt", value4);
    this.pos = new ScreenTransform(this.root);
    this.vis = new Visibility(this.root);
    this.vis.set(0);
    this.inner = htmlElement("tt-in", this.root);
    this.name = new TextSlot(htmlElement("tt-name", this.inner));
    const value5 = htmlElement("tt-text rl-tag", this.inner);
    this.size = new StyleProperty(value5, "--fs");
    this.rows = [new TextSlot(htmlElement("", value5, "span")), new TextSlot(htmlElement("", value5, "span"))];
    this.tail = new StyleProperty(htmlElement("tt-tail", this.inner, "i"), "transform");
    this.cold = new ClassFlag(this.root, "is-cold");
    this.west = new ClassFlag(this.root, "to-left");
    this.east = new ClassFlag(this.root, "to-right");
  }
  root;
  box = {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  };
  who = -1;
  wait = 0;
  t = 0;
  dur = 0;
  up = false;
  text = "";
  dx = 0;
  dy = 0;
  gx = 0;
  gy = 0;
  hx = 0;
  hy = 0;
  wide = 0;
  high = 0;
  turn = 0;
  look = 0;
  best = 0;
  lost = 0;
  over = 0;
  low = false;
  pos;
  vis;
  inner;
  tail;
  size;
  cold;
  west;
  east;
  name;
  rows;
  leaving = null;
  set(first, values2) {
    const {
      text
    } = first;
    this.who = first.who;
    this.text = text;
    this.name.set(values2);
    this.cold.set(teamOf(first.who) === 1);
    const {
      size,
      rows
    } = layoutSpeech(text);
    this.rows[0].set(rows[0]);
    this.rows[1].set(rows[1] ?? "");
    this.size.set(String(size));
    this.wide = Math.max(Math.max(...rows.map(scriptWidth)) * size + balloonPadding * 2, values2.length * 9.5 + 44, 84);
    this.high = balloonHeading + 9 + rows.length * size * balloonLeading + 10;
    this.inner.style.width = `calc(${this.wide.toFixed(1)} * var(--s))`;
    const value4 = hashText(text);
    this.turn = (value4 & 1 ? 1 : -1) * (1.2 + (value4 >>> 3) % 24 / 10);
  }
  show(dur, second) {
    const {
      u: env,
      calm
    } = this.env;
    this.leaving?.cancel();
    this.leaving = null;
    this.up = true;
    this.t = 0;
    this.dur = dur;
    this.look = 0;
    this.lost = 0;
    this.over = 0;
    this.low = false;
    this.box.w = this.wide * env;
    this.box.h = (this.high + balloonTail) * env;
    this.hx = this.field.head[this.who].x;
    this.hy = this.field.head[this.who].y;
    this.choose(second);
    this.dx = this.gx;
    this.dy = this.gy;
    this.place();
    this.vis.set(1);
    const turn = this.turn;
    if (calm) {
      this.inner.animate([{
        opacity: 0,
        transform: `rotate(${turn}deg)`
      }, {
        opacity: 1,
        transform: `rotate(${turn}deg)`
      }], {
        duration: 120,
        fill: "forwards"
      });
    } else {
      this.inner.animate([{
        transform: `scale(1.75) rotate(${(-turn * 3.4).toFixed(1)}deg)`,
        opacity: 0
      }, {
        transform: `scale(1.3) rotate(${(-turn * 1.4).toFixed(1)}deg)`,
        opacity: 1,
        offset: .35
      }, {
        transform: `scale(.94) rotate(${(turn * 1.5).toFixed(1)}deg)`,
        offset: .68
      }, {
        transform: `scale(1) rotate(${turn.toFixed(1)}deg)`,
        opacity: 1
      }], {
        duration: 185,
        easing: "cubic-bezier(.5,0,.6,1)",
        fill: "forwards"
      });
    }
  }
  leave(value4) {
    if (!this.up) {
      return;
    }
    this.up = false;
    const {
      calm,
      u: env
    } = this.env;
    const turn = this.turn;
    const value5 = this.leaving = calm ? this.inner.animate([{
      opacity: 1,
      transform: `rotate(${turn}deg)`
    }, {
      opacity: 0,
      transform: `rotate(${turn}deg)`
    }], {
      duration: 110,
      fill: "forwards"
    }) : this.inner.animate([{
      transform: `rotate(${turn.toFixed(1)}deg)`,
      opacity: 1
    }, {
      transform: `translate(${(-value4 * 7 * env).toFixed(0)}px,0) rotate(${(turn - value4 * 5).toFixed(1)}deg) scale(1.03)`,
      opacity: 1,
      offset: .24
    }, {
      transform: `translate(${(value4 * 120 * env).toFixed(0)}px,${(-24 * env).toFixed(0)}px) rotate(${(turn + value4 * 27).toFixed(1)}deg) scale(.86)`,
      opacity: 0
    }], {
      duration: 215,
      easing: "cubic-bezier(.4,0,.9,.6)",
      fill: "forwards"
    });
    value5.onfinish = () => {
      if (this.leaving === value5) {
        this.leaving = null;
        this.vis.set(0);
      }
    };
  }
  clear() {
    this.leaving?.cancel();
    this.leaving = null;
    this.up = false;
    this.wait = 0;
    this.who = -1;
    this.over = 0;
    this.low = false;
    this.vis.set(0);
  }
  choose(value4) {
    const {
      u: env
    } = this.env;
    const {
      box
    } = this;
    const value5 = (this.tags.lift(this.who) + 5) * env;
    const maxValue = Math.max(0, box.w / 2 - 30 * env);
    const value6 = Math.max(this.field.ppm[this.who] * .35 + 8 * env, value5 > 20 * env ? 62 * env : 0) + box.w / 2;
    const value7 = box.x;
    const value8 = box.y;
    this.best = 1 / 0;
    for (const [balloonOffset, balloonOffset2] of balloonOffsets) {
      this.weigh(balloonOffset * (balloonOffset2 < 0 ? value6 : maxValue) - box.w / 2, balloonOffset2 < 0 ? box.h * -.6 : -value5 - box.h - balloonOffset2 * 46 * env, (balloonOffset2 !== 0 ? 1 : 0) + (value4 !== 0 && balloonOffset === value4 ? 1.6 : 0) + (balloonOffset === 0 ? .2 : 0));
    }
    for (const balloonSide of balloonSides) {
      this.weigh((balloonSide - .5) * box.w, -value5 - box.h, .5 + Math.abs(balloonSide) * box.w / (90 * env) + (value4 !== 0 && Math.sign(balloonSide) === value4 ? 1.6 : 0));
    }
    box.x = value7;
    box.y = value8;
    return this.best;
  }
  weigh(gx, gy, z) {
    const {
      box,
      field
    } = this;
    const point = field.head[this.who];
    box.x = point.x + gx;
    box.y = point.y + gy;
    this.keep(box);
    const best = field.cost(box) + field.soon(box, this.who) * 7 + (this.handler(box) ? 9 : 0) + (this.calls.hits(box) ? 9 : 0) + (this.face(box) ? 14 : 0) + this.stray(box) + z + Math.hypot(box.x - point.x - gx, box.y - point.y - gy) / (70 * this.env.u);
    if (best < this.best) {
      this.best = best;
      this.gx = gx;
      this.gy = gy;
    }
  }
  better() {
    const {
      gx,
      gy,
      box
    } = this;
    const value4 = box.x;
    const value5 = box.y;
    this.best = 1 / 0;
    this.weigh(gx, gy, 0);
    const best = this.best;
    box.x = value4;
    box.y = value5;
    if (this.choose(0) > best - 5) {
      this.gx = gx;
      this.gy = gy;
    } else {
      this.look = .25;
    }
  }
  room() {
    const {
      u: env
    } = this.env;
    if (this.field.front[this.who]) {
      this.box.w = this.wide * env;
      this.box.h = (this.high + balloonTail) * env;
      return this.choose(0) < 7;
    }
    return false;
  }
  owned(who) {
    const {
      u: env,
      w: env2,
      h: env3
    } = this.env;
    const {
      head,
      front
    } = this.field;
    const point = head[who];
    if (!front[who] || point.x < env2 * .08 || point.x > env2 * .92 || point.y < 0 || point.y > env3) {
      return false;
    }
    const who2 = this.who;
    this.who = who;
    this.box.w = this.wide * env;
    this.box.h = (this.high + balloonTail) * env;
    this.choose(0);
    speechBounds.x = point.x + this.gx;
    speechBounds.y = point.y + this.gy;
    speechBounds.w = this.box.w;
    speechBounds.h = this.box.h;
    this.keep(speechBounds);
    const matches = this.stray(speechBounds) === 0;
    this.who = who2;
    return matches && !this.calls.hits(insetSpeech(speechBounds));
  }
  stray(point) {
    const {
      u: env
    } = this.env;
    const {
      head,
      front
    } = this.field;
    const point2 = head[this.who];
    const value4 = point.x + this.tip(point2.x, point) + 6.5 * env;
    const value5 = point.y + point.h;
    const value6 = Math.hypot(point2.x - value4, point2.y - value5) - 4 * env;
    let result2 = 0;
    for (let index16 = 0; index16 < head.length; index16++) {
      if (index16 !== this.who && front[index16]) {
        result2 = Math.max(result2, value6 - Math.hypot(head[index16].x - value4, head[index16].y - value5));
      }
    }
    if (result2 > 0) {
      return Math.min(9, 3 + result2 / (14 * env));
    }
    return 0;
  }
  handler(value4) {
    const owner = this.owner;
    if (owner < 0 || owner === this.who || !this.field.front[owner]) {
      return false;
    }
    const {
      head,
      feet,
      ppm
    } = this.field;
    const value5 = ppm[owner];
    speechBounds.x = head[owner].x - value5 * .4;
    speechBounds.y = head[owner].y;
    speechBounds.w = value5 * .8;
    speechBounds.h = feet[owner].y - head[owner].y;
    return overlapArea(value4, speechBounds) > 0;
  }
  face(value4) {
    const {
      head,
      ppm
    } = this.field;
    const value5 = ppm[this.who];
    const point = head[this.who];
    speechBounds.x = point.x - value5 * .18;
    speechBounds.y = point.y + value5 * .08;
    speechBounds.w = value5 * .36;
    speechBounds.h = value5 * .5;
    return overlapArea(value4, speechBounds) > 0;
  }
  keep(point) {
    const {
      u: env,
      w: env2,
      h: env3,
      left,
      right
    } = this.env;
    point.x = clamp(point.x, Math.min(left, 24 * env), Math.max(right, env2 - 24 * env) - point.w);
    const value4 = point.x - env2 / 2;
    const value5 = value4 + point.w;
    const value6 = this.full[0] && value4 < -130 * env && value5 > -408 * env || this.full[1] && value5 > 130 * env && value4 < 408 * env;
    point.y = clamp(point.y, (value6 ? 148 : 112) * env, env3 - point.h - 110 * env);
  }
  tip(first, point) {
    const {
      u: env
    } = this.env;
    return clamp(first - point.x - 8 * env, 14 * env, point.w - 40 * env);
  }
  place() {
    const {
      box
    } = this;
    box.x = this.hx + this.dx;
    box.y = this.hy + this.dy;
    this.keep(box);
    this.pos.set(box.x, box.y);
    this.tail.set(`translateX(${Math.round(this.tip(this.hx, box))}px)`);
    this.west.set(this.hx < box.x);
    this.east.set(this.hx > box.x + box.w);
  }
  get seen() {
    return this.vis.value > .5;
  }
  get flying() {
    return this.leaving !== null;
  }
  owner = -1;
  update(look) {
    if (!this.up && !this.leaving) {
      return;
    }
    const point = this.field.head[this.who];
    this.hx = damp(this.hx, point.x, 13, look);
    this.hy = damp(this.hy, point.y, 7, look);
    this.dx = damp(this.dx, this.gx, 16, look);
    this.dy = damp(this.dy, this.gy, 16, look);
    this.place();
    if (!this.up) {
      return;
    }
    this.t += this.vis.value > .6 ? look : look * .4;
    const value4 = this.calls.hits(insetSpeech(this.box));
    const value5 = value4 || this.field.covers(this.box) || this.handler(this.box);
    this.look -= look;
    if (this.look <= 0) {
      this.look = .1;
      this.lost = this.stray(this.box) > 0 ? this.lost + 1 : 0;
      if (this.lost > 2 || value5 || this.face(this.box) || this.field.soon(this.box, this.who) > 0) {
        if (this.lost > 2) {
          this.lost = 0;
        }
        this.better();
      }
    }
    this.over = value5 ? Math.max(0, this.over) + look : Math.min(0, this.over) - look;
    if (this.over > .3) {
      this.low = true;
    } else {
      if (this.over < -.4) {
        this.low = false;
      }
    }
    const value6 = this.low ? value4 ? .12 : .35 : 1;
    const value7 = this.vis.value;
    this.vis.set(value7 > value6 ? Math.max(value6, value7 - look * 9) : Math.min(value6, value7 + look * 7));
  }
}
const speechBounds = {
  x: 0,
  y: 0,
  w: 0,
  h: 0
};
const insetSpeech = point => {
  speechBounds.x = point.x + point.w * .12;
  speechBounds.y = point.y;
  speechBounds.w = point.w * .76;
  speechBounds.h = point.h * .7;
  return speechBounds;
};
const visibleSpeech = value => value.up;
// Label athlete bubbles, delay the reply by 0.6 seconds plus 20 ms per character in the opening line and substitute visible teammates when a win scene supplies alternatives.
class SpeechBubbles {
  constructor(parent, hud, field, tags, callouts, speakerName, recordSubstitute) {
    this.env = hud;
    this.field = field;
    this.called = speakerName;
    this.swap = recordSubstitute;
    this.all = [0, 1, 2, 3].map(() => new SpeechBubble(parent, hud, field, tags, callouts, this.full));
    this.dark = new ClassFlag(parent, "is-dark");
  }
  all;
  dark;
  ready = null;
  cast = [];
  written = 0;
  night = false;
  spare = [];
  second = null;
  full = [false, false];
  prepare(scene) {
    if (this.ready === scene) {
      return;
    }
    this.ready = scene;
    this.written = 0;
    this.dark.set(this.night);
    const available = this.all.filter(item26 => !item26.up && item26.wait <= 0);
    this.cast = [...available.filter(item26 => !item26.flying), ...available.filter(item26 => item26.flying)].slice(0, scene.lines.length);
    this.write(scene);
  }
  write(scene) {
    const line = scene.lines[this.written];
    if (line) {
      this.cast[this.written++]?.set(line, this.called(line.who));
      return true;
    }
    return false;
  }
  rehearse(callback, second) {
    this.dark.set(second);
    ["No.", "Go get your coat.", "You will want to sit down for this one.", "Somebody write that down before he says that it never happened."].forEach((text, index16) => {
      this.all[index16].set({
        who: index16 + 1,
        text
      }, callback(index16 + 1));
      this.all[index16].show(9, 0);
    });
  }
  room(scene, frame) {
    if (this.ready !== scene || !this.cast[0]) {
      return true;
    }
    this.own(frame);
    const [firstBubble] = this.cast;
    if (scene.spare) {
      return firstBubble.owned(scene.lines[0].who) || this.other(firstBubble, scene.lines[0], scene.spare) !== null;
    }
    return firstBubble.room();
  }
  other(bubble, line, alternates) {
    return alternates.find(item26 => teamOf(item26.who) === teamOf(line.who) && bubble.owned(item26.who)) ?? null;
  }
  recast(bubble, line) {
    if (bubble.owned(line.who)) {
      return true;
    }
    const substitute = this.other(bubble, line, this.spare);
    this.swap(substitute);
    if (substitute) {
      bubble.set(substitute, this.called(substitute.who));
    }
    return substitute !== null;
  }
  play(scene, frame) {
    for (this.hush(0), this.prepare(scene); this.write(scene);) {
      ;
    }
    this.dark.set(this.night);
    this.ready = null;
    const [firstBubble, replyBubble] = this.cast;
    if (!firstBubble) {
      return;
    }
    this.own(frame);
    this.spare = scene.spare ?? [];
    this.second = scene.spare ? scene.lines[1] ?? null : null;
    if (scene.spare) {
      this.recast(firstBubble, scene.lines[0]);
    }
    const directionToReply = replyBubble ? Math.sign(this.field.head[replyBubble.who].x - this.field.head[firstBubble.who].x) : 0;
    const replyDelaySeconds = replyBubble ? readSeconds(firstBubble.text) : 0;
    firstBubble.show(Math.max(displaySeconds(firstBubble.text), replyDelaySeconds + .38), directionToReply);
    if (replyBubble) {
      replyBubble.wait = replyDelaySeconds;
      replyBubble.dur = displaySeconds(replyBubble.text);
    }
  }
  hush(exitDirection = 1) {
    for (const item26 of this.all) {
      item26.wait = 0;
      if (item26.up) {
        item26.leave(exitDirection || (item26.box.x < this.env.w / 2 ? -1 : 1));
      }
    }
  }
  mute() {
    for (const item26 of this.all) {
      item26.wait = 0;
    }
  }
  clear() {
    for (const item26 of this.all) {
      item26.clear();
    }
    this.ready = null;
    this.second = null;
  }
  get talking() {
    for (const item26 of this.all) {
      if (item26.wait > 0 || item26.up && item26.t < item26.dur - .25) {
        return true;
      }
    }
    return false;
  }
  get idle() {
    for (const item26 of this.all) {
      if (item26.up || item26.wait > 0) {
        return false;
      }
    }
    return true;
  }
  drop(athleteIndex) {
    for (const item26 of this.all) {
      if (item26.who === athleteIndex && item26.up) {
        item26.leave(item26.box.x < this.env.w / 2 ? -1 : 1);
      }
    }
  }
  sweep(box) {
    for (const item26 of this.all) {
      if (item26.up && overlapArea(item26.box, box) > 0) {
        item26.leave(item26.box.x + item26.box.w / 2 < this.env.w / 2 ? -1 : 1);
      }
    }
  }
  get spot() {
    let newestBubble = null;
    for (const item26 of this.all) {
      if (item26.up && (!newestBubble || item26.t < newestBubble.t)) {
        newestBubble = item26;
      }
    }
    return newestBubble && newestBubble.box;
  }
  boxes() {
    return this.all.filter(item26 => item26.up && item26.seen).map(item26 => ({
      kind: "say",
      box: {
        ...item26.box
      }
    }));
  }
  own(frame) {
    const {
      ball,
      volt,
      lightsTeam
    } = frame.view;
    for (const item26 of this.all) {
      item26.owner = ball.owner;
    }
    this.full[0] = lightsTeam < 0 && volt[0] >= .999;
    this.full[1] = lightsTeam < 0 && volt[1] >= .999;
  }
  update(elapsedSeconds, frame, deferDarkChange) {
    this.night = frame.view.lightsTeam >= 0;
    if (!deferDarkChange && this.all.some(visibleSpeech)) {
      this.dark.set(this.night);
    }
    if (this.ready) {
      this.write(this.ready);
    }
    this.own(frame);
    for (const item26 of this.all) {
      if (item26.wait > 0 && (item26.wait -= elapsedSeconds, item26.wait <= 0)) {
        item26.wait = 0;
        if (this.second) {
          const second = this.second;
          this.second = null;
          if (!this.recast(item26, second)) {
            continue;
          }
          item26.dur = displaySeconds(item26.text);
        }
        const value4 = this.all.find(item27 => item27.up);
        const value5 = value4 ? Math.sign(this.field.head[value4.who].x - this.field.head[item26.who].x) || 1 : 0;
        item26.show(item26.dur, value5);
        if (value4) {
          value4.dur = Math.min(value4.dur, value4.t + .34);
        }
      }
      item26.update(elapsedSeconds);
      if (item26.up && item26.t >= item26.dur) {
        const value6 = this.all.find(item27 => item27 !== item26 && item27.up);
        item26.leave(value6 ? value6.box.x > item26.box.x ? -1 : 1 : item26.box.x + item26.box.w / 2 < this.env.w / 2 ? -1 : 1);
      }
    }
  }
}

export { SpeechBubbles, layoutSpeech, readSeconds }
