// Individual style, gestures, samples and blending. See issues 065.

import { ballKey, compileBallPath } from '../poses.js'
import { loopDribblePose, poseOffsetter } from './patterns.js'
import { dribbleWeights, holdBase } from './bases.js'
import { keyframe } from '../../motion/decoder.js'

const holdBallCenter = [-9, 51, 15];
const holdKey = (time, center, left = [-.9, .25, -.5], right = [.9, -.15, .1]) => ballKey(time, "RL", center, {
  n: left,
  m: right
});
const holdPattern = (duration, feet, keyframes, ballKeys, fits, later = false) => ({
  body: loopDribblePose("hold", duration, keyframes, holdBase, 2),
  ball: compileBallPath([holdKey(0, holdBallCenter), ...ballKeys, holdKey(duration, holdBallCenter)]),
  feet,
  fits,
  later
});
function buildHoldPatterns(persona) {
  const callback = poseOffsetter(holdBase);
  const callback2 = dribbleWeights(persona);
  const value = callback2("low hold", 1);
  const value2 = callback2("show hold", 1);
  const value3 = callback2("high hold", persona.def.pos === "BIG" ? 1.6 : .15);
  const value4 = callback2("turn hold", .6);
  return [holdPattern(2.6, [["L", 0, 13, 9, 8], ["R", 0, 14, -5, 24], ["L", .85, 17, 17, 0], ["L", 1.72, 13, 4, 18]], [keyframe(0, callback({
    hip: [0, 0, 0],
    pel: [0, 0, 0],
    sp: [0, 0, 0],
    hd: [0, 0, 0]
  })), keyframe(.55, callback({
    hip: [-2.5, -2, 0],
    pel: [2, -6, -3],
    sp: [3, -10, -4],
    hd: [0, 0, 3],
    R: [-14, 34, -10, 80]
  })), keyframe(1.05, callback({
    hip: [1, -4.5, 1],
    pel: [6, 6, 1],
    sp: [8, 6, 0],
    R: [40, 20, 10, 40],
    L: [40, 20, -10, 40]
  })), keyframe(1.45, callback({
    hip: [3.5, -1.5, 0],
    pel: [2, 16, 4],
    sp: [3, 16, 5],
    hd: [0, 0, -4],
    R: [44, 14, 30, 62],
    L: [-6, 34, -10, 84]
  })), keyframe(2, callback({
    hip: [1, 1, 0],
    pel: [-2, 4, 1],
    sp: [-2, 2, 0],
    hd: [0, 0, 0]
  }))], [holdKey(.5, [-18, 44, 5]), holdKey(1, [-3, 29, 27], [-.9, .2, -.3], [.9, .2, -.3]), holdKey(1.42, [15, 43, 14], [-.9, -.1, .1], [.9, .25, -.5]), holdKey(2, [2, 55, 21])], () => value), holdPattern(2.2, [["L", 0, 13, 7, 8], ["R", 0, 14, -5, 22], ["L", .34, 15, 25, -2], ["L", .84, 12, 3, 14], ["L", 1.3, 12, 11, 6]], [keyframe(0, callback({
    hip: [0, 0, 0],
    pel: [0, 0, 0],
    sp: [0, 0, 0],
    hd: [0, 0, 0]
  })), keyframe(.3, callback({
    hip: [-1, 1, -1.5],
    pel: [-4, -4, -1],
    sp: [-4, -6, -2]
  })), keyframe(.5, callback({
    hip: [1.5, -3, 3],
    pel: [6, 4, 2],
    sp: [6, 8, 2],
    hd: [-3, 0, 3],
    R: [54, 18, 0, 46],
    L: [54, 18, -10, 44],
    lc: [2, 8],
    rc: [2, 8]
  }), "hit"), keyframe(.95, callback({
    hip: [-1.5, 1, -2],
    pel: [-5, -8, -2],
    sp: [-4, -10, -3],
    hd: [0, 0, -4],
    R: [4, 30, -16, 100],
    L: [32, 14, -48, 92],
    lc: [0, 0],
    rc: [3, -5]
  })), keyframe(1.4, callback({
    hip: [.5, 4, 1.5],
    pel: [-6, 4, 0],
    sp: [-8, 6, 0],
    hd: [-6, 0, 0],
    R: [84, 24, 0, 84],
    L: [84, 24, -6, 84],
    lc: [8, 4],
    rc: [8, 4]
  }), "out"), keyframe(1.62, callback({
    hip: [.5, 3, 1]
  }))], [holdKey(.3, [-11, 52, 9]), holdKey(.52, [-4, 58, 34], [-.9, .1, -.5], [.9, .1, -.5]), holdKey(.95, [-14, 50, 9]), holdKey(1.42, [-3, 82, 26], [-.8, -.1, -.6], [.8, -.1, -.6]), holdKey(1.62, [-3, 80, 25])], () => value2), holdPattern(2.8, [["L", 0, 13, 7, 8], ["R", 0, 14, -5, 22], ["L", .45, 10, 4, 14], ["L", 1.35, 13, -5, 34], ["L", 2.1, 14, 11, 4]], [keyframe(0, callback({
    hip: [0, 0, 0],
    pel: [0, 0, 0],
    sp: [0, 0, 0],
    hd: [0, 0, 0]
  })), keyframe(.6, callback({
    hip: [0, 7, 1],
    pel: [-14, 6, 0],
    sp: [-12, 4, 0],
    hd: [-2, 0, 0],
    R: [128, 34, 20, 88],
    L: [128, 34, 20, 88],
    lc: [12, 0],
    rc: [12, 0],
    look: 1
  }), "out"), keyframe(.95, callback({
    pel: [-14, 16, 2],
    sp: [-12, 14, 2],
    hd: [0, 20, 0],
    look: .5
  })), keyframe(1.6, callback({
    hip: [-1.5, 6.5, 1],
    pel: [-14, -14, -2],
    sp: [-12, -16, -2],
    hd: [0, -22, 0]
  })), keyframe(2.2, callback({
    hip: [0, 1, 0],
    pel: [-4, -14, 0],
    sp: [-3, -6, 0],
    hd: [0, 0, 0],
    look: 1,
    R: [30, 30, -10, 98],
    L: [44, 20, -40, 92],
    lc: [2, 0],
    rc: [2, 0]
  }))], [holdKey(.6, [-2, 104, 8], [-.95, -.1, -.2], [.95, -.1, -.2]), holdKey(.95, [2, 105, 6]), holdKey(1.6, [-5, 104, 6]), holdKey(2.2, [-6, 62, 20])], value5 => value3 * (.6 + value5.oppNear), true), holdPattern(2.4, [["L", 0, 12, 7, 10], ["R", 0, 14, -4, 22], ["L", 1.05, 14.5, 14, 4], ["L", 2.1, 12, 5, 12]], [keyframe(0, callback({
    hip: [0, 0, 0],
    pel: [0, 0, 0],
    sp: [0, 0, 0],
    hd: [0, 0, 0]
  })), keyframe(.7, callback({
    hip: [-4.5, 2, 0],
    pel: [-3, -4, -4],
    sp: [-2, -4, 6],
    hd: [0, 0, -5]
  })), keyframe(1.6, callback({
    hip: [4, 1, 0],
    pel: [-2, 2, 4],
    sp: [-1, 2, -5],
    hd: [0, 0, 4]
  }))], [holdKey(.7, [-15, 53, 12], [-.6, .7, -.4], [.7, -.65, .2]), holdKey(1.6, [-4, 49, 18], [-.8, -.4, -.4], [.8, .5, 0])], value5 => value4 * (1 + value5.tired + 2 * (1 - value5.alert)))];
}

export { buildHoldPatterns }
