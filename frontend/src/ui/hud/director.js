// Speech and HUD coordination. See issues 093, 092.

import { athleteActions, courtDimensions, matchPhases } from '../../catalog/rules.js'
import { SpeechBubbles } from './speech.js'
import { htmlElement } from '../shared/elements.js'
import { CommentaryBanner } from './commentary-banner.js'
import { premeasureText, scriptFace } from './typography.js'
import { CommentaryDirector, speechLevel } from './commentary.js'
import { athleteCaption, teamCaption } from './teams.js'
import { readRecentLines, rememberLines } from './history.js'
import { shouldHoldCommentary } from './high-stakes.js'

const nearTheRim = scene => scene.view.phase === matchPhases.Live && Math.hypot(courtDimensions.hoopX - Math.abs(scene.ballPos.x), scene.ballPos.z) < holdFrames;
const attentionEvents = new Set(["dunk", "oop", "poster", "block", "steal", "intercept", "ankles", "lightsOut", "win"]);
const interruptingEvents = new Set([...attentionEvents, "score", "shotClock", "gamePoint"]);
const bigFinishThreshold = .55;
const delayedSpeechFrames = 5;
const cutFrames = 4;
const holdFrames = 5;
const dunkAirTime = 1;
const impactAirTime = 1.8;
const namingDelay = 1.2;
const maxNamingAttempts = 3;
let lastLineup = "";
class CommentaryOverlay {
  constructor(value4, value5, env, value6, tags, calls) {
    this.env = env;
    this.tags = tags;
    this.calls = calls;
    this.stickers = new SpeechBubbles(htmlElement("tt-lane", value4), env, value6, tags, calls, value7 => this.nicks[value7], value7 => this.brain?.swap(value7));
    this.bill = new CommentaryBanner(htmlElement("mb-lane", value5), env, value6);
    document.fonts.load(scriptFace).catch(() => {});
  }
  stickers;
  bill;
  brain = null;
  nicks = [];
  known = [];
  online = false;
  level = 0;
  scene = null;
  sceneAge = 0;
  line = null;
  lineAge = 0;
  naming = "";
  again = "";
  waits = 0;
  tries = 0;
  rest = 0;
  air = 0;
  away = 0;
  slap = false;
  tear = false;
  rehearse(context, second) {
    if (!second && !context.cfg.rules.practice) {
      const {
        six,
        mc
      } = new CommentaryDirector(context.cfg, ["", ""], {
        level: 2
      }).texts();
      premeasureText(six, mc);
    }
    this.stickers.rehearse(value4 => athleteCaption(context.cfg, value4), second);
    this.bill.rehearse(second);
  }
  begin(app, second) {
    this.end();
    const {
      cfg
    } = second;
    this.online = app.match?.mode === "online";
    const text = `${cfg.court}|${cfg.athletes.map(record => record.id).join()}`;
    this.level = speechLevel(app.profile.settings.trash);
    this.brain = new CommentaryDirector(cfg, [teamCaption(app, cfg, 0), teamCaption(app, cfg, 1)], {
      level: this.level,
      ...(this.online ? {} : {
        heard: readRecentLines(),
        again: text === lastLineup
      })
    });
    lastLineup = cfg.rules.practice ? "" : text;
    this.known = [];
    this.naming = this.again = "";
    this.tries = 0;
    cfg.athletes.forEach((item28, index16) => {
      this.nicks[index16] = athleteCaption(cfg, index16);
      this.tags.rename(index16, "");
    });
    this.bill.begin();
  }
  learn(value4) {
    this.brain?.names.forEach((first, second) => {
      if (!(!first || this.known[second] || !value4.includes(first))) {
        this.known[second] = true;
        this.nicks[second] += ` aka ${first}`;
        this.tags.rename(second, first);
      }
    });
  }
  end() {
    this.clear();
    if (this.brain && !this.online) {
      rememberLines(this.brain.used);
    }
    this.brain = null;
  }
  cut() {
    if (this.naming) {
      this.later(this.naming);
      this.naming = "";
    }
    this.bill.leave();
  }
  later(again) {
    this.waits = 0;
    if (++this.tries < maxNamingAttempts) {
      this.again = again;
    } else {
      this.learn(again);
      this.tries = 0;
    }
  }
  clear() {
    this.cut();
    this.stickers.clear();
    this.bill.clear();
    this.scene = null;
    this.line = null;
    this.rest = .3;
    this.away = 0;
    this.slap = this.tear = false;
    this.air = 0;
  }
  onEvent(event, scene) {
    if (!this.brain) {
      return;
    }
    const value4 = event.type === "lob" || event.type === "dunkStart" && event.v >= bigFinishThreshold;
    if (value4 || attentionEvents.has(event.type)) {
      this.slap = true;
      this.stickers.mute();
    }
    if (value4 || interruptingEvents.has(event.type)) {
      this.tear = true;
      this.away ||= cutFrames;
    }
    if (value4) {
      this.air = impactAirTime;
    }
    if (event.type === "callBall" && event.a >= 0) {
      this.stickers.drop(event.a);
    }
    if (!this.online) {
      this.brain.event(event, scene.view);
    }
  }
  update(dt, scene) {
    const {
      brain,
      stickers,
      bill,
      calls
    } = this;
    if (!brain) {
      return;
    }
    const state = scene.view;
    const level = speechLevel(this.env.app.profile.settings.trash);
    if (level !== this.level) {
      this.level = level;
      brain.tune(level);
      if (level === 0) {
        this.clear();
        this.again = "";
      }
    }
    const value4 = this.online ? this.env.app.net.session : null;
    if (value4) {
      for (const item28 of value4.news()) {
        brain.event(item28, value4.official);
      }
    }
    brain.update(value4 ? value4.official : state);
    this.rest = Math.max(0, this.rest - dt);
    this.waits += dt;
    this.air = Math.max(0, this.air - dt);
    for (const athlete of state.athletes) {
      if ((athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop) && (athlete.big ?? 0) >= bigFinishThreshold) {
        if (this.air <= 0) {
          this.slap = this.tear = true;
          this.away ||= cutFrames;
          stickers.mute();
        }
        this.air = dunkAirTime;
      }
    }
    if (this.away > 0 && --this.away === 0) {
      if (this.slap) {
        stickers.hush();
      }
      if (this.tear) {
        this.cut();
      }
      this.slap = this.tear = false;
    }
    stickers.update(dt, scene, this.away > 0);
    bill.update(dt, scene, this.away > 0);
    if (this.naming && bill.read > namingDelay) {
      this.learn(this.naming);
      this.naming = "";
      this.tries = 0;
    }
    if ((scene.replayIn ?? -1) >= 0 || this.air > 0) {
      brain.hold(state.tick);
      return;
    }
    const scene2 = brain.next;
    const line = brain.nextMc;
    if (this.line?.kind === "name" && line !== this.line) {
      this.later(this.line.text);
    }
    this.sceneAge = scene2 === this.scene ? this.sceneAge + 1 : 0;
    this.scene = scene2;
    this.lineAge = line === this.line ? this.lineAge + 1 : 0;
    this.line = line;
    if (scene2 && this.sceneAge === delayedSpeechFrames) {
      stickers.prepare(scene2);
    }
    const value5 = line?.kind === "point" || line?.kind === "both";
    const matches = state.phase === matchPhases.GameOver;
    const value6 = this.again !== "" && !value5 && !matches;
    const value7 = value6 ? bill.prepare(this.again) : line !== null && this.lineAge > delayedSpeechFrames + 1 && bill.prepare(line.text);
    if (!((matches ? calls.loud && state.phaseT < 1.7 : calls.loud || calls.calling) || this.away > 0 || this.rest > 0 || state.phase === matchPhases.Intro || !this.tags.idle)) {
      if (scene2 && this.sceneAge > delayedSpeechFrames && state.tick >= scene2.from && !stickers.talking && !bill.talking && !this.aiming(scene) && !nearTheRim(scene) && (!scene2.spare && state.tick > scene2.until - 45 || this.sceneAge % 5 === 0 && stickers.room(scene2, scene))) {
        this.cut();
        stickers.play(scene2, scene);
        brain.takeScene();
        this.scene = null;
        this.rest = .25;
        return;
      }
      if (!(!value7 || stickers.talking || calls.news || !value5 && (shouldHoldCommentary(scene) || nearTheRim(scene)))) {
        if (value6) {
          if (this.waits < namingDelay || this.waits < 5 && !bill.room(scene)) {
            return;
          }
          bill.show(this.naming = this.again, scene);
          stickers.sweep(bill.box);
          this.again = "";
          this.rest = .25;
        } else {
          if (line && state.tick >= line.from && (value5 || matches || state.tick > line.from + 60 || bill.room(scene))) {
            bill.show(line.text, scene);
            stickers.sweep(bill.box);
            brain.takeMc();
            if (line.kind === "name") {
              this.naming = line.text;
            } else {
              this.learn(line.text);
            }
            this.line = null;
            this.rest = .25;
          }
        }
      }
    }
  }
  aiming(value4) {
    for (const localAthlete of value4.localAthletes) {
      const act = value4.view.athletes[localAthlete].act;
      if (act === athleteActions.Shot || act === athleteActions.Layup || act === athleteActions.Dunk || act === athleteActions.Oop) {
        return true;
      }
    }
    return false;
  }
  sum(first, second) {
    const brain = this.brain;
    if (!brain) {
      return null;
    }
    const word = brain.level ? brain.lastWord(first, second) : "";
    if (!this.online) {
      rememberLines(brain.used);
    }
    return {
      nights: brain.nights,
      names: brain.names,
      total: brain.total,
      word
    };
  }
  get spot() {
    return this.stickers.spot;
  }
  get idle() {
    return this.stickers.idle && !this.bill.up;
  }
  boxes() {
    return [...this.stickers.boxes(), ...this.bill.boxes()];
  }
}

export { CommentaryOverlay }
