// Individual style, gestures, samples and blending. See issues 065.

import { armChannels, captureHz, clavicleRoll, elbowBend, headPitch, headRoll, headYaw, hipX, hipY, hipZ, leftArm, makePose, mirrorPose, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, pelvisRoll, pelvisYaw, poseSize, radiansPerTurn, recordedChannels, rightArm, sampleMotionFrame, shoulderPitch, shoulderSpread, shoulderTwist, spinePitch, spineRoll, spineYaw, wristPitch, wristRoll, wristYaw } from '../motion/decoder.js'
import { getMotion } from '../motion/load.js'

const idlePose = (offsets, ...armWeights) => {
  const pose = makePose(offsets);
  const pose2 = new Float64Array(poseSize);
  mirrorPose(pose2, pose);
  return [{
    pose,
    shoes: armWeights,
    own: [0, 0]
  }, {
    pose: pose2,
    shoes: [-armWeights[4], armWeights[5], armWeights[6], armWeights[7], -armWeights[0], armWeights[1], armWeights[2], armWeights[3]],
    own: [0, 0]
  }];
};
const idleArmWeights = ([value, value2], left, right) => [{
  ...value,
  own: [left, right]
}, {
  ...value2,
  own: [right, left]
}];
const idlePoses = {
  bounce: idlePose({
    hip: [1.2, -3.4, 0],
    pel: [6, 6, 3],
    sp: [7, -8, -3],
    hd: [0, 0, 3],
    L: [24, 15, -8, 62],
    R: [10, 17, -4, 48],
    lw: [26, 4, 0],
    rw: [30, 8, 0],
    lf: [40, 6],
    rf: [34, 6]
  }, 6.5, 2.5, 10, 6, -7.5, -4, 16, 11),
  heavy: idlePose({
    hip: [-1.5, -2, 1.5],
    pel: [-3, -5, -3],
    sp: [7, 6, 4],
    hd: [2, 0, -2],
    L: [4, 21, 2, 26],
    R: [9, 20, -6, 32],
    lw: [34, 10, 0],
    rw: [38, 10, 0],
    lf: [40, 8],
    rf: [44, 8]
  }, 9, -1, 22, 0, -8.5, 2.5, 18, 0),
  cool: idleArmWeights(idlePose({
    hip: [-4.6, -2, .5],
    pel: [2, 7, 8],
    sp: [2, -10, -10],
    hd: [-2, 8, 6],
    L: [2, 14, 2, 24],
    R: [-22, 42, 8, 92],
    lw: [16, 8, 0],
    rw: [-8, -42, 10],
    lf: [26, 6],
    rf: [36, -10],
    rc: [4, -4]
  }, 8, 5, 30, 0, -6.5, -1.5, 8, 0), 0, 1),
  stoic: idlePose({
    hip: [.8, -1.3, 0],
    pel: [1, 3, 1.5],
    sp: [1, -3, -1.5],
    hd: [1, 0, 1],
    L: [2, 11, 2, 14],
    R: [4, 12, 0, 17],
    lw: [24, 6, 0],
    rw: [22, 6, 0],
    lf: [30, 6],
    rf: [28, 6]
  }, 6.5, .5, 12, 0, -6.5, -1, 14, 0),
  loose: idlePose({
    hip: [3.4, -2.4, 1.6],
    pel: [-3, -9, -6],
    sp: [9, 10, 8],
    hd: [-2, -6, -8],
    L: [10, 9, 4, 30],
    R: [-6, 12, 6, 20],
    lw: [10, 14, 0],
    rw: [8, 16, 0],
    lf: [22, 4],
    rf: [18, 2],
    lc: [-3, 4],
    rc: [-4, 5]
  }, 6, -1, 12, 0, -8, 6, 26, 0),
  proud: idlePose({
    hip: [-1.8, -1.5, 1],
    pel: [-1, 8, 4],
    sp: [-5, -10, -5],
    hd: [0, 4, 3],
    L: [-8, 21, 6, 30],
    R: [-14, 24, 6, 38],
    lw: [20, 8, 0],
    rw: [24, 6, 0],
    lf: [44, 10],
    rf: [50, 12],
    lc: [2, -6],
    rc: [2, -6]
  }, 8, 2.5, 24, 0, -7, -2, 20, 0),
  lazy: idlePose({
    hip: [-5.2, -2.2, 0],
    pel: [-2, 12, 9],
    sp: [6, -13, -12],
    hd: [2, 6, 7],
    L: [8, 8, 6, 22],
    R: [-5, 12, 0, 12],
    lw: [14, 12, 0],
    rw: [16, 10, 0],
    lf: [22, 4],
    rf: [24, 4],
    lc: [-4, 3],
    rc: [3, 0]
  }, 7.5, 7, 34, 0, -7, -2, 6, 0),
  side: idlePose({
    hip: [1.2, -2.6, -1.6],
    pel: [3, -24, -3],
    sp: [4, 9, 3],
    hd: [0, 8, -2],
    L: [16, 10, -4, 34],
    R: [-12, 16, 4, 26],
    lw: [20, 6, 0],
    rw: [20, 10, 0],
    lf: [28, 4],
    rf: [32, 6]
  }, 5, 8, -10, 0, -5, -7.5, 48, 0),
  toe: idlePose({
    hip: [-4.4, -1.8, 1.4],
    pel: [1, -9, 6],
    sp: [3, 6, -8],
    hd: [0, -4, 5],
    L: [-7, 12, 2, 16],
    R: [9, 13, -4, 30],
    lw: [18, 10, 0],
    rw: [20, 6, 0],
    lf: [26, 5],
    rf: [28, 5]
  }, 1.5, -9.5, 16, 34, -6, 1.5, 12, 0),
  wide: idlePose({
    hip: [.6, -4, -1],
    pel: [4, 2, 1],
    sp: [1, -2, -1],
    hd: [3, 0, 0],
    L: [6, 20, 0, 30],
    R: [3, 22, 2, 34],
    lw: [26, 8, 0],
    rw: [30, 8, 0],
    lf: [42, 8],
    rf: [42, 8]
  }, 13, 1, 26, 0, -13, -1, 24, 0),
  slouch: idlePose({
    hip: [1.6, -3, 2.4],
    pel: [-6, 3, -3],
    sp: [15, -2, 4],
    hd: [-6, 0, -3],
    L: [12, 8, 2, 16],
    R: [14, 9, 0, 20],
    lw: [34, 14, 0],
    rw: [38, 14, 0],
    lf: [24, 4],
    rf: [22, 4],
    lc: [-2, 8],
    rc: [-3, 9]
  }, 6, -2, 14, 0, -8, 3, 22, 0),
  front: idlePose({
    hip: [2, -4, 3.4],
    pel: [11, -8, -3],
    sp: [7, 5, 2],
    hd: [-4, 4, 0],
    L: [-6, 14, 2, 22],
    R: [18, 13, -6, 40],
    lw: [22, 8, 0],
    rw: [24, 6, 0],
    lf: [30, 5],
    rf: [32, 5]
  }, 6, 10, 6, 0, -6.5, -6, 30, 16)
};
const idleSequences = {
  bounce: ["bounce", "front", "bounce", "lazy", "side"],
  heavy: ["heavy", "wide", "heavy", "slouch", "stoic"],
  cool: ["cool", "lazy", "toe", "cool", "side"],
  stoic: ["stoic", "side", "stoic", "wide"],
  loose: ["loose", "slouch", "toe", "loose", "lazy"],
  proud: ["proud", "wide", "proud", "side", "lazy"]
};
const alertPoses = [idlePose({
  hip: [0, -6, -1],
  pel: [15, 5, 0],
  sp: [9, -4, 0],
  L: [27, 33, 8, 60],
  R: [17, 28, 4, 50],
  lw: [22, -8, 0],
  rw: [24, -8, 0],
  lf: [18, -10],
  rf: [18, -12]
}, 10.5, 3, 12, 4, -10.5, -3, 14, 8), idlePose({
  hip: [1.4, -7, 1.4],
  pel: [20, -13, -2],
  sp: [8, 9, 2],
  L: [20, 22, 2, 66],
  R: [36, 24, -4, 58],
  lw: [20, -4, 0],
  rw: [16, -14, 0],
  lf: [22, -6],
  rf: [14, -14]
}, 8, 10, 2, 0, -8.5, -8, 26, 18), idlePose({
  hip: [-1.6, -3.4, 0],
  pel: [7, 9, 3],
  sp: [6, -9, -4],
  L: [16, 18, -10, 84],
  R: [6, 20, -2, 70],
  lw: [24, 0, 0],
  rw: [26, 0, 0],
  lf: [32, 0],
  rf: [30, 0]
}, 7.5, 4, 16, 12, -7, -3, 10, 5), idlePose({
  hip: [-1.8, -9, -3],
  pel: [24, 10, 3],
  sp: [6, -4, -2],
  L: [42, 36, 14, 38],
  R: [14, 34, 8, 64],
  lw: [4, -18, 0],
  rw: [26, -6, 0],
  lf: [8, -20],
  rf: [20, -10]
}, 13, 2, 22, 0, -11.5, -3, 12, 0)];
const idleWindow = (act, from, to, rate = 1) => ({
  act,
  from,
  to,
  rate,
  reel: null,
  mean: [new Float64Array(recordedChannels), new Float64Array(recordedChannels)]
});
const idleRecordings = {
  shift: idleWindow("wait", 5.1, 15.8),
  still: idleWindow("wait", .1, 3),
  looks: idleWindow("hang", 6.5, 12.1),
  rocks: idleWindow("idle", .2, 10),
  slow: idleWindow("idle", .2, 10, .72),
  sways: idleWindow("low", 3.6, 14.4)
};
const armWindows = [idleWindow("wait", .1, 3), idleWindow("wait", 6.3, 8.85), idleWindow("hang", 6.5, 12.1), idleWindow("hang2", .2, 3.4), idleWindow("hang", 6.5, 12.1, .8)];
const idleProfiles = {
  bounce: {
    body: [idleRecordings.rocks, idleRecordings.shift, idleRecordings.sways, idleRecordings.looks],
    much: 1.05
  },
  heavy: {
    body: [idleRecordings.shift, idleRecordings.slow, idleRecordings.looks, idleRecordings.shift],
    much: 1
  },
  cool: {
    body: [idleRecordings.shift, idleRecordings.looks, idleRecordings.shift, idleRecordings.slow],
    much: 1
  },
  stoic: {
    body: [idleRecordings.shift, idleRecordings.looks, idleRecordings.still, idleRecordings.shift],
    much: .9
  },
  loose: {
    body: [idleRecordings.slow, idleRecordings.shift, idleRecordings.sways, idleRecordings.looks],
    much: 1.2
  },
  proud: {
    body: [idleRecordings.shift, idleRecordings.looks, idleRecordings.slow],
    much: 1
  }
};
const alertWindows = [idleRecordings.rocks, idleRecordings.sways, idleWindow("low", 3.6, 14.4, 1.12)];
const relaxedArmAngles = [2, 12, 2, 24, 22, 7, 0];
const alertArmAngles = [20, 28, 2, 62, 22, -7, 0];
const idleFrame = new Float64Array(recordedChannels);
const idleVelocity = new Float64Array(recordedChannels);
// Retry missing actions on later calls and cache the reel and both orientations’ channel means for the lifetime of the window, sampling at roughly 12 Hz including both endpoints.
function resolveIdleReel(idleWindow2) {
  if (idleWindow2.reel) {
    return idleWindow2.reel;
  }
  const reel = getMotion()?.acts.get(idleWindow2.act);
  if (!reel) {
    return null;
  }
  const intervalCount = Math.round((idleWindow2.to - idleWindow2.from) * 12);
  for (let index = 0; index < 2; index++) {
    for (let index2 = 0; index2 <= intervalCount; index2++) {
      sampleMotionFrame(reel, (motionLerp(idleWindow2.from, idleWindow2.to, index2 / intervalCount) - reel.from) * captureHz, index > 0, idleFrame, idleVelocity);
      for (let index3 = 0; index3 < recordedChannels; index3++) {
        idleWindow2.mean[index][index3] += idleFrame[index3] / (intervalCount + 1);
      }
    }
  }
  return idleWindow2.reel = reel;
}
const idleTurnSmoothing = .985;
const idleTurnAngle = 2 * Math.asin(idleTurnSmoothing);
const idleReelTime = (windowInfo, time) => {
  const value = windowInfo.to - windowInfo.from;
  return windowInfo.from + value * (.5 - Math.asin(idleTurnSmoothing * Math.cos(radiansPerTurn * time / (2 * value))) / idleTurnAngle);
};
const idleRandom = (seed, index) => {
  const value = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const idleWindowIndex = (count, seed, cycle) => {
  const apply = value2 => Math.floor(idleRandom(seed, value2) * count);
  const value = apply(cycle);
  if (count > 1 && value === apply(cycle - 1)) {
    return (value + 1) % count;
  }
  return value;
};
// Crossfade the current and previous seeded windows into the requested channel range, centering only channels 0–11 and returning the weighted trunk pitch before centering.
function sampleIdleLayers(windows, layerSeed, timeSeconds, periodSeconds, fadeSeconds, playbackRate, output, firstChannel, endChannelExclusive) {
  const cyclePosition = timeSeconds / periodSeconds + layerSeed * 17.3;
  const cycleIndex = Math.floor(cyclePosition);
  const elapsedSeconds = (cyclePosition - cycleIndex) * periodSeconds;
  const currentWeight = motionSmoothstep(0, fadeSeconds, elapsedSeconds);
  let weightedPitch = 0;
  for (let index = firstChannel; index < endChannelExclusive; index++) {
    output[index] = 0;
  }
  for (let index2 = 0; index2 < 2; index2++) {
    const value = index2 ? 1 - currentWeight : currentWeight;
    const value2 = cycleIndex - index2;
    const window2 = windows[idleWindowIndex(windows.length, layerSeed, value2)];
    const value3 = value > .002 ? resolveIdleReel(window2) : null;
    if (!value3) {
      continue;
    }
    const matches = idleRandom(layerSeed + .61, value2) < .5;
    sampleMotionFrame(value3, (idleReelTime(window2, (elapsedSeconds + index2 * periodSeconds) * playbackRate * window2.rate + idleRandom(layerSeed + .83, value2) * 40) - value3.from) * captureHz, matches, idleFrame, idleVelocity);
    const value4 = window2.mean[matches ? 1 : 0];
    for (let index3 = firstChannel; index3 < endChannelExclusive; index3++) {
      output[index3] += value * (index3 < 12 ? idleFrame[index3] - value4[index3] : idleFrame[index3]);
    }
    weightedPitch += value * (idleFrame[pelvisPitch] + idleFrame[spinePitch]);
  }
  return weightedPitch;
}
const sampledIdle = new Float64Array(recordedChannels);
function addIdleTorso(pose, bodyWeight, headWeight, sign = 1) {
  pose[hipX] += sign * sampledIdle[hipX] * .8 * bodyWeight;
  pose[hipY] += sampledIdle[hipY] * .6 * bodyWeight;
  pose[hipZ] += sampledIdle[hipZ] * .7 * bodyWeight;
  pose[pelvisPitch] += sampledIdle[pelvisPitch] * bodyWeight;
  pose[pelvisYaw] += sign * sampledIdle[pelvisYaw] * .8 * bodyWeight;
  pose[pelvisRoll] += sign * sampledIdle[pelvisRoll] * bodyWeight;
  pose[spinePitch] += sampledIdle[spinePitch] * .7 * bodyWeight;
  pose[spineYaw] += sign * sampledIdle[spineYaw] * bodyWeight;
  pose[spineRoll] += sign * sampledIdle[spineRoll] * bodyWeight;
  pose[headPitch] += sampledIdle[headPitch] * .7 * headWeight;
  pose[headYaw] += sign * sampledIdle[headYaw] * .75 * headWeight;
  pose[headRoll] += sign * sampledIdle[headRoll] * .8 * headWeight;
}
function addRecordedSway(pose, motion, style, weight, sign) {
  const idleProfile = idleProfiles[style.idle];
  const seed = style.seed;
  const value = weight * idleProfile.much * motionLerp(.85, 1.15, idleRandom(seed, 12));
  sampleIdleLayers(idleProfile.body, seed * 5.1, motion.time, motionLerp(6, 9.5, idleRandom(seed, 13)), 1.2, motionLerp(.86, 1.1, idleRandom(seed, 11)), sampledIdle, 0, 12);
  addIdleTorso(pose, value, value, sign);
}
// Sample body and arms together for the alert layer or independently for relaxed arms, preserving each arm in proportion to its authored weight.
function overlayRecordedIdle(pose, authoredArmWeights, motion, style, alertLayer) {
  const idleProfile = idleProfiles[style.idle];
  const styleSeed = style.seed;
  const timeSeconds = motion.time;
  const playbackRate = alertLayer ? 1.05 : motionLerp(.86, 1.1, idleRandom(styleSeed, 11));
  const bodyWeight = (alertLayer ? .85 : idleProfile.much) * motionLerp(.85, 1.15, idleRandom(styleSeed, 12));
  const headWeight = alertLayer ? .25 : bodyWeight * (1 - motionSmoothstep(.1, .5, motion.alert));
  const recordedPitch = sampleIdleLayers(alertLayer ? alertWindows : idleProfile.body, styleSeed * 5.1 + alertLayer * 3.7, timeSeconds, alertLayer ? 4.3 : motionLerp(6, 9.5, idleRandom(styleSeed, 13)), 1.2, playbackRate, sampledIdle, 0, alertLayer ? 26 : 12);
  addIdleTorso(pose, bodyWeight, headWeight);
  const posedPitch = pose[pelvisPitch] + pose[spinePitch];
  const armBaseline = alertLayer ? alertArmAngles : relaxedArmAngles;
  for (let index = 0; index < 2; index++) {
    const value = index ? rightArm : leftArm;
    const value2 = index ? 19 : 12;
    const value3 = 1 - authoredArmWeights[index];
    if (value3 < .01) {
      continue;
    }
    const value4 = alertLayer ? recordedPitch : sampleIdleLayers(armWindows, styleSeed * 3.3 + index * 1.9, timeSeconds, motionLerp(4.6, 7.4, idleRandom(styleSeed + index, 14)), 1.3, playbackRate, sampledIdle, value2, value2 + 7);
    const value5 = alertLayer ? .45 : .4;
    const apply = (first, second) => {
      pose[value + first] += (second + (pose[value + first] - armBaseline[first]) * value5 - pose[value + first]) * value3;
    };
    const value6 = sampledIdle[value2] + .85 * (posedPitch - value4) + 7 * (idleRandom(styleSeed + index * .31, 21) - .5);
    apply(shoulderPitch, value6);
    apply(shoulderSpread, sampledIdle[value2 + 1] + 1.5 + (style.width - 1) * 10 + style.heavy * 4 + 4 * idleRandom(styleSeed + index * .31, 22));
    apply(shoulderTwist, sampledIdle[value2 + 2] * .7);
    apply(elbowBend, Math.max(6, sampledIdle[value2 + 3] - 4 + 12 * (idleRandom(styleSeed + index * .31, 23) - .5)));
    apply(wristPitch, sampledIdle[value2 + 4] + 14 * (idleRandom(styleSeed + index * .31, 24) - .3));
    apply(wristYaw, sampledIdle[value2 + 5] + 3);
    apply(wristRoll, sampledIdle[value2 + 6] * .7);
    pose[value + clavicleRoll] += motionClamp(pose[value + shoulderPitch] * .06, -5, 6) * value3;
  }
}
const idleChannelWeights = [[0, 6, 0, .62], [6, 9, .08, .75], [9, 12, .02, .5], [leftArm, leftArm + armChannels, .12, .85], [rightArm, rightArm + armChannels, .2, 1]];
function chooseIdlePose(poses, seed, cycle, side) {
  return poses[idleWindowIndex(poses.length, seed, cycle)][idleRandom(seed + .37, cycle) < side ? 0 : 1];
}
const posesByMood = new Map(Object.keys(idleSequences).map(item => [item, idleSequences[item].map(item2 => idlePoses[item2])]));
const blendedIdle = new Float64Array(poseSize);
const idleArmOwnership = [0, 0];
const idlePeriod = style => (getMotion() ? motionLerp(6.5, 11, idleRandom(style.seed, 3)) : motionLerp(3.6, 6, idleRandom(style.seed, 3))) * (style.idle === "bounce" ? .7 : style.idle === "stoic" ? 1.5 : 1);
function idleHandOwnership(motion, style, side) {
  const value = idlePeriod(style);
  const value2 = motion.time / value + style.seed * 13;
  const rounded = Math.floor(value2);
  const ratio = (value2 - rounded) * value / 1.05;
  const value3 = posesByMood.get(style.idle);
  return motionLerp(chooseIdlePose(value3, style.seed, rounded - 1, .62).own[side], chooseIdlePose(value3, style.seed, rounded, .62).own[side], side ? motionSmoothstep(.2, 1, ratio) : motionSmoothstep(.12, .85, ratio));
}
// Blend relaxed and alert poses with staggered joint and shoe transitions, scaling alertness by 0.7 for stoic and 0.92 otherwise and reporting whether recorded overlays are available.
function blendIdlePose(pose, motion, style) {
  const shoes = motion.shoes;
  const alertWeight = motion.alert * (style.idle === "stoic" ? .7 : .92);
  const hasRecordedIdle = !!resolveIdleReel(idleRecordings.shift);
  shoes.fill(0);
  pose.fill(0);
  for (let index = 0; index < 2; index++) {
    const value = index ? alertWeight : 1 - alertWeight;
    if (value < .004) {
      continue;
    }
    const value2 = index ? alertPoses : posesByMood.get(style.idle);
    const value3 = index ? motionLerp(1.5, 2.3, style.seed) : idlePeriod(style);
    const value4 = motion.time / value3 + style.seed * 13 + index * .4;
    const rounded = Math.floor(value4);
    const ratio = (value4 - rounded) * value3 / (index ? .62 : 1.05);
    const value5 = style.seed + index * 3.3;
    const value6 = chooseIdlePose(value2, value5, rounded - 1, .62);
    const value7 = chooseIdlePose(value2, value5, rounded, .62);
    for (const [idleChannelWeight, idleChannelWeight2, idleChannelWeight3, idleChannelWeight4] of idleChannelWeights) {
      const value8 = motionSmoothstep(idleChannelWeight3, idleChannelWeight4, ratio);
      for (let index2 = idleChannelWeight; index2 < idleChannelWeight2; index2++) {
        blendedIdle[index2] = value6.pose[index2] + (value7.pose[index2] - value6.pose[index2]) * value8;
      }
    }
    for (let index3 = rightArm + armChannels; index3 < poseSize; index3++) {
      blendedIdle[index3] = value7.pose[index3];
    }
    if (hasRecordedIdle) {
      idleArmOwnership[0] = motionLerp(value6.own[0], value7.own[0], motionSmoothstep(.12, .85, ratio));
      idleArmOwnership[1] = motionLerp(value6.own[1], value7.own[1], motionSmoothstep(.2, 1, ratio));
      overlayRecordedIdle(blendedIdle, idleArmOwnership, motion, style, index);
    }
    for (let index4 = 0; index4 < poseSize; index4++) {
      pose[index4] += value * blendedIdle[index4];
    }
    const value9 = motionSmoothstep(.16, .2, ratio);
    for (let index5 = 0; index5 < 8; index5++) {
      shoes[index5] += value * motionLerp(value6.shoes[index5], value7.shoes[index5], value9);
    }
  }
  return hasRecordedIdle;
}

export { addRecordedSway, blendIdlePose, idleHandOwnership, idlePose }
