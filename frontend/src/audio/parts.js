// Procedural score tables, instruments and beat scheduling. See issues 085.

import { noteFrequency } from './notation.js'

const drumPart = (use, db, parameters, pattern, overrides = {}) => ({
  kind: "drum",
  use,
  stem: "drum",
  db,
  p: parameters,
  pat: pattern,
  ...overrides
});
const melodicPart = (use, stem, db, parameters, pattern, overrides = {}) => ({
  kind: "mel",
  use,
  stem,
  db,
  p: parameters,
  pat: pattern,
  ...overrides
});
const chopPart = (use, db, pattern, overrides = {}) => ({
  kind: "chop",
  use,
  stem: "mid",
  db,
  pat: pattern,
  ...overrides
});
const deepKick = {
  dec: .2,
  hold: .03,
  knock: .9,
  punch: 1.5,
  sweep: .012,
  click: 1,
  tick: 2600,
  drive: 1.5,
  push: 2,
  space: .22,
  grit: 1
};
const tightKick = {
  dec: .17,
  hold: .02,
  knock: .8,
  punch: 1.8,
  sweep: .012,
  click: .95,
  drive: 1.6,
  push: 2
};
const brightSnare = {
  f: 230,
  dec: .2,
  body: .28,
  crack: 1.3,
  wires: 1.2,
  push: 4,
  bdec: .07,
  space: .35,
  t60: .4
};
const grittyHat = {
  dec: .12,
  grit: 1,
  lo: 5600,
  metal: .5
};
const shortHat = {
  dec: .085,
  lo: 7600,
  metal: .75
};
const metallicHat = {
  dec: .06,
  lo: 7600,
  metal: .9
};
const recordKick = {
  f0: 62,
  dec: .16,
  knock: .9,
  click: .7,
  space: .5,
  push: 2
};
const recordSnare = {
  f: 205,
  dec: .16,
  body: .4,
  wires: 1.1,
  space: .8,
  t60: .5,
  push: 3
};
const recordHat = {
  f: 420,
  dec: .32,
  lo: 3600,
  metal: .45,
  hi: 12e3
};
const recordKit = (gainDb, kick, snare, hat) => ({
  kick: {
    use: "kick",
    p: recordKick,
    db: gainDb - 9,
    pat: kick
  },
  snare: {
    use: "snare",
    p: recordSnare,
    db: gainDb - 10,
    pan: .05,
    pat: snare
  },
  hat: {
    use: "hat",
    p: recordHat,
    db: gainDb - 13,
    pan: -.15,
    pat: hat
  }
});
const scratchPart = (db, pattern, options2 = {}, recipe = {}) => drumPart("scratch", db, recipe, pattern, {
  stem: "top",
  pan: .1,
  echo: .12,
  verb: .12,
  ...options2
});
const groupVocalPart = (db, pattern, options2 = {}, recipe = {}) => drumPart("gang", db, recipe, pattern, {
  stem: "top",
  echo: .12,
  verb: .2,
  takes: 4,
  ...options2
});
function breakdownParts(bpm, tonic, settings = {}) {
  const ratio = 60 / bpm / 4;
  const matches = bpm > 110;
  const value = settings.floor ?? tonic;
  const options2 = {
    f: 190,
    dec: .14,
    space: .3,
    ...settings.roll
  };
  return {
    chestA: drumPart("heart", -8, {
      a: 0
    }, {
      dark: matches ? "........X.......|X.......X......." : "....X.....X....."
    }, {
      stem: "fx"
    }),
    chestB: drumPart("heart", -11, {
      a: 1
    }, {
      dark: matches ? "...........o....|...o.......o...." : "......o.....o..."
    }, {
      stem: "fx"
    }),
    air: drumPart("breath", -19, {
      a: 0,
      dur: Math.min(1, 7 * ratio)
    }, {
      dark: matches ? "................|X..............." : "........X......."
    }, {
      stem: "fx",
      verb: .25
    }),
    out: drumPart("breath", -21, {
      a: 1,
      dur: Math.min(.9, 6 * ratio)
    }, {
      dark: matches ? ".......X........|................" : "....X..........."
    }, {
      stem: "fx",
      verb: .25
    }),
    floor: melodicPart("eight", "fx", -14, {
      punch: 0,
      dec: 9,
      drive: 5,
      dirt: .6,
      rel: .2,
      top: 600
    }, {
      dark: matches ? `.:5 ${value}:11|${value}:15 .:1` : `.:3 ${value}:12 .:1`
    }, {
      gate: 1
    }),
    lift: drumPart("riser", -21, {
      dur: (matches ? 15 : 9) * ratio,
      tone: noteFrequency(tonic) * 2
    }, {
      dark: matches ? "................|X..............." : "......X........."
    }, {
      stem: "fx",
      verb: .2
    }),
    wind: settings.lead ?? scratchPart(-13, {
      dark: matches ? "................|...........6...." : "...........6....",
      exit: "............6..."
    }, {}, settings.hand),
    lift8: drumPart("riser", -17, {
      dur: 8 * ratio,
      tone: noteFrequency(tonic) * 2,
      lo: 500
    }, {
      exit: "........X......."
    }, {
      stem: "fx"
    }),
    lift4: drumPart("riser", -16, {
      dur: 4 * ratio,
      tone: noteFrequency(tonic) * 4,
      lo: 900
    }, {
      exit: "............X..."
    }, {
      stem: "fx"
    }),
    roll: drumPart("snare", -9, options2, {
      exit: "....X...x.x.xxXX"
    }),
    drop: drumPart("impact", -5, {
      f: Math.max(36, noteFrequency(tonic) > 66 ? noteFrequency(tonic) / 2 : noteFrequency(tonic))
    }, {
      hard: "^X..............."
    }, {
      stem: "fx",
      verb: .2
    }),
    crash9: drumPart("cymbal", -13, {
      dec: 1.7,
      lo: 520
    }, {
      hard: "^X..............."
    }, {
      verb: .15
    }),
    horn: drumPart("siren", -19, {
      f: settings.siren ?? 520,
      dur: 4.2
    }, {
      hard: "^................|X..............."
    }, {
      stem: "fx",
      verb: .2,
      pan: -.4
    }),
    crewA: groupVocalPart(-10.5, {
      hard: settings.shout ?? (matches ? "0...............|0...............|0...............|1.......0......." : "0.......0.......|................|0.......0.......|........0...0...")
    }, {}, settings.crew)
  };
}
const swellPart = (bpm, db = -19) => drumPart("swell", db, {
  dur: 120 / bpm
}, {}, {
  verb: .15
});

export { breakdownParts, brightSnare, chopPart, deepKick, drumPart, grittyHat, groupVocalPart, melodicPart, metallicHat, recordKit, scratchPart, shortHat, swellPart, tightKick }
