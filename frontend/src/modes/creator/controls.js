// Creator controls and appearance details. See issues 103.

import { useGameUiContext } from '../../ui/navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'
import { MenuButton } from '../../ui/shared/controls.js'
import { classNames, cssVariables } from '../../ui/shared/styles.js'
import { OptionRow, SliderRow } from '../../ui/shared/options.js'
import { asOptions } from './draft/options.js'

function SwatchRow(props) {
  const {
    app
  } = useGameUiContext();
  const value = props.value && !props.colors.includes(props.value) ? [props.value] : [];
  const values = [...(props.none ? [undefined] : []), ...value, ...props.colors];
  const maxValue = Math.max(0, values.indexOf(props.value));
  const apply = value2 => {
    const value3 = (value2 + values.length) % values.length;
    if (value3 !== maxValue) {
      app.audio.ui("move");
      props.onChange(values[value3]);
    }
  };
  return jsx(MenuButton, {
    id: props.id,
    class: "m-row m-swatches",
    snd: "none",
    onClick: () => {},
    onNav: value2 => value2 === "left" ? (apply(maxValue - 1), true) : value2 === "right" ? (apply(maxValue + 1), true) : false,
    children: [jsx("span", {
      class: "m-opt-k",
      children: props.label
    }), jsx("span", {
      class: "m-glass",
      style: cssVariables({
        "--n": values.length
      }),
      children: values.map((item, index) => jsx("i", {
        class: classNames(!item && "none", index === maxValue && "on"),
        style: item ? cssVariables({
          "--g": item
        }) : undefined,
        onClick: value2 => {
          value2.stopPropagation();
          apply(index);
        }
      }, item ?? "none"))
    })]
  });
}
// Map values such as Shot and Voice to uppercase labels in equal intervals, adding a small tolerance at boundaries and keeping the maximum in the last interval.
const rangeCaption = (value, [min, max], words) => words[Math.min(words.length - 1, Math.floor((value - min) / (max - min) * words.length + 1e-6))].toUpperCase();
const RowGroup = props => jsx("h3", {
  class: "row-group",
  children: props.children
});
// Match presets by their JSON representation, label unmatched values “As it comes” and clone the selected preset before applying it.
function VariantRow(props) {
  const serializedValue = JSON.stringify(props.value);
  const selectedIndex = props.list.findIndex(item => JSON.stringify(item.v) === serializedValue);
  const indexedOptions = props.list.map((item, index) => ({
    v: index,
    label: item.label
  }));
  return jsx(OptionRow, {
    id: props.id,
    label: props.label,
    value: selectedIndex,
    options: selectedIndex < 0 ? [{
      v: -1,
      label: "As it comes"
    }, ...indexedOptions] : indexedOptions,
    onChange: value => {
      if (value >= 0) {
        props.onChange(structuredClone(props.list[value].v));
      }
    }
  });
}
function NamedRange(props) {
  const {
    range: [min, max],
    words,
    least
  } = props;
  return jsx(SliderRow, {
    id: props.id,
    label: props.label,
    class: "spoken",
    value: props.value,
    min,
    max,
    step: (max - min) / 20,
    show: value => least && value <= min ? least.toUpperCase() : rangeCaption(value, props.range, words),
    onChange: props.onChange
  });
}
function OptionGrid(props) {
  return jsx("div", {
    class: "pegs",
    style: cssVariables({
      "--cols": props.cols
    }),
    "data-keep": `${props.id}:${props.value}`,
    children: props.items.map(item => jsx(MenuButton, {
      id: `${props.id}:${item.v}`,
      class: classNames("peg", item.v === props.value && "on"),
      snd: "pick",
      onClick: () => props.onPick(item.v),
      children: item.label
    }, item.v))
  });
}
function TextRow(props) {
  return jsx(MenuButton, {
    id: props.id,
    class: "m-row m-line",
    onClick: props.onClick,
    children: [jsx("span", {
      class: "m-opt-k",
      children: props.label
    }), jsx("span", {
      class: classNames("m-line-v", !props.value && "none"),
      children: props.value || "Nothing"
    })]
  });
}
const booleanChoices = (off, on) => [{
  v: false,
  label: off
}, {
  v: true,
  label: on
}];
const indexedChoices = (...items) => items.map((label, index) => ({
  v: index,
  label
}));
const nullableChoices = (label, options2, names) => [{
  v: undefined,
  label
}, ...asOptions(options2, names)];

export { NamedRange, OptionGrid, RowGroup, SwatchRow, TextRow, VariantRow, booleanChoices, indexedChoices, nullableChoices, rangeCaption }
