// Indicators and teaching prompts. See issues 092.

import { athleteActions, athleteCount, ballModes, matchPhases, teamOf } from '../../catalog/rules.js'
import { iconsHelper5, iconsHelper6 } from '../icons.js'
import { ClassFlag, ScreenTransform, StyleProperty, TextSlot, Visibility } from './dom.js'
import { measuredWidth, scriptWidth } from './typography.js'
import { athleteCaption, localSeatIds, playerDevice, seatColor } from './teams.js'
import { calloutPhrases } from './phrases.js'
import { actionGlyph } from './glyphs.js'
import { damp } from '../../match/math.js'
import { overlapArea } from './layout.js'
import { previewReceiver } from '../../match/actions/pass.js'

const obscuringActions = new Set([athleteActions.Shot, athleteActions.Layup, athleteActions.Dunk, athleteActions.Oop, athleteActions.Block]);
const targetLife = 1.1;
class PlayerTag {
  root;
  pos;
  vis;
  inner;
  chip;
  name;
  aka;
  key;
  tank;
  dry;
  hot;
  roles;
  color;
  keyHtml = "";
  role = 0;
  on = false;
  x = 0;
  y = 0;
  fresh = true;
  box = {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  };
  w = 0;
  constructor(value4) {
    this.root = iconsHelper5("tg", value4);
    this.pos = new ScreenTransform(this.root);
    this.vis = new Visibility(this.root);
    this.vis.set(0);
    this.color = new StyleProperty(this.root, "--p");
    this.inner = iconsHelper5("tg-in", this.root);
    const value5 = iconsHelper5("tg-row", this.inner);
    this.chip = new TextSlot(iconsHelper5("tg-chip", value5));
    this.key = iconsHelper5("tg-key", value5);
    this.name = new TextSlot(iconsHelper5("tg-name", value5));
    this.aka = new TextSlot(iconsHelper5("tg-aka rl-tag", value5));
    const value6 = iconsHelper5("tg-tank", this.inner);
    this.tank = new StyleProperty(iconsHelper5("", value6, "i"), "transform");
    iconsHelper5("tg-point", this.inner);
    this.dry = new ClassFlag(this.root, "is-dry");
    this.hot = new ClassFlag(this.root, "is-free");
    this.roles = [new ClassFlag(this.root, "is-mine"), new ClassFlag(this.root, "is-human"), new ClassFlag(this.root, "is-target")];
  }
  be(role, value4, value5, value6, value7 = "", value8 = "") {
    if (role !== this.role) {
      this.role = role;
      this.fresh = true;
      this.roles.forEach((target, index16) => target.set(role === index16 + 1));
    }
    this.color.set(value4);
    const value9 = this.chip.set(value5);
    const value10 = this.name.set(value6);
    const value11 = this.aka.set(value8);
    if (value7 !== this.keyHtml) {
      this.keyHtml = value7;
      this.key.innerHTML = value7;
    }
    if (value9 || value10 || value11) {
      this.w = measuredWidth(value6, role === 2 ? 84 : 62, role === 2 ? 700 : 900) * (role === 1 ? 27 : 20) + (value5 ? 38 : 0) + (value7 ? 30 : 0) + (value8 ? scriptWidth(value8) * 20 + 6 : 0);
    }
  }
  energy(first, second) {
    this.tank.set(`scaleX(${(Math.round(first * 60) / 60).toFixed(3)})`);
    this.dry.set(first < .12 && !second);
    this.hot.set(second);
  }
  land(value4) {
    if (!value4) {
      this.inner.animate([{
        transform: "translateY(-130%) scale(1.35)",
        opacity: 0
      }, {
        transform: "translateY(6%) scale(1)",
        opacity: 1,
        offset: .65
      }, {
        transform: "none"
      }], {
        duration: 190,
        easing: "cubic-bezier(.3,0,.3,1)"
      });
    }
  }
  place() {
    this.pos.set(this.x, this.y);
  }
}
class PlayerShout {
  root;
  pos;
  vis;
  text;
  inner;
  t = 0;
  constructor(value4) {
    this.root = iconsHelper5("sh", value4);
    this.pos = new ScreenTransform(this.root);
    this.vis = new Visibility(this.root);
    this.vis.set(0);
    this.inner = iconsHelper5("sh-in", this.root);
    this.text = new TextSlot(iconsHelper5("sh-text rl-tag", this.inner));
  }
  say(x, y, z) {
    this.text.set(x);
    this.t = targetLife;
    this.root.style.setProperty("--p", y);
    if (!z) {
      this.inner.animate([{
        transform: "scale(.3) rotate(10deg)"
      }, {
        transform: "scale(1.12) rotate(-5deg)",
        offset: .6
      }, {
        transform: "rotate(-3deg)"
      }], {
        duration: 170,
        easing: "ease-out"
      });
    }
  }
  update(x, y, z, w) {
    if (!(this.t <= 0)) {
      this.t -= x;
      this.vis.set(w && this.t > 0 ? Math.min(1, this.t / .14) : 0);
      this.pos.set(y, z);
    }
  }
  stop() {
    this.t = 0;
    this.vis.set(0);
  }
}
class DirectionArrow {
  root;
  pos;
  vis;
  head;
  label;
  color;
  constructor(first, second) {
    this.root = iconsHelper5(`ar ${second ? "ar-ball" : ""}`, first);
    this.pos = new ScreenTransform(this.root);
    this.vis = new Visibility(this.root);
    this.vis.set(0);
    this.color = new StyleProperty(this.root, "--p");
    const value4 = iconsHelper6("svg", {
      viewBox: "-30 -30 60 60",
      class: "ar-head"
    }, this.root);
    iconsHelper6("path", {
      d: "M14 -15 27 0 14 15 17 0Z"
    }, value4);
    this.head = new StyleProperty(value4, "transform");
    this.label = new TextSlot(iconsHelper5("ar-label", this.root));
    if (second) {
      this.root.insertAdjacentHTML("beforeend", '<svg class="ar-icon" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.8"/><path d="M8 1.2v13.6M1.2 8h13.6M3.4 3.2c2.6 2.6 2.6 7 0 9.6M12.6 3.2c-2.6 2.6-2.6 7 0 9.6"/></svg>');
    }
  }
  set(value4, value5 = 0, value6 = 0, value7 = 0, value8 = "", value9 = "") {
    this.vis.set(value4 ? 1 : 0);
    if (value4) {
      this.pos.set(value5, value6);
      this.head.set(`rotate(${Math.round(value7)}deg)`);
      this.color.set(value8);
      this.label.set(value9);
    }
  }
}
class PlayerIndicators {
  constructor(x, env, field) {
    this.env = env;
    this.field = field;
    for (let index16 = 0; index16 < athleteCount; index16++) {
      this.tags.push(new PlayerTag(x));
    }
    for (let index17 = 0; index17 < athleteCount; index17++) {
      this.shouts.push(new PlayerShout(x));
    }
    for (let index18 = 0; index18 < athleteCount; index18++) {
      this.arrows.push(new DirectionArrow(x, false));
    }
    this.ball = new DirectionArrow(x, true);
  }
  tags = [];
  shouts = [];
  arrows = [];
  ball;
  wasOut = new Array(athleteCount + 1).fill(0);
  marks = Array.from({
    length: athleteCount + 1
  }, () => ({
    on: false,
    x: 0,
    y: 0,
    turn: 0,
    flat: false,
    far: false
  }));
  colors = [];
  target = -1;
  targetFor = 0;
  targetAge = 0;
  aka = new Array(athleteCount).fill("");
  begin(context) {
    this.colors = context.cfg.slots.map((item29, index16) => seatColor(this.env, context.cfg, index16));
    this.clear();
  }
  clear() {
    this.shouts.forEach(item29 => item29.stop());
    this.tags.forEach(item29 => {
      item29.vis.set(0);
      item29.fresh = true;
      item29.on = false;
    });
    this.arrows.forEach(target => target.set(false));
    this.ball.set(false);
    this.wasOut.fill(0);
    this.target = -1;
  }
  rename(first, second) {
    this.aka[first] = second && `aka ${second}`;
  }
  colorOf(value4) {
    return this.colors[value4] ?? "#f4efe6";
  }
  get idle() {
    return this.shouts.every(item29 => item29.t <= 0);
  }
  lift(value4) {
    const tag = this.tags[value4];
    if (tag.on && tag.vis.value > .2) {
      if (tag.role === 1) {
        return 56;
      }
      return 32;
    }
    return 4;
  }
  onEvent(event, scene) {
    if (event.type === "switch" && scene.localAthletes.includes(event.a)) {
      this.tags[event.a].land(this.env.calm);
    } else if (event.type === "callBall" && event.a >= 0 && scene.localAthletes.some(item29 => teamOf(item29) === teamOf(event.a))) {
      const slot = scene.view.athletes[event.a].slot;
      this.shouts[event.a].say((event.k === 1 ? calloutPhrases.callLob : calloutPhrases.call).next(), slot >= 0 ? this.colorOf(slot) : this.env.team[teamOf(event.a)], this.env.calm);
    }
  }
  update(dt, scene) {
    const {
      env,
      field
    } = this;
    const state = scene.view;
    const {
      u: env2
    } = env;
    const settings = env.app.profile.settings;
    const value4 = state.phase !== matchPhases.Intro && state.phase !== matchPhases.GameOver;
    const values2 = localSeatIds(scene);
    const matches = scene.cfg.slots.length > 1;
    this.findTarget(dt, scene, values2, value4);
    for (let index16 = 0; index16 < athleteCount; index16++) {
      const point = this.tags[index16];
      const athlete = state.athletes[index16];
      if (values2.length > 0 && athlete.slot >= 0 && values2.includes(athlete.slot)) {
        point.be(1, this.colorOf(athlete.slot), matches ? `P${athlete.slot + 1}` : "", settings.nameTags ? athleteCaption(scene.cfg, index16) : "", "", settings.nameTags ? this.aka[index16] : "");
        point.energy(athlete.turbo, state.lightsTeam === teamOf(index16));
      } else {
        if (athlete.slot >= 0 && settings.nameTags) {
          point.be(2, this.colorOf(athlete.slot), "", scene.cfg.slots[athlete.slot].name);
        } else {
          if (index16 === this.target) {
            point.be(3, env.team[teamOf(index16)], "", athleteCaption(scene.cfg, index16), actionGlyph(env.app, "pass", playerDevice(env.app, scene, this.targetFor)));
          } else {
            point.be(0, "#f4efe6", "", "");
          }
        }
      }
      point.on = value4 && point.role !== 0 && this.inside(field.head[index16].x, field.head[index16].y) && field.front[index16];
      if (!point.on) {
        point.vis.set(Math.max(0, point.vis.value - dt * 9));
        if (point.vis.value === 0) {
          point.fresh = true;
        }
        continue;
      }
      const value5 = field.head[index16].x;
      const value6 = field.head[index16].y - 8 * env2;
      if (point.fresh) {
        point.x = value5;
        point.y = value6;
        point.fresh = false;
      } else {
        point.x = damp(point.x, value5, 30, dt);
        point.y = damp(point.y, value6, 16, dt);
      }
      point.box.w = Math.max(70, point.w) * env2;
      point.box.h = (point.role === 1 ? 46 : 26) * env2;
      point.box.x = point.x - point.box.w / 2;
      point.box.y = point.y - point.box.h;
    }
    this.spread();
    for (let index17 = 0; index17 < athleteCount; index17++) {
      const point2 = this.tags[index17];
      if (!point2.on) {
        this.shouts[index17].update(dt, field.head[index17].x, field.head[index17].y - 20 * env2, value4 && field.front[index17]);
        continue;
      }
      const value7 = !obscuringActions.has(state.athletes[index17].act) && !(field.ballOn && overlapArea(point2.box, field.ball) > 0) ? point2.role === 2 ? .88 : 1 : .12;
      point2.vis.set(value7 > point2.vis.value ? Math.min(value7, point2.vis.value + dt * 9) : Math.max(value7, point2.vis.value - dt * 12));
      point2.place();
      this.shouts[index17].update(dt, point2.x, point2.y - (point2.role === 1 ? 48 : point2.role === 0 ? 4 : 28) * env2, value4);
    }
    this.edges(dt, scene, values2, value4);
  }
  spread() {
    const values2 = this.tags.filter(item29 => item29.on).sort((left, right) => right.y - left.y);
    for (let index16 = 1; index16 < values2.length; index16++) {
      for (let index17 = 0; index17 < index16; index17++) {
        const value4 = values2[index16];
        const value5 = values2[index17];
        if (overlapArea(value4.box, value5.box) > 0) {
          const value6 = value5.box.y - 2;
          value4.box.y = value6 - value4.box.h;
          value4.y = value6;
        }
      }
    }
  }
  findTarget(x, context, z, w) {
    const state = context.view;
    const value4 = state.ball.mode === ballModes.Held ? state.ball.owner : -1;
    const targetFor = value4 >= 0 ? state.athletes[value4].slot : -1;
    if (!w || targetFor < 0 || !z.includes(targetFor) || obscuringActions.has(state.athletes[value4].act)) {
      this.target = -1;
      return;
    }
    this.targetFor = targetFor;
    const target = previewReceiver(state, context.cfg, value4, state.slots[targetFor]);
    this.targetAge = target === this.target ? 0 : this.targetAge + x;
    if (this.target < 0 || this.targetAge > .07) {
      this.target = target;
      this.targetAge = 0;
    }
  }
  inside(first, second) {
    return first > 0 && first < this.env.w && second > 24 * this.env.u && second < this.env.h + 40 * this.env.u;
  }
  edges(x, context, z, w) {
    const {
      field,
      env
    } = this;
    const state = context.view;
    for (let index16 = 0; index16 < athleteCount; index16++) {
      const slot = state.athletes[index16].slot;
      const value4 = w && slot >= 0 && z.includes(slot);
      const point = field.head[index16];
      const value5 = value4 && !(field.front[index16] && this.inside(point.x, point.y));
      this.wasOut[index16] = value5 ? this.wasOut[index16] + x : 0;
      this.point(this.marks[index16], this.wasOut[index16] > .12, point.x, point.y, field.front[index16]);
    }
    const point2 = field.ballAt;
    const value6 = w && !(field.ballOn && point2.x > -10 && point2.x < env.w + 10 && point2.y > -10 && point2.y < env.h + 10);
    this.wasOut[athleteCount] = value6 ? this.wasOut[athleteCount] + x : 0;
    this.point(this.marks[athleteCount], this.wasOut[athleteCount] > .12, point2.x, point2.y, field.ballOn);
    this.lineUp();
    this.marks.forEach((point3, index17) => {
      const target = index17 < athleteCount ? this.arrows[index17] : this.ball;
      if (!point3.on) {
        target.set(false);
        return;
      }
      const value7 = index17 < athleteCount ? state.athletes[index17].slot : -1;
      target.set(true, point3.x, point3.y, point3.turn, value7 < 0 ? "#f4efe6" : this.colorOf(value7), value7 < 0 ? "" : context.cfg.slots.length > 1 ? `P${value7 + 1}` : "YOU");
    });
  }
  point(point, on, value4, value5, value6) {
    point.on = on;
    if (!on) {
      return;
    }
    const {
      w: env,
      h: env2,
      u: env3,
      left,
      right
    } = this.env;
    const ratio = env / 2;
    const ratio2 = env2 / 2;
    let result2 = value4 - ratio;
    let result3 = value5 - ratio2;
    if (!value6) {
      result2 = -result2;
      result3 = Math.abs(result3) + 1;
    }
    const value7 = left + 6 * env3;
    const value8 = right - 6 * env3;
    const value9 = 150 * env3;
    const value10 = env2 - 64 * env3;
    const value11 = result2 > 0 ? (value8 - ratio) / result2 : result2 < 0 ? (value7 - ratio) / result2 : 1e9;
    const value12 = result3 > 0 ? (value10 - ratio2) / result3 : result3 < 0 ? (value9 - ratio2) / result3 : 1e9;
    const minValue = Math.min(value11, value12);
    point.x = ratio + result2 * minValue;
    point.y = ratio2 + result3 * minValue;
    point.turn = Math.atan2(result3, result2) * 180 / Math.PI;
    point.flat = value12 < value11;
    point.far = point.flat ? result3 > 0 : result2 > 0;
  }
  lineUp() {
    let result2 = 0;
    for (const mark of this.marks) {
      if (mark.on) {
        result2++;
      }
    }
    if (result2 < 2) {
      return;
    }
    const {
      u: env,
      h: env2,
      left,
      right
    } = this.env;
    for (let index16 = 0; index16 < 4; index16++) {
      const matches = index16 > 1;
      const value4 = matches ? "x" : "y";
      const value5 = (matches ? 62 : 44) * env;
      const values2 = this.marks.filter(item30 => item30.on && item30.flat === matches && item30.far === (index16 % 2 === 1)).sort((left2, right2) => left2[value4] - right2[value4]);
      if (values2.length < 2) {
        continue;
      }
      const ratio = (values2[0][value4] + values2[values2.length - 1][value4]) / 2;
      for (let index17 = 1; index17 < values2.length; index17++) {
        values2[index17][value4] = Math.max(values2[index17][value4], values2[index17 - 1][value4] + value5);
      }
      const value6 = matches ? left + 20 * env : 150 * env;
      const value7 = matches ? right - 20 * env : env2 - 64 * env;
      const ratio2 = (values2[values2.length - 1][value4] - values2[0][value4]) / 2;
      const value8 = Math.min(Math.max(ratio, value6 + ratio2), value7 - ratio2) - (values2[0][value4] + ratio2);
      for (const item29 of values2) {
        item29[value4] += value8;
      }
    }
  }
}

export { PlayerIndicators }
