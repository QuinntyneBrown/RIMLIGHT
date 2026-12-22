// Commentary data, rivalries and introductions. See issues 093.

import { htmlElement } from '../shared/elements.js'
import { Visibility } from './dom.js'
import { fitLabel, measuredWidth } from './typography.js'
import { splitComment } from './highlights.js'
import { athleteCaption, localSeatIds, playerDevice, seatColor, teamCaption } from './teams.js'
import { matchPhases, teamSize } from '../../catalog/rules.js'
import { actionGlyph } from './glyphs.js'
import { chooseDuel, readRecentLines, rememberLines } from './history.js'
import { hasBlade } from './lines.js'
import { BrushStroke } from './paint.js'
import { layoutSpeech, readSeconds } from './speech.js'

const introSeconds = 3.45;
const introEasing = "cubic-bezier(.12,.86,.24,1)";
const introInMs = 340;
const introOutMs = 190;
// Present the court, rules, crews and optional exchange for up to 3.45 seconds of the intro phase, then fade for 160 ms when the window ends.
class MatchIntroduction {
  constructor(parent, hud) {
    this.env = hud;
    this.root = htmlElement("in", parent);
    this.vis = new Visibility(this.root);
    this.vis.set(0);
    this.dispose = hud.app.onChange(() => this.hang());
  }
  root;
  vis;
  live = [];
  up = false;
  t = 0;
  going = 0;
  duel = null;
  marks = [];
  get showing() {
    return this.up;
  }
  build(scene, second) {
    const {
      env: hud
    } = this;
    const {
      cfg: config
    } = scene;
    const {
      app
    } = hud;
    const court = app.courts.find(record => record.id === config.court);
    this.root.replaceChildren();
    const exchange = this.duel = this.quarrel(config, second);
    const courtPanel = htmlElement("in-court", this.root);
    const courtName = (court?.name ?? "").toUpperCase();
    const leadingArticle = /^(THE)\s+(.+)$/.exec(courtName);
    htmlElement("in-when", courtPanel, "div", court ? `${court.time}. ${court.place}.` : "");
    if (leadingArticle) {
      htmlElement("in-the", courtPanel, "div", leadingArticle[1]);
    }
    const titleRows = leadingArticle ? [leadingArticle[2]] : fitLabel(courtName, 860, 62) >= 170 || !courtName.includes(" ") ? [courtName] : splitComment(courtName);
    const titleSize = (exchange && (hud.w < hud.h * 1.55 || hud.h < 560) ? .76 : 1) * Math.min(leadingArticle ? 250 : 230, ...titleRows.map(item27 => fitLabel(item27, 860, 62)));
    const titleNode = htmlElement("in-name", courtPanel);
    titleNode.style.setProperty("--fs", titleSize.toFixed(1));
    for (const titleRow of titleRows) {
      htmlElement("", titleNode, "span", titleRow);
    }
    const rulePanel = htmlElement("in-rule", courtPanel);
    if (config.rules.houseRule && court) {
      htmlElement("in-rulename rl-tag", rulePanel, "b", court.rule.name);
      htmlElement("", rulePanel, "span", court.rule.text);
    } else {
      htmlElement("in-rulename rl-tag", rulePanel, "b", config.rules.practice ? "Open run" : "Street rules");
      htmlElement("", rulePanel, "span", config.rules.practice ? "Nobody is counting." : `First to ${config.rules.target}${config.rules.winByTwo ? ", by two" : ""}. No fouls, no crying.`);
    }
    if (!config.rules.practice) {
      for (const item26 of [0, 1]) {
        const value4 = htmlElement(`in-crew in-c${item26}${exchange ? " is-duel" : ""}`, this.root);
        const value5 = htmlElement("in-list", value4);
        if (exchange) {
          this.stepAside(value4, config, item26, scene);
        }
        htmlElement("in-crewname", value5, "div", teamCaption(app, config, item26));
        for (let index16 = 0; index16 < teamSize; index16++) {
          const value6 = item26 * teamSize + index16;
          const value7 = htmlElement("in-man", value5);
          const value8 = htmlElement("", value7, "b", athleteCaption(config, value6));
          const index17 = scene.view.slots.findIndex(item27 => item27.athlete === value6);
          if (index17 >= 0) {
            const value9 = htmlElement("in-who", value7, "i", config.slots[index17].name);
            value9.style.color = seatColor(hud, config, index17);
          }
          const value10 = exchange?.who.indexOf(value6) ?? -1;
          if (exchange && value10 >= 0) {
            this.speak(value4, value8, config, value6, exchange.lines[value10], value10);
          }
        }
      }
    }
    const localSlots = localSeatIds(scene);
    if (localSlots.length) {
      const value11 = htmlElement("in-skip", this.root);
      value11.innerHTML = `${actionGlyph(app, "shoot", playerDevice(app, scene, localSlots[0]))}<span>Skip</span>`;
    }
  }
  quarrel(config, rehearsing) {
    const {
      app
    } = this.env;
    if (config.rules.practice || app.profile.settings.trash === "off") {
      return null;
    }
    const online = app.match?.mode === "online";
    const athleteIds = config.athletes.map(record => record.id);
    const firstCrewIds = athleteIds.slice(0, teamSize);
    const secondCrewIds = athleteIds.slice(teamSize);
    const exchange = chooseDuel(firstCrewIds, secondCrewIds, config.seed, online ? undefined : readRecentLines(), hasBlade(config.athletes));
    if (exchange) {
      if (!online && !rehearsing) {
        rememberLines(new Set(exchange.ids));
      }
      return {
        who: firstCrewIds.includes(exchange.a) && secondCrewIds.includes(exchange.b) ? [firstCrewIds.indexOf(exchange.a), teamSize + secondCrewIds.indexOf(exchange.b)] : [teamSize + secondCrewIds.indexOf(exchange.a), firstCrewIds.indexOf(exchange.b)],
        lines: exchange.lines
      };
    }
    return null;
  }
  stepAside(crewPanel, config, team, frame) {
    const {
      w: width,
      h: height,
      u: scale
    } = this.env;
    const sideRoom = (width / (height < 560 ? height / 900 : scale) - (width < height * 1.55 ? 1384 : 1512)) / 2;
    let widestNick = 0;
    let widestRow = 0;
    for (let index16 = team * teamSize; index16 < (team + 1) * teamSize; index16++) {
      const value4 = measuredWidth(athleteCaption(config, index16), 62) * 74;
      const entry = config.slots[frame.view.slots.findIndex(item26 => item26.athlete === index16)];
      widestNick = Math.max(widestNick, value4);
      widestRow = Math.max(widestRow, value4 + (entry ? 30 + Math.min(introOutMs, measuredWidth(entry.name, 100, 750) * 19) : 0));
    }
    const extraWidth = Math.max(0, Math.min(sideRoom, widestRow - introInMs));
    const availableWidth = introInMs + extraWidth;
    const stackLabels = availableWidth < widestRow * .8;
    crewPanel.classList.toggle("is-stacked", stackLabels);
    crewPanel.style.setProperty("--more", extraWidth.toFixed(0));
    crewPanel.style.setProperty("--fit", (stackLabels ? Math.min(.72, availableWidth / widestNick) : Math.min(1, availableWidth / widestRow)).toFixed(3));
  }
  speak(crewPanel, nickNode, config, athleteIndex, text, lineIndex) {
    htmlElement(`in-face in-f${lineIndex}`, crewPanel).dataset.who = config.athletes[athleteIndex].id;
    this.hang();
    this.marks[lineIndex] = new BrushStroke(nickNode, "under", "in-under");
    const bubble = htmlElement(`tt-free in-said in-s${lineIndex}`, crewPanel);
    const inner = htmlElement("tt-in", bubble);
    const {
      size: fontSize,
      rows
    } = layoutSpeech(text);
    inner.style.setProperty("--fs", String(fontSize));
    htmlElement("tt-name", inner, "div", athleteCaption(config, athleteIndex));
    const textNode = htmlElement("tt-text rl-tag", inner);
    for (const row of rows) {
      htmlElement("", textNode, "span", row);
    }
    htmlElement("tt-tail", inner, "i");
  }
  hang() {
    for (const item26 of this.root.querySelectorAll(".in-face:empty")) {
      const value4 = this.env.app.portrait(item26.dataset.who);
      if (value4) {
        const value5 = htmlElement("", item26, "img");
        value5.src = value4;
        value5.alt = "";
      }
    }
  }
  run(element, keyframes, durationMs, delayMs = 0, easing = introEasing) {
    if (element) {
      this.live.push(element.animate(keyframes, {
        duration: durationMs,
        delay: delayMs,
        easing,
        fill: "backwards"
      }));
    }
  }
  enter() {
    if (this.env.calm) {
      this.run(this.root, [{
        opacity: 0
      }, {
        opacity: 1
      }], 160, 0, "linear");
      return;
    }
    const findAll = value4 => [...this.root.querySelectorAll(value4)];
    const flickerFrames = [{
      opacity: 0
    }, {
      opacity: .9,
      offset: .14
    }, {
      opacity: .1,
      offset: .28
    }, {
      opacity: .35,
      offset: .44
    }, {
      opacity: 1,
      offset: .56
    }, {
      opacity: .5,
      offset: .7
    }, {
      opacity: 1
    }];
    for (const item26 of [...findAll(".in-the"), ...findAll(".in-name")]) {
      this.run(item26, flickerFrames, 330, 80, "linear");
    }
    findAll(".in-when").forEach(item28 => this.run(item28, [{
      opacity: 0,
      transform: "translateX(-24px)"
    }, {
      opacity: 1,
      transform: "none"
    }], 200, 380));
    findAll(".in-rule").forEach(item28 => this.run(item28, [{
      clipPath: "inset(0 100% 0 0)"
    }, {
      clipPath: "inset(0 0 0 0)"
    }], 260, 620));
    findAll(".in-crew").forEach((item28, index16) => {
      const value4 = index16 ? 1 : -1;
      this.run(item28, [{
        transform: `translateX(${value4 * 110}%)`
      }, {
        transform: "none"
      }], 240, 900 + index16 * 120);
      item28.querySelectorAll(".in-man").forEach((item29, index17) => this.run(item29, [{
        transform: `translateX(${value4 * 60}%)`,
        opacity: 0
      }, {
        transform: "none",
        opacity: 1
      }], 170, 1040 + index16 * 120 + index17 * 70));
    });
    if (this.duel) {
      let result2 = 1120;
      for (const item27 of [0, 1]) {
        const matches = this.duel.who[item27] < teamSize;
        const [items, items2] = [findAll(`.in-f${item27}`)[0], findAll(`.in-s${item27} .tt-in`)[0]];
        this.run(items, [{
          transform: `translate(${matches ? -60 : 60}%,30%)`,
          opacity: 0
        }, {
          transform: "none",
          opacity: 1
        }], 210, 1010 + item27 * 110);
        this.run(items2, [{
          transform: "scale(1.7) rotate(9deg)",
          opacity: 0
        }, {
          transform: "scale(1.26) rotate(3deg)",
          opacity: 1,
          offset: .35
        }, {
          transform: "scale(.94) rotate(-4deg)",
          offset: .7
        }, {
          transform: "none",
          opacity: 1
        }], 190, result2, "cubic-bezier(.5,0,.6,1)");
        this.marks[item27].draw((value4, value5, value6, value7 = 0, value8) => this.run(value4, value5, value6 * 1e3, value7 * 1e3, value8), result2 / 1e3 + .1, .13);
        result2 += Math.min(1e3, readSeconds(this.duel.lines[item27]) * 1e3);
      }
    }
    findAll(".in-skip").forEach(item28 => this.run(item28, [{
      opacity: 0
    }, {
      opacity: 1
    }], 200, 1500, "linear"));
  }
  open(frame, rehearsing = false) {
    this.clear();
    this.up = true;
    this.build(frame, rehearsing);
    this.vis.set(1);
    this.enter();
  }
  begin() {
    this.clear();
  }
  rehearse(value4) {
    this.open(value4, true);
  }
  clear() {
    for (const item26 of this.live) {
      item26.cancel();
    }
    this.live = [];
    this.vis.set(0);
    this.root.replaceChildren();
    this.up = false;
    this.going = 0;
    this.t = 0;
    this.duel = null;
    this.marks.length = 0;
  }
  update(elapsedSeconds, frame) {
    const view = frame.view;
    const inIntroWindow = view.phase === matchPhases.Intro && view.phaseT < introSeconds;
    if (inIntroWindow && !this.up) {
      this.open(frame);
    }
    if (this.up) {
      this.t += elapsedSeconds;
      if (!inIntroWindow && this.going === 0) {
        this.going = .16;
        if (!this.env.calm) {
          this.root.querySelectorAll(".in-crew").forEach((item26, index16) => this.live.push(item26.animate([{
            transform: "none"
          }, {
            transform: `translateX(${index16 ? 110 : -110}%)`
          }], {
            duration: 160,
            easing: "ease-in",
            fill: "forwards"
          })));
        }
      }
      if (this.going > 0) {
        this.going -= elapsedSeconds;
        this.vis.set(Math.max(0, this.going / .16));
        if (this.going <= 0) {
          this.clear();
        }
      }
    }
  }
}

export { MatchIntroduction }
