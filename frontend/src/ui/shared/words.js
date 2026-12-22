// Pause menu, settings and subpages. See issues 095, 019.

import { useRef } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from './styles.js'

const menuWordScale = (offset, minimum) => Math.max(minimum, .95 / Math.abs(offset) ** .9);
// Render each choice as a button keyed by its focus ID and retain the last selected position for the lamp when no item matches.
function WordMenu(props) {
  const minEdgeOpacity = props.floor ?? .16;
  const lastIndexRef = useRef(0);
  const selectedIndex = props.items.findIndex(record => record.id === props.at);
  if (selectedIndex >= 0) {
    lastIndexRef.current = selectedIndex;
  }
  const lampIndex = Math.min(lastIndexRef.current, props.items.length - 1);
  return jsx("nav", {
    class: classNames("words", selectedIndex < 0 && "idle", props.below && "below", props.class),
    "data-wrap": "y",
    "data-look": props.look ? "" : undefined,
    style: cssVariables({
      "--at": lampIndex,
      "--of": props.items.length,
      "--size": props.size ?? 146
    }),
    children: [jsx("span", {
      class: "words-lamp",
      "aria-hidden": "true"
    }), props.items.map((record, index) => {
      const value = index - lampIndex;
      const value2 = value === 0 && selectedIndex >= 0 && !!(record.line || record.note);
      return jsx("button", {
        type: "button",
        tabIndex: -1,
        "data-f": record.id,
        class: classNames("word", record.off && "off", value2 && "told"),
        "aria-disabled": record.off ? "true" : undefined,
        style: cssVariables({
          "--over": value > 0 ? menuWordScale(value, minEdgeOpacity) : .1,
          "--under": value < 0 ? menuWordScale(value, minEdgeOpacity) : 0
        }),
        onClick: () => {
          if (!record.off) {
            props.onPick(record.id);
          }
        },
        children: [jsx("span", {
          "data-t": record.word,
          children: record.word
        }), jsx("b", {
          "aria-hidden": "true",
          children: record.word
        }), value2 ? jsx("em", {
          children: [record.line, record.note && jsx("small", {
            children: record.note
          })]
        }) : record.pin && record.note && jsx("em", {
          class: "word-pin",
          children: jsx("small", {
            children: record.note
          })
        })]
      }, record.id);
    })]
  });
}

export { WordMenu }
