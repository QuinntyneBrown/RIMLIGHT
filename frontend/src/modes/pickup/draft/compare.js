// Draft order, duplicate guards, auto-fill and team comparison. See issues 099.

import { MenuFocusLayer, useGameApp } from '../../../ui/navigation/focus.js'
import { teamLabels } from '../../../presentation/teams.js'
import { crewForAthlete } from '../../../ui/shared/ratings.js'
import { jsx } from 'preact/jsx-runtime'
import { CompareRatings } from '../../../ui/shared/compare.js'
import { PregameRivalries } from './rivalry.js'
import { MenuButton } from '../../../ui/shared/controls.js'

// Name a team after its crew only when all three athletes are built-ins from that crew, show both trios with ten rounded team averages and offer undo, Pick again or Pick a court.
function TeamComparison(props) {
  const {
    crews: crews2,
    profile
  } = useGameApp();
  const teamLabels2 = teamLabels(profile.settings.colorblind);
  const renderTeamNames = (items, second) => {
    const value = items.every(record => record.crew === items[0].crew && !record.id.startsWith("custom-")) ? crewForAthlete(crews2, items[0])?.name : undefined;
    return jsx("div", {
      class: `set-names ${second}`,
      children: [jsx("p", {
        children: value ?? teamLabels2[second === "hot" ? 0 : 1]
      }), jsx("ul", {
        children: items.map(record => jsx("li", {
          children: record.nick
        }, record.id))
      })]
    });
  };
  return jsx(MenuFocusLayer, {
    class: "set",
    initial: "go",
    onBack: props.onUndo,
    acts: [{
      a: "back",
      label: "Take it back",
      run: props.onUndo
    }, {
      a: "confirm",
      label: "Select"
    }],
    children: [renderTeamNames(props.hot, "hot"), renderTeamNames(props.cold, "cold"), jsx(CompareRatings, {
      hot: props.hot,
      cold: props.cold
    }), jsx(PregameRivalries, {
      hot: props.hot,
      cold: props.cold
    }), jsx("div", {
      class: "set-go",
      children: [jsx(MenuButton, {
        id: "again",
        onClick: props.onReset,
        children: "Pick again"
      }), jsx(MenuButton, {
        id: "go",
        class: "m-cta",
        onClick: props.onGo,
        children: "Pick a court"
      })]
    })]
  }, "set");
}

export { TeamComparison }
