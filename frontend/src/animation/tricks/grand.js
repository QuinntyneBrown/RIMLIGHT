// Trick tracks, dribble variants and stage poses. See issues 069.

import { elbowBend, headPitch, hipY, leftArm, motionSmoothstep, pelvisPitch, shoulderSpread, spinePitch, spineRoll } from '../../motion/decoder.js'
import { keepTricks, swapTricks } from './takes.js'
import { comboPreference, highSpeedWeight, lowSpeedWeight, trickOverlay } from './weights.js'

const varyTrickTake = (variants, original, name, overrides) => ({
  ...variants.find(entry => entry.name === original),
  name,
  ...overrides
});
const tallTrickOverlay = (pose, time) => {
  const value = motionSmoothstep(.12, .3, time);
  pose[hipY] = pose[hipY] * (1 - .8 * value) + 1.5 * value;
  pose[pelvisPitch] *= 1 - .75 * value;
  pose[spinePitch] -= (pose[spinePitch] + 7) * .9 * value;
  pose[headPitch] -= 7 * value;
  pose[spineRoll] += 8 * value;
  pose[leftArm] += (58 - pose[leftArm]) * value;
  pose[leftArm + shoulderSpread] += (34 - pose[leftArm + shoulderSpread]) * value;
  pose[leftArm + elbowBend] += (16 - pose[leftArm + elbowBend]) * value;
};
const grandTricks = {
  swap: {
    cross: [varyTrickTake(swapTricks.cross, "realWide", "grandWide", {
      wide: 1.22,
      out: [-29, 32, 15],
      floor: [3, 42],
      in: [29, 27, 31],
      push: [33, 33, 22],
      next: [31, 26],
      shape: trickOverlay({
        low: 8,
        bow: 9,
        fling: 30,
        tilt: 12,
        turn: .35,
        when: [0, .1, .36, .52]
      }),
      suits: comboPreference("g wide")
    }), varyTrickTake(swapTricks.cross, "realDart", "grandDart", {
      wide: 1.1,
      out: [-24, 32, 18],
      floor: [4, 27],
      in: [31, 26, 14],
      push: [38, 29, 10],
      next: [34, 20],
      shape: trickOverlay({
        low: 7,
        bow: 8,
        fling: 34,
        tilt: 14,
        turn: .3,
        when: [0, .1, .36, .52]
      }),
      suits: comboPreference("g dart"),
      away: .4
    }), varyTrickTake(swapTricks.cross, "realHang", "grandHang", {
      wide: 1.1,
      out: [-22, 31, 19],
      floor: [8, 26],
      in: [32, 27, 18],
      push: [37, 31, 8],
      next: [33, 20],
      shape: trickOverlay({
        low: 7,
        bow: 10,
        fling: 34,
        tilt: 14,
        turn: .3,
        when: [0, .1, .36, .52]
      }),
      suits: comboPreference("g hang"),
      away: .4
    })],
    legs: [varyTrickTake(swapTricks.legs, "realSplit", "grandSplit", {
      wide: 1.12,
      shape: trickOverlay({
        low: 9,
        bow: 7,
        fling: 34,
        tilt: 8,
        when: [0, .12, .4, .56]
      }),
      suits: comboPreference("g split")
    }), varyTrickTake(swapTricks.legs, "realStep", "grandStep", {
      wide: 1.3,
      in: [26, 34, -8],
      push: [27, 37, -8],
      next: [31, 14],
      shape: trickOverlay({
        low: 9,
        bow: 8,
        fling: 32,
        tilt: 10,
        when: [0, .12, .4, .56]
      }),
      suits: comboPreference("g step", .5)
    })],
    back: [varyTrickTake(swapTricks.back, "realTuck", "grandTuck", {
      wide: 1.3,
      shape: trickOverlay({
        low: 5,
        fling: 36,
        tilt: 10,
        when: [.02, .14, .4, .58]
      }),
      suits: comboPreference("g tuck")
    })],
    spin: [varyTrickTake(swapTricks.spin, "realA", "grandA", {
      wide: 1.3,
      shape: trickOverlay({
        low: 10,
        bow: 8,
        fling: 36,
        when: [0, .14, .44, .66]
      }),
      suits: comboPreference("g spin")
    }), varyTrickTake(swapTricks.spin, "realC", "grandC", {
      wide: 1.3,
      shape: trickOverlay({
        low: 10,
        bow: 8,
        fling: 36,
        when: [0, .14, .44, .66]
      }),
      suits: comboPreference("g spin c")
    })]
  },
  keep: {
    keyhole: [varyTrickTake(keepTricks.keyhole, "realRush", "grandRush", {
      wide: 1.25,
      shape: trickOverlay({
        low: 8,
        bow: 10,
        fling: 34,
        when: [0, .14, .4, .66]
      }),
      suits: comboPreference("g rush")
    }), varyTrickTake(keepTricks.keyhole, "realScoot", "grandScoot", {
      wide: 1.08,
      shape: trickOverlay({
        low: 7,
        bow: 12,
        fling: 34,
        when: [0, .14, .4, .66]
      }),
      suits: comboPreference("g scoot")
    })],
    inout: [varyTrickTake(keepTricks.inout, "realLunge", "grandLunge", {
      wide: 1.35,
      shape: trickOverlay({
        low: 6,
        bow: 6,
        fling: 34,
        tilt: -14,
        turn: .3,
        when: [0, .1, .34, .5]
      }),
      suits: comboPreference("g lunge")
    })],
    hesi: [varyTrickTake(keepTricks.hesi, "realEasy", "grandDare", {
      in: [-29, 62, 12],
      push: [-27, 55, 14],
      next: [-24, 20],
      shape: tallTrickOverlay,
      suits: (first, second) => comboPreference("g dare")(first, second) * lowSpeedWeight(first)
    }), varyTrickTake(keepTricks.hesi, "realGo", "grandRise", {
      in: [-27, 60, 18],
      push: [-26, 50, 20],
      next: [-24, 24],
      shape: trickOverlay({
        low: -3,
        bow: -9,
        fling: 26,
        when: [.1, .24, .36, .5]
      }),
      suits: (first, second) => comboPreference("g rise")(first, second) * highSpeedWeight(first)
    })]
  }
};

export { grandTricks }
