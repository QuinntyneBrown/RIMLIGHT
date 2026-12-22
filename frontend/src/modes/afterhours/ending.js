// City map, challenge, recruitment and ending. See issues 107, 108.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../ui/navigation/focus.js'
import { useState } from 'preact/hooks'
import { jsx } from 'preact/jsx-runtime'
import { CityCanvas } from './map/canvas.js'
import { blockStories } from './stories.js'

// Pair the key handoff and the night the lights stay on with the first two scenes of the Crown ending.
const endingCaptions = ["He takes the chain off over his head. It's a small key for such a big switch.", "At ten o'clock that night nothing happened. People came out to look at it."];
// Show nine lights before switching on The Crown, then display the active trio and career totals before returning to the saved city.
function CityEnding() {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const circuit = app.profile.circuit;
  const [step, setStep] = useState(0);
  useMenuStage("none");
  const activeNicknames = circuit.active.map(item => app.character(item).nick);
  const advanceEnding = () => {
    if (step < 2) {
      app.audio.ui(step === 0 ? "breaker" : "confirm");
      setStep(step + 1);
    } else {
      nav.to("circuit");
    }
  };
  return jsx(MenuFocusLayer, {
    class: `ending e${step}`,
    onBack: advanceEnding,
    acts: [{
      a: "confirm",
      label: step < 2 ? "Go on" : "Back to the city",
      run: advanceEnding
    }],
    children: [jsx(CityCanvas, {
      wide: true,
      lit: step > 0 ? app.courts.map(record => record.id) : app.courts.map(record => record.id).filter(item => item !== "crown"),
      fresh: null
    }, step > 0 ? "on" : "off"), jsx("div", {
      class: "ending-shade"
    }), step === 0 && jsx("figure", {
      class: "ending-say",
      children: [jsx("q", {
        children: blockStories.crown.bow
      }), jsx("p", {
        children: endingCaptions[0]
      })]
    }, "a"), step === 1 && jsx("p", {
      class: "ending-text",
      children: endingCaptions[1]
    }, "b"), step === 2 && jsx("div", {
      class: "ending-card",
      children: [jsx("h1", {
        children: ["The lights", jsx("br", {}), "stay on"]
      }), jsx("p", {
        children: [activeNicknames.slice(0, 2).join(", "), " and ", activeNicknames[2], ". ", circuit.squad.length, " in the crew, ", app.profile.records.points, " points, ", app.profile.records.dunks, " dunks, one electricity bill."]
      })]
    }, "c"), jsx("button", {
      type: "button",
      tabIndex: -1,
      class: "ending-next",
      "aria-label": "Go on",
      onClick: advanceEnding
    })]
  });
}

export { CityEnding }
