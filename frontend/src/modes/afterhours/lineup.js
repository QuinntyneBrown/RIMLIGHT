// City map, challenge, recruitment and ending. See issues 107, 108.

import { MenuFocusLayer, focusHelper11, useGameApp, useGameUiContext } from '../../ui/navigation/focus.js'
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

function BlockChallenge(props) {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const circuit = app.profile.circuit;
  const [value, setValue] = useState(null);
  const away = opposingLineup(app, circuit, props.court);
  const value2 = app.courts.find(record => record.id === props.court);
  const entry = crewForAthlete(app.crews, {
    crew: value2.crew
  });
  const blockStorie = blockStories[props.court];
  const hot = circuit.active.map(item => app.character(item));
  const cold = away.map(item => app.character(item));
  focusHelper11("select", {
    hot,
    cold,
    cast: [...hot, ...cold],
    focus: null,
    padL: 150,
    padR: 150
  });
  const onClick = () => {
    app.audio.ui("start");
    flow.circuitCourt = props.court;
    launchSetup(app, flow, {
      mode: "circuit",
      court: props.court,
      rules: blockRules(circuit, props.court),
      home: circuit.active,
      away,
      humans: [{
        device: app.input.active.id,
        team: 0,
        name: app.profile.name
      }]
    });
  };
  const apply = () => {
    if (value) {
      setValue(null);
    } else {
      nav.back();
    }
  };
  const apply2 = value3 => {
    if (!value) {
      app.audio.ui("toggle");
      setValue(value3);
      return;
    }
    app.audio.ui("pick");
    app.updateProfile({
      circuit: swapStarter(circuit, value3, value)
    });
    setValue(null);
  };
  const values = circuit.squad.filter(item => !circuit.active.includes(item));
  return jsx(MenuFocusLayer, {
    class: "set corner",
    initial: "go",
    onBack: apply,
    acts: [{
      a: "back",
      label: value ? "Never mind" : "Map",
      run: apply
    }, {
      a: "confirm",
      label: value ? "Sit down" : "Select"
    }],
    children: [jsx("div", {
      class: "set-names hot",
      children: [jsx("p", {
        children: "Your three"
      }), jsx("ul", {
        children: hot.map(record => jsx("li", {
          children: record.nick
        }, record.id))
      })]
    }), jsx("div", {
      class: "set-names cold",
      children: [jsx("p", {
        children: entry.name
      }), jsx("ul", {
        children: cold.map(record => jsx("li", {
          children: record.nick
        }, record.id))
      })]
    }), jsx("figure", {
      class: "corner-say",
      children: jsx("q", {
        children: isLit(circuit, props.court) ? "Again? You already have the lights. This is just rude." : blockStorie.intro
      })
    }), jsx(CompareRatings, {
      hot,
      cold
    }), values.length > 0 && jsx("div", {
      class: "bench",
      children: [jsx("p", {
        children: value ? `Who sits down for ${app.character(value).nick}?` : "On the bench"
      }), jsx("div", {
        children: (value ? circuit.active : values).map(item => jsx(MenuButton, {
          id: `s:${item}`,
          class: "bench-seat",
          snd: "none",
          label: app.character(item).nick,
          onClick: () => apply2(item),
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
        onClick,
        children: "Tip off"
      })
    })]
  });
}

export { BlockChallenge }
