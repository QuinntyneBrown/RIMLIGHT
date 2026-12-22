// City map, challenge, recruitment and ending. See issues 107, 108.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../ui/navigation/focus.js'
import { useState } from 'preact/hooks'
import { opposingLineup, swapStarter } from './challenge.js'
import { crewForAthlete } from '../../ui/shared/ratings.js'
import { blockStories } from './stories.js'
import { launchSetup } from '../pickup/setup.js'
import { blockRules, isLit } from './map/tiers.js'
import { jsx } from 'preact/jsx-runtime'
import { CompareRatings } from '../../ui/shared/compare.js'
import { MenuButton } from '../../ui/shared/controls.js'
import { AthletePortrait } from '../../ui/shared/athletes.js'

// Keep the reserve selection local until a starter sits, then save the swap so Tip off sends the displayed teams and the court's target and difficulty to local play.
function BlockChallenge(props) {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const circuit = app.profile.circuit;
  const [pendingReserveId, setPendingReserveId] = useState(null);
  const opponentIds = opposingLineup(app, circuit, props.court);
  const court = app.courts.find(record => record.id === props.court);
  const defendingCrew = crewForAthlete(app.crews, {
    crew: court.crew
  });
  const blockStory = blockStories[props.court];
  const activePlayers = circuit.active.map(item => app.character(item));
  const opponents = opponentIds.map(item => app.character(item));
  useMenuStage("select", {
    hot: activePlayers,
    cold: opponents,
    cast: [...activePlayers, ...opponents],
    focus: null,
    padL: 150,
    padR: 150
  });
  const tipOff = () => {
    app.audio.ui("start");
    flow.circuitCourt = props.court;
    launchSetup(app, flow, {
      mode: "circuit",
      court: props.court,
      rules: blockRules(circuit, props.court),
      home: circuit.active,
      away: opponentIds,
      humans: [{
        device: app.input.active.id,
        team: 0,
        name: app.profile.name
      }]
    });
  };
  const cancelSwapOrReturn = () => {
    if (pendingReserveId) {
      setPendingReserveId(null);
    } else {
      nav.back();
    }
  };
  const selectPlayer = value => {
    if (!pendingReserveId) {
      app.audio.ui("toggle");
      setPendingReserveId(value);
      return;
    }
    app.audio.ui("pick");
    app.updateProfile({
      circuit: swapStarter(circuit, value, pendingReserveId)
    });
    setPendingReserveId(null);
  };
  const benchIds = circuit.squad.filter(item => !circuit.active.includes(item));
  return jsx(MenuFocusLayer, {
    class: "set corner",
    initial: "go",
    onBack: cancelSwapOrReturn,
    acts: [{
      a: "back",
      label: pendingReserveId ? "Never mind" : "Map",
      run: cancelSwapOrReturn
    }, {
      a: "confirm",
      label: pendingReserveId ? "Sit down" : "Select"
    }],
    children: [jsx("div", {
      class: "set-names hot",
      children: [jsx("p", {
        children: "Your three"
      }), jsx("ul", {
        children: activePlayers.map(record => jsx("li", {
          children: record.nick
        }, record.id))
      })]
    }), jsx("div", {
      class: "set-names cold",
      children: [jsx("p", {
        children: defendingCrew.name
      }), jsx("ul", {
        children: opponents.map(record => jsx("li", {
          children: record.nick
        }, record.id))
      })]
    }), jsx("figure", {
      class: "corner-say",
      children: jsx("q", {
        children: isLit(circuit, props.court) ? "Again? You already have the lights. This is just rude." : blockStory.intro
      })
    }), jsx(CompareRatings, {
      hot: activePlayers,
      cold: opponents
    }), benchIds.length > 0 && jsx("div", {
      class: "bench",
      children: [jsx("p", {
        children: pendingReserveId ? `Who sits down for ${app.character(pendingReserveId).nick}?` : "On the bench"
      }), jsx("div", {
        children: (pendingReserveId ? circuit.active : benchIds).map(item => jsx(MenuButton, {
          id: `s:${item}`,
          class: "bench-seat",
          snd: "none",
          label: app.character(item).nick,
          onClick: () => selectPlayer(item),
          children: [jsx(AthletePortrait, {
            c: app.character(item)
          }), jsx("b", {
            children: app.character(item).nick
          })]
        }, item))
      })]
    }), jsx("div", {
      class: "set-go",
      children: jsx(MenuButton, {
        id: "go",
        class: "m-cta",
        snd: "none",
        onClick: tipOff,
        children: "Tip off"
      })
    })]
  });
}

export { BlockChallenge }
