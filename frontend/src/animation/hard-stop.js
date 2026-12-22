// Body motion, transfer, contact and reaction tracks. See issues 067.

import { motionClamp, motionLerp, motionSmoothstep, signedAngle } from '../motion/decoder.js'

class HardStopResponse {
  x = 0;
  z = 1;
  back = 0;
  low = 0;
  past = 0;
  backV = 0;
  lowV = 0;
  pastV = 0;
  from = 0;
  on = false;
  yaw = 0;
  reset() {
    this.back = this.low = this.past = this.backV = this.lowV = this.pastV = 0;
    this.on = false;
  }
  step(deltaSeconds, acceleration, vx, vz, yaw, heavy, active) {
    const from = Math.hypot(vx, vz);
    const on = active && from > 1.5 && acceleration.along < -9 && Math.abs(acceleration.across) < 10 && Math.abs(signedAngle(yaw - this.yaw)) < 7.5 * deltaSeconds;
    this.yaw = yaw;
    if (on) {
      if (!this.on) {
        this.from = from;
      }
      this.x = vx / from;
      this.z = vz / from;
    }
    this.on = on;
    const value4 = on ? motionSmoothstep(3.8, 6.8, this.from) : 0;
    const value5 = acceleration.along > 4 || !active;
    const ratio = 4 / motionLerp(.23, .3, heavy) ** 2;
    const value6 = value5 ? 50 : 4 / motionLerp(.32, .46, heavy) ** 2;
    for (let index16 = deltaSeconds; index16 > 1e-5;) {
      const minValue = Math.min(index16, .016666666666666666);
      index16 -= minValue;
      this.backV = approachStopVelocity(this.back, this.backV, value4, value4 > this.back ? ratio : value6, minValue);
      this.back += this.backV * minValue;
      this.lowV = approachStopVelocity(this.low, this.lowV, value4, (value4 > this.low ? ratio : value6) * .8, minValue);
      this.low += this.lowV * minValue;
      const value7 = motionLerp(10.5, 7.2, heavy);
      this.pastV += ((value5 ? 0 : motionLerp(130, 270, heavy) * Math.max(0, -this.backV)) - value7 * value7 * this.past - .72 * value7 * this.pastV) * minValue;
      this.past += this.pastV * minValue;
    }
  }
}
const approachStopVelocity = (position, velocity, target, acceleration, deltaSeconds) => {
  const value = target - position;
  const value2 = Math.abs(value);
  const value3 = acceleration * deltaSeconds;
  return velocity + motionClamp(Math.sign(value) * Math.min(Math.sqrt(2 * acceleration * value2), .5 * value2 / deltaSeconds) - velocity, -value3, value3);
};

export { HardStopResponse }
