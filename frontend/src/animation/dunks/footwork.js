// Takeoff, finish and release pose recipes. See issues 068.

import { armChannels, captureHz, footChannels, footForward, footOffset, headPitch, hipX, hipY, hipZ, leftArm, leftLeg, legChannels, lookWeight, motionClamp, motionSmoothstep, pelvisPitch, pelvisRoll, pelvisYaw, poseSize, recordedChannels, recordedPoseChannels, rightArm, rightLeg, sampleKeyframes, sampleMotionFrame, shoulderPitch, shoulderSpread, spinePitch, spineRoll, spineYaw, wristPitch } from '../../motion/decoder.js'
import { getMotion } from '../../motion/load.js'
import { exitTailSeconds } from '../shots/exits.js'
import { recordedClip, retimeTake } from '../recorded.js'

const leftRise25 = {
  id: "off_l25",
  off: .53,
  land: 1.12
};
const leftRise28 = {
  id: "off_l28",
  off: .5,
  land: 1.02
};
const leftRise21 = {
  id: "off_l21",
  off: .62,
  land: 1.1
};
const rightRise26 = {
  id: "off_r26",
  off: .55,
  land: 1.14
};
const rightRise27 = {
  id: "off_r27",
  off: .57,
  land: 1.07
};
const rightRise22 = {
  id: "off_r22",
  off: .63,
  land: 1.14
};
const mirrorRise = marker => ({
  ...marker,
  mirror: true
});
const risesByFoot = [[leftRise21, mirrorRise(rightRise22), leftRise25, mirrorRise(rightRise26), leftRise28, mirrorRise(rightRise27)], [{
  id: "hop75b",
  off: 1.44,
  land: 2.05
}, {
  id: "hop143",
  off: 3.6,
  land: 4.08
}, {
  id: "layup",
  off: 3.08,
  land: 3.79
}, {
  id: "hop75",
  off: 1.07,
  land: 1.58
}, {
  id: "hop75b",
  off: 1.44,
  land: 2.05,
  mirror: true
}], [rightRise22, mirrorRise(leftRise21), rightRise26, mirrorRise(leftRise25), rightRise27, mirrorRise(leftRise28)]];
const landingMarkers = {
  deep: {
    id: "both13",
    off: 1.63,
    land: 2.24,
    to: 3.1
  },
  square: {
    id: "both42",
    off: 1.49,
    land: 2.13,
    to: 2.95
  },
  soft: {
    id: "both163",
    off: 1.49,
    land: 2.11,
    to: 2.9
  },
  quiet: {
    id: "both164",
    off: 1.32,
    land: 1.93,
    to: 2.7
  },
  short: {
    id: "both39",
    off: 1.32,
    land: 1.88,
    to: 2.65
  },
  long: {
    id: "long16",
    off: 2.47,
    land: 2.97,
    to: 3.85
  },
  sit: {
    id: "hop143",
    off: 3.6,
    land: 4.08,
    to: 4.9
  },
  brake: {
    id: "hop75",
    off: 1.07,
    land: 1.58,
    to: 2.4
  },
  give: {
    id: "hop75b",
    off: 1.44,
    land: 2.05,
    to: 2.85
  }
};
const mirrorDrop = marker => ({
  ...marker,
  mirror: true
});
const dropsByStance = {
  both: [landingMarkers.deep, 2.6],
  split: [landingMarkers.brake, 2.2],
  broad: [landingMarkers.deep, 7]
};
const dropsByStyle = {
  mass: [landingMarkers.deep, landingMarkers.square, landingMarkers.brake, mirrorDrop(landingMarkers.sit), landingMarkers.long, mirrorDrop(landingMarkers.deep), landingMarkers.sit, mirrorDrop(landingMarkers.square), mirrorDrop(landingMarkers.brake)],
  spring: [landingMarkers.soft, landingMarkers.give, landingMarkers.deep, mirrorDrop(landingMarkers.short), landingMarkers.sit, mirrorDrop(landingMarkers.soft), landingMarkers.square, mirrorDrop(landingMarkers.give), landingMarkers.long],
  quiet: [landingMarkers.quiet, landingMarkers.short, mirrorDrop(landingMarkers.give), landingMarkers.soft, mirrorDrop(landingMarkers.quiet), landingMarkers.sit, mirrorDrop(landingMarkers.short), landingMarkers.give],
  show: [landingMarkers.square, landingMarkers.long, mirrorDrop(landingMarkers.deep), landingMarkers.give, mirrorDrop(landingMarkers.soft), landingMarkers.brake, mirrorDrop(landingMarkers.long), landingMarkers.short, mirrorDrop(landingMarkers.square)]
};
const chooseRise = (persona, foot, variant, shortList) => {
  const values = shortList ? risesByFoot[foot].slice(0, foot === 1 ? 2 : 3) : risesByFoot[foot];
  return values[(Math.floor(persona.quirk("rise") * values.length) + Math.floor(variant / 3)) % values.length];
};
const takeoffSample = new Float64Array(recordedChannels);
const takeoffScratch = new Float64Array(recordedChannels);
function sampleDunkLegs(marker, time, pose) {
  const clip = getMotion().acts.get(marker.id);
  sampleMotionFrame(clip, motionClamp((time - clip.from) * captureHz, 0, clip.n - 1), !!marker.mirror, takeoffSample, takeoffScratch);
  for (let index = 0; index < recordedPoseChannels.length; index++) {
    pose[recordedPoseChannels[index]] = takeoffSample[index];
  }
  if (time > marker.off && time < marker.land) {
    pose[hipY] -= .5 * 9.81 * (time - marker.off) * (marker.land - time) / clip.unit;
  }
}
function unwindArmAngles(pitch, yaw, released) {
  const value = Math.hypot(pitch, yaw) || 1;
  const value2 = 360 - value;
  const value3 = released ? Math.min(1, Math.max(pitch / value, 225 / value2)) : pitch / value;
  return [-value3 * value2, -Math.sign(yaw) * Math.sqrt(1 - value3 * value3) * value2];
}
// Blend the captured takeoff into the authored finish, restarting interpolation 20 ms after rim contact and easing the legs, trunk and arms into the landing unless it is fully authored.
function blendDunkLegs(name, clip, timing) {
  const {
    L: liftoffAt,
    A: gatherAt,
    C: contactAt,
    O: rimOffAt,
    F: landingAt,
    D: actionDuration
  } = timing;
  const hasAuthoredLanding = !timing.drop;
  const clipEnd = hasAuthoredLanding ? Math.max(actionDuration, clip.dur) : actionDuration + exitTailSeconds;
  const [defaultLanding, stanceWidth] = dropsByStance[timing.on ?? "both"];
  const landingRecording = timing.drop ?? (timing.back ? mirrorDrop(defaultLanding) : defaultLanding);
  const takeoffRecording = timing.rise;
  const recordedFlightSeconds = landingRecording.land - landingRecording.off;
  const landingLead = Math.min(.24, recordedFlightSeconds * .42);
  const takeoffTake = retimeTake(takeoffRecording.id, [[takeoffRecording.off - liftoffAt * 1.1, 0], [takeoffRecording.off, liftoffAt], [takeoffRecording.off + .1, liftoffAt + .1], [takeoffRecording.off + (takeoffRecording.land - takeoffRecording.off) * .5, Math.max(liftoffAt + .16, contactAt - .16)], [takeoffRecording.land, Math.max(liftoffAt + .5, contactAt + .3)]], takeoffRecording.mirror);
  const landingTake = retimeTake(landingRecording.id, [[landingRecording.off - liftoffAt, 0], [landingRecording.off, liftoffAt], [landingRecording.land - landingLead, landingAt - landingLead], [landingRecording.land, landingAt], [landingRecording.land + .2, landingAt + .2], [Math.max(landingRecording.to, landingRecording.land + (clipEnd - landingAt) * .7), clipEnd]], landingRecording.mirror);
  const meanFootForwardAt = value => {
    const value2 = getMotion().acts.get(landingRecording.id);
    sampleMotionFrame(value2, motionClamp((landingTake.at(value) - value2.from) * captureHz, 0, value2.n - 1), !!landingRecording.mirror, takeoffSample, takeoffScratch);
    return (takeoffSample[footOffset + footForward] + takeoffSample[footOffset + footChannels + footForward]) / 2;
  };
  let settledFootForward = NaN;
  let liftoffHipHeight = NaN;
  const finishPose = new Float64Array(poseSize);
  const takeoffPose = new Float64Array(poseSize);
  const liftoffPose = new Float64Array(poseSize);
  const blendedClip = recordedClip(name, clipEnd, landingTake, {
    flight: [liftoffAt, landingAt],
    anew: contactAt + .02,
    shape: (target, second) => {
      sampleKeyframes(clip, Math.min(second, clip.dur), finishPose);
      const value = 1 - motionSmoothstep(liftoffAt - .01, gatherAt + .05, second);
      const value2 = 1 - motionSmoothstep(contactAt - .2, contactAt - .04, second);
      const maxValue = Math.max(value, timing.legs * value2);
      const maxValue2 = Math.max(value, timing.trunk * value2);
      if (maxValue > 0) {
        sampleDunkLegs(takeoffRecording, takeoffTake.at(second), takeoffPose);
        const value3 = 1 - motionSmoothstep(liftoffAt - .085, liftoffAt, second);
        if (second < liftoffAt) {
          if (liftoffHipHeight !== liftoffHipHeight) {
            sampleDunkLegs(takeoffRecording, takeoffTake.at(liftoffAt), liftoffPose);
            liftoffHipHeight = liftoffPose[hipY];
          }
          takeoffPose[hipY] = liftoffHipHeight - (4.2 + 2.4 * timing.deep) * (1 - motionClamp((second - .035) / (liftoffAt - .035), 0, 1) ** 2);
        }
        takeoffPose[pelvisPitch] += 7 * timing.deep * value3;
        takeoffPose[spinePitch] += 5 * timing.deep * value3;
        for (const item of [hipX, hipY, hipZ, pelvisPitch, pelvisRoll, spinePitch, spineRoll]) {
          finishPose[item] += (takeoffPose[item] - finishPose[item]) * maxValue2;
        }
        for (const item2 of [pelvisYaw, spineYaw]) {
          finishPose[item2] += (takeoffPose[item2] - finishPose[item2]) * maxValue2 * .6;
        }
        for (let index = leftLeg; index < rightLeg + legChannels; index++) {
          finishPose[index] += (takeoffPose[index] - finishPose[index]) * maxValue;
        }
      }
      if (second > contactAt + .02) {
        for (const item3 of [leftArm, rightArm]) {
          const distance = Math.hypot(finishPose[item3 + shoulderPitch], finishPose[item3 + shoulderSpread]);
          if (distance > 190 && finishPose[item3 + shoulderPitch] < 0) {
            finishPose[item3 + shoulderPitch] *= 1 - 360 / distance;
            finishPose[item3 + shoulderSpread] *= 1 - 360 / distance;
          }
        }
      }
      if (hasAuthoredLanding) {
        target.set(finishPose);
        return;
      }
      const value4 = motionSmoothstep(Math.max(rimOffAt + .02, landingAt - .34), landingAt - .07, second);
      const value5 = motionSmoothstep(Math.max(rimOffAt + .04, landingAt - .24), landingAt + .05, second);
      const value6 = motionSmoothstep(Math.max(rimOffAt + .1, landingAt - .16), landingAt + .17, second);
      target[pelvisYaw] += timing.yaw;
      target[pelvisPitch] += timing.pitch;
      for (let index2 = hipX; index2 < headPitch; index2++) {
        target[index2] = finishPose[index2] + (target[index2] - finishPose[index2]) * value5;
      }
      for (let index3 = headPitch; index3 < leftArm; index3++) {
        target[index3] = finishPose[index3] + (target[index3] - finishPose[index3]) * value5 * .6;
      }
      for (let index4 = leftLeg; index4 < rightLeg + legChannels; index4++) {
        target[index4] = finishPose[index4] + (target[index4] - finishPose[index4]) * value4;
      }
      for (const item4 of [leftArm, rightArm]) {
        for (let index5 = 0; index5 < armChannels; index5++) {
          const value7 = index5 < wristPitch ? value6 : value6 * .8;
          target[item4 + index5] = finishPose[item4 + index5] + (target[item4 + index5] - finishPose[item4 + index5]) * value7;
        }
      }
      target[lookWeight] = finishPose[lookWeight] + (.8 - finishPose[lookWeight]) * value5;
      if (settledFootForward !== settledFootForward) {
        settledFootForward = meanFootForwardAt(landingAt + .45);
      }
      const value8 = second - landingAt;
      const value9 = timing.sink * motionSmoothstep(-.02, .17, value8) * motionSmoothstep(.68, .2, value8);
      const value10 = timing.sink * motionSmoothstep(.01, .22, value8) * motionSmoothstep(.78, .26, value8);
      if (value10 > 0 || value9 > 0) {
        target[hipY] -= 6.5 * value9;
        target[hipZ] -= 3 * value10;
        target[pelvisPitch] += 13 * value10;
        target[spinePitch] += 15 * value10;
        target[headPitch] -= 17 * value10;
        for (const item5 of [leftArm, rightArm]) {
          target[item5 + shoulderPitch] += 10 * value10;
        }
      }
      const value11 = motionSmoothstep(landingAt - .34, landingAt - .02, second);
      if (value11 > 0) {
        target[hipZ] -= .8 * value11 * Math.max(0, meanFootForwardAt(Math.max(second, landingAt)) - settledFootForward);
      }
    }
  });
  return {
    clip: Object.assign(blendedClip, {
      dur: actionDuration
    }),
    take: takeoffTake,
    lands: {
      at: rimOffAt + (landingAt - rimOffAt) * .4,
      take: hasAuthoredLanding ? {
        ...landingTake,
        wide: stanceWidth
      } : landingTake,
      stays: true
    },
    tail: clipEnd - actionDuration
  };
}

export { blendDunkLegs, chooseRise, dropsByStyle, unwindArmAngles }
