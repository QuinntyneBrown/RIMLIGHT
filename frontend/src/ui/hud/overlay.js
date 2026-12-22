// Speech and HUD coordination. See issues 093, 092.

import { ScoreController10, ScoreController11, ScoreController2, scoreHelper1, scoreHelper11, scoreHelper12, scoreHelper13, scoreHelper16, scoreHelper17, scoreHelper21, scoreHelper22, scoreHelper28, scoreHelper41, scoreHelper43, scoreHelper9, scoreText1 } from './score.js'
import { iconsHelper5 } from '../icons.js'
import { athleteActions, athleteCount, courtDimensions, matchPhases } from '../../catalog/rules.js'
import { CommentaryController1, CommentaryController3, CommentaryController4, commentaryHelper12, commentaryHelper13, commentaryHelper7 } from './commentary.js'
import { ResultsController1, ResultsController2, resultsHelper3 } from '../results.js'
import { IndicatorsController4, IndicatorsController7 } from './indicators.js'
import { CalloutsController20 } from './callouts.js'
import { StatisticsController1, StatisticsController2 } from './statistics.js'
import { PauseController1 } from '../pause.js'
import { createMatchState } from '../../match/state.js'
import { menuFocus } from '../navigation/focus.js'

let overlayValue1 = null;
let overlayValue2 = null;
let overlayValue3 = null;
let overlayValue4 = null;
let overlayValue5 = null;
const overlayHelper1 = value => value === "move" ? scoreHelper22(overlayValue1) : scoreHelper21(overlayValue1, value);
const overlayHelper2 = value => (value.actions ?? []).map(item => `<span class="tk-combo">${(typeof item == "string" ? [item] : item).map(overlayHelper1).join("<i>+</i>")}</span>`).join("");
function overlayHelper3(first, second) {
  overlayValue1 = second;
  overlayValue2 = first;
  overlayValue5 = second.input.onChange(() => {
    const value = overlayValue3?.querySelector(".tk-keys");
    if (value && overlayValue4) {
      value.innerHTML = overlayHelper2(overlayValue4);
    }
  });
  const overlayValue42 = overlayValue4;
  overlayValue4 = null;
  if (overlayValue42) {
    overlayHelper4(overlayValue42);
  }
  return () => {
    overlayValue5?.();
    overlayValue3?.remove();
    overlayValue1 = null;
    overlayValue2 = null;
    overlayValue3 = null;
    overlayValue4 = null;
  };
}
function overlayHelper4(value) {
  const overlayValue42 = overlayValue4;
  overlayValue4 = value;
  if (!overlayValue2) {
    return;
  }
  if (!(overlayValue3 && overlayValue42 && overlayValue42.title === value.title && overlayValue42.text === value.text) && (overlayHelper6(), overlayValue3 = iconsHelper5(`tk tk-${value.tone ?? "hot"}`, overlayValue2), iconsHelper5("tk-title", overlayValue3, "div", value.title), value.text && iconsHelper5("tk-text", overlayValue3, "div", value.text), value.actions?.length && (iconsHelper5("tk-keys", overlayValue3).innerHTML = overlayHelper2(value)), value.progress)) {
    const value2 = iconsHelper5("tk-prog", overlayValue3);
    for (let index = 0; index < value.progress.total; index++) {
      iconsHelper5("", value2, "i");
    }
  }
  const progress = value.progress;
  if (progress && overlayValue3) {
    overlayValue3.querySelectorAll(".tk-prog i").forEach((element, index2) => element.classList.toggle("on", index2 < progress.done));
    overlayValue3.classList.toggle("is-done", progress.done >= progress.total);
  }
}
function overlayHelper5() {
  overlayValue4 = null;
  overlayHelper6();
}
function overlayHelper6() {
  const element = overlayValue3;
  overlayValue3 = null;
  if (element) {
    element.classList.add("is-out");
    window.setTimeout(() => element.remove(), 220);
  }
}
const overlayHelper7 = value => value.view.phase === matchPhases.Live && Math.hypot(courtDimensions.hoopX - Math.abs(value.ballPos.x), value.ballPos.z) < overlayLimit4;
const overlayObject1 = new Set(["dunk", "oop", "poster", "block", "steal", "intercept", "ankles", "lightsOut", "win"]);
const overlayObject2 = new Set([...overlayObject1, "score", "shotClock", "gamePoint"]);
const overlayLimit1 = .55;
const overlayLimit2 = 5;
const overlayLimit3 = 4;
const overlayLimit4 = 5;
const overlayLimit5 = 1;
const overlayLimit6 = 1.8;
const overlayLimit7 = 1.2;
const overlayLimit8 = 3;
let overlayText1 = "";
class OverlayController1 {
  constructor(value4, value5, env, value6, tags, calls) {
    this.env = env;
    this.tags = tags;
    this.calls = calls;
    this.stickers = new CommentaryController3(iconsHelper5("tt-lane", value4), env, value6, tags, calls, value7 => this.nicks[value7], value7 => this.brain?.swap(value7));
    this.bill = new ResultsController1(iconsHelper5("mb-lane", value5), env, value6);
    document.fonts.load(scoreText1).catch(() => {});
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
      } = new CommentaryController1(context.cfg, ["", ""], {
        level: 2
      }).texts();
      scoreHelper28(six, mc);
    }
    this.stickers.rehearse(value4 => scoreHelper13(context.cfg, value4), second);
    this.bill.rehearse(second);
  }
  begin(app, second) {
    this.end();
    const {
      cfg
    } = second;
    this.online = app.match?.mode === "online";
    const text = `${cfg.court}|${cfg.athletes.map(record => record.id).join()}`;
    this.level = commentaryHelper7(app.profile.settings.trash);
    this.brain = new CommentaryController1(cfg, [scoreHelper9(app, cfg, 0), scoreHelper9(app, cfg, 1)], {
      level: this.level,
      ...(this.online ? {} : {
        heard: commentaryHelper12(),
        again: text === overlayText1
      })
    });
    overlayText1 = cfg.rules.practice ? "" : text;
    this.known = [];
    this.naming = this.again = "";
    this.tries = 0;
    cfg.athletes.forEach((item29, index16) => {
      this.nicks[index16] = scoreHelper13(cfg, index16);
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
      commentaryHelper13(this.brain.used);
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
    if (++this.tries < overlayLimit8) {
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
  onEvent(event, second) {
    if (!this.brain) {
      return;
    }
    const value4 = event.type === "lob" || event.type === "dunkStart" && event.v >= overlayLimit1;
    if (value4 || overlayObject1.has(event.type)) {
      this.slap = true;
      this.stickers.mute();
    }
    if (value4 || overlayObject2.has(event.type)) {
      this.tear = true;
      this.away ||= overlayLimit3;
    }
    if (value4) {
      this.air = overlayLimit6;
    }
    if (event.type === "callBall" && event.a >= 0) {
      this.stickers.drop(event.a);
    }
    if (!this.online) {
      this.brain.event(event, second.view);
    }
  }
  update(waits, second) {
    const {
      brain,
      stickers,
      bill,
      calls
    } = this;
    if (!brain) {
      return;
    }
    const state = second.view;
    const level = commentaryHelper7(this.env.app.profile.settings.trash);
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
      for (const item29 of value4.news()) {
        brain.event(item29, value4.official);
      }
    }
    brain.update(value4 ? value4.official : state);
    this.rest = Math.max(0, this.rest - waits);
    this.waits += waits;
    this.air = Math.max(0, this.air - waits);
    for (const athlete of state.athletes) {
      if ((athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop) && (athlete.big ?? 0) >= overlayLimit1) {
        if (this.air <= 0) {
          this.slap = this.tear = true;
          this.away ||= overlayLimit3;
          stickers.mute();
        }
        this.air = overlayLimit5;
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
    stickers.update(waits, second, this.away > 0);
    bill.update(waits, second, this.away > 0);
    if (this.naming && bill.read > overlayLimit7) {
      this.learn(this.naming);
      this.naming = "";
      this.tries = 0;
    }
    if ((second.replayIn ?? -1) >= 0 || this.air > 0) {
      brain.hold(state.tick);
      return;
    }
    const scene = brain.next;
    const line = brain.nextMc;
    if (this.line?.kind === "name" && line !== this.line) {
      this.later(this.line.text);
    }
    this.sceneAge = scene === this.scene ? this.sceneAge + 1 : 0;
    this.scene = scene;
    this.lineAge = line === this.line ? this.lineAge + 1 : 0;
    this.line = line;
    if (scene && this.sceneAge === overlayLimit2) {
      stickers.prepare(scene);
    }
    const value5 = line?.kind === "point" || line?.kind === "both";
    const matches = state.phase === matchPhases.GameOver;
    const value6 = this.again !== "" && !value5 && !matches;
    const value7 = value6 ? bill.prepare(this.again) : line !== null && this.lineAge > overlayLimit2 + 1 && bill.prepare(line.text);
    if (!((matches ? calls.loud && state.phaseT < 1.7 : calls.loud || calls.calling) || this.away > 0 || this.rest > 0 || state.phase === matchPhases.Intro || !this.tags.idle)) {
      if (scene && this.sceneAge > overlayLimit2 && state.tick >= scene.from && !stickers.talking && !bill.talking && !this.aiming(second) && !overlayHelper7(second) && (!scene.spare && state.tick > scene.until - 45 || this.sceneAge % 5 === 0 && stickers.room(scene, second))) {
        this.cut();
        stickers.play(scene, second);
        brain.takeScene();
        this.scene = null;
        this.rest = .25;
        return;
      }
      if (!(!value7 || stickers.talking || calls.news || !value5 && (resultsHelper3(second) || overlayHelper7(second)))) {
        if (value6) {
          if (this.waits < overlayLimit7 || this.waits < 5 && !bill.room(second)) {
            return;
          }
          bill.show(this.naming = this.again, second);
          stickers.sweep(bill.box);
          this.again = "";
          this.rest = .25;
        } else {
          if (line && state.tick >= line.from && (value5 || matches || state.tick > line.from + 60 || bill.room(second))) {
            bill.show(line.text, second);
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
      commentaryHelper13(brain.used);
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
const overlayHelper8 = value => value.replaying === true;
function overlayHelper9(first, app) {
  const root = iconsHelper5("hud", first);
  const value = iconsHelper5("hs", first);
  const options2 = {
    app,
    root,
    u: 1,
    w: innerWidth,
    h: innerHeight,
    dpr: 1,
    calm: false,
    team: scoreHelper17(),
    left: 0,
    right: 0
  };
  const value2 = iconsHelper5("hud-lane", root);
  const value3 = iconsHelper5("hud-lane", root);
  const value4 = iconsHelper5("hud-lane", root);
  const value5 = iconsHelper5("hud-lane", root);
  const value6 = iconsHelper5("hud-lane", root);
  const scoreController10 = new ScoreController10(root, options2);
  const element = iconsHelper5("nt", root, "div");
  element.hidden = true;
  let text = "";
  let result = 0;
  let result2 = 0;
  const scoreController2 = new ScoreController2(root, "is-waiting");
  const apply = (first2, second) => {
    const value9 = app.match?.mode === "online" ? app.net.session : null;
    result = value9?.waiting ? result + first2 : 0;
    result2 = value9 && (app.net.silence ?? 0) > 1500 ? result2 + Math.min(first2, .1) : 0;
    scoreController2.set(!!value9?.waiting);
    const {
      phase
    } = second.view;
    const values = scoreHelper11(second);
    const value10 = phase === matchPhases.Intro || phase === matchPhases.TipOff;
    const value11 = value9 ? app.net.status === "connecting" ? "The line dropped. Getting you back in." : result2 > .3 ? "Bad line. Hang on." : result > (value10 ? .8 : 1.5) ? value10 ? "Somebody is still on the way. We tip off in a moment." : values.length || result < 6 ? "Hold up. Somebody is getting back in." : "Everybody who was playing is gone. Back to the lobby in a minute." : values.length && !value10 && phase !== matchPhases.GameOver && values.every(item => second.view.slots[item].live === 0) ? "The CPU has your spot. Touch anything to take it back." : "" : "";
    if (value11 !== text) {
      text = value11;
      element.hidden = !value11;
      element.textContent = value11;
      element.classList.toggle("is-soft", app.net.status !== "connecting");
    }
  };
  const scoreController22 = new ScoreController2(root, "is-reading");
  const scoreController23 = new ScoreController2(root, "is-opening");
  const scoreController11 = new ScoreController11(options2);
  const indicatorsController4 = new IndicatorsController4(value2, options2, scoreController11);
  const calloutsController20 = new CalloutsController20(value4, value5, value6, options2, scoreController11);
  const overlayController1 = new OverlayController1(value3, value6, options2, scoreController11, indicatorsController4, calloutsController20);
  const indicatorsController7 = new IndicatorsController7(root, options2);
  const commentaryController4 = new CommentaryController4(root, options2);
  const callback = overlayHelper3(root, app);
  const statisticsController1 = new StatisticsController1();
  const statisticsController2 = new StatisticsController2(iconsHelper5("hb-host", value), app);
  const pauseController1 = new PauseController1(iconsHelper5("", value), options2);
  const resultsController2 = new ResultsController2(iconsHelper5("", value), options2, statisticsController1);
  const value7 = matchMedia("(prefers-reduced-motion: reduce)");
  let result3 = null;
  let result4 = null;
  let items = [];
  let result5 = null;
  let enabled = false;
  let text2 = "";
  let enabled2 = false;
  const apply2 = () => {
    const settings = app.profile.settings;
    options2.w = innerWidth;
    options2.h = innerHeight;
    options2.u = scoreHelper1(settings.hudScale);
    options2.dpr = Math.min(2.5, devicePixelRatio || 1);
    options2.calm = settings.reduceFlashing || value7.matches;
    for (const item of [root, value]) {
      item.classList.toggle("is-calm", options2.calm);
    }
    root.style.setProperty("--hud-scale", String(settings.hudScale));
    const maxValue = Math.max(44 * options2.u, (options2.w - options2.h * 1.7778) / 2 - 70 * options2.u);
    options2.left = maxValue;
    options2.right = options2.w - maxValue;
    if (result3) {
      scoreController10.layout();
    }
  };
  const apply3 = context => {
    options2.team = [`#${context.teamLight(0).getHexString()}`, `#${context.teamLight(1).getHexString()}`];
    for (const item of [root, value]) {
      scoreHelper16(item, options2.team);
    }
    scoreHelper43([root, value], options2.team);
    items = context.cfg.slots.map((item2, index) => scoreHelper12(options2, context.cfg, index));
  };
  const value8 = Array.from({
    length: athleteCount
  }, () => new Image());
  const apply4 = (context, second = false) => {
    result3 = context.cfg;
    context.cfg.athletes.forEach((record, index) => {
      const value9 = app.portrait(record.id);
      if (value9 && value8[index].getAttribute("src") !== value9) {
        value8[index].src = value9;
      }
    });
    result5 = null;
    enabled = false;
    resultsController2.hide();
    apply3(context);
    statisticsController1.begin(app, context);
    scoreController10.begin(context);
    indicatorsController4.begin(context);
    calloutsController20.begin(app, context);
    if (!second) {
      overlayController1.begin(app, context);
    }
    indicatorsController7.begin();
    commentaryController4.begin();
  };
  const apply5 = () => {
    calloutsController20.clear();
    overlayController1.clear();
    indicatorsController4.clear();
    indicatorsController7.clear();
    commentaryController4.clear();
    statisticsController2.hide();
  };
  const apply6 = () => {
    const settings = app.profile.settings;
    const match = app.match;
    const text3 = `${settings.hudScale}|${settings.reduceFlashing}|${settings.colorblind}`;
    if (text3 !== text2) {
      text2 = text3;
      apply2();
      if (result4 && result3) {
        apply3(result4);
        scoreController10.layout();
        indicatorsController4.begin(result4);
      }
    }
    if (match?.paused && result4 && !resultsController2.open) {
      if (!pauseController1.open) {
        statisticsController2.hide();
        pauseController1.show(result4, items);
      }
    } else {
      pauseController1.hide();
    }
    root.classList.toggle("is-held", resultsController2.open || pauseController1.open && match?.mode !== "online");
  };
  text2 = "none";
  apply6();
  const items2 = [app.onChange(apply6), app.net.onChange(apply6)];
  addEventListener("resize", apply2);
  value7.addEventListener("change", apply2);
  document.fonts.load('900 60px "Archivo Variable"').then(() => {
    if (!result3) {
      scoreHelper41("RIMLIGHT", 100, 62);
      scoreHelper43([root, value], options2.team);
      scoreController10.layout();
    }
  }, () => {});
  const apply7 = (first2, context) => {
    if (context.cfg !== result3) {
      apply4(context);
    }
    const enabled3 = !result4;
    result4 = context;
    if (enabled3) {
      apply6();
    }
    if (resultsController2.open || pauseController1.open && app.match?.mode !== "online") {
      return;
    }
    const value9 = overlayHelper8(context);
    if (value9 !== enabled) {
      enabled = value9;
      calloutsController20.interrupt();
      overlayController1.clear();
      indicatorsController4.clear();
      if (!value9 && result5) {
        calloutsController20.onEvent(result5, context);
      }
    }
    const value10 = app.input.isDown?.("stats") === true && !pauseController1.open && !commentaryController4.showing;
    scoreController22.set(value10);
    statisticsController2.update(first2, value10, context, items);
    if (!enabled) {
      apply(first2, context);
      scoreController11.update(context, first2);
      commentaryController4.update(first2, context);
      scoreController10.off.set(context.view.phase === matchPhases.Intro);
      scoreController23.set(context.view.phase === matchPhases.Intro || context.view.phase === matchPhases.TipOff);
      indicatorsController4.update(first2, context);
      scoreController10.update(first2, context);
      element.classList.toggle("is-low", scoreController10.busyBelow);
      calloutsController20.boardDrop = (scoreController10.busyBelow ? 48 : 0) + (element.hidden ? 0 : 52);
      calloutsController20.spoken = overlayController1.spot;
      calloutsController20.update(first2, context);
      overlayController1.update(first2, context);
      indicatorsController7.update(first2, context, calloutsController20.loud);
      pauseController1.update(first2);
    }
  };
  const apply8 = (event, context) => {
    if (context.cfg !== result3) {
      apply4(context);
    }
    if (event.type === "win") {
      result5 = event;
    }
    scoreController10.onEvent(event);
    indicatorsController4.onEvent(event, context);
    calloutsController20.onEvent(event, context);
    overlayController1.onEvent(event, context);
    indicatorsController7.onEvent(event, context);
    statisticsController1.onEvent(event, context);
  };
  let result6 = 0;
  const apply9 = value9 => {
    if (result6++ < 5) {
      console.error("hud:", value9);
    }
  };
  return {
    update(first2, second) {
      try {
        apply7(first2, second);
      } catch (error) {
        apply9(error);
      }
    },
    onEvent(first2, second) {
      try {
        apply8(first2, second);
      } catch (error) {
        apply9(error);
      }
    },
    async rehearse(context) {
      const value9 = context.view ? context : Object.create(context, {
        view: {
          value: createMatchState(context.cfg)
        }
      });
      const apply10 = async value11 => {
        const value12 = menuFocus.push(root, {
          raw: () => true
        });
        for (; value11--;) {
          await new Promise(callback3 => requestAnimationFrame(() => callback3()));
        }
        value12.pop();
      };
      value.style.zIndex = "0";
      try {
        const value10 = Promise.all(['900 60px "Archivo Variable"', scoreText1].map(item4 => document.fonts.load(item4)));
        if (!(await Promise.race([value10.then(() => true, () => false), new Promise(resolve => setTimeout(resolve, 1500, false))]))) {
          return;
        }
        apply4(value9, true);
        root.hidden = false;
        root.classList.add("is-rehearsal");
        commentaryController4.rehearse(value9);
        statisticsController2.update(1, true, value9, items);
        for (const item of [false, true]) {
          const callback2 = calloutsController20.rehearse(value9, item);
          overlayController1.rehearse(value9, item);
          const animations = root.getAnimations({
            subtree: true
          });
          for (const item2 of enabled2 ? [340] : [60, 180, 235, 340, 415, 540, 860, 1095, 1290, 1710, 4250]) {
            for (const animation of animations) {
              animation.pause();
              animation.currentTime = item2;
            }
            await apply10(1);
          }
          for (const animation2 of animations) {
            animation2.cancel();
          }
          callback2();
          overlayController1.clear();
        }
        if (enabled2) {
          return;
        }
        enabled2 = true;
        commentaryController4.clear();
        statisticsController2.hide();
        for (const item3 of [0, 1]) {
          resultsController2.rehearse(value9, items, item3);
          await apply10(1);
          resultsController2.hide();
        }
        pauseController1.show(value9, items);
        await apply10(1);
      } finally {
        this.show(false);
        root.classList.remove("is-rehearsal");
        value.style.zIndex = "";
      }
    },
    show(value9) {
      root.hidden = !value9;
      if (!value9) {
        apply5();
        overlayController1.end();
        pauseController1.hide();
        resultsController2.hide();
        result3 = null;
        result4 = null;
        root.classList.remove("is-held");
      }
    },
    results(x, y, z, w) {
      apply5();
      const value9 = resultsController2.show(x, y, z, items, result4 ? scoreHelper11(result4) : [], overlayController1.sum(x, statisticsController1.behind(x.winner)), w);
      apply6();
      return value9;
    },
    inspect: () => ({
      idle: calloutsController20.idle && indicatorsController4.idle && overlayController1.idle,
      calls: [...calloutsController20.boxes(), ...overlayController1.boxes()]
    }),
    dispose() {
      commentaryController4.dispose();
      for (const item of items2) {
        item();
      }
      removeEventListener("resize", apply2);
      value7.removeEventListener("change", apply2);
      apply5();
      pauseController1.hide();
      resultsController2.hide();
      calloutsController20.dispose();
      callback();
      root.remove();
      value.remove();
    }
  };
}

export { overlayHelper4, overlayHelper5, overlayHelper9 }
