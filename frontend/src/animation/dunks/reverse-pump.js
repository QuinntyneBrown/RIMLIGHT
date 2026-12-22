// Body motion, transfer, contact and reaction tracks. See issues 067.

import { keyframe, unchangedChannel } from '../../motion/decoder.js'
import { bothArms, contactKeys, gatherToSwing, gatherToWindup, leadLeftKnee, leadRightKnee, leftStride, noKeyframes, oppositeLegTrack, rightStride, splitKick, trailLeftLeg, tuckBothLegs } from './keys.js'
import { byFinishStyle } from './style.js'

const turningReverse = timing => [keyframe(gatherToSwing(timing, .35), {
  pel: [6, 60, 5]
}), keyframe(gatherToSwing(timing, .8), {
  pel: [2, 124, 3]
}), keyframe(timing.C - .05, {
  pel: [-8, 168, 0]
}), keyframe(timing.C + .01, {
  pel: [-14, 182, 0]
}), keyframe(gatherToSwing(timing, .4), {
  sp: [16, 14, 2],
  look: .6
}), keyframe(timing.S - .02, {
  sp: [2, 6, 0],
  look: .15,
  hd: [-20, 0, 0]
}), keyframe(timing.C - .01, {
  sp: [-26, 0, 0],
  hd: [-30, 0, 0]
}), keyframe(timing.C + .05, {
  sp: [-20, 0, 0]
}), keyframe(gatherToWindup(timing, .45), bothArms([76, 12, -26, 98], [40, -14, 0])), ...contactKeys(timing, bothArms([116, 14, -14, 88], [60, -24, 0]), [172, 12, 0, 34], bothArms([198, 10, 6, 14], [70, 34, 0], [14, -8]), true)];
const tuckedReverse = timing => [keyframe(gatherToSwing(timing, .35), {
  pel: [16, 52, 0]
}), keyframe(gatherToSwing(timing, .8), {
  pel: [18, 122, 0]
}), keyframe(timing.C - .05, {
  pel: [0, 168, 0]
}), keyframe(timing.C + .01, {
  pel: [-10, 182, 0]
}), keyframe(gatherToSwing(timing, .45), {
  sp: [34, 12, 0],
  look: .3,
  hd: [14, 0, 0]
}), keyframe(timing.S, {
  sp: [28, 4, 0],
  look: 0,
  hd: [4, 0, 0]
}), keyframe(timing.C - .01, {
  sp: [-20, 0, 0],
  hd: [-32, 0, 0]
}), keyframe(timing.C + .05, {
  sp: [-14, 0, 0]
}), keyframe(gatherToWindup(timing, .5), bothArms([58, 8, -34, 112], [30, -10, 0])), ...contactKeys(timing, bothArms([92, 10, -26, 108], [50, -20, 0]), [168, 12, 0, 40], bothArms([196, 10, 6, 14], [70, 36, 0], [14, -8]), true)];
const counterReverse = timing => [keyframe(gatherToSwing(timing, .35), {
  pel: [0, -64, -6]
}), keyframe(gatherToSwing(timing, .8), {
  pel: [-6, -132, -5]
}), keyframe(timing.C - .05, {
  pel: [-14, -170, -1]
}), keyframe(timing.C + .01, {
  pel: [-18, -182, 0]
}), keyframe(gatherToSwing(timing, .4), {
  sp: [-4, -20, -4],
  look: .6
}), keyframe(timing.S - .02, {
  sp: [-16, -10, -6],
  look: .15,
  hd: [-20, -10, 0]
}), keyframe(timing.C - .01, {
  sp: [-28, 0, 0],
  hd: [-32, 0, 0]
}), keyframe(timing.C + .05, {
  sp: [-20, 0, 0]
}), keyframe(gatherToWindup(timing, .5), bothArms([148, 16, -6, 44], [70, -24, 0])), keyframe(timing.S, bothArms([176, 18, 2, 24], [76, -30, 0], [14, -4])), keyframe(timing.C, bothArms([200, 10, 6, 12], [70, 36, 0], [14, -10]), "hit")];
const reverseRecipes = persona => [{
  g: 0,
  main: turningReverse,
  turn: 180,
  legs: byFinishStyle(persona, {
    mass: splitKick,
    spring: leftStride,
    quiet: tuckBothLegs,
    show: leftStride
  })
}, {
  g: 1,
  main: tuckedReverse,
  turn: 180,
  legs: leadLeftKnee
}, {
  g: 2,
  main: counterReverse,
  turn: -180,
  legs: oppositeLegTrack(byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: trailLeftLeg,
    quiet: rightStride,
    show: rightStride
  }))
}];
const lowPump = timing => [keyframe(.31, {
  pel: [-6, 0, 0]
}), keyframe(.43, {
  hip: [0, 4, -2],
  pel: [20, 0, 0]
}), keyframe(timing.S + .02, {
  hip: [0, 0, unchangedChannel],
  pel: [-10, 0, 0]
}), keyframe(timing.C - .03, {
  pel: [8, 0, 0]
}), keyframe(timing.C + .03, {
  pel: [14, 0, 0]
}), keyframe(.32, {
  sp: [-10, 0, 0]
}), keyframe(.46, {
  sp: [30, 0, 0],
  hd: [-12, 0, 0]
}), keyframe(timing.S + .04, {
  sp: [-16, 0, 0]
}), keyframe(timing.C, {
  sp: [18, 0, 0]
}), keyframe(timing.C + .05, {
  sp: [24, 0, 0]
}), keyframe(.3, bothArms([116, 12, -2, 66], [76, -24, 0], [10, 4])), keyframe(.45, bothArms([62, 9, -18, 62], [44, -12, 0], [0, 10])), keyframe(timing.C - .115, bothArms([142, 17, 0, 92], [80, -34, 0], [14, 0])), keyframe(timing.T, bothArms([170, 12, 0, 50])), keyframe(timing.C, bothArms([144, 4, 0, 14], [60, 28, 0], [8, 6]), "hit"), keyframe(.32, {
  ll: [-14, 6, 4, 18],
  la: [44, 0]
}), keyframe(.34, {
  rl: [56, 6, 4, 60],
  ra: [36, 0]
}), keyframe(.44, {
  ll: [108, 9, 4, 14]
}, "out"), keyframe(.455, {
  rl: [114, 10, 4, 14]
}, "out"), keyframe(timing.S + .04, {
  ll: [-16, 9, 4, 44]
}), keyframe(timing.S + .055, {
  rl: [-4, 9, 4, 54]
}), keyframe(timing.C + .01, {
  ll: [30, 12, 4, 44],
  rl: [38, 14, 4, 54],
  la: [30, 0],
  ra: [28, 0]
})];
const highPump = timing => [keyframe(.31, {
  pel: [-4, 0, 0]
}), keyframe(.43, {
  hip: [0, 6, -1],
  pel: [14, 0, 0]
}), keyframe(timing.S + .02, {
  hip: [0, 1, unchangedChannel],
  pel: [-10, 0, 0]
}), keyframe(timing.C - .03, {
  pel: [8, 0, 0]
}), keyframe(timing.C + .03, {
  pel: [16, 0, 0]
}), keyframe(.32, {
  sp: [-8, 0, 0]
}), keyframe(.46, {
  sp: [32, 0, 0],
  hd: [5, 0, 0],
  look: .3
}), keyframe(timing.S + .04, {
  sp: [-20, 0, 0],
  look: 1
}), keyframe(timing.C, {
  sp: [20, 0, 0]
}), keyframe(timing.C + .05, {
  sp: [28, 0, 0]
}), keyframe(.3, bothArms([110, 16, -2, 74], [76, -24, 0], [10, 4])), keyframe(.45, bothArms([44, 4, -15, 52], [36, -20, 0], [-4, 14])), keyframe(timing.C - .115, bothArms([138, 22, 3, 96], [80, -30, 0], [14, -4])), keyframe(timing.T, bothArms([170, 14, 2, 54])), keyframe(timing.C, bothArms([142, 4, 0, 14], [60, 28, 0], [8, 6]), "hit"), keyframe(.33, {
  ll: [44, 26, 18, 84],
  rl: [50, 26, 18, 88]
}), keyframe(.43, {
  ll: [84, 48, 30, 116],
  la: [16, 0]
}, "out"), keyframe(.45, {
  rl: [80, 50, 30, 112],
  ra: [16, 0]
}, "out"), keyframe(timing.S + .02, {
  ll: [38, 34, 20, 104],
  rl: [32, 36, 20, 100]
}), keyframe(timing.C + .02, {
  ll: [76, 36, 18, 84],
  rl: [70, 38, 18, 76],
  la: [0, 0],
  ra: [0, 0]
})];
const twistedPump = timing => [keyframe(.32, {
  pel: [0, -10, -4]
}), keyframe(.44, {
  hip: [-2, 3, 0],
  pel: [6, 24, 14]
}), keyframe(timing.S + .02, {
  hip: [1, 1, unchangedChannel],
  pel: [-10, -18, -6]
}), keyframe(timing.C - .03, {
  pel: [6, 4, 0]
}), keyframe(timing.C + .03, {
  pel: [12, 10, 2]
}), keyframe(.33, {
  sp: [-6, -12, -2]
}), keyframe(.46, {
  sp: [18, 32, 17]
}), keyframe(timing.S + .04, {
  sp: [-14, -26, -14]
}), keyframe(timing.C, {
  sp: [16, 8, 2]
}), keyframe(timing.C + .05, {
  sp: [22, 14, 2]
}), keyframe(.3, bothArms([112, 14, -5, 70], [76, -24, 0], [10, 4])), keyframe(.45, {
  R: [60, -22, -36, 62],
  L: [36, 24, -4, 68],
  rw: [50, -10, 0],
  lw: [30, 0, 0],
  rc: [0, 14],
  lc: [0, -6]
}), keyframe(timing.C - .115, {
  R: [142, 32, 10, 94],
  rw: [80, -30, 0],
  rc: [14, -4],
  L: [136, -6, -28, 86],
  lw: [60, -20, 0],
  lc: [14, 8]
}), keyframe(timing.T, {
  R: [170, 16, 2, 50],
  L: [166, 6, -6, 48]
}), keyframe(timing.C, bothArms([144, 4, 0, 14], [60, 28, 0], [8, 6]), "hit"), keyframe(.35, {
  ll: [60, 8, 4, 84],
  rl: [20, 12, 4, 50]
}), keyframe(.45, {
  ll: [40, -20, 0, 60],
  la: [30, 0]
}, "out"), keyframe(.47, {
  rl: [26, 50, 10, 40],
  ra: [36, 0]
}, "out"), keyframe(timing.S + .04, {
  ll: [-10, 16, 4, 70],
  rl: [30, 10, 4, 86]
}), keyframe(timing.C + .02, {
  ll: [50, 14, 4, 76],
  rl: [24, 14, 4, 48],
  la: [16, 0],
  ra: [28, 0]
})];
const pumpRecipes = persona => [{
  g: 0,
  main: lowPump,
  legs: noKeyframes,
  rim: {
    over: .36
  }
}, {
  g: 1,
  main: highPump,
  legs: noKeyframes,
  rim: {
    over: .36
  }
}, {
  g: 2,
  main: byFinishStyle(persona, {
    mass: lowPump,
    spring: twistedPump,
    quiet: twistedPump,
    show: twistedPump
  }),
  legs: noKeyframes,
  rim: {
    over: .36
  }
}];

export { pumpRecipes, reverseRecipes }
