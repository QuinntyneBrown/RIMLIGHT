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
function PlayerCard(props) {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const {
    c: record
  } = props;
  const value = record.id.startsWith("custom-");
  const [value2, setValue] = useState(false);
  const [value3, setValue2] = useState(0);
  useMenuStage("locker", {
    focus: record,
    clip: "idle_cool",
    padL: 820,
    padR: 546,
    ...inspectionViews[value3].to
  });
  const value4 = (value3 + 1) % inspectionViews.length;
  const apply = () => {
    app.audio.ui("toggle");
    setValue2(value4);
  };
  const {
    customs
  } = app.profile;
  const onClick = () => {
    const record2 = makeTwin(record, customs);
    app.updateProfile({
      customs: [...customs, record2]
    });
    lockerSelection.who = record2.id;
    nav.go({
      name: "creator",
      id: record2.id
    });
  };
  const onYes = () => {
    setValue(false);
    lockerSelection.who = "";
    props.onBack();
    app.updateProfile({
      customs: customs.filter(record2 => record2.id !== record.id),
      ...(enabled ? {
        circuit: null
      } : {})
    });
  };
  const enabled = !!app.profile.circuit?.squad.includes(record.id);
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "close over",
      initial: value ? "edit" : "gym",
      onBack: props.onBack,
      style: cssVariables({
        "--c": athleteAccent(app.crews, record)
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
        label: inspectionViews[value4].hint,
        run: apply
      }, {
        a: "confirm",
        label: "Select"
      }],
      children: [jsx("button", {
        type: "button",
        tabIndex: -1,
        class: "close-body",
        "aria-label": inspectionViews[value4].hint,
        onClick: apply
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
            text: record.nick,
            max: 214,
            width: 690
          })
        }), record.quote && jsx("q", {
          class: "close-quote",
          children: record.quote
        }), jsx("p", {
          class: "close-bio",
          children: record.bio
        })]
      }, record.id), jsx("div", {
        class: "close-go",
        children: [value && jsx(MenuButton, {
          id: "edit",
          onClick: () => nav.go({
            name: "creator",
            id: record.id
          }),
          children: "Change"
        }), value && jsx(MenuButton, {
          id: "copy",
          off: customs.length >= customRosterCapacity,
          onClick,
          children: "Make a twin"
        }), jsx(MenuButton, {
          id: "gym",
          snd: "start",
          onClick: () => launchPractice(app, flow, record.id, app.courts[0].id),
          children: [jsx(MenuIcon, {
            n: "ball"
          }), "Shoot around"]
        }), !value && jsx(MenuButton, {
          id: "crew",
          onClick: () => props.onCrew(record.crew),
          children: "The other two"
        }), value && jsx(MenuButton, {
          id: "drop",
          class: "m-btn bad",
          onClick: () => setValue(true),
          children: "Let go"
        })]
      }), jsx(AthleteSheet, {
        c: record,
        class: "side-sheet hot"
      })]
    }), value2 && jsx(ConfirmDialog, {
      title: `Goodbye, ${record.nick}?`,
      text: enabled ? "Playing for you in Afterhours. That run ends too." : "Nobody else has a picture of this face.",
      yes: "Let go",
      no: "Keep",
      onNo: () => setValue(false),
      onYes
    })]
  });
}

export { PlayerCard }
