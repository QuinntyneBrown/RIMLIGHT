// Rules, difficulty and court and athlete choices. See issues 100, 101, 105.

import { MenuFocusLayer, useGameApp, useGameUiContext, useMenuStage } from '../../ui/navigation/focus.js'
import { useMemo, useState } from 'preact/hooks'
import { activeRules } from './difficulty.js'
import { launchSetup, resolveCourtChoice } from './setup.js'
import { jsx } from 'preact/jsx-runtime'
import { Fragment } from 'preact'
import { InputGlyph, MenuButton } from '../../ui/shared/controls.js'
import { RulesPanel, describeRules } from './rules-panel.js'
import { MenuSlab } from '../../ui/shared/slab.js'
import { crewForAthlete } from '../../ui/shared/ratings.js'
import { classNames, cssVariables } from '../../ui/shared/styles.js'
import { CourtPreviewImage } from '../../ui/shared/court-preview.js'
import { MenuIcon } from '../../ui/shared/icons.js'
import { FittedMenuText } from '../../ui/shared/fitted.js'

// Preview the first court for Anywhere, save rule edits immediately and store both drafted trios and the unresolved court choice before launching a quick match.
function CourtSelection() {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const [focusedChoice, setFocusedChoice] = useState(flow.court);
  const [rules, setRules] = useState(() => activeRules(flow));
  const [rulesOpen, setRulesOpen] = useState(false);
  const focusedCourt = app.courts.find(record => record.id === focusedChoice) ?? null;
  useMenuStage("court", {
    court: focusedCourt?.id ?? app.courts[0].id,
    cast: flow.teams?.flat().map(value => app.character(value))
  });
  const launchMatch = court => {
    if (flow.teams) {
      flow.court = court;
      flow.rules = rules;
      flow.last = flow.teams;
      flow.save();
      app.audio.ui("start");
      launchSetup(app, flow, {
        mode: "quick",
        court: resolveCourtChoice(app, court),
        rules,
        home: flow.teams[0],
        away: flow.teams[1],
        humans: flow.humans
      });
    }
  };
  const saveRules = rules2 => {
    flow.rules = rules2;
    setRules(activeRules(flow));
    flow.save();
  };
  const openRules = () => {
    app.audio.ui("whoosh");
    setRulesOpen(true);
  };
  return jsx(Fragment, {
    children: [jsx(MenuFocusLayer, {
      class: "courts",
      name: "courts",
      initial: `c:${focusedChoice}`,
      onBack: () => nav.back(),
      acts: [{
        a: "back",
        label: "Back",
        run: () => nav.back()
      }, {
        a: "alt",
        label: "Rules",
        quiet: true,
        run: openRules
      }, {
        a: "confirm",
        label: "Tip off"
      }],
      onFocus: values => {
        if (values.startsWith("c:")) {
          setFocusedChoice(values.slice(2));
        }
      },
      children: [jsx(CourtStrip, {
        at: focusedChoice,
        onPick: launchMatch
      }), jsx(MenuButton, {
        id: "rules",
        class: "courts-rules",
        snd: "none",
        onClick: openRules,
        children: [jsx(InputGlyph, {
          a: "alt"
        }), describeRules(rules, flow.eases).map(children => jsx("span", {
          children
        }, children))]
      })]
    }), rulesOpen && jsx(MenuFocusLayer, {
      class: "drawer",
      initial: "target",
      onBack: () => setRulesOpen(false),
      acts: [{
        a: "back",
        label: "Done",
        run: () => {
          app.audio.ui("back");
          setRulesOpen(false);
        }
      }, {
        a: "left",
        b: "right",
        label: "Change"
      }],
      children: [jsx("div", {
        class: "drawer-shade",
        onClick: () => setRulesOpen(false)
      }), jsx(MenuSlab, {
        side: "r",
        w: 860,
        class: "drawer-slab",
        children: [jsx("h1", {
          class: "m-title",
          children: "Rules"
        }), jsx(RulesPanel, {
          rules,
          court: focusedCourt,
          onChange: saveRules,
          eases: flow.eases,
          onEase: eases => {
            flow.eases = eases;
            saveRules(rules);
          }
        })]
      })]
    })]
  });
}
// Show the focused venue’s details and house rule, append Anywhere after the venues and pass its random choice to the caller without drawing a court.
function CourtStrip(props) {
  const app = useGameApp();
  const courtsWithAnywhere = useMemo(() => [...app.courts, null], []);
  return jsx("div", {
    class: "fence",
    "data-wrap": "x",
    "data-look": true,
    children: courtsWithAnywhere.map(record => {
      const value = record?.id ?? "random";
      const matches = props.at === value;
      const entry = record && crewForAthlete(app.crews, {
        crew: record.crew
      });
      return jsx("button", {
        type: "button",
        tabIndex: -1,
        "data-f": `c:${value}`,
        "data-snd": "none",
        class: classNames("slice", matches && "open", !record && "any"),
        "aria-label": record?.name ?? "Anywhere",
        onClick: () => props.onPick(value),
        style: cssVariables(record ? {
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
          }) : jsx(MenuIcon, {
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
              style: cssVariables({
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
        }, value)]
      }, value);
    })
  });
}

export { CourtSelection, CourtStrip }
