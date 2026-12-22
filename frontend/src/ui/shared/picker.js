// Rules, difficulty and court and athlete choices. See issues 100, 101, 105.

import { MenuFocusLayer, focusHelper11, useGameApp } from '../navigation/focus.js'
import { useMemo, useRef, useState } from 'preact/hooks'
import { MenuSlab, sharedHelper1, sharedHelper2, sharedHelper3, sharedHelper6, sharedHelper7, sharedHelper9 } from '../shared.js'
import { jsx } from 'preact/jsx-runtime'
import { cssVariables } from './styles.js'
import { InputGlyph, MenuButton } from './controls.js'
import { athleteAccent } from './ratings.js'

// Treat both team indices, including zero, as taken so direct selection plays an error sound and random selection skips claimed athletes.
function AthletePicker(props) {
  const app = useGameApp();
  const athletes = useMemo(() => [...app.roster, ...app.profile.customs], []);
  const initialAthlete = athletes.find(record => record.id === props.start) ?? athletes[0];
  const [focusedAthleteId, setFocusedAthleteId] = useState(initialAthlete.id);
  const menuHandleRef = useRef(null);
  const previewAthlete = athletes.find(record => record.id === focusedAthleteId) ?? initialAthlete;
  focusHelper11("select", {
    focus: previewAthlete,
    padL: 934,
    padR: 546,
    padB: 326
  });
  const tryPickAthlete = record => {
    if ((props.taken?.(record.id) ?? null) !== null) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("pick");
    props.onPick(record);
  };
  const moveBetweenCrews = value => {
    const value2 = sharedHelper9(app.crews, previewAthlete, value, () => true);
    if (value2 && menuHandleRef.current?.focus(sharedHelper1(value2))) {
      app.audio.ui("move");
    }
  };
  const pickRandomAvailableAthlete = () => {
    const values = athletes.filter(record => (props.taken?.(record.id) ?? null) === null);
    tryPickAthlete(values[Math.floor(Math.random() * values.length)]);
  };
  return jsx(MenuFocusLayer, {
    class: "draft over",
    initial: sharedHelper1(initialAthlete.id),
    onBack: props.onBack,
    handle: current => {
      menuHandleRef.current = current;
    },
    onFocus: value => {
      const value2 = sharedHelper2(value);
      if (value2) {
        setFocusedAthleteId(value2);
      }
    },
    style: cssVariables({
      "--edge": props.tone === "cold" ? "var(--cold)" : "var(--hot)"
    }),
    data: {
      tone: props.tone ?? "hot"
    },
    acts: [{
      a: "back",
      label: "Back",
      run: props.onBack
    }, {
      a: "info",
      label: "",
      quiet: true,
      run: pickRandomAvailableAthlete
    }, {
      a: "tabL",
      label: "",
      quiet: true,
      run: () => moveBetweenCrews(-1)
    }, {
      a: "tabR",
      label: "Next crew",
      run: () => moveBetweenCrews(1)
    }, {
      a: "confirm",
      label: "Pick"
    }],
    children: [jsx(MenuSlab, {
      side: "l",
      w: 1010
    }), jsx(MenuSlab, {
      side: "r",
      w: 470
    }), jsx("h1", {
      class: "m-title pickone-title",
      children: props.title
    }), jsx(sharedHelper3, {
      class: "pickone-wall",
      crews: app.crews,
      customs: app.profile.customs,
      taken: props.taken,
      onPick: tryPickAthlete
    }), jsx("div", {
      class: "draft-deals",
      children: jsx(MenuButton, {
        id: "lucky",
        snd: "none",
        onClick: pickRandomAvailableAthlete,
        children: [jsx(InputGlyph, {
          a: "info"
        }), "Surprise me"]
      })
    }), jsx(sharedHelper6, {
      c: previewAthlete,
      class: `side-sheet ${props.tone ?? "hot"}`
    }), jsx("div", {
      class: "foot-nick",
      style: cssVariables({
        "--c": athleteAccent(app.crews, previewAthlete)
      }),
      children: jsx(sharedHelper7, {
        c: previewAthlete
      })
    })]
  });
}

export { AthletePicker }
