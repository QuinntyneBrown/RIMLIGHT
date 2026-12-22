// Locker tabs, close-up, copy and delete. See issues 102, 104.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../ui/navigation/focus.js'
import { useState } from 'preact/hooks'
import { customRosterCapacity, makeTwin } from './customs.js'
import { lockerSelection } from './selection.js'
import { jsx } from 'preact/jsx-runtime'
import { Fragment } from 'preact'
import { cssVariables } from '../../ui/shared/styles.js'
import { athleteAccent } from '../../ui/shared/ratings.js'
import { MenuSlab } from '../../ui/shared/slab.js'
import { FittedMenuText } from '../../ui/shared/fitted.js'
import { MenuButton } from '../../ui/shared/controls.js'
import { launchPractice } from '../gym/practice.js'
import { MenuIcon } from '../../ui/shared/icons.js'
import { AthleteSheet } from '../../ui/shared/player.js'
import { ConfirmDialog } from '../../ui/shared/confirmation.js'

// Pair each close-up framing with the hint shown before advancing to it, cycling from knees up through face, feet and full body.
const inspectionViews = [{
  hint: "Knees up",
  to: {}
}, {
  hint: "In their face",
  to: {
    at: "face"
  }
}, {
  hint: "The kicks",
  to: {
    at: "feet",
    padL: 760,
    padR: 564
  }
}, {
  hint: "Head to toe",
  to: {
    padB: 72
  }
}];
// Offer practice to everyone, a crew link to built-ins and editing, copying and removal to customs, clearing Afterhours only on confirmed removal of a squad member.
function PlayerCard(props) {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const {
    c: athlete
  } = props;
  const isCustom = athlete.id.startsWith("custom-");
  const [isRemovalPromptOpen, setRemovalPromptOpen] = useState(false);
  const [viewIndex, setViewIndex] = useState(0);
  useMenuStage("locker", {
    focus: athlete,
    clip: "idle_cool",
    padL: 820,
    padR: 546,
    ...inspectionViews[viewIndex].to
  });
  const nextViewIndex = (viewIndex + 1) % inspectionViews.length;
  const cycleCameraView = () => {
    app.audio.ui("toggle");
    setViewIndex(nextViewIndex);
  };
  const {
    customs
  } = app.profile;
  const saveTwinAndOpenEditor = () => {
    const record = makeTwin(athlete, customs);
    app.updateProfile({
      customs: [...customs, record]
    });
    lockerSelection.who = record.id;
    nav.go({
      name: "creator",
      id: record.id
    });
  };
  const removeCustomAthlete = () => {
    setRemovalPromptOpen(false);
    lockerSelection.who = "";
    props.onBack();
    app.updateProfile({
      customs: customs.filter(record => record.id !== athlete.id),
      ...(isInAfterhoursSquad ? {
        circuit: null
      } : {})
    });
  };
  const isInAfterhoursSquad = !!app.profile.circuit?.squad.includes(athlete.id);
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "close over",
      initial: isCustom ? "edit" : "gym",
      onBack: props.onBack,
      style: cssVariables({
        "--c": athleteAccent(app.crews, athlete)
      }),
      acts: [{
        a: "back",
        label: "Everybody",
        run: props.onBack
      }, {
        a: "tabL",
        b: "tabR",
        label: "Next",
        run: () => {
          app.audio.ui("move");
          props.onTurn(-1);
        }
      }, {
        a: "tabR",
        label: "",
        quiet: true,
        run: () => {
          app.audio.ui("move");
          props.onTurn(1);
        }
      }, {
        a: "alt",
        label: inspectionViews[nextViewIndex].hint,
        run: cycleCameraView
      }, {
        a: "confirm",
        label: "Select"
      }],
      children: [jsx("button", {
        type: "button",
        tabIndex: -1,
        class: "close-body",
        "aria-label": inspectionViews[nextViewIndex].hint,
        onClick: cycleCameraView
      }), jsx(MenuSlab, {
        side: "l",
        w: 880
      }), jsx(MenuSlab, {
        side: "r",
        w: 470
      }), jsx("div", {
        class: "close-text",
        children: [jsx("div", {
          class: "close-nick",
          children: jsx(FittedMenuText, {
            class: "nick-word",
            text: athlete.nick,
            max: 214,
            width: 690
          })
        }), athlete.quote && jsx("q", {
          class: "close-quote",
          children: athlete.quote
        }), jsx("p", {
          class: "close-bio",
          children: athlete.bio
        })]
      }, athlete.id), jsx("div", {
        class: "close-go",
        children: [isCustom && jsx(MenuButton, {
          id: "edit",
          onClick: () => nav.go({
            name: "creator",
            id: athlete.id
          }),
          children: "Change"
        }), isCustom && jsx(MenuButton, {
          id: "copy",
          off: customs.length >= customRosterCapacity,
          onClick: saveTwinAndOpenEditor,
          children: "Make a twin"
        }), jsx(MenuButton, {
          id: "gym",
          snd: "start",
          onClick: () => launchPractice(app, flow, athlete.id, app.courts[0].id),
          children: [jsx(MenuIcon, {
            n: "ball"
          }), "Shoot around"]
        }), !isCustom && jsx(MenuButton, {
          id: "crew",
          onClick: () => props.onCrew(athlete.crew),
          children: "The other two"
        }), isCustom && jsx(MenuButton, {
          id: "drop",
          class: "m-btn bad",
          onClick: () => setRemovalPromptOpen(true),
          children: "Let go"
        })]
      }), jsx(AthleteSheet, {
        c: athlete,
        class: "side-sheet hot"
      })]
    }), isRemovalPromptOpen && jsx(ConfirmDialog, {
      title: `Goodbye, ${athlete.nick}?`,
      text: isInAfterhoursSquad ? "Playing for you in Afterhours. That run ends too." : "Nobody else has a picture of this face.",
      yes: "Let go",
      no: "Keep",
      onNo: () => setRemovalPromptOpen(false),
      onYes: removeCustomAthlete
    })]
  });
}

export { PlayerCard }
