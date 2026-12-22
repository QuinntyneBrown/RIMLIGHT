// Pose constraints and hand placement. See issues 070.

import { boneIndex, boneOrder, boneParents, chestBone, hipsBone, neckBone, palmBallOffset, spineBone } from '../athletes/rig.js'
import { anklePitch, ankleRoll, appendRotation, basisQuaternion, blendDirections, blendQuaternion, claviclePitch, clavicleRoll, copyQuaternion, elbowBend, fingerCurl, followAxis, followPoint, headPitch, headRoll, headYaw, hipX, hipY, hipZ, inverseRotateVector, kneeBend, leftArm, leftLeg, lookWeight, motionClamp, motionLerp, motionSmoothstep, motionUnit, multiplyQuaternion, normalizeQuaternion, pelvisPitch, pelvisRoll, pelvisYaw, prependRotation, relativeQuaternion, rightArm, rightLeg, rotateLocalX, rotateLocalY, rotateLocalZ, rotateVector, rotationDelta, shoulderPitch, shoulderSpread, shoulderTwist, signedAngle, smoothMax, spinePitch, spineRoll, spineYaw, thighPitch, thighSpread, thighTwist, thumbCurl, toRadians, wristPitch, wristRoll, wristYaw, writeQuaternion } from '../motion/decoder.js'
import { smoothPoseChannel, smoothPoseVector } from './inertia.js'
import { ballRadius } from '../catalog/rules.js'

const headBone = 4;
// Index left then right clavicles, with the upper arm, forearm and hand at offsets 1, 2 and 3.
const clavicleBones = [boneIndex.clavL, boneIndex.clavR];
// Index left then right thighs, followed on each side by shin, foot and toe.
const thighBones = [boneIndex.thighL, boneIndex.thighR];
const armChannelOffsets = [leftArm, rightArm];
const legChannelOffsets = [leftLeg, rightLeg];
// Use the parent rotation to convert rig-space quaternions to bone-local rotations, with -1 for the root.
const boneParentIndices = Int32Array.from(boneOrder.map(item => boneParents[item] ? boneIndex[boneParents[item]] : -1));
const jointCount = boneOrder.length;
const handChain = [boneIndex.handR, boneIndex.foreR, boneIndex.armR, neckBone, boneIndex.armL, boneIndex.foreL, boneIndex.handL];
const gripOffsetScratch = new Float64Array(3);
const napeScale = [1.2, 1.5, .8];
const neckBraking = 45;
const neckSpeedLimit = 9;
// Initialize wrist and ankle targets with a rig-local position in metres, identity quaternion and +Z bend pole.
const newLimbTarget = () => ({
  x: 0,
  y: 0,
  z: 0,
  q: new Float64Array([0, 0, 0, 1]),
  px: 0,
  py: 0,
  pz: 1
});
// Store the elbow or knee (e), wrist or ankle (w), bend pole (u), reach direction (d) and bend radius (k) until the next solve.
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
// Use twice the cosine of 28 degrees in the law of cosines to bound how tightly either limb folds.
const kneeFlexionLimit = Math.cos(28 * toRadians) * 2;
// For reaches below 1e-5 m use -1e-5 m for the Y delta, fall back to projected +Z for poles shorter than 1e-4 after projection and soften extension toward 99.85% of total length.
function solveTwoBone(originX, originY, originZ, targetX, targetY, targetZ, upperLength, lowerLength, poleX, poleY, poleZ, bendLimit) {
  let dirX = targetX - originX;
  let dirY = targetY - originY;
  let dirZ = targetZ - originZ;
  let reach = Math.sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ);
  if (reach < 1e-5) {
    dirY = -1e-5;
    reach = 1e-5;
  }
  dirX /= reach;
  dirY /= reach;
  dirZ /= reach;
  const maxReach = (upperLength + lowerLength) * .9985;
  const softStart = (upperLength + lowerLength) * bendLimit;
  if (reach > softStart) {
    reach = maxReach - (maxReach - softStart) * Math.exp(-(reach - softStart) / (maxReach - softStart));
  }
  const minReach = Math.sqrt(upperLength * upperLength + lowerLength * lowerLength - upperLength * lowerLength * kneeFlexionLimit);
  reach = smoothMax(reach, minReach, minReach * .3);
  let poleAlongReach = poleX * dirX + poleY * dirY + poleZ * dirZ;
  poleX -= poleAlongReach * dirX;
  poleY -= poleAlongReach * dirY;
  poleZ -= poleAlongReach * dirZ;
  let poleLength = Math.sqrt(poleX * poleX + poleY * poleY + poleZ * poleZ);
  if (poleLength < 1e-4) {
    poleX = 0;
    poleY = 0;
    poleZ = 1;
    poleAlongReach = dirZ;
    poleX -= poleAlongReach * dirX;
    poleY -= poleAlongReach * dirY;
    poleZ -= poleAlongReach * dirZ;
    poleLength = Math.sqrt(poleX * poleX + poleY * poleY + poleZ * poleZ) || 1;
  }
  poleX /= poleLength;
  poleY /= poleLength;
  poleZ /= poleLength;
  const cosAtRoot = motionClamp((upperLength * upperLength + reach * reach - lowerLength * lowerLength) / (2 * upperLength * reach), -1, 1);
  const alongReach = upperLength * cosAtRoot;
  const bendRadius = upperLength * Math.sqrt(1 - cosAtRoot * cosAtRoot);
  twoBoneSolution.ex = originX + dirX * alongReach + poleX * bendRadius;
  twoBoneSolution.ey = originY + dirY * alongReach + poleY * bendRadius;
  twoBoneSolution.ez = originZ + dirZ * alongReach + poleZ * bendRadius;
  twoBoneSolution.wx = originX + dirX * reach;
  twoBoneSolution.wy = originY + dirY * reach;
  twoBoneSolution.wz = originZ + dirZ * reach;
  twoBoneSolution.ux = poleX;
  twoBoneSolution.uy = poleY;
  twoBoneSolution.uz = poleZ;
  twoBoneSolution.dx = dirX;
  twoBoneSolution.dy = dirY;
  twoBoneSolution.dz = dirZ;
  twoBoneSolution.k = bendRadius;
}
// Rotate the elbow or knee around the reach axis to clear the floor, choosing the solution closest to the prior pole (current pole by default) or the highest point if clearance is impossible.
function liftElbowAbove(floor, previousPole, offset = 0) {
  if (twoBoneSolution.ey >= floor || twoBoneSolution.k < 1e-4) {
    return false;
  }
  const {
    ux: poleX,
    uy: poleY,
    uz: poleZ,
    dx: axisX,
    dy: axisY,
    dz: axisZ,
    k: radius
  } = twoBoneSolution;
  const tangentX = axisY * poleZ - axisZ * poleY;
  const tangentY = axisZ * poleX - axisX * poleZ;
  const tangentZ = axisX * poleY - axisY * poleX;
  const verticalScale = Math.hypot(poleY, tangentY);
  const peakAngle = Math.atan2(tangentY, poleY);
  const requiredCos = (floor - (twoBoneSolution.ey - radius * poleY)) / (radius * (verticalScale || 1e-6));
  let angle = peakAngle;
  if (requiredCos < 1) {
    const value = Math.acos(Math.max(-1, requiredCos));
    const value2 = signedAngle(peakAngle - value);
    const value3 = signedAngle(peakAngle + value);
    const value4 = previousPole ? Math.atan2(previousPole[offset] * tangentX + previousPole[offset + 1] * tangentY + previousPole[offset + 2] * tangentZ, previousPole[offset] * poleX + previousPole[offset + 1] * poleY + previousPole[offset + 2] * poleZ) : 0;
    angle = Math.abs(signedAngle(value2 - value4)) < Math.abs(signedAngle(value3 - value4)) ? value2 : value3;
  }
  const cosAngle = Math.cos(angle);
  const sinAngle = Math.sin(angle);
  twoBoneSolution.ux = poleX * cosAngle + tangentX * sinAngle;
  twoBoneSolution.uy = poleY * cosAngle + tangentY * sinAngle;
  twoBoneSolution.uz = poleZ * cosAngle + tangentZ * sinAngle;
  twoBoneSolution.ex += (twoBoneSolution.ux - poleX) * radius;
  twoBoneSolution.ey += (twoBoneSolution.uy - poleY) * radius;
  twoBoneSolution.ez += (twoBoneSolution.uz - poleZ) * radius;
  return true;
}
// Mirror the chest-space reach to a common side before transporting the fallback elbow pole from this direction.
const upperArmPole = [-.256, -.512, .82];
// Provide a chest-space elbow pole when the requested hint projects poorly onto the plane perpendicular to reach.
const forearmPole = [.756, -.637, -.162];
// Pair the origin bone with the orientation bone for each body contact, so knee targets rotate with the thigh.
const bodySegments = {
  head: [headBone, headBone],
  chest: [chestBone, chestBone],
  hips: [hipsBone, hipsBone],
  armL: [clavicleBones[0] + 1, chestBone],
  armR: [clavicleBones[1] + 1, chestBone],
  kneeL: [thighBones[0] + 1, thighBones[0]],
  kneeR: [thighBones[1] + 1, thighBones[1]]
};
// Swap arm and knee contacts while keeping head, chest and hip anchors fixed when mirroring a pose.
const contactSegments = {
  head: "head",
  chest: "chest",
  hips: "hips",
  armL: "armR",
  armR: "armL",
  kneeL: "kneeR",
  kneeR: "kneeL"
};
// Blend foot rotation toward a 58-degree limit relative to the shin before applying toe flexion.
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
// Return unit scale through magnitude 0.42 and compress larger spring offsets toward 0.7 before normalizing the limb.
const vectorLength = (offsetX, offsetY, offsetZ) => {
  const magnitude = Math.sqrt(offsetX * offsetX + offsetY * offsetY + offsetZ * offsetZ);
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
// Convert pose degrees to radians and offsets to rig-local metres (H/100, hip lift hipsY/54.2), solve both sides and write parent-relative rotations while the animator handles world yaw and translation.
class PoseSolver {
  constructor(rig, body, shirtType) {
    this.rig = rig;
    const dims = rig.dims;
    this.d = dims;
    this.palm = [1, -1].map(item26 => {
      const point = palmBallOffset(dims, item26);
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
    const torsoDepth = (.06 + .032 * bulk) * height;
    const fabricDepth = Math.max(0, shirtThickness[shirtType] - body.belly * .04) * height;
    this.egg.set([-.01 * height, 0, dims.hipHalf * 1.72, .07 * height, torsoDepth, dims.spine * .5, body.belly * .03 * height + fabricDepth * .5, dims.hipHalf * 1.5 + .02 * bulk * height, .08 * height, torsoDepth * (.95 + body.belly * .55) + fabricDepth * .5, dims.neck * .42, body.chest * .008 * height, dims.shoulderHalf * .84, dims.neck * .74, torsoDepth * (1.05 + body.chest * .12), dims.headH * .52, .008 * height, dims.headH * .42, dims.headH * .52, dims.headH * .48]);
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
    const headVelocity = this.skullV;
    const cosine = Math.cos(turn);
    const sine = Math.sin(turn);
    const value4 = headVelocity[0];
    headVelocity[0] = value4 * cosine - headVelocity[2] * sine;
    headVelocity[2] = value4 * sine + headVelocity[2] * cosine;
    prependRotation(this.skull, 0, 0, -turn, 0);
    prependRotation(this.bid, 0, 0, -turn, 0);
    prependRotation(this.ribs, 0, 0, -turn, 0);
  }
  leant(limbIndex, baseBone) {
    inverseRotateVector(this.was, limbIndex * 3, this.G, baseBone * 4, twoBoneSolution.ux, twoBoneSolution.uy, twoBoneSolution.uz);
    this.swivel[limbIndex] *= .5;
  }
  hinge(limbIndex, baseBone, reachX, reachY, reachZ) {
    const {
      v: vectors,
      G: rotations2,
      pole,
      was: prevPole
    } = this;
    const offset = limbIndex * 3;
    const reach = Math.sqrt(reachX * reachX + reachY * reachY + reachZ * reachZ) || 1;
    let scale = 1 / reach;
    reachX *= scale;
    reachY *= scale;
    reachZ *= scale;
    let axial = pole[0] * reachX + pole[1] * reachY + pole[2] * reachZ;
    let poleX = pole[0] - axial * reachX;
    let poleY = pole[1] - axial * reachY;
    let poleZ = pole[2] - axial * reachZ;
    scale = 1 / (Math.sqrt(poleX * poleX + poleY * poleY + poleZ * poleZ) || 1);
    poleX *= scale;
    poleY *= scale;
    poleZ *= scale;
    if (limbIndex > 1) {
      this.knee(limbIndex, baseBone, reachX, reachY, reachZ, poleX, poleY, poleZ, motionSmoothstep(.12, .5, 1 / scale));
      return;
    }
    const {
      bow: prevArm,
      left: remainingSwivel
    } = this;
    const {
      upperArm,
      foreArm: forearm
    } = this.d;
    const cappedReach = Math.min(reach, (upperArm + forearm) * .955);
    const cosAtRoot = motionClamp((upperArm * upperArm + cappedReach * cappedReach - forearm * forearm) / (2 * upperArm * cappedReach), -1, 1);
    const sinAtRoot = Math.sqrt(1 - cosAtRoot * cosAtRoot);
    if (this.dt >= 0) {
      const value4 = motionSmoothstep(.3, .65, sinAtRoot);
      const value5 = 1 - .85 * value4;
      rotateVector(vectors, 0, rotations2, baseBone * 4, prevPole[offset], prevPole[offset + 1], prevPole[offset + 2]);
      rotateVector(vectors, 3, rotations2, baseBone * 4, prevArm[offset], prevArm[offset + 1], prevArm[offset + 2]);
      axial = vectors[0] * reachX + vectors[1] * reachY + vectors[2] * reachZ;
      const value6 = vectors[3] * reachX + vectors[4] * reachY + vectors[5] * reachZ;
      let result2 = (vectors[0] - axial * reachX) * value5 + (vectors[3] - value6 * reachX) * value4;
      let result3 = (vectors[1] - axial * reachY) * value5 + (vectors[4] - value6 * reachY) * value4;
      let result4 = (vectors[2] - axial * reachZ) * value5 + (vectors[5] - value6 * reachZ) * value4;
      scale = Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4);
      if (scale > .1) {
        result2 /= scale;
        result3 /= scale;
        result4 /= scale;
        const value7 = reachY * result4 - reachZ * result3;
        const value8 = reachZ * result2 - reachX * result4;
        const value9 = reachX * result3 - reachY * result2;
        const angle = Math.atan2(value7 * poleX + value8 * poleY + value9 * poleZ, result2 * poleX + result3 * poleY + result4 * poleZ);
        const dt = this.dt;
        const swivel = this.swivel;
        let result5 = 0;
        if (dt > 1e-4) {
          const value10 = motionClamp(signedAngle(angle - remainingSwivel[limbIndex]) / dt, -9, 9);
          const value11 = bendSpring[0];
          const minValue = Math.min(bendSpeed[0], Math.sqrt(1.3 * value11 * Math.abs(angle)));
          const value12 = motionClamp((value10 + motionClamp(angle * 19, -minValue, minValue) - swivel[limbIndex]) * (1 - Math.exp(-76 * dt)), -value11 * dt, value11 * dt);
          result5 = (swivel[limbIndex] + value12 * .5) * dt;
          swivel[limbIndex] += value12;
        }
        remainingSwivel[limbIndex] = angle - result5;
        const cosine = Math.cos(result5);
        const sine = Math.sin(result5);
        poleX = result2 * cosine + value7 * sine;
        poleY = result3 * cosine + value8 * sine;
        poleZ = result4 * cosine + value9 * sine;
      } else {
        remainingSwivel[limbIndex] = 0;
      }
    } else {
      this.swivel[limbIndex] = 0;
      remainingSwivel[limbIndex] = 0;
    }
    pole[0] = poleX;
    pole[1] = poleY;
    pole[2] = poleZ;
    inverseRotateVector(prevPole, offset, rotations2, baseBone * 4, poleX, poleY, poleZ);
  }
  wants = new Float64Array(2);
  knee(limbIndex, baseBone, axisX, axisY, axisZ, poleX, poleY, poleZ, hintWeight) {
    const {
      v: vectors,
      G: rotations2,
      pole,
      was: prevPole,
      wants: desired
    } = this;
    const offset = limbIndex * 3;
    const side = limbIndex - 2;
    const dt = this.dt;
    inverseRotateVector(vectors, 0, rotations2, baseBone * 4, axisX, axisY, axisZ);
    const transportScale = 1 / Math.max(1 - vectors[1], .05);
    rotateVector(vectors, 3, rotations2, baseBone * 4, -vectors[0] * vectors[2] * transportScale, vectors[2], 1 - vectors[2] * vectors[2] * transportScale);
    let refX = vectors[3];
    let refY = vectors[4];
    let refZ = vectors[5];
    const axial = refX * axisX + refY * axisY + refZ * axisZ;
    refX -= axial * axisX;
    refY -= axial * axisY;
    refZ -= axial * axisZ;
    const invLength = 1 / (Math.sqrt(refX * refX + refY * refY + refZ * refZ) || 1);
    refX *= invLength;
    refY *= invLength;
    refZ *= invLength;
    const tangentX = axisY * refZ - axisZ * refY;
    const tangentY = axisZ * refX - axisX * refZ;
    const tangentZ = axisX * refY - axisY * refX;
    let targetAngle = Math.atan2(poleX * tangentX + poleY * tangentY + poleZ * tangentZ, poleX * refX + poleY * refY + poleZ * refZ);
    if (Math.abs(targetAngle) > 2.2 && dt >= 0 && targetAngle * desired[side] < 0) {
      targetAngle = -targetAngle;
    }
    targetAngle = motionClamp(targetAngle, -maxBendAngle, maxBendAngle) * hintWeight;
    let angle = targetAngle;
    if (dt >= 0) {
      rotateVector(vectors, 0, rotations2, baseBone * 4, prevPole[offset], prevPole[offset + 1], prevPole[offset + 2]);
      const value4 = vectors[0] * refX + vectors[1] * refY + vectors[2] * refZ;
      const value5 = vectors[0] * tangentX + vectors[1] * tangentY + vectors[2] * tangentZ;
      const swivel = this.swivel;
      if (value4 * value4 + value5 * value5 > .02 && (angle = Math.atan2(value5, value4), dt > 1e-4)) {
        const value6 = motionClamp((targetAngle - desired[side]) / dt, -9, 9);
        const value7 = bendSpring[1];
        const value8 = targetAngle - angle;
        const minValue = Math.min(bendSpeed[1], Math.sqrt(1.3 * value7 * Math.abs(value8)));
        const value9 = motionClamp((value6 + motionClamp(value8 * 19, -minValue, minValue) - swivel[limbIndex]) * (1 - Math.exp(-76 * dt)), -value7 * dt, value7 * dt);
        angle += (swivel[limbIndex] + value9 * .5) * dt;
        swivel[limbIndex] += value9;
      }
    } else {
      this.swivel[limbIndex] = 0;
    }
    desired[side] = targetAngle;
    const cosAngle = Math.cos(angle);
    const sinAngle = Math.sin(angle);
    poleX = refX * cosAngle + tangentX * sinAngle;
    poleY = refY * cosAngle + tangentY * sinAngle;
    poleZ = refZ * cosAngle + tangentZ * sinAngle;
    pole[0] = poleX;
    pole[1] = poleY;
    pole[2] = poleZ;
    inverseRotateVector(prevPole, offset, rotations2, baseBone * 4, poleX, poleY, poleZ);
  }
  torso(pose, gazeYawRad, gazePitchRad) {
    const {
      G: rotations2,
      P: positions2,
      d: dims,
      unit: metresPerUnit,
      v: value4
    } = this;
    writeQuaternion(rotations2, 0, 0, 0, 0, 1);
    rotateLocalY(rotations2, 0, pose[pelvisYaw] * toRadians);
    rotateLocalX(rotations2, 0, pose[pelvisPitch] * toRadians);
    rotateLocalZ(rotations2, 0, -pose[pelvisRoll] * toRadians);
    positions2[0] = pose[hipX] * metresPerUnit;
    positions2[1] = dims.hipsY + pose[hipY] * this.rise;
    positions2[2] = pose[hipZ] * metresPerUnit;
    this.joint(spineBone, hipsBone, 0, dims.spine, 0);
    copyQuaternion(rotations2, 4, rotations2, 0);
    rotateLocalY(rotations2, 4, pose[spineYaw] * .42 * toRadians);
    rotateLocalX(rotations2, 4, pose[spinePitch] * .42 * toRadians);
    rotateLocalZ(rotations2, 4, -pose[spineRoll] * .42 * toRadians);
    this.joint(chestBone, spineBone, 0, dims.chest, 0);
    copyQuaternion(rotations2, 8, rotations2, 4);
    rotateLocalY(rotations2, 8, pose[spineYaw] * .58 * toRadians);
    rotateLocalX(rotations2, 8, pose[spinePitch] * .58 * toRadians);
    rotateLocalZ(rotations2, 8, -pose[spineRoll] * .58 * toRadians);
    this.joint(neckBone, chestBone, 0, dims.neck, 0);
    const gazeWeight = pose[lookWeight];
    const cosine = Math.cos(gazePitchRad);
    inverseRotateVector(value4, 0, rotations2, 8, Math.sin(gazeYawRad) * cosine, -Math.sin(gazePitchRad), Math.cos(gazeYawRad) * cosine);
    const yaw = motionClamp(motionClamp(Math.atan2(value4[0], value4[2]), -1, 1) * motionSmoothstep(.1, .55, Math.hypot(value4[0], value4[2])) * gazeWeight + pose[headYaw] * toRadians, -1.35, 1.35);
    inverseRotateVector(value4, 3, rotations2, 8, 0, 1, 0);
    const value5 = value4[3] * Math.sin(yaw) + value4[5] * Math.cos(yaw);
    const maxValue = Math.max(.3, Math.sqrt(value5 * value5 + value4[4] * value4[4]));
    const pitchLimit = 1.05 * Math.sqrt(Math.max(.1, 1 - yaw * yaw / 2.1));
    const pitch = motionClamp(motionClamp(motionClamp(signedAngle(Math.acos(motionClamp(-Math.sin(gazePitchRad) / maxValue, -1, 1)) - Math.atan2(value4[4], value5)), -.95, .75) * gazeWeight + pose[headPitch] * toRadians, -1.05, .95), -pitchLimit, pitchLimit);
    rotateVector(value4, 0, rotations2, 8, Math.cos(yaw), 0, -Math.sin(yaw));
    rotateVector(value4, 3, rotations2, 8, 0, 1, 0);
    const roll = -pose[headRoll] * toRadians - motionClamp(Math.asin(motionClamp(value4[1], -1, 1)), -.9, .9) * .95 * gazeWeight * motionSmoothstep(.05, .35, value4[4]);
    this.balance(yaw, pitch, roll);
    copyQuaternion(rotations2, neckBone * 4, rotations2, 8);
    rotateLocalY(rotations2, neckBone * 4, this.neck[0] * .42);
    rotateLocalX(rotations2, neckBone * 4, this.neck[1] * .45);
    rotateLocalZ(rotations2, neckBone * 4, this.neck[2] * .45);
    this.joint(headBone, neckBone, 0, dims.head, 0);
    copyQuaternion(rotations2, headBone * 4, this.skull, 0);
  }
  balance(yawRad, pitchRad, rollRad) {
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
    rotateLocalY(q4, 0, yawRad);
    rotateLocalX(q4, 0, pitchRad);
    rotateLocalZ(q4, 0, rollRad);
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
      nape: rotationVector
    } = this;
    const value4 = q4[3] < 0 ? -1 : 1;
    const magnitude = Math.sqrt(q4[0] * q4[0] + q4[1] * q4[1] + q4[2] * q4[2]);
    const value5 = magnitude > 1e-9 ? 2 * value4 * Math.atan2(magnitude, q4[3] * value4) / magnitude : 2 * value4;
    for (let index16 = 0; index16 < 3; index16++) {
      rotationVector[index16] = q4[index16] * value5;
    }
    this.over = Math.sqrt((rotationVector[0] / napeScale[0]) ** 2 + (rotationVector[1] / napeScale[1]) ** 2 + (rotationVector[2] / napeScale[2]) ** 2);
  }
  spare(angularVelocity, dt) {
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
    inverseRotateVector(value5, 3, value4, 8, angularVelocity[0] - value5[0] / dt, angularVelocity[1] - value5[1] / dt, angularVelocity[2] - value5[2] / dt);
    const ratio = nape[0] / (napeScale[0] * napeScale[0] * over);
    const ratio2 = nape[1] / (napeScale[1] * napeScale[1] * over);
    const ratio3 = nape[2] / (napeScale[2] * napeScale[2] * over);
    const value6 = ratio * value5[3] + ratio2 * value5[4] + ratio3 * value5[5];
    const value7 = over < 1 ? Math.sqrt(2 * neckBraking * (1 - over)) : -12 * (over - 1);
    if (value6 <= value7) {
      return;
    }
    const minValue = Math.min((value6 - value7) / (ratio * ratio + ratio2 * ratio2 + ratio3 * ratio3), 150 * dt / Math.sqrt(ratio * ratio + ratio2 * ratio2 + ratio3 * ratio3));
    rotateVector(value5, 0, value4, 8, ratio * minValue, ratio2 * minValue, ratio3 * minValue);
    angularVelocity[0] -= value5[0];
    angularVelocity[1] -= value5[1];
    angularVelocity[2] -= value5[2];
  }
  sway(pose, chestDelta) {
    const {
      P: value4,
      d: value5,
      unit,
      v: value6,
      q4
    } = this;
    writeQuaternion(q4, 0, 0, 0, 0, 1);
    rotateLocalY(q4, 0, pose[pelvisYaw] * toRadians);
    rotateLocalX(q4, 0, pose[pelvisPitch] * toRadians);
    rotateLocalZ(q4, 0, -pose[pelvisRoll] * toRadians);
    rotateVector(value6, 0, q4, 0, 0, value5.spine, 0);
    let result2 = pose[hipX] * unit + value6[0];
    let result3 = value5.hipsY + pose[hipY] * this.rise + value6[1];
    let result4 = pose[hipZ] * unit + value6[2];
    rotateLocalY(q4, 0, pose[spineYaw] * .42 * toRadians);
    rotateLocalX(q4, 0, pose[spinePitch] * .42 * toRadians);
    rotateLocalZ(q4, 0, -pose[spineRoll] * .42 * toRadians);
    rotateVector(value6, 0, q4, 0, 0, value5.chest, 0);
    result2 += value6[0];
    result3 += value6[1];
    result4 += value6[2];
    chestDelta[0] = value4[6] - result2;
    chestDelta[1] = value4[7] - result3;
    chestDelta[2] = value4[8] - result4;
  }
  near = new Float64Array(6);
  rest(floorY, dt, reset) {
    const {
      P: value4,
      G: value5,
      v: value6,
      d: value7,
      thick: radii,
      near
    } = this;
    if (value4[1] - floorY > .55 * value7.hipsY + .4) {
      near[0] = 9;
      this.up = this.upV = 0;
      return;
    }
    rotateVector(value6, 0, value5, 8, 0, value7.neck * .5, 0);
    rotateVector(value6, 3, value5, headBone * 4, 0, value7.headH * .5, 0);
    const gaps = this.gaps;
    gaps[0] = value4[1] - radii[0] - floorY;
    gaps[1] = value4[7] + value6[1] - radii[1] - floorY;
    gaps[2] = value4[headBone * 3 + 1] + value6[4] - radii[2] - floorY;
    if (near[0] === 9 || reset) {
      near.set(gaps);
      near[3] = near[4] = near[5] = 0;
    }
    let lift = 0;
    for (let index16 = 0; index16 < 3; index16++) {
      const value8 = near[3 + index16] = Math.max(dt > 1e-4 ? motionClamp((near[index16] - gaps[index16]) / dt * .05, 0, .3) : 0, near[3 + index16] * Math.exp(-9 * dt));
      const gap = gaps[index16];
      if (dt > 1e-4) {
        near[index16] = gap;
      }
      lift = Math.max(lift, gap >= value8 ? 0 : gap <= -value8 || value8 < 1e-4 ? -gap : (value8 - gap) * (value8 - gap) / (4 * value8));
    }
    if (this.up > lift && dt > 1e-4 && !reset) {
      const up = this.up;
      const value9 = 24;
      const value10 = Math.exp(-value9 * dt);
      const value11 = up - lift;
      const value12 = this.upV + value9 * value11;
      this.up = Math.max(lift, lift + (value11 + value12 * dt) * value10);
      this.upV = Math.min(0, (this.up - up) / dt);
    } else {
      if (this.up <= lift || reset) {
        this.up = lift;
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
  shift(dx, dy, dz) {
    const value4 = this.P;
    for (let index16 = 0; index16 < 5; index16++) {
      value4[index16 * 3] += dx;
      value4[index16 * 3 + 1] += dy;
      value4[index16 * 3 + 2] += dz;
    }
  }
  joint(child, parent, localX, localY, localZ) {
    const {
      P: positions2,
      v: vectors
    } = this;
    rotateVector(vectors, 3, this.G, parent * 4, localX, localY, localZ);
    positions2[child * 3] = positions2[parent * 3] + vectors[3];
    positions2[child * 3 + 1] = positions2[parent * 3 + 1] + vectors[4];
    positions2[child * 3 + 2] = positions2[parent * 3 + 2] + vectors[5];
  }
  clavicle(side, liftRad, forwardRad) {
    const sign = side ? -1 : 1;
    const bone = clavicleBones[side];
    const {
      G: value4,
      d: value5
    } = this;
    this.joint(bone, chestBone, sign * value5.clavX, value5.clavY, value5.clavZ);
    copyQuaternion(value4, bone * 4, value4, 8);
    rotateLocalY(value4, bone * 4, -sign * forwardRad);
    rotateLocalZ(value4, bone * 4, sign * liftRad);
    this.joint(bone + 1, bone, sign * value5.clavLen, 0, 0);
  }
  armPose(side, pose) {
    const sign = side ? -1 : 1;
    const channel = armChannelOffsets[side];
    const clavicle = clavicleBones[side];
    const {
      G: rotations2,
      P: positions2,
      d: dims,
      t: quats,
      v: vectors,
      rel: wristDeltas
    } = this;
    const hand = this.hand[side];
    this.clavicle(side, pose[channel + claviclePitch] * toRadians, pose[channel + clavicleRoll] * toRadians);
    copyQuaternion(quats, 0, rotations2, 8);
    appendRotation(quats, 0, -pose[channel + shoulderPitch] * toRadians, 0, sign * pose[channel + shoulderSpread] * toRadians);
    rotateLocalY(quats, 0, sign * pose[channel + shoulderTwist] * toRadians);
    rotateVector(vectors, 0, quats, 0, 0, -dims.upperArm, 0);
    rotateVector(vectors, 3, quats, 0, 0, 0, -1);
    hand.px = vectors[3];
    hand.py = vectors[4];
    hand.pz = vectors[5];
    const offset = side * 3;
    wristDeltas[offset] = vectors[0];
    wristDeltas[offset + 1] = vectors[1];
    wristDeltas[offset + 2] = vectors[2];
    rotateLocalX(quats, 0, -pose[channel + elbowBend] * toRadians);
    rotateVector(vectors, 0, quats, 0, 0, -dims.foreArm, 0);
    wristDeltas[offset] += vectors[0];
    wristDeltas[offset + 1] += vectors[1];
    wristDeltas[offset + 2] += vectors[2];
    rotateLocalY(quats, 0, -sign * pose[channel + wristPitch] * toRadians);
    rotateLocalZ(quats, 0, -sign * pose[channel + wristYaw] * toRadians);
    rotateLocalX(quats, 0, -pose[channel + wristRoll] * toRadians);
    copyQuaternion(hand.q, 0, quats, 0);
    const shoulder = (clavicle + 1) * 3;
    this.liftFor(side, wristDeltas[offset], wristDeltas[offset + 1], wristDeltas[offset + 2], pose);
    hand.x = positions2[shoulder] + wristDeltas[offset];
    hand.y = positions2[shoulder + 1] + wristDeltas[offset + 1];
    hand.z = positions2[shoulder + 2] + wristDeltas[offset + 2];
    this.ballInPalm(side, vectors);
    for (let index16 = 0; index16 < 3; index16++) {
      this.meant[offset + index16] = vectors[index16];
    }
  }
  liftFor(side, reachX, reachY, reachZ, pose) {
    const sign = side ? -1 : 1;
    const channel = armChannelOffsets[side];
    const {
      v: value4,
      G: value5
    } = this;
    inverseRotateVector(value4, 0, value5, 8, reachX, reachY, reachZ);
    const distance = Math.sqrt(value4[0] * value4[0] + value4[1] * value4[1] + value4[2] * value4[2]) || 1;
    const extension = motionUnit(distance / this.armLen);
    const angleDeg = Math.acos(motionClamp(-value4[1] / distance, -1, 1)) / toRadians;
    const forward = value4[2] / distance;
    const inward = Math.max(0, -sign * value4[0] / distance);
    const liftDeg = 27 * motionSmoothstep(55, 165, angleDeg) * motionSmoothstep(.25, .8, extension);
    const forwardDeg = (forward > 0 ? 15 * forward : 11 * forward) * motionSmoothstep(.5, 1, extension) + 13 * inward * motionSmoothstep(.35, .9, extension);
    this.blade[side * 2] = pose[channel + claviclePitch] + liftDeg;
    this.blade[side * 2 + 1] = pose[channel + clavicleRoll] + forwardDeg;
    this.clavicle(side, this.blade[side * 2] * toRadians, this.blade[side * 2 + 1] * toRadians);
  }
  blade = new Float64Array(4);
  blades = new Float64Array(16);
  bladesSeen = [0, 0];
  shrug(side, stiffnessScale) {
    const {
      blade: angles,
      blades: springs,
      dt
    } = this;
    const value4 = side * 2;
    if (dt < 0) {
      this.bladesSeen[side] = 0;
    }
    for (let index16 = value4; index16 < value4 + 2; index16++) {
      const value5 = index16 * 4;
      const angle = angles[index16];
      if (dt <= 1e-4 && this.bladesSeen[side]) {
        angles[index16] += springs[value5 + 2];
      } else {
        if (this.bladesSeen[side] < 2) {
          springs[value5 + 1] = this.bladesSeen[side] ? (angle - springs[value5]) / dt : 0;
          springs[value5] = angle;
          springs[value5 + 2] = springs[value5 + 3] = 0;
        } else {
          angles[index16] = smoothPoseChannel(springs, value5, angle, bladeSpring[0] * stiffnessScale, bladeSpring[1], dt, 1 / dt);
        }
      }
    }
    if (dt > 1e-4 || dt < 0) {
      this.bladesSeen[side] = Math.min(2, this.bladesSeen[side] + 1);
    }
    this.clavicle(side, angles[value4] * toRadians, angles[value4 + 1] * toRadians);
  }
  reachGap(side, wristX, wristY, wristZ, pose) {
    const {
      P: positions2
    } = this;
    const shoulder = (clavicleBones[side] + 1) * 3;
    this.clavicle(side, pose[armChannelOffsets[side] + claviclePitch] * toRadians, pose[armChannelOffsets[side] + clavicleRoll] * toRadians);
    this.liftFor(side, wristX - positions2[shoulder], wristY - positions2[shoulder + 1], wristZ - positions2[shoulder + 2], pose);
    const value4 = wristX - positions2[shoulder];
    const value5 = wristY - positions2[shoulder + 1];
    const value6 = wristZ - positions2[shoulder + 2];
    return Math.sqrt(value4 * value4 + value5 * value5 + value6 * value6) - this.armLen * .97;
  }
  pole = new Float64Array(3);
  steady(side, reachX, reachY, reachZ, hintX, hintY, hintZ) {
    const sign = side ? -1 : 1;
    const {
      v: vectors,
      G: rotations2,
      pole
    } = this;
    const invReach = 1 / (Math.sqrt(reachX * reachX + reachY * reachY + reachZ * reachZ) || 1);
    reachX *= invReach;
    reachY *= invReach;
    reachZ *= invReach;
    inverseRotateVector(vectors, 0, rotations2, 8, reachX, reachY, reachZ);
    const outward = sign * vectors[0];
    const up = vectors[1];
    const forward = vectors[2];
    const transportScale = (outward * forearmPole[0] + up * forearmPole[1] + forward * forearmPole[2]) / Math.max(.05, 1 + outward * upperArmPole[0] + up * upperArmPole[1] + forward * upperArmPole[2]);
    rotateVector(pole, 0, rotations2, 8, sign * (forearmPole[0] - transportScale * (upperArmPole[0] + outward)), forearmPole[1] - transportScale * (upperArmPole[1] + up), forearmPole[2] - transportScale * (upperArmPole[2] + forward));
    const axial = hintX * reachX + hintY * reachY + hintZ * reachZ;
    const invHint = 1 / (Math.sqrt(hintX * hintX + hintY * hintY + hintZ * hintZ) || 1);
    hintX = (hintX - axial * reachX) * invHint;
    hintY = (hintY - axial * reachY) * invHint;
    hintZ = (hintZ - axial * reachZ) * invHint;
    const hintWeight = motionSmoothstep(.12, .6, Math.sqrt(hintX * hintX + hintY * hintY + hintZ * hintZ));
    const invProjection = 1 / (Math.sqrt(hintX * hintX + hintY * hintY + hintZ * hintZ) || 1);
    for (let index16 = 0; index16 < 3; index16++) {
      pole[index16] = motionLerp(pole[index16], (index16 === 0 ? hintX : index16 === 1 ? hintY : hintZ) * invProjection, hintWeight);
    }
  }
  out = new Float64Array(6);
  rounds = [false, false];
  around(side) {
    const {
      G: value4,
      P: value5,
      v: value6,
      out: history
    } = this;
    const hand = this.hand[side];
    const shoulder = (clavicleBones[side] + 1) * 3;
    const value7 = side * 3;
    const value8 = hand.x - value5[shoulder];
    const value9 = hand.y - value5[shoulder + 1];
    const value10 = hand.z - value5[shoulder + 2];
    const distance = Math.sqrt(value8 * value8 + value9 * value9 + value10 * value10) || 1e-6;
    const minReach = armSnapRadius * this.armLen;
    inverseRotateVector(value6, 0, value4, chestBone * 4, value8 / distance, value9 / distance, value10 / distance);
    let limited = false;
    if (this.dt > 0 && (distance < minReach * 2 || this.rounds[side])) {
      const value11 = motionClamp(value6[0] * history[value7] + value6[1] * history[value7 + 1] + value6[2] * history[value7 + 2], -1, 1);
      const value12 = Math.acos(value11);
      const ratio = wristBlendRate * this.dt / (1.001 - motionSmoothstep(minReach, minReach * 2, distance));
      const value13 = this.rounds[side] ? Math.min(ratio, wristBlendRate * this.dt * minReach / Math.max(distance, minReach) + value12 * .12) : ratio;
      if (value12 > value13) {
        const value14 = motionSmoothstep(-.8, -1, value11) * .5;
        value6[0] += (side ? -.6 : .6) * value14;
        value6[2] += .8 * value14;
        const value15 = value6[0] * history[value7] + value6[1] * history[value7 + 1] + value6[2] * history[value7 + 2];
        const value16 = value6[0] - value15 * history[value7];
        const value17 = value6[1] - value15 * history[value7 + 1];
        const value18 = value6[2] - value15 * history[value7 + 2];
        const ratio2 = Math.sin(value13) / (Math.sqrt(value16 * value16 + value17 * value17 + value18 * value18) || 1);
        const cosine = Math.cos(value13);
        value6[0] = history[value7] * cosine + value16 * ratio2;
        value6[1] = history[value7 + 1] * cosine + value17 * ratio2;
        value6[2] = history[value7 + 2] * cosine + value18 * ratio2;
        limited = true;
      }
    }
    if (this.dt !== 0) {
      this.rounds[side] = limited;
    }
    history[value7] = value6[0];
    history[value7 + 1] = value6[1];
    history[value7 + 2] = value6[2];
    if (!limited && distance >= minReach) {
      return;
    }
    const reach = Math.max(distance, minReach);
    rotateVector(value6, 0, value4, chestBone * 4, value6[0] * reach, value6[1] * reach, value6[2] * reach);
    hand.x = value5[shoulder] + value6[0];
    hand.y = value5[shoulder + 1] + value6[1];
    hand.z = value5[shoulder + 2] + value6[2];
  }
  elbow(side, out) {
    const hand = this.hand[side];
    const {
      P: value4,
      d: value5,
      pole
    } = this;
    const shoulder = (clavicleBones[side] + 1) * 3;
    this.steady(side, hand.x - value4[shoulder], hand.y - value4[shoulder + 1], hand.z - value4[shoulder + 2], hand.px, hand.py, hand.pz);
    solveTwoBone(value4[shoulder], value4[shoulder + 1], value4[shoulder + 2], hand.x, hand.y, hand.z, value5.upperArm, value5.foreArm, pole[0], pole[1], pole[2], .955);
    out[0] = twoBoneSolution.ex;
    out[1] = twoBoneSolution.ey;
    out[2] = twoBoneSolution.ez;
    out[3] = twoBoneSolution.ux;
    out[4] = twoBoneSolution.uy;
    out[5] = twoBoneSolution.uz;
    out[6] = twoBoneSolution.k;
  }
  armSolve(hand, pose, looseness = 0, response = 1) {
    const sign = hand ? -1 : 1;
    const channel = armChannelOffsets[hand];
    const clavicle = clavicleBones[hand];
    const arm = clavicle + 1;
    const forearm = clavicle + 2;
    const wrist = clavicle + 3;
    const {
      G: rotations2,
      P: positions2,
      d: dims,
      t: quats
    } = this;
    const hand2 = this.hand[hand];
    const shoulderOffset = arm * 3;
    this.clavicle(hand, pose[channel + claviclePitch] * toRadians, pose[channel + clavicleRoll] * toRadians);
    this.liftFor(hand, hand2.x - positions2[shoulderOffset], hand2.y - positions2[shoulderOffset + 1], hand2.z - positions2[shoulderOffset + 2], pose);
    this.shrug(hand, response);
    this.around(hand);
    this.steady(hand, hand2.x - positions2[shoulderOffset], hand2.y - positions2[shoulderOffset + 1], hand2.z - positions2[shoulderOffset + 2], hand2.px, hand2.py, hand2.pz);
    this.hinge(hand, chestBone, hand2.x - positions2[shoulderOffset], hand2.y - positions2[shoulderOffset + 1], hand2.z - positions2[shoulderOffset + 2]);
    solveTwoBone(positions2[shoulderOffset], positions2[shoulderOffset + 1], positions2[shoulderOffset + 2], hand2.x, hand2.y, hand2.z, dims.upperArm, dims.foreArm, this.pole[0], this.pole[1], this.pole[2], .955);
    if (liftElbowAbove(this.floor + dims.H * .026, this.elbowed, hand * 3)) {
      this.leant(hand, chestBone);
    }
    this.bend(arm, forearm, 1);
    const wristOffset = wrist * 3;
    const elbowOffset = forearm * 3;
    const invUpperArm = 1 / dims.upperArm;
    inverseRotateVector(this.bow, hand * 3, rotations2, chestBone * 4, (positions2[elbowOffset] - positions2[shoulderOffset]) * invUpperArm, (positions2[elbowOffset + 1] - positions2[shoulderOffset + 1]) * invUpperArm, (positions2[elbowOffset + 2] - positions2[shoulderOffset + 2]) * invUpperArm);
    this.flung(hand, looseness, response);
    this.skims(hand);
    if (this.glass.on > 0) {
      this.glazed(hand);
    }
    this.swivels(hand);
    if (!this.tame(arm, hand, dims.upperArm, dims.foreArm, false)) {
      positions2[wristOffset] = twoBoneSolution.wx;
      positions2[wristOffset + 1] = twoBoneSolution.wy;
      positions2[wristOffset + 2] = twoBoneSolution.wz;
    }
    hand2.x = positions2[wristOffset];
    hand2.y = positions2[wristOffset + 1];
    hand2.z = positions2[wristOffset + 2];
    relativeQuaternion(quats, 0, rotations2, forearm * 4, hand2.q, 0);
    let rawTwistRad = signedAngle(2 * Math.atan2(quats[1], quats[3]));
    if (this.dt >= 0) {
      const value4 = this.turned[hand] + signedAngle(rawTwistRad - this.turned[hand]);
      if (Math.abs(value4) < Math.PI + .7) {
        rawTwistRad = value4;
      }
    }
    this.turned[hand] = rawTwistRad;
    let twistRad = motionClamp(rawTwistRad, -1.75, 1.75);
    const wristAngles = this.wrist;
    const offset = hand * 3;
    const dt = this.dt;
    if (dt > 1e-4) {
      const value5 = motionClamp((twistRad - this.asked[offset]) / dt, -20, 20);
      this.asked[offset] = twistRad;
      followAxis(wristAngles, this.wristV, offset, twistRad, value5, 40, 30, 900, dt);
      twistRad = wristAngles[offset];
    } else {
      if (dt < 0) {
        wristAngles[offset] = this.asked[offset] = twistRad;
        this.wristV[offset] = 0;
      } else {
        twistRad = wristAngles[offset];
      }
    }
    writeQuaternion(quats, 4, 0, Math.sin(-rawTwistRad * .5), 0, Math.cos(rawTwistRad * .5));
    multiplyQuaternion(quats, 0, quats, 0, quats, 4);
    normalizeQuaternion(quats, 0);
    if (quats[3] < 0) {
      quats[0] = -quats[0];
      quats[1] = -quats[1];
      quats[2] = -quats[2];
      quats[3] = -quats[3];
    }
    const swingRad = 2 * Math.acos(Math.min(1, quats[3]));
    const swingScale = swingRad > 1e-4 ? Math.min(swingRad, 1.4) / Math.sin(swingRad * .5) : 2;
    let bendX = quats[0] * swingScale;
    let bendZ = quats[2] * swingScale;
    if (dt > 1e-4) {
      for (let index16 = 1; index16 < 3; index16++) {
        const value6 = index16 === 1 ? bendX : bendZ;
        const value7 = motionClamp((value6 - this.asked[offset + index16]) / dt, -20, 20);
        this.asked[offset + index16] = value6;
        followAxis(wristAngles, this.wristV, offset + index16, value6, value7, 40, 30, 900, dt);
      }
      bendX = wristAngles[offset + 1];
      bendZ = wristAngles[offset + 2];
      const ratio = Math.hypot(bendX, bendZ) / 1.42;
      if (ratio > 1) {
        bendX = wristAngles[offset + 1] = bendX / ratio;
        bendZ = wristAngles[offset + 2] = bendZ / ratio;
      }
    } else {
      if (dt < 0) {
        wristAngles[offset + 1] = this.asked[offset + 1] = bendX;
        wristAngles[offset + 2] = this.asked[offset + 2] = bendZ;
        this.wristV[offset + 1] = this.wristV[offset + 2] = 0;
      } else {
        bendX = wristAngles[offset + 1];
        bendZ = wristAngles[offset + 2];
      }
    }
    const bendRad = Math.hypot(bendX, bendZ);
    const bendScale = bendRad > 1e-4 ? Math.sin(bendRad * .5) / bendRad : .5;
    writeQuaternion(quats, 0, bendX * bendScale, 0, bendZ * bendScale, Math.cos(bendRad * .5));
    writeQuaternion(quats, 4, 0, Math.sin(twistRad * .5), 0, Math.cos(twistRad * .5));
    multiplyQuaternion(quats, 0, quats, 0, quats, 4);
    multiplyQuaternion(rotations2, wrist * 4, rotations2, forearm * 4, quats, 0);
    rotateLocalY(rotations2, forearm * 4, twistRad * .62);
    copyQuaternion(hand2.q, 0, rotations2, wrist * 4);
    const curlRad = pose[channel + fingerCurl] * toRadians;
    const thumbRad = pose[channel + thumbCurl] * toRadians;
    copyQuaternion(rotations2, (wrist + 1) * 4, rotations2, wrist * 4);
    rotateLocalZ(rotations2, (wrist + 1) * 4, -sign * curlRad);
    copyQuaternion(rotations2, (wrist + 2) * 4, rotations2, wrist * 4);
    rotateLocalX(rotations2, (wrist + 2) * 4, Math.min(0, thumbRad));
    rotateLocalZ(rotations2, (wrist + 2) * 4, -sign * Math.max(0, thumbRad));
  }
  arms = new Float64Array(48);
  armsSeen = [0, 0];
  loose = new Float64Array(2);
  skin = new Float64Array(6);
  skinV = new Float64Array(6);
  skinWas = new Float64Array(6);
  skims(side) {
    const {
      P: value4,
      d: value5,
      h2: point,
      skin: shifts,
      skinV: velocity,
      skinWas: previous,
      dt
    } = this;
    const value6 = clavicleBones[side] + 1;
    const shoulder = value6 * 3;
    const value7 = side * 3;
    const loose = this.loose[side];
    let {
      ex: elbowX,
      ey: elbowY,
      ez: elbowZ,
      wx: wristX,
      wy: wristY,
      wz: wristZ
    } = twoBoneSolution;
    if (loose > 0) {
      const ratio = .8 * value5.palm / value5.foreArm;
      const value8 = point[0] = wristX + (wristX - elbowX) * ratio;
      const value9 = point[1] = wristY + (wristY - elbowY) * ratio;
      const value10 = point[2] = wristZ + (wristZ - elbowZ) * ratio;
      this.clear(point, 0, value5.H * .012, false);
      wristX += (point[0] - value8) * loose;
      wristY += (point[1] - value9) * loose;
      wristZ += (point[2] - value10) * loose;
    }
    const value11 = point[0] = elbowX + (wristX - elbowX) * .55;
    const value12 = point[1] = elbowY + (wristY - elbowY) * .55;
    const value13 = point[2] = elbowZ + (wristZ - elbowZ) * .55;
    this.clear(point, 0, value5.H * .016, false);
    const value14 = point[0] - value11;
    const value15 = point[1] - value12;
    const value16 = point[2] - value13;
    const leverage = 2.2 - 1.2 * loose;
    const shiftX = value14 + (wristX - twoBoneSolution.wx);
    const shiftY = value15 + (wristY - twoBoneSolution.wy);
    const shiftZ = value16 + (wristZ - twoBoneSolution.wz);
    if (dt < 0) {
      shifts[value7] = previous[value7] = shiftX;
      shifts[value7 + 1] = previous[value7 + 1] = shiftY;
      shifts[value7 + 2] = previous[value7 + 2] = shiftZ;
      velocity.fill(0, value7, value7 + 3);
    } else if (dt > 1e-4) {
      if (Math.abs(shiftX) + Math.abs(shiftY) + Math.abs(shiftZ) + Math.abs(shifts[value7]) + Math.abs(shifts[value7 + 1]) + Math.abs(shifts[value7 + 2]) < 1e-4) {
        shifts.fill(0, value7, value7 + 3);
        velocity.fill(0, value7, value7 + 3);
        previous.fill(0, value7, value7 + 3);
        return;
      }
      const value17 = twoBoneSolution.wx - value4[shoulder] + shifts[value7] * loose;
      const value18 = twoBoneSolution.wy - value4[shoulder + 1] + shifts[value7 + 1] * loose;
      const value19 = twoBoneSolution.wz - value4[shoulder + 2] + shifts[value7 + 2] * loose;
      const value20 = motionLerp(minimumSkinResponse, 1, motionSmoothstep(armSnapRadius * .8, .75, Math.sqrt(value17 * value17 + value18 * value18 + value19 * value19) / this.armLen));
      followPoint(shifts, velocity, previous, value7, shiftX, shiftY, shiftZ, skinSpring[0] * value20, skinSpring[1] * value20, skinSpring[2] * value20, dt);
    }
    wristX = twoBoneSolution.wx + shifts[value7] * loose;
    wristY = twoBoneSolution.wy + shifts[value7 + 1] * loose;
    wristZ = twoBoneSolution.wz + shifts[value7 + 2] * loose;
    elbowX += shifts[value7] * leverage - value4[shoulder];
    elbowY += shifts[value7 + 1] * leverage - value4[shoulder + 1];
    elbowZ += shifts[value7 + 2] * leverage - value4[shoulder + 2];
    const value21 = wristX - value4[shoulder];
    const value22 = wristY - value4[shoulder + 1];
    const value23 = wristZ - value4[shoulder + 2];
    const ratio2 = (elbowX * value21 + elbowY * value22 + elbowZ * value23) / (value21 * value21 + value22 * value22 + value23 * value23);
    solveTwoBone(value4[shoulder], value4[shoulder + 1], value4[shoulder + 2], wristX, wristY, wristZ, value5.upperArm, value5.foreArm, elbowX - ratio2 * value21, elbowY - ratio2 * value22, elbowZ - ratio2 * value23, .985);
    this.bend(value6, value6 + 1, 1);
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
  pane(x, y, z, radius) {
    const glass = this.glass;
    const value4 = Math.abs(glass.side + z * glass.nx - x * glass.nz);
    return glass.on * smoothMax(x * glass.nx + z * glass.nz + radius - glass.at, 0, .03) * (1 - motionSmoothstep(glass.half, glass.half + .12, value4)) * motionSmoothstep(glass.low - .15, glass.low, y) * (1 - motionSmoothstep(glass.high, glass.high + .12, y));
  }
  glazed(side) {
    const {
      P: value4,
      d: value5,
      glass: board
    } = this;
    const value6 = clavicleBones[side] + 1;
    const value7 = value6 * 3;
    const loose = this.loose[side];
    let depth = loose * this.pane(twoBoneSolution.wx, twoBoneSolution.wy, twoBoneSolution.wz, value5.palm * .8);
    let result2 = twoBoneSolution.wx - board.nx * depth;
    let result3 = twoBoneSolution.wz - board.nz * depth;
    let retry = depth > 1e-4;
    const wy = twoBoneSolution.wy;
    for (let index16 = 0; index16 < 3; index16++) {
      const value8 = this.pane(twoBoneSolution.ex, twoBoneSolution.ey, twoBoneSolution.ez, .05);
      if (value8 < 1e-4 && !retry) {
        return;
      }
      solveTwoBone(value4[value7], value4[value7 + 1], value4[value7 + 2], result2, wy, result3, value5.upperArm, value5.foreArm, twoBoneSolution.ex - value4[value7] - board.nx * value8 * 1.6, twoBoneSolution.ey - value4[value7 + 1], twoBoneSolution.ez - value4[value7 + 2] - board.nz * value8 * 1.6, .985);
      depth = loose * this.pane(twoBoneSolution.wx, twoBoneSolution.wy, twoBoneSolution.wz, value5.palm * .8);
      result2 = twoBoneSolution.wx - board.nx * depth;
      result3 = twoBoneSolution.wz - board.nz * depth;
      retry = value8 > .004 || depth > .004;
      if (!retry) {
        break;
      }
    }
    this.bend(value6, value6 + 1, 1);
  }
  elbowed = new Float64Array(6);
  swivels(side) {
    const {
      P: value4,
      d: value5,
      elbowed: prevPole,
      dt
    } = this;
    const value6 = clavicleBones[side] + 1;
    const shoulder = value6 * 3;
    const value7 = side * 3;
    let changed = false;
    if (dt > 1e-4) {
      const {
        ux,
        uy,
        uz,
        dx,
        dy,
        dz
      } = twoBoneSolution;
      const value8 = prevPole[value7] * dx + prevPole[value7 + 1] * dy + prevPole[value7 + 2] * dz;
      let result2 = prevPole[value7] - value8 * dx;
      let result3 = prevPole[value7 + 1] - value8 * dy;
      let result4 = prevPole[value7 + 2] - value8 * dz;
      const magnitude = Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4);
      if (magnitude > .3) {
        result2 /= magnitude;
        result3 /= magnitude;
        result4 /= magnitude;
        const value9 = dy * result4 - dz * result3;
        const value10 = dz * result2 - dx * result4;
        const value11 = dx * result3 - dy * result2;
        const angle = Math.atan2(value9 * ux + value10 * uy + value11 * uz, result2 * ux + result3 * uy + result4 * uz);
        const value12 = elbowTurnRate * dt * Math.max(1, .4 * value5.upperArm / Math.max(.001, twoBoneSolution.k));
        if (Math.abs(angle) > value12) {
          const cosine = Math.cos(value12);
          const value13 = Math.sin(value12) * Math.sign(angle);
          solveTwoBone(value4[shoulder], value4[shoulder + 1], value4[shoulder + 2], twoBoneSolution.wx, twoBoneSolution.wy, twoBoneSolution.wz, value5.upperArm, value5.foreArm, result2 * cosine + value9 * value13, result3 * cosine + value10 * value13, result4 * cosine + value11 * value13, .998);
          changed = true;
        }
      }
    }
    if (liftElbowAbove(this.floor + value5.H * .026, prevPole, value7)) {
      changed = true;
    }
    if (changed) {
      this.bend(value6, value6 + 1, 1);
    }
    if (dt !== 0) {
      prevPole[value7] = twoBoneSolution.ux;
      prevPole[value7 + 1] = twoBoneSolution.uy;
      prevPole[value7 + 2] = twoBoneSolution.uz;
    }
  }
  flung(side, looseWeight, stiffnessScale) {
    const {
      P: value4,
      d: value5,
      arms: springs,
      loose: looseness,
      dt
    } = this;
    const value6 = clavicleBones[side] + 1;
    const value7 = value6 * 3;
    const value8 = side * 24;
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
      this.armsSeen[side] = 0;
      looseness[side] = looseWeight;
    }
    if (dt > 1e-4) {
      looseness[side] = looseWeight > looseness[side] ? Math.min(looseWeight, looseness[side] + dt * 9) : Math.max(looseWeight, looseness[side] - dt * 14);
      if (this.armsSeen[side] < 2) {
        const value16 = this.armsSeen[side]++ ? 1 / dt : 0;
        springs[value8 + 3] = (value14 - springs[value8]) * value16;
        springs[value8 + 4] = (value102 - springs[value8 + 1]) * value16;
        springs[value8 + 5] = (value15 - springs[value8 + 2]) * value16;
        springs[value8 + 15] = (result2 - springs[value8 + 12]) * value16;
        springs[value8 + 16] = (result3 - springs[value8 + 13]) * value16;
        springs[value8 + 17] = (result4 - springs[value8 + 14]) * value16;
        springs[value8] = value14;
        springs[value8 + 1] = value102;
        springs[value8 + 2] = value15;
        springs[value8 + 12] = result2;
        springs[value8 + 13] = result3;
        springs[value8 + 14] = result4;
        springs.fill(0, value8 + 6, value8 + 12);
        springs.fill(0, value8 + 18, value8 + 24);
        return;
      }
      smoothPoseVector(springs, value8, value14, value102, value15, armSpring[0] * stiffnessScale, armSpring[1], dt);
    } else if (this.armsSeen[side] < 2) {
      return;
    }
    let result5 = vectorLength(springs[value8 + 6], springs[value8 + 7], springs[value8 + 8]);
    let result6 = value14 + springs[value8 + 6] * result5;
    let result7 = value102 + springs[value8 + 7] * result5;
    let result8 = value15 + springs[value8 + 8] * result5;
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
      smoothPoseVector(springs, value8 + 12, result2, result3, result4, armSpring[2] * stiffnessScale, armSpring[3], dt);
    }
    const value24 = looseness[side];
    if (Math.abs(springs[value8 + 6]) + Math.abs(springs[value8 + 7]) + Math.abs(springs[value8 + 8]) + (Math.abs(springs[value8 + 18]) + Math.abs(springs[value8 + 19]) + Math.abs(springs[value8 + 20])) * value24 < 1e-4) {
      return;
    }
    result5 = result2 * result6 + result3 * result7 + result4 * result8;
    const value25 = result2 - result5 * result6;
    const value26 = result3 - result5 * result7;
    const value27 = result4 - result5 * result8;
    result5 = vectorLength(springs[value8 + 18], springs[value8 + 19], springs[value8 + 20]);
    result2 += springs[value8 + 18] * result5;
    result3 += springs[value8 + 19] * result5;
    result4 += springs[value8 + 20] * result5;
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
      const value28 = side * 3;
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
        if (this.crookAt[side] === this.pictures - 1) {
          followPoint(crook, crookV, crookWas, value28, value35, value33, value36, elbowSpring[0], elbowSpring[1], elbowSpring[2], dt);
        } else {
          crook[value28] = crookWas[value28] = value35;
          crook[value28 + 1] = crookWas[value28 + 1] = value33;
          crook[value28 + 2] = crookWas[value28 + 2] = value36;
          crookV.fill(0, value28, value28 + 3);
        }
        this.crookAt[side] = this.pictures;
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
    liftElbowAbove(this.floor + value5.H * .026, this.elbowed, side * 3);
    this.bend(value6, value6 + 1, 1);
  }
  crook = new Float64Array(6);
  crookV = new Float64Array(6);
  crookWas = new Float64Array(6);
  crookAt = [-9, -9];
  frame(side, normalX, normalY, normalZ, fingerX, fingerY, fingerZ) {
    const sign = side ? -1 : 1;
    const axial = fingerX * normalX + fingerY * normalY + fingerZ * normalZ;
    fingerX -= axial * normalX;
    fingerY -= axial * normalY;
    fingerZ -= axial * normalZ;
    let length = Math.sqrt(fingerX * fingerX + fingerY * fingerY + fingerZ * fingerZ);
    if (length < .001) {
      fingerX = 0;
      fingerY = -normalZ;
      fingerZ = normalY;
      length = Math.sqrt(fingerY * fingerY + fingerZ * fingerZ) || 1;
    }
    fingerX /= length;
    fingerY /= length;
    fingerZ /= length;
    const xAxisX = sign * normalX;
    const xAxisY = sign * normalY;
    const xAxisZ = sign * normalZ;
    basisQuaternion(this.t, 0, xAxisX, xAxisY, xAxisZ, -fingerX, -fingerY, -fingerZ, -(xAxisY * fingerZ - xAxisZ * fingerY), -(xAxisZ * fingerX - xAxisX * fingerZ), -(xAxisX * fingerY - xAxisY * fingerX));
  }
  wristOn(side, ballX, ballY, ballZ, normals, fingerDirs, offset, out) {
    const palmOffset = this.palm[side];
    const invNormal = 1 / (Math.hypot(normals[offset], normals[offset + 1], normals[offset + 2]) || 1);
    this.frame(side, normals[offset] * invNormal, normals[offset + 1] * invNormal, normals[offset + 2] * invNormal, fingerDirs[offset], fingerDirs[offset + 1], fingerDirs[offset + 2]);
    rotateVector(out, 0, this.t, 0, palmOffset[0], palmOffset[1], palmOffset[2]);
    out[0] = ballX - out[0];
    out[1] = ballY - out[1];
    out[2] = ballZ - out[2];
  }
  hook(side, rimX, rimY, rimZ, outwardX, outwardZ, weight) {
    const hand = this.hand[side];
    const {
      G: value4,
      t: value5,
      v: value6
    } = this;
    const value7 = side ? -1 : 1;
    this.frame(side, outwardX, 0, outwardZ, 0, 1, 0);
    rotateVector(value6, 0, value4, 8, value7 * .75, 0, .5);
    this.carry(side, rimX, rimY - this.d.palm, rimZ, value5, motionLerp(hand.px, value6[0], .6), motionLerp(hand.py, value6[1] - .2, .6), motionLerp(hand.pz, value6[2], .6), weight);
  }
  grip(side, ballX, ballY, ballZ, normals, fingerDirs, offset, weight, poleWeight) {
    const hand = this.hand[side];
    const palmOffset = this.palm[side];
    const {
      P: positions2,
      d: dims,
      t: quats,
      v: vectors
    } = this;
    const shoulder = (clavicleBones[side] + 1) * 3;
    let normalX = normals[offset];
    let normalY = normals[offset + 1];
    let normalZ = normals[offset + 2];
    const invNormal = 1 / (Math.sqrt(normalX * normalX + normalY * normalY + normalZ * normalZ) || 1);
    normalX *= invNormal;
    normalY *= invNormal;
    normalZ *= invNormal;
    this.steady(side, ballX - positions2[shoulder], ballY - positions2[shoulder + 1], ballZ - positions2[shoulder + 2], 0, 0, 0);
    let poleX = motionLerp(hand.px, this.pole[0], poleWeight);
    let poleY = motionLerp(hand.py, this.pole[1], poleWeight);
    let poleZ = motionLerp(hand.pz, this.pole[2], poleWeight);
    inverseRotateVector(vectors, 0, this.G, 8, ballX - positions2[shoulder], ballY - positions2[shoulder + 1], ballZ - positions2[shoulder + 2]);
    const invReach = 1 / (Math.sqrt(vectors[0] * vectors[0] + vectors[1] * vectors[1] + vectors[2] * vectors[2]) || 1);
    const behindWeight = motionSmoothstep(.05, .4, -vectors[2] * invReach) * motionSmoothstep(-.35, .1, vectors[1] * invReach);
    if (behindWeight > 0) {
      rotateVector(vectors, 0, this.G, 8, side ? -.85 : .85, .5, .25);
      poleX = motionLerp(poleX, vectors[0], behindWeight);
      poleY = motionLerp(poleY, vectors[1], behindWeight);
      poleZ = motionLerp(poleZ, vectors[2], behindWeight);
    }
    const fingerHintLength = Math.sqrt(fingerDirs[offset] * fingerDirs[offset] + fingerDirs[offset + 1] * fingerDirs[offset + 1] + fingerDirs[offset + 2] * fingerDirs[offset + 2]);
    const fingerWeight = motionSmoothstep(.02, .6, fingerHintLength);
    let pivotX = positions2[shoulder];
    let pivotY = positions2[shoulder + 1];
    let pivotZ = positions2[shoulder + 2];
    let wristX = ballX;
    let wristY = ballY;
    let wristZ = ballZ;
    const forwardBias = this.ahead;
    rotateVector(forwardBias, 0, this.G, 8, 0, 0, .35);
    for (let index16 = 0; index16 < 3; index16++) {
      let fingerDir = fingerDirs[offset];
      let fingerDir2 = fingerDirs[offset + 1];
      let fingerDir3 = fingerDirs[offset + 2];
      if (fingerWeight < 1) {
        fingerDir = ballX - pivotX;
        fingerDir2 = ballY - pivotY;
        fingerDir3 = ballZ - pivotZ;
        const ratio = 1 / (Math.sqrt(fingerDir * fingerDir + fingerDir2 * fingerDir2 + fingerDir3 * fingerDir3) || 1);
        fingerDir = fingerDir * ratio + forwardBias[0];
        fingerDir2 = fingerDir2 * ratio + forwardBias[1] + .42;
        fingerDir3 = fingerDir3 * ratio + forwardBias[2];
        if (fingerWeight > 0) {
          const ratio2 = (1 - fingerWeight) / (Math.sqrt(fingerDir * fingerDir + fingerDir2 * fingerDir2 + fingerDir3 * fingerDir3) || 1);
          const ratio3 = fingerWeight / fingerHintLength;
          fingerDir = fingerDir * ratio2 + fingerDirs[offset] * ratio3;
          fingerDir2 = fingerDir2 * ratio2 + fingerDirs[offset + 1] * ratio3;
          fingerDir3 = fingerDir3 * ratio2 + fingerDirs[offset + 2] * ratio3;
        }
      }
      this.frame(side, normalX, normalY, normalZ, fingerDir, fingerDir2, fingerDir3);
      rotateVector(vectors, 0, quats, 0, palmOffset[0], palmOffset[1], palmOffset[2]);
      wristX = ballX - vectors[0];
      wristY = ballY - vectors[1];
      wristZ = ballZ - vectors[2];
      if (fingerWeight >= 1 || index16 === 2) {
        break;
      }
      this.steady(side, wristX - positions2[shoulder], wristY - positions2[shoulder + 1], wristZ - positions2[shoulder + 2], poleX, poleY, poleZ);
      solveTwoBone(positions2[shoulder], positions2[shoulder + 1], positions2[shoulder + 2], wristX, wristY, wristZ, dims.upperArm, dims.foreArm, this.pole[0], this.pole[1], this.pole[2], .955);
      pivotX = twoBoneSolution.ex;
      pivotY = twoBoneSolution.ey;
      pivotZ = twoBoneSolution.ez;
      const value4 = .85 * (1 - fingerWeight) * motionSmoothstep(.7, 1, -((twoBoneSolution.wx - pivotX) * normalX + (twoBoneSolution.wy - pivotY) * normalY + (twoBoneSolution.wz - pivotZ) * normalZ) / dims.foreArm);
      if (value4 > 0) {
        rotateVector(vectors, 0, this.G, 8, side ? -.85 : .85, 0, -.3);
        normalX += vectors[0] * value4;
        normalY += vectors[1] * value4;
        normalZ += vectors[2] * value4;
        const ratio4 = 1 / Math.sqrt(normalX * normalX + normalY * normalY + normalZ * normalZ);
        normalX *= ratio4;
        normalY *= ratio4;
        normalZ *= ratio4;
      }
    }
    this.carry(side, wristX, wristY, wristZ, quats, poleX, poleY, poleZ, weight, carryGrip);
  }
  strike(side, ballX, ballY, ballZ, normals, fingerDirs, offset, weight) {
    const {
      P: value4,
      v: value5,
      pole,
      t: value6
    } = this;
    const shoulder = (clavicleBones[side] + 1) * 3;
    this.wristOn(side, ballX, ballY, ballZ, normals, fingerDirs, offset, value5);
    const softReach = this.armLen * .965;
    const scale = motionLerp(Math.min(1, softReach / (Math.hypot(value5[0] - value4[shoulder], value5[1] - value4[shoulder + 1], value5[2] - value4[shoulder + 2]) || 1)), 1, motionSmoothstep(.8, 1, weight));
    const wristX = motionLerp(value4[shoulder], value5[0], scale);
    const wristY = motionLerp(value4[shoulder + 1], value5[1], scale);
    const wristZ = motionLerp(value4[shoulder + 2], value5[2], scale);
    this.steady(side, wristX - value4[shoulder], wristY - value4[shoulder + 1], wristZ - value4[shoulder + 2], 0, 0, 0);
    this.throws = true;
    this.carry(side, wristX, wristY, wristZ, value6, pole[0], pole[1], pole[2], weight, carryStrike);
    this.throws = false;
  }
  throws = false;
  palms = new Float64Array(8);
  palmsAt = [-9, -9];
  sameWay(side, weight) {
    const {
      q4,
      palms: history
    } = this;
    const value4 = side * 4;
    relativeQuaternion(q4, 12, q4, 4, q4, 8);
    const ageFrames = this.pictures - this.palmsAt[side];
    if ((weight > .1 && ageFrames >= 0 && ageFrames < 3 ? q4[12] * history[value4] + q4[13] * history[value4 + 1] + q4[14] * history[value4 + 2] + q4[15] * history[value4 + 3] : q4[15]) < 0) {
      for (let index16 = 8; index16 < 16; index16++) {
        q4[index16] = -q4[index16];
      }
    }
    copyQuaternion(history, value4, q4, 12);
    this.palmsAt[side] = this.pictures;
  }
  carry(hand, x, y, z, rotation, poleX, poleY, poleZ, weight, mode = carryDefault) {
    const hand2 = this.hand[hand];
    const {
      P: positions2,
      d: dims,
      v: vectors,
      q4: quats,
      pole
    } = this;
    const shoulder = (clavicleBones[hand] + 1) * 3;
    const rootX = positions2[shoulder];
    const rootY = positions2[shoulder + 1];
    const rootZ = positions2[shoulder + 2];
    if (weight <= 0) {
      return;
    }
    if (weight >= .9995) {
      hand2.x = x;
      hand2.y = y;
      hand2.z = z;
      hand2.px = poleX;
      hand2.py = poleY;
      hand2.pz = poleZ;
      copyQuaternion(hand2.q, 0, rotation, 0);
      return;
    }
    copyQuaternion(quats, 8, rotation, 0);
    let fromX = hand2.x - rootX;
    let fromY = hand2.y - rootY;
    let fromZ = hand2.z - rootZ;
    this.steady(hand, fromX, fromY, fromZ, hand2.px, hand2.py, hand2.pz);
    const fromPoleX = pole[0];
    const fromPoleY = pole[1];
    const fromPoleZ = pole[2];
    solveTwoBone(rootX, rootY, rootZ, hand2.x, hand2.y, hand2.z, dims.upperArm, dims.foreArm, pole[0], pole[1], pole[2], .955);
    this.frames(rootX, rootY, rootZ, 1, quats, -1, 0);
    relativeQuaternion(quats, 4, quats, 0, hand2.q, 0);
    let toX = x - rootX;
    let toY = y - rootY;
    let toZ = z - rootZ;
    this.steady(hand, toX, toY, toZ, poleX, poleY, poleZ);
    poleX = pole[0];
    poleY = pole[1];
    poleZ = pole[2];
    solveTwoBone(rootX, rootY, rootZ, x, y, z, dims.upperArm, dims.foreArm, pole[0], pole[1], pole[2], .955);
    this.frames(rootX, rootY, rootZ, 1, quats, -1, 0);
    relativeQuaternion(quats, 8, quats, 0, quats, 8);
    if (this.throws) {
      this.sameWay(hand, weight);
      blendDirections(quats, 4, quats, 4, quats, 8, weight);
    } else {
      blendQuaternion(quats, 4, quats, 4, quats, 8, weight);
    }
    const fromLength = Math.sqrt(fromX * fromX + fromY * fromY + fromZ * fromZ) || 1;
    const toLength = Math.sqrt(toX * toX + toY * toY + toZ * toZ) || 1;
    fromX /= fromLength;
    fromY /= fromLength;
    fromZ /= fromLength;
    toX /= toLength;
    toY /= toLength;
    toZ /= toLength;
    let midX = fromX + toX;
    let midY = fromY + toY;
    let midZ = fromZ + toZ;
    const oppositeWeight = motionSmoothstep(1.1, .25, Math.sqrt(midX * midX + midY * midY + midZ * midZ));
    if (oppositeWeight > 0) {
      if (this.throws) {
        rotateVector(vectors, 0, this.G, 8, (hand ? -1 : 1) * .35, .95, -.2);
      } else {
        rotateVector(vectors, 0, this.G, 8, (hand ? -1 : 1) * .5, -.55, .67);
      }
      const value4 = fromX - toX;
      const value5 = fromY - toY;
      const value6 = fromZ - toZ;
      const ratio = (vectors[0] * value4 + vectors[1] * value5 + vectors[2] * value6) / (value4 * value4 + value5 * value5 + value6 * value6);
      midX += (vectors[0] - ratio * value4) * oppositeWeight;
      midY += (vectors[1] - ratio * value5) * oppositeWeight;
      midZ += (vectors[2] - ratio * value6) * oppositeWeight;
    }
    let scale = 1 / (Math.sqrt(midX * midX + midY * midY + midZ * midZ) || 1);
    const remaining = 1 - weight;
    const startWeight = remaining * remaining;
    const endWeight = weight * weight;
    const midWeight = 2 * remaining * weight * scale;
    let dirX = startWeight * fromX + midWeight * midX + endWeight * toX;
    let dirY = startWeight * fromY + midWeight * midY + endWeight * toY;
    let dirZ = startWeight * fromZ + midWeight * midZ + endWeight * toZ;
    scale = 1 / (Math.sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ) || 1);
    dirX *= scale;
    dirY *= scale;
    dirZ *= scale;
    scale = motionLerp(fromLength, toLength, weight);
    hand2.x = rootX + dirX * scale;
    hand2.y = rootY + dirY * scale;
    hand2.z = rootZ + dirZ * scale;
    let factor = (fromPoleX * dirX + fromPoleY * dirY + fromPoleZ * dirZ) / Math.max(.05, 1 + fromX * dirX + fromY * dirY + fromZ * dirZ);
    let bendX = fromPoleX - factor * (fromX + dirX);
    let bendY = fromPoleY - factor * (fromY + dirY);
    let bendZ = fromPoleZ - factor * (fromZ + dirZ);
    factor = (poleX * dirX + poleY * dirY + poleZ * dirZ) / Math.max(.05, 1 + toX * dirX + toY * dirY + toZ * dirZ);
    poleX -= factor * (toX + dirX);
    poleY -= factor * (toY + dirY);
    poleZ -= factor * (toZ + dirZ);
    const tangentX = dirY * bendZ - dirZ * bendY;
    const tangentY = dirZ * bendX - dirX * bendZ;
    const tangentZ = dirX * bendY - dirY * bendX;
    const historyIndex = mode * 2 + hand;
    const ageFrames = this.pictures - this.roundAt[historyIndex];
    let swivelRad = Math.atan2(tangentX * poleX + tangentY * poleY + tangentZ * poleZ, bendX * poleX + bendY * poleY + bendZ * poleZ);
    if (ageFrames >= 0 && ageFrames < 3 && Math.abs(swivelRad) > 2 && swivelRad * this.round[historyIndex] < 0 && Math.abs(swivelRad) > 2 * Math.PI - 4.3) {
      swivelRad -= 2 * Math.PI * Math.sign(swivelRad);
    }
    this.round[historyIndex] = swivelRad;
    this.roundAt[historyIndex] = this.pictures;
    swivelRad *= weight;
    factor = Math.cos(swivelRad);
    const sinSwivel = Math.sin(swivelRad);
    bendX = bendX * factor + tangentX * sinSwivel;
    bendY = bendY * factor + tangentY * sinSwivel;
    bendZ = bendZ * factor + tangentZ * sinSwivel;
    hand2.px = bendX;
    hand2.py = bendY;
    hand2.pz = bendZ;
    this.steady(hand, hand2.x - rootX, hand2.y - rootY, hand2.z - rootZ, hand2.px, hand2.py, hand2.pz);
    solveTwoBone(rootX, rootY, rootZ, hand2.x, hand2.y, hand2.z, dims.upperArm, dims.foreArm, pole[0], pole[1], pole[2], .955);
    this.frames(rootX, rootY, rootZ, 1, quats, -1, 0);
    multiplyQuaternion(hand2.q, 0, quats, 0, quats, 4);
  }
  round = new Float64Array(carryModeCount * 2);
  roundAt = new Int32Array(carryModeCount * 2).fill(-9);
  keep(side, wristX, wristY, wristZ, rotations2, quatOffset, velocityX, velocityY, velocityZ) {
    const {
      G: value4,
      P: value5,
      old: history
    } = this;
    const value6 = side * 13;
    inverseRotateVector(history, value6, value4, 8, wristX - value5[6], wristY - value5[7], wristZ - value5[8]);
    inverseRotateVector(history, value6 + 3, value4, 8, velocityX, velocityY, velocityZ);
    relativeQuaternion(history, value6 + 6, value4, 8, rotations2, quatOffset);
    history[value6 + 10] = this.was[side * 3];
    history[value6 + 11] = this.was[side * 3 + 1];
    history[value6 + 12] = this.was[side * 3 + 2];
  }
  recall(side, elapsedSeconds, weight) {
    const {
      G: value4,
      P: value5,
      old: history,
      v: value6
    } = this;
    const value7 = side * 13;
    const predictionTime = .05 * (1 - Math.exp(-elapsedSeconds / .05));
    rotateVector(value6, 0, value4, 8, history[value7] + history[value7 + 3] * predictionTime, history[value7 + 1] + history[value7 + 4] * predictionTime, history[value7 + 2] + history[value7 + 5] * predictionTime);
    const value8 = value5[6] + value6[0];
    const value9 = value5[7] + value6[1];
    const value10 = value5[8] + value6[2];
    rotateVector(value6, 3, value4, 8, history[value7 + 10], history[value7 + 11], history[value7 + 12]);
    multiplyQuaternion(this.t, 0, value4, 8, history, value7 + 6);
    this.carry(side, value8, value9, value10, this.t, value6[3], value6[4], value6[5], weight, carryRecalled);
  }
  lay(side, touch, progress, mirror, weight) {
    const {
      G: value4,
      P: value5,
      v: value6,
      h2: delta,
      t: value7,
      unit: metresPerUnit,
      d: value8
    } = this;
    const value9 = this.hand[side];
    const sign = mirror ? -1 : 1;
    const palmOffset = this.palm[side];
    const [originBone, frameBone] = bodySegments[mirror ? contactSegments[touch.on] : touch.on];
    const value10 = touch.at.length - 1;
    const minValue = Math.min(value10, Math.floor(progress * value10));
    const minValue2 = Math.min(value10, minValue + 1);
    const value11 = motionSmoothstep(0, 1, progress * value10 - minValue);
    const value12 = touch.at[minValue];
    const value13 = touch.at[minValue2];
    rotateVector(delta, 0, value4, frameBone * 4, motionLerp(value12[0], value13[0], value11) * sign * metresPerUnit, motionLerp(value12[1], value13[1], value11) * metresPerUnit, motionLerp(value12[2], value13[2], value11) * metresPerUnit);
    const contactX = value5[originBone * 3] + delta[0];
    const contactY = value5[originBone * 3 + 1] + delta[1];
    const contactZ = value5[originBone * 3 + 2] + delta[2];
    rotateVector(value6, 0, value4, frameBone * 4, touch.n[0] * sign, touch.n[1], touch.n[2]);
    rotateVector(value6, 3, value4, frameBone * 4, touch.f[0] * sign, touch.f[1], touch.f[2]);
    const ratio = 1 / (Math.sqrt(value6[0] * value6[0] + value6[1] * value6[1] + value6[2] * value6[2]) || 1);
    this.frame(side, value6[0] * ratio, value6[1] * ratio, value6[2] * ratio, value6[3], value6[4], value6[5]);
    rotateVector(delta, 0, value7, 0, palmOffset[0] + (side ? -ballRadius : ballRadius), -value8.palm * .6, 0);
    const elbowHint = touch.e;
    if (elbowHint) {
      rotateVector(value6, 0, value4, chestBone * 4, elbowHint[0] * sign, elbowHint[1], elbowHint[2]);
    } else {
      value6[0] = value9.px;
      value6[1] = value9.py;
      value6[2] = value9.pz;
    }
    this.carry(side, contactX - delta[0], contactY - delta[1], contactZ - delta[2], value7, value6[0], value6[1], value6[2], weight, carryLay);
  }
  reach(hand, dx, dy, dz, weight) {
    const hand2 = this.hand[hand];
    const {
      P: positions2,
      d: dims,
      t: quats,
      q4: frames,
      pole
    } = this;
    const shoulder = (clavicleBones[hand] + 1) * 3;
    const rootX = positions2[shoulder];
    const rootY = positions2[shoulder + 1];
    const rootZ = positions2[shoulder + 2];
    const wristX = rootX + dx;
    const wristY = rootY + dy;
    const wristZ = rootZ + dz;
    this.steady(hand, hand2.x - rootX, hand2.y - rootY, hand2.z - rootZ, hand2.px, hand2.py, hand2.pz);
    solveTwoBone(rootX, rootY, rootZ, hand2.x, hand2.y, hand2.z, dims.upperArm, dims.foreArm, pole[0], pole[1], pole[2], .955);
    this.frames(rootX, rootY, rootZ, 1, frames, -1, 0);
    relativeQuaternion(frames, 4, frames, 0, hand2.q, 0);
    this.steady(hand, wristX - rootX, wristY - rootY, wristZ - rootZ, hand2.px, hand2.py, hand2.pz);
    solveTwoBone(rootX, rootY, rootZ, wristX, wristY, wristZ, dims.upperArm, dims.foreArm, pole[0], pole[1], pole[2], .955);
    this.frames(rootX, rootY, rootZ, 1, frames, -1, 0);
    multiplyQuaternion(quats, 0, frames, 0, frames, 4);
    this.carry(hand, wristX, wristY, wristZ, quats, hand2.px, hand2.py, hand2.pz, weight, carryReach);
  }
  together() {
    const ballCenters = this.meant;
    return motionSmoothstep(.85, .5, Math.hypot(ballCenters[0] - ballCenters[3], ballCenters[1] - ballCenters[4], ballCenters[2] - ballCenters[5]));
  }
  assist(primarySide, ballX, ballY, ballZ, normals, offset) {
    const {
      G: rotations2,
      v: vectors,
      h2: normal
    } = this;
    const supportSide = 1 - primarySide;
    const sign = supportSide ? -1 : 1;
    if (Math.abs(normals[offset]) + Math.abs(normals[offset + 1]) + Math.abs(normals[offset + 2]) > .001) {
      rotateVector(normal, 0, rotations2, 8, normals[offset], normals[offset + 1], normals[offset + 2]);
    } else {
      const value4 = this.palm[primarySide];
      rotateVector(vectors, 0, this.hand[primarySide].q, 0, -value4[0], 0, 0);
      inverseRotateVector(vectors, 0, rotations2, 8, vectors[0], vectors[1], vectors[2]);
      const ratio = 1 / (Math.hypot(vectors[0], vectors[1], vectors[2]) || 1);
      rotateVector(normal, 0, rotations2, 8, sign * Math.max(Math.abs(vectors[0] * ratio), .6), vectors[1] * ratio * .6, vectors[2] * ratio * .6);
    }
    this.grip(supportSide, ballX, ballY, ballZ, normal, gripOffsetScratch, 0, 1, .6);
  }
  save(side, slot) {
    const point = this.hand[side];
    const targets = this.own;
    const value4 = slot * 10;
    targets[value4] = point.x;
    targets[value4 + 1] = point.y;
    targets[value4 + 2] = point.z;
    copyQuaternion(targets, value4 + 3, point.q, 0);
    targets[value4 + 7] = point.px;
    targets[value4 + 8] = point.py;
    targets[value4 + 9] = point.pz;
  }
  load(side, slot, weight) {
    const targets = this.own;
    const value4 = slot * 10;
    copyQuaternion(this.t, 0, targets, value4 + 3);
    this.carry(side, targets[value4], targets[value4 + 1], targets[value4 + 2], this.t, targets[value4 + 7], targets[value4 + 8], targets[value4 + 9], weight);
  }
  onFingertip(side, radius, out) {
    const {
      G: value4,
      P: value5,
      d: value6
    } = this;
    const wrist = clavicleBones[side] + 3;
    rotateVector(out, 0, value4, wrist * 4, 0, -value6.palm, 0);
    const value7 = value5[wrist * 3] + out[0];
    const value8 = value5[wrist * 3 + 1] + out[1];
    const value9 = value5[wrist * 3 + 2] + out[2];
    rotateVector(out, 0, value4, (wrist + 1) * 4, 0, -value6.fingers * .92, 0);
    out[0] += value7;
    out[1] += value8 + radius * .98;
    out[2] += value9;
  }
  onArms(progress, radius, out) {
    const index16 = motionUnit(progress) * (handChain.length - 1);
    const segment = Math.min(handChain.length - 2, Math.floor(index16));
    const blend = index16 - segment;
    this.rollPoint(segment, out, 0);
    this.rollPoint(segment + 1, out, 3);
    for (let index17 = 0; index17 < 3; index17++) {
      out[index17] = motionLerp(out[index17], out[index17 + 3], blend);
    }
    out[1] += radius;
  }
  rollPoint(index16, out, offset) {
    const {
      P: value4,
      G: value5,
      d: value6
    } = this;
    const bone = handChain[index16];
    const atHand = index16 === 0 || index16 === handChain.length - 1;
    const atNeck = bone === neckBone;
    const clearance = value6.H * .034;
    rotateVector(out, offset, value5, bone * 4, 0, atHand ? -value6.palm * .8 : 0, 0);
    out[offset] += value4[bone * 3];
    out[offset + 1] += value4[bone * 3 + 1] + clearance * (atHand ? .35 : atNeck ? .4 : 1);
    out[offset + 2] += value4[bone * 3 + 2] - (atNeck ? clearance * 2.6 : 0);
  }
  shoulder(side) {
    return (clavicleBones[side] + 1) * 3;
  }
  ballInPalm(side, out) {
    const palmOffset = this.palm[side];
    const hand = this.hand[side];
    rotateVector(out, 0, hand.q, 0, palmOffset[0], palmOffset[1], palmOffset[2]);
    out[0] += hand.x;
    out[1] += hand.y;
    out[2] += hand.z;
  }
  bend(upperBone, lowerBone, bendSign) {
    const {
      P: positions2,
      G: rotations2
    } = this;
    const root = upperBone * 3;
    const joint = lowerBone * 3;
    this.frames(positions2[root], positions2[root + 1], positions2[root + 2], bendSign, rotations2, upperBone * 4, lowerBone * 4);
    positions2[joint] = twoBoneSolution.ex;
    positions2[joint + 1] = twoBoneSolution.ey;
    positions2[joint + 2] = twoBoneSolution.ez;
  }
  tame(upperBone, historySlot, upperLength, lowerLength, bypass) {
    const {
      G: rotations2,
      l: localQuat,
      kept: previous
    } = this;
    const maxAngle = twistRate * this.dt;
    let limited = false;
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = upperBone + index16;
      const value5 = boneParentIndices[value4] * 4;
      const value6 = (historySlot * 2 + index16) * 4;
      relativeQuaternion(localQuat, 0, rotations2, value5, rotations2, value4 * 4);
      if (this.dt >= 0 && !bypass) {
        const value7 = 2 * Math.acos(Math.min(1, Math.abs(localQuat[0] * previous[value6] + localQuat[1] * previous[value6 + 1] + localQuat[2] * previous[value6 + 2] + localQuat[3] * previous[value6 + 3])));
        if (value7 > maxAngle) {
          blendQuaternion(localQuat, 0, previous, value6, localQuat, 0, maxAngle / value7);
          limited = true;
        }
      }
      copyQuaternion(previous, value6, localQuat, 0);
      if (limited) {
        multiplyQuaternion(rotations2, value4 * 4, rotations2, value5, localQuat, 0);
      }
    }
    if (limited) {
      this.joint(upperBone + 1, upperBone, 0, -upperLength, 0);
      this.joint(upperBone + 2, upperBone + 1, 0, -lowerLength, 0);
    }
    return limited;
  }
  frames(rootX, rootY, rootZ, bendSign, out, upperOffset, lowerOffset) {
    let upperX = twoBoneSolution.ex - rootX;
    let upperY = twoBoneSolution.ey - rootY;
    let upperZ = twoBoneSolution.ez - rootZ;
    let invLength = 1 / Math.sqrt(upperX * upperX + upperY * upperY + upperZ * upperZ);
    upperX *= invLength;
    upperY *= invLength;
    upperZ *= invLength;
    let lowerX = twoBoneSolution.wx - twoBoneSolution.ex;
    let lowerY = twoBoneSolution.wy - twoBoneSolution.ey;
    let lowerZ = twoBoneSolution.wz - twoBoneSolution.ez;
    invLength = 1 / Math.sqrt(lowerX * lowerX + lowerY * lowerY + lowerZ * lowerZ);
    lowerX *= invLength;
    lowerY *= invLength;
    lowerZ *= invLength;
    let zAxisX = -bendSign * twoBoneSolution.ux;
    let zAxisY = -bendSign * twoBoneSolution.uy;
    let zAxisZ = -bendSign * twoBoneSolution.uz;
    const axial = zAxisX * upperX + zAxisY * upperY + zAxisZ * upperZ;
    zAxisX -= axial * upperX;
    zAxisY -= axial * upperY;
    zAxisZ -= axial * upperZ;
    invLength = 1 / Math.sqrt(zAxisX * zAxisX + zAxisY * zAxisY + zAxisZ * zAxisZ);
    zAxisX *= invLength;
    zAxisY *= invLength;
    zAxisZ *= invLength;
    const xAxisX = -(upperY * zAxisZ - upperZ * zAxisY);
    const xAxisY = -(upperZ * zAxisX - upperX * zAxisZ);
    const xAxisZ = -(upperX * zAxisY - upperY * zAxisX);
    if (upperOffset >= 0) {
      basisQuaternion(out, upperOffset, xAxisX, xAxisY, xAxisZ, -upperX, -upperY, -upperZ, zAxisX, zAxisY, zAxisZ);
    }
    basisQuaternion(out, lowerOffset, xAxisX, xAxisY, xAxisZ, -lowerX, -lowerY, -lowerZ, -(xAxisY * lowerZ - xAxisZ * lowerY), -(xAxisZ * lowerX - xAxisX * lowerZ), -(xAxisX * lowerY - xAxisY * lowerX));
  }
  hip(side) {
    const value4 = this.d;
    this.joint(thighBones[side], hipsBone, (side ? -1 : 1) * value4.hipHalf, -value4.hipDrop, 0);
  }
  legPose(side, pose) {
    const sign = side ? -1 : 1;
    const channel = legChannelOffsets[side];
    const thigh = thighBones[side];
    const {
      G: value4,
      P: value5,
      d: value6,
      t: value7,
      v: value8
    } = this;
    const foot = this.foot[side];
    this.hip(side);
    copyQuaternion(value7, 0, value4, 0);
    appendRotation(value7, 0, -pose[channel + thighPitch] * toRadians, 0, sign * pose[channel + thighSpread] * toRadians);
    rotateLocalY(value7, 0, sign * pose[channel + thighTwist] * toRadians);
    rotateVector(value8, 0, value7, 0, 0, -value6.thigh, 0);
    rotateVector(value8, 3, value7, 0, 0, 0, 1);
    foot.px = value8[3];
    foot.py = value8[4];
    foot.pz = value8[5];
    foot.x = value5[thigh * 3] + value8[0];
    foot.y = value5[thigh * 3 + 1] + value8[1];
    foot.z = value5[thigh * 3 + 2] + value8[2];
    rotateLocalX(value7, 0, pose[channel + kneeBend] * toRadians);
    rotateVector(value8, 0, value7, 0, 0, -value6.shin, 0);
    foot.x += value8[0];
    foot.y += value8[1];
    foot.z += value8[2];
    rotateLocalX(value7, 0, pose[channel + anklePitch] * toRadians);
    rotateLocalZ(value7, 0, sign * pose[channel + ankleRoll] * toRadians);
    copyQuaternion(foot.q, 0, value7, 0);
  }
  led = new Float64Array(12);
  ledAt = [-1, -1];
  pictures = 0;
  passes(side, constraintWeight) {
    const {
      G: value4,
      P: value5,
      d: value6,
      v: value7,
      led: history
    } = this;
    const foot = this.foot[side];
    const hip = thighBones[side] * 3;
    const value8 = side * 6;
    const value9 = foot.x - value5[hip];
    const value10 = foot.y - value5[hip + 1];
    const value11 = foot.z - value5[hip + 2];
    const distance = Math.sqrt(value9 * value9 + value10 * value10 + value11 * value11) || 1e-6;
    const minReach = legSnapScale * Math.sqrt(value6.thigh * value6.thigh + value6.shin * value6.shin - value6.thigh * value6.shin * kneeFlexionLimit);
    inverseRotateVector(value7, 0, value4, hipsBone * 4, value9 / distance, value10 / distance, value11 / distance);
    if (this.ledAt[side] !== this.pictures) {
      history.copyWithin(value8 + 3, value8, value8 + 3);
      if (this.ledAt[side] < 0 || this.dt < 0) {
        history.set([value7[0], value7[1], value7[2]], value8 + 3);
      }
      this.ledAt[side] = this.pictures;
    }
    if (this.dt > 1e-4 && constraintWeight > 0 && distance < minReach * 2) {
      const value12 = value8 + 3;
      const value13 = motionClamp(value7[0] * history[value12] + value7[1] * history[value12 + 1] + value7[2] * history[value12 + 2], -1, 1);
      const value14 = Math.acos(value13);
      const ratio = kneeBlendRate * this.dt / (1.001 - motionSmoothstep(minReach, minReach * 2, distance));
      if (value14 > ratio) {
        const value15 = motionSmoothstep(-.8, -1, value13) * .5;
        value7[1] -= .4 * value15;
        value7[2] -= .9 * value15;
        const value16 = value7[0] * history[value12] + value7[1] * history[value12 + 1] + value7[2] * history[value12 + 2];
        const value17 = value7[0] - value16 * history[value12];
        const value18 = value7[1] - value16 * history[value12 + 1];
        const value19 = value7[2] - value16 * history[value12 + 2];
        const ratio2 = Math.sin(ratio) / (Math.sqrt(value17 * value17 + value18 * value18 + value19 * value19) || 1);
        const cosine = Math.cos(ratio);
        const value20 = Math.max(distance, minReach) * constraintWeight + distance * (1 - constraintWeight);
        value7[0] = history[value12] * cosine + value17 * ratio2;
        value7[1] = history[value12 + 1] * cosine + value18 * ratio2;
        value7[2] = history[value12 + 2] * cosine + value19 * ratio2;
        history[value8] = value7[0];
        history[value8 + 1] = value7[1];
        history[value8 + 2] = value7[2];
        rotateVector(value7, 0, value4, hipsBone * 4, value7[0] * value20, value7[1] * value20, value7[2] * value20);
        foot.x = value5[hip] + value7[0];
        foot.y = value5[hip + 1] + value7[1];
        foot.z = value5[hip + 2] + value7[2];
        return;
      }
    }
    history[value8] = value7[0];
    history[value8 + 1] = value7[1];
    history[value8 + 2] = value7[2];
  }
  legSolve(side, constraintWeight) {
    const thigh = thighBones[side];
    const {
      G: value4,
      P: positions2,
      d: dims,
      t: value5
    } = this;
    const foot = this.foot[side];
    this.hip(side);
    this.passes(side, constraintWeight);
    const dx = foot.x - positions2[thigh * 3];
    const dz = foot.z - positions2[thigh * 3 + 2];
    let dy = foot.y - positions2[thigh * 3 + 1];
    if (constraintWeight > 0 && dy < 0) {
      const value6 = 1.2 * Math.sqrt(dims.thigh * dims.thigh + dims.shin * dims.shin - dims.thigh * dims.shin * kneeFlexionLimit);
      const magnitude = Math.sqrt(Math.max(0, value6 * value6 - dx * dx - dz * dz));
      const value7 = motionSmoothstep(.45, .7, (positions2[thigh * 3 + 1] - this.floor) / dims.hipsY);
      if (magnitude > 0 && value7 > 0) {
        dy -= (smoothMax(-dy, magnitude, .3 * value6) + dy) * value7;
        foot.y = positions2[thigh * 3 + 1] + dy;
      }
    }
    this.pole[0] = foot.px;
    this.pole[1] = foot.py;
    this.pole[2] = foot.pz;
    this.hinge(2 + side, hipsBone, dx, dy, dz);
    solveTwoBone(positions2[thigh * 3], positions2[thigh * 3 + 1], positions2[thigh * 3 + 2], foot.x, foot.y, foot.z, dims.thigh, dims.shin, this.pole[0], this.pole[1], this.pole[2], .975);
    if (liftElbowAbove(this.floor + this.shinR * .9)) {
      this.leant(2 + side, hipsBone);
    }
    this.bend(thigh, thigh + 1, -1);
    const ankleOffset = (thigh + 2) * 3;
    if (!this.tame(thigh, 2 + side, dims.thigh, dims.shin, constraintWeight <= 0)) {
      positions2[ankleOffset] = twoBoneSolution.wx;
      positions2[ankleOffset + 1] = twoBoneSolution.wy;
      positions2[ankleOffset + 2] = twoBoneSolution.wz;
    }
    this.shoe(side, constraintWeight);
  }
  shoe(side, constraintWeight) {
    const thigh = thighBones[side];
    const {
      G: value4,
      d: value5,
      t: value6
    } = this;
    const foot = this.foot[side];
    copyQuaternion(value4, (thigh + 2) * 4, foot.q, 0);
    if (constraintWeight > 0) {
      relativeQuaternion(value6, 0, value4, (thigh + 1) * 4, foot.q, 0);
      const value7 = 2 * Math.acos(Math.min(1, Math.abs(value6[3])));
      if (value7 > twistLimit) {
        const value8 = motionLerp(1, Math.sin(twistLimit * .5) / Math.sin(value7 * .5), constraintWeight);
        const value9 = value6[3] < 0 ? -1 : 1;
        writeQuaternion(value6, 0, value6[0] * value8 * value9, value6[1] * value8 * value9, value6[2] * value8 * value9, motionLerp(Math.abs(value6[3]), Math.cos(twistLimit * .5), constraintWeight));
        normalizeQuaternion(value6, 0);
        multiplyQuaternion(value4, (thigh + 2) * 4, value4, (thigh + 1) * 4, value6, 0);
        copyQuaternion(foot.q, 0, value4, (thigh + 2) * 4);
      }
    }
    this.joint(thigh + 3, thigh + 2, 0, -value5.toeDrop, value5.toeFwd);
    copyQuaternion(value4, (thigh + 3) * 4, foot.q, 0);
    rotateLocalX(value4, (thigh + 3) * 4, -this.toe[side]);
  }
  pair = new Float64Array(6);
  hinged(directions, minRad, maxRad, hintX, hintY, hintZ, lowerBoneWeight) {
    const hintDot = hintX * directions[0] + hintY * directions[1] + hintZ * directions[2];
    const axial = directions[0] * directions[3] + directions[1] * directions[4] + directions[2] * directions[5];
    let result2 = hintX + lowerBoneWeight * (directions[3] - axial * directions[0]) - (1 - lowerBoneWeight) * hintDot * directions[0];
    let result3 = hintY + lowerBoneWeight * (directions[4] - axial * directions[1]) - (1 - lowerBoneWeight) * hintDot * directions[1];
    let result4 = hintZ + lowerBoneWeight * (directions[5] - axial * directions[2]) - (1 - lowerBoneWeight) * hintDot * directions[2];
    let ratio = 1 / (Math.sqrt(result2 * result2 + result3 * result3 + result4 * result4) || 1);
    result2 *= ratio;
    result3 *= ratio;
    result4 *= ratio;
    const lateral = result2 * directions[3] + result3 * directions[4] + result4 * directions[5];
    const projectedLength = Math.sqrt(axial * axial + lateral * lateral);
    const angle = lateral < 0 && axial < 0 ? Math.PI : Math.atan2(lateral, axial);
    const clamped = -smoothMax(-smoothMax(angle, minRad, .08), -maxRad, .12);
    const axialDelta = projectedLength * Math.cos(clamped) - axial;
    const lateralDelta = projectedLength * Math.sin(clamped) - lateral;
    for (let index16 = 0; index16 < 3; index16++) {
      directions[3 + index16] += directions[index16] * axialDelta + (index16 === 0 ? result2 : index16 === 1 ? result3 : result4) * lateralDelta;
    }
    ratio = 1 / (Math.sqrt(directions[3] * directions[3] + directions[4] * directions[4] + directions[5] * directions[5]) || 1);
    directions[3] *= ratio;
    directions[4] *= ratio;
    directions[5] *= ratio;
  }
  heavy = new Float64Array(48);
  face = 0;
  known = [0, 0];
  swings = [false, false];
  swung(side, inSwing, verticalWeight, constraintWeight, dt, trail) {
    const {
      P: value4,
      d: value5,
      heavy: springs,
      was: prevPole,
      G: value6
    } = this;
    const foot = this.foot[side];
    const thigh = thighBones[side];
    const value7 = thigh * 3;
    const value8 = side * 24;
    const sine = Math.sin(this.face);
    const cosine = Math.cos(this.face);
    const ratio = 1 / value5.thigh;
    const ratio2 = 1 / value5.shin;
    let result2 = (value4[value7 + 3] - value4[value7]) * ratio;
    let result3 = (value4[value7 + 4] - value4[value7 + 1]) * ratio;
    let result4 = (value4[value7 + 5] - value4[value7 + 2]) * ratio;
    let result5 = (value4[value7 + 6] - value4[value7 + 3]) * ratio2;
    let result6 = (value4[value7 + 8] - value4[value7 + 5]) * ratio2;
    let result7 = (value4[value7 + 7] - value4[value7 + 4]) * ratio2;
    let result8 = result2 * cosine + result4 * sine;
    let result9 = result4 * cosine - result2 * sine;
    let result10 = result5 * cosine + result6 * sine;
    let result11 = result6 * cosine - result5 * sine;
    if (this.dt < 0) {
      this.known[side] = 0;
    }
    if (dt < 1e-4) {
      if (this.known[side] < 2 || inSwing <= 0) {
        return;
      }
    } else if (this.known[side] < 2 || inSwing <= 0) {
      const value9 = this.known[side] ? 1 / dt : 0;
      springs[value8 + 3] = (result8 - springs[value8]) * value9;
      springs[value8 + 4] = (result3 - springs[value8 + 1]) * value9;
      springs[value8 + 5] = (result9 - springs[value8 + 2]) * value9;
      springs[value8 + 15] = (result10 - springs[value8 + 12]) * value9;
      springs[value8 + 16] = (result7 - springs[value8 + 13]) * value9;
      springs[value8 + 17] = (result11 - springs[value8 + 14]) * value9;
      springs[value8] = result8;
      springs[value8 + 1] = result3;
      springs[value8 + 2] = result9;
      springs[value8 + 12] = result10;
      springs[value8 + 13] = result7;
      springs[value8 + 14] = result11;
      springs.fill(0, value8 + 6, value8 + 12);
      springs.fill(0, value8 + 18, value8 + 24);
      this.swings[side] = false;
      this.kept.copyWithin(32 + side * 8, 16 + side * 8, 24 + side * 8);
      this.known[side] = Math.min(2, this.known[side] + 1);
      trail[side * 2] = trail[side * 2 + 1] = 0;
      return;
    } else {
      if (!this.swings[side]) {
        for (let index16 = value8 + 3; index16 < value8 + 18; index16 += 12) {
          const magnitude = Math.sqrt(springs[index16] * springs[index16] + springs[index16 + 1] * springs[index16 + 1] + springs[index16 + 2] * springs[index16 + 2]);
          const value10 = magnitude > velocityLimit ? velocityLimit / magnitude : 1;
          springs[index16] *= value10;
          springs[index16 + 1] *= value10;
          springs[index16 + 2] *= value10;
        }
        this.swings[side] = true;
      }
      const value11 = 1 + massStiffnessBoost * (1 - verticalWeight);
      smoothPoseVector(springs, value8, result8, result3, result9, massSpring[0] * value11, massSpring[1] * value11, dt);
      smoothPoseVector(springs, value8 + 12, result10, result7, result11, massSpring[2] * value11, massSpring[3] * value11, dt);
      for (let index17 = value8 + 6; index17 < value8 + 24; index17 += 12) {
        const magnitude2 = Math.sqrt(springs[index17] * springs[index17] + springs[index17 + 1] * springs[index17 + 1] + springs[index17 + 2] * springs[index17 + 2]);
        if (magnitude2 > 1) {
          springs[index17] /= magnitude2;
          springs[index17 + 1] /= magnitude2;
          springs[index17 + 2] /= magnitude2;
        }
      }
    }
    if (Math.abs(springs[value8 + 6]) + Math.abs(springs[value8 + 7]) + Math.abs(springs[value8 + 8]) + Math.abs(springs[value8 + 18]) + Math.abs(springs[value8 + 19]) + Math.abs(springs[value8 + 20]) < 1e-4) {
      this.kept.copyWithin(32 + side * 8, 16 + side * 8, 24 + side * 8);
      return;
    }
    const value12 = result2 * twoBoneSolution.dx + result3 * twoBoneSolution.dy + result4 * twoBoneSolution.dz;
    const value13 = result2 * twoBoneSolution.ux + result3 * twoBoneSolution.uy + result4 * twoBoneSolution.uz;
    const value14 = twoBoneSolution.dx * value13 - twoBoneSolution.ux * value12;
    const value15 = twoBoneSolution.dy * value13 - twoBoneSolution.uy * value12;
    const value16 = twoBoneSolution.dz * value13 - twoBoneSolution.uz * value12;
    const value17 = vectorLength(springs[value8 + 6], springs[value8 + 7], springs[value8 + 8]);
    const value18 = vectorLength(springs[value8 + 18], springs[value8 + 19], springs[value8 + 20]);
    result8 += springs[value8 + 6] * value17;
    result3 += springs[value8 + 7] * value17;
    result9 += springs[value8 + 8] * value17;
    result10 += springs[value8 + 18] * value18;
    result7 += springs[value8 + 19] * value18;
    result11 += springs[value8 + 20] * value18;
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
    this.hinged(pair, .32, 2.55, value14, value15, value16, 0);
    result5 = pair[3];
    result7 = pair[4];
    result6 = pair[5];
    twoBoneSolution.ex = value4[value7] + result2 * value5.thigh;
    twoBoneSolution.ey = value4[value7 + 1] + result3 * value5.thigh;
    twoBoneSolution.ez = value4[value7 + 2] + result4 * value5.thigh;
    twoBoneSolution.wx = twoBoneSolution.ex + result5 * value5.shin;
    twoBoneSolution.wy = twoBoneSolution.ey + result7 * value5.shin;
    twoBoneSolution.wz = twoBoneSolution.ez + result6 * value5.shin;
    const value19 = twoBoneSolution.wx - foot.x;
    const value20 = twoBoneSolution.wz - foot.z;
    trail[side * 2] = value19 * cosine + value20 * sine;
    trail[side * 2 + 1] = value20 * cosine - value19 * sine;
    let result12 = result2 * value5.thigh + result5 * value5.shin;
    let result13 = result3 * value5.thigh + result7 * value5.shin;
    let result14 = result4 * value5.thigh + result6 * value5.shin;
    ratio3 = 1 / Math.sqrt(result12 * result12 + result13 * result13 + result14 * result14);
    result12 *= ratio3;
    result13 *= ratio3;
    result14 *= ratio3;
    let result15 = result2 - result5;
    let result16 = result3 - result7;
    let result17 = result4 - result6;
    const value21 = result15 * result12 + result16 * result13 + result17 * result14;
    result15 -= value21 * result12;
    result16 -= value21 * result13;
    result17 -= value21 * result14;
    ratio3 = 1 / (Math.sqrt(result15 * result15 + result16 * result16 + result17 * result17) || 1);
    twoBoneSolution.ux = result15 * ratio3;
    twoBoneSolution.uy = result16 * ratio3;
    twoBoneSolution.uz = result17 * ratio3;
    if (verticalWeight < 1) {
      solveTwoBone(value4[value7], value4[value7 + 1], value4[value7 + 2], twoBoneSolution.wx, motionLerp(foot.y, twoBoneSolution.wy, verticalWeight), twoBoneSolution.wz, value5.thigh, value5.shin, twoBoneSolution.ux, twoBoneSolution.uy, twoBoneSolution.uz, .975);
    }
    inverseRotateVector(prevPole, (2 + side) * 3, value6, hipsBone * 4, twoBoneSolution.ux, twoBoneSolution.uy, twoBoneSolution.uz);
    this.bend(thigh, thigh + 1, -1);
    if (!this.tame(thigh, 4 + side, value5.thigh, value5.shin, false)) {
      value4[value7 + 6] = twoBoneSolution.wx;
      value4[value7 + 7] = twoBoneSolution.wy;
      value4[value7 + 8] = twoBoneSolution.wz;
    }
    foot.x = value4[value7 + 6];
    foot.y = value4[value7 + 7];
    foot.z = value4[value7 + 8];
    foot.px = twoBoneSolution.ux;
    foot.py = twoBoneSolution.uy;
    foot.pz = twoBoneSolution.uz;
    for (let index18 = 0; index18 < 2; index18++) {
      copyQuaternion(this.kept, ((2 + side) * 2 + index18) * 4, this.kept, ((4 + side) * 2 + index18) * 4);
    }
    this.shoe(side, constraintWeight);
  }
  footOn(side, groundX, groundY, groundZ, yawRad, pitchRad, rollRad, foot, weight) {
    const value4 = this.d;
    const value5 = this.t;
    let lift;
    let advance;
    const sine = Math.sin(pitchRad);
    const cosine = Math.cos(pitchRad);
    if (pitchRad >= 0) {
      lift = value4.ankleH - value4.toeDrop + value4.toeDrop * cosine + value4.toeFwd * sine;
      advance = value4.toeFwd + value4.toeDrop * sine - value4.toeFwd * cosine;
    } else {
      lift = value4.ankleH * cosine - this.heelBack * sine;
      advance = -this.heelBack + value4.ankleH * sine + this.heelBack * cosine;
    }
    const sine2 = Math.sin(yawRad);
    const cosine2 = Math.cos(yawRad);
    writeQuaternion(value5, 0, 0, 0, 0, 1);
    rotateLocalY(value5, 0, yawRad);
    rotateLocalX(value5, 0, pitchRad);
    rotateLocalZ(value5, 0, (side ? -1 : 1) * rollRad);
    if (weight >= 1) {
      foot.x = groundX + sine2 * advance;
      foot.y = groundY + lift;
      foot.z = groundZ + cosine2 * advance;
      copyQuaternion(foot.q, 0, value5, 0);
    } else {
      foot.x = motionLerp(foot.x, groundX + sine2 * advance, weight);
      foot.y = motionLerp(foot.y, groundY + lift, weight);
      foot.z = motionLerp(foot.z, groundZ + cosine2 * advance, weight);
      blendQuaternion(foot.q, 0, foot.q, 0, value5, 0, weight);
    }
  }
  edge(side, foot) {
    const {
      P: value4,
      d: value5,
      v: value6,
      t: value7
    } = this;
    const value8 = thighBones[side] * 3;
    solveTwoBone(value4[value8], value4[value8 + 1], value4[value8 + 2], foot.x, foot.y, foot.z, value5.thigh, value5.shin, foot.px, foot.py, foot.pz, .975);
    inverseRotateVector(value6, 0, foot.q, 0, twoBoneSolution.ex - twoBoneSolution.wx, twoBoneSolution.ey - twoBoneSolution.wy, twoBoneSolution.ez - twoBoneSolution.wz);
    const horizontal = Math.sqrt(value6[0] * value6[0] + value6[2] * value6[2]);
    const excessAngle = Math.atan2(horizontal, value6[1]) - .72;
    if (excessAngle <= 0) {
      return false;
    }
    const halfAngle = Math.min(excessAngle * .9, .8) * .5;
    const ratio = Math.sin(halfAngle) / (horizontal || 1);
    writeQuaternion(value7, 0, value6[2] * ratio, 0, -value6[0] * ratio, Math.cos(halfAngle));
    const pivotX = (value6[0] > 0 ? .17 : -.17) * value5.footLen;
    const pivotZ = value6[2] > 0 ? value5.toeFwd : -this.heelBack;
    rotateVector(value6, 0, foot.q, 0, pivotX, -value5.ankleH, pivotZ);
    multiplyQuaternion(foot.q, 0, foot.q, 0, value7, 0);
    rotateVector(value6, 3, foot.q, 0, pivotX, -value5.ankleH, pivotZ);
    foot.x += value6[0] - value6[3];
    foot.z += value6[2] - value6[5];
    return true;
  }
  sole(foot, floorY, checkEdges = false) {
    const value4 = this.d;
    const value5 = this.v;
    let lowestY = 1 / 0;
    for (let index16 = checkEdges ? 0 : 1; index16 < 3; index16 += checkEdges ? 2 : 3) {
      const value6 = checkEdges ? (index16 - 1) * value4.footLen * .17 : 0;
      rotateVector(value5, 0, foot.q, 0, value6, -value4.ankleH, -this.heelBack);
      rotateVector(value5, 3, foot.q, 0, value6, -value4.ankleH, value4.toeFwd);
      lowestY = Math.min(lowestY, value5[1], value5[4]);
    }
    return floorY - (foot.y + lowestY);
  }
  toeJoint(foot, floorY) {
    const value4 = this.d;
    const value5 = this.v;
    const height = value4.ankleH - value4.toeDrop;
    const length = value4.footLen * .25;
    rotateVector(value5, 0, foot.q, 0, 0, -value4.toeDrop, value4.toeFwd);
    const jointY = value5[1];
    rotateVector(value5, 0, foot.q, 0, 0, 1, 0);
    rotateVector(value5, 3, foot.q, 0, 0, 0, 1);
    const vertical = height * value5[1] - length * value5[4];
    const forward = length * value5[1] + height * value5[4];
    value5[0] = foot.y + jointY - floorY;
    value5[1] = Math.atan2(vertical, forward);
    value5[2] = Math.sqrt(vertical * vertical + forward * forward) + 1e-6;
  }
  tiptoe(foot, floorY) {
    const value4 = this.v;
    this.toeJoint(foot, floorY);
    return value4[1] - Math.asin(motionUnit(value4[0] / value4[2]));
  }
  surface(side, floorY) {
    const foot = this.foot[side];
    const value4 = this.v;
    const penetration2 = this.sole(foot, floorY);
    this.toeJoint(foot, floorY);
    if (penetration2 < .002 && value4[2] * Math.sin(value4[1] - this.toe[side]) - value4[0] < .002) {
      return false;
    }
    if (penetration2 > 0) {
      foot.y += penetration2;
    }
    this.toe[side] = motionClamp(this.tiptoe(foot, floorY), this.toe[side], 1.15);
    this.clearToe(foot, this.toe[side], floorY);
    return true;
  }
  clearToe(foot, toeRad, floorY) {
    const value4 = this.v;
    this.toeJoint(foot, floorY);
    const gap = value4[0] - value4[2] * Math.sin(value4[1] - toeRad);
    if (gap < 0) {
      foot.y -= gap;
    }
  }
  clear(points, offset, radius, includeLegs) {
    const {
      P: positions2,
      G: rotations2,
      v: vectors,
      egg: ellipsoids
    } = this;
    for (let index16 = 0; index16 < 4; index16++) {
      const value4 = index16 < 3 ? index16 : headBone;
      const value5 = index16 * 5;
      const value6 = ellipsoids[value5 + 2] + radius;
      const value7 = ellipsoids[value5 + 3] + radius;
      const value8 = ellipsoids[value5 + 4] + radius;
      const value9 = points[offset] - positions2[value4 * 3];
      const value10 = points[offset + 1] - positions2[value4 * 3 + 1];
      const value11 = points[offset + 2] - positions2[value4 * 3 + 2];
      if (value9 * value9 + value10 * value10 + value11 * value11 > .6) {
        continue;
      }
      inverseRotateVector(vectors, 0, rotations2, value4 * 4, value9, value10, value11);
      const ratio = vectors[0] / value6;
      const ratio2 = (vectors[1] - ellipsoids[value5]) / value7;
      const ratio3 = (vectors[2] - ellipsoids[value5 + 1]) / value8;
      const magnitude = Math.sqrt(ratio * ratio + ratio2 * ratio2 + ratio3 * ratio3);
      if (magnitude >= 1 + collisionMargin) {
        continue;
      }
      const ratio4 = smoothMax(magnitude, 1, collisionMargin) / Math.max(magnitude, .05);
      rotateVector(vectors, 3, rotations2, value4 * 4, vectors[0] * ratio4, ellipsoids[value5] + (vectors[1] - ellipsoids[value5]) * ratio4, ellipsoids[value5 + 1] + (vectors[2] - ellipsoids[value5 + 1]) * ratio4);
      points[offset] = positions2[value4 * 3] + vectors[3];
      points[offset + 1] = positions2[value4 * 3 + 1] + vectors[4];
      points[offset + 2] = positions2[value4 * 3 + 2] + vectors[5];
    }
    if (includeLegs) {
      for (let index17 = 0; index17 < 4; index17++) {
        const value12 = (thighBones[index17 & 1] + (index17 >> 1)) * 3;
        const value13 = value12 + 3;
        const value14 = (index17 > 1 ? this.shinR : this.thighR) + radius;
        const value15 = positions2[value13] - positions2[value12];
        const value16 = positions2[value13 + 1] - positions2[value12 + 1];
        const value17 = positions2[value13 + 2] - positions2[value12 + 2];
        const value18 = motionUnit(((points[offset] - positions2[value12]) * value15 + (points[offset + 1] - positions2[value12 + 1]) * value16 + (points[offset + 2] - positions2[value12 + 2]) * value17) / (value15 * value15 + value16 * value16 + value17 * value17));
        const value19 = points[offset] - positions2[value12] - value15 * value18;
        const value20 = points[offset + 1] - positions2[value12 + 1] - value16 * value18;
        const value21 = points[offset + 2] - positions2[value12 + 2] - value17 * value18;
        const magnitude2 = Math.sqrt(value19 * value19 + value20 * value20 + value21 * value21);
        if (magnitude2 >= value14 + .03) {
          continue;
        }
        const value22 = smoothMax(magnitude2, value14, .03);
        const value23 = value22 / Math.max(magnitude2, .01) - 1;
        const ratio5 = 1 / Math.sqrt(value15 * value15 + value16 * value16 + value17 * value17);
        const value24 = value17 * ratio5;
        const value25 = 1 - value24 * value24;
        const ratio6 = 1 / Math.sqrt(Math.max(value25, .001));
        const value26 = -value15 * ratio5 * value24 * ratio6;
        const value27 = -value16 * ratio5 * value24 * ratio6;
        const value28 = (1 - value24 * value24) * ratio6;
        const value29 = value19 * value26 + value20 * value27 + value21 * value28;
        const maxValue = Math.max(0, magnitude2 * magnitude2 - value29 * value29);
        const value30 = ((value29 > -.03 ? 1 : -1) * Math.sqrt(Math.max(0, value22 * value22 - maxValue)) - value29) * value25 * value25;
        const value31 = 1 - value25 * value25;
        points[offset] += value19 * value23 * value31 + value26 * value30;
        points[offset + 1] += value20 * value23 * value31 + value27 * value30;
        points[offset + 2] += value21 * value23 * value31 + value28 * value30;
      }
    }
  }
  clearHand(side) {
    const hand = this.hand[side];
    const {
      h2: point,
      d: value4
    } = this;
    rotateVector(point, 0, hand.q, 0, 0, -value4.palm * .8, 0);
    const value5 = hand.x + point[0];
    const value6 = hand.y + point[1];
    const value7 = hand.z + point[2];
    point[0] = value5;
    point[1] = value6;
    point[2] = value7;
    this.clear(point, 0, value4.H * .011, false);
    hand.x += point[0] - value5;
    hand.y += point[1] - value6;
    hand.z += point[2] - value7;
  }
  apply() {
    const {
      rig,
      G: rotations2,
      P: positions2,
      l: localQuat
    } = this;
    const bones = rig.list;
    bones[0].position.set(positions2[0], positions2[1], positions2[2]);
    bones[0].quaternion.set(rotations2[0], rotations2[1], rotations2[2], rotations2[3]);
    for (let index16 = 1; index16 < jointCount; index16++) {
      relativeQuaternion(localQuat, 0, rotations2, boneParentIndices[index16] * 4, rotations2, index16 * 4);
      bones[index16].quaternion.set(localQuat[0], localQuat[1], localQuat[2], localQuat[3]);
    }
  }
}

export { PoseSolver, newLimbTarget }
