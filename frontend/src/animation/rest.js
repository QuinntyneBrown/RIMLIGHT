// Individual style, gestures, samples and blending. See issues 065.

import { armStarts, gestureRandom } from './gestures.js'
import { addChannel, claviclePitch, clavicleRoll, elbowBend, fingerCurl, headPitch, headRoll, headYaw, hipX, hipY, hipZ, leftArm, motionLerp, motionSmoothstep, pelvisPitch, pelvisRoll, pelvisYaw, rightArm, shoulderPitch, shoulderSpread, spinePitch, spineRoll, spineYaw, wristYaw } from '../motion/decoder.js'
import { idleHandOwnership } from './idle.js'

function swayNoise(time, period, seed) {
  const ratio = time / period;
  const rounded = Math.floor(ratio);
  const value = gestureRandom(rounded, seed);
  const value2 = .62 * gestureRandom(rounded + 7, seed ^ 51);
  return 2 * motionLerp(value, gestureRandom(rounded + 1, seed), motionSmoothstep(value2, Math.min(1, value2 + .85 / period), ratio - rounded)) - 1;
}
const breathingPulse = phase => {
  const value = phase - Math.floor(phase);
  return motionSmoothstep(0, .4, value) * (1 - motionSmoothstep(.42, .88, value));
};
function addBreathing(pose, motion, style, weight, strength = 1) {
  if (weight < .001) {
    return;
  }
  const value = motion.time + style.seed * 40;
  const value2 = Math.floor(style.seed * 255) * 16;
  const {
    tired,
    alert
  } = motion;
  const value3 = value * .235;
  const value4 = value * .71;
  const apply = value15 => motionLerp(breathingPulse(value3 - value15), breathingPulse(value4 - value15), tired) - .42;
  const value5 = motionLerp(1.5, 5.6, tired) * weight;
  const value6 = apply(.04);
  const value7 = apply(.1);
  addChannel(pose, hipZ, .12 * apply(0) * value5);
  addChannel(pose, pelvisPitch, -.35 * apply(0) * value5);
  addChannel(pose, spinePitch, -1.5 * value6 * value5);
  addChannel(pose, headPitch, .9 * value6 * value5);
  addChannel(pose, hipY, .1 * value6 * value5);
  for (const armStart of armStarts) {
    addChannel(pose, armStart + claviclePitch, 1.7 * value7 * value5);
    addChannel(pose, armStart + clavicleRoll, -.9 * value6 * value5);
    addChannel(pose, armStart + shoulderSpread, .8 * value7 * value5);
  }
  const value8 = swayNoise(value, 4.3, value2 + 1) * style.sway * weight * strength * (1 - alert * .45);
  const value9 = swayNoise(value + 1.7, 5.9, value2 + 2) * weight * strength;
  addChannel(pose, hipX, 2.1 * value8);
  addChannel(pose, pelvisRoll, 3 * value8);
  addChannel(pose, spineRoll, -3.8 * value8);
  addChannel(pose, headRoll, 1.6 * value8);
  addChannel(pose, hipY, -.5 * Math.abs(value8));
  addChannel(pose, pelvisYaw, 4 * value9);
  addChannel(pose, spineYaw, -2.5 * value9);
  const value10 = weight * strength * (1 - motionSmoothstep(.1, .5, alert));
  addChannel(pose, headYaw, 17 * swayNoise(value, 2.9, value2 + 3) * value10);
  addChannel(pose, headPitch, 3.5 * swayNoise(value + .8, 3.7, value2 + 4) * value10);
  const value11 = swayNoise(value, 5.1, value2 + 5) * weight * strength;
  const value12 = swayNoise(value + 2.2, 4.7, value2 + 6) * weight * strength;
  addChannel(pose, leftArm + shoulderPitch, 5 * value11);
  addChannel(pose, leftArm + elbowBend, 6 * value11);
  addChannel(pose, rightArm + shoulderPitch, 5 * value12);
  addChannel(pose, rightArm + elbowBend, 6 * value12);
  addChannel(pose, leftArm + fingerCurl, 12 * swayNoise(value, 1.5, value2 + 7) * weight);
  addChannel(pose, rightArm + fingerCurl, 12 * swayNoise(value + .6, 1.3, value2 + 8) * weight);
  addChannel(pose, leftArm + wristYaw, 6 * swayNoise(value + .3, 2.1, value2 + 9) * weight);
  addChannel(pose, rightArm + wristYaw, 6 * swayNoise(value, 2.3, value2 + 10) * weight);
  if (style.idle === "bounce" || alert > .5) {
    const value13 = (style.idle === "bounce" ? 1 : .45) * style.bounce * weight * motionLerp(.6, 1, alert) * motionSmoothstep(-.45, .25, swayNoise(value, 2.6, value2 + 11));
    const sine = Math.sin(value * 7.4);
    const value14 = .5 + .5 * sine;
    addChannel(pose, hipY, -1.7 * value13 * value14);
    for (const armStart2 of armStarts) {
      addChannel(pose, armStart2 + elbowBend, 5.5 * value13 * sine);
      addChannel(pose, armStart2 + claviclePitch, 1.6 * value13 * value14);
    }
  }
}
const hipRestTargets = [1, -1].map(item => ({
  on: "hips",
  at: [[item * 10, 4.5, -.5]],
  n: [item, .15, -.15],
  f: [-item * .15, -.5, .85]
}));
function handOnHip(motion, style, side, target) {
  target.spot = hipRestTargets[side];
  if (motion.ball || style.idle !== "cool") {
    return 0;
  }
  const value = (1 - motion.gait) * (1 - motion.stance) * (1 - Math.max(motion.contest, motion.receive, motion.hype, motion.down, motion.tired, motion.box));
  return motionSmoothstep(.2, .75, motionSmoothstep(.5, .15, motion.alert) * value) * idleHandOwnership(motion, style, side);
}

export { addBreathing, handOnHip }
