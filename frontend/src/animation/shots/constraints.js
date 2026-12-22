// Takeoff, finish and release pose recipes. See issues 068.

import { elbowBend, motionLerp, motionSmoothstep, pelvisPitch, shoulderPitch, shoulderSpread, spinePitch } from '../../motion/decoder.js'

const heldFollowThroughs = new Set(["goose", "stream", "barrier", "aerial", "press", "lid", "petals", "branches", "tip"]);
const smoothMaximum = (value, floor, smooth) => {
  const ratio = (value - floor) / smooth;
  if (ratio > 8) {
    return value;
  }
  if (ratio < -8) {
    return floor;
  }
  return floor + smooth * Math.log(1 + Math.exp(ratio));
};
const initialLean = -13;
const landingLean = 3;
const settledLean = -3;
const limitShotLean = (pose, time, release, landing, lean, weight) => {
  const angle = pose[pelvisPitch] + pose[spinePitch];
  const target = time < landing ? motionLerp(lean, landingLean, motionSmoothstep(release + .03, landing, time)) : motionLerp(landingLean, settledLean, motionSmoothstep(landing + .15, landing + .6, time));
  const delta = (smoothMaximum(angle, target, 4) - angle) * weight;
  pose[pelvisPitch] += .55 * delta;
  pose[spinePitch] += .45 * delta;
};
function easeShootingLimb(pose, offset, weight, bend) {
  const value = pose[offset + shoulderPitch];
  const value2 = pose[offset + shoulderSpread];
  const value3 = motionSmoothstep(80, 40, value);
  pose[offset + shoulderPitch] += (smoothMaximum(value, -10, 7) - value) * weight;
  if (value2 > 0) {
    pose[offset + shoulderSpread] += (30 * Math.tanh(value2 / 30) - value2) * weight * value3;
  }
  pose[offset + elbowBend] += weight * 14 * motionSmoothstep(40, 10, pose[offset + elbowBend]) + bend * 26 * motionSmoothstep(15, 60, value) * motionSmoothstep(70, 30, pose[offset + elbowBend]);
}
const guideHandWeights = {
  own: .45,
  drop: 1,
  wing: .7,
  guard: .55,
  long: .75,
  steer: 1
};

export { easeShootingLimb, guideHandWeights, heldFollowThroughs, initialLean, limitShotLean }
