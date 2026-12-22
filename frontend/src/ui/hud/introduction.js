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
class MatchIntroduction {
  constructor(first, env) {
    this.env = env;
    this.root = htmlElement("in", first);
    this.vis = new Visibility(this.root);
    this.vis.set(0);
    this.dispose = env.app.onChange(() => this.hang());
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
      env
    } = this;
    const {
      cfg
    } = scene;
    const {
      app
    } = env;
    const entry = app.courts.find(record => record.id === cfg.court);
    this.root.replaceChildren();
    const value4 = this.duel = this.quarrel(cfg, second);
    const value5 = htmlElement("in-court", this.root);
    const value6 = (entry?.name ?? "").toUpperCase();
    const value7 = /^(THE)\s+(.+)$/.exec(value6);
    htmlElement("in-when", value5, "div", entry ? `${entry.time}. ${entry.place}.` : "");
    if (value7) {
      htmlElement("in-the", value5, "div", value7[1]);
    }
    const items = value7 ? [value7[2]] : fitLabel(value6, 860, 62) >= 170 || !value6.includes(" ") ? [value6] : splitComment(value6);
    const value8 = (value4 && (env.w < env.h * 1.55 || env.h < 560) ? .76 : 1) * Math.min(value7 ? 250 : 230, ...items.map(item30 => fitLabel(item30, 860, 62)));
    const value9 = htmlElement("in-name", value5);
    value9.style.setProperty("--fs", value8.toFixed(1));
    for (const item28 of items) {
      htmlElement("", value9, "span", item28);
    }
    const value10 = htmlElement("in-rule", value5);
    if (cfg.rules.houseRule && entry) {
      htmlElement("in-rulename rl-tag", value10, "b", entry.rule.name);
      htmlElement("", value10, "span", entry.rule.text);
    } else {
      htmlElement("in-rulename rl-tag", value10, "b", cfg.rules.practice ? "Open run" : "Street rules");
      htmlElement("", value10, "span", cfg.rules.practice ? "Nobody is counting." : `First to ${cfg.rules.target}${cfg.rules.winByTwo ? ", by two" : ""}. No fouls, no crying.`);
    }
    if (!cfg.rules.practice) {
      for (const item29 of [0, 1]) {
        const value11 = htmlElement(`in-crew in-c${item29}${value4 ? " is-duel" : ""}`, this.root);
        const value12 = htmlElement("in-list", value11);
        if (value4) {
          this.stepAside(value11, cfg, item29, scene);
        }
        htmlElement("in-crewname", value12, "div", teamCaption(app, cfg, item29));
        for (let index16 = 0; index16 < teamSize; index16++) {
          const value13 = item29 * teamSize + index16;
          const value14 = htmlElement("in-man", value12);
          const value15 = htmlElement("", value14, "b", athleteCaption(cfg, value13));
          const index17 = scene.view.slots.findIndex(item30 => item30.athlete === value13);
          if (index17 >= 0) {
            const value16 = htmlElement("in-who", value14, "i", cfg.slots[index17].name);
            value16.style.color = seatColor(env, cfg, index17);
          }
          const value17 = value4?.who.indexOf(value13) ?? -1;
          if (value4 && value17 >= 0) {
            this.speak(value11, value15, cfg, value13, value4.lines[value17], value17);
          }
        }
      }
    }
    const values2 = localSeatIds(scene);
    if (values2.length) {
      const value18 = htmlElement("in-skip", this.root);
      value18.innerHTML = `${actionGlyph(app, "shoot", playerDevice(app, scene, values2[0]))}<span>Skip</span>`;
    }
  }
  quarrel(config, second) {
    const {
      app
    } = this.env;
    if (config.rules.practice || app.profile.settings.trash === "off") {
      return null;
    }
    const matches = app.match?.mode === "online";
    const values2 = config.athletes.map(record => record.id);
    const value4 = values2.slice(0, teamSize);
    const value5 = values2.slice(teamSize);
    const value6 = chooseDuel(value4, value5, config.seed, matches ? undefined : readRecentLines(), hasBlade(config.athletes));
    if (value6) {
      if (!matches && !second) {
        rememberLines(new Set(value6.ids));
      }
      return {
        who: value4.includes(value6.a) && value5.includes(value6.b) ? [value4.indexOf(value6.a), teamSize + value5.indexOf(value6.b)] : [teamSize + value5.indexOf(value6.a), value4.indexOf(value6.b)],
        lines: value6.lines
      };
    }
    return null;
  }
  stepAside(element, y, z, w) {
    const {
      w: env,
      h: env2,
      u: env3
    } = this.env;
    const ratio = (env / (env2 < 560 ? env2 / 900 : env3) - (env < env2 * 1.55 ? 1384 : 1512)) / 2;
    let result2 = 0;
    let result3 = 0;
    for (let index16 = z * teamSize; index16 < (z + 1) * teamSize; index16++) {
      const value4 = measuredWidth(athleteCaption(y, index16), 62) * 74;
      const entry = y.slots[w.view.slots.findIndex(item28 => item28.athlete === index16)];
      result2 = Math.max(result2, value4);
      result3 = Math.max(result3, value4 + (entry ? 30 + Math.min(introOutMs, measuredWidth(entry.name, 100, 750) * 19) : 0));
    }
    const maxValue = Math.max(0, Math.min(ratio, result3 - introInMs));
    const value5 = introInMs + maxValue;
    const matches = value5 < result3 * .8;
    element.classList.toggle("is-stacked", matches);
    element.style.setProperty("--more", maxValue.toFixed(0));
    element.style.setProperty("--fit", (matches ? Math.min(.72, value5 / result2) : Math.min(1, value5 / result3)).toFixed(3));
  }
  speak(value4, value5, state, value6, value7, value8) {
    htmlElement(`in-face in-f${value8}`, value4).dataset.who = state.athletes[value6].id;
    this.hang();
    this.marks[value8] = new BrushStroke(value5, "under", "in-under");
    const value9 = htmlElement(`tt-free in-said in-s${value8}`, value4);
    const value10 = htmlElement("tt-in", value9);
    const {
      size,
      rows
    } = layoutSpeech(value7);
    value10.style.setProperty("--fs", String(size));
    htmlElement("tt-name", value10, "div", athleteCaption(state, value6));
    const value11 = htmlElement("tt-text rl-tag", value10);
    for (const row of rows) {
      htmlElement("", value11, "span", row);
    }
    htmlElement("tt-tail", value10, "i");
  }
  hang() {
    for (const item28 of this.root.querySelectorAll(".in-face:empty")) {
      const value4 = this.env.app.portrait(item28.dataset.who);
      if (value4) {
        const value5 = htmlElement("", item28, "img");
        value5.src = value4;
        value5.alt = "";
      }
    }
  }
  run(value4, value5, duration, delay = 0, easing = introEasing) {
    if (value4) {
      this.live.push(value4.animate(value5, {
        duration,
        delay,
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
    const apply3 = value4 => [...this.root.querySelectorAll(value4)];
    const items = [{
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
    for (const item28 of [...apply3(".in-the"), ...apply3(".in-name")]) {
      this.run(item28, items, 330, 80, "linear");
    }
    apply3(".in-when").forEach(item30 => this.run(item30, [{
      opacity: 0,
      transform: "translateX(-24px)"
    }, {
      opacity: 1,
      transform: "none"
    }], 200, 380));
    apply3(".in-rule").forEach(item30 => this.run(item30, [{
      clipPath: "inset(0 100% 0 0)"
    }, {
      clipPath: "inset(0 0 0 0)"
    }], 260, 620));
    apply3(".in-crew").forEach((item30, index16) => {
      const value4 = index16 ? 1 : -1;
      this.run(item30, [{
        transform: `translateX(${value4 * 110}%)`
      }, {
        transform: "none"
      }], 240, 900 + index16 * 120);
      item30.querySelectorAll(".in-man").forEach((item31, index17) => this.run(item31, [{
        transform: `translateX(${value4 * 60}%)`,
        opacity: 0
      }, {
        transform: "none",
        opacity: 1
      }], 170, 1040 + index16 * 120 + index17 * 70));
    });
    if (this.duel) {
      let result2 = 1120;
      for (const item29 of [0, 1]) {
        const matches = this.duel.who[item29] < teamSize;
        const [items2, items3] = [apply3(`.in-f${item29}`)[0], apply3(`.in-s${item29} .tt-in`)[0]];
        this.run(items2, [{
          transform: `translate(${matches ? -60 : 60}%,30%)`,
          opacity: 0
        }, {
          transform: "none",
          opacity: 1
        }], 210, 1010 + item29 * 110);
        this.run(items3, [{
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
        this.marks[item29].draw((value4, value5, value6, value7 = 0, value8) => this.run(value4, value5, value6 * 1e3, value7 * 1e3, value8), result2 / 1e3 + .1, .13);
        result2 += Math.min(1e3, readSeconds(this.duel.lines[item29]) * 1e3);
      }
    }
    apply3(".in-skip").forEach(item30 => this.run(item30, [{
      opacity: 0
    }, {
      opacity: 1
    }], 200, 1500, "linear"));
  }
  open(first, second = false) {
    this.clear();
    this.up = true;
    this.build(first, second);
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
    for (const item28 of this.live) {
      item28.cancel();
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
  update(first, second) {
    const state = second.view;
    const value4 = state.phase === matchPhases.Intro && state.phaseT < introSeconds;
    if (value4 && !this.up) {
      this.open(second);
    }
    if (this.up) {
      this.t += first;
      if (!value4 && this.going === 0) {
        this.going = .16;
        if (!this.env.calm) {
          this.root.querySelectorAll(".in-crew").forEach((item28, index16) => this.live.push(item28.animate([{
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
        this.going -= first;
        this.vis.set(Math.max(0, this.going / .16));
        if (this.going <= 0) {
          this.clear();
        }
      }
    }
  }
}

export { MatchIntroduction }
