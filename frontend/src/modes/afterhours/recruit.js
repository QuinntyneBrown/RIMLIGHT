// City map, challenge, recruitment and ending. See issues 107, 108.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../ui/navigation/focus.js'
import { availableResidents, recruitAthlete } from './challenge.js'
import { useState } from 'preact/hooks'
import { blockStories } from './stories.js'
import { jsx } from 'preact/jsx-runtime'
import { WordMenu } from '../../ui/shared/words.js'
import { Fragment } from 'preact'
import { MenuSlab } from '../../ui/shared/slab.js'
import { AthleteSheet } from '../../ui/shared/player.js'

// Return to the map with the crew's concession after any choice, saving only a selected athlete so Back or Nobody leaves the offer open.
function RecruitScreen(props) {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const circuit = app.profile.circuit;
  const recruitIds = availableResidents(app, circuit, props.court);
  const [focusedId, setFocusedId] = useState(recruitIds[0] ?? "nobody");
  const focusedRecruit = recruitIds.includes(focusedId) ? app.character(focusedId) : null;
  const previewAthlete = focusedRecruit ?? app.character(recruitIds[0]);
  useMenuStage("select", {
    focus: focusedRecruit,
    padL: 700,
    padR: 546
  });
  const returnToMap = () => {
    flow.say = blockStories[props.court].bow;
    nav.to("circuit");
  };
  return jsx(MenuFocusLayer, {
    class: "recruit",
    initial: focusedId,
    onFocus: setFocusedId,
    onBack: returnToMap,
    acts: [{
      a: "back",
      label: "Nobody",
      run: returnToMap
    }, {
      a: "confirm",
      label: focusedRecruit ? "Bring them along" : "Walk alone"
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
      at: focusedId,
      onPick: value => {
        if (value !== "nobody") {
          app.audio.ui("unlock");
          app.updateProfile({
            circuit: recruitAthlete(circuit, value)
          });
        }
        returnToMap();
      },
      items: [...recruitIds.map(id => ({
        id,
        word: app.character(id).nick
      })), {
        id: "nobody",
        word: "Nobody"
      }]
    }), focusedRecruit && jsx(Fragment, {
      children: [jsx(MenuSlab, {
        side: "r",
        w: 470
      }), jsx(AthleteSheet, {
        c: previewAthlete,
        class: "side-sheet hot"
      })]
    }), focusedRecruit && jsx("q", {
      class: "recruit-say",
      children: previewAthlete.quote
    }, focusedId)]
  });
}

export { RecruitScreen }
