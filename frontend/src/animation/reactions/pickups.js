// Body motion, transfer, contact and reaction tracks. See issues 067.

import { pickupWindow } from '../../catalog/moves.js'
import { ballArcKey, ballKey, compileBallPath, createChannelClip } from '../poses.js'
import { holdCatchArms } from './catches.js'
import { createScriptedStep } from '../steps.js'
import { motionSmoothstep } from '../../motion/decoder.js'
import { stationaryBlock } from './defense.js'

const pickupBase = {
  hip: [0, -15, 0],
  pel: [32, 0, 0],
  sp: [26, 0, 0],
  hd: [0, 0, 0],
  R: [84, 14, -10, 20],
  L: [78, 22, -10, 24],
  rw: [10, -10, 0],
  lw: [10, -10, 0],
  rf: [10, -22],
  lf: [10, -22]
};
const pickupTime = time => time <= .12 ? time * pickupWindow.grabAt / .12 : pickupWindow.grabAt + (time - .12) * (pickupWindow.dur - pickupWindow.grabAt) / .18;
const alignPickupKeys = tracks => Object.fromEntries(Object.entries(tracks).map(([item, items]) => [item, items.map(([item2, ...item3]) => [pickupTime(item2), ...item3])]));
// Retime pose channels, ball keys, steps and reach intervals together so authored times 0.12 and 0.30 s land on the simulated grab and end at 0.14 and 0.33 s respectively.
const buildLooseBallPickupMove = (variant, poseChannels, ballKeys, options2 = {}) => ({
  clip: createChannelClip(`pickup:${variant}`, pickupWindow.dur, holdCatchArms(alignPickupKeys(poseChannels)), {
    base: pickupBase
  }),
  track: compileBallPath(ballKeys.map(item => ({
    ...item,
    t: pickupTime(item.t)
  }))),
  rise: 10,
  face: "focus",
  ...options2,
  steps: options2.steps?.map(value => ({
    ...value,
    t0: pickupTime(value.t0),
    t1: pickupTime(value.t1)
  })),
  reach: options2.reach?.map(value => ({
    ...value,
    from: pickupTime(value.from),
    to: pickupTime(value.to)
  }))
});
const pickupReach = (hand, weight) => ({
  k: hand,
  from: -.05,
  to: .14,
  at: "ball",
  w: weight
});
const scoopPickup = buildLooseBallPickupMove("scoop", {
  hip: [[0, [0, -15, 0]], [.11, [-3, -26, 4], "out"], [.2, [-2, -18, 2]], [.3, [0, -9, 0]]],
  pel: [[0, [28, -4, -2]], [.11, [36, -18, -9]], [.21, [26, -4, -2]], [.3, [15, 6, 0]]],
  sp: [[0, [24, -6, -4]], [.115, [44, -22, -12]], [.22, [24, -2, 0]], [.3, [10, 8, 0]]],
  hd: [[0, [0, 0, 0]], [.12, [-10, 0, 0]], [.3, [-4, 0, 0]]],
  R: [[0, [84, 20, -6, 22]], [.11, [98, 16, -6, 5], "hit"], [.2, [52, 26, -10, 34]], [.3, [14, 30, -14, 88]]],
  rc: [[0, [0, 0]], [.11, [-6, 12]], [.3, [0, 0]]],
  L: [[0, [10, 44, 0, 44]], [.1, [-34, 74, 0, 22]], [.19, [14, 56, -10, 56]], [.3, [34, 16, -40, 88]]],
  lf: [[0, [12, -20]], [.12, [4, -28]], [.3, [14, -20]]],
  rw: [[0, [-10, -20, 0]], [.11, [-40, -30, 0]], [.2, [-60, -10, 0]], [.3, [10, -20, 0]]]
}, [ballKey(.11, "R", [-5, 7, 27], {
  n: [-.35, -.05, -.9]
}), ballKey(.2, "R", [-15, 33, 35], {
  n: [-.4, -.88, -.25]
}), ballKey(.3, "R", [-16, 53, 22], {
  n: [-.8, -.2, -.45]
})], {
  steps: [createScriptedStep("L", 0, .1, 9, 26, 6, 3), createScriptedStep("R", 0, .12, -10, -5, -8, 3, 16, 0, 0, 20), createScriptedStep("R", .17, .3, -10, 8, -6, 4)],
  onTheRun: .3,
  reach: [pickupReach(1, .95)],
  suits: value => .5 + 2.4 * motionSmoothstep(2, 4.5, value.speed)
});
const patPickup = buildLooseBallPickupMove("pat", {
  hip: [[0, [0, -12, 1]], [.11, [-2, -22, 2], "out"], [.2, [-1, -14, 0]], [.3, [0, -8, 0]]],
  pel: [[0, [32, -8, 0]], [.11, [42, -16, -4]], [.21, [25, 4, 2]], [.3, [13, 10, 0]]],
  sp: [[0, [22, -8, -4]], [.115, [40, -22, -8]], [.22, [18, 4, 3]], [.3, [7, 10, 0]]],
  hd: [[0, [0, 0, 0]], [.12, [-6, 0, 0]], [.3, [6, 0, 0]]],
  R: [[0, [104, 24, -6, 46]], [.11, [92, 14, -8, 6], "hit"], [.19, [80, 26, -10, 40]], [.3, [46, 16, -26, 82]]],
  rw: [[0, [40, -40, 0]], [.11, [70, 24, 0]], [.19, [44, -26, 0]], [.3, [16, -14, 0]]],
  L: [[0, [30, 60, 0, 30]], [.11, [20, 78, 0, 18]], [.2, [62, 34, -14, 46]], [.3, [52, 16, -26, 78]]],
  lf: [[0, [8, -24]], [.3, [12, -22]]]
}, [ballKey(.11, "R", [-8, 7, 28], {
  n: [-.12, .95, .28]
}), ballArcKey(.13, [-8, 6.8, 29]), ballKey(.235, "RL", [-8, 36, 34], {
  n: [-.8, .25, -.5],
  m: [.85, -.3, -.1]
}), ballKey(.3, "RL", [-7, 48, 25], {
  n: [-.9, .1, -.2],
  m: [.85, -.3, -.1]
})], {
  steps: [createScriptedStep("R", 0, .12, -10, 20, -6, 3, 16, 0, 0, 20), createScriptedStep("L", .13, .28, 10, 12, 6, 4, 24)],
  onTheRun: .4,
  reach: [pickupReach(1, .95)],
  suits: (first, second) => (.3 + 1.9 * motionSmoothstep(1.6, 4, first.speed)) * (.7 + .9 * second.quirk("pat")) * (1 - .5 * second.style.heavy)
});
const claimPickup = buildLooseBallPickupMove("claim", {
  hip: [[0, [0, -17, 0]], [.11, [0, -30, 1], "out"], [.2, [0, -20, 0]], [.3, [0, -13, -1]]],
  pel: [[0, [34, 4, 0]], [.11, [40, 6, 0]], [.21, [26, 0, 0]], [.3, [13, -6, 0]]],
  sp: [[0, [30, 0, 0]], [.115, [48, 2, 0]], [.22, [28, 0, 0]], [.3, [10, -8, 0]]],
  hd: [[0, [0, 0, 0]], [.12, [-8, 0, 0]], [.3, [-2, 16, 0]]],
  R: [[0, [86, 16, -10, 20]], [.11, [106, 8, -12, 8], "hit"], [.2, [84, 34, -24, 58]], [.3, [50, 70, -42, 120]]],
  L: [[0, [82, 18, -10, 22]], [.11, [104, 10, -12, 10], "hit"], [.2, [84, 34, -24, 58]], [.3, [50, 70, -42, 120]]],
  rc: [[0, [0, 0]], [.11, [-6, 10]], [.3, [6, 2]]],
  lc: [[0, [0, 0]], [.11, [-6, 10]], [.3, [6, 2]]]
}, [ballKey(.11, "R", [-1, 7, 25], {
  n: [-.75, .2, .4]
}), ballKey(.18, "RL", [0, 30, 28], {
  n: [-.95, 0, 0],
  m: [.95, 0, 0]
}), ballKey(.3, "RL", [0, 68, 17], {
  n: [-1, 0, -.1],
  m: [1, 0, -.1]
})], {
  steps: [createScriptedStep("L", 0, .1, 16, 12, 16, 3), createScriptedStep("R", .02, .12, -16, 9, -16, 3)],
  onTheRun: 0,
  reach: [pickupReach(1, .95), pickupReach(0, .9)],
  face: "grit",
  suits: (first, second) => (.6 + 1.1 * second.style.heavy + 1.1 * first.oppNear) * (.05 + .95 * motionSmoothstep(3.6, 2, first.speed))
});
const dragPickup = buildLooseBallPickupMove("drag", {
  hip: [[0, [-1, -16, 1]], [.11, [-3, -26, 2], "out"], [.2, [-3, -20, -4]], [.3, [-2, -13, -4]]],
  pel: [[0, [34, 6, 0]], [.11, [40, 12, 0]], [.21, [26, -14, 2]], [.3, [19, -28, 3]]],
  sp: [[0, [28, 8, 0]], [.115, [44, 14, -6]], [.22, [28, -10, 0]], [.3, [14, -16, 3]]],
  hd: [[0, [0, 0, 0]], [.12, [-8, 0, 0]], [.3, [0, 16, 0]]],
  R: [[0, [86, 14, -10, 20]], [.11, [98, 8, -10, 8], "hit"], [.2, [34, 26, -10, 54]], [.3, [-16, 34, -12, 84]]],
  rw: [[0, [50, 10, 0]], [.11, [60, 30, 0]], [.21, [60, 20, 0]], [.3, [20, -16, 0]]],
  L: [[0, [70, 34, 0, 40]], [.11, [66, 62, -10, 44]], [.2, [70, 56, -20, 60]], [.3, [66, 44, -30, 80]]],
  lw: [[0, [10, -10, 0]], [.14, [60, -40, 0]], [.3, [60, -30, 0]]]
}, [ballKey(.11, "R", [-9, 7, 25], {
  n: [-.2, .85, .5]
}), ballKey(.2, "R", [-29, 28, 18], {
  n: [-.6, .45, .6]
}), ballKey(.3, "R", [-26, 48, 8], {
  n: [-.85, .1, -.35]
})], {
  steps: [createScriptedStep("L", 0, .1, 18, 8, 14, 3), createScriptedStep("R", .13, .26, -14, -12, -26, 5)],
  onTheRun: 0,
  reach: [pickupReach(1, .95)],
  suits: (first, second) => (.7 + 1.1 * second.quirk("drag") + .9 * first.oppNear) * stationaryBlock(first)
});

export { claimPickup, dragPickup, patPickup, scoopPickup }
