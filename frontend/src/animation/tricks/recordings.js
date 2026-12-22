// Trick tracks, dribble variants and stage poses. See issues 069.

import { tricks } from '../../catalog/moves.js'
import { keyframe, leftArm, motionClamp, rightArm, wristRoll, wristYaw } from '../../motion/decoder.js'
import { recordedClip, retimeTake } from '../recorded.js'
import { ballArcKey, ballBounceKey, ballKey, compileBallPath, heldBallKey } from '../poses.js'
import { remapTrickBallKeys, trickExchangeTimes, trickTimeMap } from './timing.js'

const recordedTrickClocks = Object.fromEntries(tricks.map(record => [record.id, record]));
const trickHandMask = [rightArm + wristYaw, rightArm + wristRoll, leftArm + wristYaw, leftArm + wristRoll];
const leadBallTime = time => motionClamp(time * .42, .066, .1);
const alignTrickTake = (recording, times) => ({
  ...retimeTake(recording.id, times, !!recording.flip),
  wide: recording.wide
});
const recordedExitKeys = (hand, start, catchPoint2, releasePoint, bounce) => {
  const value = hand === "L" ? 1 : -1;
  const apply = (x, y, z) => hand === "L" ? {
    m: [x, y, z]
  } : {
    n: [-x, y, z]
  };
  return [ballKey(start, hand, catchPoint2, apply(.6, .8, -.15)), ballKey(start + .05, hand, [catchPoint2[0] + (releasePoint[0] - catchPoint2[0]) * .4 + value, catchPoint2[1] + 2, catchPoint2[2] + (releasePoint[2] - catchPoint2[2]) * .4], apply(.4, .95, -.1)), ballKey(start + .104, hand, releasePoint, apply(.2, 1, -.1)), ballArcKey(start + .12, [releasePoint[0], releasePoint[1] - 4, releasePoint[2]]), ballBounceKey(start + .217, bounce[0], bounce[1]), ballKey(start + .34, hand, [bounce[0], releasePoint[1] + 2, bounce[1] - 1], apply(.2, 1, -.1))];
};
function buildRecordedTrick(id, side, variant, take, ball, keys) {
  const recordedTrickClock = recordedTrickClocks[id];
  const value = side < 0 ? variant.away ?? 1 : 1;
  const {
    was
  } = trickTimeMap(id);
  const {
    shape
  } = variant;
  return {
    clip: recordedClip(`${id}${side < 0 ? "-" : ""}:${variant.name}`, recordedTrickClock.dur, take, {
      own: trickHandMask,
      shape: shape && ((first, second) => shape(first, was(second))),
      over: variant.over,
      base: {
        rf: [18, -14],
        lf: [18, -16],
        look: .8
      },
      keys: variant.keys ?? keys
    }),
    take,
    track: compileBallPath(ball, variant.early ?? .12),
    live: .3,
    rise: 8,
    vary: {
      pose: .25,
      time: .4,
      ball: .4
    },
    face: "focus",
    suits: (first, second) => value * variant.suits(first, second),
    ...variant.o
  };
}
// Align the recording's release and catch with a bounce at 60% of swapAt and a left-hand catch at swapAt, clamping the default lead-in and follow-through rates to 0.9–1.3.
function buildHandSwapTrickFromTake(trickId, exitSign, variant) {
  const trick = recordedTrickClocks[trickId];
  const swapSeconds = trick.swapAt;
  const bounceSeconds = swapSeconds * .6;
  const releaseSeconds = bounceSeconds - leadBallTime(bounceSeconds);
  const durationSeconds = trick.dur;
  const transferRate = (variant.have - variant.go) / (swapSeconds - releaseSeconds);
  const leadInRate = variant.pre ?? motionClamp(transferRate, .9, 1.3);
  const followThroughRate = variant.post ?? motionClamp(transferRate, .9, 1.3);
  return buildRecordedTrick(trickId, exitSign, variant, alignTrickTake(variant, [[variant.go - releaseSeconds * leadInRate, 0], [variant.go, releaseSeconds], [variant.have, swapSeconds], [variant.have + (durationSeconds - swapSeconds) * followThroughRate, durationSeconds]]), [...(variant.via ? variant.via.map(([item, item2]) => ballKey(trickTimeMap(trickId)(item), "R", item2, {
    n: [-.7, .7, 0]
  })) : [heldBallKey(0, "r")]), ballArcKey(releaseSeconds, variant.out), ballBounceKey(bounceSeconds, variant.floor[0], variant.floor[1]), ...recordedExitKeys("L", swapSeconds, variant.in, variant.push, variant.next)], [keyframe(0, {
    rw: [0, -14, 0],
    lw: [0, 6, 0]
  }), keyframe(releaseSeconds, {
    rw: [0, 26, 0],
    rf: [26, -6]
  }, "out"), keyframe(swapSeconds - .03, {
    lw: [0, -22, 0],
    lf: [12, -20]
  }), keyframe(swapSeconds + .02, {
    rw: [0, 34, 0]
  }), keyframe(swapSeconds + .05, {
    lw: [0, -24, 0]
  }), keyframe(swapSeconds + .12, {
    lw: [0, 22, 0],
    lf: [24, -10]
  }, "out"), keyframe(Math.max(durationSeconds, swapSeconds + .13), {
    rw: [0, 8, 0],
    lw: [0, 0, 0]
  })]);
}
function sameHandTrick(id, side, variant) {
  const dur = recordedTrickClocks[id].dur;
  const [value, value2] = trickExchangeTimes(id);
  const value3 = value - leadBallTime(value);
  const [at, at2, at3, at4] = variant.at;
  const value4 = motionClamp((at2[0] - at[0]) / (at2[1] - at[1]), .9, 1.15);
  const value5 = motionClamp((at4[0] - at3[0]) / (at4[1] - at3[1]), .95, 1.1);
  return buildRecordedTrick(id, side, variant, alignTrickTake(variant, [[at2[0] - value3 * value4, 0], [at2[0], value3], [at3[0], value2], [at3[0] + (dur - value2) * value5, dur]]), [heldBallKey(0, "r"), ballArcKey(value3, variant.out), ballBounceKey(value, variant.floor[0], variant.floor[1]), ...recordedExitKeys("R", value2, variant.in, variant.push, variant.next)], [keyframe(0, {
    rw: [0, -22, 0],
    lw: [0, 0, 0]
  }), keyframe(value3 - .04, {
    rw: [0, -14, 0]
  }), keyframe(value3 + .01, {
    rw: [0, 28, 0],
    rf: [26, -6]
  }, "out"), keyframe(value2 - .03, {
    rw: [0, -22, 0],
    rf: [14, -18]
  }), keyframe(value2 + .05, {
    rw: [0, -20, 0]
  }), keyframe(value2 + .12, {
    rw: [0, 24, 0]
  }, "out"), keyframe(Math.max(dur, value2 + .13), {
    rw: [0, 0, 0]
  })]);
}
const alignTrickMarkers = (id, recording, markers, mirror) => {
  const callback = trickTimeMap(id);
  const value = markers.length - 1;
  const [marker, marker2] = markers[value - 1];
  const [marker3, marker4] = markers[value];
  return retimeTake(recording, markers.map(([item, item2], index) => index < value ? [item, callback(item2)] : [marker + (callback(marker4) - callback(marker2)) * motionClamp((marker3 - marker) / (marker4 - marker2), .95, 1.1), callback(marker4)]), !!mirror);
};
// Retime the recorded double cross, its two releases and the wrist keys together so the right hand recovers the ball at 0.350 seconds before the next dribble.
function buildDoubleCrossFromTake(trickId, exitSign, variant) {
  const toActionSeconds = trickTimeMap(trickId);
  return buildRecordedTrick(trickId, exitSign, variant, {
    ...alignTrickMarkers(trickId, variant.id, variant.at, variant.flip),
    wide: variant.wide
  }, remapTrickBallKeys(trickId, [heldBallKey(0, "r"), ballArcKey(.034, variant.out), ballBounceKey(.09, variant.floor[0], variant.floor[1]), ballKey(.15, "L", variant.in, {
    m: [.8, .6, -.2]
  }), ballKey(.195, "L", variant.push, {
    m: [.7, .8, -.1]
  }), ballArcKey(.224, [variant.push[0] - 2, variant.push[1] - 4, variant.push[2]]), ballBounceKey(.28, variant.next[0], variant.next[1]), ballKey(.28 + .065, "R", variant.home, {
    n: [-.8, .6, -.2]
  }), ...recordedExitKeys("R", .48, variant.last, [variant.last[0], variant.last[1] + 1, variant.last[2]], variant.then)]), [keyframe(0, {
    rw: [0, -14, 0],
    lw: [0, 4, 0]
  }), keyframe(.034, {
    rw: [0, 26, 0],
    rf: [26, -6]
  }, "out"), keyframe(.13, {
    lw: [0, -22, 0],
    lf: [12, -20]
  }), keyframe(.17, {
    rw: [0, 24, 0],
    lw: [0, -20, 0]
  }), keyframe(.224 + .01, {
    lw: [0, 28, 0],
    lf: [26, -8]
  }, "out"), keyframe(.28 + .03, {
    rw: [0, -22, 0],
    rf: [14, -18]
  }), keyframe(.48 + .05, {
    rw: [0, -20, 0],
    lw: [0, 8, 0]
  }), keyframe(.48 + .12, {
    rw: [0, 24, 0]
  }, "out"), keyframe(.66, {
    rw: [0, 4, 0],
    lw: [0, 0, 0]
  })].map(item => ({
    ...item,
    t: toActionSeconds(item.t)
  })));
}
// Layer authored arms over a recording for moves such as Halo, retime the ball keys and convert action seconds back to authored time for pose adjustments.
function buildTrickWithAuthoredArms(trickId, exitSign, variant) {
  const take = {
    ...alignTrickMarkers(trickId, variant.id, variant.at, variant.flip),
    wide: variant.wide
  };
  const directionWeight = exitSign < 0 ? variant.away ?? 1 : 1;
  const {
    was: toAuthoredSeconds
  } = trickTimeMap(trickId);
  const {
    shape: shapePose
  } = variant;
  return {
    clip: recordedClip(`${trickId}${exitSign < 0 ? "-" : ""}:${variant.name}`, recordedTrickClocks[trickId].dur, take, {
      base: {
        look: .8
      },
      over: {
        clip: variant.arms.clip,
        mask: {
          L: 1,
          R: 1
        }
      },
      shape: shapePose && ((first, second) => shapePose(first, toAuthoredSeconds(second)))
    }),
    take,
    track: compileBallPath(remapTrickBallKeys(trickId, variant.ball), variant.early ?? .085),
    live: .3,
    rise: 8,
    vary: {
      pose: .25,
      time: .4,
      ball: .4
    },
    face: "grin",
    suits: (first, second) => directionWeight * variant.suits(first, second),
    ...variant.o
  };
}

export { buildDoubleCrossFromTake, buildHandSwapTrickFromTake, buildTrickWithAuthoredArms, recordedExitKeys, sameHandTrick }
