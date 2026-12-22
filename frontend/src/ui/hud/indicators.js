// Indicators and teaching prompts. See issues 092.

import { athleteActions, athleteCount, attackSign, ballModes, courtDimensions, matchPhases, teamOf, teamSize } from '../../catalog/rules.js'
import { iconsHelper5, iconsHelper6 } from '../icons.js'
import { ScoreController1, ScoreController2, ScoreController3, ScoreController4, ScoreController5, scoreHelper10, scoreHelper11, scoreHelper12, scoreHelper13, scoreHelper21, scoreHelper29, scoreHelper38, scoreHelper46 } from './score.js'
import { calloutsSettings4 } from './callouts.js'
import { damp, lengthXZ } from '../../match/math.js'
import { previewReceiver } from '../../match/actions/pass.js'
import { specialActive } from '../../match/context.js'
import { tricks } from '../../catalog/moves.js'

const indicatorsObject1 = new Set([athleteActions.Shot, athleteActions.Layup, athleteActions.Dunk, athleteActions.Oop, athleteActions.Block]);
const indicatorsLimit1 = 1.1;
class IndicatorsController1 {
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
    this.pos = new ScoreController4(this.root);
    this.vis = new ScoreController5(this.root);
    this.vis.set(0);
    this.color = new ScoreController3(this.root, "--p");
    this.inner = iconsHelper5("tg-in", this.root);
    const value5 = iconsHelper5("tg-row", this.inner);
    this.chip = new ScoreController1(iconsHelper5("tg-chip", value5));
    this.key = iconsHelper5("tg-key", value5);
    this.name = new ScoreController1(iconsHelper5("tg-name", value5));
    this.aka = new ScoreController1(iconsHelper5("tg-aka rl-tag", value5));
    const value6 = iconsHelper5("tg-tank", this.inner);
    this.tank = new ScoreController3(iconsHelper5("", value6, "i"), "transform");
    iconsHelper5("tg-point", this.inner);
    this.dry = new ScoreController2(this.root, "is-dry");
    this.hot = new ScoreController2(this.root, "is-free");
    this.roles = [new ScoreController2(this.root, "is-mine"), new ScoreController2(this.root, "is-human"), new ScoreController2(this.root, "is-target")];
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
      this.w = scoreHelper38(value6, role === 2 ? 84 : 62, role === 2 ? 700 : 900) * (role === 1 ? 27 : 20) + (value5 ? 38 : 0) + (value7 ? 30 : 0) + (value8 ? scoreHelper29(value8) * 20 + 6 : 0);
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
class IndicatorsController2 {
  root;
  pos;
  vis;
  text;
  inner;
  t = 0;
  constructor(value4) {
    this.root = iconsHelper5("sh", value4);
    this.pos = new ScoreController4(this.root);
    this.vis = new ScoreController5(this.root);
    this.vis.set(0);
    this.inner = iconsHelper5("sh-in", this.root);
    this.text = new ScoreController1(iconsHelper5("sh-text rl-tag", this.inner));
  }
  say(x, y, z) {
    this.text.set(x);
    this.t = indicatorsLimit1;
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
class IndicatorsController3 {
  root;
  pos;
  vis;
  head;
  label;
  color;
  constructor(first, second) {
    this.root = iconsHelper5(`ar ${second ? "ar-ball" : ""}`, first);
    this.pos = new ScoreController4(this.root);
    this.vis = new ScoreController5(this.root);
    this.vis.set(0);
    this.color = new ScoreController3(this.root, "--p");
    const value4 = iconsHelper6("svg", {
      viewBox: "-30 -30 60 60",
      class: "ar-head"
    }, this.root);
    iconsHelper6("path", {
      d: "M14 -15 27 0 14 15 17 0Z"
    }, value4);
    this.head = new ScoreController3(value4, "transform");
    this.label = new ScoreController1(iconsHelper5("ar-label", this.root));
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
class IndicatorsController4 {
  constructor(x, env, field) {
    this.env = env;
    this.field = field;
    for (let index16 = 0; index16 < athleteCount; index16++) {
      this.tags.push(new IndicatorsController1(x));
    }
    for (let index17 = 0; index17 < athleteCount; index17++) {
      this.shouts.push(new IndicatorsController2(x));
    }
    for (let index18 = 0; index18 < athleteCount; index18++) {
      this.arrows.push(new IndicatorsController3(x, false));
    }
    this.ball = new IndicatorsController3(x, true);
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
    this.colors = context.cfg.slots.map((item29, index16) => scoreHelper12(this.env, context.cfg, index16));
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
  onEvent(event, second) {
    if (event.type === "switch" && second.localAthletes.includes(event.a)) {
      this.tags[event.a].land(this.env.calm);
    } else if (event.type === "callBall" && event.a >= 0 && second.localAthletes.some(item29 => teamOf(item29) === teamOf(event.a))) {
      const slot = second.view.athletes[event.a].slot;
      this.shouts[event.a].say((event.k === 1 ? calloutsSettings4.callLob : calloutsSettings4.call).next(), slot >= 0 ? this.colorOf(slot) : this.env.team[teamOf(event.a)], this.env.calm);
    }
  }
  update(first, context) {
    const {
      env,
      field
    } = this;
    const state = context.view;
    const {
      u: env2
    } = env;
    const settings = env.app.profile.settings;
    const value4 = state.phase !== matchPhases.Intro && state.phase !== matchPhases.GameOver;
    const values2 = scoreHelper11(context);
    const matches = context.cfg.slots.length > 1;
    this.findTarget(first, context, values2, value4);
    for (let index16 = 0; index16 < athleteCount; index16++) {
      const point = this.tags[index16];
      const athlete = state.athletes[index16];
      if (values2.length > 0 && athlete.slot >= 0 && values2.includes(athlete.slot)) {
        point.be(1, this.colorOf(athlete.slot), matches ? `P${athlete.slot + 1}` : "", settings.nameTags ? scoreHelper13(context.cfg, index16) : "", "", settings.nameTags ? this.aka[index16] : "");
        point.energy(athlete.turbo, state.lightsTeam === teamOf(index16));
      } else {
        if (athlete.slot >= 0 && settings.nameTags) {
          point.be(2, this.colorOf(athlete.slot), "", context.cfg.slots[athlete.slot].name);
        } else {
          if (index16 === this.target) {
            point.be(3, env.team[teamOf(index16)], "", scoreHelper13(context.cfg, index16), scoreHelper21(env.app, "pass", scoreHelper10(env.app, context, this.targetFor)));
          } else {
            point.be(0, "#f4efe6", "", "");
          }
        }
      }
      point.on = value4 && point.role !== 0 && this.inside(field.head[index16].x, field.head[index16].y) && field.front[index16];
      if (!point.on) {
        point.vis.set(Math.max(0, point.vis.value - first * 9));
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
        point.x = damp(point.x, value5, 30, first);
        point.y = damp(point.y, value6, 16, first);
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
        this.shouts[index17].update(first, field.head[index17].x, field.head[index17].y - 20 * env2, value4 && field.front[index17]);
        continue;
      }
      const value7 = !indicatorsObject1.has(state.athletes[index17].act) && !(field.ballOn && scoreHelper46(point2.box, field.ball) > 0) ? point2.role === 2 ? .88 : 1 : .12;
      point2.vis.set(value7 > point2.vis.value ? Math.min(value7, point2.vis.value + first * 9) : Math.max(value7, point2.vis.value - first * 12));
      point2.place();
      this.shouts[index17].update(first, point2.x, point2.y - (point2.role === 1 ? 48 : point2.role === 0 ? 4 : 28) * env2, value4);
    }
    this.edges(first, context, values2, value4);
  }
  spread() {
    const values2 = this.tags.filter(item29 => item29.on).sort((left, right) => right.y - left.y);
    for (let index16 = 1; index16 < values2.length; index16++) {
      for (let index17 = 0; index17 < index16; index17++) {
        const value4 = values2[index16];
        const value5 = values2[index17];
        if (scoreHelper46(value4.box, value5.box) > 0) {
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
    if (!w || targetFor < 0 || !z.includes(targetFor) || indicatorsObject1.has(state.athletes[value4].act)) {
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
const indicatorsSettings1 = {
  tip: value => value.v.view.phase === matchPhases.TipOff,
  ball: value => value.ball,
  mates: value => value.mates,
  shot: value => value.shot || value.loose,
  them: value => value.theirs,
  dark: value => value.theirs && (value.v.view.lightsTeam === 1 - value.team || value.v.view.powTeam === 1 - value.team),
  play: value => value.v.view.phase === matchPhases.Live,
  tube: value => value.v.view.phase === matchPhases.Live && !specialActive(value.v.view) && value.v.view.volt[value.team] < .99,
  done: value => value.v.view.phase === matchPhases.Scored
};
const indicatorsTable1 = [{
  id: "tip",
  about: "tip",
  keys: ["shoot"],
  text: "Jump when the ball is at its highest",
  need: 2,
  when: value => value.v.view.phase === matchPhases.TipOff,
  did: (event, second) => event.type === "tip" && event.a === second
}, {
  id: "run",
  about: "play",
  keys: ["turbo"],
  text: "Hold it to run faster",
  need: 2,
  when: value => !value.me.sprinting && value.me.turbo > .5 && lengthXZ(value.me.vx, value.me.vz) > 3
}, {
  id: "lights",
  about: "ball",
  keys: ["lights"],
  text: "Your tube is full. Fire your special",
  need: 1,
  when: value => value.ball && value.v.view.volt[value.team] >= .999 && !specialActive(value.v.view),
  did: (event, second) => (event.type === "lightsOut" || event.type === "special") && event.k === teamOf(second)
}, {
  id: "next",
  about: "tube",
  keys: ["next"],
  text: "Pick another special. There are five",
  need: 1,
  when: value => value.v.view.volt[value.team] > .45 && value.v.view.volt[value.team] < .95 && !specialActive(value.v.view),
  did: (event, second) => event.type === "pick" && event.a === second
}, {
  id: "charge",
  about: "play",
  keys: [],
  text: "The flicker in the tube is yours once you score",
  need: 3,
  when: value => value.v.view.charge[value.team] > .08,
  did: event => event.type === "chargeBank"
}, {
  id: "dunk",
  about: "ball",
  keys: ["turbo", "shoot"],
  text: "Run at the rim and take off",
  need: 2,
  when: value => value.ball && value.rim < 5.2 && value.rim > 2 && value.guard > 1 && value.me.turbo > .2,
  did: (event, second) => (event.type === "dunk" || event.type === "oop") && event.a === second
}, {
  id: "shoot",
  about: "ball",
  keys: ["shoot"],
  text: "Hold. Let go at the top of the jump",
  need: 3,
  when: value => value.ball && value.rim < 8.4 && value.guard > 1.6 && value.held > .8,
  did: (event, second) => event.type === "release" && event.a === second && event.k <= 1
}, {
  id: "fake",
  about: "ball",
  keys: ["shoot"],
  text: "Just a tap: they jump, you stay",
  need: 2,
  when: value => value.ball && value.guard < 1.8 && value.rim < 7.5 && value.held > .8 && lengthXZ(value.me.vx, value.me.vz) < 2.5,
  did: (event, second) => event.type === "pump" && event.a === second
}, {
  id: "trick",
  about: "ball",
  keys: ["trick"],
  text: "and a direction. Lose your defender",
  need: 4,
  when: value => value.ball && value.guard < 2.6,
  did: (event, second) => event.type === "trick" && event.a === second
}, {
  id: "chain",
  about: "ball",
  keys: ["trick"],
  text: "again, another way. Mixing pays more",
  need: 2,
  when: value => value.ball && value.me.chain === 1 && value.me.act === athleteActions.Trick,
  did: (event, second) => event.type === "trick" && event.a === second && event.v >= 3
}, {
  id: "big",
  about: "ball",
  keys: ["turbo", "trick"],
  text: "Same trick, bigger. Costs turbo",
  need: 2,
  when: value => value.ball && value.guard < 2.6 && value.me.turbo > .4,
  did: (event, second) => event.type === "ankles" && event.a === second
}, {
  id: "lob",
  about: "ball",
  keys: ["lob"],
  text: "Throw it up, someone is at the rim",
  need: 1,
  when: value => value.ball && value.up,
  did: (event, second) => event.type === "lob" && event.a === second
}, {
  id: "pass",
  about: "ball",
  keys: ["pass"],
  text: "Goes where you point",
  need: 3,
  when: value => value.ball && value.held > 3.5,
  did: (event, second) => event.type === "pass" && event.a === second
}, {
  id: "back",
  about: "ball",
  keys: ["trick"],
  text: "and away from the rim. Step back, then shoot",
  need: 2,
  when: value => value.ball && value.guard < 1.7 && value.rim < 7 && value.rim > 4.2,
  did: (event, second) => event.type === "trick" && event.a === second && tricks[event.k]?.dir === "back"
}, {
  id: "shield",
  about: "ball",
  keys: ["stance"],
  text: "Shield it with your back",
  need: 2,
  when: value => value.ball && value.guard < 1.2
}, {
  id: "call",
  about: "mates",
  keys: ["pass"],
  text: "Call for it",
  need: 2,
  when: value => value.mates && value.guard > 1.8,
  did: (event, second) => event.type === "callBall" && event.a === second && event.k === 0
}, {
  id: "cut",
  about: "mates",
  keys: ["lob"],
  text: "Cut to the rim and ask for the lob",
  need: 1,
  when: value => value.mates && value.rim < 6 && value.guard > 1.5,
  did: (event, second) => event.type === "callBall" && event.a === second && event.k === 1
}, {
  id: "board",
  about: "shot",
  keys: ["shoot"],
  text: "Go up for the rebound",
  need: 2,
  when: value => value.shot && Math.min(value.rim, value.home) < 5,
  did: (event, second) => event.type === "rebound" && event.a === second
}, {
  id: "block",
  about: "them",
  keys: ["shoot"],
  text: "Jump with the shot, not after it",
  need: 2,
  when: value => value.handler < 2.6 && value.home < 5,
  did: (event, second) => event.type === "block" && event.a === second
}, {
  id: "steal",
  about: "them",
  keys: ["trick"],
  text: "Reach for it. Miss and they're gone",
  need: 3,
  when: value => value.handler < 1.9,
  did: (event, second) => (event.type === "steal" || event.type === "stealMiss") && event.a === second
}, {
  id: "stance",
  about: "them",
  keys: ["stance"],
  text: "Get low, stay in front",
  need: 2,
  when: value => value.handler < 4 && value.handler > 1.2 || value.pause
}, {
  id: "switch",
  about: "them",
  keys: ["pass"],
  text: "Switch to whoever can stop it",
  need: 3,
  when: value => value.handler > 6 && value.handler < 99 && !value.locked,
  did: (event, second) => event.type === "switch" && event.a === second
}, {
  id: "shove",
  about: "them",
  keys: ["lob"],
  text: "Shove. It's legal here",
  need: 1,
  when: value => value.handler < 1.5,
  did: (event, second) => event.type === "shove" && event.a === second
}, {
  id: "dark",
  about: "dark",
  keys: [],
  text: "They killed the lights. Take the ball and they come back on",
  need: 2,
  when: value => value.theirs && value.v.view.lightsTeam === 1 - value.team
}, {
  id: "emote",
  about: "done",
  keys: ["emote"],
  text: "Tell them about it",
  need: 1,
  when: value => value.v.view.phase === matchPhases.Scored && value.v.view.scorer === value.me.id,
  did: (event, second) => event.type === "emote" && event.a === second
}];
const indicatorsText1 = "rimlight.hud.learned";
const indicatorsLimit2 = 2.6;
const indicatorsLimit3 = 7;
const indicatorsLimit4 = 2;
const indicatorsLimit5 = 3;
const indicatorsLimit6 = 3;
let IndicatorsController5 = class {
  root;
  who;
  keys;
  text;
  on;
  color = "";
  hint = null;
  t = 0;
  side = false;
  seen = false;
  html = "";
  constructor(value4) {
    this.root = iconsHelper5("hn", value4);
    this.who = new ScoreController1(iconsHelper5("hn-who", this.root));
    this.keys = iconsHelper5("hn-keys", this.root);
    this.text = new ScoreController1(iconsHelper5("hn-text", this.root));
    this.on = new ScoreController2(this.root, "on");
  }
  show(hint, second) {
    this.on.set(hint !== null);
    this.hint = hint;
    if (hint) {
      this.t = 0;
      this.seen = false;
      this.text.set(hint.text);
      this.press(second);
    }
  }
  press(value4) {
    if (value4 !== this.html) {
      this.html = value4;
      this.keys.innerHTML = value4;
    }
  }
  belongs(first, color) {
    this.who.set(first);
    if (color !== this.color) {
      this.color = color;
      this.root.style.setProperty("--p", color);
    }
  }
};
class IndicatorsController6 {
  constructor(slab, has) {
    this.slab = slab;
    this.has = has;
  }
  slot = -1;
  wait = 1;
  held = 0;
  stance = 0;
  ran = 0;
  rest = 0;
  clear() {
    this.slab.show(null, "");
    this.held = 0;
  }
  learn(record) {
    const {
      known
    } = this.has;
    if ((known[record.id] ?? 0) >= record.need) {
      return false;
    }
    known[record.id] = (known[record.id] ?? 0) + 1;
    if (this.slab.hint === record && known[record.id] >= record.need) {
      this.slab.show(null, "");
    }
    return true;
  }
  open(record) {
    return (this.has.known[record.id] ?? 0) < record.need && (this.has.shown[record.id] ?? 0) < indicatorsLimit5;
  }
}
class IndicatorsController7 {
  constructor(first, env) {
    this.env = env;
    const value4 = iconsHelper5("hn-box", first);
    this.pupils = Array.from({
      length: indicatorsLimit6
    }, () => new IndicatorsController6(new IndicatorsController5(value4), this.host));
    this.mute = new ScoreController2(value4, "is-mute");
  }
  pupils;
  mute;
  host = indicatorsHelper1();
  guests = new Map();
  dirty = false;
  begin() {
    this.clear();
    for (const pupil of this.pupils) {
      pupil.wait = 1;
      pupil.slot = -1;
    }
  }
  clear() {
    for (const pupil of this.pupils) {
      pupil.clear();
    }
    this.save();
  }
  get idle() {
    return this.pupils.every(item29 => !item29.slab.hint);
  }
  seat(context) {
    const {
      app
    } = this.env;
    if (!app.profile.settings.hints || app.match?.mode === "tutorial") {
      return 0;
    }
    const values2 = scoreHelper11(context);
    const value4 = values2.length > indicatorsLimit6 ? 0 : values2.length;
    for (let index16 = 0; index16 < indicatorsLimit6; index16++) {
      const lookup2 = this.pupils[index16];
      const value5 = index16 < value4 ? values2[index16] : -1;
      if (value5 !== lookup2.slot) {
        lookup2.clear();
        lookup2.slot = value5;
        if (!(value5 < 0)) {
          lookup2.has = index16 ? this.guest(scoreHelper10(app, context, value5).id) : this.host;
          lookup2.slab.belongs(value4 > 1 ? `P${value5 + 1}` : "", value4 > 1 ? scoreHelper12(this.env, context.cfg, value5) : "");
        }
      }
    }
    return value4;
  }
  guest(value4) {
    let result2 = this.guests.get(value4);
    if (!result2) {
      this.guests.set(value4, result2 = {
        known: {},
        shown: {}
      });
    }
    return result2;
  }
  onEvent(event, second) {
    const value4 = this.seat(second);
    for (let index16 = 0; index16 < value4; index16++) {
      const pupil = this.pupils[index16];
      if (event.type === "switch" && event.k !== pupil.slot || second.view.slots[pupil.slot].live === 0) {
        continue;
      }
      const value5 = event.type === "switch" ? event.a : second.view.slots[pupil.slot].athlete;
      for (const item29 of indicatorsTable1) {
        if (item29.did?.(event, value5)) {
          this.dirty = pupil.learn(item29) || this.dirty;
        }
      }
    }
  }
  update(x, y, z) {
    const value4 = this.seat(y);
    if (!value4) {
      if (!this.idle) {
        this.clear();
      }
      return;
    }
    this.mute.set(z);
    if (!z) {
      for (let index16 = 0; index16 < value4; index16++) {
        this.teach(this.pupils[index16], x, y);
      }
    }
  }
  teach(x, y, z) {
    const state = z.view;
    const athlete = state.athletes[state.slots[x.slot].athlete];
    const slab = x.slab;
    if (state.slots[x.slot].live === 0) {
      if (slab.hint) {
        slab.show(null, "");
      }
      x.wait = 1;
      return;
    }
    x.held = state.ball.owner === athlete.id && state.phase === matchPhases.Live ? x.held + y : 0;
    if (athlete.stance) {
      x.stance += y;
      if (x.stance > .8) {
        x.stance = 0;
        this.did(x, x.held > 0 ? "shield" : "stance");
      }
    }
    if (athlete.sprinting) {
      x.ran += y;
      if (x.ran > 1) {
        x.ran = 0;
        this.did(x, "run");
      }
    }
    slab.t += y;
    if (slab.hint && !slab.seen && slab.t > indicatorsLimit4) {
      slab.seen = true;
      x.has.shown[slab.hint.id] = (x.has.shown[slab.hint.id] ?? 0) + 1;
      this.dirty = true;
    }
    x.rest = Math.max(0, x.rest - y);
    x.wait -= y;
    if (x.wait > 0) {
      return;
    }
    x.wait = .2;
    const value4 = this.look(z, athlete, x);
    if (slab.hint) {
      slab.press(this.keys(slab.hint, z, x.slot));
      const matches = slab.side !== value4.theirs;
      const enabled2 = !indicatorsSettings1[slab.hint.about](value4);
      if (slab.t > indicatorsLimit3 || enabled2 && matches || slab.t > indicatorsLimit2 && (enabled2 || !slab.hint.when(value4))) {
        slab.show(null, "");
        x.rest = 1.2;
      }
      return;
    }
    if (x.rest > 0 || state.phase === matchPhases.Intro || state.phase === matchPhases.GameOver) {
      return;
    }
    const value5 = indicatorsTable1.find(item29 => x.open(item29) && item29.when(value4));
    if (value5) {
      slab.show(value5, this.keys(value5, z, x.slot));
      slab.side = value4.theirs;
    }
  }
  did(first, second) {
    this.dirty = first.learn(indicatorsTable1.find(record => record.id === second)) || this.dirty;
  }
  keys(x, y, z) {
    const value4 = scoreHelper10(this.env.app, y, z);
    return x.keys.map(item29 => scoreHelper21(this.env.app, item29, value4)).join("<i>+</i>");
  }
  look(context, me, z) {
    const state = context.view;
    const team = teamOf(me.id);
    const ball = state.ball;
    const matches = state.phase === matchPhases.Live;
    let guard = 99;
    let up = false;
    for (let index16 = 0; index16 < athleteCount; index16++) {
      const point = state.athletes[index16];
      if (teamOf(index16) !== team) {
        guard = Math.min(guard, lengthXZ(point.x - me.x, point.z - me.z));
      } else {
        if (index16 !== me.id && lengthXZ(point.x - attackSign(team) * courtDimensions.hoopX, point.z) < 2.6) {
          up = true;
        }
      }
    }
    const value4 = ball.mode === ballModes.Held ? ball.owner : -1;
    const pause = (state.phase === matchPhases.Scored || state.phase === matchPhases.Inbound) && (state.phase === matchPhases.Scored && !context.cfg.rules.makeItTakeIt ? 1 - state.poss : state.poss) !== team;
    const point2 = value4 >= 0 && teamOf(value4) !== team ? state.athletes[value4] : null;
    return {
      me,
      team,
      v: context,
      up,
      guard,
      held: z.held,
      ball: matches && value4 === me.id,
      mates: matches && value4 >= 0 && value4 !== me.id && teamOf(value4) === team,
      loose: matches && ball.mode === ballModes.Loose,
      shot: matches && ball.mode === ballModes.Shot,
      rim: lengthXZ(me.x - attackSign(team) * courtDimensions.hoopX, me.z),
      home: lengthXZ(me.x + attackSign(team) * courtDimensions.hoopX, me.z),
      handler: matches && point2 ? lengthXZ(point2.x - me.x, point2.z - me.z) : 99,
      theirs: matches ? point2 !== null : pause,
      pause,
      locked: (value5 => value5 === 1 ? context.cfg.slots[z.slot].lock : value5 >= teamSize)(context.cfg.slots.filter(item29 => item29.team === team).length)
    };
  }
  save() {
    if (this.dirty) {
      this.dirty = false;
      try {
        localStorage.setItem(indicatorsText1, JSON.stringify(this.host));
      } catch {}
    }
  }
}
function indicatorsHelper1() {
  const apply = value2 => {
    const options2 = {};
    if (value2 && typeof value2 == "object") {
      for (const item of indicatorsTable1) {
        const value3 = value2[item.id];
        if (typeof value3 == "number" && value3 > 0) {
          options2[item.id] = Math.min(99, value3);
        }
      }
    }
    return options2;
  };
  try {
    const value = JSON.parse(localStorage.getItem(indicatorsText1) ?? "{}");
    return {
      known: apply(value?.known),
      shown: apply(value?.shown)
    };
  } catch {
    return {
      known: {},
      shown: {}
    };
  }
}

export { IndicatorsController4, IndicatorsController7 }
