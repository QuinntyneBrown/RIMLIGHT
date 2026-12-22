// City map, challenge, recruitment and ending. See issues 107, 108.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../ui/navigation/focus.js'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { canStartWith, newCircuit, startingCrews } from './squad.js'
import { RosterWall, athleteFocusId, athleteIdFromFocus } from '../../ui/shared/roster-wall.js'
import { jsx } from 'preact/jsx-runtime'
import { MenuSlab } from '../../ui/shared/slab.js'
import { classNames, cssVariables } from '../../ui/shared/styles.js'
import { MenuButton } from '../../ui/shared/controls.js'
import { MenuIcon } from '../../ui/shared/icons.js'
import { OptionRow } from '../../ui/shared/options.js'
import { cityDifficultyHints } from './stories.js'
import { difficultyNames } from '../../catalog/rules.js'
import { AthleteSheet, NicknameCard } from '../../ui/shared/player.js'
import { athleteAccent } from '../../ui/shared/ratings.js'

let draftSquad = [];
// Restore draft picks whose IDs still resolve, default the city to Regular, focus Hit the street on the third pick and save the run before opening the map with The Deep End focused.
function ChooseSquad() {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const [selectedIds, setSelectedIds] = useState(() => draftSquad.filter(item => app.character(item).id === item));
  const [focusedAthleteId, setFocusedAthleteId] = useState(app.crews.find(record => record.id === startingCrews[1]).members[0]);
  const [cityDifficulty, setCityDifficulty] = useState(1);
  const menuRef = useRef(null);
  useLayoutEffect(() => {
    draftSquad = selectedIds;
    if (selectedIds.length === 3) {
      menuRef.current?.focus("go");
    }
  }, [selectedIds]);
  const focusedAthlete = app.character(focusedAthleteId);
  useMenuStage("select", {
    focus: focusedAthlete,
    clip: selectedIds.at(-1) === focusedAthleteId ? "picked" : undefined,
    padL: 934,
    padR: 546,
    padB: 326
  });
  const toggleStarter = record => {
    if (selectedIds.includes(record.id)) {
      app.audio.ui("back");
      setSelectedIds(selectedIds.filter(item => item !== record.id));
      return;
    }
    if (!canStartWith(app, selectedIds, record)) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("pick");
    setSelectedIds([...selectedIds, record.id]);
  };
  const startCircuit = () => {
    app.updateProfile({
      circuit: newCircuit(selectedIds, cityDifficulty)
    });
    flow.circuitCourt = "deepend";
    draftSquad = [];
    app.audio.ui("start");
    nav.replace({
      name: "circuit"
    });
  };
  const undoLastPickOrBack = () => {
    const value = selectedIds.at(-1);
    if (!value) {
      nav.back();
      return;
    }
    setSelectedIds(selectedIds.slice(0, -1));
    menuRef.current?.focus(athleteFocusId(value));
  };
  return jsx(MenuFocusLayer, {
    class: "start",
    acts: [{
      a: "back",
      label: selectedIds.length ? "Take it back" : "Back",
      run: undoLastPickOrBack
    }, {
      a: "confirm",
      label: "Select"
    }],
    onBack: undoLastPickOrBack,
    initial: athleteFocusId(focusedAthleteId),
    handle: current => {
      menuRef.current = current;
    },
    onFocus: value => {
      const value2 = athleteIdFromFocus(value);
      if (value2) {
        setFocusedAthleteId(value2);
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
      onPick: toggleStarter,
      extra: app.profile.customs.length < 3 && jsx(MenuButton, {
        id: "make",
        class: "wall-new",
        onClick: () => nav.go({
          name: "creator",
          id: null
        }),
        children: [jsx(MenuIcon, {
          n: "plus"
        }), jsx("span", {
          children: "Somebody new"
        })]
      }),
      taken: value => selectedIds.includes(value) ? 0 : null,
      dark: record => !selectedIds.includes(record.id) && !canStartWith(app, selectedIds.length === 3 ? selectedIds.slice(0, 2) : selectedIds, record)
    }), jsx("div", {
      class: "start-foot",
      children: [jsx(OptionRow, {
        id: "hard",
        label: "City",
        note: cityDifficultyHints[cityDifficulty],
        value: cityDifficulty,
        options: difficultyNames.map((label, index) => ({
          v: index,
          label
        })),
        onChange: setCityDifficulty
      }), jsx(MenuButton, {
        id: "go",
        class: "m-cta",
        off: selectedIds.length < 3,
        snd: "none",
        onClick: startCircuit,
        children: selectedIds.length < 3 ? `${["Three", "Two", "One"][selectedIds.length]} to go` : "Hit the street"
      })]
    }), jsx(AthleteSheet, {
      c: focusedAthlete,
      class: "side-sheet hot"
    }), jsx("div", {
      class: "foot-nick",
      style: cssVariables({
        "--c": athleteAccent(app.crews, focusedAthlete)
      }),
      children: jsx(NicknameCard, {
        c: focusedAthlete
      })
    })]
  });
}

export { ChooseSquad }
