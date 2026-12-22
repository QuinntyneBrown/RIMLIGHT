// Shared layout and player components. See issues 017, 102.

import { dunks, tricks } from '../../catalog/moves.js'
import { useGameApp } from '../navigation/focus.js'
import { athleteAccent, crewForAthlete, formatHeight } from './ratings.js'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from './styles.js'
import { RatingBars } from './athletes.js'
import { perks } from '../../catalog/roster.js'
import { FittedMenuText } from './fitted.js'

const trickName = id => tricks.find(record => record.id === id)?.name ?? "";
const dunkName = id => dunks.find(record => record.id === id)?.name ?? "";
const positionNames = {
  GUARD: "Guard",
  WING: "Wing",
  BIG: "Big"
};
// Show position, height in metres to two decimals, handedness and identity alongside comparable ratings, perk details and both signature moves.
function AthleteSheet(props) {
  const {
    crews: crews2
  } = useGameApp();
  const {
    c: athlete
  } = props;
  const crew = crewForAthlete(crews2, athlete);
  return jsx("div", {
    class: classNames("sheet", props.class),
    style: cssVariables({
      "--c": athleteAccent(crews2, athlete)
    }),
    children: [jsx("div", {
      class: "sheet-head",
      children: [jsx("b", {
        children: positionNames[athlete.pos]
      }), jsx("b", {
        class: "unit",
        children: formatHeight(athlete.body.height)
      }), jsx("b", {
        children: athlete.hand === "L" ? "Lefty" : "Righty"
      })]
    }), jsx("p", {
      class: "sheet-who",
      children: [athlete.name, jsx("br", {}), jsx("span", {
        children: [athlete.id.startsWith("custom-") && "Runs with ", crew ? crew.name : "No crew", athlete.from && jsx("i", {
          children: [", ", athlete.from]
        })]
      })]
    }), jsx("h3", {
      class: "sheet-stats",
      children: "Stats"
    }), jsx(RatingBars, {
      c: athlete,
      than: props.than
    }), jsx("div", {
      class: "sheet-perk",
      children: [jsx("b", {
        children: perks[athlete.perk].name
      }), jsx("p", {
        children: perks[athlete.perk].text
      })]
    }), jsx("dl", {
      class: "sheet-sig",
      children: [jsx("dt", {
        children: "Trick"
      }), jsx("dd", {
        children: trickName(athlete.sigTrick)
      }), jsx("dt", {
        children: "Dunk"
      }), jsx("dd", {
        children: dunkName(athlete.sigDunk)
      })]
    }), props.children]
  });
}
// Key the fitted nickname by athlete ID so it resizes when the selection changes, then display the biography below it.
function NicknameCard(props) {
  return jsx("div", {
    class: classNames("nick", props.class),
    children: [jsx("div", {
      class: "nick-box",
      children: jsx(FittedMenuText, {
        class: "nick-word",
        text: props.c.nick,
        max: props.max ?? 214
      }, props.c.id)
    }), jsx("p", {
      class: "nick-bio",
      children: props.c.bio
    })]
  });
}

export { AthleteSheet, NicknameCard }
