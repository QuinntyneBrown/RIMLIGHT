// Editor history, validation and save controls. See issues 103, 104.

import { useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { MenuFocusLayer } from '../../ui/navigation/focus.js'
import { perkIds, perks } from '../../catalog/roster.js'
import { OptionGrid } from './controls.js'

// Show the focused perk’s name and description while the grid keeps the draft’s perk selected until the player confirms a choice.
function PerkPicker(props) {
  const [focusedPerkId, setFocusedPerkId] = useState(props.value);
  return jsx(MenuFocusLayer, {
    class: "creator-sub",
    initial: `perk:${props.value}`,
    onBack: props.onClose,
    onFocus: values => setFocusedPerkId(values.slice(5)),
    acts: [{
      a: "back",
      label: "Never mind",
      run: props.onClose
    }, {
      a: "confirm",
      label: "Take it"
    }],
    children: jsx("div", {
      class: "m-rows creator-rows",
      "data-scroll": true,
      "data-look": true,
      children: [jsx("h2", {
        children: perks[focusedPerkId].name
      }), jsx("p", {
        class: "perk-text",
        children: perks[focusedPerkId].text
      }), jsx(OptionGrid, {
        id: "perk",
        cols: 2,
        items: perkIds.map(item => ({
          v: item,
          label: perks[item].name
        })),
        value: props.value,
        onPick: props.onPick
      })]
    })
  });
}

export { PerkPicker }
