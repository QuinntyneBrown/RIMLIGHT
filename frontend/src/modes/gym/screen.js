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

// Store only the last athlete ID chosen for Shoot Around under a separate key from the Pick-up lineups and court.
const gymStorageKey = "rimlight.gym";
// Restore Who from the roster or customs with Lanes as the fallback, start Where at The Underline on each mount and launch on Get the ball even if saving fails.
function OpenGym() {
  const menuContext = useGameUiContext();
  const {
    nav,
    flow
  } = menuContext;
  const app = useGameApp();
  const lessonPending = !app.profile.tutorialDone;
  const [justGraduated] = useState(flow.graduated);
  const [focusedAction, setFocusedAction] = useState(lessonPending ? "lesson" : "court");
  const [activePanel, setActivePanel] = useState("none");
  const [athleteId, setAthleteId] = useState(() => {
    const gymPlayer = readGymPlayer();
    if ([...app.roster, ...app.profile.customs].some(record => record.id === gymPlayer)) {
      return gymPlayer;
    }
    return app.roster[1].id;
  });
  const [courtId, setCourtId] = useState("underline");
  const selectedAthlete = app.character(athleteId);
  const previewAthletes = (activePanel === "court" ? practiceTeams(app, athleteId, courtId).flat() : focusedAction === "lesson" ? lessonCast : []).map(item => app.character(item));
  useMenuStage(activePanel === "court" ? "court" : "title", activePanel === "court" ? {
    court: courtId,
    cast: previewAthletes
  } : {
    lit: true,
    padL: 760,
    cast: previewAthletes
  });
  const selectGymAction = value => {
    flow.graduated = false;
    if (value === "lesson") {
      app.audio.ui("start");
      launchLesson(app, flow);
    } else {
      if (value === "court") {
        setActivePanel("court");
      } else {
        if (value === "moves") {
          setActivePanel("moves");
        } else {
          SideSelection(menuContext);
        }
      }
    }
  };
  const startShootAround = () => {
    app.audio.ui("start");
    try {
      localStorage.setItem(gymStorageKey, athleteId);
    } catch {}
    launchPractice(app, flow, athleteId, courtId);
  };
  const closePanel = () => setActivePanel("none");
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "gym",
      name: "gym",
      initial: focusedAction,
      handle: value => {
        if (justGraduated) {
          value.focus("play");
        }
      },
      onFocus: setFocusedAction,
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
        children: justGraduated ? "You will do" : "Open gym"
      }), jsx("p", {
        class: "gym-say",
        children: justGraduated ? "You can run, jump and turn the lights off. Now go lose to somebody real." : lessonPending ? "Eleven things to learn. Four minutes. Five if you argue." : "The janitor left at nine. The door never closed right, so here we are."
      }), jsx(WordMenu, {
        class: classNames("gym-list", activePanel === "court" && "idle"),
        size: 140,
        at: focusedAction,
        onPick: selectGymAction,
        items: [{
          id: "lesson",
          word: "The lesson",
          line: "Walk, shoot, embarrass somebody, fly.",
          note: lessonPending ? "Start here" : "Passed"
        }, {
          id: "court",
          word: "Shoot around",
          line: "Two on your side. Three who judge."
        }, {
          id: "moves",
          word: "The moves",
          line: "Every button, every trick, nobody laughing."
        }, ...(justGraduated ? [{
          id: "play",
          word: "A real one",
          line: "Pick a side. They won't be nice about it."
        }] : [])]
      })]
    }), activePanel === "court" && jsx(MenuFocusLayer, {
      class: "drawer",
      initial: "go",
      onBack: closePanel,
      acts: [{
        a: "back",
        label: "Back",
        run: closePanel
      }, {
        a: "left",
        b: "right",
        label: "Change"
      }, {
        a: "confirm",
        label: "Select"
      }],
      children: [jsx(CourtBackdrop, {
        c: app.courts.find(record => record.id === courtId)
      }), jsx("div", {
        class: "drawer-shade light",
        onClick: closePanel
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
            "--c": athleteAccent(app.crews, selectedAthlete)
          }),
          onClick: () => setActivePanel("who"),
          children: [jsx(AthletePortrait, {
            c: selectedAthlete
          }), jsx("span", {
            children: ["Who", jsx("b", {
              children: selectedAthlete.nick
            })]
          })]
        }), jsx("div", {
          class: "m-rows",
          children: jsx(OptionRow, {
            id: "where",
            label: "Where",
            value: courtId,
            options: app.courts.map(record => ({
              v: record.id,
              label: record.name
            })),
            onChange: setCourtId
          })
        }), jsx(MenuButton, {
          id: "go",
          class: "m-cta",
          snd: "none",
          onClick: startShootAround,
          children: "Get the ball"
        })]
      })]
    }), activePanel === "who" && jsx(AthletePicker, {
      title: "Who are you",
      start: athleteId,
      onBack: () => setActivePanel("court"),
      onPick: record => {
        setAthleteId(record.id);
        setActivePanel("court");
      }
    }), activePanel === "moves" && jsx(MoveGuide, {
      onBack: closePanel
    })]
  });
}
// Return the stored athlete ID or an empty string if the key is missing or storage access throws.
function readGymPlayer() {
  try {
    return localStorage.getItem(gymStorageKey) ?? "";
  } catch {
    return "";
  }
}

export { OpenGym }
