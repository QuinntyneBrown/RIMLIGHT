// City map, challenge, recruitment and ending. See issues 107, 108.

import { MenuFocusLayer, focusHelper11, useGameApp, useGameUiContext } from '../../ui/navigation/focus.js'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { canStartWith, newCircuit, startingCrews } from './squad.js'
import { RosterWall, athleteFocusId, athleteIdFromFocus } from '../../ui/shared/roster-wall.js'
import { jsx } from 'preact/jsx-runtime'
import { MenuSlab } from '../../ui/shared/slab.js'
import { classNames, cssVariables } from '../../ui/shared/styles.js'
import { MenuButton } from '../../ui/shared/controls.js'
import { iconsHelper1 } from '../../ui/icons.js'
import { OptionRow } from '../../ui/shared/options.js'
import { cityDifficultyHints } from './stories.js'
import { difficultyNames } from '../../catalog/rules.js'
import { AthleteSheet, NicknameCard } from '../../ui/shared/player.js'
import { athleteAccent } from '../../ui/shared/ratings.js'

let draftSquad = [];
function ChooseSquad() {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const [value, setValue] = useState(() => draftSquad.filter(item => app.character(item).id === item));
  const [value2, setValue2] = useState(app.crews.find(record => record.id === startingCrews[1]).members[0]);
  const [value3, onChange] = useState(1);
  const ref = useRef(null);
  useLayoutEffect(() => {
    draftSquad = value;
    if (value.length === 3) {
      ref.current?.focus("go");
    }
  }, [value]);
  const focus = app.character(value2);
  focusHelper11("select", {
    focus,
    clip: value.at(-1) === value2 ? "picked" : undefined,
    padL: 934,
    padR: 546,
    padB: 326
  });
  const onPick = record => {
    if (value.includes(record.id)) {
      app.audio.ui("back");
      setValue(value.filter(item => item !== record.id));
      return;
    }
    if (!canStartWith(app, value, record)) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("pick");
    setValue([...value, record.id]);
  };
  const onClick = () => {
    app.updateProfile({
      circuit: newCircuit(value, value3)
    });
    flow.circuitCourt = "deepend";
    draftSquad = [];
    app.audio.ui("start");
    nav.replace({
      name: "circuit"
    });
  };
  const apply = () => {
    const value4 = value.at(-1);
    if (!value4) {
      nav.back();
      return;
    }
    setValue(value.slice(0, -1));
    ref.current?.focus(athleteFocusId(value4));
  };
  return jsx(MenuFocusLayer, {
    class: "start",
    acts: [{
      a: "back",
      label: value.length ? "Take it back" : "Back",
      run: apply
    }, {
      a: "confirm",
      label: "Select"
    }],
    onBack: apply,
    initial: athleteFocusId(value2),
    handle: current => {
      ref.current = current;
    },
    onFocus: value4 => {
      const value5 = athleteIdFromFocus(value4);
      if (value5) {
        setValue2(value5);
      }
    },
    children: [jsx(MenuSlab, {
      side: "l",
      w: 1010
    }), jsx(MenuSlab, {
      side: "r",
      w: 470
    }), jsx("h1", {
      class: "m-title start-title",
      children: "Afterhours"
    }), jsx("p", {
      class: "start-text",
      children: "The city cuts the court lights at ten. Ten blocks, ten crews, one breaker. Bring three. One from each crew at most, or they start talking."
    }), jsx(RosterWall, {
      class: classNames("start-wall", app.profile.customs.length < 3 && "even"),
      crews: app.crews.filter(record => startingCrews.includes(record.id)),
      customs: app.profile.customs,
      onPick,
      extra: app.profile.customs.length < 3 && jsx(MenuButton, {
        id: "make",
        class: "wall-new",
        onClick: () => nav.go({
          name: "creator",
          id: null
        }),
        children: [jsx(iconsHelper1, {
          n: "plus"
        }), jsx("span", {
          children: "Somebody new"
        })]
      }),
      taken: value4 => value.includes(value4) ? 0 : null,
      dark: record => !value.includes(record.id) && !canStartWith(app, value.length === 3 ? value.slice(0, 2) : value, record)
    }), jsx("div", {
      class: "start-foot",
      children: [jsx(OptionRow, {
        id: "hard",
        label: "City",
        note: cityDifficultyHints[value3],
        value: value3,
        options: difficultyNames.map((label, index) => ({
          v: index,
          label
        })),
        onChange
      }), jsx(MenuButton, {
        id: "go",
        class: "m-cta",
        off: value.length < 3,
        snd: "none",
        onClick,
        children: value.length < 3 ? `${["Three", "Two", "One"][value.length]} to go` : "Hit the street"
      })]
    }), jsx(AthleteSheet, {
      c: focus,
      class: "side-sheet hot"
    }), jsx("div", {
      class: "foot-nick",
      style: cssVariables({
        "--c": athleteAccent(app.crews, focus)
      }),
      children: jsx(NicknameCard, {
        c: focus
      })
    })]
  });
}

export { ChooseSquad }
