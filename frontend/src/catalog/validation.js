// Appearance schema, validation and built-in checks. See issues 012.

import { dunks, emotes, tricks } from './moves.js'
import { clamp } from '../match/math.js'
import { ratingKeys } from './rules.js'
import { crews, perkIds, perks, roster } from './roster.js'
import { courts } from './courts.js'

const allowedValues = () => value => value;
const positions = allowedValues()(["GUARD", "WING", "BIG"]);
const hairStyles = allowedValues()(["bald", "buzz", "fade", "flattop", "afro", "puffs", "twists", "locs_long", "locs_up", "cornrows", "braids_long", "ponytail", "high_pony", "bun", "topknot", "space_buns", "mohawk", "frohawk", "curly", "bob", "undercut", "slick", "mullet", "spikes", "long", "shag"]);
const facialHairStyles = allowedValues()(["none", "stubble", "goatee", "beard", "full_beard", "mustache", "chinstrap", "muttonchops"]);
const eyeShapes = allowedValues()(["round", "almond", "narrow", "hooded", "wide"]);
const noseShapes = allowedValues()(["straight", "broad", "button", "hook", "flat"]);
const jawShapes = allowedValues()(["square", "round", "pointed", "long", "heavy"]);
const browShapes = allowedValues()(["straight", "arched", "thick", "thin", "angry", "slit"]);
const scarLocations = allowedValues()(["brow", "cheek", "chin", "nose"]);
const facePaintStyles = allowedValues()(["stripe", "cheeks", "half", "dots", "bolt"]);
const headShapes = allowedValues()(["ball", "oval", "tortoise", "onion", "pear", "stone", "pencil", "heart", "apple", "door", "bell", "chestnut", "bulb", "mask", "anvil", "petal", "block", "barrel", "fox", "slab", "kite", "dumpling", "candle", "thistle", "egg", "trunk", "shield", "drop", "cube"]);
const teethStyles = allowedValues()(["even", "gap", "chip"]);
const hairlines = allowedValues()(["soft", "round", "high", "peak", "sharp"]);
const shavePatterns = allowedValues()(["stripe", "slashes", "twin", "bolt", "steps", "arrow"]);
const accessoryShapes = allowedValues()(["pencil", "aerial", "feathers"]);
const hemShapes = allowedValues()(["level", "round", "slit"]);
const sleeveSeams = allowedValues()(["set", "raglan", "drop"]);
const topStyles = allowedValues()(["tank", "tee", "cutoff", "hoodie", "hoodie_sl", "crop", "longsleeve", "tank_over_tee", "vest", "track_jacket", "overalls"]);
const bottomStyles = allowedValues()(["shorts", "long_shorts", "short_shorts", "joggers", "tights_shorts", "cargo_shorts", "track_pants"]);
const shoeStyles = allowedValues()(["high", "mid", "low", "runner", "boot"]);
const uniformPatterns = allowedValues()(["solid", "sides", "hoops", "pinstripes", "chestband", "sash", "halves", "checker", "zigzag", "fade", "splatter", "waves", "flames", "leaves", "bolts", "tiles", "grid", "camo", "rays"]);
const headwear = allowedValues()(["headband", "durag", "bandana", "cap", "cap_back", "beanie", "bucket", "visor", "goggles_up", "goggles", "shades", "glasses", "round_glasses", "half_mask", "earrings", "headphones", "flower", "chain", "chain_heavy", "pendant", "scarf", "whistle", "towel", "wrist_l", "wrist_r", "wrists", "sleeve_l", "sleeve_r", "elbow_l", "elbow_r", "tape_l", "tape_r", "glove_l", "glove_r", "gloves", "watch", "bracelets", "waist_shirt", "apron", "tool_belt", "knee_l", "knee_r", "knees", "legsleeve_l", "legsleeve_r", "blade_r", "tattoo_l", "tattoo_r", "tattoo_neck"]);
const markPatterns = allowedValues()(["blade", "moons", "vine", "steps", "rays", "bolts", "floats", "shards"]);
const gloveStyles = allowedValues()(["padded", "dipped", "work", "holes"]);
const accessoryOptions = {
  earrings: allowedValues()(["stud", "hoop", "big", "cuff", "moon", "pepper", "bar", "leaf"]),
  pendant: allowedValues()(["medal", "token", "amber", "key", "crystal", "tooth"]),
  watch: allowedValues()(["sport", "square", "west", "diver"]),
  bracelets: allowedValues()(["rubber", "pass", "shore", "friends", "ward"]),
  gloves: gloveStyles,
  glove_l: gloveStyles,
  glove_r: gloveStyles,
  sleeve_l: markPatterns,
  sleeve_r: markPatterns,
  legsleeve_l: markPatterns,
  legsleeve_r: markPatterns,
  chain: ["sickle"],
  glasses: ["taped"],
  round_glasses: ["taped"],
  headphones: ["aerial"],
  apron: ["pepper"]
};
const secondaryAccessories = new Set(["tape_l", "tape_r", "towel"]);
const beltItems = allowedValues()(["keys", "spanner", "counter", "carabiner", "float", "chalk", "joystick", "postbag", "mallets", "tickets", "notebook", "spoon", "mug", "shears", "tag", "lamp", "kitetail", "chain", "label"]);
const pins = allowedValues()(["pass", "pins", "yarn", "rosette"]);
const signatureTricks = tricks.filter(item => item.dir === "signature").map(record => record.id);
// Allow up to 640 points across the ten rounded ratings and use the same total for the editor's remaining points.
const ratingBudget = 640;
// Clamp each finite custom rating to 15 through 95 inclusive before rounding it to thousandths and then to a whole point.
const ratingBounds = [15, 95];
// Define the ten required body fields and their inclusive slider and validation limits, with height in metres and the other values unitless.
const bodyBounds = {
  height: [1.62, 2.18],
  bulk: [0, 1],
  muscle: [0, 1],
  shoulders: [.85, 1.2],
  hips: [.85, 1.2],
  chest: [0, 1],
  belly: [0, 1],
  legs: [.94, 1.08],
  arms: [.94, 1.12],
  head: [.92, 1.12]
};
const proportionBounds = [.88, 1.15];
const featureBounds = [.7, 1.4];
// Set per-field limits in Unicode code points after normalization, with an early input guard at four times each limit in UTF-16 code units.
const textLimits = {
  name: 32,
  nick: 14,
  from: 32,
  bio: 220,
  quote: 120,
  jersey: 10,
  tape: 7
};
const maxAccessories = 8;
const maxMoles = 3;
const maxBodyMarks = 3;
const shoeModelCounts = {
  high: 3,
  mid: 2,
  low: 2,
  runner: 2,
  boot: 2
};
// Require the custom- prefix followed by 1 to 41 lowercase ASCII letters, digits or hyphens, with a letter or digit first.
const customIdPattern = /^custom-[a-z0-9][a-z0-9-]{0,40}$/;
const hexColorPattern = /^#[0-9a-f]{6}$/i;
const jerseyNumberPattern = /^\d{0,2}$/;
const namePattern = /^[\p{L}\p{M}\p{N} .,'’!?&+#-]*$/u;
const prosePattern = /^[\p{L}\p{M}\p{N}\p{P} $€£+=°]*$/u;
// Flag three consecutive Unicode marks or any default-ignorable code point even when the normalized text passes the field's character allowlist.
const invalidTextPattern = /\p{M}{3,}|\p{Default_Ignorable_Code_Point}/u;
const oneOf = value => value2 => value.find(item => item === value2);
// Clamp finite numbers, snap to the nearest step and round to three decimals, returning undefined for invalid optional values.
const numberInRange = (minimum, maximum, step = .001) => value => typeof value == "number" && Number.isFinite(value) ? Number((Math.round(clamp(value, minimum, maximum) / step) * step).toFixed(3)) || 0 : undefined;
const integerInRange = (first, second) => numberInRange(first, second, 1);
const colorValue = value => typeof value == "string" && hexColorPattern.test(value) ? value.toLowerCase() : undefined;
const booleanValue = value => typeof value == "boolean" ? value : undefined;
const eitherValue = (callback, callback2) => value => callback(value) ?? callback2(value);
const tupleValue = (...values) => values2 => {
  if (!Array.isArray(values2) || values2.length !== values.length) {
    return;
  }
  const items = values.map((callback, index) => callback(values2[index]));
  if (items.includes(undefined)) {
    return undefined;
  }
  return items;
};
const listValue = (first, second) => values => Array.isArray(values) ? values.slice(0, first).map(second).filter(item => item !== undefined) : undefined;
// Parse only schema fields present as own properties of the input, omit undefined results and drop the detail object if any required field is missing after parsing.
const objectValue = (fieldReaders, ...requiredFields) => value => {
  if (typeof value != "object" || value === null || Array.isArray(value)) {
    return;
  }
  const options2 = {};
  for (const item of Object.keys(fieldReaders)) {
    const value2 = Object.hasOwn(value, item) ? fieldReaders[item](value[item]) : undefined;
    if (value2 !== undefined) {
      options2[item] = value2;
    }
  }
  if (requiredFields.every(item2 => options2[item2] !== undefined)) {
    return options2;
  }
  return undefined;
};
// Uppercase tape and towel lettering, normalize to NFC and fold whitespace, silently omitting empty, disallowed or overlong text.
const normalizeText = input => {
  if (typeof input != "string" || input.length > textLimits.tape * 4) {
    return;
  }
  const normalizedText = input.toUpperCase().normalize("NFC").replace(/\s+/g, " ").trim();
  if (normalizedText && [...normalizedText].length <= textLimits.tape && namePattern.test(normalizedText) && !invalidTextPattern.test(normalizedText)) {
    return normalizedText;
  }
  return undefined;
};
// Read optional face details alongside the required features, clamping cheeks, eye spacing and ears to [-1, 1] and inspecting only the first three mole triples.
const faceSchema = {
  head: oneOf(headShapes),
  cheeks: numberInRange(-1, 1),
  eyeGap: numberInRange(-1, 1),
  ears: numberInRange(-1, 1),
  teeth: oneOf(teethStyles),
  moles: listValue(maxMoles, tupleValue(numberInRange(-6, 6), numberInRange(-1, 17), numberInRange(.08, .25)))
};
const hairSchema = {
  line: oneOf(hairlines),
  shave: oneOf(shavePatterns),
  beads: objectValue({
    color: colorValue,
    metal: booleanValue,
    every: integerInRange(1, 9)
  }, "color", "every"),
  tie: colorValue,
  wave: numberInRange(0, 1),
  laid: booleanValue,
  pin: oneOf(accessoryShapes)
};
const topSchema = objectValue({
  vee: booleanValue,
  hem: oneOf(hemShapes),
  long: numberInRange(-.05, .04),
  tail: numberInRange(0, .05),
  wide: numberInRange(.4, 1.6),
  arm: tupleValue(numberInRange(.6, 1.6), numberInRange(.5, 1.9)),
  hole: tupleValue(numberInRange(-.1, .06), numberInRange(0, .065)),
  tuck: eitherValue(value => value === true ? value : undefined, tupleValue(numberInRange(-3.142, 3.142), numberInRange(.2, .6))),
  rolled: booleanValue,
  seam: oneOf(sleeveSeams),
  edge: numberInRange(.5, 2),
  worn: booleanValue,
  low: booleanValue
});
const binaryChoice = value => value === 0 || value === 1 ? value : undefined;
const bottomSchema = objectValue({
  tug: tupleValue(binaryChoice, numberInRange(0, .025)),
  lace: eitherValue(oneOf(["bow"]), tupleValue(numberInRange(0, .11), numberInRange(0, .11))),
  snaps: booleanValue,
  open: tupleValue(numberInRange(0, .16), numberInRange(0, .16)),
  flap: binaryChoice,
  satin: booleanValue
});
const shoeSchema = {
  model: integerInRange(0, 2),
  lace2: colorValue,
  patch: colorValue,
  tape: colorValue,
  loose: integerInRange(0, 3),
  scuff: integerInRange(0, 6),
  slouch: numberInRange(0, 1),
  slip: numberInRange(0, .06)
};
// Read optional look details and inspect only the first three marks, keeping each mark if its on, kind, u and s fields all parse.
const accessorySchema = {
  nails: colorValue,
  tan: numberInRange(0, .9),
  marks: listValue(maxBodyMarks, objectValue({
    on: oneOf(["arm_l", "arm_r", "leg_l", "leg_r"]),
    kind: oneOf(["scar", "plaster"]),
    u: numberInRange(0, 1),
    s: numberInRange(.1, 1.9),
    a: numberInRange(-3.142, 3.142),
    len: numberInRange(.02, .1),
    color: colorValue
  }, "on", "kind", "u", "s")),
  carry: oneOf(beltItems),
  pinned: oneOf(pins)
};
// Keep the first 24 field errors in traversal order while validation continues through the remaining fields.
const maxValidationErrors = 24;
// Return a normalized definition or ordered field errors for one editor draft or saved custom, leaving duplicate and built-in ID checks to the roster loader.
function validateAthlete(input) {
  const errors = [];
  const addError = (first, second) => {
    if (errors.length < maxValidationErrors) {
      errors.push(`${first}: ${second}`);
    }
  };
  const readObject = (x, y, z) => {
    if (typeof x != "object" || x === null || Array.isArray(x)) {
      addError(y, "must be an object");
      return {};
    }
    const length = Object.keys(x).filter(item4 => !z.includes(item4)).length;
    if (length > 0) {
      addError(y, `has ${length} unknown field${length > 1 ? "s" : ""}`);
    }
    return x;
  };
  const readText = (values, value, value2, value3, {
    min: value4 = 1,
    upper: value5 = false
  } = {}) => {
    if (typeof values != "string") {
      addError(value, "must be text");
      return "";
    }
    if (values.length > value2 * 4) {
      addError(value, `is longer than ${value2} characters`);
      return "";
    }
    const value6 = (value5 ? values.toUpperCase() : values).normalize("NFC").replace(/\s+/g, " ").trim();
    const length = [...value6].length;
    if (length > value2) {
      addError(value, `is longer than ${value2} characters`);
    } else {
      if (length < value4) {
        addError(value, "is empty");
      }
    }
    if (!value3.test(value6) || invalidTextPattern.test(value6)) {
      addError(value, "has characters that are not allowed");
    }
    return value6;
  };
  const readNumber = (x, y, [value, value2]) => typeof x != "number" || !Number.isFinite(x) ? (addError(y, "must be a number"), value) : Math.round(clamp(x, value, value2) * 1e3) / 1e3 || 0;
  const readChoice = (x, y, z) => {
    const value = z.indexOf(x);
    if (value < 0) {
      addError(y, "is not one of the choices");
    }
    return z[Math.max(value, 0)];
  };
  const readColor = (first, second) => typeof first != "string" || !hexColorPattern.test(first) ? (addError(second, "must be a colour like #ff8a1f"), "#000000") : first.toLowerCase();
  const readBoolean = (first, second) => {
    if (typeof first != "boolean") {
      addError(second, "must be true or false");
    }
    return first === true;
  };
  const readPattern = (x, y, z, w) => typeof x == "string" && z.test(x) ? x : (addError(y, w), "");
  const optionalField = (x, y, z, callback) => x[y] === undefined ? {} : {
    [y]: callback(x[y], `${z}.${y}`)
  };
  const record = readObject(input, "baller", ["id", "name", "nick", "crew", "from", "pos", "bio", "quote", "stats", "perk", "hand", "release", "sigTrick", "sigDunk", "taunt", "voice", "body", "look"]);
  const id = readPattern(record.id, "id", customIdPattern, 'must be "custom-" and then up to 41 of a-z, 0-9 and dashes');
  const rawStats = readObject(record.stats, "stats", ratingKeys);
  const stats = {};
  let spent = 0;
  for (const ratingKey of ratingKeys) {
    stats[ratingKey] = Math.round(readNumber(rawStats[ratingKey], `stats.${ratingKey}`, ratingBounds));
    spent += stats[ratingKey];
  }
  if (spent > ratingBudget) {
    addError("stats", `add up to ${spent}, the budget is ${ratingBudget}`);
  }
  const rawBody = readObject(record.body, "body", Object.keys(bodyBounds));
  const body = {};
  for (const item of Object.keys(bodyBounds)) {
    body[item] = readNumber(rawBody[item], `body.${item}`, bodyBounds[item]);
  }
  const rawLook = readObject(record.look, "look", ["skin", "face", "hair", "facialHair", "top", "bottom", "shoes", "acc", ...Object.keys(accessorySchema)]);
  const rawFace = readObject(rawLook.face, "look.face", ["eyes", "eyeColor", "nose", "jaw", "brows", "lips", "freckles", "scar", "lines", "paint", "lipColor", ...Object.keys(faceSchema)]);
  const face = {
    eyes: readChoice(rawFace.eyes, "look.face.eyes", eyeShapes),
    eyeColor: readColor(rawFace.eyeColor, "look.face.eyeColor"),
    nose: readChoice(rawFace.nose, "look.face.nose", noseShapes),
    jaw: readChoice(rawFace.jaw, "look.face.jaw", jawShapes),
    brows: readChoice(rawFace.brows, "look.face.brows", browShapes),
    lips: readNumber(rawFace.lips, "look.face.lips", [0, 1]),
    ...optionalField(rawFace, "freckles", "look.face", readBoolean),
    ...optionalField(rawFace, "scar", "look.face", (first, second) => readChoice(first, second, scarLocations)),
    ...optionalField(rawFace, "lines", "look.face", (first, second) => readNumber(first, second, [0, 1])),
    ...optionalField(rawFace, "paint", "look.face", (first, second) => {
      const object = readObject(first, second, ["style", "color"]);
      return {
        style: readChoice(object.style, `${second}.style`, facePaintStyles),
        color: readColor(object.color, `${second}.color`)
      };
    }),
    ...optionalField(rawFace, "lipColor", "look.face", readColor),
    ...objectValue(faceSchema)(rawFace)
  };
  const rawHair = readObject(rawLook.hair, "look.hair", ["style", "color", "tips", ...Object.keys(hairSchema)]);
  const hair = {
    style: readChoice(rawHair.style, "look.hair.style", hairStyles),
    color: readColor(rawHair.color, "look.hair.color"),
    ...optionalField(rawHair, "tips", "look.hair", readColor),
    ...objectValue(hairSchema)(rawHair)
  };
  const readGarmentColorsAndPattern = (first, second) => ({
    base: readColor(first.base, `${second}.base`),
    trim: readColor(first.trim, `${second}.trim`),
    accent: readColor(first.accent, `${second}.accent`),
    pattern: readChoice(first.pattern, `${second}.pattern`, uniformPatterns),
    ...optionalField(first, "under", second, readColor)
  });
  const rawTop = readObject(rawLook.top, "look.top", ["type", "base", "trim", "accent", "pattern", "text", "number", "under", "cut"]);
  const top = {
    type: readChoice(rawTop.type, "look.top.type", topStyles),
    ...readGarmentColorsAndPattern(rawTop, "look.top"),
    ...optionalField(rawTop, "text", "look.top", (first, second) => readText(first, second, textLimits.jersey, namePattern, {
      min: 0,
      upper: true
    })),
    number: readPattern(rawTop.number, "look.top.number", jerseyNumberPattern, "must be up to two digits"),
    ...objectValue({
      cut: topSchema
    })(rawTop)
  };
  const rawBottom = readObject(rawLook.bottom, "look.bottom", ["type", "base", "trim", "accent", "pattern", "under", "wear"]);
  const bottom = {
    type: readChoice(rawBottom.type, "look.bottom.type", bottomStyles),
    ...readGarmentColorsAndPattern(rawBottom, "look.bottom"),
    ...objectValue({
      wear: bottomSchema
    })(rawBottom)
  };
  const rawShoes = readObject(rawLook.shoes, "look.shoes", ["type", "base", "sole", "accent", "sock", "sockH", ...Object.keys(shoeSchema)]);
  const shoes = {
    type: readChoice(rawShoes.type, "look.shoes.type", shoeStyles),
    base: readColor(rawShoes.base, "look.shoes.base"),
    sole: readColor(rawShoes.sole, "look.shoes.sole"),
    accent: readColor(rawShoes.accent, "look.shoes.accent"),
    sock: readColor(rawShoes.sock, "look.shoes.sock"),
    sockH: readNumber(rawShoes.sockH, "look.shoes.sockH", [0, 1]),
    ...objectValue(shoeSchema)(rawShoes)
  };
  const accessories = [];
  if (!Array.isArray(rawLook.acc)) {
    addError("look.acc", "must be a list");
  } else if (rawLook.acc.length > maxAccessories) {
    addError("look.acc", `holds more than ${maxAccessories} accessories`);
  } else {
    for (const [item2, item3] of rawLook.acc.entries()) {
      const text = `look.acc[${item2}]`;
      const event = readObject(item3, text, ["type", "color", "color2", "kind", "text"]);
      const type = readChoice(event.type, `${text}.type`, headwear);
      if (accessories.some(event2 => event2.type === type)) {
        addError(text, "is worn twice");
      }
      accessories.push({
        type,
        color: readColor(event.color, `${text}.color`),
        ...optionalField(event, "color2", text, readColor),
        ...objectValue({
          kind: oneOf(accessoryOptions[type] ?? []),
          text: secondaryAccessories.has(type) ? normalizeText : () => {}
        })(event)
      });
    }
  }
  const definition = {
    id,
    name: readText(record.name, "name", textLimits.name, namePattern),
    nick: readText(record.nick, "nick", textLimits.nick, namePattern, {
      upper: true
    }),
    crew: readChoice(record.crew, "crew", crews.map(record2 => record2.id)),
    from: readText(record.from, "from", textLimits.from, prosePattern, {
      min: 0
    }),
    pos: readChoice(record.pos, "pos", positions),
    bio: readText(record.bio, "bio", textLimits.bio, prosePattern, {
      min: 0
    }),
    quote: readText(record.quote, "quote", textLimits.quote, prosePattern, {
      min: 0
    }),
    stats,
    perk: readChoice(record.perk, "perk", perkIds),
    hand: readChoice(record.hand, "hand", ["R", "L"]),
    release: readNumber(record.release, "release", proportionBounds),
    sigTrick: readChoice(record.sigTrick, "sigTrick", signatureTricks),
    sigDunk: readChoice(record.sigDunk, "sigDunk", dunks.map(record2 => record2.id)),
    taunt: readChoice(record.taunt, "taunt", emotes.map(record2 => record2.id)),
    voice: readNumber(record.voice, "voice", featureBounds),
    body,
    look: {
      skin: readColor(rawLook.skin, "look.skin"),
      face,
      hair,
      facialHair: readChoice(rawLook.facialHair, "look.facialHair", facialHairStyles),
      top,
      bottom,
      shoes,
      acc: accessories,
      ...objectValue(accessorySchema)(rawLook)
    }
  };
  if (errors.length > 0) {
    return {
      ok: false,
      errors
    };
  }
  return {
    ok: true,
    def: definition
  };
}
// Seed a fresh draft with the supplied ID, ten ratings of 60 and a complete appearance before the creator randomizes individual sections.
function createCustomAthlete(id) {
  return {
    id,
    name: "New Face",
    nick: "WALK-ON",
    crew: "third-rail",
    from: "Two streets away",
    pos: "WING",
    bio: "Walked up during a time-out with a ball under one arm and asked who had next. Nobody did, so here we are.",
    quote: "I was only going to watch.",
    stats: {
      shoot: 60,
      deep: 60,
      handle: 60,
      dish: 60,
      dunk: 60,
      speed: 60,
      lock: 60,
      swat: 60,
      glass: 60,
      power: 60
    },
    perk: "cold_blooded",
    hand: "R",
    release: 1,
    sigTrick: "leash",
    sigDunk: "tomahawk",
    taunt: "brush",
    voice: 1,
    body: {
      height: 1.88,
      bulk: .42,
      muscle: .62,
      shoulders: 1.03,
      hips: .98,
      chest: 0,
      belly: 0,
      legs: 1.02,
      arms: 1.02,
      head: 1
    },
    look: {
      skin: "#a56c47",
      face: {
        eyes: "almond",
        eyeColor: "#4a2d1a",
        nose: "straight",
        jaw: "square",
        brows: "straight",
        lips: .55
      },
      hair: {
        style: "twists",
        color: "#2b201c"
      },
      facialHair: "none",
      top: {
        type: "tank_over_tee",
        base: "#f76f12",
        trim: "#f4efe6",
        accent: "#363a63",
        pattern: "sash",
        number: "10",
        under: "#f4efe6"
      },
      bottom: {
        type: "shorts",
        base: "#363a63",
        trim: "#4fc3ff",
        accent: "#4fc3ff",
        pattern: "sides"
      },
      shoes: {
        type: "high",
        base: "#f4efe6",
        sole: "#4fc3ff",
        accent: "#ff8a1f",
        sock: "#f4efe6",
        sockH: .45
      },
      acc: [{
        type: "headband",
        color: "#4fc3ff",
        color2: "#f4efe6"
      }, {
        type: "wrist_r",
        color: "#ff8a1f",
        color2: "#f4efe6"
      }]
    }
  };
}
// Freeze each object before descending into its values, skipping already frozen objects and preserving the identities of the built-in athletes, crews, courts and perks.
const freezeRecord = record => {
  if (typeof record == "object" && record !== null && !Object.isFrozen(record)) {
    Object.freeze(record);
    for (const item of Object.values(record)) {
      freezeRecord(item);
    }
  }
  return record;
};
freezeRecord([roster, crews, courts, perks]);

export { accessoryOptions, accessoryShapes, beltItems, bodyBounds, bottomStyles, browShapes, createCustomAthlete, eyeShapes, facePaintStyles, facialHairStyles, featureBounds, hairStyles, hairlines, headShapes, hemShapes, jawShapes, maxAccessories, noseShapes, pins, positions, proportionBounds, ratingBounds, ratingBudget, scarLocations, secondaryAccessories, shavePatterns, shoeModelCounts, shoeStyles, signatureTricks, sleeveSeams, teethStyles, textLimits, topStyles, uniformPatterns, validateAthlete }
