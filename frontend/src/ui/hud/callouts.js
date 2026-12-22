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
class CalloutDirector {
  constructor(value4, value5, value6, env, field) {
    this.env = env;
    this.field = field;
    this.chain = new ComboCard(value4, env, field);
    const apply3 = value7 => {
      this.pos.set(value7, {
        pos: new ScreenTransform(value7.root),
        fade: new StyleProperty(value7.root, "opacity")
      });
      return value7;
    };
    this.slip = apply3(new SlipCard(value4, env));
    this.dot = apply3(new DotCard(value4, env));
    this.tape = apply3(new TapeCard(value4, env));
    this.stacks = calloutStyles.map(item28 => apply3(new PosterCard(value5, env, item28)));
    this.looks = new PhraseRotation(this.stacks);
    this.stack = this.stacks[0];
    this.sign = apply3(new SignCard(value5, env));
    this.paste = apply3(new PasteCard(value5, env));
    this.label = apply3(new LabelCard(value5, env));
    this.arc = apply3(new ArcCard(value5, env));
    this.lamp = apply3(new LampCard(value5, env));
    this.lampOn = apply3(new LampCard(value5, env));
    this.power = apply3(new PowerCard(value5, env));
    this.winner = apply3(new WinCard(value5, env));
    this.ribbon = apply3(new RibbonCard(value6, env));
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
  begin(first, context) {
    this.clear();
    this.crews = [teamCaption(first, context.cfg, 0), teamCaption(first, context.cfg, 1)];
    this.leader = Math.sign(context.view.score[0] - context.view.score[1]);
    this.last.clear();
    this.sky = -1;
    this.broke.at = this.took.at = -linksBeforeFull;
    if (first.match?.mode === "online") {
      resetPhrases();
    }
    measureTogether(() => this.lookUp(context));
    for (const item28 of this.env.team) {
      cloudCanvas(item28);
    }
  }
  lookUp(value4) {
    const {
      cfg
    } = value4;
    const items = cfg.athletes.map((item40, index17) => athleteCaption(cfg, index17));
    for (const item28 of items) {
      measuredWidth(item28, 62);
      for (const item29 of calloutPhrases.block.all) {
        if (item29.t.includes("{a}")) {
          measuredWidth(fillCallout(item29.t, {
            a: item28
          }), 88);
        }
      }
    }
    for (const item30 of calloutPhrases.block.all) {
      if (!item30.t.includes("{")) {
        measuredWidth(item30.t, 88);
      }
    }
    for (const item31 of ankleCaptions.all) {
      measuredWidth(item31.top, 125);
      measuredWidth(item31.mid, 100, 700);
    }
    for (const item32 of [...calloutPhrases.perfect.all, ...calloutPhrases.cash.all]) {
      measuredWidth(item32, 118);
    }
    for (const item33 of calloutPhrases.winMain.all) {
      measuredWidth(item33, 125);
    }
    for (const item34 of [...calloutPhrases.steal.all, ...calloutPhrases.intercept.all]) {
      measuredWidth(item34, 112);
    }
    for (const item35 of [...teamSpecials.map(entry => entry.name), "LIGHTS ON", "EARLY", "LATE", ...this.crews, ...calloutPhrases.oop.all, ...calloutPhrases.moon.all, ...calloutPhrases.clock.all, ...calloutPhrases.powerBack.all, ...calloutPhrases.gamePoint.all]) {
      measuredWidth(item35, 62);
    }
    for (const item36 of [0, 1]) {
      const options2 = {
        c: this.crews[item36],
        o: this.crews[1 - item36]
      };
      for (const item37 of calloutPhrases.lead.all) {
        measuredWidth(fillCallout(item37.t, options2), 62);
      }
      for (const item38 of calloutPhrases.run.all) {
        for (let index16 = 6; index16 < 22; index16++) {
          measuredWidth(fillCallout(item38, {
            ...options2,
            n: String(index16)
          }), 62);
        }
      }
    }
    for (const item39 of new Set([...calloutPhrases.oop.all, ...calloutPhrases.moon.all, ...Object.values(finishPhrases).flatMap(value5 => value5.lines), ...this.crews].join(""))) {
      measuredWidth(item39 === " " ? " " : item39, 62);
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
    for (const [item28, {
      pos: item29,
      fade: item30
    }] of this.pos) {
      item28.play(item28 === this.lampOn ? {
        ...collection,
        main: "LIGHTS ON",
        size: 0
      } : dark && item28 === this.ribbon ? {
        ...collection,
        size: 0
      } : collection);
      item29.set(result2 % 4 * env / 4, (result2++ >> 2) * env2 / 4);
      item30.set(dark ? "0.5" : "1");
    }
    this.chain.rehearse();
    return () => {
      for (const item31 of this.pos.keys()) {
        item31.stop();
      }
      this.chain.reset();
      this.heap?.classList.add("is-shut");
    };
  }
  letter(value4) {
    const {
      cfg
    } = value4;
    const items = cfg.athletes.map((item34, index16) => athleteCaption(cfg, index16));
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
    apply3(this.sign, calloutPhrases.block.all.flatMap(value6 => value6.t.includes("{a}") ? items.map(item34 => fillCallout(value6.t, {
      a: item34
    })) : value6.t));
    for (const item28 of ankleCaptions.all) {
      apply3(this.paste, [item28.top], {
        sub: item28.mid
      });
    }
    for (const item29 of items) {
      apply3(this.paste, [ankleCaptions.all[0].top], {
        a: item29,
        b: item29
      });
      apply3(this.label, [""], {
        a: item29,
        b: item29
      });
    }
    for (const item30 of calloutPhrases.winMain.all) {
      apply3(this.winner, this.crews, {
        a: item30
      });
    }
    for (const stack of this.stacks) {
      for (const dunk of dunks) {
        apply3(stack, [""], {
          lines: finishPhrases[dunk.id]?.lines ?? [dunk.name.toUpperCase()],
          size: dunk.tier
        });
      }
      for (const item31 of calloutPhrases.seven.all) {
        apply3(stack, [""], {
          lines: item31.split(" "),
          size: 4
        });
      }
    }
    measureTogether(() => {
      for (const [item34, item35] of items2) {
        item34.write(item35);
      }
    });
    this.heap?.remove();
    const value5 = this.heap = htmlElement("hud hud-heap", this.env.root.parentElement);
    const apply4 = value6 => {
      value5.append(value6.cloneNode(true));
    };
    for (const [item32, item33] of items2) {
      item32.write(item33);
      apply4(item32.root);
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
      now
    } = board;
    const job = now && now.t < .9 ? now.job : board.next ?? board.queue[0]?.job;
    this.clear();
    if (job && job.wait > 1) {
      board.queue.push({
        job,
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
    return !this.chain.active && !this.inbox.length && !this.heard.length && !this.held.length && calloutLanes.every(item28 => !this.lanes[item28].now && !this.lanes[item28].next && !this.lanes[item28].queue.length);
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
    const value4 = board.next ?? (board.now && board.now.t < .7 ? board.now.job : null);
    return !!value4 && value4.prio >= 80 || this.inbox.length > 0 || this.heard.length > 0 || this.held.length > 0 || !!banner.next || !!near.next || !!banner.now && banner.now.t < banner.now.dur - .3 || !!near.now && near.now.t < near.now.dur - .45;
  }
  get news() {
    const {
      now,
      next
    } = this.lanes.board;
    return !!next || !!now && now.t < now.dur - .25;
  }
  hits(value4) {
    if (this.chain.active && overlapArea(value4, this.chain.box) > 0) {
      return true;
    }
    for (const calloutLane of calloutLanes) {
      const now = this.lanes[calloutLane].now;
      if (now && !now.faded && overlapArea(value4, now.box) > 0) {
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
    const state = scene.view;
    const dark = state.lightsTeam >= 0;
    const apply3 = (x, y = event.a, z = event.b, w = 0) => ({
      a: y >= 0 ? athleteCaption(scene.cfg, y) : "",
      b: z >= 0 ? athleteCaption(scene.cfg, z) : "",
      c: this.crews[x],
      o: this.crews[1 - x],
      n: String(w)
    });
    const away = this.screenX(scene, event.x, event.y, event.z);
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
            away,
            star: event.a,
            data: {
              team,
              side: 1,
              main,
              lines: main.split(" "),
              sub: fillCallout(calloutPhrases.sevenSub.next(roll()), apply3(team)),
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
          const apply4 = (iterator2, second) => {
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
              side: away < .5 ? -1 : 1,
              main: apply4(calloutPhrases.ankles, /ANKLES|KNEES|TWISTED/),
              sub: fillCallout(apply4(calloutPhrases.anklesSub, /handrail|stairs|shoes/), apply3(team2)),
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
            x: state.athletes[event.a].x,
            z: state.athletes[event.a].z,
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
            away,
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
            away,
            star: event.a,
            other: event.b,
            data: {
              team: team4,
              side: 1,
              main: record2.name.toUpperCase(),
              lines: value9.lines,
              sub: fillCallout(iterator.next(roll()), apply3(team4, event.a, value10 ? this.broke.who : event.b)),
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
            away,
            star: event.a,
            data: {
              team: team5,
              side: attackSign(team5),
              main: calloutPhrases.oop.next(roll()),
              sub: fillCallout(calloutPhrases.oopSub.next(roll()), apply3(team5)),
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
            away,
            star: event.a,
            other: event.b,
            data: {
              team: team6,
              side: 1,
              main: fillCallout(value12.t, apply3(team6)),
              sub: fillCallout(value12.s, apply3(team6)),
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
            away,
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
        this.onScore(event, scene, apply3, dark);
        break;
      case "gamePoint":
        {
          const team8 = event.k === 1 ? 1 : 0;
          const value13 = Math.min(state.score[0], state.score[1]) >= scene.cfg.rules.target - 1 && scene.cfg.rules.winByTwo;
          this.say("board", {
            kind: "gamepoint",
            prio: 80,
            wait: 3.5,
            card: this.ribbon,
            data: {
              team: team8,
              side: 1,
              main: calloutPhrases.gamePoint.next(),
              sub: value13 ? "win by two, no favors" : fillCallout((event.v === 2 ? calloutPhrases.gamePointDeep : calloutPhrases.gamePointSub).next(roll()), apply3(team8)),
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
              sub: fillCallout(calloutPhrases.lightsOutSub.next(roll()), apply3(team9)),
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
              sub: fillCallout(calloutPhrases.special[entry.id].next(roll()), apply3(team10)),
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
                sub: fillCallout(calloutPhrases.plugSub.next(roll()), apply3(1 - team11))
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
              sub: fillCallout(calloutPhrases.lightsOnSub.next(roll()), apply3(team13)),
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
          const centre = state.phaseT > .6;
          const options2 = {
            kind: "win",
            prio: 100,
            wait: 2,
            card: this.winner,
            centre,
            away,
            star: state.scorer,
            hush: 3,
            data: {
              team: team14,
              side: 1,
              main: this.crews[team14],
              a: calloutPhrases.winMain.next(roll()),
              sub: fillCallout(calloutPhrases.winSub.next(roll()), apply3(team14)),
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
  onScore(point, context, callback, dark) {
    if (context.cfg.rules.practice) {
      return;
    }
    const view = context.view;
    const team = point.k === 1 ? 1 : 0;
    const [items, items2] = [view.score[team], view.score[1 - team]];
    if (point.a >= 0 && point.a === this.sky) {
      this.say("banner", {
        kind: "moon",
        prio: 78,
        wait: .5,
        card: this.arc,
        away: this.screenX(context, point.x, point.y, point.z),
        star: point.a,
        data: {
          team,
          side: attackSign(team),
          main: calloutPhrases.moon.next(),
          sub: fillCallout(calloutPhrases.moonSub.next(this.roll()), callback(team)),
          dark
        }
      });
    }
    this.sky = -1;
    const point2 = this.from[point.a];
    const value4 = point2 && this.clock - point2.at < 4 ? lengthXZ(attackSign(team) * courtDimensions.hoopX - point2.x, point2.z) : 0;
    if (value4 > 8.3) {
      this.say("near", {
        kind: "tape",
        prio: 45,
        wait: .4,
        card: this.tape,
        who: point.a,
        data: {
          team,
          side: -attackSign(team),
          main: `${value4.toFixed(1)} M`,
          sub: fillCallout(calloutPhrases.deepSub.next(this.roll()), callback(team)),
          dark
        }
      });
    } else {
      if (value4 > 0 && point2.pure && localPlayer(context, point.a)) {
        this.say("aim", {
          kind: "cash",
          prio: 32,
          wait: .3,
          card: this.dot,
          who: point.a,
          data: {
            team,
            side: 0,
            main: calloutPhrases.cash.next(this.roll()),
            dark
          }
        });
      }
    }
    const leader = Math.sign(view.score[0] - view.score[1]);
    if (leader !== 0 && this.leader !== 0 && leader !== this.leader && items + items2 >= 6 && items < context.cfg.rules.target) {
      const value5 = calloutPhrases.lead.next(this.roll());
      const value6 = callback(team, -1, -1, items - items2);
      this.say("board", {
        kind: "lead",
        prio: 50,
        wait: 2.6,
        card: this.ribbon,
        data: {
          team,
          side: 1,
          main: fillCallout(value5.t, value6),
          sub: fillCallout(value5.s, value6),
          dark
        }
      });
    }
    if (leader !== 0) {
      this.leader = leader;
    }
    const value7 = view.run[team];
    if (value7 >= 6 && value7 - point.v < Math.floor(value7 / 3) * 3) {
      this.say("board", {
        kind: "run",
        prio: 52,
        wait: 2.6,
        card: this.ribbon,
        data: {
          team,
          side: 1,
          main: fillCallout(calloutPhrases.run.next(), callback(team, -1, -1, value7)),
          sub: fillCallout(calloutPhrases.runSub.next(this.roll()), callback(team)),
          dark
        }
      });
    }
  }
  quiet(value4) {
    this.hush = Math.max(this.hush, value4);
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
  say(id, job) {
    this.inbox.push({
      id,
      job
    });
  }
  shout(first, second) {
    if (first > 0 && !this.env.calm) {
      this.later("banner", second, first);
    } else {
      this.say("banner", second);
    }
  }
  later(id, job, left, when) {
    this.held.push({
      id,
      job,
      left,
      when
    });
  }
  admit(first, job) {
    const value4 = this.last.get(job.kind) ?? -99;
    if (this.clock - value4 < (calloutCooldowns[job.kind] ?? 0) || this.hush > 0 && job.prio < 80) {
      return;
    }
    if (job.hush) {
      this.quiet(job.hush);
    }
    const iterator = this.lanes[first];
    const now = iterator.now;
    if (now && job.prio > now.job.prio + 6 && now.t < now.dur - .12) {
      now.dur = now.t + now.job.card.cut();
      iterator.queue.length = 0;
    } else if (!now && (iterator.next ? job.prio > iterator.next.prio + 6 : !iterator.queue.length && iterator.rest <= 0)) {
      this.write(first, job);
      return;
    }
    iterator.queue.push({
      job,
      age: 0
    });
    iterator.queue.sort((left, right) => right.job.prio - left.job.prio);
    iterator.queue.length = Math.min(iterator.queue.length, 2);
  }
  write(x, next, stood = 0) {
    this.lanes[x].next = next;
    if (x === "board") {
      this.stood = stood;
      this.free = 0;
    }
    this.last.set(next.kind, this.clock);
    next.card.write(next.data);
  }
  start(first, job) {
    const iterator = this.lanes[first];
    const {
      card,
      data
    } = job;
    const {
      u: env
    } = this.env;
    const box = {
      x: 0,
      y: 0,
      w: card.w * env,
      h: card.h * env
    };
    const items = {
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
    if (first === "banner") {
      const value4 = this.placeBanner(box, job);
      if (card !== this.arc) {
        side = value4;
      }
    } else {
      if (first !== "board") {
        this.placeNear(items);
      } else {
        this.placeBoard(box);
      }
    }
    items.y = box.y;
    items.dur = card.play(data, side);
    iterator.now = items;
    iterator.next = null;
    this.pos.get(card).fade.set("1");
    this.pos.get(card).pos.set(box.x, box.y);
  }
  placeBanner(point, second) {
    const {
      w: env,
      h: env2,
      u: env3,
      left,
      right
    } = this.env;
    const value4 = 40 * env3;
    const value5 = env2 - point.h - 92 * env3;
    const value6 = second.centre && second.kind === "win" ? [value5 + 30 * env3] : second.centre ? [value5, env2 * .5 - point.h * .3, env2 * .2] : [value5 - 30 * env3, env2 * .56 - point.h / 2, env2 * .4 - point.h / 2, 150 * env3];
    const value7 = second.centre ? [[(env - point.w) / 2, 0]] : [[left + value4 * .4, -1], [right - point.w - value4 * .4, 1], [env * .5 - point.w / 2, 0], [env * .5 - point.w - value4 * 4, -1], [env * .5 + value4 * 4, 1]];
    const value8 = second.away ?? .5;
    let ratio = 1 / 0;
    let result2 = value7[0][0];
    let result3 = value6[0];
    let result4 = 1;
    for (const [item28, [item29, item30]] of value7.entries()) {
      for (const [item31, item32] of value6.entries()) {
        const point2 = {
          x: item29,
          y: item32,
          w: point.w,
          h: point.h
        };
        if (item32 < 110 * env3 || item32 + point.h > env2 - 20 * env3 || item29 < 0 || item29 + point.w > env) {
          continue;
        }
        const value9 = Math.abs((item29 + point.w / 2) / env - value8);
        const value10 = this.field.cost(point2) + 26 * this.over(point2, second.star) + 8 * this.over(point2, second.other) + this.taken(point2, "banner", second.kind !== "seven") + (this.rimAt(point2, item29, 0, 0) ? 24 : 0) + item31 * .55 + (item28 > 1 ? .6 : 0) + (value9 < .3 && !second.centre ? 2.2 : 0);
        if (value10 < ratio) {
          ratio = value10;
          result2 = item29;
          result3 = item32;
          result4 = item30 || (value8 < .5 ? 1 : -1);
        }
      }
    }
    point.x = result2;
    point.y = result3;
    return result4;
  }
  placeNear(value4) {
    const {
      u: env
    } = this.env;
    const {
      field
    } = this;
    const {
      job,
      box
    } = value4;
    const value5 = job.who ?? 0;
    const value6 = field.ppm[value5];
    const point = job.low ? field.feet[value5] : field.head[value5];
    const point2 = this.body(value5);
    const value7 = job.other !== undefined && job.other >= 0 && field.head[job.other].x > point.x ? -1 : 1;
    const apply3 = value10 => [value10 > 0 ? point2.x + point2.w - point.x + 14 * env : point2.x - point.x - box.w - 14 * env, point2.y + point2.h - point.y - box.h];
    const value8 = job.low ? [apply3(value7), apply3(-value7), [-box.w / 2, point2.y + point2.h - point.y + 10 * env], [-box.w / 2, point2.y - point.y - box.h - 30 * env]] : [[value6 * .42, -box.h * .2], [-value6 * .42 - box.w, -box.h * .2], [-box.w / 2, -box.h - value6 * .5], [value6 * .5, value6 * .7], [-value6 * .5 - box.w, value6 * .7]];
    let ratio = 1 / 0;
    for (const [item28, [item29, item30]] of value8.entries()) {
      const point3 = this.clamp({
        x: point.x + item29,
        y: point.y + item30,
        w: box.w,
        h: box.h
      });
      const value9 = field.cost(point3) + this.taken(point3, "near") + (job.low ? 20 * this.over(point3, value5) + 6 * this.over(point3, job.other) : 0) + item28 * .5 + Math.hypot(point3.x - point.x - item29, point3.y - point.y - item30) / (60 * env);
      if (value9 < ratio) {
        ratio = value9;
        value4.dx = point3.x - point.x;
        value4.dy = point3.y - point.y;
        box.x = point3.x;
        box.y = point3.y;
      }
    }
  }
  taken(x, y, z = true) {
    let result2 = z && this.chain.active && overlapArea(x, this.chain.box) > 0 ? 6 : 0;
    for (const calloutLane of calloutLanes) {
      const now = this.lanes[calloutLane].now;
      if (calloutLane !== y && now && !now.faded && overlapArea(x, now.box) > 0) {
        result2 += 9;
      }
    }
    return result2;
  }
  body(value4) {
    const {
      field,
      frame
    } = this;
    const point = field.head[value4];
    const point2 = field.feet[value4];
    const minValue = Math.min(field.ppm[value4], this.env.h * .4);
    frame.x = Math.min(point.x, point2.x) - minValue * .36;
    frame.y = Math.min(point.y - minValue * .3, point2.y - minValue * .55);
    frame.w = Math.abs(point.x - point2.x) + minValue * .72;
    frame.h = Math.max(point.y, point2.y) + minValue * .12 - frame.y;
    return frame;
  }
  over(first, second = -1) {
    if (second < 0 || !this.field.front[second]) {
      return 0;
    }
    const value4 = this.body(second);
    return overlapArea(first, value4) / Math.max(1, value4.w * value4.h);
  }
  placeBoard(point) {
    point.x = (this.env.w - point.w) / 2;
    point.y = (104 + this.boardDrop) * this.env.u;
    point.x = this.pass(point, 1 / 0, 110 * this.env.u);
  }
  pass(point, y, z = 0) {
    const {
      u: env,
      left,
      right
    } = this.env;
    let result2 = point.x;
    let result3 = y;
    if (!this.rimAt(point, point.x, 38 * env, z)) {
      return result2;
    }
    for (let index16 = 48 * env; result3 === y && index16 > 0; index16 -= 34 * env) {
      for (const rim of this.field.rims) {
        for (let index17 = 0; index17 < 2; index17++) {
          const value4 = index17 ? rim.x + rim.w + index16 : rim.x - index16 - point.w;
          const value5 = Math.abs(value4 - point.x);
          if (rim.w > 0 && value5 < result3 && value4 > left + 16 * env && value4 + point.w < right - 16 * env && !this.rimAt(point, value4, index16 * .8, z)) {
            result3 = value5;
            result2 = value4;
          }
        }
      }
    }
    return result2;
  }
  rimAt(point, y, z, w) {
    for (const rim of this.field.rims) {
      if (rim.w > 0 && point.y < rim.y + rim.h + w && point.y + point.h > rim.y - w && y < rim.x + rim.w + z && y + point.w > rim.x - z) {
        return true;
      }
    }
    return false;
  }
  queues(first, stood) {
    const {
      strip,
      spoken
    } = this;
    const {
      banner
    } = this.lanes;
    const {
      u: env
    } = this.env;
    strip.w = first.card.w * env;
    strip.h = first.card.h * env;
    this.placeBoard(strip);
    this.stood += stood;
    this.free = spoken || banner.now || banner.next || this.field.covers(strip) ? -.12 : this.free + stood;
    return this.free < 0 && this.stood < first.wait;
  }
  clamp(point) {
    const {
      u: env,
      h: env2,
      left,
      right
    } = this.env;
    point.x = Math.min(Math.max(point.x, left), right - point.w);
    point.y = Math.min(Math.max(point.y, 108 * env), env2 - point.h - 24 * env);
    return point;
  }
  screenX(x, y, z, w) {
    x.project(this.w.set(y, z, w), this.p);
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
      heard: inbox,
      held
    } = this;
    for (let index16 = held.length; index16-- > 0;) {
      const value4 = held[index16];
      if (!((value4.left -= dt) > 0 && !value4.when?.(scene))) {
        held.splice(index16, 1);
        this.inbox.push(value4);
      }
    }
    if (inbox.length) {
      const index17 = inbox.findIndex(item29 => item29.job.kind === "lightson");
      if (index17 >= 0 && [...inbox, ...held, ...this.inbox].some(item29 => contactActions.has(item29.job.kind))) {
        const {
          id,
          job
        } = inbox.splice(index17, 1)[0];
        this.later(id, job, retryWindow);
      }
      inbox.sort((left, right) => right.job.prio - left.job.prio);
      for (const {
        id: id2,
        job: job2
      } of inbox) {
        this.admit(id2, job2);
      }
      inbox.length = 0;
    }
    this.heard = this.inbox;
    this.inbox = inbox;
    for (const calloutLane2 of calloutLanes) {
      const iterator = this.lanes[calloutLane2];
      iterator.rest = Math.max(0, iterator.rest - dt);
      for (const item28 of iterator.queue) {
        item28.age += dt;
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
    const now2 = this.lanes.near.now;
    const {
      now: now3,
      next: next2
    } = this.lanes.banner;
    this.chain.update(dt, scene, this.hush > 0 || (now3 ?? next2 ? (now3?.job ?? next2).kind === "seven" : false), now2 && !now2.faded ? now2.box : null, this.spoken);
  }
  track(x, items, z) {
    const {
      box,
      job
    } = items;
    const value4 = this.pos.get(job.card);
    if ((x === "near" || x === "aim") && !job.low) {
      const point = this.field.head[job.who ?? 0];
      box.x = point.x + items.dx;
      box.y = point.y + items.dy;
      this.clamp(box);
    } else {
      if (job.low) {
        const point2 = this.field.feet[job.who ?? 0];
        const value5 = 1 - Math.exp(-12 * z);
        const {
          u: env,
          h: env2
        } = this.env;
        const point3 = this.lanes.banner.now?.box;
        const value6 = 12 * env;
        box.x += (point2.x + items.dx - box.x) * value5;
        items.y += (point2.y + items.dy - items.y) * value5;
        let result2 = 0;
        if (point3 && box.x < point3.x + point3.w && box.x + box.w > point3.x && items.y < point3.y + point3.h + value6 && items.y + box.h > point3.y - value6) {
          const value7 = point3.y + point3.h + value6;
          result2 = (box.y + box.h / 2 > point3.y + point3.h / 2 && value7 + box.h * .8 < env2 - 24 * env ? value7 : point3.y - value6 - box.h) - items.y;
        }
        items.push += (result2 - items.push) * value5;
        box.y = items.y + items.push;
        this.clamp(box);
      }
      if (x === "board") {
        box.y = (104 + this.boardDrop) * this.env.u;
      }
      if (!this.env.calm && items.t < items.dur - .25) {
        box.x += (this.pass(box, 260 * this.env.u) - box.x) * (1 - Math.exp(-26 * z));
      }
    }
    value4.pos.set(box.x, box.y);
    items.faded = job.kind !== "win" && this.field.covers(box);
    value4.fade.set(items.faded ? "0.14" : "1");
  }
}

export { CalloutDirector }
