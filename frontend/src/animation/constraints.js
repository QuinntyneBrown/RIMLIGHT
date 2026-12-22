// Pose constraints and hand placement. See issues 070.

import { boneIndex, boneOrder, boneParents, chestBone, hipsBone, neckBone, palmBallOffset, spineBone } from '../athletes/rig.js'
import { anklePitch, ankleRoll, appendRotation, basisQuaternion, blendDirections, blendQuaternion, claviclePitch, clavicleRoll, copyQuaternion, elbowBend, fingerCurl, followAxis, followPoint, headPitch, headRoll, headYaw, hipX, hipY, hipZ, inverseRotateVector, kneeBend, leftArm, leftLeg, lookWeight, motionClamp, motionLerp, motionSmoothstep, motionUnit, multiplyQuaternion, normalizeQuaternion, pelvisPitch, pelvisRoll, pelvisYaw, prependRotation, relativeQuaternion, rightArm, rightLeg, rotateLocalX, rotateLocalY, rotateLocalZ, rotateVector, rotationDelta, shoulderPitch, shoulderSpread, shoulderTwist, signedAngle, smoothMax, spinePitch, spineRoll, spineYaw, thighPitch, thighSpread, thighTwist, thumbCurl, toRadians, wristPitch, wristRoll, wristYaw, writeQuaternion } from '../motion/decoder.js'
import { smoothPoseChannel, smoothPoseVector } from './inertia.js'
import { ballRadius } from '../catalog/rules.js'

const headBone = 4;
const clavicleBones = [boneIndex.clavL, boneIndex.clavR];
const thighBones = [boneIndex.thighL, boneIndex.thighR];
const armChannelOffsets = [leftArm, rightArm];
const legChannelOffsets = [leftLeg, rightLeg];
const boneParentIndices = Int32Array.from(boneOrder.map(item => boneParents[item] ? boneIndex[boneParents[item]] : -1));
const jointCount = boneOrder.length;
const handChain = [boneIndex.handR, boneIndex.foreR, boneIndex.armR, neckBone, boneIndex.armL, boneIndex.foreL, boneIndex.handL];
const gripOffsetScratch = new Float64Array(3);
const napeScale = [1.2, 1.5, .8];
const neckBraking = 45;
const neckSpeedLimit = 9;
const newLimbTarget = () => ({
  x: 0,
  y: 0,
  z: 0,
  q: new Float64Array([0, 0, 0, 1]),
  px: 0,
  py: 0,
  pz: 1
});
const twoBoneSolution = {
  ex: 0,
  ey: 0,
  ez: 0,
  wx: 0,
  wy: 0,
  wz: 0,
  ux: 0,
  uy: 0,
  uz: 0,
  dx: 0,
  dy: 0,
  dz: 0,
  k: 0
};
const kneeFlexionLimit = Math.cos(28 * toRadians) * 2;
function solveTwoBone(originX, originY, originZ, targetX, targetY, targetZ, upperLength, lowerLength, poleX, poleY, poleZ, bendLimit) {
  let result = targetX - originX;
  let result2 = targetY - originY;
  let result3 = targetZ - originZ;
  let magnitude = Math.sqrt(result * result + result2 * result2 + result3 * result3);
  if (magnitude < 1e-5) {
    result2 = -1e-5;
    magnitude = 1e-5;
  }
  result /= magnitude;
  result2 /= magnitude;
  result3 /= magnitude;
  const value = (upperLength + lowerLength) * .9985;
  const value2 = (upperLength + lowerLength) * bendLimit;
  if (magnitude > value2) {
    magnitude = value - (value - value2) * Math.exp(-(magnitude - value2) / (value - value2));
  }
  const magnitude2 = Math.sqrt(upperLength * upperLength + lowerLength * lowerLength - upperLength * lowerLength * kneeFlexionLimit);
  magnitude = smoothMax(magnitude, magnitude2, magnitude2 * .3);
  let result4 = poleX * result + poleY * result2 + poleZ * result3;
  poleX -= result4 * result;
  poleY -= result4 * result2;
  poleZ -= result4 * result3;
  let magnitude3 = Math.sqrt(poleX * poleX + poleY * poleY + poleZ * poleZ);
  if (magnitude3 < 1e-4) {
    poleX = 0;
    poleY = 0;
    poleZ = 1;
    result4 = result3;
    poleX -= result4 * result;
    poleY -= result4 * result2;
    poleZ -= result4 * result3;
    magnitude3 = Math.sqrt(poleX * poleX + poleY * poleY + poleZ * poleZ) || 1;
  }
  poleX /= magnitude3;
  poleY /= magnitude3;
  poleZ /= magnitude3;
  const value3 = motionClamp((upperLength * upperLength + magnitude * magnitude - lowerLength * lowerLength) / (2 * upperLength * magnitude), -1, 1);
  const value4 = upperLength * value3;
  const value5 = upperLength * Math.sqrt(1 - value3 * value3);
  twoBoneSolution.ex = originX + result * value4 + poleX * value5;
  twoBoneSolution.ey = originY + result2 * value4 + poleY * value5;
  twoBoneSolution.ez = originZ + result3 * value4 + poleZ * value5;
  twoBoneSolution.wx = originX + result * magnitude;
  twoBoneSolution.wy = originY + result2 * magnitude;
  twoBoneSolution.wz = originZ + result3 * magnitude;
  twoBoneSolution.ux = poleX;
  twoBoneSolution.uy = poleY;
  twoBoneSolution.uz = poleZ;
  twoBoneSolution.dx = result;
  twoBoneSolution.dy = result2;
  twoBoneSolution.dz = result3;
  twoBoneSolution.k = value5;
}
function liftElbowAbove(floor, previousPole, offset = 0) {
  if (twoBoneSolution.ey >= floor || twoBoneSolution.k < 1e-4) {
    return false;
  }
  const {
    ux,
    uy,
    uz,
    dx,
    dy,
    dz,
    k: twoBoneSolution2
  } = twoBoneSolution;
  const value = dy * uz - dz * uy;
  const value2 = dz * ux - dx * uz;
  const value3 = dx * uy - dy * ux;
  const distance = Math.hypot(uy, value2);
  const angle = Math.atan2(value2, uy);
  const ratio = (floor - (twoBoneSolution.ey - twoBoneSolution2 * uy)) / (twoBoneSolution2 * (distance || 1e-6));
  let angle2 = angle;
  if (ratio < 1) {
    const value4 = Math.acos(Math.max(-1, ratio));
    const value5 = signedAngle(angle - value4);
    const value6 = signedAngle(angle + value4);
    const value7 = previousPole ? Math.atan2(previousPole[offset] * value + previousPole[offset + 1] * value2 + previousPole[offset + 2] * value3, previousPole[offset] * ux + previousPole[offset + 1] * uy + previousPole[offset + 2] * uz) : 0;
    angle2 = Math.abs(signedAngle(value5 - value7)) < Math.abs(signedAngle(value6 - value7)) ? value5 : value6;
  }
  const cosine = Math.cos(angle2);
  const sine = Math.sin(angle2);
  twoBoneSolution.ux = ux * cosine + value * sine;
  twoBoneSolution.uy = uy * cosine + value2 * sine;
  twoBoneSolution.uz = uz * cosine + value3 * sine;
  twoBoneSolution.ex += (twoBoneSolution.ux - ux) * twoBoneSolution2;
  twoBoneSolution.ey += (twoBoneSolution.uy - uy) * twoBoneSolution2;
  twoBoneSolution.ez += (twoBoneSolution.uz - uz) * twoBoneSolution2;
  return true;
}
const upperArmPole = [-.256, -.512, .82];
const forearmPole = [.756, -.637, -.162];
const bodySegments = {
  head: [headBone, headBone],
  chest: [chestBone, chestBone],
  hips: [hipsBone, hipsBone],
  armL: [clavicleBones[0] + 1, chestBone],
  armR: [clavicleBones[1] + 1, chestBone],
  kneeL: [thighBones[0] + 1, thighBones[0]],
  kneeR: [thighBones[1] + 1, thighBones[1]]
};
const contactSegments = {
  head: "head",
  chest: "chest",
  hips: "hips",
  armL: "armR",
  armR: "armL",
  kneeL: "kneeR",
  kneeR: "kneeL"
};
const twistLimit = 58 * toRadians;
const twistRate = 60;
const armSnapRadius = .29;
const wristBlendRate = 24;
const legSnapScale = 1.25;
const kneeBlendRate = 20;
const maxBendAngle = 1.35;
const bendSpring = [250, 520];
const bendSpeed = [10, 22];
const massSpring = [420, 24, 600, 26];
const massStiffnessBoost = .6;
const velocityLimit = 14;
const skinSpring = [46, 5, 130];
const minimumSkinResponse = .4;
const vectorLength = (x, y, z) => {
  const magnitude = Math.sqrt(x * x + y * y + z * z);
  if (magnitude < .42) {
    return 1;
  }
  return (.7 - .28 * Math.exp((.42 - magnitude) / .28)) / magnitude;
};
const armSpring = [230, 20, 340, 22];
const elbowSpring = [26, 3, 90];
const elbowTurnRate = 10;
const carryDefault = 0;
const carryStrike = 1;
const carryGrip = 2;
const carryRecalled = 3;
const carryLay = 4;
const carryReach = 5;
const carryModeCount = 6;
const bladeSpring = [2600, 17];
const collisionMargin = .12;
const shirtThickness = {
  tank: .013,
  tee: .017,
  cutoff: .018,
  hoodie: .032,
  hoodie_sl: .018,
  crop: 0,
  longsleeve: .011,
  tank_over_tee: .014,
  track_jacket: .012,
  vest: .021,
  overalls: .014
};
class PoseSolver {
  constructor(rig, body, shirtType) {
    this.rig = rig;
    const dims = rig.dims;
    this.d = dims;
    this.palm = [1, -1].map(item28 => {
      const point = palmBallOffset(dims, item28);
      return new Float64Array([point.x, point.y, point.z]);
    });
    this.heelBack = dims.footLen * .27;
    this.legLen = dims.thigh + dims.shin;
    this.armLen = dims.upperArm + dims.foreArm;
    this.unit = dims.H / 100;
    this.rise = dims.hipsY / 54.2;
    this.thick = [dims.hipHalf * 1.05, dims.hipHalf * 1.15, dims.headH * .42];
    const height = body.height;
    const bulk = body.bulk;
    const value4 = (.06 + .032 * bulk) * height;
    const value5 = Math.max(0, shirtThickness[shirtType] - body.belly * .04) * height;
    this.egg.set([-.01 * height, 0, dims.hipHalf * 1.72, .07 * height, value4, dims.spine * .5, body.belly * .03 * height + value5 * .5, dims.hipHalf * 1.5 + .02 * bulk * height, .08 * height, value4 * (.95 + body.belly * .55) + value5 * .5, dims.neck * .42, body.chest * .008 * height, dims.shoulderHalf * .84, dims.neck * .74, value4 * (1.05 + body.chest * .12), dims.headH * .52, .008 * height, dims.headH * .42, dims.headH * .52, dims.headH * .48]);
    this.thighR = (.046 + .017 * bulk) * height;
    this.shinR = (.033 + .012 * bulk) * height;
    for (let index16 = 0; index16 < jointCount; index16++) {
      this.G[index16 * 4 + 3] = 1;
    }
  }
  d;
  G = new Float64Array(jointCount * 4);
  P = new Float64Array(jointCount * 3);
  hand = [newLimbTarget(), newLimbTarget()];
  foot = [newLimbTarget(), newLimbTarget()];
  toe = new Float64Array(2);
  palm;
  heelBack;
  legLen;
  armLen;
  unit;
  rise;
  floor = 0;
  was = new Float64Array(12);
  swivel = new Float64Array(4);
  bow = new Float64Array(6);
  left = new Float64Array(2);
  wrist = new Float64Array(6);
  wristV = new Float64Array(6);
  asked = new Float64Array(6);
  turned = new Float64Array(2);
  skull = new Float64Array(4);
  bid = new Float64Array(4);
  ribs = new Float64Array(4);
  skullV = new Float64Array(3);
  neck = new Float64Array(3);
  kept = new Float64Array(48);
  dt = -1;
  egg = new Float64Array(20);
  thighR;
  shinR;
  thick;
  t = new Float64Array(8);
  v = new Float64Array(6);
  rel = new Float64Array(6);
  l = new Float64Array(4);
  h2 = new Float64Array(3);
  own = new Float64Array(20);
  meant = new Float64Array(6);
  ahead = new Float64Array(3);
  q4 = new Float64Array(16);
  old = new Float64Array(26);
  begin(dt, fresh, turn, yaw) {
    this.dt = fresh ? -1 : dt;
    this.face = yaw;
    if (dt > 1e-4) {
      this.pictures++;
    }
    if (fresh || turn === 0) {
      return;
    }
    const skullV = this.skullV;
    const cosine = Math.cos(turn);
    const sine = Math.sin(turn);
    const value4 = skullV[0];
    skullV[0] = value4 * cosine - skullV[2] * sine;
    skullV[2] = value4 * sine + skullV[2] * cosine;
    prependRotation(this.skull, 0, 0, -turn, 0);
    prependRotation(this.bid, 0, 0, -turn, 0);
    prependRotation(this.ribs, 0, 0, -turn, 0);
  }
  leant(first, second) {
    inverseRotateVector(this.was, first * 3, this.G, second * 4, twoBoneSolution.ux, twoBoneSolution.uy, twoBoneSolution.uz);
    this.swivel[first] *= .5;
  }
  hinge(value4, value5, value6, value7, value8) {
    const {
      v: value9,
      G: value10,
      pole,
      was
    } = this;
    const value11 = value4 * 3;
    const value12 = Math.sqrt(value6 * value6 + value7 * value7 + value8 * value8) || 1;
    let ratio = 1 / value12;
    value6 *= ratio;
    value7 *= ratio;
    value8 *= ratio;
    let result2 = pole[0] * value6 + pole[1] * value7 + pole[2] * value8;
    let result3 = pole[0] - result2 * value6;
    let result4 = pole[1] - result2 * value7;
    let result5 = pole[2] - result2 * value8;
    ratio = 1 / (Math.sqrt(result3 * result3 + result4 * result4 + result5 * result5) || 1);
    result3 *= ratio;
    result4 *= ratio;
    result5 *= ratio;
    if (value4 > 1) {
      this.knee(value4, value5, value6, value7, value8, result3, result4, result5, motionSmoothstep(.12, .5, 1 / ratio));
      return;
    }
    const {
      bow,
      left
    } = this;
    const {
      upperArm,
      foreArm
    } = this.d;
    const minValue = Math.min(value12, (upperArm + foreArm) * .955);
    const value13 = motionClamp((upperArm * upperArm + minValue * minValue - foreArm * foreArm) / (2 * upperArm * minValue), -1, 1);
    const magnitude = Math.sqrt(1 - value13 * value13);
    if (this.dt >= 0) {
      const value14 = motionSmoothstep(.3, .65, magnitude);
      const value15 = 1 - .85 * value14;
      rotateVector(value9, 0, value10, value5 * 4, was[value11], was[value11 + 1], was[value11 + 2]);
      rotateVector(value9, 3, value10, value5 * 4, bow[value11], bow[value11 + 1], bow[value11 + 2]);
      result2 = value9[0] * value6 + value9[1] * value7 + value9[2] * value8;
      const value16 = value9[3] * value6 + value9[4] * value7 + value9[5] * value8;
      let result6 = (value9[0] - result2 * value6) * value15 + (value9[3] - value16 * value6) * value14;
      let result7 = (value9[1] - result2 * value7) * value15 + (value9[4] - value16 * value7) * value14;
      let result8 = (value9[2] - result2 * value8) * value15 + (value9[5] - value16 * value8) * value14;
      ratio = Math.sqrt(result6 * result6 + result7 * result7 + result8 * result8);
      if (ratio > .1) {
        result6 /= ratio;
        result7 /= ratio;
        result8 /= ratio;
        const value17 = value7 * result8 - value8 * result7;
        const value18 = value8 * result6 - value6 * result8;
        const value19 = value6 * result7 - value7 * result6;
        const angle = Math.atan2(value17 * result3 + value18 * result4 + value19 * result5, result6 * result3 + result7 * result4 + result8 * result5);
        const dt = this.dt;
        const swivel = this.swivel;
        let result9 = 0;
        if (dt > 1e-4) {
          const value20 = motionClamp(signedAngle(angle - left[value4]) / dt, -9, 9);
          const value21 = bendSpring[0];
          const minValue2 = Math.min(bendSpeed[0], Math.sqrt(1.3 * value21 * Math.abs(angle)));
          const value22 = motionClamp((value20 + motionClamp(angle * 19, -minValue2, minValue2) - swivel[value4]) * (1 - Math.exp(-76 * dt)), -value21 * dt, value21 * dt);
          result9 = (swivel[value4] + value22 * .5) * dt;
          swivel[value4] += value22;
        }
        left[value4] = angle - result9;
        const cosine = Math.cos(result9);
        const sine = Math.sin(result9);
        result3 = result6 * cosine + value17 * sine;
        result4 = result7 * cosine + value18 * sine;
        result5 = result8 * cosine + value19 * sine;
      } else {
        left[value4] = 0;
      }
    } else {
      this.swivel[value4] = 0;
      left[value4] = 0;
    }
    pole[0] = result3;
    pole[1] = result4;
    pole[2] = result5;
    inverseRotateVector(was, value11, value10, value5 * 4, result3, result4, result5);
  }
  wants = new Float64Array(2);
  knee(value4, value5, value6, value7, value8, value9, value10, value11, value12) {
    const {
      v: value13,
      G: value14,
      pole,
      was,
      wants
    } = this;
    const value15 = value4 * 3;
    const value16 = value4 - 2;
    const dt = this.dt;
    inverseRotateVector(value13, 0, value14, value5 * 4, value6, value7, value8);
    const ratio = 1 / Math.max(1 - value13[1], .05);
    rotateVector(value13, 3, value14, value5 * 4, -value13[0] * value13[2] * ratio, value13[2], 1 - value13[2] * value13[2] * ratio);
    let result2 = value13[3];
    let result3 = value13[4];
    let result4 = value13[5];
    const value17 = result2 * value6 + result3 * value7 + result4 * value8;
    result2 -= value17 * value6;
    result3 -= value17 * value7;
    result4 -= value17 * value8;
    const ratio2 = 1 / (Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4) || 1);
    result2 *= ratio2;
    result3 *= ratio2;
    result4 *= ratio2;
    const value18 = value7 * result4 - value8 * result3;
    const value19 = value8 * result2 - value6 * result4;
    const value20 = value6 * result3 - value7 * result2;
    let angle = Math.atan2(value9 * value18 + value10 * value19 + value11 * value20, value9 * result2 + value10 * result3 + value11 * result4);
    if (Math.abs(angle) > 2.2 && dt >= 0 && angle * wants[value16] < 0) {
      angle = -angle;
    }
    angle = motionClamp(angle, -maxBendAngle, maxBendAngle) * value12;
    let angle2 = angle;
    if (dt >= 0) {
      rotateVector(value13, 0, value14, value5 * 4, was[value15], was[value15 + 1], was[value15 + 2]);
      const value21 = value13[0] * result2 + value13[1] * result3 + value13[2] * result4;
      const value22 = value13[0] * value18 + value13[1] * value19 + value13[2] * value20;
      const swivel = this.swivel;
      if (value21 * value21 + value22 * value22 > .02 && (angle2 = Math.atan2(value22, value21), dt > 1e-4)) {
        const value23 = motionClamp((angle - wants[value16]) / dt, -9, 9);
        const value24 = bendSpring[1];
        const value25 = angle - angle2;
        const minValue = Math.min(bendSpeed[1], Math.sqrt(1.3 * value24 * Math.abs(value25)));
        const value26 = motionClamp((value23 + motionClamp(value25 * 19, -minValue, minValue) - swivel[value4]) * (1 - Math.exp(-76 * dt)), -value24 * dt, value24 * dt);
        angle2 += (swivel[value4] + value26 * .5) * dt;
        swivel[value4] += value26;
      }
    } else {
      this.swivel[value4] = 0;
    }
    wants[value16] = angle;
    const cosine = Math.cos(angle2);
    const sine = Math.sin(angle2);
    value9 = result2 * cosine + value18 * sine;
    value10 = result3 * cosine + value19 * sine;
    value11 = result4 * cosine + value20 * sine;
    pole[0] = value9;
    pole[1] = value10;
    pole[2] = value11;
    inverseRotateVector(was, value15, value14, value5 * 4, value9, value10, value11);
  }
  torso(x, y, z) {
    const {
      G: value4,
      P: value5,
      d: value6,
      unit,
      v: value7
    } = this;
    writeQuaternion(value4, 0, 0, 0, 0, 1);
    rotateLocalY(value4, 0, x[pelvisYaw] * toRadians);
    rotateLocalX(value4, 0, x[pelvisPitch] * toRadians);
    rotateLocalZ(value4, 0, -x[pelvisRoll] * toRadians);
    value5[0] = x[hipX] * unit;
    value5[1] = value6.hipsY + x[hipY] * this.rise;
    value5[2] = x[hipZ] * unit;
    this.joint(spineBone, hipsBone, 0, value6.spine, 0);
    copyQuaternion(value4, 4, value4, 0);
    rotateLocalY(value4, 4, x[spineYaw] * .42 * toRadians);
    rotateLocalX(value4, 4, x[spinePitch] * .42 * toRadians);
    rotateLocalZ(value4, 4, -x[spineRoll] * .42 * toRadians);
    this.joint(chestBone, spineBone, 0, value6.chest, 0);
    copyQuaternion(value4, 8, value4, 4);
    rotateLocalY(value4, 8, x[spineYaw] * .58 * toRadians);
    rotateLocalX(value4, 8, x[spinePitch] * .58 * toRadians);
    rotateLocalZ(value4, 8, -x[spineRoll] * .58 * toRadians);
    this.joint(neckBone, chestBone, 0, value6.neck, 0);
    const value8 = x[lookWeight];
    const cosine = Math.cos(z);
    inverseRotateVector(value7, 0, value4, 8, Math.sin(y) * cosine, -Math.sin(z), Math.cos(y) * cosine);
    const value9 = motionClamp(motionClamp(Math.atan2(value7[0], value7[2]), -1, 1) * motionSmoothstep(.1, .55, Math.hypot(value7[0], value7[2])) * value8 + x[headYaw] * toRadians, -1.35, 1.35);
    inverseRotateVector(value7, 3, value4, 8, 0, 1, 0);
    const value10 = value7[3] * Math.sin(value9) + value7[5] * Math.cos(value9);
    const maxValue = Math.max(.3, Math.sqrt(value10 * value10 + value7[4] * value7[4]));
    const value11 = 1.05 * Math.sqrt(Math.max(.1, 1 - value9 * value9 / 2.1));
    const value12 = motionClamp(motionClamp(motionClamp(signedAngle(Math.acos(motionClamp(-Math.sin(z) / maxValue, -1, 1)) - Math.atan2(value7[4], value10)), -.95, .75) * value8 + x[headPitch] * toRadians, -1.05, .95), -value11, value11);
    rotateVector(value7, 0, value4, 8, Math.cos(value9), 0, -Math.sin(value9));
    rotateVector(value7, 3, value4, 8, 0, 1, 0);
    const value13 = -x[headRoll] * toRadians - motionClamp(Math.asin(motionClamp(value7[1], -1, 1)), -.9, .9) * .95 * value8 * motionSmoothstep(.05, .35, value7[4]);
    this.balance(value9, value12, value13);
    copyQuaternion(value4, neckBone * 4, value4, 8);
    rotateLocalY(value4, neckBone * 4, this.neck[0] * .42);
    rotateLocalX(value4, neckBone * 4, this.neck[1] * .45);
    rotateLocalZ(value4, neckBone * 4, this.neck[2] * .45);
    this.joint(headBone, neckBone, 0, value6.head, 0);
    copyQuaternion(value4, headBone * 4, this.skull, 0);
  }
  balance(x, y, z) {
    const {
      G: value4,
      v: value5,
      dt,
      skull,
      bid,
      skullV,
      neck,
      q4
    } = this;
    copyQuaternion(q4, 0, value4, 8);
    rotateLocalY(q4, 0, x);
    rotateLocalX(q4, 0, y);
    rotateLocalZ(q4, 0, z);
    if (dt < 0) {
      copyQuaternion(skull, 0, q4, 0);
      copyQuaternion(bid, 0, q4, 0);
      skullV.fill(0);
    } else if (dt > 1e-4) {
      const maxValue = Math.max(motionSmoothstep(.75, 1.05, this.over), .25 * this.hurry);
      const value6 = motionLerp(42, 110, maxValue);
      const value7 = motionLerp(20, 30, maxValue);
      rotationDelta(value5, 0, bid, 0, q4, 0);
      rotationDelta(value5, 3, skull, 0, bid, 0);
      const ratio = Math.sqrt(value5[0] * value5[0] + value5[1] * value5[1] + value5[2] * value5[2]) / dt;
      const ratio2 = (ratio > 22 ? 22 / ratio : 1) / dt;
      const magnitude = Math.sqrt(value5[3] * value5[3] + value5[4] * value5[4] + value5[5] * value5[5]);
      const value8 = magnitude > 1e-6 ? Math.min(magnitude * value7 * .5, 10, Math.sqrt(1.3 * value6 * magnitude)) / magnitude : 0;
      const value9 = 1 - Math.exp(-2 * value7 * dt);
      const value10 = value5[0] * ratio2 + value5[3] * value8;
      const value11 = value5[1] * ratio2 + value5[4] * value8;
      const value12 = value5[2] * ratio2 + value5[5] * value8;
      const magnitude2 = Math.sqrt(value10 * value10 + value11 * value11 + value12 * value12);
      const value13 = magnitude2 > neckSpeedLimit ? neckSpeedLimit / magnitude2 : 1;
      let value14 = (value10 * value13 - skullV[0]) * value9;
      let value15 = (value11 * value13 - skullV[1]) * value9;
      let value16 = (value12 * value13 - skullV[2]) * value9;
      const magnitude3 = Math.sqrt(value14 * value14 + value15 * value15 + value16 * value16);
      const value17 = magnitude3 > value6 * dt ? value6 * dt / magnitude3 : 1;
      const value18 = skullV[0];
      const value19 = skullV[1];
      const value20 = skullV[2];
      skullV[0] += value14 * value17;
      skullV[1] += value15 * value17;
      skullV[2] += value16 * value17;
      copyQuaternion(bid, 0, q4, 0);
      this.spare(skullV, dt);
      prependRotation(skull, 0, (skullV[0] + value18) * .5 * dt, (skullV[1] + value19) * .5 * dt, (skullV[2] + value20) * .5 * dt);
      normalizeQuaternion(skull, 0);
    } else {
      copyQuaternion(bid, 0, q4, 0);
    }
    relativeQuaternion(q4, 0, value4, 8, skull, 0);
    this.bent();
    if (this.over > 1.12) {
      const ratio3 = 1.12 / this.over;
      copyQuaternion(q4, 0, value4, 8);
      appendRotation(q4, 0, this.nape[0] * ratio3, this.nape[1] * ratio3, this.nape[2] * ratio3);
      normalizeQuaternion(q4, 0);
      copyQuaternion(skull, 0, q4, 0);
      relativeQuaternion(q4, 0, value4, 8, skull, 0);
      this.bent();
    }
    rotateVector(value5, 0, q4, 0, 0, 0, 1);
    const value21 = 1 - 2 * (q4[0] * q4[0] + q4[2] * q4[2]);
    const value22 = 2 * (q4[0] * q4[1] + q4[3] * q4[2]);
    neck[0] = Math.atan2(value5[0], value5[2]);
    neck[1] = Math.atan2(-value5[1], Math.sqrt(value5[0] * value5[0] + value5[2] * value5[2]));
    neck[2] = Math.atan2(value22, value21);
    copyQuaternion(this.ribs, 0, value4, 8);
  }
  hurry = 0;
  nape = new Float64Array(3);
  over = 0;
  bent() {
    const {
      q4,
      nape
    } = this;
    const value4 = q4[3] < 0 ? -1 : 1;
    const magnitude = Math.sqrt(q4[0] * q4[0] + q4[1] * q4[1] + q4[2] * q4[2]);
    const value5 = magnitude > 1e-9 ? 2 * value4 * Math.atan2(magnitude, q4[3] * value4) / magnitude : 2 * value4;
    for (let index16 = 0; index16 < 3; index16++) {
      nape[index16] = q4[index16] * value5;
    }
    this.over = Math.sqrt((nape[0] / napeScale[0]) ** 2 + (nape[1] / napeScale[1]) ** 2 + (nape[2] / napeScale[2]) ** 2);
  }
  spare(first, second) {
    const {
      G: value4,
      v: value5,
      q4,
      nape,
      ribs
    } = this;
    relativeQuaternion(q4, 0, value4, 8, this.skull, 0);
    this.bent();
    const over = this.over;
    if (over < .35) {
      return;
    }
    rotationDelta(value5, 0, ribs, 0, value4, 8);
    inverseRotateVector(value5, 3, value4, 8, first[0] - value5[0] / second, first[1] - value5[1] / second, first[2] - value5[2] / second);
    const ratio = nape[0] / (napeScale[0] * napeScale[0] * over);
    const ratio2 = nape[1] / (napeScale[1] * napeScale[1] * over);
    const ratio3 = nape[2] / (napeScale[2] * napeScale[2] * over);
    const value6 = ratio * value5[3] + ratio2 * value5[4] + ratio3 * value5[5];
    const value7 = over < 1 ? Math.sqrt(2 * neckBraking * (1 - over)) : -12 * (over - 1);
    if (value6 <= value7) {
      return;
    }
    const minValue = Math.min((value6 - value7) / (ratio * ratio + ratio2 * ratio2 + ratio3 * ratio3), 150 * second / Math.sqrt(ratio * ratio + ratio2 * ratio2 + ratio3 * ratio3));
    rotateVector(value5, 0, value4, 8, ratio * minValue, ratio2 * minValue, ratio3 * minValue);
    first[0] -= value5[0];
    first[1] -= value5[1];
    first[2] -= value5[2];
  }
  sway(first, second) {
    const {
      P: value4,
      d: value5,
      unit,
      v: value6,
      q4
    } = this;
    writeQuaternion(q4, 0, 0, 0, 0, 1);
    rotateLocalY(q4, 0, first[pelvisYaw] * toRadians);
    rotateLocalX(q4, 0, first[pelvisPitch] * toRadians);
    rotateLocalZ(q4, 0, -first[pelvisRoll] * toRadians);
    rotateVector(value6, 0, q4, 0, 0, value5.spine, 0);
    let result2 = first[hipX] * unit + value6[0];
    let result3 = value5.hipsY + first[hipY] * this.rise + value6[1];
    let result4 = first[hipZ] * unit + value6[2];
    rotateLocalY(q4, 0, first[spineYaw] * .42 * toRadians);
    rotateLocalX(q4, 0, first[spinePitch] * .42 * toRadians);
    rotateLocalZ(q4, 0, -first[spineRoll] * .42 * toRadians);
    rotateVector(value6, 0, q4, 0, 0, value5.chest, 0);
    result2 += value6[0];
    result3 += value6[1];
    result4 += value6[2];
    second[0] = value4[6] - result2;
    second[1] = value4[7] - result3;
    second[2] = value4[8] - result4;
  }
  near = new Float64Array(6);
  rest(x, y, z) {
    const {
      P: value4,
      G: value5,
      v: value6,
      d: value7,
      thick,
      near
    } = this;
    if (value4[1] - x > .55 * value7.hipsY + .4) {
      near[0] = 9;
      this.up = this.upV = 0;
      return;
    }
    rotateVector(value6, 0, value5, 8, 0, value7.neck * .5, 0);
    rotateVector(value6, 3, value5, headBone * 4, 0, value7.headH * .5, 0);
    const gaps = this.gaps;
    gaps[0] = value4[1] - thick[0] - x;
    gaps[1] = value4[7] + value6[1] - thick[1] - x;
    gaps[2] = value4[headBone * 3 + 1] + value6[4] - thick[2] - x;
    if (near[0] === 9 || z) {
      near.set(gaps);
      near[3] = near[4] = near[5] = 0;
    }
    let up = 0;
    for (let index16 = 0; index16 < 3; index16++) {
      const value8 = near[3 + index16] = Math.max(y > 1e-4 ? motionClamp((near[index16] - gaps[index16]) / y * .05, 0, .3) : 0, near[3 + index16] * Math.exp(-9 * y));
      const gap = gaps[index16];
      if (y > 1e-4) {
        near[index16] = gap;
      }
      up = Math.max(up, gap >= value8 ? 0 : gap <= -value8 || value8 < 1e-4 ? -gap : (value8 - gap) * (value8 - gap) / (4 * value8));
    }
    if (this.up > up && y > 1e-4 && !z) {
      const up2 = this.up;
      const value9 = 24;
      const value10 = Math.exp(-value9 * y);
      const value11 = up2 - up;
      const value12 = this.upV + value9 * value11;
      this.up = Math.max(up, up + (value11 + value12 * y) * value10);
      this.upV = Math.min(0, (this.up - up2) / y);
    } else {
      if (this.up <= up || z) {
        this.up = up;
        this.upV = 0;
      }
    }
    if (this.up > 1e-5) {
      this.shift(0, this.up, 0);
    }
  }
  gaps = new Float64Array(3);
  up = 0;
  upV = 0;
  shift(x, y, z) {
    const value4 = this.P;
    for (let index16 = 0; index16 < 5; index16++) {
      value4[index16 * 3] += x;
      value4[index16 * 3 + 1] += y;
      value4[index16 * 3 + 2] += z;
    }
  }
  joint(value4, value5, value6, value7, value8) {
    const {
      P: value9,
      v: value10
    } = this;
    rotateVector(value10, 3, this.G, value5 * 4, value6, value7, value8);
    value9[value4 * 3] = value9[value5 * 3] + value10[3];
    value9[value4 * 3 + 1] = value9[value5 * 3 + 1] + value10[4];
    value9[value4 * 3 + 2] = value9[value5 * 3 + 2] + value10[5];
  }
  clavicle(x, y, z) {
    const value4 = x ? -1 : 1;
    const clavicleBone = clavicleBones[x];
    const {
      G: value5,
      d: value6
    } = this;
    this.joint(clavicleBone, chestBone, value4 * value6.clavX, value6.clavY, value6.clavZ);
    copyQuaternion(value5, clavicleBone * 4, value5, 8);
    rotateLocalY(value5, clavicleBone * 4, -value4 * z);
    rotateLocalZ(value5, clavicleBone * 4, value4 * y);
    this.joint(clavicleBone + 1, clavicleBone, value4 * value6.clavLen, 0, 0);
  }
  armPose(first, second) {
    const value4 = first ? -1 : 1;
    const armChannelOffset = armChannelOffsets[first];
    const clavicleBone = clavicleBones[first];
    const {
      G: value5,
      P: value6,
      d: value7,
      t: value8,
      v: value9,
      rel
    } = this;
    const point = this.hand[first];
    this.clavicle(first, second[armChannelOffset + claviclePitch] * toRadians, second[armChannelOffset + clavicleRoll] * toRadians);
    copyQuaternion(value8, 0, value5, 8);
    appendRotation(value8, 0, -second[armChannelOffset + shoulderPitch] * toRadians, 0, value4 * second[armChannelOffset + shoulderSpread] * toRadians);
    rotateLocalY(value8, 0, value4 * second[armChannelOffset + shoulderTwist] * toRadians);
    rotateVector(value9, 0, value8, 0, 0, -value7.upperArm, 0);
    rotateVector(value9, 3, value8, 0, 0, 0, -1);
    point.px = value9[3];
    point.py = value9[4];
    point.pz = value9[5];
    const value10 = first * 3;
    rel[value10] = value9[0];
    rel[value10 + 1] = value9[1];
    rel[value10 + 2] = value9[2];
    rotateLocalX(value8, 0, -second[armChannelOffset + elbowBend] * toRadians);
    rotateVector(value9, 0, value8, 0, 0, -value7.foreArm, 0);
    rel[value10] += value9[0];
    rel[value10 + 1] += value9[1];
    rel[value10 + 2] += value9[2];
    rotateLocalY(value8, 0, -value4 * second[armChannelOffset + wristPitch] * toRadians);
    rotateLocalZ(value8, 0, -value4 * second[armChannelOffset + wristYaw] * toRadians);
    rotateLocalX(value8, 0, -second[armChannelOffset + wristRoll] * toRadians);
    copyQuaternion(point.q, 0, value8, 0);
    const value11 = (clavicleBone + 1) * 3;
    this.liftFor(first, rel[value10], rel[value10 + 1], rel[value10 + 2], second);
    point.x = value6[value11] + rel[value10];
    point.y = value6[value11 + 1] + rel[value10 + 1];
    point.z = value6[value11 + 2] + rel[value10 + 2];
    this.ballInPalm(first, value9);
    for (let index16 = 0; index16 < 3; index16++) {
      this.meant[value10 + index16] = value9[index16];
    }
  }
  liftFor(value4, value5, value6, value7, value8) {
    const value9 = value4 ? -1 : 1;
    const armChannelOffset = armChannelOffsets[value4];
    const {
      v: value10,
      G: value11
    } = this;
    inverseRotateVector(value10, 0, value11, 8, value5, value6, value7);
    const value12 = Math.sqrt(value10[0] * value10[0] + value10[1] * value10[1] + value10[2] * value10[2]) || 1;
    const value13 = motionUnit(value12 / this.armLen);
    const ratio = Math.acos(motionClamp(-value10[1] / value12, -1, 1)) / toRadians;
    const ratio2 = value10[2] / value12;
    const maxValue = Math.max(0, -value9 * value10[0] / value12);
    const value14 = 27 * motionSmoothstep(55, 165, ratio) * motionSmoothstep(.25, .8, value13);
    const value15 = (ratio2 > 0 ? 15 * ratio2 : 11 * ratio2) * motionSmoothstep(.5, 1, value13) + 13 * maxValue * motionSmoothstep(.35, .9, value13);
    this.blade[value4 * 2] = value8[armChannelOffset + claviclePitch] + value14;
    this.blade[value4 * 2 + 1] = value8[armChannelOffset + clavicleRoll] + value15;
    this.clavicle(value4, this.blade[value4 * 2] * toRadians, this.blade[value4 * 2 + 1] * toRadians);
  }
  blade = new Float64Array(4);
  blades = new Float64Array(16);
  bladesSeen = [0, 0];
  shrug(first, second) {
    const {
      blade,
      blades,
      dt
    } = this;
    const value4 = first * 2;
    if (dt < 0) {
      this.bladesSeen[first] = 0;
    }
    for (let index16 = value4; index16 < value4 + 2; index16++) {
      const value5 = index16 * 4;
      const value6 = blade[index16];
      if (dt <= 1e-4 && this.bladesSeen[first]) {
        blade[index16] += blades[value5 + 2];
      } else {
        if (this.bladesSeen[first] < 2) {
          blades[value5 + 1] = this.bladesSeen[first] ? (value6 - blades[value5]) / dt : 0;
          blades[value5] = value6;
          blades[value5 + 2] = blades[value5 + 3] = 0;
        } else {
          blade[index16] = smoothPoseChannel(blades, value5, value6, bladeSpring[0] * second, bladeSpring[1], dt, 1 / dt);
        }
      }
    }
    if (dt > 1e-4 || dt < 0) {
      this.bladesSeen[first] = Math.min(2, this.bladesSeen[first] + 1);
    }
    this.clavicle(first, blade[value4] * toRadians, blade[value4 + 1] * toRadians);
  }
  reachGap(value4, value5, value6, value7, value8) {
    const {
      P: value9
    } = this;
    const value10 = (clavicleBones[value4] + 1) * 3;
    this.clavicle(value4, value8[armChannelOffsets[value4] + claviclePitch] * toRadians, value8[armChannelOffsets[value4] + clavicleRoll] * toRadians);
    this.liftFor(value4, value5 - value9[value10], value6 - value9[value10 + 1], value7 - value9[value10 + 2], value8);
    const value11 = value5 - value9[value10];
    const value12 = value6 - value9[value10 + 1];
    const value13 = value7 - value9[value10 + 2];
    return Math.sqrt(value11 * value11 + value12 * value12 + value13 * value13) - this.armLen * .97;
  }
  pole = new Float64Array(3);
  steady(value4, value5, value6, value7, value8, value9, value10) {
    const value11 = value4 ? -1 : 1;
    const {
      v: value12,
      G: value13,
      pole
    } = this;
    const ratio = 1 / (Math.sqrt(value5 * value5 + value6 * value6 + value7 * value7) || 1);
    value5 *= ratio;
    value6 *= ratio;
    value7 *= ratio;
    inverseRotateVector(value12, 0, value13, 8, value5, value6, value7);
    const value14 = value11 * value12[0];
    const value15 = value12[1];
    const value16 = value12[2];
    const ratio2 = (value14 * forearmPole[0] + value15 * forearmPole[1] + value16 * forearmPole[2]) / Math.max(.05, 1 + value14 * upperArmPole[0] + value15 * upperArmPole[1] + value16 * upperArmPole[2]);
    rotateVector(pole, 0, value13, 8, value11 * (forearmPole[0] - ratio2 * (upperArmPole[0] + value14)), forearmPole[1] - ratio2 * (upperArmPole[1] + value15), forearmPole[2] - ratio2 * (upperArmPole[2] + value16));
    const value17 = value8 * value5 + value9 * value6 + value10 * value7;
    const ratio3 = 1 / (Math.sqrt(value8 * value8 + value9 * value9 + value10 * value10) || 1);
    value8 = (value8 - value17 * value5) * ratio3;
    value9 = (value9 - value17 * value6) * ratio3;
    value10 = (value10 - value17 * value7) * ratio3;
    const value18 = motionSmoothstep(.12, .6, Math.sqrt(value8 * value8 + value9 * value9 + value10 * value10));
    const ratio4 = 1 / (Math.sqrt(value8 * value8 + value9 * value9 + value10 * value10) || 1);
    for (let index16 = 0; index16 < 3; index16++) {
      pole[index16] = motionLerp(pole[index16], (index16 === 0 ? value8 : index16 === 1 ? value9 : value10) * ratio4, value18);
    }
  }
  out = new Float64Array(6);
  rounds = [false, false];
  around(value4) {
    const {
      G: value5,
      P: value6,
      v: value7,
      out
    } = this;
    const point = this.hand[value4];
    const value8 = (clavicleBones[value4] + 1) * 3;
    const value9 = value4 * 3;
    const value10 = point.x - value6[value8];
    const value11 = point.y - value6[value8 + 1];
    const value12 = point.z - value6[value8 + 2];
    const value13 = Math.sqrt(value10 * value10 + value11 * value11 + value12 * value12) || 1e-6;
    const value14 = armSnapRadius * this.armLen;
    inverseRotateVector(value7, 0, value5, chestBone * 4, value10 / value13, value11 / value13, value12 / value13);
    let enabled2 = false;
    if (this.dt > 0 && (value13 < value14 * 2 || this.rounds[value4])) {
      const value15 = motionClamp(value7[0] * out[value9] + value7[1] * out[value9 + 1] + value7[2] * out[value9 + 2], -1, 1);
      const value16 = Math.acos(value15);
      const ratio = wristBlendRate * this.dt / (1.001 - motionSmoothstep(value14, value14 * 2, value13));
      const value17 = this.rounds[value4] ? Math.min(ratio, wristBlendRate * this.dt * value14 / Math.max(value13, value14) + value16 * .12) : ratio;
      if (value16 > value17) {
        const value18 = motionSmoothstep(-.8, -1, value15) * .5;
        value7[0] += (value4 ? -.6 : .6) * value18;
        value7[2] += .8 * value18;
        const value19 = value7[0] * out[value9] + value7[1] * out[value9 + 1] + value7[2] * out[value9 + 2];
        const value20 = value7[0] - value19 * out[value9];
        const value21 = value7[1] - value19 * out[value9 + 1];
        const value22 = value7[2] - value19 * out[value9 + 2];
        const ratio2 = Math.sin(value17) / (Math.sqrt(value20 * value20 + value21 * value21 + value22 * value22) || 1);
        const cosine = Math.cos(value17);
        value7[0] = out[value9] * cosine + value20 * ratio2;
        value7[1] = out[value9 + 1] * cosine + value21 * ratio2;
        value7[2] = out[value9 + 2] * cosine + value22 * ratio2;
        enabled2 = true;
      }
    }
    if (this.dt !== 0) {
      this.rounds[value4] = enabled2;
    }
    out[value9] = value7[0];
    out[value9 + 1] = value7[1];
    out[value9 + 2] = value7[2];
    if (!enabled2 && value13 >= value14) {
      return;
    }
    const maxValue = Math.max(value13, value14);
    rotateVector(value7, 0, value5, chestBone * 4, value7[0] * maxValue, value7[1] * maxValue, value7[2] * maxValue);
    point.x = value6[value8] + value7[0];
    point.y = value6[value8 + 1] + value7[1];
    point.z = value6[value8 + 2] + value7[2];
  }
  elbow(first, second) {
    const point = this.hand[first];
    const {
      P: value4,
      d: value5,
      pole
    } = this;
    const value6 = (clavicleBones[first] + 1) * 3;
    this.steady(first, point.x - value4[value6], point.y - value4[value6 + 1], point.z - value4[value6 + 2], point.px, point.py, point.pz);
    solveTwoBone(value4[value6], value4[value6 + 1], value4[value6 + 2], point.x, point.y, point.z, value5.upperArm, value5.foreArm, pole[0], pole[1], pole[2], .955);
    second[0] = twoBoneSolution.ex;
    second[1] = twoBoneSolution.ey;
    second[2] = twoBoneSolution.ez;
    second[3] = twoBoneSolution.ux;
    second[4] = twoBoneSolution.uy;
    second[5] = twoBoneSolution.uz;
    second[6] = twoBoneSolution.k;
  }
  armSolve(hand, pose, looseness = 0, response = 1) {
    const value4 = hand ? -1 : 1;
    const armChannelOffset = armChannelOffsets[hand];
    const clavicleBone = clavicleBones[hand];
    const value5 = clavicleBone + 1;
    const value6 = clavicleBone + 2;
    const value7 = clavicleBone + 3;
    const {
      G: value8,
      P: value9,
      d: value10,
      t: value11
    } = this;
    const point = this.hand[hand];
    const value12 = value5 * 3;
    this.clavicle(hand, pose[armChannelOffset + claviclePitch] * toRadians, pose[armChannelOffset + clavicleRoll] * toRadians);
    this.liftFor(hand, point.x - value9[value12], point.y - value9[value12 + 1], point.z - value9[value12 + 2], pose);
    this.shrug(hand, response);
    this.around(hand);
    this.steady(hand, point.x - value9[value12], point.y - value9[value12 + 1], point.z - value9[value12 + 2], point.px, point.py, point.pz);
    this.hinge(hand, chestBone, point.x - value9[value12], point.y - value9[value12 + 1], point.z - value9[value12 + 2]);
    solveTwoBone(value9[value12], value9[value12 + 1], value9[value12 + 2], point.x, point.y, point.z, value10.upperArm, value10.foreArm, this.pole[0], this.pole[1], this.pole[2], .955);
    if (liftElbowAbove(this.floor + value10.H * .026, this.elbowed, hand * 3)) {
      this.leant(hand, chestBone);
    }
    this.bend(value5, value6, 1);
    const value13 = value7 * 3;
    const value14 = value6 * 3;
    const ratio = 1 / value10.upperArm;
    inverseRotateVector(this.bow, hand * 3, value8, chestBone * 4, (value9[value14] - value9[value12]) * ratio, (value9[value14 + 1] - value9[value12 + 1]) * ratio, (value9[value14 + 2] - value9[value12 + 2]) * ratio);
    this.flung(hand, looseness, response);
    this.skims(hand);
    if (this.glass.on > 0) {
      this.glazed(hand);
    }
    this.swivels(hand);
    if (!this.tame(value5, hand, value10.upperArm, value10.foreArm, false)) {
      value9[value13] = twoBoneSolution.wx;
      value9[value13 + 1] = twoBoneSolution.wy;
      value9[value13 + 2] = twoBoneSolution.wz;
    }
    point.x = value9[value13];
    point.y = value9[value13 + 1];
    point.z = value9[value13 + 2];
    relativeQuaternion(value11, 0, value8, value6 * 4, point.q, 0);
    let result2 = signedAngle(2 * Math.atan2(value11[1], value11[3]));
    if (this.dt >= 0) {
      const value15 = this.turned[hand] + signedAngle(result2 - this.turned[hand]);
      if (Math.abs(value15) < Math.PI + .7) {
        result2 = value15;
      }
    }
    this.turned[hand] = result2;
    let result3 = motionClamp(result2, -1.75, 1.75);
    const wrist = this.wrist;
    const value16 = hand * 3;
    const dt = this.dt;
    if (dt > 1e-4) {
      const value17 = motionClamp((result3 - this.asked[value16]) / dt, -20, 20);
      this.asked[value16] = result3;
      followAxis(wrist, this.wristV, value16, result3, value17, 40, 30, 900, dt);
      result3 = wrist[value16];
    } else {
      if (dt < 0) {
        wrist[value16] = this.asked[value16] = result3;
        this.wristV[value16] = 0;
      } else {
        result3 = wrist[value16];
      }
    }
    writeQuaternion(value11, 4, 0, Math.sin(-result2 * .5), 0, Math.cos(result2 * .5));
    multiplyQuaternion(value11, 0, value11, 0, value11, 4);
    normalizeQuaternion(value11, 0);
    if (value11[3] < 0) {
      value11[0] = -value11[0];
      value11[1] = -value11[1];
      value11[2] = -value11[2];
      value11[3] = -value11[3];
    }
    const value18 = 2 * Math.acos(Math.min(1, value11[3]));
    const value19 = value18 > 1e-4 ? Math.min(value18, 1.4) / Math.sin(value18 * .5) : 2;
    let result4 = value11[0] * value19;
    let result5 = value11[2] * value19;
    if (dt > 1e-4) {
      for (let index16 = 1; index16 < 3; index16++) {
        const value20 = index16 === 1 ? result4 : result5;
        const value21 = motionClamp((value20 - this.asked[value16 + index16]) / dt, -20, 20);
        this.asked[value16 + index16] = value20;
        followAxis(wrist, this.wristV, value16 + index16, value20, value21, 40, 30, 900, dt);
      }
      result4 = wrist[value16 + 1];
      result5 = wrist[value16 + 2];
      const ratio2 = Math.hypot(result4, result5) / 1.42;
      if (ratio2 > 1) {
        result4 = wrist[value16 + 1] = result4 / ratio2;
        result5 = wrist[value16 + 2] = result5 / ratio2;
      }
    } else {
      if (dt < 0) {
        wrist[value16 + 1] = this.asked[value16 + 1] = result4;
        wrist[value16 + 2] = this.asked[value16 + 2] = result5;
        this.wristV[value16 + 1] = this.wristV[value16 + 2] = 0;
      } else {
        result4 = wrist[value16 + 1];
        result5 = wrist[value16 + 2];
      }
    }
    const distance = Math.hypot(result4, result5);
    const value22 = distance > 1e-4 ? Math.sin(distance * .5) / distance : .5;
    writeQuaternion(value11, 0, result4 * value22, 0, result5 * value22, Math.cos(distance * .5));
    writeQuaternion(value11, 4, 0, Math.sin(result3 * .5), 0, Math.cos(result3 * .5));
    multiplyQuaternion(value11, 0, value11, 0, value11, 4);
    multiplyQuaternion(value8, value7 * 4, value8, value6 * 4, value11, 0);
    rotateLocalY(value8, value6 * 4, result3 * .62);
    copyQuaternion(point.q, 0, value8, value7 * 4);
    const value23 = pose[armChannelOffset + fingerCurl] * toRadians;
    const value24 = pose[armChannelOffset + thumbCurl] * toRadians;
    copyQuaternion(value8, (value7 + 1) * 4, value8, value7 * 4);
    rotateLocalZ(value8, (value7 + 1) * 4, -value4 * value23);
    copyQuaternion(value8, (value7 + 2) * 4, value8, value7 * 4);
    rotateLocalX(value8, (value7 + 2) * 4, Math.min(0, value24));
    rotateLocalZ(value8, (value7 + 2) * 4, -value4 * Math.max(0, value24));
  }
  arms = new Float64Array(48);
  armsSeen = [0, 0];
  loose = new Float64Array(2);
  skin = new Float64Array(6);
  skinV = new Float64Array(6);
  skinWas = new Float64Array(6);
  skims(value4) {
    const {
      P: value5,
      d: value6,
      h2,
      skin,
      skinV,
      skinWas,
      dt
    } = this;
    const value7 = clavicleBones[value4] + 1;
    const value8 = value7 * 3;
    const value9 = value4 * 3;
    const value10 = this.loose[value4];
    let {
      ex,
      ey,
      ez,
      wx,
      wy,
      wz
    } = twoBoneSolution;
    if (value10 > 0) {
      const ratio = .8 * value6.palm / value6.foreArm;
      const value11 = h2[0] = wx + (wx - ex) * ratio;
      const value12 = h2[1] = wy + (wy - ey) * ratio;
      const value13 = h2[2] = wz + (wz - ez) * ratio;
      this.clear(h2, 0, value6.H * .012, false);
      wx += (h2[0] - value11) * value10;
      wy += (h2[1] - value12) * value10;
      wz += (h2[2] - value13) * value10;
    }
    const value14 = h2[0] = ex + (wx - ex) * .55;
    const value15 = h2[1] = ey + (wy - ey) * .55;
    const value16 = h2[2] = ez + (wz - ez) * .55;
    this.clear(h2, 0, value6.H * .016, false);
    const value17 = h2[0] - value14;
    const value18 = h2[1] - value15;
    const value19 = h2[2] - value16;
    const value20 = 2.2 - 1.2 * value10;
    const value21 = value17 + (wx - twoBoneSolution.wx);
    const value22 = value18 + (wy - twoBoneSolution.wy);
    const value23 = value19 + (wz - twoBoneSolution.wz);
    if (dt < 0) {
      skin[value9] = skinWas[value9] = value21;
      skin[value9 + 1] = skinWas[value9 + 1] = value22;
      skin[value9 + 2] = skinWas[value9 + 2] = value23;
      skinV.fill(0, value9, value9 + 3);
    } else if (dt > 1e-4) {
      if (Math.abs(value21) + Math.abs(value22) + Math.abs(value23) + Math.abs(skin[value9]) + Math.abs(skin[value9 + 1]) + Math.abs(skin[value9 + 2]) < 1e-4) {
        skin.fill(0, value9, value9 + 3);
        skinV.fill(0, value9, value9 + 3);
        skinWas.fill(0, value9, value9 + 3);
        return;
      }
      const value24 = twoBoneSolution.wx - value5[value8] + skin[value9] * value10;
      const value25 = twoBoneSolution.wy - value5[value8 + 1] + skin[value9 + 1] * value10;
      const value26 = twoBoneSolution.wz - value5[value8 + 2] + skin[value9 + 2] * value10;
      const value27 = motionLerp(minimumSkinResponse, 1, motionSmoothstep(armSnapRadius * .8, .75, Math.sqrt(value24 * value24 + value25 * value25 + value26 * value26) / this.armLen));
      followPoint(skin, skinV, skinWas, value9, value21, value22, value23, skinSpring[0] * value27, skinSpring[1] * value27, skinSpring[2] * value27, dt);
    }
    wx = twoBoneSolution.wx + skin[value9] * value10;
    wy = twoBoneSolution.wy + skin[value9 + 1] * value10;
    wz = twoBoneSolution.wz + skin[value9 + 2] * value10;
    ex += skin[value9] * value20 - value5[value8];
    ey += skin[value9 + 1] * value20 - value5[value8 + 1];
    ez += skin[value9 + 2] * value20 - value5[value8 + 2];
    const value28 = wx - value5[value8];
    const value29 = wy - value5[value8 + 1];
    const value30 = wz - value5[value8 + 2];
    const ratio2 = (ex * value28 + ey * value29 + ez * value30) / (value28 * value28 + value29 * value29 + value30 * value30);
    solveTwoBone(value5[value8], value5[value8 + 1], value5[value8 + 2], wx, wy, wz, value6.upperArm, value6.foreArm, ex - ratio2 * value28, ey - ratio2 * value29, ez - ratio2 * value30, .985);
    this.bend(value7, value7 + 1, 1);
  }
  glass = {
    on: 0,
    nx: 0,
    nz: 0,
    at: 0,
    side: 0,
    half: 0,
    low: 0,
    high: 0
  };
  pane(x, y, z, w) {
    const glass = this.glass;
    const value4 = Math.abs(glass.side + z * glass.nx - x * glass.nz);
    return glass.on * smoothMax(x * glass.nx + z * glass.nz + w - glass.at, 0, .03) * (1 - motionSmoothstep(glass.half, glass.half + .12, value4)) * motionSmoothstep(glass.low - .15, glass.low, y) * (1 - motionSmoothstep(glass.high, glass.high + .12, y));
  }
  glazed(value4) {
    const {
      P: value5,
      d: value6,
      glass
    } = this;
    const value7 = clavicleBones[value4] + 1;
    const value8 = value7 * 3;
    const value9 = this.loose[value4];
    let result2 = value9 * this.pane(twoBoneSolution.wx, twoBoneSolution.wy, twoBoneSolution.wz, value6.palm * .8);
    let result3 = twoBoneSolution.wx - glass.nx * result2;
    let result4 = twoBoneSolution.wz - glass.nz * result2;
    let matches = result2 > 1e-4;
    const wy = twoBoneSolution.wy;
    for (let index16 = 0; index16 < 3; index16++) {
      const value10 = this.pane(twoBoneSolution.ex, twoBoneSolution.ey, twoBoneSolution.ez, .05);
      if (value10 < 1e-4 && !matches) {
        return;
      }
      solveTwoBone(value5[value8], value5[value8 + 1], value5[value8 + 2], result3, wy, result4, value6.upperArm, value6.foreArm, twoBoneSolution.ex - value5[value8] - glass.nx * value10 * 1.6, twoBoneSolution.ey - value5[value8 + 1], twoBoneSolution.ez - value5[value8 + 2] - glass.nz * value10 * 1.6, .985);
      result2 = value9 * this.pane(twoBoneSolution.wx, twoBoneSolution.wy, twoBoneSolution.wz, value6.palm * .8);
      result3 = twoBoneSolution.wx - glass.nx * result2;
      result4 = twoBoneSolution.wz - glass.nz * result2;
      matches = value10 > .004 || result2 > .004;
      if (!matches) {
        break;
      }
    }
    this.bend(value7, value7 + 1, 1);
  }
  elbowed = new Float64Array(6);
  swivels(value4) {
    const {
      P: value5,
      d: value6,
      elbowed,
      dt
    } = this;
    const value7 = clavicleBones[value4] + 1;
    const value8 = value7 * 3;
    const value9 = value4 * 3;
    let enabled2 = false;
    if (dt > 1e-4) {
      const {
        ux,
        uy,
        uz,
        dx,
        dy,
        dz
      } = twoBoneSolution;
      const value10 = elbowed[value9] * dx + elbowed[value9 + 1] * dy + elbowed[value9 + 2] * dz;
      let result2 = elbowed[value9] - value10 * dx;
      let result3 = elbowed[value9 + 1] - value10 * dy;
      let result4 = elbowed[value9 + 2] - value10 * dz;
      const magnitude = Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4);
      if (magnitude > .3) {
        result2 /= magnitude;
        result3 /= magnitude;
        result4 /= magnitude;
        const value11 = dy * result4 - dz * result3;
        const value12 = dz * result2 - dx * result4;
        const value13 = dx * result3 - dy * result2;
        const angle = Math.atan2(value11 * ux + value12 * uy + value13 * uz, result2 * ux + result3 * uy + result4 * uz);
        const value14 = elbowTurnRate * dt * Math.max(1, .4 * value6.upperArm / Math.max(.001, twoBoneSolution.k));
        if (Math.abs(angle) > value14) {
          const cosine = Math.cos(value14);
          const value15 = Math.sin(value14) * Math.sign(angle);
          solveTwoBone(value5[value8], value5[value8 + 1], value5[value8 + 2], twoBoneSolution.wx, twoBoneSolution.wy, twoBoneSolution.wz, value6.upperArm, value6.foreArm, result2 * cosine + value11 * value15, result3 * cosine + value12 * value15, result4 * cosine + value13 * value15, .998);
          enabled2 = true;
        }
      }
    }
    if (liftElbowAbove(this.floor + value6.H * .026, elbowed, value9)) {
      enabled2 = true;
    }
    if (enabled2) {
      this.bend(value7, value7 + 1, 1);
    }
    if (dt !== 0) {
      elbowed[value9] = twoBoneSolution.ux;
      elbowed[value9 + 1] = twoBoneSolution.uy;
      elbowed[value9 + 2] = twoBoneSolution.uz;
    }
  }
  flung(x, y, z) {
    const {
      P: value4,
      d: value5,
      arms,
      loose,
      dt
    } = this;
    const value6 = clavicleBones[x] + 1;
    const value7 = value6 * 3;
    const value8 = x * 24;
    const sine = Math.sin(this.face);
    const cosine = Math.cos(this.face);
    const ratio = 1 / value5.upperArm;
    const ratio2 = 1 / value5.foreArm;
    const value9 = (twoBoneSolution.ex - value4[value7]) * ratio;
    const value10 = (twoBoneSolution.ey - value4[value7 + 1]) * ratio;
    const value11 = (twoBoneSolution.ez - value4[value7 + 2]) * ratio;
    const value12 = (twoBoneSolution.wx - twoBoneSolution.ex) * ratio2;
    const value13 = (twoBoneSolution.wz - twoBoneSolution.ez) * ratio2;
    let value14 = value9 * cosine + value11 * sine;
    let value102 = value10;
    let value15 = value11 * cosine - value9 * sine;
    let result2 = value12 * cosine + value13 * sine;
    let result3 = (twoBoneSolution.wy - twoBoneSolution.ey) * ratio2;
    let result4 = value13 * cosine - value12 * sine;
    if (dt < 0) {
      this.armsSeen[x] = 0;
      loose[x] = y;
    }
    if (dt > 1e-4) {
      loose[x] = y > loose[x] ? Math.min(y, loose[x] + dt * 9) : Math.max(y, loose[x] - dt * 14);
      if (this.armsSeen[x] < 2) {
        const value16 = this.armsSeen[x]++ ? 1 / dt : 0;
        arms[value8 + 3] = (value14 - arms[value8]) * value16;
        arms[value8 + 4] = (value102 - arms[value8 + 1]) * value16;
        arms[value8 + 5] = (value15 - arms[value8 + 2]) * value16;
        arms[value8 + 15] = (result2 - arms[value8 + 12]) * value16;
        arms[value8 + 16] = (result3 - arms[value8 + 13]) * value16;
        arms[value8 + 17] = (result4 - arms[value8 + 14]) * value16;
        arms[value8] = value14;
        arms[value8 + 1] = value102;
        arms[value8 + 2] = value15;
        arms[value8 + 12] = result2;
        arms[value8 + 13] = result3;
        arms[value8 + 14] = result4;
        arms.fill(0, value8 + 6, value8 + 12);
        arms.fill(0, value8 + 18, value8 + 24);
        return;
      }
      smoothPoseVector(arms, value8, value14, value102, value15, armSpring[0] * z, armSpring[1], dt);
    } else if (this.armsSeen[x] < 2) {
      return;
    }
    let result5 = vectorLength(arms[value8 + 6], arms[value8 + 7], arms[value8 + 8]);
    let result6 = value14 + arms[value8 + 6] * result5;
    let result7 = value102 + arms[value8 + 7] * result5;
    let result8 = value15 + arms[value8 + 8] * result5;
    let ratio3 = 1 / Math.sqrt(result6 * result6 + result7 * result7 + result8 * result8);
    result6 *= ratio3;
    result7 *= ratio3;
    result8 *= ratio3;
    const value17 = value102 * result8 - value15 * result7;
    const value18 = value15 * result6 - value14 * result8;
    const value19 = value14 * result7 - value102 * result6;
    const ratio4 = (value17 * result2 + value18 * result3 + value19 * result4) / Math.max(.15, 1 + value14 * result6 + value102 * result7 + value15 * result8);
    const value20 = value14 * result6 + value102 * result7 + value15 * result8;
    const value21 = value20 * result2 + value18 * result4 - value19 * result3 + value17 * ratio4;
    const value22 = value20 * result3 + value19 * result2 - value17 * result4 + value18 * ratio4;
    const value23 = value20 * result4 + value17 * result3 - value18 * result2 + value19 * ratio4;
    result2 = value21;
    result3 = value22;
    result4 = value23;
    if (dt > 1e-4) {
      smoothPoseVector(arms, value8 + 12, result2, result3, result4, armSpring[2] * z, armSpring[3], dt);
    }
    const value24 = loose[x];
    if (Math.abs(arms[value8 + 6]) + Math.abs(arms[value8 + 7]) + Math.abs(arms[value8 + 8]) + (Math.abs(arms[value8 + 18]) + Math.abs(arms[value8 + 19]) + Math.abs(arms[value8 + 20])) * value24 < 1e-4) {
      return;
    }
    result5 = result2 * result6 + result3 * result7 + result4 * result8;
    const value25 = result2 - result5 * result6;
    const value26 = result3 - result5 * result7;
    const value27 = result4 - result5 * result8;
    result5 = vectorLength(arms[value8 + 18], arms[value8 + 19], arms[value8 + 20]);
    result2 += arms[value8 + 18] * result5;
    result3 += arms[value8 + 19] * result5;
    result4 += arms[value8 + 20] * result5;
    const pair = this.pair;
    pair[0] = result6 * cosine - result8 * sine;
    pair[1] = result7;
    pair[2] = result6 * sine + result8 * cosine;
    let result9 = pair[0] * value5.upperArm;
    let result10 = pair[1] * value5.upperArm;
    let result11 = pair[2] * value5.upperArm;
    let result12 = twoBoneSolution.wx - value4[value7];
    let result13 = twoBoneSolution.wy - value4[value7 + 1];
    let result14 = twoBoneSolution.wz - value4[value7 + 2];
    if (value24 > 0) {
      ratio3 = 1 / Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4);
      pair[3] = (result2 * cosine - result4 * sine) * ratio3;
      pair[4] = result3 * ratio3;
      pair[5] = (result2 * sine + result4 * cosine) * ratio3;
      const {
        crook,
        crookV,
        crookWas
      } = this;
      const value28 = x * 3;
      const value29 = pair[3];
      const value30 = pair[4];
      const value31 = pair[5];
      this.hinged(pair, .3, 2.5, value25 * cosine - value27 * sine, value26, value25 * sine + value27 * cosine, 1);
      const value32 = pair[3] - value29;
      const value33 = pair[4] - value30;
      const value34 = pair[5] - value31;
      const value35 = value32 * cosine + value34 * sine;
      const value36 = value34 * cosine - value32 * sine;
      if (dt > 1e-4) {
        if (this.crookAt[x] === this.pictures - 1) {
          followPoint(crook, crookV, crookWas, value28, value35, value33, value36, elbowSpring[0], elbowSpring[1], elbowSpring[2], dt);
        } else {
          crook[value28] = crookWas[value28] = value35;
          crook[value28 + 1] = crookWas[value28 + 1] = value33;
          crook[value28 + 2] = crookWas[value28 + 2] = value36;
          crookV.fill(0, value28, value28 + 3);
        }
        this.crookAt[x] = this.pictures;
      }
      pair[3] = value29 + crook[value28] * cosine - crook[value28 + 2] * sine;
      pair[4] = value30 + crook[value28 + 1];
      pair[5] = value31 + crook[value28] * sine + crook[value28 + 2] * cosine;
      ratio3 = 1 / (Math.sqrt(pair[3] * pair[3] + pair[4] * pair[4] + pair[5] * pair[5]) || 1);
      pair[3] *= ratio3;
      pair[4] *= ratio3;
      pair[5] *= ratio3;
      result12 += (result9 + pair[3] * value5.foreArm - result12) * value24;
      result13 += (result10 + pair[4] * value5.foreArm - result13) * value24;
      result14 += (result11 + pair[5] * value5.foreArm - result14) * value24;
    }
    ratio3 = 1 / (result12 * result12 + result13 * result13 + result14 * result14);
    const value37 = (result9 * result12 + result10 * result13 + result11 * result14) * ratio3;
    result9 -= value37 * result12;
    result10 -= value37 * result13;
    result11 -= value37 * result14;
    const value38 = result9 * twoBoneSolution.ux + result10 * twoBoneSolution.uy + result11 * twoBoneSolution.uz;
    const value39 = value24 >= 1 ? 0 : (1 - value24) * smoothMax(value38, .22 * twoBoneSolution.k + .6 * Math.sqrt(Math.max(0, result9 * result9 + result10 * result10 + result11 * result11 - value38 * value38)), .2 * twoBoneSolution.k + .001) - (1 - value24) * value38;
    result9 += twoBoneSolution.ux * value39;
    result10 += twoBoneSolution.uy * value39;
    result11 += twoBoneSolution.uz * value39;
    solveTwoBone(value4[value7], value4[value7 + 1], value4[value7 + 2], value4[value7] + result12, Math.max(value4[value7 + 1] + result13, this.floor + value5.H * .026), value4[value7 + 2] + result14, value5.upperArm, value5.foreArm, result9, result10, result11, .985);
    liftElbowAbove(this.floor + value5.H * .026, this.elbowed, x * 3);
    this.bend(value6, value6 + 1, 1);
  }
  crook = new Float64Array(6);
  crookV = new Float64Array(6);
  crookWas = new Float64Array(6);
  crookAt = [-9, -9];
  frame(value4, value5, value6, value7, value8, value9, value10) {
    const value11 = value4 ? -1 : 1;
    const value12 = value8 * value5 + value9 * value6 + value10 * value7;
    value8 -= value12 * value5;
    value9 -= value12 * value6;
    value10 -= value12 * value7;
    let magnitude = Math.sqrt(value8 * value8 + value9 * value9 + value10 * value10);
    if (magnitude < .001) {
      value8 = 0;
      value9 = -value7;
      value10 = value6;
      magnitude = Math.sqrt(value9 * value9 + value10 * value10) || 1;
    }
    value8 /= magnitude;
    value9 /= magnitude;
    value10 /= magnitude;
    const value13 = value11 * value5;
    const value14 = value11 * value6;
    const value15 = value11 * value7;
    basisQuaternion(this.t, 0, value13, value14, value15, -value8, -value9, -value10, -(value14 * value10 - value15 * value9), -(value15 * value8 - value13 * value10), -(value13 * value9 - value14 * value8));
  }
  wristOn(value4, value5, value6, value7, value8, value9, value10, value11) {
    const value12 = this.palm[value4];
    const ratio = 1 / (Math.hypot(value8[value10], value8[value10 + 1], value8[value10 + 2]) || 1);
    this.frame(value4, value8[value10] * ratio, value8[value10 + 1] * ratio, value8[value10 + 2] * ratio, value9[value10], value9[value10 + 1], value9[value10 + 2]);
    rotateVector(value11, 0, this.t, 0, value12[0], value12[1], value12[2]);
    value11[0] = value5 - value11[0];
    value11[1] = value6 - value11[1];
    value11[2] = value7 - value11[2];
  }
  hook(value4, value5, value6, value7, value8, value9, value10) {
    const value11 = this.hand[value4];
    const {
      G: value12,
      t: value13,
      v: value14
    } = this;
    const value15 = value4 ? -1 : 1;
    this.frame(value4, value8, 0, value9, 0, 1, 0);
    rotateVector(value14, 0, value12, 8, value15 * .75, 0, .5);
    this.carry(value4, value5, value6 - this.d.palm, value7, value13, motionLerp(value11.px, value14[0], .6), motionLerp(value11.py, value14[1] - .2, .6), motionLerp(value11.pz, value14[2], .6), value10);
  }
  grip(value4, value5, value6, value7, value8, value9, value10, value11, value12) {
    const value13 = this.hand[value4];
    const value14 = this.palm[value4];
    const {
      P: value15,
      d: value16,
      t: value17,
      v: value18
    } = this;
    const value19 = (clavicleBones[value4] + 1) * 3;
    let result2 = value8[value10];
    let result3 = value8[value10 + 1];
    let result4 = value8[value10 + 2];
    const ratio = 1 / (Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4) || 1);
    result2 *= ratio;
    result3 *= ratio;
    result4 *= ratio;
    this.steady(value4, value5 - value15[value19], value6 - value15[value19 + 1], value7 - value15[value19 + 2], 0, 0, 0);
    let result5 = motionLerp(value13.px, this.pole[0], value12);
    let result6 = motionLerp(value13.py, this.pole[1], value12);
    let result7 = motionLerp(value13.pz, this.pole[2], value12);
    inverseRotateVector(value18, 0, this.G, 8, value5 - value15[value19], value6 - value15[value19 + 1], value7 - value15[value19 + 2]);
    const ratio2 = 1 / (Math.sqrt(value18[0] * value18[0] + value18[1] * value18[1] + value18[2] * value18[2]) || 1);
    const value20 = motionSmoothstep(.05, .4, -value18[2] * ratio2) * motionSmoothstep(-.35, .1, value18[1] * ratio2);
    if (value20 > 0) {
      rotateVector(value18, 0, this.G, 8, value4 ? -.85 : .85, .5, .25);
      result5 = motionLerp(result5, value18[0], value20);
      result6 = motionLerp(result6, value18[1], value20);
      result7 = motionLerp(result7, value18[2], value20);
    }
    const magnitude = Math.sqrt(value9[value10] * value9[value10] + value9[value10 + 1] * value9[value10 + 1] + value9[value10 + 2] * value9[value10 + 2]);
    const value21 = motionSmoothstep(.02, .6, magnitude);
    let result8 = value15[value19];
    let result9 = value15[value19 + 1];
    let result10 = value15[value19 + 2];
    let value52 = value5;
    let value62 = value6;
    let value72 = value7;
    const ahead = this.ahead;
    rotateVector(ahead, 0, this.G, 8, 0, 0, .35);
    for (let index16 = 0; index16 < 3; index16++) {
      let result11 = value9[value10];
      let result12 = value9[value10 + 1];
      let result13 = value9[value10 + 2];
      if (value21 < 1) {
        result11 = value5 - result8;
        result12 = value6 - result9;
        result13 = value7 - result10;
        const ratio3 = 1 / (Math.sqrt(result11 * result11 + result12 * result12 + result13 * result13) || 1);
        result11 = result11 * ratio3 + ahead[0];
        result12 = result12 * ratio3 + ahead[1] + .42;
        result13 = result13 * ratio3 + ahead[2];
        if (value21 > 0) {
          const ratio4 = (1 - value21) / (Math.sqrt(result11 * result11 + result12 * result12 + result13 * result13) || 1);
          const ratio5 = value21 / magnitude;
          result11 = result11 * ratio4 + value9[value10] * ratio5;
          result12 = result12 * ratio4 + value9[value10 + 1] * ratio5;
          result13 = result13 * ratio4 + value9[value10 + 2] * ratio5;
        }
      }
      this.frame(value4, result2, result3, result4, result11, result12, result13);
      rotateVector(value18, 0, value17, 0, value14[0], value14[1], value14[2]);
      value52 = value5 - value18[0];
      value62 = value6 - value18[1];
      value72 = value7 - value18[2];
      if (value21 >= 1 || index16 === 2) {
        break;
      }
      this.steady(value4, value52 - value15[value19], value62 - value15[value19 + 1], value72 - value15[value19 + 2], result5, result6, result7);
      solveTwoBone(value15[value19], value15[value19 + 1], value15[value19 + 2], value52, value62, value72, value16.upperArm, value16.foreArm, this.pole[0], this.pole[1], this.pole[2], .955);
      result8 = twoBoneSolution.ex;
      result9 = twoBoneSolution.ey;
      result10 = twoBoneSolution.ez;
      const value22 = .85 * (1 - value21) * motionSmoothstep(.7, 1, -((twoBoneSolution.wx - result8) * result2 + (twoBoneSolution.wy - result9) * result3 + (twoBoneSolution.wz - result10) * result4) / value16.foreArm);
      if (value22 > 0) {
        rotateVector(value18, 0, this.G, 8, value4 ? -.85 : .85, 0, -.3);
        result2 += value18[0] * value22;
        result3 += value18[1] * value22;
        result4 += value18[2] * value22;
        const ratio6 = 1 / Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4);
        result2 *= ratio6;
        result3 *= ratio6;
        result4 *= ratio6;
      }
    }
    this.carry(value4, value52, value62, value72, value17, result5, result6, result7, value11, carryGrip);
  }
  strike(value4, value5, value6, value7, value8, value9, value10, value11) {
    const {
      P: value12,
      v: value13,
      pole,
      t: value14
    } = this;
    const value15 = (clavicleBones[value4] + 1) * 3;
    this.wristOn(value4, value5, value6, value7, value8, value9, value10, value13);
    const value16 = this.armLen * .965;
    const value17 = motionLerp(Math.min(1, value16 / (Math.hypot(value13[0] - value12[value15], value13[1] - value12[value15 + 1], value13[2] - value12[value15 + 2]) || 1)), 1, motionSmoothstep(.8, 1, value11));
    const value18 = motionLerp(value12[value15], value13[0], value17);
    const value19 = motionLerp(value12[value15 + 1], value13[1], value17);
    const value20 = motionLerp(value12[value15 + 2], value13[2], value17);
    this.steady(value4, value18 - value12[value15], value19 - value12[value15 + 1], value20 - value12[value15 + 2], 0, 0, 0);
    this.throws = true;
    this.carry(value4, value18, value19, value20, value14, pole[0], pole[1], pole[2], value11, carryStrike);
    this.throws = false;
  }
  throws = false;
  palms = new Float64Array(8);
  palmsAt = [-9, -9];
  sameWay(first, second) {
    const {
      q4,
      palms
    } = this;
    const value4 = first * 4;
    relativeQuaternion(q4, 12, q4, 4, q4, 8);
    const value5 = this.pictures - this.palmsAt[first];
    if ((second > .1 && value5 >= 0 && value5 < 3 ? q4[12] * palms[value4] + q4[13] * palms[value4 + 1] + q4[14] * palms[value4 + 2] + q4[15] * palms[value4 + 3] : q4[15]) < 0) {
      for (let index16 = 8; index16 < 16; index16++) {
        q4[index16] = -q4[index16];
      }
    }
    copyQuaternion(palms, value4, q4, 12);
    this.palmsAt[first] = this.pictures;
  }
  carry(hand, x, y, z, rotation, poleX, poleY, poleZ, weight, mode = carryDefault) {
    const point = this.hand[hand];
    const {
      P: value4,
      d: value5,
      v: value6,
      q4,
      pole
    } = this;
    const value7 = (clavicleBones[hand] + 1) * 3;
    const value8 = value4[value7];
    const value9 = value4[value7 + 1];
    const value10 = value4[value7 + 2];
    if (weight <= 0) {
      return;
    }
    if (weight >= .9995) {
      point.x = x;
      point.y = y;
      point.z = z;
      point.px = poleX;
      point.py = poleY;
      point.pz = poleZ;
      copyQuaternion(point.q, 0, rotation, 0);
      return;
    }
    copyQuaternion(q4, 8, rotation, 0);
    let result2 = point.x - value8;
    let result3 = point.y - value9;
    let result4 = point.z - value10;
    this.steady(hand, result2, result3, result4, point.px, point.py, point.pz);
    const value11 = pole[0];
    const value12 = pole[1];
    const value13 = pole[2];
    solveTwoBone(value8, value9, value10, point.x, point.y, point.z, value5.upperArm, value5.foreArm, pole[0], pole[1], pole[2], .955);
    this.frames(value8, value9, value10, 1, q4, -1, 0);
    relativeQuaternion(q4, 4, q4, 0, point.q, 0);
    let result5 = x - value8;
    let result6 = y - value9;
    let result7 = z - value10;
    this.steady(hand, result5, result6, result7, poleX, poleY, poleZ);
    poleX = pole[0];
    poleY = pole[1];
    poleZ = pole[2];
    solveTwoBone(value8, value9, value10, x, y, z, value5.upperArm, value5.foreArm, pole[0], pole[1], pole[2], .955);
    this.frames(value8, value9, value10, 1, q4, -1, 0);
    relativeQuaternion(q4, 8, q4, 0, q4, 8);
    if (this.throws) {
      this.sameWay(hand, weight);
      blendDirections(q4, 4, q4, 4, q4, 8, weight);
    } else {
      blendQuaternion(q4, 4, q4, 4, q4, 8, weight);
    }
    const value14 = Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4) || 1;
    const value15 = Math.sqrt(result5 * result5 + result6 * result6 + result7 * result7) || 1;
    result2 /= value14;
    result3 /= value14;
    result4 /= value14;
    result5 /= value15;
    result6 /= value15;
    result7 /= value15;
    let result8 = result2 + result5;
    let result9 = result3 + result6;
    let result10 = result4 + result7;
    const value16 = motionSmoothstep(1.1, .25, Math.sqrt(result8 * result8 + result9 * result9 + result10 * result10));
    if (value16 > 0) {
      if (this.throws) {
        rotateVector(value6, 0, this.G, 8, (hand ? -1 : 1) * .35, .95, -.2);
      } else {
        rotateVector(value6, 0, this.G, 8, (hand ? -1 : 1) * .5, -.55, .67);
      }
      const value17 = result2 - result5;
      const value18 = result3 - result6;
      const value19 = result4 - result7;
      const ratio = (value6[0] * value17 + value6[1] * value18 + value6[2] * value19) / (value17 * value17 + value18 * value18 + value19 * value19);
      result8 += (value6[0] - ratio * value17) * value16;
      result9 += (value6[1] - ratio * value18) * value16;
      result10 += (value6[2] - ratio * value19) * value16;
    }
    let ratio2 = 1 / (Math.sqrt(result8 * result8 + result9 * result9 + result10 * result10) || 1);
    const value20 = 1 - weight;
    const value21 = value20 * value20;
    const value22 = weight * weight;
    const value23 = 2 * value20 * weight * ratio2;
    let result11 = value21 * result2 + value23 * result8 + value22 * result5;
    let result12 = value21 * result3 + value23 * result9 + value22 * result6;
    let result13 = value21 * result4 + value23 * result10 + value22 * result7;
    ratio2 = 1 / (Math.sqrt(result11 * result11 + result12 * result12 + result13 * result13) || 1);
    result11 *= ratio2;
    result12 *= ratio2;
    result13 *= ratio2;
    ratio2 = motionLerp(value14, value15, weight);
    point.x = value8 + result11 * ratio2;
    point.y = value9 + result12 * ratio2;
    point.z = value10 + result13 * ratio2;
    let ratio3 = (value11 * result11 + value12 * result12 + value13 * result13) / Math.max(.05, 1 + result2 * result11 + result3 * result12 + result4 * result13);
    let result14 = value11 - ratio3 * (result2 + result11);
    let result15 = value12 - ratio3 * (result3 + result12);
    let result16 = value13 - ratio3 * (result4 + result13);
    ratio3 = (poleX * result11 + poleY * result12 + poleZ * result13) / Math.max(.05, 1 + result5 * result11 + result6 * result12 + result7 * result13);
    poleX -= ratio3 * (result5 + result11);
    poleY -= ratio3 * (result6 + result12);
    poleZ -= ratio3 * (result7 + result13);
    const value24 = result12 * result16 - result13 * result15;
    const value25 = result13 * result14 - result11 * result16;
    const value26 = result11 * result15 - result12 * result14;
    const value27 = mode * 2 + hand;
    const value28 = this.pictures - this.roundAt[value27];
    let angle = Math.atan2(value24 * poleX + value25 * poleY + value26 * poleZ, result14 * poleX + result15 * poleY + result16 * poleZ);
    if (value28 >= 0 && value28 < 3 && Math.abs(angle) > 2 && angle * this.round[value27] < 0 && Math.abs(angle) > 2 * Math.PI - 4.3) {
      angle -= 2 * Math.PI * Math.sign(angle);
    }
    this.round[value27] = angle;
    this.roundAt[value27] = this.pictures;
    angle *= weight;
    ratio3 = Math.cos(angle);
    const sine = Math.sin(angle);
    result14 = result14 * ratio3 + value24 * sine;
    result15 = result15 * ratio3 + value25 * sine;
    result16 = result16 * ratio3 + value26 * sine;
    point.px = result14;
    point.py = result15;
    point.pz = result16;
    this.steady(hand, point.x - value8, point.y - value9, point.z - value10, point.px, point.py, point.pz);
    solveTwoBone(value8, value9, value10, point.x, point.y, point.z, value5.upperArm, value5.foreArm, pole[0], pole[1], pole[2], .955);
    this.frames(value8, value9, value10, 1, q4, -1, 0);
    multiplyQuaternion(point.q, 0, q4, 0, q4, 4);
  }
  round = new Float64Array(carryModeCount * 2);
  roundAt = new Int32Array(carryModeCount * 2).fill(-9);
  keep(value4, value5, value6, value7, value8, value9, value10, value11, value12) {
    const {
      G: value13,
      P: value14,
      old
    } = this;
    const value15 = value4 * 13;
    inverseRotateVector(old, value15, value13, 8, value5 - value14[6], value6 - value14[7], value7 - value14[8]);
    inverseRotateVector(old, value15 + 3, value13, 8, value10, value11, value12);
    relativeQuaternion(old, value15 + 6, value13, 8, value8, value9);
    old[value15 + 10] = this.was[value4 * 3];
    old[value15 + 11] = this.was[value4 * 3 + 1];
    old[value15 + 12] = this.was[value4 * 3 + 2];
  }
  recall(x, y, z) {
    const {
      G: value4,
      P: value5,
      old,
      v: value6
    } = this;
    const value7 = x * 13;
    const value8 = .05 * (1 - Math.exp(-y / .05));
    rotateVector(value6, 0, value4, 8, old[value7] + old[value7 + 3] * value8, old[value7 + 1] + old[value7 + 4] * value8, old[value7 + 2] + old[value7 + 5] * value8);
    const value9 = value5[6] + value6[0];
    const value10 = value5[7] + value6[1];
    const value11 = value5[8] + value6[2];
    rotateVector(value6, 3, value4, 8, old[value7 + 10], old[value7 + 11], old[value7 + 12]);
    multiplyQuaternion(this.t, 0, value4, 8, old, value7 + 6);
    this.carry(x, value9, value10, value11, this.t, value6[3], value6[4], value6[5], z, carryRecalled);
  }
  lay(value4, value5, value6, value7, value8) {
    const {
      G: value9,
      P: value10,
      v: value11,
      h2,
      t: value12,
      unit,
      d: value13
    } = this;
    const value14 = this.hand[value4];
    const value15 = value7 ? -1 : 1;
    const value16 = this.palm[value4];
    const [bodySegment, bodySegment2] = bodySegments[value7 ? contactSegments[value5.on] : value5.on];
    const value17 = value5.at.length - 1;
    const minValue = Math.min(value17, Math.floor(value6 * value17));
    const minValue2 = Math.min(value17, minValue + 1);
    const value18 = motionSmoothstep(0, 1, value6 * value17 - minValue);
    const value19 = value5.at[minValue];
    const value20 = value5.at[minValue2];
    rotateVector(h2, 0, value9, bodySegment2 * 4, motionLerp(value19[0], value20[0], value18) * value15 * unit, motionLerp(value19[1], value20[1], value18) * unit, motionLerp(value19[2], value20[2], value18) * unit);
    const value21 = value10[bodySegment * 3] + h2[0];
    const value22 = value10[bodySegment * 3 + 1] + h2[1];
    const value23 = value10[bodySegment * 3 + 2] + h2[2];
    rotateVector(value11, 0, value9, bodySegment2 * 4, value5.n[0] * value15, value5.n[1], value5.n[2]);
    rotateVector(value11, 3, value9, bodySegment2 * 4, value5.f[0] * value15, value5.f[1], value5.f[2]);
    const ratio = 1 / (Math.sqrt(value11[0] * value11[0] + value11[1] * value11[1] + value11[2] * value11[2]) || 1);
    this.frame(value4, value11[0] * ratio, value11[1] * ratio, value11[2] * ratio, value11[3], value11[4], value11[5]);
    rotateVector(h2, 0, value12, 0, value16[0] + (value4 ? -ballRadius : ballRadius), -value13.palm * .6, 0);
    const value24 = value5.e;
    if (value24) {
      rotateVector(value11, 0, value9, chestBone * 4, value24[0] * value15, value24[1], value24[2]);
    } else {
      value11[0] = value14.px;
      value11[1] = value14.py;
      value11[2] = value14.pz;
    }
    this.carry(value4, value21 - h2[0], value22 - h2[1], value23 - h2[2], value12, value11[0], value11[1], value11[2], value8, carryLay);
  }
  reach(hand, dx, dy, dz, weight) {
    const point = this.hand[hand];
    const {
      P: value4,
      d: value5,
      t: value6,
      q4,
      pole
    } = this;
    const value7 = (clavicleBones[hand] + 1) * 3;
    const value8 = value4[value7];
    const value9 = value4[value7 + 1];
    const value10 = value4[value7 + 2];
    const value11 = value8 + dx;
    const value12 = value9 + dy;
    const value13 = value10 + dz;
    this.steady(hand, point.x - value8, point.y - value9, point.z - value10, point.px, point.py, point.pz);
    solveTwoBone(value8, value9, value10, point.x, point.y, point.z, value5.upperArm, value5.foreArm, pole[0], pole[1], pole[2], .955);
    this.frames(value8, value9, value10, 1, q4, -1, 0);
    relativeQuaternion(q4, 4, q4, 0, point.q, 0);
    this.steady(hand, value11 - value8, value12 - value9, value13 - value10, point.px, point.py, point.pz);
    solveTwoBone(value8, value9, value10, value11, value12, value13, value5.upperArm, value5.foreArm, pole[0], pole[1], pole[2], .955);
    this.frames(value8, value9, value10, 1, q4, -1, 0);
    multiplyQuaternion(value6, 0, q4, 0, q4, 4);
    this.carry(hand, value11, value12, value13, value6, point.px, point.py, point.pz, weight, carryReach);
  }
  together() {
    const meant = this.meant;
    return motionSmoothstep(.85, .5, Math.hypot(meant[0] - meant[3], meant[1] - meant[4], meant[2] - meant[5]));
  }
  assist(value4, value5, value6, value7, value8, value9) {
    const {
      G: value10,
      v: value11,
      h2
    } = this;
    const value12 = 1 - value4;
    const value13 = value12 ? -1 : 1;
    if (Math.abs(value8[value9]) + Math.abs(value8[value9 + 1]) + Math.abs(value8[value9 + 2]) > .001) {
      rotateVector(h2, 0, value10, 8, value8[value9], value8[value9 + 1], value8[value9 + 2]);
    } else {
      const value14 = this.palm[value4];
      rotateVector(value11, 0, this.hand[value4].q, 0, -value14[0], 0, 0);
      inverseRotateVector(value11, 0, value10, 8, value11[0], value11[1], value11[2]);
      const ratio = 1 / (Math.hypot(value11[0], value11[1], value11[2]) || 1);
      rotateVector(h2, 0, value10, 8, value13 * Math.max(Math.abs(value11[0] * ratio), .6), value11[1] * ratio * .6, value11[2] * ratio * .6);
    }
    this.grip(value12, value5, value6, value7, h2, gripOffsetScratch, 0, 1, .6);
  }
  save(first, second) {
    const point = this.hand[first];
    const own = this.own;
    const value4 = second * 10;
    own[value4] = point.x;
    own[value4 + 1] = point.y;
    own[value4 + 2] = point.z;
    copyQuaternion(own, value4 + 3, point.q, 0);
    own[value4 + 7] = point.px;
    own[value4 + 8] = point.py;
    own[value4 + 9] = point.pz;
  }
  load(x, y, z) {
    const own = this.own;
    const value4 = y * 10;
    copyQuaternion(this.t, 0, own, value4 + 3);
    this.carry(x, own[value4], own[value4 + 1], own[value4 + 2], this.t, own[value4 + 7], own[value4 + 8], own[value4 + 9], z);
  }
  onFingertip(x, y, z) {
    const {
      G: value4,
      P: value5,
      d: value6
    } = this;
    const value7 = clavicleBones[x] + 3;
    rotateVector(z, 0, value4, value7 * 4, 0, -value6.palm, 0);
    const value8 = value5[value7 * 3] + z[0];
    const value9 = value5[value7 * 3 + 1] + z[1];
    const value10 = value5[value7 * 3 + 2] + z[2];
    rotateVector(z, 0, value4, (value7 + 1) * 4, 0, -value6.fingers * .92, 0);
    z[0] += value8;
    z[1] += value9 + y * .98;
    z[2] += value10;
  }
  onArms(x, y, z) {
    const value4 = motionUnit(x) * (handChain.length - 1);
    const minValue = Math.min(handChain.length - 2, Math.floor(value4));
    const value5 = value4 - minValue;
    this.rollPoint(minValue, z, 0);
    this.rollPoint(minValue + 1, z, 3);
    for (let index16 = 0; index16 < 3; index16++) {
      z[index16] = motionLerp(z[index16], z[index16 + 3], value5);
    }
    z[1] += y;
  }
  rollPoint(x, y, z) {
    const {
      P: value4,
      G: value5,
      d: value6
    } = this;
    const value7 = handChain[x];
    const value8 = x === 0 || x === handChain.length - 1;
    const matches = value7 === neckBone;
    const value9 = value6.H * .034;
    rotateVector(y, z, value5, value7 * 4, 0, value8 ? -value6.palm * .8 : 0, 0);
    y[z] += value4[value7 * 3];
    y[z + 1] += value4[value7 * 3 + 1] + value9 * (value8 ? .35 : matches ? .4 : 1);
    y[z + 2] += value4[value7 * 3 + 2] - (matches ? value9 * 2.6 : 0);
  }
  shoulder(value4) {
    return (clavicleBones[value4] + 1) * 3;
  }
  ballInPalm(first, second) {
    const value4 = this.palm[first];
    const point = this.hand[first];
    rotateVector(second, 0, point.q, 0, value4[0], value4[1], value4[2]);
    second[0] += point.x;
    second[1] += point.y;
    second[2] += point.z;
  }
  bend(x, y, z) {
    const {
      P: value4,
      G: value5
    } = this;
    const value6 = x * 3;
    const value7 = y * 3;
    this.frames(value4[value6], value4[value6 + 1], value4[value6 + 2], z, value5, x * 4, y * 4);
    value4[value7] = twoBoneSolution.ex;
    value4[value7 + 1] = twoBoneSolution.ey;
    value4[value7 + 2] = twoBoneSolution.ez;
  }
  tame(value4, value5, value6, value7, value8) {
    const {
      G: value9,
      l: value10,
      kept
    } = this;
    const value11 = twistRate * this.dt;
    let enabled2 = false;
    for (let index16 = 0; index16 < 2; index16++) {
      const value12 = value4 + index16;
      const value13 = boneParentIndices[value12] * 4;
      const value14 = (value5 * 2 + index16) * 4;
      relativeQuaternion(value10, 0, value9, value13, value9, value12 * 4);
      if (this.dt >= 0 && !value8) {
        const value15 = 2 * Math.acos(Math.min(1, Math.abs(value10[0] * kept[value14] + value10[1] * kept[value14 + 1] + value10[2] * kept[value14 + 2] + value10[3] * kept[value14 + 3])));
        if (value15 > value11) {
          blendQuaternion(value10, 0, kept, value14, value10, 0, value11 / value15);
          enabled2 = true;
        }
      }
      copyQuaternion(kept, value14, value10, 0);
      if (enabled2) {
        multiplyQuaternion(value9, value12 * 4, value9, value13, value10, 0);
      }
    }
    if (enabled2) {
      this.joint(value4 + 1, value4, 0, -value6, 0);
      this.joint(value4 + 2, value4 + 1, 0, -value7, 0);
    }
    return enabled2;
  }
  frames(value4, value5, value6, value7, value8, value9, value10) {
    let result2 = twoBoneSolution.ex - value4;
    let result3 = twoBoneSolution.ey - value5;
    let result4 = twoBoneSolution.ez - value6;
    let ratio = 1 / Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4);
    result2 *= ratio;
    result3 *= ratio;
    result4 *= ratio;
    let result5 = twoBoneSolution.wx - twoBoneSolution.ex;
    let result6 = twoBoneSolution.wy - twoBoneSolution.ey;
    let result7 = twoBoneSolution.wz - twoBoneSolution.ez;
    ratio = 1 / Math.sqrt(result5 * result5 + result6 * result6 + result7 * result7);
    result5 *= ratio;
    result6 *= ratio;
    result7 *= ratio;
    let result8 = -value7 * twoBoneSolution.ux;
    let result9 = -value7 * twoBoneSolution.uy;
    let result10 = -value7 * twoBoneSolution.uz;
    const value11 = result8 * result2 + result9 * result3 + result10 * result4;
    result8 -= value11 * result2;
    result9 -= value11 * result3;
    result10 -= value11 * result4;
    ratio = 1 / Math.sqrt(result8 * result8 + result9 * result9 + result10 * result10);
    result8 *= ratio;
    result9 *= ratio;
    result10 *= ratio;
    const value12 = -(result3 * result10 - result4 * result9);
    const value13 = -(result4 * result8 - result2 * result10);
    const value14 = -(result2 * result9 - result3 * result8);
    if (value9 >= 0) {
      basisQuaternion(value8, value9, value12, value13, value14, -result2, -result3, -result4, result8, result9, result10);
    }
    basisQuaternion(value8, value10, value12, value13, value14, -result5, -result6, -result7, -(value13 * result7 - value14 * result6), -(value14 * result5 - value12 * result7), -(value12 * result6 - value13 * result5));
  }
  hip(value4) {
    const value5 = this.d;
    this.joint(thighBones[value4], hipsBone, (value4 ? -1 : 1) * value5.hipHalf, -value5.hipDrop, 0);
  }
  legPose(first, second) {
    const value4 = first ? -1 : 1;
    const legChannelOffset = legChannelOffsets[first];
    const thighBone = thighBones[first];
    const {
      G: value5,
      P: value6,
      d: value7,
      t: value8,
      v: value9
    } = this;
    const point = this.foot[first];
    this.hip(first);
    copyQuaternion(value8, 0, value5, 0);
    appendRotation(value8, 0, -second[legChannelOffset + thighPitch] * toRadians, 0, value4 * second[legChannelOffset + thighSpread] * toRadians);
    rotateLocalY(value8, 0, value4 * second[legChannelOffset + thighTwist] * toRadians);
    rotateVector(value9, 0, value8, 0, 0, -value7.thigh, 0);
    rotateVector(value9, 3, value8, 0, 0, 0, 1);
    point.px = value9[3];
    point.py = value9[4];
    point.pz = value9[5];
    point.x = value6[thighBone * 3] + value9[0];
    point.y = value6[thighBone * 3 + 1] + value9[1];
    point.z = value6[thighBone * 3 + 2] + value9[2];
    rotateLocalX(value8, 0, second[legChannelOffset + kneeBend] * toRadians);
    rotateVector(value9, 0, value8, 0, 0, -value7.shin, 0);
    point.x += value9[0];
    point.y += value9[1];
    point.z += value9[2];
    rotateLocalX(value8, 0, second[legChannelOffset + anklePitch] * toRadians);
    rotateLocalZ(value8, 0, value4 * second[legChannelOffset + ankleRoll] * toRadians);
    copyQuaternion(point.q, 0, value8, 0);
  }
  led = new Float64Array(12);
  ledAt = [-1, -1];
  pictures = 0;
  passes(first, second) {
    const {
      G: value4,
      P: value5,
      d: value6,
      v: value7,
      led
    } = this;
    const point = this.foot[first];
    const value8 = thighBones[first] * 3;
    const value9 = first * 6;
    const value10 = point.x - value5[value8];
    const value11 = point.y - value5[value8 + 1];
    const value12 = point.z - value5[value8 + 2];
    const value13 = Math.sqrt(value10 * value10 + value11 * value11 + value12 * value12) || 1e-6;
    const value14 = legSnapScale * Math.sqrt(value6.thigh * value6.thigh + value6.shin * value6.shin - value6.thigh * value6.shin * kneeFlexionLimit);
    inverseRotateVector(value7, 0, value4, hipsBone * 4, value10 / value13, value11 / value13, value12 / value13);
    if (this.ledAt[first] !== this.pictures) {
      led.copyWithin(value9 + 3, value9, value9 + 3);
      if (this.ledAt[first] < 0 || this.dt < 0) {
        led.set([value7[0], value7[1], value7[2]], value9 + 3);
      }
      this.ledAt[first] = this.pictures;
    }
    if (this.dt > 1e-4 && second > 0 && value13 < value14 * 2) {
      const value15 = value9 + 3;
      const value16 = motionClamp(value7[0] * led[value15] + value7[1] * led[value15 + 1] + value7[2] * led[value15 + 2], -1, 1);
      const value17 = Math.acos(value16);
      const ratio = kneeBlendRate * this.dt / (1.001 - motionSmoothstep(value14, value14 * 2, value13));
      if (value17 > ratio) {
        const value18 = motionSmoothstep(-.8, -1, value16) * .5;
        value7[1] -= .4 * value18;
        value7[2] -= .9 * value18;
        const value19 = value7[0] * led[value15] + value7[1] * led[value15 + 1] + value7[2] * led[value15 + 2];
        const value20 = value7[0] - value19 * led[value15];
        const value21 = value7[1] - value19 * led[value15 + 1];
        const value22 = value7[2] - value19 * led[value15 + 2];
        const ratio2 = Math.sin(ratio) / (Math.sqrt(value20 * value20 + value21 * value21 + value22 * value22) || 1);
        const cosine = Math.cos(ratio);
        const value23 = Math.max(value13, value14) * second + value13 * (1 - second);
        value7[0] = led[value15] * cosine + value20 * ratio2;
        value7[1] = led[value15 + 1] * cosine + value21 * ratio2;
        value7[2] = led[value15 + 2] * cosine + value22 * ratio2;
        led[value9] = value7[0];
        led[value9 + 1] = value7[1];
        led[value9 + 2] = value7[2];
        rotateVector(value7, 0, value4, hipsBone * 4, value7[0] * value23, value7[1] * value23, value7[2] * value23);
        point.x = value5[value8] + value7[0];
        point.y = value5[value8 + 1] + value7[1];
        point.z = value5[value8 + 2] + value7[2];
        return;
      }
    }
    led[value9] = value7[0];
    led[value9 + 1] = value7[1];
    led[value9 + 2] = value7[2];
  }
  legSolve(first, second) {
    const thighBone = thighBones[first];
    const {
      G: value4,
      P: value5,
      d: value6,
      t: value7
    } = this;
    const point = this.foot[first];
    this.hip(first);
    this.passes(first, second);
    const value8 = point.x - value5[thighBone * 3];
    const value9 = point.z - value5[thighBone * 3 + 2];
    let result2 = point.y - value5[thighBone * 3 + 1];
    if (second > 0 && result2 < 0) {
      const value10 = 1.2 * Math.sqrt(value6.thigh * value6.thigh + value6.shin * value6.shin - value6.thigh * value6.shin * kneeFlexionLimit);
      const magnitude = Math.sqrt(Math.max(0, value10 * value10 - value8 * value8 - value9 * value9));
      const value11 = motionSmoothstep(.45, .7, (value5[thighBone * 3 + 1] - this.floor) / value6.hipsY);
      if (magnitude > 0 && value11 > 0) {
        result2 -= (smoothMax(-result2, magnitude, .3 * value10) + result2) * value11;
        point.y = value5[thighBone * 3 + 1] + result2;
      }
    }
    this.pole[0] = point.px;
    this.pole[1] = point.py;
    this.pole[2] = point.pz;
    this.hinge(2 + first, hipsBone, value8, result2, value9);
    solveTwoBone(value5[thighBone * 3], value5[thighBone * 3 + 1], value5[thighBone * 3 + 2], point.x, point.y, point.z, value6.thigh, value6.shin, this.pole[0], this.pole[1], this.pole[2], .975);
    if (liftElbowAbove(this.floor + this.shinR * .9)) {
      this.leant(2 + first, hipsBone);
    }
    this.bend(thighBone, thighBone + 1, -1);
    const value12 = (thighBone + 2) * 3;
    if (!this.tame(thighBone, 2 + first, value6.thigh, value6.shin, second <= 0)) {
      value5[value12] = twoBoneSolution.wx;
      value5[value12 + 1] = twoBoneSolution.wy;
      value5[value12 + 2] = twoBoneSolution.wz;
    }
    this.shoe(first, second);
  }
  shoe(first, second) {
    const thighBone = thighBones[first];
    const {
      G: value4,
      d: value5,
      t: value6
    } = this;
    const value7 = this.foot[first];
    copyQuaternion(value4, (thighBone + 2) * 4, value7.q, 0);
    if (second > 0) {
      relativeQuaternion(value6, 0, value4, (thighBone + 1) * 4, value7.q, 0);
      const value8 = 2 * Math.acos(Math.min(1, Math.abs(value6[3])));
      if (value8 > twistLimit) {
        const value9 = motionLerp(1, Math.sin(twistLimit * .5) / Math.sin(value8 * .5), second);
        const value10 = value6[3] < 0 ? -1 : 1;
        writeQuaternion(value6, 0, value6[0] * value9 * value10, value6[1] * value9 * value10, value6[2] * value9 * value10, motionLerp(Math.abs(value6[3]), Math.cos(twistLimit * .5), second));
        normalizeQuaternion(value6, 0);
        multiplyQuaternion(value4, (thighBone + 2) * 4, value4, (thighBone + 1) * 4, value6, 0);
        copyQuaternion(value7.q, 0, value4, (thighBone + 2) * 4);
      }
    }
    this.joint(thighBone + 3, thighBone + 2, 0, -value5.toeDrop, value5.toeFwd);
    copyQuaternion(value4, (thighBone + 3) * 4, value7.q, 0);
    rotateLocalX(value4, (thighBone + 3) * 4, -this.toe[first]);
  }
  pair = new Float64Array(6);
  hinged(value4, value5, value6, value7, value8, value9, value10) {
    const value11 = value7 * value4[0] + value8 * value4[1] + value9 * value4[2];
    const value12 = value4[0] * value4[3] + value4[1] * value4[4] + value4[2] * value4[5];
    let result2 = value7 + value10 * (value4[3] - value12 * value4[0]) - (1 - value10) * value11 * value4[0];
    let result3 = value8 + value10 * (value4[4] - value12 * value4[1]) - (1 - value10) * value11 * value4[1];
    let result4 = value9 + value10 * (value4[5] - value12 * value4[2]) - (1 - value10) * value11 * value4[2];
    let ratio = 1 / (Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4) || 1);
    result2 *= ratio;
    result3 *= ratio;
    result4 *= ratio;
    const value13 = result2 * value4[3] + result3 * value4[4] + result4 * value4[5];
    const magnitude = Math.sqrt(value12 * value12 + value13 * value13);
    const value14 = value13 < 0 && value12 < 0 ? Math.PI : Math.atan2(value13, value12);
    const value15 = -smoothMax(-smoothMax(value14, value5, .08), -value6, .12);
    const value16 = magnitude * Math.cos(value15) - value12;
    const value17 = magnitude * Math.sin(value15) - value13;
    for (let index16 = 0; index16 < 3; index16++) {
      value4[3 + index16] += value4[index16] * value16 + (index16 === 0 ? result2 : index16 === 1 ? result3 : result4) * value17;
    }
    ratio = 1 / (Math.sqrt(value4[3] * value4[3] + value4[4] * value4[4] + value4[5] * value4[5]) || 1);
    value4[3] *= ratio;
    value4[4] *= ratio;
    value4[5] *= ratio;
  }
  heavy = new Float64Array(48);
  face = 0;
  known = [0, 0];
  swings = [false, false];
  swung(value4, value5, value6, value7, value8, value9) {
    const {
      P: value10,
      d: value11,
      heavy,
      was,
      G: value12
    } = this;
    const point = this.foot[value4];
    const thighBone = thighBones[value4];
    const value13 = thighBone * 3;
    const value14 = value4 * 24;
    const sine = Math.sin(this.face);
    const cosine = Math.cos(this.face);
    const ratio = 1 / value11.thigh;
    const ratio2 = 1 / value11.shin;
    let result2 = (value10[value13 + 3] - value10[value13]) * ratio;
    let result3 = (value10[value13 + 4] - value10[value13 + 1]) * ratio;
    let result4 = (value10[value13 + 5] - value10[value13 + 2]) * ratio;
    let result5 = (value10[value13 + 6] - value10[value13 + 3]) * ratio2;
    let result6 = (value10[value13 + 8] - value10[value13 + 5]) * ratio2;
    let result7 = (value10[value13 + 7] - value10[value13 + 4]) * ratio2;
    let result8 = result2 * cosine + result4 * sine;
    let result9 = result4 * cosine - result2 * sine;
    let result10 = result5 * cosine + result6 * sine;
    let result11 = result6 * cosine - result5 * sine;
    if (this.dt < 0) {
      this.known[value4] = 0;
    }
    if (value8 < 1e-4) {
      if (this.known[value4] < 2 || value5 <= 0) {
        return;
      }
    } else if (this.known[value4] < 2 || value5 <= 0) {
      const value15 = this.known[value4] ? 1 / value8 : 0;
      heavy[value14 + 3] = (result8 - heavy[value14]) * value15;
      heavy[value14 + 4] = (result3 - heavy[value14 + 1]) * value15;
      heavy[value14 + 5] = (result9 - heavy[value14 + 2]) * value15;
      heavy[value14 + 15] = (result10 - heavy[value14 + 12]) * value15;
      heavy[value14 + 16] = (result7 - heavy[value14 + 13]) * value15;
      heavy[value14 + 17] = (result11 - heavy[value14 + 14]) * value15;
      heavy[value14] = result8;
      heavy[value14 + 1] = result3;
      heavy[value14 + 2] = result9;
      heavy[value14 + 12] = result10;
      heavy[value14 + 13] = result7;
      heavy[value14 + 14] = result11;
      heavy.fill(0, value14 + 6, value14 + 12);
      heavy.fill(0, value14 + 18, value14 + 24);
      this.swings[value4] = false;
      this.kept.copyWithin(32 + value4 * 8, 16 + value4 * 8, 24 + value4 * 8);
      this.known[value4] = Math.min(2, this.known[value4] + 1);
      value9[value4 * 2] = value9[value4 * 2 + 1] = 0;
      return;
    } else {
      if (!this.swings[value4]) {
        for (let index16 = value14 + 3; index16 < value14 + 18; index16 += 12) {
          const magnitude = Math.sqrt(heavy[index16] * heavy[index16] + heavy[index16 + 1] * heavy[index16 + 1] + heavy[index16 + 2] * heavy[index16 + 2]);
          const value16 = magnitude > velocityLimit ? velocityLimit / magnitude : 1;
          heavy[index16] *= value16;
          heavy[index16 + 1] *= value16;
          heavy[index16 + 2] *= value16;
        }
        this.swings[value4] = true;
      }
      const value17 = 1 + massStiffnessBoost * (1 - value6);
      smoothPoseVector(heavy, value14, result8, result3, result9, massSpring[0] * value17, massSpring[1] * value17, value8);
      smoothPoseVector(heavy, value14 + 12, result10, result7, result11, massSpring[2] * value17, massSpring[3] * value17, value8);
      for (let index17 = value14 + 6; index17 < value14 + 24; index17 += 12) {
        const magnitude2 = Math.sqrt(heavy[index17] * heavy[index17] + heavy[index17 + 1] * heavy[index17 + 1] + heavy[index17 + 2] * heavy[index17 + 2]);
        if (magnitude2 > 1) {
          heavy[index17] /= magnitude2;
          heavy[index17 + 1] /= magnitude2;
          heavy[index17 + 2] /= magnitude2;
        }
      }
    }
    if (Math.abs(heavy[value14 + 6]) + Math.abs(heavy[value14 + 7]) + Math.abs(heavy[value14 + 8]) + Math.abs(heavy[value14 + 18]) + Math.abs(heavy[value14 + 19]) + Math.abs(heavy[value14 + 20]) < 1e-4) {
      this.kept.copyWithin(32 + value4 * 8, 16 + value4 * 8, 24 + value4 * 8);
      return;
    }
    const value18 = result2 * twoBoneSolution.dx + result3 * twoBoneSolution.dy + result4 * twoBoneSolution.dz;
    const value19 = result2 * twoBoneSolution.ux + result3 * twoBoneSolution.uy + result4 * twoBoneSolution.uz;
    const value20 = twoBoneSolution.dx * value19 - twoBoneSolution.ux * value18;
    const value21 = twoBoneSolution.dy * value19 - twoBoneSolution.uy * value18;
    const value22 = twoBoneSolution.dz * value19 - twoBoneSolution.uz * value18;
    const value23 = vectorLength(heavy[value14 + 6], heavy[value14 + 7], heavy[value14 + 8]);
    const value24 = vectorLength(heavy[value14 + 18], heavy[value14 + 19], heavy[value14 + 20]);
    result8 += heavy[value14 + 6] * value23;
    result3 += heavy[value14 + 7] * value23;
    result9 += heavy[value14 + 8] * value23;
    result10 += heavy[value14 + 18] * value24;
    result7 += heavy[value14 + 19] * value24;
    result11 += heavy[value14 + 20] * value24;
    let ratio3 = 1 / Math.sqrt(result8 * result8 + result3 * result3 + result9 * result9);
    result2 = (result8 * cosine - result9 * sine) * ratio3;
    result3 *= ratio3;
    result4 = (result8 * sine + result9 * cosine) * ratio3;
    ratio3 = 1 / Math.sqrt(result10 * result10 + result7 * result7 + result11 * result11);
    result5 = (result10 * cosine - result11 * sine) * ratio3;
    result7 *= ratio3;
    result6 = (result10 * sine + result11 * cosine) * ratio3;
    const pair = this.pair;
    pair[0] = result2;
    pair[1] = result3;
    pair[2] = result4;
    pair[3] = result5;
    pair[4] = result7;
    pair[5] = result6;
    this.hinged(pair, .32, 2.55, value20, value21, value22, 0);
    result5 = pair[3];
    result7 = pair[4];
    result6 = pair[5];
    twoBoneSolution.ex = value10[value13] + result2 * value11.thigh;
    twoBoneSolution.ey = value10[value13 + 1] + result3 * value11.thigh;
    twoBoneSolution.ez = value10[value13 + 2] + result4 * value11.thigh;
    twoBoneSolution.wx = twoBoneSolution.ex + result5 * value11.shin;
    twoBoneSolution.wy = twoBoneSolution.ey + result7 * value11.shin;
    twoBoneSolution.wz = twoBoneSolution.ez + result6 * value11.shin;
    const value25 = twoBoneSolution.wx - point.x;
    const value26 = twoBoneSolution.wz - point.z;
    value9[value4 * 2] = value25 * cosine + value26 * sine;
    value9[value4 * 2 + 1] = value26 * cosine - value25 * sine;
    let result12 = result2 * value11.thigh + result5 * value11.shin;
    let result13 = result3 * value11.thigh + result7 * value11.shin;
    let result14 = result4 * value11.thigh + result6 * value11.shin;
    ratio3 = 1 / Math.sqrt(result12 * result12 + result13 * result13 + result14 * result14);
    result12 *= ratio3;
    result13 *= ratio3;
    result14 *= ratio3;
    let result15 = result2 - result5;
    let result16 = result3 - result7;
    let result17 = result4 - result6;
    const value27 = result15 * result12 + result16 * result13 + result17 * result14;
    result15 -= value27 * result12;
    result16 -= value27 * result13;
    result17 -= value27 * result14;
    ratio3 = 1 / (Math.sqrt(result15 * result15 + result16 * result16 + result17 * result17) || 1);
    twoBoneSolution.ux = result15 * ratio3;
    twoBoneSolution.uy = result16 * ratio3;
    twoBoneSolution.uz = result17 * ratio3;
    if (value6 < 1) {
      solveTwoBone(value10[value13], value10[value13 + 1], value10[value13 + 2], twoBoneSolution.wx, motionLerp(point.y, twoBoneSolution.wy, value6), twoBoneSolution.wz, value11.thigh, value11.shin, twoBoneSolution.ux, twoBoneSolution.uy, twoBoneSolution.uz, .975);
    }
    inverseRotateVector(was, (2 + value4) * 3, value12, hipsBone * 4, twoBoneSolution.ux, twoBoneSolution.uy, twoBoneSolution.uz);
    this.bend(thighBone, thighBone + 1, -1);
    if (!this.tame(thighBone, 4 + value4, value11.thigh, value11.shin, false)) {
      value10[value13 + 6] = twoBoneSolution.wx;
      value10[value13 + 7] = twoBoneSolution.wy;
      value10[value13 + 8] = twoBoneSolution.wz;
    }
    point.x = value10[value13 + 6];
    point.y = value10[value13 + 7];
    point.z = value10[value13 + 8];
    point.px = twoBoneSolution.ux;
    point.py = twoBoneSolution.uy;
    point.pz = twoBoneSolution.uz;
    for (let index18 = 0; index18 < 2; index18++) {
      copyQuaternion(this.kept, ((2 + value4) * 2 + index18) * 4, this.kept, ((4 + value4) * 2 + index18) * 4);
    }
    this.shoe(value4, value7);
  }
  footOn(value4, value5, value6, value7, value8, value9, value10, point, value11) {
    const value12 = this.d;
    const value13 = this.t;
    let result2;
    let result3;
    const sine = Math.sin(value9);
    const cosine = Math.cos(value9);
    if (value9 >= 0) {
      result2 = value12.ankleH - value12.toeDrop + value12.toeDrop * cosine + value12.toeFwd * sine;
      result3 = value12.toeFwd + value12.toeDrop * sine - value12.toeFwd * cosine;
    } else {
      result2 = value12.ankleH * cosine - this.heelBack * sine;
      result3 = -this.heelBack + value12.ankleH * sine + this.heelBack * cosine;
    }
    const sine2 = Math.sin(value8);
    const cosine2 = Math.cos(value8);
    writeQuaternion(value13, 0, 0, 0, 0, 1);
    rotateLocalY(value13, 0, value8);
    rotateLocalX(value13, 0, value9);
    rotateLocalZ(value13, 0, (value4 ? -1 : 1) * value10);
    if (value11 >= 1) {
      point.x = value5 + sine2 * result3;
      point.y = value6 + result2;
      point.z = value7 + cosine2 * result3;
      copyQuaternion(point.q, 0, value13, 0);
    } else {
      point.x = motionLerp(point.x, value5 + sine2 * result3, value11);
      point.y = motionLerp(point.y, value6 + result2, value11);
      point.z = motionLerp(point.z, value7 + cosine2 * result3, value11);
      blendQuaternion(point.q, 0, point.q, 0, value13, 0, value11);
    }
  }
  edge(first, point) {
    const {
      P: value4,
      d: value5,
      v: value6,
      t: value7
    } = this;
    const value8 = thighBones[first] * 3;
    solveTwoBone(value4[value8], value4[value8 + 1], value4[value8 + 2], point.x, point.y, point.z, value5.thigh, value5.shin, point.px, point.py, point.pz, .975);
    inverseRotateVector(value6, 0, point.q, 0, twoBoneSolution.ex - twoBoneSolution.wx, twoBoneSolution.ey - twoBoneSolution.wy, twoBoneSolution.ez - twoBoneSolution.wz);
    const magnitude = Math.sqrt(value6[0] * value6[0] + value6[2] * value6[2]);
    const value9 = Math.atan2(magnitude, value6[1]) - .72;
    if (value9 <= 0) {
      return false;
    }
    const value10 = Math.min(value9 * .9, .8) * .5;
    const ratio = Math.sin(value10) / (magnitude || 1);
    writeQuaternion(value7, 0, value6[2] * ratio, 0, -value6[0] * ratio, Math.cos(value10));
    const value11 = (value6[0] > 0 ? .17 : -.17) * value5.footLen;
    const value12 = value6[2] > 0 ? value5.toeFwd : -this.heelBack;
    rotateVector(value6, 0, point.q, 0, value11, -value5.ankleH, value12);
    multiplyQuaternion(point.q, 0, point.q, 0, value7, 0);
    rotateVector(value6, 3, point.q, 0, value11, -value5.ankleH, value12);
    point.x += value6[0] - value6[3];
    point.z += value6[2] - value6[5];
    return true;
  }
  sole(x, y, z = false) {
    const value4 = this.d;
    const value5 = this.v;
    let ratio = 1 / 0;
    for (let index16 = z ? 0 : 1; index16 < 3; index16 += z ? 2 : 3) {
      const value6 = z ? (index16 - 1) * value4.footLen * .17 : 0;
      rotateVector(value5, 0, x.q, 0, value6, -value4.ankleH, -this.heelBack);
      rotateVector(value5, 3, x.q, 0, value6, -value4.ankleH, value4.toeFwd);
      ratio = Math.min(ratio, value5[1], value5[4]);
    }
    return y - (x.y + ratio);
  }
  toeJoint(first, second) {
    const value4 = this.d;
    const value5 = this.v;
    const value6 = value4.ankleH - value4.toeDrop;
    const value7 = value4.footLen * .25;
    rotateVector(value5, 0, first.q, 0, 0, -value4.toeDrop, value4.toeFwd);
    const value8 = value5[1];
    rotateVector(value5, 0, first.q, 0, 0, 1, 0);
    rotateVector(value5, 3, first.q, 0, 0, 0, 1);
    const value9 = value6 * value5[1] - value7 * value5[4];
    const value10 = value7 * value5[1] + value6 * value5[4];
    value5[0] = first.y + value8 - second;
    value5[1] = Math.atan2(value9, value10);
    value5[2] = Math.sqrt(value9 * value9 + value10 * value10) + 1e-6;
  }
  tiptoe(first, second) {
    const value4 = this.v;
    this.toeJoint(first, second);
    return value4[1] - Math.asin(motionUnit(value4[0] / value4[2]));
  }
  surface(first, second) {
    const value4 = this.foot[first];
    const value5 = this.v;
    const value6 = this.sole(value4, second);
    this.toeJoint(value4, second);
    if (value6 < .002 && value5[2] * Math.sin(value5[1] - this.toe[first]) - value5[0] < .002) {
      return false;
    }
    if (value6 > 0) {
      value4.y += value6;
    }
    this.toe[first] = motionClamp(this.tiptoe(value4, second), this.toe[first], 1.15);
    this.clearToe(value4, this.toe[first], second);
    return true;
  }
  clearToe(x, y, z) {
    const value4 = this.v;
    this.toeJoint(x, z);
    const value5 = value4[0] - value4[2] * Math.sin(value4[1] - y);
    if (value5 < 0) {
      x.y -= value5;
    }
  }
  clear(x, y, z, w) {
    const {
      P: value4,
      G: value5,
      v: value6,
      egg
    } = this;
    for (let index16 = 0; index16 < 4; index16++) {
      const value7 = index16 < 3 ? index16 : headBone;
      const value8 = index16 * 5;
      const value9 = egg[value8 + 2] + z;
      const value10 = egg[value8 + 3] + z;
      const value11 = egg[value8 + 4] + z;
      const value12 = x[y] - value4[value7 * 3];
      const value13 = x[y + 1] - value4[value7 * 3 + 1];
      const value14 = x[y + 2] - value4[value7 * 3 + 2];
      if (value12 * value12 + value13 * value13 + value14 * value14 > .6) {
        continue;
      }
      inverseRotateVector(value6, 0, value5, value7 * 4, value12, value13, value14);
      const ratio = value6[0] / value9;
      const ratio2 = (value6[1] - egg[value8]) / value10;
      const ratio3 = (value6[2] - egg[value8 + 1]) / value11;
      const magnitude = Math.sqrt(ratio * ratio + ratio2 * ratio2 + ratio3 * ratio3);
      if (magnitude >= 1 + collisionMargin) {
        continue;
      }
      const ratio4 = smoothMax(magnitude, 1, collisionMargin) / Math.max(magnitude, .05);
      rotateVector(value6, 3, value5, value7 * 4, value6[0] * ratio4, egg[value8] + (value6[1] - egg[value8]) * ratio4, egg[value8 + 1] + (value6[2] - egg[value8 + 1]) * ratio4);
      x[y] = value4[value7 * 3] + value6[3];
      x[y + 1] = value4[value7 * 3 + 1] + value6[4];
      x[y + 2] = value4[value7 * 3 + 2] + value6[5];
    }
    if (w) {
      for (let index17 = 0; index17 < 4; index17++) {
        const value15 = (thighBones[index17 & 1] + (index17 >> 1)) * 3;
        const value16 = value15 + 3;
        const value17 = (index17 > 1 ? this.shinR : this.thighR) + z;
        const value18 = value4[value16] - value4[value15];
        const value19 = value4[value16 + 1] - value4[value15 + 1];
        const value20 = value4[value16 + 2] - value4[value15 + 2];
        const value21 = motionUnit(((x[y] - value4[value15]) * value18 + (x[y + 1] - value4[value15 + 1]) * value19 + (x[y + 2] - value4[value15 + 2]) * value20) / (value18 * value18 + value19 * value19 + value20 * value20));
        const value22 = x[y] - value4[value15] - value18 * value21;
        const value23 = x[y + 1] - value4[value15 + 1] - value19 * value21;
        const value24 = x[y + 2] - value4[value15 + 2] - value20 * value21;
        const magnitude2 = Math.sqrt(value22 * value22 + value23 * value23 + value24 * value24);
        if (magnitude2 >= value17 + .03) {
          continue;
        }
        const value25 = smoothMax(magnitude2, value17, .03);
        const value26 = value25 / Math.max(magnitude2, .01) - 1;
        const ratio5 = 1 / Math.sqrt(value18 * value18 + value19 * value19 + value20 * value20);
        const value27 = value20 * ratio5;
        const value28 = 1 - value27 * value27;
        const ratio6 = 1 / Math.sqrt(Math.max(value28, .001));
        const value29 = -value18 * ratio5 * value27 * ratio6;
        const value30 = -value19 * ratio5 * value27 * ratio6;
        const value31 = (1 - value27 * value27) * ratio6;
        const value32 = value22 * value29 + value23 * value30 + value24 * value31;
        const maxValue = Math.max(0, magnitude2 * magnitude2 - value32 * value32);
        const value33 = ((value32 > -.03 ? 1 : -1) * Math.sqrt(Math.max(0, value25 * value25 - maxValue)) - value32) * value28 * value28;
        const value34 = 1 - value28 * value28;
        x[y] += value22 * value26 * value34 + value29 * value33;
        x[y + 1] += value23 * value26 * value34 + value30 * value33;
        x[y + 2] += value24 * value26 * value34 + value31 * value33;
      }
    }
  }
  clearHand(value4) {
    const point = this.hand[value4];
    const {
      h2,
      d: value5
    } = this;
    rotateVector(h2, 0, point.q, 0, 0, -value5.palm * .8, 0);
    const value6 = point.x + h2[0];
    const value7 = point.y + h2[1];
    const value8 = point.z + h2[2];
    h2[0] = value6;
    h2[1] = value7;
    h2[2] = value8;
    this.clear(h2, 0, value5.H * .011, false);
    point.x += h2[0] - value6;
    point.y += h2[1] - value7;
    point.z += h2[2] - value8;
  }
  apply() {
    const {
      rig,
      G: value4,
      P: value5,
      l: value6
    } = this;
    const list = rig.list;
    list[0].position.set(value5[0], value5[1], value5[2]);
    list[0].quaternion.set(value4[0], value4[1], value4[2], value4[3]);
    for (let index16 = 1; index16 < jointCount; index16++) {
      relativeQuaternion(value6, 0, value4, boneParentIndices[index16] * 4, value4, index16 * 4);
      list[index16].quaternion.set(value6[0], value6[1], value6[2], value6[3]);
    }
  }
}

export { PoseSolver, newLimbTarget }
