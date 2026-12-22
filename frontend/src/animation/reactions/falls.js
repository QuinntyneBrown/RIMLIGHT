// Body motion, transfer, contact and reaction tracks. See issues 067.

import { recordedClip, retimeTake } from '../recorded.js'
import { hipY, keyframe, leftLeg, motionSmoothstep, rightLeg } from '../../motion/decoder.js'
import { brokenAnkles, knockedDown, stuffedWindow, stumbleWindow } from '../../catalog/moves.js'
import { stationaryBlock } from './defense.js'

// Optionally stretch the seated part of a fall, cue pain 0.04 s before impact and grit at the retimed feet marker, and keep any recording time beyond the action as a recovery tail.
function buildFallAndRecoveryMove(clipName, fallMarkers, actionTiming, mirrorTake, overrides = {}, shapePose) {
  const recordingEnd = fallMarkers.end;
  const {
    off: departureTime,
    sits: seatedSourceTimes,
    slow: slowedActionTimes
  } = fallMarkers;
  const impactTime = actionTiming.downAt;
  const feetTime = slowedActionTimes?.[2] ?? fallMarkers.feet;
  const fallTake = retimeTake(fallMarkers.id, [[0, 0], ...(seatedSourceTimes && slowedActionTimes ? [[impactTime + .1, impactTime + .1], [seatedSourceTimes[0], slowedActionTimes[0]], [seatedSourceTimes[1], slowedActionTimes[1]], [fallMarkers.feet, feetTime]] : []), [recordingEnd, recordingEnd]], mirrorTake);
  return {
    clip: Object.assign(recordedClip(clipName, recordingEnd, fallTake, {
      base: {
        rf: [14, -20],
        lf: [14, -20]
      },
      keys: [keyframe(0, {
        free: 0,
        look: .6,
        rf: [14, -20],
        lf: [14, -20]
      }), keyframe(departureTime, {
        free: 0
      }), keyframe(departureTime + .07, {
        free: 1
      }), keyframe(impactTime - .1, {
        look: 0,
        rf: [4, -34],
        lf: [4, -34]
      }), keyframe(impactTime + .3, {
        rf: [20, -10],
        lf: [20, -10]
      }), keyframe(feetTime - .3, {
        look: 0,
        rf: [8, -26],
        lf: [8, -26]
      }), keyframe(feetTime, {
        free: 1,
        look: .3
      }), keyframe(feetTime + .03, {
        free: .5
      }), keyframe(feetTime + .22, {
        free: 0
      }), keyframe(feetTime + .4, {
        look: 1
      }), keyframe(recordingEnd, {
        look: 1,
        rf: [22, 0],
        lf: [22, 0]
      })],
      shape: shapePose
    }), {
      dur: Math.min(recordingEnd, actionTiming.dur)
    }),
    take: fallTake,
    planted: true,
    sets: actionTiming === brokenAnkles ? 12 : 15,
    tail: Math.max(0, recordingEnd - actionTiming.dur),
    rise: 9,
    live: .15,
    face: [[0, "shock"], [impactTime - .04, "pain"], [feetTime, "grit"]],
    vary: {
      pose: .25,
      time: .15
    },
    beats: [impactTime, feetTime],
    ...overrides
  };
}
const bentAnkles = (pose, time) => {
  const value = motionSmoothstep(.62, .72, time) * motionSmoothstep(1.12, .94, time);
  if (value > 0) {
    for (const item of [leftLeg, rightLeg]) {
      pose[item + 4] += (Math.max(pose[item + 4], 24) - pose[item + 4]) * value;
    }
  }
};
const brokenAnkleMoves = [buildFallAndRecoveryMove("ankles:seat", {
  id: "aA",
  off: .05,
  feet: 1.45,
  end: 2.25,
  sits: [.84, 1.12],
  slow: [.78, 1.34, 1.58]
}, brokenAnkles, false, {
  suits: value => 1.2 - .4 * value.big
}), buildFallAndRecoveryMove("ankles:slip", {
  id: "aB",
  off: .06,
  feet: 1.42,
  end: 2.27
}, brokenAnkles, false, {
  suits: () => 1.2
}), buildFallAndRecoveryMove("ankles:trip", {
  id: "aC",
  off: .05,
  feet: 1.6,
  end: 2.52
}, brokenAnkles, false, {
  suits: value => .9 + 1.2 * value.big
}), buildFallAndRecoveryMove("ankles:knees", {
  id: "aD",
  off: .08,
  feet: 1.75,
  end: 2.39
}, brokenAnkles, false, {
  suits: (first, second) => (.9 + .4 * first.speed / 4) * (1 - .8 * second.style.heavy)
}, bentAnkles)];
const knockdownMoves = [buildFallAndRecoveryMove("knocked:fold", {
  id: "kA",
  off: .06,
  feet: 1.65,
  end: 2.59,
  sits: [1.2, 1.42],
  slow: [1.06, 1.62, 1.84]
}, knockedDown, false, {
  suits: value => 1 - .4 * value.big
}), buildFallAndRecoveryMove("knocked:flat out", {
  id: "kB",
  off: .06,
  feet: 1.75,
  end: 2.74
}, knockedDown, false, {
  suits: value => 1 + .6 * value.big
}), buildFallAndRecoveryMove("knocked:shoulder", {
  id: "kC",
  off: .06,
  feet: 1.65,
  end: 2.59,
  sits: [1.18, 1.4],
  slow: [1.04, 1.6, 1.84]
}, knockedDown, false, {
  suits: value => 1 - .3 * value.big
}), buildFallAndRecoveryMove("knocked:turned", {
  id: "kD",
  off: .06,
  feet: 1.7,
  end: 2.34
}, knockedDown, false, {
  suits: value => 1.1 - .5 * value.high
}), buildFallAndRecoveryMove("knocked:over", {
  id: "kE",
  off: .05,
  feet: 1.55,
  end: 2.19
}, knockedDown, false, {
  suits: value => value.big > .35 ? .4 + 1.6 * value.big : .08 + value.fire * .4
}), buildFallAndRecoveryMove("knocked:slide", {
  id: "kF",
  off: .06,
  feet: 1.55,
  end: 2.43,
  sits: [.97, 1.2],
  slow: [.96, 1.47, 1.69]
}, knockedDown, false, {
  suits: value => 1 - .5 * value.big
})];
// Lower the hips from 0.04 to 0.24 s, ease the offset away from 0.36 to 0.80 s and keep 0.30 s of planted recovery beyond the stumble.
function buildPlantedStumbleMove(variant, recordingId, hipDrop, overrides) {
  const durationWithTail = stumbleWindow.dur + .3;
  const stumbleTake = retimeTake(recordingId, [[0, 0], [durationWithTail, durationWithTail]]);
  return {
    clip: Object.assign(recordedClip(`stumble:${variant}`, durationWithTail, stumbleTake, {
      base: {
        rf: [8, -28],
        lf: [8, -28]
      },
      keys: [keyframe(0, {
        look: .4
      }), keyframe(.1, {
        look: 0
      }), keyframe(.42, {
        look: .3
      }), keyframe(.66, {
        look: 1
      }), keyframe(durationWithTail, {
        look: 1,
        rf: [22, -4],
        lf: [22, -4]
      })],
      shape: (first, second) => {
        first[hipY] -= hipDrop * motionSmoothstep(.04, .24, second) * motionSmoothstep(.8, .36, second);
      }
    }), {
      dur: stumbleWindow.dur
    }),
    take: stumbleTake,
    planted: true,
    sets: 13,
    tail: durationWithTail - stumbleWindow.dur,
    rise: 14,
    live: .15,
    face: [[0, "shock"], [.4, "grit"]],
    vary: {
      pose: .35,
      time: .2
    },
    ...overrides
  };
}
const plantedStumbles = [buildPlantedStumbleMove("back", "sA", 8, {
  suits: value => 1.3 * stationaryBlock(value) + .1
}), buildPlantedStumbleMove("low", "sB", 6, {
  suits: value => 1.2 * stationaryBlock(value) + .1
}), buildPlantedStumbleMove("side", "sC", 5, {
  suits: value => 1.4 * stationaryBlock(value) + .1
}), buildPlantedStumbleMove("turned", "sD", 5, {
  suits: value => 1.1 * stationaryBlock(value) + .1
})];
// Fit 0.84 s of recorded motion into the 0.80 s stumble without planting the feet, easing the hip drop away by 0.74 s and allowing the variant to replace the face cues.
function buildRunningStumbleMove(variant, recordingId, hipDrop, overrides) {
  const actionDuration = stumbleWindow.dur;
  const stumbleTake = retimeTake(recordingId, [[0, 0], [actionDuration, actionDuration + .04]].map(([item, item2]) => [item2, item]));
  return {
    clip: recordedClip(`stumble:${variant}`, actionDuration, stumbleTake, {
      base: {
        rf: [8, -28],
        lf: [8, -28]
      },
      keys: [keyframe(0, {
        look: .4
      }), keyframe(.1, {
        look: .1
      }), keyframe(.4, {
        look: .4
      }), keyframe(.66, {
        look: 1
      }), keyframe(actionDuration, {
        look: 1,
        rf: [30, 0],
        lf: [30, 0]
      })],
      shape: (first, second) => {
        first[hipY] -= hipDrop * motionSmoothstep(.02, .24, second) * motionSmoothstep(.74, .36, second);
      }
    }),
    planted: false,
    sets: 12,
    rise: 12,
    live: .15,
    face: [[0, "shock"], [.4, "grit"]],
    vary: {
      pose: .35,
      time: .2
    },
    ...overrides
  };
}
const runningStumbleWeight = context => motionSmoothstep(2.4, 3.8, context.speed);
const runningStumbles = [buildRunningStumbleMove("pitch", "rA", 11, {
  suits: value => 2 * runningStumbleWeight(value),
  face: "grit"
}), buildRunningStumbleMove("bump", "rB", 7, {
  suits: value => 2 * runningStumbleWeight(value)
}), buildRunningStumbleMove("heels", "rC", 6, {
  suits: value => 1.7 * runningStumbleWeight(value)
})];
// Match the blocked finisher’s pain cue to the 0.46 s beat, switch to grit at 0.90 s and preserve a planted 0.30 s tail after the 1.15 s reaction.
function buildStuffedReactionMove(variant, recordingId, scoreSuitability) {
  const durationWithTail = stuffedWindow.dur + .3;
  const reactionTake = retimeTake(recordingId, [[0, 0], [durationWithTail, durationWithTail]]);
  return {
    clip: Object.assign(recordedClip(`stuffed:${variant}`, durationWithTail, reactionTake, {
      base: {
        rf: [8, -28],
        lf: [8, -28]
      },
      keys: [keyframe(0, {
        look: .6
      }), keyframe(.12, {
        look: 0
      }), keyframe(.6, {
        look: .1
      }), keyframe(1, {
        look: 1
      }), keyframe(durationWithTail, {
        look: 1,
        rf: [22, -4],
        lf: [22, -4]
      })]
    }), {
      dur: stuffedWindow.dur
    }),
    take: reactionTake,
    planted: true,
    tail: durationWithTail - stuffedWindow.dur,
    rise: 14,
    live: .15,
    face: [[0, "shock"], [.46, "pain"], [.9, "grit"]],
    vary: {
      pose: .35,
      time: .2
    },
    beats: [.46],
    suits: scoreSuitability
  };
}
const stuffedMoves = [buildStuffedReactionMove("back", "bA", () => 1), buildStuffedReactionMove("turned", "bB", () => 1), buildStuffedReactionMove("deep", "bC", value => .7 + .5 * motionSmoothstep(.5, .9, value.high))];

export { brokenAnkleMoves, knockdownMoves, plantedStumbles, runningStumbles, stuffedMoves }
