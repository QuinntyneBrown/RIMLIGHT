// Body motion, transfer, contact and reaction tracks. See issues 067.

import { armChannels, blendPose, keyframe, keyframedClip, leftArm, leftLeg, motionSmoothstep, poseSize, sampleKeyframes } from '../../motion/decoder.js'
import { diveWindow } from '../../catalog/moves.js'
import { recordedClip, retimeTake } from '../recorded.js'
import { compileBallPath, heldBallKey } from '../poses.js'
import { buildHandReachWindow } from '../reach.js'

const rollArmMask = new Float64Array(poseSize).fill(1, leftArm, leftArm + 2 * armChannels);
const rollArmOverlay = (duration, tracks, start, end) => {
  const value = keyframedClip("arms", duration, tracks, {});
  const float64Array = new Float64Array(poseSize);
  return (first, second) => {
    const value2 = motionSmoothstep(start, end, second);
    if (value2 > 0) {
      sampleKeyframes(value, second, float64Array);
      blendPose(first, float64Array, value2, rollArmMask);
    }
  };
};
const combineOverlays = (first, second) => (first2, second2) => {
  first?.(first2, second2);
  second(first2, second2);
};
const diveTailSeconds = .36;
const rollMarkers = {
  a: {
    id: "rollA",
    from: .36,
    hands: .72,
    back: 1.06,
    feet: 1.4,
    up: 1.74,
    off: .52,
    down: 1.44,
    end: 2.14
  },
  b: {
    id: "rollB",
    from: .37,
    hands: .78,
    back: 1.12,
    feet: 1.42,
    up: 1.76,
    off: .57,
    down: 1.44,
    end: 2.2
  },
  c: {
    id: "rollC",
    from: .34,
    hands: .68,
    back: 1.05,
    feet: 1.36,
    up: 1.68,
    off: .6,
    down: 1.45,
    end: 2.06
  }
};
// Align both hands with the 0.28 s grab, find the take’s departure and landing in 5 ms steps for the free and look channels, and carry the roll 0.36 s beyond the action.
function buildDiveAndRollMove(clipName, rollMarkers2, mirrorTake, scoreSuitability, shapeAtSourceTime) {
  const {
    dur: actionDuration,
    grabAt: grabTime
  } = diveWindow;
  const secondsAfterGrab = actionDuration - grabTime;
  const backTime = grabTime + secondsAfterGrab * .32;
  const rollThroughTime = grabTime + secondsAfterGrab * .58;
  const feetTime = grabTime + secondsAfterGrab * .7;
  const durationWithTail = actionDuration + diveTailSeconds;
  const rollTake = retimeTake(rollMarkers2.id, [[rollMarkers2.from, 0], [rollMarkers2.hands, grabTime], [rollMarkers2.back, backTime], [rollMarkers2.back + .2, rollThroughTime], [rollMarkers2.feet, feetTime], [rollMarkers2.up, actionDuration], [rollMarkers2.end, durationWithTail]], mirrorTake);
  const findActionTime = value => {
    let result = 0;
    for (; result < actionDuration && rollTake.at(result) < value;) {
      result += .005;
    }
    return result;
  };
  const departureTime = findActionTime(rollMarkers2.off);
  const landingTime = findActionTime(rollMarkers2.down);
  return {
    clip: Object.assign(recordedClip(clipName, durationWithTail, rollTake, {
      base: {
        rf: [8, -26],
        lf: [8, -26],
        look: 1
      },
      keys: [keyframe(0, {
        free: 0,
        look: 1
      }), keyframe(Math.max(.03, departureTime - .03), {
        free: 0
      }), keyframe(departureTime + .03, {
        free: 1
      }), keyframe(grabTime + .06, {
        look: .4
      }), keyframe(grabTime + .14, {
        look: 0
      }), keyframe(landingTime, {
        free: 1,
        look: 0
      }), keyframe(landingTime + .03, {
        free: .5
      }), keyframe(landingTime + .12, {
        look: 1
      }), keyframe(Math.min(landingTime + .24, durationWithTail - .04), {
        free: 0
      }), keyframe(durationWithTail, {
        look: 1
      })],
      shape: combineOverlays(shapeAtSourceTime && ((first, second) => shapeAtSourceTime(first, rollTake.at(second))), rollArmOverlay(durationWithTail, [keyframe(0, {
        R: [104, 12, -10, 30],
        L: [98, 14, -10, 34],
        rw: [6, -20, 0],
        lw: [6, -20, 0],
        rf: [6, -26],
        lf: [6, -26]
      }), keyframe(grabTime, {
        R: [112, 6, -8, 30],
        L: [108, 8, -8, 32],
        rw: [4, -10, 0],
        lw: [4, -10, 0]
      }), keyframe(grabTime + .06, {
        R: [84, 4, -26, 86],
        L: [84, 6, -28, 84]
      }), keyframe(grabTime + .13, {
        R: [50, 2, -44, 108],
        L: [50, 6, -48, 106],
        rw: [12, 6, 0],
        lw: [10, 4, 0]
      }), keyframe(feetTime, {
        R: [36, 6, -44, 112],
        L: [44, 8, -52, 108],
        rw: [16, 8, 0],
        lw: [12, 4, 0]
      }), keyframe(actionDuration, {
        R: [20, 20, -24, 98],
        L: [38, 12, -44, 98],
        rw: [20, 0, 0],
        lw: [20, 0, 0]
      }), keyframe(durationWithTail, {
        R: [12, 26, -14, 90],
        L: [32, 16, -40, 90],
        rw: [20, 0, 0],
        lw: [20, 0, 0]
      })], grabTime * .45, grabTime))
    }), {
      dur: actionDuration
    }),
    take: rollTake,
    track: compileBallPath([heldBallKey(0, "r2"), heldBallKey(actionDuration, "r2")]),
    planted: true,
    tail: diveTailSeconds,
    rise: 9,
    live: .2,
    face: "grit",
    vary: {
      pose: .3,
      time: .3
    },
    beats: [grabTime, landingTime],
    reach: [...buildHandReachWindow(1, .06, grabTime + .12, "ball", .9), ...buildHandReachWindow(0, .06, grabTime + .12, "ball", .75)],
    suits: scoreSuitability
  };
}
const tuckRollLeg = (pose, time) => {
  const value = motionSmoothstep(1.16, 1.34, time) * motionSmoothstep(1.72, 1.52, time);
  if (value > 0) {
    [48, 34, 26, 138].forEach((item, index) => {
      pose[leftLeg + index] += (item - pose[leftLeg + index]) * value * .85;
    });
  }
};
const diveSpeedWeight = context => motionSmoothstep(1.5, 4.5, context.speed);
const diveMoves = [buildDiveAndRollMove("dive:over", rollMarkers.a, false, (first, second) => .4 + 1.6 * diveSpeedWeight(first)), buildDiveAndRollMove("dive:round", rollMarkers.b, false, value => .4 + 1.6 * diveSpeedWeight(value)), buildDiveAndRollMove("dive:quick", rollMarkers.c, false, value => .8 + 1.2 * diveSpeedWeight(value), tuckRollLeg)];

export { diveMoves }
