// Locker tabs, close-up, copy and delete. See issues 102, 104.

import { controlsSettings1, controlsTable1 } from './controls.js'
import { MenuFocusLayer, focusHelper11, useGameApp, useGameUiContext } from '../navigation/focus.js'
import { useRef, useState } from 'preact/hooks'
import { TabStrip, cycleSelection } from '../shared/tabs.js'
import { jsx } from 'preact/jsx-runtime'
import { appearanceHelper6, appearanceLimit1 } from '../../locker/appearance.js'
import { Fragment } from 'preact'
import { MenuSlab, sharedHelper1, sharedHelper2, sharedHelper3, sharedHelper6, sharedHelper7 } from '../shared.js'
import { MenuButton } from '../shared/controls.js'
import { iconsHelper1 } from '../icons.js'
import { classNames, cssVariables } from '../shared/styles.js'
import { athleteAccent } from '../shared/ratings.js'
import { CourtPreviewImage, FittedMenuText } from '../loading.js'
import { launchPractice } from '../../modes/gym/practice.js'
import { ConfirmDialog } from '../shared/confirmation.js'
import { WordMenu } from '../shared/words.js'
import { AnimatedCount } from '../shared/counter.js'

const rosterHelper1 = who => {
  controlsSettings1.tab = "people";
  controlsSettings1.who = who;
};
function rosterHelper2() {
  const {
    app
  } = useGameUiContext();
  const [value, setValue] = useState(controlsSettings1.tab);
  const onChange = tab => {
    controlsSettings1.tab = tab;
    app.audio.ui("toggle");
    setValue(tab);
  };
  const turn = [["tabL", -1], ["tabR", 1]].map(([item, item2]) => ({
    a: item,
    label: "",
    quiet: true,
    run: () => onChange(cycleSelection(controlsTable1.map(item3 => item3.v), value, item2))
  }));
  const head = jsx("div", {
    class: "locker-head",
    children: [jsx("h1", {
      class: "m-title",
      children: "Locker"
    }), jsx(TabStrip, {
      items: controlsTable1,
      value,
      onChange
    })]
  });
  if (value === "crews") {
    return jsx(rosterHelper5, {
      head,
      turn,
      onPeople: who => {
        controlsSettings1.who = who;
        onChange("people");
      }
    });
  }
  if (value === "records") {
    return jsx(rosterHelper6, {
      head,
      turn
    });
  }
  return jsx(rosterHelper3, {
    head,
    turn,
    onCrew: crew => {
      controlsSettings1.crew = crew;
      onChange("crews");
    }
  });
}
function rosterHelper3(value) {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const values = [...app.roster, ...app.profile.customs];
  const [value2, setValue] = useState(() => values.some(record => record.id === controlsSettings1.who) ? controlsSettings1.who : app.roster[0].id);
  const [value3, setValue2] = useState(false);
  const [value4, setValue3] = useState(false);
  const focus = values.find(record => record.id === value2) ?? values[0];
  const ref = useRef(null);
  focusHelper11("select", {
    focus,
    padL: 934,
    padR: 546,
    padB: 326
  });
  const apply = who => {
    controlsSettings1.who = who;
    setValue(who);
  };
  const off = app.profile.customs.length >= appearanceLimit1;
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "locker",
      initial: sharedHelper1(focus.id),
      onBack: () => nav.back(),
      handle: current => {
        ref.current = current;
      },
      onFocus: value5 => {
        const value6 = sharedHelper2(value5);
        setValue3(value5 === "make");
        if (value6) {
          apply(value6);
        }
      },
      acts: [{
        a: "back",
        label: "Menu",
        run: () => nav.back()
      }, ...value.turn, {
        a: "confirm",
        label: value4 ? "Make one" : "Closer"
      }],
      children: [jsx(MenuSlab, {
        side: "l",
        w: 1010
      }), jsx(MenuSlab, {
        side: "r",
        w: 470
      }), value.head, jsx(sharedHelper3, {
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
      }), jsx(sharedHelper6, {
        c: focus,
        class: "side-sheet hot"
      }), jsx("div", {
        class: "foot-nick",
        style: cssVariables({
          "--c": athleteAccent(app.crews, focus)
        }),
        children: jsx(sharedHelper7, {
          c: focus
        })
      })]
    }), value3 && jsx(rosterHelper4, {
      c: focus,
      onBack: () => {
        setValue2(false);
        ref.current?.focus(sharedHelper1(controlsSettings1.who));
      },
      onTurn: value5 => {
        const value6 = values.indexOf(focus);
        apply(values[(value6 + value5 + values.length) % values.length].id);
      },
      onCrew: value.onCrew
    })]
  });
}
const rosterTable1 = [{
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
function rosterHelper4(value) {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const {
    c: record
  } = value;
  const value2 = record.id.startsWith("custom-");
  const [value3, setValue] = useState(false);
  const [value4, setValue2] = useState(0);
  focusHelper11("locker", {
    focus: record,
    clip: "idle_cool",
    padL: 820,
    padR: 546,
    ...rosterTable1[value4].to
  });
  const value5 = (value4 + 1) % rosterTable1.length;
  const apply = () => {
    app.audio.ui("toggle");
    setValue2(value5);
  };
  const {
    customs
  } = app.profile;
  const onClick = () => {
    const record2 = appearanceHelper6(record, customs);
    app.updateProfile({
      customs: [...customs, record2]
    });
    controlsSettings1.who = record2.id;
    nav.go({
      name: "creator",
      id: record2.id
    });
  };
  const onYes = () => {
    setValue(false);
    controlsSettings1.who = "";
    value.onBack();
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
      initial: value2 ? "edit" : "gym",
      onBack: value.onBack,
      style: cssVariables({
        "--c": athleteAccent(app.crews, record)
      }),
      acts: [{
        a: "back",
        label: "Everybody",
        run: value.onBack
      }, {
        a: "tabL",
        b: "tabR",
        label: "Next",
        run: () => {
          app.audio.ui("move");
          value.onTurn(-1);
        }
      }, {
        a: "tabR",
        label: "",
        quiet: true,
        run: () => {
          app.audio.ui("move");
          value.onTurn(1);
        }
      }, {
        a: "alt",
        label: rosterTable1[value5].hint,
        run: apply
      }, {
        a: "confirm",
        label: "Select"
      }],
      children: [jsx("button", {
        type: "button",
        tabIndex: -1,
        class: "close-body",
        "aria-label": rosterTable1[value5].hint,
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
        children: [value2 && jsx(MenuButton, {
          id: "edit",
          onClick: () => nav.go({
            name: "creator",
            id: record.id
          }),
          children: "Change"
        }), value2 && jsx(MenuButton, {
          id: "copy",
          off: customs.length >= appearanceLimit1,
          onClick,
          children: "Make a twin"
        }), jsx(MenuButton, {
          id: "gym",
          snd: "start",
          onClick: () => launchPractice(app, flow, record.id, app.courts[0].id),
          children: [jsx(iconsHelper1, {
            n: "ball"
          }), "Shoot around"]
        }), !value2 && jsx(MenuButton, {
          id: "crew",
          onClick: () => value.onCrew(record.crew),
          children: "The other two"
        }), value2 && jsx(MenuButton, {
          id: "drop",
          class: "m-btn bad",
          onClick: () => setValue(true),
          children: "Let go"
        })]
      }), jsx(sharedHelper6, {
        c: record,
        class: "side-sheet hot"
      })]
    }), value3 && jsx(ConfirmDialog, {
      title: `Goodbye, ${record.nick}?`,
      text: enabled ? "Playing for you in Afterhours. That run ends too." : "Nobody else has a picture of this face.",
      yes: "Let go",
      no: "Keep",
      onNo: () => setValue(false),
      onYes
    })]
  });
}
function rosterHelper5(value) {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const [value2, setValue] = useState(() => app.crews.some(record => record.id === controlsSettings1.crew) ? controlsSettings1.crew : app.crews[0].id);
  const value3 = app.crews.find(record => record.id === value2);
  const entry = app.courts.find(record => record.id === value3.court);
  const items = value3.members.map(item => app.character(item));
  const soon = [1, -1].flatMap(value4 => cycleSelection(app.crews, value3, value4).members).map(item => app.character(item));
  focusHelper11("podium", {
    winners: [items[1], items[0], items[2]],
    clip: "idle_cool",
    soon,
    padL: 620,
    padR: 440
  });
  return jsx(MenuFocusLayer, {
    class: "crews",
    initial: value2,
    onBack: () => nav.back(),
    style: cssVariables({
      "--edge": value3.colors.primary
    }),
    onFocus: crew => {
      if (app.crews.some(record => record.id === crew)) {
        controlsSettings1.crew = crew;
        setValue(crew);
      }
    },
    acts: [{
      a: "back",
      label: "Menu",
      run: () => nav.back()
    }, ...value.turn, {
      a: "confirm",
      label: "Meet them"
    }],
    children: [jsx("div", {
      class: "crews-shade"
    }), value.head, jsx(WordMenu, {
      class: "crews-list",
      look: true,
      size: 86,
      floor: .5,
      at: value2,
      items: app.crews.map(record => ({
        id: record.id,
        word: record.name
      })),
      onPick: value4 => value.onPeople(app.crews.find(record => record.id === value4).members[0])
    }), jsx("div", {
      class: "crews-court",
      children: [jsx(CourtPreviewImage, {
        c: entry
      }), jsx("b", {
        children: entry.name
      })]
    }, value2), jsx("div", {
      class: "crews-foot",
      style: cssVariables({
        "--c": value3.colors.primary
      }),
      children: [jsx("q", {
        children: value3.tagline
      }), jsx("ul", {
        children: items.map(entry2 => jsx("li", {
          children: [jsx("b", {
            children: entry2.nick
          }), entry2.name]
        }, entry2.id))
      })]
    }, `f${value2}`)]
  });
}
function rosterHelper6(value) {
  const {
    nav
  } = useGameUiContext();
  const app = useGameApp();
  const records = app.profile.records;
  const value2 = app.profile.circuit?.beaten.length ?? 0;
  const value3 = records.games - records.wins;
  const items = [{
    n: records.games,
    text: records.games ? `games. ${records.wins} won, ${value3 ? `${value3} we do not talk about` : "none lost"}.` : "games. Go outside."
  }, {
    n: records.points,
    text: "points, counting the lucky ones."
  }, {
    n: records.dunks,
    text: "dunks. The rims remember."
  }, {
    n: records.ankles,
    text: "people sat down without wanting to."
  }, {
    n: records.lightsOut,
    text: "specials you fired."
  }, {
    n: records.bestRun,
    text: "in a row, your best run."
  }, {
    n: value2,
    text: "of ten blocks lit in Afterhours."
  }];
  focusHelper11("title", {
    lit: true,
    padL: 1050
  });
  return jsx(MenuFocusLayer, {
    class: "numbers",
    onBack: () => nav.back(),
    acts: [{
      a: "back",
      label: "Menu",
      run: () => nav.back()
    }, ...value.turn],
    children: [jsx(MenuSlab, {
      side: "l",
      w: 1180
    }), value.head, jsx("ul", {
      class: classNames("numbers-list", !records.games && "none"),
      children: items.map(item => jsx("li", {
        children: [jsx("b", {
          children: jsx(AnimatedCount, {
            v: item.n,
            ms: 620
          })
        }), jsx("span", {
          children: item.text
        })]
      }, item.text))
    })]
  });
}

export { rosterHelper1, rosterHelper2 }
