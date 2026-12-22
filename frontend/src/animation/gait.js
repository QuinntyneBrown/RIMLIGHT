// Speed, gait, foot targets and movement styles. See issues 066.

import { blendGaitStyles } from './style.js'
import { dampingFactor, motionClamp, motionLerp, motionSmoothstep, motionUnit } from '../motion/decoder.js'

const driftChannels = ["step", "heel", "armL", "armR", "bob", "roll", "trunk", "head", "track", "loose"];
const restDurations = {
  stride: .05,
  jump: .1,
  slide: .2,
  chop: .02
};
// Blend walk and run by pace, alertness and stance, use filtered acceleration to drive launches and cuts, and enter a stop when allowed above 0.9 court units per second after two samples with along < -10 and |across| < 10.
class LocomotionDynamics {
  ax = 0;
  az = 0;
  along = 0;
  across = 0;
  launch = 0;
  cut = 0;
  halt = -1;
  kind = "stride";
  from = 0;
  brace = 0;
  sit = 0;
  caught = -1;
  arms = 0;
  front = 1;
  lead = 1;
  rest = 9;
  still = 9;
  drift = {
    step: 0,
    heel: 0,
    armL: 0,
    armR: 0,
    bob: 0,
    roll: 0,
    trunk: 0,
    head: 0,
    track: 0,
    loose: 0
  };
  burst = 0;
  sink = 0;
  against = 0;
  slow = 0;
  px = 0;
  pz = 0;
  slows = 0;
  reset(velocityX, velocityZ) {
    this.px = velocityX;
    this.pz = velocityZ;
    this.ax = this.az = this.along = this.across = 0;
    this.slow = Math.hypot(velocityX, velocityZ);
    this.launch = this.burst = this.cut = this.sit = this.sink = this.brace = this.against = 0;
    this.halt = -1;
    this.rest = this.still = 9;
    this.slows = 0;
  }
  step(deltaSeconds, motion, velocityX, velocityZ, style, allowCutsAndStops) {
    const speed = Math.hypot(velocityX, velocityZ);
    const gaitStyle = motion.way;
    blendGaitStyles(gaitStyle, style.walk, style.run, motionUnit(Math.max(motionSmoothstep(1.9, 3.4, motion.pace), .5 * motion.alert, motion.stance)));
    if (deltaSeconds > 1e-4) {
      const value4 = dampingFactor(55, deltaSeconds);
      this.ax += (motionClamp((velocityX - this.px) / deltaSeconds, -48, 48) - this.ax) * value4;
      this.az += (motionClamp((velocityZ - this.pz) / deltaSeconds, -48, 48) - this.az) * value4;
      this.px = velocityX;
      this.pz = velocityZ;
    }
    const directionX = speed > .05 ? velocityX / speed : 0;
    const directionZ = speed > .05 ? velocityZ / speed : 0;
    this.along = this.ax * directionX + this.az * directionZ;
    this.across = this.ax * directionZ - this.az * directionX;
    this.slow = speed < this.slow ? speed : this.slow + (speed - this.slow) * dampingFactor(5, deltaSeconds);
    const burstTarget = motionSmoothstep(6, 15, this.along) * motionLerp(1, .2, motionSmoothstep(.8, 4, this.slow));
    this.burst = burstTarget > this.burst ? this.burst + (burstTarget - this.burst) * dampingFactor(44, deltaSeconds) : Math.max(0, this.burst - deltaSeconds / .48);
    this.launch = motionSmoothstep(0, 1, this.burst);
    const cutTarget = allowCutsAndStops && speed > 1.4 ? Math.sign(this.across) * motionSmoothstep(9, 17, Math.abs(this.across)) : 0;
    this.cut += (cutTarget - this.cut) * dampingFactor(Math.abs(cutTarget) > Math.abs(this.cut) || cutTarget * this.cut < 0 ? 38 : 7, deltaSeconds);
    const brakingStraight = this.along < -10 && Math.abs(this.across) < 10;
    this.slows = brakingStraight ? this.slows + 1 : 0;
    this.rest += deltaSeconds;
    this.still += deltaSeconds;
    if (this.halt < 0) {
      if (allowCutsAndStops && brakingStraight && speed > .9 && this.slows > 1) {
        this.halt = 0;
        this.from = speed - this.along * deltaSeconds * 2;
        this.kind = this.choose(style, motion);
      }
    } else {
      this.halt += deltaSeconds;
      if (!allowCutsAndStops || !brakingStraight && speed > 1 || this.along > 6) {
        this.halt = -1;
      } else {
        this.rest = 0;
        if (speed > .6) {
          this.still = 0;
        }
      }
    }
    if (this.halt > 0) {
      const value5 = motionSmoothstep(.6, 4.5, this.from);
      const value6 = dampingFactor(34, deltaSeconds);
      this.against += (value5 - this.against) * value6;
      this.brace += (this.against - this.brace) * value6;
      this.sink += ((this.caught >= 0 ? value5 : 0) - this.sink) * value6;
      this.sit += (this.sink - this.sit) * value6;
    } else {
      const value7 = Math.exp((this.launch > .3 ? -14 : this.rest < restDurations[this.kind] ? -.8 : -7) * deltaSeconds);
      this.against = this.brace *= value7;
      this.sink = this.sit *= value7;
    }
    this.lead += (this.front - this.lead) * (this.brace < .02 ? 1 : dampingFactor(16, deltaSeconds));
    const seededTime = motion.time + style.seed * 57;
    const driftScale = gaitStyle.loose * (1 + .8 * motion.tired) * (1 - .45 * motion.sprint);
    for (let index16 = 0; index16 < driftChannels.length; index16++) {
      this.drift[driftChannels[index16]] = driftScale * (.6 * Math.sin(seededTime * (1.37 + index16 * .193) + index16 * 2.4) + .55 * Math.sin(seededTime * (3.1 + index16 * .271) + index16 * 4.1 + style.seed * 9));
    }
  }
  choose(style, motion) {
    const roll = Math.abs(Math.sin(motion.time * 91.7 + style.seed * 311) * 437.5) % 1;
    const stopChoices = style.stops;
    this.arms = roll * 7.3 % 1 < .5 ? 0 : 1;
    if (this.from < 2.4 || motion.tired > .6) {
      return "stride";
    }
    const selectedStop = stopChoices[Math.min(stopChoices.length - 1, roll < .5 ? 0 : roll < .8 ? 1 : 2)];
    if (selectedStop === "slide" && this.from < 4.4) {
      return "stride";
    }
    return selectedStop;
  }
}

export { LocomotionDynamics }
