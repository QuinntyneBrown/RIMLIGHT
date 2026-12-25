// Pause menu, settings and subpages. See issues 095, 019.

import { menuActions, menuFocus, setFocusHandler, useChangeSubscription, useGameUiContext, useInputChanges } from '../navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'
import { actionGlyph } from '../hud/glyphs.js'
import { classNames } from './styles.js'

// Subscribe to input changes and render the action using the specified device or the active one so guide buttons follow remaps.
function InputGlyph(props) {
  const {
    app
  } = useGameUiContext();
  useInputChanges();
  return jsx("span", {
    class: "m-glyph",
    dangerouslySetInnerHTML: {
      __html: actionGlyph(app, props.a, props.dev ?? app.input.active)
    }
  });
}
function ActionHints() {
  useInputChanges();
  useChangeSubscription(menuActions.on);
  const items = menuActions.top().filter(item => !item.quiet);
  const apply = value => jsx("button", {
    class: classNames("m-hint", !value.run && "is-label"),
    tabIndex: -1,
    onClick: () => {
      if (value.run) {
        menuFocus.source = "kbm";
        value.run();
      }
    },
    children: [jsx(InputGlyph, {
      a: value.a,
      dev: value.dev
    }), value.b && jsx(InputGlyph, {
      a: value.b,
      dev: value.dev
    }), jsx("span", {
      children: value.label
    })]
  }, value.a);
  return jsx("div", {
    class: "m-hints",
    children: [jsx("div", {
      children: items.filter(item => item.a === "back").map(apply)
    }), jsx("div", {
      children: items.filter(item => item.a !== "back").map(apply)
    })]
  });
}
function MenuButton(props) {
  return jsx("button", {
    ref: value => setFocusHandler(value, props.onNav ?? null),
    type: "button",
    tabIndex: -1,
    "data-f": props.id,
    "data-snd": props.snd,
    "data-up": props.up,
    "data-down": props.down,
    "data-left": props.left,
    "aria-disabled": props.off ? "true" : undefined,
    "aria-label": props.label,
    class: props.class ?? "m-btn",
    style: props.style,
    onClick: () => {
      if (!props.off) {
        props.onClick();
      }
    },
    children: props.children
  });
}

export { ActionHints, InputGlyph, MenuButton }
