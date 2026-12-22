// Moves guide and gym selectors. See issues 105.

import { deviceInstruction, directionDescriptions, guideMoveName, guidePages, triggerDescriptions } from './moves.js'
import { MenuFocusLayer, useGameApp, useInputChanges, useMenuViewport } from '../../ui/navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'
import { moveGlyph } from '../../ui/hud/glyphs.js'
import { InputGlyph, MenuButton } from '../../ui/shared/controls.js'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { cycleSelection } from '../../ui/shared/tabs.js'
import { MenuSlab } from '../../ui/shared/slab.js'
import { classNames } from '../../ui/shared/styles.js'
import { FittedMenuText } from '../../ui/shared/fitted.js'
import { Fragment } from 'preact'

let lastGuidePage = guidePages[0].id;
const repeatedInputLabel = inputs => inputs.length < 2 ? "" : inputs.every(item => String(item) === String(inputs[0])) ? `x${inputs.length}` : "last";
function MoveCommand(props) {
  const value = useGameApp();
  const apply = value2 => value2 === "move" ? jsx("span", {
    class: "m-glyph",
    dangerouslySetInnerHTML: {
      __html: moveGlyph(value)
    }
  }, value2) : jsx(InputGlyph, {
    a: value2
  }, value2);
  return jsx("span", {
    class: "moves-press",
    children: props.press.map((item, index) => jsx("span", {
      children: (typeof item == "string" ? [item] : [...item]).map((item2, index2) => [index2 > 0 && jsx("i", {
        children: "+"
      }, `p${index2}`), apply(item2)])
    }, index))
  });
}
function MoveGuide(props) {
  const value = useGameApp();
  const {
    compact
  } = useMenuViewport();
  useInputChanges();
  const [value2, setValue] = useState(lastGuidePage);
  const value3 = guidePages.find(record => record.id === value2);
  const [value4, onFocus] = useState(value3.moves[0].id);
  const entry = value3.moves.find(record => record.id === value4) ?? value3.moves[0];
  const ref = useRef(null);
  const {
    kind
  } = value.input.active;
  const bindings = value.input.getBindings();
  const apply = value6 => {
    if (value6 !== value2) {
      value.audio.ui("toggle");
      lastGuidePage = value6;
      setValue(value6);
    }
  };
  const apply2 = value6 => apply(cycleSelection(guidePages.map(record => record.id), value2, value6));
  useLayoutEffect(() => {
    ref.current?.focus(value3.moves[0].id);
  }, [value2]);
  const values = [...new Set((entry.makes ?? []).map(guideMoveName).filter(item => item && item !== entry.name))];
  const value5 = deviceInstruction(entry, kind, bindings);
  const items = [deviceInstruction(value3, kind, bindings), ...value3.notes].filter(item => !!item);
  return jsx(MenuFocusLayer, {
    class: "moves over",
    initial: value3.moves[0].id,
    onBack: props.onBack,
    onFocus,
    handle: current => {
      ref.current = current;
    },
    acts: [{
      a: "back",
      label: "Back",
      run: props.onBack
    }, {
      a: "tabL",
      b: "tabR",
      label: "Next page",
      run: () => apply2(-1)
    }, {
      a: "tabR",
      label: "",
      quiet: true,
      run: () => apply2(1)
    }],
    children: [jsx("div", {
      class: "moves-shade"
    }), jsx(MenuSlab, {
      side: "l",
      w: compact ? 1060 : 1100
    }), jsx("h1", {
      class: "m-title moves-title",
      children: "The moves"
    }), jsx("nav", {
      class: "moves-rail",
      children: guidePages.map(record => jsx("button", {
        type: "button",
        tabIndex: -1,
        class: classNames(record.id === value2 && "on"),
        onClick: () => apply(record.id),
        children: record.title
      }, record.id))
    }), jsx("div", {
      class: "m-rows moves-rows",
      "data-wrap": "y",
      "data-scroll": true,
      children: [jsx("p", {
        children: value3.when
      }), value3.moves.map(record => jsx(MenuButton, {
        id: record.id,
        class: "m-row",
        snd: "none",
        onClick: () => {},
        children: [jsx("span", {
          class: "m-opt-k",
          children: record.name
        }), repeatedInputLabel(record.actions) && jsx("em", {
          children: repeatedInputLabel(record.actions)
        }), jsx(MoveCommand, {
          press: record.actions.slice(-1)
        })]
      }, record.id))]
    }, value2), jsx("div", {
      class: "moves-about",
      children: items.map(children => jsx("p", {
        children
      }, children))
    }), jsx("article", {
      class: "moves-one",
      children: [jsx("div", {
        class: "moves-name",
        children: jsx(FittedMenuText, {
          text: entry.name,
          max: 150,
          class: "nick-word"
        })
      }), jsx("p", {
        class: "moves-how",
        children: [jsx("b", {
          children: triggerDescriptions[entry.touch]
        }), entry.way && jsx("span", {
          children: directionDescriptions[entry.way]
        }), entry.or && jsx("span", {
          class: "moves-or",
          children: ["or ", jsx(MoveCommand, {
            press: entry.or
          })]
        })]
      }), entry.actions.length > 1 && jsx(MoveCommand, {
        press: entry.actions
      }), jsx("p", {
        class: "moves-tip",
        children: [entry.tip, value5 && jsx(Fragment, {
          children: [" ", value5]
        })]
      }), values.length > 0 && jsx("p", {
        class: "moves-makes",
        children: values.length > 6 ? `${values.slice(0, 6).join(", ")} and ${values.length - 6} more` : values.join(", ")
      })]
    }, value4)]
  });
}

export { MoveGuide }
