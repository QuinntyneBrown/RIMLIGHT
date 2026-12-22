// Rules, difficulty and court and athlete choices. See issues 100, 101, 105.

import { difficultyNames } from '../../catalog/rules.js'
import { jsx } from 'preact/jsx-runtime'
import { OptionRow, pauseHelper1, pauseHelper2, pauseHelper3, pauseHelper5, pauseHelper8, pauseHelper9, pauseTable1 } from '../pause.js'
import { optionsHelper10, optionsHelper4, optionsHelper7, optionsSettings1 } from '../../profile/options.js'
import { MenuFocusLayer, focusHelper12, useGameApp, useGameUiContext } from '../navigation/focus.js'
import { useMemo, useRef, useState } from 'preact/hooks'
import { Fragment } from 'preact'
import { MenuSlab, sharedHelper1, sharedHelper2, sharedHelper3, sharedHelper6, sharedHelper7, sharedHelper9 } from '../shared.js'
import { CourtPreviewImage, FittedMenuText } from '../loading.js'
import { iconsHelper1 } from '../icons.js'

const rulesSettings1 = {
  label: "Your level",
  note: "Tougher when you win, kinder when you lose.",
  line: "CPU at your level"
};
const rulesTable1 = ["Leaves you open. Says sorry.", "Plays the way your cousin does.", "Has done this for money.", "Read your mind on the way here."];
function rulesHelper1(rules, second = false) {
  return [`First to ${rules.target}${rules.winByTwo ? ", by two" : ""}`, rules.shotClock ? `${rules.shotClock} second clock` : "No clock", ...(rules.makeItTakeIt ? ["Winner's ball"] : []), ...(rules.lightsOut ? [] : ["No specials"]), ...(rules.houseRule ? [] : ["No house rule"]), second ? rulesSettings1.line : `${difficultyNames[Math.max(0, Math.round(rules.difficulty))]} CPU`];
}
function rulesHelper2(value) {
  const {
    rules
  } = value;
  const value2 = !!value.onEase && !!value.eases;
  const apply = value3 => value.onChange({
    ...rules,
    ...value3
  });
  return jsx("div", {
    class: "m-rows",
    "data-wrap": "y",
    "data-scroll": true,
    children: [jsx(OptionRow, {
      id: "target",
      label: "First to",
      value: rules.target,
      options: [11, 15, 21].map(item => ({
        v: item,
        label: String(item)
      })),
      onChange: target => apply({
        target
      })
    }), jsx(OptionRow, {
      id: "two",
      label: "Win by two",
      value: rules.winByTwo,
      options: pauseTable1,
      onChange: winByTwo => apply({
        winByTwo
      })
    }), jsx(OptionRow, {
      id: "clock",
      label: "Shot clock",
      value: rules.shotClock,
      options: [0, 12, 20, 30].map(item => ({
        v: item,
        label: item ? `${item} sec` : "Off"
      })),
      onChange: shotClock => apply({
        shotClock
      })
    }), jsx(OptionRow, {
      id: "keep",
      label: "Winner's ball",
      note: "Score and you keep it.",
      value: rules.makeItTakeIt,
      options: pauseTable1,
      onChange: makeItTakeIt => apply({
        makeItTakeIt
      })
    }), jsx(OptionRow, {
      id: "lights",
      label: "Specials",
      note: "Fill the tube, fire one of five.",
      value: rules.lightsOut,
      options: pauseTable1,
      onChange: lightsOut => apply({
        lightsOut
      })
    }), jsx(OptionRow, {
      id: "house",
      label: "House rule",
      note: value.court ? `${value.court.rule.name}. ${value.court.rule.text}` : "Whatever the court says.",
      value: rules.houseRule,
      options: pauseTable1,
      onChange: houseRule2 => apply({
        houseRule: houseRule2
      })
    }), jsx(OptionRow, {
      id: "cpu",
      label: "CPU",
      note: value2 ? rulesSettings1.note : rulesTable1[rules.difficulty],
      value: value2 ? "auto" : rules.difficulty,
      options: [...(value.onEase ? [{
        v: "auto",
        label: rulesSettings1.label
      }] : []), ...difficultyNames.map((label, index) => ({
        v: index,
        label
      }))],
      onChange: difficulty => {
        value.onEase?.(difficulty === "auto");
        if (difficulty !== "auto") {
          apply({
            difficulty
          });
        }
      }
    }), jsx("div", {
      class: "m-rows-end",
      children: jsx(pauseHelper5, {
        id: "street",
        snd: "toggle",
        onClick: () => {
          value.onEase?.(true);
          value.onChange({
            ...optionsSettings1
          });
        },
        children: "Back to street rules"
      })
    })]
  });
}
function rulesHelper3() {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const [at, setValue] = useState(flow.court);
  const [rules, setValue2] = useState(() => optionsHelper4(flow));
  const [value, setValue3] = useState(false);
  const court = app.courts.find(record => record.id === at) ?? null;
  focusHelper12("court", {
    court: court?.id ?? app.courts[0].id,
    cast: flow.teams?.flat().map(value2 => app.character(value2))
  });
  const onPick = court2 => {
    if (flow.teams) {
      flow.court = court2;
      flow.rules = rules;
      flow.last = flow.teams;
      flow.save();
      app.audio.ui("start");
      optionsHelper7(app, flow, {
        mode: "quick",
        court: optionsHelper10(app, court2),
        rules,
        home: flow.teams[0],
        away: flow.teams[1],
        humans: flow.humans
      });
    }
  };
  const onChange = rules2 => {
    flow.rules = rules2;
    setValue2(optionsHelper4(flow));
    flow.save();
  };
  const apply = () => {
    app.audio.ui("whoosh");
    setValue3(true);
  };
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "courts",
      name: "courts",
      initial: `c:${at}`,
      onBack: () => nav.back(),
      acts: [{
        a: "back",
        label: "Back",
        run: () => nav.back()
      }, {
        a: "alt",
        label: "Rules",
        quiet: true,
        run: apply
      }, {
        a: "confirm",
        label: "Tip off"
      }],
      onFocus: values => {
        if (values.startsWith("c:")) {
          setValue(values.slice(2));
        }
      },
      children: [jsx(rulesHelper4, {
        at,
        onPick
      }), jsx(pauseHelper5, {
        id: "rules",
        class: "courts-rules",
        snd: "none",
        onClick: apply,
        children: [jsx(pauseHelper3, {
          a: "alt"
        }), rulesHelper1(rules, flow.eases).map(children => jsx("span", {
          children
        }, children))]
      })]
    }), value && jsx(MenuFocusLayer, {
      class: "drawer",
      initial: "target",
      onBack: () => setValue3(false),
      acts: [{
        a: "back",
        label: "Done",
        run: () => {
          app.audio.ui("back");
          setValue3(false);
        }
      }, {
        a: "left",
        b: "right",
        label: "Change"
      }],
      children: [jsx("div", {
        class: "drawer-shade",
        onClick: () => setValue3(false)
      }), jsx(MenuSlab, {
        side: "r",
        w: 860,
        class: "drawer-slab",
        children: [jsx("h1", {
          class: "m-title",
          children: "Rules"
        }), jsx(rulesHelper2, {
          rules,
          court,
          onChange,
          eases: flow.eases,
          onEase: eases => {
            flow.eases = eases;
            onChange(rules);
          }
        })]
      })]
    })]
  });
}
function rulesHelper4(value) {
  const app = useGameApp();
  const items = useMemo(() => [...app.courts, null], []);
  return jsx("div", {
    class: "fence",
    "data-wrap": "x",
    "data-look": true,
    children: items.map(record => {
      const value2 = record?.id ?? "random";
      const matches = value.at === value2;
      const entry = record && pauseHelper8(app.crews, {
        crew: record.crew
      });
      return jsx("button", {
        type: "button",
        tabIndex: -1,
        "data-f": `c:${value2}`,
        "data-snd": "none",
        class: pauseHelper1("slice", matches && "open", !record && "any"),
        "aria-label": record?.name ?? "Anywhere",
        onClick: () => value.onPick(value2),
        style: pauseHelper2(record ? {
          "--a": record.palette.a,
          "--ink-c": record.palette.ink
        } : {
          "--a": "#b9b3ab",
          "--ink-c": "#13121c"
        }),
        children: [jsx("span", {
          class: "slice-in",
          children: [record ? jsx(CourtPreviewImage, {
            c: record
          }) : jsx(iconsHelper1, {
            n: "dice"
          }), jsx("b", {
            class: "slice-side",
            children: record?.name ?? "Anywhere"
          })]
        }), matches && jsx("span", {
          class: "slice-card",
          children: record ? jsx(Fragment, {
            children: [jsx("span", {
              class: "slice-when",
              children: [record.time, jsx("i", {
                children: record.place
              })]
            }), jsx(FittedMenuText, {
              class: "slice-name",
              text: record.name,
              max: 158,
              width: 760
            }), jsx("span", {
              class: "slice-blurb",
              children: record.blurb
            }), jsx("span", {
              class: "slice-rule",
              children: [jsx("b", {
                children: record.rule.name
              }), record.rule.text]
            }), jsx("span", {
              class: "slice-crew",
              style: pauseHelper2({
                "--c": entry?.colors.primary ?? "#fff"
              }),
              children: ["Home of ", jsx("b", {
                children: entry?.name
              })]
            })]
          }) : jsx(Fragment, {
            children: [jsx(FittedMenuText, {
              class: "slice-name",
              text: "Anywhere",
              max: 158,
              width: 760
            }), jsx("span", {
              class: "slice-blurb",
              children: "Get in the van. Nobody tells you where until the doors open. Do not ask about the van."
            })]
          })
        }, value2)]
      }, value2);
    })
  });
}
function rulesHelper5(value) {
  const app = useGameApp();
  const items = useMemo(() => [...app.roster, ...app.profile.customs], []);
  const record = items.find(record2 => record2.id === value.start) ?? items[0];
  const [value2, setValue] = useState(record.id);
  const ref = useRef(null);
  const value3 = items.find(record2 => record2.id === value2) ?? record;
  focusHelper12("select", {
    focus: value3,
    padL: 934,
    padR: 546,
    padB: 326
  });
  const onPick = record2 => {
    if ((value.taken?.(record2.id) ?? null) !== null) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("pick");
    value.onPick(record2);
  };
  const apply = value4 => {
    const value5 = sharedHelper9(app.crews, value3, value4, () => true);
    if (value5 && ref.current?.focus(sharedHelper1(value5))) {
      app.audio.ui("move");
    }
  };
  const apply2 = () => {
    const values = items.filter(record2 => (value.taken?.(record2.id) ?? null) === null);
    onPick(values[Math.floor(Math.random() * values.length)]);
  };
  return jsx(MenuFocusLayer, {
    class: "draft over",
    initial: sharedHelper1(record.id),
    onBack: value.onBack,
    handle: current => {
      ref.current = current;
    },
    onFocus: value4 => {
      const value5 = sharedHelper2(value4);
      if (value5) {
        setValue(value5);
      }
    },
    style: pauseHelper2({
      "--edge": value.tone === "cold" ? "var(--cold)" : "var(--hot)"
    }),
    data: {
      tone: value.tone ?? "hot"
    },
    acts: [{
      a: "back",
      label: "Back",
      run: value.onBack
    }, {
      a: "info",
      label: "",
      quiet: true,
      run: apply2
    }, {
      a: "tabL",
      label: "",
      quiet: true,
      run: () => apply(-1)
    }, {
      a: "tabR",
      label: "Next crew",
      run: () => apply(1)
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
      children: value.title
    }), jsx(sharedHelper3, {
      class: "pickone-wall",
      crews: app.crews,
      customs: app.profile.customs,
      taken: value.taken,
      onPick
    }), jsx("div", {
      class: "draft-deals",
      children: jsx(pauseHelper5, {
        id: "lucky",
        snd: "none",
        onClick: apply2,
        children: [jsx(pauseHelper3, {
          a: "info"
        }), "Surprise me"]
      })
    }), jsx(sharedHelper6, {
      c: value3,
      class: `side-sheet ${value.tone ?? "hot"}`
    }), jsx("div", {
      class: "foot-nick",
      style: pauseHelper2({
        "--c": pauseHelper9(app.crews, value3)
      }),
      children: jsx(sharedHelper7, {
        c: value3
      })
    })]
  });
}

export { rulesHelper1, rulesHelper2, rulesHelper3, rulesHelper4, rulesHelper5 }
