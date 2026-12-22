// Appearance presets, editor options, randomization and identities. See issues 103, 104.

import { asOptions, setOptionalField } from './options.js'
import { accessoryOptions } from '../../../catalog/validation.js'
import accessorySlots from '../../../data/modes/creator/draft/accessories/accessorySlots.json' with {type:'json'}

const neckwear = new Set(["towel", "whistle", "pendant", "scarf"]);
const hasAccessory = (look, ...value) => look.acc.some(event => value.includes(event.type));
const fitCollar = look => {
  if (look.top.cut) {
    setOptionalField(look.top.cut, "low", look.acc.some(event => neckwear.has(event.type)));
  }
};
function chooseAccessory(type, previous, look) {
  const values = accessoryOptions[type] ?? [];
  const event = {
    color: look.top.accent,
    color2: look.top.trim,
    ...previous,
    type
  };
  setOptionalField(event, "kind", values.find(item => item === previous?.kind) ?? (values.length > 1 ? values[0] : undefined));
  return event;
}
const accessoryLabels = {
  big: "Big rings",
  moon: "Moons",
  leaf: "Leaves",
  bar: "Bars",
  west: "Desert",
  holes: "Airy",
  pass: "Day pass",
  friends: "Friendship",
  ward: "Night ward",
  sickle: "With a moon",
  aerial: "With an antenna"
};
const accessoryKinds = type => {
  const values = accessoryOptions[type] ?? [];
  return [...(values.length === 1 ? [{
    v: undefined,
    label: "Plain"
  }] : []), ...asOptions(values, accessoryLabels)];
};

export { accessoryKinds, accessorySlots, chooseAccessory, fitCollar, hasAccessory }
