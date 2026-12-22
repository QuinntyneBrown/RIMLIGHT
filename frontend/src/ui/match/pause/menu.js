// Pause menu, settings and subpages. See issues 095, 019.

import { menuFocus, useChangeSubscription } from '../../navigation/focus.js'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { describePause, isPausePage, pauseBlurReason } from './reasons.js'
import { jsx } from 'preact/jsx-runtime'
import { actionGlyph } from '../../hud/glyphs.js'
import { MatchOverlayProvider, OverlayScope } from './overlay.js'
import { teamOf } from '../../../catalog/rules.js'
import { teamCaption } from '../../hud/teams.js'
import { WordMenu } from '../../shared/words.js'
import { Fragment, render } from 'preact'
import { BoxScore } from '../../hud/statistics.js'
import { MoveList } from './moves.js'
import { PauseSettings } from './settings.js'
import { NowPlaying } from '../../music/playback.js'

function PauseMenu({
  app,
  v: context,
  online: value,
  why: value2,
  colors
}) {
  useChangeSubscription(value8 => app.onChange(value8));
  useChangeSubscription(value8 => app.input.onChange(value8));
  const [at, setValue] = useState("resume");
  const [value3, setValue2] = useState(null);
  const [value4, setValue3] = useState(false);
  const [value5, setValue4] = useState("");
  const ref = useRef(null);
  const ref2 = useRef(false);
  const view = context.view;
  const value6 = app.match?.mode ?? "quick";
  const value7 = context.localAthletes[0] ?? -1;
  const items = [{
    id: "resume",
    word: value ? "Back in" : "Play on"
  }, {
    id: "box",
    word: "Box score"
  }, {
    id: "moves",
    word: "Moves"
  }, {
    id: "settings",
    word: "Settings"
  }, ...(app.match?.setup && value6 !== "tutorial" ? [{
    id: "restart",
    word: "Start over"
  }] : []), ...(value && app.net.lobby?.hostId === app.net.you ? [{
    id: "recall",
    word: "The lobby"
  }] : []), {
    id: "quit",
    word: value6 === "tutorial" ? "Skip class" : "Walk off"
  }];
  useLayoutEffect(() => {
    if (!(!ref2.current || value3 !== "settings")) {
      ref2.current = false;
      ref.current?.focus("set-music");
    }
  }, [value3]);
  const apply = () => app.pause(false);
  const onPick = value8 => {
    if (value8 === "resume") {
      apply();
    } else {
      if (isPausePage(value8)) {
        setValue2(value8);
        if (value8 === "settings") {
          if (value3 === value8) {
            ref.current?.focus("set-music");
          } else {
            ref2.current = true;
          }
        }
      } else {
        if (value5 !== value8) {
          setValue4(value8);
          setValue2(null);
        } else {
          if (value8 === "restart") {
            app.restart();
          } else {
            if (value8 === "recall") {
              app.net.send({
                t: "toLobby"
              });
              apply();
            } else {
              app.quit();
            }
          }
        }
      }
    }
  };
  const children = value5 ? value5 === "recall" ? "Once more and it never happened." : value ? "Once more and you are gone." : `Once more and ${view.score[0]}–${view.score[1]} never happened.` : at === "restart" ? "Same six, same court." : at === "recall" ? "Everybody. New crews, new rules." : at === "quit" ? value ? value7 >= 0 ? "The CPU takes your spot." : "Back to the menu." : value6 === "circuit" ? "The block stays theirs." : "Back to the menu." : "";
  const apply2 = (x, y, z) => jsx("span", {
    class: "hs-hint",
    children: [jsx("span", {
      dangerouslySetInnerHTML: {
        __html: actionGlyph(app, x) + (z ? actionGlyph(app, z) : "")
      }
    }), y]
  });
  return jsx(OverlayScope, {
    class: `ps${value ? " is-online" : ""}${value3 ? " has-page" : ""}${value4 ? " is-inside" : ""}`,
    initial: "resume",
    handle: current => {
      ref.current = current;
    },
    style: {
      "--edge": `var(--t${value7 >= 0 ? teamOf(value7) : 0})`
    },
    onBack: () => {
      if (value4) {
        ref.current?.focus("settings");
      } else {
        apply();
      }
    },
    onAction: value8 => value8 !== "start" ? false : (apply(), true),
    onFocus: value8 => {
      setValue3(value8.startsWith("set-"));
      if (!value8.startsWith("set-")) {
        setValue(value8);
        setValue4("");
        if (!menuFocus.byPointer) {
          setValue2(isPausePage(value8) ? value8 : null);
        }
      }
    },
    children: [jsx("div", {
      class: "ps-shade",
      onClick: () => {
        if (value2 === pauseBlurReason && !value3) {
          apply();
        }
      }
    }), jsx("div", {
      class: "hs-slab",
      children: jsx("i", {})
    }), jsx("header", {
      class: "ps-head",
      children: [jsx("h2", {
        class: "rl-tag",
        children: value ? "The game goes on" : value2 === pauseBlurReason ? "You looked away. Click the court to play on" : value2
      }), value ? jsx("p", {
        children: value7 >= 0 ? "Stay a little longer and the CPU runs for you." : "You are only watching. Take your time."
      }) : !context.cfg.rules.practice && jsx("p", {
        children: [teamCaption(app, context.cfg, 0), " ", jsx("b", {
          children: view.score[0]
        }), ", ", teamCaption(app, context.cfg, 1), " ", jsx("b", {
          children: view.score[1]
        })]
      })]
    }), jsx(WordMenu, {
      class: "ps-words",
      items,
      at,
      size: value ? 98 : 120,
      onPick
    }), jsx("p", {
      class: `ps-line ${value5 ? "is-sure" : ""}`,
      children
    }), jsx("footer", {
      class: "hs-hints",
      children: value4 ? jsx(Fragment, {
        children: [apply2("left", "Change", "right"), apply2("back", "Done")]
      }) : jsx(Fragment, {
        children: [apply2("confirm", value5 ? "Do it" : "Select"), apply2("back", value ? "Back in" : "Play on")]
      })
    }), value3 && jsx("section", {
      class: `ps-page ps-${value3}`,
      children: value3 === "box" ? jsx(BoxScore, {
        app,
        cfg: context.cfg,
        s: view,
        colors
      }) : value3 === "moves" ? jsx(MoveList, {
        app,
        who: value7 >= 0 ? context.cfg.athletes[value7] : null
      }) : jsx(PauseSettings, {
        app
      })
    }, value3), jsx(NowPlaying, {
      show: "on"
    })]
  });
}
class PauseController {
  constructor(host, env) {
    this.host = host;
    this.env = env;
  }
  props = null;
  age = 0;
  get open() {
    return this.props !== null;
  }
  show(view, colors) {
    const {
      app
    } = this.env;
    this.props = {
      app,
      v: view,
      online: app.match?.mode === "online",
      why: describePause(app),
      colors
    };
    this.draw();
  }
  hide() {
    if (this.props) {
      this.props = null;
      render(null, this.host);
    }
  }
  update(dt) {
    if (!(!this.props?.online || (this.age += dt) < .25)) {
      this.age = 0;
      this.draw();
    }
  }
  draw() {
    if (this.props) {
      render(jsx(MatchOverlayProvider, {
        app: this.env.app,
        children: jsx(PauseMenu, {
          ...this.props
        })
      }), this.host);
    }
  }
}

export { PauseController }
