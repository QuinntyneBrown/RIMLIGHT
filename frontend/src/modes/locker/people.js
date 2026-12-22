// Locker tabs, close-up, copy and delete. See issues 102, 104.

import { MenuFocusLayer, focusHelper11, useGameApp, useGameUiContext } from '../../ui/navigation/focus.js'
import { useRef, useState } from 'preact/hooks'
import { lockerSelection, lockerTabs } from './selection.js'
import { TabStrip, cycleSelection } from '../../ui/shared/tabs.js'
import { jsx } from 'preact/jsx-runtime'
import { CrewsTab } from './crews.js'
import { CareerNumbers } from './numbers.js'
import { customRosterCapacity } from './customs.js'
import { Fragment } from 'preact'
import { RosterWall, athleteFocusId, athleteIdFromFocus } from '../../ui/shared/roster-wall.js'
import { MenuSlab } from '../../ui/shared/slab.js'
import { MenuButton } from '../../ui/shared/controls.js'
import { iconsHelper1 } from '../../ui/icons.js'
import { AthleteSheet, NicknameCard } from '../../ui/shared/player.js'
import { cssVariables } from '../../ui/shared/styles.js'
import { athleteAccent } from '../../ui/shared/ratings.js'
import { PlayerCard } from './card.js'

function LockerScreen() {
  const {
    app
  } = useGameUiContext();
  const [value, setValue] = useState(lockerSelection.tab);
  const onChange = tab => {
    lockerSelection.tab = tab;
    app.audio.ui("toggle");
    setValue(tab);
  };
  const turn = [["tabL", -1], ["tabR", 1]].map(([item, item2]) => ({
    a: item,
    label: "",
    quiet: true,
    run: () => onChange(cycleSelection(lockerTabs.map(item3 => item3.v), value, item2))
  }));
  const head = jsx("div", {
    class: "locker-head",
    children: [jsx("h1", {
      class: "m-title",
      children: "Locker"
    }), jsx(TabStrip, {
      items: lockerTabs,
      value,
      onChange
    })]
  });
  if (value === "crews") {
    return jsx(CrewsTab, {
      head,
      turn,
      onPeople: who => {
        lockerSelection.who = who;
        onChange("people");
      }
    });
  }
  if (value === "records") {
    return jsx(CareerNumbers, {
      head,
      turn
    });
  }
  return jsx(PeopleTab, {
    head,
    turn,
    onCrew: crew => {
      lockerSelection.crew = crew;
      onChange("crews");
    }
  });
}
function PeopleTab(props) {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const values = [...app.roster, ...app.profile.customs];
  const [value, setValue] = useState(() => values.some(record => record.id === lockerSelection.who) ? lockerSelection.who : app.roster[0].id);
  const [value2, setValue2] = useState(false);
  const [value3, setValue3] = useState(false);
  const focus = values.find(record => record.id === value) ?? values[0];
  const ref = useRef(null);
  focusHelper11("select", {
    focus,
    padL: 934,
    padR: 546,
    padB: 326
  });
  const apply = who => {
    lockerSelection.who = who;
    setValue(who);
  };
  const off = app.profile.customs.length >= customRosterCapacity;
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "locker",
      initial: athleteFocusId(focus.id),
      onBack: () => nav.back(),
      handle: current => {
        ref.current = current;
      },
      onFocus: value4 => {
        const value5 = athleteIdFromFocus(value4);
        setValue3(value4 === "make");
        if (value5) {
          apply(value5);
        }
      },
      acts: [{
        a: "back",
        label: "Menu",
        run: () => nav.back()
      }, ...props.turn, {
        a: "confirm",
        label: value3 ? "Make one" : "Closer"
      }],
      children: [jsx(MenuSlab, {
        side: "l",
        w: 1010
      }), jsx(MenuSlab, {
        side: "r",
        w: 470
      }), props.head, jsx(RosterWall, {
        class: "locker-wall",
        crews: app.crews,
        customs: app.profile.customs,
        onPick: record => {
          app.audio.ui("confirm");
          apply(record.id);
          setValue2(true);
        },
        extra: jsx(MenuButton, {
          id: "make",
          class: "wall-new",
          off,
          onClick: () => nav.go({
            name: "creator",
            id: null
          }),
          children: [jsx(iconsHelper1, {
            n: "plus"
          }), jsx("span", {
            children: off ? "No room left" : "Somebody new"
          })]
        })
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
    }), value2 && jsx(PlayerCard, {
      c: focus,
      onBack: () => {
        setValue2(false);
        ref.current?.focus(athleteFocusId(lockerSelection.who));
      },
      onTurn: value4 => {
        const value5 = values.indexOf(focus);
        apply(values[(value5 + value4 + values.length) % values.length].id);
      },
      onCrew: props.onCrew
    })]
  });
}

export { LockerScreen }
