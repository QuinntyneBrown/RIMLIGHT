// Speech and HUD coordination. See issues 093, 092.

import { iconsHelper5 } from '../icons.js'
import { applyTeamPalette, defaultPalette, localSeatIds, seatColor } from './teams.js'
import { MatchScoreboard } from './score.js'
import { ClassFlag } from './dom.js'
import { athleteCount, matchPhases } from '../../catalog/rules.js'
import { ScreenLayout } from './layout.js'
import { PlayerIndicators } from './indicators.js'
import { CalloutDirector } from './callouts.js'
import { CommentaryOverlay } from './director.js'
import { TeachingPrompts } from './hints.js'
import { MatchIntroduction } from './introduction.js'
import { mountLessonPrompt } from './lesson.js'
import { MatchHighlights } from './highlights.js'
import { LiveBoxScore } from './statistics.js'
import { PauseController1 } from '../pause.js'
import { ResultsController2 } from '../results.js'
import { hudUnit } from './palette.js'
import { decorateTeams } from './ink.js'
import { fitLabel, scriptFace } from './typography.js'
import { createMatchState } from '../../match/state.js'
import { menuFocus } from '../navigation/focus.js'

const isReplaying = scene => scene.replaying === true;
function createMatchHud(host, app) {
  const root = iconsHelper5("hud", host);
  const value = iconsHelper5("hs", host);
  const options2 = {
    app,
    root,
    u: 1,
    w: innerWidth,
    h: innerHeight,
    dpr: 1,
    calm: false,
    team: defaultPalette(),
    left: 0,
    right: 0
  };
  const value2 = iconsHelper5("hud-lane", root);
  const value3 = iconsHelper5("hud-lane", root);
  const value4 = iconsHelper5("hud-lane", root);
  const value5 = iconsHelper5("hud-lane", root);
  const value6 = iconsHelper5("hud-lane", root);
  const matchScoreboard = new MatchScoreboard(root, options2);
  const element = iconsHelper5("nt", root, "div");
  element.hidden = true;
  let text = "";
  let result = 0;
  let result2 = 0;
  const classFlag = new ClassFlag(root, "is-waiting");
  const apply = (first, second) => {
    const value9 = app.match?.mode === "online" ? app.net.session : null;
    result = value9?.waiting ? result + first : 0;
    result2 = value9 && (app.net.silence ?? 0) > 1500 ? result2 + Math.min(first, .1) : 0;
    classFlag.set(!!value9?.waiting);
    const {
      phase
    } = second.view;
    const values = localSeatIds(second);
    const value10 = phase === matchPhases.Intro || phase === matchPhases.TipOff;
    const value11 = value9 ? app.net.status === "connecting" ? "The line dropped. Getting you back in." : result2 > .3 ? "Bad line. Hang on." : result > (value10 ? .8 : 1.5) ? value10 ? "Somebody is still on the way. We tip off in a moment." : values.length || result < 6 ? "Hold up. Somebody is getting back in." : "Everybody who was playing is gone. Back to the lobby in a minute." : values.length && !value10 && phase !== matchPhases.GameOver && values.every(item => second.view.slots[item].live === 0) ? "The CPU has your spot. Touch anything to take it back." : "" : "";
    if (value11 !== text) {
      text = value11;
      element.hidden = !value11;
      element.textContent = value11;
      element.classList.toggle("is-soft", app.net.status !== "connecting");
    }
  };
  const classFlag2 = new ClassFlag(root, "is-reading");
  const classFlag3 = new ClassFlag(root, "is-opening");
  const screenLayout = new ScreenLayout(options2);
  const playerIndicators = new PlayerIndicators(value2, options2, screenLayout);
  const calloutDirector = new CalloutDirector(value4, value5, value6, options2, screenLayout);
  const commentaryOverlay = new CommentaryOverlay(value3, value6, options2, screenLayout, playerIndicators, calloutDirector);
  const teachingPrompts = new TeachingPrompts(root, options2);
  const matchIntroduction = new MatchIntroduction(root, options2);
  const callback = mountLessonPrompt(root, app);
  const matchHighlights = new MatchHighlights();
  const liveBoxScore = new LiveBoxScore(iconsHelper5("hb-host", value), app);
  const pauseController1 = new PauseController1(iconsHelper5("", value), options2);
  const resultsController2 = new ResultsController2(iconsHelper5("", value), options2, matchHighlights);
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
    options2.u = hudUnit(settings.hudScale);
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
      matchScoreboard.layout();
    }
  };
  const apply3 = context => {
    options2.team = [`#${context.teamLight(0).getHexString()}`, `#${context.teamLight(1).getHexString()}`];
    for (const item of [root, value]) {
      applyTeamPalette(item, options2.team);
    }
    decorateTeams([root, value], options2.team);
    items = context.cfg.slots.map((item2, index) => seatColor(options2, context.cfg, index));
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
    matchHighlights.begin(app, context);
    matchScoreboard.begin(context);
    playerIndicators.begin(context);
    calloutDirector.begin(app, context);
    if (!second) {
      commentaryOverlay.begin(app, context);
    }
    teachingPrompts.begin();
    matchIntroduction.begin();
  };
  const apply5 = () => {
    calloutDirector.clear();
    commentaryOverlay.clear();
    playerIndicators.clear();
    teachingPrompts.clear();
    matchIntroduction.clear();
    liveBoxScore.hide();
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
        matchScoreboard.layout();
        playerIndicators.begin(result4);
      }
    }
    if (match?.paused && result4 && !resultsController2.open) {
      if (!pauseController1.open) {
        liveBoxScore.hide();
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
      fitLabel("RIMLIGHT", 100, 62);
      decorateTeams([root, value], options2.team);
      matchScoreboard.layout();
    }
  }, () => {});
  const apply7 = (first, context) => {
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
    const value9 = isReplaying(context);
    if (value9 !== enabled) {
      enabled = value9;
      calloutDirector.interrupt();
      commentaryOverlay.clear();
      playerIndicators.clear();
      if (!value9 && result5) {
        calloutDirector.onEvent(result5, context);
      }
    }
    const value10 = app.input.isDown?.("stats") === true && !pauseController1.open && !matchIntroduction.showing;
    classFlag2.set(value10);
    liveBoxScore.update(first, value10, context, items);
    if (!enabled) {
      apply(first, context);
      screenLayout.update(context, first);
      matchIntroduction.update(first, context);
      matchScoreboard.off.set(context.view.phase === matchPhases.Intro);
      classFlag3.set(context.view.phase === matchPhases.Intro || context.view.phase === matchPhases.TipOff);
      playerIndicators.update(first, context);
      matchScoreboard.update(first, context);
      element.classList.toggle("is-low", matchScoreboard.busyBelow);
      calloutDirector.boardDrop = (matchScoreboard.busyBelow ? 48 : 0) + (element.hidden ? 0 : 52);
      calloutDirector.spoken = commentaryOverlay.spot;
      calloutDirector.update(first, context);
      commentaryOverlay.update(first, context);
      teachingPrompts.update(first, context, calloutDirector.loud);
      pauseController1.update(first);
    }
  };
  const apply8 = (event, context) => {
    if (context.cfg !== result3) {
      apply4(context);
    }
    if (event.type === "win") {
      result5 = event;
    }
    matchScoreboard.onEvent(event);
    playerIndicators.onEvent(event, context);
    calloutDirector.onEvent(event, context);
    commentaryOverlay.onEvent(event, context);
    teachingPrompts.onEvent(event, context);
    matchHighlights.onEvent(event, context);
  };
  let result6 = 0;
  const apply9 = value9 => {
    if (result6++ < 5) {
      console.error("hud:", value9);
    }
  };
  return {
    update(first, second) {
      try {
        apply7(first, second);
      } catch (error) {
        apply9(error);
      }
    },
    onEvent(first, second) {
      try {
        apply8(first, second);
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
        const value10 = Promise.all(['900 60px "Archivo Variable"', scriptFace].map(item4 => document.fonts.load(item4)));
        if (!(await Promise.race([value10.then(() => true, () => false), new Promise(resolve => setTimeout(resolve, 1500, false))]))) {
          return;
        }
        apply4(value9, true);
        root.hidden = false;
        root.classList.add("is-rehearsal");
        matchIntroduction.rehearse(value9);
        liveBoxScore.update(1, true, value9, items);
        for (const item of [false, true]) {
          const callback2 = calloutDirector.rehearse(value9, item);
          commentaryOverlay.rehearse(value9, item);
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
          commentaryOverlay.clear();
        }
        if (enabled2) {
          return;
        }
        enabled2 = true;
        matchIntroduction.clear();
        liveBoxScore.hide();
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
        commentaryOverlay.end();
        pauseController1.hide();
        resultsController2.hide();
        result3 = null;
        result4 = null;
        root.classList.remove("is-held");
      }
    },
    results(x, y, z, w) {
      apply5();
      const value9 = resultsController2.show(x, y, z, items, result4 ? localSeatIds(result4) : [], commentaryOverlay.sum(x, matchHighlights.behind(x.winner)), w);
      apply6();
      return value9;
    },
    inspect: () => ({
      idle: calloutDirector.idle && playerIndicators.idle && commentaryOverlay.idle,
      calls: [...calloutDirector.boxes(), ...commentaryOverlay.boxes()]
    }),
    dispose() {
      matchIntroduction.dispose();
      for (const item of items2) {
        item();
      }
      removeEventListener("resize", apply2);
      value7.removeEventListener("change", apply2);
      apply5();
      pauseController1.hide();
      resultsController2.hide();
      calloutDirector.dispose();
      callback();
      root.remove();
      value.remove();
    }
  };
}

export { createMatchHud }
