// Callout templates, labels and scheduling. See issues 093.

import { ComboCard } from './combo.js'
import { ScreenTransform, StyleProperty } from './dom.js'
import { ArcCard, DotCard, LabelCard, LampCard, PasteCard, PosterCard, PowerCard, RibbonCard, SignCard, SlipCard, TapeCard, WinCard, calloutStyles } from './cards.js'
import { PhraseRotation, ankleCaptions, calloutPhrases, fakeReplies, fillCallout, finishPhrases, resetPhrases } from './phrases.js'
import { lengthXZ, randomUnit } from '../../match/math.js'
import { Vector3 } from 'three'
import { athleteCaption, localPlayer, teamCaption } from './teams.js'
import { measureTogether, measuredWidth, removeProbe } from './typography.js'
import { cloudCanvas } from './paint.js'
import { teamSpecials } from '../../catalog/lookups.js'
import { brokenAnkles, dunks, jumpShots, tricks } from '../../catalog/moves.js'
import { htmlElement } from '../shared/elements.js'
import { overlapArea } from './layout.js'
import { eventSeed, hasBlade } from './lines.js'
import { athleteActions, attackSign, courtDimensions, matchPhases, teamOf } from '../../catalog/rules.js'

const calloutLanes = ["banner", "near", "aim", "board"];
const calloutCooldowns = {
  slam: 9,
  steal: 2.2,
  block: 1.2,
  tape: 6,
  lead: 5,
  run: 6,
  ankles: 1.5,
  oop: 1
};
const laneRest = .1;
const retryWindow = 1.2;
const eventOffsets = {
  dunk: [0, 0, 0, .03, .06, .09],
  oop: .06,
  poster: .16,
  block: .03
};
const contactActions = new Set(["block", "dunk", "oop", "poster"]);
const fullChain = 7;
const linksBeforeFull = 6;
// Keep the playing card, next job, waiting queue and rest timer together so clearing a lane stops its animation and resets all four.
class CalloutLane {
  now = null;
  next = null;
  queue = [];
  rest = 0;
  clear() {
    this.now?.job.card.stop();
    this.now = this.next = null;
    this.queue.length = 0;
    this.rest = 0;
  }
}
// Route visual reactions through four lanes, enforce repeat cooldowns and keep at most two waiting jobs per lane by priority while loud effects suppress teaching prompts.
class CalloutDirector {
  constructor(nearLayer, bannerLayer, boardLayer, hud, field) {
    this.env = hud;
    this.field = field;
    this.chain = new ComboCard(nearLayer, hud, field);
    const registerCard = value4 => {
      this.pos.set(value4, {
        pos: new ScreenTransform(value4.root),
        fade: new StyleProperty(value4.root, "opacity")
      });
      return value4;
    };
    this.slip = registerCard(new SlipCard(nearLayer, hud));
    this.dot = registerCard(new DotCard(nearLayer, hud));
    this.tape = registerCard(new TapeCard(nearLayer, hud));
    this.stacks = calloutStyles.map(item26 => registerCard(new PosterCard(bannerLayer, hud, item26)));
    this.looks = new PhraseRotation(this.stacks);
    this.stack = this.stacks[0];
    this.sign = registerCard(new SignCard(bannerLayer, hud));
    this.paste = registerCard(new PasteCard(bannerLayer, hud));
    this.label = registerCard(new LabelCard(bannerLayer, hud));
    this.arc = registerCard(new ArcCard(bannerLayer, hud));
    this.lamp = registerCard(new LampCard(bannerLayer, hud));
    this.lampOn = registerCard(new LampCard(bannerLayer, hud));
    this.power = registerCard(new PowerCard(bannerLayer, hud));
    this.winner = registerCard(new WinCard(bannerLayer, hud));
    this.ribbon = registerCard(new RibbonCard(boardLayer, hud));
  }
  lanes = {
    banner: new CalloutLane(),
    near: new CalloutLane(),
    aim: new CalloutLane(),
    board: new CalloutLane()
  };
  inbox = [];
  heard = [];
  held = [];
  chain;
  pos = new Map();
  last = new Map();
  stacks;
  sign;
  paste;
  label;
  slip;
  dot;
  tape;
  arc;
  lamp;
  lampOn;
  power;
  winner;
  ribbon;
  clock = 0;
  hush = 0;
  strip = {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  };
  stood = 0;
  free = 0;
  looks;
  stack;
  dice = {
    rng: 1
  };
  roll = () => randomUnit(this.dice);
  leader = -1;
  posterBy = -1;
  posterAt = -9;
  sky = -1;
  broke = {
    by: -1,
    who: -1,
    at: -9
  };
  took = {
    team: -1,
    at: -9
  };
  from = Array.from({
    length: 6
  }, () => ({
    x: 0,
    z: 0,
    at: -9,
    pure: false
  }));
  crews = ["ORANGE", "BLUE"];
  w = new Vector3();
  p = {
    x: 0,
    y: 0
  };
  frame = {
    x: 0,
    y: 0,
    w: 0,
    h: 0
  };
  heap = null;
  boardDrop = 0;
  spoken = null;
  begin(app, frame) {
    this.clear();
    this.crews = [teamCaption(app, frame.cfg, 0), teamCaption(app, frame.cfg, 1)];
    this.leader = Math.sign(frame.view.score[0] - frame.view.score[1]);
    this.last.clear();
    this.sky = -1;
    this.broke.at = this.took.at = -linksBeforeFull;
    if (app.match?.mode === "online") {
      resetPhrases();
    }
    measureTogether(() => this.lookUp(frame));
    for (const item26 of this.env.team) {
      cloudCanvas(item26);
    }
  }
  lookUp(value4) {
    const {
      cfg
    } = value4;
    const items = cfg.athletes.map((item38, index17) => athleteCaption(cfg, index17));
    for (const item26 of items) {
      measuredWidth(item26, 62);
      for (const item27 of calloutPhrases.block.all) {
        if (item27.t.includes("{a}")) {
          measuredWidth(fillCallout(item27.t, {
            a: item26
          }), 88);
        }
      }
    }
    for (const item28 of calloutPhrases.block.all) {
      if (!item28.t.includes("{")) {
        measuredWidth(item28.t, 88);
      }
    }
    for (const item29 of ankleCaptions.all) {
      measuredWidth(item29.top, 125);
      measuredWidth(item29.mid, 100, 700);
    }
    for (const item30 of [...calloutPhrases.perfect.all, ...calloutPhrases.cash.all]) {
      measuredWidth(item30, 118);
    }
    for (const item31 of calloutPhrases.winMain.all) {
      measuredWidth(item31, 125);
    }
    for (const item32 of [...calloutPhrases.steal.all, ...calloutPhrases.intercept.all]) {
      measuredWidth(item32, 112);
    }
    for (const item33 of [...teamSpecials.map(entry => entry.name), "LIGHTS ON", "EARLY", "LATE", ...this.crews, ...calloutPhrases.oop.all, ...calloutPhrases.moon.all, ...calloutPhrases.clock.all, ...calloutPhrases.powerBack.all, ...calloutPhrases.gamePoint.all]) {
      measuredWidth(item33, 62);
    }
    for (const item34 of [0, 1]) {
      const options2 = {
        c: this.crews[item34],
        o: this.crews[1 - item34]
      };
      for (const item35 of calloutPhrases.lead.all) {
        measuredWidth(fillCallout(item35.t, options2), 62);
      }
      for (const item36 of calloutPhrases.run.all) {
        for (let index16 = 6; index16 < 22; index16++) {
          measuredWidth(fillCallout(item36, {
            ...options2,
            n: String(index16)
          }), 62);
        }
      }
    }
    for (const item37 of new Set([...calloutPhrases.oop.all, ...calloutPhrases.moon.all, ...Object.values(finishPhrases).flatMap(value5 => value5.lines), ...this.crews].join(""))) {
      measuredWidth(item37 === " " ? " " : item37, 62);
    }
    for (const trick of tricks) {
      measuredWidth(trick.name, 62);
    }
  }
  rehearse(context, dark) {
    if (!dark) {
      this.letter(context);
    }
    const {
      mid,
      foot
    } = ankleCaptions.all[0];
    const collection = {
      team: dark ? 1 : 0,
      side: dark ? -1 : 1,
      main: "LIGHTS OUT",
      lines: ["LIGHTS", "OUT"],
      sub: `${mid} ~out~`,
      a: athleteCaption(context.cfg, 0),
      b: athleteCaption(context.cfg, 3),
      foot,
      img: this.env.app.portrait(context.cfg.athletes[0].id),
      dark,
      luck: dark ? 1 : 0,
      size: 3
    };
    const {
      w: env,
      h: env2
    } = this.env;
    let result2 = 0;
    for (const [item26, {
      pos: item27,
      fade: item28
    }] of this.pos) {
      item26.play(item26 === this.lampOn ? {
        ...collection,
        main: "LIGHTS ON",
        size: 0
      } : dark && item26 === this.ribbon ? {
        ...collection,
        size: 0
      } : collection);
      item27.set(result2 % 4 * env / 4, (result2++ >> 2) * env2 / 4);
      item28.set(dark ? "0.5" : "1");
    }
    this.chain.rehearse();
    return () => {
      for (const item29 of this.pos.keys()) {
        item29.stop();
      }
      this.chain.reset();
      this.heap?.classList.add("is-shut");
    };
  }
  letter(value4) {
    const {
      cfg
    } = value4;
    const items = cfg.athletes.map((item32, index16) => athleteCaption(cfg, index16));
    const items2 = [];
    const apply3 = (x, y, z = {}) => {
      for (const main of y) {
        items2.push([x, {
          team: 0,
          side: 1,
          main,
          a: items[0],
          b: items[3],
          sub: ankleCaptions.all[0].mid,
          ...z
        }]);
      }
    };
    apply3(this.slip, calloutPhrases.ankles.all);
    apply3(this.arc, [...calloutPhrases.oop.all, ...calloutPhrases.moon.all]);
    apply3(this.dot, [...calloutPhrases.perfect.all, ...calloutPhrases.cash.all], {
      side: 0
    });
    apply3(this.dot, ["EARLY", "LATE"]);
    apply3(this.sign, calloutPhrases.block.all.flatMap(value6 => value6.t.includes("{a}") ? items.map(item32 => fillCallout(value6.t, {
      a: item32
    })) : value6.t));
    for (const item26 of ankleCaptions.all) {
      apply3(this.paste, [item26.top], {
        sub: item26.mid
      });
    }
    for (const item27 of items) {
      apply3(this.paste, [ankleCaptions.all[0].top], {
        a: item27,
        b: item27
      });
      apply3(this.label, [""], {
        a: item27,
        b: item27
      });
    }
    for (const item28 of calloutPhrases.winMain.all) {
      apply3(this.winner, this.crews, {
        a: item28
      });
    }
    for (const stack of this.stacks) {
      for (const dunk of dunks) {
        apply3(stack, [""], {
          lines: finishPhrases[dunk.id]?.lines ?? [dunk.name.toUpperCase()],
          size: dunk.tier
        });
      }
      for (const item29 of calloutPhrases.seven.all) {
        apply3(stack, [""], {
          lines: item29.split(" "),
          size: 4
        });
      }
    }
    measureTogether(() => {
      for (const [item32, item33] of items2) {
        item32.write(item33);
      }
    });
    this.heap?.remove();
    const value5 = this.heap = htmlElement("hud hud-heap", this.env.root.parentElement);
    const apply4 = value6 => {
      value5.append(value6.cloneNode(true));
    };
    for (const [item30, item31] of items2) {
      item30.write(item31);
      apply4(item30.root);
    }
    this.chain.letter(value4, apply4);
    value5.offsetWidth;
  }
  clear() {
    for (const calloutLane of calloutLanes) {
      this.lanes[calloutLane].clear();
    }
    this.inbox.length = this.heard.length = this.held.length = 0;
    this.chain.reset();
    this.hush = 0;
  }
  interrupt() {
    const {
      board
    } = this.lanes;
    const {
      now: current
    } = board;
    const resumeJob = current && current.t < .9 ? current.job : board.next ?? board.queue[0]?.job;
    this.clear();
    if (resumeJob && resumeJob.wait > 1) {
      board.queue.push({
        job: resumeJob,
        age: 0
      });
    }
  }
  dispose() {
    this.clear();
    this.heap?.remove();
    removeProbe();
  }
  get idle() {
    return !this.chain.active && !this.inbox.length && !this.heard.length && !this.held.length && calloutLanes.every(item26 => !this.lanes[item26].now && !this.lanes[item26].next && !this.lanes[item26].queue.length);
  }
  get loud() {
    return this.hush > 0;
  }
  get calling() {
    const {
      banner,
      near,
      board
    } = this.lanes;
    const boardJob = board.next ?? (board.now && board.now.t < .7 ? board.now.job : null);
    return !!boardJob && boardJob.prio >= 80 || this.inbox.length > 0 || this.heard.length > 0 || this.held.length > 0 || !!banner.next || !!near.next || !!banner.now && banner.now.t < banner.now.dur - .3 || !!near.now && near.now.t < near.now.dur - .45;
  }
  get news() {
    const {
      now: current,
      next: nextJob
    } = this.lanes.board;
    return !!nextJob || !!current && current.t < current.dur - .25;
  }
  hits(box) {
    if (this.chain.active && overlapArea(box, this.chain.box) > 0) {
      return true;
    }
    for (const calloutLane of calloutLanes) {
      const now = this.lanes[calloutLane].now;
      if (now && !now.faded && overlapArea(box, now.box) > 0) {
        return true;
      }
    }
    return false;
  }
  boxes() {
    return calloutLanes.flatMap(value4 => {
      const now = this.lanes[value4].now;
      if (now && !now.faded) {
        return [{
          kind: now.job.kind,
          box: {
            ...now.box
          }
        }];
      }
      return [];
    });
  }
  onEvent(event, scene) {
    const view = scene.view;
    const dark = view.lightsTeam >= 0;
    const formatValues = (x, y = event.a, z = event.b, w = 0) => ({
      a: y >= 0 ? athleteCaption(scene.cfg, y) : "",
      b: z >= 0 ? athleteCaption(scene.cfg, z) : "",
      c: this.crews[x],
      o: this.crews[1 - x],
      n: String(w)
    });
    const screenFraction = this.screenX(scene, event.x, event.y, event.z);
    this.dice.rng = (scene.cfg.seed ^ eventSeed(event)) >>> 0;
    const {
      roll
    } = this;
    switch (event.type) {
      case "trick":
        {
          this.chain.onTrick(event, scene);
          if (this.chain.count !== fullChain) {
            break;
          }
          const team = teamOf(event.a);
          const main = calloutPhrases.seven.next(roll());
          this.stack = this.looks.next(roll());
          this.say("banner", {
            kind: "seven",
            prio: 72,
            wait: .5,
            card: this.stack,
            away: screenFraction,
            star: event.a,
            data: {
              team,
              side: 1,
              main,
              lines: main.split(" "),
              sub: fillCallout(calloutPhrases.sevenSub.next(roll()), formatValues(team)),
              size: 4,
              dark
            }
          });
          break;
        }
      case "lob":
        this.chain.drop();
        break;
      case "shoot":
        this.sky = jumpShots[event.k]?.id === "sky" ? event.a : -1;
        break;
      case "miss":
        this.sky = -1;
        break;
      case "ankles":
        {
          this.broke.by = event.a;
          this.broke.who = event.b;
          this.broke.at = this.clock;
          this.chain.drop(true);
          const team2 = event.a >= 0 ? teamOf(event.a) : 1 - teamOf(event.b);
          const value4 = hasBlade([scene.cfg.athletes[event.b]]);
          const apply3 = (iterator2, second) => {
            let result2 = iterator2.next(roll());
            for (let index16 = 0; value4 && second.test(result2) && index16 < 9; index16++) {
              result2 = iterator2.next(roll());
            }
            return result2;
          };
          this.later("near", {
            kind: "ankles",
            prio: 74,
            wait: .5,
            card: this.slip,
            who: event.b,
            other: event.a,
            low: true,
            data: {
              team: team2,
              side: screenFraction < .5 ? -1 : 1,
              main: apply3(calloutPhrases.ankles, /ANKLES|KNEES|TWISTED/),
              sub: fillCallout(apply3(calloutPhrases.anklesSub, /handrail|stairs|shoes/), formatValues(team2)),
              dark
            }
          }, 1.2, value15 => {
            const athlete = value15.view.athletes[event.b];
            return athlete.act !== athleteActions.Ankles || athlete.actT >= brokenAnkles.downAt;
          });
          break;
        }
      case "release":
        {
          this.from[event.a] = {
            x: view.athletes[event.a].x,
            z: view.athletes[event.a].z,
            at: this.clock,
            pure: event.k === 0
          };
          if (event.k === 1 || !localPlayer(scene, event.a)) {
            break;
          }
          this.say("aim", {
            kind: "aim",
            prio: 30,
            wait: 0,
            card: this.dot,
            who: event.a,
            data: {
              team: teamOf(event.a),
              side: event.k === 0 ? 0 : event.k === 2 ? -1 : 1,
              main: event.k === 0 ? calloutPhrases.perfect.next(roll()) : event.k === 2 ? "EARLY" : "LATE",
              dark
            }
          });
          break;
        }
      case "dunkStart":
        {
          if (event.v >= .6) {
            this.chain.drop();
          }
          const record = dunks[event.k];
          const value5 = record && finishPhrases[record.id];
          this.stack = this.looks.next(roll());
          if (value5) {
            this.stack.ready(value5.lines);
          }
          break;
        }
      case "poster":
        {
          this.posterBy = event.a;
          this.posterAt = this.clock;
          const value6 = ankleCaptions.next(roll());
          const team3 = teamOf(event.a);
          const [value7, value8] = value6.star === "a" ? [event.a, event.b] : [event.b, event.a];
          this.shout(eventOffsets.poster, {
            kind: "poster",
            prio: 86,
            wait: .6,
            card: this.paste,
            away: screenFraction,
            star: event.a,
            other: event.b,
            data: {
              team: team3,
              side: 1,
              main: value6.top,
              a: athleteCaption(scene.cfg, value7),
              sub: value6.mid,
              b: athleteCaption(scene.cfg, value8),
              foot: value6.foot,
              img: this.env.app.portrait(scene.cfg.athletes[value7].id),
              dark
            }
          });
          break;
        }
      case "dunk":
        {
          const record2 = dunks[event.k];
          this.from[event.a].at = -9;
          if (!record2 || this.posterBy === event.a && this.clock - this.posterAt < .4) {
            break;
          }
          const value9 = finishPhrases[record2.id] ?? {
            lines: [record2.name.toUpperCase()],
            say: finishPhrases.slam.say
          };
          const team4 = teamOf(event.a);
          const value10 = this.broke.by === event.a && this.clock - this.broke.at < linksBeforeFull;
          const value11 = this.took.team === team4 && this.clock - this.took.at < linksBeforeFull;
          const iterator = value10 ? calloutPhrases.brokeSub : value11 ? calloutPhrases.stoleSub : event.b >= 0 && roll() < .6 ? fakeReplies : value9.say;
          this.shout(eventOffsets.dunk[record2.tier], {
            kind: record2.tier === 1 ? "slam" : "dunk",
            prio: 34 + record2.tier * 9,
            wait: record2.tier > 2 ? .5 : 0,
            card: this.stack,
            away: screenFraction,
            star: event.a,
            other: event.b,
            data: {
              team: team4,
              side: 1,
              main: record2.name.toUpperCase(),
              lines: value9.lines,
              sub: fillCallout(iterator.next(roll()), formatValues(team4, event.a, value10 ? this.broke.who : event.b)),
              size: record2.tier,
              dark
            }
          });
          break;
        }
      case "oop":
        {
          const team5 = teamOf(event.a);
          this.from[event.a].at = -9;
          this.shout(eventOffsets.oop, {
            kind: "oop",
            prio: 77,
            wait: .5,
            card: this.arc,
            away: screenFraction,
            star: event.a,
            data: {
              team: team5,
              side: attackSign(team5),
              main: calloutPhrases.oop.next(roll()),
              sub: fillCallout(calloutPhrases.oopSub.next(roll()), formatValues(team5)),
              dark
            }
          });
          break;
        }
      case "block":
        {
          this.sky = -1;
          const team6 = teamOf(event.a);
          const value12 = calloutPhrases.block.next(roll());
          this.took.team = team6;
          this.took.at = this.clock;
          this.shout(event.k === 1 ? eventOffsets.block : 0, {
            kind: "block",
            prio: 75,
            wait: .5,
            card: this.sign,
            away: screenFraction,
            star: event.a,
            other: event.b,
            data: {
              team: team6,
              side: 1,
              main: fillCallout(value12.t, formatValues(team6)),
              sub: fillCallout(value12.s, formatValues(team6)),
              luck: roll(),
              dark
            }
          });
          break;
        }
      case "steal":
      case "intercept":
        {
          if (event.b < 0) {
            break;
          }
          const team7 = teamOf(event.a);
          const matches = event.type === "intercept";
          this.took.team = team7;
          this.took.at = this.clock;
          this.say("banner", {
            kind: "steal",
            prio: 60,
            wait: .35,
            card: this.label,
            away: screenFraction,
            data: {
              team: team7,
              side: 1,
              main: (matches ? calloutPhrases.intercept : calloutPhrases.steal).next(roll()),
              a: athleteCaption(scene.cfg, event.a),
              b: athleteCaption(scene.cfg, event.b),
              dark
            }
          });
          break;
        }
      case "turnover":
        this.chain.settle(false);
        break;
      case "chargeBank":
        if (event.k === this.chain.team) {
          this.chain.settle(true);
        }
        break;
      case "shotClock":
        this.say("board", {
          kind: "clock",
          prio: 58,
          wait: .5,
          card: this.ribbon,
          data: {
            team: -1,
            side: 1,
            main: calloutPhrases.clock.next(roll()),
            sub: calloutPhrases.clockSub.next(roll()),
            dark
          }
        });
        break;
      case "score":
        this.onScore(event, scene, formatValues, dark);
        break;
      case "gamePoint":
        {
          const team8 = event.k === 1 ? 1 : 0;
          const value13 = Math.min(view.score[0], view.score[1]) >= scene.cfg.rules.target - 1 && scene.cfg.rules.winByTwo;
          this.say("board", {
            kind: "gamepoint",
            prio: 80,
            wait: 3.5,
            card: this.ribbon,
            data: {
              team: team8,
              side: 1,
              main: calloutPhrases.gamePoint.next(),
              sub: value13 ? "win by two, no favors" : fillCallout((event.v === 2 ? calloutPhrases.gamePointDeep : calloutPhrases.gamePointSub).next(roll()), formatValues(team8)),
              size: 2,
              dark
            }
          });
          break;
        }
      case "lightsOut":
        {
          const team9 = event.k === 1 ? 1 : 0;
          this.quiet(1.5);
          this.say("banner", {
            kind: "lightsout",
            prio: 95,
            wait: .4,
            card: this.lamp,
            centre: true,
            data: {
              team: team9,
              side: 1,
              main: "LIGHTS OUT",
              sub: fillCallout(calloutPhrases.lightsOutSub.next(roll()), formatValues(team9)),
              size: 1,
              dark: true
            }
          });
          break;
        }
      case "special":
        {
          const team10 = event.k === 1 ? 1 : 0;
          const entry = teamSpecials[event.v];
          if (!entry) {
            break;
          }
          this.quiet(1.2);
          this.say("banner", {
            kind: "special",
            prio: 95,
            wait: .4,
            card: this.power,
            centre: true,
            data: {
              team: team10,
              side: 1,
              main: entry.name,
              sub: fillCallout(calloutPhrases.special[entry.id].next(roll()), formatValues(team10)),
              size: event.v,
              dark
            }
          });
          break;
        }
      case "specialEnd":
        {
          if (scene.view.phase === matchPhases.GameOver) {
            break;
          }
          const team11 = event.k === 1 ? 1 : 0;
          const value14 = teamSpecials[event.v]?.name ?? "";
          if (event.a < 0) {
            this.say("board", {
              kind: "power",
              prio: 20,
              wait: .6,
              card: this.ribbon,
              data: {
                team: team11,
                side: 1,
                main: `${value14} IS OVER`
              }
            });
          } else {
            this.say("board", {
              kind: "power",
              prio: 60,
              wait: .8,
              card: this.ribbon,
              data: {
                team: 1 - team11,
                side: 1,
                main: calloutPhrases.plug.next(roll()),
                sub: fillCallout(calloutPhrases.plugSub.next(roll()), formatValues(1 - team11))
              }
            });
          }
          break;
        }
      case "lightsOn":
        {
          const team12 = event.k === 1 ? 1 : 0;
          if (scene.view.phase === matchPhases.GameOver) {
            break;
          }
          if (event.v < .5) {
            this.say("board", {
              kind: "power",
              prio: 20,
              wait: .6,
              card: this.ribbon,
              data: {
                team: team12,
                side: 1,
                main: calloutPhrases.powerBack.next(roll())
              }
            });
            break;
          }
          const team13 = 1 - team12;
          this.say("banner", {
            kind: "lightson",
            prio: 94,
            wait: .4,
            card: this.lampOn,
            centre: true,
            hush: 1.2,
            data: {
              team: team13,
              side: 1,
              main: "LIGHTS ON",
              sub: fillCallout(calloutPhrases.lightsOnSub.next(roll()), formatValues(team13)),
              size: 0
            }
          });
          break;
        }
      case "win":
        {
          const team14 = event.k === 1 ? 1 : 0;
          this.lanes.board.clear();
          this.inbox = this.inbox.filter(record3 => record3.id !== "board");
          if ((scene.replayIn ?? -1) >= 0) {
            break;
          }
          const centre = view.phaseT > .6;
          const options2 = {
            kind: "win",
            prio: 100,
            wait: 2,
            card: this.winner,
            centre,
            away: screenFraction,
            star: view.scorer,
            hush: 3,
            data: {
              team: team14,
              side: 1,
              main: this.crews[team14],
              a: calloutPhrases.winMain.next(roll()),
              sub: fillCallout(calloutPhrases.winSub.next(roll()), formatValues(team14)),
              dark
            }
          };
          if (centre) {
            this.say("banner", options2);
          } else {
            this.later("banner", options2, 1.2);
          }
          break;
        }
    }
  }
  onScore(event, frame, formatValues, dark) {
    if (frame.cfg.rules.practice) {
      return;
    }
    const view = frame.view;
    const team = event.k === 1 ? 1 : 0;
    const [teamScore, opponentScore] = [view.score[team], view.score[1 - team]];
    if (event.a >= 0 && event.a === this.sky) {
      this.say("banner", {
        kind: "moon",
        prio: 78,
        wait: .5,
        card: this.arc,
        away: this.screenX(frame, event.x, event.y, event.z),
        star: event.a,
        data: {
          team,
          side: attackSign(team),
          main: calloutPhrases.moon.next(),
          sub: fillCallout(calloutPhrases.moonSub.next(this.roll()), formatValues(team)),
          dark
        }
      });
    }
    this.sky = -1;
    const release = this.from[event.a];
    const distanceMeters = release && this.clock - release.at < 4 ? lengthXZ(attackSign(team) * courtDimensions.hoopX - release.x, release.z) : 0;
    if (distanceMeters > 8.3) {
      this.say("near", {
        kind: "tape",
        prio: 45,
        wait: .4,
        card: this.tape,
        who: event.a,
        data: {
          team,
          side: -attackSign(team),
          main: `${distanceMeters.toFixed(1)} M`,
          sub: fillCallout(calloutPhrases.deepSub.next(this.roll()), formatValues(team)),
          dark
        }
      });
    } else {
      if (distanceMeters > 0 && release.pure && localPlayer(frame, event.a)) {
        this.say("aim", {
          kind: "cash",
          prio: 32,
          wait: .3,
          card: this.dot,
          who: event.a,
          data: {
            team,
            side: 0,
            main: calloutPhrases.cash.next(this.roll()),
            dark
          }
        });
      }
    }
    const leadSign = Math.sign(view.score[0] - view.score[1]);
    if (leadSign !== 0 && this.leader !== 0 && leadSign !== this.leader && teamScore + opponentScore >= 6 && teamScore < frame.cfg.rules.target) {
      const value4 = calloutPhrases.lead.next(this.roll());
      const value5 = formatValues(team, -1, -1, teamScore - opponentScore);
      this.say("board", {
        kind: "lead",
        prio: 50,
        wait: 2.6,
        card: this.ribbon,
        data: {
          team,
          side: 1,
          main: fillCallout(value4.t, value5),
          sub: fillCallout(value4.s, value5),
          dark
        }
      });
    }
    if (leadSign !== 0) {
      this.leader = leadSign;
    }
    const runPoints = view.run[team];
    if (runPoints >= 6 && runPoints - event.v < Math.floor(runPoints / 3) * 3) {
      this.say("board", {
        kind: "run",
        prio: 52,
        wait: 2.6,
        card: this.ribbon,
        data: {
          team,
          side: 1,
          main: fillCallout(calloutPhrases.run.next(), formatValues(team, -1, -1, runPoints)),
          sub: fillCallout(calloutPhrases.runSub.next(this.roll()), formatValues(team)),
          dark
        }
      });
    }
  }
  quiet(seconds) {
    this.hush = Math.max(this.hush, seconds);
    this.lanes.near.clear();
    this.lanes.aim.clear();
    const {
      board
    } = this.lanes;
    board.queue.length = 0;
    if (board.next && board.next.prio < 80) {
      board.next = null;
    }
  }
  say(laneId, job) {
    this.inbox.push({
      id: laneId,
      job
    });
  }
  shout(delaySeconds, job) {
    if (delaySeconds > 0 && !this.env.calm) {
      this.later("banner", job, delaySeconds);
    } else {
      this.say("banner", job);
    }
  }
  later(laneId, job, delaySeconds, readyWhen) {
    this.held.push({
      id: laneId,
      job,
      left: delaySeconds,
      when: readyWhen
    });
  }
  admit(laneId, job) {
    const lastWriteSeconds = this.last.get(job.kind) ?? -99;
    if (this.clock - lastWriteSeconds < (calloutCooldowns[job.kind] ?? 0) || this.hush > 0 && job.prio < 80) {
      return;
    }
    if (job.hush) {
      this.quiet(job.hush);
    }
    const lane = this.lanes[laneId];
    const current = lane.now;
    if (current && job.prio > current.job.prio + 6 && current.t < current.dur - .12) {
      current.dur = current.t + current.job.card.cut();
      lane.queue.length = 0;
    } else if (!current && (lane.next ? job.prio > lane.next.prio + 6 : !lane.queue.length && lane.rest <= 0)) {
      this.write(laneId, job);
      return;
    }
    lane.queue.push({
      job,
      age: 0
    });
    lane.queue.sort((left, right) => right.job.prio - left.job.prio);
    lane.queue.length = Math.min(lane.queue.length, 2);
  }
  write(laneId, job, queuedSeconds = 0) {
    this.lanes[laneId].next = job;
    if (laneId === "board") {
      this.stood = queuedSeconds;
      this.free = 0;
    }
    this.last.set(job.kind, this.clock);
    job.card.write(job.data);
  }
  start(laneId, job) {
    const lane = this.lanes[laneId];
    const {
      card,
      data
    } = job;
    const {
      u: scale
    } = this.env;
    const box = {
      x: 0,
      y: 0,
      w: card.w * scale,
      h: card.h * scale
    };
    const active = {
      job,
      t: 0,
      dur: 0,
      box,
      dx: 0,
      dy: 0,
      y: 0,
      push: 0,
      faded: false
    };
    let {
      side
    } = data;
    if (laneId === "banner") {
      const value4 = this.placeBanner(box, job);
      if (card !== this.arc) {
        side = value4;
      }
    } else {
      if (laneId !== "board") {
        this.placeNear(active);
      } else {
        this.placeBoard(box);
      }
    }
    active.y = box.y;
    active.dur = card.play(data, side);
    lane.now = active;
    lane.next = null;
    this.pos.get(card).fade.set("1");
    this.pos.get(card).pos.set(box.x, box.y);
  }
  placeBanner(box, job) {
    const {
      w: env,
      h: env2,
      u: env3,
      left,
      right
    } = this.env;
    const value4 = 40 * env3;
    const value5 = env2 - box.h - 92 * env3;
    const value6 = job.centre && job.kind === "win" ? [value5 + 30 * env3] : job.centre ? [value5, env2 * .5 - box.h * .3, env2 * .2] : [value5 - 30 * env3, env2 * .56 - box.h / 2, env2 * .4 - box.h / 2, 150 * env3];
    const value7 = job.centre ? [[(env - box.w) / 2, 0]] : [[left + value4 * .4, -1], [right - box.w - value4 * .4, 1], [env * .5 - box.w / 2, 0], [env * .5 - box.w - value4 * 4, -1], [env * .5 + value4 * 4, 1]];
    const avoidFraction = job.away ?? .5;
    let bestCost = 1 / 0;
    let result2 = value7[0][0];
    let result3 = value6[0];
    let result4 = 1;
    for (const [item26, [item27, item28]] of value7.entries()) {
      for (const [item29, item30] of value6.entries()) {
        const point = {
          x: item27,
          y: item30,
          w: box.w,
          h: box.h
        };
        if (item30 < 110 * env3 || item30 + box.h > env2 - 20 * env3 || item27 < 0 || item27 + box.w > env) {
          continue;
        }
        const value8 = Math.abs((item27 + box.w / 2) / env - avoidFraction);
        const value9 = this.field.cost(point) + 26 * this.over(point, job.star) + 8 * this.over(point, job.other) + this.taken(point, "banner", job.kind !== "seven") + (this.rimAt(point, item27, 0, 0) ? 24 : 0) + item29 * .55 + (item26 > 1 ? .6 : 0) + (value8 < .3 && !job.centre ? 2.2 : 0);
        if (value9 < bestCost) {
          bestCost = value9;
          result2 = item27;
          result3 = item30;
          result4 = item28 || (avoidFraction < .5 ? 1 : -1);
        }
      }
    }
    box.x = result2;
    box.y = result3;
    return result4;
  }
  placeNear(active) {
    const {
      u: env
    } = this.env;
    const {
      field
    } = this;
    const {
      job,
      box
    } = active;
    const athleteIndex = job.who ?? 0;
    const value4 = field.ppm[athleteIndex];
    const anchor = job.low ? field.feet[athleteIndex] : field.head[athleteIndex];
    const point = this.body(athleteIndex);
    const value5 = job.other !== undefined && job.other >= 0 && field.head[job.other].x > anchor.x ? -1 : 1;
    const apply3 = value7 => [value7 > 0 ? point.x + point.w - anchor.x + 14 * env : point.x - anchor.x - box.w - 14 * env, point.y + point.h - anchor.y - box.h];
    const offsets = job.low ? [apply3(value5), apply3(-value5), [-box.w / 2, point.y + point.h - anchor.y + 10 * env], [-box.w / 2, point.y - anchor.y - box.h - 30 * env]] : [[value4 * .42, -box.h * .2], [-value4 * .42 - box.w, -box.h * .2], [-box.w / 2, -box.h - value4 * .5], [value4 * .5, value4 * .7], [-value4 * .5 - box.w, value4 * .7]];
    let bestCost = 1 / 0;
    for (const [item26, [item27, item28]] of offsets.entries()) {
      const point2 = this.clamp({
        x: anchor.x + item27,
        y: anchor.y + item28,
        w: box.w,
        h: box.h
      });
      const value6 = field.cost(point2) + this.taken(point2, "near") + (job.low ? 20 * this.over(point2, athleteIndex) + 6 * this.over(point2, job.other) : 0) + item26 * .5 + Math.hypot(point2.x - anchor.x - item27, point2.y - anchor.y - item28) / (60 * env);
      if (value6 < bestCost) {
        bestCost = value6;
        active.dx = point2.x - anchor.x;
        active.dy = point2.y - anchor.y;
        box.x = point2.x;
        box.y = point2.y;
      }
    }
  }
  taken(box, laneId, includeChain = true) {
    let penalty = includeChain && this.chain.active && overlapArea(box, this.chain.box) > 0 ? 6 : 0;
    for (const calloutLane of calloutLanes) {
      const now = this.lanes[calloutLane].now;
      if (calloutLane !== laneId && now && !now.faded && overlapArea(box, now.box) > 0) {
        penalty += 9;
      }
    }
    return penalty;
  }
  body(athleteIndex) {
    const {
      field,
      frame: box
    } = this;
    const head = field.head[athleteIndex];
    const feet = field.feet[athleteIndex];
    const bodyScale = Math.min(field.ppm[athleteIndex], this.env.h * .4);
    box.x = Math.min(head.x, feet.x) - bodyScale * .36;
    box.y = Math.min(head.y - bodyScale * .3, feet.y - bodyScale * .55);
    box.w = Math.abs(head.x - feet.x) + bodyScale * .72;
    box.h = Math.max(head.y, feet.y) + bodyScale * .12 - box.y;
    return box;
  }
  over(box, athleteIndex = -1) {
    if (athleteIndex < 0 || !this.field.front[athleteIndex]) {
      return 0;
    }
    const body = this.body(athleteIndex);
    return overlapArea(box, body) / Math.max(1, body.w * body.h);
  }
  placeBoard(box) {
    box.x = (this.env.w - box.w) / 2;
    box.y = (104 + this.boardDrop) * this.env.u;
    box.x = this.pass(box, 1 / 0, 110 * this.env.u);
  }
  pass(box, maxShift, verticalPadding = 0) {
    const {
      u: scale,
      left,
      right
    } = this.env;
    let bestX = box.x;
    let bestShift = maxShift;
    if (!this.rimAt(box, box.x, 38 * scale, verticalPadding)) {
      return bestX;
    }
    for (let index16 = 48 * scale; bestShift === maxShift && index16 > 0; index16 -= 34 * scale) {
      for (const rim of this.field.rims) {
        for (let index17 = 0; index17 < 2; index17++) {
          const value4 = index17 ? rim.x + rim.w + index16 : rim.x - index16 - box.w;
          const value5 = Math.abs(value4 - box.x);
          if (rim.w > 0 && value5 < bestShift && value4 > left + 16 * scale && value4 + box.w < right - 16 * scale && !this.rimAt(box, value4, index16 * .8, verticalPadding)) {
            bestShift = value5;
            bestX = value4;
          }
        }
      }
    }
    return bestX;
  }
  rimAt(box, x, horizontalPadding, verticalPadding) {
    for (const rim of this.field.rims) {
      if (rim.w > 0 && box.y < rim.y + rim.h + verticalPadding && box.y + box.h > rim.y - verticalPadding && x < rim.x + rim.w + horizontalPadding && x + box.w > rim.x - horizontalPadding) {
        return true;
      }
    }
    return false;
  }
  queues(job, elapsedSeconds) {
    const {
      strip,
      spoken: speechBox
    } = this;
    const {
      banner
    } = this.lanes;
    const {
      u: scale
    } = this.env;
    strip.w = job.card.w * scale;
    strip.h = job.card.h * scale;
    this.placeBoard(strip);
    this.stood += elapsedSeconds;
    this.free = speechBox || banner.now || banner.next || this.field.covers(strip) ? -.12 : this.free + elapsedSeconds;
    return this.free < 0 && this.stood < job.wait;
  }
  clamp(box) {
    const {
      u: scale,
      h: height,
      left,
      right
    } = this.env;
    box.x = Math.min(Math.max(box.x, left), right - box.w);
    box.y = Math.min(Math.max(box.y, 108 * scale), height - box.h - 24 * scale);
    return box;
  }
  screenX(frame, worldX, worldY, worldZ) {
    frame.project(this.w.set(worldX, worldY, worldZ), this.p);
    return this.p.x / this.env.w;
  }
  update(dt, scene) {
    this.clock += dt;
    this.hush = Math.max(0, this.hush - dt);
    for (const calloutLane of calloutLanes) {
      const {
        next
      } = this.lanes[calloutLane];
      if (next && !(calloutLane === "board" && this.queues(next, dt))) {
        this.start(calloutLane, next);
      }
    }
    const {
      heard: previousInbox,
      held: delayedJobs
    } = this;
    for (let index16 = delayedJobs.length; index16-- > 0;) {
      const delayedJob = delayedJobs[index16];
      if (!((delayedJob.left -= dt) > 0 && !delayedJob.when?.(scene))) {
        delayedJobs.splice(index16, 1);
        this.inbox.push(delayedJob);
      }
    }
    if (previousInbox.length) {
      const index17 = previousInbox.findIndex(item27 => item27.job.kind === "lightson");
      if (index17 >= 0 && [...previousInbox, ...delayedJobs, ...this.inbox].some(item27 => contactActions.has(item27.job.kind))) {
        const {
          id,
          job
        } = previousInbox.splice(index17, 1)[0];
        this.later(id, job, retryWindow);
      }
      previousInbox.sort((left, right) => right.job.prio - left.job.prio);
      for (const {
        id: id2,
        job: job2
      } of previousInbox) {
        this.admit(id2, job2);
      }
      previousInbox.length = 0;
    }
    this.heard = this.inbox;
    this.inbox = previousInbox;
    for (const calloutLane2 of calloutLanes) {
      const iterator = this.lanes[calloutLane2];
      iterator.rest = Math.max(0, iterator.rest - dt);
      for (const item26 of iterator.queue) {
        item26.age += dt;
      }
      const now = iterator.now;
      if (now) {
        now.t += dt;
        if (now.t >= now.dur) {
          now.job.card.stop();
          iterator.now = null;
          iterator.rest = laneRest;
        } else {
          this.track(calloutLane2, now, dt);
        }
      }
      if (!iterator.now && !iterator.next && iterator.rest <= 0) {
        let result2 = iterator.queue.shift();
        for (; result2 && result2.age > result2.job.wait + .2;) {
          result2 = iterator.queue.shift();
        }
        if (result2) {
          this.write(calloutLane2, result2.job, result2.age);
        }
      }
    }
    const nearCallout = this.lanes.near.now;
    const {
      now: currentBanner,
      next: nextBanner
    } = this.lanes.banner;
    this.chain.update(dt, scene, this.hush > 0 || (currentBanner ?? nextBanner ? (currentBanner?.job ?? nextBanner).kind === "seven" : false), nearCallout && !nearCallout.faded ? nearCallout.box : null, this.spoken);
  }
  track(laneId, active, elapsedSeconds) {
    const {
      box,
      job
    } = active;
    const cardControls = this.pos.get(job.card);
    if ((laneId === "near" || laneId === "aim") && !job.low) {
      const point = this.field.head[job.who ?? 0];
      box.x = point.x + active.dx;
      box.y = point.y + active.dy;
      this.clamp(box);
    } else {
      if (job.low) {
        const point2 = this.field.feet[job.who ?? 0];
        const value4 = 1 - Math.exp(-12 * elapsedSeconds);
        const {
          u: env,
          h: env2
        } = this.env;
        const point3 = this.lanes.banner.now?.box;
        const value5 = 12 * env;
        box.x += (point2.x + active.dx - box.x) * value4;
        active.y += (point2.y + active.dy - active.y) * value4;
        let result2 = 0;
        if (point3 && box.x < point3.x + point3.w && box.x + box.w > point3.x && active.y < point3.y + point3.h + value5 && active.y + box.h > point3.y - value5) {
          const value6 = point3.y + point3.h + value5;
          result2 = (box.y + box.h / 2 > point3.y + point3.h / 2 && value6 + box.h * .8 < env2 - 24 * env ? value6 : point3.y - value5 - box.h) - active.y;
        }
        active.push += (result2 - active.push) * value4;
        box.y = active.y + active.push;
        this.clamp(box);
      }
      if (laneId === "board") {
        box.y = (104 + this.boardDrop) * this.env.u;
      }
      if (!this.env.calm && active.t < active.dur - .25) {
        box.x += (this.pass(box, 260 * this.env.u) - box.x) * (1 - Math.exp(-26 * elapsedSeconds));
      }
    }
    cardControls.pos.set(box.x, box.y);
    active.faded = job.kind !== "win" && this.field.covers(box);
    cardControls.fade.set(active.faded ? "0.14" : "1");
  }
}

export { CalloutDirector }
