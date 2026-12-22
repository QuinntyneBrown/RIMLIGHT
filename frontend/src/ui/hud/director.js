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
// Coordinate speech with callouts, shots and replays, feeding the director official events online and saving used dialogue IDs only for local matches.
class CommentaryOverlay {
  constructor(athleteLayer, announcerLayer, hud, field, tags, callouts) {
    this.env = hud;
    this.tags = tags;
    this.calls = callouts;
    this.stickers = new SpeechBubbles(htmlElement("tt-lane", athleteLayer), hud, field, tags, callouts, value4 => this.nicks[value4], value4 => this.brain?.swap(value4));
    this.bill = new CommentaryBanner(htmlElement("mb-lane", announcerLayer), hud, field);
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
  begin(app, frame) {
    this.end();
    const {
      cfg: config
    } = frame;
    this.online = app.match?.mode === "online";
    const matchupKey = `${config.court}|${config.athletes.map(record => record.id).join()}`;
    this.level = speechLevel(app.profile.settings.trash);
    this.brain = new CommentaryDirector(config, [teamCaption(app, config, 0), teamCaption(app, config, 1)], {
      level: this.level,
      ...(this.online ? {} : {
        heard: readRecentLines(),
        again: matchupKey === lastLineup
      })
    });
    lastLineup = config.rules.practice ? "" : matchupKey;
    this.known = [];
    this.naming = this.again = "";
    this.tries = 0;
    config.athletes.forEach((item26, index16) => {
      this.nicks[index16] = athleteCaption(config, index16);
      this.tags.rename(index16, "");
    });
    this.bill.begin();
  }
  learn(announcerText) {
    this.brain?.names.forEach((first, second) => {
      if (!(!first || this.known[second] || !announcerText.includes(first))) {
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
  later(namingText) {
    this.waits = 0;
    if (++this.tries < maxNamingAttempts) {
      this.again = namingText;
    } else {
      this.learn(namingText);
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
    const lobOrBigDunk = event.type === "lob" || event.type === "dunkStart" && event.v >= bigFinishThreshold;
    if (lobOrBigDunk || attentionEvents.has(event.type)) {
      this.slap = true;
      this.stickers.mute();
    }
    if (lobOrBigDunk || interruptingEvents.has(event.type)) {
      this.tear = true;
      this.away ||= cutFrames;
    }
    if (lobOrBigDunk) {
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
      brain: director,
      stickers: bubbles,
      bill: announcer,
      calls: callouts
    } = this;
    if (!director) {
      return;
    }
    const view = scene.view;
    const speechLevel2 = speechLevel(this.env.app.profile.settings.trash);
    if (speechLevel2 !== this.level) {
      this.level = speechLevel2;
      director.tune(speechLevel2);
      if (speechLevel2 === 0) {
        this.clear();
        this.again = "";
      }
    }
    const onlineSession = this.online ? this.env.app.net.session : null;
    if (onlineSession) {
      for (const item26 of onlineSession.news()) {
        director.event(item26, onlineSession.official);
      }
    }
    director.update(onlineSession ? onlineSession.official : view);
    this.rest = Math.max(0, this.rest - dt);
    this.waits += dt;
    this.air = Math.max(0, this.air - dt);
    for (const athlete of view.athletes) {
      if ((athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop) && (athlete.big ?? 0) >= bigFinishThreshold) {
        if (this.air <= 0) {
          this.slap = this.tear = true;
          this.away ||= cutFrames;
          bubbles.mute();
        }
        this.air = dunkAirTime;
      }
    }
    if (this.away > 0 && --this.away === 0) {
      if (this.slap) {
        bubbles.hush();
      }
      if (this.tear) {
        this.cut();
      }
      this.slap = this.tear = false;
    }
    bubbles.update(dt, scene, this.away > 0);
    announcer.update(dt, scene, this.away > 0);
    if (this.naming && announcer.read > namingDelay) {
      this.learn(this.naming);
      this.naming = "";
      this.tries = 0;
    }
    if ((scene.replayIn ?? -1) >= 0 || this.air > 0) {
      director.hold(view.tick);
      return;
    }
    const scene2 = director.next;
    const announcerLine = director.nextMc;
    if (this.line?.kind === "name" && announcerLine !== this.line) {
      this.later(this.line.text);
    }
    this.sceneAge = scene2 === this.scene ? this.sceneAge + 1 : 0;
    this.scene = scene2;
    this.lineAge = announcerLine === this.line ? this.lineAge + 1 : 0;
    this.line = announcerLine;
    if (scene2 && this.sceneAge === delayedSpeechFrames) {
      bubbles.prepare(scene2);
    }
    const gamePointCall = announcerLine?.kind === "point" || announcerLine?.kind === "both";
    const gameOver = view.phase === matchPhases.GameOver;
    const retryNaming = this.again !== "" && !gamePointCall && !gameOver;
    const announcerReady = retryNaming ? announcer.prepare(this.again) : announcerLine !== null && this.lineAge > delayedSpeechFrames + 1 && announcer.prepare(announcerLine.text);
    if (!((gameOver ? callouts.loud && view.phaseT < 1.7 : callouts.loud || callouts.calling) || this.away > 0 || this.rest > 0 || view.phase === matchPhases.Intro || !this.tags.idle)) {
      if (scene2 && this.sceneAge > delayedSpeechFrames && view.tick >= scene2.from && !bubbles.talking && !announcer.talking && !this.aiming(scene) && !nearTheRim(scene) && (!scene2.spare && view.tick > scene2.until - 45 || this.sceneAge % 5 === 0 && bubbles.room(scene2, scene))) {
        this.cut();
        bubbles.play(scene2, scene);
        director.takeScene();
        this.scene = null;
        this.rest = .25;
        return;
      }
      if (!(!announcerReady || bubbles.talking || callouts.news || !gamePointCall && (shouldHoldCommentary(scene) || nearTheRim(scene)))) {
        if (retryNaming) {
          if (this.waits < namingDelay || this.waits < 5 && !announcer.room(scene)) {
            return;
          }
          announcer.show(this.naming = this.again, scene);
          bubbles.sweep(announcer.box);
          this.again = "";
          this.rest = .25;
        } else {
          if (announcerLine && view.tick >= announcerLine.from && (gamePointCall || gameOver || view.tick > announcerLine.from + 60 || announcer.room(scene))) {
            announcer.show(announcerLine.text, scene);
            bubbles.sweep(announcer.box);
            director.takeMc();
            if (announcerLine.kind === "name") {
              this.naming = announcerLine.text;
            } else {
              this.learn(announcerLine.text);
            }
            this.line = null;
            this.rest = .25;
          }
        }
      }
    }
  }
  aiming(frame) {
    for (const localAthlete of frame.localAthletes) {
      const act = frame.view.athletes[localAthlete].act;
      if (act === athleteActions.Shot || act === athleteActions.Layup || act === athleteActions.Dunk || act === athleteActions.Oop) {
        return true;
      }
    }
    return false;
  }
  sum(results, winnerMaxDeficit) {
    const director = this.brain;
    if (!director) {
      return null;
    }
    const closingText = director.level ? director.lastWord(results, winnerMaxDeficit) : "";
    if (!this.online) {
      rememberLines(director.used);
    }
    return {
      nights: director.nights,
      names: director.names,
      total: director.total,
      word: closingText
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
