// Editor history, validation and save controls. See issues 103, 104.

import { asOptions } from './draft/options.js'
import { beltItems, pins, textLimits } from '../../catalog/validation.js'

// Keep the eleven tabs in wraparound order from Body through Name and use their values as keys for section rolls.
const creatorSections = [{
  v: "body",
  label: "Body"
}, {
  v: "skin",
  label: "Skin"
}, {
  v: "face",
  label: "Face"
}, {
  v: "hair",
  label: "Hair"
}, {
  v: "top",
  label: "Top"
}, {
  v: "bottom",
  label: "Bottoms"
}, {
  v: "shoes",
  label: "Shoes"
}, {
  v: "extras",
  label: "Extras"
}, {
  v: "skills",
  label: "Skills"
}, {
  v: "moves",
  label: "Moves"
}, {
  v: "name",
  label: "Name"
}];
// Give each section a default focus target, which Hair overrides with the tile for the draft’s current style.
const firstField = {
  body: "height",
  skin: "skin",
  face: "head",
  hair: "hair",
  top: "type",
  bottom: "type",
  shoes: "type",
  extras: "x:head",
  skills: "kind",
  moves: "perk",
  name: "nick"
};
const faceFocusFields = new Set(["skin", "lines", "freckles", "moles", "scar", "paint", "paintc", "x:head", "x:eyes", "x:ears", "x:neck"]);
// Frame the feet for Shoes and the face for Face, Hair, non-crew Name fields and selected Skin or Extras controls, leaving other views to the stage.
const previewRegion = (section, field) => section === "shoes" ? "feet" : section === "face" || section === "hair" || section === "name" && field !== "crew" || faceFocusFields.has(field) ? "face" : undefined;
const noAccessory = {
  v: undefined,
  label: "Nothing"
};
const beltChoices = [noAccessory, ...asOptions(beltItems, {
  counter: "Click counter",
  chalk: "Chalk bag",
  postbag: "Mail bag",
  spoon: "Wooden spoon",
  mug: "Tin mug",
  kitetail: "Kite tail",
  chain: "Wallet chain",
  label: "A sticker"
})];
const pinChoices = [noAccessory, ...asOptions(pins, {
  pass: "A pass"
})];
// Set the input mode and length limit for each field, uppercase nicknames and lettering, and allow empty jersey numbers, chest text and tape labels.
const textPrompts = {
  nick: {
    title: "What do they shout?",
    max: textLimits.nick,
    kind: "name",
    upper: true
  },
  name: {
    title: "The name on the door",
    max: textLimits.name,
    kind: "name"
  },
  from: {
    title: "From where?",
    max: textLimits.from,
    kind: "name"
  },
  quote: {
    title: "Last words before tip-off",
    max: textLimits.quote,
    kind: "line"
  },
  bio: {
    title: "What people tell each other",
    max: textLimits.bio,
    kind: "line"
  },
  number: {
    title: "Number",
    max: 2,
    kind: "number",
    empty: true
  },
  text: {
    title: "Across the chest",
    max: textLimits.jersey,
    kind: "name",
    upper: true,
    empty: true
  },
  tape: {
    title: "In marker",
    max: textLimits.tape,
    kind: "name",
    upper: true,
    empty: true
  }
};

export { beltChoices, creatorSections, firstField, pinChoices, previewRegion, textPrompts }
