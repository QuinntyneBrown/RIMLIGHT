// Rules, difficulty and court and athlete choices. See issues 100, 101, 105.

import { difficultyNames } from '../../catalog/rules.js'
import { jsx } from 'preact/jsx-runtime'
import { OptionRow, toggleOptions } from '../../ui/shared/options.js'
import { MenuButton } from '../../ui/shared/controls.js'
import { streetRules } from './rules.js'

const adaptiveChoice = {
  label: "Your level",
  note: "Tougher when you win, kinder when you lose.",
  line: "CPU at your level"
};
const difficultyHints = ["Leaves you open. Says sorry.", "Plays the way your cousin does.", "Has done this for money.", "Read your mind on the way here."];
function describeRules(rules, adaptive = false) {
  return [`First to ${rules.target}${rules.winByTwo ? ", by two" : ""}`, rules.shotClock ? `${rules.shotClock} second clock` : "No clock", ...(rules.makeItTakeIt ? ["Winner's ball"] : []), ...(rules.lightsOut ? [] : ["No specials"]), ...(rules.houseRule ? [] : ["No house rule"]), adaptive ? adaptiveChoice.line : `${difficultyNames[Math.max(0, Math.round(rules.difficulty))]} CPU`];
}
function RulesPanel(props) {
  const {
    rules
  } = props;
  const value = !!props.onEase && !!props.eases;
  const apply = value2 => props.onChange({
    ...rules,
    ...value2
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
      options: toggleOptions,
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
      options: toggleOptions,
      onChange: makeItTakeIt => apply({
        makeItTakeIt
      })
    }), jsx(OptionRow, {
      id: "lights",
      label: "Specials",
      note: "Fill the tube, fire one of five.",
      value: rules.lightsOut,
      options: toggleOptions,
      onChange: lightsOut => apply({
        lightsOut
      })
    }), jsx(OptionRow, {
      id: "house",
      label: "House rule",
      note: props.court ? `${props.court.rule.name}. ${props.court.rule.text}` : "Whatever the court says.",
      value: rules.houseRule,
      options: toggleOptions,
      onChange: houseRule2 => apply({
        houseRule: houseRule2
      })
    }), jsx(OptionRow, {
      id: "cpu",
      label: "CPU",
      note: value ? adaptiveChoice.note : difficultyHints[rules.difficulty],
      value: value ? "auto" : rules.difficulty,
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
          apply({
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
