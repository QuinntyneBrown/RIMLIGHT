// Takeoff, finish and release pose recipes. See issues 068.

import { headPitch, hipZ, leftArm, leftLeg, motionSmoothstep, pelvisPitch, pelvisRoll, pelvisYaw, rightArm, rightLeg, spinePitch, spineRoll } from '../../motion/decoder.js'

const bowOverlay = (pose, time, liftoff, release, landing) => {
  const value = motionSmoothstep(liftoff - .03, release - .11, time) * (1 - motionSmoothstep(release - .1, release + .02, time));
  const value2 = motionSmoothstep(release - .08, release + .08, time) * (1 - motionSmoothstep(release + .13, landing - .05, time));
  pose[hipZ] += 5 * value - 4 * value2;
  pose[pelvisPitch] += 3 * value - 6 * value2;
  pose[spinePitch] += 17 * value2 - 44 * value;
  pose[headPitch] += 7 * value2 - 9 * value;
  for (const [item, item2, item3, item4, item5] of [[leftLeg, -30, 104, 44, 14], [rightLeg, -24, 118, 36, 22]]) {
    pose[item] += (item2 - pose[item]) * value + (item4 - pose[item]) * value2;
    pose[item + 3] += (item3 - pose[item + 3]) * value + (item5 - pose[item + 3]) * value2;
    pose[item + 1] += 5 * value + 6 * value2;
  }
  for (const item6 of [leftArm, rightArm]) {
    pose[item6] += 16 * value;
    pose[item6 + 3] += 14 * value;
  }
};
const perchOverlay = (pose, time, liftoff, release, landing) => {
  const value = motionSmoothstep(liftoff, release - .09, time) * (1 - motionSmoothstep(release + .11, landing - .03, time));
  pose[pelvisPitch] -= 5 * value;
  pose[spinePitch] += 7 * value;
  for (const [item, item2, item3, item4] of [[leftLeg, 86, 4, 116], [rightLeg, -4, 7, 112]]) {
    pose[item] += (item2 - pose[item]) * value;
    pose[item + 1] += (item3 - pose[item + 1]) * value;
    pose[item + 3] += (item4 - pose[item + 3]) * value;
  }
};
const heronOverlay = (pose, time, liftoff, release, landing) => {
  const value = motionSmoothstep(liftoff - .04, release - .08, time) * (1 - motionSmoothstep(release + .16, landing - .04, time));
  pose[pelvisPitch] -= 24 * value;
  pose[pelvisRoll] += 5 * value;
  pose[spineRoll] -= 4 * value;
  pose[spinePitch] += 5 * value;
  pose[headPitch] += 14 * value;
  pose[rightLeg] += (98 - pose[rightLeg]) * value;
  pose[rightLeg + 3] += (108 - pose[rightLeg + 3]) * value;
  pose[rightLeg + 1] += (-2 - pose[rightLeg + 1]) * value;
  pose[leftLeg] += (4 - pose[leftLeg]) * value;
  pose[leftLeg + 3] += (10 - pose[leftLeg + 3]) * value;
  pose[rightArm] -= 27 * value;
  pose[leftArm] -= 14 * value;
};
const stairsOverlay = (pose, time, liftoff, release, landing) => {
  const value = motionSmoothstep(liftoff, release - .06, time) * (1 - motionSmoothstep(landing - .2, landing - .03, time));
  const sine = Math.sin((time - liftoff) / (landing - liftoff) * Math.PI * 2.3 - .5);
  pose[pelvisPitch] -= 3 * value;
  pose[spinePitch] += 4 * value;
  pose[pelvisYaw] += 7 * sine * value;
  for (const [item, item2] of [[leftLeg, 1], [rightLeg, -1]]) {
    const value2 = item2 * sine;
    pose[item] += (26 + 46 * value2 - pose[item]) * value;
    pose[item + 1] += (4 - pose[item + 1]) * value;
    pose[item + 3] += (56 + 40 * Math.max(0, value2) - 26 * Math.max(0, -value2) - pose[item + 3]) * value;
  }
};
const seatedOverlay = (pose, time, liftoff, release, landing) => {
  const value = motionSmoothstep(liftoff + .02, release + .02, time) * (1 - motionSmoothstep(landing - .24, landing - .04, time));
  pose[pelvisPitch] += 5 * value;
  pose[spinePitch] += 9 * value;
  for (const item of [leftLeg, rightLeg]) {
    pose[item] += (78 - pose[item]) * value;
    pose[item + 1] += (34 - pose[item + 1]) * value;
    pose[item + 3] += (112 - pose[item + 3]) * value;
  }
};

export { bowOverlay, heronOverlay, perchOverlay, seatedOverlay, stairsOverlay }
