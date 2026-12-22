// Title activation. See issues 018.

import { MenuFocusLayer, useGameUiContext, useMenuStage } from './navigation/focus.js'
import { useEffect, useRef, useState } from 'preact/hooks'
import { normalizeRoomCode } from '../online/protocol/fields.js'
import { jsx } from 'preact/jsx-runtime'
import { RimlightWordmark } from './shared/wordmark.js'
import { ProgressLamps } from './loading/progress.js'

// Prefer the unfinished room over the normalized URL fragment on first activation and wait 1350 ms before resetting the stack to title, menu and Online for a room or pushing menu alone.
function TitleScreen() {
  const {
    app,
    nav: navigation,
    flow: menuFlow
  } = useGameUiContext();
  const [isLit2, setLit] = useState(false);
  const activatedRef = useRef(false);
  useMenuStage("title", {
    lit: isLit2
  });
  const activateTitle = () => {
    if (!activatedRef.current) {
      activatedRef.current = true;
      app.audio.unlock();
      app.audio.ui("breaker");
      app.audio.playMusic("menu", 1.5, .3);
      setLit(true);
      menuFlow.invite = app.net.unfinished ?? normalizeRoomCode(location.hash.slice(1));
      setTimeout(() => {
        if (menuFlow.invite) {
          navigation.reset({
            name: "title"
          }, {
            name: "menu"
          }, {
            name: "online"
          });
        } else {
          navigation.go({
            name: "menu"
          });
        }
      }, 1350);
    }
  };
  useEffect(() => {
    const apply = value => {
      if (!(value instanceof KeyboardEvent) || !(value.metaKey || value.altKey || value.key === "F11" || value.key === "F12")) {
        activateTitle();
      }
    };
    addEventListener("keydown", apply);
    addEventListener("pointerdown", apply);
    return () => {
      removeEventListener("keydown", apply);
      removeEventListener("pointerdown", apply);
    };
  }, []);
  const activationActions = ["confirm", "start", "alt", "alt2", "info", "tabL", "tabR"].map(item => ({
    a: item,
    label: "",
    run: activateTitle
  }));
  return jsx(MenuFocusLayer, {
    class: `title ${isLit2 ? "is-lit" : ""}`,
    acts: activationActions,
    onBack: activateTitle,
    children: jsx("div", {
      class: "title-word",
      children: [jsx(RimlightWordmark, {}), jsx("div", {
        class: "title-foot",
        children: [jsx(ProgressLamps, {
          k: isLit2 ? 1 : 0,
          class: "pilot"
        }), jsx("p", {
          class: "title-press",
          children: ["Hit the breaker", jsx("small", {
            children: "Any key, any button, or click"
          })]
        })]
      })]
    })
  });
}

export { TitleScreen }
