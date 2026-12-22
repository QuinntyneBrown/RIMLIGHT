// Appearance presets, editor options, randomization and identities. See issues 103, 104.

import { ratingKeys } from '../catalog/rules.js'
import { crews, perkIds, roster } from '../catalog/roster.js'
import { accessoryOptions, browShapes, createCustomAthlete, eyeShapes, facePaintStyles, hairStyles, hairlines, jawShapes, noseShapes, ratingBounds, scarLocations, shavePatterns, shoeModelCounts, signatureTricks } from '../catalog/validation.js'
import { dunks, emotes } from '../catalog/moves.js'
import { clamp, randomIndex, randomRange, randomUnit } from '../match/math.js'
import appearanceSettings1 from '../data/locker/appearance/appearanceSettings1.json' with {type:'json'}
import appearanceTable7 from '../data/locker/appearance/appearanceTable7.json' with {type:'json'}
import appearanceTable18 from '../data/locker/appearance/appearanceTable18.json' with {type:'json'}
import appearanceTable19 from '../data/locker/appearance/appearanceTable19.json' with {type:'json'}

const appearanceLimit1 = 12;
const appearanceTable1 = ["#f6d9c3", "#efc7a8", "#e3b08a", "#d69a70", "#c4855a", "#b37248", "#a56c47", "#8f5a3a", "#814e35", "#6f412b", "#5c3524", "#4a2a1d"];
const appearanceTable2 = ["#17120f", "#2b201c", "#45301f", "#6b4426", "#95602f", "#c08a3e", "#e0b866", "#efe0bd", "#b8b4ae", "#f4efe6", "#a63a22", "#ee3e2c", "#ff9e1c", "#d3ee2c", "#25a65c", "#14b4c2", "#1f70e4", "#7b41f0", "#ff62a8"];
const appearanceTable3 = ["#3a2416", "#4a2d1a", "#6b4a24", "#8a7a3a", "#4f7a4a", "#3f7a94", "#6f8fb0", "#8a8f98"];
const appearanceTable4 = ["#9c2f3a", "#c2404f", "#e0607a", "#7a2036", "#5a2a5a", "#2a1a24"];
const appearanceTable5 = ["#fdf8f2", "#fbe9cc", "#a9b0ba", "#5b6070", "#2a2b37", "#15141c", "#642a40", "#c3202c", "#ee3e2c", "#f76f12", "#ff9e1c", "#ffcf33", "#d3ee2c", "#25a65c", "#11a684", "#2edcb6", "#14b4c2", "#4fc3ff", "#1f70e4", "#285084", "#363a63", "#63379a", "#7b41f0", "#ff62a8", "#f73c85", "#cb7d3a"];
const appearanceTable6 = ["#ffcf33", "#cfd6df", "#cb7d3a", "#2a2b37"];
const appearanceText1 = "#f3c9a0";
const appearanceHelper1 = values => appearanceSettings1[values] ?? values[0].toUpperCase() + values.slice(1).replace(/_/g, " ");
const appearanceHelper2 = (items, second = {}) => items.map(item => ({
  v: item,
  label: second[item] ?? appearanceHelper1(item)
}));
const appearanceHelper3 = (x, y, z) => {
  if (z === undefined || z === false) {
    delete x[y];
  } else {
    x[y] = z;
  }
};
const appearanceHelper4 = (...value) => Object.fromEntries(ratingKeys.map((item, index) => [item, value[index]]));
const appearanceTable8 = [{
  label: "Shooter",
  pos: "WING",
  stats: appearanceHelper4(88, 90, 76, 68, 40, 74, 66, 40, 50, 48)
}, {
  label: "Handler",
  pos: "GUARD",
  stats: appearanceHelper4(70, 62, 94, 86, 52, 88, 64, 34, 42, 48)
}, {
  label: "Flyer",
  pos: "WING",
  stats: appearanceHelper4(62, 44, 78, 58, 92, 88, 58, 50, 54, 56)
}, {
  label: "Stopper",
  pos: "GUARD",
  stats: appearanceHelper4(54, 50, 56, 60, 50, 76, 95, 80, 61, 58)
}, {
  label: "Wall",
  pos: "BIG",
  stats: appearanceHelper4(50, 26, 40, 52, 86, 46, 62, 90, 94, 94)
}, {
  label: "A bit of all",
  pos: "WING",
  stats: appearanceHelper4(64, 64, 64, 64, 64, 64, 64, 64, 64, 64)
}];
const appearanceHelper5 = () => `custom-${Math.random().toString(36).slice(2, 10)}`;
function appearanceHelper6(first, second) {
  const value = first.nick.replace(/ \d+$/, "").slice(0, 11).trim();
  let result = 2;
  for (; second.some(item => item.nick === `${value} ${result}`);) {
    result++;
  }
  return {
    ...structuredClone(first),
    id: appearanceHelper5(),
    nick: `${value} ${result}`
  };
}
const appearanceResult1 = crews.filter(record => record.id !== "kilowatt").map(record => ({
  v: record.id,
  label: record.name
}));
const appearanceHelper7 = value => ratingKeys.reduce((first, second) => first + value[second], 0);
const appearanceTable9 = [{
  k: "height",
  label: "Height"
}, {
  k: "bulk",
  label: "Weight"
}, {
  k: "muscle",
  label: "Muscle"
}, {
  k: "shoulders",
  label: "Shoulders"
}, {
  k: "chest",
  label: "Chest"
}, {
  k: "belly",
  label: "Belly"
}, {
  k: "hips",
  label: "Hips"
}, {
  k: "arms",
  label: "Arms"
}, {
  k: "legs",
  label: "Legs"
}, {
  k: "head",
  label: "Head"
}];
const appearanceObject1 = new Set(["tank_over_tee", "vest", "overalls"]);
const appearanceTable10 = ["worn", "wide", "long", "vee", "hem", "tail", "tuck"];
const appearanceSettings2 = {
  tank: [...appearanceTable10, "hole"],
  cutoff: [...appearanceTable10, "hole"],
  tee: [...appearanceTable10, "arm", "rolled", "seam"],
  longsleeve: [...appearanceTable10, "arm", "seam"],
  tank_over_tee: [...appearanceTable10, "hole", "arm", "rolled"],
  crop: ["worn", "wide", "long", "vee", "arm", "rolled", "seam"],
  hoodie: ["worn", "wide", "long", "arm", "seam"],
  hoodie_sl: ["worn", "wide", "long", "hole"],
  track_jacket: ["wide", "long", "arm", "seam"],
  vest: ["long", "hole", "arm", "rolled"],
  overalls: ["arm", "rolled"]
};
const appearanceObject2 = new Set(["longsleeve", "hoodie", "track_jacket"]);
const appearanceObject3 = new Set(["buzz", "fade", "flattop", "undercut", "mohawk", "frohawk"]);
const appearanceObject4 = new Set(["twists", "locs_long", "locs_up", "braids_long", "cornrows"]);
const appearanceObject5 = new Set(["puffs", "ponytail", "high_pony", "bun", "topknot", "locs_up"]);
const appearanceObject6 = new Set([...appearanceObject5, "space_buns", "cornrows", "braids_long"]);
const appearanceObject7 = new Set(["low", "runner"]);
const appearanceSettings3 = {
  high: ["Armor", "Stairs", "Cage"],
  mid: ["Comb", "Saddle"],
  low: ["Cup", "Swell"],
  runner: ["Lift-off", "Ridge"],
  boot: ["Yard", "Mesa"]
};
const appearanceTable11 = [{
  label: "None",
  v: []
}, {
  label: "Over the lip",
  v: [[1.95, 6.45, .15]]
}, {
  label: "By the mouth",
  v: [[-2.5, 5.95, .13]]
}, {
  label: "Left cheek",
  v: [[4.2, 9.4, .15]]
}, {
  label: "Right cheek",
  v: [[-4.3, 9, .16]]
}, {
  label: "Below an eye",
  v: [[2.5, 9.45, .12]]
}, {
  label: "On the jaw",
  v: [[-3.7, 7.6, .12]]
}, {
  label: "Two",
  v: [[-4.6, 9.3, .2], [3.3, 8.4, .14]]
}, {
  label: "Three",
  v: [[-3.1, 9.2, .12], [-4.4, 7.7, .16], [2.9, 6.6, .12]]
}];
const appearanceTable12 = [{
  label: "None",
  v: undefined
}, {
  label: "Bandage, knee",
  v: [{
    on: "leg_l",
    kind: "plaster",
    u: .27,
    s: 1.02,
    a: .35
  }]
}, {
  label: "Bandage, shin",
  v: [{
    on: "leg_r",
    kind: "plaster",
    u: .3,
    s: 1.34,
    a: -.5
  }]
}, {
  label: "Bandage, arm",
  v: [{
    on: "arm_l",
    kind: "plaster",
    u: .45,
    s: 1.4,
    a: -.3
  }]
}, {
  label: "Three bandages",
  v: [{
    on: "leg_l",
    kind: "plaster",
    u: .27,
    s: 1.02,
    a: .35
  }, {
    on: "leg_r",
    kind: "plaster",
    u: .3,
    s: 1.34,
    a: -.5
  }, {
    on: "arm_l",
    kind: "plaster",
    u: .45,
    s: 1.4,
    a: -.3
  }]
}, {
  label: "Scar, knee",
  v: [{
    on: "leg_r",
    kind: "scar",
    u: .22,
    s: 1,
    a: -.1,
    len: .06
  }]
}, {
  label: "Scar, forearm",
  v: [{
    on: "arm_l",
    kind: "scar",
    u: .42,
    s: 1.34,
    a: .2,
    len: .055
  }]
}, {
  label: "Scar, upper arm",
  v: [{
    on: "arm_r",
    kind: "scar",
    u: .42,
    s: .62,
    a: .35,
    len: .055
  }]
}];
const appearanceTable13 = [{
  label: "None",
  v: undefined
}, {
  label: "A few beads",
  v: {
    every: 6
  }
}, {
  label: "Beads",
  v: {
    every: 4
  }
}, {
  label: "Many beads",
  v: {
    every: 2
  }
}, {
  label: "A few cuffs",
  v: {
    metal: true,
    every: 6
  }
}, {
  label: "Cuffs",
  v: {
    metal: true,
    every: 4
  }
}, {
  label: "Many cuffs",
  v: {
    metal: true,
    every: 2
  }
}];
const appearanceTable14 = [{
  label: "No",
  v: undefined
}, {
  label: "All round",
  v: true
}, {
  label: "In front",
  v: [.25, .27]
}, {
  label: "On the left",
  v: [1.2, .35]
}, {
  label: "On the right",
  v: [-1.2, .35]
}];
const appearanceTable15 = [{
  label: "As usual",
  v: undefined
}, {
  label: "Tied",
  v: "bow"
}, {
  label: "Long",
  v: [.092, .084]
}, {
  label: "One long end",
  v: [.1, .05]
}];
const appearanceTable16 = [{
  label: "As it falls",
  v: undefined
}, {
  label: "Left, a bit",
  v: [0, .013]
}, {
  label: "Left",
  v: [0, .023]
}, {
  label: "Right, a bit",
  v: [1, .013]
}, {
  label: "Right",
  v: [1, .023]
}];
const appearanceTable17 = [{
  label: "Zips",
  v: {}
}, {
  label: "Zips, open",
  v: {
    open: [.05, .05]
  }
}, {
  label: "Snaps",
  v: {
    snaps: true
  }
}, {
  label: "Snaps, open",
  v: {
    snaps: true,
    open: [.09, .09]
  }
}, {
  label: "Snaps, one open",
  v: {
    snaps: true,
    open: [.14, .02]
  }
}];
const appearanceObject8 = new Set(["towel", "whistle", "pendant", "scarf"]);
const appearanceHelper8 = (first, ...value) => first.acc.some(event => value.includes(event.type));
const appearanceHelper9 = value => {
  if (value.top.cut) {
    appearanceHelper3(value.top.cut, "low", value.acc.some(event => appearanceObject8.has(event.type)));
  }
};
function appearanceHelper10(type, y, z) {
  const values = accessoryOptions[type] ?? [];
  const event = {
    color: z.top.accent,
    color2: z.top.trim,
    ...y,
    type
  };
  appearanceHelper3(event, "kind", values.find(item => item === y?.kind) ?? (values.length > 1 ? values[0] : undefined));
  return event;
}
const appearanceSettings4 = {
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
const appearanceHelper11 = value => {
  const values = accessoryOptions[value] ?? [];
  return [...(values.length === 1 ? [{
    v: undefined,
    label: "Plain"
  }] : []), ...appearanceHelper2(values, appearanceSettings4)];
};
const appearanceSettings5 = {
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
const appearanceSettings6 = {
  her: ["oval", "onion", "heart", "chestnut", "mask", "petal", "fox", "kite", "egg", "drop"],
  thin: ["stone", "pencil", "door", "bulb", "slab", "candle", "thistle", "shield", "apple"],
  strong: ["stone", "door", "shield", "anvil", "cube", "pear", "slab"],
  heavy: ["ball", "bell", "barrel", "dumpling", "anvil", "cube"],
  old: ["tortoise", "trunk", "block", "thistle", "door", "pear"],
  young: ["apple", "bulb", "onion"]
};
const appearanceTable20 = ["afro", "puffs", "twists", "locs_long", "locs_up", "cornrows", "braids_long", "flattop", "frohawk", "fade", "buzz", "high_pony", "topknot", "bun", "curly"];
const appearanceTable21 = ["ponytail", "high_pony", "bun", "topknot", "space_buns", "mohawk", "curly", "bob", "undercut", "slick", "mullet", "spikes", "long", "shag", "buzz", "fade"];
const appearanceTable22 = ["bald", "buzz", "fade", "flattop", "mohawk", "slick", "mullet", "spikes"];
const appearanceTable23 = ["puffs", "high_pony", "bun", "space_buns", "bob", "braids_long"];
const [appearanceValue1, appearanceValue2] = appearanceTable6;
const appearanceText2 = "#f4efe4";
const appearanceText3 = "#2a2b37";
const appearanceTable24 = [["Remy", "Bix", "Marlo", "Sol", "Dov", "Abel", "Kofi", "Emil", "Lux", "Tomas", "Idris", "Jonah", "Kenji", "Osei"], ["Juno", "Cass", "Odile", "Tavi", "Noor", "Ines", "Petra", "Yuki", "Zadie", "Rosa", "Wren", "Imani", "Aoife", "Leila"]];
const appearanceTable25 = ["Okonjo", "Varga", "Lind", "Baptiste", "Moreau", "Quill", "Ferreira", "Haddad", "Achterberg", "Bello", "Castellan", "Drummond", "Ito", "Kaur", "Pellworm", "Santangelo", "Mensah", "Novak"];
const appearanceResult2 = Math.min(...dunks.map(item => item.need));
class AppearanceController1 {
  rng;
  trade;
  palette;
  constructor(rng) {
    this.rng = rng;
    this.trade = this.any(appearanceTable19);
    this.palette = this.any(appearanceTable18);
  }
  any(values2) {
    return values2[randomIndex(this, values2.length)];
  }
  early(values2) {
    return values2[Math.floor(randomUnit(this) * (.4 + .6 * randomUnit(this)) * values2.length)];
  }
  near(first, second) {
    return Number(((randomRange(this, first, second) + randomRange(this, first, second)) / 2).toFixed(3));
  }
  is(value4) {
    return randomUnit(this) < value4;
  }
}
const appearanceHelper12 = value => value.body.chest > .1;
const appearanceHelper13 = values => 1 - (parseInt(values.slice(1, 3), 16) * .3 + parseInt(values.slice(3, 5), 16) * .59 + parseInt(values.slice(5, 7), 16) * .11) / 255;
const appearanceSettings7 = {
  skills(first, second) {
    const value = appearanceTable8[first.any(first.trade.play)];
    second.pos = value.pos;
    second.stats = {
      ...value.stats
    };
    for (let index = 0; index < 7; index++) {
      const value2 = first.any(ratingKeys);
      const value3 = first.any(ratingKeys);
      const minValue = Math.min(2 + randomIndex(first, 7), ratingBounds[1] - second.stats[value2], second.stats[value3] - ratingBounds[0]);
      if (value2 !== value3 && minValue > 0) {
        second.stats[value2] += minValue;
        second.stats[value3] -= minValue;
      }
    }
  },
  body(first, second) {
    const {
      bulk,
      young
    } = first.trade;
    const value = first.is(.5);
    const [value2, value3] = young ? [1.64, 1.78] : {
      GUARD: [1.68, 1.88],
      WING: [1.8, 2],
      BIG: [1.94, 2.14]
    }[second.pos];
    const bulk2 = Number((first.near(...bulk) * (value ? .88 : 1)).toFixed(3));
    second.body = {
      height: clamp(Number((first.near(value2, value3) * (value ? .965 : 1)).toFixed(3)), 1.62, 2.18),
      bulk: bulk2,
      muscle: young ? first.near(.15, .55) : first.near(.3, 1),
      shoulders: value ? first.near(.88, 1.06) : first.near(.94, 1.17),
      hips: value ? first.near(.96, 1.14) : first.near(.88, 1.06),
      chest: value ? young ? first.near(.16, .3) : first.near(.24, .62) : 0,
      belly: bulk2 > .62 ? first.near(.15, .85) : 0,
      legs: first.near(.98, 1.08),
      arms: first.near(.96, 1.08),
      head: young ? first.near(1.05, 1.12) : first.near(.95, 1.05)
    };
  },
  skin(first, second) {
    const {
      look
    } = second;
    const {
      trade: {
        paint: first2,
        years: first3,
        young: first4,
        word: first5
      },
      palette
    } = first;
    const value = randomIndex(first, appearanceTable1.length);
    const value2 = first3 ? first.near(...first3) : first.is(.28) ? first.near(.3, .56) : 0;
    const value3 = first.is(first4 ? .75 : .22) ? structuredClone(first.any(appearanceTable12.slice(1)).v) : undefined;
    look.skin = appearanceTable1[value];
    look.face.eyeColor = appearanceTable3[randomIndex(first, value > 5 ? 3 : appearanceTable3.length)];
    look.face.moles = first.is(.5) ? structuredClone(first.any(appearanceTable11.slice(1)).v) : [];
    appearanceHelper3(look.face, "lines", value2 > .27 && value2);
    appearanceHelper3(look.face, "freckles", first.is(value < 6 ? .3 : .08));
    appearanceHelper3(look.face, "scar", first.is(.1) && first.any(scarLocations));
    appearanceHelper3(look.face, "paint", first.is(first2 * .45) && {
      style: first.any(facePaintStyles),
      color: palette[2]
    });
    appearanceHelper3(look, "nails", first.is(first2 * (appearanceHelper12(second) ? 1 : .5)) && palette[first.is(.7) ? 2 : 1]);
    appearanceHelper3(look, "tan", value < 8 && first.is(first5 === "TIDE" ? .7 : .12) && first.near(.4, .62));
    for (const item of value3 ?? []) {
      if (item.kind === "plaster") {
        item.color = first.is(.5) ? appearanceText1 : palette[2];
      }
    }
    appearanceHelper3(look, "marks", value3);
  },
  face(first, second) {
    const {
      look: {
        face: second2
      },
      body
    } = second;
    const value = appearanceHelper12(second);
    const value2 = second2.lines ?? 0;
    const value3 = first.any(appearanceSettings6[value ? "her" : value2 > .5 ? "old" : body.head > 1.05 ? "young" : body.bulk > .66 ? "heavy" : body.bulk > .42 ? "strong" : "thin"]);
    const face = roster.find(item => item.look.face.head === value3).look.face;
    const value4 = first.any(["eyes", "nose", "brows"]);
    const apply = (x, y, z, w) => x === value4 || first.is(.3) ? first.any(z.filter(item => item !== y && (!value || item !== w))) : y;
    second2.head = value3;
    second2.eyes = apply("eyes", face.eyes, eyeShapes);
    second2.nose = apply("nose", face.nose, noseShapes, "hook");
    second2.brows = apply("brows", face.brows, browShapes, "thick");
    second2.jaw = first.is(.3) ? first.any(jawShapes.filter(item => !value || item !== "heavy")) : face.jaw;
    second2.lips = clamp(Number((face.lips + randomRange(first, -.15, .15)).toFixed(2)), .15, 1);
    second2.cheeks = first.near(-.45, value ? .35 : .5);
    second2.eyeGap = first.near(-.6, .6);
    second2.ears = first.near(-.7, .7);
    second2.teeth = first.is(.12) ? "gap" : first.is(.06) ? "chip" : "even";
    appearanceHelper3(second2, "lipColor", value && first.is(.45) && first.any(appearanceTable4));
  },
  hair(first, second) {
    const {
      look,
      body
    } = second;
    const value = appearanceHelper12(second);
    const {
      trade,
      palette: [first2, first3, first4]
    } = first;
    const value2 = appearanceHelper13(look.skin);
    const value3 = look.face.lines ?? 0;
    const value4 = first.is(clamp(1.5 * value2 - .12, .1, .88)) ? appearanceTable20 : appearanceTable21;
    const style = first.any(hairStyles.filter(item => !(value ? appearanceTable22 : appearanceTable23).includes(item) && (value4.includes(item) || item === "bald" && value3 > .4)));
    const value5 = value3 > .45 && first.is(value3);
    const value6 = !value5 && first.is(.08 + .55 * trade.paint);
    const options2 = {
      style,
      color: value5 ? first.any(["#b8b4ae", "#f4efe6"]) : value6 ? first.any([first4, first3 === "#fdf8f2" ? first2 : first3, "#efe0bd"]) : first.any((value2 > .5 ? appearanceTable2.slice(0, 3) : value2 > .3 ? appearanceTable2.slice(0, 5) : [...appearanceTable2.slice(1, 7), "#a63a22"]).filter(item => Math.abs(appearanceHelper13(item) - value2) > .17 - .15 * value2))
    };
    if (!value6 && !value5 && first.is(.24)) {
      options2.tips = first.is(.6) ? first4 : first.any(appearanceTable2.slice(4, 8));
    }
    if (first.is(.3)) {
      options2.line = value3 > .5 && !value ? "high" : first.any(value ? hairlines.slice(0, 2) : hairlines.slice(2));
    }
    if (appearanceObject3.has(style) && first.is(.35)) {
      options2.shave = first.any(shavePatterns);
    }
    if (appearanceObject4.has(style) && first.is(.6)) {
      const value7 = first.any(appearanceTable13.slice(1)).v;
      options2.beads = {
        ...value7,
        color: value7.metal ? first.any([appearanceValue1, appearanceValue2]) : first4
      };
    }
    if (appearanceObject5.has(style)) {
      options2.tie = first.is(.7) ? first4 : first3;
    }
    if (appearanceObject5.has(style) && value && value2 > .3 && first.is(.4)) {
      options2.laid = true;
    }
    if (style === "long") {
      options2.wave = first.near(0, .9);
    }
    if (trade.pin && first.is(.5)) {
      options2.pin = trade.pin;
    }
    look.hair = options2;
    const value8 = value3 > .5 ? ["full_beard", "beard", "mustache", "goatee", "muttonchops"] : ["stubble", "stubble", "goatee", "mustache", "beard", "chinstrap"];
    look.facialHair = value || body.head > 1.05 || !first.is(body.bulk > .6 || value3 ? .7 : .45) ? "none" : first.any(value8);
  },
  top(first, second) {
    const {
      trade,
      palette: [base, trim, accent,, first2]
    } = first;
    const type = first.early(trade.tops);
    const cut = structuredClone(appearanceSettings5[first.any(trade.cuts)]);
    const value = appearanceSettings2[type];
    const value2 = value.includes("tuck");
    for (const item of Object.keys(cut)) {
      if (!value.includes(item)) {
        delete cut[item];
      }
    }
    appearanceHelper3(cut, "vee", value.includes("vee") && first.is(.25));
    appearanceHelper3(cut, "worn", value2 && first.is(.25 * trade.used));
    second.look.top = {
      type,
      base,
      trim,
      accent,
      pattern: !value2 && first.is(.6) ? "solid" : first.early(trade.patterns),
      under: first.is(.6) ? first2 : trim,
      number: first.is(.12) ? `0${randomIndex(first, 10)}` : String(randomIndex(first, 100)),
      cut,
      ...(value2 && first.is(.5) ? {
        text: trade.word
      } : {})
    };
  },
  bottom(first, second) {
    const {
      trade,
      palette: [first2, first3, first4, first5]
    } = first;
    const type = first.early(trade.bottoms);
    const value = first.is(.3);
    const value2 = type === "track_pants" || type === "joggers";
    const wear = type === "track_pants" ? structuredClone(first.any(appearanceTable17).v) : {};
    appearanceHelper3(wear, "tug", !value2 && first.is(.3) && structuredClone(first.any(appearanceTable16.slice(1)).v));
    appearanceHelper3(wear, "lace", first.is(.4) && structuredClone(first.any(appearanceTable15.slice(1)).v));
    if (type === "cargo_shorts" && first.is(.3)) {
      wear.flap = first.is(.5) ? 0 : 1;
    }
    if (["track_pants", "shorts", "short_shorts"].includes(type) && first.is(.3)) {
      wear.satin = true;
    }
    second.look.bottom = {
      type,
      base: value ? first2 : first5,
      trim: value ? first3 : first4,
      accent: value ? first4 : first2,
      pattern: first.is(.45) ? "sides" : first.is(.6) ? "solid" : first.any(trade.patterns),
      under: value ? first5 : first4,
      wear
    };
  },
  shoes(first, second) {
    const {
      trade: {
        shoes: first2,
        used: first3
      },
      palette: [first4, first5, patch, first6, first7]
    } = first;
    const type = first.early(first2);
    const base = first.any([first7, first7, first6, patch, first4]);
    second.look.shoes = {
      type,
      base,
      sole: base === first7 && first.is(.4) ? patch : first7,
      accent: base === patch ? first5 : patch,
      sock: first.is(.65) ? first7 : first.is(.5) ? first4 : patch,
      sockH: first.near(.1, appearanceObject7.has(type) ? .7 : .95),
      model: randomIndex(first, shoeModelCounts[type]),
      slouch: first.is(.35) ? 0 : first.near(.2, 1),
      ...(first.is(.3) ? {
        lace2: base === first4 ? first5 : first4
      } : {}),
      ...(first.is(.14 * first3) ? {
        patch
      } : {}),
      ...(first.is(.12 * first3) ? {
        tape: appearanceText2
      } : {}),
      ...(first.is(.25) ? {
        loose: 1 + randomIndex(first, 2)
      } : {}),
      ...(first3 > .55 ? {
        scuff: 1 + randomIndex(first, 5)
      } : {}),
      ...(first.is(.25) ? {
        slip: first.near(.015, .05)
      } : {})
    };
  },
  extras(first, second) {
    const {
      look
    } = second;
    const {
      trade,
      palette: [first2, first3, first4, first5, first6]
    } = first;
    const value = look.bottom.type === "joggers" || look.bottom.type === "track_pants";
    const seen = new Set();
    look.acc = [];
    for (const [type, item, ...item2] of trade.acc) {
      const {
        id
      } = appearanceTable7.find(item3 => item3.items.includes(type));
      if (seen.has(id) || look.acc.length > 4 || !first.is(item * 1.25) || value && /knee|leg/.test(type) || type === "flower" && (!appearanceHelper12(second) || appearanceObject3.has(look.hair.style)) || id === "head" && (look.hair.pin || look.hair.style === "flattop")) {
        continue;
      }
      seen.add(id);
      const color = /chain|earrings|pendant|watch/.test(type) ? first.any([appearanceValue1, appearanceValue2]) : /tattoo/.test(type) ? appearanceText3 : /tape/.test(type) ? first.is(.7) ? appearanceText2 : first4 : /glasses|shades/.test(type) ? first.is(.5) ? first5 : first4 : type === "towel" ? first6 : first.is(.6) ? first4 : first2;
      const event = {
        type,
        color,
        color2: color === first3 ? first4 : first3
      };
      if (item2.length > 1 || item2.length && first.is(.6)) {
        event.kind = first.any(item2);
      }
      if (/tape|towel/.test(type) && first.is(.5)) {
        event.text = first.any(type === "towel" ? ["SECONDS", "SHOWER", "MINE", "DRY"] : ["FLY!", "JUMP", "UP", "BOOM", "NOPE", "GO", "AGAIN"]);
      }
      look.acc.push(event);
    }
    appearanceHelper3(look, "carry", !appearanceHelper8(look, "apron", "tool_belt", "waist_shirt") && first.is(.6) && first.any(trade.carry));
    appearanceHelper3(look, "pinned", !appearanceHelper8(look, "towel", "scarf", "pendant", "chain_heavy") && first.is(.4) && trade.pinned);
    appearanceHelper9(look);
    if (look.top.cut?.low) {
      delete look.top.cut.tuck;
    }
  },
  moves(first, second) {
    Object.assign(second, {
      perk: first.any(perkIds),
      sigTrick: first.any(signatureTricks),
      sigDunk: first.any(dunks.filter(item => item.need <= Math.max(appearanceResult2, second.stats.dunk))).id,
      taunt: first.any(emotes).id,
      hand: first.is(.8) ? "R" : "L",
      release: first.near(.9, 1.14),
      voice: appearanceHelper12(second) ? first.near(1, 1.36) : first.near(.72, 1.14)
    });
  },
  name(x, y, z) {
    const {
      nicks,
      from,
      quote,
      bio
    } = x.trade;
    const apply = value => value.filter(item => z.every(item2 => item2.nick !== item));
    const values = apply(nicks);
    Object.assign(y, {
      crew: x.any(appearanceResult1).v,
      nick: x.any(values.length ? values : apply(appearanceTable19.flatMap(value => value.nicks))),
      name: `${x.any(appearanceTable24[appearanceHelper12(y) ? 1 : 0])} ${x.any(appearanceTable25)}`,
      from,
      quote,
      bio
    });
  }
};
const appearanceHelper14 = () => Math.floor(Math.random() * 2 ** 32);
function appearanceHelper15(x, y, z = appearanceHelper14()) {
  const customAthlete = createCustomAthlete(x);
  const appearanceController1 = new AppearanceController1(z);
  for (const item of ["skills", "body", "skin", "face", "hair", "top", "bottom", "shoes", "extras", "moves", "name"]) {
    appearanceSettings7[item](appearanceController1, customAthlete, y);
  }
  return customAthlete;
}
function appearanceHelper16(x, y, z, w = appearanceHelper14()) {
  const value = structuredClone(x);
  const appearanceController1 = new AppearanceController1(w);
  const {
    base,
    trim,
    accent
  } = value.look.top;
  if (y !== "top") {
    appearanceController1.palette = [base, trim, accent, appearanceController1.any([appearanceText3, "#15141c", "#363a63", "#fbe9cc"]), "#fdf8f2"];
  }
  appearanceSettings7[y](appearanceController1, value, z);
  return value;
}
// Pick a random nickname from the combined nickname lists after filtering to the name prompt's length limit.
const suggestPlayerName = maxLength => new AppearanceController1(appearanceHelper14()).any(appearanceTable19.flatMap(value => value.nicks).filter(values => values.length <= maxLength));

export { appearanceHelper1, appearanceHelper10, appearanceHelper11, appearanceHelper15, appearanceHelper16, appearanceHelper2, appearanceHelper3, appearanceHelper5, appearanceHelper6, appearanceHelper7, appearanceHelper8, appearanceHelper9, appearanceLimit1, appearanceObject1, appearanceObject2, appearanceObject3, appearanceObject4, appearanceObject5, appearanceObject6, appearanceResult1, appearanceSettings2, appearanceSettings3, appearanceTable1, appearanceTable11, appearanceTable12, appearanceTable13, appearanceTable14, appearanceTable15, appearanceTable16, appearanceTable17, appearanceTable2, appearanceTable3, appearanceTable4, appearanceTable5, appearanceTable6, appearanceTable7, appearanceTable8, appearanceTable9, appearanceText1, suggestPlayerName }
