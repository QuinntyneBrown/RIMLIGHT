// Shared layout and player components. See issues 017, 102.

import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from './styles.js'

// Render the side-specific panel with its width scaled by the CSS menu unit and place the spotlight background before its children.
const MenuSlab = props => jsx("div", {
  class: classNames("m-slab", `m-slab-${props.side}`, props.class),
  style: cssVariables({
    "--w": `calc(${props.w} * var(--u))`
  }),
  children: [jsx("div", {
    class: "m-slab-bg",
    children: jsx("i", {
      class: "m-slab-spot"
    })
  }), props.children]
});

export { MenuSlab }
