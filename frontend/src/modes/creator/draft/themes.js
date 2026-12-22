// Appearance presets, editor options, randomization and identities. See issues 103, 104.

import { hardwareColors } from './colors.js'
import { dunks } from '../../../catalog/moves.js'
import outfitPalettes from '../../../data/modes/creator/draft/themes/outfitPalettes.json' with {type:'json'}
import characterThemes from '../../../data/modes/creator/draft/themes/characterThemes.json' with {type:'json'}

const cutTemplates = {
  slim: {
    wide: .55,
    arm: [.8, .75],
    hem: "round"
  },
  plain: {
    wide: .9
  },
  roomy: {
    wide: 1.3,
    long: .01,
    arm: [1.25, 1.3],
    seam: "drop"
  },
  huge: {
    wide: 1.5,
    long: .02,
    arm: [1.4, 1.5],
    seam: "drop",
    hem: "slit"
  },
  tucked: {
    wide: .7,
    tuck: true
  },
  half: {
    wide: 1,
    tuck: [.25, .27]
  },
  slung: {
    wide: 1.1,
    tuck: [-1.2, .35],
    hem: "round"
  },
  rolled: {
    wide: .8,
    arm: [.85, 1],
    rolled: true
  },
  short: {
    wide: .75,
    long: -.035
  },
  tail: {
    wide: 1.1,
    tail: .034,
    hem: "round"
  },
  deep: {
    wide: .7,
    hole: [-.06, .04],
    hem: "round"
  }
};
const headPools = {
  her: ["oval", "onion", "heart", "chestnut", "mask", "petal", "fox", "kite", "egg", "drop"],
  thin: ["stone", "pencil", "door", "bulb", "slab", "candle", "thistle", "shield", "apple"],
  strong: ["stone", "door", "shield", "anvil", "cube", "pear", "slab"],
  heavy: ["ball", "bell", "barrel", "dumpling", "anvil", "cube"],
  old: ["tortoise", "trunk", "block", "thistle", "door", "pear"],
  young: ["apple", "bulb", "onion"]
};
const texturedHair = ["afro", "puffs", "twists", "locs_long", "locs_up", "cornrows", "braids_long", "flattop", "frohawk", "fade", "buzz", "high_pony", "topknot", "bun", "curly"];
const flowingHair = ["ponytail", "high_pony", "bun", "topknot", "space_buns", "mohawk", "curly", "bob", "undercut", "slick", "mullet", "spikes", "long", "shag", "buzz", "fade"];
const shortCuts = ["bald", "buzz", "fade", "flattop", "mohawk", "slick", "mullet", "spikes"];
const longCuts = ["puffs", "high_pony", "bun", "space_buns", "bob", "braids_long"];
const [goldMetal, silverMetal] = hardwareColors;
const chalkWhite = "#f4efe4";
const charcoal = "#2a2b37";
const firstNames = [["Remy", "Bix", "Marlo", "Sol", "Dov", "Abel", "Kofi", "Emil", "Lux", "Tomas", "Idris", "Jonah", "Kenji", "Osei"], ["Juno", "Cass", "Odile", "Tavi", "Noor", "Ines", "Petra", "Yuki", "Zadie", "Rosa", "Wren", "Imani", "Aoife", "Leila"]];
const familyNames = ["Okonjo", "Varga", "Lind", "Baptiste", "Moreau", "Quill", "Ferreira", "Haddad", "Achterberg", "Bello", "Castellan", "Drummond", "Ito", "Kaur", "Pellworm", "Santangelo", "Mensah", "Novak"];
const minimumDunkRating = Math.min(...dunks.map(item => item.need));

export { chalkWhite, characterThemes, charcoal, cutTemplates, familyNames, firstNames, flowingHair, goldMetal, headPools, longCuts, minimumDunkRating, outfitPalettes, shortCuts, silverMetal, texturedHair }
