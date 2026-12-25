// Home menu and live hints. See issues 018.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage, useRoomClient } from './navigation/focus.js'
import { useState } from 'preact/hooks'
import { SideSelection, chooseMatchup } from '../modes/pickup/seats.js'
import { jsx } from 'preact/jsx-runtime'
import { RimlightWordmark } from './shared/wordmark.js'
import { ShareButton } from '../online/invites.js'
import { WordMenu } from './shared/words.js'
import { FullscreenButton, fullscreenFocusId } from './shared/fullscreen.js'
import menuOptions from '../data/ui/menu/menuOptions.json' with {type:'json'}

// Keep the six choices in table order, derive hints from controllers, profile and lobby state, pin the gym tip and delegate Pick-up to the device count check.
function MainMenuScreen() {
  const uiContext = useGameUiContext();
  const {
    nav: navigation
  } = uiContext;
  const app = useGameApp();
  const network = useRoomClient();
  const [focusedItemId, setFocusedItemId] = useState("pickup");
  useMenuStage("title", {
    lit: true,
    padL: 760,
    soon: chooseMatchup(app)
  });
  const getMenuHint = value => {
    const circuit = app.profile.circuit;
    switch (value) {
      case "pickup":
        {
          const length = app.input.devices().filter(item => item.connected && item.kind === "pad").length;
          if (length > 1) {
            return `${length} controllers on`;
          }
          if (length) {
            return "Controller on";
          }
          return "";
        }
      case "afterhours":
        if (circuit) {
          if (circuit.finished) {
            return "City lit";
          }
          return `${circuit.beaten.length} of 10 lit`;
        }
        return "No blocks lit";
      case "online":
        if (network.lobby) {
          return `In room ${network.lobby.code}`;
        }
        return "";
      case "gym":
        if (app.profile.tutorialDone) {
          return "";
        }
        return "Start here if you are new";
      case "locker":
        if (app.profile.customs.length) {
          return `${app.profile.customs.length} of your own`;
        }
        return "";
      default:
        return "";
    }
  };
  return jsx(MenuFocusLayer, {
    name: "menu",
    class: "menu",
    initial: "pickup",
    onBack: () => navigation.back(),
    onFocus: id => {
      if (id !== fullscreenFocusId) {
        setFocusedItemId(id);
      }
    },
    acts: [{
      a: "back",
      label: "Lights off",
      run: () => navigation.back()
    }, {
      a: "confirm",
      label: "Select"
    }],
    children: [jsx("div", {
      class: "menu-shade"
    }), jsx(RimlightWordmark, {
      class: "menu-word"
    }), jsx(ShareButton, {
      text: "Share the game",
      class: "menu-share"
    }), jsx(FullscreenButton, {
      app,
      back: focusedItemId,
      class: "menu-full"
    }), jsx(WordMenu, {
      class: "menu-list",
      at: focusedItemId,
      items: menuOptions.map(record => ({
        ...record,
        note: getMenuHint(record.id),
        pin: record.id === "gym"
      })),
      onPick: value => value === "pickup" ? SideSelection(uiContext) : navigation.go(menuOptions.find(record => record.id === value).to)
    })]
  });
}

export { MainMenuScreen }
