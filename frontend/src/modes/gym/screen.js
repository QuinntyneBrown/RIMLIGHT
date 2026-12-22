// Moves guide and gym selectors. See issues 105.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../ui/navigation/focus.js'
import { useState } from 'preact/hooks'
import { launchPractice, practiceTeams } from './practice.js'
import { launchLesson, lessonCast } from './lesson.js'
import { SideSelection } from '../pickup/seats.js'
import { jsx } from 'preact/jsx-runtime'
import { Fragment } from 'preact'
import { WordMenu } from '../../ui/shared/words.js'
import { classNames, cssVariables } from '../../ui/shared/styles.js'
import { CourtBackdrop } from '../../ui/shared/court-preview.js'
import { MenuSlab } from '../../ui/shared/slab.js'
import { MenuButton } from '../../ui/shared/controls.js'
import { athleteAccent } from '../../ui/shared/ratings.js'
import { AthletePortrait } from '../../ui/shared/athletes.js'
import { OptionRow } from '../../ui/shared/options.js'
import { AthletePicker } from '../../ui/shared/picker.js'
import { MoveGuide } from './guide.js'

const gymStorageKey = "rimlight.gym";
function OpenGym() {
  const value = useGameUiContext();
  const {
    nav,
    flow
  } = value;
  const app = useGameApp();
  const enabled = !app.profile.tutorialDone;
  const [value2] = useState(flow.graduated);
  const [value3, onFocus] = useState(enabled ? "lesson" : "court");
  const [value4, setValue] = useState("none");
  const [start, setValue2] = useState(() => {
    const gymPlayer = readGymPlayer();
    if ([...app.roster, ...app.profile.customs].some(record => record.id === gymPlayer)) {
      return gymPlayer;
    }
    return app.roster[1].id;
  });
  const [value5, onChange] = useState("underline");
  const value6 = app.character(start);
  const cast = (value4 === "court" ? practiceTeams(app, start, value5).flat() : value3 === "lesson" ? lessonCast : []).map(item => app.character(item));
  useMenuStage(value4 === "court" ? "court" : "title", value4 === "court" ? {
    court: value5,
    cast
  } : {
    lit: true,
    padL: 760,
    cast
  });
  const onPick = value7 => {
    flow.graduated = false;
    if (value7 === "lesson") {
      app.audio.ui("start");
      launchLesson(app, flow);
    } else {
      if (value7 === "court") {
        setValue("court");
      } else {
        if (value7 === "moves") {
          setValue("moves");
        } else {
          SideSelection(value);
        }
      }
    }
  };
  const onClick = () => {
    app.audio.ui("start");
    try {
      localStorage.setItem(gymStorageKey, start);
    } catch {}
    launchPractice(app, flow, start, value5);
  };
  const apply = () => setValue("none");
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "gym",
      name: "gym",
      initial: value3,
      handle: value7 => {
        if (value2) {
          value7.focus("play");
        }
      },
      onFocus,
      onBack: () => {
        flow.graduated = false;
        nav.back();
      },
      acts: [{
        a: "back",
        label: "Menu",
        run: () => {
          flow.graduated = false;
          nav.back();
        }
      }, {
        a: "confirm",
        label: "Select"
      }],
      children: [jsx("div", {
        class: "menu-shade"
      }), jsx("h1", {
        class: "m-title gym-title",
        children: value2 ? "You will do" : "Open gym"
      }), jsx("p", {
        class: "gym-say",
        children: value2 ? "You can run, jump and turn the lights off. Now go lose to somebody real." : enabled ? "Eleven things to learn. Four minutes. Five if you argue." : "The janitor left at nine. The door never closed right, so here we are."
      }), jsx(WordMenu, {
        class: classNames("gym-list", value4 === "court" && "idle"),
        size: 140,
        at: value3,
        onPick,
        items: [{
          id: "lesson",
          word: "The lesson",
          line: "Walk, shoot, embarrass somebody, fly.",
          note: enabled ? "Start here" : "Passed"
        }, {
          id: "court",
          word: "Shoot around",
          line: "Two on your side. Three who judge."
        }, {
          id: "moves",
          word: "The moves",
          line: "Every button, every trick, nobody laughing."
        }, ...(value2 ? [{
          id: "play",
          word: "A real one",
          line: "Pick a side. They won't be nice about it."
        }] : [])]
      })]
    }), value4 === "court" && jsx(MenuFocusLayer, {
      class: "drawer",
      initial: "go",
      onBack: apply,
      acts: [{
        a: "back",
        label: "Back",
        run: apply
      }, {
        a: "left",
        b: "right",
        label: "Change"
      }, {
        a: "confirm",
        label: "Select"
      }],
      children: [jsx(CourtBackdrop, {
        c: app.courts.find(record => record.id === value5)
      }), jsx("div", {
        class: "drawer-shade light",
        onClick: apply
      }), jsx(MenuSlab, {
        side: "r",
        w: 760,
        class: "drawer-slab gym-setup",
        children: [jsx("h2", {
          class: "m-title",
          children: "Shoot around"
        }), jsx(MenuButton, {
          id: "who",
          class: "gym-who",
          style: cssVariables({
            "--c": athleteAccent(app.crews, value6)
          }),
          onClick: () => setValue("who"),
          children: [jsx(AthletePortrait, {
            c: value6
          }), jsx("span", {
            children: ["Who", jsx("b", {
              children: value6.nick
            })]
          })]
        }), jsx("div", {
          class: "m-rows",
          children: jsx(OptionRow, {
            id: "where",
            label: "Where",
            value: value5,
            options: app.courts.map(record => ({
              v: record.id,
              label: record.name
            })),
            onChange
          })
        }), jsx(MenuButton, {
          id: "go",
          class: "m-cta",
          snd: "none",
          onClick,
          children: "Get the ball"
        })]
      })]
    }), value4 === "who" && jsx(AthletePicker, {
      title: "Who are you",
      start,
      onBack: () => setValue("court"),
      onPick: record => {
        setValue2(record.id);
        setValue("court");
      }
    }), value4 === "moves" && jsx(MoveGuide, {
      onBack: apply
    })]
  });
}
function readGymPlayer() {
  try {
    return localStorage.getItem(gymStorageKey) ?? "";
  } catch {
    return "";
  }
}

export { OpenGym }
