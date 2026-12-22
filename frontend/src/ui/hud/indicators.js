// Indicators and teaching prompts. See issues 092.

import { athleteActions, athleteCount, ballModes, matchPhases, teamOf } from '../../catalog/rules.js'
import { htmlElement, svgElement } from '../shared/elements.js'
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
    this.root = htmlElement("tg", value4);
    this.pos = new ScreenTransform(this.root);
    this.vis = new Visibility(this.root);
    this.vis.set(0);
    this.color = new StyleProperty(this.root, "--p");
    this.inner = htmlElement("tg-in", this.root);
    const value5 = htmlElement("tg-row", this.inner);
    this.chip = new TextSlot(htmlElement("tg-chip", value5));
    this.key = htmlElement("tg-key", value5);
    this.name = new TextSlot(htmlElement("tg-name", value5));
    this.aka = new TextSlot(htmlElement("tg-aka rl-tag", value5));
    const value6 = htmlElement("tg-tank", this.inner);
    this.tank = new StyleProperty(htmlElement("", value6, "i"), "transform");
    htmlElement("tg-point", this.inner);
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
    this.root = htmlElement("sh", value4);
    this.pos = new ScreenTransform(this.root);
    this.vis = new Visibility(this.root);
    this.vis.set(0);
    this.inner = htmlElement("sh-in", this.root);
    this.text = new TextSlot(htmlElement("sh-text rl-tag", this.inner));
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
    this.root = htmlElement(`ar ${second ? "ar-ball" : ""}`, first);
    this.pos = new ScreenTransform(this.root);
    this.vis = new Visibility(this.root);
    this.vis.set(0);
    this.color = new StyleProperty(this.root, "--p");
    const value4 = svgElement("svg", {
      viewBox: "-30 -30 60 60",
      class: "ar-head"
    }, this.root);
    svgElement("path", {
      d: "M14 -15 27 0 14 15 17 0Z"
    }, value4);
    this.head = new StyleProperty(value4, "transform");
    this.label = new TextSlot(htmlElement("ar-label", this.root));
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
// Separate overhead tags and dim them over the ball or during aerial actions, switch pass targets once the candidate differs for over 70 ms and show arrows only after more than 120 ms offscreen.
class PlayerIndicators {
  constructor(parent, hud, projection) {
    this.env = hud;
    this.field = projection;
    for (let index16 = 0; index16 < athleteCount; index16++) {
      this.tags.push(new PlayerTag(parent));
    }
    for (let index17 = 0; index17 < athleteCount; index17++) {
      this.shouts.push(new PlayerShout(parent));
    }
    for (let index18 = 0; index18 < athleteCount; index18++) {
      this.arrows.push(new DirectionArrow(parent, false));
    }
    this.ball = new DirectionArrow(parent, true);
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
  begin(frame) {
    this.colors = frame.cfg.slots.map((item26, index16) => seatColor(this.env, frame.cfg, index16));
    this.clear();
  }
  clear() {
    this.shouts.forEach(item26 => item26.stop());
    this.tags.forEach(item26 => {
      item26.vis.set(0);
      item26.fresh = true;
      item26.on = false;
    });
    this.arrows.forEach(target => target.set(false));
    this.ball.set(false);
    this.wasOut.fill(0);
    this.target = -1;
  }
  rename(athleteIndex, alias) {
    this.aka[athleteIndex] = alias && `aka ${alias}`;
  }
  colorOf(slotIndex) {
    return this.colors[slotIndex] ?? "#f4efe6";
  }
  get idle() {
    return this.shouts.every(item26 => item26.t <= 0);
  }
  lift(athleteIndex) {
    const tag = this.tags[athleteIndex];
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
    } else if (event.type === "callBall" && event.a >= 0 && scene.localAthletes.some(item26 => teamOf(item26) === teamOf(event.a))) {
      const slot = scene.view.athletes[event.a].slot;
      this.shouts[event.a].say((event.k === 1 ? calloutPhrases.callLob : calloutPhrases.call).next(), slot >= 0 ? this.colorOf(slot) : this.env.team[teamOf(event.a)], this.env.calm);
    }
  }
  update(dt, scene) {
    const {
      env: hud,
      field: projection
    } = this;
    const state = scene.view;
    const {
      u: hudScale
    } = hud;
    const settings = hud.app.profile.settings;
    const showIndicators = state.phase !== matchPhases.Intro && state.phase !== matchPhases.GameOver;
    const localSlots = localSeatIds(scene);
    const showSlotNumbers = scene.cfg.slots.length > 1;
    this.findTarget(dt, scene, localSlots, showIndicators);
    for (let index16 = 0; index16 < athleteCount; index16++) {
      const point = this.tags[index16];
      const athlete = state.athletes[index16];
      if (localSlots.length > 0 && athlete.slot >= 0 && localSlots.includes(athlete.slot)) {
        point.be(1, this.colorOf(athlete.slot), showSlotNumbers ? `P${athlete.slot + 1}` : "", settings.nameTags ? athleteCaption(scene.cfg, index16) : "", "", settings.nameTags ? this.aka[index16] : "");
        point.energy(athlete.turbo, state.lightsTeam === teamOf(index16));
      } else {
        if (athlete.slot >= 0 && settings.nameTags) {
          point.be(2, this.colorOf(athlete.slot), "", scene.cfg.slots[athlete.slot].name);
        } else {
          if (index16 === this.target) {
            point.be(3, hud.team[teamOf(index16)], "", athleteCaption(scene.cfg, index16), actionGlyph(hud.app, "pass", playerDevice(hud.app, scene, this.targetFor)));
          } else {
            point.be(0, "#f4efe6", "", "");
          }
        }
      }
      point.on = showIndicators && point.role !== 0 && this.inside(projection.head[index16].x, projection.head[index16].y) && projection.front[index16];
      if (!point.on) {
        point.vis.set(Math.max(0, point.vis.value - dt * 9));
        if (point.vis.value === 0) {
          point.fresh = true;
        }
        continue;
      }
      const value4 = projection.head[index16].x;
      const value5 = projection.head[index16].y - 8 * hudScale;
      if (point.fresh) {
        point.x = value4;
        point.y = value5;
        point.fresh = false;
      } else {
        point.x = damp(point.x, value4, 30, dt);
        point.y = damp(point.y, value5, 16, dt);
      }
      point.box.w = Math.max(70, point.w) * hudScale;
      point.box.h = (point.role === 1 ? 46 : 26) * hudScale;
      point.box.x = point.x - point.box.w / 2;
      point.box.y = point.y - point.box.h;
    }
    this.spread();
    for (let index17 = 0; index17 < athleteCount; index17++) {
      const point2 = this.tags[index17];
      if (!point2.on) {
        this.shouts[index17].update(dt, projection.head[index17].x, projection.head[index17].y - 20 * hudScale, showIndicators && projection.front[index17]);
        continue;
      }
      const value6 = !obscuringActions.has(state.athletes[index17].act) && !(projection.ballOn && overlapArea(point2.box, projection.ball) > 0) ? point2.role === 2 ? .88 : 1 : .12;
      point2.vis.set(value6 > point2.vis.value ? Math.min(value6, point2.vis.value + dt * 9) : Math.max(value6, point2.vis.value - dt * 12));
      point2.place();
      this.shouts[index17].update(dt, point2.x, point2.y - (point2.role === 1 ? 48 : point2.role === 0 ? 4 : 28) * hudScale, showIndicators);
    }
    this.edges(dt, scene, localSlots, showIndicators);
  }
  spread() {
    const tagsBottomFirst = this.tags.filter(item26 => item26.on).sort((left, right) => right.y - left.y);
    for (let index16 = 1; index16 < tagsBottomFirst.length; index16++) {
      for (let index17 = 0; index17 < index16; index17++) {
        const value4 = tagsBottomFirst[index16];
        const value5 = tagsBottomFirst[index17];
        if (overlapArea(value4.box, value5.box) > 0) {
          const value6 = value5.box.y - 2;
          value4.box.y = value6 - value4.box.h;
          value4.y = value6;
        }
      }
    }
  }
  findTarget(deltaSeconds, frame, localSlots, showIndicators) {
    const state = frame.view;
    const holderIndex = state.ball.mode === ballModes.Held ? state.ball.owner : -1;
    const holderSlot = holderIndex >= 0 ? state.athletes[holderIndex].slot : -1;
    if (!showIndicators || holderSlot < 0 || !localSlots.includes(holderSlot) || obscuringActions.has(state.athletes[holderIndex].act)) {
      this.target = -1;
      return;
    }
    this.targetFor = holderSlot;
    const candidateIndex = previewReceiver(state, frame.cfg, holderIndex, state.slots[holderSlot]);
    this.targetAge = candidateIndex === this.target ? 0 : this.targetAge + deltaSeconds;
    if (this.target < 0 || this.targetAge > .07) {
      this.target = candidateIndex;
      this.targetAge = 0;
    }
  }
  inside(x, y) {
    return x > 0 && x < this.env.w && y > 24 * this.env.u && y < this.env.h + 40 * this.env.u;
  }
  edges(deltaSeconds, frame, localSlots, showIndicators) {
    const {
      field: projection,
      env: hud
    } = this;
    const state = frame.view;
    for (let index16 = 0; index16 < athleteCount; index16++) {
      const slot = state.athletes[index16].slot;
      const value4 = showIndicators && slot >= 0 && localSlots.includes(slot);
      const point = projection.head[index16];
      const value5 = value4 && !(projection.front[index16] && this.inside(point.x, point.y));
      this.wasOut[index16] = value5 ? this.wasOut[index16] + deltaSeconds : 0;
      this.point(this.marks[index16], this.wasOut[index16] > .12, point.x, point.y, projection.front[index16]);
    }
    const ballPosition = projection.ballAt;
    const ballOffscreen = showIndicators && !(projection.ballOn && ballPosition.x > -10 && ballPosition.x < hud.w + 10 && ballPosition.y > -10 && ballPosition.y < hud.h + 10);
    this.wasOut[athleteCount] = ballOffscreen ? this.wasOut[athleteCount] + deltaSeconds : 0;
    this.point(this.marks[athleteCount], this.wasOut[athleteCount] > .12, ballPosition.x, ballPosition.y, projection.ballOn);
    this.lineUp();
    this.marks.forEach((point2, index17) => {
      const target = index17 < athleteCount ? this.arrows[index17] : this.ball;
      if (!point2.on) {
        target.set(false);
        return;
      }
      const value6 = index17 < athleteCount ? state.athletes[index17].slot : -1;
      target.set(true, point2.x, point2.y, point2.turn, value6 < 0 ? "#f4efe6" : this.colorOf(value6), value6 < 0 ? "" : frame.cfg.slots.length > 1 ? `P${value6 + 1}` : "YOU");
    });
  }
  point(mark, visible, screenX, screenY, inFront) {
    mark.on = visible;
    if (!visible) {
      return;
    }
    const {
      w: width,
      h: height,
      u: hudScale,
      left: leftInsetX,
      right: rightInsetX
    } = this.env;
    const centerX = width / 2;
    const centerY = height / 2;
    let directionX = screenX - centerX;
    let directionY = screenY - centerY;
    if (!inFront) {
      directionX = -directionX;
      directionY = Math.abs(directionY) + 1;
    }
    const leftEdge = leftInsetX + 6 * hudScale;
    const rightEdge = rightInsetX - 6 * hudScale;
    const topEdge = 150 * hudScale;
    const bottomEdge = height - 64 * hudScale;
    const scaleToVerticalEdge = directionX > 0 ? (rightEdge - centerX) / directionX : directionX < 0 ? (leftEdge - centerX) / directionX : 1e9;
    const scaleToHorizontalEdge = directionY > 0 ? (bottomEdge - centerY) / directionY : directionY < 0 ? (topEdge - centerY) / directionY : 1e9;
    const scaleToEdge = Math.min(scaleToVerticalEdge, scaleToHorizontalEdge);
    mark.x = centerX + directionX * scaleToEdge;
    mark.y = centerY + directionY * scaleToEdge;
    mark.turn = Math.atan2(directionY, directionX) * 180 / Math.PI;
    mark.flat = scaleToHorizontalEdge < scaleToVerticalEdge;
    mark.far = mark.flat ? directionY > 0 : directionX > 0;
  }
  lineUp() {
    let visibleCount = 0;
    for (const mark of this.marks) {
      if (mark.on) {
        visibleCount++;
      }
    }
    if (visibleCount < 2) {
      return;
    }
    const {
      u: hudScale,
      h: height,
      left: leftInsetX,
      right: rightInsetX
    } = this.env;
    for (let index16 = 0; index16 < 4; index16++) {
      const matches = index16 > 1;
      const value4 = matches ? "x" : "y";
      const value5 = (matches ? 62 : 44) * hudScale;
      const values2 = this.marks.filter(item27 => item27.on && item27.flat === matches && item27.far === (index16 % 2 === 1)).sort((left, right) => left[value4] - right[value4]);
      if (values2.length < 2) {
        continue;
      }
      const ratio = (values2[0][value4] + values2[values2.length - 1][value4]) / 2;
      for (let index17 = 1; index17 < values2.length; index17++) {
        values2[index17][value4] = Math.max(values2[index17][value4], values2[index17 - 1][value4] + value5);
      }
      const value6 = matches ? leftInsetX + 20 * hudScale : 150 * hudScale;
      const value7 = matches ? rightInsetX - 20 * hudScale : height - 64 * hudScale;
      const ratio2 = (values2[values2.length - 1][value4] - values2[0][value4]) / 2;
      const value8 = Math.min(Math.max(ratio, value6 + ratio2), value7 - ratio2) - (values2[0][value4] + ratio2);
      for (const item26 of values2) {
        item26[value4] += value8;
      }
    }
  }
}

export { PlayerIndicators }
