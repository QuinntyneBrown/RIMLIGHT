// Trick tracks, dribble variants and stage poses. See issues 069.

import { buildTrick, comboIntensity, flairWeight, leadTrickStep, trailTrickStep, trickPreference } from './compose.js'
import { keyframe } from '../../motion/decoder.js'
import { ballArcKey, ballBounceKey, ballKey, ballRollKey, heldBallKey } from '../poses.js'
import { createScriptedStep } from '../steps.js'
import { donkeyRainbow, leash, rainbow, tugLeash } from './leash-rainbow.js'
import { bellPendulum, halo, pendulum, roulette, scaleRoulette, trayHalo } from './halo-roulette-pendulum.js'

const shoulderArms = {
  L: [-4, 92, 60, 10],
  R: [-4, 92, 60, 10],
  lw: [-104, 0, 0],
  rw: [-104, 0, 0],
  lf: [14, -20],
  rf: [14, -20]
};
const shoulderRoll = side => buildTrick("shoulders", side, [keyframe(0, {
  hip: [2, -9, 0],
  pel: [12, -6, 4],
  sp: [6, -8, 4],
  hd: [0, 0, 0],
  L: [26, 62, 20, 44],
  R: [40, 46, 20, 70],
  rw: [-60, -30, 0]
}), keyframe(.14, {
  hip: [4, -8, 2],
  pel: [10, -8, 6],
  sp: [6, -4, 14],
  hd: [6, -14, 10],
  ...shoulderArms,
  R: [4, 104, 60, 20],
  lc: [-4, 0],
  rc: [8, 0]
}, "out"), keyframe(.3, {
  hip: [2, -11, 2],
  pel: [14, 0, 3],
  sp: [16, 0, 9],
  hd: [22, 0, 4],
  R: [-6, 97, 60, 6],
  L: [-6, 84, 60, 12],
  rc: [6, -4]
}), keyframe(.44, {
  hip: [-3, -12, 2],
  pel: [14, 4, -3],
  sp: [17, 2, 6],
  hd: [20, 8, -4],
  R: [-6, 94, 60, 12],
  L: [-6, 82, 60, 8],
  lc: [0, -4]
}), keyframe(.58, {
  hip: [-4, -9, 2],
  pel: [10, 10, -5],
  sp: [6, 8, 10],
  hd: [2, 16, -8],
  L: [15, 82, 6, 30],
  R: [-4, 96, 50, 26],
  rc: [2, 0],
  lc: [2, 0]
}), keyframe(.7, {
  hip: [2 * side, -11, 1],
  pel: [18, 6, 5 * side],
  sp: [12, 8, 4],
  hd: [0, 6, 0],
  L: [34, 40, 0, 54],
  R: [36, 62, 0, 52],
  lw: [50, -12, 0],
  rw: [20, -10, 0]
}, "out"), keyframe(.735, {
  L: [37, 12, -4, 59]
}), keyframe(.86, {
  hip: [0, -9, 0],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  R: [44, 32, -22, 70]
})], [ballKey(0, "R", [-30.5, 64.5, 12.5], {
  n: [-.5, -.4, .6]
}), heldBallKey(.05, "r"), ballRollKey(.15, 0), ballRollKey(.27, .24), ballRollKey(.38, .5), ballRollKey(.49, .76), ballRollKey(.58, 1), heldBallKey(.585, "l"), ballKey(.68, "L", [35, 66, 6.5], {
  m: [.4, .9, .2]
}), ballKey(.72, "L", [26.5, 51, 16], {
  m: [.25, 1, -.2]
}), ballArcKey(.735, [23.5, 43.5, 18]), ballBounceKey(.817, 21, 19), ballKey(.94, "L", [21, 38, 15], {
  m: [.3, 1, -.1]
})], {
  onTheRun: 0,
  face: [[0, "smug"], [.5, "grin"]],
  steps: [createScriptedStep("L", .02, .17, 14, 8, 12, 4), createScriptedStep("R", .2, .36, -12, 10, -14, 4), leadTrickStep(side, .4, .56, 14, 8, 10, 4), trailTrickStep(side, .6, .76, -11, 0, -8, 5)]
});
const shoulderShrug = side => buildTrick("shoulders:shrug", side, [keyframe(0, {
  hip: [3, -11, 0],
  pel: [16, -8, 6],
  sp: [9, -10, 5],
  hd: [0, 0, 0],
  L: [20, 66, 24, 36],
  R: [40, 48, 20, 66],
  rw: [-60, -30, 0]
}), keyframe(.12, {
  hip: [5, -12, 2],
  pel: [15, -8, 8],
  sp: [13, -4, 16],
  hd: [12, -12, 12],
  ...shoulderArms,
  R: [2, 108, 60, 14],
  rc: [10, 0],
  lc: [-6, 0]
}, "out"), keyframe(.26, {
  hip: [2, -18, 3],
  pel: [30, 0, 2],
  sp: [30, 0, 2],
  hd: [34, 0, 0],
  R: [-12, 88, 60, 12],
  L: [-12, 88, 60, 12],
  rc: [2, -6],
  lc: [0, -6]
}), keyframe(.42, {
  hip: [0, -19.5, 3],
  pel: [31, 0, -2],
  sp: [31, 0, -1],
  hd: [35, 14, -4],
  R: [-20, 74, 40, 30],
  L: [-20, 80, 50, 24],
  lw: [-90, 0, 0],
  rw: [-90, 0, 0]
}), keyframe(.53, {
  hip: [-3, -11, 3],
  pel: [16, 8, -7],
  sp: [12, 6, -2],
  hd: [10, 18, -10],
  R: [-8, 90, 40, 20],
  L: [2, 84, 60, 16],
  rc: [12, 0],
  lc: [2, 0]
}, "out"), keyframe(.58, {
  L: [15, 70, 41, 33]
}), keyframe(.66, {
  hip: [-1 + 2 * side, -12, 1],
  pel: [19, 8, 4 * side],
  sp: [13, 10, 5],
  hd: [0, 8, 0],
  L: [36, 42, 0, 46],
  R: [34, 64, 0, 46],
  lw: [50, -12, 0],
  rw: [20, -10, 0],
  rc: [0, 0],
  lc: [0, 0]
}), keyframe(.86, {
  hip: [0, -9, 0],
  pel: [18, 0, 0],
  sp: [12, 0, 0],
  hd: [0, 0, 0],
  R: [44, 32, -22, 70]
})], [ballKey(0, "R", [-26, 57, 16.5], {
  n: [-.5, -.4, .6]
}), heldBallKey(.045, "r"), ballRollKey(.13, 0), ballRollKey(.24, .4), ballRollKey(.32, .52), ballRollKey(.43, .5), ballRollKey(.51, .74), ballRollKey(.575, 1), heldBallKey(.58, "l"), ballKey(.68, "L", [25, 49, 16], {
  m: [.4, .9, .2]
}), ballKey(.72, "L", [23.5, 37.5, 17], {
  m: [.25, 1, -.2]
}), ballArcKey(.735, [23.5, 32.5, 18]), ballBounceKey(.817, 21, 18), ballKey(.94, "L", [21, 38, 15], {
  m: [.3, 1, -.1]
})], {
  onTheRun: 0,
  face: [[0, "focus"], [.3, "smug"], [.52, "grin"]],
  suits: (first, second) => trickPreference(second, "shrug") * (.6 + .5 * flairWeight(second) + .5 * comboIntensity(first)) * (1 - .6 * first.oppNear),
  steps: [createScriptedStep("L", .02, .15, 17, 9, 14, 4), createScriptedStep("R", .12, .26, -17, 7, -16, 4), leadTrickStep(side, .46, .6, 14, 9, 10, 4), trailTrickStep(side, .6, .76, -11, 0, -8, 5)]
});
const leashTricks = [leash, tugLeash];
const rainbowTricks = [rainbow, donkeyRainbow];
const haloTricks = [halo, trayHalo];
const rouletteTricks = [roulette, scaleRoulette];
const pendulumTricks = [pendulum, bellPendulum];
const shoulderTricks = [shoulderRoll, shoulderShrug];

export { haloTricks, leashTricks, pendulumTricks, rainbowTricks, rouletteTricks, shoulderTricks }
