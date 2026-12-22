// Body motion, transfer, contact and reaction tracks. See issues 067.

import { ballKey, compileBallPath, createChannelClip } from '../poses.js'
import { catchWindow } from '../../catalog/moves.js'
import { motionSmoothstep } from '../../motion/decoder.js'
import { createScriptedStep } from '../steps.js'
import { stationaryBlock } from './defense.js'

const closeGrip = {
  n: [-.9, .25, -.4],
  m: [.9, -.1, .1]
};
const highGrip = {
  n: [-.85, 0, -.35],
  m: [.85, 0, -.35]
};
const holdLastKey = keys => keys?.map((first, second) => second < keys.length - 1 ? first : [first[0], first[1], "hold"]);
const holdCatchArms = tracks => ({
  ...tracks,
  R: holdLastKey(tracks.R),
  L: holdLastKey(tracks.L)
});
const catchBase = {
  hip: [0, -8, 0],
  pel: [13, 0, 0],
  sp: [8, 0, 0],
  hd: [0, 0, 0],
  R: [40, 22, -18, 80],
  L: [40, 22, -18, 80],
  rw: [20, -16, 0],
  lw: [20, -16, 0],
  rf: [12, -20],
  lf: [12, -20]
};
// Set hold easing on each arm’s last key, compile the 0.18 s catch separately from the ball track so later ball keys keep their timing, and apply variant overrides last.
const buildCatchMove = (variant, poseChannels, ballKeys, overrides = {}) => ({
  clip: createChannelClip(`catch:${variant}`, catchWindow.dur, holdCatchArms(poseChannels), {
    base: catchBase
  }),
  track: compileBallPath(ballKeys),
  onTheRun: .6,
  rise: 9,
  face: "focus",
  ...overrides
});
const relativeBallHeight = (context, persona) => context.ballY / persona.def.body.height;
const midHeightCatch = (context, persona) => motionSmoothstep(.4, .55, relativeBallHeight(context, persona)) * motionSmoothstep(.92, .8, relativeBallHeight(context, persona));
const idleAffinity = (persona, weights, fallback) => weights[persona.style.idle] ?? fallback;
const giveCatch = buildCatchMove("give", {
  hip: [[0, [0, -6, 3]], [.07, [0, -10, -1], "out"], [.2, [-1, -14, -4]]],
  pel: [[0, [17, 2, 0]], [.08, [11, -6, 0]], [.2, [21, -18, -2]]],
  sp: [[0, [13, 0, 0]], [.09, [16, -5, 0]], [.2, [18, -15, -3]]],
  R: [[0, [62, 14, -16, 40]], [.08, [24, 26, -18, 96]], [.2, [-8, 30, -16, 92]]],
  L: [[0, [62, 14, -16, 40]], [.08, [34, 14, -38, 94]], [.2, [32, -4, -46, 82]]]
}, [ballKey(0, "RL", [0, 66, 31], highGrip), ballKey(.07, "RL", [-3, 59, 21]), ballKey(.2, "RL", [-13, 46, 15], closeGrip)], {
  steps: [createScriptedStep("L", 0, .13, 9, 17, 2, 4)]
});
const ripCatch = buildCatchMove("rip", {
  hip: [[0, [0, -7, 2]], [.06, [3, -9, -1]], [.13, [1, -19, 1]], [.2, [-5, -17, 0]]],
  pel: [[0, [16, 4, 0]], [.06, [15, 16, 4]], [.13, [28, 6, 0]], [.2, [26, -14, -3]]],
  sp: [[0, [10, 4, 0]], [.07, [12, 16, 5]], [.14, [24, 4, 0]], [.2, [21, -14, -4]]],
  R: [[0, [60, 14, -16, 44]], [.07, [50, -8, -30, 80]], [.13, [58, 4, -20, 30]], [.2, [28, 38, -12, 54]]],
  L: [[0, [60, 14, -16, 44]], [.07, [30, 34, -20, 90]], [.13, [58, 4, -20, 34]], [.2, [52, -8, -40, 52]]]
}, [ballKey(0, "RL", [0, 66, 30], highGrip), ballKey(.06, "RL", [9, 60, 22], {
  n: [-.8, .2, -.4],
  m: [.9, .2, -.2]
}), ballKey(.13, "RL", [2, 39, 30], {
  n: [-.8, .5, -.1],
  m: [.8, .5, -.1]
}), ballKey(.2, "RL", [-15, 45, 21], {
  n: [-.85, .3, -.4],
  m: [.9, 0, .1]
})], {
  steps: [createScriptedStep("R", .05, .18, -17, 5, -8, 4)],
  suits: (first, second) => midHeightCatch(first, second) * (.35 + .8 * second.quirk("rip") + 1.1 * first.oppNear) * stationaryBlock(first)
});
const chinCatch = buildCatchMove("chin", {
  hip: [[0, [0, -1, 2]], [.07, [0, -2, 0]], [.2, [0, -13, -2]]],
  pel: [[0, [4, 0, 0]], [.08, [1, 0, 0]], [.2, [13, 4, 0]]],
  sp: [[0, [-5, 0, 0]], [.09, [-4, 0, 0]], [.2, [7, 6, 0]]],
  hd: [[0, [-10, 0, 0]], [.2, [0, -14, 0]]],
  R: [[0, [140, 14, -10, 34]], [.09, [92, 46, -20, 98]], [.2, [42, 74, -44, 122]]],
  L: [[0, [140, 14, -10, 34]], [.09, [92, 46, -20, 98]], [.2, [42, 74, -44, 122]]],
  rc: [[0, [14, 4]], [.2, [6, 2]]],
  lc: [[0, [14, 4]], [.2, [6, 2]]]
}, [ballKey(0, "RL", [0, 96, 23], {
  n: [-.8, -.2, -.5],
  m: [.8, -.2, -.5]
}), ballKey(.07, "RL", [0, 88, 20]), ballKey(.2, "RL", [0, 63, 25], {
  n: [-1, 0, -.1],
  m: [1, 0, -.1]
})], {
  steps: [createScriptedStep("L", .05, .19, 15, 5, 8, 6), createScriptedStep("R", .06, .2, -15, 3, -8, 6)],
  face: "grit",
  suits: (first, second) => (.2 + .9 * second.style.heavy) * midHeightCatch(first, second) + 3.2 * motionSmoothstep(.8, .95, relativeBallHeight(first, second))
});
const pluckCatch = buildCatchMove("pluck", {
  hip: [[0, [-6, -7, 2]], [.07, [-8, -9, -1], "out"], [.2, [-3, -11, -2]]],
  pel: [[0, [10, -8, -7]], [.07, [7, -22, -8]], [.2, [14, -22, -3]]],
  sp: [[0, [6, -6, -10]], [.08, [0, -24, -10]], [.2, [9, -20, -3]]],
  R: [[0, [62, 64, -10, 20]], [.08, [26, 70, -8, 76]], [.2, [0, 44, -14, 104]]],
  rw: [[0, [40, -50, 0]], [.08, [30, -40, 0]], [.2, [20, -20, 0]]],
  L: [[0, [24, 54, 0, 34]], [.09, [38, 72, 0, 42]], [.2, [46, 30, -26, 80]]],
  rc: [[0, [6, 8]], [.1, [4, -6]], [.2, [0, 0]]]
}, [ballKey(0, "R", [-36, 74, 20], {
  n: [-.6, 0, -.8]
}), ballKey(.07, "R", [-34, 71, 8]), ballKey(.14, "R", [-23, 62, 11], {
  n: [-.7, 0, -.7]
}), ballKey(.2, "RL", [-16, 57, 15], closeGrip)], {
  face: "smug",
  suits: (first, second) => .1 + (.4 + 2.4 * motionSmoothstep(.18, .5, -first.ballX) + .5 * second.quirk("pluck")) * motionSmoothstep(.45, .6, relativeBallHeight(first, second))
});
const crossCatch = buildCatchMove("cross", {
  hip: [[0, [6, -7, 2]], [.07, [8, -9, -1], "out"], [.2, [1, -11, -2]]],
  pel: [[0, [10, 8, 7]], [.07, [7, 22, 8]], [.2, [15, 8, 2]]],
  sp: [[0, [6, 6, 10]], [.08, [0, 24, 10]], [.2, [10, 6, 2]]],
  L: [[0, [62, 64, -10, 20]], [.08, [28, 66, -10, 80]], [.2, [30, 24, -30, 100]]],
  lw: [[0, [40, -50, 0]], [.08, [30, -40, 0]], [.2, [20, -20, 0]]],
  R: [[0, [24, 54, 0, 34]], [.09, [30, 64, 0, 50]], [.2, [24, 34, -20, 96]]],
  lc: [[0, [6, 8]], [.1, [4, -6]], [.2, [0, 0]]]
}, [ballKey(0, "L", [36, 74, 20], {
  m: [.6, 0, -.8]
}), ballKey(.07, "L", [33, 71, 9]), ballKey(.14, "L", [18, 63, 14], {
  m: [.75, 0, -.6]
}), ballKey(.2, "RL", [3, 58, 18], closeGrip)], {
  suits: (first, second) => .05 + (.15 + 2.6 * motionSmoothstep(.18, .5, first.ballX)) * motionSmoothstep(.45, .6, relativeBallHeight(first, second))
});
const shinsCatch = buildCatchMove("shins", {
  hip: [[0, [0, -20, 3]], [.08, [0, -24, 0], "out"], [.2, [0, -14, -2]]],
  pel: [[0, [32, 0, 0]], [.08, [34, 2, 0]], [.2, [22, -8, 0]]],
  sp: [[0, [32, 0, 0]], [.09, [36, 0, 0]], [.2, [18, -8, 0]]],
  hd: [[0, [10, 0, 0]], [.2, [-6, 0, 0]]],
  R: [[0, [84, 8, -10, 14]], [.09, [66, 12, -14, 34]], [.2, [22, 28, -16, 88]]],
  L: [[0, [84, 8, -10, 14]], [.09, [66, 10, -20, 38]], [.2, [38, 12, -40, 90]]],
  rw: [[0, [-40, -20, 0]], [.2, [10, -16, 0]]],
  lw: [[0, [-40, -20, 0]], [.2, [10, -16, 0]]]
}, [ballKey(0, "RL", [0, 30, 30], {
  n: [-.5, -.8, -.2],
  m: [.5, -.8, -.2]
}), ballKey(.08, "RL", [-1, 28, 24]), ballKey(.2, "RL", [-7, 48, 21], closeGrip)], {
  steps: [createScriptedStep("L", 0, .12, 12, 16, 6, 3)],
  suits: (first, second) => 3.6 * motionSmoothstep(.5, .34, relativeBallHeight(first, second))
});
const hopCatch = buildCatchMove("hop", {
  hip: [[0, [0, -7, 1]], [.07, [0, -1, 1]], [.15, [-1, -11, 0]], [.2, [-1, -17, -1]]],
  pel: [[0, [12, 0, 0]], [.08, [4, 6, 0]], [.2, [27, -14, 0]]],
  sp: [[0, [8, 0, 0]], [.09, [3, 6, 0]], [.2, [21, -15, 0]]],
  R: [[0, [62, 18, -16, 46]], [.08, [48, 44, -20, 90]], [.2, [10, 40, -14, 84]]],
  L: [[0, [62, 18, -16, 46]], [.08, [48, 44, -20, 90]], [.2, [36, 18, -44, 78]]]
}, [ballKey(0, "RL", [0, 69, 30], highGrip), ballKey(.08, "RL", [0, 72, 21]), ballKey(.2, "RL", [-13, 48, 18], closeGrip)], {
  steps: [createScriptedStep("L", .01, .16, 18, 13, 12, 9), createScriptedStep("R", .03, .18, -18, -4, -14, 9)],
  suits: (first, second) => midHeightCatch(first, second) * idleAffinity(second, {
    bounce: 1.9,
    loose: 1.1,
    proud: .9,
    stoic: .2,
    cool: .4
  }, .7) * stationaryBlock(first)
});
const slapCatch = buildCatchMove("slap", {
  hip: [[0, [0, -6, 2]], [.05, [1, -11, 0], "out"], [.12, [2, -8, -1]], [.2, [2, -8, -1]]],
  pel: [[0, [14, -10, 0]], [.06, [16, 6, 3]], [.2, [10, 14, 5]]],
  sp: [[0, [10, -10, 0]], [.07, [14, 8, 4]], [.2, [5, 14, 6]]],
  hd: [[0, [0, 0, 0]], [.2, [-6, 0, -4]]],
  R: [[0, [40, 30, -10, 60]], [.06, [34, 20, -20, 84]], [.2, [14, 24, -20, 92]]],
  rw: [[0, [-60, -20, 0]], [.2, [-60, -10, 0]]],
  L: [[0, [96, 44, -20, 60]], [.06, [58, 44, -44, 84]], [.2, [52, 48, -48, 92]]],
  lw: [[0, [70, -30, 0]], [.2, [70, -10, 0]]],
  lc: [[0, [12, 0]], [.06, [2, 4]], [.2, [4, 2]]]
}, [ballKey(0, "RL", [0, 66, 29], {
  n: [-.3, -.9, -.2],
  m: [.2, .9, -.3]
}), ballKey(.06, "RL", [-1, 56, 23]), ballKey(.2, "RL", [-6, 57, 19], {
  n: [-.7, -.6, -.2],
  m: [.6, .7, 0]
})], {
  suits: (first, second) => midHeightCatch(first, second) * (.25 + 1.2 * second.quirk("slap")) * (1 - .7 * first.oppNear)
});
const hideCatch = buildCatchMove("hide", {
  hip: [[0, [0, -7, 1]], [.08, [-2, -11, -2]], [.2, [-4, -15, -4]]],
  pel: [[0, [14, 0, 0]], [.08, [14, -18, 2]], [.2, [18, -44, 4]]],
  sp: [[0, [10, 0, 0]], [.09, [12, -14, 2]], [.2, [16, -24, 4]]],
  hd: [[0, [0, 0, 0]], [.2, [0, 14, 0]]],
  R: [[0, [62, 18, -16, 46]], [.09, [10, 34, -16, 96]], [.2, [-34, 36, -10, 74]]],
  L: [[0, [62, 18, -16, 46]], [.09, [50, 14, -40, 80]], [.15, [62, 34, -30, 82]], [.2, [66, 48, -30, 88]]]
}, [ballKey(0, "RL", [0, 66, 30], highGrip), ballKey(.08, "RL", [-11, 60, 17]), ballKey(.13, "R", [-19, 54, 9], {
  n: [-.8, .1, -.5]
}), ballKey(.2, "R", [-27, 49, 0], {
  n: [-.6, .1, -.8]
})], {
  steps: [createScriptedStep("R", .03, .17, -13, -13, -30, 4)],
  suits: (first, second) => midHeightCatch(first, second) * (.1 + 2.2 * first.oppNear * motionSmoothstep(.6, -.2, first.oppSide)) * stationaryBlock(first)
});
const strideCatch = right => {
  const value = right ? 1 : -1;
  return buildCatchMove(right ? "stride" : "stride-", {
    hip: [[0, [0, -6, 1]], [.08, [0, -9, 0]], [.2, [0, -7, 0]]],
    pel: [[0, [16, -3 * value, 0]], [.2, [14, 6 * value, 0]]],
    sp: [[0, [12, -5 * value, 0]], [.09, [12, 5 * value, 2 * value]], [.2, [7, 13 * value, 4 * value]]],
    R: right ? [[0, [62, 18, -16, 46]], [.09, [50, 8, -26, 80]], [.2, [46, -4, -36, 86]]] : [[0, [62, 18, -16, 46]], [.09, [12, 34, -14, 92]], [.2, [-10, 40, -8, 86]]],
    L: right ? [[0, [62, 18, -16, 46]], [.09, [18, 32, -16, 92]], [.2, [-6, 40, -10, 88]]] : [[0, [62, 18, -16, 46]], [.09, [48, 14, -30, 76]], [.2, [46, 8, -40, 74]]]
  }, right ? [ballKey(0, "RL", [0, 66, 31], highGrip), ballKey(.07, "RL", [6, 62, 21]), ballKey(.2, "RL", [8, 57, 25], {
    n: [-.85, 0, .1],
    m: [.9, .2, -.3]
  })] : [ballKey(0, "RL", [0, 66, 31], highGrip), ballKey(.07, "RL", [-8, 62, 22]), ballKey(.2, "RL", [-19, 55, 15], closeGrip)], {
    suits: (first, second) => midHeightCatch(first, second) * 2.2 * motionSmoothstep(1.6, 3.2, first.speed) * (right ? .6 + .4 * motionSmoothstep(-.1, .3, first.ballX) : 1)
  });
};
const authoredCatches = [giveCatch, ripCatch, chinCatch, pluckCatch, crossCatch, shinsCatch, hopCatch, slapCatch, hideCatch, strideCatch(false), strideCatch(true)];

export { authoredCatches, holdCatchArms }
