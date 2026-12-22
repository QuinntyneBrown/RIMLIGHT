// Rules, difficulty and court and athlete choices. See issues 100, 101, 105.

import { difficultyNames } from '../../catalog/rules.js'
import { jsx } from 'preact/jsx-runtime'
import { OptionRow, toggleOptions } from '../../ui/shared/options.js'
import { MenuButton } from '../../ui/shared/controls.js'
import { streetRules } from './rules.js'

// Supply the adaptive CPU option label, its explanation in the drawer and the shorter line in the rules summary.
const adaptiveChoice = {
  label: "Your level",
  note: "Tougher when you win, kinder when you lose.",
  line: "CPU at your level"
};
// Describe the four fixed CPU settings in the same order as the difficulty selector, from Rookie to Nightmare.
const difficultyHints = ["Leaves you open. Says sorry.", "Plays the way your cousin does.", "Has done this for money.", "Read your mind on the way here."];
// List the target and clock first, add lines for winner's ball and any disabled specials or house rule, then show the CPU setting.
function describeRules(rules, adaptive = false) {
  return [`First to ${rules.target}${rules.winByTwo ? ", by two" : ""}`, rules.shotClock ? `${rules.shotClock} second clock` : "No clock", ...(rules.makeItTakeIt ? ["Winner's ball"] : []), ...(rules.lightsOut ? [] : ["No specials"]), ...(rules.houseRule ? [] : ["No house rule"]), adaptive ? adaptiveChoice.line : `${difficultyNames[Math.max(0, Math.round(rules.difficulty))]} CPU`];
}
// Merge each control change into the current rules and, on reset, enable adaptive CPU play where available before sending a fresh copy of the street defaults.
function RulesPanel(props) {
  const {
    rules
  } = props;
  const adaptiveCpu = !!props.onEase && !!props.eases;
  const patchRules = value => props.onChange({
    ...rules,
    ...value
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
      onChange: target => patchRules({
        target
      })
    }), jsx(OptionRow, {
      id: "two",
      label: "Win by two",
      value: rules.winByTwo,
      options: toggleOptions,
      onChange: winByTwo => patchRules({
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
      onChange: shotClock => patchRules({
        shotClock
      })
    }), jsx(OptionRow, {
      id: "keep",
      label: "Winner's ball",
      note: "Score and you keep it.",
      value: rules.makeItTakeIt,
      options: toggleOptions,
      onChange: makeItTakeIt => patchRules({
        makeItTakeIt
      })
    }), jsx(OptionRow, {
      id: "lights",
      label: "Specials",
      note: "Fill the tube, fire one of five.",
      value: rules.lightsOut,
      options: toggleOptions,
      onChange: lightsOut => patchRules({
        lightsOut
      })
    }), jsx(OptionRow, {
      id: "house",
      label: "House rule",
      note: props.court ? `${props.court.rule.name}. ${props.court.rule.text}` : "Whatever the court says.",
      value: rules.houseRule,
      options: toggleOptions,
      onChange: houseRule2 => patchRules({
        houseRule: houseRule2
      })
    }), jsx(OptionRow, {
      id: "cpu",
      label: "CPU",
      note: adaptiveCpu ? adaptiveChoice.note : difficultyHints[rules.difficulty],
      value: adaptiveCpu ? "auto" : rules.difficulty,
      options: [...(props.onEase ? [{
        v: "auto",
        label: adaptiveChoice.label
      }] : []), ...difficultyNames.map((label, index) => ({
        v: index,
        label
      }))],
      onChange: difficulty => {
        props.onEase?.(difficulty === "auto");
        if (difficulty !== "auto") {
          patchRules({
            difficulty
          });
        }
      }
    }), jsx("div", {
      class: "m-rows-end",
      children: jsx(MenuButton, {
        id: "street",
        snd: "toggle",
        onClick: () => {
          props.onEase?.(true);
          props.onChange({
            ...streetRules
          });
        },
        children: "Back to street rules"
      })
    })]
  });
}

export { RulesPanel, describeRules }
