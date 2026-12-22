// Body motion, transfer, contact and reaction tracks. See issues 067.

import { keyframe, unchangedChannel } from '../../motion/decoder.js'
import { firstReleaseTime, hangAfterContact, highGuideHand, lateHangTime, rimTime } from './keys.js'

const highSwingHang = {
  swing: 36,
  body: value => [keyframe(rimTime(value, .3), {
    pel: [4, 12, 0],
    sp: [18, 14, 2]
  }), keyframe(rimTime(value, .95), {
    pel: [-20, 18, -4],
    sp: [18, 2, -2],
    hd: [16, 0, 0]
  }), keyframe(rimTime(value, .7), {
    look: .6
  }), keyframe(hangAfterContact(value, .25), {
    ll: [18, 10, 4, 84]
  }), keyframe(hangAfterContact(value, .38), {
    rl: [2, 9, 4, 72]
  }), keyframe(hangAfterContact(value, .92), {
    ll: [88, 12, 4, 14],
    la: [-6, 0]
  }), keyframe(hangAfterContact(value, 1), {
    rl: [66, 12, 4, 40],
    ra: [-6, 0]
  })],
  arm: value => [keyframe(lateHangTime(value, .6), {
    L: [24, 78, 0, 30],
    lf: [16, -14],
    lw: [20, -10, 0],
    lc: [2, 0]
  }), keyframe(firstReleaseTime(value), {
    L: [78, 62, 0, 30]
  })]
};
const forwardHang = {
  swing: 26,
  body: value => [keyframe(rimTime(value, .25), {
    pel: [10, 18, 0],
    sp: [14, 16, 3]
  }), keyframe(rimTime(value, .7), {
    pel: [2, -12, 0],
    sp: [2, -8, -2]
  }), keyframe(value.O, {
    pel: [-6, 6, 0],
    sp: [4, 2, 0]
  }), keyframe(hangAfterContact(value, .32), {
    rl: [80, 8, 4, 44],
    ra: [-4, 0]
  }), keyframe(hangAfterContact(value, .4), {
    ll: [-38, 8, 4, 46],
    la: [40, 0]
  }), keyframe(hangAfterContact(value, .88), {
    rl: [-30, 7, 4, 40],
    ra: [36, 0]
  }), keyframe(hangAfterContact(value, .96), {
    ll: [72, 9, 4, 48],
    la: [0, 0]
  })],
  arm: value => [keyframe(lateHangTime(value, .4), {
    L: [-36, 74, 0, 22],
    lf: [16, -14],
    lw: [20, -10, 0]
  }), keyframe(firstReleaseTime(value), {
    L: [58, 66, 0, 30]
  })]
};
const pullUpHang = {
  swing: 22,
  pull: [[0, 1], [.45, .68], [1, 1]],
  body: value => [keyframe(rimTime(value, .4), {
    pel: [-8, 4, 0],
    sp: [22, 0, 0],
    hd: [14, 0, 0],
    ll: [106, 34, 18, 122],
    la: [-8, 0]
  }), keyframe(rimTime(value, .46), {
    rl: [98, 38, 18, 114],
    ra: [-8, 0]
  }), keyframe(rimTime(value, .5), {
    look: .5
  }), keyframe(value.O, {
    pel: [6, 4, 0],
    sp: [2, 0, 0],
    hd: [6, 0, 0],
    ll: [22, 18, 10, 52],
    la: [20, 0]
  }), keyframe(value.O + .02, {
    rl: [36, 22, 10, 68],
    ra: [16, 0]
  })],
  arm: value => [keyframe(lateHangTime(value, .4), {
    L: [40, 40, 0, 96],
    lf: [80, 26],
    lw: [10, 10, 0],
    lc: [6, -4]
  }), keyframe(firstReleaseTime(value), {
    L: [28, 58, 0, 48],
    lf: [50, 10]
  })]
};
const doublePullHang = {
  swing: 14,
  pull: [[0, 1], [.35, .74], [.62, .98], [.85, .82], [1, 1]],
  body: value => [keyframe(rimTime(value, .3), {
    pel: [16, 6, 0],
    sp: [30, 6, 0],
    hd: [-14, 0, 0]
  }), keyframe(rimTime(value, .62), {
    pel: [2, -4, 0],
    sp: [0, -4, 0],
    hd: [6, 0, 0]
  }), keyframe(rimTime(value, .88), {
    pel: [12, 0, 0],
    sp: [20, 0, 0],
    hd: [-8, 0, 0]
  }), keyframe(value.O + .03, {
    pel: [4, 0, 0],
    sp: [4, 0, 0]
  }), keyframe(hangAfterContact(value, .3), {
    ll: [14, 24, 12, 112],
    la: [30, 0]
  }), keyframe(hangAfterContact(value, .4), {
    rl: [24, 26, 12, 118],
    ra: [30, 0]
  }), keyframe(hangAfterContact(value, .7), {
    ll: [-6, 20, 10, 76],
    rl: [4, 22, 10, 88]
  }), keyframe(hangAfterContact(value, 1), {
    ll: [18, 18, 10, 66],
    rl: [28, 20, 10, 78]
  })],
  arm: value => [keyframe(lateHangTime(value, .35), {
    L: [10, 46, 0, 100],
    lf: [82, 26],
    lw: [10, 10, 0],
    lc: [6, -8]
  }), keyframe(firstReleaseTime(value), {
    L: [30, 60, 0, 62]
  })]
};
const singleHandHang = {
  swing: 14,
  hands: 1,
  body: value => [keyframe(rimTime(value, .3), {
    pel: [6, 24, 2],
    sp: [8, 16, 3],
    look: .5
  }), keyframe(value.O, {
    pel: [-2, 72, 5],
    sp: [-2, 14, 6],
    hd: [12, 34, 6],
    look: 0
  }), keyframe(value.O + .06, {
    pel: [unchangedChannel, 78, unchangedChannel]
  }), keyframe(hangAfterContact(value, .4), {
    ll: [34, 2, 4, 58],
    la: [30, 0]
  }), keyframe(hangAfterContact(value, .5), {
    rl: [26, -2, 4, 66],
    ra: [36, 0]
  }), keyframe(hangAfterContact(value, 1), {
    ll: [4, -5, 4, 22],
    la: [44, 0]
  }), keyframe(hangAfterContact(value, 1.05), {
    rl: [16, -9, 4, 46],
    ra: [44, 0]
  })],
  arm: value => [keyframe(lateHangTime(value, .55), {
    L: [-14, 40, 0, 28],
    lf: [26, 0],
    lw: [18, 6, 0],
    lc: [0, -4]
  }), keyframe(firstReleaseTime(value), {
    L: [16, 34, 0, 20]
  })]
};
const tuckedHang = {
  swing: 24,
  body: value => [keyframe(rimTime(value, .35), {
    pel: [12, 14, 0],
    sp: [16, 10, 2]
  }), keyframe(value.O, {
    pel: [-6, 6, 0],
    sp: [-4, 0, 1],
    hd: [2, 6, 0]
  }), keyframe(hangAfterContact(value, .35), {
    ll: [40, 7, 4, 52],
    la: [30, 0]
  }), keyframe(hangAfterContact(value, .45), {
    rl: [30, 7, 4, 60],
    ra: [34, 0]
  }), keyframe(hangAfterContact(value, 1), {
    ll: [2, 5, 4, 10],
    rl: [-14, 5, 4, 26],
    la: [46, 0],
    ra: [46, 0]
  })],
  arm: value => [keyframe(lateHangTime(value, .6), {
    L: [-10, 30, 0, 26],
    lf: [30, 4],
    lw: [18, 6, 0],
    lc: [0, -2]
  }), keyframe(firstReleaseTime(value), {
    L: [22, 28, 0, 30]
  })]
};
const shortGripHang = {
  swing: 16,
  hands: 1,
  body: value => [keyframe(rimTime(value, .35), {
    pel: [2, 28, -6],
    sp: [0, 20, -4],
    look: .5
  }), keyframe(value.O, {
    pel: [-4, 44, -12],
    sp: [-12, 20, -10],
    hd: [-4, 34, -6],
    look: .1
  }), keyframe(hangAfterContact(value, .4), {
    ll: [36, 46, 10, 22],
    la: [30, 0]
  }), keyframe(hangAfterContact(value, .5), {
    rl: [0, 30, 8, 56],
    ra: [40, 0]
  }), keyframe(hangAfterContact(value, 1), {
    ll: [26, 54, 10, 6],
    rl: [-26, 28, 8, 74]
  })],
  arm: value => [keyframe(lateHangTime(value, .4), {
    L: [6, 98, 0, 16],
    lf: [4, -24],
    lw: [-40, -14, 0],
    lc: [8, -6]
  }), keyframe(firstReleaseTime(value), {
    L: [2, 122, 0, 4]
  })]
};
const twistedHang = {
  swing: 18,
  body: value => [keyframe(rimTime(value, .4), {
    pel: [6, 36, 6],
    sp: [12, 18, 10],
    look: .3
  }), keyframe(value.O, {
    pel: [0, 48, 10],
    sp: [6, 12, 12],
    hd: [32, 28, 12],
    look: 0
  }), keyframe(hangAfterContact(value, .4), {
    ll: [78, -6, 4, 96],
    la: [20, 0]
  }), keyframe(hangAfterContact(value, .52), {
    rl: [66, 26, 4, 104],
    ra: [20, 0]
  }), keyframe(hangAfterContact(value, 1), {
    ll: [52, -4, 4, 78],
    rl: [34, 24, 4, 80]
  })],
  arm: value => [keyframe(lateHangTime(value, .5), {
    L: [16, 46, 0, 60],
    lf: [40, 6],
    lw: [20, 0, 0],
    lc: [2, 0]
  }), keyframe(firstReleaseTime(value), {
    L: [36, 40, -10, 66]
  })]
};
const longSwingHang = {
  swing: 30,
  body: value => [keyframe(rimTime(value, .3), {
    pel: [6, 14, 0],
    sp: [14, 10, 2]
  }), keyframe(rimTime(value, .85), {
    pel: [-18, 22, -4],
    sp: [14, 4, -2]
  }), keyframe(value.O + .04, {
    pel: [-10, 12, -2],
    sp: [8, 2, 0]
  }), keyframe(hangAfterContact(value, .2), {
    ll: [30, 10, 4, 76]
  }), keyframe(hangAfterContact(value, .95), {
    ll: [98, 8, 4, 6],
    la: [-8, 0]
  }), keyframe(hangAfterContact(value, .5), {
    rl: [-14, 12, 4, 92],
    ra: [36, 0]
  }), keyframe(hangAfterContact(value, 1), {
    rl: [4, 12, 4, 80]
  })],
  arm: value => [keyframe(lateHangTime(value, .5), {
    L: [-40, 60, 0, 20],
    lf: [16, -14],
    lw: [20, -10, 0],
    lc: [2, -8]
  }), keyframe(firstReleaseTime(value), {
    L: [14, 82, 0, 22]
  })]
};
const compactHang = {
  swing: 20,
  body: value => [keyframe(rimTime(value, .3), {
    pel: [6, 16, 2],
    sp: [12, 8, 0]
  }), keyframe(rimTime(value, .75), {
    pel: [0, -10, -2],
    sp: [6, -4, 0]
  }), keyframe(value.O + .03, {
    pel: [-2, 8, 0],
    sp: [4, 4, 0]
  }), keyframe(hangAfterContact(value, .3), {
    rl: [92, 8, 4, 100],
    ll: [-26, 8, 4, 44],
    ra: [-4, 0],
    la: [38, 0]
  }), keyframe(hangAfterContact(value, .55), {
    rl: [unchangedChannel, unchangedChannel, unchangedChannel, 50],
    ll: [unchangedChannel, unchangedChannel, unchangedChannel, 104]
  }), keyframe(hangAfterContact(value, .8), {
    rl: [-24, 8, 4, 40],
    ll: [88, 8, 4, 98],
    ra: [38, 0],
    la: [-4, 0]
  }), keyframe(hangAfterContact(value, 1.08), {
    rl: [20, 8, 4, 92],
    ll: [58, 9, 4, 58]
  })],
  arm: value => [keyframe(lateHangTime(value, .3), {
    L: [-34, 24, 0, 74],
    lf: [44, 12],
    lw: [20, 0, 0],
    lc: [0, -6]
  }), keyframe(lateHangTime(value, .8), {
    L: [46, 20, -14, 84],
    lc: [2, 4]
  })]
};
const catchSecondGrip = {
  swing: 38,
  hands: 1,
  grip: [[.42, 1], [0, 1]],
  free: highGuideHand,
  body: value => [keyframe(rimTime(value, .35), {
    pel: [12, 4, 0],
    sp: [18, 4, 0]
  }), keyframe(value.O, {
    pel: [-18, 0, 0],
    sp: [16, 0, 0],
    hd: [10, 0, 0]
  }), keyframe(rimTime(value, .7), {
    look: .6
  }), keyframe(hangAfterContact(value, .35), {
    ll: [6, 12, 6, 82],
    la: [36, 0]
  }), keyframe(hangAfterContact(value, .42), {
    rl: [2, 12, 6, 88],
    ra: [36, 0]
  }), keyframe(hangAfterContact(value, 1), {
    ll: [84, 12, 6, 36],
    la: [4, 0]
  }), keyframe(hangAfterContact(value, 1.05), {
    rl: [80, 13, 6, 44],
    ra: [4, 0]
  })],
  arm: value => [keyframe(rimTime(value, .4), {
    L: [152, 16, 0, 22],
    lw: [60, -10, 0],
    lf: [20, -14],
    lc: [10, 2]
  }), keyframe(value.O, {
    L: [154, 10, 0, 12]
  })]
};
const releaseFirstGrip = {
  swing: 22,
  hands: 2,
  grip: [[0, .42], [0, 1]],
  body: value => [keyframe(rimTime(value, .3), {
    pel: [10, 6, 0],
    sp: [18, 6, 2]
  }), keyframe(value.O, {
    pel: [-2, 62, -8],
    sp: [-6, 26, -8],
    hd: [-2, 30, -4]
  }), keyframe(rimTime(value, .8), {
    look: .2
  }), keyframe(hangAfterContact(value, .35), {
    ll: [68, 20, 8, 90],
    la: [16, 0]
  }), keyframe(hangAfterContact(value, .42), {
    rl: [58, 18, 8, 98],
    ra: [20, 0]
  }), keyframe(hangAfterContact(value, 1), {
    ll: [38, 44, 10, 28],
    la: [30, 0]
  }), keyframe(hangAfterContact(value, 1.05), {
    rl: [-14, 22, 8, 62],
    ra: [40, 0]
  })],
  arm: value => [keyframe(rimTime(value, .75), {
    L: [104, 78, 0, 34],
    lw: [10, -10, 0],
    lf: [10, -20],
    lc: [8, -4]
  }), keyframe(value.O + .03, {
    L: [34, 108, 0, 12],
    lc: [4, -8]
  })]
};
const flatHang = {
  swing: 26,
  body: value => [keyframe(rimTime(value, .3), {
    pel: [4, 4, 0],
    sp: [-2, 0, 0],
    hd: [-6, 0, 0]
  }), keyframe(rimTime(value, .85), {
    pel: [16, 10, 3],
    sp: [-20, 4, 0],
    hd: [8, 0, 0],
    look: .3
  }), keyframe(value.O, {
    pel: [12, 12, 0],
    sp: [-12, 2, 0]
  }), keyframe(hangAfterContact(value, .35), {
    ll: [22, 22, 8, 58],
    la: [30, 0]
  }), keyframe(hangAfterContact(value, .45), {
    rl: [14, 20, 8, 70],
    ra: [36, 0]
  }), keyframe(hangAfterContact(value, .85), {
    ll: [-38, 14, 6, 84],
    la: [42, 0]
  }), keyframe(hangAfterContact(value, .95), {
    rl: [-28, 14, 6, 100],
    ra: [42, 0]
  })],
  arm: value => [keyframe(lateHangTime(value, .5), {
    L: [30, 96, 0, 18],
    lf: [6, -22],
    lw: [10, -14, 0],
    lc: [6, -4]
  }), keyframe(firstReleaseTime(value), {
    L: [10, 104, 0, 14]
  })]
};
const releaseSecondGrip = {
  swing: 20,
  hands: 2,
  grip: [[0, 1], [0, .4]],
  body: value => [keyframe(rimTime(value, .35), {
    pel: [2, 10, 2],
    sp: [-4, 6, 2],
    hd: [-4, 10, 0]
  }), keyframe(value.O, {
    pel: [4, 74, 8],
    sp: [6, 22, 8],
    hd: [8, 26, 4],
    look: 0
  }), keyframe(hangAfterContact(value, .35), {
    ll: [36, 24, 8, 62],
    la: [26, 0]
  }), keyframe(hangAfterContact(value, .45), {
    rl: [28, 22, 8, 74],
    ra: [30, 0]
  }), keyframe(hangAfterContact(value, 1), {
    ll: [8, 10, 6, 28],
    la: [44, 0]
  }), keyframe(hangAfterContact(value, 1.05), {
    rl: [44, 30, 10, 58],
    ra: [30, 0]
  })],
  arm: value => [keyframe(rimTime(value, .75), {
    R: [110, 72, 0, 30],
    rw: [10, -10, 0],
    rf: [10, -20],
    rc: [8, -4]
  }), keyframe(value.O + .03, {
    R: [44, 100, 0, 14],
    rc: [4, -8]
  })]
};
const shallowPullHang = {
  swing: 20,
  pull: [[0, 1], [.5, .86], [1, 1]],
  body: value => [keyframe(rimTime(value, .4), {
    pel: [-16, 6, 0],
    sp: [10, 0, 0],
    hd: [6, 0, 0],
    look: .2
  }), keyframe(value.O, {
    pel: [-8, 10, 0],
    sp: [12, 2, 0],
    hd: [10, 0, 0]
  }), keyframe(hangAfterContact(value, .4), {
    ll: [82, 16, 8, 78],
    la: [10, 0]
  }), keyframe(hangAfterContact(value, .5), {
    rl: [90, 18, 8, 92],
    ra: [10, 0]
  }), keyframe(hangAfterContact(value, 1), {
    ll: [70, 18, 8, 58],
    rl: [58, 20, 8, 70]
  })],
  arm: value => [keyframe(lateHangTime(value, .5), {
    L: [40, 60, 0, 40],
    lf: [16, -14],
    lw: [20, -10, 0],
    lc: [2, 0]
  }), keyframe(firstReleaseTime(value), {
    L: [60, 56, 0, 34]
  })]
};

export { catchSecondGrip, compactHang, doublePullHang, flatHang, forwardHang, highSwingHang, longSwingHang, pullUpHang, releaseFirstGrip, releaseSecondGrip, shallowPullHang, shortGripHang, singleHandHang, tuckedHang, twistedHang }
