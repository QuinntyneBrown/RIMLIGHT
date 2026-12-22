// Speed, gait, foot targets and movement styles. See issues 066.

import { addChannel, decaySpring, elbowBend, headPitch, hipY, leftArm, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, rightArm, shoulderPitch, shoulderSpread, spinePitch, spineRoll, spineYaw } from '../motion/decoder.js'

const stoopReach = .8;
const stoopLeadSeconds = .42;
class LooseBallReach {
  w = new Float64Array(2);
  v = new Float64Array(2);
  side = -1;
  reset() {
    this.w.fill(0);
    this.v.fill(0);
  }
  step(deltaSeconds, motion, active) {
    const maxValue = Math.max(.2, motion.ballDist);
    const ratio = (motion.ballX * motion.lat + motion.ballZ * motion.fwd) / maxValue;
    const value4 = active && ratio > 1.4 ? motionSmoothstep(stoopLeadSeconds, .06, (maxValue - stoopReach) / ratio) * motionSmoothstep(1.4, 2.6, ratio) : 0;
    if (value4 > .02 && this.w[0] < .05) {
      this.side = motion.ballX > .12 ? 1 : -1;
    }
    this.w[0] -= value4;
    decaySpring(this.w, this.v, 0, value4 > this.w[0] + value4 ? 17 : 9, deltaSeconds);
    this.w[0] += value4;
  }
  apply(pose, motion) {
    const value4 = motionUnit(this.w[0]);
    if (value4 < .002) {
      return;
    }
    const value5 = this.side > 0 ? leftArm : rightArm;
    const value6 = value5 === leftArm ? rightArm : leftArm;
    const value7 = motionClamp(motion.ballZ, 0, 2);
    addChannel(pose, hipY, -9 * value4);
    addChannel(pose, pelvisPitch, 15 * value4);
    addChannel(pose, spinePitch, 21 * value4);
    addChannel(pose, headPitch, -16 * value4);
    addChannel(pose, pelvisRoll, 4 * this.side * value4);
    addChannel(pose, spineRoll, 7 * this.side * value4);
    addChannel(pose, spineYaw, -12 * this.side * value4);
    pose[value5 + shoulderPitch] = motionLerp(pose[value5 + shoulderPitch], 62 + 10 * value7, .85 * value4);
    pose[value5 + shoulderSpread] = motionLerp(pose[value5 + shoulderSpread], 14, .8 * value4);
    pose[value5 + elbowBend] = motionLerp(pose[value5 + elbowBend], 22, .8 * value4);
    pose[value6 + shoulderSpread] = motionLerp(pose[value6 + shoulderSpread], 46, .5 * value4);
    pose[value6 + elbowBend] = motionLerp(pose[value6 + elbowBend], 48, .4 * value4);
  }
}

export { LooseBallReach }
