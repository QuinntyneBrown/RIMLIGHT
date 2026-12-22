// Pose channel math, movement decompression and sampling. See issues 063.

const toDegrees = 180 / Math.PI;
const toRadians = Math.PI / 180;
const radiansPerTurn = Math.PI * 2;
const motionClamp = (value, low, high) => value < low ? low : value > high ? high : value;
const motionUnit = value => value < 0 ? 0 : value > 1 ? 1 : value;
const motionLerp = (from, to, t) => from + (to - from) * t;
const motionSmoothstep = (from, to, value) => {
  const t = motionUnit((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const smoothMax = (left, right, radius) => {
  const overlap = Math.max(radius - Math.abs(left - right), 0) / radius;
  return Math.max(left, right) + overlap * overlap * radius * .25;
};
const signedAngle = angle => angle - radiansPerTurn * Math.round(angle / radiansPerTurn);
const dampingFactor = (rate, dt) => 1 - Math.exp(-rate * dt);
function writeQuaternion(out, offset, x, y, z, w) {
  out[offset] = x;
  out[offset + 1] = y;
  out[offset + 2] = z;
  out[offset + 3] = w;
}
function copyQuaternion(out, offset, source, start) {
  out[offset] = source[start];
  out[offset + 1] = source[start + 1];
  out[offset + 2] = source[start + 2];
  out[offset + 3] = source[start + 3];
}
function multiplyQuaternion(out, offset, left, start, right, end) {
  const ax = left[start];
  const ay = left[start + 1];
  const az = left[start + 2];
  const aw = left[start + 3];
  const bx = right[end];
  const by = right[end + 1];
  const bz = right[end + 2];
  const bw = right[end + 3];
  out[offset] = aw * bx + ax * bw + ay * bz - az * by;
  out[offset + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[offset + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[offset + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
function relativeQuaternion(out, offset, left, start, right, end) {
  const ax = -left[start];
  const ay = -left[start + 1];
  const az = -left[start + 2];
  const aw = left[start + 3];
  const bx = right[end];
  const by = right[end + 1];
  const bz = right[end + 2];
  const bw = right[end + 3];
  out[offset] = aw * bx + ax * bw + ay * bz - az * by;
  out[offset + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[offset + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[offset + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
function rotateLocalX(buffer, offset, angle) {
  const sinHalf = Math.sin(angle * .5);
  const cosHalf = Math.cos(angle * .5);
  const x = buffer[offset];
  const y = buffer[offset + 1];
  const z = buffer[offset + 2];
  const w = buffer[offset + 3];
  buffer[offset] = w * sinHalf + x * cosHalf;
  buffer[offset + 1] = y * cosHalf + z * sinHalf;
  buffer[offset + 2] = z * cosHalf - y * sinHalf;
  buffer[offset + 3] = w * cosHalf - x * sinHalf;
}
function rotateLocalY(buffer, offset, angle) {
  const sinHalf = Math.sin(angle * .5);
  const cosHalf = Math.cos(angle * .5);
  const x = buffer[offset];
  const y = buffer[offset + 1];
  const z = buffer[offset + 2];
  const w = buffer[offset + 3];
  buffer[offset] = x * cosHalf - z * sinHalf;
  buffer[offset + 1] = w * sinHalf + y * cosHalf;
  buffer[offset + 2] = z * cosHalf + x * sinHalf;
  buffer[offset + 3] = w * cosHalf - y * sinHalf;
}
function rotateLocalZ(buffer, offset, angle) {
  const sinHalf = Math.sin(angle * .5);
  const cosHalf = Math.cos(angle * .5);
  const x = buffer[offset];
  const y = buffer[offset + 1];
  const z = buffer[offset + 2];
  const w = buffer[offset + 3];
  buffer[offset] = x * cosHalf + y * sinHalf;
  buffer[offset + 1] = y * cosHalf - x * sinHalf;
  buffer[offset + 2] = w * sinHalf + z * cosHalf;
  buffer[offset + 3] = w * cosHalf - z * sinHalf;
}
function appendRotation(buffer, offset, rx, ry, rz) {
  const angle = Math.sqrt(rx * rx + ry * ry + rz * rz);
  if (angle < 1e-9) {
    return;
  }
  const scale = Math.sin(angle * .5) / angle;
  const cosHalf = Math.cos(angle * .5);
  const dx = rx * scale;
  const dy = ry * scale;
  const dz = rz * scale;
  const x = buffer[offset];
  const y = buffer[offset + 1];
  const z = buffer[offset + 2];
  const w = buffer[offset + 3];
  buffer[offset] = w * dx + x * cosHalf + y * dz - z * dy;
  buffer[offset + 1] = w * dy - x * dz + y * cosHalf + z * dx;
  buffer[offset + 2] = w * dz + x * dy - y * dx + z * cosHalf;
  buffer[offset + 3] = w * cosHalf - x * dx - y * dy - z * dz;
}
function rotationDelta(out, offset, left, start, right, end) {
  const ax = -left[start];
  const ay = -left[start + 1];
  const az = -left[start + 2];
  const aw = left[start + 3];
  const bx = right[end];
  const by = right[end + 1];
  const bz = right[end + 2];
  const bw = right[end + 3];
  const value = bw * ax + bx * aw + by * az - bz * ay;
  const value2 = bw * ay - bx * az + by * aw + bz * ax;
  const value3 = bw * az + bx * ay - by * ax + bz * aw;
  const value4 = bw * aw - bx * ax - by * ay - bz * az;
  const magnitude = Math.sqrt(value * value + value2 * value2 + value3 * value3);
  const value5 = magnitude > 1e-9 ? 2 * Math.atan2(value4 < 0 ? -magnitude : magnitude, Math.abs(value4)) / magnitude : 2;
  out[offset] = value * value5;
  out[offset + 1] = value2 * value5;
  out[offset + 2] = value3 * value5;
}
function prependRotation(buffer, offset, rx, ry, rz) {
  const angle = Math.sqrt(rx * rx + ry * ry + rz * rz);
  if (angle < 1e-9) {
    return;
  }
  const scale = Math.sin(angle * .5) / angle;
  const cosHalf = Math.cos(angle * .5);
  const dx = rx * scale;
  const dy = ry * scale;
  const dz = rz * scale;
  const x = buffer[offset];
  const y = buffer[offset + 1];
  const z = buffer[offset + 2];
  const w = buffer[offset + 3];
  buffer[offset] = cosHalf * x + dx * w + dy * z - dz * y;
  buffer[offset + 1] = cosHalf * y - dx * z + dy * w + dz * x;
  buffer[offset + 2] = cosHalf * z + dx * y - dy * x + dz * w;
  buffer[offset + 3] = cosHalf * w - dx * x - dy * y - dz * z;
}
function normalizeQuaternion(buffer, offset) {
  const inverseLength = 1 / Math.sqrt(buffer[offset] * buffer[offset] + buffer[offset + 1] * buffer[offset + 1] + buffer[offset + 2] * buffer[offset + 2] + buffer[offset + 3] * buffer[offset + 3] || 1);
  buffer[offset] *= inverseLength;
  buffer[offset + 1] *= inverseLength;
  buffer[offset + 2] *= inverseLength;
  buffer[offset + 3] *= inverseLength;
}
// Choose the shorter quaternion arc by flipping the second weight for a negative dot product, use linear weights when the absolute dot is at least 0.97 and normalize the result.
function blendQuaternion(out, offset, from, start, to, end, t) {
  const dot = from[start] * to[end] + from[start + 1] * to[end + 1] + from[start + 2] * to[end + 2] + from[start + 3] * to[end + 3];
  const cosine = Math.abs(dot);
  let left = 1 - t;
  let right = t;
  if (cosine < .97) {
    const value = Math.acos(cosine);
    const ratio = 1 / Math.sin(value);
    left = Math.sin(left * value) * ratio;
    right = Math.sin(right * value) * ratio;
  }
  if (dot < 0) {
    right = -right;
  }
  out[offset] = from[start] * left + to[end] * right;
  out[offset + 1] = from[start + 1] * left + to[end + 1] * right;
  out[offset + 2] = from[start + 2] * left + to[end + 2] * right;
  out[offset + 3] = from[start + 3] * left + to[end + 3] * right;
  normalizeQuaternion(out, offset);
}
function blendDirections(out, offset, from, start, to, end, t) {
  const dot = motionClamp(from[start] * to[end] + from[start + 1] * to[end + 1] + from[start + 2] * to[end + 2] + from[start + 3] * to[end + 3], -.99, 1);
  let left = 1 - t;
  let right = t;
  if (dot < .97) {
    const value = Math.acos(dot);
    const ratio = 1 / Math.sin(value);
    left = Math.sin(left * value) * ratio;
    right = Math.sin(right * value) * ratio;
  }
  for (let index = 0; index < 4; index++) {
    out[offset + index] = from[start + index] * left + to[end + index] * right;
  }
  normalizeQuaternion(out, offset);
}
function rotateVector(out, offset, quat, source, x, y, z) {
  const qx = quat[source];
  const qy = quat[source + 1];
  const qz = quat[source + 2];
  const qw = quat[source + 3];
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  out[offset] = x + qw * tx + qy * tz - qz * ty;
  out[offset + 1] = y + qw * ty + qz * tx - qx * tz;
  out[offset + 2] = z + qw * tz + qx * ty - qy * tx;
}
function inverseRotateVector(out, offset, quat, source, x, y, z) {
  const qx = -quat[source];
  const qy = -quat[source + 1];
  const qz = -quat[source + 2];
  const qw = quat[source + 3];
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  out[offset] = x + qw * tx + qy * tz - qz * ty;
  out[offset + 1] = y + qw * ty + qz * tx - qx * tz;
  out[offset + 2] = z + qw * tz + qx * ty - qy * tx;
}
function basisQuaternion(out, offset, xx, xy, xz, yx, yy, yz, zx, zy, zz) {
  const trace = xx + yy + zz;
  if (trace > 0) {
    const ratio = .5 / Math.sqrt(trace + 1);
    out[offset + 3] = .25 / ratio;
    out[offset] = (yz - zy) * ratio;
    out[offset + 1] = (zx - xz) * ratio;
    out[offset + 2] = (xy - yx) * ratio;
  } else if (xx > yy && xx > zz) {
    const value = 2 * Math.sqrt(1 + xx - yy - zz);
    out[offset + 3] = (yz - zy) / value;
    out[offset] = .25 * value;
    out[offset + 1] = (yx + xy) / value;
    out[offset + 2] = (zx + xz) / value;
  } else if (yy > zz) {
    const value2 = 2 * Math.sqrt(1 + yy - xx - zz);
    out[offset + 3] = (zx - xz) / value2;
    out[offset] = (yx + xy) / value2;
    out[offset + 1] = .25 * value2;
    out[offset + 2] = (zy + yz) / value2;
  } else {
    const value3 = 2 * Math.sqrt(1 + zz - xx - yy);
    out[offset + 3] = (xy - yx) / value3;
    out[offset] = (zx + xz) / value3;
    out[offset + 1] = (zy + yz) / value3;
    out[offset + 2] = .25 * value3;
  }
}
function decaySpring(position, velocity, index, frequency, dt) {
  const decay = Math.exp(-frequency * dt);
  const delta = (velocity[index] + frequency * position[index]) * dt;
  velocity[index] = (velocity[index] - frequency * delta) * decay;
  position[index] = (position[index] + delta) * decay;
}
function followAxis(position, velocity, index, target, speed, gain, maxSpeed, acceleration, dt) {
  const distance = target - position[index];
  const limit = Math.min(maxSpeed, Math.sqrt(1.3 * acceleration * Math.abs(distance)));
  const change = motionClamp((speed + motionClamp(distance * gain * .5, -limit, limit) - velocity[index]) * (1 - Math.exp(-2 * gain * dt)), -acceleration * dt, acceleration * dt);
  position[index] += (velocity[index] + change * .5) * dt;
  velocity[index] += change;
}
function followPoint(position, velocity, previous, offset, x, y, z, rate, maxSpeed, acceleration, dt) {
  const dx = x - position[offset];
  const dy = y - position[offset + 1];
  const dz = z - position[offset + 2];
  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
  const value = distance > 1e-6 ? Math.min(distance * rate * .5, maxSpeed, Math.sqrt(1.3 * acceleration * distance)) / distance : 0;
  let ratio = (x - previous[offset]) / dt;
  let ratio2 = (y - previous[offset + 1]) / dt;
  let ratio3 = (z - previous[offset + 2]) / dt;
  const magnitude = Math.sqrt(ratio * ratio + ratio2 * ratio2 + ratio3 * ratio3);
  const value2 = magnitude > maxSpeed ? maxSpeed / magnitude : 1;
  const value3 = 1 - Math.exp(-2 * rate * dt);
  ratio = (ratio * value2 + dx * value - velocity[offset]) * value3;
  ratio2 = (ratio2 * value2 + dy * value - velocity[offset + 1]) * value3;
  ratio3 = (ratio3 * value2 + dz * value - velocity[offset + 2]) * value3;
  const magnitude2 = Math.sqrt(ratio * ratio + ratio2 * ratio2 + ratio3 * ratio3);
  const value4 = magnitude2 > acceleration * dt ? acceleration * dt / magnitude2 : 1;
  ratio *= value4;
  ratio2 *= value4;
  ratio3 *= value4;
  position[offset] += (velocity[offset] + ratio * .5) * dt;
  position[offset + 1] += (velocity[offset + 1] + ratio2 * .5) * dt;
  position[offset + 2] += (velocity[offset + 2] + ratio3 * .5) * dt;
  velocity[offset] += ratio;
  velocity[offset + 1] += ratio2;
  velocity[offset + 2] += ratio3;
  previous[offset] = x;
  previous[offset + 1] = y;
  previous[offset + 2] = z;
}
function approachDirection(direction, offset, x, y, z, maxAngle, maxLengthChange) {
  const length = Math.hypot(direction[offset], direction[offset + 1], direction[offset + 2]) || 1e-4;
  const targetLength = Math.hypot(x, y, z) || 1e-4;
  const ux = direction[offset] / length;
  const uy = direction[offset + 1] / length;
  const uz = direction[offset + 2] / length;
  const vx = x / targetLength;
  const vy = y / targetLength;
  const vz = z / targetLength;
  let axisX = uy * vz - uz * vy;
  let axisY = uz * vx - ux * vz;
  let axisZ = ux * vy - uy * vx;
  const distance = Math.hypot(axisX, axisY, axisZ);
  const angle = Math.atan2(distance, ux * vx + uy * vy + uz * vz);
  const step = Math.min(angle, maxAngle);
  if (distance > .001) {
    axisX /= distance;
    axisY /= distance;
    axisZ /= distance;
  } else {
    const value = Math.hypot(ux, uz) || 1;
    axisX = uz / value;
    axisY = 0;
    axisZ = -ux / value;
  }
  const value2 = axisY * uz - axisZ * uy;
  const value3 = axisZ * ux - axisX * uz;
  const value4 = axisX * uy - axisY * ux;
  const cosine = Math.cos(step);
  const sine = Math.sin(step);
  const value5 = length + motionClamp(targetLength - length, -maxLengthChange, maxLengthChange);
  direction[offset] = (ux * cosine + value2 * sine) * value5;
  direction[offset + 1] = (uy * cosine + value3 * sine) * value5;
  direction[offset + 2] = (uz * cosine + value4 * sine) * value5;
}
const hipX = 0;
const hipY = 1;
const hipZ = 2;
const pelvisPitch = 3;
const pelvisYaw = 4;
const pelvisRoll = 5;
const spinePitch = 6;
const spineYaw = 7;
const spineRoll = 8;
const headPitch = 9;
const headYaw = 10;
const headRoll = 11;
const shoulderPitch = 0;
const shoulderSpread = 1;
const shoulderTwist = 2;
const elbowBend = 3;
const wristPitch = 4;
const wristYaw = 5;
const wristRoll = 6;
const fingerCurl = 7;
const thumbCurl = 8;
const claviclePitch = 9;
const clavicleRoll = 10;
const armChannels = 11;
const leftArm = 12;
const rightArm = leftArm + armChannels;
const thighPitch = 0;
const thighSpread = 1;
const thighTwist = 2;
const kneeBend = 3;
const anklePitch = 4;
const ankleRoll = 5;
const legChannels = 6;
const leftLeg = rightArm + armChannels;
const rightLeg = leftLeg + legChannels;
const lookWeight = rightLeg + legChannels;
const freeWeight = lookWeight + 1;
const poseSize = freeWeight + 1;
const unchangedChannel = NaN;
const copyPoseGroup = (out, offset, values) => {
  if (values) {
    for (let index = 0; index < values.length; index++) {
      if (values[index] === values[index]) {
        out[offset + index] = values[index];
      }
    }
  }
};
function applyPose(out, pose) {
  copyPoseGroup(out, hipX, pose.hip);
  copyPoseGroup(out, pelvisPitch, pose.pel);
  copyPoseGroup(out, spinePitch, pose.sp);
  copyPoseGroup(out, headPitch, pose.hd);
  copyPoseGroup(out, leftArm, pose.L);
  copyPoseGroup(out, rightArm, pose.R);
  copyPoseGroup(out, leftArm + wristPitch, pose.lw);
  copyPoseGroup(out, rightArm + wristPitch, pose.rw);
  copyPoseGroup(out, leftArm + fingerCurl, pose.lf);
  copyPoseGroup(out, rightArm + fingerCurl, pose.rf);
  copyPoseGroup(out, leftArm + claviclePitch, pose.lc);
  copyPoseGroup(out, rightArm + claviclePitch, pose.rc);
  copyPoseGroup(out, leftLeg, pose.ll);
  copyPoseGroup(out, rightLeg, pose.rl);
  copyPoseGroup(out, leftLeg + anklePitch, pose.la);
  copyPoseGroup(out, rightLeg + anklePitch, pose.ra);
  if (pose.look !== undefined) {
    out[lookWeight] = pose.look;
  }
  if (pose.free !== undefined) {
    out[freeWeight] = pose.free;
  }
  return out;
}
const restPose = {
  hip: [0, -1.2, 0],
  pel: [3, 0, 0],
  sp: [3, 0, 0],
  hd: [0, 0, 0],
  L: [6, 9, 4, 18],
  R: [6, 9, 4, 18],
  lw: [18, 6, 0],
  rw: [18, 6, 0],
  lf: [28, 6],
  rf: [28, 6],
  lc: [0, 0],
  rc: [0, 0],
  ll: [8, 4, 6, 12],
  rl: [8, 4, 6, 12],
  la: [4, 0],
  ra: [4, 0],
  look: 1,
  free: 0
};
const makePose = (...layers) => {
  const pose = applyPose(new Float64Array(poseSize), restPose);
  for (const layer of layers) {
    applyPose(pose, layer);
  }
  return pose;
};
const addChannel = (pose, index, amount) => {
  pose[index] += amount;
};
const blendPose = (pose, target, weight, mask) => {
  if (!(weight <= .001)) {
    for (let index = 0; index < poseSize; index++) {
      pose[index] += index === pelvisYaw ? blendYaw(target[index] - pose[index], mask ? mask[index] * weight : weight) : (target[index] - pose[index]) * (mask ? mask[index] * weight : weight);
    }
  }
};
const blendYaw = (angle, weight) => {
  angle -= 360 * Math.round(angle / 360);
  return angle * weight * (1 - motionSmoothstep(110, 175, Math.abs(angle)) * (1 - motionSmoothstep(.85, 1, weight)));
};
const mirrorChannels = new Int32Array(poseSize);
const mirrorSigns = new Float64Array(poseSize).fill(1);
for (let index2 = 0; index2 < poseSize; index2++) {
  mirrorChannels[index2] = index2;
}
for (const item of [hipX, pelvisYaw, pelvisRoll, spineYaw, spineRoll, headYaw, headRoll]) {
  mirrorSigns[item] = -1;
}
for (let index3 = 0; index3 < armChannels; index3++) {
  mirrorChannels[leftArm + index3] = rightArm + index3;
  mirrorChannels[rightArm + index3] = leftArm + index3;
}
for (let index4 = 0; index4 < legChannels; index4++) {
  mirrorChannels[leftLeg + index4] = rightLeg + index4;
  mirrorChannels[rightLeg + index4] = leftLeg + index4;
}
function mirrorPose(out, pose) {
  for (let index = 0; index < poseSize; index++) {
    out[index] = pose[mirrorChannels[index]] * mirrorSigns[index];
  }
}
function makePoseMask(weights) {
  const mask = new Float64Array(poseSize).fill(1);
  if (!weights) {
    return mask;
  }
  const fill = (x, y, z) => {
    if (z !== undefined) {
      mask.fill(z, x, x + y);
    }
  };
  fill(hipX, 6, weights.hips);
  fill(spinePitch, 3, weights.torso);
  fill(headPitch, 3, weights.head);
  fill(leftArm, armChannels, weights.L);
  fill(rightArm, armChannels, weights.R);
  fill(leftLeg, legChannels * 2, weights.legs);
  if (weights.head !== undefined) {
    mask[lookWeight] = weights.head;
  }
  return mask;
}
const easingSlopes = {
  flow: [undefined, undefined],
  hold: [0, 0],
  hit: [1.85, 0],
  out: [0, undefined],
  push: [undefined, 0],
  whip: [1.7, 1.2]
};
const keyframe = (time, pose, ease = "flow") => ({
  t: time,
  pose,
  ease
});
const lagGroups = new Int32Array(poseSize);
const lagSeconds = [0, .014, .03, .042, .056, .072, .022, -.022, .012];
lagGroups[spinePitch] = lagGroups[spineYaw] = lagGroups[spineRoll] = 1;
for (const item2 of [leftArm, rightArm]) {
  lagGroups[item2 + shoulderPitch] = lagGroups[item2 + shoulderTwist] = 2;
  lagGroups[item2 + shoulderSpread] = lagGroups[item2 + claviclePitch] = lagGroups[item2 + clavicleRoll] = 8;
  lagGroups[item2 + elbowBend] = 3;
  lagGroups[item2 + wristPitch] = lagGroups[item2 + wristYaw] = lagGroups[item2 + wristRoll] = 4;
  lagGroups[item2 + fingerCurl] = lagGroups[item2 + thumbCurl] = 5;
}
lagGroups[headPitch] = lagGroups[headRoll] = 6;
lagGroups[headYaw] = 7;
const channelsByDelay = lagSeconds.map((item, index) => Int32Array.from([...Array(poseSize).keys()].filter(item2 => lagGroups[item2] === index)));
const allChannels = makePoseMask(undefined);
function lazyClip(name, duration, options2, compile) {
  let cache = null;
  const read = () => cache ??= compile();
  return {
    name,
    dur: duration,
    loop: !!options2.loop,
    lag: options2.lag ?? 1,
    mask: options2.mask ? makePoseMask(options2.mask) : allChannels,
    get times() {
      return read().times;
    },
    get val() {
      return read().val;
    },
    get inn() {
      return read().inn;
    },
    get out() {
      return read().out;
    },
    get mean() {
      return read().mean;
    },
    get span() {
      return read().span;
    }
  };
}
function mirroredKeys(pose) {
  const flip = (items, ...value) => items && items.map((item, index) => value.includes(index) ? -item : item);
  return {
    ...pose,
    hip: flip(pose.hip, 0),
    pel: flip(pose.pel, 1, 2),
    sp: flip(pose.sp, 1, 2),
    hd: flip(pose.hd, 1, 2),
    L: pose.R,
    R: pose.L,
    lw: pose.rw,
    rw: pose.lw,
    lf: pose.rf,
    rf: pose.lf,
    lc: pose.rc,
    rc: pose.lc,
    ll: pose.rl,
    rl: pose.ll,
    la: pose.ra,
    ra: pose.la
  };
}
function keyframedClip(name, duration, keys, options2 = {}) {
  for (let index = 1; index < keys.length; index++) {
    if (keys[index].t <= keys[index - 1].t) {
      throw new Error(`clip ${name}: keys out of order at ${keys[index].t}`);
    }
  }
  return lazyClip(name, duration, options2, () => compileKeyframes(duration, keys, options2));
}
function compileKeyframes(duration, keys, options2) {
  const closeLoop = !!options2.loop && keys[keys.length - 1].t < duration;
  if (closeLoop) {
    keys = [...keys, {
      t: duration,
      pose: {},
      ease: keys[0].ease
    }];
  }
  const count = keys.length;
  const times = new Float64Array(count);
  const values = new Float64Array(count * poseSize);
  const incoming = new Float64Array(count * poseSize);
  const outgoing = new Float64Array(count * poseSize);
  const pose = makePose(options2.base ?? {});
  for (let index = 0; index < count; index++) {
    times[index] = keys[index].t;
    applyPose(pose, keys[index].pose);
    values.set(closeLoop && index === count - 1 ? values.subarray(0, poseSize) : pose, index * poseSize);
  }
  for (let index2 = 0; index2 < poseSize; index2++) {
    for (let index3 = 0; index3 < count; index3++) {
      const value = index3 * poseSize + index2;
      const value2 = index3 > 0 || !!options2.loop;
      const value3 = index3 < count - 1 || !!options2.loop;
      const value4 = index3 > 0 ? index3 - 1 : count - 2;
      const value5 = index3 < count - 1 ? index3 + 1 : 1;
      const value6 = index3 > 0 ? times[index3] - times[index3 - 1] : times[count - 1] - times[count - 2];
      const value7 = index3 < count - 1 ? times[index3 + 1] - times[index3] : times[1] - times[0];
      const value8 = value2 ? ((index3 > 0 ? values[value] : values[(count - 1) * poseSize + index2]) - values[value4 * poseSize + index2]) / value6 : 0;
      const value9 = value3 ? (values[value5 * poseSize + index2] - (index3 < count - 1 ? values[value] : values[index2])) / value7 : 0;
      let result = 0;
      if (value2 && value3) {
        if (value8 * value9 > 0) {
          const value10 = 2 * value7 + value6;
          const value11 = value7 + 2 * value6;
          result = (value10 + value11) / (value10 / value8 + value11 / value9);
        }
      } else {
        result = value3 ? value9 : 0;
      }
      const [easingSlope, easingSlope2] = easingSlopes[keys[index3].ease];
      incoming[value] = easingSlope === undefined ? result : easingSlope * value8;
      outgoing[value] = easingSlope2 === undefined ? result : easingSlope2 * value9;
    }
  }
  const mean = new Float64Array(poseSize);
  const span = new Float64Array(poseSize);
  const value12 = times[count - 1] - times[0];
  for (let index4 = 0; index4 < poseSize; index4++) {
    let value13 = values[index4];
    let value14 = values[index4];
    if (value12 <= 0) {
      mean[index4] = values[index4];
    }
    for (let index5 = 1; index5 < count; index5++) {
      const value15 = values[index5 * poseSize + index4];
      value13 = Math.min(value13, value15);
      value14 = Math.max(value14, value15);
      mean[index4] += (value15 + values[(index5 - 1) * poseSize + index4]) / 2 * ((times[index5] - times[index5 - 1]) / value12);
    }
    span[index4] = value14 - value13;
  }
  return {
    mean,
    span,
    times,
    val: values,
    inn: incoming,
    out: outgoing
  };
}
function sampleKeyframes(clip, seconds, pose, lag = 1) {
  const {
    times,
    val: values,
    inn: incoming,
    out: outgoing
  } = clip;
  const last = times.length - 1;
  for (let index = 0; index < channelsByDelay.length; index++) {
    const values2 = channelsByDelay[index];
    let result = seconds - lagSeconds[index] * clip.lag * lag;
    if (clip.loop) {
      result %= clip.dur;
      if (result < 0) {
        result += clip.dur;
      }
    }
    let result2 = 0;
    for (; result2 < last && result >= times[result2 + 1];) {
      result2++;
    }
    if (result2 >= last || result <= times[0]) {
      const value = (result2 >= last ? last : 0) * poseSize;
      for (let index2 = 0; index2 < values2.length; index2++) {
        pose[values2[index2]] = values[value + values2[index2]];
      }
      continue;
    }
    const value2 = times[result2 + 1] - times[result2];
    const value3 = motionUnit((result - times[result2]) / value2);
    const value4 = value3 * value3;
    const value5 = value4 * value3;
    const value6 = 3 * value4 - 2 * value5;
    const value7 = 1 - value6;
    const value8 = (value5 - 2 * value4 + value3) * value2;
    const value9 = (value5 - value4) * value2;
    const value10 = result2 * poseSize;
    const value11 = value10 + poseSize;
    for (let index3 = 0; index3 < values2.length; index3++) {
      const value12 = values2[index3];
      pose[value12] = value7 * values[value10 + value12] + value8 * outgoing[value10 + value12] + value6 * values[value11 + value12] + value9 * incoming[value11 + value12];
    }
  }
}
// Map the first 36 recorded channels to full pose offsets in order, with 12 central channels, seven per arm and five per leg.
const recordedPoseChannels = [...Array.from({
  length: 12
}, (first, second) => second), ...[leftArm, rightArm].flatMap(value => [shoulderPitch, shoulderSpread, shoulderTwist, elbowBend, wristPitch, wristYaw, wristRoll].map(item => value + item)), ...[leftLeg, rightLeg].flatMap(value => [thighPitch, thighSpread, thighTwist, kneeBend, anklePitch].map(item => value + item))];
const footOffset = recordedPoseChannels.length;
const footChannels = 5;
const footSideways = 0;
const footForward = 1;
const footHeight = 2;
const footYaw = 3;
const footPitch = 4;
const rootVelocity = footOffset + 2 * footChannels;
const recordedChannels = rootVelocity + 3;
const captureHz = 30;
const contactTicksPerFrame = 4;
// After unpacking the deltas, scale each reconstructed integer by 0.04 for hip translation, 0.16 for other pose channels, 0.05 for foot positions, 0.2 for foot yaw, 0.25 for foot pitch or 1 for root velocities.
const channelPrecision = Array.from({
  length: recordedChannels
}, (first, second) => {
  if (second < 3) {
    return .04;
  }
  if (second < footOffset) {
    return .16;
  }
  if (second < rootVelocity) {
    const value = (second - footOffset) % footChannels;
    if (value === footYaw) {
      return .2;
    }
    if (value === footPitch) {
      return .25;
    }
    return .05;
  }
  return 1;
});
function decodeChannels(nibble, cursor, frames, samples) {
  for (let index = 0; index < recordedChannels; index++) {
    const value = channelPrecision[index];
    let result = 0;
    let result2 = 0;
    for (let index2 = 0; index2 < frames; index2++) {
      let result3 = nibble(cursor++);
      if (result3 === 15) {
        result3 = (nibble(cursor) << 12 | nibble(cursor + 1) << 8 | nibble(cursor + 2) << 4 | nibble(cursor + 3)) - 32768;
        cursor += 4;
      } else {
        result3 -= 7;
      }
      const value2 = (index2 > 1 ? 2 * result - result2 : result) + result3;
      result2 = result;
      result = value2;
      samples[index2 * recordedChannels + index] = value2 * value;
    }
  }
  return cursor;
}
const runSources = [["102_10", 30, 13], ["127_08", 27, 11], ["16_46", 29, 14], ["102_06", 31, 12], ["128_02", 26, 10], ["127_07", 29, 13], ["16_45", 27, 11]];
const runTargets = [{
  v: 6.1,
  dur: 8.4 / 15,
  on: .232,
  high: .8
}, {
  v: 8.1,
  dur: 7 / 15,
  on: .218,
  high: 1
}];
const runCycles = 5;
const runVariations = 2;
const runFadeStart = .4;
const runFadeEnd = .5;
const cycleSamples = 48;
const cycleSmoothing = 6;
// Find strides between successive contacts of the same foot in quarter-frame data, reject overlapping foot plants, flag foot 1 starts for mirroring and sort by descending pace.
function findStrides(clip) {
  const strides = [];
  const contacts = clip.falls;
  for (let index = 0; index < contacts.length; index += 3) {
    let result = index + 3;
    let result2 = -1;
    for (; result < contacts.length && contacts[result] !== contacts[index]; result += 3) {
      result2 = result;
    }
    if (result >= contacts.length || result2 < 0) {
      continue;
    }
    const from = contacts[index + 1] / contactTicksPerFrame;
    const to = contacts[result + 1] / contactTicksPerFrame;
    const apply = value => (value / contactTicksPerFrame - from) / (to - from);
    if (from < .4 || to > clip.n - 1 || apply(contacts[result2 + 2]) > .98 || apply(contacts[index + 2]) > apply(contacts[result2 + 1])) {
      continue;
    }
    let pace = 0;
    for (let index2 = Math.floor(from); index2 < to; index2++) {
      pace += motionPace(clip, index2) / Math.ceil(to - from);
    }
    strides.push({
      from,
      to,
      mirror: contacts[index] === 1,
      off: apply(contacts[index + 2]),
      other: apply(contacts[result2 + 1]),
      gone: apply(contacts[result2 + 2]),
      pace
    });
  }
  return strides.sort((left, right) => right.pace - left.pace);
}
// Map the target cycle’s contact and lift-off phases to the recorded stride with cubic Hermite interpolation, advancing both sets of phase knots by one per cycle.
function phaseWarp(times, phases) {
  const count = times.length;
  const timeAt = value => times[(value % count + count) % count] + Math.floor(value / count);
  const phaseAt = value => phases[(value % count + count) % count] + Math.floor(value / count);
  const slope = value => (phaseAt(value + 1) - phaseAt(value)) / (timeAt(value + 1) - timeAt(value));
  const tangent = value => {
    const value2 = slope(value - 1);
    const value3 = slope(value);
    const value4 = timeAt(value) - timeAt(value - 1);
    const value5 = timeAt(value + 1) - timeAt(value);
    const value6 = 2 * value5 + value4;
    const value7 = value5 + 2 * value4;
    return (value6 + value7) / (value6 / value2 + value7 / value3);
  };
  return value => {
    let result = Math.floor(value) * count;
    for (; timeAt(result + 1) <= value;) {
      result++;
    }
    const value2 = timeAt(result + 1) - timeAt(result);
    const ratio = (value - timeAt(result)) / value2;
    const value3 = ratio * ratio;
    const value4 = value3 * ratio;
    return (2 * value4 - 3 * value3 + 1) * phaseAt(result) + (value4 - 2 * value3 + ratio) * value2 * tangent(result) + (3 * value3 - 2 * value4) * phaseAt(result + 1) + (value4 - value3) * value2 * tangent(result + 1);
  };
}
// Resample a stride into 48 phases, remove end-to-start drift, smooth pose channels with six harmonics and adjust foot travel and lift for the target run speed.
function buildRunCycle(clip, stride, target, travel, lift) {
  const cycle = new Float64Array(cycleSamples * recordedChannels);
  const span = stride.to - stride.from;
  const startPose = new Float64Array(recordedChannels);
  const endPose = new Float64Array(recordedChannels);
  const velocity = new Float64Array(recordedChannels);
  const warp = phaseWarp([0, target.on, .5, .5 + target.on], [0, stride.off, stride.other, stride.gone]);
  sampleMotionFrame(clip, stride.from, stride.mirror, startPose, velocity);
  sampleMotionFrame(clip, stride.to, stride.mirror, endPose, velocity);
  const drift = endPose.map((item, index14) => item - startPose[index14]);
  for (let index = 0; index < cycleSamples; index++) {
    const value = warp(index / cycleSamples);
    sampleMotionFrame(clip, stride.from + value * span, stride.mirror, startPose, velocity);
    for (let index2 = 0; index2 < rootVelocity; index2++) {
      cycle[index * recordedChannels + index2] = startPose[index2] - drift[index2] * (value - .5);
    }
  }
  const smoothedChannel = new Float64Array(cycleSamples);
  for (let index3 = 0; index3 < footOffset; index3++) {
    let result = 0;
    for (let index4 = 0; index4 < cycleSamples; index4++) {
      result += cycle[index4 * recordedChannels + index3] / cycleSamples;
    }
    smoothedChannel.fill(result);
    for (let index5 = 1; index5 <= cycleSmoothing; index5++) {
      let result2 = 0;
      let result3 = 0;
      for (let index6 = 0; index6 < cycleSamples; index6++) {
        const ratio = 2 * Math.PI * index5 * index6 / cycleSamples;
        result2 += cycle[index6 * recordedChannels + index3] * Math.cos(ratio) * 2 / cycleSamples;
        result3 += cycle[index6 * recordedChannels + index3] * Math.sin(ratio) * 2 / cycleSamples;
      }
      for (let index7 = 0; index7 < cycleSamples; index7++) {
        const ratio2 = 2 * Math.PI * index5 * index7 / cycleSamples;
        smoothedChannel[index7] += result2 * Math.cos(ratio2) + result3 * Math.sin(ratio2);
      }
    }
    for (let index8 = 0; index8 < cycleSamples; index8++) {
      cycle[index8 * recordedChannels + index3] = index3 === hipY ? result + (smoothedChannel[index8] - result) * .62 : smoothedChannel[index8];
    }
  }
  const cycleDistance = target.v * unitsPerMeter * target.dur;
  const stanceDistance = cycleDistance * target.on;
  for (let index9 = 0; index9 < 2; index9++) {
    const value2 = footOffset + index9 * footChannels;
    const value3 = index9 * .5;
    const apply = (first, second) => {
      const value21 = (first % 1 + 1) % 1 * cycleSamples;
      const rounded = Math.floor(value21);
      const value22 = value21 - rounded;
      const value23 = cycle[rounded % cycleSamples * recordedChannels + value2 + second];
      const value24 = cycle[(rounded + 1) % cycleSamples * recordedChannels + value2 + second];
      return value23 + (value24 - value23) * value22;
    };
    const value4 = apply(value3 + .01, footForward);
    const value5 = apply(value3 + target.on, footForward);
    const value6 = stanceDistance * motionClamp(value4 / Math.max(1, value4 - value5), .38, .46);
    const ratio3 = (apply(value3 + target.on * .3, footSideways) + apply(value3 + target.on * .7, footSideways)) / 2;
    const ratio4 = (apply(value3 + target.on * .3, footYaw) + apply(value3 + target.on * .7, footYaw)) / 2;
    const value7 = index9 ? -1 : 1;
    const value8 = value7 * motionClamp(value7 * ratio4, -2, 7);
    let result4 = 0;
    for (let index10 = 0; index10 < cycleSamples; index10++) {
      result4 = Math.max(result4, cycle[index10 * recordedChannels + value2 + footHeight]);
    }
    const value9 = motionClamp(travel * target.high / Math.max(1, result4), 1, 2.4);
    const value10 = .02;
    const value11 = 1 - target.on;
    const apply2 = (value21, value22, value23, value24, value25) => [value22 - apply(value24, value21), (value23 - (apply(value24 + value25 * value10, value21) - apply(value24, value21)) / (value25 * value10)) * value11];
    const value12 = apply2(footForward, value6 - stanceDistance, -cycleDistance, value3 + target.on, 1);
    const value13 = apply2(footForward, value6, -cycleDistance, value3, -1);
    const value14 = apply2(footSideways, ratio3, 0, value3 + target.on, 1);
    const value15 = apply2(footSideways, ratio3, 0, value3, -1);
    const value16 = apply2(footYaw, value8, 0, value3 + target.on, 1);
    const value17 = apply2(footYaw, value8, 0, value3, -1);
    const apply3 = (x, y, z) => {
      const minValue = Math.min(1, x / runFadeStart);
      const minValue2 = Math.min(1, (1 - x) / runFadeEnd);
      return (1 - minValue) * (1 - minValue) * ((1 + 2 * minValue) * y[0] + minValue * runFadeStart * y[1]) + (1 - minValue2) * (1 - minValue2) * ((1 + 2 * minValue2) * z[0] - minValue2 * runFadeEnd * z[1]);
    };
    const float64Array = new Float64Array(cycleSamples);
    const float64Array2 = new Float64Array(cycleSamples);
    const float64Array3 = new Float64Array(cycleSamples);
    const float64Array4 = new Float64Array(cycleSamples);
    const float64Array5 = new Float64Array(cycleSamples);
    for (let index11 = 0; index11 < cycleSamples; index11++) {
      const value18 = ((index11 / cycleSamples - value3) % 1 + 1) % 1;
      const ratio5 = index11 / cycleSamples;
      if (value18 < target.on) {
        float64Array[index11] = value6 - cycleDistance * value18;
        float64Array2[index11] = ratio3;
        float64Array3[index11] = value8;
        float64Array4[index11] = 0;
        float64Array5[index11] = Math.max(-6, apply(ratio5, footPitch));
        continue;
      }
      const ratio6 = (value18 - target.on) / value11;
      float64Array[index11] = apply(ratio5, footForward) + apply3(ratio6, value12, value13);
      float64Array2[index11] = apply(ratio5, footSideways) + apply3(ratio6, value14, value15);
      float64Array3[index11] = apply(ratio5, footYaw) + apply3(ratio6, value16, value17);
      const value19 = (value9 - 1) * motionSmoothstep(0, .35, ratio6) * motionSmoothstep(.95, .55, ratio6);
      float64Array4[index11] = Math.hypot(Math.max(0, apply(ratio5, footHeight)) * (1 + value19), lift * target.high * motionSmoothstep(.42, .62, ratio6) * motionSmoothstep(1, .66, ratio6));
      float64Array5[index11] = apply(ratio5, footPitch) + 24 * value19;
    }
    for (let index12 = 0; index12 < cycleSamples; index12++) {
      const value20 = index12 * recordedChannels + value2;
      cycle[value20 + footForward] = float64Array[index12];
      cycle[value20 + footSideways] = float64Array2[index12];
      cycle[value20 + footYaw] = float64Array3[index12];
      cycle[value20 + footHeight] = float64Array4[index12];
      cycle[value20 + footPitch] = float64Array5[index12];
    }
  }
  for (let index13 = 0; index13 < cycleSamples; index13++) {
    cycle[index13 * recordedChannels + rootVelocity] = target.v * unitsPerMeter;
  }
  return cycle;
}
// Wrap the phase and all four neighboring indices around the 48-sample cycle, then add the weighted Catmull–Rom result to the destination frame.
function sampleRunCycle(out, offset, cycle, phase, weight) {
  const frame = (phase - Math.floor(phase)) * cycleSamples;
  const index = Math.floor(frame);
  const t = frame - index;
  const at = value => (index + value + cycleSamples) % cycleSamples * recordedChannels;
  const previous = at(-1);
  const current = at(0);
  const next = at(1);
  const following = at(2);
  const squared = t * t;
  const cubed = squared * t;
  const w0 = -.5 * cubed + squared - .5 * t;
  const w1 = 1.5 * cubed - 2.5 * squared + 1;
  const w2 = -1.5 * cubed + 2 * squared + .5 * t;
  const w3 = .5 * cubed - .5 * squared;
  for (let index2 = 0; index2 < recordedChannels; index2++) {
    out[offset + index2] += weight * (w0 * cycle[previous + index2] + w1 * cycle[current + index2] + w2 * cycle[next + index2] + w3 * cycle[following + index2]);
  }
}
// Use the fastest one or two eligible strides per source clip to generate seven cycles per run profile, with alternating footfalls and a loop spanning the middle five cycles.
function* generateRunClips(findClip) {
  for (const [runSource, runSource2, runSource3] of runSources) {
    const clip = findClip(runSource);
    const values = clip ? findStrides(clip) : [];
    if (!(!clip || !values.length)) {
      for (const runTarget of runTargets) {
        const runCycle = buildRunCycle(clip, values[0], runTarget, runSource2, runSource3);
        const value = values[1] ? buildRunCycle(clip, values[1], runTarget, runSource2, runSource3) : runCycle;
        const value2 = runTarget.dur * captureHz;
        const value3 = Math.round((runCycles + 2) * value2) + 1;
        const float32Array = new Float32Array(value3 * recordedChannels);
        const falls = [];
        for (let index = 0; index < value3; index++) {
          const ratio = index / value2;
          const value4 = .5 - .5 * Math.cos(2 * Math.PI * runVariations * (ratio - 1) / runCycles);
          sampleRunCycle(float32Array, index * recordedChannels, runCycle, ratio, 1 - value4);
          sampleRunCycle(float32Array, index * recordedChannels, value, ratio, value4);
        }
        for (let index2 = 0; index2 < runCycles + 2; index2++) {
          falls.push(0, index2 * value2 * contactTicksPerFrame, (index2 + runTarget.on) * value2 * contactTicksPerFrame, 1, (index2 + .5) * value2 * contactTicksPerFrame, (index2 + .5 + runTarget.on) * value2 * contactTicksPerFrame);
        }
        yield {
          card: {
            id: `${runSource}+${runTarget.v}`,
            kind: "run",
            n: value3,
            at: 0,
            falls
          },
          x: float32Array,
          loop: [value2, value2 * (runCycles + 1)]
        };
      }
    }
  }
}
const unitsPerMeter = 54.2;
const futureSeconds = [.15, .3, .5];
const velocityFeatures = 0;
const headingFeatures = 8;
const footVelocityFeatures = 11;
const footLiftFeatures = 15;
const hipSpeedFeature = 17;
const footPositionFeatures = 18;
const footHeightFeatures = 22;
const hipHeightFeature = 24;
const leanFeature = 25;
const twistFeature = 26;
const plantFeatures = 27;
const toeFeatures = 29;
const featureCount = 31;
const featureWeights = [.3, .34, .32, .36, .3, .34, .2, .22, .6, .5, .35, .12, .12, .12, .12, .1, .1, .15, 2.3, 2.3, 2.3, 2.3, 2.2, 2.2, 3, .7, .35, .65, .65, .7, .7];
const mirrorRecordIndex = new Int32Array(recordedChannels);
const mirrorRecordSign = new Float64Array(recordedChannels).fill(1);
{
  const lookup = new Map(recordedPoseChannels.map((item28, index16) => [item28, index16]));
  const value3 = new Float64Array(poseSize).fill(1);
  const float64Array = new Float64Array(poseSize);
  mirrorPose(float64Array, value3);
  recordedPoseChannels.forEach((item28, index16) => {
    mirrorRecordIndex[index16] = lookup.get(mirrorChannels[item28]);
    mirrorRecordSign[index16] = float64Array[item28];
  });
  for (let index5 = 0; index5 < 2 * footChannels; index5++) {
    mirrorRecordIndex[footOffset + index5] = footOffset + (index5 + footChannels) % (2 * footChannels);
    if (index5 % footChannels === footSideways || index5 % footChannels === footYaw) {
      mirrorRecordSign[footOffset + index5] = -1;
    }
  }
  for (let index6 = 0; index6 < 3; index6++) {
    mirrorRecordIndex[rootVelocity + index6] = rootVelocity + index6;
    if (index6) {
      mirrorRecordSign[rootVelocity + index6] = -1;
    }
  }
}
// Clamp the frame position and use four Catmull–Rom samples to write all 49 values and their derivatives per second at 30 Hz, applying the same mirror permutation and signs to both outputs.
function sampleMotionFrame(clip, frame, mirror, pose, velocity) {
  const last = clip.n - 1;
  const index = Math.min(last - 1, Math.max(0, Math.floor(frame)));
  const t = motionUnit(frame - index);
  const samples = clip.x;
  const previous = Math.max(0, index - 1) * recordedChannels;
  const current = index * recordedChannels;
  const next = (index + 1) * recordedChannels;
  const following = Math.min(last, index + 2) * recordedChannels;
  const squared = t * t;
  const cubed = squared * t;
  const w0 = -.5 * cubed + squared - .5 * t;
  const w1 = 1.5 * cubed - 2.5 * squared + 1;
  const w2 = -1.5 * cubed + 2 * squared + .5 * t;
  const w3 = .5 * cubed - .5 * squared;
  const d0 = -1.5 * squared + 2 * t - .5;
  const d1 = 4.5 * squared - 5 * t;
  const d2 = -4.5 * squared + 4 * t + .5;
  const d3 = 1.5 * squared - t;
  for (let index2 = 0; index2 < recordedChannels; index2++) {
    const value = mirror ? mirrorRecordIndex[index2] : index2;
    const value2 = mirror ? mirrorRecordSign[index2] : 1;
    pose[index2] = value2 * (w0 * samples[previous + value] + w1 * samples[current + value] + w2 * samples[next + value] + w3 * samples[following + value]);
    velocity[index2] = value2 * captureHz * (d0 * samples[previous + value] + d1 * samples[current + value] + d2 * samples[next + value] + d3 * samples[following + value]);
  }
}
// Clamp recorded foot pitch to the range from −30 to 75 degrees before converting it to radians for motion matching.
const convertFootPitchToRadians = angle => Math.max(-30, Math.min(75, angle)) * Math.PI / 180;
const motionPace = (clip, frame) => {
  const offset = Math.min(clip.n - 1, Math.floor(frame)) * recordedChannels + rootVelocity;
  const lookahead = Math.min(clip.n - 1, Math.floor(frame) + 4) * recordedChannels + rootVelocity;
  return (Math.hypot(clip.x[offset], clip.x[offset + 1]) + Math.hypot(clip.x[lookahead], clip.x[lookahead + 1])) / (2 * unitsPerMeter);
};
const channelVelocity = (clip, frame, channel) => {
  const before = Math.max(0, frame - 1);
  const after = Math.min(clip.n - 1, frame + 1);
  return (clip.x[after * recordedChannels + channel] - clip.x[before * recordedChannels + channel]) * captureHz / Math.max(1, after - before);
};
// Write 31 weighted motion matching features from body pose, foot motion, contacts and the recorded trajectory, sampling velocity and relative yaw up to 0.15, 0.3 and 0.5 seconds ahead.
function writeMotionMatchDescriptor(clip, frame, out, offset) {
  const {
    x: samples
  } = clip;
  const base = frame * recordedChannels;
  const yawRate = samples[base + rootVelocity + 2] * Math.PI / 180;
  const features = new Float64Array(featureCount);
  for (let index = 0; index < 2; index++) {
    const value = footOffset + index * footChannels;
    const sample = samples[base + value + footSideways];
    const sample2 = samples[base + value + footForward];
    features[footPositionFeatures + index * 2] = sample / unitsPerMeter;
    features[footPositionFeatures + index * 2 + 1] = sample2 / unitsPerMeter;
    features[footHeightFeatures + index] = samples[base + value + footHeight] / unitsPerMeter;
    features[footVelocityFeatures + index * 2] = (channelVelocity(clip, frame, value + footSideways) + samples[base + rootVelocity + 1] + yawRate * sample2) / unitsPerMeter;
    features[footVelocityFeatures + index * 2 + 1] = (channelVelocity(clip, frame, value + footForward) + samples[base + rootVelocity] - yawRate * sample) / unitsPerMeter;
    features[footLiftFeatures + index] = channelVelocity(clip, frame, value + footHeight) / unitsPerMeter;
  }
  features[hipHeightFeature] = samples[base + hipY] / unitsPerMeter;
  features[hipSpeedFeature] = channelVelocity(clip, frame, hipY) / unitsPerMeter;
  features[leanFeature] = (samples[base + pelvisPitch] + samples[base + spinePitch]) * Math.PI / 180;
  features[twistFeature] = samples[base + pelvisYaw] * Math.PI / 180;
  features[velocityFeatures] = samples[base + rootVelocity] / unitsPerMeter;
  features[velocityFeatures + 1] = samples[base + rootVelocity + 1] / unitsPerMeter;
  for (let index2 = 0; index2 < futureSeconds.length; index2++) {
    const minValue = Math.min(clip.n - 1.001, frame + futureSeconds[index2] * captureHz);
    const rounded = Math.floor(minValue);
    const value2 = minValue - rounded;
    const apply = value7 => samples[rounded * recordedChannels + value7] + (samples[(rounded + 1) * recordedChannels + value7] - samples[rounded * recordedChannels + value7]) * value2;
    const value3 = clip.yaw[rounded] + (clip.yaw[rounded + 1] - clip.yaw[rounded]) * value2 - clip.yaw[frame];
    const cosine = Math.cos(value3);
    const sine = Math.sin(value3);
    const value4 = apply(rootVelocity);
    const value5 = apply(rootVelocity + 1);
    features[velocityFeatures + 2 + index2 * 2] = (value4 * cosine - value5 * sine) / unitsPerMeter;
    features[velocityFeatures + 3 + index2 * 2] = (value4 * sine + value5 * cosine) / unitsPerMeter;
    features[headingFeatures + index2] = value3;
  }
  for (let index3 = 0; index3 < 2; index3++) {
    const value6 = clip.next[frame * 2 + index3];
    features[plantFeatures + index3] = value6 >= 0 && frame * contactTicksPerFrame >= clip.falls[value6 + 1] ? 1 : 0;
    features[toeFeatures + index3] = convertFootPitchToRadians(samples[base + footOffset + index3 * footChannels + footPitch]);
  }
  for (let index4 = 0; index4 < featureCount; index4++) {
    out[offset + index4] = features[index4] * featureWeights[index4];
  }
}

export { addChannel, anklePitch, ankleRoll, appendRotation, applyPose, approachDirection, armChannels, basisQuaternion, blendDirections, blendPose, blendQuaternion, blendYaw, captureHz, claviclePitch, clavicleRoll, contactTicksPerFrame, copyQuaternion, dampingFactor, decaySpring, decodeChannels, elbowBend, featureCount, featureWeights, fingerCurl, followAxis, followPoint, footChannels, footForward, footHeight, footHeightFeatures, footLiftFeatures, footOffset, footPitch, footPositionFeatures, footSideways, footVelocityFeatures, footYaw, freeWeight, futureSeconds, generateRunClips, headPitch, headRoll, headYaw, headingFeatures, hipHeightFeature, hipSpeedFeature, hipX, hipY, hipZ, inverseRotateVector, keyframe, keyframedClip, kneeBend, lazyClip, leanFeature, leftArm, leftLeg, legChannels, lookWeight, makePose, makePoseMask, mirrorChannels, mirrorPose, mirroredKeys, motionClamp, motionLerp, motionPace, motionSmoothstep, motionUnit, multiplyQuaternion, normalizeQuaternion, pelvisPitch, pelvisRoll, pelvisYaw, plantFeatures, poseSize, prependRotation, radiansPerTurn, recordedChannels, recordedPoseChannels, relativeQuaternion, rightArm, rightLeg, rootVelocity, rotateLocalX, rotateLocalY, rotateLocalZ, rotateVector, rotationDelta, sampleKeyframes, sampleMotionFrame, shoulderPitch, shoulderSpread, shoulderTwist, signedAngle, smoothMax, spinePitch, spineRoll, spineYaw, thighPitch, thighSpread, thighTwist, thumbCurl, toDegrees, toRadians, toeFeatures, twistFeature, unchangedChannel, unitsPerMeter, velocityFeatures, wristPitch, wristRoll, wristYaw, writeMotionMatchDescriptor, writeQuaternion }
