// Body motion, transfer, contact and reaction tracks. See issues 067.

import { gatherToApex, highGripKeys, leftArmKey, leftReachKeys, lowGripKeys, lowerArms, noKeyframes, rightArmKey, twistingContact } from './keys.js'
import { ballKey, heldBallKey } from '../poses.js'
import { keyframe, unchangedChannel } from '../../motion/decoder.js'

const underpassTime = timing => value => value <= .3 ? value : .3 + (value - .3) * (gatherToApex(timing, .76) - .3) / .265;
const underpassGather = [heldBallKey(0, "r2"), heldBallKey(.254, "r"), ballKey(.255, "R", [-11, 87, 33], {
  n: [-.7, -.4, -.4]
}), ballKey(.32, "R", [-8, 88, 39], {
  n: [-.8, -.3, -.2]
})];
const lowUnderpass = timing => {
  const warp = underpassTime(timing);
  return [keyframe(warp(.37), {
    hip: [0, 2, 0],
    pel: [8, 6, -2]
  }), keyframe(warp(.49), {
    hip: [0, 2, -3],
    pel: [18, -4, -8]
  }), keyframe(warp(.6), {
    hip: [0, 1, 0],
    pel: [2, -16, -3]
  }), keyframe(timing.M + .02, {
    pel: [-14, -26, 4]
  }), keyframe(timing.K, {
    pel: [-19, -30, 6]
  }), keyframe(warp(.39), {
    sp: [22, 8, 0],
    hd: [6, 0, 0],
    look: .6
  }), keyframe(warp(.5), {
    sp: [38, -14, -10],
    hd: [4, 0, 0]
  }), keyframe(warp(.62), {
    sp: [6, -34, -6],
    hd: [-4, 6, 0],
    look: 1
  }), keyframe(timing.M + .05, {
    sp: [-22, -44, -7],
    hd: [0, 0, 0]
  }), keyframe(timing.K + .02, {
    sp: [-31, -49, -8]
  }), ...twistingContact(timing), keyframe(warp(.38), {
    R: [62, 20, -20, 50]
  }), keyframe(warp(.53), {
    R: [54, 16, 10, 24],
    rw: [-40, 0, 0],
    rc: [-2, 4]
  }), keyframe(warp(.6), {
    R: [8, 42, 10, 12],
    rw: [10, 10, 0],
    rc: [0, -6]
  }), keyframe(timing.M, {
    R: [-84, 50, 10, 6],
    rw: [40, 14, 0],
    rc: [10, -13]
  }), ...lowGripKeys(timing, [-128, 46, 10, 6]), keyframe(warp(.335), {
    L: [68, -8, -30, 38]
  }), keyframe(warp(.385), {
    L: [54, 2, -30, 46]
  }), keyframe(warp(.49), {
    L: [44, -14, -30, 26],
    lw: [-30, 10, 0],
    lc: [0, 10]
  }), keyframe(warp(.62), {
    L: [84, 44, -10, 30],
    lw: [30, 0, 0],
    lf: [10, -20],
    lc: [2, 0]
  }), ...leftReachKeys(timing, timing.M + .03), leftArmKey(warp(.36), [-20, 6, 4, 22], 46), rightArmKey(warp(.36), [104, 12, 4, 80], 10), leftArmKey(warp(.5), [-32, 8, 4, 12], 48, "out"), rightArmKey(warp(.5), [122, 20, 6, 22], 34, "out"), leftArmKey(timing.M, [-46, 9, 4, 12]), rightArmKey(timing.M, [114, 12, 4, 6], 40), leftArmKey(timing.S, [-54, 10, 4, 22]), rightArmKey(timing.S, [102, 11, 4, 4], 36), ...lowerArms(timing, [52, 14, 6, 72], [30, 14, 4, 36])];
};
const lowUnderpassBall = timing => {
  const warp = underpassTime(timing);
  return [...underpassGather, ballKey(warp(.365), "RL", [-3, 82, 40]), ballKey(warp(.415), "L", [7, 59, 32], {
    m: [.75, 0, .4]
  }), ballKey(warp(.465), "L", [7, 44, 20], {
    m: [.8, -.3, .2]
  }), ballKey(warp(.505), "RL", [-4, 38, 15], {
    m: [.8, -.3, .2],
    n: [-.8, -.3, .1]
  }), ballKey(warp(.54), "R", [-19, 38, 11], {
    n: [-.75, -.2, -.4]
  }), heldBallKey(warp(.55), "r"), heldBallKey(timing.D, "r")];
};
const highUnderpass = timing => {
  const warp = underpassTime(timing);
  return [keyframe(warp(.36), {
    hip: [0, 3, 1],
    pel: [4, 4, 0]
  }), keyframe(warp(.48), {
    hip: [0, 4, -1],
    pel: [-12, 6, 2]
  }), keyframe(warp(.6), {
    hip: [0, 3, -1],
    pel: [-10, -10, -3]
  }), keyframe(timing.M + .05, {
    hip: [0, 0, unchangedChannel],
    pel: [-10, -28, 6]
  }), keyframe(timing.K, {
    pel: [-14, -32, 7]
  }), keyframe(warp(.37), {
    sp: [30, 6, 2],
    hd: [4, 0, 0],
    look: .6
  }), keyframe(warp(.49), {
    sp: [52, 10, 6]
  }), keyframe(warp(.6), {
    sp: [44, -14, -6],
    look: .8
  }), keyframe(timing.M + .08, {
    sp: [-24, -46, -12],
    hd: [0, 0, 0],
    look: 1
  }), keyframe(timing.K + .02, {
    sp: [-32, -52, -14]
  }), ...twistingContact(timing), keyframe(warp(.36), {
    R: [66, 18, -20, 54]
  }), keyframe(warp(.55), {
    R: [52, 6, 0, 18],
    rw: [-30, 0, 0],
    rc: [-2, 8]
  }), keyframe(warp(.64), {
    R: [44, 50, 10, 10],
    rw: [0, 0, 0],
    rc: [0, 0]
  }), keyframe(timing.M + .06, {
    R: [82, 98, 24, 5],
    rw: [30, -16, 0],
    rf: [10, -20],
    rc: [10, -6]
  }, "out"), keyframe(timing.K, {
    R: [100, 106, 30, 6],
    rw: [40, -26, 0],
    rc: [13, -10]
  }), keyframe(timing.T, {
    R: [152, 50, 14, 14],
    rc: [14, -4]
  }), keyframe(timing.C, {
    R: [142, 8, 0, 10],
    rw: [60, 26, 0],
    rc: [10, 6]
  }, "hit"), keyframe(warp(.33), {
    L: [66, -4, -30, 40]
  }), keyframe(warp(.375), {
    L: [54, 8, -30, 46]
  }), keyframe(warp(.48), {
    L: [46, 8, -16, 14],
    lw: [-20, 0, 0],
    lc: [-2, 8]
  }), keyframe(warp(.58), {
    L: [66, 16, -20, 20]
  }), ...leftReachKeys(timing, timing.M + .07, [122, 26, -6, 5]), leftArmKey(warp(.35), [70, 9, 4, 58], 20), rightArmKey(warp(.37), [66, 9, 4, 62], 20), leftArmKey(warp(.45), [106, 9, 4, 5], 36, "out"), rightArmKey(warp(.47), [102, 11, 4, 4], 36, "out"), leftArmKey(warp(.6), [104, 10, 4, 6]), rightArmKey(warp(.6), [100, 12, 4, 5]), leftArmKey(timing.M + .07, [-40, 14, 6, 84], 46, "out"), rightArmKey(timing.M + .09, [-32, 16, 6, 92], 46, "out"), leftArmKey(timing.S, [-50, 14, 6, 106]), rightArmKey(timing.S, [-42, 16, 6, 112]), ...lowerArms(timing, [70, 14, 4, 54], [58, 15, 4, 66])];
};
const highUnderpassBall = timing => {
  const warp = underpassTime(timing);
  return [...underpassGather, ballKey(warp(.355), "RL", [3, 86, 40]), ballKey(warp(.405), "L", [20, 67, 30], {
    m: [.8, .2, .2]
  }), ballKey(warp(.455), "L", [25, 51, 20], {
    m: [.8, 0, .1]
  }), ballKey(warp(.495), "L", [16, 45, 20], {
    m: [.8, -.3, .1]
  }), ballKey(warp(.53), "RL", [2, 43, 21], {
    m: [.85, -.3, 0],
    n: [-.85, -.3, 0]
  }), ballKey(warp(.565), "R", [-12, 43, 21], {
    n: [-.8, -.3, .1]
  }), heldBallKey(warp(.575), "r"), heldBallKey(timing.D, "r")];
};
const crossUnderpass = timing => {
  const warp = underpassTime(timing);
  return [keyframe(warp(.37), {
    hip: [0, 2, 0],
    pel: [8, -12, 2]
  }), keyframe(warp(.49), {
    hip: [0, 2, -3],
    pel: [16, 10, 8]
  }), keyframe(warp(.61), {
    hip: [0, 1, 0],
    pel: [2, -6, 4]
  }), keyframe(timing.M + .03, {
    pel: [-8, -8, 7]
  }), keyframe(timing.K, {
    pel: [-14, -18, 6]
  }), keyframe(warp(.38), {
    sp: [22, -6, 0],
    hd: [6, 0, 0],
    look: .6
  }), keyframe(warp(.49), {
    sp: [40, 18, 8],
    hd: [4, 0, 0]
  }), keyframe(warp(.62), {
    sp: [10, -18, -2],
    hd: [-6, 6, 0],
    look: 1
  }), keyframe(timing.M + .04, {
    sp: [-14, -10, 9],
    hd: [-10, 0, -6]
  }), keyframe(timing.K + .02, {
    sp: [-28, -40, -4],
    hd: [0, 0, 0]
  }), ...twistingContact(timing), keyframe(warp(.38), {
    R: [62, 16, -20, 54]
  }), keyframe(warp(.53), {
    R: [58, -4, 0, 22],
    rw: [-20, 0, 0],
    rc: [-2, 10]
  }), keyframe(warp(.61), {
    R: [62, 36, 8, 20],
    rw: [10, 0, 0],
    rc: [0, 2]
  }), keyframe(timing.M - .03, {
    R: [164, 26, 6, 6],
    rw: [74, -34, 0],
    rf: [8, -20],
    rc: [19, 2]
  }, "out"), keyframe(timing.M + .1, {
    R: [172, 28, 8, 5],
    rc: [21, 0]
  }), ...highGripKeys(timing, [178, 50, 22, 104]), keyframe(warp(.335), {
    L: [68, -6, -26, 38]
  }), keyframe(warp(.385), {
    L: [52, 12, -22, 42]
  }), keyframe(warp(.48), {
    L: [24, 20, -30, 24],
    lw: [-30, 10, 0],
    lc: [0, 2]
  }), keyframe(warp(.6), {
    L: [40, 60, -10, 24],
    lw: [30, 0, 0],
    lf: [10, -20]
  }), keyframe(timing.M, {
    L: [2, 88, 0, 5],
    lc: [4, -6]
  }, "out"), keyframe(timing.K, {
    L: [14, 98, 0, 5]
  }), keyframe(timing.C - .03, {
    L: [2, 90, 0, 18]
  }), keyframe(timing.C + .06, {
    L: [-34, 56, 0, 30],
    lc: [0, -10],
    lf: [74, 22]
  }), rightArmKey(warp(.36), [-18, 6, 4, 26], 44), leftArmKey(warp(.36), [104, 12, 4, 92], 10), rightArmKey(warp(.5), [-32, 8, 4, 22], 46, "out"), leftArmKey(warp(.5), [118, 18, 6, 46], 24, "out"), rightArmKey(timing.M, [-60, 10, 4, 12]), leftArmKey(timing.M, [92, 9, 4, 6], 38), rightArmKey(timing.S, [-66, 11, 4, 26]), leftArmKey(timing.S, [84, 10, 4, 4]), ...lowerArms(timing, [26, 13, 4, 30], [58, 14, 6, 84])];
};
const crossUnderpassBall = timing => {
  const warp = underpassTime(timing);
  return [...underpassGather, ballKey(warp(.355), "RL", [6, 84, 39]), ballKey(warp(.41), "L", [25, 65, 28], {
    m: [.8, .2, .2]
  }), ballKey(warp(.455), "L", [27, 48, 16], {
    m: [.8, 0, 0]
  }), ballKey(warp(.49), "L", [16, 39, 12], {
    m: [.8, -.4, 0]
  }), ballKey(warp(.52), "RL", [4, 38, 14], {
    m: [.8, -.4, 0],
    n: [-.7, -.3, .3]
  }), ballKey(warp(.555), "R", [-6, 39, 20], {
    n: [-.8, -.3, .1]
  }), heldBallKey(warp(.565), "r"), heldBallKey(timing.D, "r")];
};
const underpassRecipes = persona => [{
  g: 0,
  wind: true,
  main: lowUnderpass,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: lowUnderpassBall,
  rim: {
    over: .42,
    lead: .13
  }
}, {
  g: 1,
  main: highUnderpass,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: highUnderpassBall,
  rim: {
    over: .38
  }
}, {
  g: 2,
  main: crossUnderpass,
  legs: noKeyframes,
  arm: noKeyframes,
  ball: crossUnderpassBall,
  rim: {
    over: .38
  }
}];

export { underpassRecipes }
