// Pose helpers, authored frames and variation pools. See issues 064.

import { anklePitch, claviclePitch, fingerCurl, freeWeight, headPitch, hipX, keyframe, lazyClip, leftArm, leftLeg, lookWeight, makePose, mirroredKeys, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, poseSize, rightArm, rightLeg, spinePitch, toDegrees, wristPitch } from '../motion/decoder.js'
import { contactsHelper1, contactsHelper2, createScriptedStep } from './contacts.js'
import { ballRadius, matchPhases } from '../catalog/rules.js'
import stanceWeights from '../data/animation/poses/stanceWeights.json' with {type:'json'}
import signatureHabits from '../data/animation/poses/signatureHabits.json' with {type:'json'}

const lerpChannels = (start, end, t) => start.map((item, index) => item + (end[index] - item) * t);
const offsetChannels = (channels, ...deltas) => channels.map((item, index) => item + (deltas[index] ?? 0));
// Index the 48 pose values by offset and width, with hip x and z in hundredths of body height, hip y in units of hip height divided by 54.2, joint angles in degrees and scalar look and free values.
const poseChannelLayout = {
  hip: [hipX, 3],
  pel: [pelvisPitch, 3],
  sp: [spinePitch, 3],
  hd: [headPitch, 3],
  L: [leftArm, 4],
  lw: [leftArm + wristPitch, 3],
  lf: [leftArm + fingerCurl, 2],
  lc: [leftArm + claviclePitch, 2],
  R: [rightArm, 4],
  rw: [rightArm + wristPitch, 3],
  rf: [rightArm + fingerCurl, 2],
  rc: [rightArm + claviclePitch, 2],
  ll: [leftLeg, 4],
  la: [leftLeg + anklePitch, 2],
  rl: [rightLeg, 4],
  ra: [rightLeg + anklePitch, 2],
  look: [lookWeight, 1],
  free: [freeWeight, 1]
};
const interpolationFactors = {
  flow: [],
  hold: [0, 0],
  hit: [1.85, 0],
  out: [0, undefined],
  push: [undefined, 0],
  whip: [1.7, 1.2]
};
const keyTimeTolerance = 1e-6;
// Defer building the channel arrays until the clip first needs them, accepting either tracks or a factory and supplying lag 0.5 when the options argument is omitted.
const createChannelClip = (clipName, durationSeconds, tracksOrFactory, options2 = {
  lag: .5
}) => lazyClip(clipName, durationSeconds, options2, () => compilePoseTracks(clipName, durationSeconds, typeof tracksOrFactory == "function" ? tracksOrFactory() : tracksOrFactory, options2));
const clipWithTail = (name, duration, tail, tracks) => Object.assign(createChannelClip(name, duration + tail, tracks), {
  dur: duration
});
// Merge the endpoints and in-range key times in seconds, discard times within one microsecond of the preceding sorted time and seed each frame with the base pose before filling keyed components.
function compilePoseTracks(clipName, durationSeconds, tracks, options2) {
  const trackNames = Object.keys(tracks);
  const sortedTimes = [0, durationSeconds, ...trackNames.flatMap(value3 => tracks[value3].map(item => item[0]))].filter(item => item >= 0 && item <= durationSeconds).sort((left, right) => left - right);
  const frameTimes = Float64Array.from(sortedTimes.filter((item, index3) => !index3 || item - sortedTimes[index3 - 1] > keyTimeTolerance));
  const frameCount = frameTimes.length;
  const basePose = makePose(options2.base ?? {});
  const clipData = {
    times: frameTimes,
    val: new Float64Array(frameCount * poseSize),
    inn: new Float64Array(frameCount * poseSize),
    out: new Float64Array(frameCount * poseSize),
    mean: basePose.slice(),
    span: new Float64Array(poseSize)
  };
  for (let index = 0; index < frameCount; index++) {
    clipData.val.set(basePose, index * poseSize);
  }
  for (const trackName of trackNames) {
    const items = tracks[trackName];
    const [value, value2] = poseChannelLayout[trackName];
    for (let index2 = 0; index2 < value2; index2++) {
      writeHermiteChannel(clipData, value + index2, items.map(item => item[0]), items.map(item => typeof item[1] == "number" ? item[1] : item[1][index2]), items.map(({
        2: item = "flow"
      }) => typeof item == "string" ? interpolationFactors[item] : item), clipName);
    }
  }
  return clipData;
}
// Reject non-increasing keys, use automatic or scaled slopes for cubic Hermite interpolation and store each component’s values, derivatives, trapezoidal mean and sampled range.
function writeHermiteChannel(clipData, channelIndex, keyTimes, keyValues, tangentScales, clipName) {
  const lastKeyIndex = keyTimes.length - 1;
  const incomingSlopes = [];
  const outgoingSlopes = [];
  const {
    times: frameTimes,
    mean: channelMeans,
    span: channelSpans
  } = clipData;
  const frameCount = frameTimes.length;
  for (let index = 0; index <= lastKeyIndex; index++) {
    const value = index ? keyTimes[index] - keyTimes[index - 1] : 1;
    const value2 = index < lastKeyIndex ? keyTimes[index + 1] - keyTimes[index] : 1;
    if (value <= 0) {
      throw new Error(`clip ${clipName}: keys of channel ${channelIndex} out of order at ${keyTimes[index]}`);
    }
    const value3 = index ? (keyValues[index] - keyValues[index - 1]) / value : 0;
    const value4 = index < lastKeyIndex ? (keyValues[index + 1] - keyValues[index]) / value2 : 0;
    let result = index ? 0 : value4;
    if (value3 * value4 > 0) {
      const value5 = 2 * value2 + value;
      const value6 = value2 + 2 * value;
      result = (value5 + value6) / (value5 / value3 + value6 / value4);
    }
    const [tangentScale, tangentScale2] = tangentScales[index];
    incomingSlopes[index] = tangentScale === undefined ? result : tangentScale * value3;
    outgoingSlopes[index] = tangentScale2 === undefined ? result : tangentScale2 * value4;
  }
  let keyIndex = 0;
  let minimum = 1 / 0;
  let maximum = -1 / 0;
  channelMeans[channelIndex] = 0;
  for (let index2 = 0; index2 < frameCount; index2++) {
    const value7 = index2 * poseSize + channelIndex;
    const frameTime = frameTimes[index2];
    for (; keyIndex < lastKeyIndex && keyTimes[keyIndex + 1] <= frameTime + keyTimeTolerance;) {
      keyIndex++;
    }
    if (Math.abs(frameTime - keyTimes[keyIndex]) < keyTimeTolerance) {
      clipData.val[value7] = keyValues[keyIndex];
      clipData.inn[value7] = incomingSlopes[keyIndex];
      clipData.out[value7] = outgoingSlopes[keyIndex];
    } else if (frameTime < keyTimes[0] || keyIndex === lastKeyIndex) {
      clipData.val[value7] = keyValues[keyIndex];
    } else {
      const value8 = keyTimes[keyIndex + 1] - keyTimes[keyIndex];
      const ratio = (frameTime - keyTimes[keyIndex]) / value8;
      const value9 = ratio * ratio;
      const value10 = 3 * value9 - 2 * value9 * ratio;
      clipData.val[value7] = (1 - value10) * keyValues[keyIndex] + (value9 * ratio - 2 * value9 + ratio) * value8 * outgoingSlopes[keyIndex] + value10 * keyValues[keyIndex + 1] + (value9 * ratio - value9) * value8 * incomingSlopes[keyIndex + 1];
      clipData.inn[value7] = clipData.out[value7] = (6 * value9 - 6 * ratio) / value8 * (keyValues[keyIndex] - keyValues[keyIndex + 1]) + (3 * value9 - 4 * ratio + 1) * outgoingSlopes[keyIndex] + (3 * value9 - 2 * ratio) * incomingSlopes[keyIndex + 1];
    }
    minimum = Math.min(minimum, clipData.val[value7]);
    maximum = Math.max(maximum, clipData.val[value7]);
    if (index2) {
      channelMeans[channelIndex] += (clipData.val[value7] + clipData.val[value7 - poseSize]) / 2 * ((frameTime - frameTimes[index2 - 1]) / (frameTimes[frameCount - 1] - frameTimes[0]));
    }
  }
  channelSpans[channelIndex] = maximum - minimum;
}
const bothSides = create => [create(1), create(-1)];
const touchWindow = (hand, from, to, contact, ease = .18) => ({
  k: hand,
  from,
  to,
  ...contact,
  ease
});
const bothHands = (from, to, targets, ease = .2) => [touchWindow(0, from, to, targets[0], ease), touchWindow(1, from + .05, to + .04, targets[1], ease)];
const repeatTouch = (target, offset, count) => ({
  ...target,
  at: Array.from({
    length: count * 2 + 1
  }, (first, second) => second % 2 ? [target.at[0][0] + offset[0], target.at[0][1] + offset[1], target.at[0][2] + offset[2]] : target.at[0])
});
// Reflect the x component of each hand path point, both orientation vectors and the optional elbow direction, leaving the body part for the caller to remap.
const mirrorTouchTarget = target => {
  const reflectX = value => [-value[0], value[1], value[2]];
  return {
    ...target,
    at: target.at.map(reflectX),
    n: reflectX(target.n),
    f: reflectX(target.f),
    e: target.e && reflectX(target.e)
  };
};
const highHipTargets = bothSides(value => ({
  on: "hips",
  at: [[value * 10, 4.5, -.5]],
  n: [value, .15, -.15],
  f: [-value * .15, -.5, .85],
  e: [value, 0, -.3]
}));
const beltTargets = bothSides(value => ({
  on: "hips",
  at: [[value * 10.4, 5.5, .5]],
  n: [value * .9, .35, .1],
  f: [-value * .55, -.6, .6],
  e: [value, 0, -.35]
}));
const lowHipTargets = bothSides(value => ({
  on: "hips",
  at: [[value * 10, -4.5, 2]],
  n: [value * .95, 0, .3],
  f: [-value * .1, -.95, .25],
  e: [value * .8, -.1, -.6]
}));
const foldedHandTargets = bothSides(value => ({
  on: "hips",
  at: [[value * 2, value > 0 ? 8 : 5, -9]],
  n: [0, .05, -1],
  f: [-value * .8, -.5, 0],
  e: [value * .9, 0, -.4]
}));
bothSides(value => ({
  on: "hips",
  at: [[value * 6, 7, -8.5]],
  n: [value * .35, .1, -.95],
  f: [-value * .15, -.95, -.1],
  e: [value * .85, .1, -.6]
}));
const upperPocketTargets = bothSides(value => ({
  on: "hips",
  at: [[value * 9, 3.5, 6]],
  n: [value * .7, .2, .7],
  f: [-value * .35, -.85, .3],
  e: [value, .05, -.35]
}));
const templeTargets = bothSides(value => ({
  on: "head",
  at: [[value * 4.6, 6, -6.4]],
  n: [value * .35, .1, -.95],
  f: [-value * .75, .6, 0],
  e: [value, .25, .15]
}));
const headbandTargets = bothSides(value => ({
  on: "head",
  at: [[value * 4.4, 11, -.5]],
  n: [value * .45, .9, 0],
  f: [-value * .8, .25, -.45],
  e: [value, .2, .1]
}));
const earTargets = bothSides(value => ({
  on: "head",
  at: [[value * 8.2, 7.5, 1]],
  n: [value, .25, .1],
  f: [-value * .25, .85, -.45],
  e: [value * .9, -.15, .35]
}));
const cheekTargets = bothSides(value => ({
  on: "head",
  at: [[value * 8.6, 5, -2.5]],
  n: [value * .35, 0, -.95],
  f: [-value * .85, .4, .05],
  e: [value, -.1, 0]
}));
const mouthTargets = bothSides(value => ({
  on: "head",
  at: [[value * 2.6, .6, 11.4]],
  n: [value * .62, -.25, .75],
  f: [-value * .45, .88, .15],
  e: [value * .7, -.8, .2]
}));
const lapelTargets = bothSides(value => ({
  on: "chest",
  at: [[value * 2.6, 11, 9.5]],
  n: [value * .15, .15, 1],
  f: [-value * .45, .9, .1],
  e: [value * .75, -.65, .1]
}));
const frontBeltTargets = bothSides(value => ({
  on: "hips",
  at: [[value * 4.5, 6, 11]],
  n: [value * .2, .1, 1],
  f: [-value * .5, -.8, .1],
  e: [value, -.1, -.1]
}));
const kneeTargets = bothSides(value => ({
  on: value > 0 ? "kneeL" : "kneeR",
  at: [[value * .4, 3, 4]],
  n: [value * .25, .1, 1],
  f: [-value * .45, -1, .1]
}));
const sideKneeTargets = bothSides(value => ({
  on: value > 0 ? "kneeL" : "kneeR",
  at: [[value * 3.6, 11, 3.4]],
  n: [value * .75, 0, .65],
  f: [-value * .15, -1, .1]
}));
const shirtTargets = [{
  on: "chest",
  at: [[-6.8, -2.6, 10.5]],
  n: [-.25, .1, 1],
  f: [-1, .12, -.25],
  e: [.8, -.75, .1]
}, {
  on: "chest",
  at: [[7, .4, 14]],
  n: [.25, .45, .9],
  f: [1, .05, -.3],
  e: [-.85, -.6, .15]
}];
const chinTarget = {
  on: "head",
  at: [[-1, 5, 8.4], [-1, 4.6, 8.6], [-.5, .5, 8.8]],
  n: [-.1, .05, 1],
  f: [.25, .95, -.1],
  e: [-.55, -.8, .2]
};
const chestTarget = {
  on: "chest",
  at: [[4, 4.5, 10.5]],
  n: [.1, .1, 1],
  f: [.9, .35, .15],
  e: [-.8, -.45, .3]
};
const oppositeChestTarget = mirrorTouchTarget(chestTarget);
const glassesTarget = {
  on: "head",
  at: [[-6.8, 6.5, 5.5], [-6.6, 7.4, 5.5]],
  n: [-.75, .1, .6],
  f: [.5, .75, -.45],
  e: [-.8, -.5, .35]
};
const lipTarget = {
  on: "head",
  at: [[-2.2, 4.4, 10.6], [-2.2, 5.6, 10.2]],
  n: [-.25, -.2, .95],
  f: [.25, .95, -.2],
  e: [-.7, -.7, .2]
};
const beardTarget = {
  on: "head",
  at: [[-1, .2, 9.6], [-.8, -3.4, 10.4]],
  n: [-.2, -.25, .95],
  f: [.45, .85, .2],
  e: [-.7, -.75, .15]
};
const browTarget = {
  on: "head",
  at: [[-7, 8.4, 9.4]],
  n: [-.3, .85, .45],
  f: [.88, .42, .1],
  e: [-.9, 0, .4]
};
const hairTarget = {
  on: "head",
  at: [[-4.6, 9.4, 6.4], [-6.4, 11.4, -.4], [-6.2, 7.4, -5.4]],
  n: [-.6, .7, .3],
  f: [.35, .65, -.65],
  e: [-1, .1, .25]
};
const pocketRoutine = bothSides(value => ({
  on: "hips",
  at: [0, 1, 0, 1, 0, 1, 0, 1, 0].map(item => [value * 1.5, 12, item === (value > 0 ? 1 : 0) ? 16 : 20]),
  n: [value, 0, 0],
  f: [-value * .15, .3, .95],
  e: [value, -.35, -.2]
}));
const offeringTargets = bothSides(value => ({
  on: "hips",
  at: [[value * 1.5, 11.5, 30]],
  n: [value, .1, 0],
  f: [-value * .35, -.35, .86],
  e: [value * .9, -.85, -.1]
}));
const claspTargets = bothSides(value => ({
  on: "hips",
  at: [[value * 4.5, 11, 10], [value * 5.5, 14, 11], [value * 4.5, 11, 10]],
  n: [value * .2, .05, 1],
  f: [-value * .9, -.35, 0],
  e: [value, -.3, -.1]
}));
const bicepTarget = {
  on: "armL",
  at: [[-1.5, 5, 2.5]],
  n: [.15, 1, .35],
  f: [1, .1, -.35]
};
const wristTarget = {
  on: "armR",
  at: [[2, -14.5, 13.5]],
  n: [.1, -.95, .3],
  f: [-.9, .1, .4],
  e: [1, -.45, .2]
};
const crossedTargets = [{
  on: "chest",
  at: [[5, -6, 17]],
  n: [.15, .95, .25],
  f: [-.9, .1, .45],
  e: [1, -.4, 0]
}, {
  on: "chest",
  at: [[13, -5.5, 17.5], [14.4, -6, 16], [13, -5.5, 17.5]],
  n: [.2, .9, .4],
  f: [.8, -.1, .55],
  e: [-.7, -.6, .3]
}];
const weightLeft = {
  hip: [5.3, -1.9, 0],
  pel: [2, -8, -9.6],
  sp: [0, 8, 10.8],
  hd: [-2, 0, -2],
  L: [-2, 14, 6, 26],
  R: [4, 17, 6, 26],
  lw: [24, 8, 0],
  rw: [24, 8, 0],
  lf: [30, 6],
  rf: [30, 6]
};
const weightRight = {
  ...weightLeft,
  hip: [-5.3, -1.9, 0],
  pel: [2, 7, 9.6],
  sp: [0, -8, -10.8],
  hd: [-2, 0, 2]
};
const relaxedPose = {
  ...weightLeft,
  hip: [.4, -1.5, 0],
  pel: [1, 0, .5],
  sp: [-1, 0, -.5],
  hd: [-1, 0, 1]
};
const stanceSteps = (stride, angle = 16, left = 2, right = -3) => [createScriptedStep("L", 0, .22, stride, left, angle, 3), createScriptedStep("R", .14, .38, -stride, right, -angle - 4, 3)];
const withLift = (gesture, lift) => Object.assign(gesture, {
  up: lift
});
const pairedArms = (arm, wrist = [24, 8, 0], fingers = [30, 6], collar = [0, 0]) => ({
  L: arm,
  R: arm,
  lw: wrist,
  rw: wrist,
  lf: fingers,
  rf: fingers,
  lc: collar,
  rc: collar
});
const closedHands = {
  lf: [76, 26],
  rf: [76, 26]
};
const openHands = {
  lf: [6, -12],
  rf: [6, -12]
};
const relaxedArms = {
  L: [2, 13, 4, 24],
  R: [2, 13, 4, 24],
  lw: [24, 8, 0],
  rw: [24, 8, 0],
  lf: [30, 6],
  rf: [30, 6],
  lc: [0, 0],
  rc: [0, 0]
};
const gestureChannels = {
  hip: [hipX, 3],
  pel: [pelvisPitch, 3],
  sp: [spinePitch, 3],
  hd: [headPitch, 3],
  look: [lookWeight, 1],
  L: [leftArm, 4],
  lw: [leftArm + wristPitch, 3],
  lf: [leftArm + fingerCurl, 2],
  lc: [leftArm + claviclePitch, 2],
  R: [rightArm, 4],
  rw: [rightArm + wristPitch, 3],
  rf: [rightArm + fingerCurl, 2],
  rc: [rightArm + claviclePitch, 2]
};
const blendInterval = .24;
// Carry previous values through NaN components and insert a key 12% toward the next pose when a track’s last skipped timestamp falls more than 0.24 seconds after its previous key.
function createSparsePoseClip(clipName, durationSeconds, poseKeys, options2 = {}) {
  const basePose = makePose(options2.base ?? {});
  const tracks = {};
  for (const item of Object.keys(gestureChannels)) {
    if (!poseKeys.some(item2 => item2.pose[item] !== undefined)) {
      continue;
    }
    const [gestureChannel, gestureChannel2] = gestureChannels[item];
    const items = [];
    let result = 0;
    let items2 = Array.from(basePose.subarray(gestureChannel, gestureChannel + gestureChannel2));
    let result2 = -1;
    if (poseKeys[0].t > 0 || poseKeys[0].pose[item] === undefined) {
      items.push([0, items2]);
    }
    for (const poseKey of poseKeys) {
      const items3 = poseKey.pose[item];
      if (items3 === undefined) {
        result2 = poseKey.t;
        continue;
      }
      const value = typeof items3 == "number" ? [items3] : items3.map((item2, index) => Number.isNaN(item2) ? items2[index] : item2);
      if (result2 - result > blendInterval) {
        items.push([result2, items2.map((item2, index) => item2 + (value[index] - item2) * .12)]);
      }
      items.push([poseKey.t, value, poseKey.ease]);
      result = poseKey.t;
      items2 = value;
      result2 = -1;
    }
    tracks[item] = gestureChannel2 === 1 ? items.map(([item2, item3, item4]) => [item2, item3[0], item4]) : items;
  }
  return createChannelClip(clipName, durationSeconds, tracks, {
    ...options2,
    lag: options2.lag ?? 1
  });
}
// Keep the authored keys for ball-carry variants, reduce the default heel angle from 34 to 16 degrees for step heights up to 4.5 and mask hips, legs and unused arms in the optional running clip.
const createAuthoredGesture = (gestureName, durationSeconds, poseKeys, options2 = {}) => {
  const {
    hands: activeHands = "LR",
    run: runMask = {},
    mask: poseMask,
    base: basePose = relaxedPose,
    ends: exitLeadSeconds = .34,
    when: weightForState = () => 1,
    holds: canContinue,
    side: sidePolicy,
    eyes: gazeTarget,
    aim: pointingCue,
    loud: intensity2,
    steps: footsteps,
    ...moveOverrides
  } = options2;
  const adjustedSteps = footsteps?.map(value => value.h <= 4.5 && value.heel === 34 ? {
    ...value,
    heel: 16
  } : value);
  const sharedMoveOptions = {
    live: .3,
    vary: {
      pose: .7,
      feet: .6
    },
    passing: .09,
    out: durationSeconds - exitLeadSeconds,
    ...moveOverrides
  };
  return {
    name: gestureName,
    when: weightForState,
    holds: canContinue,
    side: sidePolicy,
    eyes: gazeTarget,
    aim: pointingCue,
    loud: intensity2,
    score: {
      dur: durationSeconds,
      keys: poseKeys,
      base: basePose
    },
    move: {
      clip: createSparsePoseClip(gestureName, durationSeconds, poseKeys, {
        base: basePose,
        mask: {
          legs: 0,
          ...poseMask
        }
      }),
      into: .26,
      steps: adjustedSteps,
      ...sharedMoveOptions
    },
    run: runMask ? {
      clip: createSparsePoseClip(`${gestureName}>`, durationSeconds, poseKeys, {
        base: basePose,
        mask: {
          hips: 0,
          legs: 0,
          torso: runMask.torso ?? .35,
          head: runMask.head ?? .8,
          L: activeHands.includes("L") ? poseMask?.L ?? 1 : 0,
          R: activeHands.includes("R") ? poseMask?.R ?? 1 : 0
        }
      }),
      into: .17,
      ...sharedMoveOptions,
      live: 0
    } : undefined
  };
};
const polarArm = (reach, angle, twist = 0, elbow = 8) => [reach * Math.cos(angle / toDegrees), reach * Math.sin(angle / toDegrees), twist, elbow];
const repeatKeyframes = (time, interval, count, pose, ease = "flow") => Array.from({
  length: count
}, (first, second) => keyframe(time + second * interval, pose(second, second % 2 ? -1 : 1), ease));
const raisedArms = (side, angle) => pairedArms([4, angle, 88, side], [-64, 24, 0], [80, 30], [8, -8]);
const openFingers = [2, -22];
const celebrationPose = {
  ...relaxedPose,
  look: 1,
  lc: [0, 0],
  rc: [0, 0]
};
const celebrationSteps = [createScriptedStep("L", 0, .2, 15, 2, 26, 5), createScriptedStep("R", .06, .28, -15, -2, -26, 5)];
const jumpRecordings = {
  leap: {
    id: "leap",
    from: .2,
    low: 1.12,
    off: 1.32,
    down: 1.93,
    end: 2.85
  },
  whirl: {
    id: "whirl",
    from: 1.7,
    low: 2.55,
    off: 2.77,
    down: 3.36,
    end: 4.5
  },
  half: {
    id: "whirl2",
    from: 1.9,
    low: 2.58,
    off: 2.78,
    down: 3.25,
    end: 4.5
  }
};
// Use standard celebration steps by default or center a recorded jump on the requested time, overlay the authored upper body and merge takeoff and landing into the ordered beats.
function createCelebration(celebrationName, durationSeconds, poseKeys, options2 = {}) {
  const {
    up: jumpSpec,
    trunk: torsoWeight = .6,
    steps: footsteps,
    ...gestureOverrides
  } = options2;
  const celebration = createAuthoredGesture(celebrationName, durationSeconds, poseKeys, {
    loud: 1,
    run: {
      torso: 1,
      head: 1
    },
    into: .14,
    ends: .4,
    passing: .04,
    vary: {
      pose: .3,
      time: .3,
      feet: .5
    },
    steps: jumpSpec ? undefined : footsteps ?? [...celebrationSteps, createScriptedStep("L", durationSeconds - .5, durationSeconds - .3, 9, 2, 16, 4), createScriptedStep("R", durationSeconds - .38, durationSeconds - .18, -9, -2, -18, 4)],
    ...gestureOverrides
  });
  if (jumpSpec) {
    const record = jumpRecordings[jumpSpec[0]];
    const ratio = (record.down - record.off) / 2;
    const value = jumpSpec[1] - ratio;
    const value2 = jumpSpec[1] + ratio;
    const maxValue = Math.max(durationSeconds, value2 + .4);
    const take = contactsHelper1(record.id, [[Math.max(record.from, record.off - value), 0], [record.off, value], [record.down, value2], [Math.min(record.end, record.down + (maxValue - value2)), maxValue]]);
    celebration.needs = record.id;
    celebration.move = {
      ...celebration.move,
      clip: contactsHelper2(`${celebrationName} up`, durationSeconds, take, {
        over: {
          clip: createSparsePoseClip(`${celebrationName} arms`, durationSeconds, poseKeys, {
            base: relaxedPose
          }),
          mask: {
            L: 1,
            R: 1,
            torso: torsoWeight,
            head: .85
          }
        }
      }),
      take,
      beats: [...(celebration.move.beats ?? []), value, value2].sort((left, right) => left - right)
    };
    if (jumpSpec[0] !== "leap") {
      celebration.move.out = undefined;
    }
  }
  return celebration;
}
const flopCelebration = createCelebration("flop", 2.3, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [0, -12, -3],
  pel: [16, 0, 0],
  sp: [20, 0, 0],
  hd: [10, 0, 0],
  look: 0,
  ...pairedArms(polarArm(56, 10, -50, 104), [30, 10, 0], [50, 10], [2, 8])
}), keyframe(.42, {
  hip: [0, 1, 1],
  pel: [-4, 0, 0],
  sp: [-14, 0, 0],
  hd: [-22, 0, 0],
  ...pairedArms(polarArm(160, 50), [40, -10, 0], openFingers, [14, -6])
}, "out"), keyframe(.66, {
  hip: [0, -10, -1],
  pel: [12, 0, 0],
  sp: [14, 0, 0],
  hd: [4, 0, 0],
  ...pairedArms(polarArm(78, 80, 0, 6), [80, -16, 0], openFingers, [2, 0])
}, "hit"), keyframe(.84, {
  hip: [0, -4, 2],
  pel: [-6, 0, 0],
  sp: [-10, 0, 0],
  hd: [-8, 0, 0],
  ...pairedArms([18, 30, -40, 86], [0, 0, 0], [8, -8], [2, 0])
}), ...repeatKeyframes(.96, .11, 6, (first, second) => ({
  sp: [-10, second * 7, second * 3],
  hd: [-8, -second * 5, 0],
  L: [18, second > 0 ? 36 : 22, -40, second > 0 ? 94 : 74],
  R: [18, second > 0 ? 22 : 36, -40, second > 0 ? 74 : 94]
})), keyframe(1.78, {
  hip: [0, -2, 2],
  sp: [-15, 0, 0],
  hd: [-20, 0, 0],
  ...pairedArms(polarArm(118, 72, 0, 10), [-50, -20, 0], openFingers, [10, -6])
}, "out"), keyframe(2, {
  hd: [-18, 14, 0]
}, "hold"), keyframe(2.3, celebrationPose)], {
  up: ["leap", .46],
  face: "shout",
  beats: [.66],
  touch: repeatKeyframes(.96, .11, 6, () => ({})).map((item, index) => touchWindow(index % 2 ? 0 : 1, item.t - .01, item.t + .02, claspTargets[index % 2 ? 0 : 1], .06))
});
const lapsCelebration = createCelebration("laps", 2.3, [keyframe(0, relaxedPose), ...repeatKeyframes(.16, .15, 9, value => {
  const items = [polarArm(168, 8, 0, 6), [86, -6, -20, 44], [-24, 16, 0, 8], [26, 92, 24, 96]];
  const cosine = Math.cos(value * Math.PI / 2);
  return {
    hip: [cosine * 2, -6 - value % 2 * 2, -3],
    pel: [18, cosine * 10, cosine * 5],
    sp: [15, cosine * 30, cosine * 8],
    hd: value % 4 === 1 ? [-8, -20, -6] : value % 4 === 3 ? [-8, 20, 6] : [-10, -cosine * 56, -cosine * 10],
    look: 0,
    R: items[value % 4],
    L: items[(value + 2) % 4],
    rw: [84, 6, 0],
    lw: [84, 6, 0],
    rf: [4, 8],
    lf: [4, 8],
    rc: value % 4 ? [0, 0] : [15, 10],
    lc: value % 4 === 2 ? [15, 10] : [0, 0]
  };
}), keyframe(1.6, {
  hip: [0, -2, 2],
  pel: [4, 8, 0],
  sp: [4, 22, 6],
  hd: [-12, -10, 0],
  R: polarArm(118, 0, 0, 4),
  rw: [0, -60, 0],
  rf: openFingers,
  rc: [12, 10],
  L: [10, 24, 0, 40]
}, "hit"), keyframe(1.94, {
  sp: [2, 18, 6],
  hd: [-20, -14, -4]
}, "hold"), keyframe(2.3, celebrationPose)], {
  face: [[0, "focus"], [1.5, "grin"]],
  beats: [1.6],
  vary: {
    pose: .25,
    time: .4,
    feet: .4
  }
});
const outYouGoCelebration = createCelebration("outYouGo", 2.1, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, -2, 0],
  sp: [-9, 0, 0],
  hd: [-8, 0, 0],
  look: 0,
  R: [62, 26, -10, 126],
  rf: [50, 20],
  rc: [6, 0],
  L: [-10, 40, 0, 40]
}, "out"), keyframe(.42, {
  sp: [13, 0, 0],
  hd: [8, 0, 0],
  L: polarArm(60, 60, 0, 30)
}, "hit"), keyframe(.7, {
  sp: [11, -14, -4],
  hd: [6, -8, 0],
  L: polarArm(166, 40, 0, 12),
  lf: [58, 30],
  lc: [14, 0]
}), keyframe(.94, {
  hip: [4, -6, 0],
  pel: [4, 14, -6],
  sp: [4, 30, 16],
  hd: [-4, 54, 0],
  L: polarArm(92, 96, 0, 2),
  lw: [70, 0, 0],
  lc: [6, -4],
  R: [30, 30, 0, 90],
  rc: [0, 0]
}, "hit"), keyframe(1.12, {
  L: polarArm(86, 92, 0, 22)
}), keyframe(1.24, {
  L: polarArm(94, 96, 0, 2)
}, "hit"), keyframe(1.64, {
  L: polarArm(93, 97, 0, 2),
  hd: [-6, 58, 2]
}, "hold"), keyframe(2.1, celebrationPose)], {
  face: "grit",
  beats: [.94, 1.24],
  touch: [touchWindow(1, .2, .62, mouthTargets[1])]
});
const freeRideCelebration = createCelebration("freeRide", 2.2, [keyframe(0, relaxedPose), keyframe(.18, {
  hip: [0, -9, -2],
  pel: [12, 0, 0],
  sp: [12, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms(polarArm(66, 30, -10, 60), [70, -40, 0], [10, -10], [8, 4])
}), keyframe(.42, {
  hip: [0, -1, 2],
  pel: [2, 0, 0],
  sp: [18, 0, 0],
  hd: [-14, 0, 0],
  ...pairedArms(polarArm(30, 62, 0, 4), [80, -70, 0], openFingers, [-6, 4])
}, "hit"), keyframe(.64, {
  ...pairedArms(polarArm(26, 70, 0, 4)),
  sp: [16, 0, 0]
}, "hold"), keyframe(.96, {
  hip: [0, -9, 0],
  pel: [10, 0, 0],
  sp: [18, 0, 0],
  hd: [-10, 0, 0],
  look: .3,
  ...pairedArms(polarArm(58, -24, -20, 50), [80, 0, 0], [6, -8], [2, 12])
}), keyframe(1.12, {
  hip: [0, -6, 0],
  pel: [4, 0, 0],
  sp: [6, 0, 0],
  hd: [-10, 0, 0],
  ...pairedArms(polarArm(84, 94, 0, 3), [84, 0, 0], openFingers, [4, -6])
}, "hit"), keyframe(1.3, {
  ...pairedArms(polarArm(58, -24, -20, 50)),
  sp: [18, 0, 0],
  hip: [0, -9, 0]
}), keyframe(1.46, {
  ...pairedArms(polarArm(88, 94, 0, 3)),
  sp: [2, 0, 0],
  hd: [-14, 0, 0],
  hip: [0, -4, 0]
}, "hit"), keyframe(1.8, {
  hd: [-14, 16, 0]
}, "hold"), keyframe(2.2, celebrationPose)], {
  up: ["leap", .5],
  trunk: .8,
  face: [[0, "grit"], [.8, "grin"]],
  beats: [.42, 1.12, 1.46]
});
const terminusCelebration = createCelebration("terminus", 2.3, [keyframe(0, relaxedPose), keyframe(.22, {
  hip: [-2, .4, 0],
  sp: [-8, 6, -10],
  hd: [-22, -12, 4],
  look: 0,
  R: polarArm(172, 8, 0, 6),
  rf: [76, 26],
  rc: [18, 0],
  L: [-6, 30, 0, 40]
}, "out"), keyframe(.4, {
  hip: [0, -8, 0],
  sp: [12, -6, -2],
  hd: [-6, -8, 0],
  R: polarArm(128, 24, 0, 86),
  rc: [4, 0]
}, "hit"), keyframe(.58, {
  hip: [-2, 0, 0],
  sp: [-7, 6, -9],
  R: polarArm(170, 8, 0, 8),
  rc: [17, 0]
}), keyframe(.76, {
  hip: [0, -9, 0],
  sp: [13, -6, -2],
  R: polarArm(124, 26, 0, 92),
  rc: [3, 0]
}, "hit"), keyframe(.98, {
  hip: [0, -5, -2],
  pel: [2, 0, 0],
  sp: [-2, 0, 0],
  hd: [-2, 0, 0],
  look: .6,
  ...pairedArms(polarArm(74, 20, 0, 112), [0, -50, 0], openFingers, [6, -4])
}), keyframe(1.16, {
  hip: [0, -6, 4],
  pel: [8, 0, 0],
  sp: [10, 0, 0],
  hd: [-6, 0, 0],
  ...pairedArms(polarArm(94, 16, 0, 4), [0, -76, 0], openFingers, [4, 12])
}, "hit"), keyframe(1.74, {
  hip: [0, -5.6, 4],
  sp: [9, 0, 0],
  hd: [-8, 0, 0]
}, "hold"), keyframe(2.3, celebrationPose)], {
  face: [[0, "shout"], [1, "neutral"]],
  beats: [.4, .76, 1.16]
});
const pistonsCelebration = createCelebration("pistons", 2.3, [keyframe(0, relaxedPose), ...repeatKeyframes(.16, .145, 7, (first, second) => ({
  hip: [second * 1.6, -5 - first % 2, 0],
  pel: [6, second * 8, 0],
  sp: [10, -second * 20, second * 5],
  hd: [-4, second * 10, 0],
  L: second > 0 ? [58, 22, 10, 96] : [-46, 22, 10, 92],
  R: second > 0 ? [-46, 22, 10, 92] : [58, 22, 10, 96],
  ...closedHands
})), keyframe(1.3, {
  hip: [0, 0, 0],
  pel: [-2, 0, 0],
  sp: [-10, 6, -8],
  hd: [-24, -8, 4],
  look: 0,
  R: polarArm(170, 10, 0, 8),
  rc: [17, 0],
  L: [40, 20, 10, 92]
}, "out"), keyframe(1.46, {
  hip: [0, -7, 0],
  sp: [8, -4, -2],
  hd: [-10, -4, 0],
  R: polarArm(130, 26, 0, 84),
  rc: [4, 0]
}, "hit"), keyframe(1.62, {
  sp: [-8, 6, -8],
  hd: [-22, -8, 4],
  R: polarArm(168, 10, 0, 10),
  rc: [16, 0]
}), keyframe(1.8, {
  hip: [0, -7, 0],
  sp: [9, -4, -2],
  R: polarArm(126, 28, 0, 90),
  rc: [3, 0]
}, "hit"), keyframe(1.96, {
  R: polarArm(128, 28, 0, 86)
}, "hold"), keyframe(2.3, celebrationPose)], {
  face: [[0, "grit"], [1.2, "shout"]],
  beats: [1.46, 1.8],
  vary: {
    pose: .25,
    time: .3,
    feet: .4
  }
});
const receptionCelebration = createCelebration("reception", 2.5, [keyframe(0, relaxedPose), keyframe(.26, {
  hip: [0, -1, 0],
  sp: [-6, 0, 0],
  hd: [-14, 0, 0],
  look: 0,
  ...pairedArms(polarArm(150, 58, 0, 4), [30, 0, 0], [54, 26], [16, 0])
}, "out"), keyframe(.6, {
  hip: [5, -5, 0],
  pel: [3, 0, -8],
  sp: [2, -10, 26],
  hd: [-8, 0, 18],
  L: polarArm(118, 80, 0, 4),
  R: polarArm(168, 40, 0, 4)
}), keyframe(.94, {
  hip: [-6, -6, 0],
  pel: [3, 0, 9],
  sp: [3, 12, -30],
  hd: [-8, 0, -20],
  L: polarArm(170, 34, 0, 4),
  R: polarArm(112, 84, 0, 4)
}), keyframe(1.22, {
  hip: [3, -4, 0],
  pel: [2, 0, -5],
  sp: [2, -6, 16],
  hd: [-8, 0, 12],
  L: polarArm(134, 70, 0, 4),
  R: polarArm(158, 50, 0, 4)
}), keyframe(1.42, {
  hip: [0, .6, 1],
  pel: [-2, 0, 0],
  sp: [-10, 0, 0],
  hd: [-18, 0, 0],
  ...pairedArms(polarArm(166, 40, 0, 2), [30, 0, 0], [54, 26], [19, 0])
}, "hit"), ...repeatKeyframes(1.58, .13, 4, (first, second) => ({
  hd: [second > 0 ? -4 : -20, 0, 0],
  sp: [second > 0 ? -6 : -10, 0, 0]
})), keyframe(2.5, celebrationPose)], {
  face: [[0, "focus"], [1.4, "shout"]],
  beats: [1.42]
});
// Time Ledge’s nine-key gust celebration over 2.3 seconds with a beat at 1.38, a switch from shock to grin at 1.4 and a right-hand target on the head from 1.62 to 1.72 seconds before mirroring.
const gustCelebration = createCelebration("gust", 2.3, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [0, -4, 0],
  sp: [2, 0, 0],
  hd: [4, 0, 0],
  look: 0,
  ...pairedArms(polarArm(90, 90, 0, 4), [80, 0, 0], openFingers, [4, 0])
}, "out"), keyframe(.52, {
  hip: [4, -8, 0],
  pel: [4, 0, 10],
  sp: [6, 8, -34],
  hd: [4, 0, 26],
  L: polarArm(142, 82, 0, 4),
  R: polarArm(40, 100, 0, 6)
}), keyframe(.86, {
  hip: [-5, -10, 0],
  pel: [8, 0, -11],
  sp: [12, -10, 38],
  hd: [4, 0, -28],
  L: polarArm(36, 100, 0, 8),
  R: polarArm(150, 78, 0, 4)
}), keyframe(1.16, {
  hip: [3, -8, 0],
  pel: [4, 0, 6],
  sp: [-6, 8, -22],
  hd: [-4, 0, 18],
  L: polarArm(130, 60, 0, 10),
  R: polarArm(60, 90, 0, 6)
}), keyframe(1.38, {
  hip: [0, -3, 0],
  pel: [2, 0, 0],
  sp: [-4, 0, 0],
  hd: [-4, 0, 0],
  ...pairedArms(polarArm(90, 90, 0, 4))
}, "hit"), keyframe(1.66, {
  R: [84, 60, 40, 128],
  rw: [40, 0, 0],
  rf: [10, 0],
  hd: [4, 0, -6],
  L: polarArm(70, 88, 0, 14)
}, "out"), keyframe(1.86, {
  R: polarArm(96, 60, 40, 40),
  hd: [-6, -20, 0],
  rf: openFingers
}, "whip"), keyframe(2.3, celebrationPose)], {
  face: [[0, "shock"], [1.4, "grin"]],
  beats: [1.38],
  touch: [touchWindow(1, 1.62, 1.72, browTarget, .16)]
});
const micDropCelebration = createCelebration("micDrop", 2.1, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [1, -4, 0],
  sp: [10, 8, 4],
  hd: [8, 6, 0],
  look: 0,
  R: [66, 24, -20, 122],
  rf: [66, 20],
  L: polarArm(40, 60, 0, 70),
  lf: openFingers
}, "out"), keyframe(.5, {
  sp: [12, 4, 4],
  hd: [2, -6, 0],
  L: polarArm(50, 50, 0, 50)
}), keyframe(.62, {
  hd: [10, 4, 0]
}, "hit"), keyframe(.94, {
  hip: [-2, -2, 0],
  pel: [0, -8, 4],
  sp: [-8, -14, -8],
  hd: [-14, 34, 6],
  R: polarArm(94, 76, 0, 2),
  rw: [84, 0, 0],
  rc: [6, 2],
  L: [-4, 20, 0, 24],
  lf: [40, 6]
}, "out"), keyframe(1.2, {
  hd: [-16, 40, 8]
}), keyframe(1.26, {
  rf: openFingers,
  rw: [84, -20, 0]
}, "hit"), keyframe(1.72, {
  R: polarArm(92, 78, 0, 2),
  sp: [-9, -14, -8],
  hd: [-16, 44, 8]
}, "hold"), keyframe(2.1, celebrationPose)], {
  face: [[0, "shout"], [.9, "smug"]],
  beats: [1.26]
});
const barrelCelebration = createCelebration("barrel", 2.3, [keyframe(0, relaxedPose), keyframe(.22, {
  hip: [0, -13, 0],
  pel: [12, -26, 0],
  sp: [12, -20, 6],
  hd: [-4, 30, 0],
  look: 0,
  L: polarArm(84, 84, 0, 12),
  R: polarArm(66, 118, 0, 26),
  ...openHands,
  lw: [80, 0, 0],
  rw: [80, -10, 0]
}, "out"), keyframe(.52, {
  hip: [2, -16, 0],
  sp: [18, -26, 14],
  L: polarArm(60, 80, 0, 10),
  R: polarArm(100, 110, 0, 20)
}), keyframe(.8, {
  hip: [-2, -11, 0],
  sp: [4, -18, -8],
  L: polarArm(104, 84, 0, 10),
  R: polarArm(58, 116, 0, 26)
}), keyframe(1.06, {
  hip: [1, -2, 1],
  pel: [-2, 0, -2],
  sp: [-12, 8, 6],
  hd: [-18, -10, -6],
  R: polarArm(146, 56, 30, 38),
  rw: [0, 0, 0],
  rf: [56, -30],
  rc: [14, 0],
  L: polarArm(30, 60, 0, 40)
}, "out"), ...repeatKeyframes(1.16, .095, 8, (first, second) => ({
  rw: [second * 58, 0, second * 12],
  hd: [-18, -10 + second * 3, -6]
})), keyframe(2.3, celebrationPose)], {
  up: ["whirl", 1.1],
  trunk: .7,
  face: "grin",
  vary: {
    pose: .3,
    time: .3,
    feet: .4
  }
});
const strongmanCelebration = createCelebration("strongman", 2.5, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [0, -5, 0],
  pel: [4, 0, 0],
  sp: [2, 0, 0],
  hd: [10, 0, 0],
  look: 0,
  ...pairedArms([44, 92, 60, 104], [60, 0, 0], [80, 28], [8, 2])
}, "out"), ...repeatKeyframes(.32, .055, 9, (first, second) => ({
  sp: [2 + first * 1.8, second * 2, 0],
  hd: [10 + first, second * 4, 0],
  ...pairedArms([44 + first * 3, 92 - first * 5, 60 - first * 6, 104 + second * 3], [60, 0, 0], [80, 28], [8 + first * .6, 2 + first])
})), keyframe(.92, {
  hip: [0, -10, 0],
  pel: [10, 0, 0],
  sp: [22, 0, 0],
  hd: [12, 0, 0],
  ...pairedArms([72, 30, -20, 96], [60, 10, 0], [80, 28], [14, 14])
}, "hit"), keyframe(1.24, {
  hip: [0, -1, 2],
  pel: [-3, 0, 0],
  sp: [-14, 0, 0],
  hd: [-8, -30, -4],
  ...raisedArms(82, 104)
}, "out"), keyframe(1.4, {
  sp: [-14, -16, -4],
  hd: [-8, -36, -6],
  ...raisedArms(116, 108)
}, "hit"), keyframe(1.62, {
  sp: [-12, 2, 0],
  hd: [-10, 4, 0],
  ...raisedArms(84, 100)
}), keyframe(1.82, {
  sp: [-14, 16, 4],
  hd: [-8, 36, 6],
  ...raisedArms(118, 108)
}, "hit"), keyframe(2.08, {
  ...raisedArms(114, 106)
}, "hold"), keyframe(2.5, celebrationPose)], {
  face: [[0, "grit"], [1.1, "grin"]],
  beats: [.92, 1.4, 1.82]
});
const jackpotCelebration = createCelebration("jackpot", 2.3, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [-2, 0, 0],
  sp: [-6, 0, -8],
  hd: [-10, -10, 0],
  R: polarArm(156, 40, 0, 12),
  rf: [78, 26],
  rc: [15, 0]
}, "out"), keyframe(.42, {
  hip: [-3, -13, 0],
  pel: [12, 0, 0],
  sp: [18, -12, -10],
  hd: [2, 4, 0],
  look: 0,
  R: polarArm(34, 50, 0, 24),
  rc: [-4, 0],
  L: polarArm(40, 60, 0, 40),
  lf: openFingers
}, "hit"), keyframe(.6, {
  hd: [2, 14, 0]
}, "hit"), keyframe(.72, {
  hd: [2, 0, 0]
}, "hit"), keyframe(.84, {
  hd: [2, -14, 0]
}, "hit"), ...repeatKeyframes(.98, .17, 6, value => value % 2 ? {
  hip: [0, 1, 0],
  pel: [-2, 0, 0],
  sp: [-14, 0, 0],
  hd: [-26, value * 6 - 14, 0],
  ...pairedArms(polarArm(160, 54, 0, 4), [-40, -20, 0], openFingers, [16, 0])
} : {
  hip: [0, -9, 0],
  pel: [10, 0, 0],
  sp: [6, 0, 0],
  hd: [-8, 0, 0],
  ...pairedArms(polarArm(96, 50, 0, 112), [-40, 0, 0], [40, 0], [4, 0])
}), keyframe(1.98, {
  hd: [-22, 10, 0]
}, "hold"), keyframe(2.3, celebrationPose)], {
  up: ["leap", 1.18],
  face: [[0, "grit"], [.5, "shock"], [.95, "shout"]],
  beats: [.42]
});
const kiteCelebration = createCelebration("kite", 2.4, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, -3, 1],
  pel: [4, -8, 0],
  sp: [2, -22, 4],
  hd: [-26, -44, 0],
  look: 0,
  R: polarArm(148, 96, 0, 10),
  rf: [70, 26],
  rc: [14, -8],
  L: [58, 6, -30, 76],
  lf: [66, 24]
}, "out"), ...repeatKeyframes(.52, .2, 5, (first, second) => ({
  hd: [-28, -44 + first * 3, 0],
  sp: [second > 0 ? 6 : -4, -22 + second * 6, 4],
  R: second > 0 ? polarArm(124, 90, 0, 62) : polarArm(156, 96, 0, 8),
  L: second > 0 ? [96, 10, -20, 50] : [30, 14, -30, 92],
  hip: [0, second > 0 ? -7 : -2, 1]
})), keyframe(1.56, {
  hip: [0, 0, 1],
  sp: [-14, -8, 6],
  hd: [-32, -14, 0],
  R: polarArm(172, 60, 0, 2),
  rf: openFingers,
  rc: [18, 0],
  L: polarArm(60, 70, 0, 20),
  lf: openFingers
}, "whip"), keyframe(1.98, {
  hd: [-34, 0, 4],
  R: polarArm(168, 50, 0, 4)
}, "hold"), keyframe(2.4, celebrationPose)], {
  up: ["leap", 1.6],
  face: [[0, "focus"], [1.4, "grin"]]
});
const deliveryCelebration = createCelebration("delivery", 2.3, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [0, -9, -2],
  pel: [14, 0, 0],
  sp: [20, 0, 0],
  hd: [6, 0, 0],
  look: 0,
  ...pairedArms(polarArm(44, 24, -20, 60), [20, 20, 0], [20, -10], [0, 8])
}), keyframe(.46, {
  hip: [0, 1, 1],
  pel: [-4, 0, 0],
  sp: [-12, 0, 0],
  hd: [-24, 0, 0],
  ...pairedArms(polarArm(164, 22, 0, 22), [60, -50, 0], openFingers, [16, 0])
}, "out"), keyframe(.62, {
  hip: [0, -3, 0],
  ...pairedArms(polarArm(156, 24, 0, 44))
}), keyframe(.78, {
  hip: [0, 1, 1],
  ...pairedArms(polarArm(168, 20, 0, 10))
}, "out"), keyframe(1.02, {
  hip: [0, -13, -3],
  pel: [22, 0, 0],
  sp: [30, 0, 0],
  hd: [-10, 0, 0],
  ...pairedArms(polarArm(46, 26, -10, 12), [70, -30, 0], openFingers, [0, 12])
}, "hit"), keyframe(1.2, {
  hip: [0, -9, -1],
  sp: [22, 0, 0],
  ...pairedArms(polarArm(52, 44, 0, 20))
}), keyframe(1.46, {
  hip: [0, 0, 2],
  pel: [-4, 0, 0],
  sp: [-10, 0, 0],
  hd: [-16, 14, 0],
  ...pairedArms(polarArm(90, 92, 0, 4), [-60, -10, 0], openFingers, [8, -8])
}, "out"), keyframe(1.88, {
  hd: [-16, -14, 0],
  ...pairedArms(polarArm(86, 90, 0, 8))
}, "hold"), keyframe(2.3, celebrationPose)], {
  up: ["leap", .72],
  trunk: .85,
  face: [[0, "focus"], [1.02, "shout"], [1.5, "grin"]],
  beats: [.46, 1.02]
});
const avenueCelebration = createCelebration("avenue", 2.4, [keyframe(0, relaxedPose), keyframe(.16, {
  hip: [0, -4, 0],
  sp: [0, 0, 0],
  hd: [-6, 0, 0],
  ...pairedArms(polarArm(150, 40, 0, 50), [30, -10, 0], [66, 24], [12, 0])
}, "out"), ...repeatKeyframes(.3, .12, 7, (first, second) => ({
  hip: [second * 2.4, -8, 0],
  pel: [8, second * 8, 0],
  sp: [12, second * 18, second * 8],
  hd: [first % 2 ? 8 : -6, second * 10, 0],
  L: second > 0 ? polarArm(54, 30, 0, 34) : polarArm(152, 40, 0, 64),
  R: second > 0 ? polarArm(152, 40, 0, 64) : polarArm(54, 30, 0, 34)
})), keyframe(1.26, {
  hip: [0, 1, 1],
  pel: [-3, 0, 0],
  sp: [-16, 0, 0],
  hd: [-26, 0, 0],
  look: 0,
  ...pairedArms(polarArm(166, 40, 0, 14), [20, -20, 0], [70, 26], [18, 0])
}, "out"), keyframe(1.42, {
  sp: [-17, 0, 0]
}), keyframe(1.58, {
  hip: [0, -14, -1],
  pel: [16, 0, 0],
  sp: [26, 0, 0],
  hd: [-10, 0, 0],
  ...pairedArms(polarArm(46, 50, 0, 14), [40, 0, 0], [76, 28], [-4, 6])
}, "hit"), keyframe(1.86, {
  hip: [0, -2, 1],
  pel: [0, 0, 0],
  sp: [-10, 0, 0],
  hd: [-16, 0, 0],
  ...pairedArms(polarArm(108, 80, 0, 8), [-60, -10, 0], openFingers, [8, -6])
}, "out"), keyframe(2.06, {
  hd: [-14, 12, 0]
}, "hold"), keyframe(2.4, celebrationPose)], {
  up: ["leap", 1.36],
  face: "shout",
  beats: [1.58]
});
const oneTakeCelebration = createCelebration("oneTake", 2.2, [keyframe(0, relaxedPose), keyframe(.22, {
  hip: [0, -3, 0],
  sp: [-4, 0, 0],
  hd: [2, 0, 0],
  look: .3,
  L: [58, 24, -70, 84],
  lw: [70, 0, 0],
  lf: openHands.lf,
  R: [112, 46, -40, 76],
  rw: [70, 0, 0],
  rf: openHands.rf,
  rc: [12, 0]
}, "out"), keyframe(.4, {
  hip: [0, -7, 1],
  sp: [8, 0, 0],
  hd: [6, 0, 0],
  R: [66, 26, -70, 84],
  rc: [2, 4]
}, "hit"), keyframe(.56, {
  sp: [6, 0, 0]
}), keyframe(.84, {
  hip: [1, -3, 0],
  sp: [-2, 10, 4],
  hd: [2, 6, 0],
  R: [66, 26, -14, 124],
  rw: [0, 0, 0],
  rf: [20, 10],
  L: [10, 30, 0, 40],
  lw: [24, 8, 0]
}, "out"), keyframe(1.02, {
  hd: [8, 8, 0],
  sp: [2, 12, 4]
}), keyframe(1.28, {
  hip: [-3, -1, 1],
  pel: [-2, -10, 4],
  sp: [-14, -20, -10],
  hd: [-18, -26, -6],
  look: 0,
  R: polarArm(124, 70, 20, 6),
  rw: [-60, -20, 0],
  rf: openFingers,
  rc: [10, -4],
  L: polarArm(84, 84, 10, 10),
  lw: [-60, -10, 0],
  lf: openFingers
}, "whip"), keyframe(1.74, {
  hd: [-20, -20, -8],
  R: polarArm(122, 74, 20, 8)
}, "hold"), keyframe(2.2, celebrationPose)], {
  up: ["whirl", 1.2],
  trunk: .7,
  face: [[0, "focus"], [.8, "smug"], [1.2, "grin"]],
  beats: [.4],
  touch: [touchWindow(1, .8, 1.02, mouthTargets[1])]
});
const lateShowCelebration = createCelebration("lateShow", 2.2, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, -5, 0],
  sp: [8, 10, 4],
  hd: [8, 26, 0],
  look: 0,
  R: [64, 26, -10, 124],
  rw: [0, 0, 0],
  rf: [56, 10],
  L: polarArm(96, 10, 0, 10),
  lw: [80, 0, 0],
  lf: openHands.lf,
  lc: [6, 6]
}, "out"), keyframe(.62, {
  hd: [6, 0, 0],
  sp: [8, 2, 2],
  L: polarArm(94, 50, 0, 6)
}), keyframe(1, {
  hd: [6, -30, 0],
  sp: [8, -10, 0],
  L: polarArm(90, 94, 0, 4),
  lc: [4, -4]
}), keyframe(1.2, {
  hip: [0, -9, 0],
  L: polarArm(70, 90, 0, 6),
  sp: [12, -8, 0]
}), keyframe(1.36, {
  L: polarArm(128, 56, 40, 70),
  lw: [-20, 0, 0],
  lf: [50, 40],
  hd: [-4, 10, 0],
  hip: [0, -4, 0],
  sp: [0, 6, 4],
  lc: [12, 0]
}), keyframe(1.48, {
  L: polarArm(134, 56, 40, 50),
  lf: [66, -10],
  lw: [20, 20, 0],
  hd: [-14, 16, 4],
  hip: [1, -1, 0],
  sp: [-10, 8, 6],
  R: [10, 30, 0, 40],
  rf: [30, 6]
}, "hit"), keyframe(1.82, {
  hd: [-14, 22, 6]
}, "hold"), keyframe(2.2, celebrationPose)], {
  face: "smug",
  beats: [1.48],
  touch: [touchWindow(1, .22, 1.16, {
    ...mouthTargets[1],
    at: [[-1.6, .8, 10.8]]
  })]
});
const lassoCelebration = createCelebration("lasso", 2.4, [keyframe(0, relaxedPose), keyframe(.16, {
  hip: [0, -3, 0],
  sp: [-4, 0, 0],
  hd: [-10, 0, 0],
  R: polarArm(140, 30, 0, 50),
  rf: [70, 26],
  rc: [12, 0],
  L: [-14, 40, -20, 90],
  lf: [50, 10]
}, "out"), ...repeatKeyframes(.27, .085, 13, value => {
  const value2 = value * 1.5708;
  return {
    R: polarArm(150 + 14 * Math.sin(value2), 52 + 44 * Math.cos(value2), 0, 34 - 12 * Math.cos(value2)),
    rw: [30 + 50 * Math.cos(value2), 0, 24 * Math.sin(value2)],
    sp: [-5 - 4 * Math.sin(value2), 7 * Math.cos(value2), -5 * Math.cos(value2)],
    hip: [2 * Math.cos(value2), -4 - 2 * Math.sin(value2), 0]
  };
}), keyframe(1.44, {
  hip: [0, -5, 3],
  pel: [6, 8, 0],
  sp: [14, 18, 0],
  hd: [-6, -6, 0],
  R: polarArm(98, 6, 0, 2),
  rf: openFingers,
  rc: [4, 12]
}, "whip"), keyframe(1.64, {
  R: polarArm(94, 4, 0, 6),
  rf: [60, 20],
  L: polarArm(76, 0, 0, 30),
  lf: [70, 26]
}), keyframe(1.84, {
  hip: [0, -9, -4],
  pel: [-2, -14, 0],
  sp: [-10, -26, 0],
  hd: [0, 22, 0],
  R: [-34, 30, 0, 96],
  rf: [80, 28],
  rc: [2, -8],
  L: [10, 20, -20, 96]
}, "hit"), keyframe(2, {
  sp: [-9, -24, 0]
}, "hold"), keyframe(2.4, celebrationPose)], {
  face: [[0, "grin"], [1.3, "shout"], [1.8, "grin"]],
  beats: [1.44, 1.84],
  vary: {
    pose: .2,
    time: .2,
    feet: .4
  },
  touch: [touchWindow(0, .1, 1.4, highHipTargets[0])]
});
const crateCelebration = createCelebration("crate", 2.5, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, -17, -4],
  pel: [26, 0, 0],
  sp: [24, 0, 0],
  hd: [-10, 0, 0],
  ...pairedArms(polarArm(44, 30, -10, 26), [10, 10, 0], [36, 0], [0, 8])
}, "out"), keyframe(.5, {
  hip: [0, -9, 0],
  pel: [6, 0, 0],
  sp: [-2, 0, 0],
  hd: [-4, 0, 0],
  ...pairedArms(polarArm(70, 50, 0, 128), [0, -60, 0], [20, -10], [6, 4])
}, "hit"), keyframe(.66, {
  hip: [0, -13, 0],
  sp: [2, 0, 0]
}), keyframe(.9, {
  hip: [0, .6, 1],
  pel: [-2, 0, 0],
  sp: [-9, 0, 0],
  hd: [-22, 0, 0],
  look: 0,
  ...pairedArms(polarArm(166, 50, 0, 6), [0, -76, 0], openFingers, [18, 0])
}, "out"), ...repeatKeyframes(1, .06, 5, (first, second) => ({
  sp: [-9, 0, second * 2],
  hip: [second * .6, .4, 1]
})), keyframe(1.5, {
  hip: [-3, 0, 1],
  pel: [-2, 0, 5],
  sp: [-8, 0, -14],
  hd: [-6, 10, 8],
  R: polarArm(172, 60, 0, 4),
  L: [-18, 42, -20, 92],
  lw: [0, 0, 0],
  lf: [40, 10],
  lc: [0, 0]
}, "out"), keyframe(1.92, {
  hd: [-4, 26, 8]
}, "hold"), keyframe(2.12, {
  R: polarArm(120, 100, 0, 30),
  sp: [0, -6, -8]
}), keyframe(2.5, celebrationPose)], {
  face: [[0, "grit"], [1.4, "smug"]],
  beats: [.5],
  touch: [touchWindow(0, 1.48, 2, highHipTargets[0], .2)]
});
const skaterCelebration = createCelebration("skater", 2.3, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [3, -14, -3],
  pel: [20, 0, 0],
  sp: [26, 10, 6],
  hd: [-26, 0, 0],
  look: .3,
  L: [-24, 16, -60, 96],
  R: polarArm(84, -20, -10, 30),
  rf: openHands.rf,
  lc: [0, -6]
}, "out"), ...repeatKeyframes(.56, .34, 4, (first, second) => ({
  hip: [-second * 6, -14, -3],
  pel: [20, -second * 10, second * 6],
  sp: [27, -second * 24, -second * 14],
  hd: [-26, second * 10, second * 6],
  R: second > 0 ? polarArm(88, 104, 0, 6) : polarArm(80, -26, -10, 34),
  rw: [70, second * -20, 0]
})), keyframe(1.88, {
  hip: [0, -3, 0],
  pel: [2, 0, 0],
  sp: [-4, 0, 0],
  hd: [-6, 0, 0],
  look: 1,
  R: [-26, 24, -30, 88]
}, "out"), keyframe(2.3, celebrationPose)], {
  face: "smug",
  run: {
    torso: 1.35,
    head: 1.2
  },
  touch: [touchWindow(0, .22, 2, {
    on: "hips",
    at: [[-1, 11, -9.5]],
    n: [0, .2, -1],
    f: [-.95, .25, 0],
    e: [.55, -.75, -.35]
  }, .2)],
  vary: {
    pose: .3,
    time: .3,
    feet: .4
  },
  steps: [createScriptedStep("L", 0, .2, 15, 4, 14, 4), createScriptedStep("R", .1, .34, -15, -6, -30, 5), createScriptedStep("L", 1.8, 2, 9, 2, 16, 4), createScriptedStep("R", 1.94, 2.14, -9, -2, -18, 4)]
});
const forearmTarget = {
  on: "armL",
  at: [[-3.4, -14.5, 5.5]],
  n: [-.5, .35, .8],
  f: [.75, -.3, .3]
};
const iceCelebration = createCelebration("ice", 2.3, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [3, -4, 0],
  pel: [0, -14, -5],
  sp: [-4, -26, 8],
  hd: [2, 42, 0],
  look: 0,
  L: polarArm(94, 74, 30, 4),
  lw: [-86, 0, 0],
  lf: [66, 20],
  lc: [8, 0],
  R: [80, 14, -40, 70],
  rw: [40, 20, 0],
  rf: [40, 30],
  rc: [6, 12]
}, "out"), keyframe(.42, {
  R: [90, -26, -50, 56]
}, "hit"), keyframe(.54, {
  R: [100, -10, -46, 64]
}), keyframe(.68, {
  R: [90, -26, -50, 56],
  hd: [0, 46, 0]
}, "hit"), keyframe(.8, {
  R: [100, -10, -46, 64]
}), keyframe(.94, {
  R: [90, -26, -50, 56],
  hd: [-4, 30, 0]
}, "hit"), keyframe(1.26, {
  hip: [0, -10, 0],
  pel: [10, 0, 0],
  sp: [12, 0, 0],
  hd: [-14, 0, 0],
  ...pairedArms(polarArm(70, 20, -20, 60), [84, 0, 0], [4, -10], [4, 8])
}), keyframe(1.48, {
  hip: [0, -6, 1],
  pel: [2, 0, 0],
  sp: [-2, 0, 0],
  hd: [-12, 0, 0],
  ...pairedArms(polarArm(86, 92, 0, 2), [86, 0, 0], [2, -12], [2, -6])
}, "hit"), keyframe(1.9, {
  hd: [-12, -20, 0]
}, "hold"), keyframe(2.3, celebrationPose)], {
  face: [[0, "neutral"], [1.4, "smug"]],
  beats: [.42, .68, .94, 1.48],
  touch: [touchWindow(1, .38, .45, forearmTarget, .12), touchWindow(1, .65, .71, forearmTarget, .1), touchWindow(1, .91, 1.04, forearmTarget, .1)]
});
const dragonCelebration = createCelebration("dragon", 2.4, [keyframe(0, relaxedPose), keyframe(.18, {
  hip: [0, -4, 0],
  sp: [-4, 0, 0],
  hd: [-8, 0, 0],
  look: 0,
  R: [70, 24, -30, 112],
  rf: openHands.rf,
  L: polarArm(40, 70, 0, 50),
  lf: openFingers
}, "out"), ...repeatKeyframes(.28, .08, 6, (first, second) => ({
  R: [74, 24, -30, second > 0 ? 96 : 118],
  rw: [20, second * 34, 0],
  hd: [-10, second * 8, 0]
})), keyframe(.92, {
  hip: [0, -2, -3],
  pel: [-6, 0, 0],
  sp: [-20, 0, 0],
  hd: [-30, 0, 0],
  ...pairedArms(polarArm(128, 84, 30, 60), [20, 20, 0], [44, -10], [18, -8])
}, "out"), keyframe(1.14, {
  hip: [3, -9, 3],
  pel: [8, 12, 0],
  sp: [26, 34, 10],
  hd: [-22, 14, 0],
  ...pairedArms(polarArm(104, 58, 40, 72), [40, 40, 0], [46, -14], [14, 4])
}, "hit"), keyframe(1.4, {
  hip: [0, -11, 3],
  sp: [30, 0, 0],
  hd: [-26, 0, 0],
  pel: [9, 0, 0]
}), keyframe(1.74, {
  hip: [-4, -9, 3],
  pel: [8, -12, 0],
  sp: [24, -38, -10],
  hd: [-20, -14, 0],
  ...pairedArms(polarArm(108, 62, 40, 66))
}), keyframe(1.96, {
  hd: [-10, 0, 0],
  sp: [-6, 0, 0],
  hip: [0, -2, 0],
  pel: [2, 0, 0],
  ...pairedArms(polarArm(80, 80, 0, 16), [-50, -10, 0], openFingers, [6, -4])
}, "out"), keyframe(2.4, celebrationPose)], {
  face: [[0, "pain"], [.9, "shout"], [1.9, "grin"]],
  beats: [1.14]
});
const kettleCelebration = createCelebration("kettle", 2.6, [keyframe(0, relaxedPose), ...repeatKeyframes(.2, .11, 11, value => {
  const value2 = value * 1.5708;
  const sine = Math.sin(value2);
  const cosine = Math.cos(value2);
  return {
    hip: [sine * 6, -9 - cosine * 3, cosine * 3],
    pel: [12 + cosine * 6, sine * 14, -sine * 6],
    sp: [18 + cosine * 14, sine * 34, sine * 14],
    hd: [2, -sine * 20, 0],
    look: 0,
    L: [64 + cosine * 24, 8 + sine * 46, -30, 34 - cosine * 26],
    R: [64 + cosine * 24, 8 - sine * 46, -30, 34 - cosine * 26],
    lf: [76, 26],
    rf: [76, 26],
    lc: [4, 8],
    rc: [4, 8]
  };
}), keyframe(1.52, {
  hip: [0, -4, 0],
  pel: [2, 0, 0],
  sp: [2, 0, 0],
  hd: [4, 0, 0],
  R: [66, 26, -14, 124],
  rf: [40, 30],
  L: [10, 34, 0, 44],
  lf: [30, 6],
  lc: [0, 0]
}, "out"), keyframe(1.72, {
  hd: [8, 0, 0]
}), keyframe(1.94, {
  hip: [0, 0, 1],
  pel: [-3, 0, 0],
  sp: [-14, -8, -6],
  hd: [-26, -12, 0],
  R: polarArm(152, 50, 10, 6),
  rw: [-20, -20, 0],
  rf: openFingers,
  rc: [16, 0]
}, "whip"), keyframe(2.22, {
  hd: [-24, -8, 0],
  R: polarArm(148, 54, 10, 8)
}, "hold"), keyframe(2.6, celebrationPose)], {
  face: [[0, "focus"], [1.8, "shout"]],
  beats: [1.94],
  touch: [touchWindow(1, 1.5, 1.74, mouthTargets[1])],
  vary: {
    pose: .2,
    time: .3,
    feet: .4
  }
});
const longPourCelebration = createCelebration("longPour", 2.4, [keyframe(0, relaxedPose), keyframe(.22, {
  hip: [2, -5, 0],
  sp: [6, 8, 4],
  hd: [8, 8, 0],
  look: 0,
  R: [60, 24, -10, 96],
  rw: [0, 0, 0],
  rf: [66, 22],
  L: [44, 14, -30, 76],
  lw: [-10, 0, 0],
  lf: [44, 10]
}, "out"), keyframe(.68, {
  hip: [4, 0, 0],
  pel: [0, 0, -5],
  sp: [-8, 4, 20],
  hd: [10, 12, -16],
  R: polarArm(172, 30, 0, 10),
  rw: [70, 10, 0],
  rc: [19, 0],
  L: [18, 18, -10, 40]
}), keyframe(1.16, {
  hd: [12, 12, -18],
  rw: [84, 20, 0]
}, "hold"), keyframe(1.34, {
  R: polarArm(120, 40, 0, 60),
  rw: [0, 0, 0],
  sp: [0, 4, 8]
}, "hit"), keyframe(1.62, {
  hip: [1, -3, 0],
  sp: [-10, 0, 0],
  hd: [-18, 0, 0],
  L: [72, 24, -14, 118],
  lw: [10, 0, 0],
  lf: [50, -20],
  lc: [6, 0],
  R: [-10, 34, -20, 84],
  rf: [40, 8],
  rc: [0, 0]
}, "out"), keyframe(1.98, {
  hd: [-22, 0, 0]
}, "hold"), keyframe(2.4, celebrationPose)], {
  face: "smug",
  beats: [1.34],
  touch: [touchWindow(1, 1.6, 2, highHipTargets[1], .2)]
});
const matadorCelebration = createCelebration("matador", 2.3, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [-3, -4, 0],
  pel: [2, -14, 4],
  sp: [2, -34, -8],
  hd: [2, -30, 0],
  look: 0,
  R: polarArm(80, 100, 0, 10),
  rw: [30, 0, 0],
  rf: [60, 24],
  L: polarArm(78, 16, -10, 40),
  lw: [30, 0, 0],
  lf: [60, 24]
}, "out"), keyframe(.56, {
  hip: [4, -5, 0],
  pel: [2, 18, -5],
  sp: [2, 40, 12],
  hd: [4, 40, 0],
  R: polarArm(74, -6, -10, 46),
  L: polarArm(82, 104, 0, 10)
}, "whip"), keyframe(.72, {
  sp: [0, 42, 12]
}), keyframe(1, {
  hip: [-4, .4, 2],
  pel: [-6, -8, 7],
  sp: [-12, -12, -18],
  hd: [-2, 46, 12],
  R: polarArm(158, 62, 40, 52),
  rw: [-20, 20, 0],
  rf: [20, 0],
  rc: [16, 0],
  L: [-26, 30, -50, 88],
  lw: [20, 30, 0],
  lf: [20, 0]
}, "hit"), keyframe(1.66, {
  hip: [-4.4, .4, 2],
  sp: [-14, -12, -20],
  hd: [-6, 50, 14]
}, "hold"), keyframe(1.84, {
  hd: [6, 40, 6]
}, "hit"), keyframe(2.3, celebrationPose)], {
  up: ["whirl", .62],
  trunk: .7,
  face: [[0, "focus"], [.9, "smug"]],
  beats: [1],
  touch: [touchWindow(0, .98, 1.84, foldedHandTargets[0], .2)]
});
const bloomCelebration = createCelebration("bloom", 2.5, [keyframe(0, relaxedPose), keyframe(.26, {
  hip: [0, -11, -2],
  pel: [14, 0, 0],
  sp: [18, 0, 0],
  hd: [20, 0, 0],
  look: 0,
  ...pairedArms([40, -4, -40, 60], [0, -20, 0], [10, 6], [2, 10])
}, "out"), keyframe(.66, {
  hip: [0, -4, 0],
  pel: [4, 0, 0],
  sp: [2, 0, 0],
  hd: [0, 0, 0],
  ...pairedArms([92, 6, -30, 98], [-10, -30, 0], [8, 4], [8, 8])
}), keyframe(.96, {
  hip: [0, .6, 1],
  pel: [-2, 0, 0],
  sp: [-10, 0, 0],
  hd: [-24, 0, 0],
  ...pairedArms(polarArm(168, 10, 0, 14), [-20, -30, 0], [4, -6], [19, 2])
}), keyframe(1.36, {
  hip: [0, -.6, 1],
  sp: [-14, 0, 0],
  hd: [-26, 0, 0],
  ...pairedArms(polarArm(134, 78, 10, 6), [-70, -40, 0], openFingers, [12, -6])
}, "out"), keyframe(1.8, {
  hip: [0, -2, 1],
  sp: [-12, 0, 4],
  hd: [-18, 14, 6],
  ...pairedArms(polarArm(92, 88, 10, 6), [-50, -34, 0], openFingers, [5, -6])
}), keyframe(2.05, {
  ...pairedArms(polarArm(70, 88, 10, 8), [-20, -20, 0], [6, -16], [2, -4]),
  hd: [-10, 18, 6]
}), keyframe(2.5, celebrationPose)], {
  up: ["leap", 1.06],
  trunk: .7,
  face: "smug",
  vary: {
    pose: .25,
    time: .3,
    feet: .4
  }
});
const timberCelebration = createCelebration("timber", 2.5, [keyframe(0, relaxedPose), keyframe(.26, {
  hip: [2, -1, 0],
  sp: [-6, 6, 8],
  hd: [-12, 20, 0],
  look: 0,
  R: polarArm(176, 20, 0, 2),
  rw: [30, 0, 0],
  rf: openHands.rf,
  rc: [19, 0],
  L: [70, 34, -20, 120],
  lf: [14, 0]
}, "out"), keyframe(.56, {
  sp: [-6, 4, 12],
  hd: [-16, 30, 0]
}), keyframe(.86, {
  R: polarArm(170, 60, 0, 2),
  sp: [-5, 0, 4],
  hd: [-12, -10, 0]
}), keyframe(1.1, {
  R: polarArm(150, 76, 0, 2),
  sp: [-3, -6, -4],
  hd: [-8, -34, 0]
}), keyframe(1.38, {
  hip: [-5, -12, 0],
  pel: [6, -8, 8],
  sp: [10, -14, -34],
  hd: [10, -40, -6],
  R: polarArm(50, 88, 0, 2),
  rc: [0, 0],
  L: polarArm(70, 80, 0, 20),
  lf: openFingers
}, "hit"), keyframe(1.52, {
  hip: [-4, -9, 0],
  sp: [8, -12, -30],
  R: polarArm(58, 88, 0, 4)
}), keyframe(1.66, {
  hip: [-5, -11, 0],
  R: polarArm(49, 88, 0, 2),
  sp: [10, -13, -33]
}), keyframe(2, {
  hip: [0, -3, 0],
  pel: [2, 0, 0],
  sp: [-6, 0, 0],
  hd: [-6, 0, 0],
  look: 1,
  ...pairedArms(polarArm(30, 50, -10, 60), [10, 0, 0], [10, -10], [0, 0])
}, "out"), keyframe(2.5, celebrationPose)], {
  face: [[0, "shout"], [1.35, "grin"]],
  beats: [1.38],
  touch: [touchWindow(0, .24, .84, {
    ...mouthTargets[0],
    at: [[4.4, .6, 10.4]]
  })]
});
const overloadCelebration = createCelebration("overload", 2.4, [keyframe(0, relaxedPose), keyframe(.22, {
  hip: [0, .4, 0],
  pel: [-2, 0, 0],
  sp: [-12, 0, 0],
  hd: [-22, 0, 0],
  look: 0,
  ...pairedArms(polarArm(162, 14, 0, 18), [20, 0, 0], [80, 30], [17, 0])
}, "out"), keyframe(.34, {
  sp: [-13, 0, 0]
}), keyframe(.52, {
  hip: [0, -15, -2],
  pel: [16, 0, 0],
  sp: [28, 0, 0],
  hd: [6, 0, 0],
  ...pairedArms(polarArm(50, 14, 0, 58), [20, 0, 0], [80, 30], [-4, 8])
}, "hit"), keyframe(.68, {
  hip: [0, -14, -2]
}), keyframe(.86, {
  hip: [0, -4, 1],
  pel: [-3, 0, 0],
  sp: [-16, 0, 0],
  hd: [-28, 0, 0],
  ...pairedArms(polarArm(100, 82, 10, 40), [-30, -30, 0], openFingers, [12, -8])
}, "out"), ...repeatKeyframes(.92, .045, 15, (first, second) => ({
  sp: [-16, second * 4, second * 3],
  hd: [-28, second * 7, -second * 5],
  L: polarArm(100 + second * 5, 82, 10, 40 - second * 13),
  R: polarArm(100 - second * 5, 82, 10, 40 + second * 13),
  lw: [-30 + second * 22, -30, 0],
  rw: [-30 - second * 22, -30, 0],
  hip: [second * .8, -4 + first % 3, 1]
})), keyframe(1.68, {
  hip: [0, -5, 1],
  pel: [0, 0, 0],
  sp: [-10, 0, 0],
  hd: [-8, 0, 0],
  ...pairedArms(polarArm(84, 84, 10, 14), [-70, -10, 0], openFingers, [6, -6])
}, "hit"), keyframe(2, {
  hd: [-10, 10, 0],
  sp: [-11, 0, 0]
}, "hold"), keyframe(2.4, celebrationPose)], {
  up: ["leap", 1.08],
  face: [[0, "grit"], [.8, "shout"], [1.7, "smug"]],
  beats: [.52, 1.68],
  vary: {
    pose: .2,
    time: .2,
    feet: .4
  }
});
const incandescentCelebration = createCelebration("incandescent", 2.5, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, .6, 0],
  sp: [-9, 0, -6],
  hd: [-28, -10, 0],
  look: 0,
  R: polarArm(174, 20, 0, 4),
  rw: [-50, 0, 0],
  rf: [36, 12],
  rc: [19, 0],
  L: polarArm(40, 80, 0, 40)
}, "out"), ...repeatKeyframes(.36, .13, 5, (first, second) => ({
  rw: [second > 0 ? 64 : -50, 0, 0],
  rf: [second > 0 ? 40 : 18, 12]
})), keyframe(1.04, {
  hip: [0, -11, 0],
  pel: [10, 0, 0],
  sp: [14, 0, 0],
  hd: [10, 0, 0],
  ...pairedArms([66, 14, -30, 120], [0, 0, 0], [80, 30], [6, 8])
}, "out"), keyframe(1.22, {
  hip: [0, 1, 1],
  pel: [-3, 0, 0],
  sp: [-16, 0, 0],
  hd: [-22, 0, 0],
  ...pairedArms(polarArm(140, 72, 0, 2), [-20, -10, 0], [0, -26], [15, -4])
}, "hit"), keyframe(1.4, {
  ...pairedArms(polarArm(118, 74, 0, 30), [-20, -10, 0], [30, 0], [10, 0])
}), keyframe(1.54, {
  ...pairedArms(polarArm(142, 72, 0, 2), [-20, -10, 0], [0, -26], [15, -4])
}, "hit"), keyframe(1.7, {
  ...pairedArms(polarArm(118, 74, 0, 30), [-20, -10, 0], [30, 0], [10, 0])
}), keyframe(1.84, {
  ...pairedArms(polarArm(142, 72, 0, 2), [-20, -10, 0], [0, -26], [15, -4])
}, "hit"), keyframe(2.05, {
  hd: [-20, 0, 0]
}, "hold"), keyframe(2.5, celebrationPose)], {
  up: ["leap", 1.3],
  face: [[0, "focus"], [1.15, "shout"]],
  beats: [1.22, 1.54, 1.84],
  vary: {
    pose: .2,
    time: .2,
    feet: .4
  }
});
const zenCelebration = createCelebration("zen", 2.6, [keyframe(0, relaxedPose), keyframe(.44, {
  hip: [0, -2, 0],
  pel: [0, 0, 0],
  sp: [-7, 0, 0],
  hd: [2, 0, 0],
  look: 0,
  ...pairedArms([36, 46, 62, 88], [-84, -10, 0], [36, 34], [0, -4])
}, "out"), keyframe(1, {
  sp: [-10, 0, 0],
  hd: [-4, 0, 0],
  ...pairedArms([44, 52, 64, 82], [-84, -10, 0], [36, 34], [7, -5])
}), keyframe(1.6, {
  sp: [-6, 0, 0],
  hd: [3, 0, 0],
  ...pairedArms([34, 46, 62, 90], [-84, -10, 0], [36, 34], [0, -4])
}), keyframe(2, {
  sp: [-8, 0, 0],
  hd: [0, 0, 0]
}), keyframe(2.6, celebrationPose)], {
  face: "neutral",
  ends: .5,
  vary: {
    pose: .2,
    time: .3,
    feet: .4
  }
});
const planeCelebration = createCelebration("plane", 2.2, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, -3, 0],
  sp: [8, 0, 0],
  hd: [-12, 0, 0],
  look: 0,
  ...pairedArms(polarArm(90, 94, 0, 3), [80, -6, 0], openFingers, [4, -4])
}, "out"), keyframe(.66, {
  hip: [4, -5, 0],
  pel: [4, 0, 6],
  sp: [10, 8, 30],
  hd: [-12, 14, -14],
  L: polarArm(62, 92, 0, 3),
  R: polarArm(120, 92, 0, 3)
}), keyframe(1.24, {
  hip: [-4, -5, 0],
  pel: [4, 0, -6],
  sp: [10, -8, -32],
  hd: [-12, -14, 14],
  L: polarArm(122, 92, 0, 3),
  R: polarArm(60, 92, 0, 3)
}), keyframe(1.7, {
  hip: [0, -2, 0],
  pel: [2, 0, 0],
  sp: [-4, 0, 0],
  hd: [-14, 0, 0],
  ...pairedArms(polarArm(94, 94, 0, 3))
}), keyframe(2.2, celebrationPose)], {
  face: "grin"
});
const poundsCelebration = createCelebration("pounds", 2.1, [keyframe(0, relaxedPose), ...repeatKeyframes(.18, .15, 5, (first, second) => ({
  hip: [second * 1.6, -5, 0],
  sp: [4, second * 14, second * 4],
  hd: [2 - first * 2, 0, 0],
  L: second > 0 ? [52, 10, -46, 112] : [44, 70, 0, 96],
  R: second > 0 ? [44, 70, 0, 96] : [52, 10, -46, 112],
  ...closedHands
})), keyframe(1.02, {
  hip: [0, -9, -1],
  pel: [12, 0, 0],
  sp: [18, 0, 0],
  hd: [10, 0, 0],
  look: 0,
  ...pairedArms(polarArm(50, 0, -40, 84), [20, 0, 0], [80, 30], [0, 10])
}), keyframe(1.24, {
  hip: [0, 0, 1],
  pel: [-4, 0, 0],
  sp: [-18, 0, 0],
  hd: [-32, 0, 0],
  ...pairedArms(polarArm(84, 98, 10, 12), [-60, -10, 0], [60, 20], [8, -10])
}, "hit"), keyframe(1.66, {
  sp: [-20, 0, 0],
  hd: [-34, 8, 0]
}, "hold"), keyframe(2.1, celebrationPose)], {
  face: [[0, "grit"], [1.15, "shout"]],
  beats: [1.24],
  touch: repeatKeyframes(.18, .15, 5, () => ({})).map((item, index) => index % 2 ? touchWindow(1, item.t - .01, item.t + .02, chestTarget, .08) : touchWindow(0, item.t - .01, item.t + .02, oppositeChestTarget, .08))
});
const noiseCelebration = createCelebration("noise", 2.1, [keyframe(0, relaxedPose), ...repeatKeyframes(.16, .22, 7, value => value % 2 ? {
  hip: [0, 0, 1],
  pel: [-2, 0, 0],
  sp: [-14, (value - 3) * 6, 0],
  hd: [-22, (value - 3) * 9, 0],
  look: 0,
  ...pairedArms(polarArm(136, 66, 30, 34), [-80, -26, 0], openFingers, [16, 0])
} : {
  hip: [0, -9, -1],
  pel: [12, 0, 0],
  sp: [12, (value - 3) * 6, 0],
  hd: [-8, (value - 3) * 9, 0],
  ...pairedArms(polarArm(44, 60, 30, 40), [-80, -20, 0], openFingers, [-4, 2])
}), keyframe(1.7, {
  ...pairedArms(polarArm(130, 70, 30, 30), [-80, -26, 0], openFingers, [14, 0]),
  hip: [0, 0, 1],
  sp: [-13, 8, 0],
  hd: [-22, 10, 0]
}), keyframe(2.1, celebrationPose)], {
  face: "shout"
});
const gunsCelebration = createCelebration("guns", 2, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [0, -7, 0],
  pel: [8, 0, 0],
  sp: [12, 0, 0],
  ...pairedArms(polarArm(60, 60, 0, 40), [0, 0, 0], [74, 26])
}), keyframe(.4, {
  hip: [0, -1, 1],
  pel: [-3, 0, 0],
  sp: [-12, 0, 0],
  hd: [-8, -36, -6],
  look: 0,
  ...raisedArms(112, 106)
}, "hit"), keyframe(.64, {
  ...raisedArms(88, 98),
  sp: [-10, 6, 0],
  hd: [-6, 0, 0]
}), keyframe(.84, {
  ...raisedArms(118, 108),
  sp: [-13, 14, 4],
  hd: [-8, 36, 6]
}, "hit"), keyframe(1.06, {
  ...raisedArms(108, 104),
  hd: [-10, 30, 6]
}), keyframe(1.24, {
  ...raisedArms(120, 110),
  sp: [-15, 0, 0],
  hd: [-24, 0, 0]
}, "hit"), keyframe(1.56, {
  hd: [-22, 0, 0]
}, "hold"), keyframe(2, celebrationPose)], {
  face: [[0, "grit"], [1.1, "shout"]],
  beats: [.4, .84, 1.24]
});
const smallCelebration = createCelebration("small", 2.1, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [-3, -8, 0],
  pel: [8, -8, 6],
  sp: [16, -16, -20],
  hd: [16, -40, -8],
  look: 0,
  R: polarArm(40, 82, 0, 26),
  rw: [84, -50, 0],
  rf: openHands.rf,
  L: [-14, 40, -20, 90]
}, "out"), keyframe(.5, {
  hip: [-5, -15, 0],
  sp: [24, -18, -30],
  R: polarArm(26, 84, 0, 10),
  hd: [20, -44, -8]
}, "hit"), keyframe(.64, {
  R: polarArm(34, 84, 0, 16)
}), keyframe(.78, {
  R: polarArm(25, 84, 0, 10)
}, "hit"), keyframe(1, {
  hd: [6, 30, 0],
  R: polarArm(25, 84, 0, 10)
}), keyframe(1.3, {
  hd: [-4, 44, 4],
  sp: [22, -14, -28]
}, "hold"), keyframe(1.6, {
  hip: [0, -2, 0],
  pel: [2, 0, 0],
  sp: [-8, 0, 0],
  hd: [-10, 10, 0],
  R: polarArm(70, 60, 20, 50),
  rw: [-60, 0, 0],
  rf: openFingers,
  L: polarArm(60, 60, 20, 50),
  lw: [-60, 0, 0],
  lf: openFingers
}, "out"), keyframe(2.1, celebrationPose)], {
  face: [[0, "smug"], [1.4, "grin"]],
  beats: [.5, .78],
  touch: [touchWindow(0, .22, 1.36, highHipTargets[0], .2)],
  when: (first, second) => second.buzz && second.buzz.on >= 0 && (second.buzz.kind === "poster" || second.buzz.kind === "block" || second.buzz.kind === "ankles") ? 3 : 0
});
const signatureCelebration = {
  cannonball: flopCelebration,
  lanes: lapsCelebration,
  whistle: outYouGoCelebration,
  turnstile: freeRideCelebration,
  laststop: terminusCelebration,
  express: pistonsCelebration,
  antenna: receptionCelebration,
  ledge: gustCelebration,
  satellite: micDropCelebration,
  riptide: barrelCelebration,
  funnelcake: strongmanCelebration,
  tilt: jackpotCelebration,
  pipa: kiteCelebration,
  ladeira: deliveryCelebration,
  trovao: avenueCelebration,
  matinee: oneTakeCelebration,
  midnight: lateShowCelebration,
  tumbleweed: lassoCelebration,
  forklift: crateCelebration,
  blackice: skaterCelebration,
  zero: iceCelebration,
  extraspicy: dragonCelebration,
  bigbatch: kettleCelebration,
  steam: longPourCelebration,
  thorn: matadorCelebration,
  orchid: bloomCelebration,
  redwood: timberCelebration,
  breaker: overloadCelebration,
  filament: incandescentCelebration,
  ohm: zenCelebration
};
const commonCelebrations = [planeCelebration, poundsCelebration, noiseCelebration, gunsCelebration, smallCelebration];
const celebrationOdds = {
  bounce: [2, 1.4, 2, .8, 1.4],
  heavy: [.4, 2.4, 1.4, 2.2, 1],
  cool: [1, .3, .6, .3, 1.2],
  stoic: [0, .3, .2, .3, .6],
  loose: [2.4, .6, 1.4, .4, 1.2],
  proud: [.4, 1.8, 1.8, 2, 1.4]
};
// Give the athlete’s signature celebration weight 11 when present, then append shared celebrations in order only if the idle-style weight times (0.4 + 0.9 × quirk("big/" + name)) exceeds 0.25.
const buildCelebrationPool = athleteProfile => [...(signatureCelebration[athleteProfile.def.id] ? [{
  bit: signatureCelebration[athleteProfile.def.id],
  w: 11
}] : []), ...commonCelebrations.map((bit, index) => ({
  bit,
  w: celebrationOdds[athleteProfile.style.idle][index] * (.4 + .9 * athleteProfile.quirk(`big/${bit.name}`))
})).filter(item => item.w > .25)];
const whenBuzz = (...kinds) => (first, second) => second.buzz && kinds.includes(second.buzz.kind) ? 1 : 0;
const isBuzzSource = (actor, situation, athlete) => situation.buzz?.by === athlete.id;
const nearTeammate = actor => actor.mateDist < 8 ? 1 : 0;
const pumpGesture = createAuthoredGesture("pump", 1.3, [keyframe(0, relaxedPose), keyframe(.22, {
  hip: [0, -.6, 0],
  pel: [-2, -10, -3],
  sp: [-7, -16, -5],
  hd: [-10, 4, 0],
  R: [140, 30, 20, 58],
  rw: [10, 0, 0],
  rf: [78, 28],
  L: [20, 28, 0, 66],
  lf: [70, 20],
  rc: [13, 4]
}, "out"), keyframe(.42, {
  hip: [0, -8, -1],
  pel: [12, 9, 3],
  sp: [19, 16, 8],
  hd: [4, 0, 0],
  R: [-20, 20, 0, 116],
  rw: [0, 10, 0],
  L: [34, 22, 0, 92],
  rc: [-5, -6]
}, "hit"), keyframe(.58, {
  hip: [0, -5, -1],
  sp: [12, 8, 4],
  R: [16, 24, 0, 96]
}), keyframe(.72, {
  hip: [0, -8.6, -1],
  pel: [13, 11, 3],
  sp: [20, 19, 8],
  R: [-26, 18, 0, 120]
}, "hit"), keyframe(.98, {
  hd: [-8, 8, 0],
  sp: [0, 0, 0],
  pel: [2, 0, 0],
  hip: [0, -2, 0],
  R: [10, 20, 0, 74],
  L: [12, 18, 0, 54],
  rc: [0, 0]
}, "out"), keyframe(1.3, relaxedPose)], {
  hands: "R",
  side: "any",
  loud: .5,
  face: "shout",
  run: {
    torso: .6
  },
  beats: [.42, .72]
});
const fingerGesture = createAuthoredGesture("finger", 1.5, [keyframe(0, relaxedPose), keyframe(.16, {
  R: [40, 30, 0, 100],
  rf: [70, 30],
  sp: [4, 0, 0],
  hd: [4, 0, 0]
}), keyframe(.4, {
  hip: [2, .4, .6],
  pel: [-2, -4, -4],
  sp: [-8, -6, 6],
  hd: [-18, -6, -4],
  R: [166, 22, 0, 10],
  rw: [30, -10, 0],
  rf: [58, 34],
  rc: [16, 0]
}, "out"), keyframe(.98, {
  R: [160, 30, 0, 14],
  hd: [-14, 6, -4],
  sp: [-6, -2, 6]
}, "hold"), keyframe(1.18, {
  R: [84, 34, 0, 40],
  hd: [0, 6, 0],
  rc: [2, 0]
}), keyframe(1.5, relaxedPose)], {
  hands: "R",
  side: "any",
  loud: .3,
  face: "grin",
  run: {
    torso: .5
  }
});
const thanksGesture = createAuthoredGesture("thanks", 1.4, [keyframe(0, relaxedPose), keyframe(.26, {
  hip: [2, -2.6, 2],
  pel: [4, -6, -3],
  sp: [4, -12, 2],
  hd: [-6, 0, 4],
  L: [-6, 26, 0, 44]
}, "out"), keyframe(.5, {
  hd: [8, 0, 4]
}), keyframe(.66, {
  hd: [-6, 0, 4]
}), keyframe(.84, {
  hd: [6, 0, 4],
  sp: [6, -12, 2]
}), keyframe(1.1, {
  hd: [-4, 0, 0],
  sp: [0, 0, 0],
  hip: [0, -2, 0],
  pel: [2, 0, 0]
}), keyframe(1.4, relaxedPose)], {
  hands: "",
  mask: {
    R: 0
  },
  side: "toward",
  eyes: "from",
  aim: {
    k: 1,
    at: "from",
    from: .2,
    to: .98,
    raise: 90,
    beat: .27
  },
  loud: .4,
  face: "grin",
  when: (x, y, record) => y.buzz && y.buzz.by === record.id && y.buzz.from >= 0 ? 7 : 0,
  run: {
    torso: .4
  }
});
const himGesture = createAuthoredGesture("him", 1.5, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [1, -4, 2],
  pel: [5, -4, -2],
  sp: [6, -10, 3],
  hd: [-8, 0, 0],
  L: [70, 44, 20, 96],
  lf: [10, -14]
}, "out"), keyframe(.5, {
  hip: [1, -1, 2],
  sp: [-2, -10, 3],
  L: [84, 50, 20, 84]
}), keyframe(.74, {
  hip: [1, -4, 2],
  sp: [7, -10, 3],
  L: [64, 40, 20, 104]
}), keyframe(1.05, {
  hd: [-6, 20, 0],
  L: [40, 44, 20, 80]
}), keyframe(1.5, relaxedPose)], {
  mask: {
    R: 0
  },
  side: "toward",
  eyes: "by",
  aim: {
    k: 1,
    at: "by",
    from: .18,
    to: 1.06,
    raise: 88,
    beat: .25
  },
  loud: .5,
  face: "shout",
  when: (x, y, z) => isBuzzSource(x, y, z) || !y.buzz?.mine ? 0 : 2,
  run: {
    torso: .4
  }
});
const glidePose = {
  hip: [2, -4, 0],
  pel: [6, 0, -7],
  sp: [2, 0, -15],
  hd: [-8, 0, 10],
  L: [18, 104, 0, 6],
  R: [18, 72, 0, 6],
  ...openHands,
  lw: [60, 0, 0],
  rw: [60, 0, 0],
  lc: [8, 0],
  rc: [0, 0]
};
const glideGesture = createAuthoredGesture("glide", 1.9, [keyframe(0, relaxedPose), keyframe(.18, {
  sp: [10, 0, 0],
  ...pairedArms([30, 24, 0, 70], [30, 0, 0], [30, 0])
}), keyframe(.44, glidePose, "out"), keyframe(.9, mirroredKeys(glidePose)), keyframe(1.34, {
  ...glidePose,
  L: [18, 98, 0, 6]
}), keyframe(1.56, {
  sp: [0, 0, 0],
  pel: [2, 0, 0],
  hd: [-4, 0, 0],
  ...pairedArms([20, 50, 0, 30], [40, 0, 0], [16, 0])
}), keyframe(1.9, relaxedPose)], {
  side: "any",
  loud: .75,
  face: "grin",
  run: {
    torso: 1
  },
  steps: [createScriptedStep("L", .2, .42, 14, 2, 20, 5), createScriptedStep("R", .6, .84, -14, 2, -20, 5), createScriptedStep("L", 1.36, 1.6, 9, 2, 16, 5)]
});
const roarGesture = createAuthoredGesture("roar", 1.7, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, -4, -1],
  pel: [14, 0, 0],
  sp: [20, 0, 0],
  hd: [16, 0, 0],
  ...pairedArms([46, 20, -20, 116], [0, 10, 0], [78, 28], [4, 10])
}), keyframe(.46, {
  hip: [0, -9, 2],
  pel: [-4, 0, 0],
  sp: [-12, 0, 0],
  hd: [-20, 0, 0],
  ...pairedArms([-26, 46, 0, 58], [0, 30, 0], [80, 28], [10, -12])
}, "hit"), keyframe(.62, {
  hip: [0, -8, 2],
  hd: [-17, 5, 0],
  sp: [-10, 3, 0]
}), keyframe(.78, {
  hip: [0, -9, 2],
  hd: [-20, -4, 0],
  sp: [-13, -3, 0]
}), keyframe(1.06, {
  hd: [-18, 10, 0],
  ...pairedArms([-24, 50, 0, 50], [0, 30, 0], [80, 28], [8, -12])
}, "hold"), keyframe(1.3, {
  hip: [0, -4, 0],
  pel: [4, 0, 0],
  sp: [4, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([4, 22, 0, 40], [20, 0, 0], [50, 10], [0, 0])
}), keyframe(1.7, relaxedPose)], {
  loud: .92,
  face: "shout",
  run: {
    torso: 1
  },
  beats: [.46],
  steps: [createScriptedStep("R", .12, .34, -17, -3, -28, 6), createScriptedStep("L", .26, .46, 16, 4, 26, 9), createScriptedStep("L", 1.24, 1.42, 9, 2, 16, 4), createScriptedStep("R", 1.36, 1.54, -9, -2, -18, 4)]
});
const claimGesture = createAuthoredGesture("claim", 1.6, [keyframe(0, weightLeft), keyframe(.2, {
  R: [44, 32, -50, 108],
  ...closedHands,
  sp: [2, 10, 9],
  hd: [-4, 0, 0],
  L: [4, 30, 0, 50],
  hip: [5, -3, 0]
}), keyframe(.32, {
  R: [54, 44, -40, 88],
  sp: [-6, 4, 9],
  hip: [2, -1, 1]
}), keyframe(.44, {
  R: [44, 32, -50, 108],
  sp: [5, 10, 4],
  hip: [-3, -4, 0],
  pel: [3, 6, 6]
}), keyframe(.56, {
  R: [54, 44, -40, 88],
  sp: [-6, 4, 0],
  hip: [-1, -1, 1]
}), keyframe(.68, {
  R: [44, 32, -50, 108],
  sp: [5, 10, 9],
  hip: [4, -4, 0],
  pel: [3, -6, -7]
}), keyframe(.84, {
  sp: [-8, 0, 4],
  hd: [-12, 0, 0],
  R: [96, 44, 0, 70],
  L: [40, 54, 0, 60],
  hip: [3, -1, 1]
}), keyframe(1, {
  hip: [4, -12, 2],
  pel: [16, -8, -5],
  sp: [16, -10, 5],
  hd: [-24, 10, 0],
  R: [44, 20, 0, 4],
  rw: [70, 0, 0],
  rf: [58, 30],
  L: [38, 34, 0, 8],
  lw: [70, 0, 0],
  lf: [58, 30]
}, "hit"), keyframe(1.12, {
  hip: [4, -10, 2],
  R: [52, 24, 0, 16],
  L: [46, 36, 0, 18]
}), keyframe(1.24, {
  hip: [4, -12, 2],
  R: [44, 20, 0, 4],
  L: [38, 34, 0, 8]
}, "hit"), keyframe(1.6, weightLeft)], {
  loud: .6,
  face: "shout",
  run: {
    torso: .6
  },
  touch: [touchWindow(1, .18, .22, chestTarget, .12), touchWindow(1, .43, .46, chestTarget, .1), touchWindow(1, .67, .7, chestTarget, .1)],
  beats: [.2, .44, .68, 1],
  steps: [createScriptedStep("L", .78, 1, 15, 8, 20, 9), createScriptedStep("L", 1.3, 1.5, 9, 2, 16, 4)]
});
const earGesture = createAuthoredGesture("ear", 1.7, [keyframe(0, weightLeft), keyframe(.15, {
  R: [48, 34, -8, 104]
}), keyframe(.32, {
  hip: [6, -3, 1],
  pel: [3, -14, -8],
  sp: [6, -16, 14],
  hd: [0, -14, -12],
  R: [70, 76, 40, 126],
  rf: [12, -8],
  L: [-14, 40, 8, 90],
  lw: [-8, -40, 10],
  lf: [36, -10]
}, "out"), keyframe(.9, {
  sp: [7, -20, 17],
  hd: [2, -20, -15]
}), keyframe(1.2, {
  sp: [-2, 0, 10],
  hd: [-6, 10, 0],
  R: [40, 60, 30, 70]
}, "out"), keyframe(1.7, weightLeft)], {
  side: "any",
  loud: .55,
  face: "smug",
  run: {
    torso: .7
  },
  touch: [touchWindow(1, .32, 1, cheekTargets[1], .14), touchWindow(0, .34, 1.1, highHipTargets[0], .2)]
});
const jerseyGesture = createAuthoredGesture("jersey", 1.8, [keyframe(0, relaxedPose), keyframe(.26, {
  hip: [0, -4, 0],
  sp: [10, 0, 0],
  hd: [14, 0, 0],
  ...pairedArms([40, 40, -50, 112], [40, 10, 0], [64, 24], [4, 2])
}), keyframe(.5, {
  hip: [4, -1, 2],
  pel: [-6, 14, -5],
  sp: [-12, 14, 6],
  hd: [-14, 14, 0],
  ...pairedArms([60, 60, -56, 96], [40, 0, 0], [72, 26], [8, 0])
}, "hit"), keyframe(.7, {
  hip: [1, -4, 1],
  sp: [-4, 2, 0],
  ...pairedArms([50, 50, -56, 108], [40, 0, 0], [72, 26], [4, 0])
}), keyframe(.92, {
  hip: [-4, -1, 2],
  pel: [-6, -14, 5],
  sp: [-12, -14, -6],
  hd: [-14, -14, 0],
  ...pairedArms([60, 60, -56, 96], [40, 0, 0], [72, 26], [8, 0])
}, "hit"), keyframe(1.22, {
  hd: [-14, -22, 0]
}, "hold"), keyframe(1.44, {
  ...relaxedArms,
  sp: [2, 0, 0],
  hd: [0, 0, 0],
  hip: [0, -2.6, 0],
  pel: [2, 0, 0]
}), keyframe(1.8, relaxedPose)], {
  loud: .5,
  face: "shout",
  run: {
    torso: .7
  },
  touch: bothHands(.22, .34, [{
    on: "chest",
    at: [[5, 4, 11]],
    n: [.2, 0, 1],
    f: [-.5, .75, .1],
    e: [1, .2, 0]
  }, {
    on: "chest",
    at: [[-5, 4, 11]],
    n: [-.2, 0, 1],
    f: [.5, .75, .1],
    e: [-1, .2, 0]
  }], .14),
  steps: [createScriptedStep("L", .24, .46, 13, 4, 28, 5), createScriptedStep("R", .66, .9, -13, 4, -28, 5), createScriptedStep("L", 1.34, 1.52, 8, 2, 16, 4), createScriptedStep("R", 1.46, 1.64, -8, -2, -18, 4)]
});
const leapGesture = createAuthoredGesture("leap", 1.35, [keyframe(0, relaxedPose), keyframe(.22, {
  hip: [0, -11, -3],
  pel: [22, 0, 0],
  sp: [14, 0, 0],
  hd: [-12, 0, 0],
  ...pairedArms([-34, 24, 0, 40], [20, 0, 0], [70, 20])
}), keyframe(.45, {
  hip: [0, 8.5, 1],
  pel: [-3, -8, 0],
  sp: [-9, -8, 5],
  hd: [-16, 0, 0],
  R: [168, 16, 0, 26],
  rc: [16, 0],
  rf: [80, 28],
  L: [30, 40, 0, 80],
  lf: [76, 24]
}, "out"), keyframe(.68, {
  hip: [0, -8, -1],
  pel: [14, 0, 0],
  sp: [12, 0, 0],
  hd: [-4, 0, 0],
  R: [92, 30, 0, 84],
  L: [40, 34, 0, 74],
  rc: [2, 0]
}, "hit"), keyframe(.92, {
  hip: [0, -2, 0],
  pel: [2, 0, 0],
  sp: [-2, 0, 0],
  hd: [-8, 8, 0],
  R: [30, 24, 0, 76],
  L: [24, 24, 0, 66]
}, "out"), keyframe(1.35, relaxedPose)], {
  side: "any",
  loud: .85,
  face: "shout",
  run: false,
  beats: [.68],
  steps: [createScriptedStep("L", .32, .64, 13, 5, 20, 9, 20), createScriptedStep("R", .31, .63, -13, -4, -24, 10, 20)],
  vary: {
    pose: .5,
    feet: .4
  }
});
const shutterGesture = createAuthoredGesture("shutter", 1.4, [keyframe(0, relaxedPose), keyframe(.28, {
  hip: [0, .6, 1.4],
  pel: [-3, 0, 0],
  sp: [-8, 0, 0],
  hd: [-14, 0, 0],
  ...pairedArms([158, 14, -10, 28], [70, 0, 0], [60, 10], [14, 0])
}, "out"), keyframe(.4, {
  ...pairedArms([152, 14, -10, 34], [70, 10, 0], [76, 20], [14, 0])
}), keyframe(.61, {
  hip: [0, -14.6, -3.6],
  pel: [32, 0, 0],
  sp: [21, 0, 0],
  hd: [-14, 0, 0],
  ...pairedArms([36, 16, -10, 10], [80, 10, 0], [78, 20], [-2, 8])
}, "hit"), keyframe(.74, {
  hip: [0, -17, -4],
  pel: [36, 0, 0],
  sp: [24, 0, 0],
  hd: [-16, 0, 0],
  ...pairedArms([26, 16, -10, 6], [80, 10, 0], [78, 20], [-4, 8])
}, "out"), keyframe(.9, {
  hip: [0, -15.6, -4],
  hd: [-26, 6, 0]
}, "hold"), keyframe(1.12, {
  hip: [0, -4, 0],
  pel: [6, 0, 0],
  sp: [0, 0, 0],
  hd: [-6, 8, 0],
  ...pairedArms([10, 30, 0, 50], [-20, 0, 0], [10, -14], [0, 0])
}), keyframe(1.4, relaxedPose)], {
  loud: .65,
  face: "grit",
  when: (x, y, z) => 6 * whenBuzz("block")(x, y) * (isBuzzSource(x, y, z) ? 1 : 0),
  run: {
    torso: .5
  },
  beats: [.61],
  steps: [createScriptedStep("R", .34, .64, -14, -2, -24, 3), createScriptedStep("L", 1, 1.16, 9, 2, 16, 4), createScriptedStep("R", 1.1, 1.28, -9, -2, -18, 4)]
});
const shimmyPose = {
  hip: [2, -6, 1],
  pel: [3, -5, -3],
  sp: [-3, 27, 6],
  hd: [-4, -22, 0],
  ...pairedArms([22, 62, -10, 98], [30, 0, 0], [60, 16]),
  lc: [0, 14],
  rc: [10, -14]
};
const shimmyGesture = createAuthoredGesture("shimmy", 1.75, [keyframe(0, relaxedPose), keyframe(.18, {
  hip: [0, .4, 1],
  sp: [-7, 0, 0],
  hd: [-8, 0, 0],
  ...pairedArms([22, 66, -10, 90], [30, 0, 0], [60, 16], [6, 0])
}, "out"), ...[0, 1, 2, 3, 4, 5].map(item => keyframe(.32 + item * .145, {
  ...(item % 2 ? mirroredKeys(shimmyPose) : shimmyPose),
  hip: [(item % 2 ? -1 : 1) * 2.4, -2 - item * 2.1, 1 - item * .6],
  pel: [1 + item * 3.4, 0, 0]
})), keyframe(1.3, {
  hip: [0, -1, 0],
  pel: [0, 0, 0],
  sp: [-8, 0, 0],
  hd: [-12, 8, 0],
  ...pairedArms([10, 60, 0, 20], [-50, 0, 0], [8, -16], [10, -4])
}, "out"), keyframe(1.75, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  loud: .5,
  face: "grin",
  run: {
    torso: .9
  },
  steps: [createScriptedStep("L", .04, .22, 12, 2, 24, 4), createScriptedStep("R", .12, .3, -12, -1, -24, 4), createScriptedStep("L", 1.36, 1.52, 8, 2, 16, 3), createScriptedStep("R", 1.48, 1.66, -8, -2, -18, 3)]
});
const backGesture = createAuthoredGesture("back", 1.3, [keyframe(0, relaxedPose), keyframe(.22, {
  hd: [-4, 24, 0],
  sp: [0, 10, -4],
  R: [120, 50, 20, 46],
  rw: [40, 0, 0],
  ...openHands,
  rc: [10, 0]
}, "out"), keyframe(.42, {
  R: [150, 40, 0, 20],
  rw: [40, 30, 0],
  hd: [-4, 34, 0]
}), keyframe(.6, {
  R: [104, 54, 20, 60],
  rw: [40, -20, 0]
}), keyframe(.8, {
  R: [148, 40, 0, 20],
  rw: [40, 30, 0],
  hd: [-2, 10, 0],
  sp: [2, 0, -2]
}), keyframe(1, {
  R: [60, 36, 0, 60],
  rc: [0, 0]
}), keyframe(1.3, relaxedPose)], {
  hands: "R",
  side: "any",
  loud: .35,
  face: "shout",
  when: value => value.speed > 2 ? 1.4 : .1,
  run: {
    torso: .4
  }
});
const headgrabGesture = createAuthoredGesture("headgrab", 2, [keyframe(0, relaxedPose), keyframe(.26, {
  hip: [0, -5, -1],
  pel: [8, 0, 0],
  sp: [10, 0, 0],
  hd: [6, 0, 0],
  ...pairedArms([40, 40, 0, 110], [10, 0, 0], [16, -12])
}), keyframe(.5, {
  hip: [0, -3, 2],
  pel: [-6, 6, 0],
  sp: [-14, 6, 0],
  hd: [-16, 6, 0],
  ...pairedArms([34, 118, 84, 130], [10, 0, 0], [16, -10], [10, 0])
}, "out"), keyframe(.9, {
  hip: [2, -7, 0],
  pel: [8, -14, -4],
  sp: [8, -16, 4],
  hd: [4, -10, 0]
}), keyframe(1.3, {
  hip: [-2, -4, 1],
  pel: [-3, 12, 4],
  sp: [-10, 14, -4],
  hd: [-12, 12, 0]
}), keyframe(1.6, {
  ...pairedArms([30, 60, 30, 80], [10, 0, 0], [16, -8], [0, 0]),
  sp: [2, 0, 0],
  hd: [0, 0, 0]
}), keyframe(2, relaxedPose)], {
  side: "any",
  loud: .7,
  face: "shock",
  run: {
    torso: .8
  },
  touch: bothHands(.5, 1.4, headbandTargets, .2),
  steps: [createScriptedStep("R", .52, .76, -10, -8, -34, 5), createScriptedStep("L", .8, 1, 9, -4, -8, 5), createScriptedStep("R", 1.24, 1.46, -9, 0, -14, 5)]
});
const staggerGesture = createAuthoredGesture("stagger", 2.1, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [0, -6, -3],
  pel: [-6, 0, 0],
  sp: [16, 0, 0],
  hd: [-4, 0, 0],
  R: [60, 24, -20, 116],
  L: [30, 60, 0, 40],
  lf: [6, -16]
}), keyframe(.46, {
  hip: [4, -5, -7],
  pel: [-13, 10, -6],
  sp: [12, 8, 12],
  hd: [-6, 0, -6],
  L: [84, 56, 0, 10],
  lf: [60, 30],
  lw: [40, 0, 0],
  lc: [8, 4]
}, "out"), keyframe(.8, {
  hip: [-5, -6, -8],
  pel: [-13, -10, 7],
  sp: [10, -12, -12],
  hd: [-6, 8, 6],
  L: [92, 40, 0, 8]
}), keyframe(1.12, {
  hip: [3, -13, -8],
  pel: [10, 0, -5],
  sp: [28, 0, 8],
  hd: [10, 0, 0],
  L: [62, 60, 0, 34],
  lc: [0, 0]
}), keyframe(1.45, {
  hip: [0, -3, -2],
  pel: [-3, 0, 0],
  sp: [-6, 0, 0],
  hd: [-16, 0, 0],
  R: [40, 60, 0, 90],
  L: [40, 66, 0, 50],
  rf: [8, -14],
  lf: [8, -14]
}), keyframe(2.1, relaxedPose)], {
  loud: .9,
  face: "shock",
  run: false,
  eyes: "by",
  touch: [touchWindow(1, .24, 1.2, {
    ...mouthTargets[1],
    at: [[-3.4, -.8, 14.6]]
  }, .18)],
  steps: [createScriptedStep("R", .14, .36, -10, -14, -22, 6), createScriptedStep("L", .42, .66, 11, -18, 18, 6), createScriptedStep("R", .74, .98, -12, -20, -28, 6), createScriptedStep("L", 1.28, 1.5, 8, -4, 16, 5), createScriptedStep("R", 1.48, 1.72, -8, -5, -18, 5)]
});
const doubleGesture = createAuthoredGesture("double", 2.2, [keyframe(0, relaxedPose), keyframe(.22, {
  hip: [0, -1, 1],
  pel: [-4, 0, 0],
  sp: [-10, 0, 0],
  hd: [-18, 0, 0],
  ...pairedArms([20, 60, 10, 50], [0, 0, 0], [16, -12])
}, "out"), keyframe(.56, {
  hip: [2, -12, -7],
  pel: [42, 0, -3],
  sp: [32, 0, 4],
  hd: [20, 0, 0],
  L: [40, 8, 0, 20],
  R: [50, 30, -20, 90],
  rf: [10, -10]
}, "out"), keyframe(.78, {
  hip: [2, -9.6, -6],
  sp: [26, 0, 4],
  hd: [12, 0, 0],
  R: [70, 50, 0, 90]
}), keyframe(.94, {
  hip: [2, -13, -7],
  sp: [34, 0, 4],
  hd: [22, 0, 0],
  R: [38, 18, -20, 60]
}, "hit"), keyframe(1.12, {
  hip: [2, -9.6, -6],
  sp: [26, 0, 4],
  hd: [8, 0, 0],
  R: [70, 50, 0, 90]
}), keyframe(1.28, {
  hip: [2, -12.6, -7],
  sp: [33, 0, 4],
  hd: [16, 0, 0],
  R: [38, 18, -20, 60]
}, "hit"), keyframe(1.66, {
  hip: [0, -3, 0],
  pel: [4, 0, 0],
  sp: [-4, 0, 0],
  hd: [-14, 8, 0],
  L: [20, 30, 0, 60],
  R: [30, 40, 0, 90]
}), keyframe(2.2, relaxedPose)], {
  side: "any",
  loud: .8,
  face: "grin",
  run: false,
  when: (first, second) => second.phase === 2 ? 0 : 1,
  touch: [touchWindow(0, .52, 1.4, kneeTargets[0], .2), touchWindow(1, .92, .97, sideKneeTargets[1], .1), touchWindow(1, 1.26, 1.31, sideKneeTargets[1], .1)],
  beats: [.94, 1.28]
});
const hotGesture = createAuthoredGesture("hot", 1.7, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [0, -3, 3],
  pel: [8, 0, 0],
  sp: [8, 12, 0],
  hd: [2, -6, 0],
  R: [86, 4, 0, 14],
  rw: [40, -20, 0],
  rf: [6, -14],
  rc: [2, 10]
}, "out"), keyframe(.37, {
  hip: [3, -6, -5],
  pel: [-6, -10, -6],
  sp: [10, -22, 10],
  hd: [-4, 16, -6],
  R: [30, 70, 20, 104],
  L: [30, 40, 0, 80],
  rc: [14, -6]
}, "hit"), ...[0, 1, 2, 3, 4, 5].map(item => keyframe(.46 + item * .1, {
  hip: [3 - item % 2 * 2, -4 - item % 2 * 2.4, -3],
  ...(item % 2 ? {
    R: [40, 92, 20, 84],
    rw: [0, -46, 20],
    sp: [4, -16, 6]
  } : {
    R: [30, 74, 20, 40],
    rw: [30, 50, -14],
    sp: [9, -20, 11],
    hd: [-4, 10, 0]
  })
})), keyframe(1.2, {
  hip: [0, -1, 1],
  pel: [0, 0, 0],
  sp: [2, 0, 0],
  hd: [6, -8, 4],
  R: [60, 26, -10, 124],
  L: [6, 20, 0, 40],
  rf: [16, -4],
  rw: [0, 0, 0],
  rc: [4, 4]
}, "out"), keyframe(1.36, {
  hd: [-4, 6, 4],
  sp: [-4, 0, 0]
}), keyframe(1.7, {
  ...relaxedPose,
  rc: [0, 0]
})], {
  hands: "R",
  side: "any",
  loud: .5,
  face: "grin",
  run: {
    torso: .5
  },
  steps: [createScriptedStep("L", .24, .42, 9, -10, 20, 6), createScriptedStep("R", .46, .64, -9, -8, -10, 8), createScriptedStep("L", 1.06, 1.24, 8, 2, 16, 4), createScriptedStep("R", 1.2, 1.38, -8, -2, -18, 4)]
});
const jumpsGesture = createAuthoredGesture("jumps", 1.6, [keyframe(0, relaxedPose), keyframe(.18, {
  hip: [0, -9, -2],
  pel: [16, 0, 0],
  sp: [10, 0, 0],
  hd: [-8, 0, 0],
  ...pairedArms([20, 30, 0, 100], [10, 0, 0], [78, 26])
}), keyframe(.36, {
  hip: [1, 7, 1],
  pel: [-2, 6, 0],
  sp: [-7, 4, 4],
  hd: [-14, 0, 0],
  ...pairedArms([150, 34, 0, 44], [10, 0, 0], [78, 26], [12, 0])
}, "out"), keyframe(.54, {
  hip: [0, -9, -2],
  pel: [16, 0, 0],
  sp: [12, 0, 0],
  hd: [-4, 0, 0],
  ...pairedArms([70, 44, 0, 104], [10, 0, 0], [78, 26], [2, 0])
}, "hit"), keyframe(.74, {
  hip: [-1, 8, 1],
  pel: [-2, -8, 0],
  sp: [-8, -6, -4],
  hd: [-16, 0, 0],
  ...pairedArms([154, 34, 0, 36], [10, 0, 0], [78, 26], [12, 0])
}, "out"), keyframe(.93, {
  hip: [0, -9, -2],
  pel: [15, 0, 0],
  sp: [12, 0, 0],
  hd: [-6, 0, 0],
  ...pairedArms([60, 44, 0, 100], [10, 0, 0], [78, 26], [2, 0])
}, "hit"), keyframe(1.22, {
  hip: [0, -2, 0],
  pel: [2, 0, 0],
  sp: [-2, 0, 0],
  hd: [-6, 8, 0],
  ...pairedArms([24, 28, 0, 70], [20, 0, 0], [50, 10], [0, 0])
}), keyframe(1.6, relaxedPose)], {
  loud: 1,
  face: "shout",
  run: false,
  beats: [.54, .93],
  vary: {
    pose: .5,
    feet: .4
  },
  steps: [createScriptedStep("L", .25, .54, 13, 5, 22, 9, 20), createScriptedStep("R", .27, .56, -13.5, -3, -26, 9, 20), createScriptedStep("L", .64, .94, 10, 0, 14, 10, 20), createScriptedStep("R", .62, .92, -10, 2, -16, 10, 20)]
});
const whoaGesture = createAuthoredGesture("whoa", 1.7, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, -7, -3],
  pel: [12, 0, 0],
  sp: [8, 0, 0],
  hd: [-10, 0, 0],
  ...pairedArms([34, 66, 0, 24], [70, -30, 0], [4, -18], [8, 0])
}, "out"), keyframe(.56, {
  hip: [2, -8, -3],
  pel: [12, 6, -3],
  sp: [8, 10, 4],
  hd: [-8, -14, 0]
}), keyframe(.9, {
  hip: [-2, -7, -3],
  pel: [12, -6, 3],
  sp: [8, -10, -4],
  hd: [-8, 14, 0],
  ...pairedArms([26, 74, 0, 18], [80, -34, 0], [4, -18], [6, 0])
}), keyframe(1.2, {
  hip: [0, -3, 0],
  pel: [4, 0, 0],
  sp: [0, 0, 0],
  hd: [2, 0, 10],
  ...pairedArms([20, 40, 10, 50], [0, 0, 0], [10, -10], [0, 0])
}), keyframe(1.7, relaxedPose)], {
  side: "any",
  loud: .6,
  face: "shock",
  run: {
    torso: .5
  },
  steps: [createScriptedStep("L", .08, .28, 15, 1, 26, 4), createScriptedStep("R", .16, .36, -15, -2, -26, 4), createScriptedStep("L", 1.16, 1.34, 9, 2, 16, 4), createScriptedStep("R", 1.3, 1.48, -9, -2, -18, 4)]
});
const whatGesture = createAuthoredGesture("what", 1.6, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, -4, 0],
  sp: [8, 0, 0],
  hd: [6, 0, 0],
  ...pairedArms([26, 26, 0, 60], [0, 0, 0], [14, -14])
}), keyframe(.48, {
  hip: [2, -1, 0],
  pel: [-1, -4, -4],
  sp: [-3, -6, 6],
  hd: [-4, 6, -8],
  ...pairedArms([44, 62, 34, 62], [-84, -14, 0], [4, -18], [14, 0])
}, "out"), keyframe(.96, {
  hd: [-2, 12, -11],
  lc: [16, 0],
  rc: [16, 0]
}, "hold"), keyframe(1.14, {
  ...pairedArms([10, 24, 0, 20], [10, 10, 0], [20, 0], [-3, 0]),
  sp: [8, 0, 0],
  hd: [10, 0, 0],
  hip: [0, -4, 0]
}, "hit"), keyframe(1.6, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  eyes: "mate",
  side: "away",
  loud: .5,
  face: "grit",
  run: {
    torso: .5
  },
  when: nearTeammate
});
const argueGesture = createAuthoredGesture("argue", 1.9, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [2, -4, 3],
  pel: [8, -4, -2],
  sp: [8, -8, 2],
  hd: [4, 0, 0],
  L: [30, 40, 20, 70],
  lw: [-70, -10, 0],
  lf: [6, -16]
}, "hit"), keyframe(.5, {
  hd: [-6, 0, 0],
  hip: [1, -2, 1],
  L: [44, 54, 30, 64]
}), keyframe(.72, {
  hip: [2, -4, 3],
  hd: [6, 0, 0],
  L: [26, 40, 20, 74]
}, "hit"), keyframe(.98, {
  hd: [-4, 16, 0],
  L: [50, 60, 30, 50],
  lc: [12, 0]
}), keyframe(1.3, {
  hd: [2, 30, -4],
  sp: [4, 10, 0],
  L: [16, 30, 0, 40],
  lc: [0, 0]
}), keyframe(1.9, relaxedPose)], {
  mask: {
    R: 0
  },
  side: "toward",
  eyes: "mate",
  aim: {
    k: 1,
    at: "mate",
    from: .18,
    to: 1.02,
    raise: 78,
    beat: .24
  },
  loud: .6,
  face: "shout",
  run: {
    torso: .4
  },
  when: (first, second) => first.mateDist < 8 && second.buzz ? 1 : 0
});
const sagGesture = createAuthoredGesture("sag", 1.9, [keyframe(0, relaxedPose), keyframe(.32, {
  hip: [0, -2, 1],
  pel: [-4, 0, 0],
  sp: [-10, 0, 0],
  hd: [-30, 0, 4],
  look: 0,
  ...pairedArms([-10, 16, 10, 12], [0, 0, 0], [16, 0], [4, -8])
}, "out"), keyframe(.7, {
  hd: [-32, 4, 4]
}, "hold"), keyframe(1, {
  hip: [0, -5, -1],
  pel: [6, 0, 0],
  sp: [20, 0, 0],
  hd: [24, 0, 0],
  ...pairedArms([10, 6, 0, 10], [20, 10, 0], [26, 0], [-5, 12])
}), keyframe(1.2, {
  hd: [22, 16, 0]
}), keyframe(1.4, {
  hd: [20, -14, 0]
}), keyframe(1.9, {
  ...relaxedPose,
  look: 1,
  lc: [0, 0],
  rc: [0, 0]
})], {
  loud: .45,
  face: "pain",
  run: {
    torso: .7
  }
});
const slapGesture = createAuthoredGesture("slap", 1.45, [keyframe(0, relaxedPose), keyframe(.26, {
  hip: [1, 0, 1],
  pel: [-3, -6, -2],
  sp: [-9, -16, 2],
  hd: [-16, 0, 0],
  R: [92, 58, 30, 84],
  rw: [30, -30, 0],
  rf: [8, -12],
  rc: [12, 0],
  L: [10, 30, 0, 60]
}, "out"), keyframe(.53, {
  hip: [-4, -10, -2],
  pel: [20, 10, 5],
  sp: [22, 16, -8],
  hd: [16, 0, 0],
  R: [20, 16, 0, 18],
  rw: [70, 0, 0],
  rc: [-4, 4]
}, "hit"), keyframe(.72, {
  hip: [-3, -5, 0],
  pel: [6, 24, 3],
  sp: [12, 14, -4],
  hd: [20, 10, 0],
  R: [14, 34, 0, 30],
  L: [-6, 22, 0, 34]
}, "out"), keyframe(1.02, {
  hip: [-2, -3, 0],
  pel: [3, 20, 2],
  sp: [8, 8, 0],
  hd: [18, -14, 0],
  rc: [0, 0]
}), keyframe(1.45, relaxedPose)], {
  hands: "R",
  side: "any",
  loud: .6,
  face: "grit",
  run: {
    torso: .6
  },
  touch: [touchWindow(1, .52, .56, sideKneeTargets[1], .2)],
  beats: [.53],
  steps: [createScriptedStep("R", .12, .38, -12, 2, -20, 6, 24), createScriptedStep("L", .6, .84, 8, -6, 44, 6, 24), createScriptedStep("L", 1.1, 1.3, 8, 2, 16, 4), createScriptedStep("R", 1.22, 1.42, -8, -2, -18, 4)]
});
const waveGesture = createAuthoredGesture("wave", 1.25, [keyframe(0, relaxedPose), keyframe(.22, {
  sp: [2, 14, 0],
  hd: [0, 6, 0],
  R: [66, 6, -30, 110],
  rw: [20, 20, 0],
  rf: [24, 0],
  rc: [6, 6]
}, "out"), keyframe(.42, {
  hip: [1, -3, 0],
  sp: [2, -14, 2],
  hd: [4, 30, 6],
  R: [44, 82, 20, 16],
  rw: [60, -30, 0],
  rf: [4, -18],
  rc: [2, -6]
}, "whip"), keyframe(.6, {
  R: [16, 50, 10, 14],
  hd: [8, 34, 6]
}, "out"), keyframe(.86, {
  hd: [10, 20, 0],
  R: [4, 20, 4, 20],
  rc: [0, 0]
}), keyframe(1.25, relaxedPose)], {
  hands: "R",
  side: "any",
  loud: .35,
  face: "grit",
  run: {
    torso: .6
  }
});
const crouchGesture = createAuthoredGesture("crouch", 2.6, [keyframe(0, relaxedPose), keyframe(.3, {
  hip: [0, -8, -2],
  pel: [22, 0, 0],
  sp: [20, 0, 0],
  hd: [16, 0, 0],
  ...pairedArms([40, 30, 0, 80])
}), keyframe(.72, {
  hip: [0, -29, -6],
  pel: [26, 0, 0],
  sp: [38, 0, 0],
  hd: [26, 0, 0],
  look: 0,
  ...pairedArms([84, 40, 40, 132], [10, 0, 0], [16, -8], [6, 8])
}, "out"), keyframe(1.2, {
  hip: [0, -30, -6],
  sp: [40, 4, 0],
  hd: [28, 6, 0]
}), keyframe(1.66, {
  hip: [0, -28.6, -6],
  sp: [36, -3, 0],
  hd: [22, -8, 0]
}), keyframe(2.1, {
  hip: [0, -8, -1],
  pel: [14, 0, 0],
  sp: [10, 0, 0],
  hd: [2, 0, 0],
  look: 1,
  ...pairedArms([20, 24, 0, 50], [20, 0, 0], [20, 0], [0, 0])
}), keyframe(2.6, relaxedPose)], {
  loud: .8,
  face: "pain",
  run: false,
  ends: .44,
  when: (first, second) => second.phase === 3 || second.phase === 5 ? 1 : 0,
  touch: bothHands(.72, 1.76, headbandTargets, .24),
  steps: [createScriptedStep("L", .06, .28, 12, 2, 28, 4), createScriptedStep("R", .2, .42, -12, -1, -28, 4), createScriptedStep("L", 2.14, 2.3, 8, 2, 16, 4), createScriptedStep("R", 2.26, 2.44, -8, -2, -18, 4)]
});
const sulkGesture = createAuthoredGesture("sulk", 2.2, [keyframe(0, weightRight), keyframe(.34, {
  hip: [-4, -2.6, 0],
  pel: [0, 8, 9],
  sp: [10, -8, -10],
  hd: [22, 8, 4],
  look: .1,
  ...pairedArms([-20, 42, 8, 94], [-8, -40, 10], [34, -10], [-3, 2])
}, "out"), keyframe(.7, {
  hd: [24, -14, 4]
}), keyframe(1.05, {
  hd: [23, 14, 4],
  sp: [12, -8, -10]
}), keyframe(1.36, {
  hd: [20, -8, 4]
}), keyframe(1.66, {
  hd: [-4, 10, 0],
  sp: [-4, 0, -6],
  look: 1
}), keyframe(2.2, {
  ...weightRight,
  lc: [0, 0],
  rc: [0, 0]
})], {
  side: "any",
  loud: .3,
  face: "pain",
  run: {
    torso: .6
  },
  touch: bothHands(.32, 1.74, highHipTargets, .2)
});
const hideGesture = createAuthoredGesture("hide", 1.9, [keyframe(0, relaxedPose), keyframe(.28, {
  hip: [0, -4, 0],
  sp: [14, 0, 0],
  hd: [18, 0, 0],
  ...pairedArms([48, 44, -30, 126], [20, 0, 0], [68, 26], [6, 6])
}), keyframe(.5, {
  hip: [0, -6, -2],
  pel: [6, 0, 0],
  sp: [16, 0, 0],
  hd: [18, 0, 0],
  ...pairedArms([60, 58, -24, 138], [10, 0, 0], [70, 26], [16, 6])
}, "out"), keyframe(.9, {
  hip: [3, -6, -2],
  pel: [6, 14, -4],
  sp: [16, 10, 5],
  hd: [20, 12, 0],
  look: .2
}), keyframe(1.2, {
  hip: [-3, -6, -2],
  pel: [6, -10, 4],
  sp: [16, -10, -5],
  hd: [20, -10, 0]
}), keyframe(1.46, {
  hip: [0, -2, 0],
  pel: [2, 0, 0],
  hd: [2, 0, 0],
  sp: [2, 0, 0],
  look: 1,
  ...pairedArms([30, 24, 0, 80], [20, 0, 0], [40, 10], [0, 0])
}), keyframe(1.9, relaxedPose)], {
  loud: .45,
  face: "pain",
  run: {
    torso: .7
  },
  touch: bothHands(.28, 1.26, [{
    ...lapelTargets[0],
    at: [[2.6, 11, 9.5], [3.4, 19, 13], [3.4, 19, 13], [3.4, 19, 13]],
    e: [1, 0, .1]
  }, {
    ...lapelTargets[1],
    at: [[-2.6, 11, 9.5], [-3.4, 19, 13], [-3.4, 19, 13], [-3.4, 19, 13]],
    e: [-1, 0, .1]
  }], .18)
});
const coverGesture = createAuthoredGesture("cover", 1.7, [keyframe(0, relaxedPose), keyframe(.26, {
  hip: [2, -5, -1],
  pel: [6, 14, -3],
  sp: [12, 18, 4],
  hd: [14, 16, 4],
  look: .1,
  R: [92, 6, -50, 118],
  rw: [60, 0, 0],
  rf: [20, 0],
  rc: [10, 8],
  L: [10, 30, 0, 50]
}, "out"), keyframe(.8, {
  sp: [14, 22, 4],
  hd: [16, 20, 4]
}, "hold"), keyframe(1, {
  hd: [0, -12, 0],
  sp: [6, 4, 2],
  R: [80, 26, -30, 104]
}), keyframe(1.2, {
  hd: [-4, -14, 0],
  look: 1
}), keyframe(1.7, {
  ...relaxedPose,
  rc: [0, 0]
})], {
  hands: "R",
  side: "any",
  loud: .6,
  face: "pain",
  run: {
    torso: .7
  },
  steps: [createScriptedStep("L", .1, .32, 9, -4, 38, 5), createScriptedStep("R", 1.06, 1.28, -8, -4, -4, 5)]
});
const neckrubGesture = createAuthoredGesture("neckrub", 1.9, [keyframe(0, weightRight), keyframe(.3, {
  hd: [-14, 10, 8],
  sp: [-3, -6, -12],
  look: .3,
  R: [50, 96, 70, 134],
  rf: [14, -6],
  rc: [8, -2]
}, "out"), keyframe(.7, {
  hd: [-10, 16, 10]
}), keyframe(1.1, {
  hd: [12, 12, 8],
  sp: [6, -6, -10]
}), keyframe(1.4, {
  hd: [4, 0, 0],
  look: 1,
  R: [30, 60, 30, 90]
}), keyframe(1.9, {
  ...weightRight,
  rc: [0, 0]
})], {
  hands: "R",
  side: "any",
  loud: .35,
  face: "smug",
  run: {
    torso: .5
  },
  touch: [touchWindow(1, .32, 1.2, {
    ...templeTargets[1],
    at: [[-3.4, 6, -6.4], [-6, 3.6, -5.6], [-3.4, 6, -6.4], [-6, 3.6, -5.6]]
  }, .2)]
});
const thinkGesture = createAuthoredGesture("think", 1.6, [keyframe(0, weightLeft), keyframe(.26, {
  hip: [5, -5, 2],
  pel: [8, -4, -6],
  sp: [10, -10, 10],
  hd: [0, 0, -6],
  R: [64, 92, 40, 132],
  rw: [10, 0, 0],
  rf: [50, 20],
  rc: [10, 0],
  L: [20, 40, 0, 70]
}, "out"), keyframe(.4, {
  hd: [-3, 0, -8],
  R: [60, 98, 40, 114],
  hip: [4, -3.4, 2]
}), keyframe(.52, {
  hd: [2, 0, -5],
  R: [64, 92, 40, 132],
  hip: [5, -5, 2]
}), keyframe(.64, {
  hd: [-3, 0, -8],
  R: [60, 98, 40, 114],
  hip: [4, -3.4, 2]
}), keyframe(.76, {
  hd: [2, 0, -5],
  R: [64, 92, 40, 132],
  hip: [5, -5, 2]
}), keyframe(1.02, {
  R: [76, 30, 0, 24],
  rw: [20, 0, 0],
  hd: [4, 0, 0],
  sp: [14, 8, 4],
  hip: [3, -6, 4],
  L: [-8, 30, 0, 50]
}, "hit"), keyframe(1.6, {
  ...weightLeft,
  rc: [0, 0]
})], {
  hands: "R",
  side: "away",
  eyes: "mate",
  loud: .35,
  face: "grit",
  run: {
    torso: .4
  },
  when: nearTeammate,
  touch: [touchWindow(1, .25, .29, earTargets[1], .14), touchWindow(1, .51, .54, earTargets[1], .09), touchWindow(1, .75, .78, earTargets[1], .09)]
});
const rallyGesture = createAuthoredGesture("rally", 1.7, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [0, -5, 2],
  pel: [10, 0, 0],
  sp: [8, 0, 0],
  hd: [-10, 0, 0],
  ...pairedArms([56, 46, 0, 56], [0, -10, 0], [8, -10])
}), keyframe(.32, {
  sp: [16, 0, 0],
  ...pairedArms([60, 0, -30, 58], [0, -10, 0], [8, -4], [0, 6])
}, "hit"), keyframe(.48, {
  sp: [9, 0, 0],
  ...pairedArms([60, 40, 0, 54], [0, -10, 0], [8, -10])
}), keyframe(.6, {
  sp: [17, 0, 0],
  ...pairedArms([62, 0, -30, 56], [0, -10, 0], [8, -4], [0, 6])
}, "hit"), keyframe(.76, {
  sp: [9, 0, 0],
  ...pairedArms([60, 40, 0, 54], [0, -10, 0], [8, -10])
}), keyframe(.88, {
  sp: [17, 0, 0],
  ...pairedArms([62, 0, -30, 56], [0, -10, 0], [8, -4], [0, 6])
}, "hit"), keyframe(1.16, {
  hd: [-12, 14, 0],
  sp: [-2, -8, 0],
  hip: [0, -2, 0],
  pel: [2, 0, 0],
  ...pairedArms([70, 50, 20, 90], [-60, 20, 0], [20, -6], [8, 0])
}, "out"), keyframe(1.34, {
  ...pairedArms([60, 40, 10, 120], [-60, 40, 0], [40, 0], [4, 0])
}), keyframe(1.7, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  loud: .45,
  eyes: "mate",
  face: "shout",
  run: {
    torso: .45
  },
  beats: [.32, .6, .88],
  vary: {
    pose: .35
  },
  touch: [.32, .6, .88].flatMap(value => [touchWindow(0, value - .01, value + .03, {
    on: "chest",
    at: [[1.4, -1, 20]],
    n: [1, 0, 0],
    f: [-.1, .5, .85],
    e: [1, -.4, 0]
  }, .08), touchWindow(1, value - .01, value + .03, {
    on: "chest",
    at: [[-1.4, -1, 20]],
    n: [-1, 0, 0],
    f: [.1, .5, .85],
    e: [-1, -.4, 0]
  }, .08)])
});
const resetGesture = createAuthoredGesture("reset", 1.5, [keyframe(0, relaxedPose), keyframe(.28, {
  hip: [0, -3, 0],
  hd: [14, 0, 0],
  sp: [8, 0, 0],
  look: .2,
  R: [74, 24, -14, 122],
  rf: [8, -10],
  rc: [6, 0]
}, "out"), keyframe(.62, {
  hd: [8, 0, 0],
  sp: [4, 0, 0]
}), keyframe(.82, {
  hip: [0, -1, 1],
  hd: [-8, 0, 0],
  sp: [-6, 0, 0],
  look: 1,
  R: [36, 40, 0, 50],
  rw: [20, 30, 0],
  rf: [10, -14],
  L: [6, 24, 0, 40],
  lf: [72, 24],
  rc: [2, -4]
}, "hit"), keyframe(1.1, {
  rf: [74, 26],
  R: [16, 24, 0, 60]
}), keyframe(1.5, {
  ...relaxedPose,
  rc: [0, 0]
})], {
  hands: "R",
  side: "any",
  loud: .3,
  face: "focus",
  run: {
    torso: .5
  },
  touch: [touchWindow(1, .27, .66, chinTarget, .18)]
});
const innocentGesture = createAuthoredGesture("innocent", 2, [keyframe(0, weightLeft), keyframe(.36, {
  hd: [-16, -26, 6],
  look: 0,
  sp: [-5, 4, 10],
  ...pairedArms([-34, 14, -30, 62], [20, 10, 0], [30, 6], [2, -8])
}, "out"), keyframe(.9, {
  hd: [-14, -34, 6]
}), keyframe(1.2, {
  hd: [-10, 20, 0]
}), keyframe(1.5, {
  hd: [-2, 6, 0],
  look: 1,
  ...pairedArms([-10, 16, 0, 40], [20, 10, 0], [30, 6], [0, 0])
}), keyframe(2, weightLeft)], {
  loud: .25,
  face: "smug",
  run: false,
  touch: bothHands(.36, 1.4, foldedHandTargets, .24)
});
const highFiveTime = .34;
const partnerGesture = (name, duration, ready, contact, away, options2 = {}, hold = 0, extra = []) => createAuthoredGesture(name, duration, [keyframe(0, relaxedPose), keyframe(.14, ready), keyframe(highFiveTime, contact, "hit"), ...extra, keyframe(highFiveTime + hold + .16, away, "out"), keyframe(duration, relaxedPose)], {
  hands: "R",
  side: "toward",
  eyes: "mate",
  face: "grin",
  loud: .4,
  vary: 0,
  into: .12,
  ends: duration - highFiveTime - hold - .18,
  beats: [highFiveTime],
  reach: [{
    k: 1,
    from: .12,
    to: highFiveTime + hold + .03,
    at: "life",
    w: 1
  }],
  ...options2
});
const partnerRecording = (name, recording, times) => {
  const dur = times[times.length - 1][1];
  const value = contactsHelper1(recording, times);
  const base = {
    rf: [26, 0],
    look: 1
  };
  const keys = [keyframe(0, base), keyframe(highFiveTime - .12, {
    rf: [2, -14]
  }), keyframe(highFiveTime + .16, {
    rf: [6, -12]
  }), keyframe(dur, {
    rf: [30, 6]
  })];
  const options2 = {
    live: 0,
    vary: 0,
    passing: 0,
    into: .12,
    out: highFiveTime + .3,
    face: "grin",
    beats: [highFiveTime],
    reach: [{
      k: 1,
      from: .12,
      to: highFiveTime + .03,
      at: "life",
      w: 1
    }]
  };
  const apply = (x, hips, torso) => contactsHelper2(x, dur, value, {
    base,
    keys,
    mask: {
      hips,
      legs: 0,
      torso,
      head: .7,
      L: 0
    }
  });
  return {
    name,
    when: () => 1,
    side: "toward",
    eyes: "mate",
    loud: .4,
    needs: recording,
    score: {
      dur,
      keys: [],
      base
    },
    move: {
      clip: apply(name, .7, 1),
      ...options2
    },
    run: {
      clip: apply(`${name}>`, 0, .7),
      ...options2
    }
  };
};
const teammatePairs = [{
  bit: partnerRecording("upFive", "five", [[1.52, 0], [2, highFiveTime], [2.78, 1.1]]),
  height: value => value * .82 + .24,
  past: .075,
  fits: ({
    mine: value,
    big: value2,
    pace: value3,
    d: value4
  }) => value && value3 < 5.2 && value4 > .55 ? 1.1 + 1.2 * value2 : 0
}, {
  bit: partnerRecording("upFive2", "five2", [[1.44, 0], [1.95, highFiveTime], [2.76, 1.12]]),
  height: value => value * .84 + .24,
  past: .075,
  fits: ({
    mine: value,
    big: value2,
    pace: value3,
    d: value4
  }) => value && value3 < 5.2 && value4 > .55 ? 1.1 + 1.2 * value2 : 0
}, {
  bit: partnerRecording("sideFive", "slaps", [[2.04, 0], [2.42, highFiveTime], [3.04, .98]]),
  height: value => value * .62,
  past: .02,
  fits: ({
    pace: value
  }) => value > 1.2 ? 2.2 : 1.6
}, {
  bit: partnerGesture("five", 1.05, {
    hip: [-2, -4, -1],
    sp: [4, -18, -4],
    hd: [-4, 0, 0],
    R: [60, 64, 40, 84],
    rf: [4, -10],
    rc: [4, -6]
  }, {
    hip: [-2, 2, 2],
    pel: [-2, 6, 4],
    sp: [-6, 12, -8],
    hd: [-10, 0, 0],
    R: [126, 30, 0, 64],
    rw: [80, -60, 0],
    rf: [2, -14],
    rc: [16, 4]
  }, {
    R: [92, 58, 24, 92],
    rw: [50, -20, 0],
    sp: [3, -10, -2],
    hip: [0, -3, -1],
    rc: [6, 0],
    rf: [16, -6]
  }, {
    run: {
      torso: .45
    }
  }),
  height: value => value * .82 + .24,
  past: .075,
  fits: ({
    mine: value,
    big: value2,
    pace: value3,
    d: value4
  }) => value && value2 > .7 && value3 < 4.8 && value4 > .6 ? 1.6 : 0
}, {
  bit: partnerGesture("low", .95, {
    sp: [4, -16, -4],
    R: [-38, 32, 0, 40],
    rf: [4, -10]
  }, {
    hip: [-2, -4, 0],
    sp: [7, 12, -10],
    hd: [4, 0, 0],
    R: [36, 36, 0, 26],
    rw: [-60, -10, 0],
    rf: [2, -14]
  }, {
    R: [66, 34, 0, 60],
    sp: [1, 6, -4]
  }, {
    run: {
      torso: .6
    }
  }),
  height: value => value * .55,
  past: .01,
  fits: ({
    pace: value
  }) => value > 1.2 ? .8 : .2
}, {
  bit: partnerGesture("fists", 1.05, {
    hip: [0, -3, -1],
    sp: [2, -14, 0],
    R: [-12, 32, 0, 112],
    rf: [78, 28]
  }, {
    hip: [-1, -3, 3],
    pel: [6, 6, 2],
    sp: [8, 14, -4],
    hd: [2, 0, 0],
    R: [56, 24, 0, 86],
    rw: [30, 0, 0],
    rf: [80, 30],
    rc: [2, 8]
  }, {
    R: [46, 50, 24, 96],
    rf: [2, -20],
    rw: [30, -30, 0],
    sp: [-3, -6, 0],
    hip: [0, -1, -1],
    hd: [-6, 0, 0],
    rc: [6, -4]
  }, {
    run: {
      torso: .5
    }
  }),
  height: value => value * .68,
  past: .02,
  loud: .3,
  fits: () => .8
}, {
  bit: partnerGesture("forearms", 1.1, {
    hip: [-2, -6, -2],
    pel: [6, 0, 0],
    sp: [8, -24, -4],
    hd: [-6, 0, 0],
    R: [40, 60, 20, 110],
    rf: [76, 26],
    rc: [2, -8]
  }, {
    hip: [-3, .5, 3],
    pel: [-2, 8, 5],
    sp: [-5, 16, -8],
    hd: [-10, 0, 0],
    R: [88, 22, 0, 104],
    rw: [0, 0, 0],
    rf: [80, 28],
    rc: [12, 8],
    L: [-20, 34, 0, 80],
    lf: [76, 26]
  }, {
    R: [60, 60, 20, 104],
    hip: [2, -4, -2],
    sp: [4, -12, 0],
    rc: [4, 0]
  }, {
    hands: "LR",
    loud: .6,
    face: "shout",
    run: {
      torso: .6
    }
  }, .05),
  height: value => value * .86,
  past: .08,
  loud: .45,
  fits: ({
    mine: value,
    big: value2,
    pace: value3
  }) => value && value2 > .5 && value3 < 4 ? 1.6 : 0
}, {
  bit: partnerGesture("pat", 1.35, {
    sp: [2, -8, 0],
    R: [30, 50, 0, 70],
    rf: [10, -8]
  }, {
    hip: [-2, -2, 2],
    pel: [4, 4, 3],
    sp: [6, 8, -6],
    hd: [6, 0, 6],
    R: [74, 34, 0, 46],
    rw: [70, 20, 0],
    rf: [22, 0],
    rc: [6, 6]
  }, {
    R: [50, 34, 0, 60],
    hd: [-2, 0, 6],
    sp: [2, 4, -4],
    rw: [40, 0, 0],
    rc: [0, 0]
  }, {
    run: false
  }, .42, [keyframe(.46, {
    rw: [70, -24, 0],
    hd: [-2, 0, 6]
  }), keyframe(.56, {
    rw: [70, 22, 0],
    hd: [7, 0, 6]
  }, "hit"), keyframe(.66, {
    rw: [70, -20, 0],
    hd: [0, 0, 6]
  }), keyframe(.76, {
    rw: [70, 22, 0],
    hd: [6, 0, 6]
  }, "hit")]),
  height: () => 0,
  past: 0,
  on: [.83, .17],
  loud: .2,
  fits: ({
    mine: value,
    pace: value2,
    d: value3
  }) => value2 < .8 && value3 < 1.05 ? value ? .6 : 3 : 0
}, {
  bit: partnerGesture("ruffle", 1.4, {
    sp: [0, -10, 0],
    hd: [2, 0, 0],
    R: [60, 60, 10, 70],
    rf: [8, -10]
  }, {
    hip: [-3, -1, 2],
    pel: [3, 4, 4],
    sp: [5, 8, -8],
    hd: [12, 0, 6],
    R: [80, 30, 0, 50],
    rw: [80, 34, 0],
    rf: [30, 0],
    rc: [10, 6]
  }, {
    R: [60, 44, 10, 74],
    rw: [40, -10, 0],
    hd: [-6, 0, 0],
    sp: [-6, 0, 0],
    rc: [2, 0]
  }, {
    run: false
  }, .44, [0, 1, 2, 3, 4].map(item => keyframe(.42 + item * .09, {
    rw: [80, 34, item % 2 ? 22 : -22],
    sp: [5, item % 2 ? 11 : 5, -8]
  }))),
  small: createAuthoredGesture("ruffled", 1.4, [keyframe(0, relaxedPose), keyframe(.3, {
    hip: [0, -3, 0],
    hd: [6, 0, 0],
    lc: [6, 0],
    rc: [6, 0]
  }), keyframe(.42, {
    hip: [2, -6, -1],
    pel: [8, 0, -4],
    sp: [14, 4, 8],
    hd: [16, 6, 12],
    ...pairedArms([24, 30, 0, 70], [10, 0, 0], [16, -8], [14, 4])
  }, "hit"), keyframe(.62, {
    hip: [3, -7, -1],
    hd: [18, -8, 14]
  }), keyframe(.86, {
    hip: [3, -4, -2],
    sp: [2, -14, 10],
    hd: [-4, -20, 4],
    R: [128, 50, 20, 70],
    rw: [40, 20, 0],
    rf: [6, -12],
    L: [20, 26, 0, 50],
    lc: [2, 0],
    rc: [8, 0]
  }, "out"), keyframe(1.02, {
    R: [104, 80, 20, 40],
    hd: [-6, 8, 0],
    sp: [-4, 0, 4]
  }, "whip"), keyframe(1.4, relaxedPose)], {
    side: "toward",
    eyes: "mate",
    face: "grin",
    loud: .4,
    vary: 0,
    into: .12,
    run: false,
    steps: [createScriptedStep("L", .72, .94, 14, -5, 20, 5)]
  }),
  height: () => 0,
  past: 0,
  on: [1, .02],
  loud: 0,
  fits: ({
    mine: value,
    pace: value2,
    d: value3,
    diff: value4
  }) => value && value2 < .8 && value3 < 1.05 && value4 > .24 ? 4 : 0
}, {
  bit: partnerGesture("shove", 1.3, {
    hip: [0, -5, -2],
    pel: [4, 0, 0],
    sp: [6, 0, 0],
    hd: [-6, 0, 0],
    ...pairedArms([44, 36, -10, 104], [60, -30, 0], [6, -12], [2, -6])
  }, {
    hip: [0, -4, 4],
    pel: [10, 0, 0],
    sp: [12, 0, 0],
    hd: [-12, 0, 0],
    ...pairedArms([72, 8, -10, 40], [70, -56, 0], [4, -12], [2, 12])
  }, {
    hip: [0, -3, -1],
    sp: [-8, 0, 0],
    hd: [-18, 0, 0],
    ...pairedArms([40, 60, 20, 80], [-20, -10, 0], [8, -14], [12, 0])
  }, {
    hands: "LR",
    loud: .8,
    face: "shout",
    run: false,
    steps: [createScriptedStep("L", .16, .36, 8, 8, 14, 5)]
  }, .04),
  small: createAuthoredGesture("shoved", 1.3, [keyframe(0, relaxedPose), keyframe(.33, {
    hip: [0, -3, 1],
    hd: [-4, 0, 0],
    ...pairedArms([20, 40, 0, 60], [0, 0, 0], [10, -12])
  }), keyframe(.46, {
    hip: [0, -5, -7],
    pel: [-12, 0, 0],
    sp: [6, 6, 0],
    hd: [12, 0, 0],
    ...pairedArms([60, 44, 0, 40], [0, -10, 0], [6, -16], [6, 12])
  }, "hit"), keyframe(.74, {
    hip: [2, -5, -4],
    pel: [4, 8, -4],
    sp: [-10, 10, 6],
    hd: [-18, 6, 0],
    ...pairedArms([10, 70, 10, 60], [-60, 0, 0], [8, -14], [10, 0])
  }, "out"), keyframe(.98, {
    hd: [-8, -10, 0],
    sp: [-4, 0, 0]
  }), keyframe(1.3, {
    ...relaxedPose,
    lc: [0, 0],
    rc: [0, 0]
  })], {
    eyes: "mate",
    face: "grin",
    loud: .8,
    vary: 0,
    into: .12,
    run: false,
    steps: [createScriptedStep("R", .36, .54, -11, -13, -24, 6), createScriptedStep("L", .56, .76, 12, -9, 22, 5)]
  }),
  height: () => 0,
  past: .02,
  on: [.73, .15],
  loud: .35,
  fits: ({
    mine: value,
    big: value2,
    pace: value3,
    d: value4
  }) => value && value2 > .6 && value3 < .8 && value4 < 1.1 ? 2.4 : 0
}];
// Keep the 13 joy candidates in order from pump to back so the pool builder can weight them before appending personal reactions, hail, waves and talks.
const baseJoyGestures = [pumpGesture, fingerGesture, thanksGesture, himGesture, glideGesture, roarGesture, claimGesture, earGesture, jerseyGesture, leapGesture, shutterGesture, shimmyGesture, backGesture];
const baseAweGestures = [headgrabGesture, staggerGesture, doubleGesture, hotGesture, jumpsGesture, whoaGesture, himGesture, roarGesture, leapGesture];
const baseGriefGestures = [whatGesture, argueGesture, sagGesture, slapGesture, waveGesture, crouchGesture, sulkGesture, hideGesture, thinkGesture, rallyGesture, resetGesture, coverGesture];
const baseShameGestures = [neckrubGesture, hideGesture, sagGesture, innocentGesture, coverGesture, slapGesture, sulkGesture];
const tiredWeight = actor => .35 + 2.4 * actor.tired;
const readyWeight = actor => 1 - .8 * actor.tired;
const shortsGesture = createAuthoredGesture("shorts", 1.6, [keyframe(0, relaxedPose), keyframe(.3, {
  hip: [0, -6.5, -4],
  pel: [21, 0, 0],
  sp: [18, 3, 0],
  hd: [6, 0, 0],
  ...pairedArms([14, 12, 4, 26], [36, -10, 0], [14, 4])
}, "out"), keyframe(.5, {
  hip: [1.4, -8.6, -4.6],
  pel: [25, 3, -3],
  sp: [22, -4, 3],
  ...pairedArms([20, 11, 4, 16], [36, -10, 0], [64, 20])
}), keyframe(.66, {
  hip: [-1, -6.4, -3.8],
  pel: [21, -2, 3],
  sp: [17, 3, -3],
  ...pairedArms([4, 17, 4, 46], [36, -20, 0], [70, 20], [8, 0])
}, "hit"), keyframe(.92, {
  hip: [0, -7, -4],
  hd: [-20, 12, 0],
  sp: [18, 0, 0],
  lc: [2, 0],
  rc: [2, 0]
}, "out"), keyframe(1.2, {
  hd: [-20, -8, 0]
}), keyframe(1.6, relaxedPose)], {
  run: false,
  touch: bothHands(.32, 1.16, [{
    ...sideKneeTargets[0],
    at: [[3.6, 9, 3.4], [3.6, 9, 3.4], [3.6, 14, 3.4], [3.6, 12, 3.4]]
  }, {
    ...sideKneeTargets[1],
    at: [[-3.6, 9, 3.4], [-3.6, 9, 3.4], [-3.6, 14, 3.4], [-3.6, 12, 3.4]]
  }]),
  when: tiredWeight
});
const hitchGesture = createAuthoredGesture("hitch", 1.15, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [0, -2.6, 0],
  pel: [4, 0, 0],
  sp: [8, 0, 0],
  hd: [14, 0, 0],
  ...pairedArms([-6, 30, 4, 86], [0, -20, 0], [50, 24], [-3, 2])
}), keyframe(.4, {
  hip: [3.2, -1.2, 0],
  pel: [2, -7, -9],
  sp: [3, 5, 9],
  hd: [8, 4, -4],
  lc: [12, 0]
}, "hit"), keyframe(.6, {
  hip: [-3.2, -1.2, 0],
  pel: [2, 7, 9],
  sp: [3, -5, -9],
  hd: [4, -4, 4],
  lc: [0, 0],
  rc: [12, 0]
}, "hit"), keyframe(.8, {
  hip: [0, 0, 1.4],
  pel: [-4, 0, 0],
  sp: [-6, 0, 0],
  hd: [-6, 8, 0],
  rc: [3, -4],
  lc: [3, -4]
}, "out"), keyframe(1.15, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  touch: bothHands(.17, .84, [{
    ...upperPocketTargets[0],
    at: [[9, 2.5, 6], [9, 5, 6], [9, 4, 6], [9, 5, 6]]
  }, {
    ...upperPocketTargets[1],
    at: [[-9, 2.5, 6], [-9, 4, 6], [-9, 5.5, 6], [-9, 5, 6]]
  }])
});
const wipeGesture = createAuthoredGesture("wipe", 1.5, [keyframe(0, relaxedPose), keyframe(.22, {
  hip: [0, -3, -1],
  pel: [6, 0, 0],
  sp: [12, 0, 0],
  hd: [10, 0, 0],
  ...pairedArms([22, 22, -20, 74], [30, 10, 0], [66, 24])
}), keyframe(.46, {
  hip: [0, -4, -2],
  pel: [9, 0, 0],
  sp: [17, 0, 0],
  hd: [20, 0, 0],
  look: .2,
  ...pairedArms([58, 34, -20, 128], [10, 10, 0], [70, 24], [6, 6])
}, "out"), keyframe(.62, {
  sp: [18, 5, 0],
  hd: [20, 9, 0]
}), keyframe(.8, {
  sp: [18, -5, 0],
  hd: [20, -11, 0]
}), keyframe(1, {
  hd: [16, 4, 0],
  hip: [0, -3, -1]
}), keyframe(1.2, {
  hip: [0, -1.4, 0],
  pel: [1, 0, 0],
  sp: [-2, 0, 0],
  hd: [-8, 10, 0],
  look: 1,
  ...pairedArms([2, 16, -14, 78], [30, 0, 0], [30, 10], [2, 0])
}, "out"), keyframe(1.5, relaxedPose)], {
  run: {
    torso: .6
  },
  touch: [touchWindow(0, .2, .26, frontBeltTargets[0], .1), touchWindow(1, .2, .26, frontBeltTargets[1], .1), ...bothHands(.45, .98, [{
    ...mouthTargets[0],
    at: [[3, 1.5, 9.6], [3, 4, 9.2], [3, 1, 9.6]]
  }, {
    ...mouthTargets[1],
    at: [[-3, 1.5, 9.6], [-3, 4, 9.2], [-3, 1, 9.6]]
  }], .16)],
  when: tiredWeight
});
const chewGesture = createAuthoredGesture("chew", 1.9, [keyframe(0, weightLeft), keyframe(.3, {
  hd: [12, -6, 0],
  sp: [6, 6, 8],
  R: [56, 24, -20, 122],
  rw: [20, 10, 0],
  rf: [66, 26]
}, "out"), keyframe(.5, {
  hd: [16, 0, 0],
  sp: [5, 6, 8]
}), keyframe(.74, {
  hd: [2, 14, -2],
  sp: [1, 8, 9]
}, "out"), keyframe(1.3, {
  hd: [2, 20, -3]
}), keyframe(1.5, {
  hd: [0, 8, 0]
}), keyframe(1.9, weightLeft)], {
  hands: "R",
  touch: [touchWindow(1, .3, 1.44, {
    ...lapelTargets[1],
    at: [[-1.6, 12, 10], [-1.2, 15, 12], [-1.2, 15, 12], [-1.2, 15, 12]]
  })]
});
const headbandGesture = createAuthoredGesture("headband", 1.35, [keyframe(0, relaxedPose), keyframe(.26, {
  hip: [0, -3, 0],
  sp: [6, 0, 0],
  hd: [14, 0, 0],
  ...pairedArms([48, 74, 40, 126], [0, 0, 0], [24, 10], [8, 2])
}, "out"), keyframe(.46, {
  hd: [18, 0, 0]
}), keyframe(.66, {
  hip: [0, -1.6, 1],
  sp: [-3, 0, 0],
  hd: [-6, 0, 0],
  ...pairedArms([46, 82, 50, 128], [0, 0, 0], [24, 10], [10, 0])
}, "hit"), keyframe(.9, {
  hd: [-9, 9, 3],
  sp: [-4, 0, 0]
}, "hold"), keyframe(1.35, relaxedPose)], {
  touch: bothHands(.26, .92, [{
    ...earTargets[0],
    at: [[8.2, 6, 3], [8.2, 6, 3], [8.2, 9.4, 1], [8.2, 9, 1]]
  }, {
    ...earTargets[1],
    at: [[-8.2, 6, 3], [-8.2, 6, 3], [-8.2, 9.4, 1], [-8.2, 9, 1]]
  }])
});
const bandGesture = createAuthoredGesture("band", 1.4, [keyframe(0, weightLeft), keyframe(.24, {
  sp: [7, 4, 8],
  hd: [16, 8, 0],
  L: [34, 18, -44, 88],
  R: [40, 14, -50, 90],
  lw: [50, 0, 0],
  rw: [30, 0, 0],
  rf: [58, 24],
  lf: [24, 6]
}, "out"), keyframe(.46, {
  rw: [64, 0, 0]
}), keyframe(.62, {
  rw: [10, 0, 0]
}), keyframe(.8, {
  rw: [60, 0, 0],
  hd: [15, 10, 0]
}), keyframe(1, {
  sp: [0, 10, 10],
  hd: [-3, 14, 0],
  L: [18, 46, 10, 40],
  lw: [10, -30, 0],
  lf: [6, -10],
  R: [10, 18, 0, 40],
  rw: [24, 8, 0],
  rf: [30, 6]
}, "out"), keyframe(1.1, {
  lw: [60, 30, 0]
}), keyframe(1.2, {
  lw: [10, -24, 0]
}), keyframe(1.4, weightLeft)], {
  touch: [touchWindow(0, .22, .84, crossedTargets[0]), touchWindow(1, .24, .84, crossedTargets[1])]
});
const sleeveGesture = createAuthoredGesture("sleeve", 1.45, [keyframe(0, weightRight), keyframe(.26, {
  sp: [4, 10, -6],
  hd: [12, 24, 0],
  look: .3,
  L: [46, 30, -10, 40],
  lw: [0, 0, 0],
  lf: [70, 24],
  R: [50, 0, -46, 78],
  rw: [60, 0, 0],
  rf: [50, 20]
}, "out"), keyframe(.6, {
  L: [58, 34, -10, 26],
  R: [44, -8, -50, 96],
  sp: [2, 6, -8]
}, "out"), keyframe(.72, {
  R: [50, 0, -46, 78]
}), keyframe(.98, {
  L: [62, 36, -10, 22],
  R: [44, -8, -50, 98],
  hd: [10, 30, 0]
}, "out"), keyframe(1.14, {
  L: [40, 30, 0, 74],
  lf: [76, 26],
  R: [14, 20, 0, 50],
  hd: [0, 10, 0],
  look: 1
}), keyframe(1.45, weightRight)], {
  touch: [touchWindow(1, .26, .62, {
    on: "armL",
    at: [[3, -10, 14], [3, -3, 6]],
    n: [.5, .75, .4],
    f: [.55, -.3, .75],
    e: [-.8, -.5, .3]
  }, .14), touchWindow(1, .74, 1, {
    on: "armL",
    at: [[3, -10, 14], [3, -2.4, 5.4]],
    n: [.5, .75, .4],
    f: [.55, -.3, .75],
    e: [-.8, -.5, .3]
  }, .1)]
});
const solesGesture = createAuthoredGesture("soles", 2, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [6.4, -3, 0],
  pel: [6, -6, -8],
  sp: [8, 0, 9],
  hd: [10, -8, 0],
  R: [16, 20, 0, 30],
  L: [6, 34, 0, 34]
}), keyframe(.55, {
  hip: [7.2, -6.4, -2.4],
  pel: [22, -14, -7],
  sp: [27, -8, 3],
  hd: [16, -14, 0],
  look: .3,
  R: [46, 2, 14, 28],
  rw: [-30, 10, 0],
  rf: [6, -10],
  L: [-10, 66, 10, 26],
  lf: [10, -16]
}, "out"), keyframe(.7, {
  sp: [25, -4, 4],
  R: [50, -8, 14, 42]
}), keyframe(.84, {
  sp: [28, -8, 3],
  R: [44, 4, 14, 26]
}), keyframe(.98, {
  sp: [25, -4, 4],
  R: [50, -8, 14, 42]
}), keyframe(1.26, {
  hip: [3, -3, 0],
  pel: [5, -2, -4],
  sp: [6, 0, 4],
  hd: [-4, 4, 0],
  look: 1,
  ...pairedArms([34, 24, -30, 84], [40, 0, 0], [10, -10])
}, "out"), keyframe(2, relaxedPose)], {
  run: false,
  side: "any",
  when: value => .8 - .3 * value.tired,
  steps: [createScriptedStep("R", .22, 1.22, -8, -3, -18, 25, 30, 10)],
  touch: [touchWindow(1, .54, 1, {
    on: "kneeL",
    at: [[-4, -1, 9.5], [-6.5, -7, 9.5], [-4, -1, 9.5], [-6.5, -7, 9.5]],
    n: [-.4, 0, .9],
    f: [.5, -.8, .2],
    e: [-1, .2, .2]
  }), ...bothHands(1.28, 1.62, pocketRoutine, .16)]
});
const laceGesture = createAuthoredGesture("lace", 3.3, [keyframe(0, relaxedPose), keyframe(.5, {
  hip: [1.5, -24, -5],
  pel: [24, 0, 0],
  sp: [30, 4, 0],
  hd: [14, 6, 0],
  look: 0,
  ...pairedArms([46, 8, -10, 26], [40, 10, 0], [40, 16], [-4, 8])
}, "out"), keyframe(.9, {
  hip: [1.5, -27, -5],
  pel: [22, 0, 0],
  sp: [36, 5, 0],
  hd: [16, 6, 0]
}), keyframe(1.2, {
  sp: [33, 5, 0],
  L: [44, 22, -10, 44],
  R: [44, 22, -10, 44]
}, "hit"), keyframe(1.45, {
  sp: [37, 3, 0],
  ...pairedArms([48, 6, -10, 24], [40, 10, 0], [40, 16], [-4, 8])
}), keyframe(1.8, {
  sp: [35, 6, 0],
  L: [44, 26, -10, 48],
  R: [44, 26, -10, 48]
}, "hit"), keyframe(2.1, {
  hd: [-14, 14, 0],
  look: .5,
  sp: [28, 4, 0]
}, "out"), keyframe(2.35, {
  hd: [-16, 2, 0]
}), keyframe(2.8, {
  hip: [0, -9, -2],
  pel: [20, 0, 0],
  sp: [14, 0, 0],
  hd: [-4, 0, 0],
  look: 1,
  ...pairedArms([20, 18, 0, 40])
}), keyframe(3.3, relaxedPose)], {
  run: false,
  side: "any",
  ends: .4,
  vary: {
    pose: .3,
    feet: .2
  },
  when: value => value.alert < .1 ? .7 : 0,
  steps: [createScriptedStep("L", .04, .24, 7, 6, 8, 3), withLift(createScriptedStep("R", .1, .42, -6, -22, -6, 5, 20), 64), createScriptedStep("R", 2.35, 2.7, -8, -3, -18, 6, 10), createScriptedStep("L", 2.6, 2.8, 8, 2, 16, 3)]
});
const scuffGesture = createAuthoredGesture("scuff", 1.35, [keyframe(0, weightLeft), keyframe(.14, {
  hip: [6, -3, 0],
  pel: [4, -12, -8],
  sp: [6, 10, 9],
  hd: [18, -8, 0],
  look: .2
}), keyframe(.32, {
  pel: [4, 4, -8],
  sp: [8, -4, 9],
  L: [10, 26, 0, 40],
  R: [-8, 24, 0, 40]
}, "hit"), keyframe(.5, {
  pel: [4, -14, -8],
  sp: [6, 12, 9],
  L: [-6, 24, 0, 36],
  R: [14, 24, 0, 44]
}, "hit"), keyframe(.68, {
  pel: [4, 6, -8],
  sp: [8, -4, 9]
}, "hit"), keyframe(.9, {
  hd: [6, 6, 0],
  look: 1,
  hip: [3, -2, 0],
  pel: [3, -2, -4],
  sp: [2, 2, 4]
}), keyframe(1.35, weightLeft)], {
  run: false,
  side: "any",
  steps: [createScriptedStep("R", .06, .22, -8, 10, -14, 2.4, 6), createScriptedStep("R", .28, .4, -8, -6, -14, 1, 20), createScriptedStep("R", .46, .58, -8, 9, -14, 1, 6), createScriptedStep("R", .7, .92, -9, -2, -18, 3)]
});
const stampGesture = createAuthoredGesture("stamp", 1.1, [keyframe(0, relaxedPose), keyframe(.16, {
  hip: [5, -1, 0],
  pel: [2, 0, -6],
  sp: [2, 0, 6],
  hd: [8, 0, 0],
  ...pairedArms([6, 22, 4, 50], [24, 8, 0], [60, 20])
}), keyframe(.3, {
  hip: [2, -6, 0],
  pel: [8, 0, 2],
  sp: [8, 0, -2],
  hd: [2, 0, 0]
}, "hit"), keyframe(.48, {
  hip: [-5, -1, 0],
  pel: [2, 0, 6],
  sp: [2, 0, -6]
}), keyframe(.62, {
  hip: [-1, -7, 0],
  pel: [9, 0, -2],
  sp: [9, 0, 2],
  hd: [-4, 0, 0]
}, "hit"), keyframe(1.1, relaxedPose)], {
  run: false,
  steps: [createScriptedStep("R", .08, .3, -11, 0, -18, 12, 10), createScriptedStep("L", .4, .62, 11, 1, 18, 13, 10)],
  beats: [.3, .62],
  face: "grit",
  when: readyWeight
});
const shrugGesture = createAuthoredGesture("shrug", 1.6, [keyframe(0, relaxedPose), keyframe(.2, {
  sp: [6, 0, 0],
  hd: [6, 0, 0],
  ...pairedArms([10, 18, -6, 30], [24, 8, 0], [30, 6], [12, 10])
}), keyframe(.38, {
  lc: [20, -2],
  rc: [20, -2],
  sp: [-1, 0, 0],
  hd: [2, 0, 0]
}), keyframe(.58, {
  lc: [6, -16],
  rc: [6, -16],
  sp: [-9, 0, 0],
  hd: [-9, 0, 0],
  ...pairedArms([-10, 24, 8, 34])
}, "out"), keyframe(.8, {
  lc: [-4, 0],
  rc: [10, 10],
  sp: [2, 8, 4],
  hd: [0, -6, 0],
  ...relaxedArms
}), keyframe(.96, {
  rc: [20, -4],
  sp: [-2, 0, 5]
}), keyframe(1.1, {
  rc: [2, -14],
  lc: [12, 10],
  sp: [-4, -10, 0],
  hd: [-4, 10, 0]
}), keyframe(1.26, {
  lc: [20, -6],
  rc: [-3, 0]
}), keyframe(1.6, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  run: {
    torso: .45
  }
});
const windmillGesture = createAuthoredGesture("windmill", 1.8, [keyframe(0, {
  ...weightLeft,
  rf: [60, 20]
}), keyframe(.2, {
  R: [-26, 18, 0, 22],
  sp: [6, 12, 8],
  hip: [4, -4, 0],
  pel: [6, -6, -8]
}), keyframe(.42, {
  R: [84, 6, 0, 10],
  sp: [2, 2, 9],
  hd: [-2, -10, 0],
  hip: [5, -2, 1],
  pel: [1, -8, -9]
}), keyframe(.6, {
  R: [160, 30, 10, 8],
  rc: [14, 2],
  sp: [-8, -6, 14],
  hd: [-10, -14, 4],
  hip: [6, -.6, 1.4]
}), keyframe(.76, {
  R: [66, 148, 84, 8],
  sp: [-8, -20, 10]
}), keyframe(.9, {
  R: [-26, 98, 84, 10],
  sp: [-3, -26, 6],
  rc: [4, -8]
}), keyframe(1.04, {
  R: [-40, 36, 36, 16],
  sp: [6, -4, 6],
  hip: [4.6, -4, 0],
  rc: [0, 0]
}), keyframe(1.16, {
  R: [40, 6, 0, 12],
  sp: [4, 6, 8]
}), keyframe(1.28, {
  R: [152, 26, 10, 8],
  rc: [14, 2],
  sp: [-7, -4, 13],
  hip: [6, -1, 1]
}), keyframe(1.38, {
  R: [62, 140, 84, 8],
  sp: [-6, -18, 9]
}), keyframe(1.48, {
  R: [-28, 92, 80, 12],
  rc: [2, -8]
}), keyframe(1.6, {
  R: [-20, 26, 20, 22],
  sp: [4, 2, 8],
  hip: [5, -3, 0],
  rc: [0, 0]
}), keyframe(1.8, weightLeft)], {
  hands: "R",
  side: "any",
  run: {
    torso: .5
  },
  vary: {
    pose: .2,
    feet: .6
  },
  ends: .24,
  when: readyWeight
});
const shakePose = {
  hip: [2, -2.8, 0],
  pel: [6, 6, -4],
  sp: [9, 9, 4],
  hd: [8, 4, -3],
  L: [14, 48, 24, 28],
  R: [16, 18, -22, 58],
  lw: [-20, -40, 0],
  rw: [40, 40, 0],
  ...openHands
};
const reverseShakePose = mirroredKeys(shakePose);
const shakeGesture = createAuthoredGesture("shake", 1.35, [keyframe(0, relaxedPose), keyframe(.16, {
  hip: [0, -5, 0],
  pel: [8, 0, 0],
  sp: [12, 0, 0],
  hd: [10, 0, 0],
  ...pairedArms([10, 24, -4, 40], [24, 0, 0], [6, -14])
}), ...[0, 1, 2, 3, 4].map(item => keyframe(.3 + item * .13 + item * item * .006, item % 2 ? reverseShakePose : shakePose)), keyframe(1.06, {
  hip: [0, -1.4, 0],
  pel: [0, 0, 0],
  sp: [-5, 0, 0],
  hd: [-8, 0, 0],
  ...pairedArms([-6, 22, 8, 22], [10, 10, 0], [16, 0], [0, -6])
}, "out"), keyframe(1.35, relaxedPose)], {
  run: {
    torso: .45
  },
  when: readyWeight
});
const hopGesture = createAuthoredGesture("hop", 1.3, [keyframe(0, relaxedPose), keyframe(.13, {
  hip: [0, -7, 0],
  pel: [9, 0, 0],
  sp: [8, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([16, 14, 0, 62], [30, 0, 0], [40, 10], [-3, 0])
}), keyframe(.27, {
  hip: [.6, 3.4, .6],
  pel: [1, 0, 0],
  sp: [-2, 0, 0],
  hd: [-4, 0, 0],
  ...pairedArms([6, 26, 4, 44], [30, 16, 0], [20, 0], [8, 0])
}), keyframe(.42, {
  hip: [0, -5.6, 0],
  pel: [7, 4, 0],
  sp: [6, -4, 0],
  ...pairedArms([16, 14, 0, 60], [30, 0, 0], [40, 10], [-3, 0])
}), keyframe(.55, {
  hip: [-.6, 3.6, .6],
  pel: [1, 6, 0],
  sp: [-2, -8, 0],
  hd: [-4, 6, 0],
  ...pairedArms([6, 26, 4, 44], [30, 16, 0], [20, 0], [8, 0])
}), keyframe(.7, {
  hip: [0, -6, 0],
  pel: [8, 0, 0],
  sp: [7, 0, 0],
  ...pairedArms([16, 14, 0, 62], [30, 0, 0], [40, 10], [-3, 0])
}), keyframe(.85, {
  hip: [0, 4.4, 1],
  sp: [-3, 6, 0],
  hd: [-5, -4, 0],
  ...pairedArms([4, 32, 6, 40], [30, 20, 0], [16, 0], [10, 0])
}), keyframe(1.02, {
  hip: [0, -5.4, 0],
  pel: [8, 0, 0],
  sp: [6, 0, 0]
}, "out"), keyframe(1.3, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  run: false,
  when: value => 1.2 - 1.2 * value.tired
});
const neckGesture = createAuthoredGesture("neck", 1.7, [keyframe(0, weightRight), keyframe(.34, {
  hd: [6, 0, 26],
  look: .2,
  sp: [0, -8, -12],
  rc: [-4, 0]
}, "out"), keyframe(.52, {
  hd: [4, 0, 33],
  rc: [-6, 0]
}, "hit"), keyframe(.66, {
  hd: [6, 0, 28]
}), keyframe(.94, {
  hd: [30, 0, 0],
  sp: [5, 0, 0],
  hip: [0, -2.4, 0],
  pel: [2, 0, 0]
}), keyframe(1.18, {
  hd: [6, 0, -27],
  sp: [0, 7, 8],
  hip: [3.4, -2, 0],
  pel: [2, -5, -6],
  lc: [-5, 0]
}, "out"), keyframe(1.32, {
  hd: [4, 0, -33]
}, "hit"), keyframe(1.7, {
  ...weightLeft,
  hd: [-3, 0, 0],
  look: 1,
  lc: [0, 0],
  rc: [0, 0]
})], {
  hands: "",
  side: "any",
  run: {
    torso: 0,
    head: 1
  }
});
const calfGesture = createAuthoredGesture("calf", 2.5, [keyframe(0, relaxedPose), keyframe(.34, {
  hip: [1, -7, 4],
  pel: [24, 0, 0],
  sp: [14, 0, 0],
  hd: [-12, 0, 0],
  L: [40, 22, -10, 36],
  R: [-10, 36, 0, 70],
  lw: [40, -10, 0],
  lf: [14, 0]
}), keyframe(.8, {
  hip: [2, -11, 7],
  pel: [30, 0, 0],
  sp: [10, 0, 0],
  hd: [-20, 0, 0]
}, "out"), keyframe(1.15, {
  hip: [2, -9.6, 5.6]
}), keyframe(1.5, {
  hip: [2, -11.8, 8],
  hd: [-20, 16, 0]
}), keyframe(1.85, {
  hip: [1.6, -9, 5],
  hd: [-14, 0, 0]
}), keyframe(2.5, relaxedPose)], {
  run: false,
  side: "any",
  ends: .5,
  steps: [createScriptedStep("R", .06, .38, -7, -25, -6, 5, 20), createScriptedStep("L", .38, .58, 7, 9, 6, 3), createScriptedStep("R", 1.84, 2.14, -8, -3, -18, 5), createScriptedStep("L", 2.12, 2.32, 8, 2, 16, 3)],
  touch: [touchWindow(0, .5, 1.84, {
    ...kneeTargets[0],
    at: [[2.4, 7, 4.8]],
    e: [1, .1, -.2]
  }, .2), touchWindow(1, .5, 1.84, highHipTargets[1], .22)],
  when: value => value.alert < .1 ? 1 : .2
});
const quadGesture = createAuthoredGesture("quad", 2.3, [keyframe(0, relaxedPose), keyframe(.26, {
  hip: [6.6, -2, 0],
  pel: [4, 4, -7],
  sp: [2, -6, 9],
  hd: [4, -4, 0],
  R: [-20, 14, 0, 26],
  L: [20, 40, 0, 30]
}), keyframe(.66, {
  hip: [7, -2.6, 1.6],
  pel: [-3, 4, -5],
  sp: [-3, -6, 8],
  hd: [-3, 0, 0],
  R: [-46, 12, -10, 44],
  rw: [30, 20, 0],
  rf: [60, 20],
  rc: [-2, -10],
  L: [34, 82, 20, 14],
  lw: [10, 0, 0],
  lf: [10, -14]
}, "out"), keyframe(1.1, {
  L: [26, 88, 20, 12],
  sp: [-4, -4, 10],
  hip: [7.4, -2.2, 1.6]
}), keyframe(1.45, {
  L: [36, 78, 20, 18],
  sp: [-3, -7, 7],
  hip: [6.6, -3, 1.6]
}), keyframe(1.76, {
  hip: [4, -3, 0],
  pel: [4, 0, -4],
  sp: [4, 0, 4],
  R: [0, 18, 0, 30],
  L: [10, 30, 0, 34],
  rc: [0, 0]
}), keyframe(2.3, relaxedPose)], {
  run: false,
  side: "any",
  steps: [createScriptedStep("R", .24, 1.86, -8, -3, -16, 23, 88, -15)],
  when: value => value.alert < .1 ? 1 : .15,
  vary: .4
});
const lungeGesture = createAuthoredGesture("lunge", 2.4, [keyframe(0, relaxedPose), keyframe(.3, {
  hip: [2, -6, 0],
  pel: [14, 0, 0],
  sp: [8, 0, 0],
  ...pairedArms([24, 24, 0, 50])
}), keyframe(.8, {
  hip: [11, -17, -4],
  pel: [30, 6, 6],
  sp: [8, 6, 6],
  hd: [-18, 0, 0],
  L: [30, 20, 0, 40],
  R: [20, 34, 0, 40]
}, "out"), keyframe(1.15, {
  hip: [10.4, -15.6, -4],
  hd: [-20, 14, 0]
}), keyframe(1.5, {
  hip: [11.6, -18, -4],
  hd: [-20, -4, 0]
}), keyframe(1.86, {
  hip: [2, -7, 0],
  pel: [16, 0, 0],
  sp: [10, 0, 0],
  hd: [-4, 0, 0]
}), keyframe(2.4, relaxedPose)], {
  run: false,
  side: "any",
  ends: .5,
  steps: [createScriptedStep("L", .08, .36, 24, 2, 32, 6), createScriptedStep("R", .3, .5, -11, 0, -10, 3), createScriptedStep("L", 1.8, 2.06, 9, 2, 16, 5)],
  touch: [touchWindow(0, .66, 1.82, {
    ...kneeTargets[0],
    at: [[1, 5, 4.6]]
  }, .24), touchWindow(1, .8, 1.7, {
    on: "kneeR",
    at: [[1, 12, 5]],
    n: [.1, .1, 1],
    f: [.3, -1, .1]
  }, .24)],
  when: value => value.alert < .1 ? 1 : .1
});
const acrossGesture = createAuthoredGesture("across", 2, [keyframe(0, relaxedPose), keyframe(.3, {
  sp: [0, 8, 0],
  hd: [0, -10, 0],
  R: [84, -10, -10, 14],
  rw: [60, 0, 0],
  rf: [10, -6],
  L: [50, 20, -20, 90]
}), keyframe(.62, {
  sp: [0, 16, 2],
  hd: [0, -26, -3],
  R: [84, -52, -20, 16],
  rc: [2, 12],
  L: [62, 6, -30, 122],
  lf: [60, 20],
  hip: [2, -2, 0]
}, "out"), keyframe(1, {
  sp: [0, 20, 2],
  R: [84, -56, -20, 14]
}), keyframe(1.36, {
  sp: [0, 14, 2],
  hd: [0, -18, 0]
}), keyframe(1.6, {
  sp: [0, 4, 0],
  R: [40, 10, 0, 40],
  L: [30, 20, -10, 60],
  rc: [0, 0],
  hd: [-2, 0, 0]
}), keyframe(2, relaxedPose)], {
  side: "any",
  run: {
    torso: .6
  },
  touch: [touchWindow(0, .62, 1.36, {
    on: "chest",
    at: [[2.4, 10, 17]],
    n: [-.1, -.15, 1],
    f: [-.5, .85, -.1],
    e: [.6, -.8, .1]
  }, .18)]
});
const reachGesture = createAuthoredGesture("reach", 2.5, [keyframe(0, relaxedPose), keyframe(.3, {
  hip: [0, -4, 0],
  sp: [8, 0, 0],
  hd: [10, 0, 0],
  ...pairedArms([40, 20, -40, 90], [60, 0, 0], [40, 10])
}), keyframe(.72, {
  hip: [0, 1.6, .6],
  pel: [-1, 0, 0],
  sp: [-7, 0, 0],
  hd: [-10, 0, 0],
  ...pairedArms([166, -8, -20, 20], [70, -40, 0], [14, 0], [16, 0])
}, "out"), keyframe(1.1, {
  hip: [4, .4, .6],
  pel: [-1, 0, 7],
  sp: [-4, 0, 20],
  hd: [-6, 0, 10]
}), keyframe(1.6, {
  hip: [-4, .4, .6],
  pel: [-1, 0, -7],
  sp: [-4, 0, -20],
  hd: [-6, 0, -10]
}), keyframe(1.9, {
  hip: [0, 1.8, .6],
  pel: [-1, 0, 0],
  sp: [-8, 0, 0],
  hd: [-14, 0, 0]
}, "hold"), keyframe(2.16, {
  hip: [0, -3, 0],
  sp: [4, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([30, 74, 30, 40], [30, 0, 0], [16, 0], [0, 0])
}, "out"), keyframe(2.5, relaxedPose)], {
  run: false,
  ends: .4,
  touch: bothHands(.74, 1.98, bothSides(value => ({
    on: "chest",
    at: [[value * 2.2, 43, 3]],
    n: [0, -1, .1],
    f: [-value * .95, .1, .25],
    e: [value, .2, .3]
  })), .4),
  when: value => value.alert < .1 ? 1 : .2
});
const twistGesture = createAuthoredGesture("twist", 1.7, [keyframe(0, relaxedPose), keyframe(.22, {
  pel: [4, -10, -2],
  sp: [4, -26, 0],
  hd: [0, -10, 0],
  L: [40, -6, -40, 50],
  R: [-10, 40, 0, 40],
  hip: [-2, -4, 0]
}), keyframe(.52, {
  pel: [4, 16, 2],
  sp: [4, 42, 0],
  hd: [0, 26, 0],
  L: [-16, 46, 0, 60],
  R: [54, -24, -50, 66],
  hip: [2.6, -4, 0],
  ...openHands
}, "out"), keyframe(.94, {
  pel: [4, -16, -2],
  sp: [4, -42, 0],
  hd: [0, -26, 0],
  L: [54, -24, -50, 66],
  R: [-16, 46, 0, 60],
  hip: [-2.6, -4, 0]
}, "out"), keyframe(1.32, {
  pel: [3, 8, 0],
  sp: [2, 20, 0],
  hd: [0, 10, 0],
  L: [0, 30, 0, 40],
  R: [30, 0, -20, 46],
  hip: [0, -3, 0]
}), keyframe(1.7, relaxedPose)], {
  run: false,
  steps: [createScriptedStep("L", .02, .2, 11, 1, 18, 3), createScriptedStep("R", .1, .28, -11, -1, -18, 3)],
  when: readyWeight
});
const squatGesture = createAuthoredGesture("squat", 2.6, [keyframe(0, relaxedPose), keyframe(.3, {
  hip: [0, -5, 0],
  pel: [14, 0, 0],
  sp: [6, 0, 0],
  ...pairedArms([40, 16, -20, 60])
}), keyframe(.8, {
  hip: [0, -30, -7],
  pel: [30, 0, 0],
  sp: [22, 0, 0],
  hd: [-22, 0, 0],
  ...pairedArms([46, 26, -40, 96], [20, 0, 0], [40, 10], [-2, 8])
}, "out"), keyframe(1.2, {
  hip: [1.6, -31, -7],
  sp: [20, 0, 4],
  hd: [-24, 14, 0]
}), keyframe(1.6, {
  hip: [-1.6, -30, -7],
  sp: [22, 0, -4],
  hd: [-22, -12, 0]
}), keyframe(2, {
  hip: [0, -12, -4],
  pel: [26, 0, 0],
  sp: [16, 0, 0],
  hd: [-10, 0, 0],
  ...pairedArms([24, 20, 0, 40])
}), keyframe(2.6, relaxedPose)], {
  run: false,
  ends: .44,
  steps: [createScriptedStep("L", .04, .26, 14, 1, 32, 4), createScriptedStep("R", .16, .38, -14, 0, -32, 4), createScriptedStep("L", 2.1, 2.3, 8, 2, 16, 4), createScriptedStep("R", 2.24, 2.44, -8, -2, -18, 4)],
  touch: bothHands(.8, 1.66, bothSides(value => ({
    on: "chest",
    at: [[value * 1.5, -4, 18]],
    n: [value, 0, 0],
    f: [-value * .15, .6, .75],
    e: [value, -.3, 0]
  })), .24),
  when: value => value.alert < .1 ? 1 : .1
});
const blowGesture = createAuthoredGesture("blow", 1.8, [keyframe(0, relaxedPose), keyframe(.28, {
  hip: [0, -3, 0],
  sp: [8, 0, 0],
  hd: [12, 0, 0],
  ...pairedArms([58, 14, -20, 128], [0, 0, 0], [36, 0], [8, 6])
}, "out"), keyframe(.46, {
  sp: [2, 0, 0],
  hd: [6, 0, 0],
  lc: [12, 4],
  rc: [12, 4]
}), keyframe(.74, {
  sp: [12, 0, 0],
  hd: [16, 0, 0],
  lc: [2, 8],
  rc: [2, 8]
}, "out"), keyframe(1, {
  sp: [6, 0, 0],
  hd: [2, 6, 0],
  ...pairedArms([34, 22, -30, 84], [20, 0, 0], [10, -6])
}), keyframe(1.45, {
  hd: [-4, -8, 0],
  sp: [4, 0, 0]
}), keyframe(1.8, relaxedPose)], {
  run: {
    torso: .5
  },
  touch: [...bothHands(.28, .8, mouthTargets), ...bothHands(1, 1.5, pocketRoutine, .18)]
});
const palmsGesture = createAuthoredGesture("palms", 1.35, [keyframe(0, weightRight), keyframe(.22, {
  hip: [-2, -4, 0],
  pel: [6, 4, 3],
  sp: [8, -3, -4],
  hd: [-4, 0, 2],
  ...pairedArms([32, 24, -30, 84], [20, 0, 0], [10, -6])
}), keyframe(.55, {
  hip: [2, -4.4, 0],
  pel: [6, -4, -3],
  sp: [8, 3, 4],
  hd: [-7, 6, -2]
}), keyframe(.88, {
  hip: [-2, -4, 0],
  pel: [6, 4, 3],
  sp: [8, -3, -4],
  hd: [-7, -4, 2]
}), keyframe(1.02, {
  ...pairedArms([20, 40, 10, 40], [-30, -10, 0], [6, -16]),
  sp: [2, 0, 0]
}, "out"), keyframe(1.35, weightRight)], {
  touch: bothHands(.2, .9, pocketRoutine, .16),
  face: "grin"
});
const knucklesGesture = createAuthoredGesture("knuckles", 1.4, [keyframe(0, relaxedPose), keyframe(.3, {
  sp: [6, 0, 0],
  hd: [10, 0, 0],
  ...pairedArms([44, 16, -44, 92], [40, 0, 0], [44, 10], [0, 6])
}), keyframe(.58, {
  hip: [0, -3, -1.6],
  sp: [12, 0, 0],
  hd: [4, 0, 0],
  ...pairedArms([80, -4, -44, 22], [84, -44, 0], [30, 0], [4, 14])
}, "hit"), keyframe(.74, {
  sp: [13, 6, 0],
  ...pairedArms([82, -4, -44, 16], [84, -50, 0], [30, 0], [6, 16])
}), keyframe(.94, {
  hd: [-6, 0, 8],
  sp: [2, 0, 0],
  ...pairedArms([30, 26, 0, 50], [40, 0, 0], [16, -6], [0, 0])
}, "out"), keyframe(1.06, {
  ...pairedArms([14, 22, 0, 66], [10, 20, 0], [10, -6])
}), keyframe(1.4, relaxedPose)], {
  run: {
    torso: .4
  },
  touch: bothHands(.56, .84, bothSides(value => ({
    on: "chest",
    at: [[value * 2.2, 5, 35]],
    n: [0, .1, -1],
    f: [-value * .95, .15, 0],
    e: [value, -.1, 0]
  })), .24)
});
const browGesture = createAuthoredGesture("brow", 1.2, [keyframe(0, weightLeft), keyframe(.24, {
  sp: [4, 14, 8],
  hd: [8, 10, 4],
  R: [86, 20, -34, 124],
  rw: [70, 0, 0],
  rf: [40, 10],
  rc: [12, 4]
}, "out"), keyframe(.44, {
  hd: [6, -16, -4],
  R: [96, 52, 0, 116],
  sp: [2, 2, 6]
}), keyframe(.62, {
  hd: [0, -14, 0],
  sp: [6, -6, 4],
  R: [48, 62, 10, 40],
  rw: [20, 30, 0],
  rf: [6, -14],
  rc: [2, 0]
}, "whip"), keyframe(.74, {
  R: [22, 44, 0, 22],
  rw: [40, -26, 0]
}, "out"), keyframe(1.2, weightLeft)], {
  hands: "R",
  run: {
    torso: .5
  },
  when: tiredWeight,
  face: "pain"
});
const hairGesture = createAuthoredGesture("hair", 1.3, [keyframe(0, weightLeft), keyframe(.24, {
  hd: [12, -6, 6],
  sp: [4, 8, 9],
  R: [70, 60, 30, 126],
  rf: [16, -14]
}, "out"), keyframe(.6, {
  hd: [-14, 8, -4],
  sp: [-6, 6, 10],
  R: [54, 104, 66, 132],
  hip: [5.6, -1.4, 1]
}, "out"), keyframe(.82, {
  hd: [-8, 14, -3],
  R: [16, 34, 6, 116],
  rw: [10, 0, 0]
}), keyframe(1.3, weightLeft)], {
  hands: "R",
  side: "any",
  touch: [touchWindow(1, .24, .66, hairTarget, .16)]
});
const glassesGesture = createAuthoredGesture("glasses", 1.05, [keyframe(0, weightRight), keyframe(.24, {
  hd: [12, -4, 0],
  R: [64, 26, -10, 122],
  rw: [30, 0, 0],
  rf: [50, 10]
}, "out"), keyframe(.42, {
  hd: [-2, 0, 0],
  sp: [-2, -8, -10]
}, "hit"), keyframe(.62, {
  hd: [-4, 6, 0],
  R: [18, 20, 0, 112],
  rf: [20, -10]
}), keyframe(1.05, weightRight)], {
  hands: "R",
  touch: [touchWindow(1, .22, .44, lipTarget, .16)]
});
const beardGesture = createAuthoredGesture("beard", 1.7, [keyframe(0, weightRight), keyframe(.28, {
  hd: [2, 6, 2],
  sp: [2, -6, -10],
  R: [60, 24, -24, 124],
  rw: [0, 0, 0],
  rf: [30, 16],
  L: [44, 6, -50, 84]
}, "out"), keyframe(.62, {
  hd: [-6, 8, 4]
}), keyframe(.72, {
  hd: [0, 8, 4]
}), keyframe(1.05, {
  hd: [-7, -8, 2],
  sp: [-1, -4, -9]
}), keyframe(1.3, {
  hd: [-4, -4, 0],
  R: [14, 18, -8, 106],
  L: [6, 12, -30, 80]
}), keyframe(1.7, weightRight)], {
  touch: [touchWindow(1, .28, .6, beardTarget), touchWindow(1, .72, 1.08, beardTarget, .09), touchWindow(0, .32, 1.1, wristTarget, .2)]
});
const heartGesture = createAuthoredGesture("heart", 1.45, [keyframe(0, weightLeft), keyframe(.22, {
  R: [46, 30, -50, 112],
  ...closedHands,
  hd: [6, 0, 0],
  sp: [2, 8, 9]
}), keyframe(.36, {
  sp: [-3, 6, 9],
  R: [54, 36, -40, 94]
}), keyframe(.48, {
  sp: [3, 8, 9],
  R: [46, 30, -50, 112]
}), keyframe(.78, {
  hip: [5.6, -1, 1],
  sp: [-8, 4, 10],
  hd: [-22, -4, -4],
  R: [160, 20, 0, 20],
  rw: [40, 0, 0],
  rf: [62, 30],
  rc: [10, 0]
}, "out"), keyframe(1.06, {
  hd: [-24, -4, -4],
  R: [162, 20, 0, 16]
}, "hold"), keyframe(1.45, weightLeft)], {
  hands: "R",
  run: {
    torso: .5
  },
  touch: [touchWindow(1, .2, .26, chestTarget, .14), touchWindow(1, .46, .52, chestTarget, .09)]
});
const clockGesture = createAuthoredGesture("clock", 1.6, [keyframe(0, weightLeft), keyframe(.28, {
  hd: [-18, -20, 2],
  sp: [-4, -4, 10],
  hip: [5.8, -1.4, .6],
  R: [84, 60, 56, 122],
  rw: [90, 0, 0],
  rf: [6, 6],
  rc: [6, 0],
  look: .2
}, "out"), keyframe(.9, {
  hd: [-20, -16, 2]
}, "hold"), keyframe(1.14, {
  hd: [2, 6, 0],
  sp: [2, 8, 10],
  R: [24, 24, 4, 112]
}), keyframe(1.26, {
  hd: [8, 6, 0]
}), keyframe(1.6, weightLeft)], {
  hands: "R",
  side: "any",
  touch: [touchWindow(1, .28, .98, browTarget, .18)]
});
const talkGesture = createAuthoredGesture("talk", 2.1, [keyframe(0, weightLeft), keyframe(.24, {
  hd: [0, 8, 4],
  sp: [6, 6, 8],
  R: [54, 30, 10, 74],
  rw: [-10, 0, 0],
  rf: [10, -20],
  L: [10, 20, 0, 46]
}), keyframe(.44, {
  R: [66, 26, 0, 44],
  hd: [4, 8, 4],
  sp: [9, 8, 8],
  hip: [5, -3, 1.6]
}, "hit"), keyframe(.6, {
  R: [54, 30, 10, 72],
  hd: [-2, 8, 4]
}), keyframe(.76, {
  R: [68, 22, 0, 40],
  hd: [4, 10, 4]
}, "hit"), keyframe(1.02, {
  hip: [-3, -2.6, .6],
  pel: [2, 6, 6],
  sp: [4, -8, -6],
  hd: [0, 6, -6],
  R: [50, 48, 20, 66],
  L: [50, 48, 20, 66],
  ...openHands,
  lw: [-70, -10, 0],
  rw: [-70, -10, 0]
}, "out"), keyframe(1.3, {
  hd: [0, 14, -8],
  lc: [10, 0],
  rc: [10, 0]
}, "hold"), keyframe(1.52, {
  lc: [0, 0],
  rc: [0, 0],
  L: [16, 24, 0, 40],
  R: [70, 6, 0, 30],
  rw: [20, 0, 0],
  rf: [62, 26],
  hd: [-6, 8, 0],
  sp: [2, 6, 0]
}, "hit"), keyframe(1.7, {
  hd: [6, 8, 0]
}), keyframe(2.1, weightRight)], {
  eyes: "mate",
  side: "toward",
  run: {
    torso: .3
  },
  when: value => value.mateDist < 6 ? 1.3 : 0,
  face: "focus"
});
const markGesture = createAuthoredGesture("mark", 1.25, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [2, -4, 2],
  pel: [6, -4, -3],
  sp: [4, -8, 2],
  hd: [-4, 0, 0],
  L: [-4, 26, 0, 50]
}, "hit"), keyframe(.36, {
  hip: [1, -3.4, 1],
  sp: [2, -4, 2]
}), keyframe(.62, {
  hip: [2, -4.2, 2],
  hd: [2, 0, 0],
  sp: [4, -8, 2]
}, "hit"), keyframe(.9, {
  hd: [-4, 10, 0],
  hip: [0, -3, 0]
}), keyframe(1.25, relaxedPose)], {
  hands: "",
  mask: {
    R: 0
  },
  side: "toward",
  eyes: "man",
  aim: {
    k: 1,
    at: "man",
    from: .18,
    to: .86,
    raise: 82,
    beat: .3
  },
  when: value => value.oppDist < 11 ? .8 + value.defend : 0,
  face: "focus"
});
const beckonGesture = createAuthoredGesture("beckon", 1.25, [keyframe(0, relaxedPose), keyframe(.2, {
  hd: [-4, 10, 0],
  sp: [0, -10, 0],
  R: [104, 52, 20, 26],
  rw: [60, 0, 0],
  ...openHands,
  rc: [8, 0]
}, "out"), keyframe(.44, {
  hd: [2, 8, 0],
  sp: [6, 8, 0],
  R: [70, 34, 20, 104],
  rw: [30, 50, 0]
}), keyframe(.62, {
  sp: [0, -8, 0],
  R: [104, 52, 20, 24],
  rw: [60, -10, 0]
}, "out"), keyframe(.86, {
  hd: [2, 8, 0],
  sp: [6, 8, 0],
  R: [66, 32, 20, 108],
  rw: [30, 50, 0],
  rc: [2, 0]
}), keyframe(1.25, relaxedPose)], {
  hands: "R",
  side: "toward",
  eyes: "mate",
  when: value => value.mateDist > 3 && value.mateDist < 14 ? 1 : 0,
  run: {
    torso: .5
  },
  face: "shout"
});
const easyGesture = createAuthoredGesture("easy", 1.5, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, -1.4, 0],
  sp: [-3, 0, 0],
  hd: [-4, 6, 0],
  ...pairedArms([38, 26, -6, 84], [90, -48, 0], [6, -14], [6, 0])
}, "out"), keyframe(.5, {
  hip: [0, -4, 0],
  sp: [4, 0, 0],
  hd: [3, 6, 0],
  ...pairedArms([18, 24, -6, 58], [90, -60, 0], [6, -14], [-2, 0])
}), keyframe(.7, {
  hip: [0, -2.4, 0],
  sp: [0, 0, 0],
  hd: [0, -4, 0],
  ...pairedArms([32, 26, -6, 78], [90, -46, 0], [6, -14], [4, 0])
}), keyframe(.98, {
  hip: [0, -5, 0],
  sp: [6, 0, 0],
  hd: [4, -6, 0],
  ...pairedArms([12, 24, -6, 50], [90, -64, 0], [6, -14], [-4, 0])
}, "out"), keyframe(1.5, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  eyes: "mate",
  run: {
    torso: .4
  },
  when: value => .6 + .8 * value.down
});
const clapGesture = createAuthoredGesture("clap", 1.15, [keyframe(0, relaxedPose), keyframe(.18, {
  hip: [0, -2, 0],
  sp: [0, 0, 0],
  hd: [-4, 0, 0],
  ...pairedArms([52, 48, 0, 56], [0, -10, 0], [6, -10])
}), keyframe(.29, {
  hip: [0, -4, 1],
  sp: [8, 0, 0],
  hd: [4, 0, 0],
  ...pairedArms([56, 0, -30, 60], [0, -10, 0], [6, -4], [0, 6])
}, "hit"), keyframe(.42, {
  hip: [0, -2.6, 0],
  sp: [2, 0, 0],
  ...pairedArms([58, 42, 0, 52], [0, -10, 0], [6, -10])
}), keyframe(.54, {
  hip: [0, -4.6, 1],
  sp: [9, 0, 0],
  hd: [5, 0, 0],
  ...pairedArms([60, 0, -30, 56], [0, -10, 0], [6, -4], [0, 6])
}, "hit"), keyframe(.76, {
  hd: [-6, 8, 0],
  sp: [0, -6, 0],
  R: [66, 24, 0, 66],
  L: [10, 24, 0, 60],
  ...closedHands
}, "out"), keyframe(1.15, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  run: {
    torso: .45
  },
  touch: [.29, .54].flatMap(value => pocketRoutine.map((item, index) => touchWindow(index, value - .01, value + .03, {
    ...item,
    on: "chest",
    at: [[(index ? -1 : 1) * 1.4, -1, 20]]
  }, .07))),
  beats: [.29, .54],
  face: "shout",
  vary: {
    pose: .35
  }
});
const strokeGesture = createAuthoredGesture("stroke", 1.7, [keyframe(0, relaxedPose), keyframe(.26, {
  hip: [0, -9, -2],
  pel: [14, -6, 0],
  sp: [6, -4, 0],
  hd: [-6, 0, 0],
  R: [34, 16, -20, 104],
  L: [40, 16, -20, 96],
  rw: [-10, -30, 0],
  rf: [14, -20],
  lf: [12, -20]
}), keyframe(.56, {
  hip: [.4, 2.2, 1.2],
  pel: [-2, -6, 0],
  sp: [-5, -4, 2],
  hd: [-12, 0, 0],
  R: [142, 14, -10, 26],
  L: [116, 22, 0, 54],
  rw: [0, -40, 0],
  rc: [12, 4]
}, "hit"), keyframe(.64, {
  R: [146, 12, -10, 12],
  rw: [0, 50, 0],
  rf: [34, 0]
}, "out"), keyframe(1.1, {
  hip: [.4, 1, 1],
  L: [90, 30, 0, 50],
  hd: [-10, 0, 0]
}, "hold"), keyframe(1.3, {
  hip: [0, -2.4, 0],
  pel: [2, 0, 0],
  sp: [0, 0, 0],
  hd: [2, 6, 0],
  R: [60, 26, 0, 60],
  L: [30, 24, 0, 50],
  rw: [20, 10, 0],
  rc: [0, 0]
}), keyframe(1.7, relaxedPose)], {
  run: false,
  eyes: "hoop",
  face: "focus",
  steps: [createScriptedStep("L", .02, .18, 7, 2, 8, 3), createScriptedStep("R", .08, .24, -7, 5, -6, 3)]
});
const ghostGesture = createAuthoredGesture("ghost", 1.6, [keyframe(0, relaxedPose), keyframe(.22, {
  hip: [-5, -14, -2],
  pel: [24, 8, 5],
  sp: [14, 10, -4],
  hd: [-20, 0, 0],
  R: [30, 30, 0, 56],
  L: [24, 40, 0, 70],
  rw: [80, 10, 0],
  rf: [8, -20],
  lf: [10, -20]
}, "out"), keyframe(.36, {
  R: [26, 24, 0, 30],
  rw: [84, 40, 0]
}), keyframe(.5, {
  hip: [0, -16, -2],
  pel: [26, 0, 0],
  sp: [14, -4, 0],
  R: [40, 40, 0, 60]
}), keyframe(.62, {
  hip: [4, -16, -2],
  pel: [26, -10, -6],
  sp: [14, -20, 6],
  R: [44, -20, -30, 34],
  rw: [30, 40, 0],
  L: [34, 30, 0, 44],
  lw: [-10, -20, 0]
}, "hit"), keyframe(.84, {
  hip: [7, -13, 0],
  pel: [22, -14, -5],
  sp: [12, -8, 8],
  L: [26, 36, 0, 60],
  lw: [80, 20, 0],
  R: [40, 26, -20, 74],
  rw: [20, 0, 0]
}, "out"), keyframe(1, {
  hip: [6, -11, 0],
  L: [20, 34, 0, 34],
  lw: [84, 40, 0]
}), keyframe(1.2, {
  hip: [2, -4, 0],
  pel: [8, 0, 0],
  sp: [4, 0, 2],
  hd: [-6, 6, 0],
  ...relaxedArms
}), keyframe(1.6, relaxedPose)], {
  run: false,
  side: "any",
  steps: [createScriptedStep("R", 0, .16, -16, -2, -26, 4), createScriptedStep("L", .08, .24, 15, 3, 24, 4), createScriptedStep("L", .56, .76, 21, 6, 20, 5), createScriptedStep("L", 1.14, 1.32, 9, 2, 16, 4), createScriptedStep("R", 1.24, 1.42, -8, -2, -18, 4)],
  face: "focus",
  when: readyWeight
});
const snapGesture = createAuthoredGesture("snap", 1.92, [0, 1, 2, 3].flatMap(value => {
  const value2 = value % 2 ? -1 : 1;
  const value3 = value * .48;
  const options2 = {
    hip: [4.4 * value2, -4.4, 0],
    pel: [4, -6 * value2, -7 * value2],
    sp: [3, 10 * value2, 10 * value2],
    hd: [7, 6 * value2, -5 * value2]
  };
  return [keyframe(value3, {
    hip: [0, -1.6, 0],
    pel: [3, 0, 0],
    sp: [2, 0, 0],
    hd: [-4, 0, 0],
    L: [30, 24, 0, 74],
    R: [30, 24, 0, 74],
    lf: [54, 30],
    rf: [54, 30],
    lw: [40, 0, 0],
    rw: [40, 0, 0]
  }), keyframe(value3 + .2, {
    ...options2,
    ...(value2 > 0 ? {
      R: [44, 30, 10, 58],
      rf: [70, 0],
      rw: [0, -10, 0],
      rc: [6, 0]
    } : {
      L: [44, 30, 10, 58],
      lf: [70, 0],
      lw: [0, -10, 0],
      lc: [6, 0]
    })
  }, "hit")];
}).concat(keyframe(1.92, relaxedPose)), {
  run: {
    torso: .35
  },
  face: "grin",
  when: readyWeight
});
const grooveGesture = createAuthoredGesture("groove", 2.1, [keyframe(0, relaxedPose), keyframe(.22, {
  hip: [6, -7, 0],
  pel: [6, -10, -10],
  sp: [4, 16, 14],
  hd: [2, -10, -8],
  L: [34, 26, -10, 94],
  R: [-8, 28, 0, 50],
  ...closedHands,
  lc: [12, 4],
  rc: [-3, -4]
}, "out"), keyframe(.4, {
  hip: [3, -3, 0]
}), keyframe(.58, {
  hip: [-6, -7, 0],
  pel: [6, 10, 10],
  sp: [4, -16, -14],
  hd: [2, 10, 8],
  R: [34, 26, -10, 94],
  L: [-8, 28, 0, 50],
  rc: [12, 4],
  lc: [-3, -4]
}, "out"), keyframe(.76, {
  hip: [-2, -4, 0]
}), keyframe(.96, {
  hip: [0, -11, 3],
  pel: [-8, 0, 0],
  sp: [14, 0, 0],
  hd: [-6, 0, 0],
  ...pairedArms([40, 40, 0, 90], [20, 0, 0], [70, 20], [8, 0])
}, "out"), keyframe(1.12, {
  hip: [0, -7, -4],
  pel: [18, 0, 0],
  sp: [-8, 0, 0],
  hd: [-4, 0, 0],
  ...pairedArms([10, 34, 0, 80], [20, 0, 0], [70, 20], [0, -8])
}, "out"), keyframe(1.28, {
  hip: [0, -11, 3],
  pel: [-8, 0, 0],
  sp: [14, 0, 0],
  ...pairedArms([40, 40, 0, 90], [20, 0, 0], [70, 20], [8, 0])
}, "out"), keyframe(1.5, {
  hip: [5, -3, 0],
  pel: [0, -30, -8],
  sp: [-4, 40, 10],
  hd: [-8, -14, -4],
  R: [64, 60, 30, 40],
  L: [-20, 40, 0, 40],
  ...openHands,
  rc: [4, 0],
  lc: [0, 0]
}, "out"), keyframe(1.76, {
  hd: [-10, -16, -5]
}, "hold"), keyframe(2.1, {
  ...weightLeft,
  rc: [0, 0],
  lc: [0, 0]
})], {
  run: false,
  side: "any",
  face: "grin",
  when: readyWeight,
  steps: [createScriptedStep("L", .02, .2, 13, 2, 22, 4), createScriptedStep("R", .36, .54, -13, 0, -22, 4), createScriptedStep("R", 1.34, 1.5, -7, -9, -40, 5), createScriptedStep("R", 1.74, 1.94, -8, -3, -18, 4)]
});
const nodGesture = createAuthoredGesture("nod", 1, [keyframe(0, {}), keyframe(.26, {
  hd: [-10, 0, 3],
  sp: [-3, 0, 0],
  lc: [6, 0]
}, "out"), keyframe(.44, {
  hd: [9, 0, 3],
  lc: [0, 0]
}), keyframe(.62, {
  hd: [-5, 0, 3]
}), keyframe(1, {
  hd: [0, 0, 0]
})], {
  hands: "",
  mask: {
    L: 0,
    R: 0,
    hips: 0,
    torso: .4
  },
  eyes: "mate",
  run: {
    torso: .2,
    head: 1
  },
  when: value => value.mateDist < 9 ? .8 : 0
});
const openGesture = createAuthoredGesture("open", 2.3, [keyframe(0, relaxedPose), keyframe(.36, {
  hip: [0, -2, 0],
  sp: [-4, 0, 0],
  hd: [-6, 0, 0],
  ...pairedArms([30, 116, 84, 130], [10, 0, 0], [20, -10], [8, 0])
}, "out"), keyframe(.7, {
  sp: [-12, 4, 3],
  hd: [-14, 8, 0],
  hip: [2, -1, 1.6],
  lc: [14, -4],
  rc: [14, -4]
}), keyframe(1.1, {
  sp: [-3, 4, 3],
  hd: [-2, 8, 0],
  lc: [4, 0],
  rc: [4, 0]
}), keyframe(1.46, {
  sp: [-12, -4, -3],
  hd: [-14, -10, 0],
  hip: [-2, -1, 1.6],
  lc: [14, -4],
  rc: [14, -4]
}), keyframe(1.8, {
  sp: [2, -2, 0],
  hd: [6, -4, 0],
  lc: [2, 0],
  rc: [2, 0]
}), keyframe(2.3, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  run: {
    torso: .6
  },
  touch: bothHands(.38, 1.84, headbandTargets, .26),
  face: "pain",
  when: value => 2.6 * value.tired - .5
});
const kneesGesture = createAuthoredGesture("knees", 2.4, [keyframe(0, relaxedPose), keyframe(.34, {
  hip: [0, -7, -6],
  pel: [34, 0, 2],
  sp: [26, 0, 2],
  hd: [14, 0, 0],
  ...pairedArms([24, 10, 4, 18], [58, -26, 0], [16, 4], [8, 6])
}, "out"), keyframe(.66, {
  sp: [18, 0, 3],
  hd: [8, 0, 0],
  lc: [14, 2],
  rc: [14, 2]
}), keyframe(.98, {
  sp: [29, 0, 2],
  hd: [16, 0, 0],
  lc: [6, 6],
  rc: [6, 6]
}), keyframe(1.3, {
  sp: [18, 0, -2],
  hd: [-14, 14, 0],
  pel: [33, 0, -2],
  lc: [14, 2],
  rc: [14, 2]
}), keyframe(1.62, {
  sp: [28, 0, -2],
  hd: [-10, 4, 0],
  lc: [6, 6],
  rc: [6, 6]
}), keyframe(1.95, {
  sp: [12, 0, 0],
  pel: [16, 0, 0],
  hip: [0, -4, -2],
  hd: [-2, 0, 0],
  ...pairedArms([16, 16, 0, 40])
}), keyframe(2.4, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  run: false,
  ends: .44,
  touch: bothHands(.36, 1.7, kneeTargets, .24),
  face: "pain",
  when: value => 3 * value.tired - .6
});
const archGesture = createAuthoredGesture("arch", 2.2, [keyframe(0, relaxedPose), keyframe(.34, {
  hip: [2, -2, 1],
  pel: [-3, 0, -3],
  sp: [-4, 0, 3],
  hd: [-4, 0, 0],
  ...pairedArms([-22, 42, 8, 92], [-8, -42, 10], [36, -10], [2, -4])
}, "out"), keyframe(.8, {
  hip: [3, -1.4, 3],
  pel: [-8, 0, -4],
  sp: [-13, 0, 4],
  hd: [-22, 6, 0],
  lc: [10, -8],
  rc: [10, -8]
}), keyframe(1.2, {
  hip: [2, -2.4, 1],
  pel: [-2, 0, -3],
  sp: [2, 0, 3],
  hd: [8, 4, 0],
  lc: [0, 0],
  rc: [0, 0]
}), keyframe(1.6, {
  sp: [-4, 0, 2],
  hd: [-2, -14, 0],
  lc: [8, -4],
  rc: [8, -4]
}), keyframe(2.2, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  run: {
    torso: .5
  },
  touch: bothHands(.32, 1.7, highHipTargets, .24),
  face: "pain",
  when: value => .3 + 1.8 * value.tired
});
const faceGesture = createAuthoredGesture("face", 1.4, [keyframe(0, weightRight), keyframe(.26, {
  hd: [6, 0, 0],
  sp: [4, -6, -10],
  R: [70, 26, -10, 124],
  rf: [8, -10],
  rc: [4, 0]
}, "out"), keyframe(.66, {
  hd: [-8, 0, 0],
  sp: [-3, -8, -10]
}), keyframe(.9, {
  hd: [2, -8, 0],
  R: [18, 30, 0, 84],
  rw: [10, 30, 0],
  rf: [4, -20]
}, "whip"), keyframe(1.4, weightRight)], {
  hands: "R",
  side: "any",
  touch: [touchWindow(1, .24, .68, chinTarget, .16)],
  when: tiredWeight,
  run: {
    torso: .5
  }
});
const idleGestures = Object.freeze(Object.defineProperty({
  __proto__: null,
  across: acrossGesture,
  arch: archGesture,
  band: bandGesture,
  beard: beardGesture,
  beckon: beckonGesture,
  blow: blowGesture,
  brow: browGesture,
  calf: calfGesture,
  chew: chewGesture,
  clap: clapGesture,
  clock: clockGesture,
  easy: easyGesture,
  face: faceGesture,
  ghost: ghostGesture,
  glasses: glassesGesture,
  groove: grooveGesture,
  hair: hairGesture,
  headband: headbandGesture,
  heart: heartGesture,
  hitch: hitchGesture,
  hop: hopGesture,
  knees: kneesGesture,
  knuckles: knucklesGesture,
  lace: laceGesture,
  lunge: lungeGesture,
  mark: markGesture,
  neck: neckGesture,
  nod: nodGesture,
  open: openGesture,
  palms: palmsGesture,
  quad: quadGesture,
  reach: reachGesture,
  scuff: scuffGesture,
  shake: shakeGesture,
  shorts: shortsGesture,
  shrug: shrugGesture,
  sleeve: sleeveGesture,
  snap: snapGesture,
  soles: solesGesture,
  squat: squatGesture,
  stamp: stampGesture,
  stroke: strokeGesture,
  talk: talkGesture,
  twist: twistGesture,
  windmill: windmillGesture,
  wipe: wipeGesture
}, Symbol.toStringTag, {
  value: "Module"
}));
const alternateKeys = (time, interval, count, pose, ease = "flow") => Array.from({
  length: count
}, (first, second) => keyframe(time + second * interval, pose(second, second % 2 ? -1 : 1), ease));
const repeatSteps = (x, y, length, w) => Array.from({
  length
}, (first, second) => createScriptedStep(second % 2 ? "L" : "R", x + second * y, x + second * y + y * 1.25, second % 2 ? 8 : -8, 0, second % 2 ? 12 : -12, w, 20));
const splashContacts = [createScriptedStep("L", .5, .84, 13, 2, 22, 12, 24), createScriptedStep("R", .5, .85, -13, 0, -24, 12, 24), createScriptedStep("L", 1.3, 1.46, 9, 2, 16, 4), createScriptedStep("R", 1.42, 1.58, -9, -2, -18, 4)];
const splashGesture = createAuthoredGesture("splash", 1.9, [keyframe(0, relaxedPose), keyframe(.3, {
  hip: [0, -19, -5],
  pel: [36, 0, 0],
  sp: [36, 0, 0],
  hd: [18, 0, 0],
  ...pairedArms([62, 12, -50, 112], [30, 10, 0], [50, 10], [2, 10])
}, "out"), keyframe(.5, {
  hip: [0, -21, -5],
  sp: [38, 0, 0]
}), keyframe(.68, {
  hip: [0, 6, 1],
  pel: [-4, 0, 0],
  sp: [-12, 0, 0],
  hd: [-20, 0, 0],
  ...pairedArms([150, 64, 0, 10], [40, -10, 0], [4, -18], [14, -6])
}, "out"), keyframe(.86, {
  hip: [0, -11, -2],
  pel: [14, 0, 0],
  sp: [10, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([50, 104, 0, 14], [70, -20, 0], [4, -18], [4, 0])
}, "hit"), keyframe(1.1, {
  hip: [0, -5, 0],
  pel: [6, 0, 0],
  sp: [6, 0, 0],
  hd: [8, 20, 0],
  ...pairedArms([20, 62, 0, 30], [60, 0, 0], [8, -14], [0, 0])
}), keyframe(1.24, {
  hd: [6, -22, 0]
}), keyframe(1.38, {
  hd: [2, 14, 0]
}), keyframe(1.9, relaxedPose)], {
  loud: .85,
  face: "shout",
  run: false,
  steps: splashContacts,
  beats: [.86]
});
const bellyGesture = createAuthoredGesture("belly", 1.6, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, -2, 3],
  pel: [-8, 0, 0],
  sp: [-7, 0, 0],
  hd: [-4, 8, 0],
  ...pairedArms([18, 30, -40, 84], [0, 0, 0], [8, -8])
}), ...alternateKeys(.42, .13, 6, (first, second) => ({
  hip: [second * 1.4, -2, 3],
  sp: [-7, second * 5, second * 2],
  L: [18, second > 0 ? 34 : 22, -40, second > 0 ? 92 : 76],
  R: [18, second > 0 ? 22 : 34, -40, second > 0 ? 76 : 92]
})), keyframe(1.24, {
  hd: [-12, -8, 0],
  hip: [0, -1, 3]
}), keyframe(1.6, relaxedPose)], {
  loud: .4,
  face: "grin",
  run: {
    torso: .4
  },
  touch: alternateKeys(.42, .13, 6, () => ({})).map((item, index) => touchWindow(index % 2 ? 0 : 1, item.t - .01, item.t + .02, claspTargets[index % 2 ? 0 : 1], .07))
});
const gogglesGesture = createAuthoredGesture("goggles", 2.3, [keyframe(0, relaxedPose), keyframe(.28, {
  hip: [0, -2, 0],
  sp: [4, 0, 0],
  hd: [10, 0, 0],
  ...pairedArms([54, 62, 30, 128], [0, 0, 0], [30, 14], [8, 2])
}, "out"), keyframe(.46, {
  hd: [2, 0, 0],
  ...pairedArms([58, 60, 30, 122], [0, 0, 0], [30, 14], [6, 2])
}, "hit"), keyframe(.7, {
  ...pairedArms([24, 46, 10, 50], [0, -20, 0], [8, -12], [0, 0]),
  sp: [-2, 0, 0]
}), keyframe(1.08, {
  hip: [0, -14, -6],
  pel: [54, 0, 0],
  sp: [26, 0, 0],
  hd: [-10, 0, 0],
  look: .2,
  ...pairedArms([22, 4, 0, 8], [30, 20, 0], [40, 10], [-2, 6])
}, "out"), keyframe(1.54, {
  hip: [0, -13, -4.6],
  pel: [56, 0, 0]
}, "hold"), keyframe(1.8, {
  hip: [0, -4, 2],
  pel: [10, 0, 0],
  sp: [0, 0, 0],
  hd: [-8, 0, 0],
  look: 1,
  ...pairedArms([60, 14, 0, 14], [40, 0, 0], [8, -8], [4, 6])
}), keyframe(2.3, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  loud: .6,
  face: "focus",
  run: false,
  touch: bothHands(.26, .5, [{
    ...earTargets[0],
    at: [[7.6, 10.4, 4], [7.8, 6.6, 5]]
  }, {
    ...earTargets[1],
    at: [[-7.6, 10.4, 4], [-7.8, 6.6, 5]]
  }], .18)
});
const splitsGesture = createAuthoredGesture("splits", 1.5, [keyframe(0, weightLeft), keyframe(.26, {
  hd: [16, 14, -4],
  sp: [6, 8, 8],
  look: .2,
  L: [52, 24, -52, 96],
  lw: [80, 0, 0],
  lf: [50, 10],
  R: [44, 16, -50, 96],
  rf: [56, 6]
}, "out"), keyframe(.5, {
  rf: [44, 6]
}), keyframe(.58, {
  rf: [58, 6]
}), keyframe(.84, {
  hd: [19, 14, -4]
}, "hold"), keyframe(1, {
  hd: [-4, 0, 0],
  look: 1,
  sp: [-2, 4, 9],
  L: [20, 24, 0, 70],
  R: [16, 20, 0, 60]
}), keyframe(1.5, weightLeft)], {
  side: "R",
  face: "focus",
  run: {
    torso: .4
  },
  touch: [touchWindow(0, .24, .88, crossedTargets[0]), touchWindow(1, .4, .64, crossedTargets[1], .14)]
});
const whistleGesture = createAuthoredGesture("whistle", 1.9, [keyframe(0, relaxedPose), keyframe(.28, {
  hip: [0, -1, 0],
  sp: [-6, 0, 0],
  hd: [-4, 0, 0],
  R: [62, 26, -10, 126],
  rf: [50, 20],
  rc: [6, 0]
}, "out"), keyframe(.5, {
  sp: [10, 0, 0],
  hd: [6, 0, 0],
  hip: [0, -3, 1]
}, "hit"), keyframe(.74, {
  sp: [9, 0, 0]
}), keyframe(1, {
  hip: [3, -2, 0],
  pel: [2, 8, -5],
  sp: [0, 14, 6],
  hd: [-4, 26, 0],
  look: .6,
  L: [14, 96, 0, 6],
  lw: [70, 0, 0],
  lf: [56, 26],
  lc: [6, 0],
  R: [40, 24, 0, 90]
}, "hit"), keyframe(1.4, {
  L: [14, 92, 0, 8]
}, "hold"), keyframe(1.9, {
  ...relaxedPose,
  look: 1,
  lc: [0, 0],
  rc: [0, 0]
})], {
  loud: .4,
  face: "grit",
  touch: [touchWindow(1, .26, .76, mouthTargets[1])]
});
const tallyGesture = createAuthoredGesture("tally", 1.9, [keyframe(0, weightRight), keyframe(.26, {
  hd: [18, 6, 0],
  sp: [8, -4, -9],
  look: .1,
  L: [46, 18, -40, 88],
  lw: [-80, 0, 0],
  lf: [6, -14],
  R: [52, 14, -50, 96],
  rf: [54, 20]
}, "out"), ...alternateKeys(.4, .09, 8, (first, second) => ({
  R: [second > 0 ? 46 : 56, 14, -50, second > 0 ? 88 : 102]
})), keyframe(1.2, {
  R: [54, 0, -56, 88]
}), keyframe(1.34, {
  R: [46, 26, -40, 90],
  hd: [10, 0, 0]
}, "hit"), keyframe(1.54, {
  hd: [-8, 10, 4],
  look: 1,
  sp: [-2, -6, -10],
  R: [40, 40, 10, 60],
  L: [16, 20, 0, 40]
}), keyframe(1.9, weightRight)], {
  loud: .35,
  face: "grin",
  touch: [touchWindow(0, .26, 1.36, {
    on: "chest",
    at: [[5, -5, 17]],
    n: [-.1, -.9, .3],
    f: [-.75, 0, .65],
    e: [1, -.4, 0]
  })],
  run: {
    torso: .4
  }
});
const limboGesture = createAuthoredGesture("limbo", 1.6, [keyframe(0, relaxedPose), keyframe(.2, {
  hip: [0, -8, -2],
  pel: [10, 0, 0],
  sp: [6, 0, 0],
  ...pairedArms([20, 50, 0, 60])
}), keyframe(.5, {
  hip: [0, -25, 5],
  pel: [-26, 0, 0],
  sp: [-16, 0, 0],
  hd: [18, 0, 0],
  ...pairedArms([10, 86, 0, 40], [60, -20, 0], [6, -16], [6, 0])
}, "out"), keyframe(.78, {
  hip: [0, -27, 6],
  sp: [-18, 6, 0],
  hd: [20, 6, 0]
}), keyframe(1.02, {
  hip: [0, -3, 2],
  pel: [4, 0, 0],
  sp: [6, 0, 0],
  hd: [-10, 0, 0],
  ...pairedArms([30, 34, 0, 90], [20, 0, 0], [70, 20], [0, 0])
}, "out"), keyframe(1.6, relaxedPose)], {
  loud: .7,
  face: "grin",
  run: false,
  steps: [createScriptedStep("L", .1, .32, 15, 8, 30, 5), createScriptedStep("R", .24, .46, -15, 9, -30, 5), createScriptedStep("L", .9, 1.08, 8, 3, 16, 5), createScriptedStep("R", 1.04, 1.24, -8, 0, -18, 5)]
});
const cordGesture = createAuthoredGesture("cord", 1.6, [keyframe(0, relaxedPose), keyframe(.28, {
  hip: [-2, .4, .6],
  sp: [-5, 6, -8],
  hd: [-20, -10, 4],
  look: .2,
  R: [168, 14, 0, 14],
  rw: [20, 0, 0],
  rf: [74, 24],
  rc: [16, 0]
}, "out"), keyframe(.46, {
  hip: [-1, -5, 0],
  sp: [4, 2, -3],
  hd: [-12, -8, 2],
  R: [128, 34, 0, 76],
  rc: [4, 0]
}, "hit"), keyframe(.64, {
  hip: [-2, -.6, .6],
  sp: [-4, 6, -7],
  R: [166, 14, 0, 18],
  rc: [15, 0]
}), keyframe(.8, {
  hip: [-1, -5.6, 0],
  sp: [5, 2, -3],
  R: [124, 36, 0, 82],
  rc: [3, 0]
}, "hit"), keyframe(1.14, {
  hd: [0, 8, 0],
  look: 1,
  R: [50, 34, 0, 60],
  hip: [0, -2, 0],
  sp: [0, 0, 0],
  rc: [0, 0]
}), keyframe(1.6, relaxedPose)], {
  hands: "R",
  loud: .5,
  face: "neutral",
  run: {
    torso: .5
  },
  beats: [.46, .8]
});
const boltsGesture = createAuthoredGesture("bolts", 2.5, [keyframe(0, relaxedPose), keyframe(.4, {
  hip: [2, -23, -5],
  pel: [30, 0, 0],
  sp: [26, -6, 0],
  hd: [10, -8, 0],
  look: 0,
  R: [40, 12, 0, 40],
  rw: [0, 0, 0],
  rf: [70, 20],
  L: [48, 26, 0, 40]
}, "out"), ...alternateKeys(.6, .15, 4, (first, second) => ({
  R: [second > 0 ? 34 : 46, 12, 0, second > 0 ? 30 : 74]
}), "hit"), keyframe(1.36, {
  hd: [16, -30, -24],
  sp: [32, -12, -8],
  R: [40, 60, 40, 120],
  rf: [10, -8]
}, "out"), keyframe(1.76, {
  hd: [14, -30, -26]
}, "hold"), keyframe(2, {
  hd: [4, 0, 0],
  hip: [0, -9, -2],
  pel: [18, 0, 0],
  sp: [10, 0, 0],
  look: 1,
  R: [24, 26, 0, 70],
  L: [16, 20, 0, 40]
}), keyframe(2.5, relaxedPose)], {
  run: false,
  ends: .4,
  vary: {
    pose: .4,
    feet: .2
  },
  when: value => value.alert < .1 ? 1.4 : 0,
  touch: [touchWindow(1, 1.34, 1.78, cheekTargets[1], .2)],
  steps: [createScriptedStep("L", .03, .22, 8, 5, 12, 3), withLift(createScriptedStep("R", .08, .38, -7, -20, -8, 5, 16), 58), createScriptedStep("R", 1.86, 2.2, -8, -3, -18, 5, 10), createScriptedStep("L", 2.12, 2.3, 8, 2, 16, 3)]
});
const bladeGesture = createAuthoredGesture("blade", 1.8, [keyframe(0, weightLeft), keyframe(.24, {
  hip: [6.4, -2, 0],
  pel: [6, -10, -8],
  sp: [8, 2, 9],
  hd: [22, -12, 0],
  look: 0,
  R: [20, 16, 0, 30],
  L: [-8, 30, 8, 60]
}), keyframe(.44, {
  hip: [6.6, -3, 0]
}), keyframe(.62, {
  hip: [6.4, -2, 0]
}), keyframe(.8, {
  hip: [6.6, -3, 0],
  hd: [20, -14, -14]
}), keyframe(1.06, {
  hd: [18, -14, -18],
  sp: [10, 0, 6]
}, "hold"), keyframe(1.3, {
  hd: [-4, 4, 0],
  look: 1,
  sp: [-2, 6, 10],
  pel: [2, -8, -9.6]
}), keyframe(1.8, weightLeft)], {
  run: false,
  side: "R",
  steps: [createScriptedStep("R", .1, .34, -9, 13, -14, 5, 4), createScriptedStep("R", .4, .56, -9.5, 15.4, -14, 4, 8), createScriptedStep("R", .62, .78, -9, 13, -14, 4, 8), createScriptedStep("R", 1.24, 1.46, -8, -2, -18, 4)]
});
const signalGesture = createAuthoredGesture("signal", 1.6, [keyframe(0, relaxedPose), keyframe(.26, {
  hip: [0, .6, .4],
  pel: [-2, 0, 0],
  sp: [-6, 0, 0],
  hd: [-6, 0, 0],
  R: [174, 6, 0, 2],
  rw: [0, 0, 0],
  ...openHands,
  rc: [16, 0],
  L: [60, 24, -10, 122],
  lf: [60, 20]
}, "out"), keyframe(.72, {
  sp: [-7, 0, 0]
}, "hold"), keyframe(.92, {
  hip: [0, -5, 3],
  pel: [8, 6, 0],
  sp: [8, 10, 0],
  hd: [-6, 0, 0],
  R: [84, 0, 0, 2],
  rc: [4, 10],
  L: [-10, 24, 0, 60]
}, "hit"), keyframe(1.2, {
  hip: [0, -4.4, 3]
}, "hold"), keyframe(1.6, {
  ...relaxedPose,
  rc: [0, 0]
})], {
  loud: .6,
  face: "grin",
  run: {
    torso: .5
  },
  touch: [touchWindow(0, .26, .7, mouthTargets[0])],
  beats: [.92],
  steps: [createScriptedStep("L", .72, .92, 7, 14, 6, 5), createScriptedStep("L", 1.3, 1.48, 9, 2, 16, 4)]
});
const dialGesture = createAuthoredGesture("dial", 2.5, [keyframe(0, relaxedPose), keyframe(.3, {
  hip: [2, -3, 0],
  sp: [2, 4, 8],
  hd: [0, -6, -14],
  look: .2,
  L: [120, 82, 0, 10],
  lf: [54, 24],
  lc: [12, 0],
  R: [60, 82, 44, 130],
  rf: [40, 20]
}, "out"), keyframe(.7, {
  hip: [-3, -4, 0],
  pel: [3, 0, 5],
  sp: [2, -6, -14],
  hd: [4, 4, 6],
  L: [146, 60, 0, 6],
  rw: [60, 0, 0]
}), keyframe(1.1, {
  hip: [4, -6, 0],
  pel: [3, 0, -6],
  sp: [4, 10, 20],
  hd: [4, -8, -16],
  L: [96, 104, 0, 6],
  rw: [-20, 0, 0]
}), keyframe(1.45, {
  hip: [0, -2, 0],
  pel: [2, 0, 0],
  sp: [0, 0, 4],
  hd: [-4, 0, -10],
  L: [136, 74, 0, 6],
  rw: [50, 0, 0]
}, "hit"), ...alternateKeys(1.6, .17, 3, (first, second) => ({
  hd: [second > 0 ? 9 : -5, 0, -8],
  hip: [0, second > 0 ? -4 : -1.6, 0]
})), keyframe(2.5, {
  ...relaxedPose,
  look: 1,
  lc: [0, 0]
})], {
  loud: .5,
  face: "grin",
  run: {
    torso: .7
  },
  touch: [touchWindow(1, .3, 1.94, {
    ...cheekTargets[1],
    at: [[-9, 5, 0]]
  })]
});
const edgeGesture = createAuthoredGesture("edge", 2.5, [keyframe(0, relaxedPose), keyframe(.34, {
  hip: [0, -4, 2],
  pel: [4, 0, 0],
  sp: [2, 0, 0],
  hd: [12, 0, 0],
  look: .2,
  ...pairedArms([8, 88, 0, 8], [70, 0, 0], [6, -14], [4, 0])
}, "out"), keyframe(.72, {
  hip: [2.6, -6, 2],
  pel: [6, 4, 9],
  sp: [2, 0, -22],
  hd: [8, 0, 14],
  L: [10, 56, 0, 20],
  R: [10, 122, 0, 6]
}), keyframe(.98, {
  hip: [-3, -8, 2],
  pel: [8, -4, -10],
  sp: [2, 0, 26],
  hd: [8, 0, -16],
  L: [10, 130, 0, 6],
  R: [10, 50, 0, 24]
}), keyframe(1.26, {
  hip: [1.4, -6, 2],
  pel: [5, 0, 4],
  sp: [0, 0, -9],
  hd: [4, 0, 6],
  L: [8, 80, 0, 10],
  R: [8, 98, 0, 8]
}), keyframe(1.56, {
  hip: [0, -3, 2],
  pel: [3, 0, 0],
  sp: [-2, 0, 0],
  hd: [0, 0, 0],
  ...pairedArms([8, 88, 0, 8], [70, 0, 0], [6, -14], [4, 0])
}, "out"), keyframe(1.86, {
  hd: [-4, 6, 0],
  look: 1
}), keyframe(2.5, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  loud: .55,
  face: "focus",
  run: false,
  side: "any",
  ends: .5,
  steps: [createScriptedStep("R", .1, .34, 0, 13, 0, 7, 10), createScriptedStep("L", .3, .5, 1, -6, 6, 3), createScriptedStep("L", 1.84, 2.12, 8, 2, 16, 4), createScriptedStep("R", 2.06, 2.3, -8, -2, -18, 4)]
});
const phonesGesture = createAuthoredGesture("phones", 2.3, [keyframe(0, weightLeft), keyframe(.28, {
  hd: [10, -8, -16],
  sp: [6, 0, 12],
  look: 0,
  R: [54, 78, 40, 128],
  rf: [16, -4],
  L: [38, 26, -10, 74],
  lw: [60, 0, 0],
  lf: [44, 20]
}, "out"), ...alternateKeys(.52, .24, 6, (first, second) => ({
  hd: [second > 0 ? 18 : 2, -8 - first, -16],
  hip: [5 + second * .8, second > 0 ? -4 : -1.6, 0],
  sp: [second > 0 ? 9 : 4, 0, 12],
  L: [38 - first * 3, 26, -10, 74 - first * 7]
})), keyframe(2.3, {
  ...weightLeft,
  look: 1
})], {
  loud: .4,
  face: "smug",
  side: "any",
  touch: [touchWindow(1, .28, 1.86, cheekTargets[1])],
  run: {
    torso: .5
  }
});
const surfGesture = createAuthoredGesture("surf", 2.6, [keyframe(0, relaxedPose), keyframe(.34, {
  hip: [0, -14, 0],
  pel: [16, -52, 0],
  sp: [10, 10, 0],
  hd: [-6, 34, 0],
  look: .4,
  L: [40, 76, 0, 20],
  R: [-10, 84, 0, 30],
  ...openHands,
  lw: [70, -10, 0],
  rw: [70, -20, 0]
}, "out"), keyframe(.86, {
  hip: [3, -19, 3],
  pel: [20, -60, -6],
  sp: [16, 16, 8],
  hd: [-8, 36, 0],
  L: [56, 60, 0, 10],
  R: [-20, 116, 0, 20]
}), keyframe(1.36, {
  hip: [-3, -13, -3],
  pel: [6, -48, 6],
  sp: [-6, 4, -8],
  hd: [-4, 30, 0],
  L: [30, 100, 0, 30],
  R: [10, 60, 0, 16]
}), keyframe(1.8, {
  hip: [2, -18, 2],
  pel: [18, -58, -4],
  sp: [12, 14, 6],
  L: [60, 50, 0, 10],
  R: [-20, 100, 0, 30]
}), keyframe(2.12, {
  hip: [0, -4, 0],
  pel: [3, -8, 0],
  sp: [0, 0, 0],
  hd: [-6, 8, 0],
  look: 1,
  ...relaxedArms
}), keyframe(2.6, relaxedPose)], {
  loud: .65,
  face: "grin",
  run: false,
  side: "any",
  ends: .4,
  steps: [createScriptedStep("L", .06, .3, 5, 22, -42, 5), createScriptedStep("R", .2, .44, -5, -18, -68, 5), createScriptedStep("L", 1.96, 2.16, 8, 3, 16, 5), createScriptedStep("R", 2.12, 2.34, -8, -2, -18, 5)]
});
const barGesture = createAuthoredGesture("bar", 2.3, [keyframe(0, relaxedPose), keyframe(.28, {
  hip: [0, -5, 0],
  pel: [6, 0, 0],
  sp: [6, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([70, 58, -50, 76], [80, 0, 0], [80, 28], [4, 4])
}, "out"), ...alternateKeys(.42, .07, 9, (first, second) => ({
  hd: [2 + first, second * 3, 0],
  hip: [second * .5, -5 - first * .6, 0],
  ...pairedArms([70 - first, 58 - first * 2, -50, 76 + first * 2 + second * 5], [80, 0, 0], [80, 28], [6 + first * .6, 4])
})), keyframe(1.18, {
  hip: [0, -11, 0],
  pel: [10, 0, 0],
  sp: [14, 0, 0],
  hd: [10, 0, 0],
  ...pairedArms([56, 14, -60, 104], [60, 20, 0], [80, 28], [8, 10])
}, "hit"), keyframe(1.44, {
  hip: [0, -1, 2],
  pel: [-4, 0, 0],
  sp: [-10, 0, 0],
  hd: [-10, 0, 0],
  ...pairedArms([112, 30, -40, 62], [60, 10, 0], [80, 28], [10, 0])
}, "out"), keyframe(1.8, {
  sp: [-10, 8, 0],
  hd: [-8, 14, 0]
}), keyframe(2.3, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  loud: .85,
  face: "grit",
  run: {
    torso: .5
  },
  beats: [1.18]
});
const twirlGesture = createAuthoredGesture("twirl", 1.6, [keyframe(0, weightLeft), keyframe(.28, {
  hd: [-8, -10, 6],
  sp: [-5, 4, 12],
  look: .4,
  R: [60, 34, -6, 124],
  rw: [20, 0, 0],
  rf: [50, 26],
  L: [-20, 42, 8, 92],
  lw: [-8, -40, 10],
  lf: [36, -10]
}, "out"), ...alternateKeys(.42, .14, 4, (first, second) => ({
  rw: [second > 0 ? -30 : 50, 0, 0],
  hd: [-9, -10 + second * 3, 6]
})), keyframe(1.12, {
  hd: [-14, 12, -4],
  look: 1,
  R: [56, 56, 20, 100],
  rf: [10, -14]
}, "out"), keyframe(1.6, weightLeft)], {
  face: "smug",
  touch: [touchWindow(1, .28, .98, {
    on: "head",
    at: [[-3.2, 1.8, 9.6], [-5, 3, 8.8]],
    n: [-.4, -.05, .9],
    f: [.35, .92, 0],
    e: [-.8, -.65, .2]
  }), touchWindow(0, .3, 1.1, highHipTargets[0])],
  run: {
    torso: .4
  }
});
const flippersGesture = createAuthoredGesture("flippers", 1.9, [keyframe(0, relaxedPose), keyframe(.22, {
  hip: [0, -8, -3],
  pel: [16, 0, 0],
  sp: [10, 0, 0],
  hd: [10, 0, 0],
  look: 0,
  ...pairedArms([34, 30, -16, 62], [0, 0, 0], [20, 0], [2, 4])
}, "out"), ...alternateKeys(.36, .12, 7, (first, second) => ({
  hip: [second * 3.4, -8, -2],
  pel: [16, second * 6, -second * 5],
  sp: [10, -second * 5, second * 8],
  hd: [10, second * 8, 0],
  lf: [second > 0 ? 60 : 10, 0],
  rf: [second > 0 ? 10 : 60, 0],
  L: [34, 30, -16, second > 0 ? 52 : 66],
  R: [34, 30, -16, second > 0 ? 66 : 52]
})), keyframe(1.26, {
  hip: [0, -9, 7],
  pel: [2, 0, 0],
  sp: [10, 0, 0],
  hd: [6, 0, 0],
  ...pairedArms([50, 26, -16, 40], [0, 0, 0], [40, 10], [2, 8])
}, "hit"), keyframe(1.48, {
  hip: [0, -1, 0],
  pel: [0, 0, 0],
  sp: [-8, 0, 0],
  hd: [-14, 0, 0],
  look: 1,
  ...pairedArms([140, 40, 0, 50], [0, 0, 0], [78, 26], [12, 0])
}, "out"), keyframe(1.9, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  loud: .6,
  face: "grit",
  run: false,
  beats: [1.26],
  steps: [createScriptedStep("L", .04, .22, 12, 4, 20, 4), createScriptedStep("R", .12, .3, -12, -6, -20, 4), createScriptedStep("L", 1.5, 1.66, 9, 2, 16, 4), createScriptedStep("R", 1.62, 1.8, -9, -2, -18, 4)]
});
const tugGesture = createAuthoredGesture("tug", 2.2, [keyframe(0, relaxedPose), keyframe(.28, {
  hip: [0, -4, -3],
  pel: [-4, -10, 0],
  sp: [-8, -8, 0],
  hd: [-26, 0, 0],
  look: 0,
  L: [124, 24, 0, 40],
  lf: [60, 26],
  R: [92, 20, 0, 50],
  rf: [60, 26],
  lc: [8, 0]
}, "out"), keyframe(.44, {
  hip: [0, -8, -5],
  R: [20, 26, 0, 92],
  sp: [-4, -20, 0]
}, "hit"), keyframe(.64, {
  hip: [0, -4, -3],
  R: [96, 20, 0, 44],
  sp: [-9, -6, 0],
  hd: [-28, 6, 0]
}), keyframe(.8, {
  hip: [0, -8, -5],
  R: [14, 28, 0, 96],
  sp: [-4, -22, 0]
}, "hit"), keyframe(1.04, {
  hip: [2, -3, -4],
  R: [80, 26, 0, 40],
  sp: [-12, 0, 6],
  hd: [-30, 14, 0],
  L: [140, 40, 0, 20]
}), keyframe(1.36, {
  hip: [-2, -4, -4],
  sp: [-10, -8, -6],
  hd: [-28, -10, 0],
  L: [120, 10, 0, 34]
}), keyframe(1.7, {
  hip: [0, -2, 0],
  pel: [2, 0, 0],
  sp: [0, 0, 0],
  hd: [-8, 0, 0],
  look: 1,
  ...relaxedArms
}), keyframe(2.2, relaxedPose)], {
  loud: .45,
  face: "grin",
  eyes: "sky",
  run: {
    torso: .5
  },
  steps: [createScriptedStep("R", .1, .32, -10, -12, -22, 4), createScriptedStep("L", .66, .84, 9, -8, 10, 4), createScriptedStep("L", 1.6, 1.8, 8, 2, 16, 4), createScriptedStep("R", 1.76, 1.96, -8, -3, -18, 4)]
});
const stairsGesture = createAuthoredGesture("stairs", 1.7, [keyframe(0, relaxedPose), ...alternateKeys(.14, .2, 5, (first, second) => ({
  hip: [second * 2.4, -2.6 + first % 2 * .6, 1],
  pel: [8, -second * 8, -second * 4],
  sp: [6, second * 14, second * 4],
  hd: [-4, 0, 0],
  L: second > 0 ? [58, 14, 0, 96] : [-34, 18, 0, 92],
  R: second > 0 ? [-34, 18, 0, 92] : [58, 14, 0, 96],
  ...closedHands
})), keyframe(1.24, {
  hip: [0, -2, 0],
  pel: [1, 0, 0],
  sp: [-5, 0, 0],
  hd: [-8, 0, 0],
  ...pairedArms([-16, 40, 8, 90], [-8, -40, 10], [36, -10], [6, -6])
}, "out"), keyframe(1.7, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  loud: .6,
  face: "grit",
  run: false,
  steps: repeatSteps(.06, .2, 5, 12),
  when: value => 1.2 - value.tired,
  vary: {
    pose: .5,
    feet: 0
  }
});
const drumGesture = createAuthoredGesture("drum", 1.95, [keyframe(0, relaxedPose), keyframe(.16, {
  hip: [0, -6, -1],
  pel: [12, 0, 0],
  sp: [10, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([54, 24, -16, 88], [60, -20, 0], [54, 20])
}), ...alternateKeys(.28, .115, 9, (first, second) => ({
  hip: [second * 2.2, -7 + (first % 4 ? 0 : -2), -1],
  sp: [11, second * 7, second * 4],
  hd: [first % 2 ? -2 : 9, second * 6, 0],
  L: [second > 0 ? 36 : 62, 24, -16, second > 0 ? 56 : 98],
  R: [second > 0 ? 62 : 36, 24, -16, second > 0 ? 98 : 56]
})), keyframe(1.34, {
  hip: [0, -10, -1],
  sp: [16, 0, 0],
  hd: [10, 0, 0],
  ...pairedArms([66, 40, -10, 110], [30, 0, 0], [60, 20], [8, 0])
}), keyframe(1.5, {
  hip: [0, -4, 1],
  sp: [-6, -10, 0],
  hd: [-12, -12, 0],
  R: [98, 74, 10, 20],
  L: [40, 60, 10, 50],
  rc: [8, 0]
}, "hit"), keyframe(1.95, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  loud: .65,
  face: "shout",
  run: {
    torso: .6
  },
  beats: [1.5]
});
const crankArm = value => [66 + Math.sin(value) * 22, 40 + Math.cos(value) * 14, 10, 96 - Math.sin(value) * 26];
const crankGesture = createAuthoredGesture("crank", 2.4, [keyframe(0, relaxedPose), keyframe(.3, {
  hip: [0, -5, -1],
  pel: [6, -20, 0],
  sp: [8, -14, 4],
  hd: [2, -6, 6],
  look: 0,
  L: [70, 16, -20, 124],
  lf: [56, -4],
  lc: [6, 4],
  R: crankArm(0),
  rf: [70, 24]
}, "out"), ...alternateKeys(.42, .12, 13, value => ({
  R: crankArm((value + 1) * 1.5708),
  pel: [6, -20 + value * 3.4, 0],
  sp: [8, -14 + value * 2.4, 4 - value * .6],
  hd: [2, -6 + value, 6 - value * .6]
})), keyframe(2, {
  hd: [-6, 8, 0],
  look: 1,
  sp: [-2, 6, 0],
  L: [40, 40, 0, 90],
  R: [30, 30, 0, 70]
}), keyframe(2.4, {
  ...relaxedPose,
  lc: [0, 0]
})], {
  loud: .4,
  face: "focus",
  run: {
    torso: .5
  },
  touch: [touchWindow(0, .3, 1.9, {
    on: "head",
    at: [[3.4, 6.4, 10.6]],
    n: [.3, 0, .95],
    f: [-.4, .9, .1],
    e: [.8, -.6, .2]
  })],
  vary: {
    pose: .3
  }
});
const dipGesture = createAuthoredGesture("dip", 1.9, [keyframe(0, weightLeft), keyframe(.3, {
  hip: [4, -3, 0],
  sp: [2, 14, 10],
  hd: [-6, 24, 0],
  look: 0,
  R: [10, 46, 0, 20],
  rw: [40, 20, 0],
  rf: [26, 0]
}, "out"), keyframe(.46, {
  R: [8, 58, 0, 8],
  rw: [10, 0, 0],
  rf: [58, 10],
  sp: [4, -10, -2]
}, "hit"), keyframe(.74, {
  sp: [2, 8, 9],
  hd: [10, -10, -6],
  R: [58, 20, -20, 104],
  rw: [-30, 0, 0]
}, "out"), keyframe(1.04, {
  rw: [10, 0, 0],
  hd: [12, -10, -8]
}), keyframe(1.26, {
  hd: [-6, 14, 0],
  look: 1,
  R: [96, 60, 40, 126],
  rf: [8, -16],
  rw: [0, -40, 0]
}, "whip"), keyframe(1.9, weightLeft)], {
  hands: "R",
  loud: .35,
  side: "any",
  face: "smug",
  run: {
    torso: .5
  }
});
const hornGesture = createAuthoredGesture("horn", 2.2, [keyframe(0, relaxedPose), keyframe(.28, {
  hip: [0, -5, -2],
  pel: [0, 0, 0],
  sp: [-4, 0, 4],
  hd: [-2, 0, 0],
  L: [60, 30, -30, 66],
  lw: [60, 0, 0],
  lf: [64, 20],
  R: [22, 34, 0, 60],
  rf: [66, 20]
}, "out"), keyframe(.46, {
  R: [46, 30, 0, 44],
  sp: [2, 6, 4],
  L: [66, 40, -30, 58]
}, "hit"), keyframe(.7, {
  R: [2, 34, 0, 78],
  sp: [-4, -8, 4],
  L: [54, 16, -30, 72]
}, "hit"), keyframe(1.02, {
  hd: [-10, -8, 0],
  sp: [-5, 4, -6],
  R: [158, 26, 0, 24],
  rc: [14, 0]
}, "out"), keyframe(1.18, {
  R: [128, 38, 0, 68],
  hip: [0, -7, -2],
  rc: [4, 0]
}, "hit"), keyframe(1.56, {
  R: [126, 38, 0, 70],
  hd: [-14, -8, 0]
}, "hold"), keyframe(2.2, {
  ...relaxedPose,
  rc: [0, 0]
})], {
  loud: .55,
  face: "grin",
  side: "R",
  run: {
    torso: .4
  },
  beats: [1.18]
});
const knitGesture = createAuthoredGesture("knit", 2.6, [keyframe(0, weightRight), keyframe(.3, {
  hd: [22, 4, 0],
  sp: [10, -4, -8],
  look: 0,
  ...pairedArms([34, 22, -44, 86], [40, 10, 0], [66, 20], [0, 4])
}, "out"), ...alternateKeys(.44, .095, 12, (first, second) => ({
  L: [34 + second * 5, 22, -44, 86 - second * 7],
  R: [34 - second * 5, 22, -44, 86 + second * 7],
  lw: [40 + second * 24, 10, 0],
  rw: [40 - second * 24, 10, 0]
})), keyframe(1.86, {
  hd: [4, 6, 6],
  sp: [-2, -6, -10],
  ...pairedArms([72, 30, -20, 70], [70, 0, 0], [60, 24], [4, 0])
}, "out"), keyframe(2.14, {
  hd: [6, 6, 10]
}, "hold"), keyframe(2.6, {
  ...weightRight,
  lc: [0, 0],
  rc: [0, 0]
})], {
  face: "smug",
  run: {
    torso: .3
  }
});
const heaveGesture = createAuthoredGesture("heave", 2.3, [keyframe(0, relaxedPose), keyframe(.4, {
  hip: [0, -22, -7],
  pel: [40, 0, 0],
  sp: [20, 0, 0],
  hd: [-12, 0, 0],
  ...pairedArms([36, 20, -10, 20], [10, 20, 0], [30, 0], [0, 6])
}, "out"), keyframe(.6, {
  hip: [0, -23, -7]
}), keyframe(.92, {
  hip: [2, -8, 0],
  pel: [8, 0, -4],
  sp: [-4, 6, 8],
  hd: [-2, 0, -8],
  ...pairedArms([70, 26, -20, 80], [0, 20, 0], [30, 0], [6, 4])
}, "hit"), keyframe(1.24, {
  hip: [3, -4, 1],
  pel: [2, -6, -6],
  sp: [-6, 10, 12],
  hd: [0, 6, -16],
  R: [128, 40, 0, 96],
  L: [100, 10, -30, 80],
  rc: [10, 0]
}, "out"), keyframe(1.5, {
  hip: [2, -6, 1]
}, "hit"), keyframe(1.76, {
  hip: [0, -2, 0],
  sp: [2, 0, 0],
  hd: [-4, 0, 0],
  ...pairedArms([34, 24, -30, 84], [20, 0, 0], [10, -6], [0, 0])
}), keyframe(2.3, relaxedPose)], {
  loud: .8,
  face: "grit",
  run: false,
  side: "any",
  ends: .36,
  touch: bothHands(1.8, 1.98, pocketRoutine, .12),
  steps: [createScriptedStep("L", .08, .32, 14, 2, 26, 4), createScriptedStep("R", .2, .44, -14, 0, -26, 4), createScriptedStep("L", 1.66, 1.86, 9, 2, 16, 4), createScriptedStep("R", 1.8, 2, -9, -2, -18, 4)]
});
const frostGesture = createAuthoredGesture("frost", 2.4, [keyframe(0, relaxedPose), keyframe(.5, {
  hip: [3, -27, -5],
  pel: [32, -8, 0],
  sp: [32, -14, -6],
  hd: [-10, 10, 0],
  R: [34, 8, 0, 4],
  rw: [40, 0, 0],
  rf: [20, 0],
  L: [40, 26, 0, 60]
}, "out"), keyframe(.84, {
  hip: [3, -27.6, -5],
  sp: [33, -8, -4],
  R: [36, -4, 0, 4],
  hd: [-14, 6, 0]
}), keyframe(1.34, {
  hip: [0, -4, 0],
  pel: [3, 0, 0],
  sp: [4, 0, 0],
  hd: [10, 0, 0],
  R: [62, 16, -20, 106],
  rw: [-70, 0, 0],
  rf: [14, -8],
  L: [2, 14, 0, 22]
}, "out"), keyframe(1.56, {
  hd: [2, 0, 0],
  sp: [-3, 0, 0]
}), keyframe(1.74, {
  hd: [12, 0, 0],
  sp: [6, 0, 0]
}, "hit"), keyframe(1.94, {
  hd: [-4, 6, 0],
  R: [40, 30, 0, 80],
  rf: [4, -16]
}), keyframe(2.4, relaxedPose)], {
  loud: .4,
  face: "smug",
  run: false,
  ends: .36,
  vary: {
    pose: .4,
    feet: .2
  },
  steps: [createScriptedStep("L", .04, .24, 8, 5, 10, 3), withLift(createScriptedStep("R", .1, .42, -7, -20, -8, 5, 16), 60), createScriptedStep("R", .92, 1.26, -8, -3, -18, 5, 10), createScriptedStep("L", 1.18, 1.36, 8, 2, 16, 3)]
});
const muteGesture = createAuthoredGesture("mute", 1.7, [keyframe(0, weightLeft), keyframe(.3, {
  hd: [4, 6, -4],
  sp: [4, 4, 10],
  R: [64, 26, -10, 124],
  rw: [0, 0, 0],
  rf: [56, 10]
}, "out"), keyframe(.72, {
  hd: [2, -14, -4]
}, "hold"), keyframe(.94, {
  R: [84, 40, 10, 30],
  rw: [30, -10, 0],
  rf: [4, -18],
  sp: [0, -6, 6],
  hd: [-4, 0, 0],
  rc: [4, 6]
}, "out"), keyframe(1.1, {
  R: [78, 36, 10, 46],
  rf: [80, 30],
  rc: [0, 0]
}, "hit"), keyframe(1.7, weightLeft)], {
  hands: "R",
  side: "any",
  loud: .4,
  face: "smug",
  run: {
    torso: .4
  },
  touch: [touchWindow(1, .3, .76, {
    ...mouthTargets[1],
    at: [[-1.6, .8, 10.8]]
  })]
});
const noteGesture = createAuthoredGesture("note", 2.2, [keyframe(0, relaxedPose), keyframe(.3, {
  hd: [20, 6, 0],
  sp: [6, 2, 0],
  look: 0,
  L: [44, 16, -44, 90],
  lw: [-80, 0, 0],
  lf: [6, -10],
  R: [50, 12, -52, 98],
  rf: [58, 24]
}, "out"), ...alternateKeys(.46, .085, 9, (first, second) => ({
  R: [50 + second * 3, 18 - first * 2, -52, 98 - second * 4],
  hd: [20, 8 - first * .6, 0]
})), keyframe(1.4, {
  hd: [-10, 0, 0],
  sp: [-1, 0, 0],
  look: .8
}), keyframe(1.62, {
  hd: [-8, 8, 0]
}), keyframe(1.76, {
  hd: [-8, -6, 0],
  L: [40, 10, -50, 92],
  R: [40, 10, -50, 92],
  rf: [10, -8]
}, "hit"), keyframe(2.2, {
  ...relaxedPose,
  look: 1
})], {
  face: "focus",
  eyes: "hoop",
  run: {
    torso: .3
  },
  touch: [touchWindow(0, .3, 1.36, {
    on: "chest",
    at: [[4, -5, 17]],
    n: [-.1, -.9, .3],
    f: [-.75, 0, .65],
    e: [1, -.4, 0]
  })]
});
const noodlesGesture = createAuthoredGesture("noodles", 2.2, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, -4, 0],
  sp: [6, 0, 0],
  hd: [2, 0, 0],
  ...pairedArms([62, 6, -30, 74], [40, 0, 0], [60, 24], [2, 4])
}), keyframe(.48, {
  hip: [0, -7, -1],
  sp: [0, 0, 0],
  ...pairedArms([46, 90, 0, 16], [60, 0, 0], [60, 24], [6, 0])
}, "out"), keyframe(.72, {
  hip: [2, -4, 0],
  sp: [6, 12, 4],
  ...pairedArms([70, 4, -30, 78], [40, 0, 0], [60, 24], [2, 4])
}), keyframe(.96, {
  hip: [0, -8, -1],
  sp: [-2, -8, 0],
  hd: [-6, 0, 0],
  ...pairedArms([54, 98, 0, 10], [60, 0, 0], [60, 24], [8, 0])
}, "out"), keyframe(1.2, {
  hip: [0, 0, 1],
  sp: [-6, 0, 0],
  ...pairedArms([116, 20, -20, 70], [40, 0, 0], [60, 24], [10, 0])
}), keyframe(1.38, {
  hip: [0, -11, -1],
  pel: [16, 0, 0],
  sp: [18, 0, 0],
  hd: [6, 0, 0],
  ...pairedArms([42, 20, -20, 40], [70, 10, 0], [50, 20], [-2, 6])
}, "hit"), keyframe(1.7, {
  hip: [0, -3, 0],
  pel: [3, 0, 0],
  sp: [0, 0, 0],
  hd: [-6, 8, 0],
  ...pairedArms([34, 40, 0, 76], [-40, 0, 0], [10, -14], [0, 0])
}, "out"), keyframe(2.2, relaxedPose)], {
  loud: .65,
  face: "grin",
  run: {
    torso: .5
  },
  beats: [1.38]
});
const stirGesture = createAuthoredGesture("stir", 2.7, [keyframe(0, relaxedPose), keyframe(.24, {
  hip: [0, -5, 0],
  pel: [8, 0, 0],
  sp: [12, 0, 0],
  hd: [12, 0, 0],
  look: 0,
  ...pairedArms([44, 12, -30, 64], [40, 0, 0], [72, 24], [0, 6])
}), ...alternateKeys(.4, .15, 8, value => {
  const value2 = value * 1.5708;
  const sine = Math.sin(value2);
  const cosine = Math.cos(value2);
  return {
    hip: [sine * 3, -6 - cosine, cosine * 1.4],
    pel: [8 + cosine * 4, sine * 9, -sine * 3],
    sp: [12 + cosine * 6, sine * 14, 0],
    hd: [12, -sine * 8, 0],
    L: [44 + cosine * 12, 12 + sine * 14, -30, 64 - cosine * 16],
    R: [44 + cosine * 12, 12 - sine * 14, -30, 64 - cosine * 16]
  };
}), keyframe(1.72, {
  hip: [0, -1, 0],
  pel: [0, 0, 0],
  sp: [-2, 0, 0],
  hd: [2, -6, -6],
  R: [66, 26, -10, 122],
  rf: [58, 24],
  L: [40, 14, -30, 96],
  lf: [10, -8]
}, "out"), keyframe(1.96, {
  hd: [-8, 0, 6]
}), keyframe(2.16, {
  hd: [-14, 0, 6],
  sp: [-8, 0, 0],
  R: [74, 46, 20, 60],
  rf: [2, -20],
  rw: [0, -30, 0],
  rc: [6, 0]
}, "whip"), keyframe(2.7, {
  ...relaxedPose,
  look: 1,
  rc: [0, 0]
})], {
  loud: .55,
  face: "grin",
  run: {
    torso: .4
  },
  touch: [touchWindow(1, 1.7, 1.98, mouthTargets[1])],
  ends: .4
});
const pourGesture = createAuthoredGesture("pour", 2.6, [keyframe(0, weightLeft), keyframe(.34, {
  hip: [4, -3, 0],
  sp: [4, 6, 8],
  hd: [12, 8, -8],
  look: 0,
  R: [70, 24, -10, 90],
  rw: [0, 0, 0],
  rf: [62, 20],
  L: [34, 14, -30, 78],
  lw: [-10, 0, 0],
  lf: [44, 10]
}, "out"), keyframe(.86, {
  hip: [5.4, -1, .6],
  sp: [-5, 4, 14],
  hd: [6, 10, -12],
  R: [146, 40, 0, 48],
  rw: [50, 0, 0],
  rc: [14, 0],
  L: [22, 16, -20, 62]
}), keyframe(1.2, {
  hd: [10, 10, -12],
  rw: [64, 10, 0]
}, "hold"), keyframe(1.5, {
  R: [70, 30, 0, 80],
  rw: [10, 0, 0],
  rc: [2, 0],
  sp: [2, 2, 9],
  L: [44, 14, -30, 96]
}), keyframe(1.84, {
  hd: [2, 6, 0],
  sp: [-1, 0, 8],
  L: [62, 24, -20, 124],
  R: [10, 20, 0, 60]
}, "out"), keyframe(2.08, {
  hd: [-12, 4, 0],
  L: [70, 28, -20, 124]
}), keyframe(2.6, {
  ...weightLeft,
  look: 1,
  rc: [0, 0]
})], {
  loud: .45,
  face: "smug",
  run: {
    torso: .4
  },
  ends: .4
});
const smellGesture = createAuthoredGesture("smell", 2.5, [keyframe(0, relaxedPose), keyframe(.42, {
  hip: [-3, -9, -3],
  pel: [22, 14, 4],
  sp: [20, 18, -4],
  hd: [10, 14, 0],
  look: 0,
  R: [54, -6, -30, 26],
  rw: [0, 10, 0],
  rf: [50, 24],
  L: [-6, 24, 0, 50]
}, "out"), keyframe(.62, {
  R: [52, -6, -30, 32],
  rf: [58, 28]
}), keyframe(1, {
  hip: [0, -2, 0],
  pel: [1, 0, 0],
  sp: [2, 4, 0],
  hd: [12, 0, 4],
  R: [60, 22, -14, 118]
}, "out"), keyframe(1.34, {
  sp: [-9, 2, 0],
  hd: [-10, 0, 6],
  hip: [0, 0, 1],
  R: [68, 24, -14, 122],
  lc: [7, -5],
  rc: [7, -5]
}), keyframe(1.66, {
  sp: [2, 0, 0],
  hd: [2, 0, 4],
  lc: [0, 0],
  rc: [0, 0]
}), keyframe(1.86, {
  hd: [-4, -10, 0],
  look: 1,
  R: [40, 40, 10, 60],
  rf: [4, -16],
  rw: [20, -20, 0]
}, "whip"), keyframe(2.5, relaxedPose)], {
  loud: .35,
  face: "smug",
  run: false,
  side: "any",
  ends: .44,
  steps: [createScriptedStep("L", .12, .36, 10, 7, 26, 4), createScriptedStep("L", .8, 1.02, 9, 2, 16, 4)]
});
const petalGesture = createAuthoredGesture("petal", 2.1, [keyframe(0, weightLeft), keyframe(.34, {
  hip: [6, -2, 0],
  pel: [2, -10, -10],
  sp: [0, 6, 14],
  hd: [6, -8, -14],
  look: .2,
  R: [44, 88, 50, 128],
  rw: [0, 10, 0],
  rf: [24, 10]
}, "out"), keyframe(.62, {
  hd: [2, -8, -10]
}), keyframe(.94, {
  hip: [2, -3, 0],
  pel: [2, 0, 0],
  sp: [-3, -4, 0],
  hd: [-8, -14, 4],
  R: [60, 98, 30, 50],
  rw: [-20, -20, 0],
  rf: [6, -10]
}), keyframe(1.26, {
  hip: [-5, -2, 0],
  pel: [2, 9, 9],
  sp: [-4, -12, -10],
  hd: [-8, -20, 6],
  R: [40, 86, 10, 14],
  rw: [60, -30, 0]
}, "out"), keyframe(1.5, {
  R: [18, 48, 4, 16],
  rw: [60, 20, 0],
  hd: [-6, 0, 2],
  look: 1
}), keyframe(2.1, weightRight)], {
  hands: "R",
  loud: .45,
  face: "smug",
  side: "any",
  run: {
    torso: .5
  },
  touch: [touchWindow(1, .34, .66, cheekTargets[1], .2)]
});
const perchGesture = createAuthoredGesture("perch", 3.2, [keyframe(0, relaxedPose), keyframe(.6, {
  hip: [1, -1.6, 0],
  sp: [-1, -6, 2],
  hd: [0, -34, 2],
  look: 0,
  R: [22, 86, 0, 8],
  rw: [80, 0, 0],
  rf: [56, 24],
  rc: [4, 0]
}, "out"), keyframe(1, {
  R: [22, 88, 0, 8]
}, "hold"), keyframe(1.1, {
  R: [22, 83, 0, 10],
  hd: [2, -38, 4]
}, "hit"), keyframe(1.3, {
  R: [22, 87, 0, 8]
}), keyframe(1.7, {
  R: [34, 80, 0, 38],
  hd: [6, -32, 10]
}), keyframe(2.1, {
  hd: [4, -32, 12]
}, "hold"), keyframe(2.36, {
  R: [44, 112, 0, 14],
  hip: [1, -.4, 0],
  rf: [6, -12],
  hd: [-20, -36, 0],
  rc: [12, 0]
}, "out"), keyframe(2.66, {
  hd: [-28, -16, 0],
  R: [30, 70, 0, 20],
  rc: [2, 0]
}), keyframe(3.2, {
  ...relaxedPose,
  look: 1,
  rc: [0, 0]
})], {
  hands: "R",
  loud: .25,
  face: "grin",
  side: "any",
  run: false,
  ends: .44,
  when: value => value.alert < .6 ? 1 : .2,
  vary: {
    pose: .4
  }
});
const leverGesture = createAuthoredGesture("lever", 1.8, [keyframe(0, relaxedPose), keyframe(.3, {
  hip: [-5, -14, -2],
  pel: [26, 12, 6],
  sp: [20, -20, -8],
  hd: [-4, -16, 0],
  look: .2,
  R: [22, 34, 0, 20],
  L: [40, -14, -30, 30],
  ...closedHands,
  rc: [-4, 4],
  lc: [-2, 8]
}, "out"), keyframe(.44, {
  hip: [-5, -15, -2]
}), keyframe(.56, {
  hip: [-2, -7, 0],
  R: [80, 30, 0, 60],
  L: [84, 4, -20, 60]
}), keyframe(.74, {
  hip: [1, 1, 1],
  pel: [-3, -6, -3],
  sp: [-9, -8, 6],
  hd: [-14, -8, 0],
  R: [158, 18, 0, 20],
  L: [146, 6, -10, 40],
  rc: [14, 0],
  lc: [12, 4]
}, "out"), keyframe(.9, {
  hip: [1, -1, 1],
  R: [154, 20, 0, 28],
  L: [142, 8, -10, 48]
}), keyframe(1.14, {
  hd: [-16, 14, 0],
  sp: [-9, 8, 0],
  look: 1
}, "hold"), keyframe(1.42, {
  ...pairedArms([14, 30, 4, 50], [20, 0, 0], [50, 10], [2, -4]),
  hip: [0, -1.4, 0],
  pel: [0, 0, 0],
  sp: [-5, 0, 0],
  hd: [-8, 0, 0]
}), keyframe(1.8, {
  ...relaxedPose,
  lc: [0, 0],
  rc: [0, 0]
})], {
  loud: .75,
  face: "grit",
  run: {
    torso: .6
  },
  beats: [.72],
  side: "any",
  steps: [createScriptedStep("R", .06, .28, -16, 0, -26, 5), createScriptedStep("R", 1.2, 1.42, -9, -2, -18, 4)]
});
const keyGesture = createAuthoredGesture("key", 1.9, [keyframe(0, weightRight), keyframe(.28, {
  hd: [18, -4, 0],
  sp: [4, -6, -10],
  look: .1,
  R: [46, 22, -44, 110],
  rf: [54, 26]
}, "out"), keyframe(.54, {
  R: [52, 26, -40, 96],
  rw: [-20, 0, 0]
}), keyframe(.7, {
  rw: [60, 0, 0]
}, "hit"), keyframe(.86, {
  rw: [0, 0, 0]
}), keyframe(1.02, {
  rw: [60, 0, 0]
}, "hit"), keyframe(1.26, {
  hd: [-8, 8, 4],
  look: 1,
  sp: [-5, -8, -11],
  R: [44, 30, -50, 112],
  rf: [10, -6]
}, "out"), keyframe(1.42, {
  hd: [-8, 8, 4]
}), keyframe(1.9, weightRight)], {
  hands: "R",
  face: "smug",
  run: {
    torso: .4
  },
  touch: [touchWindow(1, .26, .5, {
    ...chestTarget,
    at: [[0, 2, 11]]
  }), touchWindow(1, 1.24, 1.44, {
    ...chestTarget,
    at: [[0, 3, 10.5]]
  }, .14)]
});
const bulbGesture = createAuthoredGesture("bulb", 2.5, [keyframe(0, relaxedPose), keyframe(.34, {
  hip: [0, 1.4, .6],
  pel: [-2, 0, 0],
  sp: [-7, 4, 7],
  hd: [-24, -10, -4],
  look: 0,
  R: [164, 18, 0, 14],
  rw: [-50, 0, 0],
  rf: [34, 10],
  rc: [18, 0],
  L: [-14, 34, 0, 60]
}, "out"), ...alternateKeys(.5, .14, 7, (first, second) => ({
  rw: [second > 0 ? 60 : -50, 0, 0],
  rf: [second > 0 ? 38 : 18, 10],
  hd: [-24, -10 + first * .6, -4]
})), keyframe(1.56, {
  hip: [0, -3, -1],
  sp: [4, 10, 0],
  hd: [-4, -4, 6],
  R: [80, 60, 56, 120],
  rw: [90, 0, 0],
  rf: [6, 6],
  rc: [4, 0],
  L: [20, 20, 0, 50]
}, "out"), keyframe(1.96, {
  hd: [-14, -8, 6],
  sp: [-2, 6, 0]
}, "hold"), keyframe(2.5, {
  ...relaxedPose,
  look: 1,
  rc: [0, 0]
})], {
  hands: "R",
  loud: .45,
  face: "focus",
  run: {
    torso: .4
  },
  touch: [touchWindow(1, 1.56, 2.02, browTarget, .2)],
  steps: [createScriptedStep("L", 1.36, 1.54, 9, 1, 16, 3)]
});
const stillGesture = createAuthoredGesture("still", 3.6, [keyframe(0, relaxedPose), keyframe(.6, {
  hip: [0, -2.4, 0],
  pel: [2, 0, 0],
  sp: [2, 0, 0],
  hd: [10, 0, 0],
  look: 0,
  ...pairedArms([44, 20, -40, 110], [-10, -30, 0], [6, 4], [2, 4])
}, "out"), keyframe(1, {
  hd: [12, 0, 0]
}), keyframe(1.7, {
  hip: [0, .4, .4],
  pel: [-1, 0, 0],
  sp: [-7, 0, 0],
  hd: [-14, 0, 0],
  ...pairedArms([164, 10, 0, 28], [10, -10, 0], [6, 0], [14, 0])
}), keyframe(2.4, {
  hip: [0, -1.4, 0],
  sp: [-2, 0, 0],
  hd: [-2, 0, 0],
  ...pairedArms([20, 96, 10, 10], [-40, 0, 0], [8, -12], [4, 0])
}), keyframe(2.9, {
  hip: [0, -2.6, 0],
  sp: [2, 0, 0],
  ...pairedArms([10, 40, 0, 18], [60, 10, 0], [10, -8], [0, 0])
}), keyframe(3.6, {
  ...relaxedPose,
  look: 1,
  lc: [0, 0],
  rc: [0, 0]
})], {
  loud: .2,
  face: "neutral",
  run: false,
  ends: .5,
  vary: {
    pose: .3
  },
  when: value => value.alert < .6 ? 1.2 : 0,
  touch: bothHands(.62, 1.04, [{
    on: "chest",
    at: [[1.1, 0, 14]],
    n: [.95, 0, .3],
    f: [-.1, .95, .2],
    e: [1, -.2, 0]
  }, {
    on: "chest",
    at: [[-1.1, 0, 14]],
    n: [-.95, 0, .3],
    f: [.1, .95, .2],
    e: [-1, -.2, 0]
  }], .3)
});
// Read each ordered triple as a gesture, a habit weight scaled by 1.3 and a reaction weight applied in full for joy and at 40% for awe.
const gestureWeightsByAthlete = {
  cannonball: [[splashGesture, .2, 3], [bellyGesture, 1.6, 1]],
  lanes: [[gogglesGesture, 1.2, 1], [splitsGesture, 1.4, .6]],
  whistle: [[whistleGesture, 1.4, 3]],
  turnstile: [[tallyGesture, 1.4, 1.6], [limboGesture, .5, 2.4]],
  laststop: [[cordGesture, .5, 3], [boltsGesture, 1.8, 0]],
  express: [[bladeGesture, 1.8, 0], [signalGesture, .5, 3]],
  antenna: [[dialGesture, 1.8, 2.4]],
  ledge: [[edgeGesture, 1.8, 1.6]],
  satellite: [[phonesGesture, 2, 2]],
  riptide: [[surfGesture, 1.2, 3]],
  funnelcake: [[barGesture, .5, 3], [twirlGesture, 1.8, .6]],
  tilt: [[flippersGesture, 1.5, 3]],
  pipa: [[tugGesture, 1.8, 2.4]],
  ladeira: [[stairsGesture, 1.6, 1.8]],
  trovao: [[drumGesture, 1.8, 3]],
  matinee: [[crankGesture, 1.6, 2.6]],
  midnight: [[dipGesture, 1.8, 2.6]],
  tumbleweed: [[hornGesture, 1.2, 3]],
  forklift: [[knitGesture, 1.8, .4], [heaveGesture, .4, 3]],
  blackice: [[frostGesture, 1.6, 1], [muteGesture, .6, 3]],
  zero: [[noteGesture, 2, 3]],
  extraspicy: [[noodlesGesture, 1.4, 3]],
  bigbatch: [[stirGesture, 1.6, 3]],
  steam: [[pourGesture, 1.6, 3]],
  thorn: [[smellGesture, 1.6, 1.6]],
  orchid: [[petalGesture, 1.8, 2.6]],
  redwood: [[perchGesture, 1.8, 1.6]],
  breaker: [[leverGesture, .4, 3], [keyGesture, 1.8, .6]],
  filament: [[bulbGesture, 1.6, 3]],
  ohm: [[stillGesture, 2, 2]]
};
const neutralHands = {
  lf: [30, 6],
  rf: [30, 6],
  look: 1
};
const armKey = (time, left, right, pose = {}) => keyframe(time, {
  lf: [left, right],
  rf: [left, right],
  ...pose
});
const recordingKeys = new Map();
// Divide the recorded interval in seconds by the playback rate, save the source range and overlay keys for ball-carry variants and mask the legs unless the gesture includes walking.
function createRecordedGesture(gestureName, recordingId, startSeconds, endSeconds, options2 = {}) {
  const {
    rate: playbackRate = 1,
    walks: includesWalking = false,
    keys: overlayKeys,
    run: runMask = {},
    hands,
    ends: exitLeadSeconds = .55,
    when: weightForState = () => 1,
    holds: canContinue,
    side: sidePolicy = "any",
    eyes: gazeTarget,
    aim: pointingCue,
    loud: intensity2,
    ...moveOverrides
  } = options2;
  const durationSeconds = (endSeconds - startSeconds) / playbackRate;
  const take = contactsHelper1(recordingId, [[startSeconds, 0], [endSeconds, durationSeconds]]);
  const sharedMoveOptions = {
    live: .2,
    vary: {
      pose: .22,
      time: .5
    },
    passing: 0,
    into: .42,
    out: durationSeconds - exitLeadSeconds,
    ...moveOverrides
  };
  recordingKeys.set(gestureName, {
    id: recordingId,
    from: startSeconds,
    to: endSeconds,
    dur: durationSeconds,
    keys: overlayKeys ?? [],
    touch: moveOverrides.touch ?? [],
    more: {
      face: moveOverrides.face
    }
  });
  return {
    name: gestureName,
    when: weightForState,
    holds: canContinue,
    side: sidePolicy,
    eyes: gazeTarget,
    aim: pointingCue,
    loud: intensity2,
    needs: recordingId,
    score: {
      dur: durationSeconds,
      keys: [],
      base: neutralHands
    },
    move: {
      clip: contactsHelper2(gestureName, durationSeconds, take, {
        base: neutralHands,
        keys: overlayKeys,
        mask: includesWalking ? undefined : {
          legs: 0
        }
      }),
      ...(includesWalking ? {
        take
      } : {}),
      ...sharedMoveOptions
    },
    run: runMask ? {
      clip: contactsHelper2(`${gestureName}>`, durationSeconds, take, {
        base: neutralHands,
        keys: overlayKeys,
        mask: {
          hips: 0,
          legs: 0,
          torso: runMask.torso ?? .4,
          head: runMask.head ?? .7,
          L: runMask.L ?? 1,
          R: runMask.R ?? 1
        }
      }),
      ...sharedMoveOptions,
      into: .3,
      live: 0
    } : undefined
  };
}
const sleepyWeight = actor => .9 + actor.tired;
const waitWeight = (actor, situation) => situation.phase === matchPhases.Intro ? 2.2 : 1;
const akimboStance = createRecordedGesture("akimbo", "hips", 2.65, 6.5, {
  walks: true,
  when: sleepyWeight,
  keys: [armKey(0, 28, 6), armKey(1, 34, -8), armKey(2.7, 32, -6), armKey(3.4, 26, 4)],
  touch: bothHands(1.05, 2.75, beltTargets, .42),
  run: false
});
const proppedStance = createRecordedGesture("propped", "fold", 13.05, 15.8, {
  when: sleepyWeight,
  keys: [armKey(0, 28, 4), armKey(.8, 34, -8), armKey(2.4, 32, -4)],
  touch: bothHands(.75, 2.1, beltTargets, .36),
  run: false,
  ends: .7
});
const foldsStance = createRecordedGesture("folds", "fold", 8.7, 13.05, {
  keys: [armKey(0, 28, 6), armKey(.8, 40, 8)],
  touch: bothHands(.62, 3.6, shirtTargets, .3),
  run: false,
  ends: .7
});
const pondersStance = createRecordedGesture("ponders", "fold", 8.7, 15.8, {
  keys: [armKey(0, 28, 6), armKey(.8, 40, 8), armKey(4.4, 30, 0), armKey(5.1, 34, -8)],
  touch: [...bothHands(.62, 4.1, shirtTargets, .3), ...bothHands(5.1, 6.4, beltTargets, .36)],
  run: false,
  ends: .7
});
const slackStance = createRecordedGesture("slack", "swing", 2.95, 5.8, {
  into: .14,
  keys: [armKey(0, 24, 0), armKey(1, 20, 2), armKey(2.6, 26, 4)],
  when: (first, second) => second.phase === matchPhases.Intro ? 3 : 1 + first.tired
});
const wellStance = createRecordedGesture("well", "well", .1, 2.9, {
  walks: true,
  keys: [armKey(0, 20, 0), armKey(.4, 12, -14), armKey(.8, 22, 0), armKey(1.25, 10, -16), armKey(1.9, 26, 4)]
});
const talksStance = createRecordedGesture("talks", "well", .1, 2.2, {
  rate: 1.08,
  keys: [armKey(0, 20, 0), armKey(.4, 12, -14), armKey(.8, 22, 0), armKey(1.2, 10, -16), armKey(1.8, 26, 4)],
  eyes: "mate",
  side: "toward",
  when: value => value.mateDist < 6 ? 1.5 : 0,
  face: "focus"
});
const musesStance = createRecordedGesture("muses", "chin", 9.95, 12.6, {
  walks: true,
  keys: [armKey(0, 28, 6), keyframe(.7, {
    rf: [54, 14]
  }), keyframe(2.4, {
    rf: [44, 10]
  })],
  run: false,
  ends: .7
});
const yawnsStance = createRecordedGesture("yawns", "yawn", .95, 4.55, {
  keys: [armKey(0, 28, 6), armKey(.8, 40, 6), armKey(1.5, 16, -10), armKey(2.6, 10, -14), armKey(3.4, 26, 4)],
  face: [[0, "neutral"], [.7, "shout"], [2.6, "neutral"]],
  run: false
});
const wavesStance = createRecordedGesture("waves", "wave", 0, 3.7, {
  keys: [armKey(0, 28, 6), keyframe(.45, {
    rf: [8, -14]
  }), keyframe(3.1, {
    rf: [12, -10]
  })],
  eyes: "crowd",
  face: "grin",
  side: "toward",
  run: {
    L: 0
  },
  when: waitWeight
});
const hailStance = createRecordedGesture("hail", "wave", 0, 1.9, {
  keys: [armKey(0, 28, 6), keyframe(.45, {
    rf: [8, -14]
  }), keyframe(1.4, {
    rf: [12, -10]
  })],
  eyes: "crowd",
  face: "grin",
  side: "toward",
  run: {
    L: 0
  },
  ends: .6,
  when: waitWeight
});
const shrugsStance = createRecordedGesture("shrugs", "shrug", 1, 2.95, {
  keys: [armKey(0, 28, 6), armKey(.5, 14, -12, {
    lc: [6, 0],
    rc: [6, 0]
  }), armKey(.95, 8, -18, {
    lc: [12, 2],
    rc: [12, 2]
  }), armKey(1.4, 24, 0, {
    lc: [-2, 0],
    rc: [-2, 0]
  }), armKey(1.9, 28, 6, {
    lc: [0, 0],
    rc: [0, 0]
  })]
});
const recordedGestures = [akimboStance, proppedStance, foldsStance, pondersStance, slackStance, wellStance, musesStance, yawnsStance, wavesStance, hailStance, shrugsStance, talksStance];
const ballKey = (time, by, point, options2 = {}) => ({
  t: time,
  by,
  p: point,
  ...options2
});
const heldBallKey = (time, by, options2 = {}) => ({
  t: time,
  by,
  p: null,
  n: [0, 0, 0],
  m: [0, 0, 0],
  ...options2
});
const ballRollKey = (time, amount) => ({
  t: time,
  by: "roll",
  p: [amount, 0, 0]
});
const fingertipKey = time => ({
  t: time,
  by: "tip",
  p: null
});
const ballArcKey = (time, point, up) => ({
  t: time,
  by: "",
  p: point,
  up
});
const ballBounceKey = (time, x, z, up) => ({
  t: time,
  by: "",
  p: [x, 0, z],
  floor: true,
  up
});
const offGlassKey = (time, up) => ({
  t: time,
  by: "",
  p: null,
  glass: true,
  up
});
const posesBallGravity = 9.81;
const isHoldingHand = by => by === "R" || by === "L" || by === "RL";
const selectPalm = (by, hand) => hand === 0 ? by === "L" || by === "RL" || by === "l" || by === "l2" || by === "r2" : by === "R" || by === "RL" || by === "r" || by === "r2" || by === "l2";
function compileBallPath(keys, lead = .11) {
  const count = keys.length;
  const track = {
    keys,
    n: count,
    lead,
    t: new Float64Array(count),
    by: keys.map(item => item.by),
    pos: new Float64Array(count * 3),
    floor: keys.map(item => !!item.floor),
    glass: keys.map(item => !!item.glass),
    up: Float64Array.from(keys, value9 => value9.up ?? -1),
    vel: new Float64Array(count * 3),
    nR: new Float64Array(count * 3),
    nL: new Float64Array(count * 3),
    fR: new Float64Array(count * 3),
    fL: new Float64Array(count * 3),
    iv: [[], []]
  };
  let items = [-.25, 1, -.2];
  let items2 = [.25, 1, -.2];
  let items3 = [0, 0, 0];
  let items4 = [0, 0, 0];
  let items5 = [-16, 50, 14];
  const value = ballRadius / 1.93 * 100;
  const value2 = posesBallGravity / 1.93 * 100;
  keys.forEach((item, index5) => {
    track.t[index5] = item.t;
    if (item.p && item.by !== "roll") {
      items5 = item.floor ? [item.p[0], value, item.p[2]] : item.p;
    }
    track.pos.set(item.by === "roll" ? item.p : items5, index5 * 3);
    track.nR.set(items = item.n ?? items, index5 * 3);
    track.nL.set(items2 = item.m ?? items2, index5 * 3);
    track.fR.set(items3 = item.f ?? items3, index5 * 3);
    track.fL.set(items4 = item.g ?? items4, index5 * 3);
  });
  const apply = value9 => value9 >= 0 && value9 < count - 1 && keys[value9].by === "";
  const apply2 = value9 => value9 >= 0 && value9 < count - 1 && isHoldingHand(keys[value9].by);
  const apply3 = value9 => apply2(value9) && Math.hypot(track.pos[value9 * 3 + 3] - track.pos[value9 * 3], track.pos[value9 * 3 + 4] - track.pos[value9 * 3 + 1], track.pos[value9 * 3 + 5] - track.pos[value9 * 3 + 2]) < .5;
  for (let index = 0; index < count; index++) {
    for (let index2 = 0; index2 < 3; index2++) {
      const value3 = index * 3 + index2;
      if (apply3(index) || apply3(index - 1)) {
        continue;
      }
      const value4 = index > 0 ? track.t[index] - track.t[index - 1] : 1;
      const value5 = index < count - 1 ? track.t[index + 1] - track.t[index] : 1;
      const value6 = index > 0 ? (track.pos[value3] - track.pos[value3 - 3]) / value4 : 0;
      const value7 = index < count - 1 ? (track.pos[value3 + 3] - track.pos[value3]) / value5 : 0;
      const apply4 = (first, second) => index2 !== 1 ? 0 : keys[first].up !== undefined ? 4 * keys[first].up / second : .5 * value2 * second;
      if (apply(index)) {
        track.vel[value3] = value7 + apply4(index, value5);
      } else {
        if (apply(index - 1)) {
          track.vel[value3] = value6 - apply4(index - 1, value4);
        } else {
          if (apply2(index) && apply2(index - 1)) {
            track.vel[value3] = (value6 * value5 + value7 * value4) / (value4 + value5);
          } else {
            track.vel[value3] = apply2(index) ? value7 : apply2(index - 1) ? value6 * .6 : 0;
          }
        }
      }
    }
  }
  for (let index3 = 0; index3 < 2; index3++) {
    for (let index4 = 0; index4 < count; index4++) {
      const palm = selectPalm(keys[index4].by, index3);
      const value8 = index4 > 0 && selectPalm(keys[index4 - 1].by, index3);
      if (palm && !value8) {
        track.iv[index3].push(index4);
      }
      if (!palm && value8) {
        track.iv[index3].push(index4);
      }
      if (palm && index4 === count - 1) {
        track.iv[index3].push(index4);
      }
    }
  }
  return track;
}
function varyBallPath(path, variation) {
  let result = 0;
  return compileBallPath(path.keys.map((item, index) => {
    if (!item.p || item.by === "roll" || index === 0 || index === path.n - 1) {
      return item;
    }
    const value = item.floor ? 1.25 : .55;
    const [value2, value3, value4] = item.p;
    return {
      ...item,
      p: [value2 + Math.sign(value2) * Math.abs(variation(result++)) * value, value3 + variation(result++) * value * (item.floor ? 0 : 1), value4 + variation(result++) * value]
    };
  }), path.lead);
}
const newBallSample = () => ({
  x: 0,
  y: 0,
  z: 0,
  held: false,
  palm: -1,
  help: false,
  roll: -1,
  tip: false,
  flight: 0,
  tag: 0,
  w: new Float64Array(2),
  hx: new Float64Array(2),
  hy: new Float64Array(2),
  hz: new Float64Array(2),
  n: new Float64Array(6),
  f: new Float64Array(6)
});
const glassContact = new Float64Array(3);
const sampledPosition = new Float64Array(3);
const flightStart = new Float64Array(3);
const flightEnd = new Float64Array(3);
function ballPathPoint(track, index, scale, out) {
  if (track.glass[index]) {
    out.set(glassContact);
    return;
  }
  out[0] = track.pos[index * 3] * scale;
  out[1] = track.floor[index] ? ballRadius : track.pos[index * 3 + 1] * scale;
  out[2] = track.pos[index * 3 + 2] * scale;
}
function interpolateBallPath(track, index, progress, duration, scale) {
  const start = index * 3;
  const end = start + 3;
  const {
    pos,
    vel
  } = track;
  if (track.by[index] === "") {
    ballPathPoint(track, index, scale, flightStart);
    ballPathPoint(track, index + 1, scale, flightEnd);
    const value = track.up[index] >= 0 ? 4 * track.up[index] * scale : .5 * posesBallGravity * duration * duration;
    sampledPosition[0] = motionLerp(flightStart[0], flightEnd[0], progress);
    sampledPosition[1] = motionLerp(flightStart[1], flightEnd[1], progress) + value * progress * (1 - progress);
    sampledPosition[2] = motionLerp(flightStart[2], flightEnd[2], progress);
    return;
  }
  const value2 = progress * progress;
  const value3 = value2 * progress;
  const value4 = 3 * value2 - 2 * value3;
  const value5 = 1 - value4;
  const value6 = (value3 - 2 * value2 + progress) * duration;
  const value7 = (value3 - value2) * duration;
  for (let index2 = 0; index2 < 3; index2++) {
    sampledPosition[index2] = (value5 * pos[start + index2] + value6 * vel[start + index2] + value4 * pos[end + index2] + value7 * vel[end + index2]) * scale;
  }
}
const handFade = .1;
const palmFade = .085;
const maxCatchSpeed = 13;
function sampleBallPath(track, seconds, scale, sample) {
  const last = track.n - 1;
  let index = 0;
  for (; index < last - 1 && seconds >= track.t[index + 1];) {
    index++;
  }
  const duration = track.t[index + 1] - track.t[index];
  const finished = seconds >= track.t[last];
  const progress = motionUnit((seconds - track.t[index]) / duration);
  const control = finished ? track.by[last] || track.by[last - 1] : track.by[index];
  interpolateBallPath(track, index, progress, duration, scale);
  sample.x = sampledPosition[0];
  sample.y = sampledPosition[1];
  sample.z = sampledPosition[2];
  sample.held = control !== "";
  sample.palm = control === "r" || control === "r2" || control === "tip" ? 1 : control === "l" || control === "l2" ? 0 : -1;
  sample.help = control === "r2" || control === "l2";
  sample.tip = control === "tip";
  sample.roll = control === "roll" ? motionLerp(track.pos[index * 3], track.pos[(track.by[index + 1] === "roll" ? index + 1 : index) * 3], progress) : -1;
  sample.tag = (control === "" ? 0 : control.charCodeAt(0) * 8 + control.length) + 1;
  if (control === "") {
    let index2 = index;
    let result = index + 1;
    for (; index2 > 0 && track.by[index2 - 1] === "";) {
      index2--;
    }
    for (; result < last && track.by[result] === "";) {
      result++;
    }
    const value = track.floor[index] ? track.t[index] : track.floor[index + 1] ? track.t[index + 1] : (track.t[index2] + track.t[result]) / 2;
    sample.flight = seconds < value ? motionUnit((seconds - track.t[index2]) / (value - track.t[index2])) : motionUnit((track.t[result] - seconds) / (track.t[result] - value));
  } else {
    sample.flight = 0;
  }
  for (let index3 = 0; index3 < 2; index3++) {
    const value2 = index3 ? track.nR : track.nL;
    const value3 = index3 ? track.fR : track.fL;
    const value4 = index3 * 3;
    for (let index4 = 0; index4 < 3; index4++) {
      sample.n[value4 + index4] = motionLerp(value2[index * 3 + index4], value2[index * 3 + 3 + index4], progress);
      sample.f[value4 + index4] = motionLerp(value3[index * 3 + index4], value3[index * 3 + 3 + index4], progress);
    }
    sample.w[index3] = 0;
    if (sample.held && selectPalm(control, index3)) {
      sample.w[index3] = index3 === sample.palm ? 0 : 1;
      sample.hx[index3] = sample.x;
      sample.hy[index3] = sample.y;
      sample.hz[index3] = sample.z;
      continue;
    }
    const values = track.iv[index3];
    let result2 = 0;
    for (let index5 = 0; index5 < values.length; index5 += 2) {
      const value5 = values[index5];
      const value6 = values[index5 + 1];
      const value7 = track.t[value5];
      const value8 = track.t[value6];
      let result3 = 0;
      let result4 = 0;
      let result5 = 0;
      if (seconds < value7 && seconds > value7 - track.lead && isHoldingHand(track.by[value5])) {
        result4 = value5;
        result3 = motionSmoothstep(value7 - track.lead, value7 - .015, seconds);
        result5 = track.by[value5 - 1] !== "" ? 0 : -(value7 - seconds) * .35;
      } else if (seconds >= value8 && seconds < value8 + handFade && value6 > 0 && isHoldingHand(track.by[value6 - 1])) {
        const value9 = track.by[value6] !== "" && value6 < last;
        result4 = value6;
        result3 = 1 - motionSmoothstep(.01, value9 ? palmFade : handFade, seconds - value8);
        result5 = value9 ? 0 : .045 * (1 - Math.exp((value8 - seconds) / .045));
      }
      if (result3 <= 0) {
        continue;
      }
      result2 += result3;
      const ratio = result3 / result2;
      const value10 = result4 * 3;
      result5 /= 1 + Math.hypot(track.vel[value10], track.vel[value10 + 1], track.vel[value10 + 2]) * Math.abs(result5) / maxCatchSpeed;
      sample.hx[index3] = motionLerp(sample.hx[index3], (track.pos[value10] + track.vel[value10] * result5) * scale, ratio);
      sample.hy[index3] = motionLerp(sample.hy[index3], (track.pos[value10 + 1] + track.vel[value10 + 1] * result5) * scale, ratio);
      sample.hz[index3] = motionLerp(sample.hz[index3], (track.pos[value10 + 2] + track.vel[value10 + 2] * result5) * scale, ratio);
      for (let index6 = 0; index6 < 3; index6++) {
        sample.n[value4 + index6] = motionLerp(sample.n[value4 + index6], value2[value10 + index6], ratio);
        sample.f[value4 + index6] = motionLerp(sample.f[value4 + index6], value3[value10 + index6], ratio);
      }
      sample.w[index3] = Math.max(sample.w[index3], result3);
    }
  }
}
const posesCatchWindow = 9;
const releaseWindow = 10;
const apexTime = 11;
const palmSlopeX = 12;
const palmSlopeZ = 13;
const bounceOffsetX = 14;
const bounceOffsetZ = 15;
const bounceDip = 16;
const backswing = 17;
const backShift = 18;
const dribbleCurve = options2 => Float64Array.of(...options2.c, ...options2.a, ...options2.r, ...(options2.on ?? [.2, .2]), options2.at ?? .02, ...(options2.n ?? [-.22, -.1]), ...(options2.f ?? [0, 0]), options2.dip ?? .55, options2.back ?? 0);
const dribbleTime = .76;
const bounceDuration = .016;
const bounceSample = {
  x: 0,
  z: 0,
  ox: 0,
  oy: 0,
  oz: 0,
  ix: 0,
  iy: 0,
  iz: 0
};
function linkDribbles(before, after, radius) {
  const value = .5 - before[releaseWindow];
  const value2 = .5 - after[posesCatchWindow];
  const ratio = value / (value + value2);
  bounceSample.x = motionLerp(before[6], after[0], ratio) + after[bounceOffsetX];
  bounceSample.z = motionLerp(before[8], after[2], ratio) + after[bounceOffsetZ];
  bounceSample.ox = (bounceSample.x - before[6]) / value;
  bounceSample.oy = -dribbleTime * (before[7] - radius) / value;
  bounceSample.oz = (bounceSample.z - before[8]) / value;
  bounceSample.ix = (after[0] - bounceSample.x) / value2;
  bounceSample.iy = dribbleTime * (after[1] - radius) / value2;
  bounceSample.iz = (after[2] - bounceSample.z) / value2;
}
const hermiteBall = (from, inVelocity, to, outVelocity, duration, t, slack) => {
  const ratio = (2.8 * Math.abs(to - from) + slack) / duration;
  const value = t * t;
  const value2 = value * t;
  const value3 = 3 * value - 2 * value2;
  return from + (to - from) * value3 + ((value2 - 2 * value + t) * motionClamp(inVelocity, -ratio, ratio) + (value2 - value) * motionClamp(outVelocity, -ratio, ratio)) * duration;
};
function sampleDribble(previous, current, next, phase, scale, result) {
  const cycle = phase - Math.floor(phase);
  const returning = cycle >= .5;
  const time = returning ? cycle - 1 : cycle;
  const curve = returning ? next : current;
  const radius = ballRadius / scale;
  const held = returning ? time >= -curve[posesCatchWindow] : time <= curve[releaseWindow];
  const ascending = time < curve[apexTime];
  if (held && !returning && ascending) {
    linkDribbles(previous, current, radius);
  } else {
    linkDribbles(current, next, radius);
  }
  let result2;
  let result3;
  let result4;
  let result5;
  let result6;
  let result7;
  let result8;
  let result9;
  if (held) {
    const value = curve[posesCatchWindow] + curve[releaseWindow];
    const ratio = .8 * (curve[6] - curve[0]) / value;
    const ratio2 = .8 * (curve[8] - curve[2]) / value;
    if (ascending) {
      const value2 = curve[apexTime] + curve[posesCatchWindow];
      const ratio3 = (time + curve[posesCatchWindow]) / value2;
      const value3 = bounceDuration * (1 - motionSmoothstep(-curve[posesCatchWindow], 0, time));
      result2 = hermiteBall(curve[0], bounceSample.ix, curve[3], ratio, value2, ratio3, 5);
      result3 = hermiteBall(curve[1], bounceSample.iy, curve[4], 0, value2, ratio3, 0);
      result4 = hermiteBall(curve[2], bounceSample.iz, curve[5], ratio2, value2, ratio3, 5);
      result8 = curve[palmSlopeX] + value3 * bounceSample.ix;
      result9 = curve[palmSlopeZ] + value3 * bounceSample.iz;
    } else {
      const value4 = curve[releaseWindow] - curve[apexTime];
      const ratio4 = (time - curve[apexTime]) / value4;
      const value5 = bounceDuration * motionSmoothstep(curve[apexTime], curve[releaseWindow], time);
      result2 = hermiteBall(curve[3], ratio, curve[6], bounceSample.ox, value4, ratio4, 5);
      result3 = hermiteBall(curve[4], 0, curve[7], bounceSample.oy, value4, ratio4, 0);
      result4 = hermiteBall(curve[5], ratio2, curve[8], bounceSample.oz, value4, ratio4, 5);
      result8 = curve[palmSlopeX] - value5 * bounceSample.ox;
      result9 = curve[palmSlopeZ] - value5 * bounceSample.oz;
    }
    result5 = result2;
    result6 = result3;
    result7 = result4;
    result.flight = 0;
  } else {
    const value6 = returning ? 0 : 6;
    const value7 = returning ? (-next[posesCatchWindow] - time) / (.5 - next[posesCatchWindow]) : (time - current[releaseWindow]) / (.5 - current[releaseWindow]);
    result2 = motionLerp(curve[value6], bounceSample.x, value7);
    result4 = motionLerp(curve[value6 + 2], bounceSample.z, value7);
    result3 = curve[value6 + 1] - (curve[value6 + 1] - radius) * (dribbleTime * value7 + (1 - dribbleTime) * value7 * value7);
    result.flight = value7;
    const value8 = 1 - next[posesCatchWindow] - current[releaseWindow];
    const ratio5 = (cycle - current[releaseWindow]) / value8;
    const value9 = motionSmoothstep(0, 1, ratio5);
    const sine = Math.sin(Math.PI * ratio5);
    const value10 = sine * sine;
    result5 = hermiteBall(current[6], bounceSample.ox, next[0], bounceSample.ix, value8, ratio5, 40);
    result7 = hermiteBall(current[8], bounceSample.oz, next[2], bounceSample.iz, value8, ratio5, 40) - next[backswing] * value10;
    result6 = hermiteBall(current[7], bounceSample.oy, next[1], bounceSample.iy, value8, ratio5, 90) - (1 - current[bounceDip]) * .16 * bounceSample.oy * value8 * value10;
    result8 = motionLerp(current[palmSlopeX], next[palmSlopeX], value9) + bounceDuration * motionLerp(-bounceSample.ox, bounceSample.ix, value9);
    result9 = motionLerp(current[palmSlopeZ], next[palmSlopeZ], value9) + bounceDuration * motionLerp(-bounceSample.oz, bounceSample.iz, value9);
  }
  result.x = result2 * scale;
  result.y = result3 * scale;
  result.z = result4 * scale;
  result.held = held;
  result.palm = -1;
  result.help = false;
  result.roll = -1;
  result.tip = false;
  result.tag = 900;
  result.w[0] = 0;
  result.w[1] = 1;
  result.hx[1] = result5 * scale;
  result.hy[1] = result6 * scale;
  result.hz[1] = result7 * scale;
  result.n[3] = result8;
  result.n[4] = 1;
  result.n[5] = result9;
  const value11 = motionSmoothstep(9, -8, result7);
  result.f[3] = motionLerp(motionClamp(.05 * (result5 + 21), -.5, 1.2), -1.1, value11);
  result.f[4] = -.2;
  result.f[5] = motionLerp(1, .3, value11);
}
function mirrorBallSample(sample) {
  sample.x = -sample.x;
  if (sample.palm >= 0) {
    sample.palm = 1 - sample.palm;
  }
  if (sample.roll >= 0) {
    sample.roll = 1 - sample.roll;
  }
  const apply = (x, y, z, w) => {
    const value = x[y] * w;
    x[y] = x[z] * w;
    x[z] = value;
  };
  apply(sample.w, 0, 1, 1);
  apply(sample.hx, 0, 1, -1);
  apply(sample.hy, 0, 1, 1);
  apply(sample.hz, 0, 1, 1);
  apply(sample.n, 0, 3, -1);
  apply(sample.n, 1, 4, 1);
  apply(sample.n, 2, 5, 1);
  apply(sample.f, 0, 3, -1);
  apply(sample.f, 1, 4, 1);
  apply(sample.f, 2, 5, 1);
}
const inboundStance = {
  hip: [0, -10, -1],
  pel: [17, -10, 0],
  sp: [11, -6, 0],
  hd: [0, 0, 0],
  look: 1,
  R: [4, 28, -16, 98],
  L: [32, 14, -48, 92],
  lw: [30, -20, 0],
  rw: [10, -40, 0],
  lf: [14, -20],
  rf: [14, -20],
  lc: [0, 0],
  rc: [0, 0]
};
const inboundArm = [-9, 51, 15];
const inboundHands = (arm, wrist = inboundArm, left = [-.9, .25, -.5], right = [.9, -.15, .1]) => ballKey(arm, "RL", wrist, {
  n: left,
  m: right
});
const createInbound = (name, duration, keys, options2) => createAuthoredGesture(`in:${name}`, duration, [keyframe(0, inboundStance), ...keys, keyframe(duration, inboundStance)], {
  base: inboundStance,
  run: false,
  mask: {
    hips: .7
  },
  into: .1,
  ends: .16,
  live: .3,
  vary: {
    time: .4,
    pose: .7,
    ball: .5
  },
  track: compileBallPath([inboundHands(0), ...options2, inboundHands(duration)])
});
const sweepIntro = createInbound("sweep", .66, [keyframe(.13, {
  hip: [1, -14, 1],
  pel: [27, -2, 1],
  sp: [20, 0, 2],
  hd: [-10, 0, 0],
  R: [44, 16, -20, 44],
  L: [44, 18, -26, 50],
  rw: [30, -10, 0],
  lw: [20, -20, 0],
  rc: [-2, 8],
  lc: [-2, 6]
}), keyframe(.29, {
  hip: [3, -9, 0],
  pel: [12, 20, 3],
  sp: [6, 16, 2],
  hd: [0, -26, 0],
  R: [34, -8, -44, 86],
  L: [2, 32, -14, 96],
  rw: [20, -20, 0],
  lw: [6, -34, 0],
  rc: [2, 10],
  lc: [0, 0]
}, "out"), keyframe(.42, {
  hip: [1.5, -7, 0],
  pel: [9, 8, 1],
  sp: [4, 6, 0],
  hd: [0, -12, 0],
  R: [40, 14, -26, 92],
  L: [40, 22, -34, 92],
  rc: [2, 2],
  lc: [2, 2]
})], [inboundHands(.13, [1, 37, 29], [-.9, .2, -.3], [.9, .2, -.3]), inboundHands(.28, [14, 51, 15], [-.9, -.15, .1], [.9, .25, -.5]), inboundHands(.42, [3, 61, 23], [-.9, .05, -.3], [.9, .05, -.3])]);
const kneadIntro = createInbound("knead", .62, [keyframe(.12, {
  hip: [-.5, -8.5, 0],
  pel: [12, -4, -1],
  sp: [7, -2, -1],
  hd: [3, 0, 0],
  R: [50, 38, -8, 88],
  L: [22, 14, -40, 82],
  rw: [76, -10, 0],
  lw: [-60, -10, 0],
  rc: [3, 2],
  lc: [-2, 2]
}), keyframe(.29, {
  hip: [.5, -8, 0],
  pel: [11, 2, 1],
  sp: [6, 4, 1],
  hd: [2, 0, 0],
  R: [24, 12, -30, 82],
  L: [52, 36, -20, 88],
  rw: [-60, -10, 0],
  lw: [76, -10, 0],
  rc: [-2, 2],
  lc: [3, 2]
}), keyframe(.43, {
  hip: [0, -9, 0],
  pel: [14, -4, 0],
  sp: [8, -2, 0],
  hd: [0, 0, 0],
  R: [22, 26, -20, 92],
  L: [36, 20, -40, 90],
  rw: [20, -30, 0],
  lw: [30, -24, 0],
  rc: [0, 0],
  lc: [0, 0]
})], [inboundHands(.12, [-2, 55, 24], [-.3, .95, 0], [.3, -.9, .2]), inboundHands(.29, [0, 56, 24], [-.3, -.9, .2], [.3, .95, 0]), inboundHands(.44, [-5, 54, 20])]);
const slapIntro = createInbound("slap", .62, [keyframe(.09, {
  hip: [1, -9, 0],
  pel: [12, 2, 1],
  sp: [7, 6, 2],
  hd: [-3, 0, 0],
  L: [26, 18, -40, 84],
  lw: [-50, -14, 0],
  R: [66, 40, 0, 84],
  rw: [60, -30, 0],
  rf: [2, -26],
  rc: [4, 0]
}), keyframe(.16, {
  hip: [1, -11, 0],
  sp: [11, 8, 1],
  R: [52, 20, -20, 62],
  rw: [80, 6, 0],
  rc: [-2, 4]
}, "hit"), keyframe(.25, {
  hip: [1, -9, 0],
  sp: [7, 6, 2],
  hd: [-4, 0, 2],
  R: [76, 44, 0, 88],
  rw: [60, -34, 0],
  rc: [5, 0]
}), keyframe(.33, {
  hip: [1, -11.5, 0],
  sp: [12, 8, 1],
  hd: [-2, 0, 0],
  R: [52, 20, -20, 62],
  rw: [80, 6, 0],
  rc: [-2, 4]
}, "hit"), keyframe(.43, {
  hip: [0, -10.5, 0],
  pel: [16, -4, 0],
  sp: [11, 0, 0],
  R: [30, 26, -18, 82],
  L: [30, 16, -44, 88],
  rw: [30, -30, 0],
  lw: [10, -20, 0],
  rf: [12, -20],
  rc: [0, 0]
})], [ballKey(.09, "L", [2, 55, 24], {
  m: [.4, -.9, .05]
}), ballKey(.155, "RL", [2, 54, 24], {
  n: [-.25, .95, 0],
  m: [.4, -.9, .05]
}), ballKey(.18, "L", [2, 53, 24], {
  m: [.4, -.9, .05]
}), ballKey(.25, "L", [2, 55, 24], {
  m: [.4, -.9, .05]
}), ballKey(.32, "RL", [2, 54, 24], {
  n: [-.25, .95, 0],
  m: [.4, -.9, .05]
}), inboundHands(.44, [-4, 52, 20])]);
const peekIntro = createInbound("peek", .64, [keyframe(.1, {
  hip: [-2, -9, -1],
  pel: [12, 4, -2],
  sp: [6, 8, -2],
  hd: [0, 34, 2],
  look: .3,
  R: [-10, 32, -10, 88],
  L: [40, 12, -48, 84]
}), keyframe(.19, {
  hip: [-3.5, -8, -1],
  pel: [10, 9, -3],
  sp: [3, 17, -4],
  hd: [-2, 62, 4],
  look: 0,
  R: [-16, 34, -10, 86],
  L: [40, 12, -50, 82]
}, "out"), keyframe(.35, {
  hip: [-3, -8.5, -1],
  pel: [11, 7, -3],
  sp: [4, 14, -4],
  hd: [-4, 58, 5],
  look: 0
}), keyframe(.48, {
  hip: [-1, -9.5, -1],
  pel: [15, -4, -1],
  sp: [8, 0, -1],
  hd: [0, 10, 0],
  look: .7
})], [inboundHands(.13, [-16, 50, 10], [-.9, .35, -.2], [.75, -.3, .5]), inboundHands(.36, [-17, 51, 9], [-.9, .35, -.2], [.75, -.3, .5])]);
const liftIntro = createInbound("lift", .7, [keyframe(.23, {
  hip: [0, -1, 1],
  pel: [-2, 4, 0],
  sp: [-8, 4, 0],
  hd: [0, 12, 0],
  R: [146, 24, 10, 62],
  L: [146, 24, 10, 62],
  rw: [80, -46, 0],
  lw: [80, -46, 0],
  rc: [12, -2],
  lc: [12, -2],
  look: .6
}, "out"), keyframe(.4, {
  hip: [0, -1.5, 1],
  pel: [-2, -6, 0],
  sp: [-8, -8, 0],
  hd: [0, -22, 0],
  look: .4
}), keyframe(.56, {
  hip: [0, -9, -1],
  pel: [12, -8, 0],
  sp: [6, -4, 0],
  hd: [0, -4, 0],
  R: [46, 28, -14, 98],
  L: [56, 20, -36, 92],
  rw: [30, -34, 0],
  lw: [34, -26, 0],
  rc: [2, 0],
  lc: [2, 0],
  look: 1
})], [inboundHands(.09, [-4, 62, 22], [-.9, 0, -.35], [.9, 0, -.35]), inboundHands(.17, [-1, 86, 25], [-.9, -.2, -.35], [.9, -.2, -.35]), inboundHands(.25, [0, 102, 16], [-.88, -.3, -.3], [.88, -.3, -.3]), inboundHands(.4, [-1, 102, 15], [-.88, -.3, -.3], [.88, -.3, -.3]), inboundHands(.55, [-4, 68, 22], [-.9, 0, -.35], [.9, 0, -.35])]);
const beckonIntro = createInbound("beckon", .68, [keyframe(.14, {
  hip: [-2, -7, 0],
  pel: [9, -14, -2],
  sp: [4, -10, -3],
  hd: [-4, 0, -4],
  R: [-12, 32, 4, 82],
  L: [74, 24, -14, 34],
  lw: [-60, -4, 0],
  lf: [8, -20],
  lc: [2, 6]
}), keyframe(.25, {
  L: [80, 22, -12, 52],
  lw: [-66, 30, 0],
  lf: [66, 6]
}), keyframe(.34, {
  hip: [-2, -7.5, 0],
  L: [76, 24, -14, 34],
  lw: [-60, -4, 0],
  lf: [10, -18]
}), keyframe(.44, {
  hd: [-4, 0, -3],
  L: [80, 22, -12, 52],
  lw: [-66, 30, 0],
  lf: [66, 6]
}), keyframe(.56, {
  hip: [-1, -9, -1],
  pel: [14, -12, 0],
  sp: [9, -8, 0],
  L: [50, 18, -34, 76],
  lw: [0, -10, 0],
  lf: [16, -18],
  lc: [0, 0]
})], [ballKey(.13, "R", [-19, 50, 6], {
  n: [-.8, -.35, .45]
}), ballKey(.46, "R", [-19, 50, 6], {
  n: [-.8, -.35, .45]
})]);
const inboundPool = athlete => [sweepIntro, kneadIntro, slapIntro, peekIntro, liftIntro, beckonIntro].map(bit => {
  const value = athlete.quirk(`bit/${bit.name}`);
  return {
    bit,
    w: value < .2 ? 0 : .3 + value * value * 1.8
  };
});
const readyStance = {
  hip: [0, -6.5, -1],
  pel: [15, 0, 0],
  sp: [9, 0, 0],
  hd: [0, 0, 0],
  look: 1,
  L: [24, 24, 2, 58],
  R: [22, 25, 2, 62],
  lw: [24, -4, 0],
  rw: [24, -4, 0],
  lf: [20, -6],
  rf: [18, -8],
  lc: [0, 0],
  rc: [0, 0]
};
const waitDefaults = {
  base: readyStance,
  run: false,
  live: .25
};
const attackingWeight = (actor, situation) => situation.teamHasBall ? 1 : 0;
const freshWeight = actor => 1.1 - actor.tired;
const rocksGesture = createAuthoredGesture("rocks", 1.6, [keyframe(0, readyStance), keyframe(.2, {
  hip: [0, -10, -2],
  pel: [21, 0, 0],
  sp: [12, 0, 0],
  ...pairedArms([30, 24, 2, 60], [24, -8, 0], [14, -12])
}, "out"), keyframe(.44, {
  hip: [6.4, -10.6, -2],
  pel: [20, -5, -8],
  sp: [12, 8, 9],
  L: [12, 36, 2, 46],
  R: [38, 20, -4, 78]
}), keyframe(.8, {
  hip: [-6.4, -10.8, -2],
  pel: [20, 5, 8],
  sp: [12, -8, -9],
  R: [12, 36, 2, 46],
  L: [38, 20, -4, 78]
}), keyframe(1.14, {
  hip: [3.4, -8.4, -1],
  pel: [17, -3, -4],
  sp: [10, 4, 5],
  L: [20, 30, 2, 54],
  R: [28, 24, 0, 66]
}), keyframe(1.6, readyStance)], {
  ...waitDefaults,
  when: freshWeight,
  steps: [createScriptedStep("L", .03, .19, 14, 3, 14, 4), createScriptedStep("R", .1, .26, -14, 0, -18, 4), createScriptedStep("R", .42, .57, -16, -1, -22, 4), createScriptedStep("L", .78, .93, 16, 4, 18, 4), createScriptedStep("R", 1.12, 1.28, -10.5, -2.5, -14, 3.5), createScriptedStep("L", 1.27, 1.44, 10.5, 2.5, 12, 3.5)]
});
const jabsGesture = createAuthoredGesture("jabs", 1.2, [keyframe(0, readyStance), keyframe(.13, {
  hip: [-3.5, -7, -2.5],
  pel: [14, -8, 4],
  sp: [8, -10, -5],
  L: [36, 20, -6, 78],
  R: [-8, 22, 0, 62],
  lf: [44, 6],
  rf: [44, 6]
}, "out"), keyframe(.34, {
  hip: [7.5, -13.5, 6.5],
  pel: [27, 15, -9],
  sp: [15, 14, 9],
  L: [-26, 24, 0, 74],
  R: [58, 12, -12, 86],
  lf: [54, 12],
  rf: [54, 12]
}, "hit"), keyframe(.48, {
  hip: [7, -13, 6],
  sp: [14, 12, 9]
}), keyframe(.76, {
  hip: [-3, -7, -3],
  pel: [11, -8, 4],
  sp: [6, -6, -5],
  L: [30, 30, 0, 50],
  R: [10, 34, 0, 40],
  lf: [12, -14],
  rf: [12, -14]
}, "out"), keyframe(1.2, readyStance)], {
  ...waitDefaults,
  side: "any",
  when: attackingWeight,
  steps: [createScriptedStep("L", .09, .31, 18, 24, 6, 5, 18), createScriptedStep("L", .5, .75, 10, 2, 12, 5), createScriptedStep("R", .68, .86, -11, -6, -20, 3.5)]
});
const oversGesture = createAuthoredGesture("overs", 1.3, [keyframe(0, readyStance), keyframe(.24, {
  hip: [2.8, -6.5, -1.4],
  pel: [11, 15, -3],
  sp: [6, 24, 5],
  hd: [0, 0, -4],
  L: [-12, 28, 8, 44],
  lw: [-10, -20, 0],
  lf: [6, -20],
  lc: [3, -4],
  R: [34, 14, -10, 74]
}, "out"), keyframe(.6, {
  hip: [3.2, -6, -1],
  sp: [6, 27, 5],
  L: [-20, 34, 8, 34],
  hd: [0, 0, -6]
}), keyframe(.86, {
  hip: [-1, -7.4, 0],
  pel: [16, -5, 2],
  sp: [10, -5, -2],
  L: [28, 26, 0, 60],
  lw: [20, -6, 0],
  hd: [0, 0, 1]
}, "out"), keyframe(1.3, readyStance)], {
  ...waitDefaults,
  side: "toward",
  eyes: "man",
  when: value => value.oppDist < 9 ? 1.2 : .2,
  steps: [createScriptedStep("L", .03, .21, 13, -6, 40, 4), createScriptedStep("L", .82, 1, 10, 3, 12, 4), createScriptedStep("R", .94, 1.1, -10, -3, -16, 3)]
});
const drumInterval = .105;
const drumHits = Array.from({
  length: 7
}, (first, second) => createScriptedStep(second % 2 ? "R" : "L", .06 + second * drumInterval, .06 + (second + 1.35) * drumInterval, second % 2 ? -12 : 12, second % 2 ? -1 : 2, second % 2 ? -15 : 13, 4.5, 12));
const drumsGesture = createAuthoredGesture("drums", 1.25, [keyframe(0, readyStance), keyframe(.16, {
  hip: [0, -10, 0],
  pel: [22, 0, 0],
  sp: [12, 0, 0],
  ...pairedArms([42, 22, -6, 76], [16, -10, 0], [14, -12])
}, "out"), ...Array.from({
  length: 4
}, (first, second) => keyframe(.3 + second * .16, {
  hip: [second % 2 ? -1.6 : 1.6, -9.4 + second % 2, 0],
  sp: [12, second % 2 ? -4 : 4, 0]
})), keyframe(.96, {
  hip: [0, -7, -1],
  pel: [16, 0, 0],
  sp: [9, 0, 0],
  ...pairedArms([26, 26, 0, 58], [22, -4, 0], [18, -8])
}), keyframe(1.25, readyStance)], {
  ...waitDefaults,
  when: freshWeight,
  steps: drumHits
});
const leansGesture = createAuthoredGesture("leans", 2.1, [keyframe(0, readyStance), keyframe(.32, {
  hip: [0, -8, -6],
  pel: [34, 0, 2],
  sp: [25, 0, 2],
  ...pairedArms([24, 10, 4, 18], [58, -26, 0], [16, 4], [9, 6])
}, "out"), keyframe(.68, {
  hip: [1.5, -7.4, -6],
  sp: [18, 0, 4],
  lc: [15, 2],
  rc: [15, 2]
}), keyframe(1.02, {
  hip: [1.8, -8.6, -6],
  sp: [28, 0, 3],
  lc: [7, 6],
  rc: [7, 6]
}), keyframe(1.36, {
  hip: [-1, -7.6, -6],
  sp: [19, 0, -2],
  lc: [15, 2],
  rc: [15, 2]
}), keyframe(1.66, {
  hip: [0, -9, -3],
  pel: [22, 0, 0],
  sp: [15, 0, 0],
  ...pairedArms([20, 24, 4, 40], [30, -10, 0], [14, -4])
}, "out"), keyframe(2.1, readyStance)], {
  ...waitDefaults,
  ends: .4,
  touch: bothHands(.34, 1.52, kneeTargets, .22),
  when: value => .45 + 3 * value.tired,
  steps: [createScriptedStep("L", .04, .24, 13, 2, 18, 3), createScriptedStep("R", .12, .32, -13, 0, -20, 3), createScriptedStep("R", 1.6, 1.78, -10.5, -3, -14, 3)]
});
const easesGesture = createAuthoredGesture("eases", 1.7, [keyframe(0, readyStance), keyframe(.3, {
  hip: [6.6, -3.4, 0],
  pel: [5, -9, -10],
  sp: [4, 10, 12],
  hd: [0, 0, -4],
  L: [2, 16, 4, 26],
  R: [8, 22, 0, 36],
  lf: [28, 4],
  rf: [28, 4],
  lw: [24, 8, 0],
  rw: [24, 8, 0],
  lc: [-3, 0],
  rc: [4, 0]
}, "out"), keyframe(.72, {
  hip: [7, -2.8, 0],
  sp: [3, 12, 13]
}), keyframe(1.06, {
  hip: [-2, -7.6, -1],
  pel: [14, 6, 3],
  sp: [9, -6, -4],
  hd: [0, 0, 2],
  ...pairedArms([26, 26, 2, 56], [24, -4, 0], [18, -8])
}, "out"), keyframe(1.7, readyStance)], {
  ...waitDefaults,
  side: "any",
  steps: [createScriptedStep("R", .12, .34, -13, 6, -34, 3.5), createScriptedStep("R", .9, 1.08, -11, -4, -16, 4), createScriptedStep("L", 1.1, 1.27, 11, 3, 13, 3)]
});
const whilePlaying = (gesture, when = gesture.when) => ({
  ...gesture,
  when,
  play: true
});
// Pair the 13 live-play waiting gestures with their base weights from rocks through akimbo, marking copies for play without changing the shared originals.
const liveWaitGestures = [[rocksGesture, 1.2], [jabsGesture, 1.2], [oversGesture, 1], [drumsGesture, 1], [leansGesture, .8], [easesGesture, 1], [hopGesture, .8], [clapGesture, .4], [shakeGesture, .45], [solesGesture, .25], [shortsGesture, .3], [wipeGesture, .2], [akimboStance, .35]].map(([item, item2]) => [whilePlaying(item), item2]);
// Scale each base weight by (0.45 + 0.9 × quirk("waits/" + name)), then rank a copy by quirk("likes/" + name) to boost the top two by factors of 2.4 and 2 without changing draw order.
function buildLiveWaitPool(athleteProfile) {
  const weightedGestures = liveWaitGestures.map(([bit, item]) => ({
    bit,
    w: item * (.45 + .9 * athleteProfile.quirk(`waits/${bit.name}`))
  }));
  const rankedByPreference = [...weightedGestures].sort((left, right) => athleteProfile.quirk(`likes/${right.bit.name}`) - athleteProfile.quirk(`likes/${left.bit.name}`));
  rankedByPreference[0].w *= 2.4;
  rankedByPreference[1].w *= 2;
  return weightedGestures;
}
const allLiveWaits = liveWaitGestures.map(item => item[0]);
const idleChoices = {
  bounce: ["hop", "shake", "clap", "shorts", "ghost", "beckon"],
  heavy: ["hitch", "shrug", "open", "wipe", "palms", "arch"],
  cool: ["face", "nod", "neck", "chew", "across"],
  stoic: ["nod", "neck", "mark", "arch", "across", "clock", "soles"],
  loose: ["shrug", "groove", "hair", "scuff", "windmill", "shake"],
  proud: ["stroke", "shrug", "mark", "clap", "arch", "windmill"]
};
const commonHabits = ["open", "knees", "arch", "brow", "shorts", "clap"];

export { akimboStance, allLiveWaits, backShift, ballArcKey, ballBounceKey, ballKey, ballRollKey, baseAweGestures, baseGriefGestures, baseJoyGestures, baseShameGestures, beardTarget, beltTargets, bicepTarget, bothHands, bothSides, browTarget, buildCelebrationPool, buildLiveWaitPool, cheekTargets, chestTarget, chinTarget, claspTargets, clipWithTail, closedHands, commonCelebrations, commonHabits, compileBallPath, createChannelClip, createSparsePoseClip, dribbleCurve, fingertipKey, foldedHandTargets, gestureWeightsByAthlete, glassContact, glassesTarget, hailStance, headbandTargets, heldBallKey, highFiveTime, highHipTargets, idleChoices, idleGestures, inboundPool, kneeTargets, lapelTargets, lerpChannels, lowHipTargets, mirrorBallSample, mirrorTouchTarget, newBallSample, offGlassKey, offeringTargets, offsetChannels, pairedArms, pocketRoutine, proppedStance, recordedGestures, recordingKeys, relaxedArms, relaxedPose, repeatTouch, sampleBallPath, sampleDribble, shirtTargets, shrugsStance, signatureCelebration, signatureHabits, slackStance, stanceSteps, stanceWeights, talksStance, teammatePairs, templeTargets, touchWindow, varyBallPath, wavesStance, weightLeft, weightRight, wellStance, withLift, wristTarget }
