// Individual style, gestures, samples and blending. See issues 065.

import { claviclePitch, clavicleRoll, elbowBend, fingerCurl, freeWeight, headPitch, headRoll, headYaw, hipX, hipY, hipZ, kneeBend, leftArm, leftLeg, motionClamp, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, pelvisYaw, poseSize, rightArm, rightLeg, shoulderPitch, shoulderSpread, shoulderTwist, spinePitch, spineRoll, spineYaw, thighPitch, thighSpread, thighTwist, thumbCurl, wristPitch, wristYaw } from '../motion/decoder.js'
import { hashText } from '../match/math.js'
import { varyBallPath } from './poses.js'

const variationStride = .6180339887498949;
const maxChannelSpan = 200;
const variationThreshold = .15;
const spanAttenuation = 70;
const bodyTrait = 0;
const armTrait = 1;
const tiltTrait = 2;
const twistTrait = 3;
const armPitchTrait = 4;
const armSpreadTrait = 6;
const headTrait = 8;
const timingTrait = 9;
const driftTrait = 10;
const traitCount = 11;
// Seed pose, foot and ball variation from the identity key, action type and sequence, warping time between fixed markers cached in a WeakMap keyed by move.
class SeededActionVariation {
  u = .5;
  trait = new Float64Array(traitCount);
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
  begin(action, variationStrength2, sizeScale = 1) {
    this.size = sizeScale;
    const sequencePosition = this.id / 4294967296 + action.actSeq * variationStride;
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
      traits[index16] = Math.sign(value4) * Math.pow(Math.abs(value4), .7) * variationStrength2;
    }
    for (let index17 = 0; index17 < this.dice.length; index17++) {
      this.dice[index17] = (this.roll() + this.roll() - 1) * variationStrength2;
    }
    const dice = this.dice;
    const bodyAmplitude = traits[bodyTrait];
    const armAmplitude = traits[armTrait];
    const sideTilt = traits[tiltTrait];
    const twist = traits[twistTrait];
    const driftStrength = traits[driftTrait];
    gain.fill(1);
    bias.fill(0);
    drift.fill(0);
    const bodyGain = 1 + .22 * bodyAmplitude + .14 * dice[0];
    for (const item26 of [hipX, pelvisYaw, pelvisRoll, spineYaw, spineRoll]) {
      gain[item26] = bodyGain;
    }
    for (const item27 of [pelvisPitch, spinePitch, hipY, hipZ]) {
      gain[item27] = 1 + (bodyGain - 1) * .6;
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
    bias[headPitch] = 4.5 * traits[headTrait] + 1.5 * bodyAmplitude;
    bias[headYaw] = 9 * traits[headTrait];
    bias[headRoll] = 6 * dice[3];
    drift[headYaw] = 6 * driftStrength;
    for (let index18 = 0; index18 < 2; index18++) {
      const value5 = index18 ? rightArm : leftArm;
      const value6 = index18 ? rightLeg : leftLeg;
      const trait = traits[armPitchTrait + index18];
      const trait2 = traits[armSpreadTrait + index18];
      const value7 = 4 + index18 * 8;
      const value8 = 1 + .2 * armAmplitude + .14 * dice[value7];
      for (const item28 of [shoulderPitch, shoulderSpread, shoulderTwist, elbowBend, claviclePitch, clavicleRoll]) {
        gain[value5 + item28] = value8;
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
    const timingAsymmetry = traits[timingTrait];
    for (let index19 = 0; index19 < this.bend.length; index19++) {
      this.bend[index19] = motionClamp(.07 * bodyAmplitude + (index19 & 1 ? -.1 : .1) * timingAsymmetry + .07 * dice[30 + index19], -.19, .19);
    }
  }
  toss(index16) {
    return motionClamp(this.dice[40 + index16] * 1.4, -1, 1);
  }
  warp(timeSeconds, move) {
    const markers = motionAnchors(move);
    const warpStrength = variationStrength(move, "time");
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
    const markers = motionAnchors(move);
    let openness = 1;
    for (let index16 = 1; index16 < markers.length - 1; index16++) {
      const value4 = Math.abs(timeSeconds - markers[index16]);
      if (value4 < variationThreshold) {
        openness *= motionSmoothstep(0, variationThreshold, value4);
      }
    }
    return openness;
  }
  shape(pose, timeSeconds, move, leadArmWeights, rootWeight) {
    const poseStrength = variationStrength(move, "pose") * (move.drawn === undefined ? 1 : 1 - motionSmoothstep(move.drawn - .2, move.drawn, timeSeconds));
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
      const value5 = channelSpans[index16] > maxChannelSpan ? 0 : channelSpans[index16] > spanAttenuation ? spanAttenuation / channelSpans[index16] : 1;
      pose[index16] = channelMeans[index16] + (pose[index16] - channelMeans[index16]) * (1 + (gain[index16] - 1) * value4 * value5) * (index16 < leftLeg ? 1 + sizeDelta * value5 : 1) + (bias[index16] + drift[index16] * signedProgress) * value4;
    }
    pose[hipY] = pose[hipY] < originalHipY ? originalHipY + (pose[hipY] - originalHipY) * motionSmoothstep(-25, -11, originalHipY) : Math.min(pose[hipY], Math.max(originalHipY, -1));
    for (const item26 of [leftArm, rightArm]) {
      pose[item26 + elbowBend] = Math.max(pose[item26 + elbowBend], 3);
    }
  }
  steps(move) {
    const footStrength = variationStrength(move, "feet");
    const dice = this.dice;
    const stepScale = 1 + .1 * footStrength * this.trait[bodyTrait];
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
    const ballStrength = variationStrength(move, "ball");
    const dice = this.dice;
    if (move.track && ballStrength > 0) {
      return varyBallPath(move.track, value4 => 2.2 * ballStrength * dice[(value4 + 20) % 64]);
    }
    return move.track ?? null;
  }
}
const variationStrength = (move, channel) => move.vary === undefined ? 1 : typeof move.vary == "number" ? move.vary : move.vary[channel] ?? 1;
const anchorCache = new WeakMap();
function motionAnchors(move) {
  let result = anchorCache.get(move);
  if (!result) {
    const items = [0, move.clip.dur, ...(move.beats ?? [])];
    if (move.release !== undefined) {
      items.push(move.release);
    }
    if (move.strike) {
      items.push(move.strike.at);
    }
    if (move.rim) {
      items.push(move.rim.contact, move.rim.off);
    }
    if (move.handover !== undefined) {
      items.push(move.handover);
    }
    if (move.track) {
      for (let index = 0; index < move.track.n; index++) {
        if (move.track.floor[index] || move.track.glass[index] || index > 0 && move.track.by[index] !== move.track.by[index - 1]) {
          items.push(move.track.t[index]);
        }
      }
    }
    const value = [...new Set(items.filter(item => item >= 0 && item <= move.clip.dur))].sort((left, right) => left - right);
    result = Float64Array.from(value.filter((item, index2) => !index2 || item - value[index2 - 1] > .012));
    anchorCache.set(move, result);
  }
  return result;
}

export { SeededActionVariation }
