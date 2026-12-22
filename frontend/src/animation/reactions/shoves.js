// Body motion, transfer, contact and reaction tracks. See issues 067.

import { hipY, hipZ, keyframe, leftArm, motionSmoothstep, pelvisPitch, pelvisYaw, rightArm, spinePitch, spineYaw, wristPitch, wristRoll, wristYaw } from '../../motion/decoder.js'
import { recordedClip, retimeTake } from '../recorded.js'
import { buildHandReachWindow } from '../reach.js'
import { movingSteal } from './steals.js'

const shoveContactAt = .145;
const shoveReleaseAt = .3;
const shoveOverAt = .52;
const shoveDuration = .82;
const shoveMarkers = {
  palms: {
    id: "g_rob",
    from: .09,
    there: .22,
    off: .335,
    over: .47,
    to: .58,
    both: true
  },
  aside: {
    id: "g_both",
    from: .07,
    there: .21,
    off: .3,
    over: .44,
    to: .57,
    both: true
  },
  stiff: {
    id: "g_stiff",
    from: 2.68,
    there: 2.87,
    off: 2.97,
    over: 3.17,
    to: 3.42,
    turn: .5
  }
};
// Aim one or both hands at the opponent’s chest around the 0.145 s beat, switch from grit to shout at 0.12 s and smug at 0.36 s, then fade the upper body from 0.44 to 0.82 s.
function buildShoveMove(variant, shoveMarkers2, overrides) {
  let initialPelvisYaw = 0;
  const handKeys = [keyframe(0, {
    rf: [14, -20],
    lf: [14, -20],
    rw: [50, -20, 0],
    lw: [50, -20, 0]
  }), keyframe(.13, {
    rf: [2, -30],
    lf: [2, -30],
    rw: [78, -58, 0],
    lw: [78, -58, 0]
  }), keyframe(.29, {
    rf: [4, -28],
    lf: [4, -28],
    rw: [80, -34, 0],
    lw: [80, -34, 0]
  }), keyframe(.5, {
    rf: [16, -16],
    lf: [16, -16],
    rw: [20, -8, 0],
    lw: [20, -8, 0]
  }), keyframe(.8, {
    rf: [20, -10],
    lf: [20, -10],
    rw: [10, 0, 0],
    lw: [10, 0, 0]
  })];
  return {
    clip: recordedClip(`shove:${variant}`, shoveDuration, retimeTake(shoveMarkers2.id, [[shoveMarkers2.from, 0], [shoveMarkers2.there, shoveContactAt], [shoveMarkers2.off, shoveReleaseAt], [shoveMarkers2.over, shoveOverAt], [shoveMarkers2.to, shoveDuration]], shoveMarkers2.mirror), {
      keys: handKeys,
      own: [rightArm + wristPitch, rightArm + wristYaw, rightArm + wristRoll, ...(shoveMarkers2.both ? [leftArm + wristPitch, leftArm + wristYaw, leftArm + wristRoll] : [])],
      mask: {
        legs: 0,
        head: .6,
        L: shoveMarkers2.both ? 1 : .5
      },
      shape: (first, second) => {
        if (second <= 0) {
          initialPelvisYaw = first[pelvisYaw];
        }
        const value = motionSmoothstep(.02, .17, second) * (1 - motionSmoothstep(.27, .52, second));
        const value2 = motionSmoothstep(.32, .6, second) * (1 - motionSmoothstep(.75, 1, second));
        first[pelvisYaw] = initialPelvisYaw + (first[pelvisYaw] - initialPelvisYaw) * (shoveMarkers2.turn ?? 1);
        first[pelvisPitch] += 13 * value - 4 * value2;
        first[spinePitch] += 9 * value - 7 * value2;
        first[hipY] -= 4 * value;
        first[hipZ] += 5 * value;
        if (!shoveMarkers2.both) {
          first[spineYaw] += 16 * value;
        }
      }
    }),
    passing: 0,
    into: .1,
    out: .44,
    tail: .001,
    trails: true,
    onTheRun: .4,
    live: .3,
    vary: {
      pose: .6,
      time: .4
    },
    beats: [shoveContactAt],
    rise: 8,
    face: [[0, "grit"], [.12, "shout"], [.36, "smug"]],
    reach: [...buildHandReachWindow(1, .02, .36, "chest", .88, .1, .14), ...(shoveMarkers2.both ? buildHandReachWindow(0, .03, .35, "chest", .84, .1, .14) : [])],
    ...overrides
  };
}
const shoveMoves = [buildShoveMove("palms", shoveMarkers.palms, {
  suits: value => 1.2 - .4 * movingSteal(value)
}), buildShoveMove("aside", shoveMarkers.aside, {}), buildShoveMove("stiff", shoveMarkers.stiff, {
  suits: value => .8 + .8 * movingSteal(value)
})];

export { shoveMoves }
