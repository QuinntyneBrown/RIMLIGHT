// Accumulate and normalize the four strongest bone weights per vertex. See issues 073.

import { bindArmAngle, bindLegAngle } from './rig.js'
import { athleteBoneIndex, helperBoneIndex } from './skeleton.js'
import { mixBodyValue, smoothBodyStep, unitBodyValue } from './fields.js'

const accumulatedWeights = new Float32Array(128);
const weightedBoneIndices = [];
let boneWeightScale = 1;
// Apply the active blend scale, skip contributions at or below 0.001 and record each contributing bone once in first-seen order.
const accumulateBoneWeight = (boneIndex2, weight) => {
  const scaledWeight = weight * boneWeightScale;
  if (!(scaledWeight <= .001)) {
    if (accumulatedWeights[boneIndex2] === 0) {
      weightedBoneIndices.push(boneIndex2);
    }
    accumulatedWeights[boneIndex2] += scaledWeight;
  }
};
// Write four alternating bone and weight pairs in descending weight order, preserving first-seen ties, padding with zeros and clearing the accumulator before mesh packing normalizes the weights.
const writeTopFourInfluences = influencePairs => {
  for (let index = 0; index < 4; index++) {
    let result = -1;
    for (let index2 = 0; index2 < weightedBoneIndices.length; index2++) {
      if (accumulatedWeights[weightedBoneIndices[index2]] > 0 && (result < 0 || accumulatedWeights[weightedBoneIndices[index2]] > accumulatedWeights[weightedBoneIndices[result]])) {
        result = index2;
      }
    }
    if (result < 0) {
      influencePairs[index * 2] = 0;
      influencePairs[index * 2 + 1] = 0;
      continue;
    }
    influencePairs[index * 2] = weightedBoneIndices[result];
    influencePairs[index * 2 + 1] = accumulatedWeights[weightedBoneIndices[result]];
    accumulatedWeights[weightedBoneIndices[result]] = -1;
  }
  for (const weightedBoneIndice of weightedBoneIndices) {
    accumulatedWeights[weightedBoneIndice] = 0;
  }
  weightedBoneIndices.length = 0;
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
      blendThroughJoint(y ? athleteBoneIndex.armL : athleteBoneIndex.armR, y ? helperBoneIndex.elbL : helperBoneIndex.elbR, y ? athleteBoneIndex.foreL : athleteBoneIndex.foreR, smoothBodyStep(upperArmLength - value, upperArmLength + value, x), z);
      return;
    }
    if (x < upperArmLength + forearmLength - value2) {
      const value3 = smoothBodyStep(upperArmLength + forearmLength * .34, upperArmLength + forearmLength * .86, x);
      accumulateBoneWeight(y ? athleteBoneIndex.foreL : athleteBoneIndex.foreR, z * (1 - value3));
      accumulateBoneWeight(y ? helperBoneIndex.twiL : helperBoneIndex.twiR, z * value3);
      return;
    }
    if (x < upperArmLength + forearmLength + value2) {
      const value4 = smoothBodyStep(upperArmLength + forearmLength - value2, upperArmLength + forearmLength + value2, x);
      accumulateBoneWeight(y ? helperBoneIndex.twiL : helperBoneIndex.twiR, z * (1 - value4));
      accumulateBoneWeight(y ? athleteBoneIndex.handL : athleteBoneIndex.handR, z * value4);
      return;
    }
    const value5 = upperArmLength + forearmLength + palmLength;
    const value6 = smoothBodyStep(value5 - .008 * rigHeight, value5 + .008 * rigHeight, x);
    const value7 = smoothBodyStep(value5 + dimensions.fingers * .34, value5 + dimensions.fingers * .5, x);
    accumulateBoneWeight(y ? athleteBoneIndex.handL : athleteBoneIndex.handR, z * (1 - value6));
    accumulateBoneWeight(y ? athleteBoneIndex.fingL : athleteBoneIndex.fingR, z * value6 * (1 - value7));
    accumulateBoneWeight(y ? helperBoneIndex.fi2L : helperBoneIndex.fi2R, z * value6 * value7);
  };
  const weightLeg = (x, y, z) => {
    const value = .04 * rigHeight;
    if (x < thighLength + value) {
      blendThroughJoint(y ? athleteBoneIndex.thighL : athleteBoneIndex.thighR, y ? helperBoneIndex.kneL : helperBoneIndex.kneR, y ? athleteBoneIndex.shinL : athleteBoneIndex.shinR, smoothBodyStep(thighLength - value, thighLength + value, x), z);
      return;
    }
    const value2 = smoothBodyStep(thighLength + shinLength - .03 * rigHeight, thighLength + shinLength + .012 * rigHeight, x);
    accumulateBoneWeight(y ? athleteBoneIndex.shinL : athleteBoneIndex.shinR, z * (1 - value2));
    accumulateBoneWeight(y ? athleteBoneIndex.footL : athleteBoneIndex.footR, z * value2);
  };
  const weightSpineChain = (first, second) => {
    const value = smoothBodyStep(spineY - .045 * rigHeight, spineY + .04 * rigHeight, first);
    const value2 = smoothBodyStep(chestY - .045 * rigHeight, chestY + .03 * rigHeight, first);
    const value3 = smoothBodyStep(neckY - .008 * rigHeight, neckY + .022 * rigHeight, first);
    const value4 = smoothBodyStep(headY - .018 * rigHeight, headY + .014 * rigHeight, first);
    accumulateBoneWeight(athleteBoneIndex.hips, second * (1 - value));
    accumulateBoneWeight(athleteBoneIndex.spine, second * value * (1 - value2));
    accumulateBoneWeight(athleteBoneIndex.chest, second * value2 * (1 - value3));
    accumulateBoneWeight(athleteBoneIndex.neck, second * value3 * (1 - value4));
    accumulateBoneWeight(athleteBoneIndex.head, second * value4);
  };
  const sampleLegInfluenceAndDistance = (x, y, z) => {
    const value = x - hipHalf;
    const value2 = y - hipJointY;
    const value3 = value * legAxisX + value2 * legAxisY;
    const magnitude = Math.sqrt(Math.max(0, value * value + value2 * value2 + z * z * .6 - value3 * value3));
    return [smoothBodyStep(-.05 * rigHeight, .055 * rigHeight, value3) * (1 - smoothBodyStep(.062 * rigHeight, .125 * rigHeight, magnitude)), value3];
  };
  const weightTorso = (x, y, z, w) => {
    const boneWeightScale2 = boneWeightScale;
    for (const extraTorsoInfluence of extraTorsoInfluences) {
      const value = extraTorsoInfluence.at(x, y, z);
      if (value > 0) {
        accumulateBoneWeight(extraTorsoInfluence.bone, value);
        boneWeightScale *= 1 - value;
      }
    }
    const matches = x >= 0;
    const value2 = Math.abs(x);
    const value3 = value2 - shoulderHalf;
    const value4 = y - shoulderY;
    const value5 = value3 * armAxisX + value4 * armAxisY;
    const magnitude = Math.sqrt(Math.max(0, value3 * value3 + value4 * value4 + z * z - value5 * value5));
    const value6 = 1 - smoothBodyStep(.034 * rigHeight, .085 * rigHeight, magnitude);
    const value7 = value6 * smoothBodyStep(-.002 * rigHeight, .018 * rigHeight, value4) * smoothBodyStep(-.078 * rigHeight, -.018 * rigHeight, value5);
    const value8 = (1 - value7) * value6 * mixBodyValue(.46 * smoothBodyStep(-.05 * rigHeight, .02 * rigHeight, value5), .95 * smoothBodyStep(-.046 * rigHeight, -.014 * rigHeight, value5), smoothBodyStep(-.024 * rigHeight, 0, value3));
    let result = 1 - value8 - value7;
    accumulateBoneWeight(matches ? helperBoneIndex.shoL : helperBoneIndex.shoR, value8);
    accumulateBoneWeight(matches ? helperBoneIndex.girL : helperBoneIndex.girR, value7);
    const value9 = smoothBodyStep(.022 * rigHeight, .075 * rigHeight, value2) * smoothBodyStep(.735 * rigHeight, .785 * rigHeight, y) * (1 - smoothBodyStep(neckY, neckY + .02 * rigHeight, y)) * .85;
    accumulateBoneWeight(matches ? athleteBoneIndex.clavL : athleteBoneIndex.clavR, result * value9);
    result *= 1 - value9;
    if (y < hipJointY + .06 * rigHeight) {
      const [value10] = sampleLegInfluenceAndDistance(value2, y, z);
      const value11 = value10 * (1 - w * .22);
      const value12 = .5 * (1 - smoothBodyStep(0, .035 * rigHeight, value2));
      const value13 = value11 * .5 * result;
      accumulateBoneWeight(matches ? helperBoneIndex.hipL : helperBoneIndex.hipR, value13 * 2 * (1 - value12));
      accumulateBoneWeight(matches ? helperBoneIndex.hipR : helperBoneIndex.hipL, value13 * 2 * value12);
      result *= 1 - value11;
    }
    weightSpineChain(y, result);
    boneWeightScale = boneWeightScale2;
  };
  const weightArmFromShoulder = (first, second) => {
    const value = smoothBodyStep(.006 * rigHeight, .078 * rigHeight, first);
    if (value < 1) {
      accumulateBoneWeight(second ? helperBoneIndex.shoL : helperBoneIndex.shoR, 1 - value);
      accumulateBoneWeight(second ? athleteBoneIndex.armL : athleteBoneIndex.armR, value);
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
      const value2 = smoothBodyStep(first - .01 * rigHeight, first + .045 * rigHeight, y);
      boneWeightScale = value2;
      if (value2 > 0) {
        weightTorso(x, y, z, 1);
      }
      boneWeightScale = 1 - value2;
      const [value3, value4] = sampleLegInfluenceAndDistance(value, y, z);
      const value5 = smoothBodyStep(0, .05 * rigHeight, value4);
      const maxValue = Math.max(value3, value5 * (1 - smoothBodyStep(-.02 * rigHeight, 0, -value4)));
      const value6 = .5 * (1 - smoothBodyStep(0, .03 * rigHeight, value)) * (1 - smoothBodyStep(second - .004 * rigHeight, second + .016 * rigHeight, value4));
      if (value4 > .105 * rigHeight) {
        weightLeg(value4, matches, 1);
      } else {
        for (const [item, item2] of [[matches, 1 - value6], [!matches, value6]]) {
          if (!(item2 <= 0)) {
            blendThroughJoint(athleteBoneIndex.hips, item ? helperBoneIndex.hipL : helperBoneIndex.hipR, item ? athleteBoneIndex.thighL : athleteBoneIndex.thighR, maxValue * (1 - value6 * .5), item2);
          }
        }
      }
      boneWeightScale = 1;
      writeTopFourInfluences(w);
    },
    sleeve: (value, value2, value3, value4, value5, value6) => {
      boneWeightScale = value5;
      if (value5 > 0) {
        weightTorso(value, value2, value3, 1);
      }
      boneWeightScale = 1 - value5;
      if (value5 < 1) {
        weightArmFromShoulder(value4, value >= 0);
      }
      boneWeightScale = 1;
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
const singleBoneSampler = bone => (x, y, z, w) => {
  w.fill(0);
  w[0] = bone;
  w[1] = 1;
};
const twoBoneSampler = (fromBone, toBone, blend) => (x, y, z, w) => {
  const value = unitBodyValue(blend(x, y, z));
  w.fill(0);
  w[0] = fromBone;
  w[1] = 1 - value;
  w[2] = toBone;
  w[3] = value;
};

export { createAthleteWeightSamplers, singleBoneSampler, twoBoneSampler }
