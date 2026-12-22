// Speech and HUD coordination. See issues 093, 092.

import { htmlElement } from '../shared/elements.js'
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
import { PauseController } from '../match/pause/menu.js'
import { ResultsController } from '../match/results/screen.js'
import { hudUnit } from './palette.js'
import { decorateTeams } from './ink.js'
import { fitLabel, scriptFace } from './typography.js'
import { createMatchState } from '../../match/state.js'
import { menuFocus } from '../navigation/focus.js'

const isReplaying = scene => scene.replaying === true;
// Mount separate HUD and overlay roots, recompute layout on resize, sync team colors and scale with settings and poll Box score before skipping live indicators and hints during replay.
function createMatchHud(host, app) {
  const liveRoot = htmlElement("hud", host);
  const overlayRoot = htmlElement("hs", host);
  const hud = {
    app,
    root: liveRoot,
    u: 1,
    w: innerWidth,
    h: innerHeight,
    dpr: 1,
    calm: false,
    team: defaultPalette(),
    left: 0,
    right: 0
  };
  const indicatorLayer = htmlElement("hud-lane", liveRoot);
  const speechLayer = htmlElement("hud-lane", liveRoot);
  const nearCalloutLayer = htmlElement("hud-lane", liveRoot);
  const bannerLayer = htmlElement("hud-lane", liveRoot);
  const ribbonLayer = htmlElement("hud-lane", liveRoot);
  const scoreboard = new MatchScoreboard(liveRoot, hud);
  const networkNotice = htmlElement("nt", liveRoot, "div");
  networkNotice.hidden = true;
  let noticeText = "";
  let waitingSeconds = 0;
  let silenceSeconds = 0;
  const waitingClass = new ClassFlag(liveRoot, "is-waiting");
  const updateNetworkNotice = (first, second) => {
    const value = app.match?.mode === "online" ? app.net.session : null;
    waitingSeconds = value?.waiting ? waitingSeconds + first : 0;
    silenceSeconds = value && (app.net.silence ?? 0) > 1500 ? silenceSeconds + Math.min(first, .1) : 0;
    waitingClass.set(!!value?.waiting);
    const {
      phase
    } = second.view;
    const values = localSeatIds(second);
    const value2 = phase === matchPhases.Intro || phase === matchPhases.TipOff;
    const value3 = value ? app.net.status === "connecting" ? "The line dropped. Getting you back in." : silenceSeconds > .3 ? "Bad line. Hang on." : waitingSeconds > (value2 ? .8 : 1.5) ? value2 ? "Somebody is still on the way. We tip off in a moment." : values.length || waitingSeconds < 6 ? "Hold up. Somebody is getting back in." : "Everybody who was playing is gone. Back to the lobby in a minute." : values.length && !value2 && phase !== matchPhases.GameOver && values.every(item => second.view.slots[item].live === 0) ? "The CPU has your spot. Touch anything to take it back." : "" : "";
    if (value3 !== noticeText) {
      noticeText = value3;
      networkNotice.hidden = !value3;
      networkNotice.textContent = value3;
      networkNotice.classList.toggle("is-soft", app.net.status !== "connecting");
    }
  };
  const readingClass = new ClassFlag(liveRoot, "is-reading");
  const openingClass = new ClassFlag(liveRoot, "is-opening");
  const courtProjection = new ScreenLayout(hud);
  const indicators = new PlayerIndicators(indicatorLayer, hud, courtProjection);
  const callouts = new CalloutDirector(nearCalloutLayer, bannerLayer, ribbonLayer, hud, courtProjection);
  const commentary = new CommentaryOverlay(speechLayer, ribbonLayer, hud, courtProjection, indicators, callouts);
  const hints = new TeachingPrompts(liveRoot, hud);
  const intro = new MatchIntroduction(liveRoot, hud);
  const detachTutorialPrompt = mountLessonPrompt(liveRoot, app);
  const highlightLog = new MatchHighlights();
  const liveBoxScore = new LiveBoxScore(htmlElement("hb-host", overlayRoot), app);
  const pauseMenu = new PauseController(htmlElement("", overlayRoot), hud);
  const resultsScreen = new ResultsController(htmlElement("", overlayRoot), hud, highlightLog);
  const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");
  let currentConfig = null;
  let latestFrame = null;
  let slotColors = [];
  let winEvent = null;
  let replaying = false;
  let settingsKey = "";
  let rehearsed2 = false;
  const refreshLayout = () => {
    const settings = app.profile.settings;
    hud.w = innerWidth;
    hud.h = innerHeight;
    hud.u = hudUnit(settings.hudScale);
    hud.dpr = Math.min(2.5, devicePixelRatio || 1);
    hud.calm = settings.reduceFlashing || reducedMotionQuery.matches;
    for (const item of [liveRoot, overlayRoot]) {
      item.classList.toggle("is-calm", hud.calm);
    }
    liveRoot.style.setProperty("--hud-scale", String(settings.hudScale));
    const maxValue = Math.max(44 * hud.u, (hud.w - hud.h * 1.7778) / 2 - 70 * hud.u);
    hud.left = maxValue;
    hud.right = hud.w - maxValue;
    if (currentConfig) {
      scoreboard.layout();
    }
  };
  const refreshColors = context => {
    hud.team = [`#${context.teamLight(0).getHexString()}`, `#${context.teamLight(1).getHexString()}`];
    for (const item of [liveRoot, overlayRoot]) {
      applyTeamPalette(item, hud.team);
    }
    decorateTeams([liveRoot, overlayRoot], hud.team);
    slotColors = context.cfg.slots.map((item2, index) => seatColor(hud, context.cfg, index));
  };
  const portraitImages = Array.from({
    length: athleteCount
  }, () => new Image());
  const beginMatch = (context, second = false) => {
    currentConfig = context.cfg;
    context.cfg.athletes.forEach((record, index) => {
      const value = app.portrait(record.id);
      if (value && portraitImages[index].getAttribute("src") !== value) {
        portraitImages[index].src = value;
      }
    });
    winEvent = null;
    replaying = false;
    resultsScreen.hide();
    refreshColors(context);
    highlightLog.begin(app, context);
    scoreboard.begin(context);
    indicators.begin(context);
    callouts.begin(app, context);
    if (!second) {
      commentary.begin(app, context);
    }
    hints.begin();
    intro.begin();
  };
  const clearLiveHud = () => {
    callouts.clear();
    commentary.clear();
    indicators.clear();
    hints.clear();
    intro.clear();
    liveBoxScore.hide();
  };
  const syncSettingsAndPause = () => {
    const settings = app.profile.settings;
    const match = app.match;
    const text = `${settings.hudScale}|${settings.reduceFlashing}|${settings.colorblind}`;
    if (text !== settingsKey) {
      settingsKey = text;
      refreshLayout();
      if (latestFrame && currentConfig) {
        refreshColors(latestFrame);
        scoreboard.layout();
        indicators.begin(latestFrame);
      }
    }
    if (match?.paused && latestFrame && !resultsScreen.open) {
      if (!pauseMenu.open) {
        liveBoxScore.hide();
        pauseMenu.show(latestFrame, slotColors);
      }
    } else {
      pauseMenu.hide();
    }
    liveRoot.classList.toggle("is-held", resultsScreen.open || pauseMenu.open && match?.mode !== "online");
  };
  settingsKey = "none";
  syncSettingsAndPause();
  const unsubscribeCallbacks = [app.onChange(syncSettingsAndPause), app.net.onChange(syncSettingsAndPause)];
  addEventListener("resize", refreshLayout);
  reducedMotionQuery.addEventListener("change", refreshLayout);
  document.fonts.load('900 60px "Archivo Variable"').then(() => {
    if (!currentConfig) {
      fitLabel("RIMLIGHT", 100, 62);
      decorateTeams([liveRoot, overlayRoot], hud.team);
      scoreboard.layout();
    }
  }, () => {});
  const updateFrame = (first, context) => {
    if (context.cfg !== currentConfig) {
      beginMatch(context);
    }
    const enabled = !latestFrame;
    latestFrame = context;
    if (enabled) {
      syncSettingsAndPause();
    }
    if (resultsScreen.open || pauseMenu.open && app.match?.mode !== "online") {
      return;
    }
    const value = isReplaying(context);
    if (value !== replaying) {
      replaying = value;
      callouts.interrupt();
      commentary.clear();
      indicators.clear();
      if (!value && winEvent) {
        callouts.onEvent(winEvent, context);
      }
    }
    const value2 = app.input.isDown?.("stats") === true && !pauseMenu.open && !intro.showing;
    readingClass.set(value2);
    liveBoxScore.update(first, value2, context, slotColors);
    if (!replaying) {
      updateNetworkNotice(first, context);
      courtProjection.update(context, first);
      intro.update(first, context);
      scoreboard.off.set(context.view.phase === matchPhases.Intro);
      openingClass.set(context.view.phase === matchPhases.Intro || context.view.phase === matchPhases.TipOff);
      indicators.update(first, context);
      scoreboard.update(first, context);
      networkNotice.classList.toggle("is-low", scoreboard.busyBelow);
      callouts.boardDrop = (scoreboard.busyBelow ? 48 : 0) + (networkNotice.hidden ? 0 : 52);
      callouts.spoken = commentary.spot;
      callouts.update(first, context);
      commentary.update(first, context);
      hints.update(first, context, callouts.loud);
      pauseMenu.update(first);
    }
  };
  const dispatchEventToHud = (event, context) => {
    if (context.cfg !== currentConfig) {
      beginMatch(context);
    }
    if (event.type === "win") {
      winEvent = event;
    }
    scoreboard.onEvent(event);
    indicators.onEvent(event, context);
    callouts.onEvent(event, context);
    commentary.onEvent(event, context);
    hints.onEvent(event, context);
    highlightLog.onEvent(event, context);
  };
  let errorCount = 0;
  const reportHudError = value => {
    if (errorCount++ < 5) {
      console.error("hud:", value);
    }
  };
  return {
    update(deltaSeconds, frame) {
      try {
        updateFrame(deltaSeconds, frame);
      } catch (error) {
        reportHudError(error);
      }
    },
    onEvent(event, frame) {
      try {
        dispatchEventToHud(event, frame);
      } catch (error) {
        reportHudError(error);
      }
    },
    async rehearse(preview) {
      const previewFrame = preview.view ? preview : Object.create(preview, {
        view: {
          value: createMatchState(preview.cfg)
        }
      });
      const waitForFrames = async value2 => {
        const value3 = menuFocus.push(liveRoot, {
          raw: () => true
        });
        for (; value2--;) {
          await new Promise(callback2 => requestAnimationFrame(() => callback2()));
        }
        value3.pop();
      };
      overlayRoot.style.zIndex = "0";
      try {
        const value = Promise.all(['900 60px "Archivo Variable"', scriptFace].map(item4 => document.fonts.load(item4)));
        if (!(await Promise.race([value.then(() => true, () => false), new Promise(resolve => setTimeout(resolve, 1500, false))]))) {
          return;
        }
        beginMatch(previewFrame, true);
        liveRoot.hidden = false;
        liveRoot.classList.add("is-rehearsal");
        intro.rehearse(previewFrame);
        liveBoxScore.update(1, true, previewFrame, slotColors);
        for (const item of [false, true]) {
          const callback = callouts.rehearse(previewFrame, item);
          commentary.rehearse(previewFrame, item);
          const animations = liveRoot.getAnimations({
            subtree: true
          });
          for (const item2 of rehearsed2 ? [340] : [60, 180, 235, 340, 415, 540, 860, 1095, 1290, 1710, 4250]) {
            for (const animation of animations) {
              animation.pause();
              animation.currentTime = item2;
            }
            await waitForFrames(1);
          }
          for (const animation2 of animations) {
            animation2.cancel();
          }
          callback();
          commentary.clear();
        }
        if (rehearsed2) {
          return;
        }
        rehearsed2 = true;
        intro.clear();
        liveBoxScore.hide();
        for (const item3 of [0, 1]) {
          resultsScreen.rehearse(previewFrame, slotColors, item3);
          await waitForFrames(1);
          resultsScreen.hide();
        }
        pauseMenu.show(previewFrame, slotColors);
        await waitForFrames(1);
      } finally {
        this.show(false);
        liveRoot.classList.remove("is-rehearsal");
        overlayRoot.style.zIndex = "";
      }
    },
    show(visible) {
      liveRoot.hidden = !visible;
      if (!visible) {
        clearLiveHud();
        commentary.end();
        pauseMenu.hide();
        resultsScreen.hide();
        currentConfig = null;
        latestFrame = null;
        liveRoot.classList.remove("is-held");
      }
    },
    results(finalState, config, mode, extraNews) {
      clearLiveHud();
      const selectionPromise = resultsScreen.show(finalState, config, mode, slotColors, latestFrame ? localSeatIds(latestFrame) : [], commentary.sum(finalState, highlightLog.behind(finalState.winner)), extraNews);
      syncSettingsAndPause();
      return selectionPromise;
    },
    inspect: () => ({
      idle: callouts.idle && indicators.idle && commentary.idle,
      calls: [...callouts.boxes(), ...commentary.boxes()]
    }),
    dispose() {
      intro.dispose();
      for (const unsubscribeCallback of unsubscribeCallbacks) {
        unsubscribeCallback();
      }
      removeEventListener("resize", refreshLayout);
      reducedMotionQuery.removeEventListener("change", refreshLayout);
      clearLiveHud();
      pauseMenu.hide();
      resultsScreen.hide();
      callouts.dispose();
      detachTutorialPrompt();
      liveRoot.remove();
      overlayRoot.remove();
    }
  };
}

export { createMatchHud }
