// Learn every gamepad control by pressing it. See issue 133.

import { MenuFocusLayer, useGameApp, useGameUiContext, useInputChanges, useMenuStage } from '../navigation/focus.js'
import { useEffect, useRef, useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { Fragment } from 'preact'
import { MenuButton } from '../shared/controls.js'
import { classNames, cssVariables } from '../shared/styles.js'
import { glyphMarkup } from '../hud/glyphs.js'
import { PadDiagram, stickTravel } from './diagram.js'
import { lessonFor, practiceParts } from './lessons.js'

const leaveHoldMs = 800;
const demoStepMs = 2200;
const menuPart = "Pad9";
const stickNames = {
  LS: "Left stick",
  RS: "Right stick"
};
const unknownPad = {
  id: "pad",
  kind: "pad",
  label: "",
  glyphs: "xbox",
  connected: false
};
const latestPad = input => input.devices().filter(item => item.kind === "pad" && item.connected).sort((left, right) => right.lastUsed - left.lastUsed)[0];

// Report buttons and pushed sticks that are down, with lower release levels so a resting trigger does not flicker.
function partsDown(state, wasDown) {
  const down = new Set();
  state.buttons.forEach((value, index) => {
    if (value > (wasDown.has(`Pad${index}`) ? .2 : .35)) {
      down.add(`Pad${index}`);
    }
  });
  for (const [part, x, y] of [["LS", state.lx, state.ly], ["RS", state.rx, state.ry]]) {
    if (Math.hypot(x, y) > (wasDown.has(part) ? .35 : .6)) {
      down.add(part);
    }
  }
  return down;
}
// Read the pad once per frame. Paint pressure and stick travel directly, and report only fresh presses to Preact.
function usePadPractice(input, hostRef, onPress, onLeave) {
  const handlers = useRef({});
  handlers.current = { onPress, onLeave };
  useEffect(() => {
    let request = 0;
    let padId = null;
    let down = new Set();
    // Parts held on arrival belong to the screen before this one.
    let stale = new Set();
    let heldSince = 0;
    const read = now => {
      request = requestAnimationFrame(read);
      const pad = latestPad(input);
      const state = pad && input.padState(pad.id);
      const host = hostRef.current;
      if (!host) {
        return;
      }
      const next = state ? partsDown(state, down) : new Set();
      if (pad?.id !== padId) {
        padId = pad?.id;
        stale = new Set(next);
        heldSince = 0;
      }
      for (const element of host.querySelectorAll("[data-b]")) {
        element.style.setProperty("--v", (state?.buttons[Number(element.dataset.b)] ?? 0).toFixed(2));
      }
      for (const [side, x, y] of [["L", state?.lx ?? 0, state?.ly ?? 0], ["R", state?.rx ?? 0, state?.ry ?? 0]]) {
        host.querySelector(`[data-s="${side}"]`)?.setAttribute("transform", `translate(${(x * stickTravel).toFixed(1)} ${(y * stickTravel).toFixed(1)})`);
      }
      for (const element of host.querySelectorAll(".pad-label")) {
        element.classList.toggle("lit", next.has(element.dataset.f.slice(5)));
      }
      for (const part of stale) {
        if (!next.has(part)) {
          stale.delete(part);
        }
      }
      for (const part of next) {
        if (!down.has(part) && !stale.has(part)) {
          if (part === menuPart) {
            heldSince = now;
          }
          handlers.current.onPress(part, pad);
        }
      }
      down = next;
      if (!down.has(menuPart)) {
        heldSince = 0;
      }
      const held = heldSince ? (now - heldSince) / leaveHoldMs : 0;
      host.closest(".pad-screen")?.style.setProperty("--held", Math.min(1, held).toFixed(3));
      if (held >= 1) {
        heldSince = 0;
        handlers.current.onLeave();
      }
    };
    request = requestAnimationFrame(read);
    return () => cancelAnimationFrame(request);
  }, []);
}
function PairingHelp({ access }) {
  if (access !== "ok") {
    return jsx("p", {
      class: "m-copy",
      children: access === "blocked" ? "The site around this page keeps controllers out. Open the game in its own tab, or install it. Keyboard and mouse play everything." : "This browser does not hand controllers to pages. Chrome, Edge, Firefox and Safari do."
    });
  }
  return jsx("dl", {
    class: "pad-jobs",
    children: [["Cable", "Plug a USB-C cable into the top of the Xbox controller and the other end into this computer."], ["Bluetooth", "Hold the Xbox button to turn it on. Hold the small pair button on the top edge until the light blinks fast. Then pick Xbox Wireless Controller in your Bluetooth settings."], ["Then", "Press any button on it. The browser keeps quiet about it until you do."]].map(([term, text]) => jsx("div", {
      children: [jsx("dt", {
        children: term
      }), jsx("dd", {
        children: text
      })]
    }, term))
  });
}
// Every pad press teaches here, so no pad button may steer the menu. Holding Menu is the way out.
function ControllerScreen() {
  const { nav } = useGameUiContext();
  const app = useGameApp();
  useInputChanges();
  const { input } = app;
  const [part, setPart] = useState(null);
  const [tried, setTried] = useState(() => new Set());
  const [demoStep, setDemoStep] = useState(-1);
  const hostRef = useRef(null);
  useMenuStage("title", {
    lit: true
  });
  const connected = latestPad(input);
  const pad = connected ?? unknownPad;
  const bindings = input.getBindings().pad;
  const labelOf = item => stickNames[item] ? item : input.bindingName(item, pad);
  const fullNameOf = item => stickNames[item] ?? input.controlName(item, pad);
  const glyphOf = item => jsx("span", {
    class: "pad-glyph",
    "aria-hidden": "true",
    dangerouslySetInnerHTML: {
      __html: glyphMarkup(labelOf(item), pad)
    }
  });
  const leave = () => {
    app.audio.ui("back");
    nav.back();
  };
  usePadPractice(input, hostRef, (pressed, device) => {
    setDemoStep(-1);
    setPart(pressed);
    if (practiceParts.includes(pressed)) {
      setTried(before => before.has(pressed) ? before : new Set(before).add(pressed));
    }
    input.rumble(device.id, .25, .45, 45);
  }, leave);
  const demo = demoStep < 0 ? null : practiceParts[demoStep];
  useEffect(() => {
    if (demoStep < 0) {
      return;
    }
    setPart(practiceParts[demoStep]);
    const timer = setTimeout(() => setDemoStep(demoStep + 1 < practiceParts.length ? demoStep + 1 : -1), demoStepMs);
    return () => clearTimeout(timer);
  }, [demoStep]);
  const nextPart = practiceParts.find(item => !tried.has(item));
  const lesson = part && lessonFor(part, bindings, pad.glyphs);
  const label = (item, className, style) => {
    const { title, also } = lessonFor(item, bindings, pad.glyphs);
    // A stick and its click share one glyph.
    const detail = also ?? (item === "Pad11" ? "Press the stick" : undefined);
    return jsx(MenuButton, {
      id: `part:${item}`,
      class: classNames(className, tried.has(item) && "done", part === item && "at", demo === item && "demo", connected && nextPart === item && "next"),
      style,
      snd: "none",
      label: `${fullNameOf(item)}: ${title}${also ? `, ${also}` : ""}`,
      onClick: () => {
        setDemoStep(-1);
        setPart(item);
      },
      children: [glyphOf(item), jsx("span", {
        children: [jsx("b", {
          children: title
        }), detail && jsx("small", {
          children: detail
        })]
      })]
    }, item);
  };
  return jsx(MenuFocusLayer, {
    class: "pad-screen",
    initial: "show",
    onBack: () => nav.back(),
    onFocus: id => {
      if (id.startsWith("part:")) {
        setDemoStep(-1);
        setPart(id.slice(5));
      }
    },
    raw: event => input.devices().find(item => item.id === event.device)?.kind === "pad",
    acts: input.active.kind === "pad" ? [{
      a: "start",
      label: "Hold to leave"
    }] : [{
      a: "back",
      label: "Menu",
      run: () => nav.back()
    }, {
      a: "confirm",
      label: "Select"
    }],
    children: [jsx("div", {
      class: "pad-shade"
    }), jsx("h1", {
      class: "m-title pad-title",
      children: "Controller"
    }), jsx("p", {
      class: classNames("pad-name", connected && "on"),
      role: "status",
      children: connected ? connected.label : "No controller yet"
    }), jsx(PadDiagram, {
      hostRef,
      glyphs: pad.glyphs,
      at: part,
      demo,
      nameOf: labelOf,
      label
    }), jsx("section", {
      class: "pad-side",
      children: [jsx("div", {
        class: "pad-lesson",
        role: "status",
        children: lesson ? jsx(Fragment, {
          children: [jsx("p", {
            class: "pad-which",
            children: [glyphOf(part), fullNameOf(part)]
          }), jsx("h2", {
            class: "m-title",
            children: [lesson.title, lesson.also && jsx("small", {
              children: lesson.also
            })]
          }), jsx("dl", {
            class: "pad-jobs",
            children: [["With the ball", lesson.ball], ["Without it", lesson.off], ["In a game", lesson.any], ["In the menus", lesson.menu]].filter(([, text]) => text).map(([term, text]) => jsx("div", {
              children: [jsx("dt", {
                children: term
              }), jsx("dd", {
                children: text
              })]
            }, term))
          })]
        }, part) : connected ? jsx(Fragment, {
          children: [jsx("h2", {
            class: "m-title",
            children: "Press anything"
          }), jsx("p", {
            class: "m-copy",
            children: "Nothing you press here can go wrong. It lights up and tells you what it does."
          })]
        }) : jsx(Fragment, {
          children: [jsx("h2", {
            class: "m-title",
            children: "Hook it up"
          }), jsx(PairingHelp, {
            access: input.padAccess
          })]
        })
      }), jsx("div", {
        class: "pad-progress",
        style: cssVariables({
          "--done": tried.size / practiceParts.length
        }),
        children: [jsx("i", {}), jsx("p", {
          children: nextPart ? [`${tried.size} of ${practiceParts.length} tried`, connected && jsx("span", {
            children: ["Next ", glyphOf(nextPart), jsx("span", {
              class: "pad-spoken",
              children: fullNameOf(nextPart)
            })]
          })] : `${tried.size} of ${practiceParts.length}. You know this pad.`
        })]
      }), jsx("div", {
        class: "pad-go",
        children: [jsx(MenuButton, {
          id: "show",
          onClick: () => setDemoStep(demo ? -1 : 0),
          children: demo ? "Stop" : "Show me"
        }), jsx(MenuButton, {
          id: "gym",
          onClick: () => nav.go({
            name: "gym"
          }),
          children: "Open gym"
        })]
      })]
    })]
  });
}

export { ControllerScreen }
