// Body motion, transfer, contact and reaction tracks. See issues 067.

import { keyframe, unchangedChannel } from '../../motion/decoder.js'
import { bothArms, gatherToApex, heldBallTrack, highGripKeys, leftArmKey, leftReachKeys, lowGripKeys, lowerArms, noKeyframes, rightArmKey, twistingContact } from './keys.js'

const cometSweep = timing => [keyframe(gatherToApex(timing, .16), {
  hip: [0, 3, 4],
  pel: [40, 2, 0]
}), keyframe(gatherToApex(timing, .36), {
  hip: [0, 6, 2],
  pel: [80, -4, -6]
}), keyframe(gatherToApex(timing, .66), {
  hip: [0, 7, 0],
  pel: [86, -8, 9]
}), keyframe(gatherToApex(timing, .9), {
  hip: [0, 6, -2],
  pel: [76, -12, 2]
}), keyframe(timing.M + .1, {
  hip: [0, 3, -4],
  pel: [34, -20, 4]
}), keyframe(timing.K, {
  hip: [0, 0, unchangedChannel],
  pel: [-17, -28, 5]
}), ...twistingContact(timing), keyframe(gatherToApex(timing, .18), {
  sp: [-2, -8, 0],
  hd: [-28, 0, 0]
}), keyframe(gatherToApex(timing, .38), {
  sp: [-14, -14, 0],
  hd: [-40, 0, 0]
}), keyframe(gatherToApex(timing, .7), {
  sp: [-18, -8, -3],
  hd: [-42, 0, 0]
}), keyframe(timing.M, {
  sp: [-14, -20, -3],
  hd: [-34, 0, 0]
}), keyframe(timing.K + .02, {
  sp: [-30, -48, -7],
  hd: [0, 0, 0]
}), keyframe(gatherToApex(timing, .18), {
  R: [124, 15, -3, 44],
  rw: [74, -30, 0],
  rc: [11, 5]
}), keyframe(gatherToApex(timing, .42), {
  R: [176, 8, 0, 4],
  rw: [86, -36, 0],
  rf: [8, -20],
  rc: [20, 6]
}), keyframe(gatherToApex(timing, .86), {
  R: [172, 10, 0, 4],
  rc: [19, 6]
}), keyframe(timing.M + .05, {
  R: [92, 26, 0, 6],
  rw: [50, -6, 0],
  rc: [4, 10]
}), keyframe(timing.M + .13, {
  R: [0, 46, 4, 6],
  rw: [40, 14, 0],
  rf: [20, -8],
  rc: [0, -6]
}), keyframe(timing.K - .03, {
  R: [-90, 60, 12, 5],
  rw: [40, 24, 0],
  rc: [11, -14]
}), ...lowGripKeys(timing, [-126, 46, 10, 6]).map(item => ({
  ...item,
  t: item.t === timing.K ? timing.K + .03 : item.t
})), keyframe(gatherToApex(timing, .16), {
  L: [30, 30, -10, 30],
  lw: [30, 0, 0]
}), keyframe(gatherToApex(timing, .36), {
  L: [-14, 12, 0, 6],
  lw: [0, 10, 0],
  lf: [72, 22],
  lc: [0, -8]
}), keyframe(gatherToApex(timing, .86), {
  L: [-8, 20, 0, 8]
}), ...leftReachKeys(timing, timing.K - .08), leftArmKey(gatherToApex(timing, .14), [-34, 6, 4, 8], 48), rightArmKey(gatherToApex(timing, .14), [40, 6, 4, 62], 30), leftArmKey(gatherToApex(timing, .36), [-10, 7, 4, 3], 50), rightArmKey(gatherToApex(timing, .38), [-4, 6, 4, 6], 50), leftArmKey(gatherToApex(timing, .62), [-20, 9, 4, 26]), rightArmKey(gatherToApex(timing, .62), [4, 7, 4, 4]), leftArmKey(gatherToApex(timing, .88), [2, 9, 4, 4]), rightArmKey(gatherToApex(timing, .88), [-22, 8, 4, 30]), leftArmKey(timing.K, [-48, 12, 5, 84], 46, "out"), rightArmKey(timing.K + .02, [-34, 13, 5, 102], 46, "out"), ...lowerArms(timing, [66, 14, 5, 48], [60, 14, 5, 62])];
const cometTuck = timing => [keyframe(gatherToApex(timing, .16), {
  hip: [0, 3, 3],
  pel: [8, -40, 30]
}), keyframe(gatherToApex(timing, .36), {
  hip: [0, 6, 1],
  pel: [4, -84, 74]
}), keyframe(gatherToApex(timing, .82), {
  hip: [0, 6, 0],
  pel: [0, -90, 80]
}), keyframe(timing.M + .08, {
  hip: [0, 4, -3],
  pel: [-4, -60, 40]
}), keyframe(timing.K, {
  hip: [0, 1, unchangedChannel],
  pel: [-12, -34, 8]
}), ...twistingContact(timing), keyframe(gatherToApex(timing, .18), {
  sp: [0, 2, -6],
  hd: [-4, 16, -10]
}), keyframe(gatherToApex(timing, .4), {
  sp: [6, 8, -16],
  hd: [0, 34, -16],
  look: .5
}), keyframe(gatherToApex(timing, .86), {
  sp: [4, 8, -18],
  hd: [0, 36, -18]
}), keyframe(timing.M + .1, {
  sp: [-12, -22, -10],
  hd: [-4, 10, 0],
  look: 1
}), keyframe(timing.K + .02, {
  sp: [-22, -46, -13],
  hd: [0, 0, 0]
}), keyframe(gatherToApex(timing, .18), {
  R: [58, 26, -26, 74],
  rw: [30, 0, 0],
  rc: [2, 4]
}), keyframe(gatherToApex(timing, .38), {
  R: [34, 14, -22, 46],
  rw: [30, 10, 0],
  rf: [24, -8],
  rc: [0, 0]
}), keyframe(gatherToApex(timing, .86), {
  R: [32, 16, -22, 44]
}), keyframe(timing.M + .1, {
  R: [70, 88, 18, 14],
  rw: [30, -16, 0],
  rf: [10, -20],
  rc: [8, -4]
}), keyframe(timing.K, {
  R: [104, 106, 32, 8],
  rw: [50, -34, 0],
  rc: [14, -10]
}, "out"), keyframe(timing.T, {
  R: [154, 46, 14, 16]
}), keyframe(timing.C, {
  R: [142, 8, 0, 10],
  rw: [60, 28, 0],
  rc: [10, 6]
}, "hit"), keyframe(gatherToApex(timing, .16), {
  L: [120, 40, -10, 70],
  lw: [40, 0, 0],
  lc: [8, 2]
}), keyframe(gatherToApex(timing, .38), {
  L: [150, 34, 4, 142],
  lw: [30, -20, 0],
  lf: [30, 0],
  lc: [12, 0]
}), keyframe(gatherToApex(timing, .86), {
  L: [150, 34, 4, 142]
}), keyframe(timing.M + .1, {
  L: [128, 50, -4, 60],
  lf: [10, -20]
}), ...leftReachKeys(timing, timing.K - .05), rightArmKey(gatherToApex(timing, .18), [56, 16, 8, 84], 30), leftArmKey(gatherToApex(timing, .18), [4, 6, 4, 10], 48), rightArmKey(gatherToApex(timing, .38), [74, 42, 30, 112], 30, "out"), leftArmKey(gatherToApex(timing, .4), [4, 2, 4, 4], 50), rightArmKey(gatherToApex(timing, .86), [80, 46, 34, 118]), leftArmKey(gatherToApex(timing, .86), [8, 2, 4, 5]), rightArmKey(timing.M + .1, [60, 18, 8, 96]), leftArmKey(timing.M + .08, [-20, 10, 4, 34]), rightArmKey(timing.K, [92, 13, 6, 12], 36, "out"), leftArmKey(timing.K + .01, [-58, 11, 4, 24], 48, "out"), ...lowerArms(timing)];
const cometCross = timing => [keyframe(gatherToApex(timing, .16), {
  pel: [-4, 14, -4]
}), keyframe(gatherToApex(timing, .46), {
  pel: [-8, 10, -5]
}), keyframe(gatherToApex(timing, .74), {
  pel: [-8, -4, 3]
}), keyframe(timing.M, {
  pel: [-12, -14, 6]
}), keyframe(timing.K, {
  pel: [-19, -26, 7]
}), ...twistingContact(timing), keyframe(gatherToApex(timing, .18), {
  sp: [2, 14, -4],
  hd: [-8, 0, 0]
}), keyframe(gatherToApex(timing, .5), {
  sp: [-6, 4, 2],
  hd: [-12, 0, 0]
}), keyframe(timing.M, {
  sp: [-16, -20, 7],
  hd: [-6, 0, -4]
}), keyframe(timing.K + .02, {
  sp: [-31, -46, -5],
  hd: [0, 0, 0]
}), keyframe(gatherToApex(timing, .34), {
  R: [72, 26, 0, 8],
  rw: [60, -20, 0],
  rf: [10, -18],
  rc: [6, 10]
}), keyframe(gatherToApex(timing, .68), {
  R: [118, 28, 2, 4],
  rc: [14, 7]
}), keyframe(timing.M, {
  R: [160, 30, 8, 4],
  rw: [76, -34, 0],
  rc: [21, 1]
}), keyframe(timing.M + .1, {
  R: [172, 34, 10, 14]
}), ...highGripKeys(timing, [180, 52, 22, 102]), keyframe(gatherToApex(timing, .18), {
  L: [60, 40, -16, 34],
  lw: [30, -10, 0],
  lf: [8, -22]
}), keyframe(gatherToApex(timing, .42), {
  L: [-18, 84, 0, 5],
  lc: [4, -8]
}, "out"), keyframe(gatherToApex(timing, .8), {
  L: [-6, 92, 0, 4]
}), keyframe(timing.K, {
  L: [22, 104, 0, 5],
  lc: [10, -4]
}), keyframe(timing.C - .03, {
  L: [6, 92, 0, 16]
}), keyframe(timing.C + .06, {
  L: [-34, 58, 0, 28],
  lc: [0, -10],
  lf: [74, 22]
}), leftArmKey(gatherToApex(timing, .14), [98, 8, 4, 60], 14), rightArmKey(gatherToApex(timing, .14), [-40, 6, 4, 10], 48), leftArmKey(gatherToApex(timing, .36), [94, 8, 4, 5], 38, "out"), rightArmKey(gatherToApex(timing, .36), [-60, 9, 4, 12], 48, "out"), leftArmKey(gatherToApex(timing, .52), [88, 8, 4, 4]), rightArmKey(gatherToApex(timing, .52), [-60, 9, 4, 18]), leftArmKey(gatherToApex(timing, .7), [16, 7, 4, 40]), rightArmKey(gatherToApex(timing, .7), [24, 8, 4, 66], 20), rightArmKey(timing.M - .02, [98, 8, 4, 16], 34, "out"), leftArmKey(timing.M, [-58, 8, 4, 12], 48, "out"), rightArmKey(timing.K, [92, 9, 4, 4], 38), leftArmKey(timing.K, [-66, 10, 5, 16]), ...lowerArms(timing, [60, 14, 5, 80], [24, 14, 4, 30])];
const cometRecipes = persona => [{
  g: 0,
  wind: true,
  main: cometSweep,
  legs: noKeyframes,
  arm: noKeyframes,
  rim: {
    over: .42,
    lead: .13
  },
  ball: heldBallTrack([.3, "r"])
}, {
  g: 1,
  main: cometTuck,
  legs: noKeyframes,
  arm: noKeyframes,
  rim: {
    over: .38
  },
  ball: heldBallTrack([.42, "r"])
}, {
  g: 2,
  main: cometCross,
  legs: noKeyframes,
  arm: noKeyframes,
  rim: {
    over: .38
  },
  ball: heldBallTrack([.34, "r"])
}];
const flipKeys = (timing, pitch) => [keyframe(timing.K + .02, {
  pel: [pitch - 18, 0, 0]
}), keyframe(timing.T, {
  pel: [pitch - 6, 0, 0]
}), keyframe(timing.C, {
  pel: [pitch + 15, 0, 0]
}), keyframe(timing.C + .05, {
  pel: [pitch + 27, 0, 0]
}), keyframe(timing.K + .04, {
  sp: [-32, 0, 0],
  hd: [2, 0, 0],
  look: 1
}), keyframe(timing.T + .02, {
  sp: [-16, 0, 0],
  hd: [0, 0, 0]
}), keyframe(timing.C, {
  sp: [22, 0, 0]
}), keyframe(timing.C + .06, {
  sp: [42, 0, 0]
}), keyframe(timing.K + .03, bothArms([194, 18, 8, 100], [70, -26, 0], [14, -9])), keyframe(timing.T + .005, bothArms([178, 12, 4, 40])), keyframe(timing.C, bothArms([142, 4, 0, 12], [60, 30, 0], [8, 7]), "hit")];
const forwardBreaker = timing => [keyframe(gatherToApex(timing, .16), {
  hip: [0, 3, 3],
  pel: [26, 0, 0]
}), keyframe(gatherToApex(timing, .42), {
  hip: [0, 6, 1],
  pel: [96, 0, 0]
}), keyframe(gatherToApex(timing, .7), {
  hip: [0, 8, 0],
  pel: [162, 0, 0]
}), keyframe(timing.M, {
  hip: [0, 8, 0],
  pel: [214, 0, 0]
}), keyframe(timing.M + .13, {
  hip: [0, 5, 0],
  pel: [292, 0, 0]
}), ...flipKeys(timing, 360), keyframe(gatherToApex(timing, .18), {
  sp: [32, 0, 0],
  hd: [26, 0, 0],
  look: 0
}), keyframe(gatherToApex(timing, .4), {
  sp: [44, 0, 0],
  hd: [30, 0, 0]
}), keyframe(gatherToApex(timing, .68), {
  sp: [-14, 0, 0],
  hd: [-26, 0, 0]
}), keyframe(timing.M - .02, {
  sp: [-22, 0, 0],
  hd: [-30, 0, 0]
}), keyframe(timing.M + .12, {
  sp: [34, 0, 0],
  hd: [20, 0, 0],
  look: .4
}), keyframe(gatherToApex(timing, .36), bothArms([76, 6, -20, 86], [50, -16, 0], [4, 9])), keyframe(gatherToApex(timing, .66), bothArms([168, 14, 2, 8], [80, -34, 0], [18, 0]), "out"), keyframe(timing.M - .02, bothArms([178, 14, 2, 6])), keyframe(timing.M + .12, bothArms([92, 10, -16, 84], [60, -20, 0], [6, 8])), leftArmKey(gatherToApex(timing, .16), [44, 8, 4, 84], 30), rightArmKey(gatherToApex(timing, .16), [92, 8, 4, 112], 20), leftArmKey(gatherToApex(timing, .4), [104, 14, 6, 122], 34), rightArmKey(gatherToApex(timing, .4), [108, 14, 6, 126], 34), leftArmKey(gatherToApex(timing, .68), [-26, 24, 10, 10], 48, "out"), rightArmKey(gatherToApex(timing, .7), [70, 26, 10, 6], 40, "out"), leftArmKey(timing.M, [-40, 26, 10, 10]), rightArmKey(timing.M, [80, 28, 10, 5]), leftArmKey(timing.M + .13, [98, 16, 6, 118], 34), rightArmKey(timing.M + .13, [104, 18, 6, 122], 34), leftArmKey(timing.K + .04, [-38, 20, 8, 84], 44, "out"), rightArmKey(timing.K + .05, [-28, 22, 8, 94], 44, "out"), ...lowerArms(timing, [76, 28, 10, 56], [70, 30, 10, 62])];
const backwardBreaker = timing => [keyframe(gatherToApex(timing, .18), {
  hip: [0, 3, 1],
  pel: [-34, 0, 0]
}), keyframe(gatherToApex(timing, .44), {
  hip: [0, 6, -1],
  pel: [-98, 0, 0]
}), keyframe(gatherToApex(timing, .72), {
  hip: [0, 8, -1],
  pel: [-158, 0, 0]
}), keyframe(timing.M, {
  hip: [0, 8, 0],
  pel: [-216, 0, 0]
}), keyframe(timing.M + .14, {
  hip: [0, 4, 0],
  pel: [-304, 0, 0]
}), ...flipKeys(timing, -360), keyframe(gatherToApex(timing, .16), {
  sp: [-22, 0, 0],
  hd: [-28, 0, 0],
  look: .4
}), keyframe(gatherToApex(timing, .46), {
  sp: [-26, 0, 0],
  hd: [-36, 0, 0],
  look: 0
}), keyframe(timing.M, {
  sp: [-20, 0, 0],
  hd: [-30, 0, 0]
}), keyframe(timing.M + .14, {
  sp: [6, 0, 0],
  hd: [-6, 0, 0],
  look: .6
}), keyframe(gatherToApex(timing, .18), bothArms([128, 16, -4, 44], [68, -20, 0], [12, 2])), keyframe(gatherToApex(timing, .42), bothArms([180, 15, 2, 6], [80, -30, 0], [20, -2])), keyframe(timing.M - .02, bothArms([180, 16, 2, 5])), keyframe(timing.M + .14, bothArms([150, 14, -4, 40])), leftArmKey(gatherToApex(timing, .16), [-8, 8, 4, 8], 50), rightArmKey(gatherToApex(timing, .16), [14, 8, 4, 20], 50), leftArmKey(gatherToApex(timing, .44), [-16, 5, 4, 3], 52), rightArmKey(gatherToApex(timing, .44), [-16, 5, 4, 3], 52), leftArmKey(timing.M, [-22, 22, 8, 4]), rightArmKey(timing.M, [-22, 22, 8, 4]), leftArmKey(timing.M + .14, [30, 12, 4, 24], 46), rightArmKey(timing.M + .14, [26, 12, 4, 28], 46), leftArmKey(timing.K + .04, [-44, 16, 6, 74], 44, "out"), rightArmKey(timing.K + .05, [-36, 18, 6, 84], 44, "out"), ...lowerArms(timing, [70, 22, 8, 52], [62, 24, 8, 60])];
const tuckedBreaker = timing => [keyframe(gatherToApex(timing, .16), {
  hip: [0, 3, 3],
  pel: [24, 0, 0]
}), keyframe(gatherToApex(timing, .4), {
  hip: [0, 6, 1],
  pel: [84, 0, 0]
}), keyframe(gatherToApex(timing, .7), {
  hip: [0, 8, 0],
  pel: [168, 0, 0]
}), keyframe(timing.M, {
  hip: [0, 8, 0],
  pel: [244, 0, 0]
}), keyframe(timing.M + .12, {
  hip: [0, 5, 0],
  pel: [306, 0, 0]
}), ...flipKeys(timing, 360), keyframe(gatherToApex(timing, .2), {
  sp: [30, 0, 0],
  hd: [20, 0, 0],
  look: 0
}), keyframe(gatherToApex(timing, .44), {
  sp: [52, 0, 0],
  hd: [12, 0, 0]
}), keyframe(timing.M - .02, {
  sp: [52, 0, 0],
  hd: [12, 0, 0]
}), keyframe(timing.M + .13, {
  sp: [6, 0, 0],
  hd: [-6, 0, 0],
  look: .6
}), keyframe(gatherToApex(timing, .38), bothArms([88, 4, -8, 8], [42, -20, 0], [2, 15])), keyframe(timing.M - .02, bothArms([84, 4, -8, 6])), keyframe(timing.M + .13, bothArms([160, 14, 0, 24], [70, -26, 0], [16, 0])), leftArmKey(gatherToApex(timing, .16), [60, 8, 4, 50], 30), rightArmKey(gatherToApex(timing, .18), [84, 8, 4, 60], 30), leftArmKey(gatherToApex(timing, .4), [118, 8, 4, 5], 40, "out"), rightArmKey(gatherToApex(timing, .42), [114, 9, 4, 4], 40, "out"), leftArmKey(timing.M, [120, 9, 4, 5]), rightArmKey(timing.M, [117, 10, 4, 4]), leftArmKey(timing.M + .14, [14, 12, 4, 14], 48), rightArmKey(timing.M + .15, [18, 12, 4, 18], 48), leftArmKey(timing.K + .04, [-46, 15, 6, 56], 46, "out"), rightArmKey(timing.K + .05, [-38, 17, 6, 66], 46, "out"), ...lowerArms(timing, [78, 16, 6, 44], [72, 18, 6, 50])];
const breakerRecipes = persona => [{
  g: 0,
  main: forwardBreaker,
  flip: 360,
  legs: noKeyframes,
  rim: {
    over: .4
  }
}, {
  g: 1,
  main: backwardBreaker,
  flip: -360,
  legs: noKeyframes,
  rim: {
    over: .4
  }
}, {
  g: 2,
  main: tuckedBreaker,
  flip: 360,
  legs: noKeyframes,
  rim: {
    over: .4
  }
}];
const swapLegs = pose => ({
  ll: pose.rl,
  rl: pose.ll,
  la: pose.ra,
  ra: pose.la
});
const stairwellStride = timing => {
  const value = gatherToApex(timing, .06);
  const ratio = (timing.K - .12 - value) / 5;
  const items = [];
  for (let index = 0; index < 6; index++) {
    const value2 = value + ratio * index;
    const matches = index % 2 === 0;
    const value3 = .6 + index * .45;
    const options2 = {
      rl: [100, 6, 2, 88],
      ra: [-10, 0]
    };
    const options3 = {
      ll: [-26, 4, 4, 6],
      la: [42, 0]
    };
    items.push(keyframe(value2, {
      hip: [0, value3 + 1.4, 2],
      pel: [3 - index, matches ? 16 : -16, matches ? 4 : -4]
    }), keyframe(value2 + ratio * .5, {
      hip: [0, value3 - 1.2, 1]
    }), keyframe(value2 + .03, {
      sp: [3 - index, matches ? -16 : 14, 0],
      hd: [-6, matches ? -6 : 6, 0]
    }), keyframe(value2, matches ? options2 : swapLegs(options2)), keyframe(value2 - .01, matches ? options3 : swapLegs(options3)), keyframe(value2 + ratio * .55, matches ? {
      rl: [66, 6, 2, 74],
      ra: [4, 0]
    } : {
      ll: [66, 6, 2, 74],
      la: [4, 0]
    }), keyframe(value2 + .02, {
      R: [104 + value3 * 5, 34, 10, 100 - value3 * 4],
      rw: [92, -72, 0],
      rf: [8, -22],
      rc: [6 + value3, 0],
      L: matches ? [62, 12, -24, 86] : [-40, 20, -10, 60],
      lw: [20, 0, 0],
      lf: [52, 14]
    }));
  }
  return [...items, keyframe(timing.K, {
    hip: [0, 1, unchangedChannel],
    pel: [-17, -24, 5]
  }), keyframe(timing.K + .02, {
    sp: [-28, -42, -7],
    hd: [0, 0, 0]
  }), ...twistingContact(timing), ...highGripKeys(timing, [178, 48, 22, 98]), ...leftReachKeys(timing, timing.K - .01), leftArmKey(timing.K, [-46, 9, 4, 40], 46, "out"), rightArmKey(timing.K, [78, 9, 4, 92], 6), ...lowerArms(timing, [70, 11, 4, 76], [22, 11, 4, 34])];
};
const stairwellSteps = timing => {
  const ratio = (timing.K - gatherToApex(timing, .1)) / 3;
  const items = [];
  for (let index = 0; index < 4; index++) {
    const value = gatherToApex(timing, .1) + ratio * index;
    const matches = index % 2 === 0;
    const matches2 = index === 3;
    const options2 = {
      rl: [100, 8, 4, 38],
      ra: [6, 0]
    };
    const options3 = {
      ll: [-58, 7, 4, 12],
      la: [48, 0]
    };
    items.push(...(matches2 ? [] : [keyframe(value, {
      hip: [0, 2.6, 2],
      pel: [-4, matches ? 26 : -26, matches ? 5 : -5]
    }), keyframe(value + .03, {
      sp: [-8, matches ? -30 : 28, 0],
      hd: [-6, matches ? 6 : -6, 0]
    })]), keyframe(value, matches ? options2 : swapLegs(options2), "out"), keyframe(value + .02, matches ? options3 : swapLegs(options3), "out"), ...(matches2 ? [] : [keyframe(value + ratio * .32, matches ? {
      rl: [92, 8, 4, 8]
    } : {
      ll: [92, 8, 4, 8]
    }), keyframe(value + ratio * .6, matches ? {
      ll: [unchangedChannel, unchangedChannel, unchangedChannel, 106],
      rl: [unchangedChannel, unchangedChannel, unchangedChannel, 16]
    } : {
      rl: [unchangedChannel, unchangedChannel, unchangedChannel, 106],
      ll: [unchangedChannel, unchangedChannel, unchangedChannel, 16]
    })]), ...(index > 1 ? [] : [keyframe(value + (index ? .03 : .12), {
      R: matches ? [-52, 32, 0, 8] : [84, 26, -10, 14],
      rw: matches ? [20, 20, 0] : [50, 10, 0],
      rf: [24, 0],
      rc: matches ? [2, -13] : [4, 9]
    })]), ...(matches2 ? [] : [keyframe(value + (index ? .03 : .12), {
      L: matches ? [92, 20, -20, 20] : [-52, 28, 0, 10],
      lw: [20, 0, 0],
      lf: [16, -16],
      lc: matches ? [6, 9] : [2, -13]
    })]));
  }
  return [...items, keyframe(timing.K, {
    hip: [0, 1, unchangedChannel],
    pel: [-18, -32, 6]
  }), keyframe(timing.K + .02, {
    sp: [-30, -50, -8],
    hd: [0, 0, 0]
  }), ...twistingContact(timing), keyframe(gatherToApex(timing, .1) + ratio * 2, {
    R: [-40, 60, 8, 6],
    rw: [30, 16, 0],
    rf: [12, -16],
    rc: [4, -12]
  }), keyframe(timing.K, {
    R: [96, 108, 32, 6],
    rw: [50, -30, 0],
    rf: [10, -18],
    rc: [14, -10]
  }), keyframe(timing.T, {
    R: [152, 50, 14, 14]
  }), keyframe(timing.C, {
    R: [142, 8, 0, 10],
    rw: [60, 28, 0],
    rc: [10, 6]
  }, "hit"), ...leftReachKeys(timing, timing.K - .01), ...lowerArms(timing, [62, 12, 4, 84], [28, 11, 4, 40])];
};
const stairwellKicks = timing => {
  const value = gatherToApex(timing, .4);
  const value2 = gatherToApex(timing, .62);
  return [keyframe(gatherToApex(timing, .12), {
    hip: [0, 1, 2],
    pel: [-2, 0, 0]
  }), keyframe(value, {
    hip: [0, -7, -2],
    pel: [34, 0, 0]
  }), keyframe(value + .05, {
    hip: [0, -8, -2],
    pel: [36, 0, 0]
  }), keyframe(value2, {
    hip: [0, 5, 3],
    pel: [-6, 0, 0]
  }), keyframe(timing.M, {
    hip: [0, 6, 1],
    pel: [-10, -4, 3]
  }), keyframe(timing.K, {
    hip: [0, 1, unchangedChannel],
    pel: [-18, -20, 6]
  }), ...twistingContact(timing), keyframe(gatherToApex(timing, .14), {
    sp: [-6, 0, 0],
    hd: [-8, 0, 0]
  }), keyframe(value + .02, {
    sp: [38, 0, 0],
    hd: [-26, 0, 0]
  }), keyframe(value2 + .02, {
    sp: [-12, 0, 0],
    hd: [-22, 0, 0]
  }), keyframe(timing.M + .02, {
    sp: [-16, -6, 6],
    hd: [-10, 0, 0]
  }), keyframe(timing.K + .02, {
    sp: [-30, -44, -6],
    hd: [0, 0, 0]
  }), keyframe(value - .02, {
    R: [18, 24, -10, 34],
    rw: [30, 0, 0],
    rc: [-3, 4],
    L: [24, 16, -26, 36],
    lw: [30, 0, 0],
    lc: [-3, 6]
  }), keyframe(value2 - .02, bothArms([112, 14, -8, 16], [60, -20, 0], [10, 8])), keyframe(value2 + .06, bothArms([174, 12, 2, 4], [82, -36, 0], [21, 2]), "out"), keyframe(timing.M + .05, {
    R: [180, 16, 4, 5]
  }), ...highGripKeys(timing, [180, 48, 22, 100]), keyframe(timing.M - .04, {
    L: [142, 66, 2, 6],
    lw: [50, -20, 0],
    lf: [8, -22],
    lc: [16, -2]
  }), keyframe(timing.K - .02, {
    L: [84, 104, 6, 6],
    lw: [30, -10, 0],
    lc: [12, -4]
  }), keyframe(timing.C - .03, {
    L: [30, 104, 6, 10],
    lc: [10, -6]
  }), keyframe(timing.C + .06, {
    L: [-26, 74, 0, 20],
    lc: [0, -10]
  }), leftArmKey(gatherToApex(timing, .14), [-20, 8, 4, 14], 46), rightArmKey(gatherToApex(timing, .14), [-10, 8, 4, 20], 46), leftArmKey(value - .03, [106, 20, 14, 122], -14), rightArmKey(value - .03, [102, 22, 14, 118], -14), leftArmKey(value + .05, [112, 22, 14, 128], -18), rightArmKey(value + .05, [108, 24, 14, 124], -18), leftArmKey(value2, [-8, 9, 6, 4], 50, "hit"), rightArmKey(value2 + .01, [-6, 9, 6, 4], 50, "hit"), leftArmKey(timing.M - .05, [-46, 9, 4, 16], 48, "out"), rightArmKey(timing.M - .05, [102, 12, 6, 98], 12, "out"), leftArmKey(timing.M + .08, [6, 10, 4, 78], 30), rightArmKey(timing.M + .09, [62, 12, 6, 46], 34), leftArmKey(timing.K + .01, [96, 11, 5, 88], 12, "out"), rightArmKey(timing.K + .02, [-56, 10, 4, 24], 48, "out"), ...lowerArms(timing, [70, 13, 4, 74], [22, 13, 4, 40])];
};
const stairwellRecipes = persona => [{
  g: 0,
  main: stairwellStride,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: heldBallTrack([.29, "r"]),
  rim: {
    over: .36
  }
}, {
  g: 1,
  main: stairwellKicks,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: value => heldBallTrack([value.M + .08, "r"])(value),
  rim: {
    over: .36
  }
}, {
  g: 2,
  main: stairwellSteps,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: heldBallTrack([.29, "r"]),
  rim: {
    over: .36
  }
}];

export { breakerRecipes, cometRecipes, stairwellRecipes }
