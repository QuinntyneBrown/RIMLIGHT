// Pause menu, settings and subpages. See issues 095, 019.

import { jsx } from 'preact/jsx-runtime'
import { classNames } from './styles.js'
import { InputGlyph } from './controls.js'

function TabStrip(props) {
  return jsx("div", {
    class: classNames("m-tabs", props.class),
    role: "tablist",
    children: [jsx(InputGlyph, {
      a: "tabL"
    }), props.items.map(item => jsx("button", {
      type: "button",
      tabIndex: -1,
      role: "tab",
      "aria-selected": item.v === props.value,
      class: classNames("m-tab", item.v === props.value && "on"),
      onClick: () => props.onChange(item.v),
      children: item.label
    }, item.v)), jsx(InputGlyph, {
      a: "tabR"
    })]
  });
}
const cycleSelection = (options2, current, direction) => options2[(Math.max(0, options2.indexOf(current)) + direction + options2.length) % options2.length];

export { TabStrip, cycleSelection }
