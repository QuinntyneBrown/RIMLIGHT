// Individual style, gestures, samples and blending. See issues 065.

import { akimboStance, allLiveWaits, backShift, ballKey, baseAweGestures, baseGriefGestures, baseJoyGestures, baseShameGestures, buildCelebrationPool, buildLiveWaitPool, commonCelebrations, commonHabits, compileBallPath, dribbleCurve, gestureWeightsByAthlete, hailStance, highFiveTime, idleChoices, idleGestures, inboundPool, newBallSample, proppedStance, recordedGestures, sampleBallPath, sampleDribble, shrugsStance, signatureCelebration, signatureHabits, slackStance, stanceWeights, talksStance, teammatePairs, varyBallPath, wavesStance, wellStance } from './poses.js'
import { addChannel, applyPose, armChannels, blendPose, blendYaw, captureHz, claviclePitch, clavicleRoll, contactTicksPerFrame, dampingFactor, decaySpring, elbowBend, featureCount, featureWeights, fingerCurl, followPoint, footChannels, footForward, footHeightFeatures, footLiftFeatures, footOffset, footPositionFeatures, footSideways, footVelocityFeatures, footYaw, freeWeight, futureSeconds, headPitch, headRoll, headYaw, headingFeatures, hipHeightFeature, hipSpeedFeature, hipX, hipY, hipZ, keyframe, kneeBend, lazyClip, leanFeature, leftArm, leftLeg, lookWeight, makePose, mirrorPose, motionClamp, motionLerp, motionPace, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, pelvisYaw, plantFeatures, poseSize, radiansPerTurn, recordedChannels, recordedPoseChannels, rightArm, rightLeg, rootVelocity, sampleKeyframes, sampleMotionFrame, shoulderPitch, shoulderSpread, shoulderTwist, smoothMax, spinePitch, spineRoll, spineYaw, thighPitch, thighSpread, thighTwist, thumbCurl, toDegrees, toeFeatures, twistFeature, unitsPerMeter, velocityFeatures, wristPitch, wristRoll, wristYaw } from '../motion/decoder.js'
import { getMotion } from '../motion/load.js'
import { hashText } from '../match/math.js'
import { athleteActions, ballRadius, courtDimensions, matchPhases } from '../catalog/rules.js'
import { contactsHelper1 } from './contacts.js'
import styleTable15 from '../data/animation/style/styleTable15.json' with {type:'json'}

const idleActivity = {
  stoic: .5,
  cool: .7,
  proud: .95,
  loose: .95,
  heavy: 1.05,
  bounce: 1.2
};
const readHabit = token => {
  const [value, side] = token.split(":");
  const value2 = idleGestures[value] ?? recordedGestures.find(entry => entry.name === value);
  if (value2 && side) {
    return {
      ...value2,
      side
    };
  }
  return value2;
};
// Weight gestures by idle style and stable quirks, keeping the first habit per name and appending signature habits only for IDs with positive habit weights.
function buildAthleteGesturePools(persona) {
  const {
    idle: idleStyle
  } = persona.style;
  const signatureEntries = gestureWeightsByAthlete[persona.def.id] ?? [];
  const reactionWeight = value2 => {
    const value3 = persona.quirk(`bit/${value2}`);
    if (value3 < .16) {
      return 0;
    }
    return .25 + 2.2 * value3 * value3;
  };
  const habitsByName = new Map();
  const addMissingHabits = (first, second) => {
    for (const item of first) {
      const bit2 = readHabit(item);
      if (bit2 && !habitsByName.has(bit2.name)) {
        habitsByName.set(bit2.name, {
          bit: bit2,
          w: second * (.6 + .8 * persona.quirk(item))
        });
      }
    }
  };
  for (const bit of recordedGestures) {
    const value = stanceWeights[idleStyle][bit.name];
    if (value) {
      habitsByName.set(bit.name, {
        bit,
        w: value * (.5 + persona.quirk(bit.name))
      });
    }
  }
  addMissingHabits(signatureHabits[persona.def.id] ?? [], .7);
  addMissingHabits(idleChoices[idleStyle], .45);
  addMissingHabits(commonHabits, .35);
  const weightReactions = (items, second = 0) => {
    const items2 = items.map(bit3 => ({
      bit: bit3,
      w: bit3.name === "thanks" || bit3.name === "shutter" ? 1 : reactionWeight(bit3.name)
    }));
    for (const [bit2,, signatureEntrie] of signatureEntries) {
      if (second && signatureEntrie) {
        items2.push({
          bit: bit2,
          w: signatureEntrie * second
        });
      }
    }
    return items2.filter(item => item.w > 0);
  };
  const weightExpressions = (...items) => items.map(([bit2, item]) => ({
    bit: bit2,
    w: item * (.6 + .8 * persona.quirk(`says/${bit2.name}`))
  }));
  const joyPool = [...weightReactions(baseJoyGestures, 1), ...weightExpressions([hailStance, 2.4], [wavesStance, 1.2], [talksStance, 1])];
  const awePool = [...weightReactions(baseAweGestures, .4), ...weightExpressions([wellStance, 1], [talksStance, 1.4], [hailStance, 1])];
  const griefPool = [...weightReactions(baseGriefGestures), ...weightExpressions([slackStance, 3.2], [shrugsStance, 3], [wellStance, 3], [talksStance, 2.4], [proppedStance, 1.4], [akimboStance, 1.4])];
  const shamePool = [...weightReactions(baseShameGestures), ...weightExpressions([slackStance, 2.4], [shrugsStance, 2.4], [akimboStance, 1.4], [proppedStance, 1.4])];
  const habitPool = [...habitsByName.values(), ...signatureEntries.filter(item => item[1] > 0).map(([bit2, item]) => ({
    bit: bit2,
    w: item * 1.3
  }))];
  return {
    heat: idleActivity[idleStyle] * (.75 + .35 * persona.style.flair),
    habits: habitPool,
    joy: joyPool,
    awe: awePool,
    grief: griefPool,
    shame: shamePool,
    great: buildCelebrationPool(persona),
    throwIns: inboundPool(persona),
    waits: buildLiveWaitPool(persona),
    all: [...new Map([...recordedGestures, ...teammatePairs.map(item => item.bit), ...Object.values(idleGestures), ...baseJoyGestures, ...baseAweGestures, ...baseGriefGestures, ...baseShameGestures, ...Object.values(gestureWeightsByAthlete).flat().map(item => item[0]), ...Object.values(signatureCelebration), ...commonCelebrations, ...allLiveWaits.filter(entry => !(entry.name in idleGestures) && !recordedGestures.some(entry2 => entry2.name === entry.name))].filter(item => typeof item == "object" && "score" in item).map(entry => [entry.name, entry])).values()]
  };
}
const styleHelper1 = (first, ...shoes) => {
  const pose = makePose(first);
  const pose2 = new Float64Array(poseSize);
  mirrorPose(pose2, pose);
  return [{
    pose,
    shoes,
    own: [0, 0]
  }, {
    pose: pose2,
    shoes: [-shoes[4], shoes[5], shoes[6], shoes[7], -shoes[0], shoes[1], shoes[2], shoes[3]],
    own: [0, 0]
  }];
};
const styleHelper2 = ([value, value2], y, z) => [{
  ...value,
  own: [y, z]
}, {
  ...value2,
  own: [z, y]
}];
const styleSettings1 = {
  bounce: styleHelper1({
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
  heavy: styleHelper1({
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
  cool: styleHelper2(styleHelper1({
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
  stoic: styleHelper1({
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
  loose: styleHelper1({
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
  proud: styleHelper1({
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
  lazy: styleHelper1({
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
  side: styleHelper1({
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
  toe: styleHelper1({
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
  wide: styleHelper1({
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
  slouch: styleHelper1({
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
  front: styleHelper1({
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
const styleSettings2 = {
  bounce: ["bounce", "front", "bounce", "lazy", "side"],
  heavy: ["heavy", "wide", "heavy", "slouch", "stoic"],
  cool: ["cool", "lazy", "toe", "cool", "side"],
  stoic: ["stoic", "side", "stoic", "wide"],
  loose: ["loose", "slouch", "toe", "loose", "lazy"],
  proud: ["proud", "wide", "proud", "side", "lazy"]
};
const styleTable1 = [styleHelper1({
  hip: [0, -6, -1],
  pel: [15, 5, 0],
  sp: [9, -4, 0],
  L: [27, 33, 8, 60],
  R: [17, 28, 4, 50],
  lw: [22, -8, 0],
  rw: [24, -8, 0],
  lf: [18, -10],
  rf: [18, -12]
}, 10.5, 3, 12, 4, -10.5, -3, 14, 8), styleHelper1({
  hip: [1.4, -7, 1.4],
  pel: [20, -13, -2],
  sp: [8, 9, 2],
  L: [20, 22, 2, 66],
  R: [36, 24, -4, 58],
  lw: [20, -4, 0],
  rw: [16, -14, 0],
  lf: [22, -6],
  rf: [14, -14]
}, 8, 10, 2, 0, -8.5, -8, 26, 18), styleHelper1({
  hip: [-1.6, -3.4, 0],
  pel: [7, 9, 3],
  sp: [6, -9, -4],
  L: [16, 18, -10, 84],
  R: [6, 20, -2, 70],
  lw: [24, 0, 0],
  rw: [26, 0, 0],
  lf: [32, 0],
  rf: [30, 0]
}, 7.5, 4, 16, 12, -7, -3, 10, 5), styleHelper1({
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
const styleHelper3 = (act, from, to, rate = 1) => ({
  act,
  from,
  to,
  rate,
  reel: null,
  mean: [new Float64Array(recordedChannels), new Float64Array(recordedChannels)]
});
const styleSettings3 = {
  shift: styleHelper3("wait", 5.1, 15.8),
  still: styleHelper3("wait", .1, 3),
  looks: styleHelper3("hang", 6.5, 12.1),
  rocks: styleHelper3("idle", .2, 10),
  slow: styleHelper3("idle", .2, 10, .72),
  sways: styleHelper3("low", 3.6, 14.4)
};
const styleTable2 = [styleHelper3("wait", .1, 3), styleHelper3("wait", 6.3, 8.85), styleHelper3("hang", 6.5, 12.1), styleHelper3("hang2", .2, 3.4), styleHelper3("hang", 6.5, 12.1, .8)];
const styleSettings4 = {
  bounce: {
    body: [styleSettings3.rocks, styleSettings3.shift, styleSettings3.sways, styleSettings3.looks],
    much: 1.05
  },
  heavy: {
    body: [styleSettings3.shift, styleSettings3.slow, styleSettings3.looks, styleSettings3.shift],
    much: 1
  },
  cool: {
    body: [styleSettings3.shift, styleSettings3.looks, styleSettings3.shift, styleSettings3.slow],
    much: 1
  },
  stoic: {
    body: [styleSettings3.shift, styleSettings3.looks, styleSettings3.still, styleSettings3.shift],
    much: .9
  },
  loose: {
    body: [styleSettings3.slow, styleSettings3.shift, styleSettings3.sways, styleSettings3.looks],
    much: 1.2
  },
  proud: {
    body: [styleSettings3.shift, styleSettings3.looks, styleSettings3.slow],
    much: 1
  }
};
const styleTable3 = [styleSettings3.rocks, styleSettings3.sways, styleHelper3("low", 3.6, 14.4, 1.12)];
const styleTable4 = [2, 12, 2, 24, 22, 7, 0];
const styleTable5 = [20, 28, 2, 62, 22, -7, 0];
const styleObject1 = new Float64Array(recordedChannels);
const styleObject2 = new Float64Array(recordedChannels);
// Retry missing actions on later calls and cache the reel and both orientations’ channel means for the lifetime of the window, sampling at roughly 12 Hz including both endpoints.
function resolveIdleReel(idleWindow) {
  if (idleWindow.reel) {
    return idleWindow.reel;
  }
  const reel = getMotion()?.acts.get(idleWindow.act);
  if (!reel) {
    return null;
  }
  const intervalCount = Math.round((idleWindow.to - idleWindow.from) * 12);
  for (let index = 0; index < 2; index++) {
    for (let index2 = 0; index2 <= intervalCount; index2++) {
      sampleMotionFrame(reel, (motionLerp(idleWindow.from, idleWindow.to, index2 / intervalCount) - reel.from) * captureHz, index > 0, styleObject1, styleObject2);
      for (let index3 = 0; index3 < recordedChannels; index3++) {
        idleWindow.mean[index][index3] += styleObject1[index3] / (intervalCount + 1);
      }
    }
  }
  return idleWindow.reel = reel;
}
const styleLimit1 = .985;
const styleValue1 = 2 * Math.asin(styleLimit1);
const styleHelper4 = (first, second) => {
  const value = first.to - first.from;
  return first.from + value * (.5 - Math.asin(styleLimit1 * Math.cos(radiansPerTurn * second / (2 * value))) / styleValue1);
};
const styleHelper5 = (first, second) => {
  const value = Math.sin(second * 127.1 + first * 311.7) * 43758.5453;
  return value - Math.floor(value);
};
const styleHelper6 = (x, y, z) => {
  const apply = value2 => Math.floor(styleHelper5(y, value2) * x);
  const value = apply(z);
  if (x > 1 && value === apply(z - 1)) {
    return (value + 1) % x;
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
    const window2 = windows[styleHelper6(windows.length, layerSeed, value2)];
    const value3 = value > .002 ? resolveIdleReel(window2) : null;
    if (!value3) {
      continue;
    }
    const matches = styleHelper5(layerSeed + .61, value2) < .5;
    sampleMotionFrame(value3, (styleHelper4(window2, (elapsedSeconds + index2 * periodSeconds) * playbackRate * window2.rate + styleHelper5(layerSeed + .83, value2) * 40) - value3.from) * captureHz, matches, styleObject1, styleObject2);
    const value4 = window2.mean[matches ? 1 : 0];
    for (let index3 = firstChannel; index3 < endChannelExclusive; index3++) {
      output[index3] += value * (index3 < 12 ? styleObject1[index3] - value4[index3] : styleObject1[index3]);
    }
    weightedPitch += value * (styleObject1[pelvisPitch] + styleObject1[spinePitch]);
  }
  return weightedPitch;
}
const styleObject3 = new Float64Array(recordedChannels);
function styleHelper7(x, y, z, w = 1) {
  x[hipX] += w * styleObject3[hipX] * .8 * y;
  x[hipY] += styleObject3[hipY] * .6 * y;
  x[hipZ] += styleObject3[hipZ] * .7 * y;
  x[pelvisPitch] += styleObject3[pelvisPitch] * y;
  x[pelvisYaw] += w * styleObject3[pelvisYaw] * .8 * y;
  x[pelvisRoll] += w * styleObject3[pelvisRoll] * y;
  x[spinePitch] += styleObject3[spinePitch] * .7 * y;
  x[spineYaw] += w * styleObject3[spineYaw] * y;
  x[spineRoll] += w * styleObject3[spineRoll] * y;
  x[headPitch] += styleObject3[headPitch] * .7 * z;
  x[headYaw] += w * styleObject3[headYaw] * .75 * z;
  x[headRoll] += w * styleObject3[headRoll] * .8 * z;
}
function styleHelper8(value, value2, value3, value4, value5) {
  const value6 = styleSettings4[value3.idle];
  const seed = value3.seed;
  const value7 = value4 * value6.much * motionLerp(.85, 1.15, styleHelper5(seed, 12));
  sampleIdleLayers(value6.body, seed * 5.1, value2.time, motionLerp(6, 9.5, styleHelper5(seed, 13)), 1.2, motionLerp(.86, 1.1, styleHelper5(seed, 11)), styleObject3, 0, 12);
  styleHelper7(value, value7, value7, value5);
}
// Sample body and arms together for the alert layer or independently for relaxed arms, preserving each arm in proportion to its authored weight.
function overlayRecordedIdle(pose, authoredArmWeights, motion, style, alertLayer) {
  const idleProfile = styleSettings4[style.idle];
  const styleSeed = style.seed;
  const timeSeconds = motion.time;
  const playbackRate = alertLayer ? 1.05 : motionLerp(.86, 1.1, styleHelper5(styleSeed, 11));
  const bodyWeight = (alertLayer ? .85 : idleProfile.much) * motionLerp(.85, 1.15, styleHelper5(styleSeed, 12));
  const headWeight = alertLayer ? .25 : bodyWeight * (1 - motionSmoothstep(.1, .5, motion.alert));
  const recordedPitch = sampleIdleLayers(alertLayer ? styleTable3 : idleProfile.body, styleSeed * 5.1 + alertLayer * 3.7, timeSeconds, alertLayer ? 4.3 : motionLerp(6, 9.5, styleHelper5(styleSeed, 13)), 1.2, playbackRate, styleObject3, 0, alertLayer ? 26 : 12);
  styleHelper7(pose, bodyWeight, headWeight);
  const posedPitch = pose[pelvisPitch] + pose[spinePitch];
  const armBaseline = alertLayer ? styleTable5 : styleTable4;
  for (let index = 0; index < 2; index++) {
    const value = index ? rightArm : leftArm;
    const value2 = index ? 19 : 12;
    const value3 = 1 - authoredArmWeights[index];
    if (value3 < .01) {
      continue;
    }
    const value4 = alertLayer ? recordedPitch : sampleIdleLayers(styleTable2, styleSeed * 3.3 + index * 1.9, timeSeconds, motionLerp(4.6, 7.4, styleHelper5(styleSeed + index, 14)), 1.3, playbackRate, styleObject3, value2, value2 + 7);
    const value5 = alertLayer ? .45 : .4;
    const apply = (first, second) => {
      pose[value + first] += (second + (pose[value + first] - armBaseline[first]) * value5 - pose[value + first]) * value3;
    };
    const value6 = styleObject3[value2] + .85 * (posedPitch - value4) + 7 * (styleHelper5(styleSeed + index * .31, 21) - .5);
    apply(shoulderPitch, value6);
    apply(shoulderSpread, styleObject3[value2 + 1] + 1.5 + (style.width - 1) * 10 + style.heavy * 4 + 4 * styleHelper5(styleSeed + index * .31, 22));
    apply(shoulderTwist, styleObject3[value2 + 2] * .7);
    apply(elbowBend, Math.max(6, styleObject3[value2 + 3] - 4 + 12 * (styleHelper5(styleSeed + index * .31, 23) - .5)));
    apply(wristPitch, styleObject3[value2 + 4] + 14 * (styleHelper5(styleSeed + index * .31, 24) - .3));
    apply(wristYaw, styleObject3[value2 + 5] + 3);
    apply(wristRoll, styleObject3[value2 + 6] * .7);
    pose[value + clavicleRoll] += motionClamp(pose[value + shoulderPitch] * .06, -5, 6) * value3;
  }
}
const styleTable6 = [[0, 6, 0, .62], [6, 9, .08, .75], [9, 12, .02, .5], [leftArm, leftArm + armChannels, .12, .85], [rightArm, rightArm + armChannels, .2, 1]];
function styleHelper9(values, y, z, w) {
  return values[styleHelper6(values.length, y, z)][styleHelper5(y + .37, z) < w ? 0 : 1];
}
const styleObject4 = new Map(Object.keys(styleSettings2).map(item => [item, styleSettings2[item].map(item2 => styleSettings1[item2])]));
const styleObject5 = new Float64Array(poseSize);
const styleTable7 = [0, 0];
const styleHelper10 = value => (getMotion() ? motionLerp(6.5, 11, styleHelper5(value.seed, 3)) : motionLerp(3.6, 6, styleHelper5(value.seed, 3))) * (value.idle === "bounce" ? .7 : value.idle === "stoic" ? 1.5 : 1);
function styleHelper11(x, y, z) {
  const value = styleHelper10(y);
  const value2 = x.time / value + y.seed * 13;
  const rounded = Math.floor(value2);
  const ratio = (value2 - rounded) * value / 1.05;
  const value3 = styleObject4.get(y.idle);
  return motionLerp(styleHelper9(value3, y.seed, rounded - 1, .62).own[z], styleHelper9(value3, y.seed, rounded, .62).own[z], z ? motionSmoothstep(.2, 1, ratio) : motionSmoothstep(.12, .85, ratio));
}
// Blend relaxed and alert poses with staggered joint and shoe transitions, scaling alertness by 0.7 for stoic and 0.92 otherwise and reporting whether recorded overlays are available.
function blendIdlePose(pose, motion, style) {
  const shoes = motion.shoes;
  const alertWeight = motion.alert * (style.idle === "stoic" ? .7 : .92);
  const hasRecordedIdle = !!resolveIdleReel(styleSettings3.shift);
  shoes.fill(0);
  pose.fill(0);
  for (let index = 0; index < 2; index++) {
    const value = index ? alertWeight : 1 - alertWeight;
    if (value < .004) {
      continue;
    }
    const value2 = index ? styleTable1 : styleObject4.get(style.idle);
    const value3 = index ? motionLerp(1.5, 2.3, style.seed) : styleHelper10(style);
    const value4 = motion.time / value3 + style.seed * 13 + index * .4;
    const rounded = Math.floor(value4);
    const ratio = (value4 - rounded) * value3 / (index ? .62 : 1.05);
    const value5 = style.seed + index * 3.3;
    const value6 = styleHelper9(value2, value5, rounded - 1, .62);
    const value7 = styleHelper9(value2, value5, rounded, .62);
    for (const [item, item2, item3, item4] of styleTable6) {
      const value8 = motionSmoothstep(item3, item4, ratio);
      for (let index2 = item; index2 < item2; index2++) {
        styleObject5[index2] = value6.pose[index2] + (value7.pose[index2] - value6.pose[index2]) * value8;
      }
    }
    for (let index3 = rightArm + armChannels; index3 < poseSize; index3++) {
      styleObject5[index3] = value7.pose[index3];
    }
    if (hasRecordedIdle) {
      styleTable7[0] = motionLerp(value6.own[0], value7.own[0], motionSmoothstep(.12, .85, ratio));
      styleTable7[1] = motionLerp(value6.own[1], value7.own[1], motionSmoothstep(.2, 1, ratio));
      overlayRecordedIdle(styleObject5, styleTable7, motion, style, index);
    }
    for (let index4 = 0; index4 < poseSize; index4++) {
      pose[index4] += value * styleObject5[index4];
    }
    const value9 = motionSmoothstep(.16, .2, ratio);
    for (let index5 = 0; index5 < 8; index5++) {
      shoes[index5] += value * motionLerp(value6.shoes[index5], value7.shoes[index5], value9);
    }
  }
  return hasRecordedIdle;
}
const styleLimit2 = .6180339887498949;
const styleLimit3 = 200;
const styleLimit4 = .15;
const styleLimit5 = 70;
const styleLimit6 = 0;
const styleLimit7 = 1;
const styleLimit8 = 2;
const styleLimit9 = 3;
const styleLimit10 = 4;
const styleLimit11 = 6;
const styleLimit12 = 8;
const styleLimit13 = 9;
const styleLimit14 = 10;
const styleLimit15 = 11;
// Seed pose, foot and ball variation from the identity key, action type and sequence, warping time between fixed markers cached in a WeakMap keyed by move.
class SeededActionVariation {
  u = .5;
  trait = new Float64Array(styleLimit15);
  gain = new Float64Array(poseSize).fill(1);
  bias = new Float64Array(poseSize);
  drift = new Float64Array(poseSize);
  bend = new Float64Array(16);
  dice = new Float64Array(64);
  id;
  seed = 0;
  size = 1;
  constructor(seedKey) {
    this.id = hashText(seedKey);
  }
  roll() {
    let bits = this.seed = this.seed + 1831565813 | 0;
    bits = Math.imul(bits ^ bits >>> 15, bits | 1);
    bits ^= bits + Math.imul(bits ^ bits >>> 7, bits | 61);
    return ((bits ^ bits >>> 14) >>> 0) / 4294967296;
  }
  begin(action, variationStrength, sizeScale = 1) {
    this.size = sizeScale;
    const sequencePosition = this.id / 4294967296 + action.actSeq * styleLimit2;
    this.u = sequencePosition - Math.floor(sequencePosition);
    const {
      gain,
      bias,
      drift,
      trait: traits
    } = this;
    this.seed = this.id ^ Math.imul(action.actSeq + 1, 2654435761) ^ Math.imul(action.act + 1, 2246822507);
    for (let index16 = 0; index16 < traits.length; index16++) {
      const value4 = this.roll() * 2 - 1;
      traits[index16] = Math.sign(value4) * Math.pow(Math.abs(value4), .7) * variationStrength;
    }
    for (let index17 = 0; index17 < this.dice.length; index17++) {
      this.dice[index17] = (this.roll() + this.roll() - 1) * variationStrength;
    }
    const dice = this.dice;
    const bodyAmplitude = traits[styleLimit6];
    const armAmplitude = traits[styleLimit7];
    const sideTilt = traits[styleLimit8];
    const twist = traits[styleLimit9];
    const driftStrength = traits[styleLimit14];
    gain.fill(1);
    bias.fill(0);
    drift.fill(0);
    const bodyGain = 1 + .22 * bodyAmplitude + .14 * dice[0];
    for (const item29 of [hipX, pelvisYaw, pelvisRoll, spineYaw, spineRoll]) {
      gain[item29] = bodyGain;
    }
    for (const item30 of [pelvisPitch, spinePitch, hipY, hipZ]) {
      gain[item30] = 1 + (bodyGain - 1) * .6;
    }
    bias[hipY] = -.8 - 3.2 * bodyAmplitude + .8 * armAmplitude;
    bias[hipX] = 1.9 * sideTilt;
    bias[hipZ] = -1.2 * bodyAmplitude;
    bias[pelvisPitch] = 4.2 * bodyAmplitude;
    bias[spinePitch] = 6 * bodyAmplitude - 4.5 * armAmplitude;
    bias[pelvisRoll] = 4.6 * sideTilt;
    bias[spineRoll] = 6 * sideTilt;
    drift[spineRoll] = 4.5 * driftStrength;
    bias[pelvisYaw] = 7.5 * twist;
    bias[spineYaw] = -9 * twist + 6 * dice[1];
    drift[spineYaw] = 7 * driftStrength;
    drift[pelvisYaw] = 4 * dice[2];
    bias[headPitch] = 4.5 * traits[styleLimit12] + 1.5 * bodyAmplitude;
    bias[headYaw] = 9 * traits[styleLimit12];
    bias[headRoll] = 6 * dice[3];
    drift[headYaw] = 6 * driftStrength;
    for (let index18 = 0; index18 < 2; index18++) {
      const value5 = index18 ? rightArm : leftArm;
      const value6 = index18 ? rightLeg : leftLeg;
      const trait = traits[styleLimit10 + index18];
      const trait2 = traits[styleLimit11 + index18];
      const value7 = 4 + index18 * 8;
      const value8 = 1 + .2 * armAmplitude + .14 * dice[value7];
      for (const item31 of [shoulderPitch, shoulderSpread, shoulderTwist, elbowBend, claviclePitch, clavicleRoll]) {
        gain[value5 + item31] = value8;
      }
      bias[value5 + shoulderPitch] = 17 * trait;
      bias[value5 + shoulderSpread] = 8 * armAmplitude + 11 * trait2;
      bias[value5 + elbowBend] = -10 * armAmplitude + 17 * dice[value7 + 1] - 8 * trait;
      bias[value5 + shoulderTwist] = 10 * dice[value7 + 2];
      bias[value5 + wristPitch] = 18 * trait2;
      bias[value5 + wristYaw] = 14 * dice[value7 + 3];
      bias[value5 + fingerCurl] = -14 * armAmplitude + 12 * dice[value7 + 4];
      bias[value5 + thumbCurl] = 9 * dice[value7 + 4];
      bias[value5 + claviclePitch] = 2.8 * armAmplitude + 2 * dice[value7 + 5];
      bias[value5 + clavicleRoll] = 3 * dice[value7 + 6];
      drift[value5 + shoulderPitch] = (index18 ? -11 : 11) * driftStrength + 7 * dice[value7 + 7];
      drift[value5 + shoulderSpread] = 9 * dice[value7 + 5];
      drift[value5 + elbowBend] = 12 * dice[value7 + 6];
      gain[value6 + thighPitch] = gain[value6 + kneeBend] = 1 + .12 * bodyAmplitude;
      bias[value6 + thighPitch] = 8 * dice[20 + index18];
      bias[value6 + kneeBend] = 11 * dice[22 + index18];
      bias[value6 + thighSpread] = 4 * dice[24 + index18] + 2 * armAmplitude;
      bias[value6 + thighTwist] = 6 * dice[26 + index18];
    }
    const timingAsymmetry = traits[styleLimit13];
    for (let index19 = 0; index19 < this.bend.length; index19++) {
      this.bend[index19] = motionClamp(.07 * bodyAmplitude + (index19 & 1 ? -.1 : .1) * timingAsymmetry + .07 * dice[30 + index19], -.19, .19);
    }
  }
  toss(index16) {
    return motionClamp(this.dice[40 + index16] * 1.4, -1, 1);
  }
  warp(timeSeconds, move) {
    const markers = styleHelper13(move);
    const warpStrength = styleHelper12(move, "time");
    if (warpStrength <= 0 || timeSeconds <= markers[0] || timeSeconds >= markers[markers.length - 1]) {
      return timeSeconds;
    }
    let interval = 0;
    for (; interval < markers.length - 2 && timeSeconds >= markers[interval + 1];) {
      interval++;
    }
    const duration = markers[interval + 1] - markers[interval];
    const progress = motionUnit((timeSeconds - markers[interval]) / duration);
    const envelope = progress * (1 - progress);
    return markers[interval] + duration * (progress + this.bend[interval % this.bend.length] * warpStrength * 16 * envelope * envelope);
  }
  open(timeSeconds, move) {
    const markers = styleHelper13(move);
    let openness = 1;
    for (let index16 = 1; index16 < markers.length - 1; index16++) {
      const value4 = Math.abs(timeSeconds - markers[index16]);
      if (value4 < styleLimit4) {
        openness *= motionSmoothstep(0, styleLimit4, value4);
      }
    }
    return openness;
  }
  shape(pose, timeSeconds, move, leadArmWeights, rootWeight) {
    const poseStrength = styleHelper12(move, "pose") * (move.drawn === undefined ? 1 : 1 - motionSmoothstep(move.drawn - .2, move.drawn, timeSeconds));
    const sizeDelta = poseStrength <= 0 ? 0 : this.size - 1;
    if (poseStrength <= 0) {
      return;
    }
    const {
      mean: channelMeans,
      span: channelSpans,
      dur: duration
    } = move.clip;
    const {
      gain,
      bias,
      drift
    } = this;
    const signedProgress = 2 * motionSmoothstep(0, duration, timeSeconds) - 1;
    const originalHipY = pose[hipY];
    const rootAttenuation = 1 - .75 * motionUnit(pose[freeWeight]);
    for (let index16 = 0; index16 < poseSize; index16++) {
      const value4 = index16 < spinePitch ? poseStrength * rootAttenuation * rootWeight : index16 < leftArm ? poseStrength * rootAttenuation : index16 < leftLeg ? poseStrength * (1 - .88 * leadArmWeights[index16 < rightArm ? 0 : 1]) : poseStrength;
      const value5 = channelSpans[index16] > styleLimit3 ? 0 : channelSpans[index16] > styleLimit5 ? styleLimit5 / channelSpans[index16] : 1;
      pose[index16] = channelMeans[index16] + (pose[index16] - channelMeans[index16]) * (1 + (gain[index16] - 1) * value4 * value5) * (index16 < leftLeg ? 1 + sizeDelta * value5 : 1) + (bias[index16] + drift[index16] * signedProgress) * value4;
    }
    pose[hipY] = pose[hipY] < originalHipY ? originalHipY + (pose[hipY] - originalHipY) * motionSmoothstep(-25, -11, originalHipY) : Math.min(pose[hipY], Math.max(originalHipY, -1));
    for (const item29 of [leftArm, rightArm]) {
      pose[item29 + elbowBend] = Math.max(pose[item29 + elbowBend], 3);
    }
  }
  steps(move) {
    const footStrength = styleHelper12(move, "feet");
    const dice = this.dice;
    const stepScale = 1 + .1 * footStrength * this.trait[styleLimit6];
    if (!move.steps || footStrength <= 0) {
      return move.steps ?? null;
    }
    return move.steps.map((point, index16) => ({
      ...point,
      x: point.x * stepScale * (1 + .12 * footStrength * dice[index16 * 4 % 64]) + 2 * footStrength * dice[(index16 * 4 + 5) % 64],
      z: point.z * stepScale * (1 + .12 * footStrength * dice[(index16 * 4 + 1) % 64]) + 3 * footStrength * dice[(index16 * 4 + 2) % 64],
      yaw: point.yaw + 9 * footStrength * dice[(index16 * 4 + 3) % 64],
      h: point.h * (1 + .45 * footStrength * dice[(index16 * 4 + 2) % 64])
    }));
  }
  track(move) {
    const ballStrength = styleHelper12(move, "ball");
    const dice = this.dice;
    if (move.track && ballStrength > 0) {
      return varyBallPath(move.track, value4 => 2.2 * ballStrength * dice[(value4 + 20) % 64]);
    }
    return move.track ?? null;
  }
}
const styleHelper12 = (first, second) => first.vary === undefined ? 1 : typeof first.vary == "number" ? first.vary : first.vary[second] ?? 1;
const styleObject6 = new WeakMap();
function styleHelper13(value) {
  let result = styleObject6.get(value);
  if (!result) {
    const items = [0, value.clip.dur, ...(value.beats ?? [])];
    if (value.release !== undefined) {
      items.push(value.release);
    }
    if (value.strike) {
      items.push(value.strike.at);
    }
    if (value.rim) {
      items.push(value.rim.contact, value.rim.off);
    }
    if (value.handover !== undefined) {
      items.push(value.handover);
    }
    if (value.track) {
      for (let index = 0; index < value.track.n; index++) {
        if (value.track.floor[index] || value.track.glass[index] || index > 0 && value.track.by[index] !== value.track.by[index - 1]) {
          items.push(value.track.t[index]);
        }
      }
    }
    const value2 = [...new Set(items.filter(item => item >= 0 && item <= value.clip.dur))].sort((left, right) => left - right);
    result = Float64Array.from(value2.filter((item, index2) => !index2 || item - value2[index2 - 1] > .012));
    styleObject6.set(value, result);
  }
  return result;
}
const styleLimit16 = 2.7;
const styleLimit17 = .55;
const styleLimit18 = 2.3;
const styleLimit19 = .75;
function styleHelper14(first, second) {
  let result = Math.imul(first, 2654435761) ^ Math.imul(second + 20979, 2246822507) | 0;
  result = Math.imul(result ^ result >>> 15, result | 1);
  result ^= result + Math.imul(result ^ result >>> 7, result | 61);
  return ((result ^ result >>> 14) >>> 0) / 4294967296;
}
const styleHelper15 = value => Math.max(value.contest, value.receive, value.call, value.box, value.stance) > .25;
// Schedule idle habits, reactions and greetings while excluding the last two gestures from weighted picks and resolving mirroring from the ball hand or gesture side.
class AthleteGestureController {
  constructor(persona) {
    this.p = persona;
    this.cast = buildAthleteGesturePools(persona);
    this.id = hashText(persona.def.id) | 0;
    this.vary = new SeededActionVariation(`${persona.def.id}/life`);
  }
  move = null;
  t = 0;
  mirror = false;
  vary;
  meet = {
    x: 0,
    y: 0,
    z: 0
  };
  clap = 0;
  eyes = {
    on: false,
    x: 0,
    y: 0,
    z: 0
  };
  only = null;
  cast;
  id;
  bit = null;
  at = 0;
  rate = 1;
  done = null;
  before = null;
  turn = NaN;
  heard = -1;
  due = null;
  start = 0;
  met = -1e9;
  rest = 9;
  pace = 0;
  way = 0;
  point = 0;
  spot = {
    x: 0,
    y: 0,
    z: 0
  };
  close = {
    mine: true,
    big: 0,
    pace: 0,
    d: 0,
    diff: 0
  };
  stub = {
    act: athleteActions.None,
    actSeq: 0
  };
  reset() {
    this.drop();
    this.t = 0;
    this.due = null;
    this.turn = NaN;
    this.done = this.before = null;
    this.rest = 9;
    this.met = -1e9;
    this.pace = 0;
  }
  step(deltaSeconds, motion, player, context, actionFree) {
    const buzz = context.buzz;
    const participant = buzz?.who?.[player.id];
    const freeWithoutBall = actionFree && !motion.ball && !motion.prop;
    if (participant) {
      participant.x = player.x;
      participant.z = player.z;
      participant.yaw = player.yaw;
      participant.vx = player.vx;
      participant.vz = player.vz;
      participant.tall = this.p.def.body.height;
      if (!freeWithoutBall || participant.free > context.time) {
        participant.free = context.time;
      }
    }
    const eyeTarget = this.eyes;
    eyeTarget.on = motion.prop && !actionFree;
    eyeTarget.x = context.opp.x;
    eyeTarget.y = 1.5;
    eyeTarget.z = context.opp.z;
    this.point = 0;
    this.rest += deltaSeconds;
    this.clap = 0;
    if (!freeWithoutBall) {
      this.due = null;
    }
    if (actionFree && motion.ball && !motion.prop && context.phase === matchPhases.Inbound) {
      this.wait(deltaSeconds, motion, player, context);
      return;
    }
    this.pace = 0;
    if (!freeWithoutBall) {
      this.drop();
      return;
    }
    if (this.only) {
      this.rehearse(deltaSeconds, motion, player, context);
      return;
    }
    if (buzz && buzz.n !== this.heard) {
      this.heard = buzz.n;
      if (buzz.age < (buzz.by === player.id ? 2.6 : buzz.on === player.id ? 3.4 : .6)) {
        this.hear(buzz, motion, player, context);
      }
    }
    if (this.due && context.time >= this.start && !(participant && participant.pal >= 0)) {
      const due = this.due;
      this.due = null;
      if (context.time < this.start + 1.1 && this.may(due, motion, context, player)) {
        this.begin(due, buzz.n * 8 + 5, motion, player, context);
      }
    }
    if (participant && (this.due?.loud ?? 0) >= 1) {
      participant.free = context.time;
    }
    const greeting = participant && context.phase !== matchPhases.Live ? this.greet(buzz, participant, motion, player, context) : null;
    if (greeting) {
      this.begin(greeting, Math.round(participant.met * 10), motion, player, context);
    }
    if (this.bit) {
      this.at += deltaSeconds * this.rate;
      if (this.at < this.bit.move.clip.dur && this.may(this.bit, motion, context, player)) {
        this.act(motion, player, context);
      } else {
        this.drop();
      }
      if (participant && this.bit && (this.bit.loud ?? 0) >= 1) {
        participant.free = context.time;
      }
    }
    if (this.bit) {
      return;
    }
    if (context.phase === matchPhases.Live && motion.speed < styleLimit17 && motion.ballDist > styleLimit18) {
      const rounded = Math.floor(context.time * 2);
      if (styleHelper15(motion) || motion.calm < .3 + .6 * styleHelper14(this.id ^ 21, rounded) || this.rest < .3 + 1.1 * styleHelper14(this.id ^ 22, rounded >> 1)) {
        return;
      }
      const value4 = this.pick(this.cast.waits, rounded, -1, motion, player, context);
      if (value4) {
        this.begin(value4, rounded, motion, player, context);
      }
      return;
    }
    const habitTurn = Math.floor(context.time / styleLimit16 + (player.id % 3 * 2 + (player.id > 2 ? 1 : 0)) / 6);
    if (habitTurn === this.turn || styleHelper15(motion) || motion.speed < styleLimit17 && motion.calm < .25 || context.phase === matchPhases.Intro && this.rest > 9 && this.rest < 9.1 + 1.9 * styleHelper14(this.id, 5)) {
      return;
    }
    this.turn = habitTurn;
    const habit = this.habit(habitTurn, motion, player, context);
    if (habit) {
      this.begin(habit, habitTurn, motion, player, context);
    }
  }
  wait(deltaSeconds, motion, player, context) {
    if (this.bit) {
      this.at += deltaSeconds * this.rate;
      if (this.bit.move.track && this.at < this.bit.move.clip.dur && motion.speed < 1.8) {
        this.act(motion, player, context);
      } else {
        this.drop();
      }
    } else if (this.pace >= 0) {
      this.pace = Math.max(this.pace, motion.speed);
      if (this.pace < 2.4 || motion.speed > 1.5 || motion.hold < .9) {
        return;
      }
      this.pace = -1;
      const value4 = player.actSeq * 16 + Math.floor(context.time * 2);
      const value5 = styleHelper14(this.id, value4) < .85 ? this.pick(this.cast.throwIns, value4, -1, motion, player, context) : null;
      if (value5) {
        this.begin(value5, value4, motion, player, context);
      }
    }
  }
  habit(turnIndex, motion, player, context) {
    const {
      style
    } = this.p;
    const live = context.phase === matchPhases.Live;
    const moving = motion.speed > styleLimit17;
    const idleFrequency = style.idle === "stoic" ? .65 : style.idle === "cool" ? .8 : 1;
    if (context.phase === matchPhases.TipOff || live && (motion.ballDist < 6 || motion.sprint > .4)) {
      return null;
    }
    const emotional = Math.max(motion.hype, motion.down) > .35;
    const baseChance = emotional ? 1 : context.phase === matchPhases.Intro ? .7 : moving ? live ? .24 : .4 : live ? .42 : .62;
    if (styleHelper14(this.id, turnIndex) > (context.phase === matchPhases.Intro ? motionSmoothstep(.4, 1.4, this.rest) : baseChance * idleFrequency * (emotional ? 1 : motionSmoothstep(.6, 5, this.rest)))) {
      return null;
    }
    const targetIntensity = emotional ? (.2 + .5 * styleHelper14(this.id ^ 77, turnIndex)) * this.cast.heat : -1;
    return this.pick(emotional ? motion.hype > motion.down ? context.phase === matchPhases.GameOver && styleHelper14(this.id ^ 31, turnIndex) < .55 ? this.cast.great : this.cast.joy : this.cast.grief : this.cast.habits, turnIndex, targetIntensity, motion, player, context);
  }
  hear(point, y, point2, w) {
    const {
      heat
    } = this.cast;
    const distance = Math.hypot(point.x - point2.x, point.z - point2.z);
    const value4 = styleHelper14(this.id ^ 1234, point.n);
    const matches = point.mine !== (point.kind === "dunkMiss");
    const matches2 = point2.id === point.by;
    const matches3 = point2.id === point.on;
    const matches4 = w.phase === matchPhases.Live;
    if (matches4 && (y.ballDist < 4 || point.kind === "steal" || point.kind === "intercept") && !matches2 && !matches3) {
      return;
    }
    const value5 = motionClamp(point.big * heat * motionLerp(.75, 1.25, value4) * (matches2 || matches3 ? 1.15 : 1), 0, 1.1);
    if (value5 < .16) {
      return;
    }
    if (matches2 && matches && point.big >= styleLimit19 && !matches4) {
      this.due = this.pick(this.cast.great, point.n * 8 + 3, -1, y, point2, w);
      this.start = w.time + .1;
      return;
    }
    const value6 = matches ? matches2 || point.big < .75 ? this.cast.joy : this.cast.awe : matches3 ? this.cast.shame : this.cast.grief;
    this.due = this.pick(value6, point.n * 8 + 3, value5, y, point2, w);
    this.start = w.time + (matches2 ? .02 : .1 + distance * .022) + motionLerp(.3, .05, motionClamp(heat - .4, 0, 1)) * (.4 + 1.2 * styleHelper14(this.id ^ 99, point.n)) + (matches3 ? .25 : 0);
  }
  pick(pool, drawKey, targetIntensity, motion, player, context) {
    const moving = motion.speed > styleLimit17;
    let totalWeight = 0;
    let remainingWeight = 0;
    for (let index16 = 0; index16 < 2; index16++) {
      if (index16) {
        if (totalWeight <= 0) {
          return null;
        }
        remainingWeight = styleHelper14(this.id ^ 4321, drawKey) * totalWeight;
      }
      for (const {
        bit,
        w: item29
      } of pool) {
        if (bit === this.done || bit === this.before || moving && !bit.run && !bit.move.track || bit.needs && !getMotion()?.acts.has(bit.needs)) {
          continue;
        }
        const value4 = targetIntensity < 0 ? 0 : (bit.loud ?? .4) - targetIntensity;
        const value5 = item29 * Math.max(0, bit.when(motion, context, player)) * Math.exp(-value4 * value4 * 9);
        if (!index16) {
          totalWeight += value5;
        } else if (value5 > 0 && (remainingWeight -= value5) <= 0) {
          return bit;
        }
      }
    }
    return null;
  }
  may(gesture, motion, context, player) {
    if (styleHelper15(motion) || context.phase === matchPhases.TipOff || context.phase === matchPhases.Live && motion.ballDist < (gesture.play ? styleLimit18 : gesture.loud === undefined ? 5 : 2.6) || !gesture.run && (motion.speed > styleLimit17 || motion.gait > .4)) {
      return false;
    }
    return !gesture.holds || gesture.holds(motion, context, player);
  }
  begin(gesture, sequence, motion, player, context) {
    const variation = this.vary;
    const actionStub = this.stub;
    const leftHanded = this.p.def.hand === "L";
    this.bit = gesture;
    this.before = this.done;
    this.done = gesture;
    this.at = 0;
    this.rest = 0;
    actionStub.actSeq = sequence;
    variation.begin(actionStub, this.p.style.flair, this.p.style.habit[0]);
    this.rate = gesture.move.vary === 0 ? 1 : this.p.style.habit[1] * (1 + .24 * (styleHelper14(this.id ^ 55, sequence) - .5));
    const targetKind = gesture.aim?.at ?? gesture.eyes ?? "ball";
    const sideRule = gesture.side ?? "own";
    const targetOnLeft = this.find(targetKind, motion, player, context) && (this.spot.x - player.x) * Math.cos(player.yaw) - (this.spot.z - player.z) * Math.sin(player.yaw) > 0;
    this.mirror = gesture.move.track ? player.hand > 0 : sideRule === "own" ? leftHanded : sideRule === "any" ? styleHelper14(this.id ^ 7, sequence) < .5 : sideRule === "toward" ? targetOnLeft : sideRule === "away" ? !targetOnLeft : sideRule === "L";
    this.move = motion.speed > styleLimit17 && gesture.run ? gesture.run : gesture.move;
    this.act(motion, player, context);
  }
  drop() {
    this.bit = this.move = null;
  }
  act(motion, player, context) {
    const gesture = this.bit;
    const eyeTarget = this.eyes;
    const spot = this.spot;
    if (this.move === gesture.move && gesture.run && (motion.speed > styleLimit17 || motion.gait > .3)) {
      this.move = gesture.run;
    }
    this.t = this.vary.warp(this.at, this.move);
    if (gesture.eyes && gesture.eyes !== "ball" && this.find(gesture.eyes, motion, player, context)) {
      eyeTarget.on = true;
      eyeTarget.x = spot.x;
      eyeTarget.y = spot.y;
      eyeTarget.z = spot.z;
    }
    const aim = gesture.aim;
    if (!aim || (this.point = motionSmoothstep(aim.from - .16, aim.from + .03, this.t) * (1 - motionSmoothstep(aim.to, aim.to + .26, this.t)), this.point <= 0 || !this.find(aim.at, motion, player, context))) {
      return;
    }
    const lateral = (spot.x - player.x) * Math.cos(player.yaw) - (spot.z - player.z) * Math.sin(player.yaw);
    const forward = (spot.x - player.x) * Math.sin(player.yaw) + (spot.z - player.z) * Math.cos(player.yaw);
    this.way = Math.atan2(this.p.def.hand === "L" ? -lateral : lateral, forward) * toDegrees;
  }
  find(x, y, point, w) {
    const point2 = this.spot;
    const buzz = w.buzz;
    const apply3 = (x2, y2, z) => {
      point2.x = x2;
      point2.y = y2;
      point2.z = z;
      return true;
    };
    switch (x) {
      case "mate":
        return !!w.mate && apply3(w.mate.x, 1.6, w.mate.z);
      case "man":
        return w.opp.id >= 0 && apply3(w.opp.x, 1.4, w.opp.z);
      case "hoop":
        return apply3(w.hoopX, courtDimensions.rimY, 0);
      case "crowd":
        return apply3(point.x * .6, 2.6, point.z >= 0 ? 14 : -14);
      case "sky":
        return apply3(point.x + Math.sin(point.yaw) * 2, 6, point.z + Math.cos(point.yaw) * 2);
      case "ball":
        return apply3(w.ball.x, Math.max(.5, w.ball.y), w.ball.z);
      default:
        {
          const value4 = buzz ? buzz[x] : -1;
          const point3 = value4 >= 0 && value4 !== point.id ? buzz.who?.[value4] : undefined;
          return !!point3 && apply3(point3.x, 1.6, point3.z);
        }
    }
  }
  greet(value4, athlete, value5, record, value6) {
    const point = this.meet;
    const time = value6.time;
    if (athlete.pal >= 0) {
      const point2 = value4.who[athlete.pal];
      const teammatePair = teammatePairs[athlete.how];
      const value7 = time - athlete.met;
      if (value7 > teammatePair.bit.move.clip.dur || value7 < 0 || point2.pal !== record.id || point2.free > athlete.met) {
        athlete.pal = -1;
        return null;
      }
      const dx = point2.x - athlete.x;
      const dz = point2.z - athlete.z;
      const value8 = Math.hypot(dx, dz) || 1;
      if (teammatePair.on) {
        point.x = point2.x - dx / value8 * teammatePair.on[1];
        point.z = point2.z - dz / value8 * teammatePair.on[1];
        point.y = point2.tall * teammatePair.on[0];
      } else {
        const value9 = teammatePair.past * athlete.tall;
        const value10 = .17;
        point.x = (athlete.x + point2.x) / 2 + (Math.sin(athlete.yaw) + Math.sin(point2.yaw)) * value10 + dx / value8 * value9;
        point.z = (athlete.z + point2.z) / 2 + (Math.cos(athlete.yaw) + Math.cos(point2.yaw)) * value10 + dz / value8 * value9;
        point.y = teammatePair.height(Math.min(athlete.tall, point2.tall));
      }
      if (record.id < athlete.pal && value7 >= highFiveTime && value7 - value6.dt < highFiveTime) {
        this.clap = teammatePair.loud ?? .8;
      }
      if (athlete.met === this.met) {
        return null;
      }
      this.met = athlete.met;
      if (teammatePair.small && (athlete.tall < point2.tall || athlete.tall === point2.tall && record.id > athlete.pal)) {
        return teammatePair.small;
      }
      return teammatePair.bit;
    }
    const near = athlete.near;
    const athlete2 = near >= 0 && near !== record.id ? value4.who[near] : null;
    if (!athlete2 || athlete2.near !== record.id || athlete2.pal >= 0 || value4.age < .35 || time - athlete.met < 2.4 || time - athlete2.met < 2.4 || time - athlete.free < .1 || time - athlete2.free < .1 || styleHelper15(value5)) {
      return null;
    }
    const dx2 = athlete2.x - athlete.x;
    const dz2 = athlete2.z - athlete.z;
    const value11 = athlete2.vx - athlete.vx;
    const value12 = athlete2.vz - athlete.vz;
    const value13 = dx2 + value11 * .36;
    const value14 = dz2 + value12 * .36;
    const value15 = Math.hypot(value13, value14) || 1;
    const distance = Math.hypot(value11, value12);
    if (value15 < .5 || value15 > 1.32 || value15 > .95 && distance > .8 && (value13 * value11 + value14 * value12) / distance < -.3 || Math.min(Math.sin(athlete.yaw) * value13 + Math.cos(athlete.yaw) * value14, -(Math.sin(athlete2.yaw) * value13 + Math.cos(athlete2.yaw) * value14)) / value15 < -.35) {
      return null;
    }
    const close = this.close;
    const value16 = styleHelper14(value4.n * 31 + Math.min(record.id, near), Math.floor(time / 2));
    close.mine = value4.mine;
    close.big = value4.big;
    close.pace = Math.max(Math.hypot(athlete.vx, athlete.vz), Math.hypot(athlete2.vx, athlete2.vz));
    close.d = value15;
    close.diff = Math.abs(athlete.tall - athlete2.tall);
    let result2 = 0;
    let result3 = -1;
    for (const teammatePair2 of teammatePairs) {
      result2 += teammatePair2.fits(close);
    }
    for (let index16 = value16 * result2, index17 = 0; index17 < teammatePairs.length && result3 < 0; index17++) {
      if ((index16 -= teammatePairs[index17].fits(close)) <= 0) {
        result3 = index17;
      }
    }
    if (result3 < 0) {
      return null;
    }
    athlete.pal = near;
    athlete2.pal = record.id;
    athlete.met = athlete2.met = time;
    athlete.how = athlete2.how = result3;
    return this.greet(value4, athlete, value5, record, value6);
  }
  rehearse(deltaSeconds, motion, player, context) {
    const gesture = this.bit;
    if (gesture) {
      this.at += deltaSeconds * this.rate;
      if (this.at < gesture.move.clip.dur && (gesture.run || motion.speed < styleLimit17)) {
        this.act(motion, player, context);
        return;
      }
      this.drop();
      this.rest = 0;
    } else if (this.rest > .4) {
      const value4 = this.cast.all.find(entry => entry.name === this.only);
      if (value4) {
        this.begin(value4, player.actSeq * 16 + Math.floor(context.time * 2), motion, player, context);
      }
    }
    const greeting = this.bit && teammatePairs.find(item29 => item29.bit === this.bit);
    const meetingPoint = this.meet;
    const height = this.p.def.body.height;
    if (greeting) {
      meetingPoint.x = player.x + Math.sin(player.yaw) * (.52 + greeting.past * height);
      meetingPoint.z = player.z + Math.cos(player.yaw) * (.52 + greeting.past * height);
      meetingPoint.y = greeting.on ? greeting.on[0] * height : greeting.height(height);
    }
  }
  mood(pose, motion) {
    if (motion.ball) {
      return;
    }
    const {
      style
    } = this.p;
    const stanceFactor = 1 - motion.stance * .7;
    const idleWeight = 1 - motionSmoothstep(.4, 2.2, motion.pace);
    const movingWeight = 1 - idleWeight;
    const excitement = motion.hype * stanceFactor;
    const disappointment = motion.down * stanceFactor;
    const fatigue = motion.tired * stanceFactor * (1 - .65 * motion.alert * idleWeight);
    if (excitement > .01) {
      const value4 = Math.abs(Math.sin(motion.phase * Math.PI * 2));
      const value5 = idleWeight * Math.abs(Math.sin(motion.time * 5.4 + style.seed * 9)) * style.bounce;
      addChannel(pose, spinePitch, -8 * excitement);
      addChannel(pose, headPitch, -7 * excitement);
      addChannel(pose, hipY, (1.1 * value5 + 1.5 * value4 * movingWeight) * excitement);
      addChannel(pose, hipZ, .8 * excitement);
      for (const item29 of styleTable8) {
        addChannel(pose, item29 + claviclePitch, 3.5 * excitement);
        addChannel(pose, item29 + clavicleRoll, -5 * excitement);
        addChannel(pose, item29 + shoulderSpread, 7 * excitement);
        addChannel(pose, item29 + elbowBend, (12 * movingWeight + 9 * idleWeight) * excitement);
      }
    }
    if (disappointment > .01) {
      addChannel(pose, spinePitch, 9 * disappointment);
      addChannel(pose, headPitch, (15 + 5 * idleWeight) * disappointment);
      addChannel(pose, hipY, -1.2 * disappointment);
      pose[lookWeight] *= 1 - .6 * disappointment;
      for (const item30 of styleTable8) {
        addChannel(pose, item30 + claviclePitch, -4 * disappointment);
        addChannel(pose, item30 + clavicleRoll, 9 * disappointment);
        addChannel(pose, item30 + shoulderSpread, -3 * disappointment);
        pose[item30 + elbowBend] *= 1 - .42 * disappointment;
        pose[item30 + shoulderPitch] *= 1 - .3 * disappointment;
      }
    }
    if (fatigue > .01) {
      addChannel(pose, spinePitch, 9 * fatigue);
      addChannel(pose, pelvisPitch, 6 * fatigue);
      addChannel(pose, headPitch, 5 * fatigue);
      addChannel(pose, hipY, -1.8 * fatigue);
      for (const item31 of styleTable8) {
        addChannel(pose, item31 + clavicleRoll, 6 * fatigue);
        addChannel(pose, item31 + shoulderSpread, 3 * fatigue);
        pose[item31 + elbowBend] *= 1 - .3 * fatigue * movingWeight;
      }
    }
    if (this.point > .001) {
      this.show(pose);
    }
  }
  show(value4) {
    const {
      k: aim,
      raise,
      beat,
      from
    } = this.bit.aim;
    const point = this.point;
    const value5 = aim === 0 != (this.mirror !== (this.p.def.hand === "L"));
    const value6 = value5 ? leftArm : rightArm;
    const ratio = motionClamp((value5 ? 1 : -1) * (this.way - (blendYaw(value4[pelvisYaw], 1) + value4[spineYaw]) * .6), -50, 138) / toDegrees;
    const value7 = beat ? Math.max(0, Math.sin((this.t - from) / beat * Math.PI * 2)) : 0;
    const apply3 = (first, second) => {
      value4[value6 + first] = motionLerp(value4[value6 + first], second, point);
    };
    for (let index16 = 0; index16 < armChannels; index16++) {
      apply3(index16, 0);
    }
    apply3(shoulderPitch, raise * Math.cos(ratio));
    apply3(shoulderSpread, raise * Math.sin(ratio) + 4);
    apply3(elbowBend, 7 + 26 * value7);
    apply3(shoulderTwist, -6);
    apply3(wristPitch, 40);
    apply3(wristYaw, -4 + 14 * value7);
    apply3(wristRoll, 0);
    apply3(fingerCurl, 60);
    apply3(thumbCurl, 26);
    apply3(claviclePitch, 5);
    apply3(clavicleRoll, 7 - 5 * value7);
  }
}
const styleTable8 = [leftArm, rightArm];
function styleHelper16(x, y, z) {
  const ratio = x / y;
  const rounded = Math.floor(ratio);
  const value = styleHelper14(rounded, z);
  const value2 = .62 * styleHelper14(rounded + 7, z ^ 51);
  return 2 * motionLerp(value, styleHelper14(rounded + 1, z), motionSmoothstep(value2, Math.min(1, value2 + .85 / y), ratio - rounded)) - 1;
}
const styleHelper17 = value => {
  const value2 = value - Math.floor(value);
  return motionSmoothstep(0, .4, value2) * (1 - motionSmoothstep(.42, .88, value2));
};
function styleHelper18(value, value2, value3, value4, value5 = 1) {
  if (value4 < .001) {
    return;
  }
  const value6 = value2.time + value3.seed * 40;
  const value7 = Math.floor(value3.seed * 255) * 16;
  const {
    tired,
    alert
  } = value2;
  const value8 = value6 * .235;
  const value9 = value6 * .71;
  const apply = value20 => motionLerp(styleHelper17(value8 - value20), styleHelper17(value9 - value20), tired) - .42;
  const value10 = motionLerp(1.5, 5.6, tired) * value4;
  const value11 = apply(.04);
  const value12 = apply(.1);
  addChannel(value, hipZ, .12 * apply(0) * value10);
  addChannel(value, pelvisPitch, -.35 * apply(0) * value10);
  addChannel(value, spinePitch, -1.5 * value11 * value10);
  addChannel(value, headPitch, .9 * value11 * value10);
  addChannel(value, hipY, .1 * value11 * value10);
  for (const item of styleTable8) {
    addChannel(value, item + claviclePitch, 1.7 * value12 * value10);
    addChannel(value, item + clavicleRoll, -.9 * value11 * value10);
    addChannel(value, item + shoulderSpread, .8 * value12 * value10);
  }
  const value13 = styleHelper16(value6, 4.3, value7 + 1) * value3.sway * value4 * value5 * (1 - alert * .45);
  const value14 = styleHelper16(value6 + 1.7, 5.9, value7 + 2) * value4 * value5;
  addChannel(value, hipX, 2.1 * value13);
  addChannel(value, pelvisRoll, 3 * value13);
  addChannel(value, spineRoll, -3.8 * value13);
  addChannel(value, headRoll, 1.6 * value13);
  addChannel(value, hipY, -.5 * Math.abs(value13));
  addChannel(value, pelvisYaw, 4 * value14);
  addChannel(value, spineYaw, -2.5 * value14);
  const value15 = value4 * value5 * (1 - motionSmoothstep(.1, .5, alert));
  addChannel(value, headYaw, 17 * styleHelper16(value6, 2.9, value7 + 3) * value15);
  addChannel(value, headPitch, 3.5 * styleHelper16(value6 + .8, 3.7, value7 + 4) * value15);
  const value16 = styleHelper16(value6, 5.1, value7 + 5) * value4 * value5;
  const value17 = styleHelper16(value6 + 2.2, 4.7, value7 + 6) * value4 * value5;
  addChannel(value, leftArm + shoulderPitch, 5 * value16);
  addChannel(value, leftArm + elbowBend, 6 * value16);
  addChannel(value, rightArm + shoulderPitch, 5 * value17);
  addChannel(value, rightArm + elbowBend, 6 * value17);
  addChannel(value, leftArm + fingerCurl, 12 * styleHelper16(value6, 1.5, value7 + 7) * value4);
  addChannel(value, rightArm + fingerCurl, 12 * styleHelper16(value6 + .6, 1.3, value7 + 8) * value4);
  addChannel(value, leftArm + wristYaw, 6 * styleHelper16(value6 + .3, 2.1, value7 + 9) * value4);
  addChannel(value, rightArm + wristYaw, 6 * styleHelper16(value6, 2.3, value7 + 10) * value4);
  if (value3.idle === "bounce" || alert > .5) {
    const value18 = (value3.idle === "bounce" ? 1 : .45) * value3.bounce * value4 * motionLerp(.6, 1, alert) * motionSmoothstep(-.45, .25, styleHelper16(value6, 2.6, value7 + 11));
    const sine = Math.sin(value6 * 7.4);
    const value19 = .5 + .5 * sine;
    addChannel(value, hipY, -1.7 * value18 * value19);
    for (const item2 of styleTable8) {
      addChannel(value, item2 + elbowBend, 5.5 * value18 * sine);
      addChannel(value, item2 + claviclePitch, 1.6 * value18 * value19);
    }
  }
}
const styleResult1 = [1, -1].map(item => ({
  on: "hips",
  at: [[item * 10, 4.5, -.5]],
  n: [item, .15, -.15],
  f: [-item * .15, -.5, .85]
}));
function styleHelper19(x, y, z, w) {
  w.spot = styleResult1[z];
  if (x.ball || y.idle !== "cool") {
    return 0;
  }
  const value = (1 - x.gait) * (1 - x.stance) * (1 - Math.max(x.contest, x.receive, x.hype, x.down, x.tired, x.box));
  return motionSmoothstep(.2, .75, motionSmoothstep(.5, .15, x.alert) * value) * styleHelper11(x, y, z);
}
const styleHelper20 = () => ({
  way: new Float64Array(8),
  turn: new Float64Array(3),
  shoe: new Float64Array(12),
  down: [true, true],
  tip: new Float64Array(2),
  hip: 0,
  rise: 0,
  bow: 0,
  yaw: 0,
  going: false,
  guard: 0,
  ball: 0,
  blaze: 0,
  pose: new Float64Array(poseSize),
  fresh: true,
  time: 0
});
const styleObject7 = new Int32Array(featureCount);
const styleResult2 = new Float64Array(featureCount).fill(1);
for (let index9 = 0; index9 < featureCount; index9++) {
  styleObject7[index9] = index9;
}
for (const [item3, item4] of [[footPositionFeatures, 2], [footHeightFeatures, 1], [footVelocityFeatures, 2], [footLiftFeatures, 1], [plantFeatures, 1], [toeFeatures, 1]]) {
  for (let index10 = 0; index10 < item4; index10++) {
    styleObject7[item3 + index10] = item3 + item4 + index10;
    styleObject7[item3 + item4 + index10] = item3 + index10;
    if (item4 === 2 && index10 === 0) {
      styleResult2[item3] = styleResult2[item3 + 2] = -1;
    }
  }
}
styleResult2[twistFeature] = -1;
for (let index11 = 0; index11 < 4; index11++) {
  styleResult2[velocityFeatures + index11 * 2 + 1] = -1;
}
for (let index12 = 0; index12 < 3; index12++) {
  styleResult2[headingFeatures + index12] = -1;
}
const styleResult3 = recordedPoseChannels.map(item => item < pelvisPitch ? 15 : item < leftArm ? 13 : item < leftLeg ? 11.5 : 16);
const styleTable9 = [pelvisPitch, pelvisYaw, pelvisRoll, spineYaw];
const styleResult4 = [[spineYaw, .55], [spinePitch, .4], [leftArm + shoulderPitch, .3], [leftArm + shoulderSpread, .3], [leftArm + elbowBend, .18], [rightArm + shoulderPitch, .3], [rightArm + shoulderSpread, .3], [rightArm + elbowBend, .18]].map(([item, item2]) => {
  const value = item < leftArm ? item : item < rightArm ? item + rightArm - leftArm : item - rightArm + leftArm;
  return {
    c: item,
    w: item2 * (Math.PI / 180) ** 2,
    at: recordedPoseChannels.indexOf(item),
    from: recordedPoseChannels.indexOf(value),
    sign: item === spineYaw ? -1 : 1
  };
});
const styleResult5 = [[pelvisPitch, 0, 11], [spinePitch, 0, 5], [spineYaw, .45, 0], [pelvisYaw, .35, 0], [hipY, .6, -1.8], [leftArm + shoulderPitch, .75, -2], [rightArm + shoulderPitch, .75, -2], [leftArm + elbowBend, .25, 4], [rightArm + elbowBend, .25, 4], [leftArm + shoulderSpread, .2, 5], [rightArm + shoulderSpread, .2, 5]].map(([item, more, by]) => {
  const at = recordedPoseChannels.indexOf(item);
  const value = item < leftArm ? item : item < rightArm ? item + rightArm - leftArm : item - rightArm + leftArm;
  return {
    c: item,
    at,
    from: recordedPoseChannels.indexOf(value),
    sign: item === spineYaw || item === pelvisYaw ? -1 : 1,
    more,
    by
  };
});
const styleHelper21 = value => {
  value -= 360 * Math.round(value / 360);
  const value2 = Math.abs(value);
  if (value2 < 32) {
    return value;
  }
  return Math.sign(value) * 32 * (180 - value2) / 148;
};
const styleSettings5 = {
  ST: 2,
  PY: 3,
  HY: 4,
  FLEX: 5,
  ELB: 7
};
const styleLimit20 = .12;
const styleLimit21 = .45;
const styleLimit22 = .45;
const styleLimit23 = .25;
const styleLimit24 = .4;
const styleLimit25 = 2;
const styleLimit26 = 1.2;
const styleLimit27 = .8;
const styleLimit28 = 1.6;
const styleLimit29 = 3;
const styleLimit30 = .5;
const styleLimit31 = 1.45;
const styleLimit32 = 5;
const styleLimit33 = 4;
const styleLimit34 = 10;
const styleLimit35 = 17;
const styleHelper22 = (first, second) => {
  let result = Math.imul(first ^ Math.imul(second + 1, 2654435761), 2246822507);
  result = Math.imul(result ^ result >>> 13, 3266489909);
  return ((result ^ result >>> 16) >>> 0) / 4294967296;
};
const styleHelper23 = value => (Math.hypot(value.way[0], value.way[1]) + Math.hypot(value.way[2], value.way[3])) / 2;
const styleHelper24 = (first, second) => second < .35 && first < .35 ? 1 : motionClamp(first / Math.max(second, .35), styleLimit27, styleLimit28);
const styleHelper25 = (first, second) => {
  const ratio = Math.max(first, styleLimit30) / Math.max(second, styleLimit30);
  return styleLimit29 * (ratio - 1) * (ratio - 1) / ratio;
};
// Score both reel orientations against movement and ball hand, keeping the cached library and reel preferences across matcher resets while clearing recent matches and transition offsets.
let AthleteMotionMatcher = class {
  constructor(athleteSeed, actorPrefix = "", turnoverScale = 1) {
    this.id = athleteSeed;
    this.actor = actorPrefix;
    this.turnover = turnoverScale;
  }
  static off = false;
  on = false;
  began = false;
  jumped = false;
  ended = false;
  flows = false;
  lib = null;
  reel = null;
  at = 0;
  mirror = false;
  rate = 1;
  stride = 1;
  hurry = 0;
  now = new Float64Array(recordedChannels);
  speed = new Float64Array(recordedChannels);
  pose = new Float64Array(poseSize);
  bows = 0;
  down = [true, true];
  skips = [false, false];
  since = new Float64Array(2);
  left = new Float64Array(2);
  half = new Float64Array(2);
  drift = new Float64Array(4);
  lead = new Float64Array(2);
  phase = 0;
  lacks = new Float64Array(2);
  lacksV = new Float64Array(2);
  lag = new Float64Array(2);
  cost = 0;
  searches = 0;
  stay = 0;
  why = "";
  off = new Float64Array(footOffset);
  offV = new Float64Array(footOffset);
  tmp = new Float64Array(recordedChannels);
  tmpV = new Float64Array(recordedChannels);
  q = new Float64Array(featureCount);
  qm = new Float64Array(featureCount);
  limb = new Float64Array(styleResult4.length);
  bias = new Float64Array(0);
  played = 0;
  waits = 0;
  rests = 0;
  count = 0;
  been = new Int32Array(styleLimit34).fill(-1e3);
  beenAt = 0;
  like = new Map();
  found = {
    row: 0,
    mirror: false,
    cost: 0
  };
  release(value4) {
    const value5 = this.fall(value4, this.at * contactTicksPerFrame);
    if (value5 >= 0 && this.lead[value4] === 0) {
      this.lead[value4] = Math.max(.03, this.reel.falls[value5 + 2] / contactTicksPerFrame - this.at + .01);
    }
  }
  reset() {
    this.lead.fill(0);
    this.lacks.fill(0);
    this.lacksV.fill(0);
    this.acts = this.on = this.began = this.jumped = this.ended = false;
    this.hurry = 0;
    this.rests = 0;
    this.off.fill(0);
    this.offV.fill(0);
    this.been.fill(-1e3);
  }
  acts = false;
  leaps = 1 / 0;
  stops = false;
  act(reel, frame, playbackRate, mirrored, targetPace, restart, widthScale = 1) {
    this.skips[0] = this.skips[1] = this.ended = false;
    this.lacks.fill(0);
    this.began = restart && !this.on;
    this.jumped = restart && this.on;
    const previousFrame = this.at;
    const reelPace = motionPace(reel, frame);
    this.on = this.acts = true;
    this.reel = reel;
    this.at = Math.min(Math.max(frame, 0), reel.n - 1.001);
    this.mirror = mirrored;
    this.hurry = 0;
    this.rate = Math.max(.05, playbackRate);
    if (restart) {
      this.lead.fill(0);
    } else {
      this.catchUp(previousFrame);
    }
    this.stride = reelPace > .6 ? motionClamp(targetPace / (reelPace * this.rate), .4, 1.7) : 1;
    sampleMotionFrame(reel, this.at, mirrored, this.now, this.speed);
    this.ahead();
    if (widthScale !== 1) {
      for (let index16 = footOffset; index16 < footOffset + 2 * footChannels; index16 += footChannels) {
        this.now[index16 + footSideways] *= widthScale;
        this.speed[index16 + footSideways] *= widthScale;
      }
    }
    for (let index17 = 0; index17 < footOffset; index17++) {
      this.pose[recordedPoseChannels[index17]] = index17 === hipY ? Math.min(2, this.now[index17]) : this.now[index17];
    }
    this.ground();
  }
  step(deltaSeconds, query) {
    this.began = this.jumped = this.ended = this.flows = this.skips[0] = this.skips[1] = this.stops = false;
    this.leaps = 1 / 0;
    if (this.acts) {
      this.acts = false;
      if (!query.going || !this.lib) {
        this.on = false;
        this.ended = true;
        return;
      }
      this.off.fill(0);
      this.offV.fill(0);
      this.rests = 0;
      this.floats = 0;
      this.beat = this.rate;
      this.why = "act";
      this.idle = false;
      this.search(query, true);
      this.go(true, query);
    }
    if (!this.on && !query.going || !(this.lib ??= getMotion())) {
      return;
    }
    if (!this.on) {
      this.on = this.began = true;
      this.off.fill(0);
      this.offV.fill(0);
      this.rests = 0;
      this.rate = this.stride = this.beat = 1;
      this.floats = 0;
      this.reel = null;
      this.idle = false;
      this.search(query, true);
      this.go(false, query);
    } else {
      const at = this.at;
      for (let index16 = 0; index16 < footOffset; index16++) {
        if (this.off[index16] !== 0 || this.offV[index16] !== 0) {
          decaySpring(this.off, this.offV, index16, styleResult3[index16], deltaSeconds);
        }
      }
      this.at += deltaSeconds * captureHz * this.rate * (1 + this.hurry);
      this.catchUp(at);
      if (this.reel.loop && this.at >= this.reel.loop[1]) {
        this.at -= this.reel.loop[1] - this.reel.loop[0];
      }
      this.played += deltaSeconds;
      this.waits -= deltaSeconds;
      this.rests = query.going ? 0 : this.rests + deltaSeconds;
      const reel = this.reel;
      const matches = this.at > reel.n - 1.5;
      const value4 = this.astray(query);
      const value5 = !query.going && this.rests > .04 && this.lib.rest[reel.row + Math.min(reel.n - 1, Math.round(this.at))] > .25 && this.played > .15;
      const value6 = styleHelper23(query);
      const lags = value6 > styleLimit32 && value6 > styleLimit31 * motionPace(reel, this.at) && this.played > .12 && this.waits < styleLimit20 * .5;
      if (this.exit >= 0 && this.at >= reel.on[this.exit][0] && this.link(query)) {
        this.waits = styleLimit20;
        this.why = "on";
      } else {
        if (matches || lags || this.waits <= 0 && (value5 || this.played > styleLimit21) || value4 > Math.max(styleLimit25, this.strays + styleLimit26) && this.played > .07 && this.waits < styleLimit20 * .6) {
          this.waits = styleLimit20 * (.85 + .3 * styleHelper22(this.id, this.count));
          this.why = matches ? "end" : value5 ? "rest" : lags ? "lags" : this.played <= styleLimit21 ? "plan" : "better";
          this.idle = !query.going;
          this.lags = lags;
          if (this.search(query, matches)) {
            this.go(true, query);
          }
        }
      }
      this.at = Math.min(this.at, this.reel.n - 1);
      if (!this.jumped || this.flows) {
        this.pace(deltaSeconds, query);
      }
    }
    this.hurry = 0;
    const speedWeight = motionSmoothstep(4.5, 6.5, styleHelper23(query));
    for (let index17 = 0; index17 < 2; index17++) {
      if (!query.down[index17] && this.lead[index17] === 0) {
        const value7 = this.at * contactTicksPerFrame;
        const value8 = this.fall(index17, value7);
        const falls = this.reel.falls;
        if (value8 >= 0 && value7 >= falls[value8 + 1] && falls[value8 + 2] - value7 < (query.shoe[4 + index17] > .05 ? motionLerp(.11, .04, speedWeight) : motionLerp(.05, .025, speedWeight)) * captureHz * contactTicksPerFrame * this.rate) {
          this.release(index17);
          this.skips[index17] = true;
        }
      }
    }
    sampleMotionFrame(this.reel, this.at, this.mirror, this.now, this.speed);
    this.ahead();
    for (let index18 = 0; index18 < footOffset; index18++) {
      this.pose[recordedPoseChannels[index18]] = this.now[index18] + this.off[index18];
    }
    for (const item29 of styleTable9) {
      if (Math.abs(this.pose[item29]) > 250) {
        this.pose[item29] -= 360 * Math.round(this.pose[item29] / 360);
      }
    }
    this.ground();
    this.balance(deltaSeconds, query);
    this.blaze(query.blaze * motionSmoothstep(2.4, 3.6, motionPace(this.reel, this.at)), deltaSeconds);
    const trunkPitch = this.pose[pelvisPitch] + this.pose[spinePitch];
    this.bows = this.began ? trunkPitch : this.bows + (trunkPitch - this.bows) * dampingFactor(2.6, deltaSeconds);
    const nearlyStill = Math.hypot(this.now[rootVelocity], this.now[rootVelocity + 1]) < .28 * unitsPerMeter;
    if (!query.going && query.down[0] && query.down[1] && (this.rests > .1 && nearlyStill && this.down[0] && this.down[1] || this.rests > .9)) {
      this.on = false;
      this.ended = true;
    }
  }
  exit = -1;
  link(query) {
    const reel = this.reel;
    const [exitFrame, nextReelIndex, entryFrame, flipFlag] = reel.on[this.exit];
    const {
      found: match,
      lib: library
    } = this;
    const nextReel = library.reels[nextReelIndex];
    const nextMirror = this.mirror !== (flipFlag === 1);
    const nextRow = nextReel.row + entryFrame;
    const targetPace = styleHelper23(query);
    this.exit = -1;
    if (targetPace > styleLimit32 && targetPace > styleLimit31 * library.pace[nextRow]) {
      return false;
    }
    this.query(query);
    this.weigh(query);
    const nextQuery = nextMirror ? this.qm : this.q;
    const currentQuery = this.mirror ? this.qm : this.q;
    const currentRow = reel.row + Math.min(reel.n - 1, Math.round(this.at));
    const nextScale = styleHelper24(targetPace, library.pace[nextRow]);
    const currentScale = styleHelper24(targetPace, library.pace[currentRow]);
    const transitionCost = this.off_(nextQuery, nextRow * featureCount, library.desc, nextScale, true, 1 / 0) + styleHelper25(targetPace, library.pace[nextRow]) + this.bias[nextReelIndex * 2 + (nextMirror ? 1 : 0)];
    const stayCost = this.off_(currentQuery, currentRow * featureCount, library.desc, currentScale, true, 1 / 0) + styleHelper25(targetPace, library.pace[currentRow]) + this.bias[library.reels.indexOf(reel) * 2 + (this.mirror ? 1 : 0)];
    if (transitionCost > Math.max(1.8, stayCost + .4)) {
      return false;
    }
    match.row = nextRow;
    match.mirror = nextMirror;
    match.cost = transitionCost;
    this.stay = stayCost;
    this.flows = true;
    this.go(true, query, Math.min(1.5, Math.max(0, this.at - exitFrame)));
    return true;
  }
  draw() {
    const {
      on
    } = this.reel;
    const value4 = styleHelper22(this.id + 77, this.count + this.beenAt * 13);
    let exit = -1;
    for (let index16 = 0; index16 < on.length; index16++) {
      if (on[index16][0] > this.at + 2 && (exit < 0 || value4 > .55 + .25 * (index16 - 1))) {
        exit = index16;
      }
    }
    this.exit = exit;
  }
  mids = new Float64Array(styleResult5.length);
  hot = 0;
  blaze(first, second) {
    const {
      pose,
      reel,
      mirror,
      mids
    } = this;
    const value4 = this.began ? 1 : dampingFactor(5, second);
    this.hot += (first - this.hot) * (this.began ? 1 : dampingFactor(9, second));
    for (let index16 = 0; index16 < styleResult5.length; index16++) {
      const value5 = styleResult5[index16];
      mids[index16] += ((mirror ? value5.sign * reel.mean[value5.from] : reel.mean[value5.at]) - mids[index16]) * value4;
      if (this.hot > .004) {
        pose[value5.c] += this.hot * (value5.more * (value5.c === pelvisYaw || value5.c === spineYaw ? styleHelper21(pose[value5.c] - mids[index16]) : pose[value5.c] - mids[index16]) + value5.by);
      }
    }
  }
  balance(first, second) {
    const reel = this.reel;
    const minValue = Math.min(reel.n - 2, Math.floor(this.at));
    const minValue2 = Math.min(1, this.at - minValue);
    const desc = this.lib.desc;
    const value4 = (reel.row + minValue) * featureCount;
    for (let index16 = 0; index16 < 2; index16++) {
      const value5 = value4 + velocityFeatures + index16;
      const value6 = value5 + 4;
      const value7 = desc[value5] + (desc[value5 + featureCount] - desc[value5]) * minValue2;
      const value8 = ((desc[value6] + (desc[value6 + featureCount] - desc[value6]) * minValue2) / featureWeights[velocityFeatures + 4 + index16] - value7 / featureWeights[velocityFeatures + index16]) * (index16 && this.mirror ? -1 : 1);
      const ratio = (second.way[4 + index16] - second.way[index16] - value8) / futureSeconds[1];
      if (this.began) {
        this.lacks[index16] = ratio;
        this.lacksV[index16] = 0;
        continue;
      }
      this.lag[index16] = this.lacks[index16] - ratio;
      decaySpring(this.lag, this.lacksV, index16, styleLimit35, first);
      this.lacks[index16] = ratio + this.lag[index16];
    }
  }
  ahead() {
    const {
      tmp,
      tmpV,
      now,
      speed
    } = this;
    for (let index16 = 0; index16 < 2; index16++) {
      if (this.lead[index16] > 0) {
        sampleMotionFrame(this.reel, Math.min(this.reel.n - 1, this.at + this.lead[index16]), this.mirror, tmp, tmpV);
        for (let index17 = footOffset + index16 * footChannels, index18 = index17 + footChannels; index17 < index18; index17++) {
          now[index17] = tmp[index17];
          speed[index17] = tmpV[index17];
        }
      }
    }
  }
  astray(query) {
    const reel = this.reel;
    const futureVelocityOffset = Math.min(reel.n - 1, Math.floor(this.at + futureSeconds[1] * captureHz)) * recordedChannels + rootVelocity;
    const velocityScale = styleHelper24(styleHelper23(query), motionPace(reel, this.at)) / unitsPerMeter;
    return Math.hypot(reel.x[futureVelocityOffset] * velocityScale - query.way[4], reel.x[futureVelocityOffset + 1] * (this.mirror ? -velocityScale : velocityScale) - query.way[5]);
  }
  strays = 0;
  idle = false;
  lags = false;
  fall(footIndex, subframe) {
    const reel = this.reel;
    const sourceFoot = this.mirror ? 1 - footIndex : footIndex;
    const {
      falls: contacts
    } = reel;
    let contactIndex = reel.next[Math.min(reel.n - 1, Math.max(0, Math.floor(subframe / contactTicksPerFrame))) * 2 + sourceFoot];
    for (; contactIndex >= 0 && subframe >= contacts[contactIndex + 2];) {
      do {
        contactIndex += 3;
      } while (contactIndex < contacts.length && contacts[contactIndex] !== sourceFoot);
      if (contactIndex >= contacts.length) {
        contactIndex = -1;
      }
    }
    return contactIndex;
  }
  catchUp(value4) {
    const {
      lead,
      at
    } = this;
    const reel = this.reel;
    for (let index16 = 0; index16 < 2; index16++) {
      if (lead[index16] <= 0) {
        continue;
      }
      const value5 = this.fall(index16, (value4 + lead[index16]) * contactTicksPerFrame);
      const value6 = value5 < 0 ? reel.n - 1 : reel.falls[value5 + 1] / contactTicksPerFrame;
      lead[index16] = value6 <= at + .01 || value6 <= value4 ? 0 : lead[index16] * (value6 - at) / (value6 - value4);
      if (lead[index16] < .02) {
        lead[index16] = 0;
      }
    }
  }
  go(blendFromPrevious, query, frameOverrun = 0) {
    const {
      found: match,
      lib: library,
      off: poseOffsets,
      offV: velocityOffsets,
      tmp: nextSample,
      tmpV: nextVelocity,
      now: previousSample,
      speed: previousVelocity,
      been: recentMatches
    } = this;
    const reels = library.reels;
    let reelIndex = 0;
    for (; reelIndex < reels.length - 1 && match.row >= reels[reelIndex + 1].row;) {
      reelIndex++;
    }
    const nextReel = reels[reelIndex];
    const nextFrame2 = match.row - nextReel.row + frameOverrun;
    const previousRate = this.rate * (1 + this.hurry);
    if (blendFromPrevious) {
      sampleMotionFrame(this.reel, Math.min(this.at, this.reel.n - 1), this.mirror, previousSample, previousVelocity);
    }
    this.reel = nextReel;
    this.at = nextFrame2;
    this.mirror = match.mirror;
    this.played = 0;
    this.cost = match.cost;
    this.lead.fill(0);
    this.strays = this.astray(query);
    if (!this.flows) {
      this.pace(1, query);
    }
    if (blendFromPrevious) {
      sampleMotionFrame(nextReel, nextFrame2, match.mirror, nextSample, nextVelocity);
      for (let index16 = 0; index16 < footOffset; index16++) {
        poseOffsets[index16] += previousSample[index16] - nextSample[index16];
        velocityOffsets[index16] += previousVelocity[index16] * previousRate - nextVelocity[index16] * this.rate;
      }
      for (const item29 of styleTable9) {
        poseOffsets[item29] -= 360 * Math.round(poseOffsets[item29] / 360);
      }
      this.jumped = true;
    }
    recentMatches[this.beenAt++ % styleLimit34] = match.row * 2 + (match.mirror ? 1 : 0);
    this.draw();
  }
  pace(deltaSeconds, query) {
    const reel = this.reel;
    const velocityOffset = Math.min(reel.n - 1, Math.floor(this.at)) * recordedChannels + rootVelocity;
    const futureVelocityOffset = Math.min(reel.n - 1, Math.floor(this.at) + 4) * recordedChannels + rootVelocity;
    const reelPace = motionPace(reel, this.at);
    const targetPace = styleHelper23(query);
    const decelerating = Math.hypot(reel.x[futureVelocityOffset], reel.x[futureVelocityOffset + 1]) < Math.hypot(reel.x[velocityOffset], reel.x[velocityOffset + 1]) - .1 * unitsPerMeter;
    let targetRate = 1;
    let targetStride = 1;
    let flightAdjustment = 0;
    if (reelPace > .3 || targetPace > .3) {
      const ratio = targetPace / Math.max(reelPace, .35);
      const value4 = motionSmoothstep(1.9, 2.6, reelPace);
      const value5 = motionClamp(ratio, .84, 1.6);
      const value6 = motionLerp(1, this.turnover, motionSmoothstep(3.4, 5.4, targetPace));
      targetRate = ratio < 1 && decelerating ? 1.22 : motionLerp(motionClamp(Math.sqrt(ratio), .84, 1.34), value5, value4);
      targetRate *= (1 - .1 * query.blaze * value4) * value6;
      flightAdjustment = value4 * (1 - motionClamp(1.05 * Math.pow(ratio, .4) * (1 - .12 * query.blaze), .8, 1.3) * value6 / targetRate);
      const {
        falls,
        next
      } = reel;
      let result2 = 0;
      for (let index16 = 0; index16 < 2; index16++) {
        const value7 = next[Math.min(reel.n - 1, Math.floor(this.at)) * 2 + index16];
        if (value7 >= 0) {
          result2 = Math.max(result2, Math.min(falls[value7 + 2], falls[value7 + 1] + 60) - falls[value7 + 1]);
        }
      }
      targetRate = Math.max(targetRate, Math.min(1.6, targetPace * result2 / (captureHz * contactTicksPerFrame * 1.02)));
      targetStride = motionClamp(ratio / targetRate, .3, 1.65);
    }
    const blendWeight = deltaSeconds >= 1 ? 1 : dampingFactor(11, deltaSeconds);
    this.beat += (targetRate - this.beat) * blendWeight;
    this.stride += (targetStride - this.stride) * blendWeight;
    this.flies += (flightAdjustment - this.flies) * blendWeight;
    const airborne = this.down[0] || this.down[1] ? 0 : 1;
    this.floats += (airborne - this.floats) * (deltaSeconds >= 1 ? 1 : dampingFactor(34, deltaSeconds));
    this.rate = this.beat * (1 - this.flies * this.floats);
  }
  beat = 1;
  flies = 0;
  floats = 0;
  ground() {
    const reel = this.reel;
    const {
      falls: contacts
    } = reel;
    const subframesPerSecond = captureHz * contactTicksPerFrame * Math.max(.5, this.rate);
    for (let index16 = 0; index16 < 2; index16++) {
      const minValue = Math.min(reel.n - 1, this.at + this.lead[index16]);
      const value4 = minValue * contactTicksPerFrame;
      const value5 = this.fall(index16, value4);
      const value6 = index16 * 2;
      if (value5 < 0) {
        this.down[index16] = false;
        this.since[index16] = .1;
        this.left[index16] = Math.max(.05, ((reel.n - 1) * contactTicksPerFrame - value4) / subframesPerSecond + .08);
        this.half[index16] = .06;
        this.drift[value6] = this.drift[value6 + 1] = 0;
        continue;
      }
      const contact = contacts[value5 + 1];
      const contact2 = contacts[value5 + 2];
      const value7 = this.down[index16] = value4 >= contact;
      let result2 = 0;
      for (let index17 = value5 - 3; index17 >= 0; index17 -= 3) {
        if (contacts[index17] === contacts[value5]) {
          result2 = contacts[index17 + 2];
          break;
        }
      }
      this.since[index16] = Math.max(0, (value4 - (value7 ? contact : result2)) / subframesPerSecond);
      this.left[index16] = Math.max(0, ((value7 ? contact2 : contact) - value4) / subframesPerSecond);
      const maxValue = Math.max(contact, value4);
      const maxValue2 = Math.max(maxValue, Math.min(contact + .5 * (contact2 - contact), contact + 18));
      const ratio = maxValue / contactTicksPerFrame;
      const ratio2 = maxValue2 / contactTicksPerFrame;
      const value8 = footOffset + (this.mirror ? 1 - index16 : index16) * footChannels;
      this.half[index16] = (maxValue2 - maxValue) / subframesPerSecond;
      this.drift[value6] = (this.value(reel, ratio2, value8) - this.value(reel, ratio, value8)) * (this.mirror ? -1 : 1);
      this.drift[value6 + 1] = this.value(reel, ratio2, value8 + 1) - this.value(reel, ratio, value8 + 1);
    }
    const frame = Math.min(reel.n - 1, Math.floor(this.at));
    const nextFrame2 = Math.min(reel.n - 1, frame + 1);
    const unwrappedPhase = reel.phase[frame] + (reel.phase[nextFrame2] - reel.phase[frame]) * (this.at - frame) + (this.mirror ? .5 : 0);
    this.phase = unwrappedPhase - Math.floor(unwrappedPhase);
  }
  value(x, y, z) {
    const minValue = Math.min(x.n - 2, Math.floor(y));
    const minValue2 = Math.min(1, y - minValue);
    const value4 = x.x[minValue * recordedChannels + z];
    return value4 + (x.x[(minValue + 1) * recordedChannels + z] - value4) * minValue2;
  }
  query(motionQuery) {
    const {
      q: features,
      qm: mirroredFeatures
    } = this;
    const shoeFeatures = motionQuery.shoe;
    for (let index16 = 0; index16 < 4; index16++) {
      features[footPositionFeatures + index16] = shoeFeatures[index16];
      features[footVelocityFeatures + index16] = shoeFeatures[6 + index16];
    }
    for (let index17 = 0; index17 < 2; index17++) {
      features[footHeightFeatures + index17] = shoeFeatures[4 + index17];
      features[footLiftFeatures + index17] = shoeFeatures[10 + index17];
    }
    features[hipHeightFeature] = motionQuery.hip;
    features[hipSpeedFeature] = motionQuery.rise;
    features[leanFeature] = motionQuery.bow;
    features[twistFeature] = motionQuery.yaw;
    for (let index18 = 0; index18 < 8; index18++) {
      features[velocityFeatures + index18] = motionQuery.way[index18];
    }
    for (let index19 = 0; index19 < 3; index19++) {
      features[headingFeatures + index19] = motionQuery.turn[index19];
    }
    for (let index20 = 0; index20 < 2; index20++) {
      features[plantFeatures + index20] = motionQuery.down[index20] ? 1 : 0;
      features[toeFeatures + index20] = motionClamp(motionQuery.tip[index20], -.52, 1.31);
    }
    for (let index21 = 0; index21 < featureCount; index21++) {
      features[index21] *= featureWeights[index21];
    }
    for (let index22 = 0; index22 < featureCount; index22++) {
      mirroredFeatures[index22] = features[styleObject7[index22]] * styleResult2[index22];
    }
  }
  search(motionQuery, forceMatch) {
    const {
      lib: library,
      q: features,
      qm: mirroredFeatures,
      found: match,
      been: recentMatches
    } = this;
    const {
      reels,
      desc: descriptors
    } = library;
    this.count++;
    this.searches++;
    this.query(motionQuery);
    this.weigh(motionQuery);
    const {
      pace: paces
    } = library;
    const usePose = !motionQuery.fresh;
    const targetPace = styleHelper23(motionQuery);
    const {
      limb: limbPose
    } = this;
    let bestCost = 1 / 0;
    const currentReel = this.reel;
    const currentFrame = Math.round(this.at);
    for (let index16 = 0; index16 < styleResult4.length; index16++) {
      const value4 = styleResult4[index16];
      limbPose[index16] = currentReel ? this.now[value4.at] + this.off[value4.at] : motionQuery.pose[value4.c];
    }
    if (currentReel && !forceMatch) {
      const pace = paces[currentReel.row + Math.min(currentFrame, currentReel.n - 1)];
      const value5 = styleHelper24(targetPace, pace);
      bestCost = this.off_(this.mirror ? mirroredFeatures : features, (currentReel.row + Math.min(currentFrame, currentReel.n - 1)) * featureCount, descriptors, value5, usePose, 1 / 0) + this.bias[reels.indexOf(currentReel) * 2 + (this.mirror ? 1 : 0)] + styleHelper25(targetPace, pace) - .05;
      if (this.idle) {
        bestCost += styleLimit33 * Math.min(.5, library.rest[currentReel.row + Math.min(currentFrame, currentReel.n - 1)]);
      }
      this.stay = bestCost;
      bestCost = this.idle ? bestCost * .8 - .1 : this.lags ? bestCost * .75 - .15 : bestCost * styleLimit23 - styleLimit24;
    }
    let bestRow = -1;
    let bestMirror = false;
    const endMarginFrames = Math.round(styleLimit22 * captureHz);
    for (let index17 = 0; index17 < reels.length; index17++) {
      const reel = reels[index17];
      const maxValue = Math.max(1, reel.on.length ? reel.on[0][0] - 4 : reel.n - endMarginFrames);
      for (let index18 = 0; index18 < 2; index18++) {
        const bia = this.bias[index17 * 2 + index18];
        if (bia >= bestCost) {
          continue;
        }
        const value6 = index18 ? mirroredFeatures : features;
        const value7 = reel === currentReel && this.mirror === (index18 === 1);
        for (let index19 = 0; index19 < maxValue; index19 += 2) {
          if (value7 && Math.abs(index19 - currentFrame) < 7) {
            continue;
          }
          const pace2 = paces[reel.row + index19];
          const value8 = styleHelper24(targetPace, pace2);
          const value9 = bia + styleHelper25(targetPace, pace2) + (this.idle ? styleLimit33 * Math.min(.5, library.rest[reel.row + index19]) : 0);
          if (value9 >= bestCost) {
            continue;
          }
          const value10 = this.off_(value6, (reel.row + index19) * featureCount, descriptors, value8, usePose, bestCost - value9) + value9;
          if (value10 < bestCost) {
            const value11 = value10 + this.worn((reel.row + index19) * 2 + index18, recentMatches) + (usePose ? this.jerk(reel, index19, index18 === 1) : 0);
            if (value11 < bestCost) {
              bestCost = value11;
              bestRow = reel.row + index19;
              bestMirror = index18 === 1;
            }
          }
        }
      }
    }
    if (bestRow < 0) {
      if (!forceMatch) {
        return false;
      }
      bestRow = currentReel && currentReel.kind !== "act" ? currentReel.row + Math.max(0, currentReel.n - 1 - endMarginFrames) : 0;
      bestMirror = this.mirror;
    } else {
      const value12 = bestMirror ? mirroredFeatures : features;
      let result2 = this.off_(value12, bestRow * featureCount, descriptors, styleHelper24(targetPace, paces[bestRow]), usePose, 1 / 0);
      for (const item29 of [bestRow - 1, bestRow + 1]) {
        if (item29 < 0 || item29 >= library.rows) {
          continue;
        }
        const value13 = this.off_(value12, item29 * featureCount, descriptors, styleHelper24(targetPace, paces[item29]), usePose, result2);
        if (value13 < result2 && this.sameReel(item29, bestRow)) {
          result2 = value13;
          bestRow = item29;
        }
      }
    }
    match.row = bestRow;
    match.mirror = bestMirror;
    match.cost = bestCost;
    return true;
  }
  sameReel(row, otherRow) {
    for (const reel of this.lib.reels) {
      if (row >= reel.row && row < reel.row + reel.n) {
        return otherRow >= reel.row && otherRow < reel.row + reel.n;
      }
    }
    return false;
  }
  jerk(reel, frame, mirrored) {
    const {
      limb: limbPose
    } = this;
    const samples = reel.x;
    const offset = frame * recordedChannels;
    let penalty = 0;
    for (let index16 = 0; index16 < styleResult4.length; index16++) {
      const value4 = styleResult4[index16];
      const value5 = limbPose[index16] - (mirrored ? value4.sign * samples[offset + value4.from] : samples[offset + value4.at]);
      penalty += value4.w * value5 * value5;
    }
    return penalty;
  }
  worn(orientedRow, recentMatches) {
    let penalty = 0;
    for (let index16 = 0; index16 < styleLimit34; index16++) {
      if (((orientedRow ^ recentMatches[index16]) & 1) === 0 && Math.abs(orientedRow - recentMatches[index16]) < 18) {
        penalty += .13;
      }
    }
    return penalty;
  }
  off_(features, rowOffset, descriptors, paceScale, includePose, costLimit) {
    let squaredError = 0;
    for (let index16 = 0; index16 < footVelocityFeatures; index16++) {
      const value4 = features[index16] - paceScale * descriptors[rowOffset + index16];
      squaredError += value4 * value4;
    }
    if (!includePose || squaredError >= costLimit) {
      return squaredError;
    }
    for (let index17 = footPositionFeatures; index17 < featureCount; index17++) {
      const value5 = features[index17] - descriptors[rowOffset + index17];
      squaredError += value5 * value5;
    }
    if (squaredError >= costLimit) {
      return squaredError;
    }
    for (let index18 = footVelocityFeatures; index18 < footPositionFeatures; index18++) {
      const value6 = features[index18] - paceScale * descriptors[rowOffset + index18];
      squaredError += value6 * value6;
    }
    return squaredError;
  }
  weigh(query) {
    const {
      count: searchCount
    } = this;
    const reels = this.lib.reels;
    const orientationCosts = this.bias.length === reels.length * 2 ? this.bias : this.bias = new Float64Array(reels.length * 2);
    const currentSpeed = Math.hypot(query.way[0], query.way[1]);
    const forwardWeight = currentSpeed < .6 ? 1 : motionUnit(.5 + 1.4 * query.way[0] / currentSpeed);
    const futureSpeed = Math.hypot(query.way[6], query.way[7]);
    const deceleration = motionUnit((currentSpeed - futureSpeed) / (.35 * currentSpeed + .2));
    const acceleration = motionUnit((futureSpeed - currentSpeed) / 1.1);
    const turnWeight = motionUnit((Math.abs(query.turn[2]) + Math.abs(Math.atan2(query.way[7], Math.abs(query.way[6]) + .3) - Math.atan2(query.way[1], Math.abs(query.way[0]) + .3))) / .5);
    const spinWeight = motionUnit((Math.abs(query.turn[2]) - .6) / .9);
    const currentActor = this.reel ? this.reel.who : "";
    const actorChangeCost = .25 * (1 - .6 * turnWeight);
    for (let index16 = 0; index16 < reels.length; index16++) {
      const reel = reels[index16];
      let result2 = .05 * styleHelper22(this.id + index16, searchCount) + this.fond(reel) + (currentActor && reel.who !== currentActor ? actorChangeCost : 0);
      if (reel.kind === "stand") {
        result2 = 1 / 0;
      } else {
        if (reel.kind === "pivot") {
          result2 += .35 * (1 - turnWeight) + (currentSpeed > 2.2 ? .5 : 0);
        } else {
          if (reel.kind === "spin") {
            result2 += .8 * (1 - spinWeight);
          } else {
            if (reel.kind === "guard") {
              result2 += .45 * (1 - query.guard) * forwardWeight;
            } else {
              result2 += .7 * query.guard;
            }
          }
        }
      }
      if (reel.kind === "stop") {
        result2 += .45 * (1 - deceleration);
      } else {
        if (reel.kind === "start") {
          result2 += .35 * (1 - acceleration);
        } else {
          if (reel.kind === "turn" || reel.kind === "cut") {
            result2 += .14 * (1 - turnWeight);
          }
        }
      }
      if (reel.kind === "walk" && currentSpeed > 1.9) {
        result2 += .4;
      }
      for (let index17 = 0; index17 < 2; index17++) {
        const value4 = reel.ball === "L" ? 1 : reel.ball === "R" ? -1 : 0;
        const value5 = reel.ball ? query.ball ? value4 * (index17 ? -1 : 1) * query.ball > 0 ? -.1 : value4 ? .55 : .1 : .5 : 0;
        orientationCosts[index16 * 2 + index17] = result2 + value5;
      }
    }
  }
  fond(reel) {
    const preferenceKey = reel.loop ? reel.id : reel.who;
    let penalty = this.like.get(preferenceKey);
    if (penalty === undefined) {
      this.like.set(preferenceKey, penalty = reel.loop ? reel.id.startsWith(this.actor) ? 0 : 1.6 : .13 * styleHelper22(this.id * 7 + 3, Number(reel.who)));
    }
    return penalty;
  }
};
const styleHelper26 = value => {
  const [value2, value3] = styleHelper1(value, 0, 0, 0, 0, 0, 0, 0, 0);
  return [value2.pose, value3.pose];
};
const styleTable10 = [styleHelper26({
  hip: [.4, -8.4, -5.5],
  pel: [-3, -12, -2],
  sp: [4, 9, 2],
  L: [-18, 34, 4, 56],
  R: [26, 34, -8, 58],
  lw: [22, -4, 0],
  rw: [14, -8, 0],
  lf: [18, -8],
  rf: [16, -12]
}), styleHelper26({
  hip: [0, -7.8, -6],
  pel: [-5, -7, -2],
  sp: [3, 5, 2],
  L: [6, 44, 10, 34],
  R: [16, 42, 6, 40],
  lw: [-6, -10, 0],
  rw: [-2, -10, 0],
  lf: [10, -18],
  rf: [10, -18],
  lc: [5, 0],
  rc: [5, 0]
})];
const styleSettings6 = {
  stride: [styleHelper26({
    hip: [1.2, -10.5, -3.5],
    pel: [9, -15, -3],
    sp: [15, 10, 3],
    L: [-26, 32, 4, 48],
    R: [40, 26, -12, 56],
    lw: [20, -6, 0],
    rw: [10, -10, 0],
    lf: [20, -8],
    rf: [16, -12]
  }), styleHelper26({
    hip: [1, -9.5, -3],
    pel: [12, -8, -2],
    sp: [13, 5, 2],
    L: [10, 44, 8, 26],
    R: [18, 40, 4, 32],
    lw: [-10, -14, 0],
    rw: [-6, -12, 0],
    lf: [12, -16],
    rf: [12, -16],
    lc: [4, 0],
    rc: [4, 0]
  })],
  jump: [styleHelper26({
    hip: [0, -15.5, -6.5],
    pel: [22, 0, 0],
    sp: [10, 0, 0],
    L: [-14, 48, 14, 50],
    R: [-8, 46, 12, 56],
    lw: [24, -10, 0],
    rw: [24, -10, 0],
    lf: [18, -14],
    rf: [18, -14],
    lc: [4, 0],
    rc: [4, 0]
  }), styleHelper26({
    hip: [0, -14.5, -5.5],
    pel: [26, 3, 1],
    sp: [12, -4, -1],
    L: [40, 26, -8, 40],
    R: [34, 28, -6, 48],
    lw: [14, 4, 0],
    rw: [16, 2, 0],
    lf: [22, -10],
    rf: [22, -10]
  })],
  slide: [styleHelper26({
    hip: [-1.5, -20, -11],
    pel: [10, -30, 5],
    sp: [22, 14, -8],
    L: [52, 50, 12, 24],
    R: [-38, 62, 0, 28],
    lw: [16, -14, 0],
    rw: [20, -6, 0],
    lf: [10, -18],
    rf: [14, -14],
    lc: [2, 0],
    rc: [4, -4]
  }), styleHelper26({
    hip: [-2.4, -21, -10],
    pel: [16, -26, 9],
    sp: [24, 8, 8],
    L: [30, 78, 0, 22],
    R: [-8, 30, 8, 10],
    lw: [6, -12, 0],
    rw: [-14, -20, 0],
    lf: [12, -16],
    rf: [4, -22],
    lc: [6, 0],
    rc: [-6, 6]
  })],
  chop: [styleHelper26({
    hip: [0, -8, -3],
    pel: [10, -4, 0],
    sp: [10, 3, 0],
    L: [14, 27, 2, 76],
    R: [22, 25, 0, 70],
    lw: [22, -6, 0],
    rw: [22, -8, 0],
    lf: [16, -10],
    rf: [16, -10]
  }), styleHelper26({
    hip: [0, -7, -4],
    pel: [5, -3, 0],
    sp: [6, 2, 0],
    L: [28, 36, -4, 86],
    R: [24, 38, -2, 92],
    lw: [-4, -20, 0],
    rw: [-4, -20, 0],
    lf: [8, -22],
    rf: [8, -22],
    lc: [3, 0],
    rc: [3, 0]
  })]
};
const styleTable11 = [.9, 1.7, 3.2, 5.2, 7.8];
const styleHelper27 = (first, second) => {
  let result = 0;
  for (; result < styleTable11.length - 2 && first > styleTable11[result + 1];) {
    result++;
  }
  return motionLerp(second[result], second[result + 1], motionUnit((first - styleTable11[result]) / (styleTable11[result + 1] - styleTable11[result])));
};
const styleSettings7 = {
  drop: [-1, -1.4, -2.4, -3, -3.9],
  pitch: [1, 2, 8, 12, 17],
  bend: [2, 3, 6, 8, 11],
  bias: [2, 1, -2, -6, -6],
  swing: [19, 28, 36, 41, 47],
  elbow: [16, 22, 70, 86, 92],
  abd: [9, 9, 12, 14, 14],
  bob: [.7, 1.2, 2, 2.2, 2],
  yaw: [6, 8, 10, 12, 14],
  twist: [10, 14, 19, 24, 28],
  roll: [4, 5.5, 6.4, 7, 6.4],
  shift: [2, 2, 1.6, 1.4, 1.1],
  curl: [26, 26, 38, 44, 30]
};
const styleSettings8 = {
  trunk: [13, 16, 20, 23, 25],
  hips: [.5, .54, .6, .64, .66],
  drop: [2.4, 2.9, 3.2, 3, 2.6],
  ahead: [.8, 1.6, 2.8, 3.8, 4.6],
  arms: [.5, .55, .62, .66, .7]
};
const styleHelper28 = value => motionSmoothstep(2.3, 5, value);
const styleHelper29 = (first, second) => first < 0 ? first * (1 - .72 * styleHelper28(second)) : first;
const styleHelper30 = (first, second) => Math.max(first.lean, motionLerp(first.lean, 1, styleHelper28(second)));
const styleHelper31 = (first, second) => (styleHelper27(Math.max(first, styleTable11[0]), styleSettings7.pitch) + styleHelper27(Math.max(first, styleTable11[0]), styleSettings7.bend)) * styleHelper30(second, first);
// Layer recorded or procedural movement over idle, apply dribbling between the guard passes, then adjust mood and posture before the caller handles mirroring.
function composeAthleteBasePose(pose, motion, style, animator) {
  const proceduralGait = motion.tape ? 0 : motion.gait;
  const drive = motion.drive;
  const gaitStyle = motion.way;
  const idleWeight = 1 - motionSmoothstep(.4, 2.2, motion.pace);
  const backpedalWeight = motion.back * (1 - motion.stance);
  const hasRecordedIdle = blendIdlePose(pose, motion, style);
  pose[hipY] -= style.crouch * .6;
  styleHelper18(pose, motion, style, idleWeight, hasRecordedIdle ? .2 : 1);
  if (proceduralGait > .001) {
    const maxValue = Math.max(motion.pace, styleTable11[0]);
    const proceduralGait2 = proceduralGait;
    const drift = drive.drift;
    const apply = (first, second) => {
      pose[first] = motionLerp(pose[first], second, proceduralGait2);
    };
    const value = (1 - backpedalWeight * .55) * (motion.ball ? motionLerp(.6, 1, motion.hold) : 1);
    const value2 = drive.launch * (1 - motion.stance);
    apply(hipX, 0);
    apply(hipY, styleHelper27(maxValue, styleSettings7.drop) - style.crouch * .5 + .4 * gaitStyle.strict - gaitStyle.low - 4 * value2);
    apply(hipZ, 0);
    const value3 = motion.pelvis * toDegrees;
    apply(pelvisPitch, (styleHelper27(maxValue, styleSettings7.pitch) * styleHelper30(style, maxValue) + 1.6 * drift.trunk + 14 * value2) * (1 - backpedalWeight * .55) + styleHelper29(gaitStyle.tilt, maxValue) * value);
    apply(pelvisYaw, value3);
    apply(pelvisRoll, 0);
    apply(spinePitch, (styleHelper27(maxValue, styleSettings7.bend) * styleHelper30(style, maxValue) + 1.4 * drift.loose + 9 * value2) * (1 - backpedalWeight * .55) + styleHelper29(gaitStyle.bend, maxValue) * value + backpedalWeight * 4);
    apply(spineYaw, -value3 * .62);
    apply(spineRoll, 0);
    apply(headPitch, gaitStyle.neck);
    apply(headYaw, 7 * drift.head);
    apply(headRoll, 0);
    apply(lookWeight, 1);
    const value4 = styleHelper27(maxValue, styleSettings7.elbow) * style.elbow * gaitStyle.bent;
    const value5 = styleHelper27(maxValue, styleSettings7.abd) + (style.width - 1) * 16 + style.heavy * 4 + gaitStyle.wide * motionLerp(.8, 1, motionSmoothstep(1.5, 4, maxValue));
    const value6 = styleHelper27(maxValue, styleSettings7.curl) + gaitStyle.fist;
    const value7 = styleHelper27(maxValue, styleSettings7.bias) + gaitStyle.carry;
    for (let index = 0; index < 2; index++) {
      const value8 = index ? rightArm : leftArm;
      const value9 = motionUnit((index ? 1 : -1) * gaitStyle.skew) * value;
      apply(value8 + shoulderPitch, value7 + gaitStyle.heldF * value9 + backpedalWeight * 18);
      apply(value8 + shoulderSpread, value5 + gaitStyle.heldA * value9 + backpedalWeight * 14);
      apply(value8 + shoulderTwist, -6 * gaitStyle.cross + gaitStyle.heldT * value9 + backpedalWeight * 14);
      apply(value8 + elbowBend, value4 + gaitStyle.heldE * value9 + backpedalWeight * 12 + 8 * value2);
      apply(value8 + wristPitch, 14);
      apply(value8 + wristYaw, 4);
      apply(value8 + wristRoll, 0);
      apply(value8 + fingerCurl, motionClamp(value6, 6, 84));
      apply(value8 + thumbCurl, gaitStyle.fist > 15 ? 14 : 4);
      apply(value8 + claviclePitch, gaitStyle.hunch * .7);
      apply(value8 + clavicleRoll, gaitStyle.hunch * .6);
    }
  }
  if (motion.tape) {
    styleHelper36(pose, motion, style, animator.tape);
  }
  motion.load = motionClamp(pose[hipX] / 3, -1, 1);
  animator.guard.low(pose, motion);
  animator.dribble.pose(pose, motion);
  if (proceduralGait > .001) {
    styleHelper37(pose, motion, style, backpedalWeight);
  }
  if (!motion.tape) {
    styleHelper38(pose, motion);
  }
  styleHelper34(pose, motion, style);
  if (motion.ball && !motion.prop) {
    styleHelper32(pose, motion);
  }
  animator.guard.high(pose, motion);
  animator.life.mood(pose, motion);
  if (!motion.prop) {
    styleHelper33(pose, motion);
  }
  const chinOffset = style.chin * (.35 + .65 * idleWeight) + motion.menace * 9 * idleWeight;
  addChannel(pose, headPitch, chinOffset);
  addChannel(pose, hipY, -2.2 * motion.menace * idleWeight - 1.4 * motion.dread * idleWeight);
  addChannel(pose, spinePitch, 3.5 * motion.menace * idleWeight + 3 * motion.dread * idleWeight);
  addChannel(pose, leftArm + claviclePitch, 4 * motion.menace);
  addChannel(pose, rightArm + claviclePitch, 4 * motion.menace);
  addChannel(pose, leftArm + shoulderSpread, 7 * motion.menace * idleWeight);
  if (!motion.ball) {
    addChannel(pose, rightArm + shoulderSpread, 7 * motion.menace * idleWeight);
  }
  addChannel(pose, spineRoll, style.drop * .8);
  addChannel(pose, headRoll, -style.drop * .5);
  const forwardLean = motion.leanF;
  const lateralLean = motion.leanL;
  addChannel(pose, pelvisPitch, forwardLean * .42);
  addChannel(pose, spinePitch, forwardLean * .48);
  addChannel(pose, hipZ, motionClamp(forwardLean * .1, -3, 2.5));
  const trunkPitch = pose[pelvisPitch] + pose[spinePitch];
  const pitchCorrection = (trunkPitch + smoothMax(-trunkPitch, -60, 20)) * Math.max(motion.gait, motion.tape);
  if (pitchCorrection > 0) {
    pose[pelvisPitch] -= pitchCorrection * .55;
    pose[spinePitch] -= pitchCorrection * .45;
  }
  const stylePitch = style.nose * motion.own * (motion.ball ? .6 : 1);
  addChannel(pose, pelvisPitch, stylePitch * .55);
  addChannel(pose, spinePitch, stylePitch * .45);
  addChannel(pose, leftArm + shoulderPitch, stylePitch * .7);
  addChannel(pose, rightArm + shoulderPitch, stylePitch * .7);
  motion.into += stylePitch;
  addChannel(pose, pelvisRoll, lateralLean * .66);
  addChannel(pose, spineRoll, lateralLean * .26);
  addChannel(pose, hipX, lateralLean * .1);
  addChannel(pose, headRoll, -lateralLean * .4);
}
const styleTable12 = [18, 50];
const styleLimit36 = .7;
function styleHelper32(first, second) {
  const value = (1 - second.hold) * (1 - second.oppBack) * (1 - second.back);
  const value2 = motionLerp(styleTable12[1], styleTable12[0], second.ease) - first[pelvisPitch] - first[spinePitch];
  const value3 = .5 * styleLimit36 * (value2 + Math.sqrt(value2 * value2 + 120)) * value;
  addChannel(first, pelvisPitch, value3 * .72);
  addChannel(first, spinePitch, value3 * .28);
  addChannel(first, hipY, -.24 * value3);
  addChannel(first, hipZ, -.14 * value3);
  addChannel(first, leftArm + shoulderPitch, value3 * .6);
  addChannel(first, rightArm + shoulderPitch, value3 * .6);
}
const styleTable13 = [12.5, 14.5];
const styleLimit37 = 15;
function styleHelper33(first, second) {
  const maxValue = Math.max(second.ball ? 1 : 0, second.defend, second.stance);
  const value = motionLerp(styleTable13[0], styleTable13[1], Math.max(second.gait, second.tape * motionSmoothstep(.6, 3, second.pace)));
  const value2 = .45 * value;
  const value3 = -first[hipY] - value2;
  const value4 = first[spinePitch] - styleLimit37;
  if (!(maxValue <= 0) && (value3 > 0 && (first[hipY] += (value3 - (value - value2) * (1 - Math.exp(-value3 / (value - value2)))) * maxValue), value4 > 0)) {
    const value5 = value4 * motionSmoothstep(0, 12, value4) * .6 * maxValue;
    first[spinePitch] -= value5;
    first[pelvisPitch] += value5 * .85;
  }
}
function styleHelper34(x, y, z) {
  const maxValue = Math.max(y.pace, styleTable11[0]);
  const maxValue2 = Math.max(y.gait, y.tape * motionSmoothstep(.3, 1.4, y.pace));
  const value = maxValue2 * motionLerp(.35, 1, motionSmoothstep(.3, .7, y.alert)) * (1 - .45 * y.back) * motionLerp(1, styleHelper30(z, maxValue), .7) * (1 - .5 * y.hype) * (1 - .3 * y.down) * (1 - .85 * y.ease * motionSmoothstep(5.6, 3.4, maxValue));
  const value2 = styleHelper27(maxValue, styleSettings8.trunk) * value;
  const value3 = styleHelper27(maxValue, styleSettings8.hips);
  const value4 = styleHelper27(maxValue, styleSettings8.drop) * value * (1 - .6 * y.stance) * (1 - .8 * y.tall) - 1.5 * y.tall * maxValue2;
  const value5 = y.tape ? y.lift : 0;
  y.into = value2 + value5;
  y.sunk = value4;
  if (value < .001) {
    return;
  }
  addChannel(x, pelvisPitch, value2 * value3);
  addChannel(x, spinePitch, value2 * (1 - value3));
  addChannel(x, hipY, -value4);
  const value6 = styleHelper27(maxValue, styleSettings8.ahead) * value * (1 - y.back) * (1 - y.stance);
  const cosine = Math.cos(y.pelvis);
  const sine = Math.sin(y.pelvis);
  addChannel(x, hipZ, value6 * cosine);
  addChannel(x, hipX, value6 * sine);
  const value7 = (value2 + value5) * styleHelper27(maxValue, styleSettings8.arms);
  addChannel(x, leftArm + shoulderPitch, value7);
  addChannel(x, rightArm + shoulderPitch, value7);
}
const styleObject8 = new Float64Array(poseSize);
const styleObject9 = new Float64Array(poseSize);
function styleHelper35(x, y, z, w) {
  const own = y.own;
  const way = y.way;
  const mids = w.mids;
  const value = y.flip ? -1 : 1;
  const maxValue = Math.max(y.pace, styleTable11[0]);
  const value2 = y.phase * radiansPerTurn;
  const sine = Math.sin(value2 + .6);
  x[spineYaw] += styleHelper21(x[spineYaw] - value * mids[styleSettings5.ST]) * (motionClamp(way.chest, .4, 1.5) - 1) * .45 * own;
  x[pelvisYaw] += styleHelper21(x[pelvisYaw] - value * mids[styleSettings5.PY]) * (motionClamp(way.yaw, .5, 1.5) - 1) * .4 * own;
  x[hipY] += (x[hipY] - mids[styleSettings5.HY]) * (motionClamp(way.bob * z.bounce, .5, 1.5) - 1) * .35 * own;
  const value3 = styleHelper27(maxValue, styleSettings7.roll) * z.sway * Math.max(0, way.roll - 1) * .45 * own;
  x[pelvisRoll] -= value3 * sine;
  x[spineRoll] += value3 * 1.35 * Math.sin(value2 + .42);
  x[hipX] += styleHelper27(maxValue, styleSettings7.shift) * z.sway * Math.max(0, way.shift - 1) * .45 * own * sine;
  for (let index = 0; index < 2; index++) {
    const value4 = index ? rightArm : leftArm;
    const value5 = y.flip ? 1 - index : index;
    const value6 = 1 - .8 * own * motionUnit((index ? 1 : -1) * way.skew);
    const mid = mids[styleSettings5.FLEX + value5];
    const mid2 = mids[styleSettings5.ELB + value5];
    const value7 = motionLerp(mid2, motionClamp(styleHelper27(maxValue, styleSettings7.elbow) * z.elbow * way.bent, 38, 124), .6 * own);
    x[value4 + shoulderPitch] = mid + (x[value4 + shoulderPitch] - mid) * motionLerp(1, motionClamp(z.swing * way.swing, .35, 1.4) * motionLerp(.65, 1, motionSmoothstep(24, 80, value7)), .7 * own) * value6;
    x[value4 + elbowBend] = value7 + (x[value4 + elbowBend] - mid2) * motionLerp(1, motionClamp(way.snap, -1, 1.5), .6 * own) * value6;
  }
}
function styleHelper36(x, y, z, w) {
  let pose = w.pose;
  if (y.flip) {
    mirrorPose(styleObject9, pose);
    pose = styleObject9;
  }
  styleObject8.set(pose);
  for (let index = 0; index < recordedPoseChannels.length; index++) {
    x[recordedPoseChannels[index]] = styleObject8[recordedPoseChannels[index]];
  }
  if (y.own > .004) {
    styleHelper35(x, y, z, w);
  }
  const value = y.pelvis * toDegrees;
  const way = y.way;
  const drift = y.drive.drift;
  const maxValue = Math.max(y.pace, styleTable11[0]);
  x[pelvisYaw] += value;
  x[spineYaw] -= value * .62;
  x[hipY] -= z.crouch * .4 + way.low * .5;
  const value2 = styleHelper27(maxValue, styleSettings8.hips);
  x[pelvisPitch] += styleHelper29(way.tilt, maxValue) * .5 + y.lift * value2;
  x[spinePitch] += styleHelper29(way.bend, maxValue) * .5 + .8 * drift.loose + y.lift * (1 - value2);
  x[lookWeight] = 1;
  x[headPitch] = way.neck + motionClamp((styleObject8[headPitch] + styleObject8[pelvisPitch] + styleObject8[spinePitch] - 8) * .35, -9, 9) + way.nod * .7 * y.own * (.5 + .5 * Math.cos(2 * y.phase * radiansPerTurn - 2.2));
  x[headYaw] = motionClamp(x[headYaw] * .3, -14, 14);
  x[headRoll] *= .6;
  for (let index2 = 0; index2 < 2; index2++) {
    const value3 = index2 ? rightArm : leftArm;
    const value4 = motionUnit((index2 ? 1 : -1) * way.skew);
    x[value3 + shoulderPitch] += way.carry * motionLerp(.5, .8, y.own) + way.heldF * value4 * motionLerp(.5, .95, y.own);
    x[value3 + shoulderSpread] += (z.width - 1) * 12 + z.heavy * 3 + way.wide * motionLerp(.6, .9, y.own) + way.heldA * value4 * y.own;
    x[value3 + elbowBend] += way.heldE * value4 * motionLerp(.5, 1, y.own);
    x[value3 + shoulderTwist] += (way.heldT * value4 - 5 * (way.cross - 1)) * y.own;
    x[value3 + fingerCurl] = motionClamp(styleHelper27(maxValue, styleSettings7.curl) + way.fist + 7 * (index2 ? drift.armR : drift.armL), 6, 84);
    x[value3 + thumbCurl] = way.fist > 15 ? 14 : 4;
    if (x[value3 + shoulderPitch] < -52) {
      x[value3 + shoulderPitch] = -52 - 20 * (1 - Math.exp((x[value3 + shoulderPitch] + 52) / 20));
    }
    const value5 = x[value3 + shoulderPitch];
    x[value3 + clavicleRoll] = motionClamp(value5 * .14, -7, 9) + way.hunch * .5;
    x[value3 + claviclePitch] = Math.max(0, Math.abs(value5) - 20) * .05 + way.hunch * .5;
  }
}
function styleHelper37(x, y, z, w) {
  const gait = y.gait;
  const maxValue = Math.max(y.pace, styleTable11[0]);
  const value = y.phase * radiansPerTurn;
  const way = y.way;
  const drift = y.drive.drift;
  const launch = y.drive.launch;
  const stance = y.stance;
  const value2 = motionSmoothstep(1.9, 3.4, maxValue) * (1 - .7 * way.strict);
  const value3 = motionLerp(.06, y.duty * .5, value2);
  const value4 = gait * (1 - stance * .65);
  const value5 = (1 - y.alert) * motionSmoothstep(2.7, 1.7, maxValue) * (1 - y.tired);
  const cosine = Math.cos(value - value3 * radiansPerTurn);
  const value6 = .55 * way.beat + .6 * way.limp;
  const value7 = styleHelper27(maxValue, styleSettings7.bob) * -smoothMax(-z.bounce * way.bob * (1 + .7 * value5), -1.6, .4) * (1 + .25 * drift.bob);
  addChannel(x, hipY, -value7 * (Math.cos(2 * (value - value3 * radiansPerTurn)) * (1 + .35 * value6 * cosine) + .6 * value6 * cosine) * value4);
  addChannel(x, headPitch, way.nod * (.5 + .5 * Math.cos(2 * (value - value3 * radiansPerTurn) - .7)) * value4);
  const cosine2 = Math.cos(value);
  const sine = Math.sin(value + .6);
  const value8 = styleHelper27(maxValue, styleSettings7.yaw) * way.yaw * (1 + .5 * value5) * value4;
  const value9 = z.sway * (1 + .85 * value5) * (1 + .35 * drift.roll);
  addChannel(x, pelvisYaw, -value8 * cosine2);
  addChannel(x, spineYaw, (value8 * .9 + styleHelper27(maxValue, styleSettings7.twist) * way.chest * (1 + .45 * value5) * (1 + .3 * launch)) * Math.cos(value - .12) * value4 * (y.ball ? .7 : 1));
  const value10 = styleHelper27(maxValue, styleSettings7.roll) * value9 * way.roll * value4;
  addChannel(x, pelvisRoll, -value10 * sine);
  addChannel(x, spineRoll, value10 * 1.35 * Math.sin(value + .42));
  addChannel(x, hipX, styleHelper27(maxValue, styleSettings7.shift) * z.sway * way.shift * (1 + value5) * sine * value4);
  addChannel(x, headRoll, -value10 * .3 * sine + 2.5 * drift.head * gait);
  addChannel(x, spineRoll, 2.2 * drift.loose * gait);
  const value11 = styleHelper27(maxValue, styleSettings7.swing) * z.swing * way.swing * gait * (1 - stance) * (1 - w * .65) * (1 + .14 * launch) * motionClamp(2.3 / y.rate, .45, 1);
  const value12 = motionLerp(.2, .36, value2);
  const leanL = y.leanL;
  for (let index = 0; index < 2; index++) {
    if (index && y.ball && y.hold < .5) {
      continue;
    }
    const value13 = index ? rightArm : leftArm;
    const value14 = index ? -1 : 1;
    const value15 = 1 - .75 * Math.max(0, (index ? 1 : -1) * way.skew);
    const value16 = value - .25 + (index ? 0 : Math.PI) + .16 * (index ? drift.armL : drift.armR);
    const cosine3 = Math.cos(value16);
    const sine2 = Math.sin(value16);
    const sine3 = Math.sin(value16 - .7);
    const value17 = (y.ball ? .55 : 1) * (1 - y.hold);
    const value18 = value11 * value17 * value15 * motionLerp(1, motionLerp(.6, 1, motionSmoothstep(24, 80, x[value13 + elbowBend])), value2) * (1 + .2 * (index ? drift.armR : drift.armL));
    const value19 = (.5 + .5 * sine2) * (.5 + .5 * sine2) - .375;
    const value20 = (.5 + .5 * cosine3) * (.5 + .5 * cosine3);
    addChannel(x, value13 + shoulderPitch, value18 * cosine3 - value18 * .1 * Math.cos(2 * value16));
    addChannel(x, value13 + elbowBend, value18 * way.snap * (value12 * cosine3 - .62 * value19 * motionLerp(.45, 1, value2)) + 5 * (index ? drift.armL : drift.armR) * gait * value17);
    addChannel(x, value13 + shoulderSpread, value18 * (.17 * sine2 - .05 * cosine3));
    addChannel(x, value13 + shoulderTwist, -value18 * way.cross * .55 * value20 * motionLerp(.5, 1, value2));
    addChannel(x, value13 + clavicleRoll, value18 * .16 * cosine3);
    addChannel(x, value13 + claviclePitch, value18 * .05 * Math.abs(cosine3) + 5 * value5 * sine * value14);
    addChannel(x, value13 + wristYaw, -value18 * way.flop * .2 * sine3 * value14);
    addChannel(x, value13 + wristRoll, value18 * way.flop * .26 * sine3);
    addChannel(x, value13 + fingerCurl, 6 * way.flop * Math.sin(value16 + 1.1) * gait * value17);
    const value21 = motionUnit(leanL * value14 / 22) * gait * value17;
    const value22 = motionUnit(-leanL * value14 / 22) * gait * value17;
    addChannel(x, value13 + shoulderSpread, 12 * value22 - 3 * value21);
    addChannel(x, value13 + elbowBend, -22 * value21 + 6 * value22);
    addChannel(x, value13 + shoulderPitch, -10 * value21 + 6 * value22);
    if (gait > .01) {
      const value23 = x[pelvisPitch] + x[spinePitch] + y.leanF * .9 + styleHelper27(maxValue, styleSettings8.trunk) * gait * .6;
      x[value13 + shoulderPitch] = -smoothMax(-smoothMax(x[value13 + shoulderPitch], value23 - 86, 16), -value23 - 58, 16);
      x[value13 + elbowBend] = -smoothMax(-x[value13 + elbowBend], -136, 14);
    }
  }
}
function styleHelper38(first, second) {
  const drive = second.drive;
  const value = second.flip ? -1 : 1;
  if (drive.brace > .004) {
    const value2 = .5 - .5 * drive.lead * value;
    const value3 = rightArm + (second.ball ? 0 : armChannels);
    for (let index = 0; index < 2; index++) {
      const [value4, value5] = index ? styleSettings6[drive.kind][drive.arms] : styleTable10[drive.arms];
      const value6 = (index ? drive.sit : drive.brace) * (second.ball ? .6 : 1);
      const value7 = first[hipY];
      for (let index2 = 0; index2 < headPitch; index2++) {
        first[index2] += (motionLerp(value4[index2], value5[index2], value2) - first[index2]) * value6;
      }
      first[hipY] = Math.min(value7, first[hipY]);
      for (let index3 = leftArm; index3 < value3; index3++) {
        first[index3] += (motionLerp(value4[index3], value5[index3], value2) - first[index3]) * value6 * .92;
      }
    }
    const ratio = drive.still / .15;
    const value8 = ratio * Math.exp(1 - ratio) * motionSmoothstep(1.5, 6, drive.from) * (drive.launch > .2 ? 0 : 1);
    addChannel(first, pelvisPitch, 8 * value8);
    addChannel(first, spinePitch, 8 * value8);
    addChannel(first, hipZ, 2.4 * value8);
    addChannel(first, hipY, -2.4 * value8);
  }
  const value9 = drive.cut * value * second.gait * (1 - second.stance);
  if (Math.abs(value9) > .004) {
    const value10 = Math.abs(value9);
    addChannel(first, hipY, -8.5 * value10);
    addChannel(first, spineYaw, 20 * value9);
    addChannel(first, headYaw, 14 * value9);
    addChannel(first, spinePitch, 5 * value10);
    const value11 = value9 > 0 ? leftArm : rightArm;
    const value12 = value9 > 0 ? rightArm : leftArm;
    if (value11 === leftArm || !second.ball) {
      addChannel(first, value11 + shoulderPitch, -14 * value10);
      addChannel(first, value11 + shoulderSpread, 16 * value10);
    }
    if (value12 === leftArm || !second.ball) {
      addChannel(first, value12 + shoulderPitch, 20 * value10);
      addChannel(first, value12 + shoulderSpread, 12 * value10);
      addChannel(first, value12 + shoulderTwist, -12 * value10);
    }
  }
}
const styleHelper39 = () => ({
  speed: 0,
  fwd: 0,
  lat: 0,
  foot: -1,
  oppSide: 0,
  oppNear: 0,
  oppBack: 0,
  oppDist: 9,
  after: "",
  chain: 0,
  tired: 0,
  fire: 0,
  lights: 0,
  over: 0,
  big: 0,
  high: 0,
  hoop: 9,
  hoopSide: 0,
  ballX: 0,
  ballY: 1,
  ballZ: 0,
  across: 0,
  to: 0,
  caught: 9,
  held: 0,
  met: "",
  u: .5
});
const styleTable14 = [.03, .15, .35, .6, .8];
const styleLimit38 = 64;
class StyleController1 {
  move = null;
  list = null;
  only = -1;
  seq = -1;
  made = [];
  reset() {
    this.list = null;
    this.seq = -1;
    this.move = null;
  }
  choose(list, athlete, z, w) {
    if (list === this.list && athlete.actSeq === this.seq) {
      return this.move;
    }
    this.list = list;
    this.seq = athlete.actSeq;
    if (!list) {
      return this.move = null;
    }
    if (list.length === 1) {
      return this.move = list[0];
    }
    if (this.only >= 0) {
      return this.move = list[this.only % list.length];
    }
    const value4 = this.made.find(item29 => item29.seq === athlete.actSeq && item29.list === list);
    const value5 = !value4 && athlete.act === athleteActions.Dunk && athlete.actK >= 0 ? this.made.find(item29 => item29.seq === athlete.actSeq) : undefined;
    this.move = value4 ? value4.move : value5 ? list[value5.list.indexOf(value5.move) % list.length] : this.pick(list, z, w);
    if (!value4) {
      this.made.unshift({
        seq: athlete.actSeq,
        list,
        move: this.move
      });
      this.made.length = Math.min(this.made.length, styleLimit38);
    }
    return this.move;
  }
  pick(items, y, z) {
    const items2 = this.made.filter(item29 => item29.list === items).slice(0, styleTable14.length).map(item29 => item29.move);
    const items3 = items.map(item29 => {
      const value4 = items2.indexOf(item29);
      if (item29.take && !getMotion()?.acts.has(item29.take.id)) {
        return 0;
      }
      return Math.max(0, item29.suits ? item29.suits(y, z) : 1) * (value4 < 0 ? 1 : styleTable14[value4]);
    });
    let result2 = y.u * items3.reduce((first, second) => first + second, 0);
    for (let index16 = 0; index16 < items.length; index16++) {
      if (items3[index16] > 0 && (result2 -= items3[index16]) < 0) {
        return items[index16];
      }
    }
    return items[0];
  }
}
const styleTable16 = [[22.7, 24.2]];
const styleLimit39 = .72;
const styleLimit40 = 13;
const styleLimit41 = 34;
const styleObject10 = new Float64Array(recordedChannels);
const styleObject11 = new Float64Array(recordedChannels);
const styleHelper40 = () => getMotion()?.acts.get("play") ?? null;
const styleLimit42 = 9;
// Map bounces to the play recording and cache shoe placements, ball paths and endpoint measurements per oriented segment for the lifetime of the shared segment list.
class RecordedDribbleSegment {
  constructor(firstMarker, bounceCount, mirrored) {
    this.i = firstMarker;
    this.n = bounceCount;
    this.mirror = mirrored;
    this.name = `real ${styleTable15[firstMarker][0]}${mirrored ? "~" : ""}`;
    const markers = styleTable15.slice(firstMarker, firstMarker + bounceCount + 2);
    this.at = contactsHelper1("play", markers.map((item29, index16) => [item29[0], index16]), mirrored);
    this.swaps = markers.map(item29 => item29[1] === "L" !== mirrored);
    this.rides = markers.slice(0, bounceCount + 1).map((item29, index16) => {
      const value4 = motionClamp(item29[2] - 7, 27, 59);
      const value5 = 7 + .17 * Math.max(0, value4 - 30);
      const value6 = this.swaps[index16] ? 1.5 : 0;
      return dribbleCurve({
        c: [-20.5 - value6, value4 - value5, 15],
        a: [-22 - value6, value4, 11],
        r: [-20.5 - value6, value4 - value5 - .5, 15.5],
        on: [.2, .2 + .0012 * value4],
        at: .05,
        n: [-.24, -.05],
        dip: .72
      });
    });
  }
  name;
  rides;
  bent = .5;
  at;
  spots = null;
  swaps;
  ends = [new Float64Array(styleLimit42), new Float64Array(styleLimit42)];
  measured = null;
  ready() {
    const playReel = styleHelper40();
    if (!playReel || this.measured) {
      return !!playReel;
    }
    this.measured = playReel;
    for (let index16 = 0; index16 <= this.n; index16++) {
      this.read(playReel, index16);
      const value4 = styleObject10[hipX] * styleLimit39;
      const value5 = styleObject10[hipZ] * styleLimit39;
      const value6 = motionClamp(styleObject10[pelvisYaw] + styleObject10[spineYaw] * .6, -40, 40) / toDegrees * .55;
      const sine = Math.sin(value6);
      const cosine = Math.cos(value6);
      const ride = this.rides[index16];
      for (let index17 = 0; index17 < 9; index17 += 3) {
        const value7 = ride[index17];
        const value8 = ride[index17 + 2];
        ride[index17] = value7 * cosine + value8 * sine + value4 * .85;
        ride[index17 + 2] = -value7 * sine + value8 * cosine + value5 * .85;
      }
      this.bent += ((styleObject10[pelvisPitch] + styleObject10[spinePitch]) / 60 - this.bent) / (index16 + 1);
    }
    const shoeBuffer = new Float64Array(8);
    for (const [item29, item30] of [[0, 0], [1, this.n]]) {
      const end = this.ends[item29];
      this.shoes(item30, shoeBuffer);
      this.read(playReel, item30);
      end[0] = styleObject10[hipX] * styleLimit39;
      end[1] = styleObject10[hipZ] * styleLimit39;
      end[2] = styleObject10[hipY] * 1.3;
      end[3] = (styleObject10[pelvisPitch] + styleObject10[spinePitch]) * .45;
      end[4] = (styleObject10[pelvisYaw] + styleObject10[spineYaw]) * .3;
      end[5] = shoeBuffer[0];
      end[6] = shoeBuffer[1];
      end[7] = shoeBuffer[4];
      end[8] = shoeBuffer[5];
    }
    return true;
  }
  read(reel, bouncePosition) {
    sampleMotionFrame(reel, (this.at.at(bouncePosition) - reel.from) * captureHz, this.mirror, styleObject10, styleObject11);
  }
  after(previousSegment) {
    if (previousSegment.i + previousSegment.n === this.i && previousSegment.mirror === this.mirror) {
      return 7;
    }
    let squaredDistance = 0;
    for (let index16 = 0; index16 < styleLimit42; index16++) {
      squaredDistance += (previousSegment.ends[1][index16] - this.ends[0][index16]) ** 2;
    }
    return Math.exp(-squaredDistance / 700);
  }
  pose(bouncePosition, basePose, output) {
    const playReel = styleHelper40();
    output.set(basePose);
    if (!playReel) {
      return;
    }
    this.read(playReel, bouncePosition);
    for (let index16 = 0; index16 < recordedPoseChannels.length; index16++) {
      output[recordedPoseChannels[index16]] = styleObject10[index16];
    }
    output[hipX] *= styleLimit39;
    output[hipZ] *= styleLimit39;
    for (let index17 = rightArm + 5; index17 < rightArm + armChannels; index17++) {
      output[index17] = basePose[index17];
    }
    for (let index18 = leftArm + 5; index18 < leftArm + armChannels; index18++) {
      output[index18] = basePose[index18];
    }
    for (const item29 of [leftArm, rightArm]) {
      const value4 = output[item29 + shoulderPitch];
      output[item29 + clavicleRoll] += motionClamp(value4 * .05, -7, 8);
      output[item29 + claviclePitch] += Math.max(0, Math.hypot(value4, output[item29 + shoulderSpread]) - 40) * .09;
    }
    const bounceIndex = Math.min(this.n + 1, Math.max(0, Math.floor(bouncePosition)));
    const armRestoreWeight = motionLerp(this.swaps[bounceIndex] ? 1 : 0, this.swaps[Math.min(this.n + 1, bounceIndex + 1)] ? 1 : 0, motionSmoothstep(.35, .7, bouncePosition - bounceIndex)) * .85;
    if (armRestoreWeight > .01) {
      for (let index19 = leftArm; index19 < leftArm + armChannels; index19++) {
        output[index19] = motionLerp(output[index19], basePose[index19], armRestoreWeight);
      }
    }
  }
  steps(reel) {
    const {
      falls: contacts
    } = reel;
    const placements = [];
    const endBounce = this.n + 1;
    const endSeconds = this.at.at(endBounce);
    for (let index16 = 0; index16 < 2; index16++) {
      let ratio = -1 / 0;
      for (let index17 = 0; index17 < contacts.length; index17 += 3) {
        if (contacts[index17] !== index16) {
          continue;
        }
        const value4 = reel.from + contacts[index17 + 2] / (captureHz * contactTicksPerFrame);
        const ratio2 = ratio;
        ratio = value4;
        if (value4 < this.at.at(0) || ratio2 > endSeconds) {
          continue;
        }
        sampleMotionFrame(reel, (contacts[index17 + 1] + contacts[index17 + 2]) / 2 / contactTicksPerFrame, this.mirror, styleObject10, styleObject11);
        const value5 = this.mirror ? 1 - index16 : index16;
        const value6 = footOffset + value5 * footChannels;
        const value7 = 1 - styleLimit39;
        placements.push({
          t: ratio2 <= this.at.at(0) ? -1 / 0 : this.when(ratio2, endBounce),
          k: value5,
          x: styleObject10[value6 + footSideways] - value7 * styleObject10[hipX],
          z: styleObject10[value6 + footForward] - value7 * styleObject10[hipZ],
          yaw: styleObject10[value6 + footYaw]
        });
      }
    }
    return placements.sort((left, right) => left.t - right.t);
  }
  when(timeSeconds, endBounce) {
    let lowerBound = 0;
    let upperBound = endBounce;
    for (let index16 = 0; index16 < 20; index16++) {
      const ratio = (lowerBound + upperBound) / 2;
      if (this.at.at(ratio) < timeSeconds) {
        lowerBound = ratio;
      } else {
        upperBound = ratio;
      }
    }
    return (lowerBound + upperBound) / 2;
  }
  shoes(bouncePosition, output) {
    const playReel = styleHelper40();
    if (!playReel) {
      return false;
    }
    const placements = this.spots ??= this.steps(playReel);
    let footMask = 0;
    for (const placement of placements) {
      if (placement.t <= bouncePosition || !(footMask & 1 << placement.k)) {
        const value4 = placement.k * 4;
        output[value4] = placement.x;
        output[value4 + 1] = placement.z;
        output[value4 + 2] = placement.yaw;
        output[value4 + 3] = 0;
        footMask |= 1 << placement.k;
      }
    }
    const widthDeficit = styleLimit40 - (output[0] - output[4]);
    const depthExcess = Math.abs(output[1] - output[5]) - styleLimit41;
    if (widthDeficit > 0) {
      output[0] += widthDeficit / 2;
      output[4] -= widthDeficit / 2;
    }
    if (depthExcess > 0) {
      const ratio = Math.sign(output[1] - output[5]) * depthExcess / 2;
      output[1] -= ratio;
      output[5] += ratio;
    }
    return true;
  }
}
let styleValue2 = null;
function styleHelper41() {
  if (styleValue2) {
    return styleValue2;
  }
  styleValue2 = [];
  for (let index = 0; index < styleTable15.length - 4; index++) {
    const minValue = Math.min(2 + index * 7 % 3, styleTable15.length - 2 - index);
    const value = styleTable15[index][0];
    const value2 = styleTable15[index + minValue + 1][0];
    if (!styleTable16.some(([item, item2]) => value2 > item && value < item2)) {
      styleValue2.push(new RecordedDribbleSegment(index, minValue, false), new RecordedDribbleSegment(index, minValue, true));
    }
  }
  return styleValue2;
}
const styleSettings9 = {
  R: [36, 20, -14, 110],
  rw: [34, -14, 0],
  rf: [16, -14],
  rc: [2, 2],
  L: [44, 18, -40, 102],
  lw: [20, -10, 0],
  lf: [14, -16],
  lc: [2, 4]
};
const styleSettings10 = {
  flow: [null, null],
  hold: [0, 0],
  hit: [1.85, 0],
  out: [0, null],
  push: [null, 0],
  whip: [1.7, 1.2]
};
const styleHelper42 = (x, y, callback) => lazyClip(x, y, {}, () => styleHelper43(typeof callback == "function" ? callback() : callback));
function styleHelper43(items) {
  const items2 = items.map(item => ({
    ...item,
    t: Math.round(item.t * 1e3) / 1e3
  })).sort((left, right) => left.t - right.t);
  const length = items2.length;
  const values = [...new Set(items2.map(item => item.t))];
  const length2 = values.length;
  const value = values[length2 - 1] - values[0];
  const pose = makePose();
  const value2 = new Float64Array(length * poseSize).fill(NaN);
  items2.forEach((item, index6) => applyPose(value2.subarray(index6 * poseSize, (index6 + 1) * poseSize), item.pose));
  const val = new Float64Array(length2 * poseSize);
  const inn = new Float64Array(length2 * poseSize);
  const out = new Float64Array(length2 * poseSize);
  const mean = new Float64Array(poseSize);
  const span = new Float64Array(poseSize);
  const float64Array = new Float64Array(length + 1);
  const float64Array2 = new Float64Array(length + 1);
  const float64Array3 = new Float64Array(length + 1);
  const float64Array4 = new Float64Array(length + 1);
  const items3 = [];
  for (let index = 0; index < poseSize; index++) {
    let result = 0;
    float64Array[0] = values[0];
    float64Array2[0] = pose[index];
    items3[0] = "flow";
    result = 1;
    for (let index2 = 0; index2 < length; index2++) {
      const value3 = value2[index2 * poseSize + index];
      if (value3 === value3) {
        if (items2[index2].t <= float64Array[result - 1]) {
          result--;
        }
        float64Array[result] = items2[index2].t;
        float64Array2[result] = value3;
        items3[result++] = items2[index2].ease;
      }
    }
    for (let index3 = 0; index3 < result; index3++) {
      const value4 = index3 ? float64Array[index3] - float64Array[index3 - 1] : 0;
      const value5 = index3 < result - 1 ? float64Array[index3 + 1] - float64Array[index3] : 0;
      const value6 = index3 ? (float64Array2[index3] - float64Array2[index3 - 1]) / value4 : 0;
      const value7 = value5 ? (float64Array2[index3 + 1] - float64Array2[index3]) / value5 : 0;
      const value8 = index3 ? value6 * value7 > 0 ? 3 * (value4 + value5) / ((2 * value5 + value4) / value6 + (value5 + 2 * value4) / value7) : 0 : value7;
      const [value9, value10] = styleSettings10[items3[index3]];
      float64Array3[index3] = value9 === null ? value8 : value9 * value6;
      float64Array4[index3] = value10 === null ? value8 : value10 * value7;
    }
    let ratio = 1 / 0;
    let ratio2 = -1 / 0;
    let result2 = 0;
    for (let index4 = 0, index5 = 0; index4 < length2; index4++) {
      for (; index5 < result - 1 && values[index4] >= float64Array[index5 + 1];) {
        index5++;
      }
      const value11 = index4 * poseSize + index;
      const value12 = index5 < result - 1 ? float64Array[index5 + 1] - float64Array[index5] : 1;
      const ratio3 = (values[index4] - float64Array[index5]) / value12;
      const value13 = 1 - ratio3;
      if (ratio3 <= 0 || index5 === result - 1) {
        val[value11] = float64Array2[index5];
        inn[value11] = ratio3 <= 0 ? float64Array3[index5] : 0;
        out[value11] = index5 < result - 1 ? float64Array4[index5] : 0;
      } else {
        const value14 = float64Array2[index5];
        const value15 = float64Array2[index5 + 1];
        const value16 = float64Array4[index5] * value12;
        const value17 = float64Array3[index5 + 1] * value12;
        val[value11] = value13 * value13 * ((1 + 2 * ratio3) * value14 + ratio3 * value16) + ratio3 * ratio3 * ((3 - 2 * ratio3) * value15 - value13 * value17);
        inn[value11] = out[value11] = (6 * ratio3 * value13 * (value15 - value14) + value13 * (1 - 3 * ratio3) * value16 + ratio3 * (3 * ratio3 - 2) * value17) / value12;
      }
      ratio = Math.min(ratio, val[value11]);
      ratio2 = Math.max(ratio2, val[value11]);
      if (index4) {
        result2 += (val[value11] + val[value11 - poseSize]) / 2 * (values[index4] - values[index4 - 1]);
      }
    }
    mean[index] = value > 0 ? result2 / value : float64Array2[0];
    span[index] = ratio2 - ratio;
  }
  return {
    times: Float64Array.from(values),
    val,
    inn,
    out,
    mean,
    span
  };
}
const styleTable17 = [["L", 0, 11.5, 7, 11.5], ["R", 0, 11.5, -5, 11.5]];
function styleHelper44(values, y, z, w) {
  const value = z > 0 ? y - z * Math.floor(y / z) : y;
  const matches = y >= z;
  for (let index = 0; index < 2; index++) {
    let result = -1;
    let result2 = -1;
    for (let index2 = 0; index2 < values.length; index2++) {
      if ((values[index2][0] === "R" ? 1 : 0) === index) {
        if (values[index2][1] <= value) {
          result = index2;
        }
        result2 = index2;
      }
    }
    const value2 = values[result >= 0 ? result : matches ? result2 : values.findIndex(item => (item[0] === "R" ? 1 : 0) === index)];
    const value3 = index * 4;
    w[value3] = index ? -value2[2] : value2[2];
    w[value3 + 1] = value2[3];
    w[value3 + 2] = value2[4];
    w[value3 + 3] = value2[5] ?? 0;
  }
}
const styleHelper45 = (first, second) => first && second ? [first[0] + second[0], first[1] + second[1], first[2] + second[2]] : second;
const styleHelper46 = value => value2 => {
  const options2 = {
    ...value2
  };
  for (const item of ["hip", "pel", "sp", "hd"]) {
    const value3 = styleHelper45(value[item], value2[item]);
    if (value3) {
      options2[item] = value3;
    }
  }
  return options2;
};
const styleHelper47 = (value, value2, items, value3, lag) => lazyClip(value, value2, {
  loop: true,
  lag
}, () => styleHelper42(value, value2, [keyframe(-value2, value3), ...[-1, 0, 1].flatMap(value4 => items.map(item => ({
  ...item,
  t: item.t + value4 * value2
})))]));
const styleHelper48 = (first, second) => (name, rides, beat, feet, value, fits) => ({
  name,
  rides,
  beat,
  feet,
  body: styleHelper47(name, rides.length, value, first, second),
  fits
});
const styleSettings11 = {
  R: [24, 28, 0, 50],
  rw: [60, -12, 0],
  rf: [16, -14]
};
const styleSettings12 = {
  bounce: {
    ...styleSettings11,
    hip: [1.5, -9.5, -2],
    pel: [17, -8, 2],
    sp: [12, -4, -3],
    hd: [0, 0, 0],
    L: [34, 30, -28, 88],
    lw: [24, -10, 0],
    lf: [20, -10],
    lc: [2, 2]
  },
  cool: {
    ...styleSettings11,
    hip: [-2.2, -5.5, -1],
    pel: [7, -14, 5],
    sp: [6, -2, -8],
    hd: [-3, 0, 5],
    L: [8, 15, -4, 40],
    lw: [14, 8, 0],
    lf: [26, 4],
    lc: [0, -2]
  },
  loose: {
    ...styleSettings11,
    hip: [2.6, -7.5, -1],
    pel: [9, 5, -3],
    sp: [17, 5, 3],
    hd: [0, 0, -6],
    L: [22, 20, -10, 54],
    lw: [12, 12, 0],
    lf: [22, 2],
    lc: [-2, 7]
  },
  proud: {
    ...styleSettings11,
    hip: [.5, -6.5, -1],
    pel: [9, -14, 2],
    sp: [3, -7, -3],
    hd: [-3, 0, 2],
    L: [18, 38, -12, 70],
    lw: [26, -8, 0],
    lf: [28, -4],
    lc: [2, -5]
  },
  stoic: {
    ...styleSettings11,
    hip: [1, -7.5, -2],
    pel: [13, -5, 1],
    sp: [9, -2, -2],
    hd: [0, 0, 0],
    L: [28, 22, -30, 90],
    lw: [26, -6, 0],
    lf: [24, -4],
    lc: [0, 0]
  },
  heavy: {
    ...styleSettings11,
    hip: [.5, -5, -2],
    pel: [15, 4, 1],
    sp: [14, 2, -2],
    hd: [5, 0, 0],
    L: [24, 48, -6, 60],
    lw: [32, -8, 0],
    lf: [30, -6],
    lc: [2, 0]
  }
};
const styleSettings13 = {
  ...styleSettings11,
  hip: [2, -15, -3],
  pel: [24, -8, 3],
  sp: [14, -2, -4],
  hd: [0, 0, 0],
  L: [54, 40, -30, 74],
  lw: [24, -10, 0],
  lf: [16, -14],
  lc: [4, 4]
};
const styleSettings14 = {
  hip: [3, -16, -6],
  pel: [22, 50, 7],
  sp: [15, 10, 7],
  hd: [0, 0, 0],
  R: [44, 24, -6, 36],
  L: [-24, 58, 12, 94],
  lw: [30, -6, 0],
  rw: [62, -12, 0],
  lf: [54, 12],
  rf: [16, -14],
  lc: [8, -8]
};
const styleSettings15 = {
  hip: [0, -10.5, -2],
  pel: [19, -14, 0],
  sp: [12, -8, 0],
  hd: [0, 0, 0],
  R: [4, 28, -16, 98],
  L: [32, 14, -48, 92],
  lw: [30, -20, 0],
  rw: [10, -40, 0],
  lf: [14, -20],
  rf: [14, -20]
};
const styleSettings16 = {
  hip: [0, 0, 0],
  pel: [0, 0, 0],
  sp: [0, 0, 0],
  hd: [0, 0, 0],
  L: [0, 0, 0, 0],
  R: [0, 0, 0, 0],
  lw: [0, 0, 0],
  rw: [0, 0, 0],
  lf: [0, 0],
  rf: [0, 0],
  lc: [0, 0],
  rc: [0, 0],
  ll: [0, 0, 0, 0],
  rl: [0, 0, 0, 0],
  la: [0, 0],
  ra: [0, 0],
  look: 0,
  free: 0
};
const styleSettings17 = {
  L: [52, 36, -42, 84],
  lw: [26, -14, 0],
  lf: [14, -16],
  lc: [4, 4]
};
const styleSettings18 = {
  L: [8, 58, -6, 46],
  lw: [34, -16, 0],
  lf: [10, -18],
  lc: [3, -4]
};
const styleSettings19 = {
  L: [3, 13, 2, 20],
  lw: [18, 8, 0],
  lf: [32, 6],
  lc: [-1, 0]
};
const styleHelper49 = value => (first, second) => second * motionLerp(.5, 1.7, value.quirk(first));
const styleTable18 = [dribbleCurve({
  c: [-21.5, 29, 16],
  a: [-22.5, 35.5, 12],
  r: [-21.5, 28, 16],
  on: [.19, .24],
  at: .07,
  dip: .8
}), dribbleCurve({
  c: [-22.5, 28, 14],
  a: [-24.5, 34, 8],
  r: [-22, 27, 15],
  on: [.18, .25],
  at: .08,
  dip: .85
}), dribbleCurve({
  c: [-20.5, 28, 19],
  a: [-21.5, 34.5, 15],
  r: [-21, 27, 18],
  on: [.19, .22],
  at: .06,
  dip: .8
})];
const styleTable19 = [dribbleCurve({
  c: [-20.5, 37, 15],
  a: [-21.5, 47, 11],
  r: [-20.5, 37, 15],
  on: [.2, .22],
  at: .04
}), dribbleCurve({
  c: [-22, 38, 12],
  a: [-24, 49, 8],
  r: [-22, 37, 13],
  on: [.2, .24],
  at: .05
})];
// Build 13 stationary dribbles from the idle stance, giving “pat” a larger weight for bigs than for other positions at the same handling rating below 60.
function buildStandingDribbles(persona) {
  const style = persona.style;
  const handle = persona.def.stats.handle;
  const basePose = styleSettings12[style.idle];
  const offsetPose = styleHelper46(basePose);
  const makeDribble = styleHelper48(basePose, 3);
  const quirkWeight = styleHelper49(persona);
  const lowHandle = 1 - motionSmoothstep(36, 60, handle);
  const highHandle = motionSmoothstep(66, 90, handle);
  const flairWeight = motionUnit((style.flair - .8) * 2.2);
  const stillness = value => 1 - motionSmoothstep(.5, 1.6, value.pace);
  const pressure = value => motionSmoothstep(4.2, 2.6, value.oppDist);
  const openSpace = value => motionSmoothstep(1.5, 3, value.oppDist) * (1 - value.oppNear);
  const energy = value => 1 - value.tired * .8;
  const poundWeight = quirkWeight("pound", 1);
  const floatWeight = quirkWeight("float", 1.1) * (1 - lowHandle * .8);
  const weaveWeight = quirkWeight("weave", 1.1) * (1 - lowHandle);
  const pullWeight = quirkWeight("pull", motionLerp(.5, 1.2, highHandle));
  const scanWeight = quirkWeight("scan", 1);
  const bopWeight = quirkWeight("bop", motionLerp(.4, 1.1, motionUnit(style.bounce - .6)));
  const jabWeight = quirkWeight("jab", 1);
  const rockWeight = quirkWeight("rock", motionLerp(.5, 1.1, motionUnit(style.sway - .6)));
  const dareWeight = quirkWeight("dare", .9) * flairWeight;
  const lowWeight = quirkWeight("low", highHandle);
  const dryWeight = quirkWeight("dry", .35);
  const waveWeight = quirkWeight("wave", .6);
  const patWeight = lowHandle * (persona.def.pos === "BIG" ? 2.6 : 1.6);
  return [makeDribble("pound", styleTable18, 1.5, [["L", 0, 15, 8, 14], ["R", 0, 15, -6, 20], ["R", 1.3, 17.5, -1, 28], ["L", 2.2, 13.5, 14, 6]], [keyframe(0, offsetPose({
    hip: [.5, -6, 0],
    pel: [7, -4, 0],
    sp: [4, -3, -2],
    ...styleSettings17
  })), keyframe(.55, {
    L: [58, 44, -34, 72]
  }), keyframe(1.05, offsetPose({
    hip: [2, -8, -.5],
    pel: [8, -9, 2],
    sp: [6, -7, -5],
    hd: [0, 0, 5]
  })), keyframe(1.5, {
    L: [47, 30, -46, 94]
  }), keyframe(2.05, offsetPose({
    hip: [-1.5, -7, .6],
    pel: [7, 1, -2],
    sp: [4, 3, 0],
    hd: [0, 0, -4]
  })), keyframe(2.4, {
    L: [56, 40, -38, 78]
  })], value => poundWeight * (.5 + 1.5 * value.oppNear + .5 * pressure(value))), makeDribble("float", [styleTable18[0], styleTable18[1], dribbleCurve({
    c: [-22, 41, 15],
    a: [-24.5, 62, 8],
    r: [-22, 43, 15],
    on: [.25, .33],
    at: .1,
    n: [-.3, -.05],
    dip: .6
  }), dribbleCurve({
    c: [-21, 28, 17],
    a: [-22, 33, 14],
    r: [-21.5, 26, 17],
    on: [.17, .22],
    dip: .85
  })], 1.1, [["L", 0, 13, 9, 10], ["R", 0, 14, -7, 20], ["R", 1.55, 8.5, 0, 12], ["L", 2.66, 15.5, 13, 6], ["R", 2.86, 15.5, -9, 28]], [keyframe(0, offsetPose({
    hip: [.5, -5, 0],
    pel: [6, -4, 0],
    sp: [4, -3, -2],
    hd: [0, 0, 0],
    ...styleSettings17,
    rc: [0, 0]
  })), keyframe(1.2, offsetPose({
    hip: [1.5, -7.5, 0],
    pel: [8, -7, 1],
    sp: [6, -5, -3]
  })), keyframe(1.62, offsetPose({
    hip: [0, -1, .5],
    L: [44, 40, -20, 80]
  })), keyframe(1.95, offsetPose({
    hip: [-1.5, 4.5, 1],
    pel: [-7, -3, 2],
    sp: [0, -4, 3],
    rc: [12, -5],
    lc: [11, -6]
  }), "out"), keyframe(2.08, offsetPose({
    sp: [-9, -8, 6],
    hd: [-7, 0, 11],
    L: [30, 44, 14, 88],
    lw: [-30, 6, 0],
    lf: [8, -20]
  }), "out"), keyframe(2.36, offsetPose({
    hip: [-1.5, 4, .5],
    pel: [-6, -4, 2],
    sp: [-8, -8, 6],
    hd: [-6, 0, 10],
    L: [27, 40, 12, 92]
  })), keyframe(2.7, offsetPose({
    hip: [1, -7, -.5],
    pel: [9, -6, 1],
    rc: [0, 2],
    lc: [2, 4]
  }), "hit"), keyframe(2.85, offsetPose({
    sp: [7, -4, -3],
    hd: [0, 0, 0],
    ...styleSettings17
  })), keyframe(3.4, offsetPose({
    hip: [.5, -6, 0],
    pel: [7, -5, 0]
  }))], value => floatWeight * (.4 + 1.6 * pressure(value) - .7 * value.oppNear + .4 * value.fire)), makeDribble("weave", [dribbleCurve({
    c: [-21, 31, 17],
    a: [-25.5, 38, 12],
    r: [-20, 31, 18],
    on: [.2, .24],
    at: .04,
    n: [-.1, -.1],
    dip: .7
  }), dribbleCurve({
    c: [0, 30, 31],
    a: [3.5, 36.5, 30],
    r: [-1, 30, 30],
    on: [.2, .23],
    at: .04,
    n: [.3, -.12],
    dip: .7
  }), dribbleCurve({
    c: [-23, 32, 15],
    a: [-29, 41, 8],
    r: [-22, 32, 16],
    on: [.22, .27],
    at: .06,
    n: [-.12, -.1],
    dip: .7
  }), dribbleCurve({
    c: [-1, 29, 32],
    a: [2, 35, 31],
    r: [-2, 29, 31],
    on: [.19, .2],
    at: .03,
    n: [.3, -.12],
    dip: .7
  })], .9, [["L", 0, 16, 6, 14], ["R", 0, 16, -2, 20], ["L", 1.05, 17.5, 11, 4], ["R", 2.05, 18.5, 4, 32], ["L", 3.1, 15, 3, 18]], [keyframe(0, offsetPose({
    hip: [3, -5, 0],
    pel: [6, -10, 3],
    sp: [5, -10, -5],
    hd: [0, 0, 3],
    L: [24, 50, -10, 58],
    lw: [32, -14, 0],
    lf: [10, -16],
    lc: [3, 0]
  })), keyframe(1, offsetPose({
    hip: [-4, -6, .5],
    pel: [7, 6, -4],
    sp: [7, 15, 3],
    hd: [0, 0, -4],
    L: [-6, 62, -4, 44]
  })), keyframe(2.05, offsetPose({
    hip: [4, -3.5, -.5],
    pel: [4, -14, 4],
    sp: [3, -14, -7],
    hd: [0, 0, 5],
    L: [34, 44, -16, 64]
  })), keyframe(3, offsetPose({
    hip: [-3.5, -6.5, .5],
    pel: [7, 7, -4],
    sp: [7, 14, 3],
    hd: [0, 0, -4],
    L: [-4, 60, -4, 48]
  }))], value => weaveWeight * (.6 + .9 * pressure(value) + .4 * value.fire) * motionLerp(.4, 1, stillness(value))), makeDribble("pull", [dribbleCurve({
    c: [-23, 31, 25],
    a: [-24, 37, 28],
    r: [-24, 31, 22],
    on: [.2, .22],
    at: .03,
    dip: .7
  }), dribbleCurve({
    c: [-26, 34, -4],
    a: [-27.5, 42, -6],
    r: [-25.5, 33, -2],
    on: [.21, .26],
    at: .05,
    n: [-.25, -.1],
    dip: .7
  }), dribbleCurve({
    c: [-22, 30, 26],
    a: [-23, 35, 29],
    r: [-24, 30, 23],
    on: [.2, .2],
    at: .02,
    dip: .7
  }), dribbleCurve({
    c: [-26, 36, -5],
    a: [-28, 45, -7],
    r: [-26, 34, -3],
    on: [.22, .28],
    at: .07,
    n: [-.25, -.1],
    dip: .7
  })], 1, [["L", 0, 12, 13, 4], ["R", 0, 13, -6, 24], ["R", .95, 14, -17, 40], ["R", 1.95, 13, -5, 22], ["R", 2.98, 14, -18, 42]], [keyframe(0, offsetPose({
    hip: [0, -5.5, 1.5],
    pel: [8, 4, 0],
    sp: [6, 12, 0],
    L: [-8, 32, -8, 84],
    lw: [16, 0, 0],
    lf: [34, 0],
    lc: [2, -6],
    rc: [-2, 9],
    R: [34, 26, 0, 44]
  })), keyframe(1.02, offsetPose({
    hip: [2.5, -4.5, -1.8],
    pel: [4, -16, 3],
    sp: [3, -16, -5],
    hd: [0, 0, 5],
    L: [54, 34, -42, 80],
    lw: [26, -14, 0],
    lf: [14, -16],
    lc: [4, 7],
    rc: [3, -9],
    R: [-14, 36, -6, 52]
  })), keyframe(2, offsetPose({
    hip: [-.5, -6.5, 2],
    pel: [9, 5, -1],
    sp: [7, 13, 1],
    hd: [0, 0, -2],
    L: [-12, 30, -8, 90],
    lf: [36, 0],
    lc: [2, -7],
    rc: [-2, 9],
    R: [34, 26, 0, 44]
  })), keyframe(3.06, offsetPose({
    hip: [3, -3, -2],
    pel: [2, -20, 4],
    sp: [0, -18, -6],
    hd: [-3, 0, 7],
    L: [60, 38, -40, 70],
    lf: [12, -16],
    lc: [5, 8],
    rc: [5, -10],
    R: [-18, 36, -6, 50]
  }))], value => pullWeight * (.7 + .8 * value.oppNear)), makeDribble("scan", [dribbleCurve({
    c: [-21, 43, 12],
    a: [-22, 55, 8],
    r: [-21, 43, 13],
    on: [.21, .24],
    at: .05,
    n: [-.3, 0]
  }), dribbleCurve({
    c: [-20, 42, 16],
    a: [-20.5, 53, 13],
    r: [-21, 41, 14],
    on: [.2, .22],
    at: .03
  }), dribbleCurve({
    c: [-23, 44, 9],
    a: [-25, 58, 4],
    r: [-22, 43, 11],
    on: [.22, .26],
    at: .07,
    n: [-.35, 0]
  })], .6, [["L", 0, 8, 3, 14], ["R", 0, 8.5, -2, 18], ["R", 1.65, 11, 5, 34], ["L", 2.5, 9, -3, 20]], [keyframe(0, offsetPose({
    hip: [-2.5, 3.5, .5],
    pel: [-5, 0, -3],
    sp: [-4, 2, 4],
    hd: [0, 6, 0],
    ...styleSettings19,
    look: .7
  })), keyframe(.5, offsetPose({
    hd: [-2, 40, 4],
    look: .12
  }), "out"), keyframe(.7, offsetPose({
    sp: [-5, 12, 4],
    L: [-4, 15, 4, 24]
  })), keyframe(1.25, offsetPose({
    hip: [-2, 3, .5],
    hd: [0, 34, 2]
  })), keyframe(1.75, offsetPose({
    hd: [-3, -34, -4]
  }), "out"), keyframe(1.95, offsetPose({
    hip: [2.5, 4, 0],
    pel: [-5, -7, 4],
    sp: [-4, -11, -4],
    L: [8, 12, 0, 26]
  })), keyframe(2.55, offsetPose({
    hd: [0, -28, -3],
    look: .2
  }))], value => scanWeight * (.15 + 1.6 * openSpace(value) + .5 * value.tired)), makeDribble("bop", [dribbleCurve({
    c: [-20.5, 33, 15],
    a: [-22, 42, 11],
    r: [-20.5, 33, 15],
    on: [.2, .22],
    at: .04,
    dip: .65
  }), dribbleCurve({
    c: [-23, 33, 14],
    a: [-26, 43, 9],
    r: [-22.5, 33, 14],
    on: [.2, .24],
    at: .05,
    dip: .65
  })], .2, [["L", 0, 9, 4, 10], ["R", 0, 9.5, -2, 14], ["R", .5, 14, -6, 24], ["L", 1.5, 14, 9, 14]], [keyframe(0, offsetPose({
    hip: [1.5, -5, -.5],
    pel: [6, -5, 0],
    sp: [5, -6, -2],
    hd: [0, 0, 0],
    L: [12, 30, -12, 104],
    lw: [20, 0, 0],
    lf: [40, 6],
    lc: [-1, 0],
    rc: [6, 0]
  })), keyframe(.44, offsetPose({
    hip: [-3.5, 5, .5],
    pel: [-5, 7, -4]
  })), keyframe(.52, offsetPose({
    sp: [-6, 13, 10],
    hd: [-2, 0, -10],
    L: [48, 34, -12, 62],
    lc: [13, 0],
    rc: [-2, 0]
  })), keyframe(1, offsetPose({
    hip: [0, -6, -.5],
    pel: [6, 0, 0],
    sp: [6, 0, 0],
    hd: [2, 0, 0],
    L: [10, 28, -12, 106],
    lc: [-1, 0],
    rc: [6, 0]
  })), keyframe(1.44, offsetPose({
    hip: [4, 4.5, .5],
    pel: [-5, -11, 4]
  })), keyframe(1.52, offsetPose({
    sp: [-6, -16, -10],
    hd: [-2, 0, 10],
    L: [36, 42, -12, 70],
    lc: [4, 0],
    rc: [13, 0]
  }))], value => bopWeight * (.6 + .8 * value.fire) * stillness(value) * energy(value)), makeDribble("jab", [dribbleCurve({
    c: [-24, 31, 5],
    a: [-26.5, 38, -3],
    r: [-24, 30, 3],
    on: [.2, .27],
    at: .06,
    n: [-.25, 0],
    dip: .7
  }), dribbleCurve({
    c: [-25, 33, -1],
    a: [-26.5, 40, -5],
    r: [-25, 32, 0],
    on: [.2, .23],
    at: .04,
    n: [-.25, 0],
    dip: .6
  }), dribbleCurve({
    c: [-23, 32, 7],
    a: [-25, 39, 2],
    r: [-23, 31, 8],
    on: [.2, .22],
    at: .04,
    dip: .6
  })], .8, [["L", 0, 12, 4, 12], ["R", 0, 13.5, -7, 24], ["L", .4, 15, 28, -2], ["L", 1.16, 11.5, 2, 16], ["L", 2.14, 14, 21, 4]], [keyframe(0, offsetPose({
    hip: [-2, -4, -1.5],
    pel: [3, -2, -3],
    sp: [2, 6, 3],
    hd: [0, 0, 0],
    L: [30, 26, -40, 104],
    lw: [26, -10, 0],
    lf: [30, -6],
    lc: [3, -4]
  })), keyframe(.3, offsetPose({
    hip: [-3, -5, -2],
    pel: [3, 2, -4],
    sp: [2, 10, 4]
  }), "push"), keyframe(.52, offsetPose({
    hip: [4, -7.5, 3.5],
    pel: [12, -20, 5]
  }), "hit"), keyframe(.6, offsetPose({
    sp: [9, -20, 9],
    hd: [-4, 0, 6],
    L: [70, 24, -52, 56],
    lf: [10, -18],
    lc: [6, 12]
  }), "hit"), keyframe(.92, offsetPose({
    hip: [3.5, -7, 3],
    pel: [11, -19, 4],
    sp: [8, -18, 8]
  })), keyframe(1.35, offsetPose({
    hip: [-2.5, 2, -2.5],
    pel: [-4, -8, -2],
    sp: [-6, -2, -2],
    hd: [-5, 0, -8],
    L: [34, 30, -30, 88],
    lc: [5, -4]
  }), "out"), keyframe(1.95, offsetPose({
    hip: [-2, 1, -2],
    hd: [-4, 0, -7],
    L: [30, 28, -30, 92]
  })), keyframe(2.3, offsetPose({
    hip: [2, -4, 1],
    pel: [5, -12, 2],
    sp: [4, -12, 4],
    hd: [0, 0, 3],
    L: [52, 26, -46, 74],
    lc: [4, 6]
  }), "hit")], value => jabWeight * (.2 + 2 * pressure(value)) * stillness(value) * energy(value)), makeDribble("rock", [dribbleCurve({
    c: [-26, 35, 9],
    a: [-29, 45, 4],
    r: [-26, 35, 9],
    on: [.21, .24],
    at: .05,
    n: [-.3, 0]
  }), dribbleCurve({
    c: [-25, 33, 10],
    a: [-26, 41, 8],
    r: [-23, 33, 13],
    on: [.19, .2],
    at: .02
  }), dribbleCurve({
    c: [-17, 34, 18],
    a: [-16.5, 44, 17],
    r: [-17.5, 34, 18],
    on: [.21, .24],
    at: .05,
    n: [.05, -.1]
  }), dribbleCurve({
    c: [-17.5, 33, 18],
    a: [-18, 40, 16],
    r: [-19.5, 33, 15],
    on: [.19, .2],
    at: .02
  })], .9, [["L", 0, 11.5, 3, 12], ["R", 0, 13.5, 2, 16], ["R", .16, 9, -3, 24, 20], ["R", 1.8, 14, 1, 14], ["L", 2.1, 9, -1, 22, 20], ["L", 3.8, 13, 4, 12]], [keyframe(0, offsetPose({
    hip: [-6, .5, 0],
    pel: [0, -5, -7]
  })), keyframe(.18, offsetPose({
    sp: [0, -6, 13],
    hd: [0, 0, -9],
    L: [18, 8, -8, 26],
    lw: [18, 8, 0],
    lf: [32, 6],
    lc: [7, 0],
    rc: [-4, 0]
  })), keyframe(.55, offsetPose({
    hip: [-7, -2.5, 0]
  })), keyframe(1.05, offsetPose({
    hip: [-6, 1.5, .5],
    pel: [-2, -5, -6]
  })), keyframe(1.2, offsetPose({
    sp: [-2, -4, 11],
    L: [8, 12, -4, 20]
  })), keyframe(1.55, offsetPose({
    hip: [0, -3.5, 0]
  })), keyframe(2, offsetPose({
    hip: [6.5, .5, 0],
    pel: [0, 6, 7]
  })), keyframe(2.2, offsetPose({
    sp: [0, 9, -14],
    hd: [0, 0, 9],
    L: [-20, 32, 4, 30],
    lc: [-4, -4],
    rc: [8, 0]
  })), keyframe(2.55, offsetPose({
    hip: [7, -2.5, 0]
  })), keyframe(3.05, offsetPose({
    hip: [6, 1.5, .5],
    pel: [-2, 5, 6]
  })), keyframe(3.2, offsetPose({
    sp: [-2, 7, -12],
    L: [-12, 28, 4, 26]
  })), keyframe(3.6, offsetPose({
    hip: [0, -3.5, 0]
  }))], value => rockWeight * (.8 + .6 * value.tired) * stillness(value)), makeDribble("dare", [dribbleCurve({
    c: [-29, 37, 6],
    a: [-32, 44, 1],
    r: [-29, 36, 7],
    on: [.2, .24],
    at: .05,
    n: [-.3, 0]
  }), dribbleCurve({
    c: [-30, 36, 4],
    a: [-33, 42, 0],
    r: [-30, 35, 6],
    on: [.2, .23],
    at: .04,
    n: [-.3, 0]
  }), dribbleCurve({
    c: [-29, 38, 6],
    a: [-32, 47, 1],
    r: [-28, 36, 8],
    on: [.21, .27],
    at: .07,
    n: [-.3, 0]
  })], .5, [["L", 0, 8, 9, 0], ["R", 0, 10, -6, 36], ["L", 1.2, 9, 15, -4]], [keyframe(0, offsetPose({
    hip: [3, 2.5, -1],
    pel: [-5, -16, 3],
    sp: [-5, -8, 4],
    hd: [-7, 0, 6],
    L: [66, 16, -8, 30],
    lw: [-46, 4, 0],
    lf: [8, -20],
    lc: [2, 6],
    R: [8, 48, 0, 30]
  })), keyframe(.6, offsetPose({
    hip: [3.6, 3, -1.5],
    L: [76, 12, -6, 18],
    hd: [-9, 0, 9]
  }), "out"), keyframe(1.05, {
    L: [70, 12, -10, 62],
    lw: [-50, 40, 0],
    lf: [66, 0]
  }), keyframe(1.38, {
    L: [76, 12, -6, 22],
    lw: [-46, 0, 0],
    lf: [8, -20]
  }), keyframe(1.72, {
    L: [70, 12, -10, 64],
    lw: [-50, 42, 0],
    lf: [68, 0]
  }), keyframe(2.1, offsetPose({
    hip: [2.5, 2, -1.5],
    L: [74, 14, -6, 24],
    lw: [-44, 0, 0],
    lf: [8, -20],
    hd: [-8, 0, 8]
  }))], value => dareWeight * pressure(value) * (.8 + 1.4 * value.fire) * stillness(value) * (1 - value.oppNear * .6)), makeDribble("low", [dribbleCurve({
    c: [-19, 18, 24],
    a: [-20, 22.5, 21],
    r: [-19, 17.5, 24],
    on: [.17, .24],
    at: .05,
    dip: .6
  }), dribbleCurve({
    c: [-23, 18, 20],
    a: [-25, 23, 16],
    r: [-22, 17.5, 21],
    on: [.17, .24],
    at: .05,
    dip: .6
  }), dribbleCurve({
    c: [-17, 18, 27],
    a: [-17, 22, 26],
    r: [-19, 17.5, 25],
    on: [.17, .24],
    at: .05,
    dip: .6
  })], .7, [["L", 0, 19, 6, 24], ["R", 0, 19, -4, 30], ["L", 1.1, 17, 15, 10], ["R", 2.1, 21, 4, 34]], [keyframe(0, offsetPose({
    hip: [1.5, -12, -1],
    pel: [16, -8, 2],
    sp: [12, -4, 2],
    hd: [-8, 0, 0],
    ...styleSettings18,
    R: [46, 26, 0, 26]
  })), keyframe(1, offsetPose({
    hip: [3, -13, -1.5],
    pel: [17, -14, 3],
    sp: [14, -10, 0],
    hd: [-9, 0, 4],
    L: [-8, 70, 0, 26]
  })), keyframe(2, offsetPose({
    hip: [-1, -12.5, 0],
    pel: [16, -2, -1],
    sp: [12, 4, 4],
    hd: [-8, 0, -4],
    L: [16, 60, -8, 40]
  }))], value => lowWeight * (.3 + 1.2 * pressure(value) + .8 * value.fire) * stillness(value) * energy(value)), makeDribble("dry", [styleTable19[0], styleTable19[1], styleTable19[0], styleTable19[1]], .8, [["L", 0, 9, 4, 14], ["R", 0, 10, -3, 18], ["L", 1.95, 12, -2, 28], ["R", 3.2, 9, 3, 12]], [keyframe(0, offsetPose({
    hip: [-1, 1.5, 0],
    pel: [0, 2, -2],
    sp: [1, 4, 5],
    hd: [2, 0, 0],
    L: [16, 5, -10, 44],
    lw: [-20, 4, 0],
    lf: [10, -8],
    lc: [0, 2],
    look: 1
  })), keyframe(.5, offsetPose({
    hip: [-3, .5, 0],
    sp: [7, 6, 11],
    L: [-4, 6, -10, 22],
    lw: [-10, -6, 0],
    lc: [-3, 0]
  })), keyframe(.9, offsetPose({
    hd: [14, 24, 6],
    look: .3
  })), keyframe(1.05, offsetPose({
    hip: [-2, 2, 0],
    sp: [0, 2, 5],
    L: [18, 5, -14, 50],
    lw: [-20, 6, 0],
    lc: [2, 2]
  })), keyframe(1.6, offsetPose({
    hip: [-3.5, 0, 0],
    sp: [8, 7, 12],
    L: [-6, 7, -10, 20],
    lw: [-10, -6, 0],
    lc: [-3, 0]
  })), keyframe(1.9, offsetPose({
    hd: [2, 0, 0],
    look: 1
  })), keyframe(2.2, offsetPose({
    hip: [3, 1.5, 0],
    pel: [0, -4, 4],
    sp: [0, -6, -6],
    L: [20, 5, 6, 54],
    lw: [70, 6, 0],
    lc: [2, 2]
  })), keyframe(2.75, offsetPose({
    hip: [2, 0, 0],
    sp: [6, 4, 6],
    L: [-6, 7, 8, 24],
    lw: [80, -6, 0],
    lc: [-3, 0]
  })), keyframe(3.3, {
    L: [22, 18, -14, 60],
    lw: [20, 0, 0],
    lf: [22, 0]
  })], value => dryWeight * (.6 + 2 * value.tired) * openSpace(value)), makeDribble("wave", [styleTable19[1], styleTable19[0], styleTable19[1]], .7, [["L", 0, 9, 6, 8], ["R", 0, 9, -4, 20], ["L", .45, 10, 13, 0], ["R", 1.55, 12, 4, 32]], [keyframe(0, offsetPose({
    hip: [-1.5, 3, 0],
    pel: [-3, 2, -2],
    sp: [-3, 4, 2],
    hd: [-3, 24, 0],
    L: [74, 34, -12, 62],
    lw: [30, -10, 0],
    lf: [18, -8],
    lc: [8, 0],
    look: .35
  })), keyframe(.4, {
    L: [116, 26, -20, 58],
    lc: [14, 2]
  }, "out"), keyframe(.8, {
    L: [98, 40, -6, 20],
    lw: [40, 24, 0]
  }), keyframe(1.2, {
    L: [118, 26, -20, 62],
    lw: [30, -10, 0]
  }), keyframe(1.6, offsetPose({
    L: [92, 42, -4, 12],
    lw: [44, 26, 0],
    hd: [-2, 34, 0],
    sp: [-3, 10, 2]
  })), keyframe(2.3, offsetPose({
    L: [40, 28, -12, 48],
    lw: [26, 0, 0],
    lc: [2, 0],
    look: .9,
    hd: [0, 8, 0]
  }))], value => value.mateDist < 12 ? waveWeight * openSpace(value) * energy(value) : 0), makeDribble("pat", [dribbleCurve({
    c: [-21, 44, 15],
    a: [-21.5, 51, 14],
    r: [-21, 43, 15],
    on: [.13, .13],
    at: .01,
    n: [-.1, -.05],
    dip: .35
  }), dribbleCurve({
    c: [-24, 46, 13],
    a: [-25.5, 56, 11],
    r: [-23.5, 45, 14],
    on: [.15, .13],
    at: .01,
    n: [-.1, -.05],
    dip: .35
  }), dribbleCurve({
    c: [-20, 42, 19],
    a: [-20.5, 48, 18],
    r: [-20.5, 41, 18],
    on: [.12, .14],
    at: .02,
    n: [-.1, -.05],
    dip: .35
  })], .8, [["L", 0, 13, 2, 22], ["R", 0, 13, 0, 24], ["L", 1.2, 12, 7, 16], ["R", 2.1, 12, -4, 26]], [keyframe(0, offsetPose({
    hip: [0, 1, 0],
    pel: [-2, 0, 0],
    sp: [2, 0, -3],
    hd: [16, -16, 0],
    L: [30, 58, -4, 58],
    lw: [36, -12, 0],
    lf: [22, -10],
    look: .35
  })), keyframe(.5, {
    L: [36, 64, -4, 50]
  }), keyframe(1, offsetPose({
    hip: [1.5, 1.5, 0],
    sp: [2, -5, -6],
    hd: [18, -20, -3],
    L: [24, 54, -4, 66]
  })), keyframe(1.55, offsetPose({
    hd: [2, 0, 0],
    look: .9
  }), "out"), keyframe(2, offsetPose({
    hip: [-1, .5, 0],
    sp: [4, 4, -1],
    L: [34, 60, -4, 54],
    hd: [4, 0, 0]
  })), keyframe(2.4, offsetPose({
    hd: [16, -14, 0],
    look: .4
  }))], value => patWeight * (.8 + .4 * value.oppNear))];
}
const styleSettings20 = {
  [hipY]: -7,
  [pelvisPitch]: 11,
  [spinePitch]: 27,
  [spineRoll]: 0,
  [headPitch]: 0,
  [headYaw]: 0
};
const styleResult6 = lazyClip("nothing", 1, {
  loop: true,
  lag: 0
}, () => styleHelper42("nothing", 1, [keyframe(0, {})]));
function styleHelper50(value) {
  const style = value.style;
  const value2 = style.idle === "cool" || style.idle === "proud" ? .1 : style.idle === "bounce" || style.idle === "heavy" ? -.06 : 0;
  return styleHelper41().map(cut => {
    const value3 = motionLerp(.3, 2.2, value.quirk(`roam ${cut.i >> 2}${cut.mirror ? "~" : ""}`));
    return {
      name: cut.name,
      rides: cut.rides,
      beat: .35,
      feet: styleTable17,
      body: styleResult6,
      cut,
      fits: value4 => {
        const value5 = cut.ready() ? (cut.bent - motionLerp(.5, .78, motionSmoothstep(4.2, 2.2, value4.oppDist)) + value2 + .1 * value4.tired) / .24 : 9;
        return value3 * Math.exp(-value5 * value5);
      }
    };
  });
}
const styleTable20 = [dribbleCurve({
  c: [-19.5, 45, 25],
  a: [-20.5, 51, 27.5],
  r: [-15.5, 40, 35.5],
  on: [.17, .2],
  at: .04,
  dip: .7,
  back: 13
}), dribbleCurve({
  c: [-21, 44, 23.5],
  a: [-23, 52, 25.5],
  r: [-16.5, 41, 34],
  on: [.17, .21],
  at: .05,
  n: [-.28, -.1],
  dip: .65,
  back: 14
})];
// Build nine additive running dribbles whose selection weights respond to ratings, idle style, pace, sprint and nearby players.
function buildRunningDribbles(persona) {
  const style = persona.style;
  const stats = persona.def.stats;
  const makeDribble = styleHelper48(styleSettings16, 2);
  const quirkWeight = styleHelper49(persona);
  const makeRunningDribble = (value, value2, value3, value4, value5) => makeDribble(value, value2, value3, styleTable17, value4, value5);
  const lowHandle = 1 - motionSmoothstep(36, 60, stats.handle);
  const lopeBias = style.idle === "cool" || style.idle === "proud" || stats.speed < 70 ? 1.2 : .5;
  const handleWeight = motionSmoothstep(50, 80, stats.handle);
  const chaseWeight = quirkWeight("chase", .8 + .9 * motionSmoothstep(60, 92, stats.speed));
  const cruiseWeight = quirkWeight("cruise", 1);
  const driveWeight = quirkWeight("drive", 1);
  const lopeWeight = quirkWeight("lope", lopeBias);
  const glanceWeight = quirkWeight("glance", .6);
  const swingWeight = quirkWeight("swing", .9) * handleWeight;
  const leadWeight = quirkWeight("lead", .5 + motionSmoothstep(60, 95, stats.dish) * .8);
  const hangWeight = quirkWeight("hang", .9) * handleWeight;
  return [makeRunningDribble("chase", [dribbleCurve({
    c: [-19, 43, 25.5],
    a: [-19.5, 48.5, 28],
    r: [-15, 39, 36],
    on: [.16, .19],
    at: .03,
    dip: .75,
    back: 12
  }), dribbleCurve({
    c: [-18.5, 47, 29],
    a: [-18.5, 53, 32],
    r: [-14, 41, 42],
    on: [.15, .21],
    at: .04,
    n: [-.15, -.15],
    dip: .6,
    back: 18
  })], 1, [keyframe(0, {
    hip: [0, 0, 0],
    pel: [2, 0, 0],
    sp: [2, -12, 0],
    rc: [2, -4],
    L: [22, 0, -8, 6],
    hd: [0, 0, 0]
  }), keyframe(.26, {
    sp: [7, 14, -5],
    rc: [-3, 10],
    L: [-26, 6, 0, 12]
  }, "out"), keyframe(.6, {
    sp: [4, -10, 0],
    rc: [0, -8],
    L: [16, 2, -6, 8]
  }), keyframe(.88, {
    hip: [0, .5, 1],
    sp: [6, 16, -3],
    rc: [3, 14],
    hd: [-3, 0, 0],
    L: [-30, 10, 0, 4]
  }, "out"), keyframe(1.2, {
    hip: [0, -.5, 0],
    sp: [3, 0, 1],
    rc: [3, 0],
    hd: [0, 0, 0],
    L: [0, 4, 0, 0]
  }), keyframe(1.6, {
    sp: [2, -13, 0],
    rc: [0, -6],
    L: [24, 2, -8, 4]
  })], value => chaseWeight * (.4 + motionSmoothstep(3.5, 6, value.pace) + .8 * value.sprint)), makeRunningDribble("cruise", [dribbleCurve({
    c: [-21.5, 44, 22],
    a: [-24, 51.5, 23],
    r: [-17.5, 41, 31.5],
    on: [.19, .22],
    at: .06,
    n: [-.32, 0],
    dip: .6,
    back: 13
  }), styleTable20[0], dribbleCurve({
    c: [-22, 44, 21],
    a: [-25, 52, 21.5],
    r: [-18, 41, 30],
    on: [.19, .23],
    at: .06,
    n: [-.36, 0],
    dip: .6,
    back: 14
  })], .7, [keyframe(0, {
    hip: [0, 1.5, 0],
    pel: [-6, 0, 0],
    sp: [-9, -4, 2],
    hd: [-2, 0, 0],
    L: [2, -2, 4, -46],
    lw: [6, 6, 0],
    lf: [-14, 0],
    look: 0
  }), keyframe(.5, {
    hd: [-3, 52, 5],
    look: -.85
  }, "out"), keyframe(.75, {
    sp: [-10, 14, 2],
    L: [-4, 4, 6, -52]
  }), keyframe(1.35, {
    hd: [-1, 44, 3]
  }), keyframe(1.8, {
    hd: [-2, -36, -4],
    sp: [-9, -12, 0]
  }, "out"), keyframe(2.4, {
    hd: [-1, -22, -2],
    look: -.6,
    L: [6, 0, 4, -44]
  })], value => cruiseWeight * (.3 + motionSmoothstep(1.6, 3.2, value.oppDist)) * (1 - value.sprint * .7)), makeRunningDribble("drive", [dribbleCurve({
    c: [-19.5, 34, 27],
    a: [-20.5, 39.5, 29.5],
    r: [-15.5, 29.5, 37],
    on: [.16, .2],
    at: .04,
    dip: .85,
    back: 12
  }), dribbleCurve({
    c: [-21, 33, 25],
    a: [-23, 39, 27],
    r: [-16.5, 29.5, 35],
    on: [.16, .21],
    at: .05,
    dip: .85,
    back: 13
  }), dribbleCurve({
    c: [-19, 34, 28],
    a: [-19.5, 40.5, 31],
    r: [-15, 30, 39],
    on: [.16, .19],
    at: .03,
    dip: .85,
    back: 14
  })], 1.2, [keyframe(0, {
    hip: [1.5, -7, 1],
    pel: [9, -6, 2],
    sp: [13, -12, 5],
    hd: [-14, 0, 3],
    L: [52, 18, -38, 0],
    lw: [10, -18, 0],
    lf: [-26, -22],
    lc: [7, 8],
    rc: [-4, 0]
  }), keyframe(1, {
    hip: [2, -8.5, 1],
    sp: [16, -18, 8],
    hd: [-17, 0, 6],
    L: [60, 26, -34, -14],
    lc: [9, 12]
  }), keyframe(2, {
    hip: [.5, -7.5, 1],
    sp: [13, -8, 3],
    hd: [-14, 0, 0],
    L: [46, 14, -42, 10],
    lc: [6, 7]
  })], value => driveWeight * (.25 + 2 * value.oppNear)), makeRunningDribble("lope", [dribbleCurve({
    c: [-20, 47, 26],
    a: [-22.5, 57, 26],
    r: [-16.5, 43.5, 34],
    on: [.19, .25],
    at: .08,
    n: [-.32, -.05],
    dip: .6,
    back: 13
  }), dribbleCurve({
    c: [-21, 46.5, 25],
    a: [-24, 55, 24.5],
    r: [-17.5, 43, 32.5],
    on: [.19, .24],
    at: .07,
    n: [-.36, -.05],
    dip: .6,
    back: 14
  })], 1, [keyframe(.06, {
    hip: [0, 3, 0],
    pel: [-7, 0, 0],
    sp: [-13, -14, 5],
    hd: [-5, 0, 6],
    rc: [14, -4],
    L: [-14, 14, 10, -34],
    lw: [20, -10, 0],
    lf: [-20, -16]
  }), keyframe(.5, {
    hip: [0, -1, 0],
    sp: [-6, 8, -4],
    hd: [-2, 0, 0],
    rc: [-4, 5],
    L: [8, 10, 6, -26]
  }), keyframe(1.05, {
    hip: [0, 2.5, 0],
    sp: [-12, -16, 5],
    hd: [-5, 0, 7],
    rc: [14, -4],
    L: [-10, 22, 10, -40]
  }), keyframe(1.5, {
    hip: [0, -1, 0],
    sp: [-6, 9, -4],
    hd: [-2, 0, 0],
    rc: [-4, 5],
    L: [10, 14, 6, -28]
  })], value => lopeWeight * (1 - .8 * value.oppNear) * (1 - value.sprint * .6)), makeRunningDribble("glance", [styleTable20[0], dribbleCurve({
    c: [-20, 43, 22],
    a: [-21.5, 48.5, 24],
    r: [-17, 40, 31],
    on: [.17, .2],
    at: .05,
    dip: .65,
    back: 13
  }), styleTable20[0]], .8, [keyframe(0, {
    hip: [0, 0, 0],
    pel: [0, 0, 0],
    sp: [0, -6, 0],
    hd: [0, 0, 0],
    look: 0,
    L: [6, 0, 0, 0]
  }), keyframe(.42, {
    hd: [-2, 74, -6],
    look: -1
  }, "out"), keyframe(.62, {
    sp: [-5, 32, 6],
    pel: [-2, 8, 0],
    L: [-34, 34, 10, 6],
    lc: [5, -12],
    hip: [0, .5, 0]
  }, "out"), keyframe(1.15, {
    hd: [2, 68, -6],
    sp: [-3, 28, 5],
    L: [-26, 30, 10, 2]
  }), keyframe(1.6, {
    hd: [0, 0, 0],
    look: 0
  }, "out"), keyframe(1.9, {
    hip: [0, -3, 0],
    sp: [8, -10, -2],
    pel: [5, 0, 0],
    L: [26, 4, -10, 4],
    lc: [0, 2]
  }, "out")], value => glanceWeight * (.25 + 1.8 * value.oppBack + .6 * value.sprint)), makeRunningDribble("swing", [dribbleCurve({
    c: [-10, 43, 36],
    a: [-21, 52, 32],
    r: [-25, 40, 28],
    on: [.2, .25],
    at: .03,
    n: [.05, 0],
    dip: .65,
    back: 8
  }), dribbleCurve({
    c: [-23, 44, 24],
    a: [-24, 50, 27],
    r: [-13, 40, 36],
    on: [.17, .21],
    at: .05,
    n: [-.25, -.05],
    dip: .65,
    back: 12
  })], .8, [keyframe(0, {
    hip: [-2.5, -2, 0],
    pel: [0, 0, -6],
    sp: [3, 14, 9],
    hd: [0, 0, -6],
    L: [-20, 14, 0, 4],
    rc: [0, 8]
  }), keyframe(.32, {
    hip: [3, -4, 0],
    pel: [2, -8, 8],
    sp: [4, -20, -11],
    hd: [0, 0, 8],
    L: [34, 28, -22, -14],
    rc: [2, -6]
  }), keyframe(.95, {
    hip: [.5, -1, 0],
    pel: [0, 0, 0],
    sp: [2, -2, 0],
    hd: [0, 0, 0],
    L: [6, 10, 0, 0],
    rc: [0, 2]
  }), keyframe(1.5, {
    hip: [-2.5, -2, 0],
    pel: [0, 5, -6],
    sp: [3, 17, 7],
    hd: [0, 0, -5],
    L: [-24, 16, 0, 8]
  })], value => swingWeight * (.5 + .7 * motionSmoothstep(3.5, 2, value.oppDist) + .5 * value.fire) * (1 - value.sprint * .6)), makeRunningDribble("lead", [styleTable20[1], styleTable20[0], styleTable20[1]], .6, [keyframe(0, {
    hip: [0, 1, 0],
    pel: [-4, 0, 0],
    sp: [-7, 2, 3],
    hd: [-4, 20, 0],
    look: -.5,
    L: [78, 14, -12, -36],
    lw: [16, -10, 0],
    lf: [-24, -14],
    lc: [10, 0]
  }), keyframe(.45, {
    L: [122, 8, -14, -44],
    lc: [16, 2]
  }, "out"), keyframe(.85, {
    hd: [-3, 38, 0],
    look: -.8
  }), keyframe(1.05, {
    L: [96, 24, -4, -72],
    lw: [24, 20, 0],
    sp: [-7, 10, 4]
  }), keyframe(1.45, {
    L: [124, 6, -14, -40],
    lw: [16, -10, 0]
  }), keyframe(1.95, {
    L: [88, 30, -2, -74],
    lw: [26, 22, 0],
    hd: [-3, 30, 0]
  }), keyframe(2.5, {
    L: [40, 14, -8, -20],
    lw: [10, 0, 0],
    lc: [2, 0],
    hd: [0, 8, 0],
    look: 0,
    sp: [-3, -2, 0]
  })], value => value.mateDist < 14 ? leadWeight * (.3 + .9 * motionSmoothstep(1.8, 3.5, value.oppDist)) * (1 - value.sprint * .6) * (1 - value.tired * .6) : 0), makeRunningDribble("hang", [dribbleCurve({
    c: [-20, 46, 27],
    a: [-22.5, 61, 23],
    r: [-17.5, 44, 32],
    on: [.21, .28],
    at: .1,
    n: [-.35, .05],
    dip: .7,
    back: 7
  }), dribbleCurve({
    c: [-19, 33, 27],
    a: [-20, 38.5, 29],
    r: [-15.5, 30, 36],
    on: [.15, .2],
    at: .04,
    dip: .9,
    back: 13
  }), dribbleCurve({
    c: [-20, 36, 26],
    a: [-21, 42, 28],
    r: [-16, 33, 35],
    on: [.16, .2],
    at: .04,
    dip: .8,
    back: 13
  })], 1, [keyframe(.02, {
    hip: [-1, 5, 0],
    pel: [-12, 0, 0],
    sp: [-15, -8, 5],
    hd: [-7, 0, 9],
    rc: [14, -6],
    lc: [12, -6],
    L: [14, 22, 14, -8],
    lw: [-36, 0, 0],
    lf: [-24, -20]
  }, "out"), keyframe(.28, {
    hip: [-1, 4.5, 0],
    sp: [-14, -9, 5]
  }), keyframe(.66, {
    hip: [2, -8, 1.5],
    pel: [11, -8, 3],
    rc: [-4, 4],
    lc: [5, 8]
  }, "hit"), keyframe(.8, {
    sp: [17, -14, 6],
    hd: [-16, 0, 4],
    L: [54, 14, -40, 6],
    lw: [10, -14, 0],
    lf: [-20, -14]
  }), keyframe(1.6, {
    hip: [1, -6, 1],
    pel: [7, -2, 1],
    sp: [10, 4, 0],
    hd: [-8, 0, 0],
    L: [14, 10, -14, 4]
  }), keyframe(2.4, {
    hip: [0, -2, 0],
    pel: [2, 0, 0],
    sp: [3, -4, 0],
    hd: [-2, 0, 0],
    rc: [2, 0],
    lc: [2, 0],
    L: [10, 8, -4, 0],
    lw: [0, 0, 0],
    lf: [-10, -8]
  })], value => hangWeight * (.4 + 1.2 * motionSmoothstep(4, 2.2, value.oppDist) + .5 * value.fire) * (1 - value.tired * .6)), makeRunningDribble("trot", [dribbleCurve({
    c: [-21, 46, 34],
    a: [-21.5, 52, 31],
    r: [-21, 44, 27],
    on: [.12, .13],
    at: .01,
    n: [-.05, 0],
    dip: .35
  }), dribbleCurve({
    c: [-23.5, 48, 35],
    a: [-24.5, 56, 31],
    r: [-22, 45.5, 27],
    on: [.14, .13],
    at: .01,
    n: [-.05, 0],
    dip: .35
  }), dribbleCurve({
    c: [-20, 45, 33],
    a: [-20.5, 50, 30],
    r: [-21, 43.5, 27],
    on: [.12, .13],
    at: .01,
    n: [-.05, 0],
    dip: .35
  })], 1, [keyframe(0, {
    hip: [0, 1.5, 0],
    pel: [-7, 0, 0],
    sp: [4, -8, -4],
    hd: [22, -20, 0],
    look: -.7,
    L: [10, 38, 0, -28],
    lw: [20, -10, 0],
    lf: [-16, -14],
    lc: [7, 0]
  }), keyframe(1, {
    hip: [1.5, 1, 0],
    sp: [2, -13, -7],
    hd: [24, -24, -4],
    L: [22, 46, 0, -40]
  }), keyframe(1.6, {
    hd: [-2, 0, 0],
    look: 0
  }, "out"), keyframe(2.4, {
    hip: [-1, 1.5, 0],
    sp: [4, 4, 0],
    hd: [20, -16, 0],
    look: -.6,
    L: [2, 34, 0, -20]
  })], () => lowHandle * 3)];
}
const styleTable21 = [dribbleCurve({
  c: [-16, 27, 29],
  a: [-17, 34.5, 26.5],
  r: [-15.5, 26, 30],
  on: [.18, .24],
  at: .06,
  dip: .75
}), dribbleCurve({
  c: [-18.5, 26, 27],
  a: [-20.5, 33, 23],
  r: [-17.5, 25.5, 28],
  on: [.18, .23],
  at: .06,
  dip: .75
})];
// Fade eight low dribbles by 1 − oppBack while weighting “knock” and “peek” by oppBack as the defender moves behind the athlete.
function buildShieldDribbles(persona) {
  const offsetLowPose = styleHelper46(styleSettings13);
  const offsetBackPose = styleHelper46(styleSettings14);
  const makeLowDribble = styleHelper48(styleSettings13, 4);
  const makeBackDribble = styleHelper48(styleSettings14, 3);
  const quirkWeight = styleHelper49(persona);
  const style = persona.style;
  const handle = persona.def.stats.handle;
  const handleWeight = motionSmoothstep(50, 85, handle);
  const lowHandle = 1 - motionSmoothstep(36, 60, handle);
  const flairWeight = motionUnit((style.flair - .8) * 2.2);
  const bounceWeight = motionUnit(style.bounce - .5);
  const creepWeight = quirkWeight("creep", 1);
  const askWeight = quirkWeight("ask", 1) * (1 - lowHandle * .6);
  const sweepWeight = quirkWeight("sweep", 1) * handleWeight;
  const tugWeight = quirkWeight("tug", .9);
  const stareWeight = quirkWeight("stare", style.idle === "cool" || style.idle === "proud" ? 1.3 : .6) * (1 - lowHandle);
  const sinkWeight = quirkWeight("sink", bounceWeight) * handleWeight;
  const baitWeight = quirkWeight("bait", .8 + .4 * flairWeight) * (1 - lowHandle);
  const grindWeight = lowHandle * 2.4;
  const peekWeight = quirkWeight("peek", .8);
  const frontWeight = value => 1 - value.oppBack;
  return [makeLowDribble("creep", [dribbleCurve({
    c: [-23, 25, 14],
    a: [-26, 32.5, 8],
    r: [-23, 24, 14],
    on: [.18, .24],
    at: .06,
    dip: .8
  }), dribbleCurve({
    c: [-18, 25, 21],
    a: [-18.5, 32, 19],
    r: [-19, 24, 20],
    on: [.18, .22],
    at: .05,
    dip: .8
  }), dribbleCurve({
    c: [-23, 26, 13],
    a: [-26, 34, 7],
    r: [-23, 25, 14],
    on: [.18, .25],
    at: .07,
    dip: .8
  })], 1.1, [["L", 0, 17, 8, 14], ["R", 0, 17, -6, 26], ["R", .6, 20, -1, 30], ["L", 1.55, 19, 13, 6]], [keyframe(0, offsetLowPose({
    hip: [6, .5, 0],
    pel: [0, -10, 5],
    sp: [-2, -10, -9],
    hd: [0, 0, 4],
    L: [68, 22, -44, 46],
    lw: [24, -16, 0],
    lc: [5, 9]
  })), keyframe(.5, offsetLowPose({
    hip: [1, -3.5, .5]
  })), keyframe(.95, offsetLowPose({
    hip: [-6.5, 1, 0],
    pel: [0, 10, -6]
  })), keyframe(1.05, offsetLowPose({
    sp: [4, 13, 8],
    hd: [0, 0, -4],
    L: [30, 60, -20, 78],
    lw: [30, -8, 0],
    lc: [2, -3]
  })), keyframe(1.5, offsetLowPose({
    hip: [0, -4, .5]
  })), keyframe(1.95, offsetLowPose({
    hip: [6.5, 0, 0],
    pel: [1, -13, 6]
  })), keyframe(2.1, offsetLowPose({
    sp: [-3, -14, -10],
    hd: [0, 0, 5],
    L: [72, 26, -40, 34],
    lc: [6, 10]
  })), keyframe(2.55, offsetLowPose({
    hip: [4, -3, 0]
  }))], value => creepWeight * frontWeight(value)), makeLowDribble("ask", [dribbleCurve({
    c: [-21, 26, 17],
    a: [-22, 32, 13],
    r: [-21, 25, 17],
    on: [.18, .23],
    at: .06,
    dip: .8
  }), dribbleCurve({
    c: [-22, 38, 15],
    a: [-25, 58, 7],
    r: [-22, 38, 15],
    on: [.24, .33],
    at: .1,
    n: [-.3, 0],
    dip: .6
  }), dribbleCurve({
    c: [-20, 23, 19],
    a: [-21, 28, 16],
    r: [-20.5, 22, 19],
    on: [.17, .21],
    at: .04,
    dip: .8
  })], 1, [["L", 0, 15, 8, 12], ["R", 0, 15, -6, 24], ["R", .95, 9, 0, 14], ["R", 1.72, 17, -8, 30], ["L", 1.92, 17, 13, 6]], [keyframe(0, offsetLowPose({
    hip: [1, -1.5, 0],
    pel: [1, -2, 0],
    sp: [2, -5, -3],
    L: [54, 40, -30, 74]
  })), keyframe(.62, offsetLowPose({
    hip: [.5, -.5, 0]
  })), keyframe(1.02, offsetLowPose({
    hip: [-2.5, 11, 1.5],
    pel: [-17, -2, -3],
    lc: [10, -5],
    rc: [10, -5]
  }), "out"), keyframe(1.14, offsetLowPose({
    sp: [-17, -7, 9],
    hd: [-3, 0, 9],
    L: [28, 46, 10, 88],
    lw: [-24, 6, 0],
    lf: [8, -20]
  }), "out"), keyframe(1.38, offsetLowPose({
    hip: [-2.5, 10, 1.5],
    pel: [-16, -3, -3],
    sp: [-16, -8, 8],
    L: [24, 42, 10, 92]
  })), keyframe(1.74, offsetLowPose({
    hip: [3, -4, -.5],
    pel: [4, -8, 3],
    lc: [4, 5],
    rc: [0, 0]
  }), "hit"), keyframe(1.86, offsetLowPose({
    sp: [6, -8, -5],
    hd: [0, 0, 0],
    L: [60, 36, -36, 64],
    lw: [24, -12, 0],
    lf: [16, -14]
  })), keyframe(2.45, offsetLowPose({
    hip: [2, -2, 0],
    pel: [2, -5, 2]
  }))], value => askWeight * frontWeight(value) * (1 - value.oppNear * .5)), makeLowDribble("sweep", [dribbleCurve({
    c: [-20, 25, 18],
    a: [-26, 32, 12],
    r: [-19, 24.5, 19],
    on: [.19, .24],
    at: .05,
    n: [-.1, -.1],
    dip: .7
  }), dribbleCurve({
    c: [1, 25, 33],
    a: [4.5, 30, 32],
    r: [0, 24.5, 32],
    on: [.19, .22],
    at: .04,
    n: [.3, -.12],
    dip: .7
  })], .8, [["L", 0, 19, 6, 18], ["R", 0, 19, -3, 26], ["L", 1, 18, 13, 6]], [keyframe(0, offsetLowPose({
    hip: [6, 1, 0],
    pel: [-2, -13, 6],
    sp: [-3, -16, -9],
    hd: [0, 0, 5],
    L: [48, 40, -26, 52],
    lc: [5, 5]
  })), keyframe(.5, offsetLowPose({
    hip: [0, -3, .5]
  })), keyframe(1, offsetLowPose({
    hip: [-6.5, 0, .5],
    pel: [3, 10, -6],
    sp: [5, 20, 8],
    hd: [0, 0, -5],
    L: [-10, 70, -4, 34],
    lc: [2, -5]
  })), keyframe(1.5, offsetLowPose({
    hip: [0, -2.5, .5]
  }))], value => sweepWeight * frontWeight(value)), makeLowDribble("tug", [dribbleCurve({
    c: [-22, 25, 25],
    a: [-23, 31, 29],
    r: [-23, 25, 23],
    on: [.19, .21],
    at: .03,
    dip: .7
  }), dribbleCurve({
    c: [-26, 28, -4],
    a: [-28, 36, -10],
    r: [-26, 27, -3],
    on: [.2, .26],
    at: .05,
    n: [-.25, -.1],
    dip: .7
  })], 1, [["L", 0, 14, 15, 2], ["R", 0, 15, -7, 28], ["R", .96, 15.5, -18, 42]], [keyframe(0, offsetLowPose({
    hip: [0, -2, 4],
    pel: [6, 9, 0],
    sp: [5, 18, 1],
    hd: [-4, 0, 0],
    L: [-14, 34, -10, 80],
    lf: [34, 0],
    lc: [1, -6],
    rc: [-2, 9]
  })), keyframe(1.02, offsetLowPose({
    hip: [3, 2.5, -4],
    pel: [-8, -18, 4],
    sp: [-7, -18, -6],
    hd: [2, 0, 6],
    L: [70, 34, -42, 56],
    lf: [12, -16],
    lc: [6, 10],
    rc: [4, -9]
  }))], value => tugWeight * frontWeight(value) * (.6 + .8 * value.oppNear)), makeLowDribble("stare", [dribbleCurve({
    c: [-23, 37, 10],
    a: [-25.5, 49, 4],
    r: [-23, 37, 10],
    on: [.21, .25],
    at: .06,
    n: [-.3, 0],
    dip: .6
  }), dribbleCurve({
    c: [-24, 38, 8],
    a: [-27, 51, 2],
    r: [-23, 36, 10],
    on: [.21, .27],
    at: .08,
    n: [-.3, 0],
    dip: .6
  }), dribbleCurve({
    c: [-21, 26, 18],
    a: [-22, 32, 14],
    r: [-21, 25, 18],
    on: [.18, .22],
    at: .05,
    dip: .8
  })], .7, [["L", .05, 9, 6, 6], ["R", .15, 9.5, -4, 24], ["R", 1.7, 17, -8, 30], ["L", 1.9, 17, 13, 6]], [keyframe(.1, offsetLowPose({
    hip: [-4, 9.5, 0],
    pel: [-20, -6, -3],
    hd: [-6, 0, 4]
  })), keyframe(.24, offsetLowPose({
    sp: [-20, -8, 8],
    L: [10, 14, 2, 26],
    lw: [16, 8, 0],
    lf: [28, 4],
    lc: [0, -4],
    rc: [5, -3]
  })), keyframe(.9, offsetLowPose({
    hip: [-5, 10.5, -.5],
    pel: [-22, -9, -4],
    sp: [-22, -10, 9],
    hd: [-9, 0, 7],
    L: [6, 18, 4, 18]
  })), keyframe(1.4, offsetLowPose({
    hip: [-4, 9, 0],
    pel: [-20, -8, -3],
    sp: [-20, -9, 8],
    hd: [-7, 0, 5]
  })), keyframe(1.78, offsetLowPose({
    hip: [3, -3, 1],
    pel: [4, -8, 3]
  }), "hit"), keyframe(1.92, offsetLowPose({
    sp: [6, -10, -5],
    hd: [0, 0, 0],
    L: [62, 38, -34, 62],
    lw: [24, -12, 0],
    lf: [14, -16],
    lc: [5, 7],
    rc: [0, 0]
  }), "hit"), keyframe(2.5, offsetLowPose({
    hip: [1, -1.5, .5]
  }))], value => stareWeight * frontWeight(value) * (1 - value.oppNear * .8) * (1 + .8 * value.fire)), makeLowDribble("sink", [dribbleCurve({
    c: [-18, 21, 25],
    a: [-19, 26, 23],
    r: [-18, 20.5, 25],
    on: [.17, .22],
    at: .05,
    dip: .7
  }), dribbleCurve({
    c: [-20, 21, 23],
    a: [-22, 27, 19],
    r: [-20, 20.5, 24],
    on: [.17, .24],
    at: .05,
    dip: .7
  }), dribbleCurve({
    c: [-17, 21, 27],
    a: [-17.5, 26, 26],
    r: [-18, 20.5, 26],
    on: [.17, .22],
    at: .05,
    dip: .7
  })], .5, [["L", 0, 20, 3, 26], ["R", 0, 20, 0, 30], ["L", 1.5, 19, 9, 16]], [keyframe(0, offsetLowPose({
    hip: [0, -6, 0],
    pel: [-6, 0, 0],
    sp: [2, 14, 12],
    hd: [-4, 0, -7],
    L: [6, 66, -4, 40],
    lw: [36, -16, 0],
    lf: [8, -20],
    lc: [12, 0],
    rc: [-4, 4],
    R: [44, 26, 0, 30]
  })), keyframe(.5, offsetLowPose({
    hip: [3.5, -5, 0],
    sp: [0, -14, -12],
    hd: [-4, 0, 7],
    lc: [-4, 6],
    rc: [10, -4]
  })), keyframe(1, offsetLowPose({
    hip: [-3.5, -7, 0],
    sp: [2, 16, 13],
    hd: [-4, 0, -8],
    L: [18, 74, -8, 26],
    lc: [13, -2],
    rc: [-4, 5]
  })), keyframe(1.5, offsetLowPose({
    hip: [3, -5, .5],
    sp: [0, -16, -13],
    hd: [-4, 0, 8],
    lc: [-4, 7],
    rc: [11, -5]
  })), keyframe(2.1, offsetLowPose({
    hip: [0, -7, 1],
    pel: [-4, 0, 0],
    sp: [6, 8, 6],
    hd: [-6, 0, -3],
    L: [0, 62, 0, 48],
    lc: [4, 0],
    rc: [2, 0]
  }))], value => sinkWeight * frontWeight(value) * (1 - value.oppNear * .5) * (1 - value.tired * .8)), makeLowDribble("bait", [dribbleCurve({
    c: [-19, 30, 33],
    a: [-19.5, 39, 34],
    r: [-20, 30, 29],
    on: [.2, .26],
    at: .06,
    n: [-.2, -.1],
    dip: .6
  }), dribbleCurve({
    c: [-26, 27, -5],
    a: [-28.5, 35, -12],
    r: [-26, 26, -4],
    on: [.2, .25],
    at: .05,
    n: [-.25, -.1],
    dip: .7
  }), dribbleCurve({
    c: [-26, 26, 0],
    a: [-28, 32, -4],
    r: [-24, 25, 6],
    on: [.18, .22],
    at: .04,
    n: [-.25, -.1],
    dip: .7
  })], .9, [["L", 0, 14, 13, 2], ["R", 0, 14, -7, 26], ["R", .9, 15.5, -20, 46], ["L", 2.4, 15, 8, 12]], [keyframe(0, offsetLowPose({
    hip: [-2, 3, 5],
    pel: [3, 12, -2],
    hd: [-6, 0, 3]
  })), keyframe(.12, offsetLowPose({
    sp: [4, 22, 4],
    L: [-22, 40, 0, 62],
    lw: [10, 6, 0],
    lf: [30, 0],
    lc: [2, -8],
    rc: [0, 12],
    R: [66, 20, 0, 12]
  })), keyframe(.6, offsetLowPose({
    hip: [-1, 1, 4]
  })), keyframe(.98, offsetLowPose({
    hip: [5, -2, -4],
    pel: [-2, -26, 4],
    hd: [0, 0, 8]
  }), "hit"), keyframe(1.1, offsetLowPose({
    sp: [2, -26, -5],
    L: [78, 26, -46, 44],
    lw: [24, -18, 0],
    lf: [10, -18],
    lc: [7, 12],
    rc: [4, -10],
    R: [-12, 34, -6, 52]
  }), "hit"), keyframe(1.9, offsetLowPose({
    hip: [4, -3.5, -3],
    pel: [0, -22, 4],
    sp: [4, -22, -4],
    L: [66, 34, -40, 60],
    hd: [0, 0, 5]
  })), keyframe(2.5, offsetLowPose({
    hip: [1, 0, 1],
    pel: [1, -4, 0],
    sp: [2, 0, 0],
    R: [24, 28, 0, 50]
  }))], value => baitWeight * frontWeight(value) * (.7 + .5 * value.fire)), makeLowDribble("grind", [dribbleCurve({
    c: [-24, 35, 8],
    a: [-26, 43, 5],
    r: [-24, 34, 9],
    on: [.15, .15],
    at: .02,
    n: [-.1, -.05],
    dip: .4
  }), dribbleCurve({
    c: [-22, 34, 13],
    a: [-23, 40, 11],
    r: [-22.5, 33, 13],
    on: [.14, .15],
    at: .02,
    n: [-.1, -.05],
    dip: .4
  }), dribbleCurve({
    c: [-25, 36, 7],
    a: [-27, 45, 3],
    r: [-24.5, 35, 8],
    on: [.15, .16],
    at: .02,
    n: [-.1, -.05],
    dip: .4
  })], .8, [["L", 0, 17, 3, 24], ["R", 0, 17, -1, 28], ["R", 1.1, 18, 4, 32], ["L", 2.2, 18, 8, 20]], [keyframe(0, offsetLowPose({
    hip: [3.5, 7, 0],
    pel: [-7, -16, 4],
    sp: [-4, -10, -5],
    hd: [10, -24, 0],
    L: [50, 62, -24, 58],
    lc: [7, 6],
    look: .4
  })), keyframe(.7, offsetLowPose({
    hd: [0, 0, 0],
    look: .95
  }), "out"), keyframe(1.2, offsetLowPose({
    hip: [-3.5, 5.5, 0],
    pel: [-6, -6, -3],
    sp: [-2, 2, 4],
    L: [38, 70, -18, 70],
    lc: [4, 0]
  })), keyframe(1.8, offsetLowPose({
    hd: [12, -26, 0],
    look: .35
  }), "out"), keyframe(2.3, offsetLowPose({
    hip: [2, 5, .5],
    sp: [-3, -6, -2]
  })), keyframe(2.6, offsetLowPose({
    hd: [2, 0, 0],
    look: .9
  }), "out")], value => grindWeight * frontWeight(value)), makeBackDribble("knock", [styleTable21[0], styleTable21[1], styleTable21[0], styleTable21[1]], 1, [["L", 0, 16, 2, 14], ["R", 0, 17, 0, 22], ["R", .95, 15, -10, 24], ["R", 2, 17, -1, 20], ["R", 2.95, 15, -11, 26], ["L", 3.4, 16, -2, 16]], [keyframe(0, offsetBackPose({
    hip: [0, 0, 0],
    pel: [0, 0, 0],
    sp: [0, 0, 0]
  })), keyframe(.75, offsetBackPose({
    hip: [-1.5, -2, 2.5],
    pel: [3, 0, -2]
  }), "push"), keyframe(1.05, offsetBackPose({
    hip: [3.5, 1, -4.5],
    pel: [-6, 6, 4],
    sp: [3, 4, 3],
    L: [-34, 66, 14, 84]
  }), "hit"), keyframe(1.6, offsetBackPose({
    hip: [2, 0, -2.5],
    pel: [-3, 3, 2],
    sp: [1, 0, 0],
    L: [-24, 58, 12, 94]
  })), keyframe(2.75, offsetBackPose({
    hip: [-1.5, -3, 2.5],
    pel: [4, -4, -2]
  }), "push"), keyframe(3.05, offsetBackPose({
    hip: [4, .5, -5],
    pel: [-7, 8, 5],
    sp: [4, 6, 4],
    L: [-36, 70, 14, 80]
  }), "hit"), keyframe(3.6, offsetBackPose({
    hip: [1.5, 0, -2],
    L: [-24, 58, 12, 94]
  }))], value => value.oppBack), makeBackDribble("peek", [styleTable21[0], styleTable21[0], styleTable21[1], styleTable21[1]], 1, [["L", 0, 15, 4, 12], ["R", 0, 16, -2, 22], ["L", 1.55, 14, 11, 0], ["L", 2.95, 16, 2, 16]], [keyframe(0, offsetBackPose({
    hip: [0, 1, 0],
    pel: [0, 0, 0],
    sp: [0, 0, 0],
    hd: [0, 0, 0],
    look: 1
  })), keyframe(1.4, offsetBackPose({
    hd: [0, -58, 4],
    look: .05
  }), "out"), keyframe(1.65, offsetBackPose({
    hip: [-2.5, 0, 0],
    pel: [0, -16, -3],
    sp: [-2, -20, -2],
    L: [-10, 44, 4, 90]
  }), "out"), keyframe(2.4, offsetBackPose({
    hd: [0, -52, 4],
    sp: [-2, -18, -2]
  })), keyframe(2.9, offsetBackPose({
    hd: [0, 0, 0],
    look: 1
  }), "out"), keyframe(3.2, offsetBackPose({
    hip: [1, -1, -1],
    pel: [0, 3, 1],
    sp: [2, 3, 2],
    L: [-26, 60, 12, 92]
  }))], value => peekWeight * value.oppBack)];
}
const styleTable22 = [-9, 51, 15];
const styleHelper51 = (x, y, z = [-.9, .25, -.5], w = [.9, -.15, .1]) => ballKey(x, "RL", y, {
  n: z,
  m: w
});
const styleHelper52 = (value, feet, value2, value3, fits, later = false) => ({
  body: styleHelper47("hold", value, value2, styleSettings15, 2),
  ball: compileBallPath([styleHelper51(0, styleTable22), ...value3, styleHelper51(value, styleTable22)]),
  feet,
  fits,
  later
});
function styleHelper53(value) {
  const callback = styleHelper46(styleSettings15);
  const callback2 = styleHelper49(value);
  const value2 = callback2("low hold", 1);
  const value3 = callback2("show hold", 1);
  const value4 = callback2("high hold", value.def.pos === "BIG" ? 1.6 : .15);
  const value5 = callback2("turn hold", .6);
  return [styleHelper52(2.6, [["L", 0, 13, 9, 8], ["R", 0, 14, -5, 24], ["L", .85, 17, 17, 0], ["L", 1.72, 13, 4, 18]], [keyframe(0, callback({
    hip: [0, 0, 0],
    pel: [0, 0, 0],
    sp: [0, 0, 0],
    hd: [0, 0, 0]
  })), keyframe(.55, callback({
    hip: [-2.5, -2, 0],
    pel: [2, -6, -3],
    sp: [3, -10, -4],
    hd: [0, 0, 3],
    R: [-14, 34, -10, 80]
  })), keyframe(1.05, callback({
    hip: [1, -4.5, 1],
    pel: [6, 6, 1],
    sp: [8, 6, 0],
    R: [40, 20, 10, 40],
    L: [40, 20, -10, 40]
  })), keyframe(1.45, callback({
    hip: [3.5, -1.5, 0],
    pel: [2, 16, 4],
    sp: [3, 16, 5],
    hd: [0, 0, -4],
    R: [44, 14, 30, 62],
    L: [-6, 34, -10, 84]
  })), keyframe(2, callback({
    hip: [1, 1, 0],
    pel: [-2, 4, 1],
    sp: [-2, 2, 0],
    hd: [0, 0, 0]
  }))], [styleHelper51(.5, [-18, 44, 5]), styleHelper51(1, [-3, 29, 27], [-.9, .2, -.3], [.9, .2, -.3]), styleHelper51(1.42, [15, 43, 14], [-.9, -.1, .1], [.9, .25, -.5]), styleHelper51(2, [2, 55, 21])], () => value2), styleHelper52(2.2, [["L", 0, 13, 7, 8], ["R", 0, 14, -5, 22], ["L", .34, 15, 25, -2], ["L", .84, 12, 3, 14], ["L", 1.3, 12, 11, 6]], [keyframe(0, callback({
    hip: [0, 0, 0],
    pel: [0, 0, 0],
    sp: [0, 0, 0],
    hd: [0, 0, 0]
  })), keyframe(.3, callback({
    hip: [-1, 1, -1.5],
    pel: [-4, -4, -1],
    sp: [-4, -6, -2]
  })), keyframe(.5, callback({
    hip: [1.5, -3, 3],
    pel: [6, 4, 2],
    sp: [6, 8, 2],
    hd: [-3, 0, 3],
    R: [54, 18, 0, 46],
    L: [54, 18, -10, 44],
    lc: [2, 8],
    rc: [2, 8]
  }), "hit"), keyframe(.95, callback({
    hip: [-1.5, 1, -2],
    pel: [-5, -8, -2],
    sp: [-4, -10, -3],
    hd: [0, 0, -4],
    R: [4, 30, -16, 100],
    L: [32, 14, -48, 92],
    lc: [0, 0],
    rc: [3, -5]
  })), keyframe(1.4, callback({
    hip: [.5, 4, 1.5],
    pel: [-6, 4, 0],
    sp: [-8, 6, 0],
    hd: [-6, 0, 0],
    R: [84, 24, 0, 84],
    L: [84, 24, -6, 84],
    lc: [8, 4],
    rc: [8, 4]
  }), "out"), keyframe(1.62, callback({
    hip: [.5, 3, 1]
  }))], [styleHelper51(.3, [-11, 52, 9]), styleHelper51(.52, [-4, 58, 34], [-.9, .1, -.5], [.9, .1, -.5]), styleHelper51(.95, [-14, 50, 9]), styleHelper51(1.42, [-3, 82, 26], [-.8, -.1, -.6], [.8, -.1, -.6]), styleHelper51(1.62, [-3, 80, 25])], () => value3), styleHelper52(2.8, [["L", 0, 13, 7, 8], ["R", 0, 14, -5, 22], ["L", .45, 10, 4, 14], ["L", 1.35, 13, -5, 34], ["L", 2.1, 14, 11, 4]], [keyframe(0, callback({
    hip: [0, 0, 0],
    pel: [0, 0, 0],
    sp: [0, 0, 0],
    hd: [0, 0, 0]
  })), keyframe(.6, callback({
    hip: [0, 7, 1],
    pel: [-14, 6, 0],
    sp: [-12, 4, 0],
    hd: [-2, 0, 0],
    R: [128, 34, 20, 88],
    L: [128, 34, 20, 88],
    lc: [12, 0],
    rc: [12, 0],
    look: 1
  }), "out"), keyframe(.95, callback({
    pel: [-14, 16, 2],
    sp: [-12, 14, 2],
    hd: [0, 20, 0],
    look: .5
  })), keyframe(1.6, callback({
    hip: [-1.5, 6.5, 1],
    pel: [-14, -14, -2],
    sp: [-12, -16, -2],
    hd: [0, -22, 0]
  })), keyframe(2.2, callback({
    hip: [0, 1, 0],
    pel: [-4, -14, 0],
    sp: [-3, -6, 0],
    hd: [0, 0, 0],
    look: 1,
    R: [30, 30, -10, 98],
    L: [44, 20, -40, 92],
    lc: [2, 0],
    rc: [2, 0]
  }))], [styleHelper51(.6, [-2, 104, 8], [-.95, -.1, -.2], [.95, -.1, -.2]), styleHelper51(.95, [2, 105, 6]), styleHelper51(1.6, [-5, 104, 6]), styleHelper51(2.2, [-6, 62, 20])], value6 => value4 * (.6 + value6.oppNear), true), styleHelper52(2.4, [["L", 0, 12, 7, 10], ["R", 0, 14, -4, 22], ["L", 1.05, 14.5, 14, 4], ["L", 2.1, 12, 5, 12]], [keyframe(0, callback({
    hip: [0, 0, 0],
    pel: [0, 0, 0],
    sp: [0, 0, 0],
    hd: [0, 0, 0]
  })), keyframe(.7, callback({
    hip: [-4.5, 2, 0],
    pel: [-3, -4, -4],
    sp: [-2, -4, 6],
    hd: [0, 0, -5]
  })), keyframe(1.6, callback({
    hip: [4, 1, 0],
    pel: [-2, 2, 4],
    sp: [-1, 2, -5],
    hd: [0, 0, 4]
  }))], [styleHelper51(.7, [-15, 53, 12], [-.6, .7, -.4], [.7, -.65, .2]), styleHelper51(1.6, [-4, 49, 18], [-.8, -.4, -.4], [.8, .5, 0])], value6 => value5 * (1 + value6.tired + 2 * (1 - value6.alert)))];
}
const styleHelper54 = (first, second) => {
  let result = Math.imul(first ^ Math.imul(second + 1, 2654435761), 2246822507);
  result = Math.imul(result ^ result >>> 13, 3266489909);
  return ((result ^ result >>> 16) >>> 0) / 4294967296;
};
const styleLimit43 = .64;
const styleResult7 = new Float64Array(poseSize).fill(.24, leftArm, rightArm + armChannels).fill(.1, spinePitch, headPitch);
const styleLimit44 = .75;
const styleHelper55 = value => value.cut?.n ?? value.rides.length;
const styleTable23 = [hipY, pelvisPitch, spinePitch, spineRoll, headPitch, headYaw];
// Choose recorded or authored patterns by seeded draw, keep three ball paths per sequence and overwrite the pose buffer on each sample while fading from the prior pattern on the first bounce.
class DribbleSequence {
  constructor(patterns, seed, looseness, restPose2 = new Float64Array(poseSize), poseOffsets = new Float64Array(poseSize)) {
    this.all = patterns;
    this.id = seed;
    this.loose = looseness;
    this.rest = restPose2;
    this.own = poseOffsets;
    this.now = this.then = patterns[0];
  }
  a = new Float64Array(backShift);
  b = new Float64Array(backShift);
  c = new Float64Array(backShift);
  now;
  then;
  old = null;
  i = 0;
  was = 0;
  buf = new Float64Array(poseSize);
  tail = new Float64Array(poseSize);
  pick(motion, drawKey) {
    const {
      all: patterns,
      now: current,
      old: previous
    } = this;
    const weightOf = value4 => value4 === current ? 0 : Math.max(0, value4.fits(motion)) * (value4 === previous ? .3 : 1) * (value4.cut && current.cut ? value4.cut.after(current.cut) : 1);
    let recordedTotal = 0;
    let authoredTotal = 0;
    for (const pattern of patterns) {
      if (pattern.cut) {
        recordedTotal += weightOf(pattern);
      } else {
        authoredTotal += weightOf(pattern);
      }
    }
    const useRecording = recordedTotal > 0 && (authoredTotal <= 0 || styleHelper54(this.id + 9, drawKey) < styleLimit43);
    let remainingWeight = styleHelper54(this.id, drawKey) * (useRecording ? recordedTotal : authoredTotal);
    for (const pattern2 of patterns) {
      if (!!pattern2.cut === useRecording && pattern2 !== current && (remainingWeight -= weightOf(pattern2)) <= 0) {
        return pattern2;
      }
    }
    return current;
  }
  load(output, ballPath, drawKey) {
    output.set(ballPath);
    const looseness = this.loose;
    const lateralOffset = -Math.abs(styleHelper54(this.id + 1, drawKey) - .4) * 3 * looseness;
    const heightOffset = (styleHelper54(this.id + 2, drawKey) - .5) * 5 * looseness;
    const depthOffset = (styleHelper54(this.id + 3, drawKey) - .5) * 5 * looseness;
    output[0] += lateralOffset;
    output[3] += lateralOffset * 1.3;
    output[6] += lateralOffset;
    output[1] += heightOffset * .4;
    output[4] += heightOffset;
    output[7] += heightOffset * .3;
    output[2] += depthOffset;
    output[5] += depthOffset * .6;
    output[8] += depthOffset * .4;
  }
  begin(motion, drawKey) {
    this.now = this.pick(motion, drawKey);
    this.old = null;
    this.i = 0;
    this.load(this.b, this.now.rides[0], drawKey);
    this.a.set(this.b);
    this.ahead(motion, drawKey + 1);
  }
  next(motion, drawKey) {
    this.a.set(this.b);
    this.b.set(this.c);
    if (++this.i >= styleHelper55(this.now) || this.then !== this.now) {
      this.old = this.now;
      this.was = this.i;
      this.now = this.then;
      this.i = 0;
    }
    this.ahead(motion, drawKey + 1);
  }
  ahead(motion, drawKey) {
    const {
      now: current
    } = this;
    const continuePattern = this.i + 1 < styleHelper55(current) && (!!current.cut || current.fits(motion) > .05);
    this.then = continuePattern ? current : this.pick(motion, drawKey);
    this.load(this.c, continuePattern ? current.rides[this.i + 1] : this.then.rides[0], drawKey);
  }
  body(phase) {
    const bouncePosition = this.i + phase;
    const poseBuffer = this.buf;
    const previous = this.old;
    this.does(this.now, bouncePosition, poseBuffer);
    if (previous && bouncePosition < 1) {
      this.does(previous, this.was + bouncePosition, this.tail);
      for (let index16 = 0; index16 < poseSize; index16++) {
        poseBuffer[index16] = motionLerp(this.tail[index16], poseBuffer[index16], motionSmoothstep(styleResult7[index16], styleResult7[index16] + styleLimit44, bouncePosition));
      }
    }
    return poseBuffer;
  }
  does(pattern, bouncePosition, output) {
    if (!pattern.cut) {
      sampleKeyframes(pattern.body, bouncePosition, output);
      return;
    }
    pattern.cut.pose(bouncePosition, this.rest, output);
    for (const item29 of styleTable23) {
      output[item29] += this.own[item29];
    }
  }
  feet(phase, shoes) {
    const bouncePosition = this.i + phase;
    const previous = this.old;
    const pattern = previous && bouncePosition < .12 ? previous : this.now;
    const samplePosition = pattern === this.now ? bouncePosition : this.was + bouncePosition;
    if (pattern.cut?.shoes(samplePosition, shoes)) {
      shoes[6] = -shoes[6];
      return 1;
    }
    styleHelper44(pattern.feet, samplePosition, pattern.rides.length, shoes);
    return 0;
  }
  beat(phase) {
    if (this.old && !this.i) {
      return motionLerp(this.old.beat, this.now.beat, phase);
    }
    return this.now.beat;
  }
}
const styleTable24 = [-3.5, 38, -4, -15.5, 23.5, 9, -14, 7, -7.5, 3.5, 38, -4, 15.5, 23.5, 12, 14, 7, 4];
const styleResult8 = dribbleCurve({
  c: [-20.5, 32, 15],
  a: [-21, 40.5, 12],
  r: [-20.5, 32, 15],
  dip: .7
});
const styleResult9 = dribbleCurve({
  c: [-19.5, 35, 24],
  a: [-20.5, 42, 25],
  r: [-17, 33.5, 31],
  dip: .7
});
// Advance standing, running and shielding sequences on forward phase wraps, suppressing duplicate advances after a rewind and blending pose and ball targets separately.
class AthleteDribbleMixer {
  constructor(persona) {
    this.p = persona;
    const athleteSeed = Math.floor(persona.style.seed * 65521);
    const looseness = motionLerp(1.3, .7, persona.def.stats.handle / 99) + (persona.style.flair - 1) * .6;
    const stance = styleSettings12[persona.style.idle];
    const basePose = makePose(stance);
    const poseOffsets = new Float64Array(poseSize);
    for (const item29 of styleTable23) {
      poseOffsets[item29] = .4 * (basePose[item29] - styleSettings20[item29]);
    }
    this.stand = new DribbleSequence([...buildStandingDribbles(persona), ...styleHelper50(persona)], athleteSeed + 101, looseness, makePose({
      ...stance,
      look: .8
    }), poseOffsets);
    this.run = new DribbleSequence(buildRunningDribbles(persona), athleteSeed + 211, looseness);
    this.low = new DribbleSequence(buildShieldDribbles(persona), athleteSeed + 307, looseness);
    this.up = Math.max(0, (styleSettings12[persona.style.idle].hip[1] + 9) * .6);
    this.holds = styleHelper53(persona);
    this.hold = this.holds[0];
    const {
      belly,
      bulk
    } = persona.def.body;
    this.girth = 7 * belly + 5 * motionSmoothstep(.5, 1, bulk);
    this.thigh = 4.5 + 1.7 * bulk;
    this.shin = 3.2 + 1.2 * bulk;
  }
  static only = "";
  stand;
  run;
  low;
  rides = [new Float64Array(backShift), new Float64Array(backShift), new Float64Array(backShift)];
  holds;
  hold;
  holdT = 0;
  girth;
  thigh;
  shin;
  aside = new Float64Array(2);
  legs = Float64Array.from(styleTable24);
  tmp = new Float64Array(poseSize);
  grip = newBallSample();
  phase = 0;
  on = false;
  rewound = false;
  trick = -1;
  n = 0;
  up;
  fast = 0;
  step(deltaSeconds, motion, player, w) {
    this.h = deltaSeconds;
    this.sudden = !this.asked || motion.flip !== this.flip;
    this.asked = false;
    this.flip = motion.flip;
    if (!motion.ball || motion.prop) {
      this.on = false;
      return;
    }
    const runWeight = this.fast = motion.gait * motionSmoothstep(2, 4.4, motion.pace) * (1 - motion.stance);
    const drawKey = player.actSeq * 613 + Math.floor(Math.min(player.sinceCatch, 50) * 4) * 7 + this.n * 3;
    const phaseDelta = motion.dribble - this.phase;
    const trickSequence = player.act === athleteActions.Trick ? player.actSeq : -1;
    if (this.on && trickSequence >= 0 && trickSequence !== this.trick) {
      this.stand.begin(motion, drawKey);
      this.run.begin(motion, drawKey);
      this.low.begin(motion, drawKey);
      this.rewound = false;
    } else {
      if (this.on) {
        if (phaseDelta > .5) {
          this.rewound = true;
        } else {
          if (phaseDelta < -.5) {
            if (!this.rewound) {
              this.n++;
              this.turn(this.stand, (1 - runWeight) * (1 - motion.stance), motion, drawKey);
              this.turn(this.run, runWeight, motion, drawKey);
              this.turn(this.low, motion.stance, motion, drawKey);
            }
            this.rewound = false;
          }
        }
      } else {
        this.on = true;
        this.n = 0;
        this.rewound = false;
        this.holdT = 0;
        this.stand.begin(motion, drawKey);
        this.run.begin(motion, drawKey);
        this.low.begin(motion, drawKey);
        this.hold = this.choose(motion, drawKey);
      }
    }
    this.phase = motion.dribble;
    this.trick = trickSequence;
    if (motion.hold > .02 && player.act === athleteActions.None) {
      this.holdT += deltaSeconds;
      if (this.holdT >= this.hold.body.dur) {
        this.holdT -= this.hold.body.dur;
        this.hold = this.choose(motion, drawKey + Math.floor(motion.time * 2));
      }
    } else {
      if (this.holdT > 0) {
        this.holdT = 0;
        this.hold = this.choose(motion, drawKey);
      }
    }
  }
  shoes(shoeOutput, motion) {
    const phase = this.rewound ? 0 : this.phase;
    if (motion.hold > .5) {
      styleHelper44(this.hold.feet, this.holdT, this.hold.body.dur, shoeOutput);
      return 0;
    }
    return (motion.stance > .5 ? this.low : this.stand).feet(phase, shoeOutput);
  }
  turn(sequence, weight, motion, drawKey) {
    if (weight < .04) {
      sequence.begin(motion, drawKey);
    } else {
      sequence.next(motion, drawKey);
    }
  }
  choose(motion, drawKey) {
    const {
      holds,
      hold: currentHold
    } = this;
    let totalWeight = 0;
    const weightOf = value4 => value4 === currentHold || value4.later && this.holdT <= 0 ? 0 : value4.fits(motion);
    for (const hold of holds) {
      totalWeight += weightOf(hold);
    }
    let remainingWeight = styleHelper54(17, drawKey) * totalWeight;
    for (const hold2 of holds) {
      if ((remainingWeight -= weightOf(hold2)) <= 0 && weightOf(hold2) > 0) {
        return hold2;
      }
    }
    return currentHold;
  }
  pose(pose, motion) {
    if (!motion.ball || motion.prop) {
      return;
    }
    const stance = motion.stance;
    const {
      fast: runMix
    } = this;
    const dribbleWeight = 1 - motion.hold;
    const phase = this.rewound ? 0 : this.phase;
    const reelWeight = motion.tape;
    const standWeight = (1 - runMix) * (1 - stance) * dribbleWeight * (1 - .8 * reelWeight);
    const runWeight = Math.max(runMix, .7 * reelWeight * (1 - stance)) * dribbleWeight * (1 - .35 * reelWeight);
    const shieldWeight = stance * dribbleWeight * (1 - .55 * reelWeight);
    let beatStrength = 0;
    if (standWeight > .001) {
      blendPose(pose, this.stand.body(phase), standWeight);
      beatStrength += this.stand.beat(phase) * standWeight;
      const value4 = motion.pelvis * toDegrees * motion.gait * standWeight;
      addChannel(pose, pelvisYaw, value4 * .7);
      addChannel(pose, spineYaw, -value4 * .45);
    }
    if (shieldWeight > .001) {
      blendPose(pose, this.low.body(phase), shieldWeight);
      beatStrength += this.low.beat(phase) * shieldWeight;
    }
    if (runWeight > .001) {
      const value5 = this.run.body(phase);
      for (let index16 = 0; index16 < poseSize; index16++) {
        pose[index16] += value5[index16] * runWeight;
      }
      beatStrength += this.run.beat(phase) * runWeight * .6;
    }
    if (motion.hold > .001) {
      sampleKeyframes(this.hold.body, this.holdT, this.tmp);
      blendPose(pose, this.tmp, motion.hold * (1 - motion.gait * motionSmoothstep(1.6, 3.6, motion.pace) * .85));
    }
    beatStrength *= motionLerp(.7, 1.2, motionUnit(this.p.style.bounce - .5));
    if (beatStrength > .001) {
      const value6 = motionSmoothstep(.02, .24, phase) * (1 - motionSmoothstep(.44, .84, phase));
      const value7 = motionSmoothstep(.1, .42, phase) * (1 - motionSmoothstep(.54, .96, phase));
      addChannel(pose, hipY, -1.9 * value7 * beatStrength);
      addChannel(pose, spinePitch, 2.6 * value6 * beatStrength);
      addChannel(pose, spineRoll, -3 * value6 * beatStrength);
      addChannel(pose, spineYaw, 2.4 * value6 * beatStrength);
      addChannel(pose, headPitch, -1.6 * value6 * beatStrength);
      addChannel(pose, rightArm + claviclePitch, (5 - 11 * value6) * beatStrength);
      addChannel(pose, leftArm + shoulderPitch, 5 * value6 * beatStrength);
      addChannel(pose, leftArm + elbowBend, -7 * value6 * beatStrength);
      addChannel(pose, leftArm + claviclePitch, 3 * value6 * beatStrength);
    }
    const pressureWeight = motion.oppNear * dribbleWeight * (1 - stance);
    const opponentSide2 = motionUnit(motion.oppSide + .6);
    if (pressureWeight > .001) {
      addChannel(pose, leftArm + shoulderPitch, 9 * pressureWeight * (1.3 - opponentSide2));
      addChannel(pose, leftArm + shoulderSpread, 14 * pressureWeight * opponentSide2);
    }
    if (motion.tired > .01) {
      const value8 = motion.tired * dribbleWeight;
      addChannel(pose, spinePitch, 5 * value8);
      addChannel(pose, headPitch, 5 * value8);
      addChannel(pose, leftArm + shoulderPitch, -8 * value8);
    }
    const armLimitWeight = motionSmoothstep(1.6, 3.4, motion.pace) * dribbleWeight * (1 - stance);
    if (armLimitWeight > .001) {
      const value9 = pose[leftArm + shoulderPitch] - pose[pelvisPitch] - pose[spinePitch];
      const value10 = value9 + .9 * pose[leftArm + elbowBend] - motionLerp(122, 92, motionSmoothstep(22, 52, value9));
      if (value10 > 0) {
        pose[leftArm + shoulderPitch] -= armLimitWeight * .9 * (value10 * value10) / (value10 + 14);
      }
    }
  }
  round(value4, value5, value6, value7, value8, value9) {
    const aside = this.aside;
    const legs = this.legs;
    const detour = this.detour;
    const detourV = this.detourV;
    const detourWas = this.detourWas;
    aside[0] = value5;
    aside[1] = value7;
    for (let index16 = value9 > 0 ? 0 : 15; index16 < 15; index16 += 3) {
      if (index16 === 6) {
        continue;
      }
      const value10 = legs[index16] * value8;
      const value11 = legs[index16 + 1] * value8;
      const value12 = legs[index16 + 2] * value8;
      const value13 = legs[index16 + 3] * value8 - value10;
      const value14 = legs[index16 + 4] * value8 - value11;
      const value15 = legs[index16 + 5] * value8 - value12;
      const value16 = motionUnit(((value5 - value10) * value13 + (value6 - value11) * value14 + (value7 - value12) * value15) / (value13 * value13 + value14 * value14 + value15 * value15));
      const value17 = value5 - value10 - value13 * value16;
      const value18 = value6 - value11 - value14 * value16;
      const value19 = value7 - value12 - value15 * value16;
      const value20 = ballRadius + (index16 % 9 ? this.shin : this.thigh) * value8 + .05;
      const value21 = value20 * value20 - value18 * value18;
      const distance = Math.hypot(value17, value19);
      const value22 = value21 > 0 ? Math.sqrt(value21) - distance : 0;
      if (value22 > 0) {
        const ratio = value9 * value22 * value22 / (value22 + .05) / Math.max(distance, .01);
        aside[0] += value17 * ratio;
        aside[1] += value19 * ratio;
      }
    }
    const value23 = aside[0] - value5;
    const value24 = aside[1] - value7;
    if (this.sudden) {
      detour[value4] = detourWas[value4] = value23;
      detour[value4 + 2] = detourWas[value4 + 2] = value24;
      detourV[value4] = detourV[value4 + 2] = 0;
    } else {
      if (this.h > 1e-4) {
        followPoint(detour, detourV, detourWas, value4, value23, 0, value24, 34, 5, 220, this.h);
      }
    }
    aside[0] = value5 + detour[value4];
    aside[1] = value7 + detour[value4 + 2];
  }
  detour = new Float64Array(6);
  detourV = new Float64Array(6);
  detourWas = new Float64Array(6);
  h = 0;
  asked = false;
  flip = false;
  sudden = true;
  goal(target, motion, scale) {
    const {
      stand: standing,
      run: running,
      low: shielding,
      rides: ballPaths,
      fast: runMix
    } = this;
    const stance = motion.stance;
    const {
      busy
    } = motion;
    const forwardBias = motionClamp(motion.fwd / 3, -.6 * (1 - stance), 1) * (1 - runMix) * (1 - stance * .5);
    const lateralBias = motionClamp(motion.lat, -4, 4) / 4 * motion.gait;
    for (let index16 = 0; index16 < 3; index16++) {
      const ballPath = ballPaths[index16];
      const value4 = index16 ? index16 > 1 ? standing.c : standing.b : standing.a;
      const value5 = index16 ? index16 > 1 ? running.c : running.b : running.a;
      const value6 = index16 ? index16 > 1 ? shielding.c : shielding.b : shielding.a;
      for (let index17 = 0; index17 < backShift; index17++) {
        const value7 = motionLerp(motionLerp(value4[index17], value5[index17], runMix), value6[index17], stance);
        ballPath[index17] = busy > .001 ? motionLerp(value7, motionLerp(styleResult8[index17], styleResult9[index17], runMix), index17 === 1 || index17 === 4 || index17 === 7 ? busy * .6 : busy) : value7;
      }
      const value8 = this.up * (1 - runMix) * (1 - stance);
      ballPath[1] += value8;
      ballPath[4] += value8;
      ballPath[7] += value8;
      ballPath[2] += 9 * forwardBias;
      ballPath[5] += 6 * forwardBias;
      ballPath[8] += 2 * forwardBias;
      ballPath[0] += 8 * lateralBias;
      ballPath[3] += 6 * lateralBias;
      ballPath[6] += 5 * lateralBias;
    }
    sampleDribble(ballPaths[0], ballPaths[1], ballPaths[2], this.rewound ? 0 : this.phase, scale, target);
    const avoidanceWeight = (1 - runMix) * (1 - motion.gait) * (1 - stance * motion.oppBack);
    this.asked = true;
    this.round(0, target.x, target.y, target.z, scale, avoidanceWeight > .01 ? avoidanceWeight : 0);
    target.x = this.aside[0];
    target.z = this.aside[1];
    this.round(3, target.hx[1], target.hy[1], target.hz[1], scale, avoidanceWeight > .01 ? avoidanceWeight : 0);
    target.hx[1] = this.aside[0];
    target.hz[1] = this.aside[1];
    if (motion.hold <= .02) {
      return;
    }
    const holdWeight = motion.hold;
    const gait = motion.gait;
    const grip = this.grip;
    const bodyClearance = this.girth * scale;
    sampleBallPath(this.hold.ball, motion.prop ? 0 : this.holdT, scale, grip);
    target.x = motionLerp(target.x, motionLerp(grip.x, -2 * scale, gait), holdWeight);
    target.y = motionLerp(target.y, motionLerp(grip.y, 60 * scale, gait), holdWeight);
    target.z = motionLerp(target.z, motionLerp(grip.z, 17 * scale, gait) + bodyClearance, holdWeight);
    for (let index18 = 0; index18 < 2; index18++) {
      target.w[index18] = Math.max(target.w[index18] * (1 - holdWeight), index18 ? 1 : holdWeight);
      target.hx[index18] = index18 ? motionLerp(target.hx[index18], target.x, holdWeight) : target.x;
      target.hy[index18] = index18 ? motionLerp(target.hy[index18], target.y, holdWeight) : target.y;
      target.hz[index18] = index18 ? motionLerp(target.hz[index18], target.z, holdWeight) : target.z;
    }
    for (let index19 = 0; index19 < 6; index19++) {
      target.n[index19] = motionLerp(target.n[index19], grip.n[index19], holdWeight);
      target.f[index19] = motionLerp(target.f[index19], grip.f[index19], holdWeight);
    }
    if (holdWeight > .5) {
      target.held = true;
      target.flight = 0;
      target.tag = 950;
    }
  }
}
const styleTable25 = [[shoulderPitch, 9, .4, 44], [shoulderSpread, 8.5, .44, 36], [elbowBend, 12.5, .36, 34], [wristYaw, 17, .32, 42], [wristRoll, 17, .36, 22], [fingerCurl, 14, .5, 26], [claviclePitch, 13, .42, 9], [clavicleRoll, 12, .42, 11]];
const styleLimit45 = 0;
const styleLimit46 = 1;
const styleLimit47 = 2;
const styleLimit48 = 3;
const styleLimit49 = 4;
const styleLimit50 = 5;
const styleLimit51 = 6;
const styleLimit52 = 7;
const styleValue3 = styleTable25.length;
const styleTable26 = [[spinePitch, 12, .42, 12], [spineYaw, 11, .4, 17], [spineRoll, 12, .42, 11], [headPitch, 14, .45, 12], [headRoll, 13, .45, 11]];
const styleValue4 = 2 * styleValue3;
const styleValue5 = styleValue4 + 1;
const styleValue6 = styleValue4 + 2;
const styleValue7 = styleValue4 + 3;
const styleValue8 = styleValue4 + 4;
const styleTable27 = [...styleTable25.map(([item, ...item2]) => [leftArm + item, ...item2]), ...styleTable25.map(([item, ...item2]) => [rightArm + item, ...item2]), ...styleTable26];
const styleValue9 = styleTable27.length;
const [styleResult10, styleResult11, styleResult12, styleResult13] = [0, 1, 2, 3].map(item => Float64Array.from(styleTable27.map(item2 => item2[item])));
const styleTable28 = [[spineYaw, 5, .83], [spineRoll, 2.6, .59], [spinePitch, 2.4, .47], [hipX, .9, .53], [pelvisYaw, 3, .67], [headRoll, 3, .71], [headPitch, 2, .97], [leftArm + shoulderPitch, 7, .79], [leftArm + shoulderSpread, 4.5, .61], [leftArm + elbowBend, 9, 1.03], [leftArm + fingerCurl, 9, 1.31], [leftArm + claviclePitch, 1.4, .73], [rightArm + shoulderPitch, 7, .89], [rightArm + shoulderSpread, 4.5, .57], [rightArm + elbowBend, 9, .93], [rightArm + fingerCurl, 9, 1.13], [rightArm + claviclePitch, 1.4, .63]];
const styleTable29 = [[spinePitch, 27, .6, .5, 9], [spineYaw, 25, .55, .6, 12], [spineRoll, 27, .6, .5, 9], [headPitch, 24, .6, .6, 10], [headYaw, 22, .6, .5, 12], [headRoll, 22, .55, .6, 10], ...[leftArm, rightArm].flatMap(value => [[shoulderPitch, 24, .52, .8, 24], [shoulderSpread, 24, .52, .8, 20], [shoulderTwist, 27, .6, .65, 16], [elbowBend, 26, .48, .85, 28], [wristPitch, 28, .55, .75, 22], [wristYaw, 27, .42, .9, 32], [wristRoll, 27, .45, .9, 18], [fingerCurl, 23, .5, .9, 26], [claviclePitch, 26, .55, .65, 6], [clavicleRoll, 26, .55, .65, 7]].map(([item, ...item2]) => [value + item, ...item2]))];
const styleValue10 = styleTable29.length;
const styleHelper56 = value => value < leftArm || value >= leftLeg ? -1 : value < rightArm ? 0 : 1;
const styleLimit53 = 0;
const styleLimit54 = 1;
const styleLimit55 = 2;
const styleLimit56 = 3;
const styleLimit57 = 4;
const styleLimit58 = 6;
const styleLimit59 = 8;
const styleHelper57 = value => value - 360 * Math.round(value / 360);

export { AthleteDribbleMixer, AthleteGestureController, AthleteMotionMatcher, SeededActionVariation, StyleController1, buildAthleteGesturePools, composeAthleteBasePose, styleHelper14, styleHelper18, styleHelper19, styleHelper20, styleHelper31, styleHelper39, styleHelper42, styleHelper56, styleHelper57, styleHelper8, styleLimit45, styleLimit46, styleLimit47, styleLimit48, styleLimit49, styleLimit50, styleLimit51, styleLimit52, styleLimit53, styleLimit54, styleLimit55, styleLimit56, styleLimit57, styleLimit58, styleLimit59, styleResult10, styleResult11, styleResult12, styleResult13, styleSettings9, styleTable28, styleTable29, styleValue10, styleValue3, styleValue4, styleValue5, styleValue6, styleValue7, styleValue8, styleValue9 }
