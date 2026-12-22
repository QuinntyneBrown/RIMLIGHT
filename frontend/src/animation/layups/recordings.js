// Takeoff, finish and release pose recipes. See issues 068.

import { armChannels, headPitch, hipX, hipZ, keyframe, leftArm, lookWeight, motionSmoothstep, pelvisPitch, pelvisYaw, poseSize, rightArm, sampleKeyframes, spinePitch, wristPitch, wristRoll, wristYaw } from '../../motion/decoder.js'
import { exitTailSeconds } from '../shots/exits.js'
import { recordedClip, retimeTake } from '../recorded.js'
import { initialLean, limitShotLean } from '../shots/constraints.js'
import { compileBallPath, heldBallKey } from '../poses.js'
import { shootingGrip } from '../shots/timing.js'
import layupMarkers from '../../data/animation/layups/recordings/layupMarkers.json' with {type:'json'}

const layupLandingLead = .07;
const defaultLayup = layupMarkers.layup;
const layupTimes = (marker, clock, duration) => [[Math.min(marker.off - .04, Math.max(marker.from, marker.off - clock.liftoff * 1.15)), 0], [marker.off, clock.liftoff], [marker.top, clock.release], [marker.land, clock.dur - layupLandingLead], [marker.to, duration]];
const layupWristChannels = [rightArm + wristYaw, rightArm + wristRoll, rightArm + wristPitch, leftArm + wristYaw, leftArm + wristRoll];
const layupWristKeys = (release, duration) => [keyframe(0, {
  rw: [34, -14, 0],
  lw: [20, -18, 0],
  rf: [16, -14],
  lf: [14, -16]
}), keyframe(release - .42, {
  rw: [20, -22, 0],
  lw: [6, -20, 0]
}), keyframe(release - .22, {
  rw: [-55, -34, 0],
  lw: [10, -14, 0],
  rf: [12, -18]
}), keyframe(release - .03, {
  rw: [-70, -34, 0],
  rf: [12, -18]
}), keyframe(release + .05, {
  rw: [-72, 40, 0],
  rf: [42, 4],
  lf: [18, -6]
}, "whip"), keyframe(release + .25, {
  rw: [-50, 34, 0],
  rf: [34, 4]
}), keyframe(duration, {
  rw: [10, 6, 0],
  lw: [12, 4, 0],
  rf: [24, 4],
  lf: [24, 4]
})];
const layupPose = new Float64Array(poseSize);
// Map the recording’s liftoff, apex and landing to action seconds, blend in the chosen hand motion and carry its ball track unless the variant supplies its own.
function blendLayupAndRunningShotMotion(actionTiming, recording, variant) {
  const clipEnd = actionTiming.dur + exitTailSeconds;
  const releaseAt = actionTiming.release;
  const landingAt = actionTiming.dur - layupLandingLead;
  const bodyTake = retimeTake(recording.id, layupTimes(recording, actionTiming, clipEnd), recording.mirror);
  const handMotion = variant.hands;
  const useBaseLayup = recording === defaultLayup && !handMotion;
  const defaultHandClip = handMotion ? null : recordedClip(`${variant.name} hands`, clipEnd, retimeTake(defaultLayup.id, layupTimes(defaultLayup, actionTiming, clipEnd)), {
    flight: [actionTiming.liftoff, landingAt],
    own: layupWristChannels,
    keys: layupWristKeys(releaseAt, clipEnd)
  });
  const handClip = handMotion ? handMotion.clip : defaultHandClip;
  const [leftArmWeight, rightArmWeight] = variant.arms ?? [1, 1];
  const trunkWeight = variant.trunk ?? (handMotion ? .6 : .85);
  const holdSecondsAfterRelease = variant.own ?? .1;
  const gatherWeight = variant.before ?? 0;
  const blendHandPose = (first, second) => {
    sampleKeyframes(handClip, Math.min(second, handClip.dur), layupPose, 0);
    const value = 1 - motionSmoothstep(releaseAt + holdSecondsAfterRelease, landingAt + .02, second);
    const value2 = useBaseLayup ? 1 : value;
    for (let index = 0; index < 2; index++) {
      for (let index2 = index ? rightArm : leftArm, index3 = index2 + armChannels; index2 < index3; index2++) {
        first[index2] += (layupPose[index2] - first[index2]) * (index ? rightArmWeight : leftArmWeight) * value2;
      }
    }
    if (useBaseLayup) {
      limitShotLean(first, second, releaseAt, landingAt, initialLean, motionSmoothstep(actionTiming.liftoff, releaseAt, second));
      return;
    }
    const value3 = motionSmoothstep(.02, actionTiming.liftoff + .1, second);
    const value4 = trunkWeight * value3 * (1 - motionSmoothstep(releaseAt + holdSecondsAfterRelease - .02, landingAt, second));
    const value5 = gatherWeight * (1 - motionSmoothstep(actionTiming.liftoff - .04, actionTiming.liftoff + .1, second));
    const maxValue = Math.max(value4, value5);
    for (let index4 = spinePitch; index4 < headPitch; index4++) {
      first[index4] += (layupPose[index4] - first[index4]) * maxValue;
    }
    for (let index5 = pelvisPitch; index5 < spinePitch; index5++) {
      first[index5] += (layupPose[index5] - first[index5]) * (index5 === pelvisYaw ? maxValue : Math.max(.55 * value4, value5));
    }
    if (value5 > 0) {
      for (const item of [hipX, hipZ]) {
        first[item] += (layupPose[item] - first[item]) * value5;
      }
    }
    limitShotLean(first, second, releaseAt, landingAt, initialLean, motionSmoothstep(actionTiming.liftoff, releaseAt, second));
    if (handMotion) {
      for (let index6 = headPitch; index6 < leftArm; index6++) {
        first[index6] += (layupPose[index6] - first[index6]) * value;
      }
      first[lookWeight] += (layupPose[lookWeight] - first[lookWeight]) * value;
    }
  };
  return {
    clip: Object.assign(recordedClip(variant.name, clipEnd, bodyTake, {
      flight: [actionTiming.liftoff, landingAt],
      own: layupWristChannels,
      keys: layupWristKeys(releaseAt, clipEnd),
      shape: blendHandPose
    }), {
      dur: actionTiming.dur
    }),
    take: bodyTake,
    track: variant.ball ? compileBallPath(variant.ball) : handMotion?.track ?? compileBallPath([heldBallKey(0, "r2", {
      m: shootingGrip
    }), heldBallKey(actionTiming.liftoff + .15, "r"), heldBallKey(actionTiming.dur - .05, "r")]),
    release: releaseAt,
    tail: exitTailSeconds,
    live: .25,
    steps: variant.steps,
    planted: variant.steps ? true : undefined,
    beats: [actionTiming.liftoff, landingAt],
    leaves: actionTiming.liftoff,
    vary: variant.vary ?? {
      pose: .35,
      time: .3
    },
    face: variant.face ?? handMotion?.face ?? "focus",
    suits: variant.suits,
    reach: handMotion?.reach,
    along: handMotion?.along
  };
}

export { blendLayupAndRunningShotMotion, layupMarkers }
