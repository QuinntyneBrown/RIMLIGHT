// City map, challenge, recruitment and ending. See issues 107, 108.

import { MenuFocusLayer, focusHelper11, useGameApp, useGameUiContext } from '../../ui/navigation/focus.js'
import { availableResidents, recruitAthlete } from './challenge.js'
import { useState } from 'preact/hooks'
import { blockStories } from './stories.js'
import { jsx } from 'preact/jsx-runtime'
import { WordMenu } from '../../ui/shared/words.js'
import { Fragment } from 'preact'
import { MenuSlab } from '../../ui/shared/slab.js'
import { AthleteSheet } from '../../ui/shared/player.js'

function RecruitScreen(props) {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const circuit = app.profile.circuit;
  const items = availableResidents(app, circuit, props.court);
  const [value, onFocus] = useState(items[0] ?? "nobody");
  const focus = items.includes(value) ? app.character(value) : null;
  const value2 = focus ?? app.character(items[0]);
  focusHelper11("select", {
    focus,
    padL: 700,
    padR: 546
  });
  const apply = () => {
    flow.say = blockStories[props.court].bow;
    nav.to("circuit");
  };
  return jsx(MenuFocusLayer, {
    class: "recruit",
    initial: value,
    onFocus,
    onBack: apply,
    acts: [{
      a: "back",
      label: "Nobody",
      run: apply
    }, {
      a: "confirm",
      label: focus ? "Bring them along" : "Walk alone"
    }],
    children: [jsx("div", {
      class: "menu-shade"
    }), jsx("h1", {
      class: "recruit-head",
      children: "That block is lit. One of them would rather win with you than lose to you twice."
    }), jsx(WordMenu, {
      class: "recruit-list",
      look: true,
      size: 128,
      at: value,
      onPick: value3 => {
        if (value3 !== "nobody") {
          app.audio.ui("unlock");
          app.updateProfile({
            circuit: recruitAthlete(circuit, value3)
          });
        }
        apply();
      },
      items: [...items.map(id => ({
        id,
        word: app.character(id).nick
      })), {
        id: "nobody",
        word: "Nobody"
      }]
    }), focus && jsx(Fragment, {
      children: [jsx(MenuSlab, {
        side: "r",
        w: 470
      }), jsx(AthleteSheet, {
        c: value2,
        class: "side-sheet hot"
      })]
    }), focus && jsx("q", {
      class: "recruit-say",
      children: value2.quote
    }, value)]
  });
}

export { RecruitScreen }
