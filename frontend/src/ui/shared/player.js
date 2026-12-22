// Shared layout and player components. See issues 017, 102.

import { dunks, tricks } from '../../catalog/moves.js'
import { useGameApp } from '../navigation/focus.js'
import { athleteAccent, crewForAthlete, formatHeight } from './ratings.js'
import { jsx } from 'preact/jsx-runtime'
import { classNames, cssVariables } from './styles.js'
import { RatingBars } from './athletes.js'
import { perks } from '../../catalog/roster.js'
import { FittedMenuText } from '../loading.js'

const trickName = id => tricks.find(record => record.id === id)?.name ?? "";
const dunkName = id => dunks.find(record => record.id === id)?.name ?? "";
const positionNames = {
  GUARD: "Guard",
  WING: "Wing",
  BIG: "Big"
};
function AthleteSheet(props) {
  const {
    crews: crews2
  } = useGameApp();
  const {
    c: entry
  } = props;
  const entry2 = crewForAthlete(crews2, entry);
  return jsx("div", {
    class: classNames("sheet", props.class),
    style: cssVariables({
      "--c": athleteAccent(crews2, entry)
    }),
    children: [jsx("div", {
      class: "sheet-head",
      children: [jsx("b", {
        children: positionNames[entry.pos]
      }), jsx("b", {
        class: "unit",
        children: formatHeight(entry.body.height)
      }), jsx("b", {
        children: entry.hand === "L" ? "Lefty" : "Righty"
      })]
    }), jsx("p", {
      class: "sheet-who",
      children: [entry.name, jsx("br", {}), jsx("span", {
        children: [entry.id.startsWith("custom-") && "Runs with ", entry2 ? entry2.name : "No crew", entry.from && jsx("i", {
          children: [", ", entry.from]
        })]
      })]
    }), jsx("h3", {
      class: "sheet-stats",
      children: "Stats"
    }), jsx(RatingBars, {
      c: entry,
      than: props.than
    }), jsx("div", {
      class: "sheet-perk",
      children: [jsx("b", {
        children: perks[entry.perk].name
      }), jsx("p", {
        children: perks[entry.perk].text
      })]
    }), jsx("dl", {
      class: "sheet-sig",
      children: [jsx("dt", {
        children: "Trick"
      }), jsx("dd", {
        children: trickName(entry.sigTrick)
      }), jsx("dt", {
        children: "Dunk"
      }), jsx("dd", {
        children: dunkName(entry.sigDunk)
      })]
    }), props.children]
  });
}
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
