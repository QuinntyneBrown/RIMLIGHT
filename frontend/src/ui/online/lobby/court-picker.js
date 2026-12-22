// Online entry, lobby and spectator controls. See issues 112, 115.

import { useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { MenuFocusLayer } from '../../navigation/focus.js'
import { CourtStrip } from '../../../modes/pickup/courts.js'

// Strip the focus prefix to preview a court locally and forward the chosen court ID only when the host confirms a selection.
function LobbyCourtPicker(props) {
  const [focusedCourtId, setFocusedCourtId] = useState(props.at);
  return jsx(MenuFocusLayer, {
    class: "courts over",
    initial: `c:${props.at}`,
    onBack: props.onBack,
    acts: [{
      a: "back",
      label: "Back",
      run: props.onBack
    }, {
      a: "confirm",
      label: "Play here"
    }],
    onFocus: values => setFocusedCourtId(values.slice(2)),
    children: [jsx(CourtStrip, {
      at: focusedCourtId,
      onPick: props.onPick
    }), jsx("p", {
      class: "lobby-hostnote",
      children: "Everybody in the room comes along."
    })]
  });
}

export { LobbyCourtPicker }
