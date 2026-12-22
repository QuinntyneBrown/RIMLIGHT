// Body motion, transfer, contact and reaction tracks. See issues 067.

import { standingBlock, stealWindow } from '../../catalog/moves.js'
import { ballKey, compileBallPath, createChannelClip } from '../poses.js'
import { createScriptedStep } from '../steps.js'
import { buildHandReachWindow } from '../reach.js'
import { motionSmoothstep } from '../../motion/decoder.js'
import { stealMoves } from './steals.js'
import { recordedBlocks } from './blocks.js'
import { shoveMoves } from './shoves.js'

const snatchTail = .55;
const snatchDuration = stealWindow.dur + snatchTail;
const snatchBallKeys = [ballKey(.08, "R", [-6, 24, 62], {
  n: [-.2, .9, .3]
}), ballKey(.18, "R", [-12, 30, 58], {
  n: [-.2, .95, .2]
}), ballKey(.3, "R", [-20, 112, 22], {
  n: [0, 1, 0]
}), ballKey(.37, "R", [-18, 122, 8], {
  n: [0, 1, 0]
}), ballKey(.42, "R", [-20, 108, 12], {
  n: [-.2, .9, 0]
})];
const snatchClip = createChannelClip("steal:snatch", snatchDuration, {
  hip: [[0, [0, -14, 0]], [.13, [-3, -30, 14]], [.2, [-2, -30, 17]], [.3, [0, -9, 13], "whip"], [.4, [0, -2, 10]], [.56, [0, -4, 6]], [snatchDuration, [0, -9, 0]]],
  pel: [[0, [26, -8, 0]], [.06, [33, -20, 2]], [.14, [43, -2, -10]], [.22, [36, 26, -9]], [.3, [10, 34, 0], "whip"], [.42, [2, 20, 2]], [.62, [8, 8, 0]], [snatchDuration, [16, 2, 0]]],
  sp: [[0, [12, -8, 0]], [.07, [17, -22, -3]], [.14, [22, 2, -13]], [.22, [19, 24, -11]], [.3, [-6, 30, 6], "whip"], [.42, [-8, 16, 8]], [.62, [2, 6, 2]], [snatchDuration, [8, 0, 0]]],
  hd: [[0, [-8, 0, 0]], [.12, [-34, 0, 0]], [.22, [-26, -10, 0]], [.34, [-24, -14, 0]], [.6, [-10, 0, 0]], [snatchDuration, [-8, 0, 0]]],
  R: [[0, [30, 50, 0, 40]], [.05, [18, 84, 6, 30]], [.12, [76, 44, 0, 6]], [.19, [112, -4, -6, 5]], [.3, [166, 14, 8, 8], "whip"], [.4, [170, 12, 8, 6]], [.56, [118, 40, 10, 60]], [snatchDuration, [40, 34, 0, 62]]],
  rw: [[0, [0, -10, 0]], [.05, [-40, -24, 0]], [.12, [-76, 20, 0], "hit"], [.3, [-50, 44, 0]], [.5, [0, 10, 0]], [snatchDuration, [10, 0, 0]]],
  rf: [[0, [14, -18]], [.06, [2, -34]], [.15, [24, -6]], [.34, [10, -24]], [.6, [60, 20]], [snatchDuration, [20, -10]]],
  rc: [[0, [0, 0]], [.12, [-4, 18]], [.3, [20, 4]], [.6, [4, 0]], [snatchDuration, [0, 0]]],
  L: [[0, [30, 44, 8, 50]], [.15, [-16, 82, 0, 20]], [.23, [-46, 78, 0, 12]], [.32, [-20, 74, 0, 34]], [.44, [4, 52, 0, 60]], [.62, [16, 34, 0, 84]], [snatchDuration, [30, 40, 8, 54]]],
  lw: [[0, [16, 0, 0]], [.16, [50, -40, 0]], [.4, [10, 0, 0]]],
  lf: [[0, [16, -14]], [.13, [4, -32]], [.44, [70, 24]], [.7, [50, 10]], [snatchDuration, [18, -12]]]
}, {
  lag: .4
});
const snatchMove = {
  clip: Object.assign(snatchClip, {
    dur: stealWindow.dur
  }),
  tail: snatchTail,
  planted: true,
  sets: 12,
  track: compileBallPath(snatchBallKeys),
  handover: .4,
  beats: [.1],
  rise: 6,
  live: .2,
  vary: {
    pose: .4,
    time: .2,
    feet: .4
  },
  steps: [createScriptedStep("R", 0, .115, -9, 62, -6, 4, 10), createScriptedStep("L", .24, .42, 11, 22, 10, 6, 26), createScriptedStep("R", .5, .68, -11, 26, -6, 4, 20)],
  reach: buildHandReachWindow(1, .02, .28, "ball", .94, .1, .09),
  face: [[0, "grit"], [.26, "shout"], [.7, "grit"]],
  suits: value => 9 * motionSmoothstep(.45, .8, value.fire) * (1 - .5 * motionSmoothstep(4, 7, value.speed))
};
const blockHipKeys = (lateral, depth, unused, settleDepth = 3) => [[0, [0, -15 * .8, -1]], [.045, [lateral * .2, -15, -1], "out"], [standingBlock.liftoff, [lateral * .4, -15 * .4, 0]], [.175, [lateral * .7, 2.5, depth * .6]], [standingBlock.apex, [lateral, .5, depth]], [.56, [lateral * .7, 0, depth * .6]], [standingBlock.land, [lateral * .3, 0, 0]], [.78, [0, -settleDepth, -1]], [.86, [0, -settleDepth, -1]]];
const blockFingerKeys = [[0, [0, 0]], [.12, [40, 0]], [.5, [30, 0]], [.63, [12, 0]], [.7, [2, 0]], [.86, [0, 0]]];
const blockGatherTrack = [ballKey(.64, "RL", [-5, 72, 27], {
  n: [-.9, .1, -.2],
  m: [.9, .1, -.2]
}), ballKey(.73, "RL", [-8, 60, 23]), ballKey(.86, "RL", [-8, 54, 16])];
const swatBallTrack = [ballKey(.1, "R", [-13, 126, 10], {
  n: [-.1, -.85, -.5]
}), ballKey(.44, "R", [-13, 122, 14]), ...blockGatherTrack];
const authoredBlock = (name, tracks, options2) => ({
  clip: createChannelClip(`block:${name}`, standingBlock.dur, {
    la: blockFingerKeys,
    ra: blockFingerKeys,
    ...tracks
  }, {
    base: {
      hd: [-8, 0, 0]
    }
  }),
  rise: 7,
  face: "grit",
  ...options2
});
const swatMove = authoredBlock("swat", {
  hip: blockHipKeys(0, 1, 15, 2),
  pel: [[0, [18, -8, 0]], [.05, [21, -12, 0], "out"], [.12, [4, -8, 0]], [.24, [-5, 6, 3]], [.36, [-6, 22, 5]], [.46, [7, 24, 4], "whip"], [.58, [8, 20, 1]], [.7, [15, 22, 0]], [.86, [12, 14, 0]]],
  sp: [[0, [8, -4, 0]], [.06, [12, -10, 0], "out"], [.15, [-2, -16, 3]], [.29, [-15, -20, 9]], [.4, [-6, 8, 11]], [.49, [15, 24, 4], "whip"], [.6, [12, 22, 0]], [.72, [12, 20, -2]], [.86, [6, 12, 0]]],
  R: [[0, [42, 28, 0, 62]], [.05, [28, 26, 0, 70], "out"], [.15, [84, 28, 6, 88]], [.26, [150, 34, 16, 92]], [.38, [176, 12, 8, 6], "whip"], [.49, [132, -10, -4, 6], "whip"], [.58, [76, -24, -16, 14]], [.7, [28, -20, -26, 34]], [.86, [6, -4, -20, 46]]],
  rw: [[0, [10, 0, 0]], [.24, [80, -54, 0]], [.37, [86, -44, 0]], [.44, [88, 46, 0], "hit"], [.6, [70, 20, 0]], [.76, [20, 0, 0]]],
  rf: [[0, [18, -12]], [.2, [2, -34]], [.5, [6, -26]], [.76, [20, -10]]],
  rc: [[0, [0, 0]], [.24, [12, -8]], [.38, [22, 4]], [.5, [6, 14]], [.7, [0, 0]]],
  L: [[0, [40, 30, 0, 58]], [.055, [24, 32, 0, 56], "out"], [.18, [104, 34, 0, 42]], [.3, [92, 60, 0, 30]], [.42, [14, 74, 6, 40]], [.52, [-26, 58, 10, 52]], [.7, [-26, 66, 6, 26]], [.86, [-8, 52, 4, 34]]],
  lw: [[0, [16, 0, 0]], [.3, [60, -20, 0]], [.5, [20, 10, 0]]],
  lf: [[0, [18, -12]], [.25, [6, -26]], [.5, [44, 4]], [.76, [20, -8]]],
  ll: [[0, [30, 8, 6, 50]], [.12, [-4, 5, 4, 10]], [.24, [-18, 6, 4, 30]], [.36, [-26, 9, 4, 66]], [.47, [16, 11, 4, 42], "whip"], [.58, [26, 9, 6, 18]], [.68, [24, 9, 8, 14]], [.86, [16, 8, 6, 30]]],
  rl: [[0, [30, 8, 6, 50]], [.12, [10, 4, 4, 22]], [.25, [40, 6, 4, 78]], [.37, [20, 8, 4, 84]], [.49, [20, 8, 4, 66]], [.6, [12, 8, 6, 54]], [.7, [24, 8, 6, 44]], [.86, [22, 8, 6, 26]]]
}, {
  track: compileBallPath(swatBallTrack),
  steps: [createScriptedStep("R", .5, .81, -12, 15, -8, 5, 18)],
  reach: buildHandReachWindow(1, .16, .55, "ball", .88),
  suits: () => 0
});
const stationaryBlock = context => 1 - motionSmoothstep(1.6, 3, context.speed);
const stealPool = value => [...stealMoves, snatchMove];
const blockPool = value => [swatMove, ...recordedBlocks];
const shovePool = value => shoveMoves;

export { blockPool, shovePool, stationaryBlock, stealPool }
