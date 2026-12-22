// Speed, gait, foot targets and movement styles. See issues 066.

import { claviclePitch, clavicleRoll, elbowBend, fingerCurl, hipX, hipY, hipZ, leftArm, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, pelvisRoll, pelvisYaw, rightArm, shoulderPitch, shoulderSpread, shoulderTwist, spinePitch, spineRoll, spineYaw, thumbCurl, toRadians, wristPitch, wristRoll, wristYaw } from '../motion/decoder.js'

const inertiaChannels = [[hipX, 600, 12], [hipZ, 600, 12], [hipY, 1150, 14], [pelvisPitch, 1700, 12], [pelvisYaw, 2400, 13], [pelvisRoll, 2200, 13], [spinePitch, 2100, 13], [spineYaw, 2500, 14], [spineRoll, 2500, 13]];
for (const item5 of [leftArm, rightArm]) {
  inertiaChannels.push([item5 + claviclePitch, 1200, 15], [item5 + clavicleRoll, 1600, 15], [item5 + shoulderPitch, 9500, 17], [item5 + shoulderSpread, 6500, 17], [item5 + shoulderTwist, 10500, 17], [item5 + elbowBend, 13e3, 18], [item5 + wristPitch, 11e3, 19], [item5 + wristYaw, 7500, 20], [item5 + wristRoll, 6500, 20], [item5 + fingerCurl, 13e3, 20], [item5 + thumbCurl, 8e3, 20]);
}
const trunkChannelCount = 9;
const trunkRateLimits = [18, 18, 16, 38, 40, 30, 38, 45, 30];
const inertiaCount = inertiaChannels.length;
const inertiaIndices = Int16Array.from(inertiaChannels, value => value[0]);
const inertiaStiffness = Float64Array.from(inertiaChannels, value => value[1]);
const inertiaDamping = Float64Array.from(inertiaChannels, value => value[2]);
const hipHeightIndex = inertiaChannels.findIndex(item => item[0] === hipY);
const pelvisTurnIndex = inertiaChannels.findIndex(item => item[0] === pelvisYaw);
const landingStiffness = 3400;
const softenLimit = (offset, limit) => {
  const value = Math.abs(offset);
  const value2 = .6 * limit;
  if (value <= value2) {
    return offset;
  }
  return Math.sign(offset) * (value2 + (limit - value2) * (1 - Math.exp((value2 - value) / (limit - value2))));
};
function smoothPoseChannel(state, index, target, stiffness, damping, deltaSeconds, inverseDt, maxRate = 1 / 0) {
  const ratio = state[index + 2] / maxRate;
  stiffness *= 1 + 4 * ratio * ratio;
  const value = (target - state[index]) * inverseDt;
  const value2 = value - state[index + 1];
  const value3 = stiffness * deltaSeconds;
  if (value2 > value3 * .6 || value2 < -.6 * value3) {
    state[index + 3] -= value2 - softenLimit(value2, value3);
  }
  state[index] = target;
  state[index + 1] = value;
  const value4 = state[index + 2];
  const value5 = state[index + 3];
  if (value4 === 0 && value5 === 0) {
    return target;
  }
  const value6 = Math.abs(value4);
  const value7 = Math.abs(value5);
  const value8 = .7 * stiffness;
  const minValue = Math.min(damping, value6 > 1e-6 ? (Math.sqrt(value7 * value7 + value6 * value8) - value7) / value6 : value8 / (2 * value7 + 1e-9));
  const value9 = Math.exp(-minValue * deltaSeconds);
  const value10 = (value5 + minValue * value4) * deltaSeconds;
  state[index + 3] = (value5 - minValue * value10) * value9;
  state[index + 2] = (value4 + value10) * value9;
  if (value6 < 1e-5 && value7 < 1e-4) {
    state[index + 2] = state[index + 3] = 0;
  }
  return target + state[index + 2];
}
function smoothPoseVector(state, index, x, y, z, stiffness, damping, deltaSeconds) {
  const ratio = 1 / deltaSeconds;
  const value = (x - state[index]) * ratio;
  const value2 = (y - state[index + 1]) * ratio;
  const value3 = (z - state[index + 2]) * ratio;
  const value4 = value - state[index + 3];
  const value5 = value2 - state[index + 4];
  const value6 = value3 - state[index + 5];
  const magnitude = Math.sqrt(value4 * value4 + value5 * value5 + value6 * value6);
  const value7 = stiffness * deltaSeconds;
  if (magnitude > .6 * value7) {
    const value8 = 1 - softenLimit(magnitude, value7) / magnitude;
    state[index + 9] -= value4 * value8;
    state[index + 10] -= value5 * value8;
    state[index + 11] -= value6 * value8;
  }
  state[index] = x;
  state[index + 1] = y;
  state[index + 2] = z;
  state[index + 3] = value;
  state[index + 4] = value2;
  state[index + 5] = value3;
  const value9 = index + 6;
  const value10 = index + 9;
  const magnitude2 = Math.sqrt(state[value9] * state[value9] + state[value9 + 1] * state[value9 + 1] + state[value9 + 2] * state[value9 + 2]);
  const magnitude3 = Math.sqrt(state[value10] * state[value10] + state[value10 + 1] * state[value10 + 1] + state[value10 + 2] * state[value10 + 2]);
  if (magnitude2 < 1e-5 && magnitude3 < .001) {
    for (let index2 = value9; index2 < index + 12; index2++) {
      state[index2] = 0;
    }
    return;
  }
  const value11 = .7 * stiffness;
  const minValue = Math.min(damping, magnitude2 > 1e-6 ? (Math.sqrt(magnitude3 * magnitude3 + magnitude2 * value11) - magnitude3) / magnitude2 : value11 / (2 * magnitude3 + 1e-9));
  const value12 = Math.exp(-minValue * deltaSeconds);
  for (let index3 = 0; index3 < 3; index3++) {
    const value13 = (state[value10 + index3] + minValue * state[value9 + index3]) * deltaSeconds;
    state[value10 + index3] = (state[value10 + index3] - minValue * value13) * value12;
    state[value9 + index3] = (state[value9 + index3] + value13) * value12;
  }
}
const uprightSprings = [[26, 12], [32, 13]];
const maxUpOffset = .9;
const leanAttack = 26;
const leanRelease = 14;
function easeLean(values, velocities, index, target, frequency, deltaSeconds) {
  const value = values[index] - target;
  const value2 = (velocities[index] + frequency * value) * deltaSeconds;
  const value3 = Math.exp(-frequency * deltaSeconds);
  velocities[index] = (velocities[index] - frequency * value2) * value3;
  values[index] = motionClamp(target + (value + value2) * value3, 0, 1);
}
class PoseInertia {
  o = new Float64Array(inertiaCount * 4);
  up = new Float64Array(24);
  to = new Float64Array(6);
  at = new Float64Array(6);
  by = new Float64Array(2);
  byV = new Float64Array(2);
  seen = 0;
  reset() {
    this.seen = 0;
    this.o.fill(0);
    this.up.fill(0);
    this.byV.fill(0);
  }
  apply(pose, deltaSeconds, fresh, height, yawDegrees, bodyScale, armScale, grounded = false, landing = 0) {
    const {
      o: value4,
      up,
      to,
      at,
      by,
      byV
    } = this;
    if (fresh) {
      this.reset();
    }
    const value5 = deltaSeconds < 1e-4 && this.seen > 0;
    const value6 = this.seen && !value5 ? 1 / deltaSeconds : 0;
    const sine = Math.sin(yawDegrees * toRadians);
    const cosine = Math.cos(yawDegrees * toRadians);
    const value7 = pose[hipX];
    const value8 = pose[hipZ];
    computeUpVectors(pose, yawDegrees, to);
    const value9 = grounded ? 0 : motionSmoothstep(65, 45, Math.abs(shortestDegrees(pose[pelvisRoll])));
    const value10 = grounded ? 0 : motionSmoothstep(75, 55, Math.abs(shortestDegrees(pose[spineRoll])));
    pose[hipX] = value7 * cosine + value8 * sine;
    pose[hipZ] = value8 * cosine - value7 * sine;
    if (value5) {
      for (let index16 = 0; index16 < inertiaCount; index16++) {
        pose[inertiaIndices[index16]] += value4[index16 * 4 + 2];
      }
    } else {
      for (let index17 = 0; index17 < inertiaCount; index17++) {
        const value11 = index17 * 4;
        const value12 = index17 === hipHeightIndex ? height : index17 === pelvisTurnIndex ? yawDegrees : 0;
        let result2 = pose[inertiaIndices[index17]] + value12;
        if (this.seen && (inertiaIndices[index17] === leftArm + shoulderPitch || inertiaIndices[index17] === rightArm + shoulderPitch) && Math.abs(result2 - value4[value11]) > 270) {
          const value13 = 1 - 360 / (Math.hypot(value4[value11], value4[value11 + 4]) || 1);
          value4[value11] *= value13;
          for (let index18 = value11 + 4; index18 < value11 + 8; index18++) {
            value4[index18] *= value13;
          }
        }
        if (this.seen) {
          const rounded = Math.round((result2 - value4[value11]) / 360);
          if (rounded && index17 !== hipHeightIndex) {
            value4[value11] += rounded * 360;
          }
        }
        if (this.seen < 2) {
          value4[value11 + 1] = (result2 - value4[value11]) * value6;
          value4[value11] = result2;
          continue;
        }
        const value14 = index17 === pelvisTurnIndex && value4[value11 + 2] * value4[value11 + 1] < 0 ? inertiaDamping[index17] * (1 - .55 * motionSmoothstep(250, 700, Math.abs(value4[value11 + 1]))) : inertiaDamping[index17];
        const value15 = index17 === pelvisTurnIndex ? motionLerp(1, 2.7, motionSmoothstep(250, 650, Math.abs(value4[value11 + 1]))) : 1;
        result2 = smoothPoseChannel(value4, value11, result2, index17 === hipHeightIndex && landing > 0 ? landingStiffness * landing : inertiaStiffness[index17] * value15 * (index17 < trunkChannelCount ? bodyScale : armScale), value14, deltaSeconds, value6, index17 < trunkChannelCount ? trunkRateLimits[index17] : 1 / 0);
        pose[inertiaIndices[index17]] = result2 - value12;
      }
    }
    for (let index19 = 0; index19 < 2; index19++) {
      const value16 = index19 * 12;
      const value17 = index19 * 3;
      if (!value5) {
        if (this.seen < 2) {
          for (let index20 = 0; index20 < 3; index20++) {
            up[value16 + 3 + index20] = (to[value17 + index20] - up[value16 + index20]) * value6;
            up[value16 + index20] = to[value17 + index20];
          }
        } else {
          smoothPoseVector(up, value16, to[value17], to[value17 + 1], to[value17 + 2], uprightSprings[index19][0] * bodyScale, uprightSprings[index19][1], deltaSeconds);
        }
      }
      const value18 = up[value16 + 6];
      const value19 = up[value16 + 7];
      const value20 = up[value16 + 8];
      const magnitude = Math.sqrt(value18 * value18 + value19 * value19 + value20 * value20);
      const value21 = magnitude > maxUpOffset * .6 ? maxUpOffset * (1 - .4 * Math.exp((.6 - magnitude / maxUpOffset) / .4)) / magnitude : 1;
      const value22 = to[value17] + value18 * value21;
      const value23 = to[value17 + 1] + value19 * value21;
      const value24 = to[value17 + 2] + value20 * value21;
      const magnitude2 = Math.sqrt(value22 * value22 + value23 * value23 + value24 * value24);
      const value25 = (index19 ? value10 : value9) * motionSmoothstep(.25, .6, magnitude2);
      if (this.seen) {
        if (!value5) {
          easeLean(by, byV, index19, value25, value25 < by[index19] || byV[index19] < 0 ? leanAttack : leanRelease, deltaSeconds);
        }
      } else {
        by[index19] = value25;
      }
      at[value17] = value22 / magnitude2;
      at[value17 + 1] = value23 / magnitude2;
      at[value17 + 2] = value24 / magnitude2;
    }
    if (this.seen > 1) {
      blendUpVectors(pose, yawDegrees, at, by[0], by[1]);
    }
    const value26 = pose[hipX];
    const value27 = pose[hipZ];
    pose[hipX] = value26 * cosine - value27 * sine;
    pose[hipZ] = value26 * sine + value27 * cosine;
    if (!value5) {
      this.seen = Math.min(2, this.seen + 1);
    }
  }
}
function computeUpVectors(pose, yawDegrees, out) {
  const value = (pose[pelvisYaw] + yawDegrees) * toRadians;
  const sine = Math.sin(value);
  const cosine = Math.cos(value);
  const sine2 = Math.sin(pose[pelvisPitch] * toRadians);
  const cosine2 = Math.cos(pose[pelvisPitch] * toRadians);
  const sine3 = Math.sin(pose[pelvisRoll] * toRadians);
  const cosine3 = Math.cos(pose[pelvisRoll] * toRadians);
  out[0] = sine3 * cosine + cosine3 * sine2 * sine;
  out[1] = cosine3 * cosine2;
  out[2] = cosine3 * sine2 * cosine - sine3 * sine;
  const sine4 = Math.sin(pose[spineYaw] * toRadians);
  const cosine4 = Math.cos(pose[spineYaw] * toRadians);
  const sine5 = Math.sin(pose[spineRoll] * toRadians);
  const cosine5 = Math.cos(pose[spineRoll] * toRadians);
  const value2 = cosine5 * Math.sin(pose[spinePitch] * toRadians);
  const value3 = cosine5 * Math.cos(pose[spinePitch] * toRadians);
  const value4 = sine5 * cosine4 + value2 * sine4;
  const value5 = value2 * cosine4 - sine5 * sine4;
  const value6 = value4 * cosine3 + value3 * sine3;
  const value7 = value3 * cosine3 - value4 * sine3;
  const value8 = value7 * sine2 + value5 * cosine2;
  out[3] = value6 * cosine + value8 * sine;
  out[4] = value7 * cosine2 - value5 * sine2;
  out[5] = value8 * cosine - value6 * sine;
}
const referenceUp = new Float64Array(6);
function blendUpVectors(pose, yawDegrees, targets, weight, spineWeight) {
  weight *= tiltWeight(pose[pelvisRoll]);
  if (weight <= 0) {
    return;
  }
  const value = (pose[pelvisYaw] + yawDegrees) * toRadians;
  const sine = Math.sin(value);
  const cosine = Math.cos(value);
  computeUpVectors(pose, yawDegrees, referenceUp);
  normalizeUp(targets, 0, weight);
  solveTilt(pose, pelvisRoll, pelvisPitch, Math.asin(motionClamp(targets[0] * cosine - targets[2] * sine, -1, 1)) / toRadians, Math.atan2(targets[0] * sine + targets[2] * cosine, targets[1]) / toRadians);
  spineWeight *= weight * tiltWeight(pose[spineRoll]);
  if (spineWeight <= 0) {
    return;
  }
  computeUpVectors(pose, yawDegrees, referenceUp);
  normalizeUp(targets, 3, spineWeight);
  const sine2 = Math.sin(pose[pelvisPitch] * toRadians);
  const cosine2 = Math.cos(pose[pelvisPitch] * toRadians);
  const sine3 = Math.sin(pose[pelvisRoll] * toRadians);
  const cosine3 = Math.cos(pose[pelvisRoll] * toRadians);
  const sine4 = Math.sin(pose[spineYaw] * toRadians);
  const cosine4 = Math.cos(pose[spineYaw] * toRadians);
  const value2 = targets[3] * cosine - targets[5] * sine;
  const value3 = targets[3] * sine + targets[5] * cosine;
  const target = targets[4];
  const value4 = target * cosine2 + value3 * sine2;
  const value5 = value3 * cosine2 - target * sine2;
  const value6 = value2 * cosine3 - value4 * sine3;
  const value7 = value2 * sine3 + value4 * cosine3;
  const value8 = value6 * cosine4 - value5 * sine4;
  const value9 = value6 * sine4 + value5 * cosine4;
  solveTilt(pose, spineRoll, spinePitch, Math.asin(motionClamp(value8, -1, 1)) / toRadians, Math.atan2(value9, value7) / toRadians);
}
const tiltWeight = angle => {
  const value = Math.abs(shortestDegrees(angle));
  return motionSmoothstep(86, 70, value > 90 ? 180 - value : value);
};
function normalizeUp(values, offset, weight) {
  const value = referenceUp[offset] + (values[offset] - referenceUp[offset]) * weight;
  const value2 = referenceUp[offset + 1] + (values[offset + 1] - referenceUp[offset + 1]) * weight;
  const value3 = referenceUp[offset + 2] + (values[offset + 2] - referenceUp[offset + 2]) * weight;
  const ratio = 1 / (Math.sqrt(value * value + value2 * value2 + value3 * value3) || 1);
  values[offset] = value * ratio;
  values[offset + 1] = value2 * ratio;
  values[offset + 2] = value3 * ratio;
}
function solveTilt(pose, rollIndex, pitchIndex, roll, pitch) {
  const matches = Math.abs(shortestDegrees(pose[rollIndex])) > 90;
  pose[rollIndex] += shortestDegrees((matches ? 180 - roll : roll) - pose[rollIndex]);
  pose[pitchIndex] += shortestDegrees((matches ? pitch + 180 : pitch) - pose[pitchIndex]);
}
const shortestDegrees = degrees => degrees - 360 * Math.round(degrees / 360);

export { PoseInertia, smoothPoseChannel, smoothPoseVector }
