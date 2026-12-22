// Court and athlete sound recipes, cues and mixer events. See issues 082, 086.

const dunkTriggers = ["dunk", "oop", "poster"];
// Define each court's floor, boundary and net materials, bed and crowd levels in dB, crowd cutoff in Hz, room acoustics, ambient schedules and event responses.
const courtSoundProfiles = {
  deepend: {
    floor: "tile",
    border: "tilewall",
    chains: false,
    bed: -21,
    crowd: {
      db: 0,
      fc: 9e3
    },
    space: {
      ir: {
        t60: 1.7,
        bright: .85,
        d1: 9,
        d2: 14,
        d3: 17,
        walls: .9
      },
      wet: 1,
      flutter: .6
    },
    shots: [{
      id: "drip",
      every: 5,
      db: -17,
      takes: 3
    }, {
      id: "ride",
      lap: [10.5, 7.6],
      x: 11,
      db: -17,
      takes: 2
    }],
    answers: [{
      on: [...dunkTriggers, "win"],
      id: "bucket",
      gap: 6.5,
      x: 12.7,
      db: -5,
      takes: 2
    }, {
      on: dunkTriggers,
      id: "jet",
      gap: 1.5,
      x: "there",
      db: -10,
      takes: 2
    }, {
      on: ["win"],
      id: "jet",
      gap: 1.5,
      db: -10,
      takes: 2
    }, {
      on: ["score"],
      from: 2,
      id: "jet",
      gap: 1.5,
      v: .6,
      x: "there",
      db: -10,
      takes: 2
    }, {
      on: ["block"],
      id: "jet",
      gap: 1.5,
      v: .5,
      x: "there",
      db: -10,
      takes: 2
    }]
  },
  underline: {
    floor: "asphalt",
    border: "chainlink",
    chains: true,
    bed: -21,
    crowd: {
      db: -2,
      fc: 7e3
    },
    space: {
      ir: {
        t60: 1.4,
        bright: .45,
        d1: 6,
        d2: 12,
        d3: 21,
        walls: .8
      },
      wet: .8
    },
    shots: [{
      id: "train",
      timetable: {
        first: 9,
        every: 35,
        lasts: 11.4,
        lead: .5,
        called: .9
      },
      db: -7,
      takes: 1
    }],
    answers: [{
      on: dunkTriggers,
      id: "flock",
      gap: 14.5,
      db: -8,
      takes: 2
    }]
  },
  nineclouds: {
    floor: "rubber",
    border: "parapet",
    chains: false,
    bed: -20,
    crowd: {
      db: -2,
      fc: 7500
    },
    space: {
      ir: {
        t60: .45,
        bright: .5,
        d1: 13,
        d2: 22,
        d3: 26,
        walls: .6
      },
      wet: .45
    },
    shots: [{
      id: "carhorn",
      every: 13,
      db: -22,
      takes: 4
    }],
    answers: [{
      on: [...dunkTriggers, "win", "lightsOut"],
      id: "flock",
      gap: 14.5,
      db: -8,
      takes: 2
    }, {
      on: dunkTriggers,
      id: "vinyl",
      gap: .8,
      x: 7.2,
      db: -11,
      takes: 2
    }, {
      on: ["win"],
      id: "rocket",
      times: [22, .72],
      after: .6,
      x: [-12, 9, -4, 14, 2],
      db: -8,
      takes: 3
    }]
  },
  pier: {
    floor: "wood",
    border: "railing",
    chains: false,
    bed: -17,
    crowd: {
      db: -1,
      fc: 8e3
    },
    space: {
      ir: {
        t60: .35,
        bright: .5,
        d1: 11,
        d2: 19,
        d3: 27,
        walls: .45
      },
      wet: .35
    },
    shots: [{
      id: "gull",
      every: 6,
      db: -16,
      takes: 4
    }, {
      id: "coaster",
      lap: [21, 2.6],
      x: 14,
      db: -13,
      takes: 2
    }],
    answers: [{
      on: [...dunkTriggers, "win"],
      id: "striker",
      gap: 2,
      x: 7,
      db: -9,
      takes: 1
    }, {
      on: [...dunkTriggers, "block", "win", "lightsOut"],
      id: "flock",
      gap: 13,
      p: {
        kind: 2
      },
      db: -10,
      takes: 2
    }, {
      on: [...dunkTriggers, "win"],
      id: "wave",
      gap: 2,
      db: -8,
      takes: 2
    }, {
      on: ["block", "lightsOut"],
      id: "wave",
      gap: 2,
      v: .75,
      db: -8,
      takes: 2
    }, {
      on: ["win"],
      id: "rocket",
      times: [15, .85],
      x: [-15, 9, 24],
      db: -9,
      takes: 3
    }]
  },
  morro: {
    floor: "concrete",
    border: "mesh",
    chains: false,
    bed: -20,
    crowd: {
      db: 0,
      fc: 8500
    },
    space: {
      ir: {
        t60: .7,
        bright: .6,
        d1: 10,
        d2: 18,
        d3: 28,
        walls: 1
      },
      wet: .5
    },
    shots: [{
      id: "bird",
      every: 7,
      db: -20,
      takes: 4
    }, {
      id: "drums",
      every: 24,
      db: -21,
      takes: 1,
      bar: true
    }],
    answers: [{
      on: ["dunk", "oop", "win"],
      id: "flock",
      gap: 12.5,
      p: {
        kind: 1
      },
      db: -11,
      takes: 2
    }, {
      on: ["block"],
      id: "kite",
      gap: 15,
      x: "there",
      db: -8,
      takes: 1
    }]
  },
  mirage: {
    floor: "clay",
    border: "lowwall",
    chains: false,
    bed: -18,
    crowd: {
      db: -5,
      fc: 6e3
    },
    space: {
      ir: {
        t60: .45,
        bright: .35,
        d1: 14,
        d2: 21,
        d3: 27,
        walls: .4
      },
      wet: .45,
      slap: [118, .2]
    },
    shots: [{
      id: "truck",
      every: 29,
      db: -17,
      takes: 1
    }, {
      id: "carhorn",
      every: 17,
      db: -21,
      takes: 2
    }],
    answers: [{
      on: [...dunkTriggers, "win"],
      id: "carhorns",
      gap: 2.5,
      after: .06,
      db: -8,
      takes: 2
    }, {
      on: ["block", "ankles", "steal"],
      id: "honk",
      gap: .4,
      x: [-13, -8, -3, 3, 8, 13],
      db: -12,
      takes: 4
    }, {
      on: ["score"],
      id: "honk",
      gap: .4,
      v: .4,
      x: [-13, -8, -3, 3, 8, 13],
      db: -12,
      takes: 4
    }, {
      on: ["lightsOut"],
      id: "honk",
      gap: .4,
      times: [2, .62],
      after: .12,
      x: [-8, 13],
      db: -12,
      takes: 4
    }, {
      on: ["lightsOn"],
      id: "carhorns",
      gap: 2.5,
      v: .6,
      after: .06,
      db: -8,
      takes: 2
    }]
  },
  icebox: {
    floor: "concrete",
    border: "container",
    chains: true,
    bed: -18,
    crowd: {
      db: -4,
      fc: 6500
    },
    space: {
      ir: {
        t60: 1.5,
        bright: .6,
        d1: 9,
        d2: 15,
        d3: 15,
        walls: 1
      },
      wet: .8,
      flutter: .75
    },
    shots: [{
      id: "groan",
      every: 11,
      db: -16,
      takes: 3
    }, {
      id: "shiphorn",
      every: 41,
      db: -14,
      takes: 1,
      bar: true
    }, {
      id: "reverse",
      lap: [40, 3.2],
      x: 13,
      bar: true,
      db: -23,
      takes: 1
    }],
    answers: [{
      on: dunkTriggers,
      id: "snow",
      gap: 1.2,
      db: -8,
      takes: 2
    }, {
      on: ["block"],
      id: "snow",
      gap: 1.2,
      v: .3,
      db: -8,
      takes: 2
    }, {
      on: ["win"],
      id: "snow",
      times: [2, 2.6],
      db: -8,
      takes: 2
    }, {
      on: ["score"],
      id: "buoy",
      gap: 1,
      after: .1,
      x: -4.6,
      db: -10,
      takes: 2
    }, {
      on: ["win"],
      id: "buoy",
      times: [7, .85],
      after: .1,
      x: -4.6,
      db: -10,
      takes: 2
    }, {
      on: ["ankles", "stumble", "dive", "shove"],
      id: "chips",
      gap: .5,
      x: "there",
      db: -14,
      takes: 3
    }]
  },
  lantern: {
    floor: "stone",
    border: "stall",
    chains: false,
    bed: -19,
    crowd: {
      db: -1,
      fc: 8e3
    },
    space: {
      ir: {
        t60: .8,
        bright: .5,
        d1: 8,
        d2: 13,
        d3: 19,
        walls: .9
      },
      wet: .6
    },
    shots: [{
      id: "scooter",
      lap: [36.098, 2.6],
      x: 0,
      db: -17,
      takes: 1
    }, {
      id: "scooterback",
      use: "scooter",
      p: {
        dir: -1
      },
      lap: [36.098, 18.05],
      x: 0,
      db: -17,
      takes: 1
    }],
    answers: [{
      on: [...dunkTriggers, "win"],
      id: "wok",
      gap: .8,
      x: -8.2,
      db: -9,
      takes: 2
    }, {
      on: ["lightsOut"],
      id: "wok",
      gap: .8,
      v: .8,
      x: -8.2,
      db: -9,
      takes: 2
    }]
  },
  glasshouse: {
    floor: "terrazzo",
    border: "ironglass",
    chains: false,
    bed: -20,
    crowd: {
      db: -2,
      fc: 8500
    },
    space: {
      ir: {
        t60: 2.1,
        bright: .8,
        d1: 10,
        d2: 21,
        d3: 28,
        walls: .7
      },
      wet: 1
    },
    shots: [{
      id: "bird",
      every: 8,
      db: -20,
      takes: 4,
      p: {
        kind: 3
      }
    }, {
      id: "tick",
      every: 9,
      db: -24,
      takes: 3
    }],
    answers: [{
      on: [...dunkTriggers, "win"],
      id: "plop",
      gap: .8,
      x: 1.5,
      db: -11,
      takes: 2
    }, {
      on: ["block", "ankles"],
      id: "plop",
      gap: .8,
      v: .4,
      x: -2,
      db: -11,
      takes: 2
    }, {
      on: ["lightsOut"],
      id: "plop",
      gap: .8,
      v: .8,
      after: .3,
      x: 1,
      db: -11,
      takes: 2
    }, {
      on: ["score", "win", "lightsOn"],
      id: "mist",
      gap: 7.5,
      x: "there",
      db: -21,
      takes: 1
    }]
  },
  crown: {
    floor: "metal",
    border: "windglass",
    chains: false,
    bed: -17,
    crowd: {
      db: 1,
      fc: 7500
    },
    space: {
      ir: {
        t60: .6,
        bright: .6,
        d1: 7,
        d2: 12,
        d3: 28,
        walls: 1
      },
      wet: .55
    },
    shots: [{
      id: "gust",
      every: 14,
      db: -18,
      takes: 2
    }],
    answers: [{
      on: dunkTriggers,
      id: "thunder",
      gap: 3,
      after: .9,
      x: "there",
      db: -4,
      takes: 2
    }, {
      on: ["score", "block", "ankles", "win", "lightsOn"],
      id: "swarm",
      gap: 2.4,
      db: -11,
      takes: 2
    }, {
      on: ["lightsOut"],
      id: "swarm",
      gap: 2.4,
      after: .7,
      db: -11,
      takes: 2
    }]
  }
};
const defaultCourtAcoustics = {
  ir: {
    t60: .7,
    bright: .45,
    d1: 5,
    d2: 8,
    d3: 12,
    walls: .4
  },
  wet: .6
};

export { courtSoundProfiles, defaultCourtAcoustics }
