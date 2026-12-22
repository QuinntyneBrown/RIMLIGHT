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

// Start on the first page and remember the last selected page across guide openings for the lifetime of the module.
let lastGuidePage = guidePages[0].id;
// Leave a single press unmarked, count repeated combinations and label mixed sequences “last” because each row shows only the final press.
const repeatedInputLabel = inputs => inputs.length < 2 ? "" : inputs.every(item => String(item) === String(inputs[0])) ? `x${inputs.length}` : "last";
// Render presses in order, joining simultaneous inputs with plus signs and using the movement cluster or left stick for the move action.
function MoveCommand(props) {
  const app = useGameApp();
  const renderActionGlyph = value => value === "move" ? jsx("span", {
    class: "m-glyph",
    dangerouslySetInnerHTML: {
      __html: moveGlyph(app)
    }
  }, value) : jsx(InputGlyph, {
    a: value
  }, value);
  return jsx("span", {
    class: "moves-press",
    children: props.press.map((item, index) => jsx("span", {
      children: (typeof item == "string" ? [item] : [...item]).map((item2, index2) => [index2 > 0 && jsx("i", {
        children: "+"
      }, `p${index2}`), renderActionGlyph(item2)])
    }, index))
  });
}
// Wrap between pages, focus the first move after a page change, show the selected move’s full sequence and current device tips, and pass Back to the caller.
function MoveGuide(props) {
  const app = useGameApp();
  const {
    compact
  } = useMenuViewport();
  useInputChanges();
  const [pageId, setPageId] = useState(lastGuidePage);
  const page = guidePages.find(record => record.id === pageId);
  const [focusedMoveId, setFocusedMoveId] = useState(page.moves[0].id);
  const focusedMove = page.moves.find(record => record.id === focusedMoveId) ?? page.moves[0];
  const navigationRef = useRef(null);
  const {
    kind: deviceKind
  } = app.input.active;
  const bindings = app.input.getBindings();
  const selectPage = value => {
    if (value !== pageId) {
      app.audio.ui("toggle");
      lastGuidePage = value;
      setPageId(value);
    }
  };
  const cyclePage = value => selectPage(cycleSelection(guidePages.map(record => record.id), pageId, value));
  useLayoutEffect(() => {
    navigationRef.current?.focus(page.moves[0].id);
  }, [pageId]);
  const relatedMoveNames = [...new Set((focusedMove.makes ?? []).map(guideMoveName).filter(item => item && item !== focusedMove.name))];
  const moveDeviceTip = deviceInstruction(focusedMove, deviceKind, bindings);
  const pageNotes = [deviceInstruction(page, deviceKind, bindings), ...page.notes].filter(item => !!item);
  return jsx(MenuFocusLayer, {
    class: "moves over",
    initial: page.moves[0].id,
    onBack: props.onBack,
    onFocus: setFocusedMoveId,
    handle: current => {
      navigationRef.current = current;
    },
    acts: [{
      a: "back",
      label: "Back",
      run: props.onBack
    }, {
      a: "tabL",
      b: "tabR",
      label: "Next page",
      run: () => cyclePage(-1)
    }, {
      a: "tabR",
      label: "",
      quiet: true,
      run: () => cyclePage(1)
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
        class: classNames(record.id === pageId && "on"),
        onClick: () => selectPage(record.id),
        children: record.title
      }, record.id))
    }), jsx("div", {
      class: "m-rows moves-rows",
      "data-wrap": "y",
      "data-scroll": true,
      children: [jsx("p", {
        children: page.when
      }), page.moves.map(record => jsx(MenuButton, {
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
    }, pageId), jsx("div", {
      class: "moves-about",
      children: pageNotes.map(children => jsx("p", {
        children
      }, children))
    }), jsx("article", {
      class: "moves-one",
      children: [jsx("div", {
        class: "moves-name",
        children: jsx(FittedMenuText, {
          text: focusedMove.name,
          max: 150,
          class: "nick-word"
        })
      }), jsx("p", {
        class: "moves-how",
        children: [jsx("b", {
          children: triggerDescriptions[focusedMove.touch]
        }), focusedMove.way && jsx("span", {
          children: directionDescriptions[focusedMove.way]
        }), focusedMove.or && jsx("span", {
          class: "moves-or",
          children: ["or ", jsx(MoveCommand, {
            press: focusedMove.or
          })]
        })]
      }), focusedMove.actions.length > 1 && jsx(MoveCommand, {
        press: focusedMove.actions
      }), jsx("p", {
        class: "moves-tip",
        children: [focusedMove.tip, moveDeviceTip && jsx(Fragment, {
          children: [" ", moveDeviceTip]
        })]
      }), relatedMoveNames.length > 0 && jsx("p", {
        class: "moves-makes",
        children: relatedMoveNames.length > 6 ? `${relatedMoveNames.slice(0, 6).join(", ")} and ${relatedMoveNames.length - 6} more` : relatedMoveNames.join(", ")
      })]
    }, focusedMoveId)]
  });
}

export { MoveGuide }
