// Per-frame animation and reset. See issues 071.

import { athleteActions } from '../catalog/rules.js'
import { alleyOops, blocks, dunks, jumpShots, layups } from '../catalog/moves.js'
import { claviclePitch, clavicleRoll, elbowBend, fingerCurl, headPitch, headRoll, headYaw, hipX, hipY, hipZ, leftArm, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, pelvisYaw, poseSize, rightArm, shoulderPitch, shoulderSpread, shoulderTwist, spinePitch, spineRoll, spineYaw, thumbCurl, wristPitch, wristRoll, wristYaw } from '../motion/decoder.js'

// Time a block in seconds against the scaled ideal shot time plus 40 ms, layup liftoff plus 50 ms, or dunk or alley-oop contact minus 30 ms, returning NaN for other actions.
function secondsToShotContact(athlete) {
  switch (athlete.act) {
    case athleteActions.Shot:
      return jumpShots[athlete.actVar].ideal * (athlete.actDur / jumpShots[athlete.actVar].dur) + .04 - athlete.actT;
    case athleteActions.Layup:
      return layups[athlete.actVar].liftoff + .05 - athlete.actT;
    case athleteActions.Dunk:
      return dunks[athlete.actVar].contact - .03 - athlete.actT;
    case athleteActions.Oop:
      return alleyOops[athlete.actVar].contact - .03 - athlete.actT;
  }
  return NaN;
}
// Reserve the last 40 ms when pacing a pending variant 1 block without an opponent cue, then approach at 0.3× speed.
const blockAnticipation = .04;
// Advance the strike pose toward contact, adjusting blocks for opponents within 3.2 m and limiting the approach to 4 ms past contact.
class BlockContactClock {
  at = 0;
  step(clip, elapsed, dt, athlete, opponent, reset) {
    if (reset) {
      return this.at = athlete.actK > 0 ? Math.max(clip.at, elapsed) : Math.min(elapsed, clip.at);
    }
    if (this.at < clip.at) {
      const value4 = clip.at - this.at;
      const value5 = opponent.dist < 3.2 ? secondsToShotContact(opponent) : NaN;
      const value6 = athlete.act !== athleteActions.Block || value5 !== value5 ? value4 : Math.max(value5, blocks[athlete.actVar].active[0] + .017 - elapsed);
      let result2 = athlete.act === athleteActions.Block && athlete.actK > 0 ? 9 : value6 > .004 ? motionClamp(value4 / value6, .45, 3.4) : .55;
      if (athlete.act === athleteActions.Block && athlete.actK < 0) {
        result2 = motionClamp(value4 / Math.max(clip.at - elapsed, .02), .3, 1.6);
      }
      if (athlete.actK === 0 && value5 !== value5 && athlete.act === athleteActions.Block && athlete.actVar === 1) {
        result2 = value4 > blockAnticipation ? motionClamp((value4 - blockAnticipation) / Math.max(blocks[1].active[0] + .017 - elapsed, .02), .45, 3.4) : .3;
      }
      this.at = Math.min(this.at + result2 * dt, clip.at + .004);
    } else {
      this.at += dt * (this.at < clip.at + .1 ? 1 : motionClamp(1 + (elapsed - this.at) * 3.4, .35, 2.2));
    }
    return this.at;
  }
}
const strideSpeeds = [.9, 1.7, 3.2, 5.2, 7.8];
const strideAtSpeed = (speed, samples) => {
  let result = 0;
  for (; result < strideSpeeds.length - 2 && speed > strideSpeeds[result + 1];) {
    result++;
  }
  return motionLerp(samples[result], samples[result + 1], motionUnit((speed - strideSpeeds[result]) / (strideSpeeds[result + 1] - strideSpeeds[result])));
};
const strideProfile = {
  cadence: [.76, 1, 1.4, 1.62, 1.98],
  duty: [.64, .6, .41, .3, .23],
  ahead: [.5, .48, .42, .38, .35],
  width: [5, 4.4, 3.4, 2.7, 2.2],
  toeOut: [.15, .13, .08, .04, 0],
  heel: [.04, .06, .2, .33, .41],
  knee: [.02, .03, .06, .09, .12],
  extra: [.02, .03, .09, .14, .14],
  thigh: [55, 58, 66, 78, 90],
  kickPitch: [.6, .75, 1.2, 1.6, 1.85],
  offPitch: [.6, .75, .82, .88, .92],
  strike: [-.24, -.33, -.2, -.08, .02]
};
const pelvisAngles = [pelvisPitch, pelvisYaw, pelvisRoll];
const armOffsets = [leftArm, rightArm];
// Wrap angular differences to the interval from −180 inclusive to 180 exclusive.
const parametersWrapDegrees = degrees => degrees - 360 * Math.round(degrees / 360);
// Remove whole turns from the two arm swing components together along their shared axis.
function unwindShoulder(pose, offset, turns) {
  if (!turns) {
    return;
  }
  const magnitude = Math.hypot(pose[offset + shoulderPitch], pose[offset + shoulderSpread]) || 1;
  const scale = 1 - 360 * Math.abs(turns) / magnitude;
  pose[offset + shoulderPitch] *= scale;
  pose[offset + shoulderSpread] *= scale;
}
// Ease between timed pull factors to vary the hanging arm length.
const sampleKeyCurve = (keys, time) => {
  let index = 0;
  for (; index < keys.length - 1 && time >= keys[index + 1][0];) {
    index++;
  }
  const from = keys[index];
  const to = keys[Math.min(index + 1, keys.length - 1)];
  if (from === to) {
    return from[1];
  }
  return motionLerp(from[1], to[1], motionSmoothstep(from[0], to[0], time));
};
// Count signed whole turns to align pose angles before blending.
const fullRotations = degrees => Math.round(degrees / 360);
// Return the nearest signed turn count only for angular gaps over 270 degrees.
const excessRotations = degrees => Math.abs(degrees) > 270 ? fullRotations(degrees) : 0;
// Scale each channel’s spring rate according to the athlete’s timing style.
const channelLatency = new Float64Array(poseSize).fill(1);
// Scale the limit on offset velocity when a transition first accounts for the moving target.
const channelResponse = new Float64Array(poseSize).fill(14);
for (const [item9, item10, item11] of [[[hipX, hipY, hipZ], 1, 4], [[spinePitch, spineYaw, spineRoll], .88, 13], [[headPitch, headRoll], .8, 9], [[headYaw], 1.3, 9]]) {
  for (const item12 of item9) {
    channelLatency[item12] = item10;
    channelResponse[item12] = item11;
  }
}
for (const [item13, item14, item15] of [[[claviclePitch, clavicleRoll], .84, 7], [[shoulderPitch, shoulderSpread, shoulderTwist], .78, 26], [[elbowBend], .66, 30], [[wristPitch, wristYaw, wristRoll], .56, 34], [[fingerCurl, thumbCurl], .48, 30]]) {
  for (const item16 of item13) {
    for (const armOffset of armOffsets) {
      channelLatency[armOffset + item16] = item14;
      channelResponse[armOffset + item16] = item15;
    }
  }
}
// Limit channel acceleration in pose units per second squared, leaving pelvis yaw unrestricted.
const channelAccelerationLimits = new Float64Array(poseSize).fill(4e4);
for (const [item17, item18] of [[[hipX, hipY, hipZ], 2600], [[pelvisPitch, pelvisRoll, spinePitch, spineYaw, spineRoll], 13e3], [[headPitch, headYaw, headRoll], 2e4], [[pelvisYaw], 1 / 0]]) {
  for (const item19 of item17) {
    channelAccelerationLimits[item19] = item18;
  }
}
for (const armOffset2 of armOffsets) {
  channelAccelerationLimits[armOffset2 + shoulderPitch] = channelAccelerationLimits[armOffset2 + shoulderSpread] = 24e3;
  channelAccelerationLimits[armOffset2 + shoulderTwist] = 28e3;
  channelAccelerationLimits[armOffset2 + elbowBend] = 32e3;
}
const footworkSpeedThreshold = 2.4;
const landingDuration = .3;
const hardFallSpeed = -3.5;
const maxFootSpeed = 7.5;
const footTurnRate = 15;
const legExtensionLimit = .975;
const legSlack = [.07, .06];
const footBrake = 480;
const hipYawResponse = 24;
const hipTiltResponse = 31;
const brakeRate = 14;
const plantedTurnScale = .6;
const motionResponse = 20;
// Group pose rate, body rate, hand acceleration limit and hand settling rate by action.
const releaseSprings = {
  [athleteActions.Shot]: [18, 14, 140, 24],
  [athleteActions.Layup]: [16, 12, 130, 22],
  [athleteActions.Pass]: [19, 12, 155, 24],
  [athleteActions.Catch]: [14, 11, 120, 22],
  [athleteActions.Pickup]: [14, 11, 120, 22],
  [athleteActions.Pump]: [18, 14, 140, 24]
};
// Tune the support hand’s blend rate and up to 80 ms of anticipation, boosting acceleration as lag grows from 4 to 20 cm.
const handLead = {
  rate: 30,
  ahead: .08,
  from: .04,
  to: .2,
  push: 260
};
const carryStiffness = 170;
const contestSpring = 0;
const receiveSpring = 1;
const pelvisSpring = 2;
const gaitSpring = 3;
const stanceSpring = 4;
const callSpring = 5;
const boxOutSpring = 6;
const hypeSpring = 7;
const disappointmentSpring = 8;
const beatTolerance = 1.1;
const walkingSag = .024;
const sagCompression = 22;
const sagRecovery = 12;
const landingBlendTime = .22;
const hangResponse = 9.5;
const hangAccelerationLimit = 60;
const ballOffsetScratch = new Float64Array(3);
const handFree = 0;
const handCarrying = 1;
const handOnBall = 2;
const handOnRim = 3;
const handReaching = 4;

export { BlockContactClock, armOffsets, ballOffsetScratch, beatTolerance, boxOutSpring, brakeRate, callSpring, carryStiffness, channelAccelerationLimits, channelLatency, channelResponse, contestSpring, disappointmentSpring, excessRotations, footBrake, footTurnRate, footworkSpeedThreshold, fullRotations, gaitSpring, handCarrying, handFree, handLead, handOnBall, handOnRim, handReaching, hangAccelerationLimit, hangResponse, hardFallSpeed, hipTiltResponse, hipYawResponse, hypeSpring, landingBlendTime, landingDuration, legExtensionLimit, legSlack, maxFootSpeed, motionResponse, parametersWrapDegrees, pelvisAngles, pelvisSpring, plantedTurnScale, receiveSpring, releaseSprings, sagCompression, sagRecovery, sampleKeyCurve, stanceSpring, strideAtSpeed, strideProfile, unwindShoulder, walkingSag }
