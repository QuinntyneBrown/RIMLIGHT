// Trick tracks, dribble variants and stage poses. See issues 069.

import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'
import { recordedExitKeys } from './recordings.js'
import { rotateBallKey } from './compose.js'
import { headPitch, hipY, motionSmoothstep, pelvisPitch, spinePitch, spineRoll } from '../../motion/decoder.js'
import { haloTricks } from './shoulders.js'
import { movingPreference, recordedTrickWeight } from './weights.js'
import { doubleTricks, orbitTricks } from './advanced.js'
import { behindBackTricks, legTricks } from './exchanges.js'

const orbitBallKeys = (x, y, z, w = 21) => [ballKey(0, "R", [-w, x + 6, 6], {
  n: [-.8, .55, .2]
}), ballKey(.06, "R", [-w - 1, x + 2, -4], {
  n: [-.85, .2, -.45]
}), ballArcKey(.118, [-9, x, y], .8), ballKey(.19, "L", [11, x, y + 1], {
  m: [.7, 0, -.7]
}), ballKey(.24, "L", [w, x - 1, -2], {
  m: [.9, .1, -.4]
}), ballKey(.295, "L", [17, x - 5, z - 9], {
  m: [.8, .1, .6]
}), ballArcKey(.325, [9, x - 6, z], .8), ballKey(.375, "R", [-9, x - 8, z + 2], {
  n: [-.75, .5, .45]
}), ballKey(.42, "R", [-19, x - 5, z - 2], {
  n: [-.4, 1, -.1]
}), ...recordedExitKeys("R", .42, [-20, x - 5, z - 2], [-21, x - 9, z - 3], [-20, z + 3]).slice(1)];
const legsBallKeys = value => [ballKey(0, "R", [-20, 45, value + 9], {
  n: [-.3, .9, .2]
}), ballArcKey(.058, [-13, 35, value + 8]), ballBounceKey(.114, 6, value), ballKey(.19, "L", [23, 36, value - 12], {
  m: [.55, .4, -.7]
}), ...recordedExitKeys("L", .19, [23, 36, value - 12], [27, 42, value - 4], [27, value + 16]).slice(1)];
const backBallKeys = (first, second) => [ballKey(0, "R", [-23, first + 4, 5], {
  n: [-.9, .5, .15]
}), ballKey(.045, "R", [-22, first, -6], {
  n: [-.7, .4, -.6]
}), ballArcKey(.074, [-13, first - 6, second]), ballBounceKey(.126, 4, second - 4), ballKey(.21, "L", [23, first - 6, second + 8], {
  m: [.8, .45, -.45]
}), ...recordedExitKeys("L", .21, [23, first - 6, second + 8], [29, first - 2, 6], [28, 20]).slice(1)];
const haloBallKeys = angles => [ballKey(0, "R", [-23, 58, 15], {
  n: [-.7, .7, 0]
}), rotateBallKey(angles[0], ballKey(.1, "R", [-25, 62, 15.5], {
  n: [-.9, .1, .35]
})), rotateBallKey(angles[1], ballKey(.19, "R", [-24, 82, 11], {
  n: [-.85, 0, .45]
})), rotateBallKey(angles[2], ballKey(.265, "R", [-14, 99, 2], {
  n: [-.7, 0, -.65]
})), rotateBallKey(angles[3], ballArcKey(.305, [-7, 104, -2], 1.2)), rotateBallKey(angles[4], ballKey(.38, "L", [10, 102, 0], {
  m: [.72, 0, -.65]
})), rotateBallKey(angles[5], ballKey(.48, "L", [24, 82, 11], {
  m: [.85, 0, .45]
})), rotateBallKey(angles[6], ballKey(.54, "L", [27, 59.5, 15], {
  m: [.8, .5, .2]
})), ballKey(.6, "L", [24, 45, 15], {
  m: [.4, 1, -.1]
}), ballKey(.665, "L", [22.5, 37.5, 16], {
  m: [.25, 1, -.2]
}), ballArcKey(.68, [24.5, 32.5, 19]), ballBounceKey(.777, 23, 17), ballKey(.9, "L", [23, 40, 14], {
  m: [.3, 1, -.1]
})];
const uprightSpinOverlay = (pose, time) => {
  const value = motionSmoothstep(.08, .26, time) * (1 - motionSmoothstep(.42, .58, time));
  pose[hipY] += (-2 - pose[hipY]) * .75 * value;
  pose[pelvisPitch] += (3 - pose[pelvisPitch]) * .7 * value;
  pose[spinePitch] += (-7 - pose[spinePitch]) * .8 * value;
  pose[spineRoll] *= 1 - .5 * value;
  pose[headPitch] += (-14 - pose[headPitch]) * .8 * value;
};
const shakeBallKeys = [ballKey(0, "R", [-23, 47, 16], {
  n: [-.5, .95, -.2]
}), ballKey(.026, "R", [-20, 41, 19], {
  n: [-.8, .7, -.2]
}), ballArcKey(.042, [-18, 34, 27]), ballBounceKey(.09, -8, 34), ballKey(.15, "L", [13, 27, 28], {
  m: [.8, .65, -.2]
}), ballKey(.19, "L", [20, 33, 24], {
  m: [.65, .85, -.2]
}), ballKey(.222, "L", [19, 32, 24], {
  m: [.8, .7, -.2]
}), ballArcKey(.236, [16, 27, 25]), ballBounceKey(.28, 3, 32), ballKey(.35, "R", [-17, 29, 26], {
  n: [-.8, .65, -.2]
}), ballKey(.42, "R", [-26, 38, 20], {
  n: [-.6, .85, -.1]
}), ...recordedExitKeys("R", .48, [-26, 41, 18], [-25, 38, 22], [-22, 25])];
const armTricks = {
  halo: [{
    name: "realCrown",
    id: "h_spinC",
    flip: true,
    at: [[.098, 0], [.49, .3], [.79, .54], [1.1, .84]],
    arms: haloTricks[0](1),
    ball: haloBallKeys([-59, -104, -155, -183, -244, -306, -320]),
    shape: uprightSpinOverlay,
    suits: () => recordedTrickWeight
  }, {
    name: "realServe",
    id: "h_spinB",
    at: [[.078, 0], [.445, .3], [.75, .54], [1.07, .84]],
    arms: haloTricks[0](1),
    ball: haloBallKeys([-49, -92, -152, -187, -251, -307, -331]),
    shape: uprightSpinOverlay,
    suits: () => recordedTrickWeight
  }],
  double: [{
    name: "realShake",
    id: "h_carve",
    at: [[.4, 0], [.7, .28], [1.14, .66]],
    arms: doubleTricks[0](1),
    ball: shakeBallKeys,
    suits: movingPreference("d shake"),
    o: {
      face: "focus"
    }
  }, {
    name: "realRattle",
    id: "h_launch",
    at: [[.8, 0], [1.1, .28], [1.54, .66]],
    arms: doubleTricks[0](1),
    ball: shakeBallKeys,
    suits: movingPreference("d rattle"),
    o: {
      face: "grit"
    }
  }],
  legs: [{
    name: "realGallop",
    id: "h_scoot",
    at: [[.84, 0], [.97, .114], [1.38, .46]],
    arms: legTricks[0](1),
    ball: legsBallKeys(5),
    suits: movingPreference("l gallop"),
    o: {
      face: "focus"
    }
  }, {
    name: "realStride",
    id: "h_launch",
    at: [[.87, 0], [1, .114], [1.42, .46]],
    arms: legTricks[0](1),
    ball: legsBallKeys(5),
    suits: movingPreference("l stride"),
    o: {
      face: "focus"
    }
  }],
  back: [{
    name: "realCut",
    id: "h_hang",
    at: [[.52, 0], [.66, .126], [1.07, .48]],
    arms: behindBackTricks[0](1),
    ball: backBallKeys(46, -17),
    suits: movingPreference("b cut"),
    away: .4,
    o: {
      face: "smug"
    }
  }, {
    name: "realVeer",
    id: "h_dart",
    flip: true,
    at: [[.4, 0], [.54, .126], [.96, .48]],
    arms: behindBackTricks[0](1),
    ball: backBallKeys(46, -17),
    suits: movingPreference("b veer"),
    away: .4,
    o: {
      face: "smug"
    }
  }],
  orbit: [{
    name: "realLaunch",
    id: "h_launch",
    at: [[.72, 0], [.98, .22], [1.22, .42], [1.48, .64]],
    arms: orbitTricks[0],
    ball: orbitBallKeys(48, -17, 27),
    suits: () => recordedTrickWeight
  }, {
    name: "realScoot",
    id: "h_scoot",
    at: [[.7, 0], [.95, .22], [1.2, .42], [1.47, .64]],
    arms: orbitTricks[0],
    ball: orbitBallKeys(46, -17, 30),
    suits: () => recordedTrickWeight
  }, {
    name: "realGo",
    id: "h_go",
    at: [[.98, 0], [1.22, .22], [1.45, .42], [1.72, .64]],
    arms: orbitTricks[0],
    ball: orbitBallKeys(48, -17, 28),
    suits: () => recordedTrickWeight
  }]
};

export { armTricks }
