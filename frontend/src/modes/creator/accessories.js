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
import { MenuIcon } from '../../ui/shared/icons.js'

// Cycle through Nothing and the available items in either direction and let a click equip the first item in an empty slot or open details for the equipped item.
function AccessoryRow(props) {
  const typesWithEmptySlot = [null, ...props.items];
  const selectedIndex = typesWithEmptySlot.indexOf(props.has?.type ?? null);
  const cycleAccessory = value => props.onChange(typesWithEmptySlot[(selectedIndex + value + typesWithEmptySlot.length) % typesWithEmptySlot.length]);
  return jsx(MenuButton, {
    id: props.id,
    class: "m-row m-opt",
    snd: props.has ? "confirm" : "none",
    onClick: () => props.has ? props.onOpen() : cycleAccessory(1),
    onNav: value => value === "left" ? (cycleAccessory(-1), true) : value === "right" ? (cycleAccessory(1), true) : false,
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
        onClick: value => {
          value.stopPropagation();
          cycleAccessory(-1);
        }
      }), jsx("b", {
        children: props.has ? optionLabel(props.has.type) : "Nothing"
      }, selectedIndex), jsx("i", {
        class: "m-arrow r",
        onClick: value => {
          value.stopPropagation();
          cycleAccessory(1);
        }
      })]
    })]
  });
}
// Offer variants and lettering where supported and display the primary color until the player sets a second color.
function AccessoryEditor(props) {
  const {
    of: accessory
  } = props;
  const kindOptions = accessoryKinds(accessory.type);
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
        children: optionLabel(accessory.type)
      }), !!kindOptions.length && jsx(VariantRow, {
        id: "kind",
        label: "Which",
        value: accessory.kind,
        list: kindOptions,
        onChange: value => props.onChange("kind", value2 => setOptionalField(value2, "kind", value))
      }), secondaryAccessories.has(accessory.type) && jsx(TextRow, {
        id: "tape",
        label: "Written on it",
        value: accessory.text,
        onClick: props.onText
      }), jsx(SwatchRow, {
        id: "c1",
        label: "Mostly",
        value: accessory.color,
        colors: fabricColors,
        onChange: value => props.onChange("color", value2 => {
          value2.color = value ?? fabricColors[0];
        })
      }), jsx(SwatchRow, {
        id: "c2",
        label: "A bit of",
        value: accessory.color2 ?? accessory.color,
        colors: fabricColors,
        onChange: value => props.onChange("color2", value2 => {
          value2.color2 = value ?? fabricColors[0];
        })
      }), jsx("div", {
        class: "m-rows-end",
        children: jsx(MenuButton, {
          id: "done",
          onClick: props.onClose,
          children: [jsx(MenuIcon, {
            n: "check"
          }), "That will do"]
        })
      })]
    })
  });
}

export { AccessoryEditor, AccessoryRow }
