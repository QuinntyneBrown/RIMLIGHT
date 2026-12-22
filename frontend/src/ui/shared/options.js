// Pause menu, settings and subpages. See issues 095, 019.

import { useGameUiContext } from '../navigation/focus.js'
import { jsx } from 'preact/jsx-runtime'
import { MenuButton } from './controls.js'
import { classNames, cssVariables } from './styles.js'
import { useRef } from 'preact/hooks'

// Advance one choice per click or direction, clamp at the ends when wrapping is disabled and emit the stored value only when the index changes.
function OptionRow(props) {
  const {
    app
  } = useGameUiContext();
  const selectedIndex = Math.max(0, props.options.findIndex(item => item.v === props.value));
  const stepSelection = value => {
    if (props.off) {
      app.audio.ui("error");
      return;
    }
    const length = props.options.length;
    const value2 = props.wrap === false ? Math.min(length - 1, Math.max(0, selectedIndex + value)) : (selectedIndex + value + length) % length;
    if (value2 !== selectedIndex) {
      app.audio.ui("toggle");
      props.onChange(props.options[value2].v);
    }
  };
  return jsx(MenuButton, {
    id: props.id,
    class: classNames("m-row m-opt", props.off && "is-off"),
    snd: "none",
    onClick: () => stepSelection(1),
    onNav: value => value === "left" ? (stepSelection(-1), true) : value === "right" ? (stepSelection(1), true) : false,
    children: [jsx("span", {
      class: "m-opt-k",
      children: [props.label, props.note && jsx("small", {
        children: props.note
      })]
    }), jsx("span", {
      class: "m-opt-v",
      children: [jsx("i", {
        class: "m-arrow l",
        onClick: value => {
          value.stopPropagation();
          stepSelection(-1);
        }
      }), jsx("b", {
        children: props.options[selectedIndex].label
      }, selectedIndex), jsx("i", {
        class: "m-arrow r"
      })]
    })]
  });
}
const toggleOptions = [{
  v: false,
  label: "Off"
}, {
  v: true,
  label: "On"
}];
// Snap pointer and navigation input to steps from the minimum, double the step on repeat and apply any cap before comparing the value rounded to four decimal places.
function SliderRow(props) {
  const {
    app
  } = useGameUiContext();
  const trackRef = useRef(null);
  const latestPropsRef = useRef(props);
  latestPropsRef.current = props;
  const commitSliderValue = (first, second = false) => {
    const entry = latestPropsRef.current;
    const minValue = Math.min(entry.max, Math.max(entry.min, Math.round((first - entry.min) / entry.step) * entry.step + entry.min));
    const value = Number(Math.min(minValue, entry.cap ?? entry.max).toFixed(4));
    if (value === entry.value) {
      if (minValue > value && !second) {
        app.audio.ui("error");
      }
      return;
    }
    if (!second) {
      app.audio.ui("move");
    }
    entry.onChange(value);
  };
  const updateFromPointer = event => {
    const boundingClientRect = trackRef.current.getBoundingClientRect();
    commitSliderValue(props.min + (event.clientX - boundingClientRect.left) / boundingClientRect.width * (props.max - props.min), event.type === "pointermove");
  };
  const positionFraction = (props.value - props.min) / (props.max - props.min);
  return jsx(MenuButton, {
    id: props.id,
    class: classNames("m-row m-range", props.class),
    snd: "none",
    onClick: () => {},
    onNav: (first, second) => first !== "left" && first !== "right" ? false : (commitSliderValue(latestPropsRef.current.value + (first === "left" ? -1 : 1) * props.step * (second.repeat ? 2 : 1)), true),
    children: [jsx("span", {
      class: "m-opt-k",
      children: [props.label, props.note && jsx("small", {
        children: props.note
      })]
    }), jsx("span", {
      class: "m-track",
      ref: trackRef,
      style: cssVariables({
        "--k": positionFraction
      }),
      onPointerDown: value => {
        value.currentTarget.setPointerCapture(value.pointerId);
        updateFromPointer(value);
      },
      onPointerMove: input => {
        if (input.buttons) {
          updateFromPointer(input);
        }
      },
      children: jsx("i", {})
    }), jsx("span", {
      class: "m-range-v rl-num",
      children: props.show ? props.show(props.value) : props.value
    })]
  });
}

export { OptionRow, SliderRow, toggleOptions }
