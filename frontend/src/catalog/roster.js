// Shared identifiers, court dimensions, crews, perks and roster. See issues 011.

import crews from '../data/catalog/roster/crews.json' with {type:'json'}

const formatPerkChange = multiplier => `${Math.round(Math.abs(multiplier - 1) * 100)}%`;
const formatRatio = fraction => `${Math.round(fraction * 100)}%`;
// Pass zero for nullish secondary and tertiary values when formatting perk text, but omit v2 and v3 from the record only when their respective inputs are undefined.
const definePerk = (name, [primaryValue, secondaryValue, tertiaryValue], describe) => ({
  name,
  text: describe(primaryValue, secondaryValue ?? 0, tertiaryValue ?? 0),
  v: primaryValue,
  ...(secondaryValue === undefined ? null : {
    v2: secondaryValue
  }),
  ...(tertiaryValue === undefined ? null : {
    v3: tertiaryValue
  })
});
// Pair each of the 30 perk IDs with the name and text shown on scouting cards and the numeric values used for its match effect.
const perks = {
  belly_flop: definePerk("Belly Flop", [14], value => `+${value} POWER in every collision. Can't be knocked flat by a dunk.`),
  fast_lanes: definePerk("Fast Lanes", [.65], value => `Turbo drains ${formatPerkChange(value)} slower.`),
  old_school: definePerk("Old School", [25, .8], value => `+${value} SHOOT when both feet are set before the shot.`),
  fare_evader: definePerk("Fare Evader", [1.35, 3], value => `First trick after a catch can't be stolen and breaks ankles ${formatPerkChange(value)} more often.`),
  end_of_line: definePerk("End of the Line", [.75], value => `${formatRatio(value)} of blocked shots drop straight to a teammate.`),
  no_stops: definePerk("No Stops", [1.08, 1.4], value => `Runs ${formatPerkChange(value)} faster with the ball when the lane to the rim is empty.`),
  high_signal: definePerk("High Signal", [.8], value => `A hand in the face costs deep shots ${formatPerkChange(value)} less.`),
  leap_of_faith: definePerk("Leap of Faith", [.7, 1, 4.4], (first, second) => `On the run, dunks take off ${first} m earlier and go ${second} tier higher.`),
  clear_signal: definePerk("Clear Signal", [2, 1.15], (first, second) => `Assists earn ${first}x Voltage and passes travel ${formatPerkChange(second)} faster.`),
  undertow: definePerk("Undertow", [20, 8], (first, second) => `+${first} DEEP for ${second} seconds after the crew gets a stop.`),
  step_right_up: definePerk("Step Right Up", [1.3, 1.35], (first, second) => `Shoves work ${formatPerkChange(first)} more often and their victims stay down ${formatPerkChange(second)} longer.`),
  extra_ball: definePerk("Extra Ball", [.15], value => `Each new trick in a chain adds x${(.25 + value).toFixed(2).replace(/0$/, "")} instead of x0.25.`),
  tailwind: definePerk("Tailwind", [.08], value => `Every trick gives back ${formatRatio(value)} turbo instead of costing it, and never slows the run.`),
  uphill_battle: definePerk("Uphill Battle", [.14, 1.7], (first, second) => `A handler guarded within ${second} m loses ${formatRatio(first)} of a turbo tank every second.`),
  thunderclap: definePerk("Thunderclap", [2.6], value => `Dunks stumble every defender within ${value} m of the rim.`),
  double_feature: definePerk("Double Feature", [18], value => `Every make puts +${value} SHOOT and DEEP on the next shot.`),
  late_show: definePerk("The Late Show", [12, 4], (first, second) => `+${first} to every rating once either crew is within ${second} points of the win.`),
  road_worn: definePerk("Road Worn", [.6, .1], (first, second) => `Shakes off stumbles and falls ${formatPerkChange(first)} sooner. Hook shots are ${formatRatio(second)} more accurate.`),
  heavy_load: definePerk("Heavy Load", [0], () => "Can't be boxed out or pushed off a spot. Whoever tries is the one who moves."),
  black_ice: definePerk("Black Ice", [1.4, 1.05], value => `Steals from the side or from behind land ${formatPerkChange(value)} more often.`),
  cold_blooded: definePerk("Cold Blooded", [1.6], value => `The perfect release window is ${formatPerkChange(value)} wider.`),
  extra_spicy: definePerk("Extra Spicy", [12, 36], (first, second) => `+${first} DEEP for every deep make in a row, up to +${second}. Any miss cools it down.`),
  family_size: definePerk("Family Size", [.2, 2], (first, second) => `Shots within ${second} seconds of an offensive rebound are ${formatRatio(first)} more accurate.`),
  smoke_screen: definePerk("Smoke Screen", [1.5, 1.2], value => `The trick right after a hesitation breaks ankles ${formatPerkChange(value)} more often.`),
  barbed: definePerk("Barbed", [.12, 2.2, 1.2], value => `Handlers who bump into these elbows fumble the ball ${formatRatio(value)} of the time.`),
  full_bloom: definePerk("Full Bloom", [1.15], value => `The whole crew earns ${formatPerkChange(value)} more Voltage.`),
  canopy: definePerk("Canopy", [1.35], value => `Contests shots from ${formatPerkChange(value)} farther away.`),
  short_circuit: definePerk("Short Circuit", [.75, 1.5], (first, second) => `Rival specials end ${formatPerkChange(first)} sooner. Own steals and blocks earn ${formatPerkChange(second)} more Voltage.`),
  incandescent: definePerk("Incandescent", [1.25], value => `The crew's specials last ${formatPerkChange(value)} longer.`),
  grounded: definePerk("Grounded", [1, 0], () => "Can stumble but never falls. Shoves do nothing.")
};
// List perk IDs in declaration order for the editor, random athlete generation and validation of saved choices.
const perkIds = Object.keys(perks);
// Map ten positional ratings to the roster's stat keys in display order without clamping built-in values to the custom athlete limits.
const ratings = (shooting, longShots, dribbling, passing, dunking, speed, defense, blocking, rebounds, strength) => ({
  shoot: shooting,
  deep: longShots,
  handle: dribbling,
  dish: passing,
  dunk: dunking,
  speed,
  lock: defense,
  swat: blocking,
  glass: rebounds,
  power: strength
});
const sunsetPalette = {
  red: "#ee3e2c",
  aqua: "#14b4c2",
  sun: "#ffcf33",
  white: "#fdf8f2",
  deep: "#176694",
  ink: "#17405e"
};
const neonPalette = {
  lime: "#d3ee2c",
  orange: "#ff6426",
  navy: "#3d4887",
  silver: "#e9eff2",
  tan: "#cb7d3a"
};
const orchidPalette = {
  violet: "#7b41f0",
  mint: "#2edcb6",
  pink: "#ff62a8",
  cloud: "#f5f1ff",
  indigo: "#443598"
};
const oceanPalette = {
  sea: "#1f70e4",
  coral: "#ff6350",
  sand: "#ffe0a6",
  foam: "#f4fbff",
  deep: "#1f4ea6",
  gold: "#ffc53d"
};
const primaryPalette = {
  yellow: "#ffd21f",
  sky: "#1b9fe4",
  pink: "#f73c85",
  green: "#1aa85f",
  paper: "#fff9ea",
  navy: "#224a84"
};
const rustPalette = {
  rust: "#d94f22",
  turq: "#1fbdb4",
  cream: "#fbe9cc",
  gold: "#ffbd33",
  plum: "#63379a",
  denim: "#4a7dbd"
};
const citrusPalette = {
  orange: "#f86c1c",
  ice: "#a9e5f3",
  navy: "#285084",
  white: "#f4fafc",
  coal: "#2a313f"
};
const jadePalette = {
  red: "#e6262f",
  gold: "#ffbe2f",
  jade: "#11a684",
  rice: "#fff3df",
  soy: "#642a40"
};
const violetPalette = {
  green: "#25a65c",
  violet: "#9146d8",
  blush: "#f9b3cf",
  moss: "#37724f",
  brass: "#e0a93a",
  cream: "#f8f5e8"
};
const goldPalette = {
  gold: "#ffc320",
  white: "#fbf8f2",
  black: "#2a2b37",
  amber: "#ff9e1c"
};
// Keep the 30 built-in profiles, ratings, perks, signatures and appearances in crew and member order because the first draft cursor uses roster index 3 for Turnstile.
const roster = [{
  id: "cannonball",
  name: "Otis Fontaine",
  nick: "CANNONBALL",
  crew: "lifeguards",
  from: "Eastmoor",
  pos: "BIG",
  bio: "Holds the Eastmoor Baths record for biggest splash, measured in complaints. One of those splashes flattened eleven of THORN's roses. He has been asked to apologize. He is thinking about a second one.",
  quote: "Rows one to six are the splash zone. You're in row two.",
  stats: ratings(55, 26, 42, 55, 80, 48, 54, 82, 92, 97),
  perk: "belly_flop",
  hand: "R",
  release: .92,
  sigTrick: "shoulders",
  sigDunk: "meteor",
  taunt: "crowd",
  voice: .78,
  body: {
    height: 2.06,
    bulk: .96,
    muscle: .25,
    shoulders: 1.1,
    hips: 1.14,
    chest: 0,
    belly: 1,
    legs: .94,
    arms: 1,
    head: 1.1
  },
  look: {
    skin: "#814e35",
    face: {
      eyes: "round",
      eyeColor: "#3a2416",
      nose: "broad",
      jaw: "round",
      brows: "thick",
      lips: .7,
      head: "ball",
      teeth: "gap",
      lines: .3
    },
    hair: {
      style: "twists",
      color: "#2b201c",
      tips: sunsetPalette.sun,
      beads: {
        color: "#e8452c",
        every: 9
      }
    },
    facialHair: "full_beard",
    top: {
      type: "tank",
      base: sunsetPalette.red,
      trim: sunsetPalette.ink,
      accent: sunsetPalette.white,
      pattern: "hoops",
      number: "36",
      cut: {
        long: .004,
        tail: .012,
        wide: 1.1,
        hole: [.05, 0],
        edge: 1.7
      }
    },
    bottom: {
      type: "long_shorts",
      base: sunsetPalette.aqua,
      trim: sunsetPalette.white,
      accent: sunsetPalette.deep,
      pattern: "tiles"
    },
    shoes: {
      type: "high",
      base: sunsetPalette.white,
      sole: sunsetPalette.red,
      accent: sunsetPalette.aqua,
      sock: sunsetPalette.sun,
      sockH: .35,
      model: 0,
      scuff: 3,
      slouch: .75
    },
    acc: [{
      type: "headband",
      color: sunsetPalette.sun,
      color2: sunsetPalette.red
    }, {
      type: "wrists",
      color: sunsetPalette.white,
      color2: sunsetPalette.red
    }],
    pinned: "rosette"
  }
}, {
  id: "lanes",
  name: "Imani Rowe",
  nick: "LANES",
  crew: "lifeguards",
  from: "Eastmoor, lane four",
  pos: "GUARD",
  bio: "Missed the national relay squad by four hundredths of a second and can tell you where she lost each one. Nobody has caught her on dry land yet. Most of them just wave.",
  quote: "I can hear you breathing. We just started.",
  stats: ratings(71, 66, 81, 75, 60, 93, 86, 40, 50, 45),
  perk: "fast_lanes",
  hand: "R",
  release: 1.04,
  sigTrick: "rainbow",
  sigDunk: "comet",
  taunt: "swim",
  voice: 1.18,
  body: {
    height: 1.78,
    bulk: .36,
    muscle: .76,
    shoulders: 1.06,
    hips: 1,
    chest: .4,
    belly: 0,
    legs: 1,
    arms: 1.08,
    head: .98
  },
  look: {
    skin: "#9b5f41",
    face: {
      eyes: "almond",
      eyeColor: "#4a2d1a",
      nose: "straight",
      jaw: "pointed",
      brows: "arched",
      lips: .75,
      head: "oval"
    },
    hair: {
      style: "bun",
      color: "#2b201c",
      tie: sunsetPalette.red,
      beads: {
        color: sunsetPalette.sun,
        every: 1
      },
      laid: true
    },
    facialHair: "none",
    top: {
      type: "tank",
      base: sunsetPalette.deep,
      trim: sunsetPalette.sun,
      accent: sunsetPalette.aqua,
      pattern: "sides",
      text: "LANE",
      number: "4",
      cut: {
        wide: .42,
        hole: [-.09, .006],
        tuck: true
      }
    },
    bottom: {
      type: "tights_shorts",
      base: sunsetPalette.red,
      trim: sunsetPalette.white,
      accent: sunsetPalette.white,
      pattern: "solid",
      under: sunsetPalette.deep
    },
    shoes: {
      type: "runner",
      base: sunsetPalette.sun,
      sole: sunsetPalette.white,
      accent: sunsetPalette.red,
      sock: sunsetPalette.white,
      sockH: .15,
      model: 0
    },
    acc: [{
      type: "goggles_up",
      color: sunsetPalette.aqua,
      color2: sunsetPalette.white
    }, {
      type: "legsleeve_r",
      color: sunsetPalette.aqua,
      color2: sunsetPalette.sun,
      kind: "floats"
    }, {
      type: "watch",
      color: sunsetPalette.white,
      color2: sunsetPalette.red,
      kind: "square"
    }]
  }
}, {
  id: "whistle",
  name: "Desmond Whitlock",
  nick: "WHISTLE",
  crew: "lifeguards",
  from: "The tall chair, Eastmoor",
  pos: "WING",
  bio: "Thirty-one summers as pool boss and never ran once, on principle. Banned TILT for life in front of everybody, so she knocked his name off machine twelve. He says there is no comparison. There is.",
  quote: "No running. No diving. No hand in my face.",
  stats: ratings(95, 83, 71, 83, 32, 60, 76, 50, 65, 62),
  perk: "old_school",
  hand: "R",
  release: .9,
  sigTrick: "pendulum",
  sigDunk: "slam",
  taunt: "dimmer",
  voice: .86,
  body: {
    height: 1.88,
    bulk: .6,
    muscle: .38,
    shoulders: 1.02,
    hips: 1,
    chest: 0,
    belly: .42,
    legs: 1,
    arms: 1,
    head: 1.04
  },
  look: {
    skin: "#b6815f",
    face: {
      eyes: "hooded",
      eyeColor: "#5b3a22",
      nose: "broad",
      jaw: "square",
      brows: "thick",
      lips: .5,
      lines: .9,
      paint: {
        style: "stripe",
        color: "#fffdf6"
      },
      head: "tortoise",
      moles: [[4.9, 9.9, .18], [-5.3, 10.4, .12]]
    },
    hair: {
      style: "buzz",
      color: "#b9b6b0",
      line: "high"
    },
    facialHair: "beard",
    top: {
      type: "tee",
      base: sunsetPalette.sun,
      trim: sunsetPalette.red,
      accent: sunsetPalette.white,
      pattern: "chestband",
      text: "NO RUNNING",
      number: "31",
      cut: {
        hem: "slit",
        long: -.036,
        wide: 1.3,
        arm: [1.22, 1.45],
        seam: "drop",
        worn: true,
        low: true
      }
    },
    bottom: {
      type: "short_shorts",
      base: sunsetPalette.red,
      trim: sunsetPalette.white,
      accent: sunsetPalette.white,
      pattern: "sides"
    },
    shoes: {
      type: "low",
      base: sunsetPalette.white,
      sole: "#d9a566",
      accent: sunsetPalette.aqua,
      sock: sunsetPalette.white,
      sockH: .85,
      model: 0,
      slouch: .12
    },
    acc: [{
      type: "bucket",
      color: sunsetPalette.sun,
      color2: sunsetPalette.red
    }, {
      type: "whistle",
      color: "#e6ecef",
      color2: sunsetPalette.aqua
    }, {
      type: "watch",
      color: "#e6ecef",
      color2: sunsetPalette.deep,
      kind: "diver"
    }],
    marks: [{
      on: "leg_l",
      kind: "scar",
      u: .2,
      s: .99,
      a: .06,
      len: .085
    }]
  }
}, {
  id: "turnstile",
  name: "Junie Castellan",
  nick: "TURNSTILE",
  crew: "third-rail",
  from: "Gantry Street",
  pos: "GUARD",
  bio: "Owes the transit authority for 1,114 rides and keeps the tally herself, because she plans to frame it. Has seen nine films at the Mirage without one ticket. MATINEE keeps that tally.",
  quote: "Don't get up. I'm only passing through.",
  stats: ratings(72, 73, 95, 80, 44, 92, 79, 26, 41, 42),
  perk: "fare_evader",
  hand: "R",
  release: 1.08,
  sigTrick: "roulette",
  sigDunk: "slam",
  taunt: "twostep",
  voice: 1.34,
  body: {
    height: 1.68,
    bulk: .22,
    muscle: .55,
    shoulders: .92,
    hips: .96,
    chest: .24,
    belly: 0,
    legs: 1.02,
    arms: .98,
    head: 1.1
  },
  look: {
    skin: "#be8458",
    face: {
      eyes: "wide",
      eyeColor: "#5a3a1e",
      nose: "button",
      jaw: "pointed",
      brows: "arched",
      lips: .6,
      head: "onion"
    },
    hair: {
      style: "cornrows",
      color: "#33231c",
      tips: neonPalette.orange,
      beads: {
        color: "#ff6426",
        every: 1
      }
    },
    facialHair: "none",
    top: {
      type: "hoodie_sl",
      base: "#ee4f16",
      trim: neonPalette.lime,
      accent: neonPalette.navy,
      pattern: "zigzag",
      text: "NO FARE",
      number: "14",
      cut: {
        long: .004,
        wide: 1,
        hole: [0, .012]
      }
    },
    bottom: {
      type: "cargo_shorts",
      base: neonPalette.navy,
      trim: neonPalette.lime,
      accent: neonPalette.orange,
      pattern: "solid",
      wear: {
        flap: 0,
        tug: [1, .018]
      }
    },
    shoes: {
      type: "mid",
      base: neonPalette.lime,
      sole: neonPalette.silver,
      accent: neonPalette.orange,
      sock: neonPalette.silver,
      sockH: .4,
      model: 0,
      slouch: .9,
      slip: .022
    },
    acc: [{
      type: "earrings",
      color: "#ffd35a",
      kind: "cuff"
    }, {
      type: "bracelets",
      color: neonPalette.lime,
      color2: neonPalette.silver,
      kind: "pass"
    }, {
      type: "elbow_r",
      color: neonPalette.silver,
      color2: neonPalette.lime
    }],
    carry: "counter"
  }
}, {
  id: "laststop",
  name: "Solomon Adeyi",
  nick: "LAST STOP",
  crew: "third-rail",
  from: "The 3 AM shift",
  pos: "BIG",
  bio: "Walks nine miles of track every night, tapping bolts and humming. He says trains taught him all there is to know about standing in the right place. Drive at him and he will pass it on.",
  quote: "End of the line. Take your bags. Leave the ball.",
  stats: ratings(50, 40, 32, 46, 80, 48, 62, 97, 88, 74),
  perk: "end_of_line",
  hand: "R",
  release: .9,
  sigTrick: "leash",
  sigDunk: "sidedoor",
  taunt: "salute",
  voice: .72,
  body: {
    height: 2.11,
    bulk: .64,
    muscle: .62,
    shoulders: 1.15,
    hips: .98,
    chest: 0,
    belly: .12,
    legs: 1,
    arms: 1.12,
    head: .98
  },
  look: {
    skin: "#603c2b",
    face: {
      eyes: "hooded",
      eyeColor: "#2c1a10",
      nose: "broad",
      jaw: "long",
      brows: "straight",
      lips: .7,
      lines: .5,
      head: "pear",
      moles: [[4.2, 9.4, .15]]
    },
    hair: {
      style: "locs_long",
      color: "#2b201c",
      tips: "#96765a",
      line: "soft",
      beads: {
        color: "#e2b23e",
        metal: true,
        every: 4
      }
    },
    facialHair: "beard",
    top: {
      type: "vest",
      base: neonPalette.lime,
      trim: neonPalette.navy,
      accent: neonPalette.silver,
      pattern: "chestband",
      text: "NIGHTS",
      number: "3",
      under: neonPalette.navy,
      cut: {
        long: .012,
        arm: [1.28, 1.2]
      }
    },
    bottom: {
      type: "track_pants",
      base: neonPalette.navy,
      trim: neonPalette.lime,
      accent: neonPalette.lime,
      pattern: "sides",
      wear: {
        open: [.05, .05]
      }
    },
    shoes: {
      type: "boot",
      base: neonPalette.tan,
      sole: "#46352b",
      accent: neonPalette.lime,
      sock: neonPalette.silver,
      sockH: .3,
      model: 0,
      scuff: 3
    },
    acc: [{
      type: "gloves",
      color: neonPalette.orange,
      color2: neonPalette.silver
    }, {
      type: "pendant",
      color: "#e8bd45",
      kind: "token"
    }],
    carry: "keys",
    pinned: "pass"
  }
}, {
  id: "express",
  name: "Rico Valdane",
  nick: "EXPRESS",
  crew: "third-rail",
  from: "Eastbound repair yard",
  pos: "WING",
  bio: "Machined his running blade from a scrapped door spring on a lunch break, then built four more to settle an argument. It squeaks, and he won't oil it. He likes you to hear what is about to happen.",
  quote: "I had a look at your defense. Cheaper to replace it.",
  stats: ratings(60, 46, 71, 55, 92, 94, 64, 51, 55, 63),
  perk: "no_stops",
  hand: "R",
  release: .98,
  sigTrick: "rainbow",
  sigDunk: "underpass",
  taunt: "flex",
  voice: .96,
  body: {
    height: 1.93,
    bulk: .45,
    muscle: .92,
    shoulders: 1.07,
    hips: .92,
    chest: 0,
    belly: 0,
    legs: 1.07,
    arms: 1.03,
    head: .97
  },
  look: {
    skin: "#905c39",
    face: {
      eyes: "narrow",
      eyeColor: "#3c2415",
      nose: "straight",
      jaw: "square",
      brows: "angry",
      lips: .5,
      scar: "chin",
      head: "stone"
    },
    hair: {
      style: "flattop",
      color: "#282224",
      tips: neonPalette.lime,
      shave: "stripe"
    },
    facialHair: "goatee",
    top: {
      type: "cutoff",
      base: neonPalette.silver,
      trim: neonPalette.navy,
      accent: neonPalette.orange,
      pattern: "splatter",
      text: "YARD",
      number: "6",
      cut: {
        long: -.02,
        wide: .72,
        hole: [-.05, .03]
      }
    },
    bottom: {
      type: "shorts",
      base: neonPalette.orange,
      trim: neonPalette.silver,
      accent: neonPalette.lime,
      pattern: "sides"
    },
    shoes: {
      type: "high",
      base: neonPalette.silver,
      sole: neonPalette.lime,
      accent: neonPalette.orange,
      sock: neonPalette.navy,
      sockH: .5,
      model: 2,
      slouch: .2
    },
    acc: [{
      type: "blade_r",
      color: "#dfe7ec",
      color2: neonPalette.lime
    }, {
      type: "waist_shirt",
      color: neonPalette.navy,
      color2: neonPalette.lime
    }, {
      type: "glove_l",
      color: neonPalette.lime,
      color2: neonPalette.navy,
      kind: "holes"
    }],
    carry: "spanner"
  }
}, {
  id: "antenna",
  name: "Teo Wysock",
  nick: "ANTENNA",
  crew: "roof-rats",
  from: "Halloran Towers, laundry",
  pos: "BIG",
  bio: "Broadcasts a nightly cloud report from an unlicensed transmitter in the laundry room. It has eleven listeners, and he shoots as if they can all see him. Blames KILOWATT's mast for the static, and for most losses.",
  quote: "You're coming in very faint down there.",
  stats: ratings(79, 85, 52, 66, 64, 51, 57, 84, 78, 52),
  perk: "high_signal",
  hand: "R",
  release: .94,
  sigTrick: "halo",
  sigDunk: "pump",
  taunt: "phone",
  voice: .98,
  body: {
    height: 2.15,
    bulk: .1,
    muscle: .2,
    shoulders: .92,
    hips: .88,
    chest: 0,
    belly: 0,
    legs: 1.06,
    arms: 1.1,
    head: 1
  },
  look: {
    skin: "#f5d0b2",
    face: {
      eyes: "round",
      eyeColor: "#4f7d6a",
      nose: "hook",
      jaw: "long",
      brows: "thin",
      lips: .35,
      freckles: true,
      head: "pencil"
    },
    hair: {
      style: "topknot",
      color: "#8a4f2b",
      tie: "#2f9e8f",
      pin: "aerial"
    },
    facialHair: "stubble",
    top: {
      type: "tank_over_tee",
      base: orchidPalette.violet,
      trim: orchidPalette.cloud,
      accent: orchidPalette.pink,
      pattern: "zigzag",
      text: "ON AIR",
      number: "91",
      under: orchidPalette.cloud,
      cut: {
        hem: "slit",
        long: -.034,
        wide: .8,
        arm: [1.42, .85]
      }
    },
    bottom: {
      type: "long_shorts",
      base: orchidPalette.mint,
      trim: orchidPalette.violet,
      accent: orchidPalette.cloud,
      pattern: "sides",
      wear: {
        tug: [0, .018]
      }
    },
    shoes: {
      type: "high",
      base: orchidPalette.pink,
      sole: orchidPalette.cloud,
      accent: orchidPalette.violet,
      sock: orchidPalette.cloud,
      sockH: .6,
      model: 1,
      lace2: "#f6f1e8",
      slouch: 1,
      slip: .05
    },
    acc: [{
      type: "round_glasses",
      color: "#e8b93c",
      color2: "#d6fff4"
    }, {
      type: "wrist_r",
      color: orchidPalette.pink,
      color2: orchidPalette.cloud
    }, {
      type: "pendant",
      color: orchidPalette.mint,
      kind: "crystal"
    }],
    tan: .55,
    marks: [{
      on: "arm_l",
      kind: "plaster",
      u: .66,
      s: 1.12,
      a: .5,
      color: "#f4d3a8"
    }, {
      on: "leg_r",
      kind: "plaster",
      u: .3,
      s: 1.34,
      a: -.5,
      color: "#f4d3a8"
    }]
  }
}, {
  id: "ledge",
  name: "Mika Sarangi",
  nick: "LEDGE",
  crew: "roof-rats",
  from: "Four roofs over",
  pos: "GUARD",
  bio: "Takes the rooftops to work because the elevator in her building died when she was nine. LADEIRA, who does stairs, calls that cheating. Learned to dunk from above and is still mad about starting at the bottom.",
  quote: "The floor's fine. For people like you.",
  stats: ratings(61, 55, 82, 61, 90, 88, 74, 46, 52, 52),
  perk: "leap_of_faith",
  hand: "R",
  release: 1.05,
  sigTrick: "roulette",
  sigDunk: "cyclone",
  taunt: "brush",
  voice: 1.2,
  body: {
    height: 1.73,
    bulk: .32,
    muscle: .86,
    shoulders: .99,
    hips: 1,
    chest: .28,
    belly: 0,
    legs: 1.05,
    arms: 1,
    head: 1.01
  },
  look: {
    skin: "#c28c5c",
    face: {
      eyes: "almond",
      eyeColor: "#3a2212",
      nose: "straight",
      jaw: "pointed",
      brows: "straight",
      lips: .5,
      scar: "brow",
      head: "heart"
    },
    hair: {
      style: "undercut",
      color: "#262431",
      tips: orchidPalette.mint,
      shave: "twin"
    },
    facialHair: "none",
    top: {
      type: "crop",
      base: orchidPalette.pink,
      trim: orchidPalette.cloud,
      accent: orchidPalette.violet,
      pattern: "grid",
      number: "73",
      cut: {
        long: -.012,
        wide: .55,
        arm: [.62, .7]
      }
    },
    bottom: {
      type: "joggers",
      base: orchidPalette.indigo,
      trim: orchidPalette.mint,
      accent: orchidPalette.mint,
      pattern: "solid",
      wear: {
        lace: [.06, .09]
      }
    },
    shoes: {
      type: "runner",
      base: orchidPalette.mint,
      sole: orchidPalette.cloud,
      accent: orchidPalette.pink,
      sock: orchidPalette.cloud,
      sockH: .2,
      model: 1
    },
    acc: [{
      type: "tape_l",
      color: "#fff6e6",
      text: "JUMP"
    }, {
      type: "tape_r",
      color: "#fff6e6",
      text: "JUMP"
    }, {
      type: "earrings",
      color: orchidPalette.mint,
      kind: "stud"
    }],
    nails: "#ff4fa3",
    carry: "carabiner"
  }
}, {
  id: "satellite",
  name: "Percy Oduya",
  nick: "SATELLITE",
  crew: "roof-rats",
  from: "Thirteenth floor, window seat",
  pos: "GUARD",
  bio: "Watches three courts at once from the roof and usually finishes the game before the players do. There is nothing playing in the headphones. He just doesn't want to hear your side of it.",
  quote: "It's behind you. No, the other behind you.",
  stats: ratings(74, 80, 80, 97, 36, 74, 73, 38, 48, 46),
  perk: "clear_signal",
  hand: "L",
  release: 1,
  sigTrick: "halo",
  sigDunk: "slam",
  taunt: "twostep",
  voice: 1.04,
  body: {
    height: 1.8,
    bulk: .38,
    muscle: .32,
    shoulders: .96,
    hips: .96,
    chest: 0,
    belly: .14,
    legs: .98,
    arms: 1.02,
    head: 1.08
  },
  look: {
    skin: "#6a4230",
    face: {
      eyes: "wide",
      eyeColor: "#2a180f",
      nose: "broad",
      jaw: "round",
      brows: "arched",
      lips: .65,
      head: "apple"
    },
    hair: {
      style: "fade",
      color: "#282224",
      wave: 0
    },
    facialHair: "none",
    top: {
      type: "hoodie",
      base: orchidPalette.mint,
      trim: orchidPalette.violet,
      accent: orchidPalette.cloud,
      pattern: "rays",
      number: "13",
      cut: {
        long: .026,
        wide: 1.38,
        arm: [1, 1.5],
        seam: "drop"
      }
    },
    bottom: {
      type: "shorts",
      base: orchidPalette.violet,
      trim: orchidPalette.cloud,
      accent: orchidPalette.pink,
      pattern: "solid",
      wear: {
        lace: [.05, .035]
      }
    },
    shoes: {
      type: "mid",
      base: orchidPalette.cloud,
      sole: orchidPalette.violet,
      accent: orchidPalette.pink,
      sock: orchidPalette.pink,
      sockH: .45,
      model: 0,
      slouch: .5,
      slip: .045
    },
    acc: [{
      type: "beanie",
      color: orchidPalette.pink,
      color2: orchidPalette.violet
    }, {
      type: "headphones",
      color: orchidPalette.cloud,
      color2: orchidPalette.violet,
      kind: "aerial"
    }, {
      type: "glasses",
      color: orchidPalette.indigo
    }]
  }
}, {
  id: "riptide",
  name: "Koa Merrin",
  nick: "RIPTIDE",
  crew: "high-tide",
  from: "A van, wherever it's parked",
  pos: "WING",
  bio: "Lives in a van parked so close to the water that he has had to swim to it twice. Shoots best when he's late, and he is always late. MIDNIGHT has his wallet. He knows. She knows he knows.",
  quote: "Relax. It goes out, it comes back, it goes in.",
  stats: ratings(81, 91, 71, 69, 67, 76, 66, 53, 59, 57),
  perk: "undertow",
  hand: "R",
  release: 1,
  sigTrick: "pendulum",
  sigDunk: "comet",
  taunt: "swim",
  voice: .94,
  body: {
    height: 1.95,
    bulk: .46,
    muscle: .8,
    shoulders: 1.12,
    hips: .9,
    chest: 0,
    belly: 0,
    legs: 1,
    arms: 1.05,
    head: .98
  },
  look: {
    skin: "#cd955d",
    face: {
      eyes: "almond",
      eyeColor: "#3f8f8a",
      nose: "straight",
      jaw: "square",
      brows: "straight",
      lips: .5,
      head: "door",
      moles: [[-3.7, 7.6, .12]],
      paint: {
        style: "cheeks",
        color: oceanPalette.foam
      }
    },
    hair: {
      style: "long",
      color: "#8a5a2c",
      tips: "#ffe9b4",
      wave: .8
    },
    facialHair: "stubble",
    top: {
      type: "cutoff",
      base: oceanPalette.coral,
      trim: oceanPalette.foam,
      accent: oceanPalette.gold,
      pattern: "fade",
      number: "72",
      cut: {
        hem: "round",
        long: -.03,
        wide: .8,
        hole: [-.03, .062]
      }
    },
    bottom: {
      type: "shorts",
      base: oceanPalette.sea,
      trim: "#8fd2ff",
      accent: oceanPalette.foam,
      pattern: "waves",
      wear: {
        tug: [1, .01],
        lace: [.034, .045]
      }
    },
    shoes: {
      type: "low",
      base: oceanPalette.sand,
      sole: oceanPalette.foam,
      accent: oceanPalette.coral,
      sock: oceanPalette.foam,
      sockH: 0,
      model: 1,
      patch: "#6fb7b0",
      loose: 2,
      slouch: 0
    },
    acc: [{
      type: "pendant",
      color: "#fff2d6",
      color2: "#6a4326",
      kind: "tooth"
    }, {
      type: "bracelets",
      color: oceanPalette.coral,
      color2: oceanPalette.sand,
      kind: "shore"
    }, {
      type: "tattoo_l",
      color: "#2f4a78"
    }],
    tan: .42,
    carry: "float"
  }
}, {
  id: "funnelcake",
  name: "Barnaby Strudwick",
  nick: "FUNNEL CAKE",
  crew: "high-tide",
  from: "Booth 12, Saltwater Pier",
  pos: "BIG",
  bio: "Fifth in a line of pier strongmen. Has bent every railing out there and gets the bill each spring. Brought ORCHID flowers once and got a three out of ten. Cried at two weddings that week, both strangers.",
  quote: "Three shoves for a dollar, my friend, and the first one was free!",
  stats: ratings(58, 32, 38, 56, 82, 46, 58, 82, 91, 98),
  perk: "step_right_up",
  hand: "R",
  release: .88,
  sigTrick: "shoulders",
  sigDunk: "windmill",
  taunt: "flex",
  voice: .8,
  body: {
    height: 2.02,
    bulk: .88,
    muscle: .92,
    shoulders: 1.2,
    hips: .93,
    chest: 0,
    belly: .26,
    legs: .95,
    arms: 1.02,
    head: .94
  },
  look: {
    skin: "#ecb997",
    face: {
      eyes: "narrow",
      eyeColor: "#4a6b8a",
      nose: "broad",
      jaw: "heavy",
      brows: "thick",
      lips: .35,
      lines: .42,
      head: "bell"
    },
    hair: {
      style: "slick",
      color: "#472c20"
    },
    facialHair: "mustache",
    top: {
      type: "tee",
      base: oceanPalette.foam,
      trim: oceanPalette.coral,
      accent: oceanPalette.deep,
      pattern: "hoops",
      number: "5",
      cut: {
        wide: .55,
        arm: [.74, .55],
        tuck: true
      }
    },
    bottom: {
      type: "short_shorts",
      base: oceanPalette.coral,
      trim: oceanPalette.gold,
      accent: oceanPalette.gold,
      pattern: "solid"
    },
    shoes: {
      type: "high",
      base: oceanPalette.deep,
      sole: oceanPalette.gold,
      accent: oceanPalette.gold,
      sock: oceanPalette.foam,
      sockH: .55,
      model: 0,
      slouch: .85
    },
    acc: [{
      type: "wrists",
      color: "#8a4b2a",
      color2: oceanPalette.gold
    }, {
      type: "tattoo_r",
      color: "#345284"
    }],
    marks: [{
      on: "arm_l",
      kind: "plaster",
      u: .52,
      s: 1.45,
      a: .9,
      color: "#f6e27a"
    }],
    carry: "chalk"
  }
}, {
  id: "tilt",
  name: "Lola Pinzon",
  nick: "TILT",
  crew: "high-tide",
  from: "Pier arcade, back row",
  pos: "GUARD",
  bio: "Holds the high score on all nineteen machines in the pier arcade, under nineteen different rude names. The owner banned her, then had to hire her to fix them. WHISTLE only ever managed the first part.",
  quote: "You moved first! I saw your knees! I always see the knees!",
  stats: ratings(81, 78, 92, 78, 48, 88, 79, 32, 46, 50),
  perk: "extra_ball",
  hand: "R",
  release: 1.08,
  sigTrick: "roulette",
  sigDunk: "hammer",
  taunt: "switch",
  voice: 1.3,
  body: {
    height: 1.7,
    bulk: .4,
    muscle: .48,
    shoulders: .92,
    hips: 1.12,
    chest: .42,
    belly: .08,
    legs: .97,
    arms: .96,
    head: 1.08
  },
  look: {
    skin: "#f0c3a6",
    face: {
      eyes: "wide",
      eyeColor: "#6a8f3c",
      nose: "button",
      jaw: "round",
      brows: "arched",
      lips: .6,
      freckles: true,
      lipColor: "#e23f63",
      head: "chestnut"
    },
    hair: {
      style: "space_buns",
      color: "#f2603f",
      tips: oceanPalette.gold
    },
    facialHair: "none",
    top: {
      type: "tee",
      base: oceanPalette.sea,
      trim: oceanPalette.gold,
      accent: oceanPalette.foam,
      pattern: "sides",
      text: "EXTRA BALL",
      number: "19",
      cut: {
        hem: "round",
        long: .004,
        wide: 1.05,
        tuck: [.3, .26],
        rolled: true,
        seam: "raglan"
      }
    },
    bottom: {
      type: "tights_shorts",
      base: oceanPalette.coral,
      trim: oceanPalette.foam,
      accent: oceanPalette.foam,
      pattern: "checker",
      under: oceanPalette.deep
    },
    shoes: {
      type: "high",
      base: oceanPalette.foam,
      sole: oceanPalette.coral,
      accent: oceanPalette.gold,
      sock: oceanPalette.gold,
      sockH: .3,
      model: 1,
      slouch: .7,
      slip: .014
    },
    acc: [{
      type: "visor",
      color: oceanPalette.coral,
      color2: oceanPalette.gold
    }, {
      type: "knees",
      color: oceanPalette.gold,
      color2: oceanPalette.deep
    }, {
      type: "wrist_l",
      color: oceanPalette.foam,
      color2: oceanPalette.coral
    }],
    nails: "#ff5468",
    marks: [{
      on: "arm_l",
      kind: "plaster",
      u: .45,
      s: 1.4,
      a: -.3,
      color: "#8fe3ff"
    }],
    carry: "joystick"
  }
}, {
  id: "pipa",
  name: "Caio Bentevi",
  nick: "PIPA",
  crew: "kite-club",
  from: "Blue door, step 316",
  pos: "GUARD",
  bio: "Has cut two hundred and six kites out of the sky over Morro Alto and returned every one with a note. The notes are what people are angry about.",
  quote: "You pull, I give you line. You pull, I give you line. Then, snip.",
  stats: ratings(76, 74, 94, 86, 48, 94, 76, 28, 42, 40),
  perk: "tailwind",
  hand: "L",
  release: 1.1,
  sigTrick: "leash",
  sigDunk: "slam",
  taunt: "kite",
  voice: 1.22,
  body: {
    height: 1.66,
    bulk: .14,
    muscle: .45,
    shoulders: .9,
    hips: .88,
    chest: 0,
    belly: 0,
    legs: 1.03,
    arms: 1.03,
    head: 1.12
  },
  look: {
    skin: "#a87144",
    face: {
      eyes: "round",
      eyeColor: "#3b2413",
      nose: "flat",
      jaw: "pointed",
      brows: "thin",
      lips: .3,
      freckles: true,
      head: "bulb",
      teeth: "gap"
    },
    hair: {
      style: "curly",
      color: "#40291e",
      tips: "#c9792e"
    },
    facialHair: "none",
    top: {
      type: "crop",
      base: primaryPalette.yellow,
      trim: primaryPalette.navy,
      accent: primaryPalette.pink,
      pattern: "halves",
      number: "16",
      cut: {
        long: .01,
        wide: 1.25,
        arm: [1.6, 1.3],
        seam: "drop"
      }
    },
    bottom: {
      type: "long_shorts",
      base: primaryPalette.sky,
      trim: primaryPalette.yellow,
      accent: primaryPalette.paper,
      pattern: "rays",
      wear: {
        tug: [1, .024],
        lace: [.075, .105]
      }
    },
    shoes: {
      type: "low",
      base: primaryPalette.pink,
      sole: primaryPalette.paper,
      accent: primaryPalette.yellow,
      sock: primaryPalette.paper,
      sockH: .25,
      model: 1,
      slouch: .8
    },
    acc: [{
      type: "bracelets",
      color: primaryPalette.pink,
      color2: primaryPalette.yellow,
      kind: "friends"
    }, {
      type: "tape_l",
      color: primaryPalette.paper,
      text: "FLY!"
    }],
    nails: "#2fb4ff",
    marks: [{
      on: "leg_l",
      kind: "plaster",
      u: .27,
      s: 1.02,
      a: .35,
      color: "#ff7fb2"
    }],
    carry: "kitetail"
  }
}, {
  id: "ladeira",
  name: "Jussara Montes",
  nick: "LADEIRA",
  crew: "kite-club",
  from: "The bottom of the steps",
  pos: "WING",
  bio: "Runs the four hundred steps of Morro Alto before breakfast and delivers the hill's mail on the way. Guarding you is her rest day. Tells everybody LEDGE is scared of stairs. Puts it on postcards.",
  quote: "Tired? Good. That was step forty.",
  stats: ratings(63, 56, 66, 64, 65, 83, 96, 60, 61, 71),
  perk: "uphill_battle",
  hand: "R",
  release: .99,
  sigTrick: "leash",
  sigDunk: "stairwell",
  taunt: "stare",
  voice: 1.1,
  body: {
    height: 1.84,
    bulk: .46,
    muscle: .8,
    shoulders: 1,
    hips: 1.05,
    chest: .4,
    belly: 0,
    legs: 1.07,
    arms: 1,
    head: .96
  },
  look: {
    skin: "#8e583d",
    face: {
      eyes: "almond",
      eyeColor: "#2f1c11",
      nose: "hook",
      jaw: "pointed",
      brows: "arched",
      lips: .65,
      head: "mask"
    },
    hair: {
      style: "high_pony",
      color: "#2b201c",
      tie: "#ffd21f",
      laid: true
    },
    facialHair: "none",
    top: {
      type: "tank",
      base: primaryPalette.green,
      trim: primaryPalette.yellow,
      accent: primaryPalette.navy,
      pattern: "sash",
      number: "40",
      cut: {
        hem: "round",
        long: -.04,
        wide: .62,
        vee: true
      }
    },
    bottom: {
      type: "tights_shorts",
      base: primaryPalette.navy,
      trim: primaryPalette.yellow,
      accent: primaryPalette.yellow,
      pattern: "sides",
      under: primaryPalette.pink
    },
    shoes: {
      type: "runner",
      base: primaryPalette.yellow,
      sole: primaryPalette.paper,
      accent: primaryPalette.green,
      sock: primaryPalette.paper,
      sockH: .3,
      model: 1,
      lace2: "#3b2a5a"
    },
    acc: [{
      type: "headband",
      color: primaryPalette.pink,
      color2: primaryPalette.yellow
    }, {
      type: "sleeve_r",
      color: primaryPalette.yellow,
      color2: primaryPalette.navy,
      kind: "steps"
    }, {
      type: "watch",
      color: primaryPalette.paper,
      color2: primaryPalette.pink
    }],
    marks: [{
      on: "arm_l",
      kind: "scar",
      u: .42,
      s: 1.34,
      a: .2,
      len: .05
    }],
    carry: "postbag"
  }
}, {
  id: "trovao",
  name: "Anselmo Rochedo",
  nick: "TROVAO",
  crew: "kite-club",
  from: "The rehearsal shed",
  pos: "BIG",
  bio: "Leads ninety drummers at carnival and teaches the school recorder group on Tuesdays, which he says is harder. Has paid for six new hoops on his street. OHM asked the ninety to keep it down. Once.",
  quote: "Hear that gap before the big drum? That's me, still in the air.",
  stats: ratings(54, 34, 50, 52, 95, 63, 57, 76, 80, 84),
  perk: "thunderclap",
  hand: "R",
  release: .91,
  sigTrick: "shoulders",
  sigDunk: "scorpion",
  taunt: "crowd",
  voice: .74,
  body: {
    height: 2.04,
    bulk: .74,
    muscle: .88,
    shoulders: 1.18,
    hips: .95,
    chest: 0,
    belly: .08,
    legs: .98,
    arms: 1.06,
    head: 1
  },
  look: {
    skin: "#633d29",
    face: {
      eyes: "hooded",
      eyeColor: "#23140d",
      nose: "broad",
      jaw: "heavy",
      brows: "angry",
      lips: .8,
      paint: {
        style: "dots",
        color: primaryPalette.yellow
      },
      head: "anvil",
      lines: .35
    },
    hair: {
      style: "frohawk",
      color: "#282224",
      tips: primaryPalette.pink,
      shave: "bolt"
    },
    facialHair: "goatee",
    top: {
      type: "cutoff",
      base: primaryPalette.pink,
      trim: primaryPalette.navy,
      accent: primaryPalette.yellow,
      pattern: "bolts",
      number: "44",
      cut: {
        hem: "slit",
        long: .016,
        wide: 1.3,
        hole: [.03, 0],
        vee: true
      }
    },
    bottom: {
      type: "long_shorts",
      base: primaryPalette.green,
      trim: primaryPalette.yellow,
      accent: primaryPalette.paper,
      pattern: "zigzag",
      wear: {
        tug: [1, .02]
      }
    },
    shoes: {
      type: "high",
      base: primaryPalette.yellow,
      sole: primaryPalette.paper,
      accent: primaryPalette.pink,
      sock: primaryPalette.paper,
      sockH: .5,
      model: 0,
      slouch: 0
    },
    acc: [{
      type: "chain_heavy",
      color: "#ffcb42"
    }, {
      type: "tape_l",
      color: primaryPalette.paper,
      text: "BOOM"
    }, {
      type: "tape_r",
      color: primaryPalette.paper,
      text: "BOOM"
    }, {
      type: "elbow_r",
      color: primaryPalette.sky
    }],
    carry: "mallets"
  }
}, {
  id: "matinee",
  name: "Vera Quillon",
  nick: "MATINEE",
  crew: "dust-devils",
  from: "Ticket booth, Mirage Drive-In",
  pos: "GUARD",
  bio: "Sells the tickets, runs the projector and reviews the film through your car window while you're watching it. Takes the same jumper every time, because why reshoot a perfect scene. Yours, she would cut.",
  quote: "You've all seen how this ends. I'll run it again for the back row.",
  stats: ratings(90, 84, 76, 72, 46, 77, 63, 34, 44, 45),
  perk: "double_feature",
  hand: "R",
  release: 1.06,
  sigTrick: "rainbow",
  sigDunk: "hammer",
  taunt: "bow",
  voice: 1.14,
  body: {
    height: 1.82,
    bulk: .3,
    muscle: .6,
    shoulders: .96,
    hips: 1.02,
    chest: .34,
    belly: 0,
    legs: 1.08,
    arms: 1.03,
    head: .98
  },
  look: {
    skin: "#b2764d",
    face: {
      eyes: "almond",
      eyeColor: "#5c3a1c",
      nose: "straight",
      jaw: "pointed",
      brows: "arched",
      lips: .75,
      lipColor: "#c8352e",
      head: "petal",
      moles: [[1.95, 6.45, .15]]
    },
    hair: {
      style: "afro",
      color: "#573620",
      tips: rustPalette.gold
    },
    facialHair: "none",
    top: {
      type: "tank_over_tee",
      base: rustPalette.gold,
      trim: "#50298a",
      accent: rustPalette.rust,
      pattern: "rays",
      text: "DAY",
      number: "2",
      under: rustPalette.cream,
      cut: {
        vee: true,
        arm: [.7, .8],
        tuck: [1.3, .35]
      }
    },
    bottom: {
      type: "shorts",
      base: rustPalette.cream,
      trim: rustPalette.rust,
      accent: rustPalette.gold,
      pattern: "sides",
      wear: {
        tug: [0, .006]
      }
    },
    shoes: {
      type: "high",
      base: rustPalette.rust,
      sole: rustPalette.cream,
      accent: rustPalette.gold,
      sock: rustPalette.cream,
      sockH: .5,
      model: 1,
      slouch: 0
    },
    acc: [{
      type: "shades",
      color: "#ffcf4a",
      color2: "#ffe9a8"
    }, {
      type: "sleeve_r",
      color: rustPalette.rust,
      color2: rustPalette.gold,
      kind: "rays"
    }, {
      type: "earrings",
      color: "#ffcf4a",
      kind: "big"
    }, {
      type: "knee_l",
      color: rustPalette.gold
    }],
    nails: "#ffb021",
    carry: "tickets"
  }
}, {
  id: "midnight",
  name: "Nova Quillon",
  nick: "MIDNIGHT",
  crew: "dust-devils",
  from: "Last row, headlights off",
  pos: "GUARD",
  bio: "Works the late show, where she has picked up forty-one wallets from under the seats and handed in forty. Nobody has asked her about the other one twice. RIPTIDE is still working up to once.",
  quote: "Check your pockets. Now check the score.",
  stats: ratings(77, 73, 82, 74, 66, 82, 83, 40, 48, 51),
  perk: "late_show",
  hand: "L",
  release: 1.03,
  sigTrick: "pendulum",
  sigDunk: "eclipse",
  taunt: "dimmer",
  voice: 1.08,
  body: {
    height: 1.82,
    bulk: .3,
    muscle: .6,
    shoulders: .96,
    hips: 1.02,
    chest: .34,
    belly: 0,
    legs: 1.08,
    arms: 1.03,
    head: .98
  },
  look: {
    skin: "#b2764d",
    face: {
      eyes: "almond",
      eyeColor: "#5c3a1c",
      nose: "straight",
      jaw: "pointed",
      brows: "arched",
      lips: .75,
      lipColor: "#5d2d8a",
      head: "petal",
      moles: [[-1.95, 6.45, .15]]
    },
    hair: {
      style: "puffs",
      color: "#292334",
      tips: rustPalette.turq,
      tie: "#f7f1e6",
      laid: true
    },
    facialHair: "none",
    top: {
      type: "tank_over_tee",
      base: rustPalette.plum,
      trim: rustPalette.gold,
      accent: "#15908c",
      pattern: "rays",
      text: "NIGHT",
      number: "12",
      under: rustPalette.turq,
      cut: {
        arm: [1.45, 1.4],
        tuck: [-1.3, .35]
      }
    },
    bottom: {
      type: "shorts",
      base: rustPalette.turq,
      trim: rustPalette.plum,
      accent: rustPalette.plum,
      pattern: "sides",
      wear: {
        satin: true
      }
    },
    shoes: {
      type: "high",
      base: rustPalette.cream,
      sole: rustPalette.plum,
      accent: rustPalette.turq,
      sock: rustPalette.plum,
      sockH: .5,
      model: 2,
      slouch: .4
    },
    acc: [{
      type: "sleeve_l",
      color: rustPalette.plum,
      color2: rustPalette.turq,
      kind: "moons"
    }, {
      type: "earrings",
      color: "#dfe9ee",
      kind: "moon"
    }, {
      type: "chain",
      color: "#dfe9ee",
      kind: "sickle"
    }, {
      type: "knee_r",
      color: rustPalette.cream
    }],
    nails: "#17a79b",
    carry: "chain"
  }
}, {
  id: "tumbleweed",
  name: "Hank Dubray",
  nick: "TUMBLEWEED",
  crew: "dust-devils",
  from: "The cab of a truck named Mabel",
  pos: "BIG",
  bio: "Two million miles with one cassette jammed in the deck, so he knows a good hook when he hears one. His own has been blocked once, by a bird. The bird lived in REDWOOD's hair. That is not nothing.",
  quote: "I've been overtaken by a house, son. You don't rattle me.",
  stats: ratings(86, 47, 41, 69, 63, 50, 62, 79, 90, 86),
  perk: "road_worn",
  hand: "L",
  release: .93,
  sigTrick: "leash",
  sigDunk: "hammer",
  taunt: "brush",
  voice: .82,
  body: {
    height: 2,
    bulk: .8,
    muscle: .45,
    shoulders: 1.08,
    hips: 1.06,
    chest: 0,
    belly: .9,
    legs: .97,
    arms: 1.02,
    head: 1.04
  },
  look: {
    skin: "#d8a683",
    face: {
      eyes: "hooded",
      eyeColor: "#9cc3d4",
      nose: "hook",
      jaw: "heavy",
      brows: "thick",
      lips: .35,
      lines: .85,
      head: "block"
    },
    hair: {
      style: "mullet",
      color: "#84431d",
      tips: "#c98f5a",
      line: "high"
    },
    facialHair: "muttonchops",
    top: {
      type: "vest",
      base: rustPalette.denim,
      trim: rustPalette.cream,
      accent: rustPalette.rust,
      pattern: "solid",
      text: "MABEL",
      number: "80",
      under: rustPalette.rust,
      cut: {
        long: .014,
        tuck: true,
        arm: [.92, 1]
      }
    },
    bottom: {
      type: "track_pants",
      base: "#80482a",
      trim: rustPalette.gold,
      accent: rustPalette.gold,
      pattern: "sides",
      wear: {
        snaps: true,
        open: [0, .15]
      }
    },
    shoes: {
      type: "boot",
      base: "#dc9d4c",
      sole: "#48342a",
      accent: rustPalette.rust,
      sock: rustPalette.cream,
      sockH: .2,
      model: 1,
      scuff: 5,
      slouch: .6
    },
    acc: [{
      type: "cap",
      color: rustPalette.turq,
      color2: rustPalette.cream
    }, {
      type: "tattoo_r",
      color: "#384f76"
    }, {
      type: "watch",
      color: "#d5dde2",
      color2: "#80482a",
      kind: "west"
    }],
    tan: .62,
    pinned: "pins"
  }
}, {
  id: "forklift",
  name: "Magnus Haldorsen",
  nick: "FORKLIFT",
  crew: "cold-storage",
  from: "Bay 6, Port Varrow",
  pos: "BIG",
  bio: "The real forklift broke in March and nobody has filed the paperwork, because Magnus is quicker. He knits his own beanies, and yours too if he hears you're cold. Then he puts you on a shelf.",
  quote: "Excuse me. Excuse me. I did say excuse me.",
  stats: ratings(46, 20, 28, 48, 79, 35, 50, 82, 91, 99),
  perk: "heavy_load",
  hand: "R",
  release: .88,
  sigTrick: "shoulders",
  sigDunk: "breaker",
  taunt: "flex",
  voice: .71,
  body: {
    height: 2.08,
    bulk: 1,
    muscle: .72,
    shoulders: 1.2,
    hips: 1.14,
    chest: 0,
    belly: .5,
    legs: .95,
    arms: 1.04,
    head: 1.02
  },
  look: {
    skin: "#f2bda8",
    face: {
      eyes: "narrow",
      eyeColor: "#5b8fb0",
      nose: "broad",
      jaw: "heavy",
      brows: "thick",
      lips: .35,
      lines: .3,
      head: "barrel"
    },
    hair: {
      style: "shag",
      color: "#c8772f"
    },
    facialHair: "full_beard",
    top: {
      type: "overalls",
      base: citrusPalette.orange,
      trim: citrusPalette.navy,
      accent: citrusPalette.ice,
      pattern: "solid",
      text: "BAY 6",
      number: "99",
      under: citrusPalette.ice,
      cut: {
        arm: [.94, 1.1],
        rolled: true
      }
    },
    bottom: {
      type: "cargo_shorts",
      base: citrusPalette.orange,
      trim: citrusPalette.navy,
      accent: citrusPalette.ice,
      pattern: "solid"
    },
    shoes: {
      type: "boot",
      base: citrusPalette.navy,
      sole: citrusPalette.coal,
      accent: citrusPalette.orange,
      sock: citrusPalette.white,
      sockH: .5,
      model: 0,
      slouch: .8,
      slip: .016
    },
    acc: [{
      type: "beanie",
      color: citrusPalette.navy,
      color2: citrusPalette.ice
    }, {
      type: "tool_belt",
      color: "#9a5a2c",
      color2: "#dbe5ea"
    }, {
      type: "gloves",
      color: "#ffd23f",
      color2: citrusPalette.navy,
      kind: "work"
    }],
    pinned: "yarn"
  }
}, {
  id: "blackice",
  name: "Noor Vasik",
  nick: "BLACK ICE",
  crew: "cold-storage",
  from: "Not on the manifest",
  pos: "WING",
  bio: "In four years eleven full containers have left the port empty, and she was always seen somewhere else. BIG BATCH is missing two tons of rice. Her crew has heard her speak twice, and one was a sneeze.",
  quote: "You had it a second ago.",
  stats: ratings(62, 58, 78, 66, 56, 84, 97, 50, 46, 50),
  perk: "black_ice",
  hand: "L",
  release: 1.02,
  sigTrick: "pendulum",
  sigDunk: "slam",
  taunt: "stare",
  voice: 1.12,
  body: {
    height: 1.8,
    bulk: .26,
    muscle: .7,
    shoulders: .94,
    hips: .96,
    chest: .24,
    belly: 0,
    legs: 1.04,
    arms: 1.06,
    head: .96
  },
  look: {
    skin: "#d3a577",
    face: {
      eyes: "narrow",
      eyeColor: "#7cc4d8",
      nose: "straight",
      jaw: "pointed",
      brows: "angry",
      lips: .5,
      head: "fox"
    },
    hair: {
      style: "braids_long",
      color: "#262431",
      tips: citrusPalette.ice,
      beads: {
        color: "#cfdbe8",
        metal: true,
        every: 5
      }
    },
    facialHair: "none",
    top: {
      type: "longsleeve",
      base: citrusPalette.coal,
      trim: citrusPalette.ice,
      accent: citrusPalette.ice,
      pattern: "sides",
      number: "11",
      cut: {
        long: -.034,
        wide: .42,
        arm: [1, .7],
        edge: 1.5
      }
    },
    bottom: {
      type: "cargo_shorts",
      base: citrusPalette.ice,
      trim: citrusPalette.coal,
      accent: citrusPalette.navy,
      pattern: "solid"
    },
    shoes: {
      type: "low",
      base: citrusPalette.white,
      sole: citrusPalette.orange,
      accent: citrusPalette.coal,
      sock: citrusPalette.coal,
      sockH: .1,
      model: 1
    },
    acc: [{
      type: "half_mask",
      color: citrusPalette.ice,
      color2: citrusPalette.navy
    }, {
      type: "glove_l",
      color: citrusPalette.orange,
      color2: citrusPalette.coal
    }, {
      type: "legsleeve_l",
      color: citrusPalette.coal,
      color2: citrusPalette.ice,
      kind: "shards"
    }, {
      type: "legsleeve_r",
      color: citrusPalette.coal,
      color2: citrusPalette.ice,
      kind: "shards"
    }],
    carry: "label"
  }
}, {
  id: "zero",
  name: "Elias Kettunen",
  nick: "ZERO",
  crew: "cold-storage",
  from: "Weather post, north breakwater",
  pos: "WING",
  bio: 'Reads the port thermometer every hour and has rounded up once, for a birthday. Page one of his notebook of misses is still not full. Ate level five at Stall 9 and said "mild". People moved their chairs back.',
  quote: "It went in.",
  stats: ratings(95, 86, 68, 60, 48, 67, 62, 42, 50, 52),
  perk: "cold_blooded",
  hand: "R",
  release: .97,
  sigTrick: "pendulum",
  sigDunk: "slam",
  taunt: "stare",
  voice: .92,
  body: {
    height: 1.9,
    bulk: .38,
    muscle: .62,
    shoulders: 1,
    hips: .92,
    chest: 0,
    belly: 0,
    legs: 1.02,
    arms: 1,
    head: .96
  },
  look: {
    skin: "#f2d8c9",
    face: {
      eyes: "hooded",
      eyeColor: "#9db4c4",
      nose: "straight",
      jaw: "square",
      brows: "thick",
      lips: .3,
      head: "slab"
    },
    hair: {
      style: "buzz",
      color: "#cdb377",
      line: "sharp",
      shave: "slashes",
      pin: "pencil"
    },
    facialHair: "none",
    top: {
      type: "tank",
      base: citrusPalette.ice,
      trim: citrusPalette.navy,
      accent: citrusPalette.white,
      pattern: "pinstripes",
      number: "0",
      cut: {
        wide: .8,
        tuck: true
      }
    },
    bottom: {
      type: "shorts",
      base: citrusPalette.navy,
      trim: citrusPalette.orange,
      accent: citrusPalette.white,
      pattern: "solid",
      wear: {
        tug: [1, .016],
        lace: [.036, .05],
        satin: true
      }
    },
    shoes: {
      type: "mid",
      base: citrusPalette.orange,
      sole: citrusPalette.white,
      accent: citrusPalette.navy,
      sock: citrusPalette.white,
      sockH: .4,
      model: 1,
      slouch: .6,
      slip: .03
    },
    acc: [{
      type: "cap",
      color: citrusPalette.orange,
      color2: citrusPalette.navy
    }],
    tan: .5,
    marks: [{
      on: "leg_r",
      kind: "scar",
      u: .22,
      s: 1,
      a: -.1,
      len: .06
    }],
    carry: "notebook"
  }
}, {
  id: "extraspicy",
  name: "Posy Tran",
  nick: "EXTRA SPICY",
  crew: "midnight-snack",
  from: "Stall 9, Lantern Row",
  pos: "GUARD",
  bio: 'Third generation at Stall 9, where level five makes grown men call their mothers. She eats level seven before tip-off, from the pot, looking at you. ZERO called five "mild". There is a level eight now.',
  quote: "That's two that's four that's six are you writing this down?",
  stats: ratings(79, 94, 83, 71, 42, 84, 66, 28, 38, 40),
  perk: "extra_spicy",
  hand: "R",
  release: 1.15,
  sigTrick: "rainbow",
  sigDunk: "hammer",
  taunt: "phone",
  voice: 1.4,
  body: {
    height: 1.74,
    bulk: .28,
    muscle: .5,
    shoulders: .92,
    hips: 1,
    chest: .3,
    belly: 0,
    legs: 1,
    arms: .97,
    head: 1.06
  },
  look: {
    skin: "#e9bb8f",
    face: {
      eyes: "almond",
      eyeColor: "#2f1d14",
      nose: "button",
      jaw: "pointed",
      brows: "angry",
      lips: .55,
      lipColor: "#d4262e",
      head: "kite",
      moles: [[-2.5, 5.95, .13]]
    },
    hair: {
      style: "spikes",
      color: "#282224",
      tips: "#ff2f2f"
    },
    facialHair: "none",
    top: {
      type: "crop",
      base: jadePalette.red,
      trim: jadePalette.rice,
      accent: "#ff9420",
      pattern: "flames",
      text: "LEVEL",
      number: "7",
      cut: {
        long: -.004,
        wide: .7,
        rolled: true
      }
    },
    bottom: {
      type: "shorts",
      base: jadePalette.jade,
      trim: jadePalette.gold,
      accent: jadePalette.gold,
      pattern: "solid",
      wear: {
        lace: "bow",
        satin: true
      }
    },
    shoes: {
      type: "high",
      base: jadePalette.gold,
      sole: jadePalette.rice,
      accent: jadePalette.red,
      sock: jadePalette.soy,
      sockH: .35,
      model: 1,
      slouch: .3
    },
    acc: [{
      type: "apron",
      color: jadePalette.rice,
      color2: jadePalette.red,
      kind: "pepper"
    }, {
      type: "earrings",
      color: jadePalette.gold,
      kind: "pepper"
    }, {
      type: "wrist_r",
      color: jadePalette.gold,
      color2: jadePalette.red
    }]
  }
}, {
  id: "bigbatch",
  name: "Gus Palu",
  nick: "BIG BATCH",
  crew: "midnight-snack",
  from: "The kitchen behind Stall 9",
  pos: "BIG",
  bio: `Cooks for two hundred a night from a recipe that begins "get a bigger pot". Will take a rebound out of your hands and then ask if you've eaten. The only person he won't feed is BLACK ICE, and she knows why.`,
  quote: "Sit, sit. You look tired. I'll get that one, you sit.",
  stats: ratings(62, 38, 41, 73, 75, 49, 61, 80, 95, 90),
  perk: "family_size",
  hand: "R",
  release: .92,
  sigTrick: "halo",
  sigDunk: "pump",
  taunt: "sweep",
  voice: .84,
  body: {
    height: 2.03,
    bulk: .92,
    muscle: .5,
    shoulders: 1.08,
    hips: 1.2,
    chest: 0,
    belly: .8,
    legs: .95,
    arms: .98,
    head: 1.08
  },
  look: {
    skin: "#b17c50",
    face: {
      eyes: "round",
      eyeColor: "#2f1c12",
      nose: "broad",
      jaw: "round",
      brows: "thick",
      lips: .65,
      lines: .4,
      head: "dumpling",
      moles: [[-4.3, 9, .16]]
    },
    hair: {
      style: "ponytail",
      color: "#2b201c",
      tie: "#e8b93c"
    },
    facialHair: "beard",
    top: {
      type: "tee",
      base: jadePalette.rice,
      trim: jadePalette.red,
      accent: jadePalette.gold,
      pattern: "solid",
      number: "22",
      cut: {
        long: .022,
        wide: 1.2,
        arm: [1.38, 1.5],
        worn: true,
        low: true
      }
    },
    bottom: {
      type: "long_shorts",
      base: jadePalette.soy,
      trim: jadePalette.gold,
      accent: jadePalette.rice,
      pattern: "checker"
    },
    shoes: {
      type: "mid",
      base: jadePalette.red,
      sole: jadePalette.rice,
      accent: jadePalette.gold,
      sock: jadePalette.rice,
      sockH: .3,
      model: 1,
      tape: "#f2e6c8",
      slouch: .9
    },
    acc: [{
      type: "towel",
      color: jadePalette.gold,
      color2: jadePalette.red,
      text: "SECONDS"
    }, {
      type: "bandana",
      color: jadePalette.red,
      color2: jadePalette.rice
    }, {
      type: "tattoo_l",
      color: "#392a26"
    }],
    carry: "spoon"
  }
}, {
  id: "steam",
  name: "Jae Seol",
  nick: "STEAM",
  crew: "midnight-snack",
  from: "Somewhere by the kettles",
  pos: "WING",
  bio: "Runs a tea stall that nobody has managed to find twice. He says it hasn't moved, and he says it from behind you. Went out for napkins in March. His crew has stopped asking.",
  quote: "Take your time. I left a while ago.",
  stats: ratings(79, 71, 90, 77, 67, 81, 75, 45, 49, 50),
  perk: "smoke_screen",
  hand: "L",
  release: 1.04,
  sigTrick: "roulette",
  sigDunk: "reverse",
  taunt: "dimmer",
  voice: 1,
  body: {
    height: 1.86,
    bulk: .22,
    muscle: .55,
    shoulders: .98,
    hips: .9,
    chest: 0,
    belly: 0,
    legs: 1.05,
    arms: 1.02,
    head: .97
  },
  look: {
    skin: "#efcaa5",
    face: {
      eyes: "narrow",
      eyeColor: "#2fae9c",
      nose: "straight",
      jaw: "pointed",
      brows: "straight",
      lips: .45,
      head: "candle",
      moles: [[2.5, 9.45, .12]]
    },
    hair: {
      style: "long",
      color: "#262431",
      tips: "#a6f2e2",
      wave: .12
    },
    facialHair: "none",
    top: {
      type: "track_jacket",
      base: jadePalette.jade,
      trim: jadePalette.soy,
      accent: jadePalette.rice,
      pattern: "fade",
      number: "9",
      cut: {
        long: -.034,
        wide: 1.25,
        arm: [1, 1.35],
        seam: "raglan",
        low: true
      }
    },
    bottom: {
      type: "track_pants",
      base: jadePalette.soy,
      trim: jadePalette.gold,
      accent: jadePalette.gold,
      pattern: "sides",
      wear: {
        open: [0, .075]
      }
    },
    shoes: {
      type: "low",
      base: jadePalette.rice,
      sole: jadePalette.gold,
      accent: jadePalette.red,
      sock: jadePalette.rice,
      sockH: .2,
      model: 0,
      slouch: .3
    },
    acc: [{
      type: "scarf",
      color: jadePalette.gold,
      color2: "#e58f1f"
    }, {
      type: "earrings",
      color: "#dfe9ee",
      kind: "bar"
    }],
    carry: "mug"
  }
}, {
  id: "thorn",
  name: "Bram Nettles",
  nick: "THORN",
  crew: "nightshade",
  from: "The potting shed",
  pos: "WING",
  bio: "Head groundskeeper at Wrenfield, where he names a rose after anybody who beats him. There are four, and he waters them every day. There were others, until CANNONBALL found the reflecting pool.",
  quote: "Watch the bushes. I'm the bushes.",
  stats: ratings(56, 48, 66, 54, 66, 75, 90, 55, 56, 80),
  perk: "barbed",
  hand: "R",
  release: .97,
  sigTrick: "shoulders",
  sigDunk: "stairwell",
  taunt: "sweep",
  voice: .9,
  body: {
    height: 1.9,
    bulk: .5,
    muscle: .9,
    shoulders: 1.08,
    hips: .93,
    chest: 0,
    belly: 0,
    legs: 1,
    arms: 1.08,
    head: .96
  },
  look: {
    skin: "#f4cab6",
    face: {
      eyes: "narrow",
      eyeColor: "#4d8a4a",
      nose: "hook",
      jaw: "long",
      brows: "angry",
      lips: .35,
      freckles: true,
      scar: "cheek",
      head: "thistle",
      teeth: "chip",
      lines: .35
    },
    hair: {
      style: "mohawk",
      color: "#3fdc5e"
    },
    facialHair: "goatee",
    top: {
      type: "cutoff",
      base: violetPalette.violet,
      trim: "#7df694",
      accent: violetPalette.green,
      pattern: "splatter",
      text: "KEEP OFF",
      number: "65",
      cut: {
        hem: "round",
        long: -.022,
        wide: .9,
        hole: [.04, .012],
        worn: true
      }
    },
    bottom: {
      type: "cargo_shorts",
      base: violetPalette.moss,
      trim: "#a9dc72",
      accent: "#4fae5f",
      pattern: "camo",
      wear: {
        flap: 1
      }
    },
    shoes: {
      type: "high",
      base: violetPalette.cream,
      sole: violetPalette.violet,
      accent: violetPalette.green,
      sock: violetPalette.violet,
      sockH: .6,
      model: 2,
      slouch: 1,
      slip: .06
    },
    acc: [{
      type: "gloves",
      color: violetPalette.brass,
      color2: violetPalette.moss,
      kind: "dipped"
    }, {
      type: "elbow_l",
      color: "#4fdc6e"
    }, {
      type: "elbow_r",
      color: "#4fdc6e"
    }, {
      type: "tattoo_neck",
      color: "#3f7a52"
    }],
    nails: "#231c2e",
    carry: "shears"
  }
}, {
  id: "orchid",
  name: "Odalys Verbena",
  nick: "ORCHID",
  crew: "nightshade",
  from: "East Gallery, second balcony",
  pos: "WING",
  bio: "Judges flower shows on weekends and once made a dahlia cry. Gave FUNNEL CAKE's bouquet a three and considers that generous. Takes nineteen warm-up shots, and starts over if the eighteenth looks untidy.",
  quote: "Again, please, but with your feet this time.",
  stats: ratings(89, 80, 80, 87, 58, 72, 66, 42, 52, 46),
  perk: "full_bloom",
  hand: "R",
  release: 1,
  sigTrick: "halo",
  sigDunk: "tomahawk",
  taunt: "bow",
  voice: 1.06,
  body: {
    height: 1.86,
    bulk: .32,
    muscle: .6,
    shoulders: .95,
    hips: 1.08,
    chest: .4,
    belly: 0,
    legs: 1.08,
    arms: 1.04,
    head: .95
  },
  look: {
    skin: "#8d543e",
    face: {
      eyes: "almond",
      eyeColor: "#3b2114",
      nose: "straight",
      jaw: "pointed",
      brows: "arched",
      lips: .8,
      lipColor: "#b3315e",
      head: "egg",
      moles: [[3.7, 9, .12]],
      lines: .3
    },
    hair: {
      style: "braids_long",
      color: "#2c2022",
      tips: "#c77bff",
      beads: {
        color: "#ffd766",
        metal: true,
        every: 6
      },
      laid: true
    },
    facialHair: "none",
    top: {
      type: "tank",
      base: violetPalette.blush,
      trim: violetPalette.violet,
      accent: "#e58be6",
      pattern: "leaves",
      number: "8",
      cut: {
        hem: "round",
        long: -.02,
        tail: .044,
        wide: 1.15,
        hole: [-.05, .012]
      }
    },
    bottom: {
      type: "shorts",
      base: violetPalette.violet,
      trim: violetPalette.blush,
      accent: violetPalette.blush,
      pattern: "sides",
      wear: {
        lace: [.048, .034],
        satin: true
      }
    },
    shoes: {
      type: "mid",
      base: violetPalette.cream,
      sole: violetPalette.blush,
      accent: violetPalette.brass,
      sock: violetPalette.cream,
      sockH: .15,
      model: 1,
      slouch: .3
    },
    acc: [{
      type: "flower",
      color: "#e47bff",
      color2: "#ffd766"
    }, {
      type: "earrings",
      color: violetPalette.brass,
      kind: "leaf"
    }, {
      type: "sleeve_l",
      color: violetPalette.green,
      color2: violetPalette.brass,
      kind: "vine"
    }, {
      type: "legsleeve_l",
      color: violetPalette.green,
      color2: violetPalette.brass,
      kind: "vine"
    }],
    nails: "#8a4be0"
  }
}, {
  id: "redwood",
  name: "Cedric Alderman",
  nick: "REDWOOD",
  crew: "nightshade",
  from: "Planted here",
  pos: "BIG",
  bio: 'Nobody is sure of his age, and the plaque beside him just says "established". Birds have nested in the locs twice, and both times he canceled everything until June. One of them blocked TUMBLEWEED. He tells everybody.',
  quote: "I was standing here before there was a building to stand in.",
  stats: ratings(54, 34, 26, 50, 80, 37, 49, 96, 94, 88),
  perk: "canopy",
  hand: "R",
  release: .88,
  sigTrick: "leash",
  sigDunk: "cradle",
  taunt: "twostep",
  voice: .7,
  body: {
    height: 2.18,
    bulk: .72,
    muscle: .4,
    shoulders: 1.06,
    hips: 1.06,
    chest: 0,
    belly: .2,
    legs: 1,
    arms: 1.1,
    head: 1
  },
  look: {
    skin: "#7b5035",
    face: {
      eyes: "hooded",
      eyeColor: "#3a2415",
      nose: "broad",
      jaw: "long",
      brows: "thick",
      lips: .6,
      lines: 1,
      head: "trunk",
      moles: [[-4.6, 9.3, .2], [3.3, 8.4, .14]]
    },
    hair: {
      style: "locs_up",
      color: "#6a614c",
      tips: "#8fb35c",
      line: "high",
      beads: {
        color: "#9a5b2c",
        every: 3
      },
      pin: "feathers"
    },
    facialHair: "full_beard",
    top: {
      type: "longsleeve",
      base: violetPalette.green,
      trim: violetPalette.cream,
      accent: violetPalette.moss,
      pattern: "pinstripes",
      number: "98",
      cut: {
        arm: [.74, 1.35]
      }
    },
    bottom: {
      type: "long_shorts",
      base: "#b9542c",
      trim: violetPalette.cream,
      accent: violetPalette.brass,
      pattern: "leaves",
      wear: {
        tug: [0, .014]
      }
    },
    shoes: {
      type: "boot",
      base: violetPalette.brass,
      sole: "#49382d",
      accent: violetPalette.cream,
      sock: violetPalette.cream,
      sockH: .45,
      model: 1,
      slouch: .7
    },
    acc: [{
      type: "waist_shirt",
      color: violetPalette.violet,
      color2: violetPalette.blush
    }, {
      type: "pendant",
      color: violetPalette.brass,
      kind: "amber"
    }],
    marks: [{
      on: "arm_l",
      kind: "scar",
      u: .45,
      s: 1.66,
      a: -.4,
      len: .06
    }]
  }
}, {
  id: "breaker",
  name: "Cassius Vaul",
  nick: "BREAKER",
  crew: "kilowatt",
  from: "Top floor",
  pos: "WING",
  bio: "Wears the key to the city's main breaker around his neck and has promised it to whoever beats him up here. It has never been off the chain. Fired LATE FEE for telling a customer the truth. Now she has a microphone.",
  quote: "Enjoy the lights. They're mine.",
  stats: ratings(57, 48, 70, 56, 97, 74, 52, 46, 46, 62),
  perk: "short_circuit",
  hand: "R",
  release: 1,
  sigTrick: "rainbow",
  sigDunk: "breaker",
  taunt: "crown",
  voice: .88,
  body: {
    height: 1.98,
    bulk: .54,
    muscle: 1,
    shoulders: 1.15,
    hips: .93,
    chest: 0,
    belly: 0,
    legs: 1.06,
    arms: 1.07,
    head: .95
  },
  look: {
    skin: "#a06847",
    face: {
      eyes: "narrow",
      eyeColor: "#c98a2e",
      nose: "straight",
      jaw: "square",
      brows: "slit",
      lips: .55,
      head: "shield"
    },
    hair: {
      style: "fade",
      color: "#282224",
      tips: "#e0a52a"
    },
    facialHair: "chinstrap",
    top: {
      type: "hoodie_sl",
      base: goldPalette.black,
      trim: goldPalette.gold,
      accent: "#b57a12",
      pattern: "bolts",
      text: "KILOWATT",
      number: "1",
      cut: {
        long: -.034,
        wide: .72,
        hole: [-.03, .01],
        low: true
      }
    },
    bottom: {
      type: "shorts",
      base: goldPalette.gold,
      trim: goldPalette.black,
      accent: goldPalette.black,
      pattern: "sides",
      wear: {
        tug: [0, .012]
      }
    },
    shoes: {
      type: "high",
      base: goldPalette.white,
      sole: goldPalette.gold,
      accent: goldPalette.black,
      sock: goldPalette.white,
      sockH: .45,
      model: 2,
      slouch: 0
    },
    acc: [{
      type: "pendant",
      color: "#ffd45c",
      kind: "key"
    }, {
      type: "sleeve_l",
      color: goldPalette.black,
      color2: goldPalette.gold,
      kind: "bolts"
    }, {
      type: "legsleeve_r",
      color: goldPalette.black,
      color2: goldPalette.gold,
      kind: "bolts"
    }, {
      type: "wrist_r",
      color: goldPalette.gold,
      color2: goldPalette.black
    }],
    marks: [{
      on: "arm_r",
      kind: "scar",
      u: .42,
      s: .62,
      a: .35,
      len: .055
    }]
  }
}, {
  id: "filament",
  name: "Lumi Edevane",
  nick: "FILAMENT",
  crew: "kilowatt",
  from: "The mast",
  pos: "GUARD",
  bio: "Changes the warning lamps on the tallest mast in the city and eats her lunch up there. After that, nothing on a court looks far away. ANTENNA says her mast hums. She says that is applause.",
  quote: "Is this far? I honestly can't tell anymore.",
  stats: ratings(86, 98, 78, 72, 40, 68, 54, 30, 36, 32),
  perk: "incandescent",
  hand: "R",
  release: 1.1,
  sigTrick: "halo",
  sigDunk: "hammer",
  taunt: "switch",
  voice: 1.24,
  body: {
    height: 1.85,
    bulk: .06,
    muscle: .35,
    shoulders: .9,
    hips: .88,
    chest: .16,
    belly: 0,
    legs: 1.08,
    arms: 1.08,
    head: 1
  },
  look: {
    skin: "#734831",
    face: {
      eyes: "round",
      eyeColor: "#2b1a12",
      nose: "broad",
      jaw: "pointed",
      brows: "thin",
      lips: .7,
      head: "drop"
    },
    hair: {
      style: "bob",
      color: "#f6efd9",
      tips: "#ffe39a"
    },
    facialHair: "none",
    top: {
      type: "longsleeve",
      base: goldPalette.white,
      trim: goldPalette.black,
      accent: goldPalette.gold,
      pattern: "zigzag",
      number: "60",
      cut: {
        hem: "round",
        long: .026,
        wide: 1.6,
        arm: [1, 1.9],
        vee: true,
        seam: "drop"
      }
    },
    bottom: {
      type: "tights_shorts",
      base: goldPalette.black,
      trim: goldPalette.gold,
      accent: goldPalette.gold,
      pattern: "sides",
      under: goldPalette.gold
    },
    shoes: {
      type: "mid",
      base: goldPalette.white,
      sole: goldPalette.amber,
      accent: goldPalette.black,
      sock: goldPalette.white,
      sockH: .25,
      model: 0,
      slouch: .5
    },
    acc: [{
      type: "round_glasses",
      color: goldPalette.gold,
      color2: "#ffb43a",
      kind: "taped"
    }, {
      type: "gloves",
      color: goldPalette.black,
      color2: goldPalette.gold,
      kind: "holes"
    }],
    carry: "lamp"
  }
}, {
  id: "ohm",
  name: "Bastian Oduro",
  nick: "OHM",
  crew: "kilowatt",
  from: "Where you left him",
  pos: "BIG",
  bio: "Once stood through an entire fire alarm because he could tell it was a drill. Moves about four times a game, and the other crew can describe all of them. TROVAO's ninety drums did not move him either.",
  quote: "You ran all this way. That was kind of you.",
  stats: ratings(46, 34, 38, 56, 84, 38, 50, 90, 86, 84),
  perk: "grounded",
  hand: "R",
  release: .92,
  sigTrick: "leash",
  sigDunk: "glass",
  taunt: "dimmer",
  voice: .73,
  body: {
    height: 2.12,
    bulk: .78,
    muscle: .78,
    shoulders: 1.16,
    hips: 1.02,
    chest: 0,
    belly: .08,
    legs: 1.02,
    arms: 1.08,
    head: .94
  },
  look: {
    skin: "#593a2e",
    face: {
      eyes: "hooded",
      eyeColor: "#1f130d",
      nose: "broad",
      jaw: "square",
      brows: "straight",
      lips: .75,
      paint: {
        style: "bolt",
        color: goldPalette.gold
      },
      head: "cube",
      lines: .3
    },
    hair: {
      style: "bald",
      color: "#282224"
    },
    facialHair: "none",
    top: {
      type: "tank",
      base: goldPalette.gold,
      trim: goldPalette.black,
      accent: goldPalette.white,
      pattern: "chestband",
      number: "50",
      cut: {
        hem: "slit",
        long: .012,
        wide: 1.25,
        vee: true,
        edge: 1.6
      }
    },
    bottom: {
      type: "track_pants",
      base: goldPalette.white,
      trim: goldPalette.black,
      accent: goldPalette.gold,
      pattern: "sides",
      wear: {
        snaps: true
      }
    },
    shoes: {
      type: "low",
      base: goldPalette.black,
      sole: goldPalette.gold,
      accent: goldPalette.gold,
      sock: goldPalette.white,
      sockH: .1,
      model: 0
    },
    acc: [{
      type: "bracelets",
      color: "#9a5a30",
      color2: goldPalette.gold,
      kind: "ward"
    }, {
      type: "earrings",
      color: goldPalette.gold,
      kind: "hoop"
    }],
    carry: "tag"
  }
}];

export { crews, perkIds, perks, roster }
