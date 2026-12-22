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

// Show the focused block’s challenge or lock hint, skip automatic focus 1500 ms after lighting if the player moved focus or chose Start over, and clear only the circuit and remembered court on confirmation.
function CityMap() {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const circuit = app.profile.circuit;
  const newlyLitCourtRef = useRef(flow.lit);
  const menuRef = useRef(null);
  const focusTimerRef = useRef(0);
  const suppressAutoFocusRef = useRef(false);
  const [focusedCourtId, setFocusedCourtId] = useState(flow.circuitCourt ?? (circuit ? suggestedBlock(circuit) : "deepend"));
  const [isResetPromptOpen, setResetPromptOpen] = useState(false);
  const [lossQuote, setLossQuote] = useState(flow.say);
  useMenuStage("none");
  useEffect(() => {
    flow.lit = null;
    flow.say = null;
    if (!circuit) {
      nav.replace({
        name: "circuitStart"
      });
    }
    return () => clearTimeout(focusTimerRef.current);
  }, []);
  if (!circuit) {
    return jsx("div", {
      class: "circuit"
    });
  }
  const focusedCourt = app.courts.find(record => record.id === focusedCourtId);
  const defendingCrew = crewForAthlete(app.crews, {
    crew: focusedCourt.crew
  });
  const isOpen = blockOpen(circuit, focusedCourtId);
  const isBeaten = isLit(circuit, focusedCourtId);
  const challengeRules = blockRules(circuit, focusedCourtId);
  const tryVisitCourt = court => {
    if (!blockOpen(circuit, court)) {
      app.audio.ui("error");
      return;
    }
    app.audio.ui("confirm");
    nav.go({
      name: "block",
      court
    });
  };
  const mapMenuActions = [{
    a: "back",
    label: "Menu",
    run: () => nav.back()
  }, {
    a: "alt2",
    label: "Start over",
    run: () => {
      suppressAutoFocusRef.current = true;
      setResetPromptOpen(true);
    }
  }, ...(mayRecruit(app, circuit, focusedCourtId) ? [{
    a: "alt",
    label: "Recruit",
    run: () => nav.go({
      name: "recruit",
      court: focusedCourtId
    })
  }] : []), {
    a: "confirm",
    label: isOpen ? isBeaten ? "Run it back" : "Walk over" : "No power"
  }];
  const crewQuote = lossQuote ?? (isBeaten ? blockStories[focusedCourtId].bow : isOpen ? defendingCrew.tagline : null);
  const scheduleNextBlockFocus = () => {
    focusTimerRef.current = window.setTimeout(() => {
      if (!suppressAutoFocusRef.current) {
        menuRef.current?.focus(`b:${suggestedBlock(circuit)}`);
      }
    }, nextBlockDelayMs);
  };
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "circuit",
      initial: `b:${focusedCourtId}`,
      acts: mapMenuActions,
      onBack: () => nav.back(),
      handle: current => {
        menuRef.current = current;
        current.focus(`b:${focusedCourtId}`);
      },
      onFocus: values => {
        const value = values.slice(2);
        if (value !== focusedCourtId) {
          suppressAutoFocusRef.current = true;
          setFocusedCourtId(value);
          setLossQuote(null);
          flow.circuitCourt = value;
        }
      },
      children: [jsx(CityCanvas, {
        lit: circuit.beaten,
        fresh: newlyLitCourtRef.current,
        onLit: scheduleNextBlockFocus,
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
            onClick: () => tryVisitCourt(record.id),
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
            "--c": defendingCrew.colors.primary
          }),
          children: [jsx("p", {
            class: "block-state",
            children: isBeaten ? "Power on" : isOpen ? "Dark" : "Dark, and no line out here yet"
          }), jsx("div", {
            class: "block-crew",
            children: jsx(FittedMenuText, {
              text: defendingCrew.name,
              max: 132,
              width: 440
            })
          }), jsx("div", {
            class: "block-faces",
            children: (isOpen ? opposingLineup(app, circuit, focusedCourtId) : defendingCrew.members).map(item => jsx(AthletePortrait, {
              c: app.character(item),
              class: isOpen ? "" : "dim"
            }, item))
          }), crewQuote && jsx("q", {
            class: "block-say",
            children: crewQuote
          }), jsx("h3", {
            children: focusedCourt.name
          }), jsx("p", {
            class: "m-copy",
            children: [focusedCourt.time, ". ", focusedCourt.place, "."]
          }), jsx("p", {
            class: "m-copy",
            children: isOpen ? jsx(Fragment, {
              children: ["First to ", challengeRules.target, ". ", difficultyNames[challengeRules.difficulty], " crew. ", jsx("b", {
                children: [focusedCourt.rule.name, ":"]
              }), " ", focusedCourt.rule.text]
            }) : lockExplanation(app.courts, focusedCourtId)
          })]
        }, focusedCourtId), jsx("div", {
          class: "block-squad",
          children: [circuit.active.map(item => jsx(AthletePortrait, {
            c: app.character(item)
          }, item)), jsx("span", {
            children: [circuit.beaten.length, " of 10 lit"]
          })]
        })]
      })]
    }), isResetPromptOpen && jsx(ConfirmDialog, {
      title: "Everything off?",
      text: "Ten blocks go dark and your crew goes home. There is no way back to this city.",
      yes: "Pull the plug",
      no: "Leave it on",
      onNo: () => setResetPromptOpen(false),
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
// Name all three courts in the preceding tier for the two-win hint, or explain that The Crown needs all nine other blocks lit.
function lockExplanation(courts2, court) {
  const tierIndex = blockTier(court);
  if (tierIndex === 3) {
    return "The top floor only opens when the other nine are lit.";
  }
  const previousTierNames = blockTiers[tierIndex - 1].map(item => courts2.find(record => record.id === item).name);
  return `Win two of these first: ${previousTierNames.slice(0, -1).join(", ")} or ${previousTierNames.at(-1)}.`;
}

export { CityMap }
