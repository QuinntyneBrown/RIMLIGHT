// Takeoff, finish and release pose recipes. See issues 068.

import { jumpShots } from '../../catalog/moves.js'
import { buildShotGripKeys, neutralShotLegs, shotReleaseLead, shotSetAt } from './timing.js'
import { buildShotArmTracks, followThroughKeys, followWithGuide } from './hands.js'
import { claviclePitch, clavicleRoll, elbowBend, fingerCurl, headPitch, headRoll, headYaw, hipX, hipY, hipZ, lazyClip, leftArm, leftLeg, legChannels, lookWeight, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, pelvisRoll, pelvisYaw, poseSize, rightArm, rightLeg, sampleKeyframes, shoulderPitch, shoulderSpread, shoulderTwist, spinePitch, spineRoll, thumbCurl, wristPitch, wristRoll } from '../../motion/decoder.js'
import { easeShootingLimb, guideHandWeights, heldFollowThroughs, initialLean, limitShotLean } from './constraints.js'
import { recordedClip, retimeTake } from '../recorded.js'
import { clipWithTail, compileBallPath, createChannelClip } from '../poses.js'
import { dipHeight, sampleShootingLegs } from './recordings.js'
import { shotLegPoses } from './poses.js'

// Align the takeoff, arm and landing recordings to the simulated shot timing in seconds, then layer the athlete’s follow-through and separate drop times for each arm.
function buildJumpShotMotion(shotId, clipName, shotStyle2, motion, overrides) {
  const shotTiming = jumpShots.find(record => record.id === shotId);
  const liftoffAt = shotTiming.liftoff;
  const idealReleaseAt = shotTiming.ideal;
  const landingAt = shotTiming.dur - .07;
  const {
    up: takeoffRecording,
    hands: armRecording,
    down: landingRecording
  } = motion;
  const armDropRecording = motion.drop ?? landingRecording;
  const setAt = shotSetAt(shotStyle2, shotTiming);
  const extensionAt = shotReleaseLead(shotTiming);
  const followThroughKeys2 = followThroughKeys(shotStyle2);
  const lastFollowOffset = followThroughKeys2[followThroughKeys2.length - 1][0];
  const quickDrop = shotStyle2.hands === "drop" || shotStyle2.follow === "done" || shotStyle2.follow === "short";
  const tailSeconds = Math.max(.5, landingRecording.out - landingRecording.down - .07);
  const clipEnd = shotTiming.dur + tailSeconds;
  const crouchAt = motionClamp(liftoffAt - (takeoffRecording.up - takeoffRecording.low) / 1.55, .055, .115);
  const usesSharedFollowTiming = followWithGuide.has(shotStyle2.follow);
  const holdSeconds = quickDrop ? .13 : usesSharedFollowTiming ? motionClamp(1.6 / shotStyle2.keep * (motion.hold ?? 1), .24, .44) : heldFollowThroughs.has(shotStyle2.follow) ? motionClamp(1.8 / shotStyle2.keep * (motion.hold ?? 1), .24, .64) : Math.max(lastFollowOffset, motionClamp(1.55 / shotStyle2.keep * (motion.hold ?? 1), .28, .58));
  const rightDropAt = Math.min(idealReleaseAt + holdSeconds, clipEnd - .42);
  const leftDropAt = quickDrop ? rightDropAt : Math.min(rightDropAt, idealReleaseAt + motionClamp(holdSeconds * (usesSharedFollowTiming ? .8 : guideHandWeights[shotStyle2.hands]), .17, .44));
  const landingTake = retimeTake(landingRecording.id, [[landingRecording.up - liftoffAt * 1.15, 0], [landingRecording.up, liftoffAt], [landingRecording.down, landingAt], [landingRecording.down + .07, landingAt + .07], [landingRecording.down + .14, landingAt + .14], [landingRecording.down + clipEnd - landingAt, clipEnd]], landingRecording.mirror);
  const takeoffTake = retimeTake(takeoffRecording.id, [[takeoffRecording.low - crouchAt * 1.4, 0], [takeoffRecording.low, crouchAt], [takeoffRecording.up, liftoffAt], [takeoffRecording.up + (takeoffRecording.down - takeoffRecording.up) * .5, motionLerp(liftoffAt, landingAt, .48)], [takeoffRecording.down, landingAt], [takeoffRecording.down + .4, landingAt + .4]], takeoffRecording.mirror);
  const armTake = retimeTake(armRecording.id, [[armRecording.load - crouchAt * 1.2, 0], [armRecording.load, crouchAt + .012], [armRecording.set, setAt], [armRecording.go, idealReleaseAt - .015], [armRecording.go + .05, idealReleaseAt + .04], [armRecording.drop, Math.max(rightDropAt + .05, idealReleaseAt + armRecording.drop - armRecording.go)], [armRecording.drop + .4, Math.max(rightDropAt + .05, idealReleaseAt + armRecording.drop - armRecording.go) + .4]]);
  const authoredArmClip = clipWithTail(`${clipName} arms`, shotTiming.dur, .6, () => buildShotArmTracks(shotStyle2, shotTiming));
  const recordedPose = new Float64Array(poseSize);
  const dropPose = new Float64Array(poseSize);
  const layerPose = new Float64Array(poseSize);
  const takeoffPose = new Float64Array(poseSize);
  let armOffsetClip = null;
  let legOffsetClip = null;
  let takeoffAtRelease = null;
  let postLandingPose = null;
  let crouchDepth = 0;
  let landingYaw = 0;
  let landingFullTurnsDeg = 0;
  const armBlendEnd = idealReleaseAt + followThroughKeys2[0][0] + .06;
  const followSampleLimit = idealReleaseAt + (heldFollowThroughs.has(shotStyle2.follow) && shotStyle2.hands !== "steer" ? followThroughKeys2.slice(0, 2) : followThroughKeys2)[heldFollowThroughs.has(shotStyle2.follow) && shotStyle2.hands !== "steer" ? Math.min(1, followThroughKeys2.length - 1) : followThroughKeys2.length - 1][0];
  const sampleArmTake = (first, second) => {
    sampleShootingLegs(armRecording, armTake.at(first), second);
  };
  const prepareShotLayers = () => {
    const items = [0, crouchAt + .012, motionLerp(crouchAt, setAt, .55), setAt, ...(shotStyle2.way === "rest" ? [motionLerp(setAt, extensionAt, .36)] : shotStyle2.way === "hitch" ? [motionLerp(setAt, extensionAt, .26), motionLerp(setAt, extensionAt, .5)] : []), extensionAt, idealReleaseAt, idealReleaseAt + followThroughKeys2[0][0], idealReleaseAt + followThroughKeys2[0][0] + .06];
    const apply = value2 => items.map(item => {
      sampleKeyframes(authoredArmClip, item, layerPose);
      sampleArmTake(item, recordedPose);
      return [item, [0, 1, 2, 3].map(item2 => layerPose[value2 + item2] - recordedPose[value2 + item2])];
    });
    armOffsetClip = createChannelClip(`${clipName} own`, armBlendEnd, {
      L: apply(leftArm),
      R: apply(rightArm)
    }, {
      lag: 0
    });
    const items2 = shotLegPoses[shotStyle2.legs];
    const apply2 = value2 => motionLerp(liftoffAt, landingAt, value2);
    const value = (motion.legs ?? .55) * shotStyle2.kick;
    const items3 = [0, 0, 0, 0];
    const apply3 = value2 => [[apply2(.04), items3], ...items2.map(item => [apply2(item[0]), item[value2].map((item2, index) => (item2 - neutralShotLegs[value2 - 1][index]) * value)]), [apply2(.93), items3]];
    const apply4 = value2 => [[apply2(.04), [0, 0]], ...items2.map(item => [apply2(item[0]), [(item[value2][0] - neutralShotLegs[value2 - 1][0]) * value, item[value2][1] * value]]), [apply2(.93), [0, 0]]];
    legOffsetClip = createChannelClip(`${clipName} legs`, clipEnd, {
      ll: apply3(1),
      rl: apply3(2),
      la: apply4(3),
      ra: apply4(4)
    }, {
      lag: 0
    });
    takeoffAtRelease = new Float64Array(poseSize);
    sampleShootingLegs(takeoffRecording, takeoffTake.at(idealReleaseAt), takeoffAtRelease);
    postLandingPose = new Float64Array(poseSize);
    sampleShootingLegs(landingRecording, landingRecording.down, postLandingPose);
    landingFullTurnsDeg = 360 * Math.round(postLandingPose[pelvisYaw] / 360);
    landingYaw = postLandingPose[pelvisYaw] - landingFullTurnsDeg;
    sampleShootingLegs(landingRecording, landingRecording.down + .2, postLandingPose);
    sampleShootingLegs(takeoffRecording, takeoffRecording.low, recordedPose);
    crouchDepth = motionLerp(-recordedPose[hipY], motionClamp(shotStyle2.low + 2, .55 * Math.max(4, -recordedPose[hipY]), 1.8 * Math.max(4, -recordedPose[hipY])), motion.depth ?? .7);
  };
  const trunkWeight = motion.trunk ?? .6;
  const launchSpeedInPoseUnits = 4 * shotTiming.hop / (landingAt - liftoffAt) / .0193;
  const blendedClip = recordedClip(clipName, clipEnd, landingTake, {
    flight: landingRecording.flat ? undefined : [liftoffAt, landingAt],
    base: {
      rf: [24, 2],
      lf: [24, 0]
    },
    shape: (first, second) => {
      if (!armOffsetClip) {
        prepareShotLayers();
      }
      const value = motionSmoothstep(idealReleaseAt + .02, landingAt - .05, second);
      first[pelvisYaw] -= landingFullTurnsDeg;
      if (second < landingAt) {
        first[pelvisYaw] = landingYaw + motionClamp(first[pelvisYaw] - landingYaw, -38, 38) * motionSmoothstep(landingAt - .3, landingAt, second);
      }
      sampleShootingLegs(takeoffRecording, takeoffTake.at(second), takeoffPose);
      const items = [];
      for (const item of [headPitch, headYaw, headRoll]) {
        items.push(.35 * motionLerp(takeoffPose[item] - takeoffAtRelease[item], first[item] - postLandingPose[item], value));
      }
      if (second < liftoffAt + .12) {
        takeoffPose[hipY] += (dipHeight(second, liftoffAt, crouchDepth, launchSpeedInPoseUnits) - takeoffPose[hipY]) * (1 - motionSmoothstep(liftoffAt + .01, liftoffAt + .12, second));
      }
      if (second > landingAt - .06) {
        first[hipY] *= 1 - .45 * motionSmoothstep(landingAt - .06, landingAt + .04, second) * motionSmoothstep(landingAt + .5, landingAt + .24, second);
      }
      for (let index = 0; index < leftArm; index++) {
        first[index] = takeoffPose[index] + (first[index] - takeoffPose[index]) * value;
      }
      for (let index2 = leftLeg; index2 < rightLeg + legChannels; index2++) {
        first[index2] = takeoffPose[index2] + (first[index2] - takeoffPose[index2]) * value;
      }
      sampleKeyframes(legOffsetClip, second, layerPose);
      for (let index3 = leftLeg; index3 < rightLeg + legChannels; index3++) {
        first[index3] += layerPose[index3];
      }
      if (second < liftoffAt) {
        const value2 = motionSmoothstep(0, crouchAt, second);
        const value3 = (1 - motionSmoothstep(crouchAt, liftoffAt, second)) * (motion.from ?? .6);
        const [from, from2, from3, from4, from5] = shotStyle2.from;
        const [deep, deep2, deep3, deep4, deep5] = shotStyle2.deep;
        first[hipX] += motionLerp(from, deep, value2) * value3;
        first[hipZ] += motionLerp(from2, deep2, value2) * value3;
        first[pelvisPitch] += motionLerp(from3, deep3, value2) * value3;
        first[pelvisYaw] += motionLerp(from4, deep4, value2) * value3;
        first[pelvisRoll] += motionLerp(from5, deep5, value2) * value3;
        first[spineRoll] -= motionLerp(from5, deep5, value2) * value3 * .4;
      }
      if (motion.stay) {
        const value4 = motion.stay * motionSmoothstep(.02, liftoffAt, second) * (1 - motionSmoothstep(liftoffAt + .02, landingAt - .1, second));
        const value5 = motion.stay * motionSmoothstep(liftoffAt - .03, liftoffAt + .03, second) * (1 - motionSmoothstep(liftoffAt + .06, landingAt - .14, second));
        first[hipZ] += value4;
        first[hipY] -= .3 * value4;
        first[leftLeg] += 1.9 * value5;
        first[rightLeg] += 1.1 * value5;
      }
      const value6 = motionSmoothstep(crouchAt, setAt, second) * (1 - motionSmoothstep(idealReleaseAt + .1, landingAt + .06, second)) * trunkWeight;
      first[pelvisPitch] += shotStyle2.lean * .8 * value6;
      first[spinePitch] += (shotStyle2.lean * .3 - shotStyle2.arch * .6) * value6;
      first[pelvisRoll] += shotStyle2.roll * value6;
      first[spineRoll] -= shotStyle2.roll * .35 * value6;
      first[pelvisYaw] += (shotStyle2.turn - takeoffAtRelease[pelvisYaw]) * motionSmoothstep(crouchAt, setAt, second) * (1 - motionSmoothstep(landingAt, landingAt + .35, second)) * trunkWeight;
      [headPitch, headYaw, headRoll].forEach((item5, index8) => {
        first[item5] = motionClamp(items[index8], -14, 14) + shotStyle2.head[index8] * value6 * 1.2;
      });
      limitShotLean(first, second, idealReleaseAt, landingAt, initialLean + .85 * Math.min(0, shotStyle2.lean), motionSmoothstep(crouchAt, liftoffAt, second));
      if (shotStyle2.off) {
        const value7 = motionSmoothstep(idealReleaseAt + .14, idealReleaseAt + .32, second) * (1 - motionSmoothstep(clipEnd - .35, clipEnd, second));
        first[lookWeight] *= 1 - .9 * value7;
        first[headYaw] += shotStyle2.off * value7;
      }
      if (shotStyle2.help) {
        const value8 = shotStyle2.help * motionSmoothstep(idealReleaseAt + .08, idealReleaseAt + .32, second) * (1 - motionSmoothstep(shotTiming.dur + .05, shotTiming.dur + .45, second));
        first[hipX] += 3 * value8;
        first[pelvisRoll] += 9 * value8;
        first[spineRoll] += 13 * value8;
        first[headRoll] += 11 * value8;
      }
      if (second < armBlendEnd) {
        sampleArmTake(second, recordedPose);
        sampleKeyframes(armOffsetClip, second, layerPose);
        for (const item2 of [leftArm, rightArm]) {
          for (let index4 = shoulderPitch; index4 <= elbowBend; index4++) {
            recordedPose[item2 + index4] += layerPose[item2 + index4];
          }
        }
      }
      sampleKeyframes(authoredArmClip, Math.min(second, followSampleLimit), layerPose);
      for (const item3 of [leftArm, rightArm]) {
        const value9 = item3 === leftArm ? leftDropAt : rightDropAt;
        const value10 = motionSmoothstep(idealReleaseAt + followThroughKeys2[0][0], armBlendEnd, second);
        const value11 = motionSmoothstep(value9 - .02, value9 + .38, second);
        const value12 = motionSmoothstep(value9 - .1, value9 + .22, second);
        if (value12 > 0) {
          sampleShootingLegs(armDropRecording, armDropRecording.drop + .85 * Math.max(0, second - value9), dropPose);
        }
        for (let index5 = shoulderPitch; index5 <= elbowBend; index5++) {
          const value13 = value10 < 1 ? motionLerp(recordedPose[item3 + index5], layerPose[item3 + index5], value10) : layerPose[item3 + index5];
          first[item3 + index5] = value12 > 0 ? motionLerp(value13, dropPose[item3 + index5], index5 === elbowBend ? value12 : value11) : value13;
        }
      }
      const value14 = motionSmoothstep(idealReleaseAt + .12, Math.max(rightDropAt, idealReleaseAt + .4), second) * (1 - motionSmoothstep(rightDropAt - .05, rightDropAt + .2, second));
      first[rightArm + shoulderPitch] -= 15 * value14;
      first[rightArm + elbowBend] += 13 * value14;
      for (const item4 of [leftArm, rightArm]) {
        const value15 = item4 === leftArm ? leftDropAt : rightDropAt;
        const value16 = motionSmoothstep(value15, value15 + .2, second);
        sampleKeyframes(authoredArmClip, Math.min(second, value15 + .02), layerPose);
        if (value16 > 0) {
          sampleShootingLegs(armDropRecording, armDropRecording.drop + .85 * (second - value15), dropPose);
        }
        for (let index6 = wristPitch; index6 <= wristRoll; index6++) {
          first[item4 + index6] = layerPose[item4 + index6] + (value16 > 0 ? (dropPose[item4 + index6] - layerPose[item4 + index6]) * value16 : 0);
        }
        for (let index7 = fingerCurl; index7 <= thumbCurl; index7++) {
          first[item4 + index7] = layerPose[item4 + index7] + (first[item4 + index7] - layerPose[item4 + index7]) * value16;
        }
        easeShootingLimb(first, item4, value16, motionSmoothstep(value15 - .12, value15 + .06, second) * (1 - motionSmoothstep(value15 + .14, value15 + .36, second)));
        const value17 = first[item4 + shoulderPitch];
        const distance = Math.hypot(value17, first[item4 + shoulderSpread]);
        first[item4 + elbowBend] = Math.max(3, first[item4 + elbowBend]);
        first[item4 + clavicleRoll] = motionClamp(value17 * .05, -7, 8);
        first[item4 + claviclePitch] = 1 + Math.max(0, distance - 40) * .09;
      }
      motion.grand?.(first, second, liftoffAt, idealReleaseAt, landingAt);
    }
  });
  const trailStart = Math.max(rightDropAt, idealReleaseAt + (motion.trail ?? (quickDrop ? 0 : motionClamp(1.7 / shotStyle2.keep * (motion.hold ?? 1), .36, .72))));
  const trailEnd = trailStart + .42;
  return {
    clip: Object.assign(blendedClip, {
      dur: shotTiming.dur
    }),
    take: takeoffTake,
    lands: {
      at: motionLerp(idealReleaseAt, landingAt, .4),
      take: landingTake
    },
    trail: trailStart > shotTiming.dur - .05 ? shotTrail(blendedClip, rightDropAt, trailStart, trailEnd) : undefined,
    track: compileBallPath(buildShotGripKeys(shotStyle2, shotTiming)),
    release: idealReleaseAt,
    planted: true,
    rise: 7,
    tail: tailSeconds,
    live: .3,
    beats: [liftoffAt, landingAt],
    vary: {
      pose: .22 + .25 * shotStyle2.loose,
      time: .3 + .4 * shotStyle2.loose
    },
    face: "focus",
    ...overrides
  };
}
function shotTrail(shot, start, end, duration = end + .42) {
  return {
    clip: lazyClip(`${shot.name} trail`, duration, {
      lag: 0,
      mask: {
        hips: 0,
        legs: 0,
        torso: .3,
        head: .4
      }
    }, () => {
      const value = Math.ceil(duration * 20);
      const value2 = (value + 1) * poseSize;
      const times = Float64Array.from({
        length: value + 1
      }, (first, second) => second / value * duration);
      const val = new Float64Array(value2);
      const float64Array = new Float64Array(value2);
      const float64Array2 = new Float64Array(poseSize);
      const rightArm2 = rightArm;
      const leftArm2 = leftArm;
      times.forEach((item, index3) => {
        const maxValue2 = Math.max(0, item - start);
        const value3 = motionSmoothstep(0, .2, maxValue2);
        const value4 = motionSmoothstep(0, end - start + .2, maxValue2);
        const value5 = motionSmoothstep(0, .26, maxValue2);
        sampleKeyframes(shot, Math.min(item, start), float64Array2);
        float64Array2[rightArm2 + shoulderPitch] -= 26 * value4;
        float64Array2[rightArm2 + elbowBend] += 16 * value4 + 5 * Math.sin(maxValue2 * 10.4) * value3;
        float64Array2[rightArm2 + shoulderSpread] += 6 * Math.sin(maxValue2 * 5.2) * value3;
        for (const [item2, item3] of [[shoulderPitch, 12], [shoulderSpread, 16], [shoulderTwist, 0], [elbowBend, 62]]) {
          float64Array2[leftArm2 + item2] += (item3 - float64Array2[leftArm2 + item2]) * value5;
        }
        val.set(float64Array2, index3 * poseSize);
      });
      for (let index = 0; index <= value; index++) {
        for (let index2 = 0; index2 < poseSize; index2++) {
          const maxValue = Math.max(0, index - 1);
          const minValue = Math.min(value, index + 1);
          float64Array[index * poseSize + index2] = (val[minValue * poseSize + index2] - val[maxValue * poseSize + index2]) / (times[minValue] - times[maxValue]);
        }
      }
      return {
        times,
        val,
        inn: float64Array,
        out: float64Array,
        mean: val.slice(0, poseSize),
        span: new Float64Array(poseSize)
      };
    }),
    tail: 0,
    trails: true,
    out: end,
    vary: 0,
    live: .3,
    face: "focus"
  };
}

export { buildJumpShotMotion, shotTrail }
