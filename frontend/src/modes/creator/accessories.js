// Editor history, validation and save controls. See issues 103, 104.

import { jsx } from 'preact/jsx-runtime'
import { MenuButton } from '../../ui/shared/controls.js'
import { Fragment } from 'preact'
import { classNames } from '../../ui/shared/styles.js'
import { optionLabel, setOptionalField } from './draft/options.js'
import { accessoryKinds } from './draft/accessories.js'
import { MenuFocusLayer } from '../../ui/navigation/focus.js'
import { SwatchRow, TextRow, VariantRow } from './controls.js'
import { secondaryAccessories } from '../../catalog/validation.js'
import { fabricColors } from './draft/colors.js'
import { iconsHelper1 } from '../../ui/icons.js'

function AccessoryRow(props) {
  const values = [null, ...props.items];
  const value = values.indexOf(props.has?.type ?? null);
  const apply = value2 => props.onChange(values[(value + value2 + values.length) % values.length]);
  return jsx(MenuButton, {
    id: props.id,
    class: "m-row m-opt",
    snd: props.has ? "confirm" : "none",
    onClick: () => props.has ? props.onOpen() : apply(1),
    onNav: value2 => value2 === "left" ? (apply(-1), true) : value2 === "right" ? (apply(1), true) : false,
    children: [jsx("span", {
      class: "m-opt-k",
      children: props.label
    }), jsx("span", {
      class: "extra-c",
      children: props.has && jsx(Fragment, {
        children: [jsx("i", {
          style: {
            background: props.has.color
          }
        }), jsx("i", {
          style: {
            background: props.has.color2 ?? props.has.color
          }
        })]
      })
    }), jsx("span", {
      class: classNames("m-opt-v", !props.has && "none"),
      children: [jsx("i", {
        class: "m-arrow l",
        onClick: value2 => {
          value2.stopPropagation();
          apply(-1);
        }
      }), jsx("b", {
        children: props.has ? optionLabel(props.has.type) : "Nothing"
      }, value), jsx("i", {
        class: "m-arrow r",
        onClick: value2 => {
          value2.stopPropagation();
          apply(1);
        }
      })]
    })]
  });
}
function AccessoryEditor(props) {
  const {
    of
  } = props;
  const list = accessoryKinds(of.type);
  return jsx(MenuFocusLayer, {
    class: "creator-sub",
    initial: "c1",
    onBack: props.onClose,
    acts: [{
      a: "back",
      label: "Done",
      run: props.onClose
    }, {
      a: "left",
      b: "right",
      label: "Change"
    }],
    children: jsx("div", {
      class: "m-rows creator-rows",
      children: [jsx("h2", {
        children: optionLabel(of.type)
      }), !!list.length && jsx(VariantRow, {
        id: "kind",
        label: "Which",
        value: of.kind,
        list,
        onChange: value => props.onChange("kind", value2 => setOptionalField(value2, "kind", value))
      }), secondaryAccessories.has(of.type) && jsx(TextRow, {
        id: "tape",
        label: "Written on it",
        value: of.text,
        onClick: props.onText
      }), jsx(SwatchRow, {
        id: "c1",
        label: "Mostly",
        value: of.color,
        colors: fabricColors,
        onChange: value => props.onChange("color", value2 => {
          value2.color = value ?? fabricColors[0];
        })
      }), jsx(SwatchRow, {
        id: "c2",
        label: "A bit of",
        value: of.color2 ?? of.color,
        colors: fabricColors,
        onChange: value => props.onChange("color2", value2 => {
          value2.color2 = value ?? fabricColors[0];
        })
      }), jsx("div", {
        class: "m-rows-end",
        children: jsx(MenuButton, {
          id: "done",
          onClick: props.onClose,
          children: [jsx(iconsHelper1, {
            n: "check"
          }), "That will do"]
        })
      })]
    })
  });
}

export { AccessoryEditor, AccessoryRow }
