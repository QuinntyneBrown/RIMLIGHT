// Speed, gait, foot targets and movement styles. See issues 066.

import { armChannels, captureHz, claviclePitch, elbowBend, fingerCurl, headPitch, hipY, leftArm, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, recordedChannels, rightArm, sampleMotionFrame, shoulderPitch, shoulderSpread, spinePitch, spineRoll, spineYaw, thumbCurl, wristYaw } from '../motion/decoder.js'
import { getMotion } from '../motion/load.js'

const contestWindows = [{
  act: "g_hand",
  from: 5.72,
  up: 6.34,
  stay: 6.52,
  down: 6.86,
  to: 7.3,
  long: 1
}, {
  act: "g_hand2",
  from: 9.36,
  up: 9.92,
  stay: 10.16,
  down: 10.42,
  to: 10.85,
  long: .9
}, {
  act: "g_swat",
  from: 2.86,
  up: 3.2,
  stay: 3.4,
  down: 3.74,
  to: 4.12,
  long: .5,
  both: true
}, {
  act: "g_gate",
  from: 2.93,
  up: 3.4,
  stay: 3.56,
  down: 3.94,
  to: 4.6,
  long: .5,
  both: true
}];
const simpleContestCount = 2;
const maxContestRate = 1.65;
const slowContestRate = .75;
const contestFrame = new Float64Array(recordedChannels);
const contestVelocity = new Float64Array(recordedChannels);
const contestStart = new Float64Array(recordedChannels);
class ShotContest {
  at = -1;
  left = 0;
  r = contestWindows[0];
  mirror = false;
  age = 0;
  w = 0;
  side = 1;
  reset() {
    this.at = -1;
    this.w = 0;
  }
  step(value4, value5, value6, value7, value8, value9, value10) {
    if (this.at < 0) {
      if (!value5) {
        this.w = 0;
        return;
      }
      const value11 = value10 ? simpleContestCount : contestWindows.length;
      const value12 = this.r = contestWindows[value9 ? value8 < .5 ? 3 : 2 : Math.min(value11 - 1, Math.floor(value8 * value11))];
      this.side = value7 > 0 ? 1 : -1;
      this.mirror = value7 > 0;
      this.age = 0;
      this.left = motionClamp(value6, .16, .9);
      this.at = Math.max(value12.from, value12.up - maxContestRate * this.left);
    }
    const value13 = this.r;
    this.age += value4;
    if (this.at < value13.up) {
      const ratio = (value13.up - this.at) / Math.max(.02, this.left);
      this.at += value4 * (this.left < .05 ? motionClamp(ratio, .9, maxContestRate) : ratio < slowContestRate ? Math.max(.3, .6 * ratio) : Math.min(ratio, maxContestRate));
      this.left -= value4;
    } else {
      this.at += value4 * (this.at < value13.stay ? .8 : 1);
    }
    this.w = motionSmoothstep(0, .13, this.age) * (1 - motionSmoothstep(value13.to - .42, value13.to, this.at));
    if (this.at >= value13.to) {
      this.at = -1;
      this.w = 0;
    }
  }
  apply(x, y, z) {
    if (this.w <= .001) {
      return;
    }
    const athlete = this.r;
    const value4 = getMotion()?.acts.get(athlete.act);
    const value5 = this.w;
    if (!value4) {
      return;
    }
    sampleMotionFrame(value4, (athlete.from - value4.from) * captureHz, this.mirror, contestStart, contestVelocity);
    sampleMotionFrame(value4, motionClamp((this.at - value4.from) * captureHz, 0, value4.n - 1), this.mirror, contestFrame, contestVelocity);
    const value6 = this.side > 0 ? 0 : 1;
    const value7 = motionSmoothstep(athlete.up - .24, athlete.up, this.at) * (1 - motionSmoothstep(athlete.stay, athlete.stay + .18, this.at));
    const value8 = value5 * motionLerp(1, .4, y);
    const value9 = motionSmoothstep(athlete.from, athlete.up - .06, this.at) * value5 * (1 - y);
    for (const [item26, item27] of [[pelvisPitch, .8], [spinePitch, .9], [spineYaw, .9], [spineRoll, 1], [headPitch, .4]]) {
      x[item26] += (contestFrame[item26] - contestStart[item26]) * item27 * value8;
    }
    x[pelvisPitch] += (Math.min(x[pelvisPitch], 7) - x[pelvisPitch]) * .75 * value9;
    x[spinePitch] += (Math.min(x[spinePitch], 6) - x[spinePitch]) * .6 * value9;
    const value10 = contestFrame[hipY] - contestStart[hipY];
    x[hipY] += (Math.max(x[hipY], -3.5) - x[hipY]) * .8 * value9 + (value10 > 0 ? 1.6 * (1 - Math.exp(-value10 / 1.6)) : value10 * .7) * value5 * (1 - y);
    x[spinePitch] -= 5 * value7 * athlete.long * value8;
    x[spineRoll] += (value6 ? 5 : -5) * value7 * athlete.long * value8;
    for (let index16 = 0; index16 < 2; index16++) {
      const value11 = index16 ? rightArm : leftArm;
      const value12 = 12 + index16 * 7;
      const matches = index16 === value6;
      const value13 = value5 * (matches ? 1 : motionLerp(1, athlete.both ? .6 : .25, y));
      const value14 = motionSmoothstep(35, 95, contestFrame[value12 + shoulderPitch]);
      const value15 = value7 * (matches ? athlete.long : athlete.both ? .5 * athlete.long : 0);
      for (let index17 = 0; index17 < armChannels; index17++) {
        let result2 = index17 < 7 ? contestFrame[value12 + index17] : index17 === fingerCurl ? motionLerp(20, 4, value14) : index17 === thumbCurl ? motionLerp(-12, -30, value14) : index17 === claviclePitch ? 2 + 11 * value14 : 0;
        if (index17 === shoulderPitch) {
          result2 += 26 * value15;
        } else {
          if (index17 === elbowBend) {
            result2 = Math.max(6, result2 * (1 - .62 * value15));
          } else {
            if (index17 === shoulderSpread) {
              result2 += (matches ? .55 : .3) * motionClamp((index16 ? -1 : 1) * z, -26, 40) * value14 - 12 * value15 * motionSmoothstep(20, 45, result2);
            } else {
              if (index17 === wristYaw) {
                result2 -= 16 * value15;
              }
            }
          }
        }
        x[value11 + index17] += (result2 - x[value11 + index17]) * value13;
      }
    }
  }
}

export { ShotContest }
