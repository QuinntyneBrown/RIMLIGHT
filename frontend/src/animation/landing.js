// Speed, gait, foot targets and movement styles. See issues 066.

import { claviclePitch, elbowBend, freeWeight, headPitch, hipX, hipY, leftArm, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, pelvisRoll, rightArm, shoulderPitch, shoulderSpread, spinePitch, spineRoll, spineYaw } from '../motion/decoder.js'

const impactKnee = 22;
const impactRange = 8;
const softenImpact = displacement => displacement < impactKnee ? displacement : impactKnee + impactRange * (1 - Math.exp((impactKnee - displacement) / impactRange));
const impactBraking = [36, 62];
const impactSpeedRange = [2.5, 7];
class LandingResponse {
  x = new Float64Array(3);
  v = new Float64Array(3);
  stiff;
  side = 0;
  twist = 0;
  depth = 0;
  gives = false;
  ring = 0;
  own;
  damp;
  soft;
  hard;
  constructor(persona) {
    const {
      heavy
    } = persona.style;
    this.own = this.stiff = motionLerp(13.8, 8.8, heavy);
    this.damp = motionLerp(.6, .8, heavy);
    this.soft = motionLerp(.94, 1.12, heavy);
    this.hard = 100 / persona.def.body.height;
  }
  reset() {
    this.x.fill(0);
    this.v.fill(0);
    this.ring = 0;
    this.gives = false;
  }
  hit(speed, compression, softness, side, twist) {
    const {
      x: value4,
      v: value5
    } = this;
    value4[0] += compression * this.hard;
    value5[0] += speed * this.hard;
    this.ring = Math.max(this.ring * .5, motionSmoothstep(3.8, 5.6, speed));
    this.depth = Math.max(value4[0] + 1, speed * speed / (2 * motionLerp(impactBraking[0], impactBraking[1], motionSmoothstep(impactSpeedRange[0], impactSpeedRange[1], speed))) * this.hard * this.soft * (1 + .2 * softness));
    this.gives = value5[0] > 0;
    this.stiff = this.own * (1 - .22 * softness) * (1 - .24 * this.ring);
    this.side = side;
    this.twist = twist;
  }
  step(deltaSeconds, fresh = false) {
    const {
      x: value4,
      v: value5
    } = this;
    const value6 = fresh ? 38 : this.stiff;
    const value7 = fresh ? 1 : this.damp;
    for (fresh && (this.gives = false); deltaSeconds > 1e-5;) {
      const minValue = Math.min(deltaSeconds, .008333333333333333);
      deltaSeconds -= minValue;
      for (let index16 = 0; index16 < 3; index16++) {
        const value8 = value6 * (1 + .3 * index16);
        const value9 = index16 ? motionLerp(.42, .3, this.ring) : value7;
        const value10 = this.depth - value4[0];
        if (!index16 && this.gives && value5[0] > 4 && value10 > .1) {
          value5[0] -= Math.min(value5[0], value5[0] * value5[0] / (2 * value10) * minValue);
        } else {
          if (!index16) {
            this.gives = false;
          }
          value5[index16] += (((index16 ? value4[index16 - 1] : 0) - value4[index16]) * value8 * value8 - 2 * value9 * value8 * value5[index16]) * minValue;
        }
        value4[index16] += value5[index16] * minValue;
      }
    }
  }
  apply(pose, motion) {
    const {
      x: value4,
      side,
      twist
    } = this;
    const maxValue = Math.max(0, -pose[hipY]);
    const value5 = 1 - motionClamp(pose[freeWeight], 0, 1);
    const value6 = Math.max(-2.4, softenImpact(Math.max(0, maxValue + value4[0])) - softenImpact(maxValue)) * value5;
    const value7 = motionSmoothstep(88, 40, pose[pelvisPitch] + pose[spinePitch]);
    const value8 = motionClamp(value4[1], -5, 14) * value5 * value7;
    const value9 = motionClamp(value4[2], -5, 14) * value5;
    pose[hipY] -= value6;
    pose[pelvisPitch] += value6 * 1.1 * value7;
    pose[pelvisRoll] += side * value6 * .55;
    pose[hipX] += side * value6 * .16;
    pose[spinePitch] += value8 * 1.15;
    pose[spineRoll] -= side * value8 * .5;
    pose[spineYaw] += twist * value8 * .9;
    pose[headPitch] += value9 * (.8 + .4 * this.ring);
    for (let index16 = 0; index16 < 2; index16++) {
      const value10 = index16 ? rightArm : leftArm;
      const value11 = motion[index16] * (1 + (index16 ? -.35 : .35) * twist);
      pose[value10 + shoulderSpread] += value9 * 1.5 * value11;
      pose[value10 + shoulderPitch] -= value9 * .8 * value11;
      pose[value10 + elbowBend] += value9 * 1.2 * value11;
      pose[value10 + claviclePitch] -= value8 * .45;
    }
  }
}

export { LandingResponse }
