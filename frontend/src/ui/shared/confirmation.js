// Pause menu, settings and subpages. See issues 095, 019.

import { jsx } from 'preact/jsx-runtime'
import { MenuFocusLayer } from '../navigation/focus.js'
import { MenuButton } from './controls.js'

function ConfirmDialog(props) {
  return jsx(MenuFocusLayer, {
    class: "ask",
    initial: "no",
    onBack: props.onNo,
    acts: [{
      a: "back",
      label: props.no,
      run: props.onNo
    }, {
      a: "confirm",
      label: "Select"
    }],
    children: jsx("div", {
      class: "ask-box",
      children: [jsx("h2", {
        class: "m-title",
        children: props.title
      }), jsx("p", {
        class: "m-copy",
        children: props.text
      }), jsx("div", {
        class: "ask-go",
        children: [jsx(MenuButton, {
          id: "no",
          snd: "back",
          onClick: props.onNo,
          children: props.no
        }), jsx(MenuButton, {
          id: "yes",
          class: "m-btn bad",
          onClick: props.onYes,
          children: props.yes
        })]
      })]
    })
  });
}

export { ConfirmDialog }
