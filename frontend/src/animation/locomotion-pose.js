// Individual style, gestures, samples and blending. See issues 065.

import { blendIdlePose, idlePose } from './idle.js'
import { addChannel, armChannels, claviclePitch, clavicleRoll, elbowBend, fingerCurl, headPitch, headRoll, headYaw, hipX, hipY, hipZ, leftArm, lookWeight, mirrorPose, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, pelvisYaw, poseSize, radiansPerTurn, recordedPoseChannels, rightArm, shoulderPitch, shoulderSpread, shoulderTwist, smoothMax, spinePitch, spineRoll, spineYaw, thumbCurl, toDegrees, wristPitch, wristRoll, wristYaw } from '../motion/decoder.js'
import { addBreathing } from './rest.js'
import { midpointIndex, wrapStyleAngle } from './matcher.js'

const drivePosePair = pose => {
  const [value, value2] = idlePose(pose, 0, 0, 0, 0, 0, 0, 0, 0);
  return [value.pose, value2.pose];
};
const bracePoses = [drivePosePair({
  hip: [.4, -8.4, -5.5],
  pel: [-3, -12, -2],
  sp: [4, 9, 2],
  L: [-18, 34, 4, 56],
  R: [26, 34, -8, 58],
  lw: [22, -4, 0],
  rw: [14, -8, 0],
  lf: [18, -8],
  rf: [16, -12]
}), drivePosePair({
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
const sitPoses = {
  stride: [drivePosePair({
    hip: [1.2, -10.5, -3.5],
    pel: [9, -15, -3],
    sp: [15, 10, 3],
    L: [-26, 32, 4, 48],
    R: [40, 26, -12, 56],
    lw: [20, -6, 0],
    rw: [10, -10, 0],
    lf: [20, -8],
    rf: [16, -12]
  }), drivePosePair({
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
  jump: [drivePosePair({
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
  }), drivePosePair({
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
  slide: [drivePosePair({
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
  }), drivePosePair({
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
  chop: [drivePosePair({
    hip: [0, -8, -3],
    pel: [10, -4, 0],
    sp: [10, 3, 0],
    L: [14, 27, 2, 76],
    R: [22, 25, 0, 70],
    lw: [22, -6, 0],
    rw: [22, -8, 0],
    lf: [16, -10],
    rf: [16, -10]
  }), drivePosePair({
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
const gaitSpeeds = [.9, 1.7, 3.2, 5.2, 7.8];
const sampleGaitCurve = (speed, samples) => {
  let result = 0;
  for (; result < gaitSpeeds.length - 2 && speed > gaitSpeeds[result + 1];) {
    result++;
  }
  return motionLerp(samples[result], samples[result + 1], motionUnit((speed - gaitSpeeds[result]) / (gaitSpeeds[result + 1] - gaitSpeeds[result])));
};
const gaitOffsets = {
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
const gaitPosture = {
  trunk: [13, 16, 20, 23, 25],
  hips: [.5, .54, .6, .64, .66],
  drop: [2.4, 2.9, 3.2, 3, 2.6],
  ahead: [.8, 1.6, 2.8, 3.8, 4.6],
  arms: [.5, .55, .62, .66, .7]
};
const sprintBlend = speed => motionSmoothstep(2.3, 5, speed);
const dampBackwardLean = (tilt, speed) => tilt < 0 ? tilt * (1 - .72 * sprintBlend(speed)) : tilt;
const leanByPace = (style, speed) => Math.max(style.lean, motionLerp(style.lean, 1, sprintBlend(speed)));
const gaitPitch = (speed, style) => (sampleGaitCurve(Math.max(speed, gaitSpeeds[0]), gaitOffsets.pitch) + sampleGaitCurve(Math.max(speed, gaitSpeeds[0]), gaitOffsets.bend)) * leanByPace(style, speed);
// Layer recorded or procedural movement over idle, apply dribbling between the guard passes, then adjust mood and posture before the caller handles mirroring.
function composeAthleteBasePose(pose, motion, style, animator) {
  const proceduralGait = motion.tape ? 0 : motion.gait;
  const drive = motion.drive;
  const gaitStyle = motion.way;
  const idleWeight = 1 - motionSmoothstep(.4, 2.2, motion.pace);
  const backpedalWeight = motion.back * (1 - motion.stance);
  const hasRecordedIdle = blendIdlePose(pose, motion, style);
  pose[hipY] -= style.crouch * .6;
  addBreathing(pose, motion, style, idleWeight, hasRecordedIdle ? .2 : 1);
  if (proceduralGait > .001) {
    const maxValue = Math.max(motion.pace, gaitSpeeds[0]);
    const proceduralGait2 = proceduralGait;
    const drift = drive.drift;
    const apply = (first, second) => {
      pose[first] = motionLerp(pose[first], second, proceduralGait2);
    };
    const value = (1 - backpedalWeight * .55) * (motion.ball ? motionLerp(.6, 1, motion.hold) : 1);
    const value2 = drive.launch * (1 - motion.stance);
    apply(hipX, 0);
    apply(hipY, sampleGaitCurve(maxValue, gaitOffsets.drop) - style.crouch * .5 + .4 * gaitStyle.strict - gaitStyle.low - 4 * value2);
    apply(hipZ, 0);
    const value3 = motion.pelvis * toDegrees;
    apply(pelvisPitch, (sampleGaitCurve(maxValue, gaitOffsets.pitch) * leanByPace(style, maxValue) + 1.6 * drift.trunk + 14 * value2) * (1 - backpedalWeight * .55) + dampBackwardLean(gaitStyle.tilt, maxValue) * value);
    apply(pelvisYaw, value3);
    apply(pelvisRoll, 0);
    apply(spinePitch, (sampleGaitCurve(maxValue, gaitOffsets.bend) * leanByPace(style, maxValue) + 1.4 * drift.loose + 9 * value2) * (1 - backpedalWeight * .55) + dampBackwardLean(gaitStyle.bend, maxValue) * value + backpedalWeight * 4);
    apply(spineYaw, -value3 * .62);
    apply(spineRoll, 0);
    apply(headPitch, gaitStyle.neck);
    apply(headYaw, 7 * drift.head);
    apply(headRoll, 0);
    apply(lookWeight, 1);
    const value4 = sampleGaitCurve(maxValue, gaitOffsets.elbow) * style.elbow * gaitStyle.bent;
    const value5 = sampleGaitCurve(maxValue, gaitOffsets.abd) + (style.width - 1) * 16 + style.heavy * 4 + gaitStyle.wide * motionLerp(.8, 1, motionSmoothstep(1.5, 4, maxValue));
    const value6 = sampleGaitCurve(maxValue, gaitOffsets.curl) + gaitStyle.fist;
    const value7 = sampleGaitCurve(maxValue, gaitOffsets.bias) + gaitStyle.carry;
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
    applyMatchedGait(pose, motion, style, animator.tape);
  }
  motion.load = motionClamp(pose[hipX] / 3, -1, 1);
  animator.guard.low(pose, motion);
  animator.dribble.pose(pose, motion);
  if (proceduralGait > .001) {
    applyProceduralGait(pose, motion, style, backpedalWeight);
  }
  if (!motion.tape) {
    applyDriveBrace(pose, motion);
  }
  applySprintPosture(pose, motion, style);
  if (motion.ball && !motion.prop) {
    adjustReadyStance(pose, motion);
  }
  animator.guard.high(pose, motion);
  animator.life.mood(pose, motion);
  if (!motion.prop) {
    limitTorsoDrop(pose, motion);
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
const openStancePitch = [18, 50];
const stanceCorrection = .7;
function adjustReadyStance(pose, motion) {
  const value = (1 - motion.hold) * (1 - motion.oppBack) * (1 - motion.back);
  const value2 = motionLerp(openStancePitch[1], openStancePitch[0], motion.ease) - pose[pelvisPitch] - pose[spinePitch];
  const value3 = .5 * stanceCorrection * (value2 + Math.sqrt(value2 * value2 + 120)) * value;
  addChannel(pose, pelvisPitch, value3 * .72);
  addChannel(pose, spinePitch, value3 * .28);
  addChannel(pose, hipY, -.24 * value3);
  addChannel(pose, hipZ, -.14 * value3);
  addChannel(pose, leftArm + shoulderPitch, value3 * .6);
  addChannel(pose, rightArm + shoulderPitch, value3 * .6);
}
const stanceDepthRange = [12.5, 14.5];
const uprightTrunkPitch = 15;
function limitTorsoDrop(pose, motion) {
  const maxValue = Math.max(motion.ball ? 1 : 0, motion.defend, motion.stance);
  const value = motionLerp(stanceDepthRange[0], stanceDepthRange[1], Math.max(motion.gait, motion.tape * motionSmoothstep(.6, 3, motion.pace)));
  const value2 = .45 * value;
  const value3 = -pose[hipY] - value2;
  const value4 = pose[spinePitch] - uprightTrunkPitch;
  if (!(maxValue <= 0) && (value3 > 0 && (pose[hipY] += (value3 - (value - value2) * (1 - Math.exp(-value3 / (value - value2)))) * maxValue), value4 > 0)) {
    const value5 = value4 * motionSmoothstep(0, 12, value4) * .6 * maxValue;
    pose[spinePitch] -= value5;
    pose[pelvisPitch] += value5 * .85;
  }
}
function applySprintPosture(pose, motion, style) {
  const maxValue = Math.max(motion.pace, gaitSpeeds[0]);
  const maxValue2 = Math.max(motion.gait, motion.tape * motionSmoothstep(.3, 1.4, motion.pace));
  const value = maxValue2 * motionLerp(.35, 1, motionSmoothstep(.3, .7, motion.alert)) * (1 - .45 * motion.back) * motionLerp(1, leanByPace(style, maxValue), .7) * (1 - .5 * motion.hype) * (1 - .3 * motion.down) * (1 - .85 * motion.ease * motionSmoothstep(5.6, 3.4, maxValue));
  const value2 = sampleGaitCurve(maxValue, gaitPosture.trunk) * value;
  const value3 = sampleGaitCurve(maxValue, gaitPosture.hips);
  const value4 = sampleGaitCurve(maxValue, gaitPosture.drop) * value * (1 - .6 * motion.stance) * (1 - .8 * motion.tall) - 1.5 * motion.tall * maxValue2;
  const value5 = motion.tape ? motion.lift : 0;
  motion.into = value2 + value5;
  motion.sunk = value4;
  if (value < .001) {
    return;
  }
  addChannel(pose, pelvisPitch, value2 * value3);
  addChannel(pose, spinePitch, value2 * (1 - value3));
  addChannel(pose, hipY, -value4);
  const value6 = sampleGaitCurve(maxValue, gaitPosture.ahead) * value * (1 - motion.back) * (1 - motion.stance);
  const cosine = Math.cos(motion.pelvis);
  const sine = Math.sin(motion.pelvis);
  addChannel(pose, hipZ, value6 * cosine);
  addChannel(pose, hipX, value6 * sine);
  const value7 = (value2 + value5) * sampleGaitCurve(maxValue, gaitPosture.arms);
  addChannel(pose, leftArm + shoulderPitch, value7);
  addChannel(pose, rightArm + shoulderPitch, value7);
}
const unmixedGait = new Float64Array(poseSize);
const mirroredGait = new Float64Array(poseSize);
function applyGaitOffsets(pose, motion, style, match) {
  const own = motion.own;
  const way = motion.way;
  const mids = match.mids;
  const value = motion.flip ? -1 : 1;
  const maxValue = Math.max(motion.pace, gaitSpeeds[0]);
  const value2 = motion.phase * radiansPerTurn;
  const sine = Math.sin(value2 + .6);
  pose[spineYaw] += wrapStyleAngle(pose[spineYaw] - value * mids[midpointIndex.ST]) * (motionClamp(way.chest, .4, 1.5) - 1) * .45 * own;
  pose[pelvisYaw] += wrapStyleAngle(pose[pelvisYaw] - value * mids[midpointIndex.PY]) * (motionClamp(way.yaw, .5, 1.5) - 1) * .4 * own;
  pose[hipY] += (pose[hipY] - mids[midpointIndex.HY]) * (motionClamp(way.bob * style.bounce, .5, 1.5) - 1) * .35 * own;
  const value3 = sampleGaitCurve(maxValue, gaitOffsets.roll) * style.sway * Math.max(0, way.roll - 1) * .45 * own;
  pose[pelvisRoll] -= value3 * sine;
  pose[spineRoll] += value3 * 1.35 * Math.sin(value2 + .42);
  pose[hipX] += sampleGaitCurve(maxValue, gaitOffsets.shift) * style.sway * Math.max(0, way.shift - 1) * .45 * own * sine;
  for (let index = 0; index < 2; index++) {
    const value4 = index ? rightArm : leftArm;
    const value5 = motion.flip ? 1 - index : index;
    const value6 = 1 - .8 * own * motionUnit((index ? 1 : -1) * way.skew);
    const mid = mids[midpointIndex.FLEX + value5];
    const mid2 = mids[midpointIndex.ELB + value5];
    const value7 = motionLerp(mid2, motionClamp(sampleGaitCurve(maxValue, gaitOffsets.elbow) * style.elbow * way.bent, 38, 124), .6 * own);
    pose[value4 + shoulderPitch] = mid + (pose[value4 + shoulderPitch] - mid) * motionLerp(1, motionClamp(style.swing * way.swing, .35, 1.4) * motionLerp(.65, 1, motionSmoothstep(24, 80, value7)), .7 * own) * value6;
    pose[value4 + elbowBend] = value7 + (pose[value4 + elbowBend] - mid2) * motionLerp(1, motionClamp(way.snap, -1, 1.5), .6 * own) * value6;
  }
}
function applyMatchedGait(pose, motion, style, match) {
  let pose2 = match.pose;
  if (motion.flip) {
    mirrorPose(mirroredGait, pose2);
    pose2 = mirroredGait;
  }
  unmixedGait.set(pose2);
  for (let index = 0; index < recordedPoseChannels.length; index++) {
    pose[recordedPoseChannels[index]] = unmixedGait[recordedPoseChannels[index]];
  }
  if (motion.own > .004) {
    applyGaitOffsets(pose, motion, style, match);
  }
  const value = motion.pelvis * toDegrees;
  const way = motion.way;
  const drift = motion.drive.drift;
  const maxValue = Math.max(motion.pace, gaitSpeeds[0]);
  pose[pelvisYaw] += value;
  pose[spineYaw] -= value * .62;
  pose[hipY] -= style.crouch * .4 + way.low * .5;
  const value2 = sampleGaitCurve(maxValue, gaitPosture.hips);
  pose[pelvisPitch] += dampBackwardLean(way.tilt, maxValue) * .5 + motion.lift * value2;
  pose[spinePitch] += dampBackwardLean(way.bend, maxValue) * .5 + .8 * drift.loose + motion.lift * (1 - value2);
  pose[lookWeight] = 1;
  pose[headPitch] = way.neck + motionClamp((unmixedGait[headPitch] + unmixedGait[pelvisPitch] + unmixedGait[spinePitch] - 8) * .35, -9, 9) + way.nod * .7 * motion.own * (.5 + .5 * Math.cos(2 * motion.phase * radiansPerTurn - 2.2));
  pose[headYaw] = motionClamp(pose[headYaw] * .3, -14, 14);
  pose[headRoll] *= .6;
  for (let index2 = 0; index2 < 2; index2++) {
    const value3 = index2 ? rightArm : leftArm;
    const value4 = motionUnit((index2 ? 1 : -1) * way.skew);
    pose[value3 + shoulderPitch] += way.carry * motionLerp(.5, .8, motion.own) + way.heldF * value4 * motionLerp(.5, .95, motion.own);
    pose[value3 + shoulderSpread] += (style.width - 1) * 12 + style.heavy * 3 + way.wide * motionLerp(.6, .9, motion.own) + way.heldA * value4 * motion.own;
    pose[value3 + elbowBend] += way.heldE * value4 * motionLerp(.5, 1, motion.own);
    pose[value3 + shoulderTwist] += (way.heldT * value4 - 5 * (way.cross - 1)) * motion.own;
    pose[value3 + fingerCurl] = motionClamp(sampleGaitCurve(maxValue, gaitOffsets.curl) + way.fist + 7 * (index2 ? drift.armR : drift.armL), 6, 84);
    pose[value3 + thumbCurl] = way.fist > 15 ? 14 : 4;
    if (pose[value3 + shoulderPitch] < -52) {
      pose[value3 + shoulderPitch] = -52 - 20 * (1 - Math.exp((pose[value3 + shoulderPitch] + 52) / 20));
    }
    const value5 = pose[value3 + shoulderPitch];
    pose[value3 + clavicleRoll] = motionClamp(value5 * .14, -7, 9) + way.hunch * .5;
    pose[value3 + claviclePitch] = Math.max(0, Math.abs(value5) - 20) * .05 + way.hunch * .5;
  }
}
function applyProceduralGait(pose, motion, style, gait) {
  const gait2 = motion.gait;
  const maxValue = Math.max(motion.pace, gaitSpeeds[0]);
  const value = motion.phase * radiansPerTurn;
  const way = motion.way;
  const drift = motion.drive.drift;
  const launch = motion.drive.launch;
  const stance = motion.stance;
  const value2 = motionSmoothstep(1.9, 3.4, maxValue) * (1 - .7 * way.strict);
  const value3 = motionLerp(.06, motion.duty * .5, value2);
  const value4 = gait2 * (1 - stance * .65);
  const value5 = (1 - motion.alert) * motionSmoothstep(2.7, 1.7, maxValue) * (1 - motion.tired);
  const cosine = Math.cos(value - value3 * radiansPerTurn);
  const value6 = .55 * way.beat + .6 * way.limp;
  const value7 = sampleGaitCurve(maxValue, gaitOffsets.bob) * -smoothMax(-style.bounce * way.bob * (1 + .7 * value5), -1.6, .4) * (1 + .25 * drift.bob);
  addChannel(pose, hipY, -value7 * (Math.cos(2 * (value - value3 * radiansPerTurn)) * (1 + .35 * value6 * cosine) + .6 * value6 * cosine) * value4);
  addChannel(pose, headPitch, way.nod * (.5 + .5 * Math.cos(2 * (value - value3 * radiansPerTurn) - .7)) * value4);
  const cosine2 = Math.cos(value);
  const sine = Math.sin(value + .6);
  const value8 = sampleGaitCurve(maxValue, gaitOffsets.yaw) * way.yaw * (1 + .5 * value5) * value4;
  const value9 = style.sway * (1 + .85 * value5) * (1 + .35 * drift.roll);
  addChannel(pose, pelvisYaw, -value8 * cosine2);
  addChannel(pose, spineYaw, (value8 * .9 + sampleGaitCurve(maxValue, gaitOffsets.twist) * way.chest * (1 + .45 * value5) * (1 + .3 * launch)) * Math.cos(value - .12) * value4 * (motion.ball ? .7 : 1));
  const value10 = sampleGaitCurve(maxValue, gaitOffsets.roll) * value9 * way.roll * value4;
  addChannel(pose, pelvisRoll, -value10 * sine);
  addChannel(pose, spineRoll, value10 * 1.35 * Math.sin(value + .42));
  addChannel(pose, hipX, sampleGaitCurve(maxValue, gaitOffsets.shift) * style.sway * way.shift * (1 + value5) * sine * value4);
  addChannel(pose, headRoll, -value10 * .3 * sine + 2.5 * drift.head * gait2);
  addChannel(pose, spineRoll, 2.2 * drift.loose * gait2);
  const value11 = sampleGaitCurve(maxValue, gaitOffsets.swing) * style.swing * way.swing * gait2 * (1 - stance) * (1 - gait * .65) * (1 + .14 * launch) * motionClamp(2.3 / motion.rate, .45, 1);
  const value12 = motionLerp(.2, .36, value2);
  const leanL = motion.leanL;
  for (let index = 0; index < 2; index++) {
    if (index && motion.ball && motion.hold < .5) {
      continue;
    }
    const value13 = index ? rightArm : leftArm;
    const value14 = index ? -1 : 1;
    const value15 = 1 - .75 * Math.max(0, (index ? 1 : -1) * way.skew);
    const value16 = value - .25 + (index ? 0 : Math.PI) + .16 * (index ? drift.armL : drift.armR);
    const cosine3 = Math.cos(value16);
    const sine2 = Math.sin(value16);
    const sine3 = Math.sin(value16 - .7);
    const value17 = (motion.ball ? .55 : 1) * (1 - motion.hold);
    const value18 = value11 * value17 * value15 * motionLerp(1, motionLerp(.6, 1, motionSmoothstep(24, 80, pose[value13 + elbowBend])), value2) * (1 + .2 * (index ? drift.armR : drift.armL));
    const value19 = (.5 + .5 * sine2) * (.5 + .5 * sine2) - .375;
    const value20 = (.5 + .5 * cosine3) * (.5 + .5 * cosine3);
    addChannel(pose, value13 + shoulderPitch, value18 * cosine3 - value18 * .1 * Math.cos(2 * value16));
    addChannel(pose, value13 + elbowBend, value18 * way.snap * (value12 * cosine3 - .62 * value19 * motionLerp(.45, 1, value2)) + 5 * (index ? drift.armL : drift.armR) * gait2 * value17);
    addChannel(pose, value13 + shoulderSpread, value18 * (.17 * sine2 - .05 * cosine3));
    addChannel(pose, value13 + shoulderTwist, -value18 * way.cross * .55 * value20 * motionLerp(.5, 1, value2));
    addChannel(pose, value13 + clavicleRoll, value18 * .16 * cosine3);
    addChannel(pose, value13 + claviclePitch, value18 * .05 * Math.abs(cosine3) + 5 * value5 * sine * value14);
    addChannel(pose, value13 + wristYaw, -value18 * way.flop * .2 * sine3 * value14);
    addChannel(pose, value13 + wristRoll, value18 * way.flop * .26 * sine3);
    addChannel(pose, value13 + fingerCurl, 6 * way.flop * Math.sin(value16 + 1.1) * gait2 * value17);
    const value21 = motionUnit(leanL * value14 / 22) * gait2 * value17;
    const value22 = motionUnit(-leanL * value14 / 22) * gait2 * value17;
    addChannel(pose, value13 + shoulderSpread, 12 * value22 - 3 * value21);
    addChannel(pose, value13 + elbowBend, -22 * value21 + 6 * value22);
    addChannel(pose, value13 + shoulderPitch, -10 * value21 + 6 * value22);
    if (gait2 > .01) {
      const value23 = pose[pelvisPitch] + pose[spinePitch] + motion.leanF * .9 + sampleGaitCurve(maxValue, gaitPosture.trunk) * gait2 * .6;
      pose[value13 + shoulderPitch] = -smoothMax(-smoothMax(pose[value13 + shoulderPitch], value23 - 86, 16), -value23 - 58, 16);
      pose[value13 + elbowBend] = -smoothMax(-pose[value13 + elbowBend], -136, 14);
    }
  }
}
function applyDriveBrace(pose, motion) {
  const drive = motion.drive;
  const value = motion.flip ? -1 : 1;
  if (drive.brace > .004) {
    const value2 = .5 - .5 * drive.lead * value;
    const value3 = rightArm + (motion.ball ? 0 : armChannels);
    for (let index = 0; index < 2; index++) {
      const [value4, value5] = index ? sitPoses[drive.kind][drive.arms] : bracePoses[drive.arms];
      const value6 = (index ? drive.sit : drive.brace) * (motion.ball ? .6 : 1);
      const value7 = pose[hipY];
      for (let index2 = 0; index2 < headPitch; index2++) {
        pose[index2] += (motionLerp(value4[index2], value5[index2], value2) - pose[index2]) * value6;
      }
      pose[hipY] = Math.min(value7, pose[hipY]);
      for (let index3 = leftArm; index3 < value3; index3++) {
        pose[index3] += (motionLerp(value4[index3], value5[index3], value2) - pose[index3]) * value6 * .92;
      }
    }
    const ratio = drive.still / .15;
    const value8 = ratio * Math.exp(1 - ratio) * motionSmoothstep(1.5, 6, drive.from) * (drive.launch > .2 ? 0 : 1);
    addChannel(pose, pelvisPitch, 8 * value8);
    addChannel(pose, spinePitch, 8 * value8);
    addChannel(pose, hipZ, 2.4 * value8);
    addChannel(pose, hipY, -2.4 * value8);
  }
  const value9 = drive.cut * value * motion.gait * (1 - motion.stance);
  if (Math.abs(value9) > .004) {
    const value10 = Math.abs(value9);
    addChannel(pose, hipY, -8.5 * value10);
    addChannel(pose, spineYaw, 20 * value9);
    addChannel(pose, headYaw, 14 * value9);
    addChannel(pose, spinePitch, 5 * value10);
    const value11 = value9 > 0 ? leftArm : rightArm;
    const value12 = value9 > 0 ? rightArm : leftArm;
    if (value11 === leftArm || !motion.ball) {
      addChannel(pose, value11 + shoulderPitch, -14 * value10);
      addChannel(pose, value11 + shoulderSpread, 16 * value10);
    }
    if (value12 === leftArm || !motion.ball) {
      addChannel(pose, value12 + shoulderPitch, 20 * value10);
      addChannel(pose, value12 + shoulderSpread, 12 * value10);
      addChannel(pose, value12 + shoulderTwist, -12 * value10);
    }
  }
}

export { composeAthleteBasePose, gaitPitch }
