// Pause menu, settings and subpages. See issues 095, 019.

import { dunks, tricks } from '../../../catalog/moves.js'
import { jsx } from 'preact/jsx-runtime'
import { actionGlyph, moveGlyph } from '../../hud/glyphs.js'

const matchingTrickNames = (direction, turbo) => tricks.filter(athlete => athlete.dir === direction && athlete.turbo === turbo).map(entry => entry.name);
const MoveKeys = props => jsx("span", {
  class: "mv-keys",
  dangerouslySetInnerHTML: {
    __html: props.k.map(item => actionGlyph(props.app, item)).join("<i>+</i>")
  }
});
const TrickDirection = props => jsx("div", {
  class: `mv-way mv-${props.at}`,
  children: [jsx("small", {
    children: props.to
  }), matchingTrickNames(props.dir, false).map(children => jsx("b", {
    children
  }, children)), matchingTrickNames(props.dir, true).map(children => jsx("b", {
    class: "is-big",
    children
  }, children))]
});
const attackControls = [[["shoot"], "Shoot", "Hold. Let go at the top."], [["shoot"], "Pump fake", "Just a tap. They jump, you stay."], [["turbo", "shoot"], "Dunk", "Running at the rim. Hold it to show off."], [["pass"], "Pass", "Goes where you point."], [["lob"], "Lob", "For whoever is up at the rim."], [["stance"], "Shield", "Your back between them and the ball."], [["lights"], "Special", "With a full tube."], [["next"], "Next special", "Five to pick from. The sign shows yours."]];
const defenseControls = [[["shoot"], "Block, rebound", "Go up with the ball, not after it."], [["trick"], "Steal", "Not into a trick. You will fall over."], [["stance"], "Stance", "Stay in front. Harder to shake."], [["lob"], "Shove", "Legal. Miss and you stumble."], [["pass"], "Switch", "To whoever is nearest the ball."], [["pass"], "Call for it", "When a teammate has it."], [["lob"], "Cut", "Go to the rim, ask for the lob."]];
// Show directional tricks and controls with and without the ball, adding signature moves when the local athlete has a matching trick.
function MoveList(props) {
  const signatureTrick = tricks.find(record => record.id === props.who?.sigTrick);
  const signatureDunk = dunks.find(record => record.id === props.who?.sigDunk);
  const renderMoveList = (children, items) => jsx("div", {
    class: "mv-list",
    children: [jsx("h3", {
      children
    }), items.map(([item, children2, children3]) => jsx("div", {
      class: "mv-row",
      children: [jsx(MoveKeys, {
        app: props.app,
        k: item
      }), jsx("b", {
        children: children2
      }), jsx("span", {
        children: children3
      })]
    }, children2))]
  });
  return jsx("div", {
    class: "mv",
    children: [jsx("div", {
      class: "mv-tricks",
      children: [jsx("div", {
        class: "mv-hub",
        children: [jsx(MoveKeys, {
          app: props.app,
          k: ["trick"]
        }), jsx("span", {
          class: "mv-plus",
          dangerouslySetInnerHTML: {
            __html: `<i>+</i>${moveGlyph(props.app)}`
          }
        })]
      }), jsx(TrickDirection, {
        at: "up",
        to: "At the rim",
        dir: "forward"
      }), jsx(TrickDirection, {
        at: "left",
        to: "To the side",
        dir: "side"
      }), jsx(TrickDirection, {
        at: "down",
        to: "Away",
        dir: "back"
      }), jsx(TrickDirection, {
        at: "right",
        to: "Nothing held",
        dir: "neutral"
      }), jsx("p", {
        class: "mv-note",
        children: [jsx(MoveKeys, {
          app: props.app,
          k: ["turbo"]
        }), " for the ones in color. Never the same one twice in a row."]
      }), signatureTrick && jsx("p", {
        class: "mv-sig",
        children: [jsx("em", {
          class: "rl-tag",
          children: props.who.nick
        }), jsx("span", {
          children: ["Two tricks, then turbo and nothing held", jsx("b", {
            children: signatureTrick.name
          })]
        }), signatureDunk && jsx("span", {
          children: ["Hold the dunk all the way", jsx("b", {
            children: signatureDunk.name
          })]
        })]
      })]
    }), renderMoveList("With the ball", attackControls), renderMoveList("Without it", defenseControls)]
  });
}

export { MoveList }
