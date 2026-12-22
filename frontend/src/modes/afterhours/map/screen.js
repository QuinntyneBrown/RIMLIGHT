// City map, challenge, recruitment and ending. See issues 107, 108.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../../ui/navigation/focus.js'
import { useEffect, useRef, useState } from 'preact/hooks'
import { blockOpen, blockRules, blockTier, blockTiers, isLit, suggestedBlock } from './tiers.js'
import { jsx } from 'preact/jsx-runtime'
import { crewForAthlete } from '../../../ui/shared/ratings.js'
import { mayRecruit, opposingLineup } from '../challenge.js'
import { blockStories } from '../stories.js'
import { CityCanvas, mapSidebarWidth, nextBlockDelayMs } from './canvas.js'
import { Fragment } from 'preact'
import { classNames, cssVariables } from '../../../ui/shared/styles.js'
import { blockPositions, buildingLift } from './layout.js'
import { MenuSlab } from '../../../ui/shared/slab.js'
import { FittedMenuText } from '../../../ui/shared/fitted.js'
import { AthletePortrait } from '../../../ui/shared/athletes.js'
import { difficultyNames } from '../../../catalog/rules.js'
import { ConfirmDialog } from '../../../ui/shared/confirmation.js'

function CityMap() {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const circuit = app.profile.circuit;
  const ref = useRef(flow.lit);
  const ref2 = useRef(null);
  const ref3 = useRef(0);
  const ref4 = useRef(false);
  const [court, setValue] = useState(flow.circuitCourt ?? (circuit ? suggestedBlock(circuit) : "deepend"));
  const [value, setValue2] = useState(false);
  const [value2, setValue3] = useState(flow.say);
  useMenuStage("none");
  useEffect(() => {
    flow.lit = null;
    flow.say = null;
    if (!circuit) {
      nav.replace({
        name: "circuitStart"
      });
    }
    return () => clearTimeout(ref3.current);
  }, []);
  if (!circuit) {
    return jsx("div", {
      class: "circuit"
    });
  }
  const entry = app.courts.find(record => record.id === court);
  const entry2 = crewForAthlete(app.crews, {
    crew: entry.crew
  });
  const value3 = blockOpen(circuit, court);
  const value4 = isLit(circuit, court);
  const rules = blockRules(circuit, court);
  const apply = court2 => {
    if (!blockOpen(circuit, court2)) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("confirm");
    nav.go({
      name: "block",
      court: court2
    });
  };
  const acts = [{
    a: "back",
    label: "Menu",
    run: () => nav.back()
  }, {
    a: "alt2",
    label: "Start over",
    run: () => {
      ref4.current = true;
      setValue2(true);
    }
  }, ...(mayRecruit(app, circuit, court) ? [{
    a: "alt",
    label: "Recruit",
    run: () => nav.go({
      name: "recruit",
      court
    })
  }] : []), {
    a: "confirm",
    label: value3 ? value4 ? "Run it back" : "Walk over" : "No power"
  }];
  const children = value2 ?? (value4 ? blockStories[court].bow : value3 ? entry2.tagline : null);
  const onLit = () => {
    ref3.current = window.setTimeout(() => {
      if (!ref4.current) {
        ref2.current?.focus(`b:${suggestedBlock(circuit)}`);
      }
    }, nextBlockDelayMs);
  };
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "circuit",
      initial: `b:${court}`,
      acts,
      onBack: () => nav.back(),
      handle: current => {
        ref2.current = current;
        current.focus(`b:${court}`);
      },
      onFocus: values => {
        const value5 = values.slice(2);
        if (value5 !== court) {
          ref4.current = true;
          setValue(value5);
          setValue3(null);
          flow.circuitCourt = value5;
        }
      },
      children: [jsx(CityCanvas, {
        lit: circuit.beaten,
        fresh: ref.current,
        onLit,
        children: jsx("div", {
          class: "city-pins",
          "data-look": true,
          children: app.courts.map(record => jsx("button", {
            type: "button",
            tabIndex: -1,
            "data-f": `b:${record.id}`,
            "data-snd": "none",
            class: classNames("pin", isLit(circuit, record.id) && "lit", !blockOpen(circuit, record.id) && "shut"),
            "aria-disabled": blockOpen(circuit, record.id) ? undefined : "true",
            style: cssVariables({
              "--x": blockPositions[record.id].x,
              "--y": blockPositions[record.id].y,
              "--lift": buildingLift(record.id)
            }),
            onClick: () => apply(record.id),
            children: [jsx("i", {}), jsx("b", {
              children: record.name
            })]
          }, record.id))
        })
      }), jsx("div", {
        class: "city-foot"
      }), jsx(MenuSlab, {
        side: "r",
        w: mapSidebarWidth,
        children: [jsx("div", {
          class: "block",
          style: cssVariables({
            "--c": entry2.colors.primary
          }),
          children: [jsx("p", {
            class: "block-state",
            children: value4 ? "Power on" : value3 ? "Dark" : "Dark, and no line out here yet"
          }), jsx("div", {
            class: "block-crew",
            children: jsx(FittedMenuText, {
              text: entry2.name,
              max: 132,
              width: 440
            })
          }), jsx("div", {
            class: "block-faces",
            children: (value3 ? opposingLineup(app, circuit, court) : entry2.members).map(item => jsx(AthletePortrait, {
              c: app.character(item),
              class: value3 ? "" : "dim"
            }, item))
          }), children && jsx("q", {
            class: "block-say",
            children
          }), jsx("h3", {
            children: entry.name
          }), jsx("p", {
            class: "m-copy",
            children: [entry.time, ". ", entry.place, "."]
          }), jsx("p", {
            class: "m-copy",
            children: value3 ? jsx(Fragment, {
              children: ["First to ", rules.target, ". ", difficultyNames[rules.difficulty], " crew. ", jsx("b", {
                children: [entry.rule.name, ":"]
              }), " ", entry.rule.text]
            }) : lockExplanation(app.courts, court)
          })]
        }, court), jsx("div", {
          class: "block-squad",
          children: [circuit.active.map(item => jsx(AthletePortrait, {
            c: app.character(item)
          }, item)), jsx("span", {
            children: [circuit.beaten.length, " of 10 lit"]
          })]
        })]
      })]
    }), value && jsx(ConfirmDialog, {
      title: "Everything off?",
      text: "Ten blocks go dark and your crew goes home. There is no way back to this city.",
      yes: "Pull the plug",
      no: "Leave it on",
      onNo: () => setValue2(false),
      onYes: () => {
        app.updateProfile({
          circuit: null
        });
        flow.circuitCourt = null;
        nav.replace({
          name: "circuitStart"
        });
      }
    })]
  });
}
function lockExplanation(courts2, court) {
  const value = blockTier(court);
  if (value === 3) {
    return "The top floor only opens when the other nine are lit.";
  }
  const values = blockTiers[value - 1].map(item => courts2.find(record => record.id === item).name);
  return `Win two of these first: ${values.slice(0, -1).join(", ")} or ${values.at(-1)}.`;
}

export { CityMap }
