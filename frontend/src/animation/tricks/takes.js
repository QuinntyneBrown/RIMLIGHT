// Trick tracks, dribble variants and stage poses. See issues 069.

import { handleWeight, highSpeedWeight, lowCrossoverOverlay, moderateSpeedWeight, movingPreference, recordedTrickWeight, skilledPreference, trickOverlay } from './weights.js'
import { motionSmoothstep } from '../../motion/decoder.js'

const swapTricks = {
  cross: [{
    name: "realSnap",
    id: "h_snap",
    go: 37.83,
    have: 37.95,
    out: [-18, 36.3, 12.6],
    floor: [1.3, 33.3],
    in: [20.7, 28, 21],
    push: [21.9, 31, 22.2],
    next: [24, 23],
    suits: skilledPreference("c snap")
  }, {
    name: "realQuick",
    id: "h_quick",
    go: 39.57,
    have: 39.69,
    out: [-24.5, 35.5, 16],
    floor: [1, 28],
    in: [18.5, 23.3, 30.2],
    push: [23.5, 31, 20.5],
    next: [24.1, 27.7],
    suits: (first, second) => skilledPreference("c quick")(first, second) * (.4 + handleWeight(second))
  }, {
    name: "realLow",
    id: "h_low",
    go: 10.96,
    have: 11.08,
    out: [-21, 35.2, 15.8],
    floor: [-14.3, 37],
    in: [5, 32, 33.8],
    push: [13, 32, 29],
    next: [19.3, 27],
    suits: skilledPreference("c low")
  }, {
    name: "realFlow",
    id: "h_flow",
    go: 7.62,
    have: 7.76,
    flip: true,
    out: [-19.5, 38.3, 15.8],
    floor: [-12.2, 31],
    in: [9.5, 29, 29],
    push: [14.3, 33, 32.3],
    next: [27, 28.5],
    suits: skilledPreference("c flow")
  }, {
    name: "realWide",
    id: "h_wide",
    go: 13.36,
    have: 13.52,
    flip: true,
    out: [-20.5, 34, 15],
    floor: [1.8, 36.3],
    in: [17.8, 36, 35],
    push: [26, 35, 31],
    next: [28, 29],
    suits: skilledPreference("c wide")
  }, {
    name: "realCarve",
    id: "h_carve",
    go: .54,
    have: .67,
    out: [-15, 36, 20],
    floor: [4, 28.2],
    in: [22, 30, 19],
    push: [29, 33, 13],
    next: [31, 20.5],
    suits: movingPreference("c carve"),
    away: .3
  }, {
    name: "realHang",
    id: "h_hang",
    go: .64,
    have: .78,
    out: [-13.4, 33, 18.7],
    floor: [9.7, 21.5],
    in: [26, 28.5, 17.5],
    push: [29.5, 31, 6.5],
    next: [28, 18.7],
    suits: movingPreference("c hang"),
    away: .3
  }, {
    name: "realDart",
    id: "h_dart",
    go: .51,
    have: .65,
    flip: true,
    out: [-16, 35, 18],
    floor: [4, 22],
    in: [24, 28.5, 12.5],
    push: [33, 29.2, 11],
    next: [30, 19.8],
    suits: movingPreference("c dart"),
    away: .3
  }, {
    name: "realSlash",
    id: "h_slash",
    go: .13,
    have: .27,
    flip: true,
    out: [-24, 36, 14],
    floor: [0, 18],
    in: [26, 38, 20],
    push: [24, 33, 24],
    next: [26, 23],
    suits: movingPreference("c slash"),
    away: .6
  }],
  legs: [{
    name: "realUnder",
    id: "h_under",
    go: 8.93,
    have: 9.08,
    out: [-17.6, 40.8, 17],
    floor: [4.5, 12.2],
    in: [13.8, 26.1, -4.4],
    push: [31.7, 38.7, -6.7],
    next: [23.5, 16.3],
    suits: value => recordedTrickWeight * moderateSpeedWeight(value)
  }, {
    name: "realSplit",
    id: "h_split",
    go: 12.72,
    have: 12.9,
    out: [-20.3, 47.2, 8.2],
    floor: [7, 13],
    in: [18.5, 32.4, -6.4],
    push: [21.3, 28, -11.5],
    next: [11.4, 21.6],
    suits: value => recordedTrickWeight * moderateSpeedWeight(value)
  }, {
    name: "realThread",
    id: "h_thread",
    go: 5.74,
    have: 5.91,
    out: [-11.4, 38.6, 8.7],
    floor: [1.3, 3.2],
    in: [18.7, 38.1, -9.8],
    push: [28.5, 36.5, -17.4],
    next: [17.3, 11.7],
    suits: value => recordedTrickWeight * moderateSpeedWeight(value)
  }, {
    name: "realStep",
    id: "h_step",
    go: 27.98,
    have: 28.14,
    out: [-25, 35, 13.7],
    floor: [16.2, 8.7],
    in: [22, 31, -6],
    push: [23, 35, -8],
    next: [28, 12],
    suits: value => recordedTrickWeight * moderateSpeedWeight(value)
  }],
  back: [{
    name: "realTuck",
    id: "h_tuck",
    go: 22.87,
    have: 22.99,
    out: [-19, 40, -8],
    floor: [2, -20],
    in: [20, 29, -15],
    push: [30, 34, -4],
    next: [27, 12],
    via: [[0, [-24, 38, 8]], [.045, [-22, 38, 0]]],
    suits: value => recordedTrickWeight * moderateSpeedWeight(value),
    early: .1
  }, {
    name: "realWrap",
    id: "h_wrap",
    go: 20.6,
    have: 20.75,
    via: [[0, [-24, 38, 8]], [.045, [-21.5, 38, 0]]],
    out: [-22, 37.2, -7.2],
    floor: [2.4, -21.3],
    in: [27.6, 36.9, -14],
    push: [32, 34, -10],
    next: [28.3, 10.5],
    suits: value => recordedTrickWeight * moderateSpeedWeight(value),
    early: .1
  }],
  spin: [{
    name: "realA",
    id: "h_spinA",
    go: .33,
    have: .6,
    pre: 1.12,
    post: 1.12,
    out: [12, 36, -25],
    floor: [12, -28],
    in: [11.8, 35, -29.2],
    push: [28, 46, -18],
    next: [35, 11],
    suits: () => .7 * recordedTrickWeight
  }, {
    name: "realB",
    id: "h_spinB",
    go: .4,
    have: .66,
    pre: 1.12,
    post: 1.12,
    out: [26, 44, 0],
    floor: [18, -4.5],
    in: [19.8, 47.4, .8],
    push: [30, 46, 6],
    next: [24.5, 17],
    suits: () => recordedTrickWeight
  }, {
    name: "realC",
    id: "h_spinC",
    go: .42,
    have: .7,
    flip: true,
    pre: 1.12,
    post: 1.12,
    out: [24, 58, -20],
    floor: [20, -20],
    in: [17.8, 44, -22],
    push: [20, 40, 0],
    next: [22, 12],
    suits: () => recordedTrickWeight
  }, {
    name: "realDeep",
    id: "h_spinB",
    go: .4,
    have: .66,
    pre: 1.12,
    post: 1.02,
    wide: 1.15,
    out: [27, 37, 0],
    floor: [20, -4],
    in: [21, 40, 2],
    push: [31, 40, 8],
    next: [28, 17],
    shape: trickOverlay({
      low: 6,
      bow: 6,
      fling: 26,
      when: [0, .14, .42, .62]
    }),
    suits: () => recordedTrickWeight
  }, {
    name: "realTall",
    id: "h_spinC",
    go: .42,
    have: .7,
    flip: true,
    pre: 1.08,
    post: .98,
    out: [24, 60, -20],
    floor: [20, -20],
    in: [18, 48, -20],
    push: [21, 45, 0],
    next: [24, 13],
    shape: trickOverlay({
      low: -4,
      bow: -7,
      fling: 14,
      when: [0, .14, .42, .62]
    }),
    suits: (first, second) => recordedTrickWeight * (.5 + .6 * motionSmoothstep(.8, 1.2, second.style.flair)) * (1 - .5 * first.oppNear)
  }],
  roulette: [{
    name: "realA",
    id: "h_spinA",
    go: .33,
    have: .6,
    pre: .95,
    post: 1.05,
    wide: 1.25,
    out: [17.5, 22, -26.7],
    floor: [18, -29],
    in: [18.8, 24, -27.2],
    push: [38, 50, -20],
    next: [40, 6],
    shape: lowCrossoverOverlay,
    suits: () => recordedTrickWeight
  }, {
    name: "realB",
    id: "h_spinB",
    go: .4,
    have: .66,
    pre: .95,
    post: 1.05,
    wide: 1.25,
    out: [40.8, 34.5, 0],
    floor: [31, 2],
    in: [26, 33, 7],
    push: [32, 44, 18],
    next: [28, 24],
    shape: lowCrossoverOverlay,
    suits: () => recordedTrickWeight
  }, {
    name: "realC",
    id: "h_spinC",
    go: .42,
    have: .7,
    flip: true,
    pre: .95,
    post: 1.05,
    wide: 1.25,
    out: [26.7, 41, -32],
    floor: [24, -28],
    in: [18, 33, -22],
    push: [19, 35, 0],
    next: [21, 16],
    shape: lowCrossoverOverlay,
    suits: () => recordedTrickWeight
  }],
  snatch: [{
    name: "realLunge",
    id: "h_lunge",
    go: 30.53,
    have: 30.74,
    out: [-12.5, 29.3, 19],
    floor: [-.5, 27],
    in: [25.5, 35.5, 38],
    push: [21, 45, 30],
    next: [22, 22],
    suits: () => recordedTrickWeight
  }, {
    name: "realDraw",
    id: "h_draw",
    go: 14.4,
    have: 14.62,
    out: [-18.5, 33.8, 18],
    floor: [-8, 29],
    in: [3, 36, 38],
    push: [9, 45, 36],
    next: [15, 27],
    suits: () => recordedTrickWeight
  }]
};
const keepTricks = {
  stepback: [{
    name: "realPull",
    id: "h_lunge",
    at: [[30.36, 0], [30.5, .114], [30.8, .37], [30.97, .5]],
    out: [-25, 34, 11],
    floor: [-26, 10],
    in: [-25, 44, 8],
    push: [-24, 40, 10],
    next: [-22, 15],
    suits: () => recordedTrickWeight
  }, {
    name: "realHaul",
    id: "h_draw",
    at: [[14.26, 0], [14.4, .114], [14.72, .37], [14.9, .5]],
    out: [-25, 34, 11],
    floor: [-26, 10],
    in: [-25, 44, 8],
    push: [-24, 40, 10],
    next: [-22, 15],
    suits: () => recordedTrickWeight
  }],
  inout: [{
    name: "realStutter",
    id: "h_stutter",
    at: [[.6, 0], [.71, .099], [1.03, .355], [1.1, .4]],
    out: [-16, 34, 20],
    floor: [-24, 24],
    in: [-22, 40, 24],
    push: [-22, 36, 22],
    next: [-21, 24],
    suits: movingPreference("i stutter")
  }, {
    name: "realSit",
    id: "h_sit",
    at: [[15.98, 0], [16.12, .1], [16.42, .355], [16.48, .4]],
    out: [-11, 31, 24],
    floor: [-20, 26],
    in: [-20, 38, 24],
    push: [-20, 36, 24],
    next: [-21, 24],
    suits: skilledPreference("i sit")
  }, {
    name: "realLunge",
    id: "h_lunge",
    at: [[29.4, 0], [29.53, .1], [29.78, .355], [29.83, .4]],
    out: [-15, 32, 33],
    floor: [-22, 30],
    in: [-19, 34, 32],
    push: [-20, 34, 30],
    next: [-21, 28],
    suits: skilledPreference("i lunge")
  }],
  hesi: [{
    name: "realGo",
    id: "h_go",
    at: [[.79, 0], [.93, .109], [1.25, .365], [1.3, .4]],
    out: [-20, 34, 20],
    floor: [-24, 24],
    in: [-22, 46, 24],
    push: [-22, 38, 22],
    next: [-21, 24],
    suits: movingPreference("h go")
  }, {
    name: "realBrake",
    id: "h_brake",
    at: [[1.22, 0], [1.33, .109], [1.62, .365], [1.66, .4]],
    out: [-26, 32, -1],
    floor: [-35.5, -3.7],
    in: [-27.5, 42.3, -1.5],
    push: [-22.5, 34.8, -1],
    next: [-27, 0],
    suits: movingPreference("h brake")
  }, {
    name: "realStall",
    id: "h_stall",
    at: [[.86, 0], [1, .109], [1.3, .365], [1.34, .4]],
    out: [-32, 35, 5],
    floor: [-32, 1],
    in: [-27.3, 47, -4.2],
    push: [-26.2, 35.8, -3.8],
    next: [-28, -3],
    suits: movingPreference("h stall")
  }, {
    name: "realEasy",
    id: "h_easy",
    at: [[2.28, 0], [2.4, .11], [2.7, .365], [2.74, .4]],
    out: [-22.3, 34.2, 17.5],
    floor: [-25, 19],
    in: [-29.5, 43, 15],
    push: [-26, 40, 16],
    next: [-24, 19],
    suits: skilledPreference("h easy")
  }],
  keyhole: [{
    name: "realBurst",
    id: "h_burst",
    at: [[.28, 0], [.45, .174], [.74, .43], [1.1, .72]],
    out: [-8.3, 28, 24],
    floor: [0, 44],
    in: [-19, 43, 26],
    push: [-18, 42, 29],
    next: [-18, 32],
    suits: () => recordedTrickWeight
  }, {
    name: "realRush",
    id: "h_rush",
    at: [[.68, 0], [.85, .174], [1.26, .43], [1.66, .72]],
    out: [-6, 23, 28],
    floor: [0, 47],
    in: [-17, 47, 30],
    push: [-8, 46, 32],
    next: [-10, 35],
    suits: () => recordedTrickWeight
  }, {
    name: "realScoot",
    id: "h_scoot",
    at: [[.72, 0], [.87, .174], [1.28, .43], [1.65, .72]],
    out: [-14, 33, 32],
    floor: [-3, 50],
    in: [-27, 37, 8],
    push: [-30, 37, 24],
    next: [-26, 28],
    suits: () => recordedTrickWeight
  }, {
    name: "realSurge",
    id: "h_surge",
    flip: true,
    at: [[3.04, 0], [3.2, .174], [3.62, .43], [3.98, .72]],
    out: [-11, 27, 23],
    floor: [-1, 46],
    in: [-28, 57, 22],
    push: [-17, 56, 26],
    next: [-15, 31],
    suits: () => recordedTrickWeight
  }, {
    name: "realChase",
    id: "h_chase",
    at: [[1.05, 0], [1.28, .174], [1.55, .43], [1.88, .72]],
    out: [-10.9, 29, 28],
    floor: [-2, 46],
    in: [-26, 42, 24],
    push: [-24, 42, 26],
    next: [-21, 32],
    suits: () => recordedTrickWeight
  }]
};
const doubleTakeTricks = {
  double: [{
    name: "realScram",
    id: "h_scram",
    at: [[23.14, 0], [23.2, .034], [23.32, .15], [23.4, .224], [23.52, .345], [23.9, .66]],
    out: [-18.7, 40.8, 7],
    floor: [-5.4, 32.9],
    in: [18.7, 28.5, 20.8],
    push: [20, 32.7, 13.2],
    next: [-1.5, 21],
    home: [-6, 32, 24],
    last: [-10, 30, 26],
    then: [-19, 25],
    suits: value => recordedTrickWeight * (1 - .4 * highSpeedWeight(value))
  }]
};

export { doubleTakeTricks, keepTricks, swapTricks }
