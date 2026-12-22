// Body motion, transfer, contact and reaction tracks. See issues 067.

import { keyframe, mirroredKeys, unchangedChannel } from '../../motion/decoder.js'
import { descentTime } from './keys.js'

const descentKey = (time, pose, mirror) => keyframe(time, mirror ? {
  ...pose,
  L: pose.R,
  lw: pose.rw,
  lf: pose.rf,
  lc: pose.rc
} : pose);
const dropArms = (timing, mirror) => [descentKey(descentTime(timing, .42), {
  R: [122, 74, 0, 24],
  rw: [50, 0, 0],
  rf: [24, -8],
  rc: [8, 0]
}, mirror === 2), descentKey(descentTime(timing, .8), {
  R: [50, 100, 0, 16],
  rw: [40, -16, 0],
  rf: [10, -20],
  rc: [4, -2]
}, mirror === 2), descentKey(timing.D, {
  R: [26, 76, 0, 28],
  rw: [30, -10, 0],
  rc: [2, 0]
}, mirror === 2), keyframe(descentTime(timing, .5), {
  pel: [0, 4, 2],
  sp: [6, 2, 0],
  hd: [10, 0, 0],
  look: .5
}), ...(mirror === 1 ? [keyframe(descentTime(timing, .7), {
  L: [34, 92, 0, 22],
  lf: [10, -20],
  lw: [30, -14, 0]
}), keyframe(timing.D, {
  L: [14, 70, 0, 32]
})] : [])];
const dropBentArms = (timing, mirror) => [descentKey(descentTime(timing, .42), {
  R: [112, 34, 0, 82],
  rw: [40, 14, 0],
  rf: [78, 24],
  rc: [6, -2]
}, mirror === 2), descentKey(descentTime(timing, .84), {
  R: [22, 44, 0, 96],
  rw: [20, 10, 0],
  rf: [80, 26],
  rc: [2, -8]
}, mirror === 2), descentKey(timing.D, {
  R: [4, 44, 0, 74],
  rf: [76, 24],
  rc: [4, 2]
}, mirror === 2), keyframe(descentTime(timing, .5), {
  pel: [6, 2, 0],
  sp: [10, 0, 0],
  hd: [6, 0, 0],
  look: .7
}), ...(mirror === 1 ? [keyframe(descentTime(timing, .7), {
  L: [6, 44, 0, 84],
  lf: [78, 24],
  lw: [20, 10, 0]
}), keyframe(timing.D, {
  L: [-6, 46, 0, 66]
})] : [])];
const fallWide = (timing, mirror) => [keyframe(descentTime(timing, .4), {
  R: [158, 14, 4, 22],
  rw: [70, 20, 0],
  rf: [30, 0],
  rc: [12, 0]
}), keyframe(timing.F, {
  R: [146, 26, 6, 26],
  rw: [70, 44, 0]
}), keyframe(timing.D, {
  R: [132, 30, 6, 34]
}), keyframe(descentTime(timing, .55), {
  L: mirror === 2 ? [96, 60, 0, 40] : [40, 70, 0, 34],
  lf: [16, -14],
  lw: [30, -10, 0],
  lc: [2, 0]
}), keyframe(descentTime(timing, .95), {
  L: [8, 54, 0, 34]
}), keyframe(timing.D, {
  L: [-6, 48, 0, 36]
}), keyframe(descentTime(timing, .5), {
  pel: [-2, 8, 2],
  sp: [-4, 8, 0],
  hd: [0, 6, 0],
  look: .4
})];
const fallTucked = (timing, mirror) => [keyframe(descentTime(timing, .46), {
  R: [92, 92, 20, 26],
  rw: [10, -14, 0],
  rf: [14, -18],
  rc: [6, -8]
}), keyframe(descentTime(timing, .92), {
  R: [-14, 78, 0, 30],
  rc: [0, -10]
}), keyframe(timing.D, {
  R: [-28, 60, 0, 34]
}), keyframe(descentTime(timing, .52), {
  L: mirror === 2 ? [108, 40, -10, 50] : [66, 44, -14, 48],
  lf: [24, 0],
  lw: [30, 0, 0],
  lc: [2, 4]
}), keyframe(descentTime(timing, .95), {
  L: [54, 34, -20, 60]
}), keyframe(timing.D, {
  L: [44, 34, -16, 66]
}), keyframe(descentTime(timing, .5), {
  pel: [2, -16, -3],
  sp: [4, -16, -2],
  hd: [2, -20, 0],
  look: .2
}), keyframe(timing.F, {
  pel: [unchangedChannel, -24, unchangedChannel],
  sp: [unchangedChannel, -14, unchangedChannel]
}), keyframe(timing.D, {
  pel: [unchangedChannel, -20, unchangedChannel],
  sp: [unchangedChannel, -10, unchangedChannel]
})];
const dropOpenArms = (timing, mirror) => [descentKey(descentTime(timing, .48), {
  R: [118, 24, -6, 66],
  rw: [50, 6, 0],
  rf: [30, 4],
  rc: [4, 0]
}, mirror === 2), descentKey(descentTime(timing, .92), {
  R: [36, 20, -10, 62],
  rw: [30, 0, 0],
  rf: [30, 4],
  rc: [0, 0]
}, mirror === 2), descentKey(timing.D, {
  R: [20, 22, -4, 50]
}, mirror === 2), keyframe(descentTime(timing, .5), {
  pel: [4, 4, 0],
  sp: [4, 0, 0],
  hd: [6, 0, 0],
  look: .8
}), ...(mirror === 1 ? [keyframe(descentTime(timing, .8), {
  L: [20, 26, -6, 48],
  lf: [30, 4],
  lw: [22, 0, 0]
})] : [])];
const landingLegs = (timing, air, floor) => [keyframe(descentTime(timing, .55), air), keyframe(timing.F - .05, floor)];
const landingTogether = {
  legs: value => landingLegs(value, {
    ll: [58, 14, 8, 72],
    rl: [18, 28, 16, 60],
    la: [6, 0],
    ra: [14, 0]
  }, {
    ll: [46, 18, 14, 50],
    rl: [34, 26, 20, 42],
    la: [-6, 0],
    ra: [-2, 0]
  }),
  at: {
    hip: [1, -13, -2],
    pel: [24, unchangedChannel, 3],
    sp: [24, unchangedChannel, -4],
    hd: [-16, 0, 0],
    ll: [52, 20, 16, 74],
    rl: [28, 32, 24, 56],
    la: [-8, 0],
    ra: [-4, 0]
  },
  floor: {
    hip: [2, -25, -3],
    pel: [26, 8, 4],
    sp: [42, 8, -5],
    hd: [-14, 0, 0],
    ll: [84, 20, 16, 104],
    rl: [40, 32, 24, 96],
    la: [-14, 0],
    ra: [22, 0]
  },
  rise: 5.5,
  hands: value => [keyframe(descentTime(value, .5), {
    R: [112, 46, 0, 34],
    rw: [50, -10, 0],
    rf: [20, -10],
    L: [40, 80, 0, 26],
    lf: [16, -18]
  }), keyframe(value.F, {
    R: [84, 14, 0, 16],
    rw: [44, -46, 0],
    rf: [6, -26],
    rc: [2, 12],
    L: [-30, 68, 0, 14],
    lw: [20, -10, 0],
    lc: [4, -8]
  }), keyframe(value.D, {
    R: [86, 8, 0, 4],
    rw: [40, -58, 0],
    rc: [-2, 16],
    L: [-50, 49, 0, 10]
  })],
  tail: value => [keyframe(value.D + .1, {
    hip: [2, -28, -4],
    pel: [25, 7, 4],
    sp: [47, 20, -6],
    hd: [-6, 0, 0],
    ll: [90, 20, 16, 112],
    rl: [44, 32, 24, 104],
    la: [-16, 0],
    ra: [26, 0],
    R: [86, 8, 0, 12],
    L: [-53, 47, 0, 8]
  }), keyframe(value.D + .2, {
    pel: [21, 7, 4],
    sp: [32, 16, -6],
    hd: [-64, 4, 0],
    R: [72, 8, 0, 6],
    look: 0
  }, "out"), keyframe(value.D + .48, {
    hip: [2, -27.5, -4],
    pel: [20, 6, 4],
    sp: [31, 15, -6],
    hd: [-65, 4, 0],
    ll: [88, 20, 16, 110],
    rl: [44, 32, 24, 102],
    la: [-16, 0],
    ra: [26, 0],
    R: [71, 8, 0, 6],
    L: [-49, 48, 0, 12]
  }), keyframe(value.D + .92, {
    hip: [1, -3, 0],
    pel: [8, 6, 2],
    sp: [6, 4, 0],
    hd: [-8, 0, 0],
    ll: [18, 12, 8, 24],
    rl: [6, 14, 12, 22],
    la: [-4, 0],
    ra: [4, 0],
    R: [16, 26, 0, 40],
    L: [-6, 40, 0, 36],
    rw: [20, 0, 0],
    lw: [20, 0, 0],
    rc: [0, 0]
  })]
};
const splitLanding = {
  on: "split",
  legs: value => landingLegs(value, {
    ll: [70, 10, 6, 84],
    rl: [6, 14, 6, 66],
    la: [4, 0],
    ra: [20, 0]
  }, {
    ll: [54, 12, 8, 56],
    rl: [32, 16, 10, 48],
    la: [-8, 0],
    ra: [0, 0]
  }),
  at: {
    hip: [0, -15, -2],
    pel: [20, unchangedChannel, 0],
    sp: [26, unchangedChannel, 0],
    hd: [-6, 0, 0],
    ll: [78, 14, 8, 96],
    rl: [2, 14, 8, 84],
    la: [-10, 0],
    ra: [30, 0]
  },
  floor: {
    hip: [0, -26, -3],
    pel: [26, 0, 0],
    sp: [42, 8, 0],
    hd: [6, 0, 0],
    ll: [88, 16, 8, 108],
    rl: [-4, 14, 8, 104],
    la: [-14, 0],
    ra: [20, 0]
  },
  rise: 5,
  hands: value => [keyframe(descentTime(value, .5), {
    R: [128, 34, 0, 30],
    rw: [40, -10, 0],
    rf: [40, -4],
    L: [60, 74, 0, 24],
    lf: [16, -18]
  }), keyframe(value.F, {
    R: [88, 4, -10, 26],
    rw: [10, -10, 0],
    rf: [84, 0],
    rc: [2, 12],
    L: [-20, 58, 0, 14],
    lw: [20, -10, 0],
    lc: [6, -10]
  }), keyframe(value.D, {
    R: [80, -2, -12, 10],
    rw: [0, 0, 0],
    rf: [88, 0],
    rc: [-2, 16],
    L: [-38, 41, 0, 8],
    lf: [70, 0],
    lc: [6, -12]
  })],
  tail: value => [keyframe(value.D + .1, {
    hip: [0, -28, -3],
    pel: [24, 0, 0],
    sp: [47, 19, -1],
    hd: [12, 0, 0],
    ll: [92, 16, 8, 113],
    rl: [-6, 14, 8, 112],
    ra: [22, 0],
    R: [80, -2, -12, 16],
    L: [-41, 38, 0, 6]
  }), keyframe(value.D + .2, {
    pel: [21, 0, 0],
    sp: [31, 15, -1],
    hd: [-63, -4, 0],
    R: [65, -2, -12, 10],
    look: 0
  }, "out"), keyframe(value.D + .5, {
    hip: [0, -27.5, -3],
    pel: [20, 0, 0],
    sp: [30, 14, -1],
    hd: [-64, -4, 0],
    ll: [90, 16, 8, 112],
    rl: [-6, 14, 8, 110],
    ra: [22, 0],
    R: [64, -2, -12, 8],
    L: [-37, 41, 0, 10]
  }), keyframe(value.D + .92, {
    hip: [0, -3, 0],
    pel: [8, 4, 0],
    sp: [6, 2, 0],
    hd: [-8, 0, 0],
    ll: [18, 10, 6, 24],
    rl: [4, 10, 6, 20],
    la: [-4, 0],
    ra: [4, 0],
    R: [14, 24, 0, 42],
    L: [-4, 34, 0, 36],
    rw: [20, 0, 0],
    lw: [20, 0, 0],
    rf: [40, 0],
    lf: [30, 0]
  })]
};
const broadStepLanding = {
  on: "broad",
  shoots: true,
  legs: value => landingLegs(value, {
    ll: [52, 22, 12, 70],
    rl: [40, 24, 14, 62],
    la: [8, 0],
    ra: [12, 0]
  }, {
    ll: [36, 32, 20, 42],
    rl: [36, 32, 20, 42],
    la: [-6, 0],
    ra: [-6, 0]
  }),
  at: {
    hip: [0, -13, -2],
    pel: [18, unchangedChannel, 0],
    sp: [18, unchangedChannel, 0],
    hd: [-12, 0, 0],
    ll: [48, 34, 24, 66],
    rl: [48, 34, 24, 66],
    la: [-8, 0],
    ra: [-8, 0]
  },
  floor: {
    hip: [0, -24, -5],
    pel: [27, 0, 0],
    sp: [22, 0, 0],
    hd: [-6, 0, 0],
    ll: [74, 38, 28, 98],
    rl: [74, 38, 28, 98],
    la: [-12, 0],
    ra: [-12, 0]
  },
  rise: 5,
  hands: value => [keyframe(descentTime(value, .5), {
    R: [70, 84, 10, 30],
    L: [70, 84, 10, 30],
    rf: [50, -6],
    lf: [50, -6]
  }), keyframe(value.F, {
    R: [14, 70, 10, 24],
    L: [14, 70, 10, 24],
    rf: [86, 0],
    lf: [86, 0],
    rw: [10, 0, 0],
    lw: [10, 0, 0],
    rc: [2, 0],
    lc: [2, 0]
  }), keyframe(value.D, {
    R: [26, 44, 0, 44],
    L: [26, 44, 0, 44],
    rc: [-3, 4],
    lc: [-3, 4]
  })],
  tail: value => [keyframe(value.D + .09, {
    hip: [0, -27, -5],
    pel: [27, 0, 0],
    sp: [27, 0, 0],
    hd: [6, 0, 0],
    ll: [80, 38, 28, 106],
    rl: [80, 38, 28, 106],
    R: [34, 40, 0, 56],
    L: [34, 40, 0, 56]
  }), keyframe(value.D + .24, {
    hip: [0, -24, -3],
    pel: [17, 0, 0],
    sp: [-5, 0, 0],
    hd: [-21, 0, 0],
    R: [-14, 58, 26, 46],
    L: [-14, 58, 26, 46],
    rc: [5, -9],
    lc: [5, -9],
    look: .5
  }, "hit"), keyframe(value.D + .56, {
    hip: [0, -23, -3],
    pel: [16, 0, 0],
    sp: [-7, 0, 0],
    hd: [-22, 7, 0],
    R: [-16, 62, 26, 42],
    L: [-16, 62, 26, 42]
  }), keyframe(value.D + .98, {
    hip: [0, -4, 0],
    pel: [6, 0, 0],
    sp: [2, 0, 0],
    hd: [-8, 0, 0],
    ll: [16, 14, 10, 22],
    rl: [16, 14, 10, 22],
    la: [0, 0],
    ra: [0, 0],
    R: [6, 30, 6, 40],
    L: [6, 30, 6, 40],
    rc: [0, 0],
    lc: [0, 0],
    rf: [50, 6],
    lf: [50, 6],
    look: 1
  })]
};
const forwardLanding = {
  shoots: true,
  legs: value => landingLegs(value, {
    ll: [64, 16, 10, 84],
    rl: [56, 18, 12, 76],
    la: [10, 0],
    ra: [10, 0]
  }, {
    ll: [46, 22, 16, 52],
    rl: [42, 24, 18, 48],
    la: [-6, 0],
    ra: [-6, 0]
  }),
  at: {
    hip: [0, -15, -2],
    pel: [24, unchangedChannel, 0],
    sp: [28, unchangedChannel, 0],
    hd: [-16, 0, 0],
    ll: [60, 26, 20, 82],
    rl: [56, 28, 22, 78],
    la: [-10, 0],
    ra: [-10, 0]
  },
  floor: {
    hip: [0, -28, -4],
    pel: [30, 0, 0],
    sp: [44, 0, 0],
    hd: [-10, 0, 0],
    ll: [90, 28, 22, 116],
    rl: [88, 30, 24, 114],
    la: [-16, 0],
    ra: [-14, 0]
  },
  rise: 6.5,
  hands: value => [keyframe(descentTime(value, .5), {
    R: [96, 40, 0, 40],
    L: [96, 40, 0, 40],
    rf: [16, -14],
    lf: [16, -14]
  }), keyframe(value.F, {
    R: [80, 12, -6, 22],
    L: [80, 12, -6, 22],
    rw: [44, -20, 0],
    lw: [44, -20, 0],
    rf: [6, -24],
    lf: [6, -24],
    rc: [0, 12],
    lc: [0, 12]
  }), keyframe(value.D, {
    R: [76, 6, -8, 8],
    L: [76, 6, -8, 8],
    rw: [46, -52, 0],
    lw: [46, -52, 0],
    rc: [-3, 16],
    lc: [-3, 16]
  })],
  tail: value => [keyframe(value.D + .09, {
    hip: [0, -31, -4],
    pel: [30, 0, 0],
    sp: [49, 0, 0],
    hd: [2, 0, 0],
    ll: [96, 28, 22, 122],
    rl: [94, 30, 24, 120],
    R: [74, 6, -8, 16],
    L: [74, 6, -8, 16]
  }), keyframe(value.D + .2, {
    pel: [27, 0, 0],
    sp: [36, 0, 0],
    hd: [-58, 5, 0],
    look: 0
  }, "out"), keyframe(value.D + .42, {
    hip: [0, -30, -4],
    pel: [27, 0, 0],
    sp: [37, 0, 0],
    hd: [-58, -6, 0],
    R: [72, 6, -8, 12],
    L: [72, 6, -8, 12]
  }), keyframe(value.D + .66, {
    hip: [0, -3, 2],
    pel: [0, 0, 0],
    sp: [-8, 0, 0],
    hd: [-13, 0, 0],
    ll: [8, 14, 10, 12],
    rl: [8, 14, 10, 12],
    la: [8, 0],
    ra: [8, 0],
    R: [-24, 54, 22, 26],
    L: [-24, 54, 22, 26],
    rw: [-30, 0, 0],
    lw: [-30, 0, 0],
    rf: [10, -18],
    lf: [10, -18],
    rc: [6, -8],
    lc: [6, -8],
    look: .6
  }, "out"), keyframe(value.D + 1, {
    hip: [0, -3, 0],
    pel: [6, 0, 0],
    sp: [3, 0, 0],
    hd: [-8, 0, 0],
    ll: [14, 12, 8, 20],
    rl: [14, 12, 8, 20],
    la: [0, 0],
    ra: [0, 0],
    R: [6, 28, 6, 38],
    L: [6, 28, 6, 38],
    rw: [20, 0, 0],
    lw: [20, 0, 0],
    rf: [36, 4],
    lf: [36, 4],
    rc: [0, 0],
    lc: [0, 0],
    look: 1
  })]
};
const broadLanding = {
  on: "broad",
  legs: value => landingLegs(value, {
    ll: [34, 30, 14, 34],
    rl: [58, 14, 10, 78],
    la: [8, 0],
    ra: [10, 0]
  }, {
    ll: [28, 40, 20, 16],
    rl: [48, 20, 14, 60],
    la: [0, 0],
    ra: [-8, 0]
  }),
  at: {
    hip: [-4, -15, -3],
    pel: [20, unchangedChannel, -5],
    sp: [22, unchangedChannel, -5],
    hd: [-10, 0, 0],
    ll: [30, 44, 24, 18],
    rl: [64, 22, 16, 90],
    la: [0, 0],
    ra: [-10, 0]
  },
  floor: {
    hip: [-9, -26, -4],
    pel: [26, 6, -8],
    sp: [32, 6, -8],
    hd: [-8, 0, 0],
    ll: [30, 52, 28, 10],
    rl: [90, 24, 18, 118],
    la: [0, 0],
    ra: [-14, 0]
  },
  rise: 5,
  hands: value => [keyframe(descentTime(value, .5), {
    R: [104, 40, 0, 40],
    rf: [24, -8],
    L: [50, 84, 0, 30],
    lf: [16, -18]
  }), keyframe(value.F, {
    R: [72, 14, -10, 60],
    rw: [20, 0, 0],
    rf: [50, 0],
    rc: [0, 10],
    L: [6, 78, 0, 26],
    lc: [4, -6]
  }), keyframe(value.D, {
    R: [64, 12, -20, 84],
    rc: [-3, 12],
    L: [10, 74, 0, 40]
  })],
  tail: value => [keyframe(value.D + .09, {
    hip: [-10, -29, -4],
    pel: [26, 6, -8],
    sp: [36, 6, -8],
    hd: [4, 0, 0],
    ll: [30, 55, 28, 8],
    rl: [96, 24, 18, 124],
    R: [66, 12, -22, 92],
    L: [24, 66, 0, 70],
    lf: [66, 24]
  }), keyframe(value.D + .3, {
    hip: [-12, -27, -3],
    pel: [16, 8, -9],
    sp: [1, 12, -15],
    hd: [-20, 14, 9],
    L: [158, 40, 0, 8],
    R: [52, 14, -22, 84],
    lf: [66, 30],
    lw: [10, 0, 0],
    lc: [14, 0],
    look: .2
  }, "out"), keyframe(value.D + .62, {
    hip: [-12, -26, -3],
    pel: [15, 8, -9],
    sp: [-1, 13, -16],
    hd: [-21, 20, 9],
    L: [161, 36, 0, 6],
    R: [50, 14, -22, 82]
  }), keyframe(value.D + 1.02, {
    hip: [-2, -3, 0],
    pel: [6, 2, 0],
    sp: [4, 3, 0],
    hd: [-8, 2, 0],
    ll: [8, 16, 12, 14],
    rl: [16, 12, 8, 24],
    ra: [0, 0],
    R: [14, 24, 0, 42],
    L: [14, 34, 0, 40],
    rw: [20, 0, 0],
    lw: [20, 0, 0],
    rf: [36, 4],
    lf: [36, 6],
    rc: [0, 0],
    lc: [0, 0],
    look: 1
  })]
};
const mirrorPoseTrack = track => value => track(value).map(item => ({
  ...item,
  pose: mirroredKeys(item.pose)
}));
const mirrorLanding = landing => ({
  ...landing,
  back: !landing.back,
  shoots: !landing.shoots,
  legs: mirrorPoseTrack(landing.legs),
  at: mirroredKeys(landing.at),
  floor: mirroredKeys(landing.floor),
  ...(landing.hands ? {
    hands: mirrorPoseTrack(landing.hands)
  } : {}),
  ...(landing.tail ? {
    tail: mirrorPoseTrack(landing.tail)
  } : {})
});
const reversedBroadLanding = mirrorLanding(broadLanding);
const reversedLanding = mirrorLanding(landingTogether);
const reversedSplitLanding = mirrorLanding(splitLanding);

export { broadLanding, broadStepLanding, dropArms, dropBentArms, dropOpenArms, fallTucked, fallWide, forwardLanding, landingTogether, reversedBroadLanding, reversedLanding, reversedSplitLanding, splitLanding }
