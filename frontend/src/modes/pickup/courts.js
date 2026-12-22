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

function CourtSelection() {
  const {
    nav,
    flow
  } = useGameUiContext();
  const app = useGameApp();
  const [at, setValue] = useState(flow.court);
  const [rules, setValue2] = useState(() => activeRules(flow));
  const [value, setValue3] = useState(false);
  const court = app.courts.find(record => record.id === at) ?? null;
  useMenuStage("court", {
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
      launchSetup(app, flow, {
        mode: "quick",
        court: resolveCourtChoice(app, court2),
        rules,
        home: flow.teams[0],
        away: flow.teams[1],
        humans: flow.humans
      });
    }
  };
  const onChange = rules2 => {
    flow.rules = rules2;
    setValue2(activeRules(flow));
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
      children: [jsx(CourtStrip, {
        at,
        onPick
      }), jsx(MenuButton, {
        id: "rules",
        class: "courts-rules",
        snd: "none",
        onClick: apply,
        children: [jsx(InputGlyph, {
          a: "alt"
        }), describeRules(rules, flow.eases).map(children => jsx("span", {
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
        }), jsx(RulesPanel, {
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
function CourtStrip(props) {
  const app = useGameApp();
  const items = useMemo(() => [...app.courts, null], []);
  return jsx("div", {
    class: "fence",
    "data-wrap": "x",
    "data-look": true,
    children: items.map(record => {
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
