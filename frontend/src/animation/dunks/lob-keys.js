// Body motion, transfer, contact and reaction tracks. See issues 067.

import { keyframe } from '../../motion/decoder.js'
import { heldBallKey } from '../poses.js'
import { bothArms } from './keys.js'

const lobFingers = {
  rw: [84, -34, 0],
  lw: [84, -30, 0],
  rf: [8, -26],
  lf: [8, -26]
};
const copyLobFingers = () => ({
  rw: [...lobFingers.rw],
  lw: [...lobFingers.lw],
  rf: [...lobFingers.rf],
  lf: [...lobFingers.lf]
});
const lobStarts = [{
  keys: () => [keyframe(0, {
    pel: [17, 8, 2],
    sp: [12, -8, -1],
    hd: [-16, 0, 0],
    R: [-26, 26, 0, 34],
    L: [-12, 26, 0, 40],
    rw: [20, 0, 0],
    lw: [20, 0, 0],
    rf: [22, -6],
    lf: [22, -6],
    rc: [0, -10],
    lc: [0, -8]
  }), keyframe(.12, {
    pel: [5, 8, 3],
    sp: [0, -8, -1],
    R: [14, 26, -8, 58],
    L: [30, 24, -16, 60]
  }), keyframe(.24, {
    pel: [-5, 4, 3],
    sp: [-10, -8, -1],
    hd: [-20, 0, 0],
    ...copyLobFingers(),
    R: [90, 18, -6, 62],
    L: [92, 24, -10, 60],
    rc: [7, 4],
    lc: [7, 4]
  })]
}, {
  keys: () => [keyframe(0, {
    pel: [24, 0, 0],
    sp: [18, 0, 0],
    hd: [-22, 0, 0],
    R: [-34, 26, 0, 24],
    L: [-34, 26, 0, 24],
    rw: [10, 0, 0],
    lw: [10, 0, 0],
    rf: [22, -6],
    lf: [22, -6],
    rc: [0, -12],
    lc: [0, -12]
  }), keyframe(.12, {
    pel: [6, 0, 0],
    sp: [2, 0, 0],
    R: [14, 26, -8, 48],
    L: [14, 26, -8, 48]
  }), keyframe(.24, {
    pel: [-6, 0, 0],
    sp: [-14, 0, 0],
    hd: [-22, 0, 0],
    ...copyLobFingers(),
    R: [92, 22, -6, 60],
    L: [92, 22, -6, 60],
    rc: [7, 4],
    lc: [7, 4]
  })]
}, {
  keys: () => [keyframe(0, {
    pel: [16, -10, -3],
    sp: [12, 6, 2],
    hd: [-16, 8, 0],
    R: [-14, 34, 0, 30],
    L: [-28, 24, 0, 34],
    rw: [20, 0, 0],
    lw: [20, 0, 0],
    rf: [22, -6],
    lf: [22, -6],
    rc: [0, -8],
    lc: [0, -10]
  }), keyframe(.12, {
    pel: [3, -14, -3],
    sp: [0, -10, 2],
    R: [-20, 46, 0, 24],
    L: [26, 20, -14, 54]
  }), keyframe(.24, {
    pel: [-5, -22, -4],
    sp: [-8, -20, 3],
    hd: [-18, 18, 0],
    ...copyLobFingers(),
    R: [-6, 62, 6, 20],
    L: [98, 18, -8, 54],
    rc: [2, -8],
    lc: [8, 5]
  })]
}];
const lobReaches = (catchAt, leftWeight) => [{
  k: 1,
  from: .26,
  to: catchAt + .07,
  at: "ball",
  w: .8
}, ...(leftWeight > 0 ? [{
  k: 0,
  from: .26,
  to: catchAt + .05,
  at: "ball",
  w: leftWeight
}] : [])];
const lobOneGrip = timing => [heldBallKey(.38, "r"), heldBallKey(timing.D, "r")];
const lobTwoGrip = timing => [heldBallKey(.38, "r2"), heldBallKey(timing.D, "r2")];
const lobTransferGrip = transferAt => value => [heldBallKey(.38, "r2"), heldBallKey(transferAt, "r"), heldBallKey(value.D, "r")];
const lobReachAt = timing => timing.C - .145;
const lobOneArms = (timing, reach, extension = [174, 16, 6, 34]) => [keyframe(lobReachAt(timing), {
  R: reach,
  rw: [74, -30, 0],
  rf: [10, -18],
  rc: [14, -9]
}), keyframe(timing.T + .01, {
  R: extension
}), keyframe(timing.C, {
  R: [140, 6, 0, 10],
  rw: [60, 28, 0],
  rc: [8, 9]
}, "hit")];
const lobTwoArms = (timing, reach, extension = [178, 12, 4, 38]) => [keyframe(lobReachAt(timing), bothArms(reach, [74, -28, 0], [16, -10])), keyframe(timing.T + .01, bothArms(extension)), keyframe(timing.C, bothArms([140, 4, 0, 12], [60, 28, 0], [8, 9]), "hit")];

export { lobOneArms, lobOneGrip, lobReachAt, lobReaches, lobStarts, lobTransferGrip, lobTwoArms, lobTwoGrip }
