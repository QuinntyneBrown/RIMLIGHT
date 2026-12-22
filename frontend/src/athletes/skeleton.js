// Skeleton transforms and mesh construction. See issues 073.

import { Bone, BufferAttribute, BufferGeometry, CatmullRomCurve3, Matrix4, Quaternion, Skeleton, Vector3 } from 'three'
import { applyBindPose, bindArmAngle, bindLegAngle, resetRig } from './rig.js'
import { facesLimit1, facesLimit2, facesSettings3, facesTable4, facesTable5, facesValue1, resolveFaceParameters } from './faces.js'
import { BodyDistanceField, CubicProfile, proportionsHelper12, proportionsHelper13, proportionsHelper3, proportionsHelper33, proportionsHelper4, proportionsHelper5, proportionsHelper6, proportionsHelper7, proportionsHelper8, proportionsHelper9, proportionsLimit19 } from './proportions.js'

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
    for (const item28 of ["L", "R"]) {
      appendBone(`sho${item28}`, rigBones[`clav${item28}`], rigBones[`arm${item28}`].position);
      appendBone(`elb${item28}`, rigBones[`arm${item28}`], rigBones[`fore${item28}`].position);
      appendBone(`twi${item28}`, rigBones[`fore${item28}`], new Vector3(0, -dimensions.foreArm * .62, 0));
      appendBone(`fi2${item28}`, rigBones[`fing${item28}`], new Vector3(0, -dimensions.fingers * .42, 0));
      appendBone(`hip${item28}`, rigBones.hips, rigBones[`thigh${item28}`].position);
      appendBone(`kne${item28}`, rigBones[`thigh${item28}`], rigBones[`shin${item28}`].position);
    }
    for (const item29 of ["L", "R"]) {
      appendBone(`gir${item29}`, rigBones[`clav${item29}`], rigBones[`arm${item29}`].position);
    }
    for (const item30 of ["L", "R"]) {
      appendBone(`spr${item30}`, rigBones[`shin${item30}`], rigBones[`foot${item30}`].position);
    }
    for (const item31 of ["L", "R"]) {
      for (const joint of handPose.joints) {
        let rigBone = rigBones[`hand${item31}`];
        let vector3 = new Vector3(0, -dimensions.upperArm - dimensions.foreArm, 0);
        for (const item32 of joint) {
          const vector32 = new Vector3(...item32);
          appendBone(`joint${item31}`, rigBone, vector32.clone().sub(vector3).multiply(new Vector3(item31 === "L" ? 1 : -1, 1, 1)));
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
    this.skeleton = new Skeleton(this.bones, this.bind.map(item28 => item28.clone().invert()));
    resetRig(this.rig);
    this.drive();
    this.rig.root.updateMatrixWorld(true);
    return this.skeleton;
  }
  drive() {
    const bones = this.bones;
    setHelperHalfRotation(bones[facesValue1.armL].quaternion, -.5, .5, .7, bones[facesSettings3.shoL].quaternion);
    setHelperHalfRotation(bones[facesValue1.armR].quaternion, -.5, -.5, .7, bones[facesSettings3.shoR].quaternion);
    setHelperHalfRotation(bones[facesValue1.thighL].quaternion, -.42, 0, .9, bones[facesSettings3.hipL].quaternion);
    setHelperHalfRotation(bones[facesValue1.thighR].quaternion, -.42, 0, .9, bones[facesSettings3.hipR].quaternion);
    const dimensions = this.rig.dims;
    for (const item28 of [0, 1]) {
      const bone = bones[item28 ? facesValue1.armR : facesValue1.armL];
      const point = bone.quaternion;
      const value4 = 1 - 2 * (point.x * point.x + point.z * point.z);
      const value5 = proportionsHelper6(.69, .95, value4);
      const value6 = proportionsHelper6(.2, -.8, value4);
      const value7 = bone.position.x + (item28 ? 1 : -1) * .004 * (value5 + value6) * dimensions.H;
      const value8 = bone.position.y + .01 * value6 * dimensions.H;
      bones[item28 ? facesSettings3.shoR : facesSettings3.shoL].position.set(value7, value8 - .0185 * value5 * dimensions.H, bone.position.z);
      bones[item28 ? facesSettings3.girR : facesSettings3.girL].position.set(value7, value8 - .0097 * value5 * dimensions.H, bone.position.z);
      const bone2 = bones[item28 ? facesValue1.foreR : facesValue1.foreL];
      const bone3 = bones[item28 ? facesSettings3.elbR : facesSettings3.elbL];
      setHelperHalfRotation(bone2.quaternion, -.5, 0, .7, bone3.quaternion);
      const minValue = Math.min(1, Math.abs(bone3.quaternion.x) * 1.5);
      bone3.position.set(0, -dimensions.upperArm - minValue * dimensions.upperArm * .02, -minValue * dimensions.upperArm * .05);
      const bone4 = bones[item28 ? facesValue1.shinR : facesValue1.shinL];
      const bone5 = bones[item28 ? facesSettings3.kneR : facesSettings3.kneL];
      setHelperHalfRotation(bone4.quaternion, .5, 0, .7, bone5.quaternion);
      const minValue2 = Math.min(1, Math.abs(bone5.quaternion.x) * 1.5);
      bone5.position.set(0, -dimensions.thigh + minValue2 * dimensions.thigh * .015, minValue2 * dimensions.thigh * .045);
      const point2 = bones[item28 ? facesValue1.footR : facesValue1.footL].quaternion;
      const value9 = -.85 * Math.max(0, Math.atan2(point2.x, Math.abs(point2.w)) * (point2.w < 0 ? -1 : 1));
      bones[item28 ? facesSettings3.sprR : facesSettings3.sprL].quaternion.copy(point2).multiply(skeletonObject1.set(Math.sin(value9), 0, 0, Math.cos(value9)));
      const point3 = bones[item28 ? facesValue1.handR : facesValue1.handL].quaternion;
      const target = bones[item28 ? facesSettings3.twiR : facesSettings3.twiL].quaternion;
      const value10 = Math.sqrt(point3.y * point3.y + point3.w * point3.w) || 1;
      const value11 = point3.y / value10 * (point3.w < 0 ? -1 : 1);
      const ratio = Math.abs(point3.w) / value10;
      const value12 = Math.sqrt(value11 * value11 + (ratio + 1) * (ratio + 1)) || 1;
      target.set(0, value11 / value12, 0, (ratio + 1) / value12);
      const point4 = bones[item28 ? facesValue1.fingR : facesValue1.fingL].quaternion;
      const target2 = bones[item28 ? facesSettings3.fi2R : facesSettings3.fi2L].quaternion;
      const value13 = 2 * Math.atan2(point4.w < 0 ? -point4.z : point4.z, Math.abs(point4.w));
      const value14 = value13 * .425;
      target2.set(0, 0, Math.sin(value14), Math.cos(value14));
      this.close(item28, item28 ? value13 : -value13, bones[item28 ? facesValue1.thumbR : facesValue1.thumbL].quaternion);
    }
  }
  close(sideIndex, curlRadians, thumbRotation) {
    const bones = this.bones;
    const firstJoint = facesLimit1 + sideIndex * facesLimit2;
    const curlSign = sideIndex ? 1 : -1;
    const clampedCurl = Math.max(-.35, curlRadians);
    const curlVariation = Math.max(0, Math.min(1, clampedCurl / .5)) * proportionsHelper6(1.45, .75, clampedCurl);
    const fistBlend = proportionsHelper6(.6, 1.3, clampedCurl);
    const spread = proportionsHelper6(.05, .42, -2 * Math.atan2(thumbRotation.x, thumbRotation.w)) * (1 - fistBlend);
    for (let index16 = 0; index16 < 4; index16++) {
      const value4 = clampedCurl * (1 + facesTable5[index16] * curlVariation);
      const value5 = proportionsHelper6(.5, 1.4, value4);
      const value6 = firstJoint + index16 * 3;
      const ratio = curlSign * value4 * (.62 + .42 * value5) / 2;
      const sine = Math.sin(ratio);
      const cosine = Math.cos(ratio);
      const ratio2 = facesTable4[index16] * spread / 2;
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
      skeletonObject1.set(closedThumbBase.x, -curlSign * closedThumbBase.y, -curlSign * closedThumbBase.z, closedThumbBase.w);
      thumbBaseRotation.slerp(skeletonObject1, fistBlend);
      skeletonObject1.set(closedThumbTip.x, -curlSign * closedThumbTip.y, -curlSign * closedThumbTip.z, closedThumbTip.w);
      thumbTipRotation.slerp(skeletonObject1, fistBlend);
    }
  }
}
const skeletonObject1 = new Quaternion();
// Choose the quaternion sign using the joint's X, Z and W reference components, then normalize the sum with identity to give the helper half the selected rotation.
function setHelperHalfRotation(rotation, referenceX, referenceZ, referenceW, target) {
  const sign = rotation.x * referenceX + rotation.z * referenceZ + rotation.w * referenceW < 0 ? -1 : 1;
  const sumW = rotation.w * sign + 1;
  const inverseLength = 1 / (Math.sqrt(rotation.x * rotation.x + rotation.y * rotation.y + rotation.z * rotation.z + sumW * sumW) || 1);
  target.set(rotation.x * sign * inverseLength, rotation.y * sign * inverseLength, rotation.z * sign * inverseLength, sumW * inverseLength);
}
const skeletonObject2 = new Float32Array(128);
const skeletonTable1 = [];
let skeletonLimit1 = 1;
// Apply the active blend scale, skip contributions at or below 0.001 and record each contributing bone once in first-seen order.
const accumulateBoneWeight = (boneIndex2, weight) => {
  const scaledWeight = weight * skeletonLimit1;
  if (!(scaledWeight <= .001)) {
    if (skeletonObject2[boneIndex2] === 0) {
      skeletonTable1.push(boneIndex2);
    }
    skeletonObject2[boneIndex2] += scaledWeight;
  }
};
// Write four alternating bone and weight pairs in descending weight order, preserving first-seen ties, padding with zeros and clearing the accumulator before mesh packing normalizes the weights.
const writeTopFourInfluences = influencePairs => {
  for (let index = 0; index < 4; index++) {
    let result = -1;
    for (let index2 = 0; index2 < skeletonTable1.length; index2++) {
      if (skeletonObject2[skeletonTable1[index2]] > 0 && (result < 0 || skeletonObject2[skeletonTable1[index2]] > skeletonObject2[skeletonTable1[result]])) {
        result = index2;
      }
    }
    if (result < 0) {
      influencePairs[index * 2] = 0;
      influencePairs[index * 2 + 1] = 0;
      continue;
    }
    influencePairs[index * 2] = skeletonTable1[result];
    influencePairs[index * 2 + 1] = skeletonObject2[skeletonTable1[result]];
    skeletonObject2[skeletonTable1[result]] = -1;
  }
  for (const item of skeletonTable1) {
    skeletonObject2[item] = 0;
  }
  skeletonTable1.length = 0;
};
// Split a weighted contribution between adjacent bones so the joint helper takes the full share at the midpoint of the blend.
const blendThroughJoint = (startBone, jointBone, endBone, progress, weight) => {
  if (progress < .5) {
    accumulateBoneWeight(startBone, weight * (1 - 2 * progress));
    accumulateBoneWeight(jointBone, weight * 2 * progress);
  } else {
    accumulateBoneWeight(jointBone, weight * (2 - 2 * progress));
    accumulateBoneWeight(endBone, weight * (2 * progress - 1));
  }
};
// Use rig height including the 0.035 m offset to scale joint transitions for torso, bottom, sleeve, arm and leg samplers, allocating extra torso influences in order from the remaining weight.
function createAthleteWeightSamplers(rig, extraTorsoInfluences = []) {
  const dimensions = rig.dims;
  const rigHeight = dimensions.H;
  const shoulderHalf = dimensions.shoulderHalf;
  const shoulderY = dimensions.shoulderY;
  const armAxisX = Math.sin(bindArmAngle);
  const armAxisY = -Math.cos(bindArmAngle);
  const legAxisX = Math.sin(bindLegAngle);
  const legAxisY = -Math.cos(bindLegAngle);
  const hipHalf = dimensions.hipHalf;
  const hipJointY = dimensions.hipsY - dimensions.hipDrop;
  const spineY = dimensions.hipsY + dimensions.spine;
  const chestY = spineY + dimensions.chest;
  const neckY = chestY + dimensions.neck;
  const headY = neckY + dimensions.head;
  const upperArmLength = dimensions.upperArm;
  const forearmLength = dimensions.foreArm;
  const palmLength = dimensions.palm;
  const thighLength = dimensions.thigh;
  const shinLength = dimensions.shin;
  const weightArmAndHand = (x, y, z) => {
    const value = .032 * rigHeight;
    const value2 = .016 * rigHeight;
    if (x < upperArmLength + value) {
      blendThroughJoint(y ? facesValue1.armL : facesValue1.armR, y ? facesSettings3.elbL : facesSettings3.elbR, y ? facesValue1.foreL : facesValue1.foreR, proportionsHelper6(upperArmLength - value, upperArmLength + value, x), z);
      return;
    }
    if (x < upperArmLength + forearmLength - value2) {
      const value3 = proportionsHelper6(upperArmLength + forearmLength * .34, upperArmLength + forearmLength * .86, x);
      accumulateBoneWeight(y ? facesValue1.foreL : facesValue1.foreR, z * (1 - value3));
      accumulateBoneWeight(y ? facesSettings3.twiL : facesSettings3.twiR, z * value3);
      return;
    }
    if (x < upperArmLength + forearmLength + value2) {
      const value4 = proportionsHelper6(upperArmLength + forearmLength - value2, upperArmLength + forearmLength + value2, x);
      accumulateBoneWeight(y ? facesSettings3.twiL : facesSettings3.twiR, z * (1 - value4));
      accumulateBoneWeight(y ? facesValue1.handL : facesValue1.handR, z * value4);
      return;
    }
    const value5 = upperArmLength + forearmLength + palmLength;
    const value6 = proportionsHelper6(value5 - .008 * rigHeight, value5 + .008 * rigHeight, x);
    const value7 = proportionsHelper6(value5 + dimensions.fingers * .34, value5 + dimensions.fingers * .5, x);
    accumulateBoneWeight(y ? facesValue1.handL : facesValue1.handR, z * (1 - value6));
    accumulateBoneWeight(y ? facesValue1.fingL : facesValue1.fingR, z * value6 * (1 - value7));
    accumulateBoneWeight(y ? facesSettings3.fi2L : facesSettings3.fi2R, z * value6 * value7);
  };
  const weightLeg = (x, y, z) => {
    const value = .04 * rigHeight;
    if (x < thighLength + value) {
      blendThroughJoint(y ? facesValue1.thighL : facesValue1.thighR, y ? facesSettings3.kneL : facesSettings3.kneR, y ? facesValue1.shinL : facesValue1.shinR, proportionsHelper6(thighLength - value, thighLength + value, x), z);
      return;
    }
    const value2 = proportionsHelper6(thighLength + shinLength - .03 * rigHeight, thighLength + shinLength + .012 * rigHeight, x);
    accumulateBoneWeight(y ? facesValue1.shinL : facesValue1.shinR, z * (1 - value2));
    accumulateBoneWeight(y ? facesValue1.footL : facesValue1.footR, z * value2);
  };
  const weightSpineChain = (first, second) => {
    const value = proportionsHelper6(spineY - .045 * rigHeight, spineY + .04 * rigHeight, first);
    const value2 = proportionsHelper6(chestY - .045 * rigHeight, chestY + .03 * rigHeight, first);
    const value3 = proportionsHelper6(neckY - .008 * rigHeight, neckY + .022 * rigHeight, first);
    const value4 = proportionsHelper6(headY - .018 * rigHeight, headY + .014 * rigHeight, first);
    accumulateBoneWeight(facesValue1.hips, second * (1 - value));
    accumulateBoneWeight(facesValue1.spine, second * value * (1 - value2));
    accumulateBoneWeight(facesValue1.chest, second * value2 * (1 - value3));
    accumulateBoneWeight(facesValue1.neck, second * value3 * (1 - value4));
    accumulateBoneWeight(facesValue1.head, second * value4);
  };
  const sampleLegInfluenceAndDistance = (x, y, z) => {
    const value = x - hipHalf;
    const value2 = y - hipJointY;
    const value3 = value * legAxisX + value2 * legAxisY;
    const magnitude = Math.sqrt(Math.max(0, value * value + value2 * value2 + z * z * .6 - value3 * value3));
    return [proportionsHelper6(-.05 * rigHeight, .055 * rigHeight, value3) * (1 - proportionsHelper6(.062 * rigHeight, .125 * rigHeight, magnitude)), value3];
  };
  const weightTorso = (x, y, z, w) => {
    const skeletonLimit12 = skeletonLimit1;
    for (const extraTorsoInfluence of extraTorsoInfluences) {
      const value = extraTorsoInfluence.at(x, y, z);
      if (value > 0) {
        accumulateBoneWeight(extraTorsoInfluence.bone, value);
        skeletonLimit1 *= 1 - value;
      }
    }
    const matches = x >= 0;
    const value2 = Math.abs(x);
    const value3 = value2 - shoulderHalf;
    const value4 = y - shoulderY;
    const value5 = value3 * armAxisX + value4 * armAxisY;
    const magnitude = Math.sqrt(Math.max(0, value3 * value3 + value4 * value4 + z * z - value5 * value5));
    const value6 = 1 - proportionsHelper6(.034 * rigHeight, .085 * rigHeight, magnitude);
    const value7 = value6 * proportionsHelper6(-.002 * rigHeight, .018 * rigHeight, value4) * proportionsHelper6(-.078 * rigHeight, -.018 * rigHeight, value5);
    const value8 = (1 - value7) * value6 * proportionsHelper5(.46 * proportionsHelper6(-.05 * rigHeight, .02 * rigHeight, value5), .95 * proportionsHelper6(-.046 * rigHeight, -.014 * rigHeight, value5), proportionsHelper6(-.024 * rigHeight, 0, value3));
    let result = 1 - value8 - value7;
    accumulateBoneWeight(matches ? facesSettings3.shoL : facesSettings3.shoR, value8);
    accumulateBoneWeight(matches ? facesSettings3.girL : facesSettings3.girR, value7);
    const value9 = proportionsHelper6(.022 * rigHeight, .075 * rigHeight, value2) * proportionsHelper6(.735 * rigHeight, .785 * rigHeight, y) * (1 - proportionsHelper6(neckY, neckY + .02 * rigHeight, y)) * .85;
    accumulateBoneWeight(matches ? facesValue1.clavL : facesValue1.clavR, result * value9);
    result *= 1 - value9;
    if (y < hipJointY + .06 * rigHeight) {
      const [value10] = sampleLegInfluenceAndDistance(value2, y, z);
      const value11 = value10 * (1 - w * .22);
      const value12 = .5 * (1 - proportionsHelper6(0, .035 * rigHeight, value2));
      const value13 = value11 * .5 * result;
      accumulateBoneWeight(matches ? facesSettings3.hipL : facesSettings3.hipR, value13 * 2 * (1 - value12));
      accumulateBoneWeight(matches ? facesSettings3.hipR : facesSettings3.hipL, value13 * 2 * value12);
      result *= 1 - value11;
    }
    weightSpineChain(y, result);
    skeletonLimit1 = skeletonLimit12;
  };
  const weightArmFromShoulder = (first, second) => {
    const value = proportionsHelper6(.006 * rigHeight, .078 * rigHeight, first);
    if (value < 1) {
      accumulateBoneWeight(second ? facesSettings3.shoL : facesSettings3.shoR, 1 - value);
      accumulateBoneWeight(second ? facesValue1.armL : facesValue1.armR, value);
    } else {
      weightArmAndHand(first, second, 1);
    }
  };
  return {
    torso: value => (x, y, z, w) => {
      weightTorso(x, y, z, value);
      writeTopFourInfluences(w);
    },
    bottom: (first, second = .064 * rigHeight) => (x, y, z, w) => {
      const matches = x >= 0;
      const value = Math.abs(x);
      const value2 = proportionsHelper6(first - .01 * rigHeight, first + .045 * rigHeight, y);
      skeletonLimit1 = value2;
      if (value2 > 0) {
        weightTorso(x, y, z, 1);
      }
      skeletonLimit1 = 1 - value2;
      const [value3, value4] = sampleLegInfluenceAndDistance(value, y, z);
      const value5 = proportionsHelper6(0, .05 * rigHeight, value4);
      const maxValue = Math.max(value3, value5 * (1 - proportionsHelper6(-.02 * rigHeight, 0, -value4)));
      const value6 = .5 * (1 - proportionsHelper6(0, .03 * rigHeight, value)) * (1 - proportionsHelper6(second - .004 * rigHeight, second + .016 * rigHeight, value4));
      if (value4 > .105 * rigHeight) {
        weightLeg(value4, matches, 1);
      } else {
        for (const [item, item2] of [[matches, 1 - value6], [!matches, value6]]) {
          if (!(item2 <= 0)) {
            blendThroughJoint(facesValue1.hips, item ? facesSettings3.hipL : facesSettings3.hipR, item ? facesValue1.thighL : facesValue1.thighR, maxValue * (1 - value6 * .5), item2);
          }
        }
      }
      skeletonLimit1 = 1;
      writeTopFourInfluences(w);
    },
    sleeve: (value, value2, value3, value4, value5, value6) => {
      skeletonLimit1 = value5;
      if (value5 > 0) {
        weightTorso(value, value2, value3, 1);
      }
      skeletonLimit1 = 1 - value5;
      if (value5 < 1) {
        weightArmFromShoulder(value4, value >= 0);
      }
      skeletonLimit1 = 1;
      writeTopFourInfluences(value6);
    },
    arm: (x, y, z) => {
      weightArmFromShoulder(x, y > 0);
      writeTopFourInfluences(z);
    },
    leg: (x, y, z) => {
      weightLeg(Math.max(0, x), y > 0, 1);
      writeTopFourInfluences(z);
    }
  };
}
const skeletonHelper1 = value => (x, y, z, w) => {
  w.fill(0);
  w[0] = value;
  w[1] = 1;
};
const skeletonHelper2 = (x, y, callback) => (x2, y2, z, w) => {
  const value = proportionsHelper4(callback(x2, y2, z));
  w.fill(0);
  w[0] = x;
  w[1] = 1 - value;
  w[2] = y;
  w[3] = value;
};
const skeletonLimit2 = .12;
const skeletonHelper3 = value => .06 * proportionsHelper6(-.018, .042, value) + .05 * proportionsHelper6(.03, .11, value);
function skeletonHelper4(x, y, z, w) {
  const elements = z.clone().invert().elements;
  x.each(y, (x2, y2, z2, w2) => {
    x.lie[x2] = Math.max(x.lie[x2], .4 * skeletonHelper3(w - .01 + elements[1] * Math.abs(y2) + elements[5] * z2 + elements[9] * w2 + elements[13]));
  });
}
const skeletonObject3 = new Uint8Array(128);
const skeletonObject4 = new Float32Array(128);
for (const [item24, item25, item26] of [["L", 1, facesLimit1], ["R", -1, facesLimit1 + facesLimit2]]) {
  const apply2 = (x, y, z = 1) => {
    skeletonObject3[x] = y;
    skeletonObject4[x] = z * item25;
  };
  apply2(facesValue1[`arm${item24}`], 1, .7);
  apply2(facesSettings3[`elb${item24}`], 1);
  apply2(facesValue1[`fore${item24}`], 1);
  apply2(facesSettings3[`twi${item24}`], 2);
  for (const item27 of [facesValue1[`hand${item24}`], facesValue1[`fing${item24}`], facesValue1[`thumb${item24}`], facesSettings3[`fi2${item24}`]]) {
    apply2(item27, 3);
  }
  for (let index15 = 0; index15 < facesLimit2; index15++) {
    apply2(item26 + index15, 3);
  }
}
// Pack aLie as four normalized signed bytes holding the depth offset divided by 0.12 m followed by arm, twist and hand influences, positive on the left and negative on the right.
function packArmDepthAttribute(depthOffset, skinIndices, skinWeights, vertexIndex, packedDepth, boneRemap) {
  const offset = vertexIndex * 4;
  skeletonObject5.fill(0);
  for (let index = offset; index < offset + 4; index++) {
    const value = boneRemap[skinIndices[index]];
    skeletonObject5[skeletonObject3[value]] += skeletonObject4[value] * skinWeights[index];
  }
  skeletonObject5[0] = depthOffset / skeletonLimit2;
  for (let index2 = 0; index2 < 4; index2++) {
    packedDepth[offset + index2] = Math.round(Math.max(-1, Math.min(1, skeletonObject5[index2])) * 127);
  }
}
const skeletonObject5 = new Float64Array(4);
const skeletonLimit3 = 6;
const skeletonSource1 = `
  attribute vec4 aLie;
  uniform vec4 uArms[ ${skeletonLimit3 * 2} ];
  /** How much nearer a place of an arm has to come to lie on the cloth it went through, along the line of sight; loose cloth hangs a hand's width off the body. What is behind the middle of the body stays there. */
  float rlBefore( const in int k, const in int at ) {
    vec3 p = uArms[ k + at ].xyz, d = p - uArms[ k ].xyz, eye = normalize( cameraPosition - p ), x = uArms[ k + 1 ].xyz, z = uArms[ k + 2 ].xyz;
    vec2 q = vec2( dot( d, x ), dot( d, z ) ), e = vec2( dot( eye, x ), dot( eye, z ) );
    float a = max( dot( e, e ), 1e-3 ), b = dot( q, e ), c = dot( q, q ) - 1.0, way = c < 0.0 ? min( 0.2, ( sqrt( b * b - a * c ) - b ) / a ) : 0.0;
    return ( way + 0.06 * ( 1.0 - smoothstep( 0.0, 1.3, c ) ) ) * smoothstep( -0.45, -0.05, b / sqrt( a ) );
  }`;
const skeletonHelper5 = (value = false) => `
  if ( gl_Position.w > 0.2 ) {
    float lie = ${skeletonLimit2.toFixed(3)} * aLie.x, side = aLie.y + aLie.z + aLie.w;
    int arm = side < 0.0 ? ${skeletonLimit3} : 0;
    if ( side != 0.0 && uArms[ arm ].w > 0.0 ) {
      vec2 part = vec2( abs( aLie.y ), abs( aLie.z + aLie.w ) );
      float come = 0.0;
      if ( part.x > 0.0 ) come += part.x * rlBefore( arm, 3 );
      if ( part.y > 0.0 ) come += part.y * max( rlBefore( arm, 4 ), rlBefore( arm, 5 ) );
      lie -= ${value ? "max( 0.0, come - 0.03 )" : "come"} * ( 1.0 - smoothstep( 0.04, 0.2, aLie.x ) );
    }
    vec4 q = projectionMatrix * vec4( mvPosition.xy, mvPosition.z - lie, 1.0 );
    gl_Position.z = q.z / q.w * gl_Position.w;
  }`;
class BodyFlexUniforms {
  constructor(bones, springs) {
    this.bones = bones;
    this.springs = springs;
  }
  u = {
    uArms: {
      value: new Float32Array(skeletonLimit3 * 8)
    }
  };
  p = new Vector3();
  update() {
    const {
      bones,
      springs,
      p: point
    } = this;
    const value4 = this.u.uArms.value;
    for (let index16 = 0; index16 < 2; index16++) {
      const value5 = index16 * skeletonLimit3 * 4;
      const value6 = facesLimit1 + index16 * facesLimit2;
      const elements = bones[value6 + 5].matrixWorld.elements;
      const elements2 = bones[facesValue1.spine].matrixWorld.elements;
      point.setFromMatrixPosition(bones[index16 ? facesValue1.foreR : facesValue1.foreL].matrixWorld).toArray(value4, value5 + 12);
      point.setFromMatrixPosition(bones[index16 ? facesSettings3.twiR : facesSettings3.twiL].matrixWorld).toArray(value4, value5 + 16);
      point.setFromMatrixPosition(bones[value6 + 3].matrixWorld);
      point.set((point.x + elements[12]) / 2, (point.y + elements[13]) / 2, (point.z + elements[14]) / 2).toArray(value4, value5 + 20);
      let result2 = .12;
      value4[value5 + 3] = 0;
      for (let index17 = value5 + 12; index17 < value5 + 24; index17 += 4) {
        if ((value4[index17] - elements2[12]) ** 2 + (value4[index17 + 1] - elements2[13]) ** 2 + (value4[index17 + 2] - elements2[14]) ** 2 > 1) {
          continue;
        }
        const value7 = springs.gap(value4[index17], value4[index17 + 1], value4[index17 + 2], value4, value5, result2);
        if (value7 < result2) {
          result2 = value7;
          value4[value5 + 3] = 1;
        }
      }
    }
  }
}
const skeletonLimit4 = .08;
const skeletonLimit5 = .0055;
const skeletonObject6 = new Set([facesValue1.armL, facesValue1.foreL, facesValue1.armR, facesValue1.foreR, facesValue1.thighL, facesValue1.shinL, facesValue1.thighR, facesValue1.shinR, facesSettings3.shoL, facesSettings3.elbL, facesSettings3.twiL, facesSettings3.shoR, facesSettings3.elbR, facesSettings3.twiR, facesSettings3.hipL, facesSettings3.kneL, facesSettings3.hipR, facesSettings3.kneR]);
const skeletonHelper6 = value => {
  let result = 0;
  let result2 = 0;
  for (let index = 0; index < 8; index += 2) {
    result2 += value[index + 1];
    if (skeletonObject6.has(value[index])) {
      result += value[index + 1];
    }
  }
  if (result2) {
    return result / result2;
  }
  return 0;
};
const skeletonHelper7 = (values, second) => {
  const float32Array = new Float32Array(second);
  float32Array.set(values.subarray(0, Math.min(values.length, second)));
  return float32Array;
};
// Reverse triangle winding and remap bones when reflecting across X, then compact surface and ink vertices in first-use order with four Uint16 bone indices, four Float32 weights normalized for nonzero sums, and either head aFace or body aLie data.
class AthleteMeshBuilder {
  nv = 0;
  ni = 0;
  pos;
  nrm;
  uv;
  col;
  srf;
  ink;
  smo;
  si;
  sw;
  met;
  aux;
  idx;
  noHull;
  hull = true;
  lie;
  unit = 1;
  pen = {
    u: 0,
    v: 0,
    r: 1,
    g: 1,
    b: 1,
    spec: .06,
    gloss: .3,
    skin: 0,
    ink: 1,
    bone: 0,
    mat: 0
  };
  mapped = [];
  work = null;
  below = new Set();
  gives = new Map();
  hung = Uint8Array.from({
    length: 128
  }, (first, second) => second);
  constructor(vertexCapacity = 16e3, indexCapacity = 72e3) {
    this.pos = new Float32Array(vertexCapacity * 3);
    this.nrm = new Float32Array(vertexCapacity * 3);
    this.uv = new Float32Array(vertexCapacity * 2);
    this.col = new Float32Array(vertexCapacity * 3);
    this.srf = new Float32Array(vertexCapacity * 3);
    this.ink = new Float32Array(vertexCapacity);
    this.smo = new Float32Array(vertexCapacity * 3);
    this.si = new Uint16Array(vertexCapacity * 4);
    this.sw = new Float32Array(vertexCapacity * 4);
    this.aux = new Float32Array(vertexCapacity * 4);
    this.met = new Float32Array(vertexCapacity * 3);
    this.lie = new Float32Array(vertexCapacity);
    this.idx = new Uint32Array(indexCapacity);
    this.noHull = new Uint8Array(indexCapacity / 3);
  }
  room(extraVertices, extraIndices) {
    if (this.nv + extraVertices > this.ink.length) {
      const maxValue = Math.max(this.nv + extraVertices, this.ink.length * 2);
      this.pos = skeletonHelper7(this.pos, maxValue * 3);
      this.nrm = skeletonHelper7(this.nrm, maxValue * 3);
      this.uv = skeletonHelper7(this.uv, maxValue * 2);
      this.col = skeletonHelper7(this.col, maxValue * 3);
      this.srf = skeletonHelper7(this.srf, maxValue * 3);
      this.ink = skeletonHelper7(this.ink, maxValue);
      this.smo = skeletonHelper7(this.smo, maxValue * 3);
      this.sw = skeletonHelper7(this.sw, maxValue * 4);
      this.aux = skeletonHelper7(this.aux, maxValue * 4);
      this.met = skeletonHelper7(this.met, maxValue * 3);
      this.lie = skeletonHelper7(this.lie, maxValue);
      const si = new Uint16Array(maxValue * 4);
      si.set(this.si);
      this.si = si;
    }
    if (this.ni + extraIndices > this.idx.length) {
      const maxValue2 = Math.max(this.ni + extraIndices, this.idx.length * 2);
      const idx = new Uint32Array(maxValue2);
      idx.set(this.idx);
      this.idx = idx;
      const noHull = new Uint8Array(Math.ceil(maxValue2 / 3));
      noHull.set(this.noHull);
      this.noHull = noHull;
    }
  }
  begin() {
    return {
      v0: this.nv,
      v1: this.nv,
      i0: this.ni,
      i1: this.ni
    };
  }
  end(part) {
    part.v1 = this.nv;
    part.i1 = this.ni;
    return part;
  }
  vtx(x, y, z, normalX = 0, normalY = 1, normalZ = 0) {
    this.room(1, 0);
    const vertex = this.nv++;
    const pen = this.pen;
    const offset3 = vertex * 3;
    const offset2 = vertex * 2;
    const offset4 = vertex * 4;
    this.pos[offset3] = x;
    this.pos[offset3 + 1] = y;
    this.pos[offset3 + 2] = z;
    this.nrm[offset3] = normalX;
    this.nrm[offset3 + 1] = normalY;
    this.nrm[offset3 + 2] = normalZ;
    this.smo[offset3] = this.smo[offset3 + 1] = this.smo[offset3 + 2] = 0;
    this.uv[offset2] = pen.u;
    this.uv[offset2 + 1] = pen.v;
    this.col[offset3] = pen.r;
    this.col[offset3 + 1] = pen.g;
    this.col[offset3 + 2] = pen.b;
    this.srf[offset3] = pen.spec;
    this.srf[offset3 + 1] = pen.gloss;
    this.srf[offset3 + 2] = pen.skin;
    this.ink[vertex] = pen.ink;
    this.lie[vertex] = 0;
    this.si[offset4] = pen.bone;
    this.si[offset4 + 1] = this.si[offset4 + 2] = this.si[offset4 + 3] = 0;
    this.sw[offset4] = 1;
    this.sw[offset4 + 1] = this.sw[offset4 + 2] = this.sw[offset4 + 3] = 0;
    this.aux[offset4] = this.aux[offset4 + 1] = this.aux[offset4 + 2] = this.aux[offset4 + 3] = 0;
    this.met[offset3] = (x + z) * this.unit;
    this.met[offset3 + 1] = y * this.unit;
    this.met[offset3 + 2] = pen.mat;
    return vertex;
  }
  dup(sourceVertex) {
    return this.between(sourceVertex, sourceVertex, 0);
  }
  between(startVertex, endVertex, fraction) {
    const vertex = this.vtx(0, 0, 0);
    this.lerpInto(vertex, startVertex, endVertex, fraction);
    return vertex;
  }
  lerpInto(targetVertex, startVertex, endVertex, fraction) {
    const interpolateAttribute = (first, second) => {
      for (let index17 = 0; index17 < second; index17++) {
        first[targetVertex * second + index17] = first[startVertex * second + index17] + (first[endVertex * second + index17] - first[startVertex * second + index17]) * fraction;
      }
    };
    interpolateAttribute(this.pos, 3);
    interpolateAttribute(this.nrm, 3);
    interpolateAttribute(this.uv, 2);
    interpolateAttribute(this.col, 3);
    interpolateAttribute(this.srf, 3);
    interpolateAttribute(this.ink, 1);
    interpolateAttribute(this.aux, 4);
    interpolateAttribute(this.smo, 3);
    interpolateAttribute(this.met, 3);
    interpolateAttribute(this.lie, 1);
    const nearestVertex = fraction < .5 ? startVertex : endVertex;
    this.met[targetVertex * 3 + 2] = this.met[nearestVertex * 3 + 2];
    for (let index16 = 0; index16 < 4; index16++) {
      this.si[targetVertex * 4 + index16] = this.si[nearestVertex * 4 + index16];
      this.sw[targetVertex * 4 + index16] = this.sw[nearestVertex * 4 + index16];
    }
    if (this.gives.size) {
      this.blend(targetVertex, startVertex, endVertex, fraction);
    }
  }
  blend(targetVertex, startVertex, endVertex, fraction) {
    const startFlex = this.gives.get(startVertex);
    const endFlex = this.gives.get(endVertex);
    const referenceFlex = fraction < .5 ? startFlex ?? endFlex : endFlex ?? startFlex;
    if (!referenceFlex) {
      return;
    }
    const blendedFlex = [0, 0, 0, referenceFlex[3], 0, 0, 0, 0];
    for (const [item28, item29] of [[startFlex, 1 - fraction], [endFlex, fraction]]) {
      if (item28 && item28[3] === referenceFlex[3]) {
        for (let index16 = 0; index16 < 8; index16++) {
          if (index16 !== 3) {
            blendedFlex[index16] += item29 * (item28[index16] ?? 0);
          }
        }
      }
    }
    this.gives.set(targetVertex, blendedFlex);
  }
  swap(vertex) {
    const flex = this.gives.get(vertex);
    if (flex) {
      this.gives.set(vertex, [-flex[0], flex[1], flex[2], flex[3] > proportionsLimit19 ? flex[3] - proportionsLimit19 : flex[3] + proportionsLimit19, -flex[4], flex[5], flex[6], flex[7]]);
    }
  }
  ride(targetPart, sourceStart, sourceEnd) {
    const positions2 = this.pos;
    const radius = .075;
    const radiusSquared = radius * radius;
    const flexByGroup = new Float64Array(128);
    const minBounds = [1e3, 1e3, 1e3];
    const maxBounds = [-1e3, -1e3, -1e3];
    const samples = [];
    const occupiedCells = new Set();
    for (let index16 = targetPart.v0 * 3; index16 < targetPart.v1 * 3; index16++) {
      minBounds[index16 % 3] = Math.min(minBounds[index16 % 3], positions2[index16] - radius);
      maxBounds[index16 % 3] = Math.max(maxBounds[index16 % 3], positions2[index16] + radius);
    }
    for (let index17 = sourceStart; index17 < sourceEnd; index17++) {
      const value4 = positions2[index17 * 3];
      const value5 = positions2[index17 * 3 + 1];
      const value6 = positions2[index17 * 3 + 2];
      if (value4 < minBounds[0] || value4 > maxBounds[0] || value5 < minBounds[1] || value5 > maxBounds[1] || value6 < minBounds[2] || value6 > maxBounds[2]) {
        continue;
      }
      const value7 = Math.floor((value4 - minBounds[0]) / .015) + 128 * (Math.floor((value5 - minBounds[1]) / .015) + 256 * Math.floor((value6 - minBounds[2]) / .015));
      if (occupiedCells.has(value7)) {
        continue;
      }
      occupiedCells.add(value7);
      const value8 = this.gives.get(index17);
      samples.push(value4, value5, value6, value8 ? value8[0] : 0, value8 ? value8[1] : 0, value8 ? value8[2] : 0, value8 ? value8[3] * 4 : -4, this.lie[index17]);
    }
    this.each(targetPart, (x, y, z, w) => {
      flexByGroup.fill(0);
      let result2 = 0;
      let result3 = 0;
      let result4 = 0;
      let result5 = 0;
      for (let index18 = 0; index18 < samples.length; index18 += 8) {
        const value9 = samples[index18] - y;
        const value10 = samples[index18 + 1] - z;
        const value11 = samples[index18 + 2] - w;
        const value12 = value9 * value9 + value10 * value10 + value11 * value11;
        if (value12 > radiusSquared) {
          continue;
        }
        const ratio = (1 - value12 / radiusSquared) ** 2 / (value12 + 2e-5);
        const sample = samples[index18 + 6];
        result2 += ratio;
        result5 += ratio * samples[index18 + 7];
        if (!(sample < 0)) {
          result3 += ratio;
          for (let index19 = 0; index19 < 3; index19++) {
            flexByGroup[sample + index19] += ratio * samples[index18 + 3 + index19];
          }
          flexByGroup[sample + 3] += ratio;
          if (flexByGroup[sample + 3] > flexByGroup[result4 + 3]) {
            result4 = sample;
          }
        }
      }
      if (result2) {
        this.lie[x] = result5 / result2;
      }
      if (this.gives.has(x)) {
        return;
      }
      const value13 = flexByGroup[result4 + 3];
      const value14 = value13 && result3 / (result2 * value13);
      if (value14) {
        this.gives.set(x, [flexByGroup[result4] * value14, flexByGroup[result4 + 1] * value14, flexByGroup[result4 + 2] * value14, result4 / 4, 0, 0, 0]);
      }
    });
  }
  tri(vertexA, vertexB, vertexC, hullMode = this.hull ? 0 : 1) {
    this.room(0, 3);
    this.noHull[this.ni / 3] = hullMode;
    this.idx[this.ni++] = vertexA;
    this.idx[this.ni++] = vertexB;
    this.idx[this.ni++] = vertexC;
  }
  quad(vertexA, vertexB, vertexC, vertexD) {
    const positions2 = this.pos;
    const distanceSquared = (first, second) => (positions2[first * 3] - positions2[second * 3]) ** 2 + (positions2[first * 3 + 1] - positions2[second * 3 + 1]) ** 2 + (positions2[first * 3 + 2] - positions2[second * 3 + 2]) ** 2;
    if (distanceSquared(vertexA, vertexC) <= distanceSquared(vertexB, vertexD)) {
      this.tri(vertexA, vertexB, vertexC);
      this.tri(vertexA, vertexC, vertexD);
    } else {
      this.tri(vertexA, vertexB, vertexD);
      this.tri(vertexB, vertexC, vertexD);
    }
  }
  grid(rowSegments, columnSegments, samplePosition, reverseWinding = false) {
    const part = this.begin();
    const point = new Float64Array(3);
    for (let index16 = 0; index16 <= rowSegments; index16++) {
      for (let index17 = 0; index17 <= columnSegments; index17++) {
        samplePosition(index16, index17, point);
        this.vtx(point[0], point[1], point[2]);
      }
    }
    const rowStride = columnSegments + 1;
    for (let index18 = 0; index18 < rowSegments; index18++) {
      for (let index19 = 0; index19 < columnSegments; index19++) {
        const value4 = part.v0 + index18 * rowStride + index19;
        if (reverseWinding) {
          this.quad(value4, value4 + rowStride, value4 + rowStride + 1, value4 + 1);
        } else {
          this.quad(value4, value4 + 1, value4 + rowStride + 1, value4 + rowStride);
        }
      }
    }
    this.lay(rowSegments + 1, rowStride, (first, second) => part.v0 + first * rowStride + second);
    return this.end(part);
  }
  lay(rowCount, columnCount, vertexAt) {
    const positions2 = this.pos;
    const cloth = this.met;
    const unitScale = this.unit;
    const middleRow = rowCount >> 1;
    const middleColumn = columnCount >> 1;
    const edgeLength = (first, second) => unitScale * Math.hypot(positions2[first * 3] - positions2[second * 3], positions2[first * 3 + 1] - positions2[second * 3 + 1], positions2[first * 3 + 2] - positions2[second * 3 + 2]);
    const columnDistances = new Float64Array(columnCount);
    const rowDistances = new Float64Array(rowCount);
    for (let index16 = 1; index16 < columnCount; index16++) {
      columnDistances[index16] = columnDistances[index16 - 1] + edgeLength(vertexAt(middleRow, index16 - 1), vertexAt(middleRow, index16));
    }
    for (let index17 = 1; index17 < rowCount; index17++) {
      rowDistances[index17] = rowDistances[index17 - 1] + edgeLength(vertexAt(index17 - 1, middleColumn), vertexAt(index17, middleColumn));
    }
    for (let index18 = 0; index18 < rowCount; index18++) {
      for (let index19 = 0; index19 < columnCount; index19++) {
        const value4 = vertexAt(index18, index19) * 3;
        cloth[value4] = columnDistances[index19];
        cloth[value4 + 1] = rowDistances[index18];
      }
    }
  }
  gridNormals(part, rowSegments, columnSegments, wrapColumns, flipNormals = false) {
    const rowStride = columnSegments + 1;
    const positions2 = this.pos;
    const normals = this.nrm;
    const sign = flipNormals ? -1 : 1;
    for (let index16 = 0; index16 <= rowSegments; index16++) {
      for (let index17 = 0; index17 <= columnSegments; index17++) {
        const value4 = (part.v0 + index16 * rowStride + index17) * 3;
        const value5 = index17 > 0 ? index17 - 1 : wrapColumns ? columnSegments - 1 : 0;
        const value6 = index17 < columnSegments ? index17 + 1 : wrapColumns ? 1 : columnSegments;
        const value7 = index16 > 0 ? index16 - 1 : 0;
        const value8 = index16 < rowSegments ? index16 + 1 : rowSegments;
        const value9 = (part.v0 + index16 * rowStride + value5) * 3;
        const value10 = (part.v0 + index16 * rowStride + value6) * 3;
        const value11 = (part.v0 + value7 * rowStride + index17) * 3;
        const value12 = (part.v0 + value8 * rowStride + index17) * 3;
        const value13 = positions2[value10] - positions2[value9];
        const value14 = positions2[value10 + 1] - positions2[value9 + 1];
        const value15 = positions2[value10 + 2] - positions2[value9 + 2];
        const value16 = positions2[value12] - positions2[value11];
        const value17 = positions2[value12 + 1] - positions2[value11 + 1];
        const value18 = positions2[value12 + 2] - positions2[value11 + 2];
        let result2 = value14 * value18 - value15 * value17;
        let result3 = value15 * value16 - value13 * value18;
        let result4 = value13 * value17 - value14 * value16;
        const ratio = sign / (Math.hypot(result2, result3, result4) || 1);
        result2 *= ratio;
        result3 *= ratio;
        result4 *= ratio;
        normals[value4] = result2;
        normals[value4 + 1] = result3;
        normals[value4 + 2] = result4;
      }
    }
  }
  fieldNormals(part, field, sampleOffset = .0012, includeVertex) {
    const positions2 = this.pos;
    const normals = this.nrm;
    for (let index16 = part.v0; index16 < part.v1; index16++) {
      if (includeVertex && !includeVertex(index16)) {
        continue;
      }
      const value4 = index16 * 3;
      const value5 = positions2[value4];
      const value6 = positions2[value4 + 1];
      const value7 = positions2[value4 + 2];
      const value8 = field(value5 + sampleOffset, value6 - sampleOffset, value7 - sampleOffset);
      const value9 = field(value5 - sampleOffset, value6 - sampleOffset, value7 + sampleOffset);
      const value10 = field(value5 - sampleOffset, value6 + sampleOffset, value7 - sampleOffset);
      const value11 = field(value5 + sampleOffset, value6 + sampleOffset, value7 + sampleOffset);
      const value12 = value8 - value9 - value10 + value11;
      const value13 = -value8 - value9 + value10 + value11;
      const value14 = -value8 + value9 - value10 + value11;
      const ratio = 1 / (Math.hypot(value12, value13, value14) || 1);
      normals[value4] = value12 * ratio;
      normals[value4 + 1] = value13 * ratio;
      normals[value4 + 2] = value14 * ratio;
    }
  }
  meshNormals(part) {
    const positions2 = this.pos;
    const normals = this.nrm;
    const indices = this.idx;
    normals.fill(0, part.v0 * 3, part.v1 * 3);
    for (let index16 = part.i0; index16 < part.i1; index16 += 3) {
      const value4 = indices[index16] * 3;
      const value5 = indices[index16 + 1] * 3;
      const value6 = indices[index16 + 2] * 3;
      const value7 = positions2[value5] - positions2[value4];
      const value8 = positions2[value5 + 1] - positions2[value4 + 1];
      const value9 = positions2[value5 + 2] - positions2[value4 + 2];
      const value10 = positions2[value6] - positions2[value4];
      const value11 = positions2[value6 + 1] - positions2[value4 + 1];
      const value12 = positions2[value6 + 2] - positions2[value4 + 2];
      const value13 = value8 * value12 - value9 * value11;
      const value14 = value9 * value10 - value7 * value12;
      const value15 = value7 * value11 - value8 * value10;
      for (const item28 of [value4, value5, value6]) {
        normals[item28] += value13;
        normals[item28 + 1] += value14;
        normals[item28 + 2] += value15;
      }
    }
    for (let index17 = part.v0 * 3; index17 < part.v1 * 3; index17 += 3) {
      const ratio = 1 / (Math.hypot(normals[index17], normals[index17 + 1], normals[index17 + 2]) || 1);
      normals[index17] *= ratio;
      normals[index17 + 1] *= ratio;
      normals[index17 + 2] *= ratio;
    }
  }
  each(part, visitVertex) {
    const positions2 = this.pos;
    for (let index16 = part.v0; index16 < part.v1; index16++) {
      visitVertex(index16, positions2[index16 * 3], positions2[index16 * 3 + 1], positions2[index16 * 3 + 2]);
    }
  }
  move(part, matrix) {
    const elements = matrix.elements;
    const positions2 = this.pos;
    const normals = this.nrm;
    const smoothNormals = this.smo;
    for (let index16 = part.v0 * 3; index16 < part.v1 * 3; index16 += 3) {
      const value4 = positions2[index16];
      const value5 = positions2[index16 + 1];
      const value6 = positions2[index16 + 2];
      positions2[index16] = elements[0] * value4 + elements[4] * value5 + elements[8] * value6 + elements[12];
      positions2[index16 + 1] = elements[1] * value4 + elements[5] * value5 + elements[9] * value6 + elements[13];
      positions2[index16 + 2] = elements[2] * value4 + elements[6] * value5 + elements[10] * value6 + elements[14];
      for (const item28 of [normals, smoothNormals]) {
        const value7 = item28[index16];
        const value8 = item28[index16 + 1];
        const value9 = item28[index16 + 2];
        const value10 = elements[0] * value7 + elements[4] * value8 + elements[8] * value9;
        const value11 = elements[1] * value7 + elements[5] * value8 + elements[9] * value9;
        const value12 = elements[2] * value7 + elements[6] * value8 + elements[10] * value9;
        const ratio = 1 / (Math.hypot(value10, value11, value12) || 1);
        item28[index16] = value10 * ratio;
        item28[index16 + 1] = value11 * ratio;
        item28[index16 + 2] = value12 * ratio;
      }
    }
  }
  map(part, atlasRect, sampleUV) {
    const uv = new Float64Array(2);
    const metricScale = atlasRect.dens < 100 ? this.unit : 1;
    this.each(part, (x, y, z, w) => {
      sampleUV(x, y, z, w, uv);
      this.uv[x * 2] = uv[0];
      this.uv[x * 2 + 1] = uv[1];
      this.met[x * 3] = uv[0] * metricScale;
      this.met[x * 3 + 1] = uv[1] * metricScale;
    });
    this.mapped = this.mapped.filter(item28 => item28.v0 < part.v0 || item28.v1 > part.v1);
    this.mapped.push({
      v0: part.v0,
      v1: part.v1,
      rect: atlasRect
    });
  }
  weigh(part, sampleWeights) {
    const influencePairs = new Float32Array(8);
    this.each(part, (x, y, z, w) => {
      sampleWeights(y, z, w, influencePairs);
      const value4 = x * 4;
      for (let index16 = 0; index16 < 4; index16++) {
        this.si[value4 + index16] = influencePairs[index16 * 2];
        this.sw[value4 + index16] = influencePairs[index16 * 2 + 1];
      }
    });
  }
  mirror(sourcePart, mirrorBone, atlasOverride) {
    const mirroredPart = this.begin();
    const vertexOffset = this.nv - sourcePart.v0;
    const overlappingMappings = this.mapped.filter(item28 => item28.v0 < sourcePart.v1 && item28.v1 > sourcePart.v0);
    for (let index16 = sourcePart.v0; index16 < sourcePart.v1; index16++) {
      const value4 = this.dup(index16);
      this.pos[value4 * 3] *= -1;
      this.nrm[value4 * 3] *= -1;
      this.smo[value4 * 3] *= -1;
      this.aux[value4 * 4] *= -1;
      for (let index17 = 0; index17 < 4; index17++) {
        this.si[value4 * 4 + index17] = mirrorBone(this.si[value4 * 4 + index17]);
      }
      this.swap(value4);
    }
    for (let index18 = sourcePart.i0; index18 < sourcePart.i1; index18 += 3) {
      this.tri(this.idx[index18] + vertexOffset, this.idx[index18 + 2] + vertexOffset, this.idx[index18 + 1] + vertexOffset, this.noHull[index18 / 3]);
    }
    this.end(mirroredPart);
    for (const overlappingMapping of overlappingMappings) {
      this.mapped.push({
        v0: Math.max(overlappingMapping.v0, sourcePart.v0) + vertexOffset,
        v1: Math.min(overlappingMapping.v1, sourcePart.v1) + vertexOffset,
        rect: atlasOverride ?? overlappingMapping.rect
      });
    }
    return mirroredPart;
  }
  clip(part, signedDistance, rowStride = 0) {
    const vertexCount = part.v1 - part.v0;
    const distances = new Float64Array(vertexCount);
    this.each(part, (x, y, z, w) => {
      distances[x - part.v0] = signedDistance(y, z, w, x);
    });
    const originalDistances = distances.slice();
    const snapThreshold = .18;
    const isSeamVertex = value11 => rowStride > 0 && ((value11 - part.v0) % rowStride === 0 || (value11 - part.v0) % rowStride === rowStride - 1);
    for (let index16 = part.i0; index16 < part.i1; index16++) {
      const value4 = index16 - (index16 - part.i0) % 3;
      const value5 = this.idx[index16];
      const value6 = this.idx[value4 + (index16 - value4 + 1) % 3];
      const distance = distances[value5 - part.v0];
      const distance2 = distances[value6 - part.v0];
      if (distance * distance2 >= 0) {
        continue;
      }
      const ratio = distance / (distance - distance2);
      if (ratio < snapThreshold) {
        if (!isSeamVertex(value5)) {
          this.lerpInto(value5, value5, value6, ratio);
          distances[value5 - part.v0] = 0;
        }
      } else {
        if (ratio > 1 - snapThreshold && !isSeamVertex(value6)) {
          this.lerpInto(value6, value5, value6, ratio);
          distances[value6 - part.v0] = 0;
        }
      }
    }
    const originalIndices = this.idx.slice(part.i0, part.i1);
    const hullModes = this.noHull.slice(part.i0 / 3, part.i1 / 3);
    this.ni = part.i0;
    const edgeIntersections = new Map();
    const boundaryVertices = new Set();
    for (let index17 = 0; index17 < vertexCount; index17++) {
      if (distances[index17] === 0) {
        boundaryVertices.add(part.v0 + index17);
      }
    }
    const boundaryEdges = [];
    const intersectionVertex = (first, second) => {
      const [value11, value12] = first < second ? [first, second] : [second, first];
      const value13 = value11 * 1048576 + value12;
      let result2 = edgeIntersections.get(value13);
      if (result2 === undefined) {
        result2 = this.vtx(0, 0, 0);
        const distance3 = distances[value11 - part.v0];
        const distance4 = distances[value12 - part.v0];
        this.lerpInto(result2, value11, value12, distance3 / (distance3 - distance4));
        edgeIntersections.set(value13, result2);
        boundaryVertices.add(result2);
      }
      return result2;
    };
    const polygon = [];
    for (let index18 = 0; index18 < originalIndices.length; index18 += 3) {
      const items = [originalIndices[index18], originalIndices[index18 + 1], originalIndices[index18 + 2]];
      const items2 = items.map(item30 => distances[item30 - part.v0]);
      if (!(items2[0] === 0 && items2[1] === 0 && items2[2] === 0 ? originalDistances[items[0] - part.v0] + originalDistances[items[1] - part.v0] + originalDistances[items[2] - part.v0] >= 0 : items2[0] >= 0 && items2[1] >= 0 && items2[2] >= 0)) {
        polygon.length = 0;
        for (let index19 = 0; index19 < 3; index19++) {
          const item28 = items[index19];
          const item29 = items[(index19 + 1) % 3];
          const value7 = items2[index19];
          const value8 = items2[(index19 + 1) % 3];
          if (value7 <= 0) {
            polygon.push(item28);
          }
          if (value7 * value8 < 0) {
            polygon.push(intersectionVertex(item28, item29));
          }
        }
        for (let index20 = 1; index20 + 1 < polygon.length; index20++) {
          this.tri(polygon[0], polygon[index20], polygon[index20 + 1], hullModes[index18 / 3]);
        }
        for (let index21 = 0; index21 < polygon.length; index21++) {
          const value9 = polygon[index21];
          const value10 = polygon[(index21 + 1) % polygon.length];
          if (boundaryVertices.has(value9) && boundaryVertices.has(value10)) {
            boundaryEdges.push(value9, value10);
          }
        }
      }
    }
    const directedEdges = new Set();
    for (let index22 = 0; index22 < boundaryEdges.length; index22 += 2) {
      directedEdges.add(boundaryEdges[index22] * 1048576 + boundaryEdges[index22 + 1]);
    }
    let writeOffset = 0;
    for (let index23 = 0; index23 < boundaryEdges.length; index23 += 2) {
      if (!directedEdges.has(boundaryEdges[index23 + 1] * 1048576 + boundaryEdges[index23])) {
        boundaryEdges[writeOffset++] = boundaryEdges[index23];
        boundaryEdges[writeOffset++] = boundaryEdges[index23 + 1];
      }
    }
    boundaryEdges.length = writeOffset;
    this.end(part);
    const lastMapping = this.mapped[this.mapped.length - 1];
    if (lastMapping && lastMapping.v0 === part.v0) {
      lastMapping.v1 = part.v1;
    }
    return boundaryEdges;
  }
  rowEdges(part, columnSegments, row, reverse) {
    const edges = [];
    const rowStart = part.v0 + row * (columnSegments + 1);
    for (let index16 = 0; index16 < columnSegments; index16++) {
      if (reverse) {
        edges.push(rowStart + index16 + 1, rowStart + index16);
      } else {
        edges.push(rowStart + index16, rowStart + index16 + 1);
      }
    }
    return edges;
  }
  rim(edges, thickness, inset = 0, innerTint = .8, inheritMapping = true) {
    const part = this.begin();
    const positions2 = this.pos;
    const normals = this.nrm;
    const directionsByOffset = new Map();
    for (let index16 = 0; index16 < edges.length; index16 += 2) {
      const value4 = edges[index16] * 3;
      const value5 = edges[index16 + 1] * 3;
      const value6 = positions2[value5] - positions2[value4];
      const value7 = positions2[value5 + 1] - positions2[value4 + 1];
      const value8 = positions2[value5 + 2] - positions2[value4 + 2];
      for (const item28 of [value4, value5]) {
        const value9 = directionsByOffset.get(item28) ?? [0, 0, 0];
        value9[0] += value7 * normals[item28 + 2] - value8 * normals[item28 + 1];
        value9[1] += value8 * normals[item28] - value6 * normals[item28 + 2];
        value9[2] += value6 * normals[item28 + 1] - value7 * normals[item28];
        directionsByOffset.set(item28, value9);
      }
    }
    const directionsByPosition = new Map();
    const positionKey = value27 => `${Math.round(this.pos[value27] * 2e4)},${Math.round(this.pos[value27 + 1] * 2e4)},${Math.round(this.pos[value27 + 2] * 2e4)}`;
    for (const [item29, item30] of directionsByOffset) {
      const value10 = positionKey(item29);
      const value11 = directionsByPosition.get(value10);
      if (value11) {
        value11[0] += item30[0];
        value11[1] += item30[1];
        value11[2] += item30[2];
      } else {
        directionsByPosition.set(value10, [item30[0], item30[1], item30[2]]);
      }
    }
    const rimVertices = new Map();
    const includeHull = this.hull;
    for (const item31 of directionsByOffset.keys()) {
      const value12 = directionsByPosition.get(positionKey(item31));
      const ratio = 1 / (Math.hypot(value12[0], value12[1], value12[2]) || 1);
      const value13 = value12[0] * ratio;
      const value14 = value12[1] * ratio;
      const value15 = value12[2] * ratio;
      const ratio2 = item31 / 3;
      const value16 = this.nrm[item31];
      const value17 = this.nrm[item31 + 1];
      const value18 = this.nrm[item31 + 2];
      const value19 = this.dup(ratio2);
      const value20 = this.dup(ratio2);
      const pos = this.pos;
      const nrm = this.nrm;
      const col = this.col;
      const apply3 = (x, y, z) => {
        const value27 = value13 * y + value16 * z;
        const value28 = value14 * y + value17 * z;
        const value29 = value15 * y + value18 * z;
        const ratio3 = 1 / (Math.hypot(value27, value28, value29) || 1);
        this.smo[x * 3] = value27 * ratio3;
        this.smo[x * 3 + 1] = value28 * ratio3;
        this.smo[x * 3 + 2] = value29 * ratio3;
      };
      apply3(ratio2, .7, .7);
      apply3(value19, .7, .7);
      apply3(value20, .7, -.7);
      for (const item32 of [value19, value20]) {
        nrm[item32 * 3] = value13;
        nrm[item32 * 3 + 1] = value14;
        nrm[item32 * 3 + 2] = value15;
      }
      pos[value20 * 3] -= value16 * thickness;
      pos[value20 * 3 + 1] -= value17 * thickness;
      pos[value20 * 3 + 2] -= value18 * thickness;
      for (let index17 = 0; index17 < 3; index17++) {
        col[value19 * 3 + index17] *= .94;
        col[value20 * 3 + index17] *= innerTint;
      }
      this.srf[value19 * 3 + 2] = this.srf[value20 * 3 + 2] = -1;
      let result2 = 0;
      let result3 = 0;
      if (inset > 0) {
        result2 = this.dup(value20);
        result3 = this.dup(value20);
        for (const item33 of [result2, result3]) {
          this.nrm[item33 * 3] = -value16;
          this.nrm[item33 * 3 + 1] = -value17;
          this.nrm[item33 * 3 + 2] = -value18;
          for (let index18 = 0; index18 < 3; index18++) {
            this.col[item33 * 3 + index18] *= item33 === result3 ? .35 : .6;
          }
        }
        const value21 = inset * .3;
        this.pos[result3 * 3] -= value13 * inset + value16 * value21;
        this.pos[result3 * 3 + 1] -= value14 * inset + value17 * value21;
        this.pos[result3 * 3 + 2] -= value15 * inset + value18 * value21;
      }
      const items = [];
      if (includeHull) {
        for (const item34 of [0, .8]) {
          const value22 = this.dup(ratio2);
          for (let index19 = 0; index19 < 3; index19++) {
            this.pos[value22 * 3 + index19] += this.nrm[item31 + index19] * .0012;
          }
          apply3(value22, .87, -.5);
          this.ink[value22] *= item34;
          items.push(value22);
        }
      }
      rimVertices.set(ratio2, [value19, value20, result2, result3, ...items]);
    }
    for (let index20 = 0; index20 < edges.length; index20 += 2) {
      const value23 = rimVertices.get(edges[index20]);
      const value24 = rimVertices.get(edges[index20 + 1]);
      const value25 = includeHull ? 3 : 1;
      this.tri(value23[0], value23[1], value24[1], value25);
      this.tri(value23[0], value24[1], value24[0], value25);
      if (inset > 0) {
        this.tri(value23[2], value23[3], value24[3], 1);
        this.tri(value23[2], value24[3], value24[2], 1);
      }
      if (includeHull) {
        this.tri(value23[4], value24[4], value24[5], 2);
        this.tri(value23[4], value24[5], value23[5], 2);
      }
    }
    this.end(part);
    if (inheritMapping && edges.length) {
      const value26 = this.mapped.find(item35 => edges[0] >= item35.v0 && edges[0] < item35.v1);
      if (value26) {
        this.mapped.push({
          v0: part.v0,
          v1: part.v1,
          rect: value26.rect
        });
      }
    }
    return part;
  }
  measure(ringStarts, sides) {
    const positions2 = this.pos;
    const cloth = this.met;
    const unitScale = this.unit;
    const center = new Float64Array(3);
    const previousCenter = new Float64Array(3);
    let pathLength = 0;
    for (let index16 = 0; index16 < ringStarts.length; index16++) {
      const matches = ringStarts[index16] < 0;
      const value4 = matches ? -ringStarts[index16] - 1 : ringStarts[index16];
      const value5 = matches ? 1 : sides;
      center.fill(0);
      for (let index17 = 0; index17 < value5 * 3; index17++) {
        center[index17 % 3] += positions2[value4 * 3 + index17] / value5;
      }
      if (index16) {
        pathLength += unitScale * Math.hypot(center[0] - previousCenter[0], center[1] - previousCenter[1], center[2] - previousCenter[2]);
      }
      previousCenter.set(center);
      const value6 = matches ? 0 : unitScale * Math.PI * 2 * Math.hypot(positions2[value4 * 3] - center[0], positions2[value4 * 3 + 1] - center[1], positions2[value4 * 3 + 2] - center[2]);
      for (let index18 = 0; index18 < value5; index18++) {
        cloth[(value4 + index18) * 3] = value6 * index18 / sides;
        cloth[(value4 + index18) * 3 + 1] = pathLength;
      }
    }
  }
  sweep(path, sampleRadii, sides, options2 = {}) {
    const part = this.begin();
    const pointCount = path.length;
    const tangents = new Array(pointCount);
    for (let index16 = 0; index16 < pointCount; index16++) {
      const value4 = path[index16 > 0 ? index16 - 1 : options2.closed ? pointCount - 1 : 0];
      const value5 = path[index16 < pointCount - 1 ? index16 + 1 : options2.closed ? 0 : pointCount - 1];
      const ratio = 1 / (Math.hypot(value5[0] - value4[0], value5[1] - value4[1], value5[2] - value4[2]) || 1);
      tangents[index16] = [(value5[0] - value4[0]) * ratio, (value5[1] - value4[1]) * ratio, (value5[2] - value4[2]) * ratio];
    }
    let up = options2.up ?? (Math.abs(tangents[0][1]) < .9 ? [0, 1, 0] : [0, 0, 1]);
    const ringStarts = [];
    const appendRing = (value14, value15, value16, value17, value18, value19) => {
      if (value17 < 1e-6) {
        ringStarts.push(-this.vtx(value14[0], value14[1], value14[2], value15[0] * value19, value15[1] * value19, value15[2] * value19) - 1);
        return;
      }
      const items = [value16[1] * value15[2] - value16[2] * value15[1], value16[2] * value15[0] - value16[0] * value15[2], value16[0] * value15[1] - value16[1] * value15[0]];
      ringStarts.push(this.nv);
      for (let index21 = 0; index21 < sides; index21++) {
        const value20 = index21 / sides * Math.PI * 2 + (options2.twist ?? 0);
        let cosine = Math.cos(value20);
        let sine = Math.sin(value20);
        if (options2.sq) {
          const ratio3 = 1 / Math.pow(Math.abs(cosine) ** (2 + options2.sq * 6) + Math.abs(sine) ** (2 + options2.sq * 6), 1 / (2 + options2.sq * 6));
          cosine *= ratio3;
          sine *= ratio3;
        }
        const ratio4 = cosine / value17;
        const ratio5 = sine / value18;
        const ratio6 = 1 / Math.hypot(ratio4, ratio5);
        const value21 = ratio4 * ratio6;
        const value22 = ratio5 * ratio6;
        let result5 = items[0] * value21 + value16[0] * value22 + value15[0] * value19;
        let result6 = items[1] * value21 + value16[1] * value22 + value15[1] * value19;
        let result7 = items[2] * value21 + value16[2] * value22 + value15[2] * value19;
        const ratio7 = 1 / Math.hypot(result5, result6, result7);
        result5 *= ratio7;
        result6 *= ratio7;
        result7 *= ratio7;
        this.vtx(value14[0] + items[0] * cosine * value17 + value16[0] * sine * value18, value14[1] + items[1] * cosine * value17 + value16[1] * sine * value18, value14[2] + items[2] * cosine * value17 + value16[2] * sine * value18, result5, result6, result7);
      }
    };
    for (let index17 = 0; index17 < pointCount; index17++) {
      const tangent = tangents[index17];
      if (options2.ups) {
        up = options2.ups[index17];
      }
      const value6 = up[0] * tangent[0] + up[1] * tangent[1] + up[2] * tangent[2];
      let result2 = up[0] - tangent[0] * value6;
      let result3 = up[1] - tangent[1] * value6;
      let result4 = up[2] - tangent[2] * value6;
      const ratio2 = 1 / (Math.hypot(result2, result3, result4) || 1);
      result2 *= ratio2;
      result3 *= ratio2;
      result4 *= ratio2;
      up = [result2, result3, result4];
      const value7 = pointCount > 1 ? index17 / (pointCount - 1) : 0;
      const [value8, value9] = sampleRadii(value7, index17);
      const maxValue = Math.max(0, index17 - 1);
      const minValue = Math.min(pointCount - 1, index17 + 1);
      const value10 = Math.hypot(path[minValue][0] - path[maxValue][0], path[minValue][1] - path[maxValue][1], path[minValue][2] - path[maxValue][2]) || 1;
      const value11 = options2.closed ? 0 : -(sampleRadii(minValue / (pointCount - 1), minValue)[0] - sampleRadii(maxValue / (pointCount - 1), maxValue)[0]) / value10;
      if (options2.round === true && !options2.closed && index17 === 0 && value8 > 1e-6) {
        appendRing([path[0][0] - tangent[0] * value8, path[0][1] - tangent[1] * value8, path[0][2] - tangent[2] * value8], tangent, up, 0, 0, -1);
        appendRing([path[0][0] - tangent[0] * value8 * .6, path[0][1] - tangent[1] * value8 * .6, path[0][2] - tangent[2] * value8 * .6], tangent, up, value8 * .75, value9 * .75, -.8);
      }
      appendRing(path[index17], tangent, up, value8, value9, value8 < 1e-6 ? index17 === 0 ? -1 : 1 : value11);
      if (options2.round && !options2.closed && index17 === pointCount - 1 && value8 > 1e-6) {
        const value12 = path[index17];
        appendRing([value12[0] + tangent[0] * value8 * .6, value12[1] + tangent[1] * value8 * .6, value12[2] + tangent[2] * value8 * .6], tangent, up, value8 * .75, value9 * .75, .8);
        appendRing([value12[0] + tangent[0] * value8, value12[1] + tangent[1] * value8, value12[2] + tangent[2] * value8], tangent, up, 0, 0, 1);
      }
    }
    this.measure(ringStarts, sides);
    if (options2.closed) {
      ringStarts.push(ringStarts[0]);
    }
    for (let index18 = 0; index18 + 1 < ringStarts.length; index18++) {
      const ringStart = ringStarts[index18];
      const ringStart2 = ringStarts[index18 + 1];
      for (let index19 = 0; index19 < sides; index19++) {
        const value13 = (index19 + 1) % sides;
        if (!(ringStart < 0 && ringStart2 < 0)) {
          if (ringStart < 0) {
            this.tri(-ringStart - 1, ringStart2 + value13, ringStart2 + index19);
          } else {
            if (ringStart2 < 0) {
              this.tri(ringStart + index19, ringStart + value13, -ringStart2 - 1);
            } else {
              this.quad(ringStart + index19, ringStart + value13, ringStart2 + value13, ringStart2 + index19);
            }
          }
        }
      }
    }
    if (Math.min(...sampleRadii(.5, pointCount >> 1)) * this.unit < skeletonLimit5) {
      for (let index20 = part.v0; index20 < this.nv; index20++) {
        if (this.srf[index20 * 3 + 2] === 0) {
          this.srf[index20 * 3 + 2] = -.25;
        }
        this.ink[index20] = Math.min(this.ink[index20], .6);
      }
    }
    return this.end(part);
  }
  disc(center, normal, radiusU, radiusV, segments, up = [0, 1, 0]) {
    const part = this.begin();
    let axisUX = up[1] * normal[2] - up[2] * normal[1];
    let axisUY = up[2] * normal[0] - up[0] * normal[2];
    let axisUZ = up[0] * normal[1] - up[1] * normal[0];
    const inverseLength = 1 / (Math.hypot(axisUX, axisUY, axisUZ) || 1);
    axisUX *= inverseLength;
    axisUY *= inverseLength;
    axisUZ *= inverseLength;
    const axisVX = normal[1] * axisUZ - normal[2] * axisUY;
    const axisVY = normal[2] * axisUX - normal[0] * axisUZ;
    const axisVZ = normal[0] * axisUY - normal[1] * axisUX;
    const centerVertex = this.vtx(center[0], center[1], center[2], normal[0], normal[1], normal[2]);
    for (let index16 = 0; index16 < segments; index16++) {
      const value4 = index16 / segments * Math.PI * 2;
      const value5 = Math.cos(value4) * radiusU;
      const value6 = Math.sin(value4) * radiusV;
      this.vtx(center[0] + axisUX * value5 + axisVX * value6, center[1] + axisUY * value5 + axisVY * value6, center[2] + axisUZ * value5 + axisVZ * value6, normal[0], normal[1], normal[2]);
    }
    for (let index17 = 0; index17 < segments; index17++) {
      this.tri(centerVertex, centerVertex + 1 + index17, centerVertex + 1 + (index17 + 1) % segments);
    }
    return this.end(part);
  }
  block(center, halfSize, topScale = 1, matrix) {
    const part = this.begin();
    const faceBases = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]];
    for (const [faceBase, faceBase2, faceBase3] of faceBases) {
      const items = [];
      for (const [item28, item29] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const value4 = faceBase[0] + faceBase2[0] * item28 + faceBase3[0] * item29;
        const value5 = faceBase[1] + faceBase2[1] * item28 + faceBase3[1] * item29;
        const value6 = faceBase[2] + faceBase2[2] * item28 + faceBase3[2] * item29;
        const value7 = value5 > 0 ? topScale : 1;
        const value8 = this.vtx(center[0] + value4 * halfSize[0] * value7, center[1] + value5 * halfSize[1], center[2] + value6 * halfSize[2] * value7, faceBase[0], faceBase[1], faceBase[2]);
        const ratio = 1 / Math.sqrt(3);
        this.smo[value8 * 3] = value4 * ratio;
        this.smo[value8 * 3 + 1] = value5 * ratio;
        this.smo[value8 * 3 + 2] = value6 * ratio;
        items.push(value8);
      }
      this.tri(items[0], items[1], items[2]);
      this.tri(items[0], items[2], items[3]);
    }
    this.end(part);
    if (matrix) {
      this.move(part, matrix);
    }
    return part;
  }
  occlude(part, field, sampleRange, strength, tint = [.55, .42, .5]) {
    const positions2 = this.pos;
    const normals = this.nrm;
    const colors = this.col;
    for (let index16 = part.v0; index16 < part.v1; index16++) {
      const value4 = index16 * 3;
      let result2 = 0;
      let result3 = 1;
      let result4 = 0;
      for (let index17 = 1; index17 <= 3; index17++) {
        const value5 = sampleRange * (index17 / 3) ** 1.4;
        const value6 = field(positions2[value4] + normals[value4] * value5, positions2[value4 + 1] + normals[value4 + 1] * value5, positions2[value4 + 2] + normals[value4 + 2] * value5);
        result2 += Math.min(1, Math.max(0, (value5 - value6) / value5)) * result3;
        result4 += result3;
        result3 *= .8;
      }
      const minValue = Math.min(1, result2 / result4 * strength);
      colors[value4] *= 1 + (tint[0] - 1) * minValue;
      colors[value4 + 1] *= 1 + (tint[1] - 1) * minValue;
      colors[value4 + 2] *= 1 + (tint[2] - 1) * minValue;
    }
  }
  tint(part, sampleTint) {
    this.each(part, (x, y, z, w) => {
      const value4 = sampleTint(y, z, w, x);
      const value5 = x * 3;
      if (typeof value4 == "number") {
        this.col[value5] *= value4;
        this.col[value5 + 1] *= value4;
        this.col[value5 + 2] *= value4;
      } else {
        this.col[value5] *= value4[0];
        this.col[value5 + 1] *= value4[1];
        this.col[value5 + 2] *= value4[2];
      }
    });
  }
  cull(part, isHidden) {
    if (part.i1 !== this.ni) {
      throw new Error("cull: part is not the last one");
    }
    let writeOffset = part.i0;
    for (let index16 = part.i0; index16 < part.i1; index16 += 3) {
      const value4 = this.idx[index16];
      const value5 = this.idx[index16 + 1];
      const value6 = this.idx[index16 + 2];
      if (!(isHidden(value4) && isHidden(value5) && isHidden(value6))) {
        this.noHull[writeOffset / 3] = this.noHull[index16 / 3];
        this.idx[writeOffset++] = value4;
        this.idx[writeOffset++] = value5;
        this.idx[writeOffset++] = value6;
      }
    }
    this.ni = part.i1 = writeOffset;
  }
  drop(part, isBelow) {
    for (let index16 = part.i0; index16 < part.i1; index16 += 3) {
      const values2 = [this.idx[index16], this.idx[index16 + 1], this.idx[index16 + 2]].filter(isBelow);
      if (values2.length === 3) {
        this.idx[index16 + 1] = this.idx[index16 + 2] = this.idx[index16];
      } else {
        for (const item28 of values2) {
          this.below.add(item28);
        }
      }
    }
  }
  pack() {
    let writeOffset = 0;
    for (let index16 = 0; index16 < this.ni; index16 += 3) {
      const value4 = this.idx[index16];
      const value5 = this.idx[index16 + 1];
      const value6 = this.idx[index16 + 2];
      if (!(value4 === value5 && value5 === value6)) {
        this.noHull[writeOffset / 3] = this.noHull[index16 / 3];
        this.idx[writeOffset++] = value4;
        this.idx[writeOffset++] = value5;
        this.idx[writeOffset++] = value6;
      }
    }
    this.ni = writeOffset;
  }
  *flexed(remap, vertexCount) {
    const packedFlex = new Int8Array(vertexCount * 4);
    const packedTilt = new Int8Array(vertexCount * 4);
    const sampleFlex = this.work;
    const flexSample = new Float64Array(6);
    const neighborSample = new Float64Array(6);
    const sampleOffset = .004;
    if (!sampleFlex) {
      return [packedFlex, packedTilt];
    }
    const toSignedByte = value17 => Math.round(Math.max(-1, Math.min(1, value17)) * 127);
    for (let index16 = 0; index16 < this.nv; index16++) {
      if (index16 % 6e3 === 5999) {
        yield;
      }
      const value4 = remap[index16] * 4;
      const value5 = index16 * 3;
      if (value4 < 0) {
        continue;
      }
      const value6 = this.gives.get(index16);
      if (value6) {
        for (let index17 = 0; index17 < 3; index17++) {
          packedFlex[value4 + index17] = toSignedByte(value6[index17] / skeletonLimit4);
          packedTilt[value4 + index17] = toSignedByte(value6[4 + index17]);
        }
        packedFlex[value4 + 3] = value6[3];
        packedTilt[value4 + 3] = toSignedByte(value6[7] ?? 0);
        continue;
      }
      const value7 = this.pos[value5];
      const value8 = this.pos[value5 + 1];
      const value9 = this.pos[value5 + 2];
      const value10 = sampleFlex(value7, value8, value9, flexSample);
      const value11 = this.below.has(index16) ? .5 * Math.abs(value10) : 0;
      if (Math.abs(value10) < 1e-5 && !flexSample[5]) {
        continue;
      }
      let result2 = 0;
      let result3 = 0;
      for (let index18 = 0; index18 < 4; index18++) {
        const value12 = this.sw[index16 * 4 + index18];
        result3 += value12;
        if (skeletonObject6.has(this.si[index16 * 4 + index18])) {
          result2 += value12;
        }
      }
      result2 = flexSample[4] ? 1 - result2 / result3 : result2 / result3;
      if (result2 < .05) {
        continue;
      }
      const items = [sampleFlex(value7 + sampleOffset, value8, value9, neighborSample) - value10, sampleFlex(value7, value8 + sampleOffset, value9, neighborSample) - value10, sampleFlex(value7, value8, value9 + sampleOffset, neighborSample) - value10];
      const value13 = this.nrm[value5];
      const value14 = this.nrm[value5 + 1];
      const value15 = this.nrm[value5 + 2];
      const value16 = items[0] * value13 + items[1] * value14 + items[2] * value15;
      const ratio = -1.35 * result2 * (flexSample[0] * value13 + flexSample[1] * value14 + flexSample[2] * value15) / sampleOffset;
      for (let index19 = 0; index19 < 3; index19++) {
        packedFlex[value4 + index19] = toSignedByte(flexSample[index19] * (value10 - value11) * result2 / skeletonLimit4);
        packedTilt[value4 + index19] = toSignedByte((items[index19] - value16 * this.nrm[value5 + index19]) * ratio);
      }
      packedFlex[value4 + 3] = flexSample[3];
      packedTilt[value4 + 3] = toSignedByte(flexSample[5] * result2);
    }
    return [packedFlex, packedTilt];
  }
  *finish(isHead) {
    this.pack();
    const remap = new Int32Array(this.nv).fill(-1);
    const hullModes = this.noHull;
    const extraHullMode = isHead ? 3 : 2;
    const collectIndices = callback => {
      const items = [];
      for (let index20 = 0; index20 < this.ni; index20 += 3) {
        if (callback(hullModes[index20 / 3])) {
          items.push(this.idx[index20], this.idx[index20 + 1], this.idx[index20 + 2]);
        }
      }
      return items;
    };
    const surfaceIndices = collectIndices(value8 => value8 !== 2);
    const hullIndices = collectIndices(value8 => value8 === 0 || value8 === extraHullMode);
    let vertexCount = 0;
    for (const item28 of [surfaceIndices, hullIndices]) {
      for (const item29 of item28) {
        if (remap[item29] < 0) {
          remap[item29] = vertexCount++;
        }
      }
    }
    const positions2 = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    const colors = new Float32Array(vertexCount * 3);
    const surfaceProperties = new Float32Array(vertexCount * 3);
    const ink = new Float32Array(vertexCount);
    const smoothNormals = new Float32Array(vertexCount * 3);
    const skinIndices = new Uint16Array(vertexCount * 4);
    const skinWeights = new Float32Array(vertexCount * 4);
    const faceData = isHead ? new Float32Array(vertexCount * 4) : null;
    const clothData = new Float32Array(vertexCount * 3);
    const packedDepth = isHead ? null : new Int8Array(vertexCount * 4);
    yield;
    for (let index16 = 0; index16 < this.nv; index16++) {
      const value4 = remap[index16];
      if (value4 < 0) {
        continue;
      }
      const value5 = index16 * 3;
      const value6 = value4 * 3;
      const value7 = this.smo[value5] === 0 && this.smo[value5 + 1] === 0 && this.smo[value5 + 2] === 0;
      if (!(this.nrm[value5] ** 2 + this.nrm[value5 + 1] ** 2 + this.nrm[value5 + 2] ** 2 > .01)) {
        this.nrm[value5] = 0;
        this.nrm[value5 + 1] = 1;
        this.nrm[value5 + 2] = 0;
      }
      for (let index17 = 0; index17 < 3; index17++) {
        positions2[value6 + index17] = this.pos[value5 + index17];
        normals[value6 + index17] = this.nrm[value5 + index17];
        colors[value6 + index17] = this.col[value5 + index17];
        surfaceProperties[value6 + index17] = this.srf[value5 + index17];
        clothData[value6 + index17] = this.met[value5 + index17];
        smoothNormals[value6 + index17] = value7 ? this.nrm[value5 + index17] : this.smo[value5 + index17];
      }
      uvs[value4 * 2] = this.uv[index16 * 2];
      uvs[value4 * 2 + 1] = this.uv[index16 * 2 + 1];
      ink[value4] = this.ink[index16];
      let result2 = 0;
      for (let index18 = 0; index18 < 4; index18++) {
        result2 += this.sw[index16 * 4 + index18];
      }
      result2 = 1 / (result2 || 1);
      for (let index19 = 0; index19 < 4; index19++) {
        skinIndices[value4 * 4 + index19] = this.si[index16 * 4 + index19];
        skinWeights[value4 * 4 + index19] = this.sw[index16 * 4 + index19] * result2;
        if (faceData) {
          faceData[value4 * 4 + index19] = this.aux[index16 * 4 + index19];
        }
      }
      if (packedDepth) {
        packArmDepthAttribute(this.lie[index16], skinIndices, skinWeights, value4, packedDepth, this.hung);
      }
    }
    yield;
    const [packedFlex, packedTilt] = yield* this.flexed(remap, vertexCount);
    yield;
    const createIndexAttribute = values2 => {
      const value8 = vertexCount < 65536 ? new Uint16Array(values2.length) : new Uint32Array(values2.length);
      for (let index20 = 0; index20 < values2.length; index20++) {
        value8[index20] = remap[values2[index20]];
      }
      return new BufferAttribute(value8, 1);
    };
    const surfaceGeometry = new BufferGeometry();
    const hullGeometry = new BufferGeometry();
    const attachAttribute = (x, y, z) => {
      surfaceGeometry.setAttribute(x, y);
      if (z) {
        hullGeometry.setAttribute(x, y);
      }
    };
    attachAttribute("position", new BufferAttribute(positions2, 3), true);
    attachAttribute("normal", new BufferAttribute(normals, 3), true);
    attachAttribute("skinIndex", new BufferAttribute(skinIndices, 4), true);
    attachAttribute("skinWeight", new BufferAttribute(skinWeights, 4), true);
    attachAttribute("uv", new BufferAttribute(uvs, 2), false);
    attachAttribute("color", new BufferAttribute(colors, 3), false);
    attachAttribute("aSurf", new BufferAttribute(surfaceProperties, 3), false);
    attachAttribute("aCloth", new BufferAttribute(clothData, 3), false);
    if (faceData) {
      attachAttribute("aFace", new BufferAttribute(faceData, 4), true);
    }
    if (packedDepth) {
      attachAttribute("aLie", new BufferAttribute(packedDepth, 4, true), true);
    }
    attachAttribute("aFlex", new BufferAttribute(packedFlex, 4, true), true);
    if (!isHead) {
      attachAttribute("aTilt", new BufferAttribute(packedTilt, 4, true), false);
    }
    hullGeometry.setAttribute("aSmooth", new BufferAttribute(smoothNormals, 3));
    if (!isHead) {
      surfaceGeometry.setAttribute("aSmooth", hullGeometry.getAttribute("aSmooth"));
    }
    hullGeometry.setAttribute("aInk", new BufferAttribute(ink, 1));
    surfaceGeometry.setIndex(createIndexAttribute(surfaceIndices));
    hullGeometry.setIndex(createIndexAttribute(hullIndices));
    return {
      geo: surfaceGeometry,
      hull: hullGeometry,
      remap
    };
  }
}
// Replace each head ink value in place with -1 minus that value, then append body attributes and offset body indices to share one surface index across two draw ranges and keep a separate ink index.
function combineAthleteGeometry(head, body) {
  const headVertexCount = head.geo.getAttribute("position").count;
  const vertexCount = headVertexCount + body.geo.getAttribute("position").count;
  const attributes = new Map();
  const geometries = {
    head: new BufferGeometry(),
    body: new BufferGeometry(),
    ink: new BufferGeometry()
  };
  const headInk = head.hull.getAttribute("aInk").array;
  for (let index = 0; index < headInk.length; index++) {
    headInk[index] = -1 - headInk[index];
  }
  for (const [item, item2, item3] of [[head.geo, [geometries.head], 0], [head.hull, [geometries.ink], 0], [body.geo, [geometries.body], headVertexCount], [body.hull, [geometries.ink], headVertexCount]]) {
    for (const [item4, item5] of Object.entries(item.attributes)) {
      let result = attributes.get(item4);
      if (!result) {
        attributes.set(item4, result = new BufferAttribute(new item5.array.constructor(vertexCount * item5.itemSize), item5.itemSize, item5.normalized));
      }
      result.array.set(item5.array, item3 * item5.itemSize);
      for (const item6 of item2) {
        item6.setAttribute(item4, result);
      }
    }
  }
  const combineIndices = (first, second) => {
    const index2 = first.index;
    const index3 = second.index;
    const target = new (vertexCount < 65536 ? Uint16Array : Uint32Array)(index2.count + index3.count);
    target.set(index2.array);
    for (let index4 = 0; index4 < index3.count; index4++) {
      target[index2.count + index4] = index3.array[index4] + headVertexCount;
    }
    return new BufferAttribute(target, 1);
  };
  const surfaceIndex = combineIndices(head.geo, body.geo);
  const headIndexCount = head.geo.index.count;
  geometries.head.setIndex(surfaceIndex);
  geometries.head.setDrawRange(0, headIndexCount);
  geometries.body.setIndex(surfaceIndex);
  geometries.body.setDrawRange(headIndexCount, surfaceIndex.count - headIndexCount);
  geometries.ink.setIndex(combineIndices(head.hull, body.hull));
  return {
    ...geometries,
    whole: surfaceIndex.count
  };
}
function skeletonHelper8(items, y, z = false) {
  const catmullRomCurve3 = new CatmullRomCurve3(items.map(item => new Vector3(item[0], item[1], item[2])), z, "centripetal");
  const items2 = [];
  const vector3 = new Vector3();
  for (let index = 0; index < (z ? y : y + 1); index++) {
    catmullRomCurve3.getPoint(index / y, vector3);
    items2.push([vector3.x, vector3.y, vector3.z]);
  }
  return items2;
}
const skeletonTable2 = [0, 11.2, -.4];
const skeletonLimit6 = -4;
const skeletonLimit7 = 25;
const skeletonLimit8 = 52;
const skeletonHelper9 = (callback, y, z) => {
  let result = 2;
  let result2 = 13.5;
  for (let index = 0; index < 14; index++) {
    const ratio = (result + result2) / 2;
    if (callback(y, z, ratio) < 0) {
      result = ratio;
    } else {
      result2 = ratio;
    }
  }
  return (result + result2) / 2;
};
const skeletonHelper10 = (x, y, z) => x.bend * proportionsHelper6(8, 9.2, z) * proportionsHelper7(y, 10.1, 2.5);
// Build symmetric and bent head surfaces, facial landmarks and a smoother field for normals, converting bind-space samples from metres to head units and distances back to metres.
function createHeadFields(athlete, body) {
  const {
    face
  } = athlete.look;
  const dimensions = body.d;
  const femininity = body.fem;
  const params = resolveFaceParameters(athlete, femininity);
  const lines = face.lines ?? 0;
  const metresPerUnit = proportionsHelper33(dimensions, athlete.body);
  const originY = dimensions.hipsY + dimensions.spine + dimensions.chest + dimensions.neck + dimensions.head;
  const chinY = params.chinY;
  const mouthY = params.my;
  const cranium = new BodyDistanceField(true).ell([0, 14.5, -1 - .5 * params.back], [params.skull, 8 + params.top, 9.3 + .5 * params.back], 1, [-.13 * params.slope, 0, 0]).ell([(.43 + .05 * params.boxy) * params.skull, 14.9 + .5 * params.top, -2.6 - .6 * params.back], [4.4, 5.3 + .4 * params.top + .9 * params.boxy, 6.7 + .4 * params.back], 2.6);
  const axisZ = 1;
  const profileMinY = chinY - 1.2;
  const profileMaxY = 19.6;
  const chinHalfWidth = params.chinW * 1.5 + proportionsHelper5(.95, .6, femininity);
  const meanBrowY = (params.by + params.bY) / 2;
  const halfWidthProfile = new CubicProfile(profileMinY, profileMaxY, [profileMinY, chinY + .5, (chinY + .5 + params.jawY) / 2, params.jawY, (params.jawY + params.cheekY) / 2, params.cheekY, params.ey + .35, params.ey + 2, 16.6, profileMaxY], [params.chinW * 1.35 + .7, chinHalfWidth, proportionsHelper5(chinHalfWidth, params.jawW, .52) + (params.chinR < 1 ? .5 : .36), params.jawW, proportionsHelper5(params.jawW, params.cheekW, .55) - .55 * params.hollow + .35 * params.full, params.cheekW, Math.min(params.cheekW, params.temple) - .3 * params.notch, params.temple, params.skull - .25, params.skull - 1], 60);
  const frontZProfile = new CubicProfile(profileMinY, profileMaxY, [profileMinY, chinY + .7, mouthY - 1.3, mouthY + .4, params.nw + .4, params.cheekY + .4, params.ey + .75, meanBrowY, meanBrowY + 2.2, 17.8, profileMaxY], [params.chinZ - 1.9, params.chinZ - .5, 7.95 + (params.chinZ - 8.8) * .5 + .35 * params.muz, 8.4 + .5 * params.muz, 8.05 + .25 * params.muz, 7.9, 8.05, 8.4 + .3 * params.ridge, 8.6 - .3 * params.slope, 8.15 - .85 * params.slope, 7.15 - 1.3 * params.slope], 60);
  const sectionExponent = new CubicProfile(profileMinY, profileMaxY, [chinY, params.jawY, params.cheekY, 13.1, 16.5], [2.1, params.box - .1, params.box, params.box - .1, 2.25 + .2 * params.boxy], 30);
  const faceTurnProfile = new CubicProfile(-1, 19, [chinY - .4, chinY + 1.4, mouthY - .2, Math.min(mouthY + 2.2, params.cheekY - 1.6), params.cheekY - 1.3, params.cheekY + .3, params.ey + .5, meanBrowY + .4, Math.max(meanBrowY + 1.6, 15.8), 17.6, 19], [params.chinW * .9 + .5, params.chinW + 1.05, (params.mw + params.jawW) / 2 - .45, (params.mw + params.cheekW) / 2 - .35 - .3 * params.hollow + .5 * params.full, params.cheekW - 1.8 + .6 * params.full, params.cheekW - .8 + .2 * params.full, Math.min(params.ex + .9 * params.ew + .45, params.temple - .75), Math.min(params.bX + .15, params.temple - .7), params.temple - 1.25, params.temple - 1.8, params.temple - 2.8], 40);
  const rearDepthProfile = new CubicProfile(profileMinY, profileMaxY, [0, params.jawY, 7, 9.5, 13, 17], [2.2, 2.6, 3.4, 5.6, 7.2, 6.5], 30);
  const jawFrontZ = params.chinZ - 1.7;
  const jawSlope = (params.jawY - .95 - chinY) / (jawFrontZ - .2);
  const jawNormalScale = 1 / Math.hypot(1, jawSlope);
  const jawSmoothing = .35 + 1.35 * params.jawR;
  const baseHeadField = (x, y, z) => {
    const value = cranium.at(x, y, z);
    if (y > 21 || y < profileMinY - 3) {
      return value;
    }
    const value2 = Math.abs(x);
    const value3 = z - axisZ;
    const ratio = value2 / halfWidthProfile.at(y);
    const value4 = value3 > 0 ? value3 / (frontZProfile.at(y) - axisZ) : -value3 / rearDepthProfile.at(y);
    const maxValue = Math.max(ratio, value4);
    let result = -5;
    if (maxValue > 1e-4) {
      const value5 = sectionExponent.at(y);
      const value6 = maxValue * Math.pow(1 + Math.pow(Math.min(ratio, value4) / maxValue, value5), 1 / value5);
      result = Math.sqrt(value2 * value2 + value3 * value3) * (1 - 1 / value6);
    }
    result = proportionsHelper9(result, (chinY - .05 + (jawFrontZ - z) * jawSlope - y) * jawNormalScale, jawSmoothing);
    return proportionsHelper8(value, proportionsHelper9(result, (y - 18.4) * .8, 2.5), 2.2);
  };
  const noseWingRadius = .36 * params.nx + .12;
  const noseBaseZ = frontZProfile.at(params.nw);
  const noseWingZ = proportionsHelper5(noseBaseZ, params.nz, .38) - .1;
  const bridgeZProfile = new CubicProfile(params.ny - 1.2, params.ry + 1.8, [params.ny - 1.2, params.ny, (params.ny + params.ry) / 2, params.ry, params.ry + 1.8], [params.nz - .4, params.nz - .12, (params.nz + params.nr) / 2 + .55 * params.hump, params.nr, params.nr - .15], 40);
  const bridgeTopY = params.ry + 2.6;
  const noseSideSlope = (params.nx - .8 * noseWingRadius - .6 * params.nt) / Math.max(.8, params.nz - noseBaseZ - .4);
  const noseFloorY = params.nw - .72 * noseWingRadius;
  const noseFloorZ = noseBaseZ + .2;
  const noseFloorSlope = (params.ny - .8 * params.nt - noseFloorY) / Math.max(.6, params.nz - .5 * params.nt - noseFloorZ);
  const floorNormalScale = 1 / Math.hypot(1, noseFloorSlope);
  const nostrilZ = proportionsHelper5(noseFloorZ, params.nz - .5 * params.nt, .4);
  const bridgeField = (x, y, z) => {
    if (y > bridgeTopY || y < params.ny - 2.6 || z < 5) {
      return 5;
    }
    const value = bridgeZProfile.at(y);
    const value2 = proportionsHelper6(11, params.ny + .4, y);
    const value3 = proportionsHelper5(params.nb, .6 * params.nt, value2);
    const value4 = proportionsHelper5(.55, noseSideSlope, value2);
    let result = proportionsHelper9((Math.abs(x) - value3 - (value - z) * value4) / Math.sqrt(1 + value4 * value4), (z - value) * .93, .32);
    result = proportionsHelper9(result, (noseFloorY + (z - noseFloorZ) * noseFloorSlope - y) * floorNormalScale, .3);
    return proportionsHelper9(result, y - bridgeTopY + .9, .8);
  };
  const headWithBridge = (x, y, z) => {
    const value = baseHeadField(x, y, z);
    if (z > 5 && y < bridgeTopY) {
      return proportionsHelper8(value, bridgeField(x, y, z), .55);
    }
    return value;
  };
  const surfacePoint = (x, y, z = 0) => [x, y, skeletonHelper9(baseHeadField, x, y) + z];
  const eyeRadius = params.ew * .95 + .08;
  const eyeFrontZ = skeletonHelper9(baseHeadField, params.ex, params.ey) - .2 - .42 * params.deep;
  const makeFaceField = value => {
    const bodyDistanceField = new BodyDistanceField(true, headWithBridge);
    bodyDistanceField.stroke(surfacePoint(params.bx - .5, params.by), surfacePoint(4.8, params.bY - .25), 1.35, .1 + .62 * params.ridge);
    bodyDistanceField.ell([params.ex - .05, params.ey + .3, eyeFrontZ + 1.6], [2.6, 1.9, 2.05], .8, undefined, true);
    bodyDistanceField.ell([params.ex, params.ey - .03, eyeFrontZ - eyeRadius], [params.ew * 1.08 + .12, eyeRadius * .94, eyeRadius], .32);
    bodyDistanceField.stroke(surfacePoint(5.5, params.ey + .2), surfacePoint(6.3, params.ey + .5), 1.35, -.42 * params.notch);
    bodyDistanceField.stroke(surfacePoint(params.cheekW - .75, params.cheekY + .2), surfacePoint(params.cheekW - 2.7, params.cheekY - .75), value ? 2 : 1.5, .12 + (value ? .22 : .5) * params.bone);
    if (params.hollow > .02 && !value) {
      bodyDistanceField.stroke(surfacePoint(params.cheekW - .9, params.cheekY - 3.1), surfacePoint(3.8, mouthY + .7), 1.9, -.72 * params.hollow);
    }
    if (params.full > .02 && !value) {
      bodyDistanceField.stroke(surfacePoint(4.2, 6.9), surfacePoint(4.2, 6.6), 2.7, .62 * params.full);
    }
    bodyDistanceField.stroke(surfacePoint(5.9, 13.9), surfacePoint(6.2, 15.7), 2.1, (value ? -.25 : -.7) * params.dent);
    const value2 = .55 * params.muz;
    bodyDistanceField.ell([0, mouthY + .35, 5.8], [2.8, 2.4, 3.1 + value2], 1.6);
    bodyDistanceField.cap([.4, mouthY + .16 + params.lu * .5, 8.72 - .3 * params.lu + value2], [params.mw * .82, mouthY + .05, 8 + .5 * value2], .26 + .42 * params.lu, .12, .4);
    bodyDistanceField.cap([0, mouthY - .16 - params.ll * .45, 8.62 - .3 * params.ll + .9 * value2], [params.mw * .76, mouthY - .05, 7.95 + .5 * value2], .28 + .42 * params.ll, .14, .4);
    bodyDistanceField.stroke([0, mouthY, 9.25 + value2], [params.mw - .35, mouthY, 8.3 + .5 * value2], .42, -.3);
    bodyDistanceField.stroke(surfacePoint(0, mouthY - 1.55 - .3 * params.ll, .5), surfacePoint(1.4, mouthY - 1.5 - .3 * params.ll, .4), 1, -.34);
    bodyDistanceField.stroke(surfacePoint(0, mouthY + 1.9, .7), surfacePoint(0, mouthY + 1.1 + .4 * params.lu, .8), .45, -.14);
    if (params.chinR < 1) {
      bodyDistanceField.box([0, chinY + 1.05, params.chinZ - 1.35], [params.chinW, 1.2, 1.35], .8, 1.1);
    } else {
      bodyDistanceField.ell([0, chinY + 1.22, params.chinZ - 1.5], [params.chinW * .9 + proportionsHelper5(.95, .6, femininity), 1.3, 1.5], 1.5);
    }
    if (params.cleft > 0) {
      bodyDistanceField.stroke([0, chinY + 1.9, params.chinZ], [0, chinY + .4, params.chinZ - .2], .6, -.34 * params.cleft);
    }
    if (params.under > .1 && !value) {
      bodyDistanceField.ell([0, chinY + .75 - .95 * params.under, 4.1], [4.3, 1.9, 4.1], 2);
    }
    bodyDistanceField.ell([0, params.ny, params.nz - .95 * params.nt], [params.nt, .86 * params.nt, params.nt], .5);
    bodyDistanceField.ell([params.nx - .8 * noseWingRadius, params.nw, noseWingZ], [.8 * noseWingRadius, .86 * noseWingRadius, 1.2 * noseWingRadius], .28, [0, .3, 0]);
    const value3 = value ? .5 : 1;
    if (params.jowl > .05) {
      bodyDistanceField.stroke(surfacePoint(params.chinW + 2.1, chinY + 2.3), surfacePoint(params.jawW - .7, params.jawY + .4), 1.9, .62 * value3 * params.jowl).stroke(surfacePoint(params.chinW + .95, chinY + 1.7), surfacePoint(params.chinW + .85, chinY + .6), .9, -.34 * value3 * params.jowl);
    }
    if (params.fold > .3) {
      bodyDistanceField.stroke(surfacePoint(params.nx + 1.6, params.nw - .4), surfacePoint(params.mw + 1.75, mouthY + .3), 1.2, .34 * value3 * params.fold);
    }
    if (!value) {
      if (params.fold > .05) {
        bodyDistanceField.stroke(surfacePoint(params.nx + .3, params.nw + .1), surfacePoint(params.mw + .75, mouthY), .75, -.26 * params.fold);
      }
      if (params.bag > .05) {
        bodyDistanceField.stroke(surfacePoint(params.ex - .9, params.ey - 1.45, -.3), surfacePoint(params.ex + 1.1, params.ey - 1.4, -.3), .75, .36 * params.bag);
      }
    }
    return bodyDistanceField.at;
  };
  const symmetricFace = makeFaceField(false);
  const smoothedFace = makeFaceField(true);
  const skullField = params.bend === 0 ? symmetricFace : (x, y, z) => symmetricFace(x - skeletonHelper10(params, y, z), y, z);
  const unitsPerMetre = 1 / metresPerUnit;
  return {
    sc: metresPerUnit,
    oy: originY,
    fem: femininity,
    D: params,
    age: lines,
    soft: proportionsHelper4(params.full),
    framed: ["beard", "full_beard", "muttonchops"].includes(athlete.look.facialHair) ? 1 : 0,
    skull: skullField,
    half: symmetricFace,
    form: smoothedFace,
    cran: baseHeadField,
    z: (first, second) => skeletonHelper9(skullField, first, second),
    turn: faceTurnProfile,
    bind: (x, y, z) => skullField(x * unitsPerMetre, (y - originY) * unitsPerMetre, z * unitsPerMetre) * metresPerUnit,
    eye: {
      x: params.ex,
      y: params.ey,
      w: params.ew,
      hu: params.eu / params.ew,
      hl: params.el / params.ew,
      a: params.eo,
      tilt: params.tilt,
      skew: params.ep,
      r: eyeRadius,
      z: eyeFrontZ - eyeRadius
    },
    mouth: {
      y: mouthY,
      w: params.mw
    },
    nose: [params.ny, params.nt, params.nx, params.nw],
    nostril: [.47 * params.nx, noseFloorY + (nostrilZ - noseFloorZ) * noseFloorSlope + .04, nostrilZ],
    brow: params.by,
    lips: value => {
      const minValue = Math.min(1.25, Math.abs(value) / params.mw);
      return (params.mc + (value > 0 ? params.ms : -.2 * params.ms)) * minValue * minValue * proportionsHelper6(2.2, 1.25, Math.abs(value) / params.mw) - .05 * Math.exp(-((value / .5) ** 2));
    }
  };
}
function skeletonHelper11(first, second) {
  const value = first.D;
  const value2 = [10, 15, 23, 44][second];
  const value3 = [[3, 2, 7, 4], [4, 3, 11, 6], [6, 6, 20, 8], [9, 11, 40, 13]][second];
  const value4 = value.chinY + 2.2;
  const value5 = 15.2;
  let result = skeletonTable2[2];
  for (; first.skull(0, value4 - .6, result) > -.7 && result < 6;) {
    result += .2;
  }
  const apply = value17 => proportionsHelper5(result + .6, skeletonTable2[2], proportionsHelper6(value4, value4 + 4.4, value17));
  const value6 = skeletonHelper9(first.skull, value.mw, value.my) - apply(value.my);
  const value7 = proportionsHelper13(value2, 0, Math.PI, value17 => 1 + 2.6 * proportionsHelper6(1.25, .6, value17) + 1.4 * proportionsHelper7(value17, 0, .3), Math.atan2(value.mw, value6));
  const th = new Float64Array(2 * value2 + 1);
  let corner = 0;
  for (let index = 0; index <= value2; index++) {
    th[value2 + index] = value7[index];
    th[value2 - index] = -value7[index];
    if (Math.abs(value7[index] - Math.atan2(value.mw, value6)) < 1e-6) {
      corner = index;
    }
  }
  const value8 = value3[0] + value3[1] + value3[2] + value3[3] + 1;
  const items = new Float64Array(value8 + 1).fill(value4);
  const float64Array = new Float64Array(value8 + 1);
  const float64Array2 = new Float64Array(value8 + 1);
  const slit = value3[0] + value3[1];
  const apply2 = value17 => Math.atan2(value17 - skeletonTable2[1], 8.6);
  const value9 = .006;
  const value10 = proportionsHelper13(value3[0], -1.25, 0, value17 => 1 + 2 * proportionsHelper6(-.7, -.2, value17));
  const value11 = proportionsHelper13(value3[1], value4, value.my, value17 => 1 + 1.6 * proportionsHelper6(value.my - 2, value.my - .4, value17));
  const value12 = proportionsHelper13(value3[2], value.my, value5, value17 => 1 + 1.3 * proportionsHelper6(value.my + 1.6, value.my + .5, value17) + .7 * proportionsHelper7(value17, value.nw - .5, 1) + 1.1 * proportionsHelper7(value17, value.ey, 2.2));
  const value13 = proportionsHelper13(value3[3], 0, Math.PI / 2, () => 1);
  for (let index2 = 0; index2 <= value3[0]; index2++) {
    float64Array[index2] = value10[index2];
    float64Array2[index2] = proportionsHelper5(-1.15, apply2(value4), index2 / value3[0]);
  }
  for (let index3 = 1; index3 <= value3[1]; index3++) {
    const value14 = value3[0] + index3;
    items[value14] = value11[index3];
    float64Array2[value14] = apply2(value11[index3]);
  }
  items[slit] -= value9;
  for (let index4 = 0; index4 <= value3[2]; index4++) {
    const value15 = slit + 1 + index4;
    items[value15] = value12[index4];
    float64Array2[value15] = apply2(value12[index4]);
  }
  items[slit + 1] += value9;
  for (let index5 = 1; index5 <= value3[3]; index5++) {
    const value16 = slit + 1 + value3[2] + index5;
    items[value16] = value5;
    float64Array[value16] = value13[index5];
    float64Array2[value16] = proportionsHelper5(apply2(value5), Math.PI / 2, index5 / value3[3]);
  }
  return {
    th,
    Y: items,
    F: float64Array,
    B: float64Array2,
    O: items.map(apply),
    slit,
    corner
  };
}
// Mirror the sampled half-head, refine normals near the nose and lips, then cut covered triangles and the mouth slit before lining the opening without an outline.
function* buildHeadSkin(mesh, head, detail, faceRect, isHiddenByHairOrHat) {
  mesh.unit = head.sc;
  const {
    D: params
  } = head;
  const {
    th: azimuths,
    Y: rowHeights,
    F: frontElevations,
    B: backElevations,
    O: rowDepths,
    slit: lowerLipRow,
    corner: mouthHalfColumns
  } = skeletonHelper11(head, detail);
  const columns = azimuths.length - 1;
  const rows = rowHeights.length - 1;
  const stride = columns + 1;
  const middleColumn = columns / 2;
  const writeRay = (x, y, z) => {
    const azimuth = azimuths[middleColumn + y];
    const value = proportionsHelper6(1.5, 2.3, azimuth);
    const value2 = proportionsHelper5(frontElevations[x], backElevations[x], value);
    const cosine = Math.cos(value2);
    z[0] = 0;
    z[1] = proportionsHelper5(rowHeights[x], skeletonTable2[1], value);
    z[2] = proportionsHelper5(rowDepths[x], skeletonTable2[2], value);
    z[3] = Math.sin(azimuth) * cosine;
    z[4] = Math.sin(value2);
    z[5] = Math.cos(azimuth) * cosine;
  };
  const useCraniumAtBack = value => (x, y, z) => (z < -2 ? head.cran : value)(x, y, z);
  const halfRadii = proportionsHelper12(useCraniumAtBack(head.half), rows, middleColumn, writeRay, 9, 15, .006);
  const ray = new Float64Array(6);
  const headRange = mesh.grid(rows, columns, (x, y, z) => {
    const value = Math.abs(y - middleColumn);
    const value2 = halfRadii[x * (middleColumn + 1) + value];
    writeRay(x, value, ray);
    z[0] = (ray[0] + ray[3] * value2) * (y < middleColumn ? -1 : 1);
    z[1] = ray[1] + ray[4] * value2;
    z[2] = ray[2] + ray[5] * value2;
  });
  yield;
  const normals = mesh.nrm;
  const positions2 = mesh.pos;
  const fineNormalWeights = new Float32Array(headRange.v1 - headRange.v0);
  const normalStep = detail > 2 ? 2 : 1;
  const rowOf = value => Math.floor((value - headRange.v0) / stride);
  const relativeColumn = value => (value - headRange.v0) % stride - middleColumn;
  mesh.fieldNormals(headRange, useCraniumAtBack(head.form), .52, value => relativeColumn(value) >= 0 && relativeColumn(value) % normalStep === 0 && rowOf(value) % normalStep === 0);
  const averageNormal = (first, second) => {
    for (let index = first * 3; index < first * 3 + 3; index++) {
      normals[index] = (normals[index - second * 3] + normals[index + second * 3]) / 2;
    }
  };
  if (normalStep > 1) {
    for (const item of [false, true]) {
      mesh.each(headRange, value => {
        if (relativeColumn(value) >= 0) {
          if (item) {
            if (rowOf(value) % 2) {
              averageNormal(value, stride);
            }
          } else {
            if (rowOf(value) % 2 === 0 && relativeColumn(value) % 2) {
              averageNormal(value, 1);
            }
          }
        }
      });
    }
  }
  mesh.each(headRange, (x, y, z, w) => {
    if (relativeColumn(x) >= 0 && w > 3) {
      fineNormalWeights[x - headRange.v0] = Math.max(proportionsHelper7(y, 0, 2.6) * proportionsHelper6(params.ny - 2, params.ny - 1, z) * proportionsHelper6(params.ry + 1.3, params.ry - .7, z), .7 * proportionsHelper7(z, params.my, 1.6) * proportionsHelper6(params.mw + 1, params.mw - .5, y)) * proportionsHelper6(3, 6, w);
    }
  });
  yield;
  const coarseNormals = normals.slice(headRange.v0 * 3, headRange.v1 * 3);
  mesh.fieldNormals(headRange, head.form, .1, value => fineNormalWeights[value - headRange.v0] > .02);
  mesh.each(headRange, (x, y, z, w) => {
    if (relativeColumn(x) < 0) {
      return;
    }
    const value = x * 3;
    const value2 = value - headRange.v0 * 3;
    const value3 = (x - 2 * relativeColumn(x)) * 3;
    const value4 = fineNormalWeights[x - headRange.v0] > .02 ? fineNormalWeights[x - headRange.v0] : 0;
    const value5 = proportionsHelper5(coarseNormals[value2], normals[value], value4);
    let result = proportionsHelper5(coarseNormals[value2 + 1], normals[value + 1], value4);
    let result2 = proportionsHelper5(coarseNormals[value2 + 2], normals[value + 2], value4);
    if (!detail && result < -.25 && w > 7 && z > params.my - 1) {
      result = -.25;
      result2 = Math.max(result2, .6);
    }
    const ratio = 1 / (Math.hypot(value5, result, result2) || 1);
    normals[value] = value5 * ratio;
    normals[value + 1] = normals[value3 + 1] = result * ratio;
    normals[value + 2] = normals[value3 + 2] = result2 * ratio;
    normals[value3] = value3 === value ? normals[value] : -normals[value];
  });
  yield;
  mesh.each(headRange, (x, y, z, w) => {
    positions2[x * 3] += skeletonHelper10(params, z, w);
    if (frontElevations[rowOf(x)] === 0 && w > 2) {
      positions2[x * 3 + 1] += head.lips(y) * proportionsHelper7(rowHeights[rowOf(x)], params.my, 2.4);
    }
  });
  mesh.map(headRange, faceRect, (item2, index, item3, item4, item5) => {
    const azimuth = azimuths[(item2 - headRange.v0) % stride];
    const angle = Math.atan2(index - skeletonTable2[0], item4 - skeletonTable2[2]);
    item5[0] = ((Math.abs(azimuth) > 3 ? azimuth : angle) / (Math.PI * 2) + .5) * faceRect.w;
    item5[1] = proportionsHelper3((item3 - skeletonLimit6) / (skeletonLimit7 - skeletonLimit6), 0, 1) * faceRect.h;
  });
  mesh.each(headRange, (x, y, z, w) => {
    const value = x * 4;
    mesh.aux[value] = proportionsHelper6(0, 2, w);
    mesh.aux[value + 1] = y;
    mesh.aux[value + 2] = frontElevations[rowOf(x)] === 0 && Math.abs(azimuths[(x - headRange.v0) % stride]) < 1.5 ? rowHeights[rowOf(x)] : z;
    mesh.srf[x * 3] = 0;
    mesh.ink[x] = .62 - .3 * proportionsHelper6(3, 8, w) + .14 * proportionsHelper6(8.6, 9.6, w);
    const value2 = proportionsHelper6(4.8, 3.8, Math.abs(y)) * proportionsHelper6(params.my + .5, params.my + 1.8, z) * proportionsHelper6(params.by + 2.2, params.by + 1, z) * proportionsHelper6(5, 6, w);
    if (value2 > 0) {
      mesh.ink[x] *= 1 - value2 * proportionsHelper6(.8, .25, head.cran(y, z, w));
    }
  });
  const covered = new Uint8Array(headRange.v1 - headRange.v0);
  const onMouthSlit = value => (rowOf(value) === lowerLipRow || rowOf(value) === lowerLipRow + 1) && Math.abs(relativeColumn(value)) <= mouthHalfColumns;
  mesh.each(headRange, (x, y, z, w) => {
    covered[x - headRange.v0] = isHiddenByHairOrHat(y, z, w) ? 1 : 0;
  });
  mesh.cull(headRange, value => covered[value - headRange.v0] === 1);
  mesh.cull(headRange, onMouthSlit);
  const savedHull = mesh.hull;
  mesh.hull = false;
  const firstLipVertex = headRange.v0 + lowerLipRow * stride + middleColumn - mouthHalfColumns;
  const liningProfile = [[0, 0], [0, 1], [stride, 1], [stride, 0]];
  const mouthLining = mesh.grid(3, mouthHalfColumns * 2, (x, y, z) => {
    const value = (firstLipVertex + y + liningProfile[x][0]) * 3;
    const ratio = (y - mouthHalfColumns) / mouthHalfColumns;
    const value2 = liningProfile[x][1] * (.12 + .75 * (1 - ratio * ratio));
    z[0] = positions2[value] * (1 - .05 * liningProfile[x][1]);
    z[1] = positions2[value + 1];
    z[2] = positions2[value + 2] - value2;
  });
  mesh.hull = savedHull;
  mesh.each(mouthLining, value => {
    const value2 = (value - mouthLining.v0) % (mouthHalfColumns * 2 + 1);
    const value3 = firstLipVertex + value2;
    mesh.nrm[value * 3] = 0;
    mesh.nrm[value * 3 + 1] = 0;
    mesh.nrm[value * 3 + 2] = 1;
    mesh.aux[value * 4] = 1;
    mesh.aux[value * 4 + 1] = mesh.pos[value3 * 3];
    mesh.aux[value * 4 + 2] = mesh.aux[(value - mouthLining.v0 < 2 * (mouthHalfColumns * 2 + 1) ? value3 : value3 + stride) * 4 + 2];
    mesh.aux[value * 4 + 3] = 1;
    mesh.ink[value] = 0;
    mesh.srf[value * 3] = 0;
  });
  return headRange;
}
const skeletonLimit9 = 4.8;
const skeletonLimit10 = 7.2;
const skeletonTable3 = [1.6, 3.6];
const skeletonTable4 = [[-.95, .9, 0], [-.85, 1.9, 0], [-.3, 2.7, 0], [.6, 3, 0], [1.45, 2.6, 0], [1.9, 1.65, 0], [1.92, .55, 0], [1.62, -.6, 0], [1.12, -1.6, 0], [.72, -2.45, 0], [.1, -3, 0], [-.52, -2.75, 0], [-.9, -1.95, 0], [-1.05, -1, 0], [-1.1, 0, 0]];
const skeletonTable5 = [[.8, -1], [1, -.12], [.98, .2], [.88, .26], [.77, -.06], [.68, -.12], [.56, .2], [.44, .06], [.33, -.55], [.15, -.72]];
const skeletonTable6 = [[0, 1, 3, 6, 8], [0, 1, 3, 5, 6, 8], [0, 1, 2, 3, 5, 6, 7, 8], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]];
function skeletonHelper12(items, y, z, w) {
  const {
    D: value
  } = y;
  const value2 = value.ear * proportionsHelper5(1, .92, y.fem);
  const value3 = 6.85 + 3 * value2 + value.earY;
  const value4 = -.95;
  const value5 = [9, 13, 22, 36][z];
  const values = skeletonTable6[z];
  const apply = value17 => {
    let result = 7;
    for (let index5 = 0; index5 < 12; index5++) {
      result -= y.skull(result, value3 - .5, value17) * .9;
    }
    return result;
  };
  const value6 = apply(value4 + 1);
  const value7 = apply(value4 - 1.6);
  const value8 = .5 * value.out + (value7 - value6) / 2.6;
  const value9 = skeletonHelper8(skeletonTable4.map(([item, item2]) => [item, item2 < -1 ? -1 + (item2 + 1) * proportionsHelper5(1, value.lobe, .35) : item2, 0]), value5, true);
  const value10 = .25;
  const value11 = items.begin();
  const nv = items.nv;
  const lookup = new Map();
  const apply2 = (first, second) => {
    const [value17, value18] = value9[first];
    const value19 = second[0];
    const value20 = proportionsHelper6(-.1, -.9, value17);
    const value21 = proportionsHelper6(-1.5, -2.4, value18);
    const value22 = value10 - .3 * (1 - value19);
    const value23 = .1 - .35 * (1 - value19);
    const value24 = value22 + (value17 - value22) * value19;
    const value25 = value23 + (value18 - value23) * value19;
    const value26 = Math.max(0, value24 + 1.05) * value8;
    const value27 = second[1] > 0 && value19 > .7 ? 1 - .75 * value20 : 1;
    const value28 = .42 * proportionsHelper7(value19, .7, .4) * value20 * proportionsHelper7(value25, -.45, 1.1);
    const value29 = value.swell * proportionsHelper7(value25, 1.4, 2.6) * proportionsHelper6(.1, .6, value19) * proportionsHelper6(1.05, .85, value19);
    const value30 = second[1] === -1 ? -.5 : value26 + proportionsHelper5(proportionsHelper5(second[1] * value27, second[1] > 0 ? .12 : 0, value21 * (value19 > .4 ? 1 : 0)), .42 + .1 * Math.sin(first * 1.9), value29) + value28;
    const {
      lean
    } = value;
    const value31 = items.vtx(value6 - .12 + (second[1] === -1 ? Math.min(value26 * .35, .5) - .45 : value30) * 1, value3 + (value25 * Math.cos(lean) - value24 * Math.sin(lean) * -.2) * value2, value4 - (value24 + value25 * lean) * value2);
    items.ink[value31] = .55;
    items.srf[value31 * 3] = 0;
    items.aux[value31 * 4 + 3] = value19 < .9 ? .5 : 0;
    lookup.set(value31, [value24 + skeletonTable3[0], value25 + skeletonTable3[1]]);
    return value31;
  };
  for (const value12 of values) {
    for (let index = 0; index < value5; index++) {
      apply2(index, skeletonTable5[value12]);
    }
  }
  const value13 = apply2(0, [0, -.75]);
  for (let index2 = 0; index2 + 1 < values.length; index2++) {
    for (let index3 = 0; index3 < value5; index3++) {
      const value14 = nv + index2 * value5 + index3;
      const value15 = nv + index2 * value5 + (index3 + 1) % value5;
      items.quad(value15, value14, value14 + value5, value15 + value5);
    }
  }
  const value16 = nv + (values.length - 1) * value5;
  for (let index4 = 0; index4 < value5; index4++) {
    items.tri(value16 + (index4 + 1) % value5, value16 + index4, value13);
  }
  items.end(value11);
  items.meshNormals(value11);
  items.map(value11, w, (item, index5, item2, item3, item4) => {
    const value17 = lookup.get(item);
    item4[0] = value17[0];
    item4[1] = value17[1];
  });
  return value11;
}
const skeletonTable7 = ["jaw", "smileL", "smileR", "frown", "wide", "pucker", "lipUp", "lipDown", "browInL", "browInR", "browOutL", "browOutR", "squint", "sneerL", "sneerR", "puff"];
// Write 16 XYZ displacement triples in expression order for a head-space point, using signed height from the lip seam to separate upper and lower lip motion.
function sampleFacialExpressionDeltas(head, pointX, pointY, pointZ, deltas, lipOffsetY = pointY - head.mouth.y - head.lips(pointX)) {
  deltas.fill(0);
  const frontWeight = proportionsHelper6(1.5, 5, pointZ);
  if (pointZ < -1.8) {
    return;
  }
  const {
    D: params
  } = head;
  const absX = Math.abs(pointX);
  const side = pointX < 0 ? -1 : 1;
  const mouthY = params.my;
  const mouthHalfWidth = params.mw;
  const relativeX = absX / mouthHalfWidth;
  const lipArc = relativeX < 1 ? Math.sqrt(1 - relativeX * relativeX) : 0;
  const radialFalloff = (x, y, z) => {
    const ratio = ((absX - x) ** 2 + (pointY - y) ** 2) / (z * z);
    if (ratio < 1) {
      return (1 - ratio) ** 2;
    }
    return 0;
  };
  const leftWeight = proportionsHelper6(-.5, .5, pointX);
  const addDelta = (value27, value28, value29, value30, value31 = 1) => {
    deltas[value27 * 3] += value28 * value31;
    deltas[value27 * 3 + 1] += value29 * value31;
    deltas[value27 * 3 + 2] += value30 * value31;
  };
  {
    const value = proportionsHelper6(mouthY + 3.2, mouthY - 2.6, pointY);
    const value2 = (lipOffsetY < 0 ? proportionsHelper5(value, 1, lipArc) : proportionsHelper5(value, 0, lipArc)) * proportionsHelper6(-1.8, 2.6, pointZ);
    const value3 = .1 * value2;
    const value4 = pointY - 7.6;
    const value5 = pointZ + .6;
    const value6 = Math.cos(value3) - 1;
    const sine = Math.sin(value3);
    addDelta(0, -side * .16 * radialFalloff(4.4, mouthY, 2.6) * frontWeight, value4 * value6 - value5 * sine, value5 * value6 + value4 * sine);
  }
  if (frontWeight !== 0) {
    {
      const value7 = radialFalloff(mouthHalfWidth + .1, mouthY, 2.7) * frontWeight;
      const value8 = radialFalloff(mouthHalfWidth + .3, mouthY + .1, 2.25) * frontWeight;
      const value9 = radialFalloff(4.3, params.cheekY - 1.7, 2.6) * frontWeight;
      const value10 = side * (value7 * .52 + value9 * .2);
      const value11 = value8 * .68 + value9 * .42;
      const value12 = -value7 * .32 + value9 * .42;
      addDelta(1, value10, value11, value12, leftWeight);
      addDelta(2, value10, value11, value12, 1 - leftWeight);
    }
    {
      const value13 = radialFalloff(mouthHalfWidth, mouthY, 2.4) * frontWeight;
      addDelta(3, side * value13 * .12, -value13 * .6, 0);
      addDelta(3, 0, .28 * radialFalloff(0, mouthY - 2.2, 2) * frontWeight, .22 * radialFalloff(0, mouthY - 2.4, 1.8) * frontWeight);
    }
    {
      const value14 = radialFalloff(mouthHalfWidth, mouthY, 2.8) * frontWeight;
      addDelta(4, side * value14 * .55, 0, -value14 * .26);
    }
    {
      const value15 = proportionsHelper6(mouthHalfWidth + 2.6, mouthHalfWidth * .9, Math.hypot(pointX, (pointY - mouthY) * 1.2)) * frontWeight;
      addDelta(5, -side * value15 * Math.min(absX, mouthHalfWidth) * .33, 0, radialFalloff(0, mouthY, 2.6) * .42 * frontWeight);
    }
    if (lipOffsetY > 0) {
      const value16 = Math.pow(lipArc, .8) * proportionsHelper6(2.3, 0, lipOffsetY) * frontWeight;
      addDelta(6, 0, .42 * value16, .06 * value16);
    } else {
      const value17 = Math.pow(lipArc, .8) * proportionsHelper6(-2.1, 0, lipOffsetY) * frontWeight;
      addDelta(7, 0, -.5 * value17, .05 * value17);
    }
    {
      const value18 = proportionsHelper6(params.ey + .55, params.ey + 1.45, pointY) * proportionsHelper6(17.6, params.ey + 3.05, pointY) * frontWeight;
      const value19 = proportionsHelper6(params.bX - .6, params.bx + .4, absX) * value18;
      const value20 = (value18 - value19) * proportionsHelper6(8, 6.2, absX);
      if (value18 > 0) {
        addDelta(8, side * .3 * value19, value19, -.12 * value19, leftWeight);
        addDelta(9, side * .3 * value19, value19, -.12 * value19, 1 - leftWeight);
        addDelta(10, 0, value20, 0, leftWeight);
        addDelta(11, 0, value20, 0, 1 - leftWeight);
      }
    }
    {
      const value21 = radialFalloff(3.6, params.ey - 1.65, 2.1) * frontWeight;
      addDelta(12, 0, value21 * .4, value21 * .2);
    }
    {
      const value22 = radialFalloff(params.nx, params.nw, 1.8) * frontWeight;
      const value23 = radialFalloff(1.6, mouthY + 1.2, 1.7) * frontWeight * (lipOffsetY > 0 ? 1 : 0);
      const value24 = side * value22 * .14;
      const value25 = value22 * .4 + value23 * .22;
      addDelta(13, value24, value25, -value22 * .06, leftWeight);
      addDelta(14, value24, value25, -value22 * .06, 1 - leftWeight);
    }
    {
      const value26 = radialFalloff(4.2, 5.6, 2.8) * frontWeight;
      addDelta(15, side * value26 * .45, 0, value26 * .45);
    }
  }
}
function skeletonHelper13(x, y, z) {
  const pos = x.pos;
  for (let index = z.v0 * 3; index < z.v1 * 3; index += 3) {
    pos[index] *= y.sc;
    pos[index + 1] = pos[index + 1] * y.sc + y.oy;
    pos[index + 2] *= y.sc;
  }
  for (let index2 = z.v0; index2 < z.v1; index2++) {
    if (x.sw[index2 * 4] === 1 && x.si[index2 * 4] === 0) {
      x.si[index2 * 4] = facesValue1.head;
    }
  }
}
const skeletonHelper14 = (first, second) => Math.atan2(first - skeletonTable2[0], second - skeletonTable2[2]);
const skeletonValue1 = Math.PI / 180;
const skeletonValue2 = Math.PI;
const skeletonSettings1 = {
  soft: [[0, 18.7], [14, 18.65], [28, 18.35], [38, 17.5], [46, 16.1], [53, 14.7], [59, 13.5]],
  round: [[0, 18.45], [16, 18.25], [31, 17.5], [43, 16.1], [52, 14.5], [60, 12.8]],
  high: [[0, 18.5], [9, 18.75], [18, 19.4], [28, 20.1], [36, 20], [43, 18.6], [49, 16.1], [55, 14.3], [60, 13.2]],
  peak: [[0, 17.4], [6, 17.8], [15, 18.7], [27, 19], [36, 18.4], [44, 16.7], [51, 14.9], [58, 13.6]],
  sharp: [[0, 18], [22, 18], [37, 17.85], [42.5, 17.6], [45, 17], [46.5, 15.8], [48.5, 14.6], [52, 14], [56, 13.75], [59, 13.1]]
};
const skeletonTable8 = [[66, 11.3], [70, 9.6], [75, 8.8], [81, 9.1], [90, 12.4], [104, 13.2], [118, 11], [132, 8.8], [148, 7.6], [162, 7.2], [172, 6.5], [180, 6.1]];
const skeletonTable9 = [[66, 11.2], [71, 9.9], [76, 9.7], [81, 10.4], [90, 12.6], [104, 13.2], [118, 10.8], [132, 8.4], [148, 7.1], [162, 6.6], [173, 5.9], [180, 5.6]];
const skeletonHelper15 = (items, second = 90) => new CubicProfile(0, skeletonValue2, items.map(item => item[0] * skeletonValue1), items.map(item => item[1]), second);
const skeletonSettings2 = {
  buzz: {
    top: skeletonHelper15([[0, 9], [52, 12.4], [90, 13], [120, 10.8], [150, 9], [180, 8.6]]),
    most: .86,
    step: .9
  },
  fade: {
    top: skeletonHelper15([[0, 9], [48, 14.6], [64, 15.7], [90, 16], [112, 14.8], [134, 12.4], [155, 11.1], [180, 10.7]]),
    most: 1,
    step: 1.05
  },
  flattop: {
    top: skeletonHelper15([[0, 9], [48, 14.6], [64, 15.6], [90, 15.9], [130, 15.4], [180, 14.8]]),
    most: 1,
    step: 1.25
  },
  undercut: {
    top: skeletonHelper15([[0, 9], [50, 14.4], [90, 14.6], [124, 12.6], [180, 11.4]]),
    most: .7,
    step: 1.15
  },
  mohawk: {
    top: skeletonHelper15([[0, 9], [50, 15.4], [90, 15.8], [124, 13.6], [180, 11.6]]),
    most: .5,
    step: 1.2
  },
  frohawk: {
    top: skeletonHelper15([[0, 9], [50, 15.6], [90, 16.6], [124, 15], [180, 13.4]]),
    most: .66,
    step: 1.15
  },
  cornrows: {
    top: skeletonHelper15([[0, 9], [90, 9], [180, 5]]),
    most: .3,
    step: 1
  }
};
const skeletonTable10 = [1, .7, .44, .22, .08, 0, 0];
const skeletonSettings3 = {
  stripe: [[[-50, 14.3], [-66, 14.5], [-92, 14.4], [-120, 13.6]]],
  slashes: [[[-58, 15.4], [-72, 16.9], [-92, 18.3]], [[-61, 14.1], [-76, 15.6], [-98, 17]]],
  twin: [[[-60, 13.6], [-84, 14.9], [-112, 14.3]], [[-66, 12.6], [-88, 13.9], [-112, 13.1], [-134, 11.2]]],
  bolt: [[[-54, 14.9], [-72, 16.4], [-82, 14.9], [-104, 16.6]]],
  steps: [[[-60, 15.7], [-114, 15.4]], [[-60, 14.5], [-96, 14.3]], [[-60, 13.3], [-78, 13.2]]],
  arrow: [[[-58, 16.1], [-74, 14.5], [-60, 13]], [[-74, 16.5], [-91, 14.6], [-76, 12.9]]]
};

export { AthleteMeshBuilder, AthleteSkinSkeleton, BodyFlexUniforms, buildHeadSkin, combineAthleteGeometry, createAthleteWeightSamplers, createHeadFields, sampleFacialExpressionDeltas, skeletonHelper1, skeletonHelper12, skeletonHelper13, skeletonHelper14, skeletonHelper15, skeletonHelper2, skeletonHelper3, skeletonHelper4, skeletonHelper5, skeletonHelper6, skeletonHelper8, skeletonLimit10, skeletonLimit4, skeletonLimit6, skeletonLimit7, skeletonLimit8, skeletonLimit9, skeletonSettings1, skeletonSettings2, skeletonSettings3, skeletonSource1, skeletonTable10, skeletonTable2, skeletonTable3, skeletonTable7, skeletonTable8, skeletonTable9, skeletonValue1, skeletonValue2 }
