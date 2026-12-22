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
// Prioritize hints by list order and offer the shooting cue after 0.8 s of live ball control less than 8.4 m from the rim and over 1.6 m from defenders, retiring it after three releases graded 0 or 1.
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
// Allow a hint until its action threshold or three counted showings and dismiss a matching active hint as soon as the action threshold is reached.
class HintProgress {
  constructor(panel, history) {
    this.slab = panel;
    this.has = history;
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
  learn(rule) {
    const {
      known: knownCounts
    } = this.has;
    if ((knownCounts[rule.id] ?? 0) >= rule.need) {
      return false;
    }
    knownCounts[rule.id] = (knownCounts[rule.id] ?? 0) + 1;
    if (this.slab.hint === rule && knownCounts[rule.id] >= rule.need) {
      this.slab.show(null, "");
    }
    return true;
  }
  open(rule) {
    return (this.has.known[rule.id] ?? 0) < rule.need && (this.has.shown[rule.id] ?? 0) < hintRepeatLimit;
  }
}
// Teach one to three local players outside tutorials when hints are enabled, count a display once it exceeds two seconds and save changed host history to rimlight.hud.learned on clear while retaining guest history in memory per device.
class TeachingPrompts {
  constructor(parent, hud) {
    this.env = hud;
    const hintContainer = htmlElement("hn-box", parent);
    this.pupils = Array.from({
      length: hintCapacity
    }, () => new HintProgress(new HintCard(hintContainer), this.host));
    this.mute = new ClassFlag(hintContainer, "is-mute");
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
    return this.pupils.every(item26 => !item26.slab.hint);
  }
  seat(frame) {
    const {
      app
    } = this.env;
    if (!app.profile.settings.hints || app.match?.mode === "tutorial") {
      return 0;
    }
    const localSlots = localSeatIds(frame);
    const pupilCount = localSlots.length > hintCapacity ? 0 : localSlots.length;
    for (let index16 = 0; index16 < hintCapacity; index16++) {
      const lookup2 = this.pupils[index16];
      const value4 = index16 < pupilCount ? localSlots[index16] : -1;
      if (value4 !== lookup2.slot) {
        lookup2.clear();
        lookup2.slot = value4;
        if (!(value4 < 0)) {
          lookup2.has = index16 ? this.guest(playerDevice(app, frame, value4).id) : this.host;
          lookup2.slab.belongs(pupilCount > 1 ? `P${value4 + 1}` : "", pupilCount > 1 ? seatColor(this.env, frame.cfg, value4) : "");
        }
      }
    }
    return pupilCount;
  }
  guest(deviceId) {
    let history = this.guests.get(deviceId);
    if (!history) {
      this.guests.set(deviceId, history = {
        known: {},
        shown: {}
      });
    }
    return history;
  }
  onEvent(event, frame) {
    const pupilCount = this.seat(frame);
    for (let index16 = 0; index16 < pupilCount; index16++) {
      const pupil = this.pupils[index16];
      if (event.type === "switch" && event.k !== pupil.slot || frame.view.slots[pupil.slot].live === 0) {
        continue;
      }
      const value4 = event.type === "switch" ? event.a : frame.view.slots[pupil.slot].athlete;
      for (const item26 of hintCatalog) {
        if (item26.did?.(event, value4)) {
          this.dirty = pupil.learn(item26) || this.dirty;
        }
      }
    }
  }
  update(dt, scene, loud) {
    const pupilCount = this.seat(scene);
    if (!pupilCount) {
      if (!this.idle) {
        this.clear();
      }
      return;
    }
    this.mute.set(loud);
    if (!loud) {
      for (let index16 = 0; index16 < pupilCount; index16++) {
        this.teach(this.pupils[index16], dt, scene);
      }
    }
  }
  teach(pupil, deltaSeconds, frame) {
    const state = frame.view;
    const athlete = state.athletes[state.slots[pupil.slot].athlete];
    const panel = pupil.slab;
    if (state.slots[pupil.slot].live === 0) {
      if (panel.hint) {
        panel.show(null, "");
      }
      pupil.wait = 1;
      return;
    }
    pupil.held = state.ball.owner === athlete.id && state.phase === matchPhases.Live ? pupil.held + deltaSeconds : 0;
    if (athlete.stance) {
      pupil.stance += deltaSeconds;
      if (pupil.stance > .8) {
        pupil.stance = 0;
        this.did(pupil, pupil.held > 0 ? "shield" : "stance");
      }
    }
    if (athlete.sprinting) {
      pupil.ran += deltaSeconds;
      if (pupil.ran > 1) {
        pupil.ran = 0;
        this.did(pupil, "run");
      }
    }
    panel.t += deltaSeconds;
    if (panel.hint && !panel.seen && panel.t > markLearnedSeconds) {
      panel.seen = true;
      pupil.has.shown[panel.hint.id] = (pupil.has.shown[panel.hint.id] ?? 0) + 1;
      this.dirty = true;
    }
    pupil.rest = Math.max(0, pupil.rest - deltaSeconds);
    pupil.wait -= deltaSeconds;
    if (pupil.wait > 0) {
      return;
    }
    pupil.wait = .2;
    const context = this.look(frame, athlete, pupil);
    if (panel.hint) {
      panel.press(this.keys(panel.hint, frame, pupil.slot));
      const matches = panel.side !== context.theirs;
      const enabled2 = !learningChecks[panel.hint.about](context);
      if (panel.t > hintMaximumSeconds || enabled2 && matches || panel.t > hintMinimumSeconds && (enabled2 || !panel.hint.when(context))) {
        panel.show(null, "");
        pupil.rest = 1.2;
      }
      return;
    }
    if (pupil.rest > 0 || state.phase === matchPhases.Intro || state.phase === matchPhases.GameOver) {
      return;
    }
    const nextHint = hintCatalog.find(item26 => pupil.open(item26) && item26.when(context));
    if (nextHint) {
      panel.show(nextHint, this.keys(nextHint, frame, pupil.slot));
      panel.side = context.theirs;
    }
  }
  did(pupil, hintId) {
    this.dirty = pupil.learn(hintCatalog.find(record => record.id === hintId)) || this.dirty;
  }
  keys(rule, frame, slotIndex) {
    const device = playerDevice(this.env.app, frame, slotIndex);
    return rule.keys.map(item26 => actionGlyph(this.env.app, item26, device)).join("<i>+</i>");
  }
  look(frame, athlete, pupil) {
    const state = frame.view;
    const team = teamOf(athlete.id);
    const ball = state.ball;
    const isLive = state.phase === matchPhases.Live;
    let nearestDefenderDistance = 99;
    let teammateAtRim = false;
    for (let index16 = 0; index16 < athleteCount; index16++) {
      const point = state.athletes[index16];
      if (teamOf(index16) !== team) {
        nearestDefenderDistance = Math.min(nearestDefenderDistance, lengthXZ(point.x - athlete.x, point.z - athlete.z));
      } else {
        if (index16 !== athlete.id && lengthXZ(point.x - attackSign(team) * courtDimensions.hoopX, point.z) < 2.6) {
          teammateAtRim = true;
        }
      }
    }
    const holderIndex = ball.mode === ballModes.Held ? ball.owner : -1;
    const opponentRestart = (state.phase === matchPhases.Scored || state.phase === matchPhases.Inbound) && (state.phase === matchPhases.Scored && !frame.cfg.rules.makeItTakeIt ? 1 - state.poss : state.poss) !== team;
    const opposingHolder = holderIndex >= 0 && teamOf(holderIndex) !== team ? state.athletes[holderIndex] : null;
    return {
      me: athlete,
      team,
      v: frame,
      up: teammateAtRim,
      guard: nearestDefenderDistance,
      held: pupil.held,
      ball: isLive && holderIndex === athlete.id,
      mates: isLive && holderIndex >= 0 && holderIndex !== athlete.id && teamOf(holderIndex) === team,
      loose: isLive && ball.mode === ballModes.Loose,
      shot: isLive && ball.mode === ballModes.Shot,
      rim: lengthXZ(athlete.x - attackSign(team) * courtDimensions.hoopX, athlete.z),
      home: lengthXZ(athlete.x + attackSign(team) * courtDimensions.hoopX, athlete.z),
      handler: isLive && opposingHolder ? lengthXZ(opposingHolder.x - athlete.x, opposingHolder.z - athlete.z) : 99,
      theirs: isLive ? opposingHolder !== null : opponentRestart,
      pause: opponentRestart,
      locked: (value4 => value4 === 1 ? frame.cfg.slots[pupil.slot].lock : value4 >= teamSize)(frame.cfg.slots.filter(item26 => item26.team === team).length)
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
