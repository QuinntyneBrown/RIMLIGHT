// Locker tabs, close-up, copy and delete. See issues 102, 104.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../ui/navigation/focus.js'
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
import { MenuIcon } from '../../ui/shared/icons.js'
import { AthleteSheet, NicknameCard } from '../../ui/shared/player.js'
import { cssVariables } from '../../ui/shared/styles.js'
import { athleteAccent } from '../../ui/shared/ratings.js'
import { PlayerCard } from './card.js'

// Wrap tab navigation in both directions and remember the destination crew or athlete before switching panels.
function LockerScreen() {
  const {
    app
  } = useGameUiContext();
  const [activeTab, setActiveTab] = useState(lockerSelection.tab);
  const switchTab = tab => {
    lockerSelection.tab = tab;
    app.audio.ui("toggle");
    setActiveTab(tab);
  };
  const tabActions = [["tabL", -1], ["tabR", 1]].map(([item, item2]) => ({
    a: item,
    label: "",
    quiet: true,
    run: () => switchTab(cycleSelection(lockerTabs.map(item3 => item3.v), activeTab, item2))
  }));
  const header = jsx("div", {
    class: "locker-head",
    children: [jsx("h1", {
      class: "m-title",
      children: "Locker"
    }), jsx(TabStrip, {
      items: lockerTabs,
      value: activeTab,
      onChange: switchTab
    })]
  });
  if (activeTab === "crews") {
    return jsx(CrewsTab, {
      head: header,
      turn: tabActions,
      onPeople: who => {
        lockerSelection.who = who;
        switchTab("people");
      }
    });
  }
  if (activeTab === "records") {
    return jsx(CareerNumbers, {
      head: header,
      turn: tabActions
    });
  }
  return jsx(PeopleTab, {
    head: header,
    turn: tabActions,
    onCrew: crew => {
      lockerSelection.crew = crew;
      switchTab("crews");
    }
  });
}
// Keep the creation tile focusable in the grid while close-up navigation wraps through built-ins followed by local customs.
function PeopleTab(props) {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const athletes = [...app.roster, ...app.profile.customs];
  const [selectedId, setSelectedId] = useState(() => athletes.some(record => record.id === lockerSelection.who) ? lockerSelection.who : app.roster[0].id);
  const [isCloseUpOpen, setCloseUpOpen] = useState(false);
  const [isCreateFocused, setCreateFocused] = useState(false);
  const selectedAthlete = athletes.find(record => record.id === selectedId) ?? athletes[0];
  const focusHandleRef = useRef(null);
  useMenuStage("select", {
    focus: selectedAthlete,
    padL: 934,
    padR: 546,
    padB: 326
  });
  const selectAthlete = who => {
    lockerSelection.who = who;
    setSelectedId(who);
  };
  const isCustomRosterFull = app.profile.customs.length >= customRosterCapacity;
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "locker",
      initial: athleteFocusId(selectedAthlete.id),
      onBack: () => nav.back(),
      handle: current => {
        focusHandleRef.current = current;
      },
      onFocus: value => {
        const value2 = athleteIdFromFocus(value);
        setCreateFocused(value === "make");
        if (value2) {
          selectAthlete(value2);
        }
      },
      acts: [{
        a: "back",
        label: "Menu",
        run: () => nav.back()
      }, ...props.turn, {
        a: "confirm",
        label: isCreateFocused ? "Make one" : "Closer"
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
          selectAthlete(record.id);
          setCloseUpOpen(true);
        },
        extra: jsx(MenuButton, {
          id: "make",
          class: "wall-new",
          off: isCustomRosterFull,
          onClick: () => nav.go({
            name: "creator",
            id: null
          }),
          children: [jsx(MenuIcon, {
            n: "plus"
          }), jsx("span", {
            children: isCustomRosterFull ? "No room left" : "Somebody new"
          })]
        })
      }), jsx(AthleteSheet, {
        c: selectedAthlete,
        class: "side-sheet hot"
      }), jsx("div", {
        class: "foot-nick",
        style: cssVariables({
          "--c": athleteAccent(app.crews, selectedAthlete)
        }),
        children: jsx(NicknameCard, {
          c: selectedAthlete
        })
      })]
    }), isCloseUpOpen && jsx(PlayerCard, {
      c: selectedAthlete,
      onBack: () => {
        setCloseUpOpen(false);
        focusHandleRef.current?.focus(athleteFocusId(lockerSelection.who));
      },
      onTurn: value => {
        const value2 = athletes.indexOf(selectedAthlete);
        selectAthlete(athletes[(value2 + value + athletes.length) % athletes.length].id);
      },
      onCrew: props.onCrew
    })]
  });
}

export { LockerScreen }
