// Joint hierarchy and rest transforms in metres. See issues 073.

import { measureAthlete } from '../match/state.js'
import { Bone, Group, MathUtils, Vector3 } from 'three'
import { ballRadius } from '../catalog/rules.js'

const boneOrder = ["hips", "spine", "chest", "neck", "head", "clavL", "armL", "foreL", "handL", "fingL", "thumbL", "clavR", "armR", "foreR", "handR", "fingR", "thumbR", "thighL", "shinL", "footL", "toeL", "thighR", "shinR", "footR", "toeR"];
const boneParents = {
  hips: null,
  spine: "hips",
  chest: "spine",
  neck: "chest",
  head: "neck",
  clavL: "chest",
  armL: "clavL",
  foreL: "armL",
  handL: "foreL",
  fingL: "handL",
  thumbL: "handL",
  clavR: "chest",
  armR: "clavR",
  foreR: "armR",
  handR: "foreR",
  fingR: "handR",
  thumbR: "handR",
  thighL: "hips",
  shinL: "thighL",
  footL: "shinL",
  toeL: "footL",
  thighR: "hips",
  shinR: "thighR",
  footR: "shinR",
  toeR: "footR"
};
const boneIndex = Object.fromEntries(boneOrder.map((item, index) => [item, index]));
function restOffsets(dimensions) {
  const apply = value3 => ({
    clav: [value3 * dimensions.clavX, dimensions.clavY, dimensions.clavZ],
    arm: [value3 * dimensions.clavLen, 0, 0],
    fore: [0, -dimensions.upperArm, 0],
    hand: [0, -dimensions.foreArm, 0],
    fing: [0, -dimensions.palm, 0],
    thumb: [-value3 * dimensions.palm * .1, -dimensions.palm * .35, dimensions.palm * .45],
    thigh: [value3 * dimensions.hipHalf, -dimensions.hipDrop, 0],
    shin: [0, -dimensions.thigh, 0],
    foot: [0, -dimensions.shin, 0],
    toe: [0, -dimensions.toeDrop, dimensions.toeFwd]
  });
  const value = apply(1);
  const value2 = apply(-1);
  return {
    hips: [0, dimensions.hipsY, 0],
    spine: [0, dimensions.spine, 0],
    chest: [0, dimensions.chest, 0],
    neck: [0, dimensions.neck, 0],
    head: [0, dimensions.head, 0],
    clavL: value.clav,
    armL: value.arm,
    foreL: value.fore,
    handL: value.hand,
    fingL: value.fing,
    thumbL: value.thumb,
    clavR: value2.clav,
    armR: value2.arm,
    foreR: value2.fore,
    handR: value2.hand,
    fingR: value2.fing,
    thumbR: value2.thumb,
    thighL: value.thigh,
    shinL: value.shin,
    footL: value.foot,
    toeL: value.toe,
    thighR: value2.thigh,
    shinR: value2.shin,
    footR: value2.foot,
    toeR: value2.toe
  };
}
function createAthleteRig(bodyOrDimensions) {
  const dims = "hipsY" in bodyOrDimensions ? bodyOrDimensions : measureAthlete(bodyOrDimensions);
  const value = restOffsets(dims);
  const root = new Group();
  root.name = "athlete";
  const bones = {};
  const rest = {};
  const list = [];
  for (const item of boneOrder) {
    const bone = new Bone();
    bone.name = item;
    bone.position.fromArray(value[item]);
    rest[item] = bone.position.clone();
    bones[item] = bone;
    list.push(bone);
  }
  for (const item2 of boneOrder) {
    const boneParent = boneParents[item2];
    (boneParent ? bones[boneParent] : root).add(bones[item2]);
  }
  root.updateMatrixWorld(true);
  return {
    dims,
    root,
    bones,
    list,
    rest
  };
}
function resetRig(rig) {
  for (const item of boneOrder) {
    rig.bones[item].position.copy(rig.rest[item]);
    rig.bones[item].quaternion.identity();
    rig.bones[item].scale.set(1, 1, 1);
  }
}
const bindArmAngle = MathUtils.degToRad(48);
const bindLegAngle = MathUtils.degToRad(6);
function applyBindPose(rig) {
  resetRig(rig);
  rig.bones.armL.rotation.z = bindArmAngle;
  rig.bones.armR.rotation.z = -bindArmAngle;
  rig.bones.thighL.rotation.z = bindLegAngle;
  rig.bones.thighR.rotation.z = -bindLegAngle;
  rig.bones.footL.rotation.z = -bindLegAngle;
  rig.bones.footR.rotation.z = bindLegAngle;
  rig.root.updateMatrixWorld(true);
}
function palmBallOffset(dimensions, side, result = new Vector3()) {
  return result.set(-side * (ballRadius + dimensions.palm * .22), -dimensions.palm * 1.05, dimensions.palm * .1);
}
const hipsBone = 0;
const spineBone = 1;
const chestBone = 2;
const neckBone = 3;

export { applyBindPose, bindArmAngle, bindLegAngle, boneIndex, boneOrder, boneParents, chestBone, createAthleteRig, hipsBone, neckBone, palmBallOffset, resetRig, spineBone }
