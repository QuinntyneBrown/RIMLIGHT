// HUD elements, team score and marker positions. See issues 092.

import { htmlElement, svgElement } from '../shared/elements.js'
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
    this.node = htmlElement("sb-digit", value4);
    this.strip = htmlElement("sb-strip", this.node);
    for (let index16 = 0; index16 < 20; index16++) {
      htmlElement("", this.strip, "span", String(index16 % 10));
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
// Update a team's score, series tally and special controls, animate gains after the initial score and show one slash per point for runs of at least three, capped at ten slashes.
class TeamWing {
  constructor(parent, team) {
    this.team = team;
    const sideSign = team === 0 ? -1 : 1;
    this.root = htmlElement(`sb-wing sb-w${team}`, parent);
    this.ball = new ClassFlag(this.root, "has-ball");
    this.dim = new ClassFlag(this.root, "is-dim");
    this.under = new ClassFlag(this.root, "is-full");
    this.flash = htmlElement("sb-flash", this.root);
    this.tube = new VoltageTube(buildWing(sideSign), team * 3.7 + 1);
    this.tube.node.className = "sb-tube";
    this.root.appendChild(this.tube.node);
    this.name = new TextSlot(htmlElement("sb-name", this.root));
    this.digits = htmlElement("sb-score rl-num", this.root);
    this.single = new ClassFlag(this.digits, "is-single");
    this.tens = new RollingDigit(this.digits);
    this.ones = new RollingDigit(this.digits);
    this.plus = htmlElement("sb-plus rl-tag", this.root);
    const runStrip = htmlElement("sb-run", this.root);
    for (let index16 = 0; index16 < 10; index16++) {
      this.slashes.push(htmlElement("", runStrip, "i"));
    }
    this.tally = htmlElement("sb-tally", this.root);
    this.call = htmlElement("sb-call", this.root);
    this.callVis = new Visibility(this.call);
    this.callVis.set(0);
    this.callReady = new ClassFlag(this.call, "is-ready");
    this.callKey = htmlElement("sb-callkey", this.call);
    this.callIcon = htmlElement("sb-callicon", this.call);
    this.callText = new TextSlot(htmlElement("sb-calltext", this.call));
    this.load = htmlElement("sb-load", this.root);
    this.loadVis = new Visibility(this.load);
    this.loadVis.set(0);
    this.loadOn = new ClassFlag(this.load, "is-on");
    this.loadIcon = htmlElement("sb-loadicon", this.load);
    this.loadText = new TextSlot(htmlElement("sb-loadtext", this.load));
    this.loadKey = htmlElement("sb-loadkey", this.load);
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
  setName(teamName) {
    this.name.set(teamName);
    this.name.node.style.setProperty("--fs", Math.min(32, fitLabel(teamName, 160, 62)).toFixed(1));
  }
  setScore(points, animate) {
    if (points === this.score) {
      return;
    }
    const pointsGained = points - this.score;
    const firstScoreDisplay = this.score < 0;
    this.score = points;
    this.single.set(points < 10);
    this.ones.set(points % 10, animate && !firstScoreDisplay);
    this.tens.set(Math.floor(points / 10) % 10, animate && !firstScoreDisplay);
    if (!(firstScoreDisplay || !animate || pointsGained <= 0)) {
      this.plus.textContent = `+${pointsGained}`;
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
  setRun(runPoints) {
    const slashCount = runPoints >= 3 ? Math.min(10, runPoints) : 0;
    if (slashCount !== this.run) {
      this.run = slashCount;
      this.slashes.forEach((element, index16) => element.classList.toggle("on", index16 < slashCount));
    }
  }
  setSeries(wins) {
    if (wins === this.series) {
      return;
    }
    this.series = wins;
    this.tally.replaceChildren();
    const visibleWins = Math.min(wins, 10);
    for (let index16 = 0; index16 < Math.ceil(visibleWins / 5); index16++) {
      const minValue = Math.min(5, visibleWins - index16 * 5);
      const value4 = svgElement("svg", {
        viewBox: "0 0 24 16",
        class: "sb-fives"
      }, this.tally);
      for (let index17 = 0; index17 < Math.min(4, minValue); index17++) {
        svgElement("path", {
          d: `M${4 + index17 * 5 + index17 % 2} ${2 - index17 % 2 * .8}L${3 + index17 * 5} 14`
        }, value4);
      }
      if (minValue === 5) {
        svgElement("path", {
          d: "M0.5 12 23 3.4"
        }, value4);
      }
    }
  }
  get called() {
    return this.callVis.value > 0;
  }
  setCall(visible, ready, message, actionGlyphHtml) {
    this.callVis.set(visible ? 1 : 0);
    if (visible) {
      this.callReady.set(ready);
      this.callText.set(message);
      if (actionGlyphHtml !== this.keyHtml) {
        this.keyHtml = actionGlyphHtml;
        this.callKey.innerHTML = actionGlyphHtml;
      }
    }
  }
  setLoad(visible, specialKind, active, nextGlyphHtml, showSwitch) {
    this.loadVis.set(visible ? 1 : 0);
    if (specialKind !== this.kind) {
      if (this.kind >= 0 && visible) {
        this.load.animate([{
          transform: "rotateX(-80deg)"
        }, {
          transform: "none"
        }], {
          duration: 190,
          easing: "ease-out"
        });
      }
      this.kind = specialKind;
      this.loadIcon.innerHTML = specialIcon(specialKind);
    }
    this.loadText.set(showSwitch ? "SWITCH" : specialName(specialKind));
    this.loadOn.set(active);
    if (nextGlyphHtml !== this.nextHtml) {
      this.nextHtml = nextGlyphHtml;
      this.loadKey.innerHTML = nextGlyphHtml;
    }
  }
  setCallIcon(specialKind) {
    if (specialKind !== this.shown) {
      this.shown = specialKind;
      this.callIcon.innerHTML = specialKind < 0 ? "" : specialIcon(specialKind);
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
// Update both scores, possession and charge tubes, show the enabled clock in live play and on inbounds with a 1 ms rounding allowance, and flag less than eight seconds only during live play.
class MatchScoreboard {
  constructor(host, env) {
    this.env = env;
    this.root = htmlElement("sb", host);
    this.lightsOn = new ClassFlag(this.root, "is-lightsout");
    this.off = new ClassFlag(this.root, "is-off");
    const panelSvg = svgElement("svg", {
      viewBox: `${-scoreHalfWidth} 0 ${scoreHalfWidth * 2} ${scoreHeight}`,
      class: "sb-svg",
      "aria-hidden": "true"
    }, this.root);
    for (const item26 of [-1, 1]) {
      svgElement("polygon", {
        points: polygonPoints(wingPoints, item26),
        class: "sb-panel"
      }, panelSvg);
    }
    this.wings = [new TeamWing(this.root, 0), new TeamWing(this.root, 1)];
    this.spill = this.wings.map(item27 => new StyleProperty(item27.root, "--volt"));
    this.box = htmlElement("sb-box", this.root);
    const clockSvg = svgElement("svg", {
      viewBox: `${-scoreHalfWidth} 0 ${scoreHalfWidth * 2} ${scoreHeight}`,
      class: "sb-svg",
      "aria-hidden": "true"
    }, this.box);
    svgElement("polygon", {
      points: polygonPoints(centerPoints),
      class: "sb-panel sb-boxpanel"
    }, clockSvg);
    svgElement("path", {
      d: "M-43.6 88.4H43.6",
      class: "sb-boxedge"
    }, clockSvg);
    this.target = new TextSlot(htmlElement("sb-target", this.box));
    this.clockNode = htmlElement("sb-clock rl-num", this.box);
    this.clock = new TextSlot(this.clockNode);
    this.puck = htmlElement("sb-puck", this.box);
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
  begin(frame) {
    const {
      app
    } = this.env;
    this.practice = frame.cfg.rules.practice;
    this.targetN = frame.cfg.rules.target;
    this.wings.forEach((item26, index16) => {
      item26.reset();
      item26.setName(teamCaption(app, frame.cfg, index16));
      item26.tube.reset(frame.view.volt[index16]);
    });
    this.possession = -2;
    this.lastSec = -1;
    this.lightsDur = Math.max(tuningVolt.lights * frame.cfg.mods.lightsDur, frame.view.lightsT, 1);
    this.powDur = Math.max(frame.view.powT, 1);
    this.noClock.set(frame.cfg.rules.shotClock <= 0);
    this.layout();
  }
  layout() {
    this.wings.forEach((item26, index16) => item26.tube.paint(this.env.u * this.env.dpr, this.env.team[index16]));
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
    const state = scene.view;
    const isLive = state.phase === matchPhases.Live;
    const possessionTeam = state.phase <= matchPhases.TipOff ? -1 : state.poss;
    this.lightsOn.set(state.lightsTeam >= 0);
    for (let index16 = 0; index16 < 2; index16++) {
      const wing = this.wings[index16];
      wing.setScore(state.score[index16], true);
      wing.setRun(this.practice ? 0 : state.run[index16]);
      wing.ball.set(possessionTeam === index16);
      wing.dim.set(state.lightsTeam >= 0 && state.lightsTeam !== index16);
      const matches = state.powTeam === index16;
      if (matches) {
        this.powDur = Math.max(this.powDur, state.powT);
      }
      wing.tube.update(dt, {
        volt: state.volt[index16],
        charge: state.charge[index16],
        lights: state.lightsTeam === index16 ? Math.min(1, state.lightsT / this.lightsDur) : matches ? Math.min(1, state.powT / this.powDur) : -1,
        dim: state.lightsTeam >= 0 && state.lightsTeam !== index16,
        calm: this.env.calm
      });
      this.spill[index16].set((state.lightsTeam === index16 ? 1 : Math.round(state.volt[index16] * 20) / 20).toString());
      const value4 = state.phase !== matchPhases.GameOver && state.phase !== matchPhases.Intro;
      const value5 = state.volt[index16] >= .999 && !specialActive(state) && value4;
      if (value5) {
        this.prompt(wing, scene, index16, isLive && possessionTeam === index16);
      } else {
        wing.setCall(false, false, "", "");
      }
      const value6 = localTeam(scene, index16);
      const value7 = matches || state.lightsTeam === index16;
      const value8 = value6 ? localSeatIds(scene).find(item26 => teamOf(scene.view.slots[item26].athlete) === index16) ?? 0 : -1;
      wing.setLoad(scene.cfg.rules.lightsOut && value4 && (value6 || value7) && !(value5 && !value6), value7 ? matches ? state.powKind : 0 : state.pick[index16], value7, value6 && !value7 ? actionGlyph(this.env.app, "next", playerDevice(this.env.app, scene, value8)) : "", value5);
      wing.under.set(value5);
      if (state.charge[index16] > 0) {
        this.lastCharge[index16] = state.charge[index16];
        this.chargeAge[index16] = 0;
      } else {
        if ((this.chargeAge[index16] += dt) > .5) {
          this.lastCharge[index16] = 0;
        }
      }
    }
    const lobby = this.env.app.net.lobby;
    const seriesWins = this.env.app.match?.mode === "online" && lobby ? lobby.series : null;
    this.wings[0].setSeries(seriesWins ? seriesWins[0] : 0);
    this.wings[1].setSeries(seriesWins ? seriesWins[1] : 0);
    if (possessionTeam !== this.possession) {
      this.movePuck(possessionTeam);
    }
    this.center(scene, isLive);
  }
  prompt(wing, frame, team, hasLivePossession) {
    const {
      app
    } = this.env;
    const selectedSpecial = frame.view.pick[team];
    if (!localTeam(frame, team)) {
      wing.setCallIcon(selectedSpecial);
      wing.setCall(true, false, `${specialName(selectedSpecial)} LOADED`, "");
      return;
    }
    wing.setCallIcon(-1);
    if (!hasLivePossession) {
      wing.setCall(true, false, "FULL. GET THE BALL.", "");
      return;
    }
    wing.setCallIcon(selectedSpecial);
    const localSlotIndex = localSeatIds(frame).find(item26 => teamOf(frame.view.slots[item26].athlete) === team) ?? 0;
    wing.setCall(true, true, specialName(selectedSpecial), actionGlyph(app, "lights", playerDevice(app, frame, localSlotIndex)));
  }
  movePuck(possessionTeam) {
    const previousTeam = this.possession;
    this.possession = possessionTeam;
    this.poss0.set(possessionTeam === 0);
    this.poss1.set(possessionTeam === 1);
    const puckTransform = value4 => value4 === 0 ? "translateX(-250%) rotate(-540deg)" : value4 === 1 ? "translateX(250%) rotate(540deg)" : "translateX(0)";
    this.puck.style.transform = puckTransform(possessionTeam);
    if (previousTeam >= -1) {
      this.puck.animate([{
        transform: puckTransform(previousTeam)
      }, {
        transform: puckTransform(possessionTeam)
      }], {
        duration: 420,
        easing: "cubic-bezier(.4,0,.2,1)"
      });
    }
  }
  center(frame, isLive) {
    const state = frame.view;
    if (this.practice) {
      this.target.set("OPEN RUN");
      this.clock.set("");
      this.late.set(false);
      return;
    }
    const leadingScore = Math.max(state.score[0], state.score[1]);
    const showWinByTwo = frame.cfg.rules.winByTwo && leadingScore >= this.targetN - 1 && Math.min(state.score[0], state.score[1]) >= this.targetN - 1;
    this.target.set(showWinByTwo ? "BY TWO" : `TO ${this.targetN}`);
    if (frame.cfg.rules.shotClock <= 0) {
      return;
    }
    const displaySeconds2 = Math.max(0, Math.ceil(state.shotClock - .001));
    const isLate = isLive && state.shotClock < 8;
    this.late.set(isLate);
    this.clock.set(isLive || state.phase === matchPhases.Inbound ? String(displaySeconds2) : "");
    if (isLate && displaySeconds2 !== this.lastSec) {
      const matches = displaySeconds2 <= 3;
      this.clockNode.animate([{
        transform: `scale(${matches ? 1.5 : 1.24})`
      }, {
        transform: "scale(1)"
      }], {
        duration: matches ? 420 : 300,
        easing: "cubic-bezier(.2,.8,.2,1)"
      });
    }
    this.lastSec = displaySeconds2;
  }
}

export { MatchScoreboard }
