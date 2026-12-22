// Trick tracks, dribble variants and stage poses. See issues 069.

import { buildTrick, dribbleExit, trickPreference } from './compose.js'
import { keyframe } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey } from '../poses.js'
import { createScriptedStep } from '../steps.js'

const leash = side => buildTrick("leash", side, [keyframe(0, {
  hip: [-5, -12, 0],
  pel: [18, -12, -11],
  sp: [12, -20, -9],
  hd: [-2, -10, -4],
  R: [44, 50, 0, 32],
  L: [30, 50, -6, 48]
}), keyframe(.15, {
  hip: [-11, -17, 2],
  pel: [20, -20, -20],
  sp: [12, -24, -15],
  hd: [-2, -20, -8],
  R: [60, 62, 0, 8],
  L: [4, 74, 22, 38],
  rw: [40, 10, 0],
  rf: [4, -28],
  rc: [4, 14],
  lc: [6, 0]
}, "out"), keyframe(.165, {
  R: [54, 21, -31, 73]
}), keyframe(.27, {
  hip: [-11.5, -17.5, 2],
  pel: [20, -21, -21],
  sp: [12, -25, -16],
  R: [62, 58, 0, 12],
  rw: [40, -30, 0],
  rf: [24, -12]
}, "hold"), keyframe(.4, {
  hip: [3 * side, -15, 0],
  pel: [24, 10, 9 * side],
  sp: [15, 14, 7],
  hd: [-3, 8, 3],
  R: [30, 34, -14, 82],
  L: [28, 34, 0, 40],
  rw: [30, 20, 0],
  rf: [60, 14],
  rc: [0, 0],
  lc: [0, 2]
}), keyframe(.44, {
  L: [26, 16, 0, 103]
}), keyframe(.54, {
  hip: [2 * side, -11, 1],
  pel: [21, 6, 5 * side],
  sp: [13, 6, 4],
  hd: [0, 0, 0],
  R: [42, 30, -22, 72],
  rf: [26, -4]
}), keyframe(.562, {
  L: [10, 37, -4, 57]
}), keyframe(.72, {
  hip: [0, -9, -1],
  pel: [18, 0, 0],
  sp: [12, 0, 0]
})], [ballKey(0, "R", [-24.5, 48, 18.5], {
  n: [-.1, 1, -.4]
}), ballKey(.12, "R", [-40.5, 38.5, 25.5], {
  n: [.55, .55, -.6]
}), ballArcKey(.165, [-46, 34.5, 30]), ballBounceKey(.264, -59.5, 38), ballKey(.44, "L", [15.5, 43.5, 24.5], {
  m: [.85, .55, -.1]
}), ...dribbleExit("L", .44, [22.5, 42, 13.5], [26, 42.5, 17], [23.5, 17])], {
  face: [[0, "smug"], [.4, "grin"]],
  steps: [createScriptedStep("R", .01, .14, -25, 9, -26, 4), createScriptedStep("L", .27, .42, 16, 4, 10, 4), createScriptedStep("R", .4, .56, -11, -3, -8, 5)]
});
const tugLeash = side => buildTrick("leash:tug", side, [keyframe(0, {
  hip: [-2, -12, -2],
  pel: [16, 12, -4],
  sp: [11, 16, -4],
  hd: [-4, -4, 0],
  R: [14, 34, 0, 40],
  L: [40, 44, -12, 52],
  rc: [0, -6]
}), keyframe(.15, {
  hip: [-3, -22, 10],
  pel: [32, 16, -4],
  sp: [24, 22, -4],
  hd: [-19, -8, 0],
  R: [84, 12, 0, 6],
  L: [-24, 62, 12, 36],
  rw: [50, 6, 0],
  rf: [4, -28],
  lf: [8, -22],
  rc: [4, 18],
  lc: [2, -6]
}, "out"), keyframe(.165, {
  R: [19, 38, 68, 113]
}), keyframe(.27, {
  hip: [-3, -22.5, 10],
  R: [82, 14, 0, 12],
  rw: [44, -24, 0],
  rf: [26, -10]
}, "hold"), keyframe(.42, {
  hip: [1, -12, -5],
  pel: [12, -16, 3 * side],
  sp: [4, -22, 3 * side],
  hd: [-4, 10, 4],
  R: [-14, 34, -10, 100],
  L: [34, 36, -4, 40],
  rw: [20, 20, 0],
  rf: [66, 18],
  rc: [4, -10],
  lc: [2, 6]
}, "out"), keyframe(.44, {
  L: [1, 48, -11, 25]
}), keyframe(.56, {
  hip: [1 * side, -10, -2],
  pel: [16, -4, 3 * side],
  sp: [10, -4, 2 * side],
  hd: [-2, 2, 0],
  R: [30, 30, -18, 74],
  rf: [28, -2],
  rc: [0, 0],
  lc: [0, 2],
  L: [6, 36, -22, 48]
}), keyframe(.72, {
  hip: [0, -9, -1],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0]
})], [ballKey(0, "R", [-24, 42, 8], {
  n: [-.2, .9, -.5]
}), ballKey(.12, "R", [-15.5, 41, 47], {
  n: [.05, .6, -.8]
}), ballArcKey(.165, [-13, 36, 56]), ballBounceKey(.264, -8, 74), ballKey(.44, "L", [19.5, 35, 20], {
  m: [.7, .4, .55]
}), ...dribbleExit("L", .44, [22.5, 43, 12], [22.5, 36, 15], [21, 16])], {
  face: [[0, "focus"], [.4, "grin"]],
  suits: (first, second) => trickPreference(second, "tug") * (.7 + .5 * first.oppNear),
  steps: [createScriptedStep("R", .01, .15, -11, 34, -6, 5), createScriptedStep("R", .29, .44, -13, -4, -14, 6, 24), createScriptedStep("L", .42, .57, 10, 3, 6, 4)]
});
const rainbowArms = {
  L: [-30, 60, 0, 24],
  R: [-34, 58, 0, 26],
  lw: [30, 0, 0],
  rw: [30, 0, 0],
  lc: [6, -10],
  rc: [6, -10]
};
const rainbow = buildTrick("rainbow", 1, [keyframe(0, {
  hip: [0, -12, 1],
  pel: [28, 0, 0],
  sp: [24, 0, 0],
  hd: [12, 0, 0],
  R: [40, 8, -10, 16],
  L: [26, 36, 0, 40],
  look: .2
}), keyframe(.08, {
  R: [48, 28, -42, 37]
}), keyframe(.15, {
  hip: [0, -11, 5],
  pel: [27, 0, 0],
  sp: [20, 0, 0],
  hd: [8, 0, 0],
  L: [-8, 50, 0, 34],
  R: [-4, 48, 0, 36],
  rf: [10, -20],
  lf: [10, -20]
}), keyframe(.32, {
  hip: [0, -4, 9],
  pel: [22, 4, 0],
  sp: [12, -6, 0],
  hd: [-20, 0, 0],
  ...rainbowArms
}, "out"), keyframe(.48, {
  hip: [0, -8, 7],
  pel: [25, 0, 0],
  sp: [14, 0, 0],
  hd: [-36, -4, 0],
  L: [10, 46, 0, 48],
  R: [30, 34, 0, 56],
  lc: [0, 0],
  rc: [0, 0]
}), keyframe(.6, {
  hip: [0, -5, 3],
  pel: [8, 4, 0],
  sp: [0, 8, 3],
  hd: [-28, -6, 0],
  R: [112, 26, -6, 48],
  L: [34, 48, -12, 50],
  rw: [50, -30, 0],
  rc: [6, 4]
}), keyframe(.69, {
  R: [111, 47, 54, 35],
  rc: [12, 4]
}, "out"), keyframe(.8, {
  hip: [0, -9, 1],
  pel: [15, 0, 0],
  sp: [9, 0, 0],
  hd: [0, 0, 0],
  look: 1,
  R: [84, 30, 0, 44]
}), keyframe(.87, {
  R: [38, 30, 0, 48],
  rc: [0, 0]
}), keyframe(.96, {
  hip: [0, -8, 1]
})], [ballKey(0, "R", [-16, 38, 21], {
  n: [-.1, 1, -.2]
}), ballKey(.055, "R", [-13, 27, 24], {
  n: [-.1, 1, .2]
}), ballArcKey(.08, [-7, 10, 24], .2), ballBounceKey(.14, -4.5, -4, .1), ballArcKey(.24, [-6, 8, -13.5], .1), ballArcKey(.32, [3, 24, -18.5], 66), ballKey(.69, "R", [-9, 84.5, 35], {
  n: [-.35, .45, .8]
}), ballKey(.78, "R", [-18, 67, 34.5], {
  n: [-.4, .8, .4]
}), ballKey(.87, "R", [-21, 49, 25], {
  n: [-.3, 1, -.2]
}), ballKey(.96, "R", [-21, 42, 17]), ballKey(1.1, "R", [-21, 40, 16])], {
  planted: true,
  onTheRun: 0,
  face: [[0, "focus"], [.34, "grin"]],
  steps: [createScriptedStep("L", 0, .1, 6, 10, 6, 3), createScriptedStep("R", .01, .12, -4, -19, -4, 3, 60), createScriptedStep("R", .17, .43, -8, 26, -4, 20, 100, -22), createScriptedStep("L", .2, .33, 7, 24, 4, 7), createScriptedStep("L", .43, .58, 8, 26, 4, 7), createScriptedStep("R", .58, .74, -8, 22, -4, 7), createScriptedStep("L", .75, .91, 8, 14, 4, 6)]
});
const donkeyRainbow = buildTrick("rainbow:donkey", 1, [keyframe(0, {
  hip: [0, -14, 2],
  pel: [30, -4, 0],
  sp: [26, -4, 0],
  hd: [10, 0, 0],
  R: [40, 8, -10, 18],
  L: [34, 44, 0, 40],
  look: .2
}), keyframe(.08, {
  R: [21, 27, -25, 55]
}), keyframe(.15, {
  hip: [0, -17, 4],
  pel: [34, 0, 0],
  sp: [26, 0, 0],
  hd: [2, 0, 0],
  L: [20, 56, 0, 44],
  R: [16, 54, 0, 44],
  rf: [10, -20],
  lf: [10, -20],
  lc: [-2, 6],
  rc: [-2, 6]
}), keyframe(.3, {
  hip: [0, 6, 6],
  pel: [20, 0, 0],
  sp: [4, 0, 0],
  hd: [-16, 0, 0],
  L: [-10, 92, 10, 20],
  R: [-10, 90, 10, 20],
  lc: [10, -8],
  rc: [10, -8],
  lw: [30, -12, 0],
  rw: [30, -12, 0]
}, "out"), keyframe(.45, {
  hip: [0, -13, 6],
  pel: [27, 0, 0],
  sp: [16, 0, 0],
  hd: [-36, 0, 0],
  L: [26, 60, 0, 48],
  R: [34, 50, 0, 52],
  lc: [0, 0],
  rc: [0, 0]
}, "hit"), keyframe(.6, {
  hip: [0, -6, 4],
  pel: [10, 4, 0],
  sp: [2, 8, 3],
  hd: [-28, -6, 0],
  R: [110, 28, -6, 50],
  L: [36, 54, -8, 46],
  rw: [50, -30, 0],
  rc: [6, 4]
}), keyframe(.69, {
  R: [110, 27, 34, 70],
  rc: [12, 4]
}, "out"), keyframe(.8, {
  hip: [0, -9, 2],
  pel: [16, 0, 0],
  sp: [10, 0, 0],
  hd: [0, 0, 0],
  look: 1,
  R: [84, 30, 0, 44]
}), keyframe(.87, {
  R: [38, 30, 0, 48],
  rc: [0, 0]
}), keyframe(.96, {
  hip: [0, -8, 1]
})], [ballKey(0, "R", [-13, 37, 23], {
  n: [-.1, 1, -.2]
}), ballKey(.055, "R", [-14, 24, 23], {
  n: [-.1, 1, .2]
}), ballArcKey(.08, [-8, 9, 15], .2), ballBounceKey(.14, -1.5, -15, .1), ballArcKey(.215, [1, 8, -12], .1), ballArcKey(.3, [1.5, 31, -24], 66), ballKey(.69, "R", [-6.5, 87.5, 29.5], {
  n: [-.35, .45, .8]
}), ballKey(.78, "R", [-15.5, 69, 36], {
  n: [-.4, .8, .4]
}), ballKey(.87, "R", [-21, 49, 25], {
  n: [-.3, 1, -.2]
}), ballKey(.96, "R", [-21, 43, 17]), ballKey(1.1, "R", [-21, 40, 16])], {
  planted: true,
  onTheRun: 0,
  beats: [.45],
  face: [[0, "focus"], [.3, "shout"]],
  suits: (first, second) => trickPreference(second, "donkey") * (.4 + .7 * second.style.bounce),
  steps: [createScriptedStep("L", 0, .1, 9, -4, 6, 4), createScriptedStep("R", .01, .12, -9, -5, -6, 4), createScriptedStep("L", .165, .44, 9, 16, 4, 26, 90), createScriptedStep("R", .17, .45, -9, 12, -4, 26, 90), createScriptedStep("L", .5, .65, 8, 26, 4, 7), createScriptedStep("R", .64, .8, -8, 20, -4, 7), createScriptedStep("L", .8, .95, 8, 8, 4, 5)]
});

export { donkeyRainbow, leash, rainbow, tugLeash }
