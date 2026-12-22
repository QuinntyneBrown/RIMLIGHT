// Trick tracks, dribble variants and stage poses. See issues 069.

import { elbowBend, headPitch, hipY, leftArm, motionSmoothstep, pelvisPitch, pelvisRoll, rightArm, shoulderSpread, spinePitch, spineRoll, spineYaw } from '../../motion/decoder.js'
import { trickPreference } from './compose.js'

const trickOverlay = shape => (first, second) => {
  const value = motionSmoothstep(shape.when[0], shape.when[1], second) * (1 - motionSmoothstep(shape.when[2], shape.when[3], second));
  const ratio = (shape.when[1] + shape.when[2]) / 2;
  const value2 = motionSmoothstep(ratio - .07, ratio + .07, second) * 2 - 1;
  first[hipY] -= shape.low * value;
  if (shape.bow) {
    first[pelvisPitch] += shape.bow * .55 * value;
    first[spinePitch] += shape.bow * .45 * value;
    first[headPitch] -= shape.bow * .85 * value;
  }
  if (shape.tilt) {
    first[pelvisRoll] += shape.tilt * .6 * value2 * value;
    first[spineRoll] += shape.tilt * .4 * value2 * value;
  }
  if (shape.turn) {
    first[spineYaw] *= 1 + shape.turn * value;
  }
  if (shape.fling) {
    first[leftArm + shoulderSpread] += shape.fling * value * (1 - motionSmoothstep(ratio - .1, ratio, second));
    first[rightArm + shoulderSpread] += shape.fling * value * motionSmoothstep(ratio, ratio + .12, second);
    first[rightArm + elbowBend] *= 1 - .5 * value * motionSmoothstep(ratio, ratio + .12, second);
  }
};
const lowSpeedWeight = context => 1 - motionSmoothstep(1.8, 3.4, context.speed);
const highSpeedWeight = context => motionSmoothstep(1.4, 3, context.speed);
const moderateSpeedWeight = context => 1 - .7 * motionSmoothstep(3, 4.8, context.speed);
const handleWeight = persona => motionSmoothstep(45, 80, persona.def.stats.handle);
const recordedTrickWeight = 7;
const comboWeight = context => Math.max(motionSmoothstep(2.2, 3.8, context.chain), motionSmoothstep(.75, .95, context.fire));
const comboPreference = (key, weight = 1) => (first, second) => recordedTrickWeight * 5 * weight * trickPreference(second, key) * comboWeight(first);
const skilledPreference = (key, weight = 1) => (first, second) => recordedTrickWeight * weight * trickPreference(second, key) * (.06 + .94 * lowSpeedWeight(first));
const movingPreference = (key, weight = 1) => (first, second) => recordedTrickWeight * weight * trickPreference(second, key) * (.12 + .88 * highSpeedWeight(first));
const lowCrossoverOverlay = (pose, time) => {
  const value = motionSmoothstep(0, .2, time) * (1 - motionSmoothstep(.46, .8, time));
  const value2 = motionSmoothstep(0, .14, time) * (1 - motionSmoothstep(.3, .42, time));
  pose[hipY] -= 13 * value;
  pose[pelvisPitch] += 7 * value;
  pose[spinePitch] += 5 * value;
  pose[headPitch] -= 12 * value;
  pose[leftArm + shoulderSpread] += 34 * value * (1 - motionSmoothstep(.42, .56, time));
  pose[leftArm + elbowBend] *= 1 - .6 * value * (1 - motionSmoothstep(.42, .56, time));
  pose[rightArm + shoulderSpread] += 26 * value2;
  pose[rightArm + elbowBend] *= 1 - .75 * value2;
};

export { comboPreference, handleWeight, highSpeedWeight, lowCrossoverOverlay, lowSpeedWeight, moderateSpeedWeight, movingPreference, recordedTrickWeight, skilledPreference, trickOverlay }
