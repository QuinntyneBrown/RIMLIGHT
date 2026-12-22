// Procedural score tables, instruments and beat scheduling. See issues 085.

import { breakdownParts, brightSnare, chopPart, deepKick, drumPart, grittyHat, groupVocalPart, melodicPart, metallicHat, recordKit, scratchPart, shortHat, swellPart, tightKick } from './parts.js'
import { chantIndex } from './chants.js'

const crownBpm = 95;
const crownVoices = {
  n: 14,
  pitch: 135,
  space: .6,
  t60: .9
};
const crownSnare = {
  f: 262,
  body: .35,
  dec: .12,
  wires: 1,
  lo: 2200,
  tone: 5200,
  ring: .3,
  space: .35,
  push: 5,
  grit: .3
};
// Set Heavy Head Drill to 95 BPM with a C2 tonic and 53% swing, changing from Cm to Db halfway through the first A bar and from Cm to Gb halfway through the second.
const crownScore = {
  id: "crown",
  name: "Heavy Head Drill",
  bpm: crownBpm,
  swing: .53,
  tonic: "C2",
  scale: "C4 Eb4 F4 G4 Bb4 C5 Eb5 F5 G5 Bb5 C6",
  voicings: {
    Cm: "G3 C4 Eb4",
    Db: "Ab3 Db4 F4",
    Gb: "Bb3 Db4 Gb4",
    Ab: "Ab3 C4 Eb4",
    G: "G3 B3 D4"
  },
  prog: {
    A: "Cm Db | Cm Gb",
    H3: "Cm Db | Cm Gb | Ab | G",
    B: "Ab | Ab | G | G",
    dark: "Cm",
    exit: "Cm"
  },
  form: "intro:2 A:8 H1:4 B:8 H2:8 C:8 A2:8 H3:8 brk:4 B:8 H4:8",
  ret: "A2",
  shade: {
    intro: 800
  },
  records: {
    tower: {
      bars: 4,
      speed: -4,
      p: {
        room: .5,
        t60: 2,
        size: 1.8,
        hp: 95,
        lp: 5600,
        mid: 650,
        nose: 3,
        drive: 2.6,
        over: -24
      },
      band: {
        low: {
          use: "brass",
          p: {
            env: 2400,
            att: .03,
            cut: 420,
            voices: 4,
            det: 11
          },
          pat: `C3+G3+C4:6! C3+G3+C4:2 Db3+Ab3+Db4:8!|C3+G3+C4:6! C3+G3+C4:2 Gb2+Db3+Gb3+Bb3:8!|
          C3+G3+C4:6! C3+G3+C4:2 Db3+Ab3+Db4:8!|Eb3+Bb3+Eb4:6! Db3+Ab3+Db4:2 Gb2+Db3+Gb3+Bb3:8!`
        },
        choir: {
          use: "sing",
          db: -4,
          p: {
            vowel: 1,
            voices: 8,
            att: .06,
            size: .95
          },
          pat: "G4+C5+Eb5:8! Ab4+Db5+F5:8|G4+C5+Eb5:8! Bb4+Db5+Gb5:8|G4+C5+Eb5:8! Ab4+Db5+F5:8|Bb4+Eb5+G5:8! Bb4+Db5+Gb5:8"
        },
        bows: {
          use: "strings",
          db: -8,
          p: {
            trem: .7,
            voices: 6,
            bite: .3
          },
          pat: "C6:8! Db6:8|C6:8! Gb5:8|C6:8! Db6:8|Eb6:8! Gb6:8"
        }
      },
      kit: recordKit(-4, "X.......X.......", "....X.......X...", "x...x...x...x...")
    }
  },
  parts: {
    kick: drumPart("kick", 2, {
      ...deepKick,
      f0: 49,
      dec: .22,
      kf: 104,
      knock: 1,
      tick: 2900,
      space: .35
    }, {
      intro: "X.....x.X.......|X.....x.X..x..x.",
      A: "X..x..x.X.....x.|X..x..x.X..x....",
      H: "X..x..x.X..x..x.|X..x..x.X.x...x.",
      H3: "X..x..x.X..x..x.|X..x..x.X.x...x.|X.......X.......|X.....x.........",
      B: "X.......X.......|X.....x.X.......",
      C: "X.x...x.X.x...x.|X.x...x.X..x..xx",
      brk: "X...............|................",
      hard: "X.xx..x.X.xx..x.|X.xx..x.X.x.xx.x"
    }, {
      duck: .72,
      takes: 2
    }),
    snare: drumPart("snare", -2, {
      f: 164,
      dec: .3,
      body: .5,
      crack: 1.2,
      wires: 1.2,
      lo: 700,
      hi: 5800,
      tone: 1800,
      push: 6,
      bdec: .12,
      space: .9,
      t60: .9,
      size: .9,
      gate: .16
    }, {
      "*": "....X.......X...|....X.......X..x",
      intro: "....X.......X...",
      brk: "",
      hard: "....X.......X...|....X.......X.xX"
    }, {
      duck: .3,
      takes: 3,
      late: 5,
      human: 2
    }),
    corps: drumPart("snare", -8, crownSnare, {
      "*": "X--x--x-X-xxo-x-|X--x--x-xdxxdxxd",
      B: "x-x-xxx-x-x-xxx-",
      hard: "X-xxX-xxXdxxXdxx|X-xxXdxxXdxdXdXd"
    }, {
      takes: 4,
      human: 3,
      pan: -.18
    }),
    clap: drumPart("clap", -7, {
      space: .6,
      t60: .6,
      n: 6
    }, {
      "*": "....X.......X...",
      intro: "",
      brk: ""
    }, {
      takes: 2,
      late: 3,
      human: 3,
      min: 1
    }),
    timp: drumPart("tom", -8, {
      f: 98,
      dec: .8,
      bend: .12,
      stick: .3,
      space: .35
    }, {
      A: "................|........X.....xx",
      H: "X.......x.......|........X.X...xx",
      B: "X.......X...x.x.",
      brk: "X...............|........X.X...xx",
      C: "X.......X.......",
      hard: "X.......X.......|........X.X.x.xx"
    }, {
      takes: 2,
      human: 3,
      pan: .2
    }),
    hat: drumPart("hat", -5.5, grittyHat, {
      "*": "x.x.x.x.x.x.x.x.",
      H: "x.xox.xox.xox.xo",
      intro: "",
      brk: "",
      hard: "xoxoxoxoxoxoxoxo"
    }, {
      takes: 4,
      late: -2,
      human: 3,
      pan: .15,
      choke: "hat"
    }),
    loop: chopPart("tower", -1, {
      intro: "0:16!|16:12! .:4",
      A: "0:3! .:3 6:2 8:6 .:2|16:3! .:3 22:2 24:6 .:2",
      A2: "4*|0:3! .:3 6:2 8:6 .:2|16:3! .:3 22:2 24:6 .:2|0:3! .:3 6:2 8:6 .:2|16:3! .:3 22:2 24:6 .:2",
      H: "0:4! .:2 6:2 8:6 .:2|16:4! .:2 22:2 24:8|32:4! .:2 38:2 40:6 .:2|48:8! 56:4 .:4",
      H3: "0:4! .:2 6:2 8:6 .:2|16:4! .:2 22:2 24:8|8-5:8! 8-5:8|8-6:3! 8-6:3 8-6:2 .:8",
      B: "8-5:8! 8-5:8|8-5:3! 8-5:3 8-5:2 .:8|8-6:8! 8-6:8|8-6:3! 8-6:3 8-6:2 .:8",
      C: "0:2! .:2 0:2 .:2 8:4 .:4|16:2! .:2 16:2 .:2 24:8",
      brk: "0:8 8:8|16:8 24:8|32:8 40:8|48:8 56:4 .:4"
    }),
    bass: melodicPart("eight", "bass", -4, {
      drive: 6,
      dirt: .56,
      dec: 1.5,
      punch: 8,
      top: 1e3
    }, {
      A: "C2:3! C2:3 C2:2 Db2:6! .:2|C2:3! C2:3 C2:2 Gb1:6! .:2",
      H: "C2:3! C2:3 C2:2 Db2:3! Db2:3 C2:2~|C2:3! C2:3 C2:2 Gb1:3! Gb1:3 G1:2",
      H3: "C2:3! C2:3 C2:2 Db2:3! Db2:3 C2:2~|C2:3! C2:3 C2:2 Gb1:3! Gb1:3 G1:2|Ab1:7! .:1 Ab1:8|G1:7! .:9",
      B: "Ab1:7! .:1 Ab1:8|Ab1:7! .:1 Ab1:4 .:4|G1:7! .:1 G1:8|G1:7! .:1 G1:4 .:4",
      C: "C2:3! .:1 C2:3 .:1 Db2:3! .:1 Db2:3 .:1|C2:3! .:1 C2:3 .:1 Gb1:6! .:2",
      brk: "C2:15! .:1|.:16|C2:15! .:1|C2:8! .:8"
    }, {
      choke: "bass"
    }),
    crew: groupVocalPart(-10.5, {
      H: "0...............|0.......0.......|0...............|........0...0...",
      H3: "0...............|0.......0.......|2*",
      C: "0.......0.......|3*"
    }, {
      verb: .3
    }, crownVoices),
    dj: scratchPart(-12, {
      A2: "3*|............6...|4*",
      C: "3*|2..............."
    }, {}, {
      what: 1
    }),
    horns: melodicPart("brass", "top", -13, {
      env: 5200,
      att: .012,
      voices: 4,
      fall: 2
    }, {
      H: "C4+Eb4+G4:2! .:4 C4+Eb4+G4:2 Db4+F4+Ab4:6! .:2|C4+Eb4+G4:2! .:4 C4+Eb4+G4:2 Bb3+Db4+Gb4:6! .:2",
      H3: "C4+Eb4+G4:2! .:4 C4+Eb4+G4:2 Db4+F4+Ab4:6! .:2|C4+Eb4+G4:2! .:4 C4+Eb4+G4:2 Bb3+Db4+Gb4:6! .:2|2*",
      C: "C4+Eb4+G4:2! .:2 C4+Eb4+G4:2 .:2 Db4+F4+Ab4:4! .:4|C4+Eb4+G4:2! .:2 C4+Eb4+G4:2 .:2 Bb3+Db4+Gb4:8!"
    }, {
      min: 1,
      verb: .3
    }),
    alarm: drumPart("siren", -19, {
      f: 560,
      dur: 5
    }, {
      H2: "^X...............",
      H4: "^X..............."
    }, {
      stem: "fx",
      pan: .4,
      verb: .3
    }),
    corps2: drumPart("snare", -11, crownSnare, {
      "*": "--x---x---x-x---|--x---x---x-dxdx",
      intro: "",
      brk: ""
    }, {
      takes: 4,
      human: 3,
      pan: .4,
      min: 2
    }),
    yell: groupVocalPart(-14, {
      "*": "....2.......2...",
      intro: "",
      brk: "",
      hard: ""
    }, {
      verb: .3,
      min: 3
    }, crownVoices),
    rush: swellPart(crownBpm),
    crash: drumPart("cymbal", -13.5, {
      dec: 1.9,
      lo: 460
    }, {
      A: "^X...............",
      H: "X...............|3*",
      C: "^X...............",
      hard: "X...............|................"
    }, {
      verb: .15
    }),
    ...breakdownParts(crownBpm, "C2", {
      roll: {
        ...crownSnare
      },
      crew: crownVoices,
      shout: "0.......0.......|0...............|0.......0.......|........0...0...",
      siren: 560,
      lead: drumPart("snare", -12, crownSnare, {
        dark: "......--o-ooxoxx",
        exit: "x-xxx-xxxdxxxdxd"
      }, {
        takes: 4,
        human: 3,
        pan: -.18,
        verb: .2
      })
    })
  },
  fills: [{
    "*": "4",
    kick: "X...............",
    corps: "X...X-xxXdxdXdXX"
  }, {
    corps: "XdxdXdxdXdxdXXXX",
    kick: "X...X...X...X.X.",
    snare: "....X.......X.XX",
    rush: "........X......."
  }, {
    "*": "0",
    timp: "X.....X...X.X.XX",
    crew: "............0..."
  }, {
    "*": "8",
    kick: "X..x..x.........",
    snare: "....X...........",
    timp: "........X..X..XX"
  }],
  stab: {
    use: "brass",
    p: {
      env: 5200,
      att: .012,
      voices: 4,
      fall: 2
    },
    db: -9
  },
  echo: {
    steps: 3,
    fb: .38,
    lp: 2600,
    hp: 350
  },
  trim: -1.8
};
const deepEndBpm = 96;
// Give The Deep End a two-bar intro at 96 BPM with 57% swing, an E1 tonic and electric piano stabs over the current chord.
const deepEndScore = {
  id: "deepend",
  name: "Tiles Talk Back",
  bpm: deepEndBpm,
  swing: .57,
  tonic: "E1",
  scale: "E4 G4 A4 B4 D5 E5 G5 A5 B5 D6 E6",
  voicings: {
    Em: "G3 B3 E4",
    Am: "A3 C4 E4",
    C: "G3 C4 E4",
    B: "A3 D#4 F#4"
  },
  prog: {
    A: "Em",
    H: "Em | Em | Am | B",
    H3: "Em | Em | C | B",
    B: "Am | Am | C | B",
    brk: "Em | Em | Am | B",
    dark: "Em",
    exit: "Em"
  },
  form: "intro:2 A:8 H1:4 B:8 H2:8 C:8 A2:8 H3:8 brk:4 B:8 H4:8",
  ret: "A2",
  shade: {
    intro: 850
  },
  records: {
    pool: {
      bars: 4,
      speed: -2,
      p: {
        room: .4,
        t60: 1.1,
        size: 1.1,
        hp: 170,
        lp: 6e3,
        mid: 800,
        nose: 3,
        wobble: 1.3,
        dust: 3
      },
      band: {
        keys: {
          use: "ep",
          p: {
            idx: 1.7,
            tine: .4
          },
          pat: `G3+B3+D4+G4:3! .:4 G3+B3+D4:1 .:2 A3+D4+F#4:2! G3+B3+D4:4|G3+B3+D4+G4:3! .:7 B3+D4+G4:2 A3+D4+F#4:4|
          C4+E4+G4+A4:3! .:4 C4+E4+G4:1 .:2 B3+E4+G4:2! A3+C4+E4:4|B3+D#4+A4:6! .:4 B3+D#4+A4+C5:6`
        },
        chank: {
          use: "nylon",
          db: -7,
          pan: .4,
          p: {
            mute: .04,
            hard: 6500
          },
          gate: .5,
          pat: `.:2 E4+B4:1 E4+B4:1 .:2 E4+B4:2 .:2 E4+B4:1 E4+B4:1 .:2 D4+A4:2|.:2 E4+B4:1 E4+B4:1 .:2 E4+B4:2 .:2 E4+B4:1 E4+B4:1 .:2 D4+A4:2|
          .:2 E4+A4:1 E4+A4:1 .:2 E4+A4:2 .:2 E4+A4:1 E4+A4:1 .:2 E4+A4:2|.:2 D#4+A4:1 D#4+A4:1 .:2 D#4+A4:2 .:2 D#4+A4:1 D#4+A4:1 .:2 F#4+C5:2`
        },
        wind: {
          use: "strings",
          db: -11,
          pan: -.3,
          p: {
            voices: 5,
            att: .3,
            vib: 10
          },
          pat: "B5:16|B5:16|C6:16|C6:8 B5:8"
        }
      },
      kit: recordKit(-1, "X......x..x.....", "....X..-....X...", "x.xox.xox.xox.xo")
    }
  },
  parts: {
    kick: drumPart("kick", 1.7, {
      ...deepKick,
      f0: 49,
      dec: .25,
      kf: 118,
      tick: 2100,
      click: .85
    }, {
      intro: "X..x...x..x.....|X..x...x..x..x..",
      A: "X..x...x..x.....|X..x...x..x..x..",
      H: "X..x..xx..x.....|X..x...x..x.x...",
      H3: "X..x..xx..x.....|X..x...x..x.x...|X......x..x.....|X..x............",
      B: "X......x..x.....|X..x...x..x.....",
      C: "X..x..xx..x.....|X..x...x..x.xx..",
      brk: "X...............|................",
      hard: "X..x..xx..x..x..|X..x..xx..x.xx.x"
    }, {
      duck: .72,
      takes: 2
    }),
    clap: drumPart("clap", -2.7, {
      space: .55,
      t60: .6,
      size: 1.25,
      damp: 9500,
      n: 5,
      dec: .24,
      fc: 1e3,
      gap: .013,
      bright: .45
    }, {
      "*": "....X.......X...",
      brk: "....X...........|............X..."
    }, {
      duck: .3,
      takes: 3,
      late: 4,
      human: 3
    }),
    snare: drumPart("snare", -8.5, {
      f: 188,
      dec: .16,
      body: .4,
      crack: .8,
      wires: .8
    }, {
      "*": "....X.......X...|....X.......X..-",
      B: "....X..-....X...|....X.......X.--",
      brk: ""
    }, {
      takes: 3,
      late: 6,
      human: 2
    }),
    hat: drumPart("hat", -7.5, {
      ...grittyHat,
      f: 560
    }, {
      "*": "x.x.x.xox.x.x.x.|x.x.x.xox.x.x...",
      H: "x.xox.xox.xox.xo|x.xox.xox.xdx...",
      brk: "",
      hard: "xoxoxoxoxoxoxdxo"
    }, {
      takes: 4,
      late: -3,
      human: 3,
      pan: .18,
      choke: "hat"
    }),
    open: drumPart("hat", -11.5, {
      ...grittyHat,
      f: 560,
      dec: .44
    }, {
      "*": "................|..............x.",
      brk: ""
    }, {
      takes: 2,
      pan: .18,
      choke: "hat"
    }),
    bells: drumPart("tamb", -22, {
      dec: .1,
      n: 7
    }, {
      "*": "x.o.x.o.x.o.x.o.",
      brk: ""
    }, {
      takes: 4,
      human: 5,
      pan: -.32,
      min: 1
    }),
    drip: drumPart("drip", -19, {
      f: 659,
      up: .7,
      space: .8
    }, {
      A: "................|...........x....",
      brk: "......x.........|...........x...."
    }, {
      pan: .5,
      echo: .3
    }),
    loop: chopPart("pool", -4, {
      intro: "0:16!|16:12! .:4",
      A: "0:7! 7:3 10:2 12:4|16:7! 7:3 26:2 28:4",
      A2: "4*|0:7! 7:3 10:2 12:4|16:7! 7:3 26:2 28:4|0:7! 7:3 10:2 12:4|16:7! 7:3 26:2 28:4",
      H: "0:3! 0:4 7:3 10:6|16:3! 16:4 7:3 26:6|32:3! 32:4 39:3 42:6|48:3! 48:3 48:2 58:6 .:2",
      H3: "0:3! 0:4 7:3 10:6|16:3! 16:4 7:3 26:6|0+3:3! 0+3:7 .:6|48:6! .:10",
      B: "32:7! 39:3 42:6|32:7! 39:3 42:6|0+3:3! 0+3:7 .:6|48:6! .:4 58:6",
      C: "0:3! .:4 7:3 .:6|16:3! .:4 7:3 26:6",
      brk: "0:16|16:16|32:16|48:16"
    }),
    bass: melodicPart("synthbass", "bass", -5.5, {
      cut: 400,
      env: 1700,
      drive: 1.8,
      sus: .75,
      res: .4,
      glide: .08
    }, {
      "*": "E1:3! .:1 E2:1 .:1 E1:2 .:1 G1:2~ A1:2~ .:1 B1:2|E1:3! .:1 E2:1 .:1 E1:2 .:2 D2:2~ B1:2~ A1:1 G1:1",
      intro: "",
      H: "E1:3! .:1 E2:1 .:1 E1:2 .:1 G1:2~ A1:2~ .:1 B1:2|E1:3! .:1 E2:1 .:1 E1:2 .:2 D2:2~ B1:2~ A1:1 G1:1|A1:3! .:1 A2:1 .:1 A1:2 .:1 C2:2~ D2:2~ .:1 E2:2|B1:3! .:1 B2:1 .:1 B1:2 .:2 A1:3~ F#1:3~",
      H3: "E1:3! .:1 E2:1 .:1 E1:2 .:1 G1:2~ A1:2~ .:1 B1:2|E1:3! .:1 E2:1 .:1 E1:2 .:2 D2:2~ B1:2~ A1:1 G1:1|C2:3! .:4 C2:1 .:2 G1:2 A1:2 C2:2|B1:6! .:10",
      B: "A1:3! .:4 A1:1 .:2 E2:2~ D2:2~ C2:2|A1:3! .:4 A1:1 .:2 G1:2 E1:2 G1:2|C2:3! .:4 C2:1 .:2 G1:2 A1:2 C2:2|B1:6! .:4 B1:3 F#1:3~",
      brk: "E1:12! .:4|.:16|A1:12! .:4|B1:8! .:8"
    }, {
      choke: "bass"
    }),
    lead: melodicPart("lead", "top", -15, {
      square: 0,
      cut: 3600,
      env: 400,
      vib: 24,
      vibAt: .12,
      glide: .11,
      att: .02,
      drive: 1,
      det: 5,
      rel: .2
    }, {
      H: ".:16|.:8 E6:3 D6:1~ B5:4~|.:16|.:4 A5:2 B5:2~ D#6:6~ .:2",
      H3: ".:16|.:8 E6:3 D6:1~ B5:4~|2*",
      C: "3*|.:8 G5:2 A5:2~ B5:4~"
    }, {
      echo: .35,
      verb: .3
    }),
    dj: scratchPart(-13, {
      A2: "3*|............6...|4*",
      C: "................|........1......."
    }, {}, {
      what: 3
    }),
    crew: groupVocalPart(-13, {
      H: "....0...........|................",
      C: "3*|............6..."
    }, {
      verb: .4
    }, {
      pitch: 150,
      high: .15
    }),
    brass: melodicPart("brass", "top", -12.5, {
      env: 3800,
      att: .015,
      fall: 2
    }, {
      H: "E3+B3+E4:2! .:14|.:16|A3+E4+A4:2! .:14|B3+D#4+A4:3! .:3 B3+D#4+A4:2 .:8",
      H3: "E3+B3+E4:2! .:14|.:16|C4+E4+G4:2! .:14|B3+D#4+A4:3! .:13"
    }, {
      min: 2,
      verb: .25
    }),
    yell: groupVocalPart(-14.5, {
      "*": "..........6.....|................|..6.......6.....|................",
      intro: "",
      brk: "",
      hard: ""
    }, {
      verb: .4,
      min: 3
    }, {
      pitch: 150,
      high: .15
    }),
    rush: swellPart(deepEndBpm),
    crash: drumPart("cymbal", -16, {
      dec: 1.7,
      lo: 520
    }, {
      H: "^X...............",
      C: "^X..............."
    }, {
      verb: .15
    }),
    ...breakdownParts(deepEndBpm, "E1", {
      crew: {
        pitch: 150,
        high: .15
      },
      shout: "....0...........|................|....0...........|........0...0...",
      siren: 660,
      lead: drumPart("drip", -13, {
        f: 659,
        up: .9,
        space: .8
      }, {
        dark: "........x..x.x.x",
        exit: "x..x..x..x.x.xxx"
      }, {
        takes: 3,
        pan: .3,
        echo: .3,
        stem: "fx"
      })
    })
  },
  fills: [{
    "*": "8",
    loop: "0:3! 0:4 7:9!%",
    kick: "X..x...x........",
    clap: "....X..........."
  }, {
    "*": "4",
    kick: "X...............",
    clap: "....X.....X.X.XX",
    drip: "......x........."
  }, {
    snare: "....X..-..xdx.XX",
    kick: "X..x...x..x.....",
    rush: "........X......."
  }, {
    "*": "12",
    dj: "............6..."
  }],
  stab: {
    use: "ep",
    p: {
      idx: 1.9
    },
    db: -10
  },
  echo: {
    steps: 3,
    fb: .42,
    lp: 3e3,
    hp: 380
  },
  trim: -.7
};
const glasshouseBpm = 98;
// Set Root Rot Bounce to 98 BPM with 61% swing and a B1 tonic, keeping both F5 and F#5 in the scale used for court cues.
const glasshouseScore = {
  id: "glasshouse",
  name: "Root Rot Bounce",
  bpm: glasshouseBpm,
  swing: .61,
  tonic: "B1",
  scale: "B4 D5 E5 F5 F#5 A5 B5 D6 E6 F#6 A6",
  voicings: {
    Bm: "B3 D4 F#4",
    Em: "B3 E4 G4",
    G: "B3 D4 G4",
    "F#": "A#3 C#4 F#4"
  },
  prog: {
    A: "Bm",
    H: "Bm | Bm | G | F#",
    H3: "Bm | Bm | Em | Bm",
    B: "Em | Bm",
    brk: "Bm | Bm | G | F#",
    dark: "Bm",
    exit: "Bm"
  },
  form: "intro:2 A:8 H1:4 B:8 H2:8 C:8 A2:8 H3:8 brk:4 B:8 H4:8",
  ret: "A2",
  shade: {
    intro: 1e3
  },
  records: {
    leaf: {
      bars: 4,
      speed: -2,
      p: {
        room: .35,
        t60: 1.2,
        size: 1.1,
        hp: 130,
        lp: 6800,
        mid: 1e3,
        nose: 3,
        drive: 2,
        wobble: 1.2
      },
      band: {
        flute: {
          use: "flute",
          p: {
            over: .6,
            breath: .8
          },
          pat: "B4:3! D5:1 E5:2 F5:2 E5:4 D5:4|B4:6! A4:2 B4:4 .:4|B4:3! D5:1 E5:2 F5:2 E5:4 .:4|F#5:3! E5:1 D5:4 B4:4 .:4"
        },
        growl: {
          use: "flute",
          db: 1,
          p: {
            over: 1,
            breath: .9,
            flutter: .7
          },
          pat: ".:16|.:12 F#4:4|.:12 G5:4!|.:12 A#4:4"
        },
        keys: {
          use: "ep",
          db: -6,
          pan: .3,
          p: {
            idx: 1.6
          },
          pat: "A3+D4+F#4:3! .:13|A3+D4+F#4:3! .:7 A3+D4+F#4:6|G3+B3+D4+F#4:3! .:13|F#3+A#3+E4:3! .:7 F#3+A#3+E4:6"
        },
        upright: {
          use: "upright",
          db: -4,
          pat: "B2:10! F#2:6|B2:10! A2:6|G2:10! D3:6|F#2:10! A#2:6"
        }
      },
      kit: {
        hands: {
          use: "conga",
          p: {
            f: 210,
            dec: .2,
            slap: .4
          },
          db: -11,
          pan: -.25,
          pat: "x..o..x...x.o..."
        },
        seeds: {
          use: "shaker",
          p: {
            fc: 5600,
            dur: .06
          },
          db: -15,
          pan: .2,
          pat: "x.o.x.o.x.o.x.o."
        }
      }
    }
  },
  parts: {
    kick: drumPart("kick", 1.7, {
      ...deepKick,
      f0: 46.2,
      dec: .23,
      kf: 126,
      tick: 2400
    }, {
      intro: "X....x....x.....|X....x....x..x..",
      A: "X....x....x.....|X....x.x..x..x..",
      H: "X....x.x..x..x..|X....x....x.x...",
      H3: "X....x.x..x..x..|X....x....x.x...|X.....x...x.....|X..x............",
      B: "X.....x...x.....|X..x......x.....",
      C: "X....x.x.xx..x..|X....x.x..x.xx..",
      brk: "X...............|................",
      hard: "X....x.x.xx..x..|X..x.x.x.xx.xx.x"
    }, {
      duck: .72,
      takes: 2
    }),
    snare: drumPart("snare", -2.5, {
      f: 218,
      dec: .36,
      body: .42,
      crack: 1.2,
      wires: 1.1,
      ring: .6,
      lo: 1e3,
      tone: 2500,
      push: 5,
      bdec: .11,
      space: .55,
      t60: .55
    }, {
      "*": "....X.......X...|....X..-....X..-",
      B: "....X.......X..-|....X..-.-..X...",
      brk: "",
      hard: "....X..-....X..-|....X..-.-..X.oo"
    }, {
      duck: .3,
      takes: 3,
      late: 9,
      human: 2
    }),
    clap: drumPart("clap", -8, {
      space: .6,
      t60: .6,
      size: 1
    }, {
      H: "....X.......X...",
      C: "....X.......X...",
      hard: "....X.......X..."
    }, {
      takes: 2,
      late: 5,
      human: 3
    }),
    hat: drumPart("hat", -9.5, {
      ...grittyHat,
      f: 550
    }, {
      "*": "x.xox.xox.xox.xo|x.xox.xox.xdx...",
      B: "x...x...x...x...|x...x...x...x...",
      brk: "",
      hard: "xoxoxoxoxoxoxdxo"
    }, {
      takes: 4,
      late: -4,
      human: 3,
      pan: .15,
      choke: "hat"
    }),
    open: drumPart("hat", -11.5, {
      ...grittyHat,
      f: 550,
      dec: .48
    }, {
      "*": "................|..............x.",
      brk: "",
      B: "..x...x...x...x."
    }, {
      takes: 2,
      pan: .15,
      choke: "hat"
    }),
    shake: drumPart("shaker", -18, {
      fc: 6e3,
      dur: .055
    }, {
      "*": "x-o-x-o-x-o-x-o-",
      intro: ""
    }, {
      takes: 4,
      human: 5,
      pan: -.35
    }),
    hand: drumPart("conga", -15, {
      f: 262,
      dec: .18,
      slap: .6
    }, {
      "*": ".......x..x....x|.......x..x..xx.",
      intro: "",
      brk: ""
    }, {
      takes: 4,
      human: 5,
      pan: .38,
      min: 1
    }),
    pane: drumPart("steel", -18, {
      f: 1480,
      dec: .5,
      n: 6,
      damp: .3,
      clang: .2
    }, {
      A: "................|..........x.....",
      H: "............x...|................",
      brk: "..x.............|..........x....."
    }, {
      takes: 2,
      human: 4,
      pan: .5,
      echo: .3,
      verb: .3
    }),
    loop: chopPart("leaf", -4.5, {
      intro: "0:16!|16:12! .:4",
      A: "0:8! 0:4 12:4|16:12! 28:4|0:8! 0:4 12:4|16:4! 16:8 28:4",
      A2: "4*|0:8! 0:4 12:4|16:12! 28:4|0:8! 0:4 12:4|16:4! 16:8 28:4",
      H: "0:2! 0:2 0:4 6:2 8:4 12:2|16:6! 16:2 24:4 28:4|32:2! 32:2 32:4 38:2 40:4 44:2|48:4! 52:4 44:2 44:2 44:2 .:2",
      H3: "0:2! 0:2 0:4 6:2 8:4 12:2|16:6! 16:2 24:4 28:4|0+5:8! .:8|0:8! .:8",
      B: "0+5:8! .:8|0:8! .:4 28:4",
      C: "44:4! 44:2 44:2 .:8|28:4! 28:2 28:2 .:8",
      brk: "0:16|16:16|32:16|48:16"
    }),
    bass: melodicPart("eight", "bass", -5.4, {
      drive: 4,
      dirt: .85,
      dec: 1.4,
      punch: 8
    }, {
      A: "B1:5! B1:5 B1:2 A1:2 F#1:2|B1:5! B1:2 .:3 A1:3 F#1:3",
      H: "B1:5! B1:2 .:3 B1:2 A1:2 F#1:2|B1:5! B1:5 A1:3 F#1:3|G1:5! G1:2 .:3 G1:2 A1:2 B1:2|F#1:5! F#1:3 .:2 F#1:3 A#1:3~",
      H3: "B1:5! B1:2 .:3 B1:2 A1:2 F#1:2|B1:5! B1:5 A1:3 F#1:3|E1:6! E1:4 .:2 G1:4~|B1:3! B1:3 .:10",
      B: "E1:6! E1:4 .:2 G1:4~|B1:3! B1:3 .:4 A1:3 F#1:3",
      C: "B1:5! B1:4 D2:3~ B1:4~|B1:5! B1:4 F#1:3 A1:4~",
      brk: "B1:14! .:2|.:16|G1:14! .:2|F#1:8! .:8"
    }, {
      choke: "bass"
    }),
    dj: scratchPart(-12, {
      A2: "3*|............6...|4*",
      H: "3*|........1.......",
      C: "2*|........1.......|................"
    }, {}, {
      what: 2
    }),
    crew: groupVocalPart(-13, {
      H: "............2...|................|............2...|................",
      C: "3*|............6..."
    }),
    brass: melodicPart("brass", "top", -15, {
      env: 3800,
      att: .015,
      fall: 3
    }, {
      H: ".:16|.:10 B3+D4+F#4:2! .:4|G3+D4+G4:3! .:13|F#3+C#4+A#4:3! .:3 F#3+C#4+A#4:2 .:8",
      H3: ".:16|.:10 B3+D4+F#4:2! .:4|2*"
    }, {
      min: 1,
      verb: .25
    }),
    ring: drumPart("steel", -21, {
      f: 1480,
      dec: .5,
      n: 6,
      damp: .3,
      clang: .2
    }, {
      "*": "..x...x...x...x.",
      intro: "",
      brk: ""
    }, {
      takes: 2,
      human: 4,
      pan: .45,
      min: 2
    }),
    yell: groupVocalPart(-18, {
      "*": "................|......5.........|................|..........0...0.",
      intro: "",
      brk: "",
      hard: ""
    }, {
      verb: .3,
      min: 3
    }),
    rush: swellPart(glasshouseBpm),
    crash: drumPart("cymbal", -15, {
      dec: 1.7,
      lo: 520
    }, {
      H: "^X...............",
      C: "^X..............."
    }, {
      verb: .15
    }),
    ...breakdownParts(glasshouseBpm, "B1", {
      shout: "............2...|................|............2...|........2...2...",
      siren: 494,
      lead: melodicPart("flute", "fx", -12, {
        over: 1,
        breath: .9,
        flutter: .7
      }, {
        dark: ".:8 F#4:8",
        exit: ".:8 F#4:4 F5:4!~"
      }, {
        echo: .2,
        verb: .3,
        pan: -.2
      })
    })
  },
  fills: [{
    "*": "8",
    kick: "X..x..x.........",
    hand: "........x.xx.xxx"
  }, {
    snare: "....X..-x.xxX.XX",
    hand: ".......x..xx.xxx",
    rush: "........X......."
  }, {
    "*": "0",
    loop: "44:4! 44:2 44:2 44+2:4 .:4",
    kick: "X...............",
    hand: "............x.xx"
  }, {
    "*": "12",
    dj: "............6..."
  }],
  stab: {
    use: "flute",
    p: {
      over: 1,
      breath: .9,
      flutter: .4
    },
    db: -10
  },
  echo: {
    steps: 3,
    fb: .4,
    lp: 3e3,
    hp: 380
  },
  trim: 2
};
const iceboxBpm = 142;
const iceboxChant = {
  n: 4,
  pitch: 125,
  high: 0
};
// Keep the G#1 score on straight sixteenths at 142 BPM while the half-time flag spaces beat callbacks eight steps apart at 71 BPM.
const iceboxScore = {
  id: "icebox",
  name: "Minus Thirty, No Gloves",
  bpm: iceboxBpm,
  half: true,
  swing: .5,
  tonic: "G#1",
  scale: "G#4 A4 B4 C#5 D#5 E5 G#5 A5 B5 C#6 D#6",
  voicings: {
    "G#m": "B3 D#4 G#4",
    A: "A3 C#4 E4",
    E: "G#3 B3 E4",
    "C#m": "G#3 C#4 E4"
  },
  prog: {
    A: "G#m | G#m | E | A",
    H3: "G#m | G#m | C#m | A",
    B: "C#m | G#m | E | A",
    C: "G#m | G#m",
    dark: "G#m",
    exit: "G#m"
  },
  form: "intro:4 A:8 H1:4 B:8 H2:8 C:8 A2:8 H3:8 brk:4 B:8 H4:8",
  ret: "A2",
  records: {
    frost: {
      bars: 4,
      speed: -3,
      p: {
        room: .4,
        t60: 2,
        size: 1.7,
        hp: 180,
        lp: 6400,
        mid: 1e3,
        nose: 2,
        wobble: 1.2,
        dust: 4
      },
      band: {
        bell: {
          use: "bell",
          p: {
            idx: 1.2,
            dec: 2.2
          },
          pat: "D#5:3! B4:3 D#5:2 E5:3 D#5:3 B4:2|D#5:3! B4:3 G#4:10|E5:3! B4:3 E5:2 G#5:3 F#5:3 E5:2|E5:3! C#5:3 A4:10"
        },
        piano: {
          use: "piano",
          db: -3,
          pan: .2,
          p: {
            sour: 8
          },
          pat: "G#3+D#4:16!|G#3+B3:16!|E3+B3:16!|A3+E4:16!"
        },
        oo: {
          use: "sing",
          db: -8,
          pan: -.25,
          p: {
            vowel: 2,
            voices: 5,
            att: .2,
            breath: .2
          },
          pat: "B4:16|B4:16|B4:16|C#5:16"
        }
      },
      kit: {
        crane: {
          use: "steel",
          p: {
            f: 300,
            dec: .6,
            clang: .6,
            body: .5,
            space: .6
          },
          db: -11,
          pan: -.2,
          pat: "X...............|........x......."
        },
        chain: {
          use: "hat",
          p: {
            f: 380,
            dec: .25,
            lo: 3200,
            metal: .8,
            hi: 1e4
          },
          db: -16,
          pan: .3,
          pat: "....x.....x....."
        }
      }
    }
  },
  parts: {
    kick: drumPart("kick", 2, {
      ...tightKick,
      f0: 52,
      kf: 172,
      tick: 3e3,
      dec: .15
    }, {
      intro: "2*|X...............|X..........x....",
      A: "X......x........|..x...x....x....",
      H: "X......x..x.....|..x...x....x..x.",
      H3: "X......x..x.....|..x...x....x..x.|X...............|X......x........",
      B: "X...............|X......x........",
      C: "X......x..x.....|..x...x..x.x..x.",
      brk: "X...............|................",
      hard: "X..x...x..x.....|..x...x..x.x..xx"
    }, {
      duck: .72,
      takes: 2
    }),
    stick: drumPart("rim", -2, {
      f: 430,
      dec: .09,
      space: .35
    }, {
      "*": "........X.......|............X...",
      intro: "2*|........X.......|............X...",
      brk: "",
      hard: "........X.......|............X.xx"
    }, {
      duck: .3,
      takes: 3,
      human: 1.5
    }),
    snare: drumPart("snare", -10, brightSnare, {
      H: "........X.......|............X...",
      H3: "........X.......|............X...",
      C: "........X.......|............X...",
      hard: "........X....-..|......-.....X.xx"
    }, {
      takes: 3,
      human: 1.5
    }),
    rim: drumPart("rim", -15, {
      f: 560,
      space: .35
    }, {
      "*": "......x.......x.|...x.....x......",
      intro: "",
      brk: "",
      B: "..............x.|................"
    }, {
      takes: 3,
      human: 2,
      pan: -.3
    }),
    clap: drumPart("clap", -10, {
      space: .5,
      t60: .6,
      n: 5,
      dec: .24,
      fc: 1e3,
      bright: .2
    }, {
      H: "........X.......|............X...",
      C: "........X.......|............X...",
      hard: "........X.......|............X..."
    }, {
      takes: 2,
      late: 3,
      human: 2,
      min: 1
    }),
    hat: drumPart("hat", -8.5, {
      ...shortHat,
      f: 600,
      grit: .4
    }, {
      "*": "x..x..x.x..x..x.|x..x..x.x..x.t.x",
      H: "x..xo.x.x..xo.x.|x..x..T.x.tx..d.",
      C: "x.ox.ox.x.ox.ox.|x.ox.ox.t.t.q.q.",
      B: "x.....x.x.......|x.....x.x....t..",
      intro: "2*|x..x..x.x..x..x.|x..x..x.x..x.t.x",
      brk: "",
      hard: "xooxooxoxooxooxo|xooxooxoxtxtqtqt"
    }, {
      takes: 4,
      human: 1.5,
      pan: .16,
      choke: "hat"
    }),
    open: drumPart("hat", -11, {
      ...shortHat,
      f: 600,
      dec: .4,
      grit: .4
    }, {
      H: "....x...........|................",
      C: "....x...........|....x...........",
      hard: "....x...........|................"
    }, {
      takes: 2,
      pan: .16,
      choke: "hat"
    }),
    crate: drumPart("steel", -17, {
      f: 410,
      dec: .4,
      n: 11,
      body: .4
    }, {
      A: "................|..............x.",
      H: "...........x....|................",
      C: "...........x....|..............x."
    }, {
      takes: 2,
      human: 3,
      pan: .45,
      echo: .22,
      verb: .25
    }),
    loop: chopPart("frost", -4.5, {
      intro: "0:16|16:16|32:16|48:16",
      A: "0:16!|16:16!|32:16!|48:16!",
      A2: "4*|0:16!|16:16!|32:16!|48:16!",
      H: "0:6! 6:2 8:4 .:4|16:6! 0:4< 16:6|32:6! 38:2 40:4 .:4|48:6! 48:4< .:6",
      H3: "0:6! 6:2 8:4 .:4|16:6! 0:4< 16:6|32-3:8! .:8|48:8! .:8",
      B: "32-3:8! .:8|0:8! .:8|32:8! .:8|48:8! 48:8<",
      C: "0-5:3! 0-5:3 0-5:2 8-5:8|32-5:3! 32-5:3 .:10",
      brk: "0:16|16:16|32:16|48:8 48:8<"
    }),
    bass: melodicPart("eight", "bass", -4.5, {
      drive: 5.5,
      dirt: .56,
      dec: 2.2,
      punch: 9,
      glide: .11
    }, {
      intro: "2*|E2:8! .:8|A1:14! .:2",
      A: "G#1:7! .:1 G#1:3 .:5|.:2 G#1:4! G#2:3~ .:2 D#2:5~|E2:7! .:1 E2:3 .:5|.:2 A1:4! A2:3~ .:4 G#1:3~",
      H: "G#1:7! G#1:3 B1:6~|.:2 G#1:4! G#2:3~ G#1:3~ D#2:2 B1:2~|E2:7! E2:3 G#2:6~|.:2 A1:4! A2:3~ A1:3~ C#2:2 A1:2~",
      H3: "G#1:7! G#1:3 B1:6~|.:2 G#1:4! G#2:3~ G#1:3~ D#2:2 B1:2~|C#2:15! .:1|A1:8! .:8",
      B: "C#2:15! .:1|G#1:7! G#1:9|E2:15! .:1|A1:7! A2:5~ .:1 G#1:3~",
      C: "G#1:3! .:4 G#1:3 .:1 G#1:3 B1:2~|.:2 G#1:4! G#2:3~ D#2:2~ E2:3~ D#2:2~",
      brk: "G#1:15! .:1|.:16|E2:15! .:1|A1:8! .:8",
      hard: "G#1:3! G#1:4 G#1:3 B1:6~|.:2 G#1:4! G#2:3~ G#1:3~ D#2:2 B1:2~|E2:3! E2:4 E2:3 G#2:6~|.:2 A1:4! A2:3~ A1:3~ C#2:2 A1:2~"
    }, {
      choke: "bass"
    }),
    dj: scratchPart(-13, {
      A2: "3*|............6...|4*",
      H: "3*|............5..."
    }, {
      echo: .2
    }, {
      what: 5
    }),
    crew: groupVocalPart(-14, {
      H: "........0.......|3*",
      C: "................|............0...|2*"
    }, {
      echo: 0,
      min: 1
    }, iceboxChant),
    choir: melodicPart("sing", "top", -17, {
      vowel: 1,
      voices: 6,
      att: .06,
      rel: .4
    }, {
      H: "G#4+B4+D#5:14! .:2|.:16|G#4+B4+E5:14! .:2|A4+C#5+E5:8! .:8",
      H3: "G#4+B4+D#5:14! .:2|3*"
    }, {
      min: 2,
      verb: .4
    }),
    yell: groupVocalPart(-15.5, {
      "*": "..............2.|......2.........|..............2.|..2...2.........",
      intro: "",
      brk: "",
      hard: ""
    }, {
      echo: 0,
      min: 3
    }, iceboxChant),
    rush: swellPart(iceboxBpm),
    crash: drumPart("cymbal", -16, {
      dec: 1.7,
      lo: 520
    }, {
      H: "^X...............",
      C: "^X..............."
    }, {
      verb: .15
    }),
    ...breakdownParts(iceboxBpm, "G#1", {
      crew: iceboxChant,
      shout: "........0.......|................|........0.......|............0...",
      siren: 830,
      lead: drumPart("steel", -12, {
        f: 410,
        dec: .4,
        n: 11,
        body: .4
      }, {
        dark: "................|........x...x.xx",
        exit: "x.......x...x.xx"
      }, {
        takes: 3,
        human: 3,
        pan: .3,
        echo: .2,
        verb: .25,
        stem: "fx"
      })
    })
  },
  fills: [{
    "*": "4",
    kick: "X...............",
    crate: "....X.....X..X.."
  }, {
    hat: "x..x..x.q.q.qqqq",
    kick: "..x...x.........",
    stick: "............X.XX",
    rush: "........X......."
  }, {
    "*": "0",
    loop: "48:6! 48:4< .:6",
    stick: "............X..."
  }, {
    "*": "8",
    kick: "X......x........",
    crate: "........X..X..XX"
  }],
  stab: {
    use: "bell",
    db: -10
  },
  echo: {
    steps: 6,
    fb: .44,
    lp: 3e3,
    hp: 420
  },
  trim: .8
};
const lanternBpm = 136;
const lanternRoom = {
  room: .35,
  t60: 1.5,
  size: 1.3,
  hp: 135,
  lp: 6200,
  mid: 850,
  nose: 3,
  wobble: 1.3,
  dust: 4
};
// Open Wet Paper Money with four straight bars at 136 BPM, reporting half-time beats and alternating Gm and Eb in section A.
const lanternScore = {
  id: "lantern",
  name: "Wet Paper Money",
  bpm: lanternBpm,
  half: true,
  swing: .5,
  tonic: "G1",
  scale: "G4 Ab4 C5 D5 Eb5 G5 Ab5 C6 D6 Eb6 G6",
  voicings: {
    Gm: "G3 D4 G4",
    Eb: "G3 Bb3 Eb4",
    Cm: "G3 C4 Eb4"
  },
  prog: {
    A: "Gm | Eb",
    H: "Gm | Gm | Eb | Cm",
    H3: "Gm | Gm | Eb | Gm",
    B: "Cm | Gm | Eb | Gm",
    dark: "Gm",
    exit: "Gm"
  },
  form: "intro:4 A:8 H1:4 B:8 H2:8 C:8 A2:8 H3:8 brk:4 B:8 H4:8",
  ret: "A2",
  records: {
    stall: {
      bars: 4,
      speed: -4,
      p: lanternRoom,
      band: {
        strings: {
          use: "zither",
          pat: "G4:2! Ab4:2 C5:4 D5:3 C5:5|Ab4:2! G4:2 Eb4:4 Bb3:8|G4:2! Ab4:2 C5:4 Eb5:3 D5:5|C5:3! Ab4:3 G4:2 D4:8"
        },
        low: {
          use: "zither",
          db: -2.5,
          pan: -.25,
          p: {
            t60s: 3.5,
            hard: 5e3
          },
          pat: "G3+D4:16!|Eb3+Bb3:16!|G3+D4:16!|G3+C4:8! G3+D4:8"
        },
        bow: {
          use: "strings",
          db: -9,
          pan: .3,
          p: {
            voices: 3,
            vib: 30,
            att: .25,
            cut: 3e3
          },
          pat: "D5:16|Bb4:16|Eb5:16|D5:16"
        }
      },
      kit: {
        skin: {
          use: "tom",
          p: {
            f: 84,
            dec: .5,
            stick: .7,
            space: .5
          },
          db: -10,
          pat: "X.........x.....|X..............."
        },
        bucket: {
          use: "block",
          p: {
            f: 620,
            dec: .08
          },
          db: -15,
          pan: .3,
          pat: "......x.......x.|......x...x....."
        }
      }
    },
    alley: {
      bars: 4,
      speed: -4,
      p: lanternRoom,
      band: {
        strings: {
          use: "zither",
          pat: "C5:3! Eb5:3 D5:2 C5:8|D5:3! C5:3 Ab4:2 G4:8|G4:3! Bb4:3 Eb5:2 C5:8|G5:6! Eb5:2 D5:8"
        },
        low: {
          use: "piano",
          db: -3.5,
          pan: -.2,
          p: {
            sour: 7
          },
          pat: "C3+G3:16!|G2+D3:16!|Eb3+Bb3:16!|G2+D3:16!"
        },
        oo: {
          use: "sing",
          db: -9,
          pan: .3,
          p: {
            vowel: 2,
            voices: 4,
            att: .25
          },
          pat: "G4:16|G4:16|G4:16|G4:16"
        }
      },
      kit: {
        skin: {
          use: "tom",
          p: {
            f: 84,
            dec: .5,
            stick: .7,
            space: .5
          },
          db: -10,
          pat: "X...............|X.......x......."
        }
      }
    }
  },
  parts: {
    kick: drumPart("kick", 1.5, {
      ...tightKick,
      f0: 49,
      kf: 156,
      tick: 2400
    }, {
      intro: "2*|X...............|X.........x.....",
      A: "X..x......x.....|X.....x.....x...",
      H: "X..x......x.x...|X......x..x.....",
      H3: "X..x......x.x...|X......x..x.....|X...............|X.....x.........",
      B: "X...............|X.....x...x.....",
      C: "X..x..X...x..x..|X..x..X..xx.....",
      brk: "X...............|................",
      hard: "X..x..x...x.x...|X..x...x..xx..xx"
    }, {
      duck: .72,
      takes: 2
    }),
    snap: drumPart("fingerSnap", -2.5, {
      f: 2900,
      space: .6
    }, {
      "*": "........X.......",
      intro: "2*|........X.......|........X......."
    }, {
      takes: 4,
      late: 2,
      human: 2,
      duck: .3
    }),
    snare: drumPart("snare", -7, brightSnare, {
      "*": "........X.......",
      intro: "2*|........X.......|........X.......",
      brk: "",
      H: "........X.......|........X.....-.",
      hard: "........X.......|........X...-.xx"
    }, {
      takes: 3,
      human: 1.5
    }),
    clap: drumPart("clap", -10, {
      space: .55,
      t60: .6,
      size: .9,
      n: 5,
      dec: .24,
      bright: .9
    }, {
      H: "........X.......",
      C: "........X.......",
      hard: "........X......."
    }, {
      takes: 2,
      late: 3,
      human: 2
    }),
    hat: drumPart("hat", -8.5, {
      ...shortHat,
      f: 590,
      grit: .4
    }, {
      "*": "x.x.x.x.x.x.x.x.|x.x.x.x.x.x.T.x.|x.x.x.x.x.x.x.x.|x.x.t.x.x.x.q.d.",
      H: "x.xxx.x.x.T.x.x.|x.x.x.xxx.x.t.t.|x.xxx.x.x.T.x.x.|x.x.x.xxq.q.x.T.",
      B: "x...x...x...x...|x...x...x.t.x...",
      intro: "2*|x...x...x...x...|x...x...x...T.x.",
      brk: "",
      hard: "xxxxxxxxxxxxxtxt|xxxxxxxxtxtxqqqq"
    }, {
      takes: 4,
      human: 1.5,
      pan: .15,
      choke: "hat"
    }),
    open: drumPart("hat", -11, {
      ...shortHat,
      f: 590,
      dec: .41,
      grit: .4
    }, {
      H: "..............x.|................",
      C: "......x.........|..............x."
    }, {
      takes: 2,
      pan: .15,
      choke: "hat"
    }),
    wood: drumPart("block", -16, {
      f: 830,
      dec: .06
    }, {
      "*": "...x..x.......x.|...x......x.x...",
      intro: ""
    }, {
      takes: 2,
      human: 4,
      pan: -.4,
      echo: .22,
      verb: .2,
      min: 1
    }),
    wood2: drumPart("block", -16, {
      f: 1240,
      dec: .05
    }, {
      "*": "......x...x.....|......x.......x.",
      intro: "",
      brk: ""
    }, {
      takes: 2,
      human: 4,
      pan: .42,
      echo: .22,
      verb: .2,
      min: 1
    }),
    drops: drumPart("drip", -21, {
      f: 784,
      up: .6,
      space: .8
    }, {
      A: "...........x....|................|.....x..........|................",
      B: "...........x....|.....x..........",
      brk: ".....x.....x....|..x............."
    }, {
      pan: .55,
      echo: .3
    }),
    loop: chopPart("stall", -4, {
      intro: "0:16|16:16|32:16|48:16",
      A: "0:16!|16:8! 16:8|32:16!|16:8! .:8",
      A2: "4*|0:16!|16:8! 16:8|32:16!|16:8! .:8",
      H: "0:4! .:4 8:3 11:5|0:2! 0:2 0:4 8:8|16:4! .:4 20:4 24:4|48:8! 56:4 .:4",
      H3: "0:4! .:4 8:3 11:5|0:2! 0:2 0:4 8:8|.:16|.:16",
      B: "",
      C: "0-12:8! .:8|16-12:8! .:8",
      brk: "0:16|16:16|32:16|48:16<"
    }),
    flip: chopPart("alley", -4, {
      B: "0:8! 0:8|16:8! .:8|32:8! 32:8|48:6! 54:2 56:4 .:4",
      H3: ".:16|.:16|32:8! 32:8|48:6! 54:2 .:8"
    }),
    bass: melodicPart("eight", "bass", -4.9, {
      drive: 5,
      dirt: .82,
      dec: 2.1,
      punch: 10,
      glide: .1
    }, {
      intro: "2*|G1:14! .:2|Eb2:10! D2:6~",
      A: "G1:3! G1:7 G1:6|Eb2:6! Eb2:6 Bb1:4~",
      H: "G1:3! G1:7 G1:2 G2:4~|G1:7! G1:3 F1:3 G1:3~|Eb2:3! Eb2:7 Eb2:2 C2:4~|C2:7! C2:3 Bb1:3~ G1:3~",
      H3: "G1:3! G1:7 G1:2 G2:4~|G1:7! G1:3 F1:3 G1:3~|Eb2:15! .:1|G1:6! G1:2 .:8",
      B: "C2:15! .:1|G1:6! G1:10|Eb2:15! .:1|G1:6! G1:4 D2:3~ G1:3~",
      C: "G1:3! G1:3 G1:4 G1:3 Bb1:3~|Eb2:3! Eb2:3 Eb2:4 D2:3~ Bb1:3~",
      brk: "G1:15! .:1|.:16|G1:15! .:1|Eb2:8! .:8",
      hard: "G1:3! G1:3 G1:4 G1:2 G2:4~|G1:3! G1:4 G1:3 F1:3 G1:3~|Eb2:3! Eb2:3 Eb2:4 Eb2:2 C2:4~|C2:3! C2:4 C2:3 Bb1:3~ G1:3~"
    }, {
      choke: "bass"
    }),
    dj: scratchPart(-13, {
      A2: "3*|............6...|4*",
      H: "3*|............6...",
      C: "3*|2..............."
    }, {
      echo: .2
    }, {
      what: 4
    }),
    crew: groupVocalPart(-13.5, {
      H: "................|........1.......|2*",
      C: "........0.......|3*"
    }, {
      echo: 0
    }),
    bows: melodicPart("strings", "top", -16, {
      voices: 6,
      att: .03,
      bite: .4,
      trem: .4
    }, {
      H: "G4+D5:16!|G4+D5:16|G4+Bb4+Eb5:16!|C5+Eb5+G5:8! .:8",
      H3: "G4+D5:16!|G4+D5:16|2*"
    }, {
      min: 2,
      verb: .35
    }),
    yell: groupVocalPart(-18, {
      "*": "............6...|................|............6...|....6.......6...",
      intro: "",
      brk: "",
      hard: ""
    }, {
      echo: 0,
      min: 3
    }),
    rush: swellPart(lanternBpm),
    crash: drumPart("cymbal", -16, {
      dec: 1.7,
      lo: 520
    }, {
      H: "^X...............",
      C: "^X..............."
    }, {
      verb: .15
    }),
    ...breakdownParts(lanternBpm, "G1", {
      shout: "1...............|........1.......|................|........1.......",
      siren: 466,
      lead: melodicPart("zither", "fx", -12, {}, {
        dark: ".:16|.:6 D5:3 D5:2 D5:1.5 D5:1.5 D5:1 D5:1",
        exit: "D5:3 D5:3 D5:2 D5:2 D5:1.5 D5:1.5 D5:1 D5:1 D5:1"
      }, {
        echo: .2,
        verb: .3,
        pan: .2
      })
    })
  },
  fills: [{
    "*": "8",
    kick: "X..x............",
    wood: "........x..x..x.",
    wood2: ".........x..x..x"
  }, {
    hat: "x.x.x.x.q.t.qqqq",
    snare: "........X.....XX",
    kick: "X.....X...x.....",
    rush: "........X......."
  }, {
    "*": "0",
    loop: "48:3! 48:3 48:2 48+3:2 48+3:2 .:4",
    wood: "............x.xx"
  }, {
    "*": "8",
    loop: "16:14!% .:2",
    kick: "X..x............"
  }],
  stab: {
    use: "zither",
    db: -10
  },
  echo: {
    steps: 6,
    fb: .44,
    lp: 2800,
    hp: 400
  },
  trim: 2.4
};
const menuBpm = 90;
const menuScore = {
  id: "menu",
  name: "Loose Rim Theory",
  bpm: menuBpm,
  swing: .58,
  tonic: "D2",
  scale: "D4 F4 G4 Ab4 A4 C5 D5 F5 G5 A5 C6",
  voicings: {
    Dm: "A3 D4 F4",
    Eb: "Bb3 Eb4 G4",
    Ab: "Ab3 C4 Eb4",
    A7: "G3 C#4 E4"
  },
  prog: {
    A: "Dm | Eb",
    A2: "Dm | Eb | Dm | Ab",
    H: "Dm | Ab",
    H3: "Dm | Ab | Dm | Eb",
    B: "Dm | Eb | Dm | Ab"
  },
  form: "intro:2 A:4 H:8 B:8 H2:8 A2:8 H3:8 brk:4 B:8 H4:8",
  ret: "A2",
  shade: {
    intro: 900
  },
  records: {
    room: {
      bars: 4,
      speed: -3,
      p: {
        room: .3,
        t60: 1.2,
        hp: 135,
        lp: 5200,
        nose: 4,
        mid: 620,
        drive: 2,
        wobble: 1.2,
        dust: 4
      },
      band: {
        piano: {
          use: "piano",
          p: {
            sour: 6,
            rel: .25
          },
          pat: `D3+A3+D4+F4:6! A4:2 Ab4:2 F4:4 E4:2|Eb3+Bb3+Eb4+G4:6! Bb4:2 A4:2 G4:4 F4:2|
          D3+A3+D4+F4:4! D5:4 C5:2 Ab4:2 A4:4|Ab2+Eb3+Ab3+C4:8! Eb4:3 C4:3 Bb3:2`
        },
        upright: {
          use: "upright",
          db: -5,
          pat: "D2:10 A2:6|Eb2:10 Bb2:6|D2:10 A2:6|Ab2:10 Eb3:6"
        },
        bows: {
          use: "strings",
          db: -13,
          pan: -.3,
          p: {
            trem: .5,
            voices: 4,
            cut: 3600
          },
          pat: "D5:16|Eb5:16|F5:16|Eb5:16"
        }
      },
      kit: recordKit(0, "X......x..x.....", "....X.......X...", "x.x.x.x.x.x.x.x.")
    },
    booth: {
      bars: 2,
      speed: 4,
      p: {
        room: .3,
        t60: 1,
        hp: 260,
        lp: 5600,
        nose: 3,
        mid: 1100,
        drive: 1.8,
        dust: 4
      },
      band: {
        singer: {
          use: "sing",
          p: {
            vowel: 0,
            into: 1,
            voices: 1,
            scoop: -200,
            vib: 32,
            edge: 7
          },
          pat: "A4:2! C5:2 D5:6 C5:6|Ab4:2! C5:2 Eb5:6 C5:6"
        },
        others: {
          use: "sing",
          db: -6,
          pan: .3,
          p: {
            vowel: 0,
            voices: 5,
            att: .04
          },
          pat: "D4+F4+A4:16!|C4+Eb4+Ab4:16!"
        },
        organ: {
          use: "organ",
          db: -10,
          pan: -.3,
          pat: "D3+A3:16|Ab2+Eb3:16"
        }
      }
    }
  },
  parts: {
    kick: drumPart("kick", 1, {
      ...deepKick,
      f0: 55
    }, {
      intro: "X......x..x.....|X..x......x.....",
      A: "X......x..x.....|X..x......x..x..",
      B: "X......x..x...x.|X..x...x..x.....",
      H: "X......x..x.....|X..x......x..x..|X......x..x...x.|X..x..x...x.....",
      H3: "X......x..x.....|X..x......x..x..|X......x..x...x.|X..x...x........",
      brk: "X...............|................|X...............|................"
    }, {
      duck: .72,
      takes: 2
    }),
    snare: drumPart("snare", -4, {
      f: 188,
      dec: .42,
      body: .52,
      crack: 1,
      wires: .95,
      push: 6,
      bdec: .12,
      space: .7,
      t60: .6,
      size: .7
    }, {
      intro: "....X.......X...|....X..-....X..-",
      A: "....X.......X..-|....X..-.-..X...",
      B: "....X..-....X..-|....X.......X-.-",
      H: "....X..-....X...|....X..-.-..X..-",
      brk: ""
    }, {
      duck: .3,
      takes: 3,
      late: 9,
      human: 2
    }),
    clap: drumPart("clap", -8, {
      space: .5
    }, {
      H: "....X.......X..."
    }, {
      takes: 2,
      late: 6,
      human: 3
    }),
    hat: drumPart("hat", -7, grittyHat, {
      intro: "x.o.x.o.x.o.x.o.",
      A: "x.o.x.o-x.o.x.o.|x.o-x.o.x.o.x-..",
      B: "x-o.x.o-x-o.x.o-|x-o.x.o.x-o-x...",
      H: "x-o.x-o-x.o-x-o.|x-o-x.o.x-o.x-..",
      brk: ""
    }, {
      takes: 4,
      late: -4,
      human: 3,
      pan: .16,
      choke: "hat"
    }),
    open: drumPart("hat", -10, {
      ...grittyHat,
      dec: .51
    }, {
      A: "................|..............x.",
      B: "......x.........|..............x."
    }, {
      takes: 2,
      pan: .16,
      choke: "hat"
    }),
    ball: drumPart("ball", -3, {
      floor: 6,
      v: 1
    }, {
      brk: "X..x..x.X.....o.|X..x..x.X.o.....|X..x..x.X.....o.|X..x..x.xoxo...."
    }, {
      takes: 4,
      human: 3,
      verb: .2
    }),
    shoe: drumPart("shoe", -7, {
      floor: 2,
      v: .9
    }, {
      brk: "....X.......X...|....X.......X.x.|....X.......X...|....X.......x..."
    }, {
      takes: 4,
      late: 8,
      human: 4,
      pan: .2,
      verb: .2
    }),
    net: drumPart("chain", -7, {
      v: .9
    }, {
      brk: "3*|............X..."
    }, {
      pan: -.15,
      verb: .3
    }),
    loop: chopPart("room", -5.5, {
      intro: "0:16!|16:12! .:4",
      A: "0:3! 0:3 6:4 10:4 14:2|16:3! 16:3 22:4 26:6|0:3! 0:3 6:2 8:2 6:4 14:2|16:3! 16:3 22:2 .:2 48:6",
      A2: "0:6! 6:4 0:4 14:2|16:6! 22:4 26:6|32:4! 32:2 36:4 42:4 .:2|48:6! .:2 56:3 59:3 .:2",
      H: "32:4! 36:3 36:3 40:4 .:2|48:3! 48:3 56:4 59:4 .:2|32:4! 36:3 36:3 40:2 42:4|48:6! .:2 56:2 59:2 48:4",
      H2: "32:4! 36:3 36:3 .:6|48:3! 48:3 56:4 .:6|32:4! 36:3 36:3 .:6|48:6! .:10",
      H4: "32:4! 36:3 36:3 .:6|48:3! 48:3 56:4 .:6|32:4! 36:3 36:3 .:6|48:6! .:10",
      H3: "32:4! 36:3 36:3 40:4 .:2|48:3! 48:3 56:4 59:4 .:2|0:6! 6:4 32:3 36:3|16:6! 22:4 .:6",
      B: "0:6! 6:4 32:3 36:3|16:6! 22:4 .:6|32:4! 36:4 40:2 42:4 .:2|48:3! 48:3 48:4 56:4 .:2",
      brk: "0:16!|16:16!|32:16!|48:8! .:8"
    }),
    voice: chopPart("booth", -7.5, {
      H2: ".:10 0:6!|.:10 16:6!|.:10 0:6!|.:6 16:2! .:1 16:2 .:1 18:4",
      H4: ".:10 0:6!|.:10 16:6!|.:10 0:6!|.:6 16:2! .:1 16:2 .:1 18:4"
    }),
    bass: melodicPart("eight", "bass", -5.5, {
      warm: 1.5,
      drive: 2.6,
      dirt: .52,
      top: 620,
      punch: 5,
      dec: 1.1,
      rel: .07
    }, {
      A: "D2:5! .:2 A1:2 D2:4 .:3|Eb2:3! Eb2:3 .:4 Bb1:3 C2:3",
      A2: "D2:5! .:2 A1:2 D2:4 .:3|Eb2:3! Eb2:3 .:4 Bb1:3 C2:3|D2:5! .:2 A1:2 D2:4 .:3|Ab1:3! Ab1:3 .:4 Ab1:3 C2:3",
      H: "D2:5! .:2 A1:2 D2:4 .:3|Ab1:3! Ab1:3 .:4 Ab1:3 C2:3",
      H3: "D2:5! .:2 A1:2 D2:4 .:3|Ab1:3! Ab1:3 .:4 Ab1:3 C2:3|D2:5! .:2 A1:2 D2:4 F2:3|Eb2:3! Eb2:3 .:1 Eb2:3 .:6",
      B: "D2:5! .:2 A1:2 D2:4 F2:3|Eb2:3! Eb2:3 .:1 Eb2:3 Bb1:4 .:2|D2:5! .:2 A1:2 D2:4 F2:3|Ab1:3! Ab1:3 .:1 Ab1:4 .:2 A1:3",
      brk: "D2:14 .:2|Eb2:14 .:2|D2:14 .:2|Ab1:8 .:8"
    }, {
      choke: "bass"
    }),
    dj: scratchPart(-12, {
      intro: "................|............6...",
      H: "3*|........1.......",
      H2: "",
      H4: "",
      B: "3*|..........5.6..."
    }),
    crew: groupVocalPart(-13, {
      H: "0...............|................|................|............6...",
      H4: "0...............|..............6.|0...............|............6.6."
    }),
    rush: swellPart(menuBpm),
    crash: drumPart("cymbal", -15, {
      dec: 1.7,
      lo: 520
    }, {
      H: "^X..............."
    }, {
      verb: .1
    })
  },
  fills: [{
    "*": "8",
    kick: "X......x........",
    snare: "....X...........",
    dj: "........6...5..."
  }, {
    kick: "X......x..x.....",
    snare: "....X..-..x.xxXX",
    rush: "........X......."
  }, {
    "*": "12",
    kick: "X..x......x.....",
    snare: "....X.......X...",
    dj: "............6..."
  }, {
    snare: "....X..x.x..X.dX",
    hat: "x.o.x.o........."
  }],
  stab: {
    use: "piano",
    db: -10
  },
  echo: {
    steps: 3,
    fb: .4,
    lp: 2600,
    hp: 320
  },
  trim: 2.85
};
const mirageBpm = 150;
const mirageRoom = {
  room: .35,
  t60: 1.4,
  size: 1.4,
  hp: 105,
  lp: 5200,
  mid: 600,
  nose: 3,
  wobble: 1.6,
  drive: 2.2
};
const mirageKick = {
  drive: 5,
  dirt: .6,
  dec: 2,
  punch: 10
};
// Pair the 150 BPM grid and 54% swing with half-time beats, holding Em in the dark section and cycling Em, F, Em, Em in hard mode.
const mirageScore = {
  id: "mirage",
  name: "Dead Neon Mile",
  bpm: mirageBpm,
  half: true,
  swing: .54,
  tonic: "E1",
  scale: "E4 F4 G4 B4 C5 E5 F5 G5 B5 C6 E6",
  voicings: {
    Em: "G3 B3 E4",
    F: "A3 C4 F4",
    Bb: "Bb3 D4 F4",
    Am: "A3 C4 E4"
  },
  prog: {
    A: "Em | Em | F | Em",
    H: "Em | F | Em | Bb",
    H3: "Em | F | Am | Em",
    B: "Am | Em",
    C: "Em | Em",
    hard: "Em | F | Em | Em",
    dark: "Em",
    exit: "Em"
  },
  form: "intro:4 A:8 H1:4 B:8 H2:8 C:8 A2:8 H3:8 brk:4 B:8 H4:8",
  ret: "A2",
  records: {
    screen: {
      bars: 4,
      speed: -2,
      p: mirageRoom,
      band: {
        baritone: {
          use: "twang",
          p: {
            spring: .5
          },
          pat: "E2:3! E2:3 G2:2 F2:8|E2:3! E2:3 Bb2:2 A2:4 G2:4|F2:3! F2:3 A2:2 G2:8|E2:6! D2:2 E2:8"
        },
        shimmer: {
          use: "twang",
          db: -8,
          pan: .35,
          p: {
            spring: .7,
            tremD: .75,
            tremR: 6.2,
            tremHard: .5,
            hp: 200
          },
          pat: "B3+E4:16|B3+E4:16|C4+F4:16|B3+E4:16"
        },
        heat: {
          use: "strings",
          db: -12,
          pan: -.35,
          p: {
            trem: .6,
            voices: 4,
            att: .4
          },
          pat: "B5:16|B5:16|C6:16|B5:16"
        }
      },
      kit: {
        brush: {
          use: "snare",
          p: {
            f: 170,
            dec: .2,
            body: .15,
            crack: .3,
            wires: 1.2,
            space: .8,
            t60: .6
          },
          db: -12,
          pat: "........X......."
        },
        seeds: {
          use: "shaker",
          p: {
            fc: 5400,
            dur: .07
          },
          db: -15,
          pan: .25,
          pat: "x...x...x...x..."
        }
      }
    },
    road: {
      bars: 4,
      speed: -2,
      p: mirageRoom,
      band: {
        baritone: {
          use: "twang",
          p: {
            spring: .5
          },
          pat: "E3:2! E3:2 D3:2 B2:2 E2:8|F3:2! F3:2 E3:2 C3:2 F2:8|E3:2! E3:2 G3:2 E3:2 B2:8|Bb2:4! D3:4 F3:8"
        },
        organ: {
          use: "organ",
          db: -9,
          pan: -.3,
          p: {
            leslie: 1.1
          },
          pat: "G3+B3+E4:16|A3+C4+F4:16|G3+B3+E4:16|Bb3+D4+F4:16"
        }
      },
      kit: {
        seeds: {
          use: "shaker",
          p: {
            fc: 5400,
            dur: .07
          },
          db: -15,
          pan: .25,
          pat: "x...x...x...x..."
        }
      }
    }
  },
  parts: {
    kick: drumPart("kick", 1, {
      ...tightKick,
      f0: 49,
      kf: 138,
      tick: 2700
    }, {
      intro: "2*|X...............|X.....x...x.....",
      A: "X..........x....|X.....x.........",
      H: "X.............x.|X..x......x.....",
      H3: "X.............x.|X..x......x.....|X.........x.....|X.....x.........",
      B: "X.........x.....|X.....x.........",
      C: "X..x..x...x.....|X..x..x...x..x..",
      brk: "X...............|................",
      hard: "X......x..x...x.|X..x......x.x.xx"
    }, {
      duck: .72,
      takes: 2
    }),
    snare: drumPart("snare", -3.5, {
      f: 178,
      dec: .26,
      body: .35,
      crack: 1.1,
      wires: 1.2,
      lo: 600,
      hi: 4400,
      tone: 1700,
      space: .75,
      t60: .95,
      size: 1.1,
      damp: 2300
    }, {
      "*": "........X.......",
      intro: "2*|........X.......|........X.......",
      B: "........X.......|........X.....-.",
      brk: "",
      hard: "........X.......|........X....xxX"
    }, {
      duck: .3,
      takes: 3,
      late: 5,
      human: 2
    }),
    clap: drumPart("clap", -8, {
      space: .6,
      t60: .7,
      n: 5,
      dec: .24,
      bright: .9
    }, {
      H: "........X.......",
      C: "........X.......",
      hard: "........X......."
    }, {
      takes: 2,
      late: 7,
      human: 3,
      min: 1
    }),
    hat: drumPart("hat", -7.5, {
      ...shortHat,
      f: 520,
      grit: .6
    }, {
      "*": "x...x...x...x...|x...x...x...x.o.",
      H: "x.o.x.o.x.o.x.o.|x.o.x.o.x.T.x.d.",
      C: "x.xxx.x.x.xxx.x.|x.xxx.x.x.x.t.t.",
      intro: "",
      brk: "",
      hard: "x.xxx.xxx.xxx.xd"
    }, {
      takes: 4,
      human: 2,
      pan: .15,
      choke: "hat"
    }),
    open: drumPart("hat", -12, {
      ...shortHat,
      f: 520,
      dec: .51,
      grit: .6
    }, {
      H: "..............x.|................",
      C: "..............x.|................",
      B: "......x.........|................"
    }, {
      takes: 2,
      pan: .15,
      choke: "hat"
    }),
    rattle: drumPart("shaker", -18, {
      fc: 7400,
      dur: .03,
      attack: .008
    }, {
      "*": "................|............qqqq",
      H: "....-o......-o..|....-o......qqqq",
      brk: "........qqqqqqqq|................"
    }, {
      takes: 4,
      human: 1,
      pan: -.45,
      verb: .15
    }),
    rim: drumPart("rim", -15, {
      f: 440,
      space: .6
    }, {
      "*": "...........x....|..x........x....",
      intro: "",
      brk: "",
      H: ""
    }, {
      takes: 2,
      human: 4,
      pan: .35,
      echo: .2,
      min: 1
    }),
    loop: chopPart("screen", -5, {
      intro: "0:16|16:16|32:16|48:16",
      A: "0:8! 0:8|16:8! 24:8|32:8! 32:8|48:16!",
      A2: "4*|0:8! 0:8|16:8! 24:8|32:8! 32:8|48:16!",
      H3: ".:16|.:16|0+5:8! .:8|16:8! .:8",
      B: "0+5:8! .:8|0:8! .:8|0+5:8! .:8|16:8! .:8",
      C: "0:3! 0:3 0:2 8:4 .:4|16:3! 16:3 16:2 24:8",
      brk: "0:16|16:16|32:16|48:12 .:4",
      hard: "0:3! 0:3 0:2 8:8|32:3! 32:3 32:2 40:8|0:3! 0:3 0:2 8:8|16:3! 16:3 16:2 .:8"
    }),
    riff: chopPart("road", -5, {
      H: "0:8! 8:3 8:3 .:2|16:8! 24:3 24:3 .:2|32:8! 40:3 40:3 .:2|48:4! 48:4 .:8",
      H3: "0:8! 8:3 8:3 .:2|16:8! 24:3 24:3 .:2|.:16|.:16",
      hard: ""
    }),
    bass: melodicPart("eight", "bass", -4, mirageKick, {
      intro: ".:16|.:16|F1:14! .:2|E1:14! .:2",
      A: "E1:11! E1:5|E1:6! E1:4 G1:3~ E1:3~|F1:11! F1:5|E1:6! E1:4 .:6",
      H: "E1:14! E1:2|F1:3! F1:7 A1:3~ F1:3~|E1:14! E1:2|Bb1:3! Bb1:7 A1:3~ F1:3~",
      H3: "E1:14! E1:2|F1:3! F1:7 A1:3~ F1:3~|A1:10! A1:6|E1:8! .:8",
      B: "A1:10! A1:6|E1:6! E1:10",
      C: "E1:3! E1:3 E1:2 F1:5 .:3|E1:3! E1:3 E1:2 A1:4 G1:4~",
      brk: "E1:15! .:1|.:16|F1:15! .:1|E1:8! .:8",
      hard: "E1:7! E1:3 F1:4 E1:2|F1:3! F1:7 A1:3~ F1:3~|E1:7! E1:3 F1:4 E1:2|E1:3! E1:7 Bb1:3 A1:3~"
    }, {
      choke: "bass"
    }),
    slide: melodicPart("eight", "bass", -4, {
      ...mirageKick,
      glide: .4
    }, {}, {
      choke: "bass"
    }),
    dj: scratchPart(-12, {
      A2: "3*|............6...|4*",
      H2: "3*|........1.......",
      C: "3*|2..............."
    }, {}, {
      what: 6
    }),
    crew: groupVocalPart(-13, {
      H: "3*|........0.......",
      C: "........0.......|3*"
    }, {
      verb: .3,
      echo: 0
    }),
    horns: melodicPart("brass", "top", -15, {
      env: 2600,
      att: .03,
      cut: 500,
      fall: 2,
      rel: .3
    }, {
      H: "E3+B3:6! .:10|F3+C4:6! .:10|E3+B3:6! .:10|Bb2+F3+D4:8! .:8",
      H3: "E3+B3:6! .:10|F3+C4:6! .:10|2*"
    }, {
      min: 1,
      verb: .35
    }),
    seeds: drumPart("shaker", -19, {
      fc: 5400,
      dur: .05
    }, {
      "*": "xo-oXo-oxo-oXo-o",
      intro: "",
      brk: ""
    }, {
      takes: 4,
      human: 3,
      pan: .4,
      min: 2
    }),
    yell: groupVocalPart(-17.5, {
      "*": "....2.......2...|................|....2.......2...|............2.2.",
      intro: "",
      brk: "",
      hard: ""
    }, {
      verb: .3,
      echo: 0,
      min: 3
    }),
    rush: swellPart(mirageBpm),
    crash: drumPart("cymbal", -15, {
      dec: 1.9,
      lo: 460
    }, {
      H: "^X...............",
      C: "^X..............."
    }, {
      verb: .15
    }),
    ...breakdownParts(mirageBpm, "E1", {
      shout: "........0.......|................|........0.......|................",
      siren: 370,
      lead: drumPart("shaker", -12, {
        fc: 7400,
        dur: .03,
        attack: .008
      }, {
        dark: "................|........--ttqqqq",
        exit: "....t.t.ttttqqqq"
      }, {
        takes: 4,
        human: 1,
        pan: -.45,
        verb: .15,
        stem: "fx"
      })
    })
  },
  fills: [{
    "*": "8",
    kick: "X.....x.........",
    slide: ".:7 E2:1? E1:8!~"
  }, {
    snare: "........X.-doooX",
    clap: "........X.......",
    kick: "X.....x.........",
    rush: "........X......."
  }, {
    "*": "0",
    rattle: "qqqqqqqqqqqqqqqq",
    kick: "X.....x.........",
    snare: "........X......."
  }],
  stab: {
    use: "twang",
    p: {
      spring: .7,
      tremD: .5,
      tremR: 6.2
    },
    db: -10
  },
  echo: {
    steps: 6,
    fb: .42,
    lp: 2600,
    hp: 380
  },
  trim: .8
};
const morroBpm = 130;
const morroVoices = {
  pitch: 188,
  high: .5
};
const morroTcha = {
  w: chantIndex("tcha"),
  n: 2,
  high: 0,
  pitch: 150,
  loose: .006,
  space: .15
};
const morroDum = {
  w: chantIndex("dum"),
  n: 2,
  high: 0,
  pitch: 105,
  loose: .006,
  space: .15
};
const morroChant = (db, params, pan, pattern, stem = "top") => drumPart("gang", db, params, pattern, {
  stem,
  pan,
  human: 3,
  verb: .1,
  takes: 4
});
// Run Roof Tax at 130 BPM with 53% swing and four beats per bar, placing eight bars of D after the break before H4 and B.
const morroScore = {
  id: "morro",
  name: "Roof Tax",
  bpm: morroBpm,
  swing: .53,
  tonic: "C2",
  scale: "C4 Eb4 F4 G4 Bb4 C5 Eb5 F5 G5 Bb5 C6",
  voicings: {
    Cm: "G3 C4 Eb4",
    Ab: "Ab3 C4 Eb4",
    Fm: "Ab3 C4 F4",
    G: "G3 B3 D4 F4"
  },
  prog: {
    A: "Cm | Ab",
    H: "Cm | Ab | Cm | G",
    H3: "Cm | Ab | Fm | G",
    B: "Fm | Cm | Ab | G",
    D: "Cm | G",
    hard: "Cm | G",
    dark: "Cm",
    exit: "Cm"
  },
  form: "intro:4 A:8 H1:4 B:8 H2:8 C:8 A2:8 H3:8 brk:4 D:8 H4:8 B:8",
  ret: "A2",
  records: {
    steps: {
      bars: 4,
      speed: 3,
      p: {
        room: .3,
        t60: .9,
        size: 1,
        hp: 170,
        lp: 6200,
        mid: 900,
        nose: 3,
        drive: 2.2
      },
      band: {
        guitar: {
          use: "nylon",
          p: {
            hard: 5200
          },
          pat: `C4+Eb4+G4:3! C4+Eb4+G4:3 Ab4:2 G4:3 Eb4:3 D4:2|C4+Eb4+Ab4:3! C4+Eb4+Ab4:3 Bb4:2 Ab4:3 Eb4:3 C4:2|
          C4+Eb4+G4:3! C4+Eb4+G4:3 Ab4:2 G4:3 C5:3 Bb4:2|B3+F4+G4:3! B3+F4+G4:3 Ab4:2 G4:3 F4:3 D4:2`
        },
        horns: {
          use: "brass",
          db: -5,
          pan: .25,
          p: {
            env: 3200,
            att: .02,
            fall: 2
          },
          pat: "C3+G3:3! .:5 C3+G3:3 .:5|Ab2+Eb3:3! .:5 Ab2+Eb3:3 .:5|C3+G3:3! .:5 C3+G3:3 .:5|G2+D3:3! .:5 G2+D3:6 .:2"
        },
        hall: {
          use: "sing",
          db: -10,
          pan: -.3,
          p: {
            vowel: 1,
            voices: 5,
            att: .12
          },
          pat: "Eb5:16|C5:16|Eb5:16|D5:16"
        }
      },
      kit: {
        surdo: {
          use: "tom",
          p: {
            f: 68,
            dec: .55,
            stick: .3,
            space: .5
          },
          db: -10,
          pat: "o.......X......."
        },
        stick: {
          use: "rim",
          p: {
            f: 520,
            dec: .06,
            space: .5
          },
          db: -14,
          pan: -.3,
          pat: "x..x..x...x.x..."
        },
        shake: {
          use: "shaker",
          p: {
            fc: 5200,
            dur: .06
          },
          db: -16,
          pan: .3,
          pat: "xoxxxoxxxoxxxoxx"
        }
      }
    }
  },
  parts: {
    kick: drumPart("kick", -.5, {
      f0: 49,
      dec: .26,
      punch: 3,
      knock: .7,
      kf: 165,
      push: 4
    }, {
      intro: "2*|X.......X.X.....|X.......X.X.....",
      A: "X.......X.X.....|X.......X.X...x.",
      H: "X..x....X.X.....|X..x....X.X..x..",
      H3: "X..x....X.X.....|X..x....X.X..x..|X.......X.......|X.......X.......",
      B: "X.......X.......|X.......X.X.....",
      C: "X...x...X...x...|X...x...X.x.x...",
      D: "X..x....X.X.....|X..x....X.X.x.x.",
      brk: "X...............|................",
      hard: "X..x..x.X.X..x..|X..x..x.X.X.x.xx"
    }, {
      duck: .72,
      takes: 2
    }),
    clap: drumPart("clap", -3.2, {
      space: .45,
      n: 4,
      bright: .8,
      fc: 1500
    }, {
      "*": "...X..X.....X...",
      intro: "2*|...X..X.....X...|...X..X.....X...",
      brk: "",
      B: "...x..x.....X..."
    }, {
      duck: .3,
      takes: 3,
      late: 2,
      human: 2
    }),
    snare: drumPart("snare", -5, {
      f: 220,
      dec: .13,
      tone: 4200,
      space: .35,
      body: .4,
      crack: 1.1
    }, {
      "*": "............X...|...o..o.....X.--",
      intro: "",
      brk: "",
      hard: "...x..x.....X...|...x..x.....X.xx"
    }, {
      takes: 3,
      human: 2
    }),
    tcha: morroChant(-9, morroTcha, .2, {
      intro: "...x..x.....x...|...x..x.....x...|2*"
    }),
    dum: morroChant(-10, morroDum, -.2, {
      intro: "x.......x.x.....|x.......x.x.....|2*"
    }),
    tcha2: morroChant(-15, morroTcha, .2, {
      H: "...x..x.....x...",
      H3: "...x..x.....x...|...x..x.....x...|2*",
      brk: "...x..x.....x...",
      D: "...x..x.....x..."
    }),
    dum2: morroChant(-16, morroDum, -.2, {
      H: "x.......x.x.....",
      H3: "x.......x.x.....|x.......x.x.....|2*",
      brk: "x.......x.x.....",
      D: "x.......x.x....."
    }),
    hand: drumPart("conga", -17, {
      f: 330,
      dec: .13,
      slap: .8
    }, {
      "*": "..x..x.x..x..xx.|..x..x.xx.x..x.x",
      intro: "",
      brk: ""
    }, {
      takes: 3,
      human: 4,
      pan: .4,
      min: 1
    }),
    low: drumPart("conga", -17, {
      f: 196,
      dec: .22,
      slap: .3
    }, {
      "*": ".......x.......x|.......x.....xx.",
      intro: "",
      brk: ""
    }, {
      takes: 2,
      human: 4,
      pan: .3,
      min: 1
    }),
    cow: drumPart("cowbell", -20, {
      f: 784,
      dec: .12,
      q: 3
    }, {
      H: "x..x..x...x.x...",
      D: "x..x..x...x.x...",
      hard: "x..x..x...x.x..."
    }, {
      takes: 2,
      human: 2,
      pan: -.4
    }),
    hat: drumPart("hat", -6, {
      ...metallicHat,
      f: 600
    }, {
      "*": "..x...x...x...x.",
      H: "x.x.x.x.x.x.x.xd",
      D: "x.x.x.x.x.x.x.xd",
      intro: "",
      brk: "",
      hard: "xoxoxoxoxoxoxoxd"
    }, {
      takes: 4,
      human: 2,
      pan: .12,
      choke: "hat"
    }),
    shake: drumPart("shaker", -19, {
      fc: 6200,
      dur: .05
    }, {
      "*": "xo-oxo-oxo-oxo-o",
      intro: "",
      brk: ""
    }, {
      takes: 4,
      human: 4,
      pan: -.3
    }),
    loop: chopPart("steps", -1.5, {
      intro: "0:16|16:16|0:16|16:16",
      A: "0:8! 0:6 14:2|16:8! 16:6 30:2",
      A2: "4*|0:8! 0:6 14:2|16:8! 16:6 30:2|0:8! 0:6 14:2|16:8! 16:6 30:2",
      H: "0:2! .:2 0:2 .:2 8:3 11:5|16:2! .:2 16:2 .:2 24:3 27:5|32:2! .:2 32:2 .:2 40:3 43:5|48:4! .:4 56:3 59:5",
      H3: "0:2! .:2 0:2 .:2 8:3 11:5|16:2! .:2 16:2 .:2 24:3 27:5|0+5:8! .:8|48:8! .:8",
      B: "0+5:8! .:8|0:8! .:8|16:8! .:8|48:8! 56:8",
      C: ".:4 0:4! .:4 0:4|.:4 16:4! .:4 16:4",
      D: "32:3! 32:3 32:2 .:8|48:3! 48:3 48:2 .:8",
      brk: "0:16|16:16|32:16|48:16",
      hard: "0:2! .:2 0:2 .:2 8:3 11:5|48:4! .:4 56:3 59:5"
    }),
    bass: melodicPart("eight", "bass", -4.5, {
      drive: 4,
      dirt: .5,
      dec: 1.1,
      punch: 10
    }, {
      A: "C2:6! .:2 C2:2 C2:4 .:2|Ab1:6! .:2 Ab1:2 G1:2 Bb1:4",
      H: "C2:3! C2:3 .:2 C2:2 G1:4 Bb1:2|Ab1:3! Ab1:3 .:2 Ab1:2 Eb2:4 C2:2~|C2:3! C2:3 .:2 C2:2 G1:4 Bb1:2|G1:3! G1:3 .:2 G1:2 G1:4 B1:2~",
      H3: "C2:3! C2:3 .:2 C2:2 G1:4 Bb1:2|Ab1:3! Ab1:3 .:2 Ab1:2 Eb2:4 C2:2~|F1:14! .:2|G1:8! .:8",
      B: "F1:14! .:2|C2:6! .:2 C2:2 G1:6|Ab1:14! .:2|G1:6! .:2 G1:2 B1:6~",
      C: "C2:3! .:1 C2:3 .:1 C2:3 .:1 C2:3 .:1|Ab1:3! .:1 Ab1:3 .:1 Ab1:3 .:1 Bb1:3 .:1",
      D: "C2:3! C2:3 .:2 C2:2 C2:4 Eb2:2~|G1:3! G1:3 .:2 G1:2 G1:4 B1:2~",
      brk: "C2:14! .:2|Ab1:14! .:2|C2:14! .:2|G1:8! .:8",
      hard: "C2:3! C2:3 C2:2 C2:2 G1:4 Bb1:2|G1:3! G1:3 G1:2 G1:2 G1:4 B1:2~"
    }, {
      choke: "bass"
    }),
    dj: scratchPart(-13, {
      A2: "3*|............6...|4*",
      D: "3*|........1.......",
      B: "3*|2..............."
    }, {}, {
      what: 3
    }),
    crew: groupVocalPart(-12.5, {
      H: "0..0..0.........|................|................|............0...",
      H3: "0..0..0.........|3*"
    }, {}, morroVoices),
    brass: melodicPart("brass", "top", -15, {
      env: 4200,
      att: .014,
      fall: 3
    }, {
      H: "C4+Eb4+G4:2! .:1 C4+Eb4+G4:2 .:11|C4+Eb4+Ab4:2! .:1 C4+Eb4+Ab4:2 .:11|C4+Eb4+G4:2! .:1 C4+Eb4+G4:2 .:11|B3+F4+G4:6! .:10",
      H3: "C4+Eb4+G4:2! .:1 C4+Eb4+G4:2 .:11|C4+Eb4+Ab4:2! .:1 C4+Eb4+Ab4:2 .:11|2*"
    }, {
      min: 1,
      verb: .25
    }),
    surdo: drumPart("tom", -13, {
      f: 73,
      dec: .4,
      stick: .5,
      space: .35
    }, {
      "*": "....X.......X.x.|....X.......X...",
      intro: "",
      brk: ""
    }, {
      takes: 2,
      human: 4,
      pan: -.2,
      min: 2
    }),
    yell: groupVocalPart(-15, {
      "*": "................|......6.....6...|................|......6.....6.6.",
      intro: "",
      brk: "",
      hard: ""
    }, {
      min: 3
    }, morroVoices),
    rush: swellPart(morroBpm),
    crash: drumPart("cymbal", -16, {
      dec: 1.5,
      lo: 520
    }, {
      H: "^X...............",
      C: "^X...............",
      D: "^X..............."
    }, {
      verb: .1
    }),
    dumb: morroChant(-9, morroDum, -.2, {}),
    tchat: morroChant(-8, morroTcha, .2, {}),
    ...breakdownParts(morroBpm, "C2", {
      crew: morroVoices,
      shout: "0..0..0.........|................|0...............|................",
      siren: 620,
      lead: morroChant(-10, morroTcha, .15, {
        dark: "................|........x...x.xx",
        exit: "...x..x.....x.xx"
      }, "fx")
    })
  },
  fills: [{
    "*": "0",
    kick: "X...............",
    dumb: "x.......x.x..x..",
    tchat: "...x..x.....x.xx"
  }, {
    snare: "........x.x.xxXX",
    clap: "...X..X.X.X.X...",
    rush: "........X......."
  }, {
    "*": "8",
    kick: "X...............",
    clap: "...X..X.........",
    dumb: "........x.x.x...",
    tchat: "...........x..xx"
  }, {
    "*": "12",
    crew: "............0..."
  }],
  stab: {
    use: "brass",
    p: {
      env: 4200,
      att: .012,
      fall: 3
    },
    db: -10
  },
  echo: {
    steps: 3,
    fb: .4,
    lp: 2800,
    hp: 380
  },
  trim: -2.5
};
const nineCloudsBpm = 91;
const nineCloudsRoom = {
  room: .45,
  t60: 1.7,
  size: 1.6,
  hp: 180,
  lp: 5800,
  mid: 950,
  nose: 4,
  wobble: 1.5,
  dust: 4
};
// Set Skip Orchestra to 91 BPM with 60% swing, pairing the F#1 tonic with alternating F#m and Dm bars in section A.
const nineCloudsScore = {
  id: "nineclouds",
  name: "Skip Orchestra",
  bpm: nineCloudsBpm,
  swing: .6,
  tonic: "F#1",
  scale: "F#4 A4 B4 C#5 E5 F#5 A5 B5 C#6 E6 F#6",
  voicings: {
    "F#m": "A3 C#4 F#4",
    Dm: "A3 D4 F4",
    Bm: "B3 D4 F#4",
    "C#": "G#3 C#4 F4"
  },
  prog: {
    A: "F#m | Dm",
    B: "Bm | Bm | F#m | C#",
    H3: "F#m | Dm | F#m | C#",
    dark: "F#m",
    exit: "F#m"
  },
  form: "intro:2 A:8 H1:4 B:8 H2:8 C:8 A2:8 H3:8 brk:4 B:8 H4:8",
  ret: "A2",
  shade: {
    intro: 1e3
  },
  records: {
    attic: {
      bars: 4,
      speed: 5,
      p: nineCloudsRoom,
      band: {
        high: {
          use: "strings",
          p: {
            voices: 7,
            vib: 26,
            att: .05,
            bite: .2
          },
          pat: "C#5:6! E5:2 C#5:4 B4:4|A4:6! D5:2 F5:4 E5:4|C#5:6! E5:2 F#5:4 E5:4|D5:6! C#5:2 A4:8"
        },
        mid: {
          use: "strings",
          db: -4,
          p: {
            voices: 6,
            att: .1
          },
          pat: "F#4+A4:16|F4+A4:16|F#4+A4:16|F4+A4:16"
        },
        cello: {
          use: "strings",
          db: -5,
          pan: .3,
          p: {
            voices: 3,
            bite: .3,
            cut: 2600
          },
          pat: "F#3:16!|D3:16!|F#3:16!|D3:16!"
        },
        ice: {
          use: "glock",
          db: -15,
          pan: -.4,
          pat: "C#6:8! .:8|A5:8! .:8|F#6:8! .:8|D6:8! .:8"
        }
      },
      kit: {
        gran: {
          use: "tom",
          p: {
            f: 70,
            dec: .7,
            stick: .5,
            space: .7
          },
          db: -11,
          pat: "X...............|X.............o."
        }
      }
    },
    street: {
      bars: 4,
      speed: 5,
      p: nineCloudsRoom,
      band: {
        high: {
          use: "strings",
          p: {
            voices: 7,
            vib: 26,
            att: .05,
            bite: .2
          },
          pat: "D5:8! C#5:4 B4:4|F#5:8! E5:4 D5:4|C#5:8! A4:8|G#4:6! B4:2 C#5:8"
        },
        low: {
          use: "strings",
          db: -4,
          p: {
            voices: 5,
            att: .06,
            bite: .3
          },
          pat: "B3+F#4:16!|B3+F#4:16|A3+F#4:16!|C#3+F4:16!"
        },
        front: {
          use: "sing",
          db: -7,
          p: {
            vowel: 2,
            into: 1,
            voices: 2
          },
          pat: "B4:16|B4:16|A4:16|F4:8 G#4:8"
        }
      },
      kit: {
        gran: {
          use: "tom",
          p: {
            f: 70,
            dec: .7,
            stick: .5,
            space: .7
          },
          db: -11,
          pat: "X...............|................"
        },
        tamb: {
          use: "tamb",
          p: {
            dec: .2
          },
          db: -15,
          pan: .3,
          pat: "....x.......x..."
        }
      }
    }
  },
  parts: {
    kick: drumPart("kick", 1.5, {
      ...deepKick,
      f0: 55,
      kf: 164,
      push: 3,
      dec: .18
    }, {
      intro: "X.....x..x......|X..x......x..x..",
      A: "X.....x..x......|X..x......x..x..",
      H: "X..x.....x.x....|X.....x..x...x..",
      H3: "X..x.....x.x....|X.....x..x...x..|X.....x...x.....|X.....x.........",
      B: "X......x.x......|X.....x...x..x..",
      C: "X..x.....x.x..x.|X.....x..x.x.x..",
      brk: "X...............|................",
      hard: "X..x..x..x.x..x.|X..x..x..x.x.x.x"
    }, {
      duck: .72,
      takes: 2
    }),
    snare: drumPart("snare", -3, {
      f: 238,
      dec: .3,
      body: .42,
      crack: 1.15,
      wires: 1,
      tone: 4800,
      lo: 2e3,
      push: 6,
      bdec: .1,
      space: .6,
      t60: .5,
      grit: 1.2,
      gate: .17
    }, {
      "*": "....X..-....X-..|....X.-.....X..-",
      intro: "....X.......X...|....X..-....X..-",
      brk: "3*|....x.-.x.xxXXXX",
      hard: "....X..-....X-..|....X.-.....Xoxo"
    }, {
      duck: .3,
      takes: 4,
      late: 10,
      human: 2
    }),
    clap: drumPart("clap", -8, {
      space: .5,
      fc: 2e3,
      bright: .9
    }, {
      H: "....X.......X...",
      C: "....X.......X...",
      hard: "....X.......X..."
    }, {
      takes: 2,
      late: 6,
      human: 3,
      min: 1
    }),
    ride: drumPart("hat", -10.5, {
      ...grittyHat,
      f: 470,
      dec: .3
    }, {
      "*": "x.x.x.x.x.x.x.x.",
      A: "x.o.x.o.x.o.x.o.",
      brk: "",
      hard: "X.x.X.x.X.x.X.x."
    }, {
      takes: 4,
      late: -5,
      human: 3,
      pan: .2,
      choke: "hat"
    }),
    ghosts: drumPart("hat", -12.5, {
      ...grittyHat,
      f: 470
    }, {
      "*": "...o.....o.o...o|...o...o...o.o..",
      brk: ""
    }, {
      takes: 4,
      late: -3,
      human: 4,
      pan: .2,
      choke: "hat",
      min: 1
    }),
    loop: chopPart("attic", -4.5, {
      intro: "0:16!|16:12! .:4",
      A: "0:6! 6:2 0:4 12:4|16:6! 22:2 16:4 28:4|0:6! 6:2 40:4 12:4|16:6! 22:2 48:8",
      A2: "4*|0:6! 6:2 0:4 12:4|16:6! 22:2 16:4 28:4|0:6! 6:2 40:4 12:4|16:6! 22:2 48:8",
      H: "0:2! 0:2 0:4 8:4 12:4|16:2! 16:2 16:4 24:4 28:4|32:4! 38:2 40:6 44:4|48:3! 48:3 48+3:2 48:4 .:4",
      H3: "0:2! 0:2 0:4 8:4 12:4|16:2! 16:2 16:4 24:4 28:4|.:16|.:16",
      B: "",
      C: "0:4! 0:4 32:4 40:4|48:4! 48:4 22:2 24:6",
      brk: "0:16|16:16|32:16|48:12 48:4<",
      hard: "0:2! 0:2 0:4 8:4 12:4|48:3! 48:3 48+3:2 48:4 .:4"
    }),
    flip: chopPart("street", -4.5, {
      B: "0:4! 0:4 8:8|16:6! 22:2 24:8|32:4! 32:4 40:4 40:4|48:6! 54:2 56:4 .:4",
      H3: ".:16|.:16|32:4! 32:4 40:4 40:4|48:6! 54:2 .:8"
    }),
    bass: melodicPart("eight", "bass", -3.8, {
      warm: 1.6,
      drive: 2.8,
      dirt: .54,
      top: 700,
      punch: 6,
      dec: 1.3,
      rel: .07
    }, {
      "*": "F#1:6! .:4 F#1:2 A1:2 C#2:2|D2:6! .:4 D2:2 C#2:2 A1:2",
      intro: "",
      H: "F#1:3! F#1:4 .:2 F#1:2 A1:3 C#2:2|D2:6! D2:3 .:1 D2:3 C#2:1 A1:2",
      H3: "F#1:3! F#1:4 .:2 F#1:2 A1:3 C#2:2|D2:6! D2:3 .:1 D2:3 C#2:1 A1:2|A1:7! A1:3 .:2 A1:4|C#2:6! C#2:2 .:8",
      B: "B1:7! B1:3 .:2 F#1:4|B1:6! B1:4 .:2 D2:4|A1:7! A1:3 .:2 A1:4|C#2:6! C#2:4 .:2 G#1:4",
      brk: "F#1:14! .:2|D2:14! .:2|F#1:14! .:2|D2:8! .:8"
    }, {
      choke: "bass"
    }),
    dj: scratchPart(-13.5, {
      A2: "3*|............6...|4*",
      H: "................|........0.......|................|............6...",
      H3: "................|........0.......|2*",
      C: "........1.......|................|................|2..............."
    }, {}, {
      what: 4
    }),
    crew: groupVocalPart(-12, {
      H: "1...............|................|1...............|................",
      H3: "1...............|3*",
      C: "0...............|3*"
    }, {
      verb: .3
    }),
    brass: melodicPart("brass", "top", -15, {
      env: 3600,
      att: .02,
      fall: 2
    }, {
      H: "F#3+C#4+F#4:3! .:7 F#3+C#4+F#4:2 .:4|D3+A3+D4+F4:3! .:13",
      H3: "F#3+C#4+F#4:3! .:7 F#3+C#4+F#4:2 .:4|D3+A3+D4+F4:3! .:13|2*",
      C: "F#3+C#4+F#4:3! .:13|D3+A3+D4+F4:3! .:13"
    }, {
      min: 2,
      verb: .3
    }),
    yell: groupVocalPart(-16.5, {
      "*": "........1.......|................|........1...1...|................",
      intro: "",
      brk: "",
      hard: ""
    }, {
      verb: .3,
      min: 3
    }),
    rush: swellPart(nineCloudsBpm),
    crash: drumPart("cymbal", -14, {
      dec: 1.8,
      lo: 480
    }, {
      H: "^X...............",
      C: "^X..............."
    }, {
      verb: .1
    }),
    ...breakdownParts(nineCloudsBpm, "F#1", {
      shout: "1...............|................|1...............|........1.......",
      siren: 740,
      lead: melodicPart("strings", "fx", -13, {
        voices: 6,
        trem: .7,
        bite: .3,
        att: .2,
        rel: .1
      }, {
        dark: ".:8 C#5+F#5:8",
        exit: ".:8 F#5+A5:8!"
      }, {
        verb: .3
      })
    })
  },
  fills: [{
    snare: "....X.xx.xx.xxXX",
    kick: "X.....x...X.....",
    ride: "x.x.............",
    rush: "........X......."
  }, {
    "*": "0",
    loop: "0:2! 0:2 0:2 0:2 0+3:2 0+3:2 0+5:2 .:2",
    dj: "..............5."
  }, {
    "*": "10",
    kick: "X..x......X.....",
    snare: "....X.......XXXX",
    ride: "x.x.x.x.x.x.x..."
  }, {
    "*": "8",
    loop: "0:4! 0:2 0:6!% .:4",
    kick: "X.....x.........",
    snare: "....X.........XX"
  }],
  stab: {
    use: "strings",
    p: {
      att: .02,
      bite: .5,
      voices: 5
    },
    db: -10
  },
  echo: {
    steps: 3,
    fb: .4,
    lp: 2800,
    hp: 350
  },
  trim: 1.85
};
const pierBpm = 127;
const pierVoices = {
  pitch: 188,
  high: .5
};
// Keep Carousel in Reverse at 127 BPM with 52% swing and four beats per bar, alternating Gm and Db in both D and hard mode.
const pierScore = {
  id: "pier",
  name: "Carousel in Reverse",
  bpm: pierBpm,
  swing: .52,
  tonic: "G1",
  scale: "G4 Bb4 C5 D5 F5 G5 Bb5 C6 D6 F6 G6",
  voicings: {
    Gm: "Bb3 D4 G4",
    Ab: "Ab3 C4 Eb4",
    Db: "Ab3 Db4 F4"
  },
  prog: {
    A: "Gm | Gm | Gm | Db",
    H3: "Gm | Gm | Gm | Ab",
    B: "Gm | Ab",
    C: "Gm | Db",
    D: "Gm | Db",
    hard: "Gm | Db",
    dark: "Gm",
    exit: "Gm"
  },
  form: "intro:4 A:8 H1:4 B:8 H2:8 C:8 A2:8 H3:8 brk:4 D:8 H4:8 B:8",
  ret: "A2",
  shade: {
    intro: 1300
  },
  records: {
    carousel: {
      bars: 4,
      speed: -5,
      p: {
        room: .35,
        t60: 1.2,
        size: 1.2,
        hp: 190,
        lp: 5200,
        mid: 900,
        nose: 4,
        wobble: 3.2,
        drive: 2.2
      },
      band: {
        pipes: {
          use: "organ",
          p: {
            b16: .15,
            b5: .1,
            b4: 1,
            b3: .5,
            b2: .8,
            b1: .5,
            perc: .1
          },
          pat: "G4:2! F#4:2 G4:2 Bb4:2 D4:4 .:4|Eb4:2! D4:2 Eb4:2 G4:2 Bb3:4 .:4|G4:2! F#4:2 G4:2 Bb4:2 C#5:4 .:4|Db5:4! Ab4:4 F4:8"
        },
        glass: {
          use: "glock",
          db: -9,
          pan: .3,
          pat: "G5:2! F#5:2 G5:2 Bb5:2 D5:8|Eb5:2! D5:2 Eb5:2 G5:2 Bb4:8|G5:2! F#5:2 G5:2 Bb5:2 C#6:8|Db6:4! Ab5:4 F5:8"
        },
        pah: {
          use: "organ",
          db: -6,
          pan: -.25,
          p: {
            b16: .6,
            b2: 0,
            b1: 0
          },
          gate: .6,
          pat: `G2:2! .:2 D3+G3+Bb3:2 .:2 D2:2 .:2 D3+G3+Bb3:2 .:2|G2:2! .:2 Eb3+G3+Bb3:2 .:2 D2:2 .:2 Eb3+G3+Bb3:2 .:2|
          G2:2! .:2 D3+G3+Bb3:2 .:2 D2:2 .:2 E3+G3+Bb3:2 .:2|Db3:2! .:2 F3+Ab3+Db4:2 .:2 Ab2:2 .:2 F3+Ab3+Db4:2 .:2`
        }
      },
      kit: {
        drum: {
          use: "tom",
          p: {
            f: 78,
            dec: .35,
            stick: .6,
            space: .5
          },
          db: -10,
          pat: "X.......X......."
        },
        tin: {
          use: "hat",
          p: {
            f: 400,
            dec: .3,
            lo: 2800,
            metal: .7,
            hi: 11e3
          },
          db: -13,
          pan: .2,
          pat: "....x.......x...|....x.......x...|....x.......x...|....x.....x.x.x."
        }
      }
    }
  },
  parts: {
    kick: drumPart("kick", -.5, {
      f0: 49,
      dec: .3,
      punch: 3,
      knock: .6,
      kf: 140,
      push: 4
    }, {
      intro: "X..x..x...x.....|X..x..x...x..x..",
      A: "X..x..x...x.....|X..x..x...x..x..",
      H: "X..x..x...x.....|X..x..x..xx.....",
      H3: "X..x..x...x.....|X..x..x..xx.....|X.....x...x.....|X..x..x.........",
      B: "X.....x...x.....|X..x..x...x.....",
      C: "X...x...X...x...|X...x...X...x.x.",
      D: "X..x..x...x...x.|X..x..x..xx..x..",
      brk: "X...............|................",
      hard: "X..x..x.x.x..x..|X..x..x.xxx..x.x"
    }, {
      duck: .72,
      takes: 2
    }),
    snare: drumPart("snare", -5, {
      f: 215,
      dec: .15,
      tone: 4400,
      space: .35,
      body: .4,
      crack: 1.1
    }, {
      "*": "....X.......X...",
      C: "....X.......X..x",
      brk: "3*|x.x.x.x.xxxxXXXX"
    }, {
      takes: 2,
      human: 1
    }),
    clap: drumPart("clap", -3.2, {
      space: .5,
      n: 5,
      fc: 1900,
      bright: 1
    }, {
      "*": "....X.......X...|....X.......X.-.",
      brk: ""
    }, {
      duck: .3,
      takes: 2,
      late: 2,
      human: 2
    }),
    hat: drumPart("hat", -5.5, {
      ...metallicHat,
      f: 620
    }, {
      "*": "x.xox.xox.xox.xo|x.xox.xox.xoxdxo",
      H: "xoxoxoxoxoxoxoxo|xoxoxoxoxoxtxoxo",
      brk: "",
      hard: "xxxoxxxoxxxoxxxd"
    }, {
      takes: 4,
      human: 1.5,
      pan: .15,
      choke: "hat"
    }),
    open: drumPart("hat", -11, {
      ...metallicHat,
      f: 620,
      dec: .4
    }, {
      "*": "..x...x...x...x.",
      brk: "",
      B: "..............x."
    }, {
      takes: 2,
      pan: .15,
      choke: "hat"
    }),
    bell: melodicPart("cow", "top", -14, {
      dec: .24
    }, {
      A2: "7*|.:6 G5:1 .:2 G5:1 .:2 F5:2 .:2",
      H: "G4:1! .:2 G4:1 .:2 Bb4:1 .:1 G4:1 .:1 D5:1 .:1 F5:1 .:1 D5:1 .:1|G4:1! .:2 G4:1 .:2 Bb4:1 .:1 G4:1 .:1 F4:1 .:1 G4:2 .:2|G4:1! .:2 G4:1 .:2 Bb4:1 .:1 G4:1 .:1 D5:1 .:1 F5:1 .:1 D5:1 .:1|Db5:1! .:2 Db5:1 .:2 C5:1 .:1 Bb4:1 .:1 Ab4:1 .:1 G4:2 .:2",
      H3: "G4:1! .:2 G4:1 .:2 Bb4:1 .:1 G4:1 .:1 D5:1 .:1 F5:1 .:1 D5:1 .:1|G4:1! .:2 G4:1 .:2 Bb4:1 .:1 G4:1 .:1 F4:1 .:1 G4:2 .:2|2*",
      D: "G5:1! .:2 G5:1 .:2 G5:1 .:3 F5:1 .:2 G5:1 .:2|.:16",
      hard: "G4:1! .:2 G4:1 .:2 Bb4:1 .:1 G4:1 .:1 D5:1 .:1 F5:1 .:1 D5:1 .:1|Db5:1! .:2 Db5:1 .:2 C5:1 .:1 Bb4:1 .:1 Ab4:1 .:1 G4:2 .:2"
    }, {
      pan: -.2,
      echo: .14,
      verb: .12
    }),
    loop: chopPart("carousel", -3.5, {
      intro: "0:16|16:16|32:16|48:16",
      A: "0:8! 0:4 8:4|16:8! 16:4 24:4|32:8! 32:4 40:4|48:8! 48:4 56:4",
      A2: "4*|0:8! 0:4 8:4|16:8! 16:4 24:4|32:8! 32:4 40:4|48:8! 48:4 56:4",
      H: "0:2! 0:2 0:2 6:2 8:8|16:2! 16:2 16:2 22:2 24:8|32:2! 32:2 32:2 38:2 40:8|48:4! 48:4 .:8",
      H3: "0:2! 0:2 0:2 6:2 8:8|16:2! 16:2 16:2 22:2 24:8|0:3! 0:3 0:2 .:8|0+1:3! 0+1:3 0+1:2 .:8",
      B: "0:3! 0:3 0:2 .:8|0+1:3! 0+1:3 0+1:2 .:8",
      C: "0:8! .:8|48:8! .:8",
      D: "0-5:8! .:8|48-5:8! .:8",
      brk: "0:16|16:16|32:16|48:16",
      hard: "0:2! 0:2 0:2 6:2 8:8|48:4! 48:4 .:8"
    }),
    boom: melodicPart("eight", "bass", -4.5, {
      drive: 3.6,
      dirt: .48,
      dec: 1.3,
      punch: 9,
      glide: .05
    }, {
      A: "G1:6! G1:4 G1:3 .:3|G1:6! G1:4 F1:3 G1:3|G1:6! G1:4 G1:3 .:3|Db2:6! Db2:4 C2:3~ Bb1:3~",
      H: "G1:3! G2:1 .:2 G1:4 G1:2 G2:1 .:1 F1:2|G1:3! G2:1 .:2 G1:3 G1:4 Bb1:3~|G1:3! G2:1 .:2 G1:4 G1:2 G2:1 .:1 F1:2|Db2:3! Db2:3 C2:3 Bb1:4 Ab1:3",
      H3: "G1:3! G2:1 .:2 G1:4 G1:2 G2:1 .:1 F1:2|G1:3! G2:1 .:2 G1:3 G1:4 Bb1:3~|G1:10! G1:6|Ab1:6! Ab1:2 .:8",
      B: "G1:10! G1:6|Ab1:6! Ab1:4 Ab1:6",
      C: "G1:2! .:2 G1:2 .:2 G1:2 .:2 G1:2 .:2|Db2:2! .:2 Db2:2 .:2 C2:2 .:2 Bb1:2 .:2",
      D: "G1:3! G1:3 G1:4 G1:6|Db2:3! Db2:3 C2:4 Bb1:6",
      brk: "G1:14! .:2|.:16|G1:14! .:2|Db2:8! .:8",
      hard: "G1:3! G2:1 .:2 G1:2 G1:2 G1:3 G2:1 F1:2|Db2:3! Db2:3 C2:3 Bb1:4 Ab1:3"
    }, {
      choke: "bass"
    }),
    dj: scratchPart(-13, {
      A2: "3*|............6...|4*",
      B: "3*|1...............",
      C: "................|........1......."
    }, {}, {
      what: 5
    }),
    crew: groupVocalPart(-13, {
      H: "3*|........0...0...",
      D: "3*|........4......."
    }, {}, pierVoices),
    honk: drumPart("airhorn", -15, {
      f: 392,
      n: 3
    }, {
      H4: "^X..............."
    }, {
      stem: "fx",
      verb: .35,
      pan: -.3,
      min: 2
    }),
    tamb: drumPart("tamb", -18, {
      dec: .07,
      n: 6
    }, {
      "*": "xoXoxoXoxoXoxoXo",
      intro: "",
      brk: ""
    }, {
      takes: 4,
      human: 3,
      pan: .4,
      min: 2
    }),
    yell: groupVocalPart(-14.5, {
      "*": "..0...0...0...0.|3*",
      intro: "",
      brk: "",
      hard: ""
    }, {
      min: 3
    }, pierVoices),
    rush: swellPart(pierBpm),
    crash: drumPart("cymbal", -16, {
      dec: 1.5,
      lo: 520
    }, {
      H: "^X...............",
      C: "^X...............",
      D: "^X..............."
    }, {
      verb: .1
    }),
    ...breakdownParts(pierBpm, "G1", {
      crew: pierVoices,
      shout: "0...............|................|0...............|........0...0...",
      siren: 590,
      lead: drumPart("rewind", -11, {}, {
        dark: "................|........X...X...",
        exit: "............X..."
      }, {
        stem: "fx",
        verb: .2
      })
    })
  },
  fills: [{
    "*": "0",
    bell: "G4:1! .:2 G4:1 .:2 G4:1 .:3 G5:1 .:1 G5:1 .:1 G5:1 .:1",
    kick: "X..............."
  }, {
    snare: "....X...xdxdXXXX",
    kick: "X..x..x.........",
    hat: "",
    rush: "........X......."
  }, {
    "*": "8",
    kick: "X..x..x.........",
    clap: "....X...........",
    bell: ".:8 F5:1! .:1 D5:1 .:1 C5:1 .:1 Bb4:1 .:1"
  }],
  stab: {
    use: "orch",
    db: -10
  },
  echo: {
    steps: 3,
    fb: .4,
    lp: 3e3,
    hp: 420
  },
  trim: -2
};
const resultsBpm = 94;
const resultsScore = {
  id: "results",
  name: "Nobody Sits Down",
  bpm: resultsBpm,
  swing: .56,
  tonic: "A1",
  scale: "A4 C5 D5 E5 G5 A5 C6 D6 E6 G6 A6",
  voicings: {
    Am: "A3 C4 E4",
    F: "A3 C4 F4",
    G: "B3 D4 G4",
    E: "G#3 B3 E4"
  },
  prog: {
    A: "Am | F | G | Am",
    B: "Am | F | G | E",
    H3: "Am | F | G | E"
  },
  form: "intro:2 A:8 H1:4 B:8 H2:8 A2:8 H3:8 brk:4 B:8 H4:8",
  ret: "A2",
  shade: {
    intro: 1100
  },
  records: {
    choir: {
      bars: 4,
      speed: 5,
      p: {
        room: .35,
        t60: 1.6,
        size: 1.5,
        hp: 190,
        lp: 6800,
        mid: 1100,
        nose: 3,
        wobble: .8,
        dust: 4
      },
      band: {
        front: {
          use: "sing",
          p: {
            vowel: 1,
            into: 0,
            voices: 1,
            scoop: -180,
            vib: 34,
            edge: 7
          },
          pat: "E5:4! G5:2 E5:2 D5:2 C5:6|C5:4! D5:2 C5:2 A4:8|D5:4! E5:2 D5:2 B4:2 G4:6|A4:4! C5:2 D5:2 E5:8"
        },
        all: {
          use: "sing",
          db: -4,
          p: {
            vowel: 1,
            voices: 6,
            att: .05
          },
          pat: "A4+C5+E5:16|A4+C5+F5:16|G4+B4+D5:16|A4+C5+E5:16"
        },
        organ: {
          use: "organ",
          db: -9,
          pan: .3,
          pat: "A3+E4:16|F3+C4:16|G3+D4:16|A3+E4:16"
        }
      },
      kit: {
        ...recordKit(-1, "X.....x...x.....", "....X.......X...", "x...x...x...x..."),
        tamb: {
          use: "tamb",
          p: {
            dec: .2,
            n: 6
          },
          db: -11,
          pan: .35,
          pat: "o.x.X.x.o.x.X.x."
        }
      }
    },
    horns: {
      bars: 2,
      speed: -1,
      p: {
        room: .3,
        t60: .9,
        hp: 140,
        lp: 6500,
        drive: 2.4,
        mid: 900,
        nose: 3
      },
      band: {
        section: {
          use: "brass",
          p: {
            env: 4200,
            att: .018,
            fall: 3,
            rel: .2,
            voices: 3
          },
          pat: "A3+C4+E4+A4:2! .:1 A3+C4+E4+A4:3! .:2 G3+B3+D4+G4:2 A3+C4+E4+A4:6!|F3+A3+C4+F4:2! .:1 F3+A3+C4+F4:3! .:2 G3+B3+D4+G4:2! G3+B3+D4+G4:6"
        },
        low: {
          use: "brass",
          db: -6,
          pan: -.3,
          p: {
            env: 1800,
            att: .02
          },
          pat: "A2:3! A2:5 .:2 A2:6|F2:3! F2:5 G2:8"
        }
      },
      kit: recordKit(-2, "X..x....X.......", "....X.......X...", "x.x.x.x.x.x.x.x.")
    }
  },
  parts: {
    kick: drumPart("kick", 1, {
      ...deepKick,
      f0: 55,
      kf: 132,
      tick: 2300
    }, {
      intro: "X......xX.......|X..x...xX.....x.",
      A: "X......xX.......|X..x...xX.....x.",
      H: "X.........x..x..|X.....x..x......",
      H3: "X.........x..x..|X.....x..x......|X.....x..x......|X..x............",
      B: "X.....x..x......|X..x......x..x..",
      brk: "X...............|................"
    }, {
      duck: .72,
      takes: 2
    }),
    snare: drumPart("snare", -4, {
      f: 196,
      dec: .36,
      body: .5,
      crack: 1.05,
      wires: 1,
      lo: 1700,
      tone: 4600,
      push: 5,
      bdec: .11,
      space: .55,
      t60: .55
    }, {
      "*": "....X.......X...|....X..-....X..-",
      brk: "3*|........x.x.xxXX"
    }, {
      duck: .3,
      takes: 3,
      late: 7,
      human: 2
    }),
    clap: drumPart("clap", -9, {
      space: .5,
      n: 5,
      fc: 2200,
      bright: 1
    }, {
      "*": "....X.......X...",
      intro: "",
      brk: ""
    }, {
      takes: 3,
      late: 4,
      human: 3
    }),
    hat: drumPart("hat", -10, grittyHat, {
      "*": "x.x-x.x.x.x-x.x-|x.x-x.x.x.x-x-..",
      H: "x-x-x-x-x-x-x-x-|x-x-x-x-xdx-x-..",
      brk: ""
    }, {
      takes: 4,
      late: -4,
      human: 3,
      pan: .15,
      choke: "hat"
    }),
    open: drumPart("hat", -11, {
      ...grittyHat,
      dec: .51
    }, {
      "*": "................|..............x.",
      brk: ""
    }, {
      takes: 2,
      pan: .15,
      choke: "hat"
    }),
    tamb: drumPart("tamb", -20, {}, {
      A: "..x...x...x...x.",
      H: "o.x.o.x.o.x.o.x.",
      B: "....x.......x..."
    }, {
      takes: 3,
      human: 5,
      pan: -.35
    }),
    loop: chopPart("choir", -6, {
      intro: "0:16!|16:12! .:4",
      A: "0:4! 4:2 6:2 0:4 8:4|16:4! 20:2 22:2 16:4 24:4|32:4! 36:2 38:2 32:4 40:4|48:4! 52:2 54:2 56:8",
      A2: "4*|0:4! 4:2 6:2 0:4 8:4|16:4! 20:2 22:2 16:4 24:4|32:4! 36:2 38:2 32:4 40:4|48:4! 52:2 54:2 56:8",
      B: "0:3! 0:3 4:2 .:8|16:3! 16:3 20:2 .:8|32:3! 32:3 36:2 .:8|16-1:3! 16-1:3 20-1:2 .:8",
      H3: ".:16|.:16|32:3! 32:3 36:2 .:8|16-1:3! 16-1:3 20-1:2 .:8",
      brk: "0:16|16:16|32:16|48:8 .:8"
    }),
    horns: chopPart("horns", -6, {
      H: "0:3! 3:5 8:8|16:3! 19:5 24:8|16+2:3! 19+2:5 24+2:8|0:3! 3:5 8:8",
      H3: "0:3! 3:5 8:8|16:3! 19:5 24:8|.:16|.:16"
    }),
    bass: melodicPart("eight", "bass", -4.2, {
      warm: 1.5,
      drive: 3.2,
      dirt: .46,
      punch: 6,
      dec: 1.2
    }, {
      "*": "A1:7! A1:1 A1:5 .:1 C2:2|F1:3! F1:4 F1:1 F1:5 G1:3|G1:7! G1:1 G1:5 .:1 B1:2|A1:3! A1:4 A1:1 A1:5 E1:3",
      intro: "",
      H: "A1:8! .:2 A1:3 C2:3|F1:6! F1:3 F1:4 .:3|G1:8! .:2 G1:3 B1:3|A1:6! A1:3 A1:4 E1:3",
      H3: "A1:8! .:2 A1:3 C2:3|F1:6! F1:3 F1:4 .:3|G1:6! .:3 G1:5 .:2|E1:3! E1:5 .:8",
      B: "A1:6! .:3 A1:5 .:2|F1:3! F1:6 .:1 F1:3 G1:3|G1:6! .:3 G1:5 .:2|E1:3! E1:6 .:1 E1:3 G#1:3",
      brk: "A1:14 .:2|F1:14 .:2|G1:14 .:2|E1:8 .:8"
    }, {
      choke: "bass"
    }),
    dj: scratchPart(-12, {
      A2: "3*|............6...|4*",
      B: "3*|........1.......",
      H: "3*|............6..."
    }, {}, {
      what: 2
    }),
    crew: groupVocalPart(-15, {
      H: "0...............|................|0...............|........4.......",
      intro: "................|............0..."
    }, {}, {
      n: 12,
      high: .4,
      space: .6
    }),
    rush: swellPart(resultsBpm),
    crash: drumPart("cymbal", -15, {
      dec: 1.7,
      lo: 520
    }, {
      A: "^X...............",
      H: "^X..............."
    }, {
      verb: .1
    })
  },
  fills: [{
    "*": "8",
    kick: "X..x............",
    snare: "....X...........",
    horns: ".:8 0:3! 0:3 8:2"
  }, {
    snare: "....X..-..x.xxXX",
    kick: "X..x......x.....",
    rush: "........X......."
  }, {
    "*": "12",
    crew: "............3..."
  }],
  stab: {
    use: "brass",
    p: {
      env: 4200,
      att: .012,
      fall: 2
    },
    db: -10
  },
  echo: {
    steps: 3,
    fb: .38,
    lp: 2800,
    hp: 350
  },
  trim: 3.6
};
const selectBpm = 140;
const selectScore = {
  id: "select",
  name: "Lace Check",
  bpm: selectBpm,
  half: true,
  swing: .5,
  tonic: "F#1",
  scale: "F#4 G4 A4 B4 C#5 D5 E5 F#5 G5 A5 C#6",
  voicings: {
    "F#m": "A3 C#4 F#4",
    D: "A3 D4 F#4",
    C: "C4 E4 G4"
  },
  prog: {
    A: "F#m | D | F#m | C"
  },
  form: "intro:4 A:8 H1:4 B:8 H2:8 brk:4 A2:8 H3:8",
  ret: "A",
  records: {
    vault: {
      bars: 4,
      speed: -4,
      p: {
        room: .45,
        t60: 1.8,
        size: 1.6,
        hp: 150,
        lp: 5600,
        mid: 900,
        nose: 2,
        wobble: 1.4
      },
      band: {
        bell: {
          use: "bell",
          p: {
            dec: 2.4,
            idx: 1.3
          },
          pat: "F#5:6! G5:2 C#5:8|D5:6! E5:2 A4:8|F#5:6! G5:2 B5:8|C6:6! G5:2 E5:8"
        },
        low: {
          use: "strings",
          db: -7,
          pan: .25,
          p: {
            voices: 5,
            cut: 2600,
            att: .2
          },
          pat: "F#3+C#4:16|D3+A3:16|F#3+C#4:16|C3+G3:16"
        },
        oo: {
          use: "sing",
          db: -11,
          pan: -.3,
          p: {
            vowel: 2,
            voices: 4,
            att: .25
          },
          pat: "A4:16|A4:16|A4:16|G4:16"
        }
      },
      kit: {
        door: {
          use: "tom",
          p: {
            f: 130,
            dec: .7,
            stick: .8,
            space: .6
          },
          db: -9,
          pat: "X...............|..........x....."
        },
        keys: {
          use: "hat",
          p: {
            f: 380,
            dec: .2,
            lo: 3400,
            metal: .8,
            hi: 11e3
          },
          db: -16,
          pan: .2,
          pat: "....x.......x..."
        }
      }
    }
  },
  parts: {
    kick: drumPart("kick", 1.5, {
      ...tightKick,
      f0: 55,
      kf: 150
    }, {
      intro: "................|................|X...............|X.........x..x..",
      A: "X.....x...X.....|X.........x..x..",
      H: "X....x....X.....|X....x.......x..|X....x....X..x..|X....x....x..x..",
      H3: "X....x....X.....|X....x.......x..|X.....x...X.....|X..x............",
      B: "X.....x...X.....|X..x......x..x..",
      brk: "X...............|................"
    }, {
      duck: .72,
      takes: 2
    }),
    clap: drumPart("clap", -4.3, {
      space: .55,
      t60: .6,
      size: .9,
      n: 5,
      dec: .24,
      fc: 2700,
      bright: 1.4
    }, {
      "*": "........X.......",
      intro: "................|................|........X.......|........X.......",
      brk: ""
    }, {
      takes: 3,
      late: 3,
      human: 2,
      duck: .3
    }),
    snare: drumPart("snare", -5.5, {
      ...brightSnare,
      lo: 2600,
      tone: 5200
    }, {
      "*": "........X.......",
      intro: "................|................|........X.......|........X.......",
      B: "........X.......|........X.....-.",
      brk: ""
    }, {
      takes: 2,
      human: 1
    }),
    clock: drumPart("block", -21, {
      f: 1900,
      dec: .045,
      hollow: .2
    }, {
      "*": "X...o...x...o..."
    }, {
      pan: -.35,
      echo: .2,
      verb: .15
    }),
    hat: drumPart("hat", -8.5, {
      ...shortHat,
      f: 580,
      grit: .4
    }, {
      A: "x.x.x.x.x.x.x.x.|x.x.x.x.x.T.x.x.|x.x.x.x.x.x.x.x.|x.x.t.x.x.x.q.t.",
      H: "x.xxx.x.x.x.T.x.|x.x.d.x.x.xxt.d.|x.xxx.x.x.x.x.x.|x.x.T.T.x.x.q.q.",
      B: "x...x...x...x...|x...x...x...T.x."
    }, {
      takes: 4,
      human: 1.5,
      pan: .14,
      choke: "hat"
    }),
    open: drumPart("hat", -11, {
      ...shortHat,
      f: 580,
      dec: .48,
      grit: .4
    }, {
      H: "..............x.|................",
      B: "......x.........|..............x."
    }, {
      takes: 2,
      pan: .14,
      choke: "hat"
    }),
    loop: chopPart("vault", -5, {
      intro: "0:16|16:16|32:16|48:16",
      A: "0:16!|16:16!|32:16!|48:16!",
      H: "0:8! .:4 0:2 0:2|16:8! .:4 16:2 16:2|32:8! .:4 32:2 32:2|48:6! 54:2 48:3 48:3 48:2",
      H3: "0:8! .:4 0:2 0:2|16:8! .:4 16:2 16:2|32:6! .:2 40:6 .:2|48:3! 48:3 48:2 48:8<",
      B: "0:6! .:2 8:6 .:2|16:6! .:2 24:6 .:2|32:6! .:2 40:6 .:2|48:3! 48:3 48:2 .:8",
      brk: "0:16|16:16|32:16|48:16<"
    }),
    bass: melodicPart("eight", "bass", -5.4, {
      drive: 4.5,
      dirt: .82,
      dec: 1.9
    }, {
      intro: ".:16|.:16|F#1:14! .:2|D2:10! D2:3 A1:3",
      A: "F#1:6! F#1:4 F#1:6|D2:10! D2:3 A1:3|F#1:6! F#1:4 F#1:6|C2:10! B1:3~ G1:3~",
      H: "F#1:5! F#1:5 F#1:4! F#2:2~|D2:5! D2:8 A1:3~|F#1:5! F#1:5 F#1:3! A1:3~|C2:5! C2:5 B1:3~ G1:3~",
      H3: "F#1:5! F#1:5 F#1:4! F#2:2~|D2:5! D2:8 A1:3~|F#1:6! F#1:4 F#1:6|C2:3! C2:5 .:8",
      B: "F#1:6! F#1:4 F#1:6|D2:3! D2:7 D2:3 A1:3~|F#1:6! F#1:4 F#1:6|C2:3! C2:7 B1:3~ G1:3~",
      brk: "F#1:15! .:1|.:16|F#1:15! .:1|C2:8! .:8"
    }, {
      choke: "bass"
    }),
    dj: scratchPart(-13, {
      H2: "3*|........1.......",
      H3: "3*|........1......."
    }, {}, {
      what: 3
    }),
    crew: groupVocalPart(-13, {
      H: "................|........0.......|2*"
    }, {
      echo: 0
    }),
    rush: swellPart(selectBpm),
    crash: drumPart("cymbal", -16, {
      dec: 1.7,
      lo: 520
    }, {
      H: "^X..............."
    }, {
      verb: .1
    }),
    slide: melodicPart("eight", "bass", -5.4, {
      drive: 4.5,
      dirt: .82,
      dec: 1.9,
      glide: .42
    }, {}, {
      choke: "bass"
    })
  },
  fills: [{
    "*": "8",
    kick: "X.....x.........",
    slide: ".:8 F#2:1? F#1:7!~"
  }, {
    "*": "8",
    kick: "X...............",
    snare: "........X.x.x.xx",
    clap: "........X......."
  }, {
    hat: "x.x.x.x.q.q.qqqq",
    kick: "X.....x...X.....",
    rush: "........X......."
  }, {
    "*": "0",
    loop: "48:6!% .:10",
    clock: "X...x...x.x.xxxx"
  }],
  stab: {
    use: "bell",
    db: -10
  },
  echo: {
    steps: 6,
    fb: .42,
    lp: 2600,
    hp: 400
  },
  trim: 1.5
};
const underlineBpm = 88;
const underlineVoices = {
  pitch: 140,
  high: 0,
  rough: .7
};
// Give Rust Choir an A1 tonic and 56% swing at 88 BPM, lowering the brass voicing by an octave for scoring stabs and returning to A2 after the exit bar.
const underlineScore = {
  id: "underline",
  name: "Rust Choir",
  bpm: underlineBpm,
  swing: .56,
  tonic: "A1",
  scale: "A4 Bb4 D5 E5 F5 A5 Bb5 D6 E6 F6 A6",
  voicings: {
    Am: "A3 C4 E4",
    Bb: "Bb3 D4 F4",
    Gm: "Bb3 D4 G4",
    Eb: "Bb3 Eb4 G4"
  },
  prog: {
    A: "Am | Bb",
    H: "Am | Bb | Am | Eb",
    H3: "Am | Bb",
    B: "Am | Gm | Am | Bb",
    dark: "Am",
    exit: "Am"
  },
  form: "intro:2 A:8 H1:4 B:8 H2:8 C:8 A2:8 H3:8 brk:4 B:8 H4:8",
  ret: "A2",
  shade: {
    intro: 700
  },
  records: {
    yard: {
      bars: 4,
      speed: -5,
      p: {
        room: .55,
        t60: 2,
        size: 1.7,
        hp: 130,
        lp: 4600,
        mid: 500,
        nose: 4,
        drive: 2.6,
        wobble: 1.6,
        dust: 4
      },
      band: {
        piano: {
          use: "piano",
          p: {
            sour: 11,
            rel: .3
          },
          pat: "A2+E3+A3+C4:8! Bb3:4 A3:4|Bb2+F3+Bb3+D4:8! F4:4 E4:4|A2+E3+A3+C4:8! E4:4 Bb3:4|Eb3+Bb3+Eb4:8! D4:4 Bb3:4"
        },
        horns: {
          use: "brass",
          db: -7,
          pan: -.35,
          p: {
            env: 900,
            att: .12,
            cut: 380
          },
          pat: "E4:16|F4:16|E4:16|Eb4:16"
        },
        bows: {
          use: "strings",
          db: -12,
          pan: .35,
          p: {
            trem: .6,
            voices: 4
          },
          pat: "A5:16|Bb5:16|A5:16|G5:16"
        }
      },
      kit: {
        ...recordKit(-2, "X.........x.....", "....X.......X...", "x...x...x...x..."),
        iron: {
          use: "steel",
          p: {
            f: 420,
            dec: .4,
            clang: .8,
            space: .5
          },
          db: -13,
          pan: -.3,
          pat: "................|............x..."
        }
      }
    }
  },
  parts: {
    kick: drumPart("kick", 1.5, {
      ...deepKick,
      f0: 55,
      kf: 158,
      tick: 3300
    }, {
      intro: "X..x..x.........|X..x..x...x.....",
      A: "X.....x...x.....|X..x......x..x..",
      H: "X..x..x..x......|X..x......x..x..",
      H3: "X..x..x..x......|X..x......x..x..|X......x..x.....|X..x............",
      B: "X......x..x.....|X..x..x...x.....",
      C: "X..x..x..x....x.|X..x..x...x..x..",
      brk: "X...............",
      hard: "X..x..x..x.x..x.|X..x..x...x..x.x"
    }, {
      duck: .72,
      takes: 2
    }),
    snare: drumPart("snare", -3.5, {
      f: 180,
      dec: .3,
      body: .45,
      crack: 1.1,
      wires: 1.2,
      push: 6,
      bdec: .12,
      ring: .18,
      space: .9,
      t60: .9,
      size: .9,
      gate: .16
    }, {
      "*": "....X.......X..-|....X..-....X...",
      brk: "",
      B: "....X..-....X...|....X..-.-..X..-",
      hard: "....X..-....X..-|....X..-.-..X.oo"
    }, {
      duck: .3,
      takes: 3,
      late: 8,
      human: 2
    }),
    clap: drumPart("clap", -8, {
      space: .6,
      t60: .6,
      n: 5
    }, {
      "*": "....X.......X...",
      intro: "",
      brk: ""
    }, {
      takes: 2,
      late: 5,
      human: 3,
      min: 1
    }),
    anvil: drumPart("steel", -9, {
      f: 520,
      dec: .32,
      clang: 1,
      space: .3
    }, {
      "*": "....X.......X...",
      brk: ""
    }, {
      takes: 2,
      late: 5,
      human: 2,
      pan: -.12,
      verb: .15
    }),
    rail: drumPart("steel", -17, {
      f: 1180,
      dec: .14,
      n: 10,
      damp: .7
    }, {
      A: "..x...o...x....o|..x...o...x.o...",
      H: "..x..xo...x..x.o",
      B: "......x.......x.",
      brk: "..x...o...x....o|..x...o...x.o...",
      C: "..x..xo...x..x.o"
    }, {
      takes: 3,
      human: 4,
      pan: .42,
      echo: .15
    }),
    pipe: drumPart("steel", -15, {
      f: 236,
      dec: .5,
      n: 9,
      body: .5,
      clang: .5
    }, {
      H: "..............x.|................",
      B: "................|..........x.....",
      C: "..............x.|......x........."
    }, {
      takes: 2,
      human: 4,
      pan: -.45,
      echo: .2,
      verb: .2
    }),
    hat: drumPart("hat", -8, {
      ...grittyHat,
      f: 500
    }, {
      "*": "x.o.x.o.x.o.x.o.|x.o.x.o.x.o.x-..",
      H: "x-o-x-o-x-o-x-o-|x-o-x-o-xdo-x-..",
      brk: "",
      hard: "xoxoxoxoxoxoxdxo"
    }, {
      takes: 4,
      late: -4,
      human: 3,
      pan: .15,
      choke: "hat"
    }),
    open: drumPart("hat", -12, {
      ...grittyHat,
      f: 500,
      dec: .54
    }, {
      "*": "................|..............x.",
      brk: ""
    }, {
      takes: 2,
      pan: .15,
      choke: "hat"
    }),
    loop: chopPart("yard", -5.5, {
      intro: "0:16!|16:12! .:4",
      A: "0:6! .:2 8:4 12:3 .:1|16:6! .:2 24:3 .:1 28:4|0:6! .:2 8:4 12:3 .:1|16:3! 16:3 .:2 24:8",
      A2: "4*|0:6! .:2 8:4 12:3 .:1|16:6! .:2 24:3 .:1 28:4|0:6! .:2 8:4 12:3 .:1|16:3! 16:3 .:2 24:8",
      H: "0:3! 0:3 8:2 8:4 12:4|16:3! 16:3 24:2 24:8|32:3! 32:3 40:2 40:4 44:4|48:3! 48:3 48:2 .:8",
      H3: "0:3! 0:3 8:2 8:4 12:4|16:3! 16:3 24:2 24:8|32:8! .:4 44:4|16:8! .:8",
      B: "32:8! .:4 44:4|0-2:8! .:8|32:8! .:4 44:4|16:8! .:8",
      C: "0:3! 0:3 0:2 .:4 12:4|16:3! 16:3 16:2 .:8",
      brk: "0:16|16:16|32:16|48:16<",
      hard: "0:3! 0:3 8:2 8:4 12:4|48:3! 48:3 48:2 .:8"
    }),
    bass: melodicPart("eight", "bass", -4.8, {
      drive: 5.5,
      dirt: .54,
      dec: 1.5,
      punch: 8
    }, {
      "*": "A1:3! A1:3 A1:3 .:1 A1:2 C2:2 Bb1:2|Bb1:3! Bb1:3 .:4 Bb1:3 G1:3",
      intro: "",
      H: "A1:3! A1:3 A1:3 A1:1 A1:2 C2:2 E1:2|Bb1:3! Bb1:3 .:4 Bb1:3 G1:3|A1:3! A1:3 A1:3 A1:1 A1:2 C2:2 E1:2|Eb2:3! Eb2:3 .:4 D2:3~ Bb1:3~",
      H3: "A1:3! A1:3 A1:3 A1:1 A1:2 C2:2 E1:2|Bb1:3! Bb1:3 .:4 Bb1:3 G1:3|A1:7! A1:3 A1:4 .:2|Bb1:3! Bb1:5 .:8",
      B: "A1:7! A1:3 A1:4 .:2|G1:3! G1:3 G1:4 G1:6|A1:7! A1:3 A1:4 .:2|Bb1:3! Bb1:3 Bb1:4 G1:6",
      brk: "A1:14! .:2|Bb1:14! .:2|A1:14! .:2|Eb2:8! .:8"
    }, {
      choke: "bass"
    }),
    dj: scratchPart(-13, {
      A2: "3*|............6...|4*",
      H: "3*|........2.......",
      C: "3*|........1......."
    }, {
      echo: .2
    }, {
      what: 1
    }),
    crew: groupVocalPart(-12, {
      H: "............0...|................|............0...|................",
      C: "............0...|................|................|............2..."
    }, {
      verb: .3
    }, underlineVoices),
    low: melodicPart("brass", "top", -14, {
      env: 1300,
      att: .03,
      cut: 420,
      fall: 2,
      rel: .3
    }, {
      H: "A2+E3+A3:4! .:12|Bb2+F3+Bb3:4! .:12|A2+E3+A3:4! .:12|Eb3+Bb3+Eb4:8! .:8",
      H3: "A2+E3+A3:4! .:12|Bb2+F3+Bb3:4! .:12|2*",
      C: "A2+E3+A3:3! .:13|Bb2+F3+Bb3:3! .:13"
    }, {
      min: 1,
      verb: .35
    }),
    wheels: drumPart("steel", -21, {
      f: 1180,
      dec: .14,
      n: 10,
      damp: .7
    }, {
      "*": "xo-xxo-xxo-xxo-x",
      intro: "",
      brk: ""
    }, {
      takes: 3,
      human: 4,
      pan: .3,
      min: 2
    }),
    yell: groupVocalPart(-14, {
      "*": "......2.......2.|................|......2.......2.|......2.........",
      intro: "",
      brk: "",
      hard: ""
    }, {
      verb: .3,
      min: 3
    }, underlineVoices),
    rush: swellPart(underlineBpm),
    crash: drumPart("cymbal", -16, {
      dec: 1.7,
      lo: 460
    }, {
      H: "^X...............",
      C: "^X..............."
    }, {
      verb: .1
    }),
    ...breakdownParts(underlineBpm, "A1", {
      crew: underlineVoices,
      shout: "0...............|................|0...............|........0...2...",
      siren: 440,
      lead: drumPart("steel", -15, {
        f: 1180,
        dec: .14,
        n: 10,
        damp: .7
      }, {
        dark: "........x...xoxo",
        exit: "x...x...x.x.xxxx"
      }, {
        takes: 3,
        human: 3,
        pan: .42,
        echo: .15,
        stem: "fx"
      })
    })
  },
  fills: [{
    "*": "8",
    kick: "X..x............",
    rail: "........x.xxt.xx",
    dj: "............5.5."
  }, {
    "*": "0",
    anvil: "X.....X.....X...",
    kick: "X.....x.........",
    snare: "............X.xX"
  }, {
    snare: "....X..-..x.xxXX",
    anvil: "....X.....x...XX",
    rush: "........X......."
  }, {
    "*": "12",
    dj: "............6..."
  }],
  stab: {
    use: "brass",
    p: {
      env: 1800,
      att: .02,
      cut: 420,
      fall: 2
    },
    db: -10,
    shift: -12
  },
  echo: {
    steps: 3,
    fb: .46,
    lp: 2200,
    hp: 380
  },
  trim: 1.4
};
// Index the three screen scores and ten venue definitions by music ID so playback can compile and cache a track on first use.
const proceduralScoresById = {
  menu: menuScore,
  select: selectScore,
  results: resultsScore,
  deepend: deepEndScore,
  underline: underlineScore,
  nineclouds: nineCloudsScore,
  pier: pierScore,
  morro: morroScore,
  mirage: mirageScore,
  icebox: iceboxScore,
  lantern: lanternScore,
  glasshouse: glasshouseScore,
  crown: crownScore
};

export { proceduralScoresById }
