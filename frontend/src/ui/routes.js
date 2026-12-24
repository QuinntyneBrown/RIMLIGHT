// Route dispatch, music changes, mounting and teardown. See issues 017, 018.

import { jsx } from 'preact/jsx-runtime'
import { TitleScreen } from './title.js'
import { MainMenuScreen } from './menu.js'
import { TeamSelection } from '../modes/pickup/seats.js'
import { DraftScreen } from '../modes/pickup/draft/screen.js'
import { CourtSelection } from '../modes/pickup/courts.js'
import { CityMap } from '../modes/afterhours/map/screen.js'
import { ChooseSquad } from '../modes/afterhours/start.js'
import { BlockChallenge } from '../modes/afterhours/lineup.js'
import { RecruitScreen } from '../modes/afterhours/recruit.js'
import { CityEnding } from '../modes/afterhours/ending.js'
import { OpenGym } from '../modes/gym/screen.js'
import { OnlineDirectoryScreen } from './online/directory/screen.js'
import { LobbyScreen } from './online/lobby/screen.js'
import { LockerScreen } from '../modes/locker/people.js'
import { CreatorScreen } from '../modes/creator/editor.js'
import { SettingsDoors, SettingsOverlay, SettingsScreen } from './settings.js'
import { GameUiContext, menuFocus, useChangeSubscription, useGameApp, useGameUiContext } from './navigation/focus.js'
import { useEffect } from 'preact/hooks'
import { Fragment, options, render } from 'preact'
import { ActionHints } from './shared/controls.js'
import { NowPlaying } from './music/playback.js'
import { installMenuTextures } from './shared/halftone.js'
import { MenuIcon } from './shared/icons.js'
import { MenuRouteStack } from './navigation/stack.js'
import { createMenuFlow } from '../profile/options.js'
import { normalizeRoomCode } from '../online/protocol/fields.js'
import { LoadingStore } from './loading/progress.js'
import { LoadingOverlay } from './loading/screen.js'
import { ControllerScreen } from './controller/screen.js'
import { pauseActions } from './match/pause/actions.js'
import { createMatchHud } from './hud/overlay.js'
import { LessonController } from '../modes/gym/lesson.js'
import { markBlockWon, mayRecruit } from '../modes/afterhours/challenge.js'
import { isLit } from '../modes/afterhours/map/tiers.js'
import { blockStories } from '../modes/afterhours/stories.js'
import { applyAdaptiveResult } from '../modes/pickup/difficulty.js'
import {beginMount} from './navigation/lifetime.js'

// Select the screen by route name and forward the court to block and recruit or the player ID to creator, leaving unknown routes undefined.
function renderMenuScreen(route) {
  switch (route.name) {
    case "title":
      return jsx(TitleScreen, {});
    case "menu":
      return jsx(MainMenuScreen, {});
    case "sides":
      return jsx(TeamSelection, {});
    case "draft":
      return jsx(DraftScreen, {});
    case "courts":
      return jsx(CourtSelection, {});
    case "circuit":
      return jsx(CityMap, {});
    case "circuitStart":
      return jsx(ChooseSquad, {});
    case "block":
      return jsx(BlockChallenge, {
        court: route.court
      });
    case "recruit":
      return jsx(RecruitScreen, {
        court: route.court
      });
    case "ending":
      return jsx(CityEnding, {});
    case "gym":
      return jsx(OpenGym, {});
    case "online":
      return jsx(OnlineDirectoryScreen, {});
    case "lobby":
      return jsx(LobbyScreen, {});
    case "locker":
      return jsx(LockerScreen, {});
    case "creator":
      return jsx(CreatorScreen, {
        id: route.id
      });
    case "controller":
      return jsx(ControllerScreen, {});
    case "settings":
      return jsx(SettingsScreen, {});
  }
}
// Choose the select track for sides, draft and courts and the menu track for every other route.
const selectMenuMusic = route => route.name === "sides" || route.name === "draft" || route.name === "courts" ? "select" : "menu";
// Key screens and wipes by navigation revision, choose the transition by direction, suppress music requests until navigation begins and render no menu during a match.
function MenuRouter() {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  useChangeSubscription(value => nav.on(value));
  const route = nav.route;
  const musicTrack = app.match || !nav.n ? "" : selectMenuMusic(route);
  useEffect(() => {
    if (musicTrack) {
      app.audio.playMusic(musicTrack, .8);
    }
  }, [musicTrack]);
  if (app.match) {
    return jsx(Fragment, {});
  }
  return jsx(Fragment, {
    children: [route.name !== "title" && jsx("i", {
      class: "m-floor"
    }), jsx("div", {
      class: `m-screen ${nav.n ? nav.dir > 0 ? "in-fwd" : "in-back" : ""}`,
      children: renderMenuScreen(route)
    }, nav.n), nav.n > 0 && jsx("div", {
      class: `m-wipe ${nav.dir > 0 ? "fwd" : "back"}`,
      children: jsx("i", {})
    }, `w${nav.n}`), route.name !== "title" && jsx(ActionHints, {}), jsx(NowPlaying, {
      show: "new",
      at: route.name
    })]
  });
}
let pendingMenuRender = null;
// Clear the pending Preact callback before running it so focus handling can flush a redraw between input events without the queued microtask replaying the same callback.
const flushPendingUiRender = () => {
  const pendingRender = pendingMenuRender;
  pendingMenuRender = null;
  pendingRender?.();
};
options.debounceRendering = value => {
  pendingMenuRender = value;
  queueMicrotask(flushPendingUiRender);
};
// Mount the menu, HUD, overlay and rotation prompt hosts once per app, sharing navigation and flow across Preact providers and installing persistent input listeners for touch styling and audio unlock.
function mountGameUi(uiRoot, app) {
  const mount = beginMount(uiRoot);
  installMenuTextures();
  uiRoot.querySelector(".splash")?.remove();
  uiRoot.classList.add("rl", "m-root");
  const appendHost = className => {
    const value = uiRoot.appendChild(document.createElement("div"));
    value.className = className;
    return value;
  };
  const menuHost = appendHost("m-menus");
  const hudHost = appendHost("");
  const overlayHost = appendHost("m-over");
  const rotationPromptHost = appendHost("m-turn");
  render(jsx(Fragment, {
    children: [jsx(MenuIcon, {
      n: "turn"
    }), jsx("p", {
      children: "Turn the phone. Courts are wide."
    })]
  }), rotationPromptHost);
  const nav = new MenuRouteStack();
  const flow = createMenuFlow(app);
  const uiContext = {
    app,
    nav,
    flow
  };
  menuFocus.sound = value => app.audio.ui(value);
  menuFocus.redraw = flushPendingUiRender;
  const unlockAudio = () => {
    if (!app.audio.unlocked) {
      app.audio.unlock();
    }
  };
  mount.listen("keydown", unlockAudio, {
    passive: true
  });
  mount.listen("pointerdown", unlockAudio, {
    passive: true
  });
  const setTouchMode = value => {
    uiRoot.classList.toggle("touch", value);
  };
  mount.listen("pointerdown", value => setTouchMode(value.pointerType === "touch"), {
    passive: true
  });
  mount.listen("keydown", () => setTouchMode(false), {
    passive: true
  });
  mount.release(app.input.onChange(() => {
    if (app.input.active.kind === "pad") {
      setTouchMode(false);
    }
  }));
  mount.listen("hashchange", () => {
    const value = normalizeRoomCode(location.hash.slice(1));
    if (!(!value || nav.route.name === "title" || value === app.net.lobby?.code)) {
      app.net.leave();
      location.reload();
    }
  });
  const loadingStore = new LoadingStore();
  render(jsx(GameUiContext.Provider, {
    value: uiContext,
    children: jsx(MenuRouter, {})
  }), menuHost);
  const settingsToggle = new SettingsDoors();
  render(jsx(GameUiContext.Provider, {
    value: uiContext,
    children: [jsx(SettingsOverlay, {
      doors: settingsToggle
    }), jsx(LoadingOverlay, {
      store: loadingStore
    })]
  }), overlayHost);
  pauseActions.settings = () => settingsToggle.set(true);
  mount.release(settingsToggle.on(() => uiRoot.classList.toggle("at-settings", settingsToggle.settings)));
  const matchHud = createMatchHud(hudHost, app);
  matchHud.show(false);
  const tutorial = new LessonController(app, flow, () => {
    app.updateProfile({
      tutorialDone: true
    });
    flow.graduated = true;
    app.quit();
    nav.to("gym");
  });
  let wasInMatch = false;
  const syncMatchVisibility = () => {
    uiRoot.classList.toggle("calm", app.profile.settings.reduceFlashing);
    const matches = app.match !== null;
    if (app.match?.mode !== "tutorial") {
      tutorial.stop();
    }
    if (matches === wasInMatch) {
      if (matches) {
        matchHud.show(true);
      }
      return;
    }
    wasInMatch = matches;
    settingsToggle.set(false);
    menuHost.hidden = matches;
    matchHud.show(matches);
  };
  mount.release(app.onChange(syncMatchVisibility));
  syncMatchVisibility();
  const handleResultsChoice = (x, y, z, w) => {
    if (x === "rematch") {
      app.restart();
      return;
    }
    app.quit();
    const items = [{
      name: "title"
    }, {
      name: "menu"
    }, {
      name: "circuit"
    }];
    if (y === "online") {
      nav.to("online");
    } else {
      if (y === "circuit") {
        if (w && z.court === "crown") {
          nav.reset(...items, {
            name: "ending"
          });
        } else {
          if (x === "menu") {
            nav.to("menu");
          } else {
            if (w && mayRecruit(app, app.profile.circuit, z.court)) {
              nav.reset(...items, {
                name: "recruit",
                court: z.court
              });
            } else {
              nav.to("circuit");
            }
          }
        }
      } else {
        if (y === "quick") {
          flow.draft = null;
          nav.to(x === "next" ? "draft" : "menu");
        } else {
          nav.to("gym");
        }
      }
    }
  };
  mount.release(() => {
    tutorial.stop();
    matchHud.dispose();
    pauseActions.settings = () => {};
    menuFocus.sound = menuFocus.redraw = () => {};
    for (const layer of [menuHost, overlayHost, rotationPromptHost]) {
      render(null, layer);
      layer.remove();
    }
    hudHost.remove();
  });
  return {
    ctx: uiContext,
    loading(progress, label) {
      const {
        first: isFirstLoad,
        court: previousCourtId
      } = loadingStore.s;
      if (progress >= 1) {
        loadingStore.set({
          on: false,
          p: 1
        });
        if (isFirstLoad) {
          setTimeout(() => loadingStore.set({
            first: false
          }), 480);
        }
      } else {
        loadingStore.set({
          on: true,
          p: progress,
          label,
          court: app.courts.find(entry => entry.name === label)?.id ?? previousCourtId
        });
      }
    },
    update(elapsedSeconds, matchView) {
      if (matchView) {
        matchHud.update(elapsedSeconds, matchView);
        if (app.match?.mode === "tutorial") {
          tutorial.update(elapsedSeconds, matchView);
        }
      }
      if (loadingStore.s.first && loadingStore.s.on) {
        app.input.takeUiEvents();
      } else {
        if (!matchView || menuFocus.active) {
          menuFocus.drain(app.input);
        }
      }
    },
    rehearse: value => matchHud.rehearse(value),
    onEvent(matchEvent, matchView) {
      matchHud.onEvent(matchEvent, matchView);
      if (app.match?.mode === "tutorial") {
        tutorial.onEvent(matchEvent);
      }
    },
    results(finalState, matchConfig, mode) {
      if (mode === "tutorial") {
        tutorial.finish();
        return;
      }
      const circuit = app.profile.circuit;
      if (mode === "circuit" && circuit && finalState.winner === 0) {
        if (!isLit(circuit, matchConfig.court)) {
          flow.lit = matchConfig.court;
        }
        app.updateProfile({
          circuit: markBlockWon(circuit, matchConfig.court)
        });
      }
      const isNewlyLitCourt = mode === "circuit" && flow.lit === matchConfig.court;
      if (mode === "circuit" && finalState.winner === 1) {
        flow.say = blockStories[matchConfig.court].gloat;
      }
      matchHud.results(finalState, matchConfig, mode, applyAdaptiveResult(app, flow, finalState.score)).then(value => handleResultsChoice(value, mode, matchConfig, isNewlyLitCourt));
    },
    dispose: mount.dispose
  };
}
// Mount the UI in place of the static splash and immediately start the first loading overlay at zero progress with an empty label.
const mountUiWithLoadingScreen = (uiRoot, app) => {
  const ui = mountGameUi(uiRoot, app);
  ui.loading(0, "");
  return ui;
};

export { mountUiWithLoadingScreen }
