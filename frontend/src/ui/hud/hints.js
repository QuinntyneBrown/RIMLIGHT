// Indicators and teaching prompts. See issues 092.

import { athleteActions, athleteCount, attackSign, ballModes, courtDimensions, matchPhases, teamOf, teamSize } from '../../catalog/rules.js'
import { specialActive } from '../../match/context.js'
import { lengthXZ } from '../../match/math.js'
import { tricks } from '../../catalog/moves.js'
import { htmlElement } from '../shared/elements.js'
import { ClassFlag, TextSlot } from './dom.js'
import { localSeatIds, playerDevice, seatColor } from './teams.js'
import { actionGlyph } from './glyphs.js'

const learningChecks = {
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
const hintCatalog = [{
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
const learnedKey = "rimlight.hud.learned";
const hintMinimumSeconds = 2.6;
const hintMaximumSeconds = 7;
const markLearnedSeconds = 2;
const hintRepeatLimit = 3;
const hintCapacity = 3;
let HintCard = class {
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
    this.root = htmlElement("hn", value4);
    this.who = new TextSlot(htmlElement("hn-who", this.root));
    this.keys = htmlElement("hn-keys", this.root);
    this.text = new TextSlot(htmlElement("hn-text", this.root));
    this.on = new ClassFlag(this.root, "on");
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
class HintProgress {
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
    return (this.has.known[record.id] ?? 0) < record.need && (this.has.shown[record.id] ?? 0) < hintRepeatLimit;
  }
}
class TeachingPrompts {
  constructor(first, env) {
    this.env = env;
    const value4 = htmlElement("hn-box", first);
    this.pupils = Array.from({
      length: hintCapacity
    }, () => new HintProgress(new HintCard(value4), this.host));
    this.mute = new ClassFlag(value4, "is-mute");
  }
  pupils;
  mute;
  host = readLearnedHints();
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
    return this.pupils.every(item28 => !item28.slab.hint);
  }
  seat(context) {
    const {
      app
    } = this.env;
    if (!app.profile.settings.hints || app.match?.mode === "tutorial") {
      return 0;
    }
    const values2 = localSeatIds(context);
    const value4 = values2.length > hintCapacity ? 0 : values2.length;
    for (let index16 = 0; index16 < hintCapacity; index16++) {
      const lookup2 = this.pupils[index16];
      const value5 = index16 < value4 ? values2[index16] : -1;
      if (value5 !== lookup2.slot) {
        lookup2.clear();
        lookup2.slot = value5;
        if (!(value5 < 0)) {
          lookup2.has = index16 ? this.guest(playerDevice(app, context, value5).id) : this.host;
          lookup2.slab.belongs(value4 > 1 ? `P${value5 + 1}` : "", value4 > 1 ? seatColor(this.env, context.cfg, value5) : "");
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
      for (const item28 of hintCatalog) {
        if (item28.did?.(event, value5)) {
          this.dirty = pupil.learn(item28) || this.dirty;
        }
      }
    }
  }
  update(dt, scene, loud) {
    const value4 = this.seat(scene);
    if (!value4) {
      if (!this.idle) {
        this.clear();
      }
      return;
    }
    this.mute.set(loud);
    if (!loud) {
      for (let index16 = 0; index16 < value4; index16++) {
        this.teach(this.pupils[index16], dt, scene);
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
    if (slab.hint && !slab.seen && slab.t > markLearnedSeconds) {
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
      const enabled2 = !learningChecks[slab.hint.about](value4);
      if (slab.t > hintMaximumSeconds || enabled2 && matches || slab.t > hintMinimumSeconds && (enabled2 || !slab.hint.when(value4))) {
        slab.show(null, "");
        x.rest = 1.2;
      }
      return;
    }
    if (x.rest > 0 || state.phase === matchPhases.Intro || state.phase === matchPhases.GameOver) {
      return;
    }
    const value5 = hintCatalog.find(item28 => x.open(item28) && item28.when(value4));
    if (value5) {
      slab.show(value5, this.keys(value5, z, x.slot));
      slab.side = value4.theirs;
    }
  }
  did(first, second) {
    this.dirty = first.learn(hintCatalog.find(record => record.id === second)) || this.dirty;
  }
  keys(x, y, z) {
    const value4 = playerDevice(this.env.app, y, z);
    return x.keys.map(item28 => actionGlyph(this.env.app, item28, value4)).join("<i>+</i>");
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
      locked: (value5 => value5 === 1 ? context.cfg.slots[z.slot].lock : value5 >= teamSize)(context.cfg.slots.filter(item28 => item28.team === team).length)
    };
  }
  save() {
    if (this.dirty) {
      this.dirty = false;
      try {
        localStorage.setItem(learnedKey, JSON.stringify(this.host));
      } catch {}
    }
  }
}
function readLearnedHints() {
  const apply = value2 => {
    const options2 = {};
    if (value2 && typeof value2 == "object") {
      for (const item of hintCatalog) {
        const value3 = value2[item.id];
        if (typeof value3 == "number" && value3 > 0) {
          options2[item.id] = Math.min(99, value3);
        }
      }
    }
    return options2;
  };
  try {
    const value = JSON.parse(localStorage.getItem(learnedKey) ?? "{}");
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

export { TeachingPrompts }
