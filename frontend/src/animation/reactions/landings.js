// Body motion, transfer, contact and reaction tracks. See issues 067.

import { createChannelClip } from '../poses.js'
import { landingWindow } from '../../catalog/moves.js'

const buildLandingMove = (name, tracks, options2 = {}) => ({
  clip: createChannelClip(`land:${name}`, landingWindow.dur, tracks, {
    base: {
      hip: [0, -7, 0],
      pel: [14, 2, 0],
      sp: [9, 0, 0],
      hd: [0, 0, 0],
      R: [30, 48, 0, 48],
      L: [32, 50, 0, 46]
    }
  }),
  onTheRun: .6,
  rise: 9,
  ...options2
});
const softLanding = buildLandingMove("soft", {
  hip: [[0, [0, -7, 0]], [.07, [0, -11, -1], "out"], [.16, [0, -7, 0]]],
  pel: [[0, [14, 2, 0]], [.07, [19, 2, 0]], [.16, [12, 0, 0]]],
  sp: [[0, [9, 0, 0]], [.08, [14, 0, 0]], [.16, [8, 0, 0]]],
  R: [[0, [30, 48, 0, 48]], [.08, [24, 56, 0, 40]], [.16, [18, 34, 0, 44]]],
  L: [[0, [32, 50, 0, 46]], [.08, [28, 58, 0, 38]], [.16, [22, 32, 0, 44]]]
});
const heavyLanding = buildLandingMove("heavy", {
  hip: [[0, [0, -9, 0]], [.08, [0, -17, -3], "out"], [.16, [0, -13, -2]]],
  pel: [[0, [16, 0, 0]], [.08, [28, 0, 0]], [.16, [24, 0, 0]]],
  sp: [[0, [8, 0, 0]], [.09, [20, 0, 0]], [.16, [17, 0, 0]]],
  R: [[0, [34, 60, 0, 40]], [.09, [16, 72, 0, 32]], [.16, [14, 52, 0, 44]]],
  L: [[0, [34, 60, 0, 40]], [.09, [18, 74, 0, 30]], [.16, [16, 54, 0, 42]]]
}, {
  suits: (first, second) => .4 + 1.6 * second.style.heavy
});
const swirlLanding = buildLandingMove("swirl", {
  hip: [[0, [0, -6, 0]], [.08, [3, -10, -1], "out"], [.16, [2, -8, 0]]],
  pel: [[0, [10, 10, 2]], [.08, [14, 22, 5]], [.16, [12, 16, 3]]],
  sp: [[0, [6, -6, -2]], [.09, [8, -14, -4]], [.16, [7, -8, -2]]],
  R: [[0, [70, 60, 0, 40]], [.09, [52, 74, 0, 34]], [.16, [34, 50, 0, 44]]],
  L: [[0, [10, 40, 0, 50]], [.09, [-14, 46, 0, 44]], [.16, [-6, 34, 0, 46]]]
}, {
  suits: (first, second) => .3 + .9 * second.quirk("swirl")
});

export { heavyLanding, softLanding, swirlLanding }
