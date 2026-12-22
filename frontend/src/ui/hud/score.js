// HUD elements, team score and marker positions. See issues 092.

import { iconsHelper5, iconsHelper6 } from '../icons.js'
import { ClassFlag, StyleProperty, TextSlot, Visibility } from './dom.js'
import { VoltageTube } from './tube.js'
import { fitLabel } from './typography.js'
import { specialIcon, specialName } from './specials.js'
import { tuningVolt } from '../../match/attributes.js'
import { localSeatIds, localTeam, playerDevice, teamCaption } from './teams.js'
import { matchPhases, teamOf } from '../../catalog/rules.js'
import { specialActive } from '../../match/context.js'
import { actionGlyph } from './glyphs.js'

const scoreHalfWidth = 372;
const scoreHeight = 132;
const wingPoints = [[36, 0], [342, 0], [316, 62], [308, 67.6], [36, 78]];
const centerPoints = [[-58, 0], [58, 0], [43, 89], [-43, 89]];
const wingInset = 30;
const polygonPoints = (points, sign = 1) => points.map(([item, item2]) => `${item * sign},${item2}`).join(" ");
const buildWing = side => {
  const value = scoreHalfWidth - wingInset;
  const apply = ([value2, value3]) => [side === 1 ? value2 - wingInset : value - (value2 - wingInset), value3];
  return {
    w: value,
    h: scoreHeight,
    bend: 13,
    path: [[62, 77.4], [313.5, 67.4], [341, 6]].map(apply),
    panel: [[56, 0], [342, 0], [312, 66], [48, 76]].map(apply)
  };
};
class RollingDigit {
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
class TeamWing {
  constructor(first, team) {
    this.team = team;
    const value4 = team === 0 ? -1 : 1;
    this.root = iconsHelper5(`sb-wing sb-w${team}`, first);
    this.ball = new ClassFlag(this.root, "has-ball");
    this.dim = new ClassFlag(this.root, "is-dim");
    this.under = new ClassFlag(this.root, "is-full");
    this.flash = iconsHelper5("sb-flash", this.root);
    this.tube = new VoltageTube(buildWing(value4), team * 3.7 + 1);
    this.tube.node.className = "sb-tube";
    this.root.appendChild(this.tube.node);
    this.name = new TextSlot(iconsHelper5("sb-name", this.root));
    this.digits = iconsHelper5("sb-score rl-num", this.root);
    this.single = new ClassFlag(this.digits, "is-single");
    this.tens = new RollingDigit(this.digits);
    this.ones = new RollingDigit(this.digits);
    this.plus = iconsHelper5("sb-plus rl-tag", this.root);
    const value5 = iconsHelper5("sb-run", this.root);
    for (let index16 = 0; index16 < 10; index16++) {
      this.slashes.push(iconsHelper5("", value5, "i"));
    }
    this.tally = iconsHelper5("sb-tally", this.root);
    this.call = iconsHelper5("sb-call", this.root);
    this.callVis = new Visibility(this.call);
    this.callVis.set(0);
    this.callReady = new ClassFlag(this.call, "is-ready");
    this.callKey = iconsHelper5("sb-callkey", this.call);
    this.callIcon = iconsHelper5("sb-callicon", this.call);
    this.callText = new TextSlot(iconsHelper5("sb-calltext", this.call));
    this.load = iconsHelper5("sb-load", this.root);
    this.loadVis = new Visibility(this.load);
    this.loadVis.set(0);
    this.loadOn = new ClassFlag(this.load, "is-on");
    this.loadIcon = iconsHelper5("sb-loadicon", this.load);
    this.loadText = new TextSlot(iconsHelper5("sb-loadtext", this.load));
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
    this.name.node.style.setProperty("--fs", Math.min(32, fitLabel(value4, 160, 62)).toFixed(1));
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
      this.loadIcon.innerHTML = specialIcon(kind);
    }
    this.loadText.set(value7 ? "SWITCH" : specialName(kind));
    this.loadOn.set(value5);
    if (value6 !== this.nextHtml) {
      this.nextHtml = value6;
      this.loadKey.innerHTML = value6;
    }
  }
  setCallIcon(shown) {
    if (shown !== this.shown) {
      this.shown = shown;
      this.callIcon.innerHTML = shown < 0 ? "" : specialIcon(shown);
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
class MatchScoreboard {
  constructor(host, env) {
    this.env = env;
    this.root = iconsHelper5("sb", host);
    this.lightsOn = new ClassFlag(this.root, "is-lightsout");
    this.off = new ClassFlag(this.root, "is-off");
    const value4 = iconsHelper6("svg", {
      viewBox: `${-scoreHalfWidth} 0 ${scoreHalfWidth * 2} ${scoreHeight}`,
      class: "sb-svg",
      "aria-hidden": "true"
    }, this.root);
    for (const item29 of [-1, 1]) {
      iconsHelper6("polygon", {
        points: polygonPoints(wingPoints, item29),
        class: "sb-panel"
      }, value4);
    }
    this.wings = [new TeamWing(this.root, 0), new TeamWing(this.root, 1)];
    this.spill = this.wings.map(item30 => new StyleProperty(item30.root, "--volt"));
    this.box = iconsHelper5("sb-box", this.root);
    const value5 = iconsHelper6("svg", {
      viewBox: `${-scoreHalfWidth} 0 ${scoreHalfWidth * 2} ${scoreHeight}`,
      class: "sb-svg",
      "aria-hidden": "true"
    }, this.box);
    iconsHelper6("polygon", {
      points: polygonPoints(centerPoints),
      class: "sb-panel sb-boxpanel"
    }, value5);
    iconsHelper6("path", {
      d: "M-43.6 88.4H43.6",
      class: "sb-boxedge"
    }, value5);
    this.target = new TextSlot(iconsHelper5("sb-target", this.box));
    this.clockNode = iconsHelper5("sb-clock rl-num", this.box);
    this.clock = new TextSlot(this.clockNode);
    this.puck = iconsHelper5("sb-puck", this.box);
    this.puck.innerHTML = '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.6"/><path d="M8 1.4v13.2M1.4 8h13.2M3.5 3.2c2.6 2.6 2.6 7 0 9.6M12.5 3.2c-2.6 2.6-2.6 7 0 9.6"/></svg>';
    this.late = new ClassFlag(this.box, "is-late");
    this.poss0 = new ClassFlag(this.box, "poss0");
    this.poss1 = new ClassFlag(this.box, "poss1");
    this.noClock = new ClassFlag(this.box, "no-clock");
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
      item29.setName(teamCaption(app, context.cfg, index16));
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
  update(dt, scene) {
    const view = scene.view;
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
      wing.tube.update(dt, {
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
        this.prompt(wing, scene, index16, matches && value4 === index16);
      } else {
        wing.setCall(false, false, "", "");
      }
      const value7 = localTeam(scene, index16);
      const value8 = matches2 || view.lightsTeam === index16;
      const value9 = value7 ? localSeatIds(scene).find(item29 => teamOf(scene.view.slots[item29].athlete) === index16) ?? 0 : -1;
      wing.setLoad(scene.cfg.rules.lightsOut && value5 && (value7 || value8) && !(value6 && !value7), value8 ? matches2 ? view.powKind : 0 : view.pick[index16], value8, value7 && !value8 ? actionGlyph(this.env.app, "next", playerDevice(this.env.app, scene, value9)) : "", value6);
      wing.under.set(value6);
      if (view.charge[index16] > 0) {
        this.lastCharge[index16] = view.charge[index16];
        this.chargeAge[index16] = 0;
      } else {
        if ((this.chargeAge[index16] += dt) > .5) {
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
    this.center(scene, matches);
  }
  prompt(x, y, z, w) {
    const {
      app
    } = this.env;
    const value4 = y.view.pick[z];
    if (!localTeam(y, z)) {
      x.setCallIcon(value4);
      x.setCall(true, false, `${specialName(value4)} LOADED`, "");
      return;
    }
    x.setCallIcon(-1);
    if (!w) {
      x.setCall(true, false, "FULL. GET THE BALL.", "");
      return;
    }
    x.setCallIcon(value4);
    const value5 = localSeatIds(y).find(item29 => teamOf(y.view.slots[item29].athlete) === z) ?? 0;
    x.setCall(true, true, specialName(value4), actionGlyph(app, "lights", playerDevice(app, y, value5)));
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

export { MatchScoreboard }
