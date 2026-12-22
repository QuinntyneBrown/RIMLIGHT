// Body motion, transfer, contact and reaction tracks. See issues 067.

import { keyframe, unchangedChannel } from '../../motion/decoder.js'
import { bendGuideHand, bothArms, contactKeys, cyclingLegs, foldRightKnee, gatherToSwing, gatherToWindup, guideHandTrack, leadLeftKnee, leadRightKnee, leftStride, liftGuideHand, oppositeLegTrack, reachGuideHand, rightStride, splitKick, sweepingGuideHand, trailGuideHand, trailLeftLeg, tuckBothLegs } from './keys.js'
import { byFinishStyle, chooseFinish } from './style.js'
import { heldBallKey } from '../poses.js'

const archedSlam = timing => [keyframe(gatherToSwing(timing, .4), {
  pel: [-6, -4, 3]
}), keyframe(gatherToSwing(timing, .95), {
  pel: [-13, -14, 4]
}), keyframe(timing.T, {
  pel: [6, 5, 0]
}), keyframe(timing.C + .03, {
  pel: [14, 12, 0]
}), keyframe(gatherToSwing(timing, .5), {
  sp: [-12, -18, -3]
}), keyframe(timing.S + .02, {
  sp: [-18, -30, -5]
}), keyframe(timing.C - .005, {
  sp: [14, 10, 3]
}), keyframe(timing.C + .05, {
  sp: [22, 18, 4]
}), ...contactKeys(timing, {
  R: [168, 46, 18, 96],
  rw: [74, -34, 0],
  rc: [14, -8],
  rf: [10, -18]
}, [168, 16, 6, 34], {
  R: [142, 6, 0, 14],
  rw: [60, 24, 0],
  rc: [8, 6]
})];
const foldedSlam = timing => [keyframe(gatherToSwing(timing, .5), {
  pel: [14, -3, 0]
}), keyframe(gatherToSwing(timing, .95), {
  pel: [20, -6, 0]
}), keyframe(timing.T, {
  pel: [2, 4, 0]
}), keyframe(timing.C, {
  pel: [-4, 8, 0]
}), keyframe(gatherToSwing(timing, .55), {
  sp: [22, -4, 0]
}), keyframe(timing.S + .01, {
  sp: [30, -10, 0]
}), keyframe(timing.C - .03, {
  sp: [2, 8, 2]
}), keyframe(timing.C + .03, {
  sp: [4, 14, 3]
}), ...contactKeys(timing, {
  R: [102, 14, -10, 108],
  rw: [78, -34, 0],
  rc: [8, 8],
  rf: [10, -18]
}, [158, 12, 2, 40], {
  R: [150, 6, 0, 10],
  rw: [60, 26, 0],
  rc: [14, 4]
})];
const twistingSlam = timing => [keyframe(gatherToSwing(timing, .45), {
  pel: [-4, -22, 5]
}), keyframe(timing.S - .01, {
  pel: [-8, -30, 8]
}), keyframe(timing.C - .03, {
  pel: [8, 2, 0]
}), keyframe(timing.C + .03, {
  pel: [12, 14, -2]
}), keyframe(gatherToSwing(timing, .55), {
  sp: [-8, -26, -8]
}), keyframe(timing.S + .02, {
  sp: [-14, -36, -13]
}), keyframe(timing.C - .005, {
  sp: [12, 8, 4]
}), keyframe(timing.C + .05, {
  sp: [18, 20, 7]
}), ...contactKeys(timing, {
  R: [78, 108, 32, 22],
  rw: [40, -36, 0],
  rf: [10, -20],
  rc: [14, -8]
}, [150, 50, 14, 14], {
  R: [146, 8, 0, 10],
  rw: [60, 26, 0],
  rc: [10, 6]
})];
const uprightSlam = timing => [keyframe(gatherToSwing(timing, .5), {
  pel: [-2, 4, 3]
}), keyframe(timing.S + .02, {
  pel: [-5, -4, 5]
}), keyframe(timing.C, {
  pel: [5, 6, 2]
}), keyframe(gatherToSwing(timing, .6), {
  sp: [-6, -8, 4]
}), keyframe(timing.S + .04, {
  sp: [-8, -12, 8]
}), keyframe(timing.C + .02, {
  sp: [8, 6, 6]
}), keyframe(gatherToWindup(timing, .7), {
  R: [156, 16, 2, 36],
  rw: [82, -34, 0],
  rc: [12, 2]
}), keyframe(timing.S + .02, {
  R: [174, 14, 4, 10],
  rf: [10, -18],
  rc: [18, 0]
}), keyframe(timing.C, {
  R: [148, 6, 0, 8],
  rw: [64, 34, 0],
  rc: [14, 4]
})];
const crossBodySlam = timing => [keyframe(gatherToSwing(timing, .5), {
  pel: [6, 14, -4]
}), keyframe(timing.S, {
  pel: [0, 24, -8]
}), keyframe(timing.C - .02, {
  pel: [8, 2, 2]
}), keyframe(timing.C + .03, {
  pel: [14, -6, 4]
}), keyframe(gatherToSwing(timing, .55), {
  sp: [8, 20, 6]
}), keyframe(timing.S + .02, {
  sp: [2, 32, 12]
}), keyframe(timing.C, {
  sp: [16, 4, -4]
}), keyframe(timing.C + .05, {
  sp: [22, -8, -6]
}), keyframe(timing.K + .03, {
  R: [122, -22, -42, 92],
  rw: [70, -30, 0],
  rf: [10, -18],
  rc: [10, 12]
}), ...contactKeys(timing, {}, [164, -2, -8, 40], {
  R: [146, 8, 0, 12],
  rw: [60, 28, 0],
  rc: [10, 6]
})];
const slamRecipes = persona => [{
  g: 0,
  main: archedSlam,
  legs: byFinishStyle(persona, {
    mass: splitKick,
    spring: foldRightKnee,
    quiet: leadRightKnee,
    show: leadRightKnee
  }),
  arm: byFinishStyle(persona, {
    mass: sweepingGuideHand,
    spring: guideHandTrack,
    quiet: trailGuideHand,
    show: guideHandTrack
  })
}, {
  g: 1,
  main: foldedSlam,
  legs: byFinishStyle(persona, {
    mass: splitKick,
    spring: leadLeftKnee,
    quiet: leadLeftKnee,
    show: chooseFinish(persona, "legs", [leadLeftKnee, leftStride])
  }),
  arm: bendGuideHand
}, {
  g: 2,
  main: twistingSlam,
  legs: oppositeLegTrack(byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: foldRightKnee,
    quiet: leadRightKnee,
    show: cyclingLegs
  })),
  arm: liftGuideHand
}, {
  g: 0,
  main: uprightSlam,
  legs: byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: rightStride,
    quiet: tuckBothLegs,
    show: rightStride
  }),
  arm: byFinishStyle(persona, {
    mass: trailGuideHand,
    spring: reachGuideHand,
    quiet: sweepingGuideHand,
    show: reachGuideHand
  })
}, {
  g: 1,
  main: archedSlam,
  legs: trailLeftLeg,
  arm: byFinishStyle(persona, {
    mass: bendGuideHand,
    spring: liftGuideHand,
    quiet: liftGuideHand,
    show: reachGuideHand
  })
}, {
  g: 2,
  main: crossBodySlam,
  legs: oppositeLegTrack(byFinishStyle(persona, {
    mass: splitKick,
    spring: cyclingLegs,
    quiet: tuckBothLegs,
    show: foldRightKnee
  })),
  arm: guideHandTrack,
  ball: value => [heldBallKey(0, "r2"), heldBallKey(value.S, "r"), heldBallKey(value.D, "r")]
}];
const windingHammer = timing => [keyframe(gatherToSwing(timing, .4), {
  pel: [-5, -8, 4]
}), keyframe(timing.S, {
  pel: [-12, -20, 8]
}), keyframe(timing.C - .03, {
  pel: [10, 2, 0]
}), keyframe(timing.C + .03, {
  pel: [16, 8, -2]
}), keyframe(gatherToSwing(timing, .5), {
  sp: [-8, -18, -8]
}), keyframe(timing.S + .02, {
  sp: [-14, -34, -13]
}), keyframe(timing.C - .005, {
  sp: [18, 4, 4]
}), keyframe(timing.C + .05, {
  sp: [26, 10, 4]
}), keyframe(timing.K, {
  L: [152, -30, -40, 88],
  lw: [50, -10, 0],
  lc: [14, 12]
}), keyframe(timing.T, {
  L: [170, 4, -6, 38]
}), ...contactKeys(timing, {
  R: [174, 44, 20, 104],
  rw: [74, -30, 0],
  rc: [14, -10]
}, [170, 14, 4, 38], bothArms([142, 4, 0, 16], [60, 26, 0], [8, 6]))];
const straightHammer = timing => [keyframe(gatherToSwing(timing, .45), {
  pel: [-8, 0, 0]
}), keyframe(timing.S, {
  pel: [-19, 0, 0]
}), keyframe(timing.C - .03, {
  pel: [12, 0, 0]
}), keyframe(timing.C + .03, {
  pel: [21, 0, 0]
}), keyframe(gatherToSwing(timing, .55), {
  sp: [-14, 0, 0]
}), keyframe(timing.S + .02, {
  sp: [-27, 0, 0]
}), keyframe(timing.C - .005, {
  sp: [20, 0, 0]
}), keyframe(timing.C + .05, {
  sp: [30, 0, 0]
}), ...contactKeys(timing, bothArms([196, 20, 8, 112], [70, -20, 0], [12, -10]), [178, 12, 4, 44], bothArms([140, 4, 0, 16], [60, 28, 0], [8, 8]), true)];
const tuckedHammer = timing => [keyframe(gatherToSwing(timing, .45), {
  pel: [8, -8, -2]
}), keyframe(timing.S, {
  pel: [20, -10, -4]
}), keyframe(timing.C - .02, {
  pel: [8, 0, 0]
}), keyframe(timing.C + .03, {
  pel: [12, 6, 0]
}), keyframe(gatherToSwing(timing, .5), {
  sp: [-12, -10, 0]
}), keyframe(timing.S + .02, {
  sp: [-20, -12, -2]
}), keyframe(timing.C, {
  sp: [12, 2, 0]
}), keyframe(timing.C + .05, {
  sp: [22, 6, 0]
}), keyframe(gatherToWindup(timing, .6), bothArms([152, 12, -4, 32], [80, -30, 0])), keyframe(timing.S + .01, bothArms([182, 14, 4, 12], [80, -36, 0], [16, 0])), keyframe(timing.C, bothArms([144, 6, 0, 10], [60, 28, 0], [10, 6]), "hit")];
const leaningHammer = timing => [keyframe(gatherToSwing(timing, .5), {
  pel: [12, 4, 2]
}), keyframe(timing.S, {
  pel: [16, 8, 3]
}), keyframe(timing.C - .04, {
  pel: [0, 2, 0]
}), keyframe(timing.C, {
  pel: [-6, 0, 0]
}), keyframe(gatherToSwing(timing, .55), {
  sp: [18, 6, 0]
}), keyframe(timing.S + .01, {
  sp: [26, 12, 2]
}), keyframe(timing.C - .01, {
  sp: [0, 0, 0]
}), keyframe(timing.C + .04, {
  sp: [6, -2, 0]
}), ...contactKeys(timing, bothArms([112, 26, -8, 108], [70, -34, 0], [8, 8]), [148, 16, 0, 62], bothArms([150, 6, 0, 12], [60, 30, 0], [14, 4]), true)];
const hammerRecipes = persona => [{
  g: 0,
  main: windingHammer,
  legs: byFinishStyle(persona, {
    mass: splitKick,
    spring: leadRightKnee,
    quiet: leadRightKnee,
    show: cyclingLegs
  })
}, {
  g: 1,
  main: straightHammer,
  legs: byFinishStyle(persona, {
    mass: splitKick,
    spring: trailLeftLeg,
    quiet: trailLeftLeg,
    show: leftStride
  })
}, {
  g: 2,
  main: tuckedHammer,
  legs: oppositeLegTrack(byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: foldRightKnee,
    quiet: tuckBothLegs,
    show: foldRightKnee
  }))
}, {
  g: 0,
  main: tuckedHammer,
  legs: byFinishStyle(persona, {
    mass: tuckBothLegs,
    spring: cyclingLegs,
    quiet: rightStride,
    show: rightStride
  })
}, {
  g: 1,
  main: leaningHammer,
  legs: byFinishStyle(persona, {
    mass: leadLeftKnee,
    spring: leadLeftKnee,
    quiet: leadLeftKnee,
    show: leadLeftKnee
  })
}, {
  g: 2,
  main: windingHammer,
  legs: oppositeLegTrack(byFinishStyle(persona, {
    mass: splitKick,
    spring: trailLeftLeg,
    quiet: cyclingLegs,
    show: leadRightKnee
  }))
}];
const archedTomahawk = timing => [keyframe(gatherToSwing(timing, .4), {
  pel: [-10, -4, 3]
}), keyframe(gatherToSwing(timing, .95), {
  pel: [-22, -10, 4]
}), keyframe(timing.C - .035, {
  pel: [8, 6, 0]
}), keyframe(timing.C, {
  hip: [unchangedChannel, unchangedChannel, -15]
}), keyframe(timing.C + .04, {
  pel: [20, 12, 0]
}), keyframe(gatherToSwing(timing, .45), {
  sp: [-16, -14, -3]
}), keyframe(timing.S + .01, {
  sp: [-32, -26, -5]
}), keyframe(timing.C - .005, {
  sp: [14, 10, 3]
}), keyframe(timing.C + .06, {
  sp: [32, 18, 4]
}), ...contactKeys(timing, {
  R: [206, 32, 16, 116],
  rw: [74, -28, 0],
  rc: [14, -12],
  rf: [10, -18]
}, [176, 14, 4, 34], {
  R: [138, 4, 0, 12],
  rw: [60, 30, 0],
  rc: [8, 8]
})];
const rollingTomahawk = timing => [keyframe(gatherToSwing(timing, .5), {
  pel: [8, -18, 8]
}), keyframe(timing.S, {
  pel: [2, -30, 14]
}), keyframe(timing.C - .03, {
  pel: [6, 6, -2]
}), keyframe(timing.C, {
  hip: [unchangedChannel, unchangedChannel, -14]
}), keyframe(timing.C + .03, {
  pel: [14, 16, -6]
}), keyframe(gatherToSwing(timing, .55), {
  sp: [12, -22, -14]
}), keyframe(timing.S + .02, {
  sp: [4, -40, -22]
}), keyframe(timing.C - .005, {
  sp: [18, 12, 6]
}), keyframe(timing.C + .05, {
  sp: [24, 24, 10]
}), ...contactKeys(timing, {
  R: [158, 76, 38, 116],
  rw: [60, -30, 0],
  rc: [14, -12],
  rf: [10, -18]
}, [172, 22, 8, 36], {
  R: [140, 6, 0, 12],
  rw: [60, 28, 0],
  rc: [8, 8]
})];
const twistedTomahawk = timing => [keyframe(gatherToSwing(timing, .4), {
  pel: [-6, -26, 4]
}), keyframe(timing.S, {
  pel: [-14, -40, 8]
}), keyframe(timing.C - .035, {
  pel: [8, 0, 0]
}), keyframe(timing.C, {
  hip: [unchangedChannel, unchangedChannel, -14]
}), keyframe(timing.C + .03, {
  pel: [18, 14, -2]
}), keyframe(gatherToSwing(timing, .5), {
  sp: [-14, -26, -8]
}), keyframe(timing.S + .02, {
  sp: [-24, -42, -14]
}), keyframe(timing.C - .005, {
  sp: [18, 8, 5]
}), keyframe(timing.C + .05, {
  sp: [26, 22, 8]
}), ...contactKeys(timing, {
  R: [160, 94, 38, 18],
  rw: [60, -40, 0],
  rf: [10, -20],
  rc: [14, -14]
}, [176, 28, 8, 12], {
  R: [140, 6, 0, 8],
  rw: [60, 30, 0],
  rc: [10, 8]
})];
const tomahawkRecipes = persona => [{
  g: 0,
  main: archedTomahawk,
  legs: trailLeftLeg,
  arm: byFinishStyle(persona, {
    mass: sweepingGuideHand,
    spring: liftGuideHand,
    quiet: liftGuideHand,
    show: liftGuideHand
  }),
  rim: {
    over: .42
  }
}, {
  g: 1,
  main: rollingTomahawk,
  legs: byFinishStyle(persona, {
    mass: splitKick,
    spring: leadLeftKnee,
    quiet: rightStride,
    show: rightStride
  }),
  arm: byFinishStyle(persona, {
    mass: bendGuideHand,
    spring: trailGuideHand,
    quiet: guideHandTrack,
    show: guideHandTrack
  }),
  rim: {
    over: .38
  }
}, {
  g: 2,
  main: twistedTomahawk,
  legs: oppositeLegTrack(byFinishStyle(persona, {
    mass: leadRightKnee,
    spring: foldRightKnee,
    quiet: foldRightKnee,
    show: foldRightKnee
  })),
  arm: liftGuideHand,
  rim: {
    over: .42
  }
}];

export { hammerRecipes, slamRecipes, tomahawkRecipes }
