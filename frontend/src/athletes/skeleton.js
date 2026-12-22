// Bone indices, mirrored hands, bind pose and helper joint rotations. See issues 073.

import { applyBindPose, boneIndex, boneOrder, resetRig } from './rig.js'
import { Bone, Matrix4, Quaternion, Skeleton, Vector3 } from 'three'
import { smoothBodyStep } from './fields.js'

const athleteBoneIndex = boneIndex;
const helperBoneIndex = {
  shoL: 25,
  elbL: 26,
  twiL: 27,
  fi2L: 28,
  hipL: 29,
  kneL: 30,
  shoR: 31,
  elbR: 32,
  twiR: 33,
  fi2R: 34,
  hipR: 35,
  kneR: 36,
  girL: 37,
  girR: 38,
  sprL: 39,
  sprR: 40
};
const firstFingerBone = 41;
const bonesPerHand = 14;
const baseSkinBoneCount = firstFingerBone + bonesPerHand * 2;
const mirroredBones = [];
for (const item20 of boneOrder) {
  mirroredBones[athleteBoneIndex[item20]] = item20.endsWith("L") ? athleteBoneIndex[item20.slice(0, -1) + "R"] : item20.endsWith("R") ? athleteBoneIndex[item20.slice(0, -1) + "L"] : athleteBoneIndex[item20];
}
for (const item21 of ["sho", "elb", "twi", "fi2", "hip", "kne", "gir", "spr"]) {
  mirroredBones[helperBoneIndex[`${item21}L`]] = helperBoneIndex[`${item21}R`];
  mirroredBones[helperBoneIndex[`${item21}R`]] = helperBoneIndex[`${item21}L`];
}
for (let index14 = 0; index14 < bonesPerHand; index14++) {
  mirroredBones[firstFingerBone + index14] = firstFingerBone + bonesPerHand + index14;
  mirroredBones[firstFingerBone + bonesPerHand + index14] = firstFingerBone + index14;
}
const mirrorBoneIndex = bone => mirroredBones[bone] ?? bone;
const fingerSpreadOffsets = [-.2, -.045, .12, .29];
const fingerCurlOffsets = [-.24, -.08, .1, .27];
// Extend the 25 rig bones with 16 helpers and 14 joints per hand, reflecting right-hand offsets in X and recording root-relative bind matrices before finish inverts them and restores the rest pose.
class AthleteSkinSkeleton {
  constructor(rig, handPose) {
    this.rig = rig;
    this.hand = handPose;
    this.bones = rig.list.slice();
    const dimensions = rig.dims;
    const rigBones = rig.bones;
    const appendBone = (name, group, z) => {
      const bone2 = new Bone();
      bone2.name = name;
      bone2.position.copy(z);
      group.add(bone2);
      this.bones.push(bone2);
    };
    for (const item26 of ["L", "R"]) {
      appendBone(`sho${item26}`, rigBones[`clav${item26}`], rigBones[`arm${item26}`].position);
      appendBone(`elb${item26}`, rigBones[`arm${item26}`], rigBones[`fore${item26}`].position);
      appendBone(`twi${item26}`, rigBones[`fore${item26}`], new Vector3(0, -dimensions.foreArm * .62, 0));
      appendBone(`fi2${item26}`, rigBones[`fing${item26}`], new Vector3(0, -dimensions.fingers * .42, 0));
      appendBone(`hip${item26}`, rigBones.hips, rigBones[`thigh${item26}`].position);
      appendBone(`kne${item26}`, rigBones[`thigh${item26}`], rigBones[`shin${item26}`].position);
    }
    for (const item27 of ["L", "R"]) {
      appendBone(`gir${item27}`, rigBones[`clav${item27}`], rigBones[`arm${item27}`].position);
    }
    for (const item28 of ["L", "R"]) {
      appendBone(`spr${item28}`, rigBones[`shin${item28}`], rigBones[`foot${item28}`].position);
    }
    for (const item29 of ["L", "R"]) {
      for (const joint of handPose.joints) {
        let rigBone = rigBones[`hand${item29}`];
        let vector3 = new Vector3(0, -dimensions.upperArm - dimensions.foreArm, 0);
        for (const item30 of joint) {
          const vector32 = new Vector3(...item30);
          appendBone(`joint${item29}`, rigBone, vector32.clone().sub(vector3).multiply(new Vector3(item29 === "L" ? 1 : -1, 1, 1)));
          rigBone = this.bones[this.bones.length - 1];
          vector3 = vector32;
        }
      }
    }
    applyBindPose(rig);
    this.drive();
    rig.root.updateMatrixWorld(true);
    const worldToRoot = rig.root.matrixWorld.clone().invert();
    for (const bone of this.bones) {
      this.bind.push(worldToRoot.clone().multiply(bone.matrixWorld));
    }
  }
  bones;
  bind = [];
  skeleton = null;
  add(name, parentIndex, bindPoint) {
    const parentBind = this.bind[parentIndex];
    return this.free(name, parentIndex, new Vector3(bindPoint[0], bindPoint[1], bindPoint[2]).applyMatrix4(parentBind.clone().invert()), parentBind);
  }
  loose(name) {
    return this.free(name, -1, new Vector3(), new Matrix4());
  }
  free(name, parentIndex, localPosition, parentBind) {
    const bone = new Bone();
    bone.name = name;
    bone.position.copy(localPosition);
    bone.updateMatrix();
    bone.matrixAutoUpdate = false;
    (parentIndex < 0 ? this.rig.root : this.bones[parentIndex]).add(bone);
    this.bones.push(bone);
    this.bind.push(parentBind.clone().multiply(bone.matrix));
    return this.bones.length - 1;
  }
  finish() {
    this.skeleton = new Skeleton(this.bones, this.bind.map(item26 => item26.clone().invert()));
    resetRig(this.rig);
    this.drive();
    this.rig.root.updateMatrixWorld(true);
    return this.skeleton;
  }
  drive() {
    const bones = this.bones;
    setHelperHalfRotation(bones[athleteBoneIndex.armL].quaternion, -.5, .5, .7, bones[helperBoneIndex.shoL].quaternion);
    setHelperHalfRotation(bones[athleteBoneIndex.armR].quaternion, -.5, -.5, .7, bones[helperBoneIndex.shoR].quaternion);
    setHelperHalfRotation(bones[athleteBoneIndex.thighL].quaternion, -.42, 0, .9, bones[helperBoneIndex.hipL].quaternion);
    setHelperHalfRotation(bones[athleteBoneIndex.thighR].quaternion, -.42, 0, .9, bones[helperBoneIndex.hipR].quaternion);
    const dimensions = this.rig.dims;
    for (const item26 of [0, 1]) {
      const bone = bones[item26 ? athleteBoneIndex.armR : athleteBoneIndex.armL];
      const point = bone.quaternion;
      const value4 = 1 - 2 * (point.x * point.x + point.z * point.z);
      const value5 = smoothBodyStep(.69, .95, value4);
      const value6 = smoothBodyStep(.2, -.8, value4);
      const value7 = bone.position.x + (item26 ? 1 : -1) * .004 * (value5 + value6) * dimensions.H;
      const value8 = bone.position.y + .01 * value6 * dimensions.H;
      bones[item26 ? helperBoneIndex.shoR : helperBoneIndex.shoL].position.set(value7, value8 - .0185 * value5 * dimensions.H, bone.position.z);
      bones[item26 ? helperBoneIndex.girR : helperBoneIndex.girL].position.set(value7, value8 - .0097 * value5 * dimensions.H, bone.position.z);
      const bone2 = bones[item26 ? athleteBoneIndex.foreR : athleteBoneIndex.foreL];
      const bone3 = bones[item26 ? helperBoneIndex.elbR : helperBoneIndex.elbL];
      setHelperHalfRotation(bone2.quaternion, -.5, 0, .7, bone3.quaternion);
      const minValue = Math.min(1, Math.abs(bone3.quaternion.x) * 1.5);
      bone3.position.set(0, -dimensions.upperArm - minValue * dimensions.upperArm * .02, -minValue * dimensions.upperArm * .05);
      const bone4 = bones[item26 ? athleteBoneIndex.shinR : athleteBoneIndex.shinL];
      const bone5 = bones[item26 ? helperBoneIndex.kneR : helperBoneIndex.kneL];
      setHelperHalfRotation(bone4.quaternion, .5, 0, .7, bone5.quaternion);
      const minValue2 = Math.min(1, Math.abs(bone5.quaternion.x) * 1.5);
      bone5.position.set(0, -dimensions.thigh + minValue2 * dimensions.thigh * .015, minValue2 * dimensions.thigh * .045);
      const point2 = bones[item26 ? athleteBoneIndex.footR : athleteBoneIndex.footL].quaternion;
      const value9 = -.85 * Math.max(0, Math.atan2(point2.x, Math.abs(point2.w)) * (point2.w < 0 ? -1 : 1));
      bones[item26 ? helperBoneIndex.sprR : helperBoneIndex.sprL].quaternion.copy(point2).multiply(fingerRotationScratch.set(Math.sin(value9), 0, 0, Math.cos(value9)));
      const point3 = bones[item26 ? athleteBoneIndex.handR : athleteBoneIndex.handL].quaternion;
      const target = bones[item26 ? helperBoneIndex.twiR : helperBoneIndex.twiL].quaternion;
      const value10 = Math.sqrt(point3.y * point3.y + point3.w * point3.w) || 1;
      const value11 = point3.y / value10 * (point3.w < 0 ? -1 : 1);
      const ratio = Math.abs(point3.w) / value10;
      const value12 = Math.sqrt(value11 * value11 + (ratio + 1) * (ratio + 1)) || 1;
      target.set(0, value11 / value12, 0, (ratio + 1) / value12);
      const point4 = bones[item26 ? athleteBoneIndex.fingR : athleteBoneIndex.fingL].quaternion;
      const target2 = bones[item26 ? helperBoneIndex.fi2R : helperBoneIndex.fi2L].quaternion;
      const value13 = 2 * Math.atan2(point4.w < 0 ? -point4.z : point4.z, Math.abs(point4.w));
      const value14 = value13 * .425;
      target2.set(0, 0, Math.sin(value14), Math.cos(value14));
      this.close(item26, item26 ? value13 : -value13, bones[item26 ? athleteBoneIndex.thumbR : athleteBoneIndex.thumbL].quaternion);
    }
  }
  close(sideIndex, curlRadians, thumbRotation) {
    const bones = this.bones;
    const firstJoint = firstFingerBone + sideIndex * bonesPerHand;
    const curlSign = sideIndex ? 1 : -1;
    const clampedCurl = Math.max(-.35, curlRadians);
    const curlVariation = Math.max(0, Math.min(1, clampedCurl / .5)) * smoothBodyStep(1.45, .75, clampedCurl);
    const fistBlend = smoothBodyStep(.6, 1.3, clampedCurl);
    const spread = smoothBodyStep(.05, .42, -2 * Math.atan2(thumbRotation.x, thumbRotation.w)) * (1 - fistBlend);
    for (let index16 = 0; index16 < 4; index16++) {
      const value4 = clampedCurl * (1 + fingerCurlOffsets[index16] * curlVariation);
      const value5 = smoothBodyStep(.5, 1.4, value4);
      const value6 = firstJoint + index16 * 3;
      const ratio = curlSign * value4 * (.62 + .42 * value5) / 2;
      const sine = Math.sin(ratio);
      const cosine = Math.cos(ratio);
      const ratio2 = fingerSpreadOffsets[index16] * spread / 2;
      const sine2 = Math.sin(ratio2);
      const cosine2 = Math.cos(ratio2);
      bones[value6].quaternion.set(sine2 * cosine, -sine2 * sine, cosine2 * sine, cosine2 * cosine);
      const ratio3 = curlSign * value4 * (.8 + .54 * value5) / 2;
      const ratio4 = curlSign * value4 * (.46 + .34 * value5) / 2;
      bones[value6 + 1].quaternion.set(0, 0, Math.sin(ratio3), Math.cos(ratio3));
      bones[value6 + 2].quaternion.set(0, 0, Math.sin(ratio4), Math.cos(ratio4));
    }
    const [closedThumbBase, closedThumbTip] = this.hand.shut;
    const thumbBaseRotation = bones[firstJoint + 12].quaternion.copy(thumbRotation);
    const thumbTipRotation = bones[firstJoint + 13].quaternion.set(0, 0, 0, 1);
    if (fistBlend > 0) {
      fingerRotationScratch.set(closedThumbBase.x, -curlSign * closedThumbBase.y, -curlSign * closedThumbBase.z, closedThumbBase.w);
      thumbBaseRotation.slerp(fingerRotationScratch, fistBlend);
      fingerRotationScratch.set(closedThumbTip.x, -curlSign * closedThumbTip.y, -curlSign * closedThumbTip.z, closedThumbTip.w);
      thumbTipRotation.slerp(fingerRotationScratch, fistBlend);
    }
  }
}
const fingerRotationScratch = new Quaternion();
// Choose the quaternion sign using the joint's X, Z and W reference components, then normalize the sum with identity to give the helper half the selected rotation.
function setHelperHalfRotation(rotation, referenceX, referenceZ, referenceW, target) {
  const sign = rotation.x * referenceX + rotation.z * referenceZ + rotation.w * referenceW < 0 ? -1 : 1;
  const sumW = rotation.w * sign + 1;
  const inverseLength = 1 / (Math.sqrt(rotation.x * rotation.x + rotation.y * rotation.y + rotation.z * rotation.z + sumW * sumW) || 1);
  target.set(rotation.x * sign * inverseLength, rotation.y * sign * inverseLength, rotation.z * sign * inverseLength, sumW * inverseLength);
}

export { AthleteSkinSkeleton, athleteBoneIndex, baseSkinBoneCount, bonesPerHand, firstFingerBone, helperBoneIndex, mirrorBoneIndex }
