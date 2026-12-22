// City map, challenge, recruitment and ending. See issues 107, 108.

import { MenuFocusLayer, focusHelper11, useGameApp, useGameUiContext } from '../../ui/navigation/focus.js'
import { useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { CityCanvas } from './map/canvas.js'
import { blockStories } from './stories.js'

const endingCaptions = ["He takes the chain off over his head. It's a small key for such a big switch.", "At ten o'clock that night nothing happened. People came out to look at it."];
function CityEnding() {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const circuit = app.profile.circuit;
  const [value, setValue] = useState(0);
  focusHelper11("none");
  const values = circuit.active.map(item => app.character(item).nick);
  const apply = () => {
    if (value < 2) {
      app.audio.ui(value === 0 ? "breaker" : "confirm");
      setValue(value + 1);
    } else {
      nav.to("circuit");
    }
  };
  return jsx(MenuFocusLayer, {
    class: `ending e${value}`,
    onBack: apply,
    acts: [{
      a: "confirm",
      label: value < 2 ? "Go on" : "Back to the city",
      run: apply
    }],
    children: [jsx(CityCanvas, {
      wide: true,
      lit: value > 0 ? app.courts.map(record => record.id) : app.courts.map(record => record.id).filter(item => item !== "crown"),
      fresh: null
    }, value > 0 ? "on" : "off"), jsx("div", {
      class: "ending-shade"
    }), value === 0 && jsx("figure", {
      class: "ending-say",
      children: [jsx("q", {
        children: blockStories.crown.bow
      }), jsx("p", {
        children: endingCaptions[0]
      })]
    }, "a"), value === 1 && jsx("p", {
      class: "ending-text",
      children: endingCaptions[1]
    }, "b"), value === 2 && jsx("div", {
      class: "ending-card",
      children: [jsx("h1", {
        children: ["The lights", jsx("br", {}), "stay on"]
      }), jsx("p", {
        children: [values.slice(0, 2).join(", "), " and ", values[2], ". ", circuit.squad.length, " in the crew, ", app.profile.records.points, " points, ", app.profile.records.dunks, " dunks, one electricity bill."]
      })]
    }, "c"), jsx("button", {
      type: "button",
      tabIndex: -1,
      class: "ending-next",
      "aria-label": "Go on",
      onClick: apply
    })]
  });
}

export { CityEnding }
