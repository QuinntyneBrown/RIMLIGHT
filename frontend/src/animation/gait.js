// Speed, gait, foot targets and movement styles. See issues 066.

import { addChannel, armChannels, blendPose, captureHz, claviclePitch, clavicleRoll, dampingFactor, decaySpring, elbowBend, fingerCurl, followAxis, followPoint, freeWeight, headPitch, headRoll, headYaw, hipX, hipY, hipZ, keyframe, leftArm, leftLeg, lookWeight, makePose, makePoseMask, mirroredKeys, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, pelvisYaw, poseSize, recordedChannels, rightArm, rotateLocalX, rotateLocalY, rotateLocalZ, rotateVector, sampleKeyframes, sampleMotionFrame, shoulderPitch, shoulderSpread, shoulderTwist, signedAngle, smoothMax, spinePitch, spineRoll, spineYaw, thumbCurl, toDegrees, toRadians, wristPitch, wristRoll, wristYaw, writeQuaternion } from '../motion/decoder.js'
import { styleHelper56, styleHelper57, styleLimit45, styleLimit46, styleLimit47, styleLimit48, styleLimit49, styleLimit50, styleLimit51, styleLimit52, styleLimit53, styleLimit54, styleLimit55, styleLimit56, styleLimit57, styleLimit58, styleLimit59, styleResult10, styleResult11, styleResult12, styleResult13, styleTable28, styleTable29, styleValue10, styleValue3, styleValue4, styleValue5, styleValue6, styleValue7, styleValue8, styleValue9 } from './style.js'
import { athleteActions, ballModes, matchPhases } from '../catalog/rules.js'
import { tuningBody, tuningBy } from '../match/attributes.js'
import { getMotion } from '../motion/load.js'
import { contactsHelper1, contactsHelper2 } from './contacts.js'
import { catchWindow, jumpShots, layups, pickupWindow, tricks } from '../catalog/moves.js'
import { compileBallPath, heldBallKey } from './poses.js'
import { hashText } from '../match/math.js'
import gaitTable22 from '../data/animation/gait/gaitTable22.json' with {type:'json'}
import gaitSettings5 from '../data/animation/gait/gaitSettings5.json' with {type:'json'}
import gaitSettings9 from '../data/animation/gait/gaitSettings9.json' with {type:'json'}
import athleteGaitOverrides from '../data/animation/gait/athleteGaitOverrides.json' with {type:'json'}
import gaitSettings10 from '../data/animation/gait/gaitSettings10.json' with {type:'json'}

// Drive damped upper-body offsets from pose rates and acceleration in substeps of at most 1/120 second, attenuating arm motion as each hand engages and reducing secondary motion during recorded playback.
class SecondaryPoseMotion {
  constructor(persona) {
    this.p = persona;
    this.slow = motionLerp(1.12, .84, persona.style.heavy);
    this.start = persona.style.seed * 900;
    this.lead = persona.quirk("lead") - .5;
  }
  x = new Float64Array(styleValue9);
  v = new Float64Array(styleValue9);
  push = new Float64Array(styleValue9);
  was = new Float64Array(styleLimit59);
  now = new Float64Array(styleLimit59);
  rate = new Float64Array(styleLimit59);
  own = new Float64Array(styleValue10);
  ownV = new Float64Array(styleValue10);
  posed = new Float64Array(styleValue10);
  speed = new Float64Array(styleValue10);
  y = 0;
  vy = 0;
  ay = 0;
  held = 0;
  real = 0;
  slow;
  start;
  lead;
  reset() {
    this.x.fill(0);
    this.v.fill(0);
    this.own.fill(0);
    this.ownV.fill(0);
    this.speed.fill(0);
    this.rate.fill(0);
    this.vy = this.ay = this.held = 0;
  }
  apply(pose, deltaSeconds, fresh, yawDeltaDegrees, forwardAcceleration, lateralAcceleration, rootHeight, handWeights, timeSeconds, tapeWeight = 0) {
    const {
      was: previousAngles,
      now: angles,
      rate: angularRates,
      x: offsets,
      v: velocities,
      push: targets
    } = this;
    const estimatedHipY = rootHeight + pose[hipY] * this.p.def.body.height / 100;
    angles[styleLimit53] = pose[pelvisYaw] + pose[spineYaw];
    angles[styleLimit54] = pose[pelvisYaw];
    angles[styleLimit55] = pose[pelvisPitch] + pose[spinePitch];
    angles[styleLimit56] = pose[pelvisRoll] + pose[spineRoll];
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = index16 ? rightArm : leftArm;
      angles[styleLimit57 + index16] = pose[value4 + shoulderPitch] + pose[value4 + elbowBend];
      angles[styleLimit58 + index16] = pose[value4 + shoulderSpread];
    }
    if (fresh) {
      this.reset();
      this.y = estimatedHipY;
    } else if (deltaSeconds > 1e-4) {
      const value5 = dampingFactor(30, deltaSeconds);
      for (let index17 = 0; index17 < styleLimit59; index17++) {
        angularRates[index17] += (motionClamp((styleHelper57(angles[index17] - previousAngles[index17]) + (index17 === styleLimit53 ? yawDeltaDegrees : 0)) / deltaSeconds, -1500, 1500) - angularRates[index17]) * value5;
      }
      const vy = this.vy + (motionClamp((estimatedHipY - this.y) / deltaSeconds, -9, 9) - this.vy) * dampingFactor(45, deltaSeconds);
      this.ay += (motionClamp((vy - this.vy) / deltaSeconds, -40, 40) - this.ay) * dampingFactor(26, deltaSeconds);
      this.vy = vy;
      this.y = estimatedHipY;
      this.drive(pose, forwardAcceleration, lateralAcceleration);
      this.weigh(pose, deltaSeconds);
      const loose = this.p.loose;
      let deltaSeconds2 = deltaSeconds;
      for (; deltaSeconds2 > 1e-5;) {
        const minValue = Math.min(deltaSeconds2, .008333333333333333);
        deltaSeconds2 -= minValue;
        for (let index18 = 0; index18 < styleValue9; index18++) {
          const value6 = styleResult11[index18] * this.slow;
          velocities[index18] += ((targets[index18] * loose - offsets[index18]) * value6 * value6 - 2 * styleResult12[index18] * value6 * velocities[index18]) * minValue;
          offsets[index18] = motionClamp(offsets[index18] + velocities[index18] * minValue, -styleResult13[index18], styleResult13[index18]);
        }
      }
      let result2 = 0;
      for (let index19 = 0; index19 < styleLimit59; index19++) {
        result2 += Math.abs(angularRates[index19]);
      }
      const value7 = motionSmoothstep(260, 60, result2);
      this.held += (value7 - this.held) * dampingFactor(value7 > this.held ? 2.4 : 9, deltaSeconds);
    }
    previousAngles.set(angles);
    this.real += (tapeWeight - this.real) * (fresh ? 1 : dampingFactor(9, deltaSeconds));
    const inertiaWeight = 1 - .8 * this.real;
    const springWeight = 1 - .7 * this.real;
    for (let index20 = 0; index20 < styleValue10; index20++) {
      const value8 = styleTable29[index20][0];
      const value9 = styleHelper56(value8);
      this.posed[index20] = pose[value8];
      pose[value8] += this.own[index20] * (value9 < 0 ? 1 : 1 - handWeights[value9]) * inertiaWeight;
    }
    for (let index21 = 0; index21 < styleValue9; index21++) {
      pose[styleResult10[index21]] += (index21 < styleValue4 ? offsets[index21] * (1 - handWeights[index21 < styleValue3 ? 0 : 1]) : offsets[index21]) * springWeight;
    }
    const seededTime = timeSeconds + this.start;
    const swayScale = (.6 + .4 * this.p.loose) * (1 - .55 * this.real);
    for (let index22 = 0; index22 < styleTable28.length; index22++) {
      const [value10, value11, value12] = styleTable28[index22];
      const value13 = value10 < leftArm ? 1 : 1 - handWeights[value10 < rightArm ? 0 : 1];
      if (value13 > 0) {
        pose[value10] += value11 * swayScale * value13 * (.62 * Math.sin(seededTime * value12 + index22 * 2.4) + .38 * Math.sin(seededTime * value12 * 2.37 + index22));
      }
    }
    const stillness = this.held;
    pose[hipY] -= .9 * stillness;
    pose[spinePitch] += 1.6 * stillness;
    pose[headPitch] += stillness;
    for (let index23 = 0; index23 < 2; index23++) {
      const value14 = index23 ? rightArm : leftArm;
      const value15 = stillness * (1 - handWeights[index23]);
      pose[value14 + shoulderPitch] *= 1 - .05 * value15;
      pose[value14 + shoulderSpread] *= 1 - .08 * value15;
      pose[value14 + claviclePitch] -= 1.4 * value15;
      pose[value14 + elbowBend] = -smoothMax(-Math.max(2, pose[value14 + elbowBend]), -148, 12);
    }
  }
  weigh(pose, deltaSeconds) {
    const {
      own: offsets,
      ownV: velocities,
      posed: previousPose,
      speed: previousRates
    } = this;
    for (let index16 = 0; index16 < styleValue10; index16++) {
      const [value4, value5, value6, value7, value8] = styleTable29[index16];
      const value9 = value5 * this.slow;
      const value10 = motionClamp(styleHelper57(pose[value4] - previousPose[index16]) / deltaSeconds, -2400, 2400);
      velocities[index16] -= (value10 - previousRates[index16]) * value7;
      previousRates[index16] = value10;
      for (let index17 = deltaSeconds; index17 > 1e-5; index17 -= 1 / 120) {
        const minValue = Math.min(index17, .008333333333333333);
        velocities[index16] -= (offsets[index16] * value9 * value9 + 2 * value6 * value9 * velocities[index16]) * minValue;
        offsets[index16] = motionClamp(offsets[index16] + velocities[index16] * minValue, -value8, value8);
      }
    }
  }
  drive(pose, forwardAcceleration, lateralAcceleration) {
    const {
      push: targets,
      rate: angularRates
    } = this;
    const torsoYawRate = angularRates[styleLimit53];
    const turnLoad = Math.min(26, torsoYawRate * torsoYawRate / 17e3);
    const verticalG = motionClamp(this.ay / 9.8, -1, 3.2);
    const armBias = Math.tanh((pose[leftArm + shoulderPitch] - pose[rightArm + shoulderPitch]) / 22 + this.p.style.drop * .02 + this.lead);
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = index16 * styleValue3;
      const value5 = index16 ? -1 : 1;
      const value6 = index16 ? rightArm : leftArm;
      const value7 = pose[value6 + shoulderPitch];
      const value8 = pose[value6 + shoulderSpread];
      const value9 = Math.hypot(value7, value8) || 1;
      const value10 = -10 * verticalG * Math.sin(Math.min(value9, 170) * toRadians);
      const value11 = pose[value6 + wristPitch] * toRadians;
      const sine = Math.sin(value11);
      const cosine = Math.cos(value11);
      const value12 = .5 + .5 * value5 * armBias;
      const maxValue = Math.max(0, -forwardAcceleration);
      targets[value4 + styleLimit45] = motionClamp(value5 * torsoYawRate * .04 - forwardAcceleration * (.45 + .8 * value12) - angularRates[styleLimit55] * .03 + value10 * value7 / value9, -32, 34);
      targets[value4 + styleLimit46] = motionClamp(turnLoad - value5 * lateralAcceleration * .85 + maxValue * (1.05 - .95 * value12) + value5 * angularRates[styleLimit56] * .03 + value10 * value8 / value9 - Math.min(verticalG, 0) * 7, -18, 34);
      targets[value4 + styleLimit47] = motionClamp(-turnLoad * .8 + (forwardAcceleration > 0 ? -.35 * forwardAcceleration : maxValue * (.35 + .85 * value12)) - verticalG * 4, -20, 32);
      const angularRate = angularRates[styleLimit57 + index16];
      const angularRate2 = angularRates[styleLimit58 + index16];
      targets[value4 + styleLimit48] = motionClamp((angularRate * sine + angularRate2 * cosine) * .034 + forwardAcceleration * .4 + verticalG * 5, -34, 34);
      targets[value4 + styleLimit49] = motionClamp((angularRate2 * sine - angularRate * cosine) * .018, -16, 16);
      targets[value4 + styleLimit50] = -Math.min(20, Math.abs(torsoYawRate) * .03 + (Math.abs(angularRate) + Math.abs(angularRate2)) * .018);
      targets[value4 + styleLimit51] = motionClamp(-verticalG * 2.4 + turnLoad * .2, -7, 6);
      targets[value4 + styleLimit52] = motionClamp(value5 * torsoYawRate * .012 - forwardAcceleration * .2, -9, 9);
    }
    targets[styleValue4] = motionClamp(-forwardAcceleration * (forwardAcceleration < 0 ? .42 : .22), -6, 11);
    targets[styleValue5] = motionClamp(-angularRates[styleLimit54] * .024, -14, 14);
    targets[styleValue6] = motionClamp(-lateralAcceleration * .4, -9, 9);
    targets[styleValue7] = motionClamp(-forwardAcceleration * .22 + verticalG * 2.6 - angularRates[styleLimit55] * .015, -7, 9);
    targets[styleValue8] = motionClamp(-lateralAcceleration * .24, -7, 7);
  }
}
const gaitLimit1 = 0;
const gaitLimit2 = 1;
const gaitLimit3 = 2;
const gaitLimit4 = 3;
const gaitLimit5 = 4;
const gaitLimit6 = 5;
const gaitTable1 = [9, 1.4, [0, 0, 0, 1, 0, 0]];
const gaitTable2 = [9, 1.4, [1, 0, 0, 0, 0, 0]];
const gaitTable3 = [9, 1.3, [0, .72, .06, .22, 0, 0]];
const gaitTable4 = [.8, 1.3, [0, .42, .2, .2, .18, 0]];
const gaitTable5 = [.62, 1.3, [0, .3, .42, .28, 0, 0]];
const gaitTable6 = [.9, 1.5, [0, .45, .35, .2, 0, 0]];
const gaitTable7 = [.75, 1.3, [.5, .2, 0, .1, .2, 0]];
const gaitTable8 = [.9, 1.02, [.28, .66, 0, 0, .06, 0]];
const gaitTable9 = [.55, 1.2, [.46, .44, 0, 0, .1, 0]];
const gaitTable10 = [1.3, 1.6, [.22, .14, .26, .04, .2, .14]];
const gaitTable11 = [4, 10];
const gaitValue1 = 1 / 14;
// Pick a seeded gaze target from action, possession and nearby players, allow an explicit override, and lead rapid turns while smoothing head yaw and pitch in radians unless the frame is fresh.
class GazeController {
  constructor(persona) {
    this.p = persona;
    this.start = persona.style.seed * 331;
    this.calm = motionLerp(.8, 1.45, persona.quirk("eyes"));
  }
  at = {
    x: 0,
    y: 1.5,
    z: 5
  };
  head = new Float64Array(2);
  hurry = 0;
  speed = new Float64Array(2);
  off = new Float64Array(2);
  busy = null;
  look = -1;
  what = gaitLimit1;
  dice = new Float64Array(3);
  start;
  calm;
  reset() {
    this.busy = null;
    this.look = -1;
    this.speed.fill(0);
  }
  roll(interval, channel) {
    const sample = Math.sin((interval + this.start) * 12.9898 + channel * 78.233) * 43758.5453;
    return sample - Math.floor(sample);
  }
  mind(athlete, context, motion, hasBall) {
    const action = athlete.act;
    const ball = context.ball;
    if (action === athleteActions.Shot || action === athleteActions.Layup || action === athleteActions.Dunk || action === athleteActions.Pump || action === athleteActions.Oop && hasBall) {
      return gaitTable1;
    }
    if (hasBall) {
      if (action === athleteActions.Trick) {
        return gaitTable3;
      }
      if (motion.stance > .5 && motion.oppBack > .5) {
        return gaitTable6;
      }
      if (motion.hold > .5) {
        return gaitTable5;
      }
      return gaitTable4;
    }
    if (action === athleteActions.Steal || action === athleteActions.Block || action === athleteActions.Catch || action === athleteActions.Oop || ball.mode === ballModes.Shot || ball.mode === ballModes.Loose || ball.mode === ballModes.Pass && ball.to === athlete.id || motion.contest > .4) {
      return gaitTable2;
    }
    if (context.phase !== matchPhases.Live) {
      return gaitTable10;
    }
    if (context.teamHasBall) {
      return gaitTable7;
    }
    if (context.opp.ball && context.opp.dist < 6) {
      return gaitTable8;
    }
    return gaitTable9;
  }
  step(deltaSeconds, fresh, athlete, context, motion, hasBall, eyeHeight, yawRate, overrideTarget) {
    const {
      at: target,
      head: headAngles,
      speed: angularVelocity,
      off: angleError,
      dice: jitter2,
      p: persona
    } = this;
    const gazeProfile = this.mind(athlete, context, motion, hasBall);
    const lookTime = context.time / (gazeProfile[0] * this.calm) + this.start;
    const interval = Math.floor(lookTime);
    const lookIndex = lookTime - interval < .75 * this.roll(interval, 0) ? interval - 1 : interval;
    if (gazeProfile !== this.busy || lookIndex !== this.look) {
      this.busy = gazeProfile;
      this.look = lookIndex;
      const values2 = gazeProfile[2];
      const value4 = context.opp.dist < 9 ? gazeProfile === gaitTable4 ? .45 + .9 * motion.oppNear : 1 : 0;
      const value5 = context.mate && context.mate.dist < 15 ? 1 : 0;
      const value6 = gazeProfile === gaitTable4 || gazeProfile === gaitTable7 ? motionSmoothstep(.6, 3, motion.speed) * 1.6 + .2 : 1;
      const apply3 = value10 => values2[value10] * (value10 === gaitLimit2 ? value4 : value10 === gaitLimit3 ? value5 : value10 === gaitLimit5 ? value6 : 1);
      let result2 = this.roll(lookIndex, 1);
      let result3 = 0;
      for (let index16 = 0; index16 < values2.length; index16++) {
        result3 += apply3(index16);
      }
      this.what = gaitLimit5;
      result2 *= result3;
      for (let what = 0; what < values2.length; what++) {
        if ((result2 -= apply3(what)) < 0) {
          this.what = what;
          break;
        }
      }
      for (let index17 = 0; index17 < 3; index17++) {
        jitter2[index17] = this.roll(lookIndex, 2 + index17) * 2 - 1;
      }
    }
    const ball = context.ball;
    const opponent = context.opp;
    if (this.what === gaitLimit3 && !context.mate) {
      this.what = gaitLimit5;
    }
    if (overrideTarget) {
      target.x = overrideTarget.x;
      target.y = overrideTarget.y;
      target.z = overrideTarget.z;
    } else {
      switch (this.what) {
        case gaitLimit1:
          target.x = ball.x;
          target.y = Math.max(.45, ball.y);
          target.z = ball.z;
          break;
        case gaitLimit2:
          if (gazeProfile === gaitTable6) {
            const value7 = athlete.yaw - athlete.hand * 1.9;
            target.x = athlete.x + Math.sin(value7) * 3;
            target.y = 1.5;
            target.z = athlete.z + Math.cos(value7) * 3;
            break;
          }
          target.x = opponent.x + jitter2[0] * .12;
          target.y = gazeProfile[1] + jitter2[1] * .28;
          target.z = opponent.z + jitter2[2] * .12;
          break;
        case gaitLimit3:
          target.x = context.mate.x;
          target.y = 1.45 + jitter2[1] * .15;
          target.z = context.mate.z;
          break;
        case gaitLimit4:
          target.x = context.hoopX;
          target.y = 2.95;
          target.z = 0;
          break;
        default:
          {
            const value8 = (motion.speed > 1 ? Math.atan2(athlete.vx, athlete.vz) : athlete.yaw) + jitter2[0] * (motion.speed > 1 ? .55 : 1.15);
            const value9 = this.what === gaitLimit6 ? 1.7 : 5 + 2 * jitter2[2];
            target.x = athlete.x + Math.sin(value8) * value9;
            target.y = this.what === gaitLimit6 ? .05 : 1.3 + .5 * jitter2[1];
            target.z = athlete.z + Math.cos(value8) * value9;
          }
      }
    }
    const turnWeight = motionSmoothstep(gaitTable11[0], gaitTable11[1], Math.abs(yawRate));
    const targetDx = target.x - athlete.x;
    const targetDz = target.z - athlete.z;
    const horizontalDistance = Math.max(.35, Math.hypot(targetDx, targetDz));
    const yawError = signedAngle(Math.atan2(targetDx, targetDz) - athlete.yaw);
    const yawMagnitude = Math.abs(yawError);
    const targetPitch = motionClamp(-Math.atan2(target.y - (athlete.y + eyeHeight), horizontalDistance), -1, .7);
    this.hurry = Math.max(turnWeight, this.hurry - 5 * deltaSeconds);
    const lookYaw = yawError * motionLerp(.62, .94, motionSmoothstep(.1, .9, yawMagnitude));
    const turnSign = yawRate < 0 ? -1 : 1;
    const turnLead = Math.min(Math.abs(yawRate) * gaitValue1, 1.2);
    const targetYaw = athlete.yaw + motionLerp(lookYaw + motionClamp(yawRate * .08, -.4, .4), turnSign * Math.max(lookYaw * turnSign, turnLead), turnWeight);
    if (fresh) {
      headAngles[0] = targetYaw;
      headAngles[1] = targetPitch * .85;
      angularVelocity.fill(0);
      return;
    }
    const responseRate = gazeProfile === gaitTable1 || gazeProfile === gaitTable2 ? 13.5 : gazeProfile === gaitTable10 ? motionLerp(5.5, 8, persona.quirk("eyes")) : motionLerp(8.5, 11, persona.quirk("eyes"));
    angleError[0] = signedAngle(headAngles[0] - targetYaw);
    angleError[1] = headAngles[1] - targetPitch * .85;
    decaySpring(angleError, angularVelocity, 0, responseRate, deltaSeconds);
    decaySpring(angleError, angularVelocity, 1, responseRate, deltaSeconds);
    headAngles[0] = targetYaw + angleError[0];
    headAngles[1] = targetPitch * .85 + angleError[1];
  }
}
const gaitLimit7 = 22;
const gaitLimit8 = 8;
const gaitHelper1 = value => value < gaitLimit7 ? value : gaitLimit7 + gaitLimit8 * (1 - Math.exp((gaitLimit7 - value) / gaitLimit8));
const gaitTable12 = [36, 62];
const gaitTable13 = [2.5, 7];
class GaitController1 {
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
  constructor(value4) {
    const {
      heavy
    } = value4.style;
    this.own = this.stiff = motionLerp(13.8, 8.8, heavy);
    this.damp = motionLerp(.6, .8, heavy);
    this.soft = motionLerp(.94, 1.12, heavy);
    this.hard = 100 / value4.def.body.height;
  }
  reset() {
    this.x.fill(0);
    this.v.fill(0);
    this.ring = 0;
    this.gives = false;
  }
  hit(value4, value5, value6, side, twist) {
    const {
      x: value7,
      v: value8
    } = this;
    value7[0] += value5 * this.hard;
    value8[0] += value4 * this.hard;
    this.ring = Math.max(this.ring * .5, motionSmoothstep(3.8, 5.6, value4));
    this.depth = Math.max(value7[0] + 1, value4 * value4 / (2 * motionLerp(gaitTable12[0], gaitTable12[1], motionSmoothstep(gaitTable13[0], gaitTable13[1], value4))) * this.hard * this.soft * (1 + .2 * value6));
    this.gives = value8[0] > 0;
    this.stiff = this.own * (1 - .22 * value6) * (1 - .24 * this.ring);
    this.side = side;
    this.twist = twist;
  }
  step(first, second = false) {
    const {
      x: value4,
      v: value5
    } = this;
    const value6 = second ? 38 : this.stiff;
    const value7 = second ? 1 : this.damp;
    for (second && (this.gives = false); first > 1e-5;) {
      const minValue = Math.min(first, .008333333333333333);
      first -= minValue;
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
  apply(first, second) {
    const {
      x: value4,
      side,
      twist
    } = this;
    const maxValue = Math.max(0, -first[hipY]);
    const value5 = 1 - motionClamp(first[freeWeight], 0, 1);
    const value6 = Math.max(-2.4, gaitHelper1(Math.max(0, maxValue + value4[0])) - gaitHelper1(maxValue)) * value5;
    const value7 = motionSmoothstep(88, 40, first[pelvisPitch] + first[spinePitch]);
    const value8 = motionClamp(value4[1], -5, 14) * value5 * value7;
    const value9 = motionClamp(value4[2], -5, 14) * value5;
    first[hipY] -= value6;
    first[pelvisPitch] += value6 * 1.1 * value7;
    first[pelvisRoll] += side * value6 * .55;
    first[hipX] += side * value6 * .16;
    first[spinePitch] += value8 * 1.15;
    first[spineRoll] -= side * value8 * .5;
    first[spineYaw] += twist * value8 * .9;
    first[headPitch] += value9 * (.8 + .4 * this.ring);
    for (let index16 = 0; index16 < 2; index16++) {
      const value10 = index16 ? rightArm : leftArm;
      const value11 = second[index16] * (1 + (index16 ? -.35 : .35) * twist);
      first[value10 + shoulderSpread] += value9 * 1.5 * value11;
      first[value10 + shoulderPitch] -= value9 * .8 * value11;
      first[value10 + elbowBend] += value9 * 1.2 * value11;
      first[value10 + claviclePitch] -= value8 * .45;
    }
  }
}
const gaitTable14 = [24, 1.6, 30];
const gaitTable15 = [24, 2.6, 44];
const gaitTable16 = [18, 1.6, 26];
const gaitTable17 = [55, 4, 220];
const gaitLimit9 = .2;
const gaitLimit10 = .13;
const gaitLimit11 = .02;
const gaitLimit12 = 1.6;
const gaitLimit13 = 4;
const gaitLimit14 = .1;
const gaitLimit15 = .3;
const gaitLimit16 = .25;
const gaitLimit17 = .04;
const gaitLimit18 = .045;
// Use the two nearest bodies to resolve overlap and impact lean, shift one stance target for up to 0.6 seconds after a strong hit and keep hands and ball clear of neighboring torsos and heads.
class BodyContactResponse {
  constructor(solver, definition) {
    this.sol = solver;
    this.def = definition;
    const {
      bulk,
      height
    } = definition.body;
    const dimensions = solver.d;
    this.girth = (.062 + .034 * bulk) * height;
    this.skull = dimensions.headH * .42;
    this.radius = tuningBy(tuningBody.radius, motionUnit(bulk));
    this.mass = tuningBy(tuningBody.mass, motionUnit(bulk)) * (height / 1.9) * (1 + tuningBody.power * definition.stats.power / 99);
    this.bend = .2 * (dimensions.spine + dimensions.chest + dimensions.neck) + .8 * (.42 * (dimensions.chest + dimensions.neck) + .58 * dimensions.neck);
  }
  trunk = new Float64Array(9);
  drawn = new Float64Array(9);
  girth;
  skull;
  mass;
  room = 0;
  yields = 1;
  near = false;
  alone = 9;
  into = 0;
  radius;
  bend;
  p = new Float64Array(9);
  v = new Float64Array(9);
  was = new Float64Array(9);
  to = new Float64Array(9);
  w = new Float64Array(5);
  wv = new Float64Array(5);
  rush = new Float64Array(24);
  apart = new Float64Array(6).fill(9);
  age = 9;
  hard = 0;
  run = 0;
  ax = 0;
  az = 1;
  side = 0;
  who = -1;
  crowd = null;
  x = 0;
  y = 0;
  z = 0;
  sn = 0;
  cs = 1;
  faces = new Float64Array(4);
  comes = new Float64Array(6);
  line = new Float64Array(18);
  last = new Float64Array(6);
  lastV = new Float64Array(6);
  lastWas = new Float64Array(6);
  o = new Float64Array(8);
  q = new Float64Array(8);
  reset() {
    for (const item29 of [this.p, this.v, this.was, this.w, this.wv, this.rush]) {
      item29.fill(0);
    }
    for (const item30 of [this.last, this.lastV, this.lastWas]) {
      item30.fill(0);
    }
    this.apart.fill(9);
    this.age = this.alone = 9;
    this.into = 0;
  }
  clear(x, y, z, w) {
    this.sol.clear(x, y, z, w);
  }
  step(pose, athlete, context, deltaSeconds, fresh, handWeights) {
    const {
      to: targets,
      p: offsets,
      v: velocities,
      was: previousTargets,
      w: weights,
      wv: weightRates,
      sol: solver
    } = this;
    const crowd = this.crowd = context.crowd ?? null;
    if (!crowd || (this.near = false, crowd.bodies[athlete.id] = this, this.alone = crowd.near[0].id < 0 ? this.alone + deltaSeconds : 0, this.alone > 1)) {
      return;
    }
    this.stand(pose);
    this.x = athlete.x;
    this.y = athlete.y;
    this.z = athlete.z;
    this.sn = Math.sin(athlete.yaw);
    this.cs = Math.cos(athlete.yaw);
    this.room = this.radius + (athlete.stance ? tuningBody.stanceWide : 0);
    const {
      act: action
    } = athlete;
    const yieldTarget = action === athleteActions.Knocked || action === athleteActions.Ankles || action === athleteActions.Dive || action === athleteActions.Dunk || action === athleteActions.Oop || action === athleteActions.Layup ? 0 : 1 - motionSmoothstep(.04, .3, athlete.y);
    this.yields += (yieldTarget - this.yields) * (fresh ? 1 : dampingFactor(16, deltaSeconds));
    targets.fill(0);
    let twistDegrees = 0;
    this.age += deltaSeconds;
    const velocityDecay = Math.exp(-6 * deltaSeconds);
    for (let index16 = 0; index16 < 6; index16++) {
      this.apart[index16] += deltaSeconds;
    }
    for (let index17 = 0; index17 < 24; index17++) {
      this.rush[index17] *= velocityDecay;
    }
    for (let index18 = 0; index18 < 2; index18++) {
      const record = crowd.near[index18];
      const value4 = record.id < 0 ? null : crowd.bodies[record.id];
      if (value4) {
        this.faces[index18 * 2] = Math.sin(record.yaw);
        this.faces[index18 * 2 + 1] = Math.cos(record.yaw);
        twistDegrees += this.lean(record, value4, index18);
        this.meet(athlete, record, value4);
        this.expect(athlete, record, value4, index18);
      }
    }
    const impact = this.hard * (1 - motionSmoothstep(gaitLimit14, gaitLimit15, this.age)) * this.yields;
    const approachShare = this.run;
    const passiveShare = 1 - approachShare;
    this.into = approachShare * this.hard * (1 - motionSmoothstep(.12, .4, this.age));
    if (impact > 0) {
      const {
        ax,
        az,
        side
      } = this;
      const value5 = impact * (.1 * passiveShare + .06 * approachShare);
      const value6 = impact * (.27 * passiveShare - .02 * approachShare);
      const value7 = this.hard * (1 - motionSmoothstep(gaitLimit14, gaitLimit15, this.age - gaitLimit17)) * motionSmoothstep(0, gaitLimit17, this.age) * this.yields * (.08 * passiveShare - .03 * approachShare);
      targets[0] += ax * value5;
      targets[2] += az * value5;
      targets[3] += ax * value6;
      targets[5] += az * value6;
      targets[6] += ax * value7;
      targets[8] += az * value7;
      twistDegrees += impact * side * (18 * passiveShare - 26 * approachShare);
    }
    const sideWeight = motionUnit(.5 + 2 * this.side);
    const passiveImpact = impact * passiveShare;
    const activeImpact = impact * approachShare;
    for (let index19 = 0; index19 < 2; index19++) {
      const value8 = motionSmoothstep(.1, .5, index19 ? 1 - sideWeight : sideWeight) * (1 - handWeights[index19]);
      this.ease(1 + index19, passiveImpact * value8, deltaSeconds, fresh);
      this.ease(3 + index19, activeImpact * value8, deltaSeconds, fresh);
    }
    if (fresh) {
      offsets.set(targets);
      previousTargets.set(targets);
      velocities.fill(0);
      weights[0] = twistDegrees;
      weightRates[0] = 0;
    } else {
      if (deltaSeconds > 1e-4) {
        followPoint(offsets, velocities, previousTargets, 0, targets[0], 0, targets[2], ...gaitTable14, deltaSeconds);
        followPoint(offsets, velocities, previousTargets, 3, targets[3], 0, targets[5], ...gaitTable15, deltaSeconds);
        followPoint(offsets, velocities, previousTargets, 6, targets[6], 0, targets[8], ...gaitTable16, deltaSeconds);
        followAxis(weights, weightRates, 0, twistDegrees, 0, 24, 330, 3600, deltaSeconds);
      }
    }
    this.pose(pose, solver.unit);
  }
  stagger(input) {
    if (this.age > .6 || this.alone > 1) {
      return;
    }
    const distance = .22 * motionSmoothstep(.4, .85, this.hard * (1 - this.run)) * this.yields * (1 - motionSmoothstep(.4, .6, this.age));
    if (distance < .01) {
      return;
    }
    const localX = this.ax * this.cs - this.az * this.sn;
    const localZ = this.ax * this.sn + this.az * this.cs;
    const footIndex = (input.nx[0] - input.nx[1]) * localX + (input.nz[0] - input.nz[1]) * localZ > 0 ? 0 : 1;
    input.nx[footIndex] += localX * distance;
    input.nz[footIndex] += localZ * distance;
  }
  ease(channel, target, deltaSeconds, fresh) {
    if (fresh) {
      this.w[channel] = target;
      this.wv[channel] = 0;
    } else {
      if (deltaSeconds > 1e-4) {
        followAxis(this.w, this.wv, channel, target, 0, 26, 11, 120, deltaSeconds);
      }
    }
  }
  stand(pose) {
    const {
      trunk,
      q: rotation,
      o: offset,
      sol: solver
    } = this;
    const {
      d: dimensions
    } = solver;
    writeQuaternion(rotation, 0, 0, 0, 0, 1);
    rotateLocalY(rotation, 0, pose[pelvisYaw] * toRadians);
    rotateLocalX(rotation, 0, pose[pelvisPitch] * toRadians);
    rotateLocalZ(rotation, 0, -pose[pelvisRoll] * toRadians);
    trunk[0] = pose[hipX] * solver.unit;
    trunk[1] = dimensions.hipsY + pose[hipY] * solver.rise;
    trunk[2] = pose[hipZ] * solver.unit;
    rotateVector(offset, 0, rotation, 0, 0, dimensions.spine, 0);
    let result2 = trunk[0] + offset[0];
    let result3 = trunk[1] + offset[1];
    let result4 = trunk[2] + offset[2];
    rotateLocalY(rotation, 0, pose[spineYaw] * .42 * toRadians);
    rotateLocalX(rotation, 0, pose[spinePitch] * .42 * toRadians);
    rotateLocalZ(rotation, 0, -pose[spineRoll] * .42 * toRadians);
    rotateVector(offset, 0, rotation, 0, 0, dimensions.chest, 0);
    result2 += offset[0];
    result3 += offset[1];
    result4 += offset[2];
    rotateLocalY(rotation, 0, pose[spineYaw] * .58 * toRadians);
    rotateLocalX(rotation, 0, pose[spinePitch] * .58 * toRadians);
    rotateLocalZ(rotation, 0, -pose[spineRoll] * .58 * toRadians);
    rotateVector(offset, 0, rotation, 0, 0, dimensions.neck, 0);
    trunk[3] = result2 + offset[0];
    trunk[4] = result3 + offset[1];
    trunk[5] = result4 + offset[2];
    for (let index16 = 0; index16 < 3; index16++) {
      trunk[6 + index16] = trunk[3 + index16] + this.drawn[6 + index16] - this.drawn[3 + index16];
    }
  }
  lean(neighbor, otherBody, neighborIndex) {
    const yieldShare = this.yields * otherBody.mass / (this.yields * otherBody.mass + otherBody.yields * this.mass + 1e-6);
    if (yieldShare <= 0 || neighbor.dist > 1.4 || Math.abs(neighbor.y - this.y) > 1.3) {
      return 0;
    }
    const {
      trunk,
      to: targets,
      sn: sinYaw,
      cs: cosYaw,
      faces: facings
    } = this;
    const otherTrunk = otherBody.trunk;
    const facing = facings[neighborIndex * 2];
    const facing2 = facings[neighborIndex * 2 + 1];
    const dx = neighbor.x - this.x;
    const dy = neighbor.y - this.y;
    const dz = neighbor.z - this.z;
    const value4 = dx + otherTrunk[0] * facing2 + otherTrunk[2] * facing;
    const value5 = dy + otherTrunk[1];
    const value6 = dz - otherTrunk[0] * facing + otherTrunk[2] * facing2;
    const value7 = dx + otherTrunk[3] * facing2 + otherTrunk[5] * facing - value4;
    const value8 = dy + otherTrunk[4] - value5;
    const value9 = dz - otherTrunk[3] * facing + otherTrunk[5] * facing2 - value6;
    const value10 = dx + otherTrunk[6] * facing2 + otherTrunk[8] * facing;
    const value11 = dy + otherTrunk[7];
    const value12 = dz - otherTrunk[6] * facing + otherTrunk[8] * facing2;
    const ratio = 1 / (value7 * value7 + value8 * value8 + value9 * value9 || 1);
    const ratio2 = 1 / (Math.sqrt(dx * dx + dz * dz) || 1);
    let result2 = 0;
    for (let index16 = 0; index16 < 4; index16++) {
      const value13 = index16 * 3;
      const value14 = index16 === 1 ? .5 : 0;
      const value15 = value14 ? (trunk[0] + trunk[3]) * value14 : trunk[index16 < 1 ? 0 : value13 - 3];
      const value16 = value14 ? (trunk[1] + trunk[4]) * value14 : trunk[index16 < 1 ? 1 : value13 - 2];
      const value17 = value14 ? (trunk[2] + trunk[5]) * value14 : trunk[index16 < 1 ? 2 : value13 - 1];
      const value18 = value15 * cosYaw + value17 * sinYaw;
      const value19 = value17 * cosYaw - value15 * sinYaw;
      const value20 = index16 === 3 ? this.skull : this.girth;
      const value21 = motionUnit(((value18 - value4) * value7 + (value16 - value5) * value8 + (value19 - value6) * value9) * ratio);
      for (let index17 = 0; index17 < 2; index17++) {
        const value22 = value18 - (index17 ? value10 : value4 + value7 * value21) - dx * ratio2 * .02;
        const value23 = value16 - (index17 ? value11 : value5 + value8 * value21);
        const value24 = value19 - (index17 ? value12 : value6 + value9 * value21) - dz * ratio2 * .02;
        const value25 = value20 + (index17 ? otherBody.skull : otherBody.girth) + gaitLimit11;
        if (value22 * value22 + value24 * value24 + value23 * value23 >= value25 * value25) {
          continue;
        }
        const value26 = Math.sqrt(value22 * value22 + value24 * value24) || 1e-4;
        const value27 = (Math.sqrt(value25 * value25 - value23 * value23) - value26) * yieldShare;
        const value28 = value22 / value26 * value27;
        const value29 = value24 / value26 * value27;
        const value30 = index16 === 0 ? 1 : index16 === 1 ? .7 : .35;
        const value31 = index16 === 0 ? .7 : 1;
        if (value27 * value30 > Math.hypot(targets[0], targets[2])) {
          targets[0] = value28 * value30;
          targets[2] = value29 * value30;
        }
        if (value27 * value31 > Math.hypot(targets[3], targets[5])) {
          targets[3] = value28 * value31;
          targets[5] = value29 * value31;
        }
        if (index16) {
          result2 = Math.max(result2, motionSmoothstep(0, .08, value27 / yieldShare));
        }
      }
    }
    return result2 * 14 * this.beside(-dx * ratio2, -dz * ratio2);
  }
  beside(directionX, directionZ) {
    return -(directionX * this.cs - directionZ * this.sn);
  }
  meet(athlete, neighbor, otherBody) {
    const trunk = this.trunk;
    const otherTrunk = otherBody.trunk;
    const {
      sn,
      cs
    } = this;
    const neighborId = neighbor.id;
    const sine = Math.sin(neighbor.yaw);
    const cosine = Math.cos(neighbor.yaw);
    const ratio = (trunk[0] + trunk[3]) / 2;
    const ratio2 = (trunk[2] + trunk[5]) / 2;
    const ratio3 = (otherTrunk[0] + otherTrunk[3]) / 2;
    const ratio4 = (otherTrunk[2] + otherTrunk[5]) / 2;
    let normalX = athlete.x + ratio * cs + ratio2 * sn - neighbor.x - ratio3 * cosine - ratio4 * sine;
    let normalZ = athlete.z + ratio2 * cs - ratio * sn - neighbor.z - ratio4 * cosine + ratio3 * sine;
    const separation = Math.sqrt(normalX * normalX + normalZ * normalZ) || 1;
    normalX /= separation;
    normalZ /= separation;
    const approachHistory = this.rush;
    const base = neighborId * 4;
    const relativeVx = athlete.vx - neighbor.vx;
    const relativeVz = athlete.vz - neighbor.vz;
    if (relativeVx * relativeVx + relativeVz * relativeVz > approachHistory[base] * approachHistory[base] + approachHistory[base + 1] * approachHistory[base + 1]) {
      approachHistory[base] = relativeVx;
      approachHistory[base + 1] = relativeVz;
      approachHistory[base + 2] = athlete.vx;
      approachHistory[base + 3] = athlete.vz;
    }
    if (separation > this.room + otherBody.room + .08 || Math.abs(neighbor.y - athlete.y) > 1) {
      return;
    }
    const newContact = this.apart[neighborId] > gaitLimit16;
    const closingSpeed2 = -(approachHistory[base] * normalX + approachHistory[base + 1] * normalZ);
    this.apart[neighborId] = 0;
    if (!newContact || closingSpeed2 < gaitLimit12) {
      return;
    }
    const impact = motionSmoothstep(gaitLimit12 / 2, gaitLimit13, closingSpeed2 * otherBody.mass / (this.mass + otherBody.mass));
    if (impact < this.hard * (1 - motionSmoothstep(gaitLimit14, gaitLimit15, this.age))) {
      return;
    }
    this.age = 0;
    this.hard = impact;
    this.run = motionUnit(-(approachHistory[base + 2] * normalX + approachHistory[base + 3] * normalZ) / closingSpeed2);
    this.ax = normalX;
    this.az = normalZ;
    this.who = neighborId;
    const impactSide = this.beside(normalX, normalZ);
    this.side = Math.abs(impactSide) > .25 ? motionClamp(impactSide * 1.6, -1, 1) : .5 * (this.def.hand === "L" ? -1 : 1);
  }
  expect(athlete, neighbor, otherBody, neighborIndex) {
    const {
      faces,
      comes,
      line,
      sn,
      cs
    } = this;
    const face = faces[neighborIndex * 2];
    const face2 = faces[neighborIndex * 2 + 1];
    const otherPose = otherBody.drawn;
    const dx = neighbor.x - athlete.x;
    const dz = neighbor.z - athlete.z;
    const value4 = neighbor.vx - athlete.vx;
    const value5 = neighbor.vz - athlete.vz;
    const lookaheadSeconds = gaitLimit18 * motionSmoothstep(.3, 1.5, -(dx * value4 + dz * value5) / (Math.sqrt(dx * dx + dz * dz) || 1));
    const value6 = comes[neighborIndex * 3] = dx + value4 * lookaheadSeconds;
    const value7 = comes[neighborIndex * 3 + 1] = neighbor.y - athlete.y;
    const value8 = comes[neighborIndex * 3 + 2] = dz + value5 * lookaheadSeconds;
    for (let index16 = 0; index16 < 9; index16 += 3) {
      const value9 = neighborIndex * 9 + index16;
      const value10 = value6 + otherPose[index16] * face2 + otherPose[index16 + 2] * face;
      const value11 = value8 + otherPose[index16 + 2] * face2 - otherPose[index16] * face;
      line[value9] = value10 * cs - value11 * sn;
      line[value9 + 1] = value7 + otherPose[index16 + 1];
      line[value9 + 2] = value10 * sn + value11 * cs;
    }
    const value12 = neighborIndex * 9;
    const value13 = (line[value12] + line[value12 + 3]) / 2 - this.trunk[3];
    const value14 = (line[value12 + 2] + line[value12 + 5]) / 2 - this.trunk[5];
    const value15 = this.sol.armLen + otherBody.girth + .3;
    if (value13 * value13 + value14 * value14 < value15 * value15) {
      this.near = true;
    }
  }
  settle() {
    const {
      drawn,
      sol: {
        P: value4,
        G: value5,
        d: value6
      },
      o: value7
    } = this;
    rotateVector(value7, 0, value5, 16, 0, value6.headH * .5, 0);
    for (let index16 = 0; index16 < 3; index16++) {
      drawn[index16] = value4[index16];
      drawn[3 + index16] = value4[9 + index16];
      drawn[6 + index16] = value4[12 + index16] + value7[index16];
    }
  }
  pose(pose, rigScale) {
    const {
      p: offsets,
      w: weights,
      sn: sinYaw,
      cs: cosYaw
    } = this;
    const magnitude = Math.sqrt(offsets[0] * offsets[0] + offsets[2] * offsets[2]);
    const value4 = magnitude > 1e-6 ? gaitLimit10 * Math.tanh(magnitude / gaitLimit10) / magnitude : 1;
    const value5 = offsets[0] * value4;
    const value6 = offsets[2] * value4;
    pose[hipX] += (value5 * cosYaw - value6 * sinYaw) / rigScale;
    pose[hipZ] += (value5 * sinYaw + value6 * cosYaw) / rigScale;
    let ratio = (offsets[3] - value5) / this.bend;
    let ratio2 = (offsets[5] - value6) / this.bend;
    const magnitude2 = Math.sqrt(ratio * ratio + ratio2 * ratio2);
    const value7 = magnitude2 > 1e-6 ? .4 * Math.tanh(magnitude2 / .4) * toDegrees / magnitude2 : 0;
    ratio *= value7;
    ratio2 *= value7;
    const value8 = ratio * cosYaw - ratio2 * sinYaw;
    const value9 = ratio * sinYaw + ratio2 * cosYaw;
    const value10 = pose[pelvisYaw] * toRadians;
    const sine = Math.sin(value10);
    const cosine = Math.cos(value10);
    const value11 = value10 + pose[spineYaw] * .7 * toRadians;
    const sine2 = Math.sin(value11);
    const cosine2 = Math.cos(value11);
    pose[pelvisPitch] += .2 * (value8 * sine + value9 * cosine);
    pose[pelvisRoll] += .2 * (value8 * cosine - value9 * sine);
    pose[spinePitch] += .8 * (value8 * sine2 + value9 * cosine2);
    pose[spineRoll] += .8 * (value8 * cosine2 - value9 * sine2);
    pose[spineYaw] += weights[0];
    const value12 = (offsets[6] * cosYaw - offsets[8] * sinYaw) * 200;
    const value13 = (offsets[6] * sinYaw + offsets[8] * cosYaw) * 200;
    pose[headPitch] += value12 * sine2 + value13 * cosine2;
    pose[headRoll] += value12 * cosine2 - value13 * sine2;
    for (let index16 = 0; index16 < 2; index16++) {
      const value14 = index16 ? rightArm : leftArm;
      const weight = weights[1 + index16];
      if (!(weight <= .001)) {
        pose[value14 + shoulderPitch] = motionLerp(pose[value14 + shoulderPitch], 46, weight);
        pose[value14 + shoulderSpread] = motionLerp(pose[value14 + shoulderSpread], 24, weight);
        pose[value14 + shoulderTwist] = motionLerp(pose[value14 + shoulderTwist], -34, weight);
        pose[value14 + elbowBend] = motionLerp(pose[value14 + elbowBend], 98, weight);
      }
    }
  }
  out(x, y, z) {
    const {
      crowd,
      line
    } = this;
    let enabled2 = false;
    for (let index16 = 0; index16 < 2; index16++) {
      const record = crowd.near[index16];
      const value4 = record.id < 0 ? null : crowd.bodies[record.id];
      if (!value4) {
        continue;
      }
      const value5 = index16 * 9;
      const value6 = line[value5 + 3] - line[value5];
      const value7 = line[value5 + 4] - line[value5 + 1];
      const value8 = line[value5 + 5] - line[value5 + 2];
      const value9 = motionUnit(((x[0] - line[value5]) * value6 + (x[1] - line[value5 + 1]) * value7 + (x[2] - line[value5 + 2]) * value8) / (value6 * value6 + value7 * value7 + value8 * value8 || 1));
      if (gaitHelper2(x, line[value5] + value6 * value9, line[value5 + 1] + value7 * value9, line[value5 + 2] + value8 * value9, value4.girth + y, z)) {
        enabled2 = true;
      }
      if (gaitHelper2(x, line[value5 + 6], line[value5 + 7], line[value5 + 8], value4.skull + y, z)) {
        enabled2 = true;
      }
    }
    return enabled2;
  }
  ball(first, second) {
    const {
      crowd,
      q: value4,
      sn,
      cs,
      faces,
      comes
    } = this;
    if (crowd) {
      for (let index16 = 0; index16 < 2; index16++) {
        const record = crowd.near[index16];
        const value5 = record.id < 0 ? null : crowd.bodies[record.id];
        if (!value5) {
          continue;
        }
        const face = faces[index16 * 2];
        const face2 = faces[index16 * 2 + 1];
        const value6 = first[0] * cs + first[2] * sn - comes[index16 * 3];
        const value7 = first[1] - comes[index16 * 3 + 1];
        const value8 = first[2] * cs - first[0] * sn - comes[index16 * 3 + 2];
        if (value6 * value6 + value8 * value8 > 1.2) {
          continue;
        }
        const value9 = value6 * face2 - value8 * face;
        const value10 = value6 * face + value8 * face2;
        value4[0] = value9;
        value4[1] = value7;
        value4[2] = value10;
        value5.clear(value4, 0, second, true);
        const value11 = value4[0] - value9;
        const value12 = value4[2] - value10;
        const value13 = value11 * face2 + value12 * face;
        const value14 = value12 * face2 - value11 * face;
        first[0] += value13 * cs - value14 * sn;
        first[1] += value4[1] - value7;
        first[2] += value13 * sn + value14 * cs;
      }
    }
  }
  hand(value4) {
    if (!this.near) {
      return;
    }
    const {
      sol,
      o: value5
    } = this;
    const point = sol.hand[value4];
    const value6 = this.w[3 + value4];
    if (value6 > .01) {
      this.land(value4, value6);
    }
    const value7 = point.x;
    const value8 = point.y;
    const value9 = point.z;
    this.shorten(value4);
    this.palm(value4, .03, 9);
    sol.elbow(value4, value5);
    const value10 = value5[0] = (value5[0] + point.x) / 2;
    const value11 = value5[1] = (value5[1] + point.y) / 2;
    const value12 = value5[2] = (value5[2] + point.z) / 2;
    if (this.out(value5, .035, 9)) {
      point.x += (value5[0] - value10) * 1.6;
      point.y += (value5[1] - value11) * 1.6;
      point.z += (value5[2] - value12) * 1.6;
    }
    const value13 = point.x - value7;
    const value14 = point.y - value8;
    const value15 = point.z - value9;
    const magnitude = Math.sqrt(value13 * value13 + value14 * value14 + value15 * value15);
    const value16 = magnitude > 1e-6 ? gaitLimit9 * Math.tanh(magnitude / gaitLimit9) / magnitude : 1;
    point.x = value7 + value13 * value16;
    point.y = value8 + value14 * value16;
    point.z = value9 + value15 * value16;
  }
  palm(x, y, z) {
    const {
      sol,
      o: value4
    } = this;
    const point = sol.hand[x];
    rotateVector(value4, 3, point.q, 0, 0, -sol.d.palm * .8, 0);
    const value5 = value4[0] = point.x + value4[3];
    const value6 = value4[1] = point.y + value4[4];
    const value7 = value4[2] = point.z + value4[5];
    if (this.out(value4, y, z)) {
      point.x += value4[0] - value5;
      point.y += value4[1] - value6;
      point.z += value4[2] - value7;
    }
  }
  keepOut(x, y, z, w) {
    const {
      sol,
      o: value4,
      last,
      lastV,
      lastWas
    } = this;
    const point = sol.hand[x];
    const value5 = x * 3;
    const value6 = point.x;
    const value7 = point.y;
    const value8 = point.z;
    const value9 = this.near && y;
    if (!value9 && Math.abs(last[value5]) + Math.abs(last[value5 + 1]) + Math.abs(last[value5 + 2]) < 1e-4) {
      last.fill(0, value5, value5 + 3);
      lastV.fill(0, value5, value5 + 3);
      lastWas.fill(0, value5, value5 + 3);
      return;
    }
    if (value9) {
      this.palm(x, .01, .07);
      sol.elbow(x, value4);
      const value10 = value4[0] = (value4[0] + point.x) / 2;
      const value11 = value4[1] = (value4[1] + point.y) / 2;
      const value12 = value4[2] = (value4[2] + point.z) / 2;
      if (this.out(value4, .01, .07)) {
        point.x += (value4[0] - value10) * 1.6;
        point.y += (value4[1] - value11) * 1.6;
        point.z += (value4[2] - value12) * 1.6;
      }
    }
    if (w) {
      last[value5] = lastWas[value5] = point.x - value6;
      last[value5 + 1] = lastWas[value5 + 1] = point.y - value7;
      last[value5 + 2] = lastWas[value5 + 2] = point.z - value8;
      lastV.fill(0, value5, value5 + 3);
    } else {
      if (z > 1e-4) {
        followPoint(last, lastV, lastWas, value5, point.x - value6, point.y - value7, point.z - value8, ...gaitTable17, z);
      }
    }
    point.x = value6 + last[value5];
    point.y = value7 + last[value5 + 1];
    point.z = value8 + last[value5 + 2];
    if (value9) {
      this.elbow(x);
    }
  }
  shorten(value4) {
    const {
      sol,
      crowd,
      line
    } = this;
    const point = sol.hand[value4];
    const value5 = sol.P;
    const value6 = sol.shoulder(value4);
    for (let index16 = 0; index16 < 2; index16++) {
      const record = crowd.near[index16];
      const value7 = record.id < 0 ? null : crowd.bodies[record.id];
      if (!value7) {
        continue;
      }
      const value8 = index16 * 9;
      const value9 = point.x - value5[value6];
      const value10 = point.y - value5[value6 + 1];
      const value11 = point.z - value5[value6 + 2];
      const value12 = line[value8 + 3] - line[value8];
      const value13 = line[value8 + 4] - line[value8 + 1];
      const value14 = line[value8 + 5] - line[value8 + 2];
      const value15 = value5[value6] - line[value8];
      const value16 = value5[value6 + 1] - line[value8 + 1];
      const value17 = value5[value6 + 2] - line[value8 + 2];
      const value18 = value7.girth + .03;
      const value19 = value9 * value9 + value10 * value10 + value11 * value11 || 1e-6;
      const value20 = value12 * value12 + value13 * value13 + value14 * value14 || 1e-6;
      const value21 = value9 * value12 + value10 * value13 + value11 * value14;
      const value22 = value9 * value15 + value10 * value16 + value11 * value17;
      const value23 = value12 * value15 + value13 * value16 + value14 * value17;
      const value24 = motionUnit((value23 * value19 - value21 * value22) / Math.max(1e-6, value19 * value20 - value21 * value21));
      const value25 = motionUnit((value21 * value24 - value22) / value19);
      const value26 = value15 + value9 * value25 - value12 * value24;
      const value27 = value16 + value10 * value25 - value13 * value24;
      const value28 = value17 + value11 * value25 - value14 * value24;
      const magnitude = Math.sqrt(value26 * value26 + value27 * value27 + value28 * value28);
      if (magnitude >= value18) {
        continue;
      }
      const value29 = motionLerp(1, Math.max(.35, value25 - Math.sqrt((value18 * value18 - magnitude * magnitude) / value19)), motionSmoothstep(value18, .3 * value18, magnitude));
      point.x = value5[value6] + value9 * value29;
      point.y = value5[value6 + 1] + value10 * value29;
      point.z = value5[value6 + 2] + value11 * value29;
    }
  }
  land(first, second) {
    const {
      crowd,
      sol,
      line
    } = this;
    const value4 = crowd.near[0].id === this.who ? 0 : 1;
    const value5 = crowd.near[value4].id === this.who ? crowd.bodies[this.who] : null;
    if (!value5) {
      return;
    }
    const value6 = value4 * 9;
    const value7 = sol.shoulder(first);
    const value8 = sol.P;
    const value9 = motionUnit((value8[value7 + 1] - .12 - line[value6 + 1]) / Math.max(.1, line[value6 + 4] - line[value6 + 1]));
    const value10 = value5.girth + .02;
    const value11 = this.ax * this.cs - this.az * this.sn;
    const value12 = this.ax * this.sn + this.az * this.cs;
    const value13 = motionLerp(line[value6], line[value6 + 3], value9) + value11 * value10 + (first ? -.13 : .13) - value8[value7];
    const value14 = motionLerp(line[value6 + 1], line[value6 + 4], value9) - value8[value7 + 1];
    const value15 = motionLerp(line[value6 + 2], line[value6 + 5], value9) + value12 * value10 - value8[value7 + 2];
    const value16 = Math.hypot(value13, value14, value15) || 1;
    const ratio = motionClamp(value16 - sol.d.palm, sol.armLen * .4, sol.armLen * .95) / value16;
    sol.reach(first, value13 * ratio, value14 * ratio, value15 * ratio, second);
  }
  elbow(value4) {
    const {
      sol,
      o: value5
    } = this;
    const value6 = sol.hand[value4];
    for (let index16 = 0; index16 < 2; index16++) {
      sol.elbow(value4, value5);
      const value7 = value5[0];
      const value8 = value5[1];
      const value9 = value5[2];
      if (!this.out(value5, .045, 9)) {
        return;
      }
      value6.px = value5[3] * value5[6] + value5[0] - value7;
      value6.py = value5[4] * value5[6] + value5[1] - value8;
      value6.pz = value5[5] * value5[6] + value5[2] - value9;
    }
  }
}
function gaitHelper2(value, value2, value3, value4, value5, value6) {
  const value7 = value[0] - value2;
  const value8 = value[1] - value3;
  const value9 = value[2] - value4;
  const magnitude = Math.sqrt(value7 * value7 + value8 * value8 + value9 * value9);
  const value10 = value5 * .25;
  if (magnitude >= value5 + value10) {
    return false;
  }
  const value11 = 1 + (smoothMax(magnitude, value5, value10) / Math.max(magnitude, .02) - 1) * (1 - motionSmoothstep(value6, value6 * 2, value5 - magnitude));
  value[0] = value2 + value7 * value11;
  value[1] = value3 + value8 * value11;
  value[2] = value4 + value9 * value11;
  return true;
}
const gaitTable18 = [[hipX, 600, 12], [hipZ, 600, 12], [hipY, 1150, 14], [pelvisPitch, 1700, 12], [pelvisYaw, 2400, 13], [pelvisRoll, 2200, 13], [spinePitch, 2100, 13], [spineYaw, 2500, 14], [spineRoll, 2500, 13]];
for (const item5 of [leftArm, rightArm]) {
  gaitTable18.push([item5 + claviclePitch, 1200, 15], [item5 + clavicleRoll, 1600, 15], [item5 + shoulderPitch, 9500, 17], [item5 + shoulderSpread, 6500, 17], [item5 + shoulderTwist, 10500, 17], [item5 + elbowBend, 13e3, 18], [item5 + wristPitch, 11e3, 19], [item5 + wristYaw, 7500, 20], [item5 + wristRoll, 6500, 20], [item5 + fingerCurl, 13e3, 20], [item5 + thumbCurl, 8e3, 20]);
}
const gaitLimit19 = 9;
const gaitTable19 = [18, 18, 16, 38, 40, 30, 38, 45, 30];
const gaitValue2 = gaitTable18.length;
const gaitResult1 = Int16Array.from(gaitTable18, value => value[0]);
const gaitResult2 = Float64Array.from(gaitTable18, value => value[1]);
const gaitResult3 = Float64Array.from(gaitTable18, value => value[2]);
const gaitResult4 = gaitTable18.findIndex(item => item[0] === hipY);
const gaitResult5 = gaitTable18.findIndex(item => item[0] === pelvisYaw);
const gaitLimit20 = 3400;
const gaitHelper3 = (first, second) => {
  const value = Math.abs(first);
  const value2 = .6 * second;
  if (value <= value2) {
    return first;
  }
  return Math.sign(first) * (value2 + (second - value2) * (1 - Math.exp((value2 - value) / (second - value2))));
};
function gaitHelper4(value, value2, value3, value4, value5, value6, value7, value8 = 1 / 0) {
  const ratio = value[value2 + 2] / value8;
  value4 *= 1 + 4 * ratio * ratio;
  const value9 = (value3 - value[value2]) * value7;
  const value10 = value9 - value[value2 + 1];
  const value11 = value4 * value6;
  if (value10 > value11 * .6 || value10 < -.6 * value11) {
    value[value2 + 3] -= value10 - gaitHelper3(value10, value11);
  }
  value[value2] = value3;
  value[value2 + 1] = value9;
  const value12 = value[value2 + 2];
  const value13 = value[value2 + 3];
  if (value12 === 0 && value13 === 0) {
    return value3;
  }
  const value14 = Math.abs(value12);
  const value15 = Math.abs(value13);
  const value16 = .7 * value4;
  const minValue = Math.min(value5, value14 > 1e-6 ? (Math.sqrt(value15 * value15 + value14 * value16) - value15) / value14 : value16 / (2 * value15 + 1e-9));
  const value17 = Math.exp(-minValue * value6);
  const value18 = (value13 + minValue * value12) * value6;
  value[value2 + 3] = (value13 - minValue * value18) * value17;
  value[value2 + 2] = (value12 + value18) * value17;
  if (value14 < 1e-5 && value15 < 1e-4) {
    value[value2 + 2] = value[value2 + 3] = 0;
  }
  return value3 + value[value2 + 2];
}
function gaitHelper5(value, value2, value3, value4, value5, value6, value7, value8) {
  const ratio = 1 / value8;
  const value9 = (value3 - value[value2]) * ratio;
  const value10 = (value4 - value[value2 + 1]) * ratio;
  const value11 = (value5 - value[value2 + 2]) * ratio;
  const value12 = value9 - value[value2 + 3];
  const value13 = value10 - value[value2 + 4];
  const value14 = value11 - value[value2 + 5];
  const magnitude = Math.sqrt(value12 * value12 + value13 * value13 + value14 * value14);
  const value15 = value6 * value8;
  if (magnitude > .6 * value15) {
    const value16 = 1 - gaitHelper3(magnitude, value15) / magnitude;
    value[value2 + 9] -= value12 * value16;
    value[value2 + 10] -= value13 * value16;
    value[value2 + 11] -= value14 * value16;
  }
  value[value2] = value3;
  value[value2 + 1] = value4;
  value[value2 + 2] = value5;
  value[value2 + 3] = value9;
  value[value2 + 4] = value10;
  value[value2 + 5] = value11;
  const value17 = value2 + 6;
  const value18 = value2 + 9;
  const magnitude2 = Math.sqrt(value[value17] * value[value17] + value[value17 + 1] * value[value17 + 1] + value[value17 + 2] * value[value17 + 2]);
  const magnitude3 = Math.sqrt(value[value18] * value[value18] + value[value18 + 1] * value[value18 + 1] + value[value18 + 2] * value[value18 + 2]);
  if (magnitude2 < 1e-5 && magnitude3 < .001) {
    for (let index = value17; index < value2 + 12; index++) {
      value[index] = 0;
    }
    return;
  }
  const value19 = .7 * value6;
  const minValue = Math.min(value7, magnitude2 > 1e-6 ? (Math.sqrt(magnitude3 * magnitude3 + magnitude2 * value19) - magnitude3) / magnitude2 : value19 / (2 * magnitude3 + 1e-9));
  const value20 = Math.exp(-minValue * value8);
  for (let index2 = 0; index2 < 3; index2++) {
    const value21 = (value[value18 + index2] + minValue * value[value17 + index2]) * value8;
    value[value18 + index2] = (value[value18 + index2] - minValue * value21) * value20;
    value[value17 + index2] = (value[value17 + index2] + value21) * value20;
  }
}
const gaitTable20 = [[26, 12], [32, 13]];
const gaitLimit21 = .9;
const gaitLimit22 = 26;
const gaitLimit23 = 14;
function gaitHelper6(value, value2, value3, value4, value5, value6) {
  const value7 = value[value3] - value4;
  const value8 = (value2[value3] + value5 * value7) * value6;
  const value9 = Math.exp(-value5 * value6);
  value2[value3] = (value2[value3] - value5 * value8) * value9;
  value[value3] = motionClamp(value4 + (value7 + value8) * value9, 0, 1);
}
class GaitController2 {
  o = new Float64Array(gaitValue2 * 4);
  up = new Float64Array(24);
  to = new Float64Array(6);
  at = new Float64Array(6);
  by = new Float64Array(2);
  byV = new Float64Array(2);
  seen = 0;
  reset() {
    this.seen = 0;
    this.o.fill(0);
    this.up.fill(0);
    this.byV.fill(0);
  }
  apply(value4, value5, value6, value7, value8, value9, value10, value11 = false, value12 = 0) {
    const {
      o: value13,
      up,
      to,
      at,
      by,
      byV
    } = this;
    if (value6) {
      this.reset();
    }
    const value14 = value5 < 1e-4 && this.seen > 0;
    const value15 = this.seen && !value14 ? 1 / value5 : 0;
    const sine = Math.sin(value8 * toRadians);
    const cosine = Math.cos(value8 * toRadians);
    const value16 = value4[hipX];
    const value17 = value4[hipZ];
    gaitHelper7(value4, value8, to);
    const value18 = value11 ? 0 : motionSmoothstep(65, 45, Math.abs(gaitHelper12(value4[pelvisRoll])));
    const value19 = value11 ? 0 : motionSmoothstep(75, 55, Math.abs(gaitHelper12(value4[spineRoll])));
    value4[hipX] = value16 * cosine + value17 * sine;
    value4[hipZ] = value17 * cosine - value16 * sine;
    if (value14) {
      for (let index16 = 0; index16 < gaitValue2; index16++) {
        value4[gaitResult1[index16]] += value13[index16 * 4 + 2];
      }
    } else {
      for (let index17 = 0; index17 < gaitValue2; index17++) {
        const value20 = index17 * 4;
        const value21 = index17 === gaitResult4 ? value7 : index17 === gaitResult5 ? value8 : 0;
        let result2 = value4[gaitResult1[index17]] + value21;
        if (this.seen && (gaitResult1[index17] === leftArm + shoulderPitch || gaitResult1[index17] === rightArm + shoulderPitch) && Math.abs(result2 - value13[value20]) > 270) {
          const value22 = 1 - 360 / (Math.hypot(value13[value20], value13[value20 + 4]) || 1);
          value13[value20] *= value22;
          for (let index18 = value20 + 4; index18 < value20 + 8; index18++) {
            value13[index18] *= value22;
          }
        }
        if (this.seen) {
          const rounded = Math.round((result2 - value13[value20]) / 360);
          if (rounded && index17 !== gaitResult4) {
            value13[value20] += rounded * 360;
          }
        }
        if (this.seen < 2) {
          value13[value20 + 1] = (result2 - value13[value20]) * value15;
          value13[value20] = result2;
          continue;
        }
        const value23 = index17 === gaitResult5 && value13[value20 + 2] * value13[value20 + 1] < 0 ? gaitResult3[index17] * (1 - .55 * motionSmoothstep(250, 700, Math.abs(value13[value20 + 1]))) : gaitResult3[index17];
        const value24 = index17 === gaitResult5 ? motionLerp(1, 2.7, motionSmoothstep(250, 650, Math.abs(value13[value20 + 1]))) : 1;
        result2 = gaitHelper4(value13, value20, result2, index17 === gaitResult4 && value12 > 0 ? gaitLimit20 * value12 : gaitResult2[index17] * value24 * (index17 < gaitLimit19 ? value9 : value10), value23, value5, value15, index17 < gaitLimit19 ? gaitTable19[index17] : 1 / 0);
        value4[gaitResult1[index17]] = result2 - value21;
      }
    }
    for (let index19 = 0; index19 < 2; index19++) {
      const value25 = index19 * 12;
      const value26 = index19 * 3;
      if (!value14) {
        if (this.seen < 2) {
          for (let index20 = 0; index20 < 3; index20++) {
            up[value25 + 3 + index20] = (to[value26 + index20] - up[value25 + index20]) * value15;
            up[value25 + index20] = to[value26 + index20];
          }
        } else {
          gaitHelper5(up, value25, to[value26], to[value26 + 1], to[value26 + 2], gaitTable20[index19][0] * value9, gaitTable20[index19][1], value5);
        }
      }
      const value27 = up[value25 + 6];
      const value28 = up[value25 + 7];
      const value29 = up[value25 + 8];
      const magnitude = Math.sqrt(value27 * value27 + value28 * value28 + value29 * value29);
      const value30 = magnitude > gaitLimit21 * .6 ? gaitLimit21 * (1 - .4 * Math.exp((.6 - magnitude / gaitLimit21) / .4)) / magnitude : 1;
      const value31 = to[value26] + value27 * value30;
      const value32 = to[value26 + 1] + value28 * value30;
      const value33 = to[value26 + 2] + value29 * value30;
      const magnitude2 = Math.sqrt(value31 * value31 + value32 * value32 + value33 * value33);
      const value34 = (index19 ? value19 : value18) * motionSmoothstep(.25, .6, magnitude2);
      if (this.seen) {
        if (!value14) {
          gaitHelper6(by, byV, index19, value34, value34 < by[index19] || byV[index19] < 0 ? gaitLimit22 : gaitLimit23, value5);
        }
      } else {
        by[index19] = value34;
      }
      at[value26] = value31 / magnitude2;
      at[value26 + 1] = value32 / magnitude2;
      at[value26 + 2] = value33 / magnitude2;
    }
    if (this.seen > 1) {
      gaitHelper8(value4, value8, at, by[0], by[1]);
    }
    const value35 = value4[hipX];
    const value36 = value4[hipZ];
    value4[hipX] = value35 * cosine - value36 * sine;
    value4[hipZ] = value35 * sine + value36 * cosine;
    if (!value14) {
      this.seen = Math.min(2, this.seen + 1);
    }
  }
}
function gaitHelper7(x, y, z) {
  const value = (x[pelvisYaw] + y) * toRadians;
  const sine = Math.sin(value);
  const cosine = Math.cos(value);
  const sine2 = Math.sin(x[pelvisPitch] * toRadians);
  const cosine2 = Math.cos(x[pelvisPitch] * toRadians);
  const sine3 = Math.sin(x[pelvisRoll] * toRadians);
  const cosine3 = Math.cos(x[pelvisRoll] * toRadians);
  z[0] = sine3 * cosine + cosine3 * sine2 * sine;
  z[1] = cosine3 * cosine2;
  z[2] = cosine3 * sine2 * cosine - sine3 * sine;
  const sine4 = Math.sin(x[spineYaw] * toRadians);
  const cosine4 = Math.cos(x[spineYaw] * toRadians);
  const sine5 = Math.sin(x[spineRoll] * toRadians);
  const cosine5 = Math.cos(x[spineRoll] * toRadians);
  const value2 = cosine5 * Math.sin(x[spinePitch] * toRadians);
  const value3 = cosine5 * Math.cos(x[spinePitch] * toRadians);
  const value4 = sine5 * cosine4 + value2 * sine4;
  const value5 = value2 * cosine4 - sine5 * sine4;
  const value6 = value4 * cosine3 + value3 * sine3;
  const value7 = value3 * cosine3 - value4 * sine3;
  const value8 = value7 * sine2 + value5 * cosine2;
  z[3] = value6 * cosine + value8 * sine;
  z[4] = value7 * cosine2 - value5 * sine2;
  z[5] = value8 * cosine - value6 * sine;
}
const gaitObject1 = new Float64Array(6);
function gaitHelper8(value, value2, value3, value4, value5) {
  value4 *= gaitHelper9(value[pelvisRoll]);
  if (value4 <= 0) {
    return;
  }
  const value6 = (value[pelvisYaw] + value2) * toRadians;
  const sine = Math.sin(value6);
  const cosine = Math.cos(value6);
  gaitHelper7(value, value2, gaitObject1);
  gaitHelper10(value3, 0, value4);
  gaitHelper11(value, pelvisRoll, pelvisPitch, Math.asin(motionClamp(value3[0] * cosine - value3[2] * sine, -1, 1)) / toRadians, Math.atan2(value3[0] * sine + value3[2] * cosine, value3[1]) / toRadians);
  value5 *= value4 * gaitHelper9(value[spineRoll]);
  if (value5 <= 0) {
    return;
  }
  gaitHelper7(value, value2, gaitObject1);
  gaitHelper10(value3, 3, value5);
  const sine2 = Math.sin(value[pelvisPitch] * toRadians);
  const cosine2 = Math.cos(value[pelvisPitch] * toRadians);
  const sine3 = Math.sin(value[pelvisRoll] * toRadians);
  const cosine3 = Math.cos(value[pelvisRoll] * toRadians);
  const sine4 = Math.sin(value[spineYaw] * toRadians);
  const cosine4 = Math.cos(value[spineYaw] * toRadians);
  const value7 = value3[3] * cosine - value3[5] * sine;
  const value8 = value3[3] * sine + value3[5] * cosine;
  const value9 = value3[4];
  const value10 = value9 * cosine2 + value8 * sine2;
  const value11 = value8 * cosine2 - value9 * sine2;
  const value12 = value7 * cosine3 - value10 * sine3;
  const value13 = value7 * sine3 + value10 * cosine3;
  const value14 = value12 * cosine4 - value11 * sine4;
  const value15 = value12 * sine4 + value11 * cosine4;
  gaitHelper11(value, spineRoll, spinePitch, Math.asin(motionClamp(value14, -1, 1)) / toRadians, Math.atan2(value15, value13) / toRadians);
}
const gaitHelper9 = value => {
  const value2 = Math.abs(gaitHelper12(value));
  return motionSmoothstep(86, 70, value2 > 90 ? 180 - value2 : value2);
};
function gaitHelper10(x, y, z) {
  const value = gaitObject1[y] + (x[y] - gaitObject1[y]) * z;
  const value2 = gaitObject1[y + 1] + (x[y + 1] - gaitObject1[y + 1]) * z;
  const value3 = gaitObject1[y + 2] + (x[y + 2] - gaitObject1[y + 2]) * z;
  const ratio = 1 / (Math.sqrt(value * value + value2 * value2 + value3 * value3) || 1);
  x[y] = value * ratio;
  x[y + 1] = value2 * ratio;
  x[y + 2] = value3 * ratio;
}
function gaitHelper11(value, value2, value3, value4, value5) {
  const matches = Math.abs(gaitHelper12(value[value2])) > 90;
  value[value2] += gaitHelper12((matches ? 180 - value4 : value4) - value[value2]);
  value[value3] += gaitHelper12((matches ? value5 + 180 : value5) - value[value3]);
}
const gaitHelper12 = value => value - 360 * Math.round(value / 360);
const gaitTable21 = [{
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
const gaitLimit24 = 2;
const gaitLimit25 = 1.65;
const gaitLimit26 = .75;
const gaitObject2 = new Float64Array(recordedChannels);
const gaitObject3 = new Float64Array(recordedChannels);
const gaitObject4 = new Float64Array(recordedChannels);
class GaitController3 {
  at = -1;
  left = 0;
  r = gaitTable21[0];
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
      const value11 = value10 ? gaitLimit24 : gaitTable21.length;
      const value12 = this.r = gaitTable21[value9 ? value8 < .5 ? 3 : 2 : Math.min(value11 - 1, Math.floor(value8 * value11))];
      this.side = value7 > 0 ? 1 : -1;
      this.mirror = value7 > 0;
      this.age = 0;
      this.left = motionClamp(value6, .16, .9);
      this.at = Math.max(value12.from, value12.up - gaitLimit25 * this.left);
    }
    const value13 = this.r;
    this.age += value4;
    if (this.at < value13.up) {
      const ratio = (value13.up - this.at) / Math.max(.02, this.left);
      this.at += value4 * (this.left < .05 ? motionClamp(ratio, .9, gaitLimit25) : ratio < gaitLimit26 ? Math.max(.3, .6 * ratio) : Math.min(ratio, gaitLimit25));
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
    sampleMotionFrame(value4, (athlete.from - value4.from) * captureHz, this.mirror, gaitObject4, gaitObject3);
    sampleMotionFrame(value4, motionClamp((this.at - value4.from) * captureHz, 0, value4.n - 1), this.mirror, gaitObject2, gaitObject3);
    const value6 = this.side > 0 ? 0 : 1;
    const value7 = motionSmoothstep(athlete.up - .24, athlete.up, this.at) * (1 - motionSmoothstep(athlete.stay, athlete.stay + .18, this.at));
    const value8 = value5 * motionLerp(1, .4, y);
    const value9 = motionSmoothstep(athlete.from, athlete.up - .06, this.at) * value5 * (1 - y);
    for (const [item29, item30] of [[pelvisPitch, .8], [spinePitch, .9], [spineYaw, .9], [spineRoll, 1], [headPitch, .4]]) {
      x[item29] += (gaitObject2[item29] - gaitObject4[item29]) * item30 * value8;
    }
    x[pelvisPitch] += (Math.min(x[pelvisPitch], 7) - x[pelvisPitch]) * .75 * value9;
    x[spinePitch] += (Math.min(x[spinePitch], 6) - x[spinePitch]) * .6 * value9;
    const value10 = gaitObject2[hipY] - gaitObject4[hipY];
    x[hipY] += (Math.max(x[hipY], -3.5) - x[hipY]) * .8 * value9 + (value10 > 0 ? 1.6 * (1 - Math.exp(-value10 / 1.6)) : value10 * .7) * value5 * (1 - y);
    x[spinePitch] -= 5 * value7 * athlete.long * value8;
    x[spineRoll] += (value6 ? 5 : -5) * value7 * athlete.long * value8;
    for (let index16 = 0; index16 < 2; index16++) {
      const value11 = index16 ? rightArm : leftArm;
      const value12 = 12 + index16 * 7;
      const matches = index16 === value6;
      const value13 = value5 * (matches ? 1 : motionLerp(1, athlete.both ? .6 : .25, y));
      const value14 = motionSmoothstep(35, 95, gaitObject2[value12 + shoulderPitch]);
      const value15 = value7 * (matches ? athlete.long : athlete.both ? .5 * athlete.long : 0);
      for (let index17 = 0; index17 < armChannels; index17++) {
        let result2 = index17 < 7 ? gaitObject2[value12 + index17] : index17 === fingerCurl ? motionLerp(20, 4, value14) : index17 === thumbCurl ? motionLerp(-12, -30, value14) : index17 === claviclePitch ? 2 + 11 * value14 : 0;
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
const gaitSettings1 = {
  rw: [0, -32, 0],
  lw: [0, -32, 0],
  rf: [4, -30],
  lf: [4, -30],
  rc: [2, 5],
  lc: [2, 5]
};
const gaitSettings2 = {
  rw: [0, -20, 0],
  lw: [0, -20, 0],
  rf: [14, -20],
  lf: [14, -20]
};
const gaitTable23 = [rightArm + wristYaw, rightArm + wristRoll, leftArm + wristYaw, leftArm + wristRoll];
const gaitTable24 = [.97, .02, .14];
const gaitHelper13 = (first, second) => first + (second ? "~" : "");
const gaitTable25 = [false, true];
const gaitResult6 = gaitTable22.flatMap(point => gaitTable25.map(item => ({
  key: gaitHelper13(point.id, item),
  id: point.id,
  lead: point.lead,
  y: point.y,
  x: item ? -point.x : point.x,
  often: point.often,
  clip: contactsHelper2(`meet:${gaitHelper13(point.id, item)}`, point.lead, contactsHelper1(point.id, [[point.hit - point.lead, 0], [point.hit, point.lead]], item), {
    own: gaitTable23,
    base: gaitSettings2,
    keys: [keyframe(0, {
      rw: [0, -4, 0],
      lw: [0, -4, 0],
      rf: [18, -12],
      lf: [18, -12]
    }), keyframe(point.lead * .6, gaitSettings1, "out"), keyframe(point.lead, gaitSettings1)]
  })
})));
const gaitHelper14 = values => values.endsWith("~") ? values.slice(0, -1) : values && `${values}~`;
const gaitLimit27 = 160;
const gaitHelper15 = (x, y, z, w) => {
  const ratio = (x.ballY / y.def.body.height - z) / .16;
  const ratio2 = (x.ballX - w) / .36;
  return Math.exp(-.5 * (ratio * ratio + ratio2 * ratio2));
};
function gaitHelper16(point, y, z, w) {
  const value = gaitHelper13(point.id, y);
  const dur = catchWindow.dur;
  const tail = w ? 0 : (point.to - point.home) / 1.15;
  const take = contactsHelper1(point.id, w ? [[point.hit, 0], [point.home, dur]] : [[point.hit, 0], [point.home, dur], [point.to, dur + tail]], y);
  const value2 = gaitLimit27 * (z - point.y);
  const value3 = y ? -point.x : point.x;
  const mask = w ? {
    hips: 0,
    legs: 0,
    torso: .6,
    head: .5
  } : undefined;
  const shape = Math.abs(value2) < 2 ? undefined : (first, second) => {
    const value4 = 1 - motionSmoothstep(0, dur * 1.1, second);
    for (const item of [leftArm, rightArm]) {
      first[item + shoulderPitch] += value2 * value4;
      first[item + shoulderSpread] += Math.max(0, -value2) * .12 * value4;
    }
    first[spinePitch] += Math.max(0, -value2) * .22 * value4;
  };
  return {
    clip: Object.assign(contactsHelper2(`catch:${value}${z.toFixed(1)}${w ? ">" : ""}`, dur + tail, take, {
      own: gaitTable23,
      base: gaitSettings2,
      keys: [keyframe(0, gaitSettings1), keyframe(dur * .7, gaitSettings2, "out"), keyframe(dur + tail, gaitSettings2)],
      shape,
      mask
    }), {
      dur
    }),
    ...(w ? {
      onTheRun: 1
    } : {
      take,
      tail,
      keeps: true
    }),
    track: compileBallPath([heldBallKey(0, "r2", {
      m: gaitTable24
    }), heldBallKey(dur + tail, "r2", {
      m: gaitTable24
    })]),
    rise: 9,
    face: "focus",
    live: .4,
    vary: {
      pose: .35,
      time: .3
    },
    suits: (first, second) => {
      if (w && !getMotion()?.acts.has(point.id)) {
        return 0;
      }
      const value4 = motionSmoothstep(.9, 1.7, first.speed);
      return (w ? value4 : 1 - value4) * gaitHelper15(first, second, z, value3) * (first.met === value ? 400 : first.met ? .02 : 3 * point.often);
    }
  };
}
const gaitTable26 = [0, -.14];
const gaitResult7 = gaitTable22.flatMap(value => gaitTable25.flatMap(value2 => gaitTable26.flatMap(value3 => [false, true].map(item => gaitHelper16(value, value2, motionClamp(value.y + value3, .5, 1.1), item)))));
const gaitSettings3 = {
  id: "get_low",
  at: [3.02, 3.2, 3.48, 4.14]
};
const gaitHelper17 = (first, second) => gaitTable25.map(item => {
  const {
    id,
    at
  } = gaitSettings3;
  const dur = pickupWindow.dur;
  const grabAt = pickupWindow.grabAt;
  const tail = (at[3] - at[2]) / 1.1;
  const value = dur + tail;
  const float64Array = new Float64Array(poseSize);
  const take = contactsHelper1(id, [[at[0], 0], [at[1], grabAt], [at[2], dur], [at[3], value]], item);
  const shape = (first2, second2) => {
    sampleKeyframes(first.clip, Math.min(second2, dur), float64Array);
    const value2 = 1 - motionSmoothstep(grabAt + .02, dur + .16, second2);
    const value3 = 1 - motionSmoothstep(dur * .7, dur + .22, second2);
    for (const item2 of [hipY, hipZ, pelvisPitch, spinePitch]) {
      first2[item2] = motionLerp(first2[item2], float64Array[item2], value2);
    }
    for (const item3 of [leftArm, rightArm]) {
      for (let index = 0; index < armChannels; index++) {
        first2[item3 + index] = motionLerp(first2[item3 + index], float64Array[item3 + index], value3);
      }
    }
  };
  return {
    ...first,
    clip: Object.assign(contactsHelper2(`${first.clip.name}:${gaitHelper13(id, item)}`, value, take, {
      base: gaitSettings2,
      own: gaitTable23,
      shape
    }), {
      dur
    }),
    take,
    tail,
    keeps: true,
    steps: undefined,
    onTheRun: 0,
    vary: {
      pose: .35,
      time: .3
    },
    live: .4,
    suits: (first2, second2) => second * (1 - motionSmoothstep(1.2, 2.2, first2.speed)) * Math.max(.3, first.suits?.(first2, second2) ?? 1)
  };
});
const gaitResult8 = makePoseMask({
  hips: .85,
  legs: 0,
  L: 0,
  R: 0
});
const gaitResult9 = makePoseMask({
  hips: 0,
  torso: .35,
  head: .3,
  legs: 0
});
const gaitTable27 = [.06, .4, .75];
class GaitController4 {
  key = "";
  meet = null;
  t = 0;
  age = 0;
  over = 9;
  had = [];
  pose = new Float64Array(poseSize);
  reset() {
    this.meet = null;
    this.key = "";
    this.over = 9;
  }
  step(value4, value5, value6, value7, value8, value9) {
    if (!value5) {
      if ((this.over += value4) > .1) {
        this.meet = null;
        this.key = "";
      }
      return;
    }
    if (this.over > 0) {
      this.meet = null;
      this.key = "";
      this.age = 0;
      this.over = 0;
    }
    this.age += value4;
    if (!this.meet) {
      if (this.age < .05 || !getMotion()?.acts.has(gaitResult6[0].id)) {
        return;
      }
      this.meet = this.pick(value7, value8, value9);
      this.key = this.meet.key;
      this.t = Math.max(0, this.meet.lead - value6 - .06);
    }
    const value10 = this.meet.lead - value6;
    this.t = motionClamp(value10, this.t, Math.min(this.meet.lead, this.t + 2.2 * value4));
  }
  pick(x, y, z) {
    const values2 = gaitResult6.map(point => {
      const ratio = (x - point.y) / .17;
      const ratio2 = (y - point.x) / .24;
      const value5 = this.had.indexOf(point.id);
      return point.often * (.01 + Math.exp(-.5 * (ratio * ratio + ratio2 * ratio2))) * (value5 < 0 ? 1 : gaitTable27[value5]);
    });
    let result2 = z * values2.reduce((first, second) => first + second, 0);
    let result3 = 0;
    for (; result3 < values2.length - 1 && (result2 -= values2[result3]) >= 0;) {
      result3++;
    }
    const record = gaitResult6[result3];
    const value4 = this.had.indexOf(record.id);
    if (value4 >= 0) {
      this.had.splice(value4, 1);
    }
    this.had.unshift(record.id);
    this.had.length = Math.min(this.had.length, gaitTable27.length);
    return record;
  }
  apply(value4, value5, value6, value7, value8) {
    const point = this.meet;
    const pose = this.pose;
    if (!point) {
      return false;
    }
    sampleKeyframes(point.clip, this.t, pose);
    const value9 = motionSmoothstep(.1, 1, this.t / point.lead);
    const value10 = motionClamp(value7 - point.y, -.6, .35);
    const value11 = motionClamp(value8 - point.x, -.5, .5);
    const maxValue = Math.max(0, -value10 - .12);
    for (const item29 of [leftArm, rightArm]) {
      addChannel(pose, item29 + shoulderPitch, motionClamp(150 * value10, -52, 44) * value9);
      addChannel(pose, item29 + elbowBend, -60 * maxValue * value9);
    }
    addChannel(pose, spineYaw, 34 * value11 * value9);
    addChannel(pose, spineRoll, 14 * value11 * value9);
    addChannel(pose, hipX, 7 * value11 * value9);
    addChannel(pose, hipY, -26 * maxValue * value9);
    addChannel(pose, pelvisPitch, 30 * maxValue * value9);
    addChannel(pose, spinePitch, (34 * maxValue + 14 * Math.max(0, -value10)) * value9);
    blendPose(value4, pose, value5 * value6, gaitResult8);
    blendPose(value4, pose, value5, gaitResult9);
    return true;
  }
}
const gaitLimit28 = .8;
const gaitLimit29 = .42;
class GaitController5 {
  w = new Float64Array(2);
  v = new Float64Array(2);
  side = -1;
  reset() {
    this.w.fill(0);
    this.v.fill(0);
  }
  step(x, y, z) {
    const maxValue = Math.max(.2, y.ballDist);
    const ratio = (y.ballX * y.lat + y.ballZ * y.fwd) / maxValue;
    const value4 = z && ratio > 1.4 ? motionSmoothstep(gaitLimit29, .06, (maxValue - gaitLimit28) / ratio) * motionSmoothstep(1.4, 2.6, ratio) : 0;
    if (value4 > .02 && this.w[0] < .05) {
      this.side = y.ballX > .12 ? 1 : -1;
    }
    this.w[0] -= value4;
    decaySpring(this.w, this.v, 0, value4 > this.w[0] + value4 ? 17 : 9, x);
    this.w[0] += value4;
  }
  apply(first, second) {
    const value4 = motionUnit(this.w[0]);
    if (value4 < .002) {
      return;
    }
    const value5 = this.side > 0 ? leftArm : rightArm;
    const value6 = value5 === leftArm ? rightArm : leftArm;
    const value7 = motionClamp(second.ballZ, 0, 2);
    addChannel(first, hipY, -9 * value4);
    addChannel(first, pelvisPitch, 15 * value4);
    addChannel(first, spinePitch, 21 * value4);
    addChannel(first, headPitch, -16 * value4);
    addChannel(first, pelvisRoll, 4 * this.side * value4);
    addChannel(first, spineRoll, 7 * this.side * value4);
    addChannel(first, spineYaw, -12 * this.side * value4);
    first[value5 + shoulderPitch] = motionLerp(first[value5 + shoulderPitch], 62 + 10 * value7, .85 * value4);
    first[value5 + shoulderSpread] = motionLerp(first[value5 + shoulderSpread], 14, .8 * value4);
    first[value5 + elbowBend] = motionLerp(first[value5 + elbowBend], 22, .8 * value4);
    first[value6 + shoulderSpread] = motionLerp(first[value6 + shoulderSpread], 46, .5 * value4);
    first[value6 + elbowBend] = motionLerp(first[value6 + elbowBend], 48, .4 * value4);
  }
}
const gaitTable28 = [leftArm, rightArm];
const gaitValue3 = leftLeg;
const gaitHelper18 = value => [makePose(value), makePose(mirroredKeys(value))];
const gaitHelper19 = (value, value2, value3, value4, value5, value6, value7 = [0, 0]) => Float64Array.from([value, value2, value4, value3, ...value5, 0, ...value6, ...value7]);
const gaitResult10 = gaitHelper19(12, 48, 38, 8, [-60, -12], [10, -26]);
const gaitResult11 = gaitHelper19(14, 62, 28, 8, [-26, -26], [6, -28]);
const gaitResult12 = gaitHelper19(8, 108, 34, 4, [10, -36], [4, -30], [4, 4]);
const gaitResult13 = gaitHelper19(18, 38, 10, 2, [-70, -6], [6, -26]);
const gaitResult14 = gaitHelper19(28, 18, 100, -6, [0, -34], [12, -22]);
const gaitResult15 = gaitHelper19(68, 74, 42, 50, [-8, -34], [6, -28], [4, 0]);
const gaitResult16 = gaitHelper19(86, 84, 20, 60, [0, -20], [4, -30], [5, 0]);
const gaitResult17 = gaitHelper19(52, 42, 20, 20, [-30, -18], [6, -26]);
const gaitResult18 = gaitHelper19(46, 128, 26, 16, [4, -18], [4, -28], [9, 0]);
const gaitResult19 = gaitHelper19(6, 166, 12, 0, [8, -16], [4, -28], [13, 0]);
const gaitResult20 = gaitHelper19(125, 36, 24, -6, [20, -10], [14, -16]);
const gaitResult21 = gaitHelper19(161, 38, 84, -78, [-20, 10], [30, 0]);
const gaitResult22 = gaitHelper19(80, 30, 84, -26, [14, -26], [26, -10]);
const gaitResult23 = gaitHelper19(24, 20, 58, -8, [-10, -14], [18, -14]);
const gaitResult24 = gaitHelper19(30, 60, 58, 2, [30, -16], [34, -22], [6, 6]);
const gaitResult25 = gaitHelper19(6, 46, 92, -10, [-6, -34], [6, -26]);
const gaitResult26 = gaitHelper19(0, 58, 26, 10, [-26, -30], [10, -24]);
const gaitResult27 = gaitHelper19(0, 80, 14, 16, [-10, -24], [6, -28]);
const gaitResult28 = gaitHelper19(20, 26, 66, -4, [-10, -18], [14, -16]);
const gaitResult29 = gaitHelper19(26, 54, 34, 14, [-62, -20], [6, -28]);
const gaitResult30 = gaitHelper19(-14, 34, 98, -18, [10, -12], [24, -6]);
const gaitResult31 = gaitHelper19(48, 10, 22, 2, [20, 4], [28, 2]);
const gaitResult32 = gaitHelper19(100, 36, 92, 6, [-8, -40], [36, -10], [4, -4]);
const gaitResult33 = gaitHelper19(56, 52, 112, 26, [0, -22], [8, -26], [6, 0]);
const gaitResult34 = gaitHelper19(24, 116, 58, 8, [0, -26], [6, -28], [8, 0]);
const gaitSettings4 = {
  lock: {
    trunk: {
      hip: [1.5, -18.5, -5.5],
      pel: [36, 9, 3],
      sp: [11, -9, 1]
    },
    near: [gaitResult10, gaitResult11, gaitResult12, gaitResult11],
    far: [gaitResult15, gaitResult18, gaitResult17, gaitResult18],
    man: [gaitResult26, gaitResult17, gaitResult26],
    play: [gaitResult27, gaitResult18, gaitResult28, gaitResult15],
    hands: 1,
    hips: 1,
    pause: 1.9,
    every: 1.5
  },
  wall: {
    trunk: {
      hip: [.5, -14.5, -3.5],
      pel: [27, 5, 2],
      sp: [8, -4, 0]
    },
    near: [gaitResult16, gaitResult12, gaitResult15, gaitResult19],
    far: [gaitResult17, gaitResult18, gaitResult16, gaitResult17],
    man: [gaitResult26, gaitResult16, gaitResult17],
    play: [gaitResult18, gaitResult17, gaitResult27, gaitResult31],
    hands: .8,
    hips: .9,
    pause: 2,
    every: 2.4
  },
  pest: {
    trunk: {
      hip: [2.5, -21.5, -6],
      pel: [43, 12, 5],
      sp: [13, -12, 2]
    },
    near: [gaitResult13, gaitResult11, gaitResult14, gaitResult10],
    far: [gaitResult17, gaitResult20, gaitResult15, gaitResult18, gaitResult14],
    man: [gaitResult26, gaitResult14, gaitResult26, gaitResult20],
    play: [gaitResult27, gaitResult17, gaitResult28, gaitResult25, gaitResult18],
    hands: 1.5,
    hips: 1.6,
    pause: .95,
    every: .85
  },
  cool: {
    trunk: {
      hip: [-3, -10.5, -1.5],
      pel: [18, -9, 6],
      sp: [9, 10, -7]
    },
    near: [gaitResult11, gaitResult10, gaitResult23, gaitResult23],
    far: [gaitResult17, gaitResult22, gaitResult21, gaitResult21],
    man: [gaitResult22, gaitResult26, gaitResult31],
    play: [gaitResult23, gaitResult27, gaitResult32, gaitResult31],
    hands: .9,
    hips: 1.3,
    pause: 2,
    every: 2.2
  },
  thief: {
    trunk: {
      hip: [-2, -15.5, -3],
      pel: [29, -18, 2],
      sp: [12, 16, -3]
    },
    near: [gaitResult10, gaitResult13, gaitResult14, gaitResult10],
    far: [gaitResult17, gaitResult20, gaitResult22, gaitResult22],
    man: [gaitResult26, gaitResult22, gaitResult20],
    play: [gaitResult10, gaitResult27, gaitResult28, gaitResult14],
    hands: .9,
    hips: .8,
    pause: 1.5,
    every: 1.15
  },
  bear: {
    trunk: {
      hip: [1, -14, -2],
      pel: [25, 5, 3],
      sp: [19, -5, 1]
    },
    near: [gaitResult24, gaitResult11, gaitResult24, gaitResult15],
    far: [gaitResult24, gaitResult17, gaitResult16, gaitResult17],
    man: [gaitResult26, gaitResult24, gaitResult17],
    play: [gaitResult24, gaitResult27, gaitResult31, gaitResult17],
    hands: .9,
    hips: 1.5,
    pause: 1.8,
    every: 1.8
  },
  mast: {
    trunk: {
      hip: [1, -13.5, -3],
      pel: [24, 10, 2],
      sp: [9, -8, -2]
    },
    near: [gaitResult19, gaitResult12, gaitResult19, gaitResult16],
    far: [gaitResult16, gaitResult17, gaitResult19, gaitResult17],
    man: [gaitResult26, gaitResult31, gaitResult26],
    play: [gaitResult19, gaitResult27, gaitResult32, gaitResult18],
    hands: .8,
    hips: .8,
    pause: 1.9,
    every: 2.2
  },
  spring: {
    trunk: {
      hip: [1, -14, 0],
      pel: [26, 16, 1],
      sp: [15, -12, 0]
    },
    near: [gaitResult11, gaitResult12, gaitResult25, gaitResult25],
    far: [gaitResult18, gaitResult20, gaitResult25, gaitResult15],
    man: [gaitResult26, gaitResult25, gaitResult20],
    play: [gaitResult25, gaitResult27, gaitResult28, gaitResult18],
    hands: 1.3,
    hips: 1.4,
    pause: 1.2,
    every: 1.25
  }
};
const gaitSettings6 = {
  GUARD: ["lock", "spring"],
  WING: ["lock", "thief"],
  BIG: ["wall", "bear"]
};
const gaitTable29 = [gaitResult13, gaitResult24, gaitResult28, gaitResult10];
const gaitTable30 = [gaitResult20, gaitResult17, gaitResult14, gaitResult28];
const gaitTable31 = [gaitResult33, gaitResult34, gaitResult28, gaitResult17];
const gaitSettings7 = {
  bounce: [gaitResult28, gaitResult29, gaitResult30, gaitResult28],
  heavy: [gaitResult31, gaitResult28, gaitResult31, gaitResult29],
  cool: [gaitResult31, gaitResult32, gaitResult29, gaitResult31],
  stoic: [gaitResult31, gaitResult31, gaitResult28],
  loose: [gaitResult31, gaitResult29, gaitResult28, gaitResult31],
  proud: [gaitResult32, gaitResult28, gaitResult31, gaitResult29]
};
const gaitResult35 = gaitHelper18({
  hip: [1, -8.5, -2],
  pel: [21, 5, 1],
  sp: [12, -5, 0]
});
const gaitResult36 = gaitHelper18({
  hip: [2, -14, 2],
  pel: [30, 8, 4],
  sp: [13, -8, 2]
});
const gaitResult37 = gaitHelper18({
  hip: [0, -10, -2],
  pel: [12, 4, 3],
  sp: [-1, -5, -4]
});
const gaitLimit30 = .2;
const gaitResult38 = gaitHelper18({
  hip: [0, 0, 2],
  pel: [3, 6, 2],
  sp: [-5, 8, 5],
  L: [168, 16, 0, 10],
  lw: [6, -16, 0],
  lf: [4, -30],
  lc: [14, 0],
  R: [112, 48, 10, 40],
  rw: [-6, -20, 0],
  rf: [6, -28]
});
const gaitResult39 = gaitHelper18({
  hip: [0, -9, -3],
  pel: [2, 6, 0],
  sp: [6, 6, 3],
  L: [146, 26, 0, 14],
  lw: [8, -18, 0],
  lf: [4, -30],
  lc: [10, 0],
  R: [34, 66, 24, 34],
  rw: [-10, -20, 0],
  rf: [6, -26]
});
const gaitResult40 = gaitHelper18({
  hip: [1, -15, -7],
  pel: [20, 0, 3],
  sp: [2, 0, -2],
  R: [8, 94, 62, 62],
  L: [18, 62, 50, 96],
  rw: [10, -12, 0],
  lw: [10, -12, 0],
  rf: [12, -18],
  lf: [12, -18],
  rc: [4, -8],
  lc: [0, -8]
});
const gaitResult41 = gaitHelper18({
  hip: [1, -17, -7],
  pel: [30, 0, 3],
  sp: [6, 6, -2],
  R: [26, 74, 30, 74],
  L: [-18, 56, 16, 32],
  rw: [-30, -30, 0],
  lw: [-30, -30, 0],
  rf: [6, -26],
  lf: [6, -26],
  rc: [2, -8],
  lc: [2, -8]
});
const gaitResult42 = gaitHelper18({
  hip: [1.5, -12, -1],
  pel: [16, 14, 5],
  sp: [6, 6, 4],
  L: [66, 26, -40, 92],
  lw: [30, 0, 0],
  lf: [50, 10],
  lc: [2, 6],
  R: [116, 30, 10, 54],
  rw: [-10, -24, 0],
  rf: [8, -28]
});
const gaitTable32 = [gaitHelper18({
  hip: [0, -3, 0],
  pel: [7, 0, -2],
  sp: [0, -6, -7],
  L: [160, 24, 4, 12],
  lw: [6, -16, 0],
  lf: [4, -28],
  lc: [14, 0],
  R: [24, 26, 0, 62],
  rf: [16, -14]
}), gaitHelper18({
  hip: [0, -8, 0],
  pel: [16, 0, 0],
  sp: [9, 0, 0],
  L: [70, 4, -26, 58],
  lw: [0, -14, 0],
  lf: [4, -20],
  R: [70, 4, -26, 58],
  rw: [0, -14, 0],
  rf: [4, -20]
}), gaitHelper18({
  hip: [3, -10, 0],
  pel: [14, 10, 6],
  sp: [6, 6, 6],
  L: [52, 86, 36, 12],
  lw: [-30, -36, 0],
  lf: [2, -32],
  lc: [4, 0],
  R: [40, 34, -20, 86],
  rw: [0, -10, 0],
  rf: [20, -10]
}), gaitHelper18({
  hip: [0, -1, 0],
  pel: [2, 0, 0],
  sp: [-7, 0, 0],
  L: [128, 60, 20, 16],
  lw: [-10, -16, 0],
  lf: [4, -30],
  lc: [12, 0],
  R: [134, 54, 20, 20],
  rw: [-10, -16, 0],
  rf: [4, -30],
  rc: [12, 0]
}), gaitHelper18({
  hip: [0, -3, 1],
  pel: [4, 8, 0],
  sp: [-4, 10, 4],
  L: [150, 34, 0, 6],
  lw: [30, 0, 0],
  lf: [0, 30],
  lc: [12, 0],
  R: [66, 20, -10, 84],
  rw: [-20, -20, 0],
  rf: [8, -26]
})];
const gaitLimit31 = 0;
const gaitLimit32 = 1;
const gaitLimit33 = 2;
const gaitLimit34 = 3;
const gaitLimit35 = 4;
const gaitTable33 = [gaitResult40, gaitResult41, gaitResult42];
const gaitResult43 = gaitHelper18({
  hip: [-2, -4, 1],
  pel: [2, 0, 4],
  sp: [2, 0, -4],
  hd: [0, 0, 6],
  L: [34, 40, 26, 40],
  lw: [-70, -12, 0],
  lf: [8, -28],
  lc: [9, 0],
  R: [34, 40, 26, 40],
  rw: [-70, -12, 0],
  rf: [8, -28],
  rc: [9, 0]
});
const gaitResult44 = gaitHelper18({
  sp: [8, -8, 0],
  L: [92, 34, 10, 18],
  lw: [-40, -20, 0],
  lf: [4, -30],
  lc: [2, 6]
});
const gaitResult45 = gaitHelper18({
  hip: [2.5, -13, -1],
  pel: [16, 10, 6],
  sp: [6, 2, 3],
  L: [36, 46, -14, 84],
  lw: [20, 0, 0],
  lf: [40, 6],
  lc: [4, 0],
  R: [84, 64, 40, 40],
  rw: [-24, -34, 0],
  rf: [2, -32],
  rc: [4, 2]
});
const gaitResult46 = makePose({
  hip: [0, -6, -1],
  pel: [10, 0, 0],
  sp: [6, 0, 0],
  L: [60, 20, -14, 60],
  R: [58, 20, -14, 62],
  rw: [-18, -30, 0],
  lw: [-18, -30, 0],
  rf: [6, -28],
  lf: [6, -28]
});
const gaitResult47 = makePoseMask({
  hips: .6,
  legs: 0
});
const gaitResult48 = makePoseMask({
  hips: 0,
  torso: .35,
  head: .3,
  legs: 0
});
function gaitHelper20(first, second) {
  let result = Math.imul(first ^ 2654435761, 2246822507) ^ Math.imul(second + 1013904242, 3266489909);
  result = Math.imul(result ^ result >>> 15, 739982445);
  result = Math.imul(result ^ result >>> 12, 695872825);
  result ^= result >>> 15;
  return (result >>> 0) / 4294967296;
}
function gaitHelper21(first, second) {
  const rounded = Math.floor(first);
  const value = first - rounded;
  const value2 = gaitHelper20(rounded, second);
  return (value2 + (gaitHelper20(rounded + 1, second) - value2) * value * value * (3 - 2 * value)) * 2 - 1;
}
function gaitHelper22(values, y, z, w) {
  const rounded = Math.floor(y / z);
  const value = y - rounded * z > .5 * z * gaitHelper20(rounded, w) ? rounded : rounded - 1;
  const length = values.length;
  const value2 = values[Math.floor(gaitHelper20(value - 1, w + 1) * length)];
  let rounded2 = Math.floor(gaitHelper20(value, w + 1) * length);
  for (let index = 1; index < length && values[rounded2 % length] === value2; index++) {
    rounded2++;
  }
  return values[rounded2 % length];
}
function gaitHelper23(x, y, z) {
  const rounded = Math.floor(x / y);
  return gaitHelper20(x - rounded * y > .5 * y * gaitHelper20(rounded, z) ? rounded : rounded - 1, z + 1);
}
function gaitHelper24(value, value2, value3, value4, value5) {
  const rounded = Math.floor(value / value2);
  if (gaitHelper20(rounded, value5) > value4) {
    return -1;
  }
  const value6 = value - rounded * value2 - gaitHelper20(rounded, value5 + 7) * (value2 - value3);
  if (value6 > 0 && value6 < value3) {
    return value6 / value3;
  }
  return -1;
}
const gaitHelper25 = value => value < 0 ? 0 : motionSmoothstep(0, .3, value) * (1 - motionSmoothstep(.42, 1, value));
const gaitLimit36 = 0;
const gaitLimit37 = 1;
const gaitLimit38 = 2;
const gaitLimit39 = 3;
const gaitLimit40 = 4;
const gaitLimit41 = 5;
const gaitLimit42 = 6;
const gaitLimit43 = 7;
const gaitLimit44 = 8;
const gaitLimit45 = 9;
const gaitLimit46 = 10;
const gaitLimit47 = 11;
const gaitLimit48 = 12;
const gaitLimit49 = 13;
const gaitLimit50 = 16;
const gaitResult49 = new Float64Array(gaitValue3).fill(9.5);
for (const item6 of [headPitch, headYaw, headYaw + 1]) {
  gaitResult49[item6] = 12;
}
for (const item7 of gaitTable28) {
  for (let index13 = 0; index13 < armChannels; index13++) {
    gaitResult49[item7 + index13] = [14, 14, 14, 17, 18, 22, 22, 24, 24, 12, 12][index13];
  }
}
const gaitResult50 = new Float64Array(gaitValue3).fill(.9);
for (const [item8, item9] of [[hipX, .15], [hipY, .4], [hipZ, .15], [pelvisPitch, .4], [pelvisYaw, .12], [pelvisRoll, .15], [spinePitch, .5], [spineYaw, .3], [spineRoll, .3], [headPitch, .15], [headYaw, .15], [headYaw + 1, .15]]) {
  gaitResult50[item8] = item9;
}
const gaitLimit51 = .72;
const gaitHelper26 = athlete => (athlete.act === athleteActions.Shot ? jumpShots[athlete.actVar].ideal * (athlete.actDur / jumpShots[athlete.actVar].dur) : athlete.act === athleteActions.Layup ? layups[athlete.actVar].release : athlete.actT + .3) - athlete.actT;
// Widen the stance and spring the body toward a mirrored guard pose using opponent proximity, relative lateral speed and the lock rating, then layer off-ball reaches, contests and catch preparation.
class OffBallPoseController {
  constructor(persona) {
    this.p = persona;
    const [primaryStyle, alternateStyle] = gaitSettings5[persona.def.id] ?? gaitSettings6[persona.def.pos];
    const lockFraction = persona.def.stats.lock / 99;
    this.k = [gaitSettings4[primaryStyle], gaitSettings4[alternateStyle]];
    this.waits = gaitSettings7[persona.style.idle];
    this.gull = motionClamp(1.45 - 1.25 * lockFraction, .25, 1);
    const hipScale = motionClamp(.82 + .3 * lockFraction - .4 * Math.max(0, persona.def.body.height - 2), .82, 1.12);
    const makeMirroredTrunk = value4 => gaitHelper18({
      ...value4,
      hip: value4.hip && [value4.hip[0], value4.hip[1] * hipScale, value4.hip[2]]
    });
    this.ways = [makeMirroredTrunk(this.k[0].trunk), makeMirroredTrunk(this.k[1].trunk)];
    this.id = Math.floor(persona.quirk("guard") * 1e5);
  }
  x = new Float64Array(gaitLimit50);
  v = new Float64Array(gaitLimit50);
  goal = new Float64Array(gaitValue3);
  at = new Float64Array(gaitValue3);
  rate = new Float64Array(gaitValue3);
  q = new Float64Array(gaitValue3);
  mean = new Float64Array(gaitValue3);
  dt = 0;
  under = -1;
  sees = new Float64Array(3);
  arms = new Float64Array(6);
  meeting = new GaitController4();
  stoop = new GaitController5();
  known = 0;
  due = 0;
  atX = 0;
  atY = 0;
  get met() {
    return this.meeting.key;
  }
  air = false;
  lean = 0;
  leanV = 0;
  side = 1;
  man = 1;
  bother = new GaitController3();
  ask = 0;
  box = 0;
  who = 0;
  shot = false;
  askT = -1;
  boxT = -1;
  jab = 0;
  draw = 0;
  point = 0;
  glance = 0;
  ball = new Float64Array(6);
  ways;
  k;
  waits;
  gull;
  id;
  fresh = true;
  reset() {
    this.fresh = true;
    this.under = -1;
    this.lean = this.leanV = this.jab = this.draw = this.point = this.glance = 0;
    this.askT = this.boxT = -1;
    this.shot = false;
    this.bother.reset();
    this.meeting.reset();
    this.known = 0;
    this.stoop.reset();
  }
  go(channel, target, responseRate, deltaSeconds) {
    if (this.fresh) {
      this.x[channel] = target;
      this.v[channel] = 0;
      return;
    }
    this.x[channel] -= target;
    decaySpring(this.x, this.v, channel, responseRate, deltaSeconds);
    this.x[channel] += target;
  }
  step(deltaSeconds, motion, athlete, context) {
    this.dt = deltaSeconds;
    const opponent = context.opp;
    const weights = this.x;
    const timeSeconds = motion.time;
    const seed = this.id;
    const guardStyle = this.k[0];
    const offBallWeight = context.phase === matchPhases.Live && !motion.ball ? 1 : 0;
    const guardingCarrier = offBallWeight > 0 && opponent.ball && !context.teamHasBall;
    const opponentDistance = Math.min(motion.oppDist, 9);
    const slowWeight = motionSmoothstep(5.2, 3.2, motion.speed);
    const pressure = guardingCarrier ? motionSmoothstep(3.6, 2.3, opponentDistance) : 0;
    if ((opponentDistance < 4 ? motion.ballX - motion.oppX : motion.ballX) * this.side < -.09) {
      this.side = -this.side;
    }
    if (opponentDistance > 8 ? this.man > 0 : motion.oppX * this.man < -.22) {
      this.man = -this.man;
    }
    this.go(gaitLimit37, this.side, 17, deltaSeconds);
    this.go(gaitLimit39, this.man, 12, deltaSeconds);
    const opponentYawDegrees = Math.atan2(motion.oppX, motion.oppZ) * toDegrees;
    this.go(gaitLimit47, motionLerp(opponentYawDegrees, Math.abs(opponentYawDegrees) * this.man, motionSmoothstep(70, 115, Math.abs(opponentYawDegrees))), 14, deltaSeconds);
    this.go(gaitLimit36, Math.max(athlete.stance ? guardingCarrier || opponentDistance > 4 ? 1 : .75 : 0, .82 * pressure * slowWeight), 14, deltaSeconds);
    this.go(gaitLimit38, motion.defend * offBallWeight * (1 - pressure) * motionSmoothstep(3.8, 2.4, motion.speed), 9, deltaSeconds);
    this.go(gaitLimit45, context.teamHasBall ? offBallWeight * motionSmoothstep(2, 1, motion.speed) * (1 - motion.tired) : 0, 7, deltaSeconds);
    const shotInFlight = context.ball.mode === ballModes.Shot;
    if (shotInFlight || context.ball.mode === ballModes.Loose) {
      this.air = shotInFlight || motion.ballY > 1.4;
    }
    this.go(gaitLimit46, shotInFlight ? offBallWeight * motionSmoothstep(7.5, 5, Math.hypot(motion.hoopX, motion.hoopZ)) * motionSmoothstep(2.6, 1.6, motion.speed) : context.ball.mode === ballModes.Loose ? offBallWeight * motionSmoothstep(3.4, 2.4, motion.speed) * motionSmoothstep(9, 6, motion.ballDist) : 0, 10, deltaSeconds);
    this.stoop.step(deltaSeconds, motion, offBallWeight > 0 && context.ball.mode === ballModes.Loose && context.ball.y < .6 && athlete.act === athleteActions.None);
    this.go(gaitLimit41, context.teamHasBall ? 0 : offBallWeight * motionSmoothstep(2.4, 3.6, motion.speed) * motionSmoothstep(2, 1.25, opponentDistance), 11, deltaSeconds);
    this.go(gaitLimit40, guardingCarrier && motion.oppZ > .75 * opponentDistance ? motionSmoothstep(1.3, 2.8, motion.fwd) * motionSmoothstep(4.4, 3.2, opponentDistance) * motionSmoothstep(1.2, 2.6, motion.fwd - motion.oppVZ) * motionSmoothstep(4.6, 2.8, Math.hypot(motion.oppVX, motion.oppVZ)) : 0, 15, deltaSeconds);
    this.go(gaitLimit43, guardingCarrier && motion.ballDist > opponentDistance + .12 && motion.speed < 3 ? motionSmoothstep(1.25, .95, opponentDistance) : 0, 13, deltaSeconds);
    this.go(gaitLimit44, context.teamHasBall ? offBallWeight * motionSmoothstep(1.5, 1.1, opponentDistance) * motionSmoothstep(2.4, 1.2, motion.speed) * (.3 + .7 * motionSmoothstep(-.3, .2, gaitHelper21(timeSeconds * .4, seed + 30))) : 0, 9, deltaSeconds);
    let fakeReaction = 0;
    let trickSide2 = 0;
    if (pressure > 0 && opponentDistance < 2.4) {
      if (opponent.act === athleteActions.Pump) {
        fakeReaction = motionSmoothstep(.02, .1, opponent.actT) * (1 - motionSmoothstep(.24, .4, opponent.actT));
      } else if (opponent.act === athleteActions.Trick) {
        const trick = tricks[opponent.actVar];
        const ratio = opponent.actT / trick.breakAt;
        if (trick.lat < .1) {
          fakeReaction = .7 * motionSmoothstep(.3, .9, ratio) * (1 - motionSmoothstep(1.4, 2, ratio));
        } else {
          trickSide2 = (1 - motionSmoothstep(.9, 1.3, ratio)) * this.side;
        }
      }
    }
    this.go(gaitLimit42, fakeReaction * (.25 + .75 * this.gull), 22, deltaSeconds);
    const targetLean = guardingCarrier ? motionClamp((motion.oppVX - motion.lat) * 5.5 + trickSide2 * 13 * this.gull, -17, 17) * (.55 + .6 * this.gull) * weights[gaitLimit36] : 0;
    const leanRate = 13 - 5 * this.gull;
    for (let index16 = deltaSeconds; index16 > 1e-5;) {
      const minValue = Math.min(index16, .011111111111111112);
      index16 -= minValue;
      this.leanV += ((targetLean - this.lean) * leanRate * leanRate - this.leanV * .95 * leanRate) * minValue;
      this.lean += this.leanV * minValue;
    }
    const jabWeight = pressure * motionSmoothstep(1.85, 1.35, motion.ballDist) * (opponent.act === athleteActions.None || opponent.act === athleteActions.Trick ? 1 : .4);
    const jabPhase = gaitHelper24(timeSeconds, guardStyle.every, .44, .75, seed + 1);
    this.jab = gaitHelper25(jabPhase) * jabWeight;
    this.draw = jabPhase < 0 ? 0 : motionSmoothstep(.4, .62, jabPhase) * (1 - motionSmoothstep(.62, 1, jabPhase)) * jabWeight;
    const value4 = Math.max(weights[gaitLimit38], .7 * weights[gaitLimit45]) * slowWeight;
    const value5 = gaitHelper24(timeSeconds, 2.3, .75, .72, seed + 3);
    let result2 = Math.atan2(motion.mateX, motion.mateZ) * (this.who ? -1 : 1);
    if (result2 < -2) {
      result2 += 2 * Math.PI;
    }
    if (this.point < .01) {
      this.who = motion.mateX > 0 ? 0 : 1;
      weights[gaitLimit48] = Math.abs(result2);
      this.v[gaitLimit48] = 0;
    } else {
      this.go(gaitLimit48, result2, 9, deltaSeconds);
    }
    this.point = motion.mateDist < 12 ? gaitHelper25(gaitHelper24(timeSeconds, 5.5, 1.15, .6, seed + 2)) * weights[gaitLimit38] * slowWeight : 0;
    this.glance = value5 < 0 ? 0 : motionSmoothstep(0, .22, value5) * (1 - motionSmoothstep(.62, 1, value5)) * value4 * motionSmoothstep(3.6, 2.4, opponentDistance);
    const trackedBall = this.sees;
    const value6 = 1 - Math.exp(-9 * deltaSeconds);
    const value7 = 1 - Math.exp(-3.5 * deltaSeconds);
    const snapTracking = this.fresh || Math.abs(motion.ballX - trackedBall[0]) + Math.abs(motion.ballZ - trackedBall[2]) > 1.5;
    trackedBall[0] += (motion.ballX - trackedBall[0]) * (snapTracking ? 1 : value6);
    trackedBall[1] += (motion.ballY - trackedBall[1]) * (snapTracking ? 1 : value7);
    trackedBall[2] += (motion.ballZ - trackedBall[2]) * (snapTracking ? 1 : value6);
    motion.wide = Math.max(motion.wide, weights[gaitLimit36], weights[gaitLimit43], .9 * weights[gaitLimit44], motion.box, .8 * motion.contest * motionSmoothstep(2.4, 1.2, motion.speed), .75 * weights[gaitLimit46], .6 * weights[gaitLimit38]);
    this.plan(deltaSeconds, motion, pressure > .02 || athlete.stance, trickSide2 !== 0 || Math.abs(this.lean) > 7 || motion.ballDist < .9);
    this.askT = motion.call > .02 ? this.askT < 0 ? 0 : this.askT + deltaSeconds : -1;
    this.boxT = motion.box > .02 ? this.boxT < 0 ? 0 : this.boxT + deltaSeconds : -1;
    const value8 = Math.round(opponent.x * 3) * 73 + Math.round(opponent.z * 3);
    const shot = motion.contest > .08;
    this.bother.step(deltaSeconds, shot && !this.shot, gaitHelper26(opponent), this.side, gaitHelper20(value8, seed + 40), opponentDistance < .95, motion.pace > 2.2);
    this.shot = shot;
    if (this.boxT === 0) {
      this.box = motion.oppZ > .15 ? 2 : gaitHelper20(value8, seed + 42) < .5 ? 0 : 1;
    }
    if (this.askT === 0) {
      const value9 = gaitHelper20(Math.round(timeSeconds * 2), seed + 41);
      const value10 = Math.hypot(motion.hoopX, motion.hoopZ) < 4.5 && this.p.def.stats.dunk > 55 ? .45 : 0;
      this.ask = value9 < value10 ? gaitLimit35 : Math.floor((value9 - value10) / (1 - value10) * gaitLimit35);
    }
    const ballMotion = this.ball;
    const height = this.p.def.body.height;
    const incomingPass = context.ball.mode === ballModes.Pass && context.ball.to === athlete.id;
    if (deltaSeconds > 1e-4) {
      const matches = Math.hypot(motion.ballX - ballMotion[0], motion.ballZ - ballMotion[2]) > 40 * deltaSeconds;
      const value11 = this.known ? 1 - Math.exp(-22 * deltaSeconds) : 1;
      this.known = matches || !incomingPass ? 0 : 1;
      for (let index17 = 0; index17 < 3; index17++) {
        const value12 = index17 === 0 ? motion.ballX : index17 === 1 ? motion.ballY : motion.ballZ;
        ballMotion[3 + index17] = matches ? 0 : ballMotion[3 + index17] + ((value12 - ballMotion[index17]) / deltaSeconds - ballMotion[3 + index17]) * value11;
        ballMotion[index17] = value12;
      }
    }
    const closingSpeed2 = Math.max(3, -(ballMotion[0] * ballMotion[3] + ballMotion[2] * ballMotion[5]) / Math.max(.2, motion.ballDist));
    const arrivalSeconds = incomingPass ? motionClamp((motion.ballDist - .45) / closingSpeed2, 0, .7) : 0;
    const predictedHeight = ballMotion[1] + ballMotion[4] * arrivalSeconds - 4.9 * arrivalSeconds * arrivalSeconds;
    this.due = incomingPass ? arrivalSeconds : 9;
    this.atX = motionClamp(ballMotion[0] + ballMotion[3] * arrivalSeconds, -.75, .75);
    this.atY = motionClamp(predictedHeight, .12, 1.25 * height) / height;
    this.meeting.step(deltaSeconds, incomingPass, arrivalSeconds, this.atY, this.atX, gaitHelper20(Math.round(opponent.x * 7) + athlete.actSeq * 31, seed + 60));
    this.go(gaitLimit49, this.atX, 26, deltaSeconds);
    this.go(gaitLimit49 + 2, motionClamp(ballMotion[2] + ballMotion[5] * arrivalSeconds, .3, .62), 26, deltaSeconds);
    this.go(gaitLimit49 + 1, motionClamp(predictedHeight < .12 ? .12 + (.12 - predictedHeight) * .55 : predictedHeight, .25 * height, 1.22 * height), 26, deltaSeconds);
    this.fresh = false;
  }
  plan(deltaSeconds, motion, guarding, underPressure) {
    const weights = this.x;
    const targetPose = this.goal;
    const styleTime = motion.time * this.p.style.tempo;
    const seed = this.id;
    const value4 = !guarding && weights[gaitLimit46] > .4;
    const value5 = !guarding && weights[gaitLimit38] >= weights[gaitLimit45];
    const guardStyle = this.k[!value4 && gaitHelper23(styleTime, 5.5, seed + 31) < .33 ? 1 : 0];
    const arms = this.arms;
    const ballYawDegrees = Math.atan2(motion.ballX, motion.ballZ) * toDegrees;
    const sideSign = guarding ? this.side : value4 ? motion.ballX > 0 ? 1 : -1 : value5 ? this.man : gaitHelper23(styleTime, 4, seed + 32) < .5 ? -1 : 1;
    const mirrorIndex = sideSign > 0 ? 0 : 1;
    const trunkPose = value4 ? (this.air ? gaitResult37 : gaitResult36)[mirrorIndex] : this.ways[guardStyle === this.k[0] ? 0 : 1][mirrorIndex];
    const basePose = gaitResult35[mirrorIndex];
    const trunkWeight = guarding || value4 ? 1 : value5 ? .55 : 0;
    const value6 = gaitHelper23(styleTime, guardStyle.pause * .8, seed + 33) - .5;
    for (let index16 = 0; index16 < leftArm; index16++) {
      targetPose[index16] = motionLerp(basePose[index16], trunkPose[index16], trunkWeight);
    }
    for (let index17 = 0; index17 < 2; index17++) {
      const value7 = index17 ? -1 : 1;
      const matches = value7 * sideSign > 0;
      const value8 = guarding ? matches ? guardStyle.near : guardStyle.far : value4 ? this.air ? gaitTable31 : matches ? gaitTable29 : gaitTable30 : value5 ? matches ? guardStyle.man : guardStyle.play : this.waits;
      const value9 = guarding && underPressure ? value8[gaitHelper23(styleTime, 2.6, seed + 48) < .6 ? 0 : 1] : gaitHelper22(value8, styleTime, guardStyle.pause * (guarding ? 1 : value4 ? .6 : 1.2), seed + 34 + index17 * 2);
      const value10 = gaitTable28[index17];
      let result2 = value9 === gaitResult26 ? value7 * weights[gaitLimit47] : value9 === gaitResult27 ? value7 * ballYawDegrees : value9[0];
      let result3 = value9[1];
      if (value9 === gaitResult27) {
        result2 = motionClamp(result2, -10, 95);
      }
      if (value9 === gaitResult26 && motion.oppDist > 2.4) {
        result2 = 78;
        result3 = 40;
      }
      const value11 = motionSmoothstep(60, 125, result3) * (.5 + .5 * gaitHelper21(styleTime * .6, seed + 50 + index17 * 3));
      arms[index17] = result2;
      arms[index17 + 2] = result3 - 38 * value11;
      arms[index17 + 4] = value9[elbowBend] + 44 * value11;
      for (let index18 = shoulderTwist; index18 < armChannels; index18++) {
        targetPose[value10 + index18] = value9[index18];
      }
    }
    const value12 = sideSign > 0 ? 1 : 0;
    const value13 = 1 - value12;
    if (Math.min(arms[2], arms[3]) > 34 && Math.abs(arms[2] - arms[3]) < 38) {
      const value14 = arms[value13 + 2] > 92 || gaitHelper23(styleTime, 3.4, seed + 47) < .5;
      arms[value12 + 2] = Math.max(14, arms[value13 + 2] + (value14 ? -46 : 46));
      arms[value12 + 4] += value14 ? 26 : 10;
    }
    for (let index19 = 0; index19 < 2; index19++) {
      const value15 = index19 ? -1 : 1;
      const value16 = gaitTable28[index19];
      const arm = arms[index19 + 2];
      if (guarding) {
        const value17 = motionSmoothstep(1.3, .8, motion.oppDist) * Math.max(0, Math.cos(arms[index19] * toRadians)) * (arm < 140 ? 1 : 0);
        arms[index19 + 4] += 42 * value17;
        arms[index19] += 26 * value17;
      }
      const value18 = motionClamp(arms[index19] - value15 * (targetPose[pelvisYaw] + targetPose[spineYaw]), -30, 162) * toRadians;
      const cosine = Math.cos(value18);
      targetPose[value16 + shoulderPitch] = arm * cosine + (targetPose[pelvisPitch] + targetPose[spinePitch]) * .85 * Math.max(0, cosine);
      targetPose[value16 + shoulderSpread] = arm * Math.sin(value18);
      targetPose[value16 + elbowBend] = arms[index19 + 4];
    }
    const ratio = (arms[2] + arms[3] - 130) / 200;
    targetPose[hipY] += 3 * ratio * (1 - motion.gait) + 5 * value6 * guardStyle.hips;
    targetPose[spinePitch] -= 8 * ratio;
    targetPose[pelvisPitch] -= 5 * value6 * guardStyle.hips;
    if (this.fresh) {
      this.at.set(targetPose);
      this.rate.fill(0);
    }
    const value19 = guarding ? 1 : value4 ? .8 : .55;
    for (let index20 = deltaSeconds; index20 > 1e-5;) {
      const minValue = Math.min(index20, .011111111111111112);
      index20 -= minValue;
      for (let index21 = 0; index21 < gaitValue3; index21++) {
        const value20 = gaitResult49[index21] * value19;
        this.rate[index21] += ((targetPose[index21] - this.at[index21]) * value20 * value20 - this.rate[index21] * 2 * gaitLimit51 * value20) * minValue;
        this.at[index21] += this.rate[index21] * minValue;
      }
    }
  }
  low(pose, motion) {
    const weights = this.x;
    const guardWeight = weights[gaitLimit36];
    const bodyWeight = Math.max(guardWeight, .95 * weights[gaitLimit38], .85 * weights[gaitLimit45], .95 * weights[gaitLimit46]);
    const averagePose = this.mean;
    const value4 = motion.tape ? 1 - .8 * motionSmoothstep(.9, 2.4, motion.speed) : 1;
    const armWeight = Math.max(guardWeight, .95 * weights[gaitLimit46], value4 * Math.max(.95 * weights[gaitLimit38], .85 * weights[gaitLimit45]));
    if (motion.tape !== this.under) {
      for (let index16 = 0; index16 < gaitValue3; index16++) {
        averagePose[index16] = pose[index16];
      }
      this.under = motion.tape;
    } else {
      const value5 = 1 - Math.exp(-this.dt / (motion.tape ? .7 : 2.6));
      for (let index17 = 0; index17 < gaitValue3; index17++) {
        averagePose[index17] += (pose[index17] - averagePose[index17]) * value5;
      }
    }
    if (bodyWeight <= .001 || motion.ball) {
      return;
    }
    const guardPose = this.q;
    const value6 = this.k[0];
    const value7 = motion.time * this.p.style.tempo;
    const id = this.id;
    const value8 = motion.tape ? .18 : .6;
    const value9 = value8 * value6.hands * motionLerp(.8, 1, guardWeight);
    const value10 = value8 * value6.hips * motionLerp(.75, 1, guardWeight) * (1 - .55 * motion.gait);
    guardPose.set(this.at);
    const value11 = gaitHelper21(value7 * 1.25, id + 4) * value10;
    const value12 = gaitHelper21(value7 * 1.7 + .4, id + 5) * value10;
    const value13 = motionSmoothstep(.1, .8, gaitHelper21(value7 * .7, id + 6)) * value10;
    guardPose[hipX] += 3.4 * value11;
    guardPose[pelvisRoll] += 3.5 * value11;
    guardPose[spineRoll] -= 3.2 * value11;
    guardPose[pelvisYaw] += 4 * gaitHelper21(value7 * .8, id + 7) * value10;
    guardPose[hipY] += gaitLimit30 * motion.gait * Math.max(0, -10 - guardPose[hipY]) - 1.5 * value12 - .7 * value13 * Math.sin(value7 * 21) + 1.3 * value13 * (1 - guardWeight) * Math.max(0, Math.sin(value7 * 15));
    guardPose[spinePitch] += 2 * value12;
    guardPose[spineYaw] += 5 * gaitHelper21(value7 * .95 + .7, id + 8) * value10;
    const shuffleLean = motionClamp(motion.lat / 3, -1, 1) * guardWeight;
    const reactiveLean = this.lean;
    guardPose[hipX] += .17 * reactiveLean;
    guardPose[pelvisRoll] += .62 * reactiveLean + 5 * shuffleLean;
    guardPose[spineRoll] += .5 * reactiveLean + 4 * shuffleLean;
    guardPose[hipY] -= .12 * Math.abs(reactiveLean);
    guardPose[spineYaw] += .35 * reactiveLean;
    for (let index18 = 0; index18 < 2; index18++) {
      const value14 = gaitTable28[index18];
      const value15 = index18 ? -1 : 1;
      const value16 = id + 10 + index18 * 6;
      guardPose[value14 + shoulderPitch] += 10 * value9 * gaitHelper21(value7 * 1.9 + index18 * .5, value16);
      guardPose[value14 + shoulderSpread] += 9 * value9 * gaitHelper21(value7 * 1.6 + .3, value16 + 1) + 22 * shuffleLean * value15 + .6 * value15 * reactiveLean;
      guardPose[value14 + elbowBend] = Math.max(4, guardPose[value14 + elbowBend] + 14 * value9 * gaitHelper21(value7 * 2.3 + .6, value16 + 2));
      guardPose[value14 + shoulderTwist] += 8 * value9 * gaitHelper21(value7 * 1.4, value16 + 3);
      guardPose[value14 + wristYaw] += 14 * value9 * gaitHelper21(value7 * 2.9, value16 + 4);
      guardPose[value14 + fingerCurl] = Math.max(0, guardPose[value14 + fingerCurl] + 13 * value9 * gaitHelper21(value7 * 3.3 + .2, value16 + 5));
    }
    const weight = weights[gaitLimit37];
    const value17 = this.jab * Math.min(1, Math.abs(weight));
    const value18 = this.draw * Math.min(1, Math.abs(weight));
    const value19 = weight > 0 ? leftArm : rightArm;
    const value20 = weight > 0 ? rightArm : leftArm;
    guardPose[spineYaw] += (7 * value18 - 15 * value17) * Math.sign(weight);
    guardPose[spinePitch] += 7 * value17;
    guardPose[pelvisPitch] += 5 * value17 - 3 * value18;
    guardPose[hipZ] += 2.2 * value17 - 1.5 * value18;
    guardPose[hipY] -= 2 * value17;
    guardPose[value19 + shoulderPitch] -= 22 * value18;
    guardPose[value19 + elbowBend] += 46 * value18;
    guardPose[value20 + shoulderPitch] -= 26 * value17;
    guardPose[value20 + shoulderSpread] += 10 * value17;
    for (let index19 = 0; index19 < gaitValue3; index19++) {
      pose[index19] += (guardPose[index19] - averagePose[index19]) * (index19 >= leftArm && index19 < leftLeg ? armWeight : bodyWeight) * (motion.tape ? gaitResult50[index19] : 1);
    }
    for (const item29 of gaitTable28) {
      pose[item29 + elbowBend] = Math.max(pose[item29 + elbowBend], 5);
    }
    const value21 = weights[gaitLimit43] * guardWeight;
    if (value21 > .001) {
      const value22 = gaitHelper21(value7 * 2.2, id + 22);
      const value23 = gaitHelper24(value7, 1.05, .62, .85, id + 49);
      const value24 = value23 < 0 ? 0 : motionSmoothstep(0, .16, value23) * (1 - motionSmoothstep(.2, 1, value23));
      addChannel(pose, pelvisPitch, (7 - 17 * value24) * value21);
      addChannel(pose, spinePitch, 9 * value24 * value21);
      addChannel(pose, hipZ, (2.5 + 2.2 * value22 - 7 * value24) * value21);
      addChannel(pose, hipY, (-1.5 * value22 + 1.6 * value24) * value21);
      addChannel(pose, hipX, 2.6 * gaitHelper21(value7 * 1.1, id + 53) * value21);
      addChannel(pose, spineYaw, (-14 * weight + 8 * gaitHelper21(value7 * 1.3, id + 54)) * value21);
      addChannel(pose, headYaw, 12 * weight * value21);
      addChannel(pose, headPitch, -8 * value24 * value21);
      addChannel(pose, spineRoll, (5 * weight + 5 * gaitHelper21(value7 * 1.1, id + 53)) * value21);
      addChannel(pose, value20 + elbowBend, 26 * value24 * value21);
      addChannel(pose, value19 + shoulderPitch, 22 * value24 * value21);
    }
    this.pair(pose, gaitResult38, weight, weights[gaitLimit42]);
    const point = this.point;
    const value25 = this.glance * (1 - point);
    if (point > .001) {
      const value26 = gaitTable28[this.who];
      this.where(pose, this.who, weights[gaitLimit48], 98, 5, 0, point);
      pose[value26 + fingerCurl] += (34 - pose[value26 + fingerCurl]) * point;
      pose[value26 + wristYaw] *= 1 - point;
      pose[lookWeight] *= 1 - .7 * point;
      addChannel(pose, headYaw, (this.who ? -1 : 1) * motionClamp(weights[gaitLimit48] * toDegrees * .5, -46, 46) * point);
      addChannel(pose, spinePitch, -4 * point);
    }
    if (value25 > .001) {
      const value27 = motionClamp(signedAngle((weights[gaitLimit47] - pose[pelvisYaw] - pose[spineYaw]) * toRadians) * toDegrees, -76, 76);
      pose[lookWeight] *= 1 - .9 * value25;
      pose[headYaw] += (value27 - pose[headYaw]) * value25;
      addChannel(pose, spineYaw, value27 * .14 * value25);
    }
  }
  pair(pose, mirroredPoses, side, weight, mask) {
    if (weight <= .001) {
      return;
    }
    const value4 = weight * (.5 + .5 * motionClamp(side, -1, 1));
    blendPose(pose, mirroredPoses[1], (weight - value4) / Math.max(.001, 1 - value4), mask);
    blendPose(pose, mirroredPoses[0], value4, mask);
  }
  where(value4, value5, value6, value7, value8, value9, value10) {
    const value11 = gaitTable28[value5];
    const value12 = motionClamp(signedAngle(value6 - (value5 ? -1 : 1) * (value4[pelvisYaw] + value4[spineYaw]) * toRadians - .95) + .95, -.5, 2.4);
    const cosine = Math.cos(value12);
    value4[value11 + shoulderPitch] += (value7 * cosine + (value4[pelvisPitch] + value4[spinePitch]) * .85 * Math.max(0, cosine) - value4[value11 + shoulderPitch]) * value10;
    value4[value11 + shoulderSpread] += (value7 * Math.sin(value12) - value4[value11 + shoulderSpread]) * value10;
    value4[value11 + elbowBend] += (value8 - value4[value11 + elbowBend]) * value10;
    value4[value11 + shoulderTwist] += (value9 - value4[value11 + shoulderTwist]) * value10;
  }
  high(pose, motion) {
    if (motion.ball) {
      return;
    }
    const weights = this.x;
    const timeSeconds = motion.time;
    const seed = this.id;
    const weight = weights[gaitLimit39];
    const value4 = (1 - motion.box) * (1 - this.bother.w);
    const value5 = weights[gaitLimit41] * value4;
    if (value5 > .001) {
      const value6 = weight > 0 ? 0 : 1;
      const value7 = value5 * Math.min(1, Math.abs(weight)) * (.25 + .65 * motionSmoothstep(-.4, .3, gaitHelper21(timeSeconds * .8, seed + 23)));
      this.where(pose, value6, Math.sign(weight) * weights[gaitLimit47] * toRadians, 54 + 8 * gaitHelper21(timeSeconds * 2, seed + 24), 26, 8, value7);
      addChannel(pose, gaitTable28[value6] + wristYaw, -24 * value7);
      addChannel(pose, spineRoll, 3 * Math.sign(weight) * value7);
    }
    const value8 = weights[gaitLimit44] * value4 * (1 - motion.receive);
    if (value8 > .001) {
      this.pair(pose, gaitResult45, weight, value8, gaitResult47);
      const value9 = weight > 0 ? rightArm : leftArm;
      const value10 = gaitHelper21(timeSeconds * 1.6, seed + 25);
      const value11 = gaitHelper25(gaitHelper24(timeSeconds, 1.3, .5, .8, seed + 26));
      const value12 = value8 * Math.min(1, Math.abs(weight));
      addChannel(pose, hipX, (2 * value10 + 3 * weight * value11) * value8);
      addChannel(pose, pelvisRoll, (3.5 * value10 + 6 * weight * value11) * value8);
      addChannel(pose, hipY, -2.5 * value11 * value8);
      addChannel(pose, value9 + shoulderPitch, 34 * gaitHelper21(timeSeconds * .8, seed + 27) * value12);
      addChannel(pose, value9 + elbowBend, 18 * gaitHelper21(timeSeconds * 1.6, seed + 28) * value12);
      addChannel(pose, value9 + wristYaw, 14 * Math.sin(timeSeconds * 11) * motionSmoothstep(0, .6, gaitHelper21(timeSeconds * .9, seed + 29)) * value12);
    }
    if (motion.box > .001) {
      const ratio = this.boxT / .52;
      const value13 = gaitHelper21(timeSeconds * 1.5, seed + 43);
      const box = motion.box;
      const value14 = gaitHelper25(ratio % 1) * (.55 + .45 * gaitHelper20(Math.floor(ratio), seed + 55));
      const value15 = gaitHelper20(Math.floor(ratio), seed + 56) * 2 - 1;
      this.pair(pose, gaitTable33[this.box], weight, box, gaitResult47);
      addChannel(pose, hipX, (4.5 * value13 + 3.5 * value15 * value14) * box);
      addChannel(pose, pelvisRoll, (5 * value13 - 6 * value15 * value14) * box);
      addChannel(pose, hipZ, -5 * value14 * box);
      addChannel(pose, pelvisPitch, 8 * value14 * box);
      addChannel(pose, hipY, -2.6 * value14 * box);
      addChannel(pose, spinePitch, -6 * value14 * box);
      addChannel(pose, spineYaw, 9 * gaitHelper21(timeSeconds * 1.1, seed + 57) * box);
      for (const item29 of gaitTable28) {
        addChannel(pose, item29 + shoulderPitch, 15 * gaitHelper21(timeSeconds * 1.7, seed + item29) * box);
        addChannel(pose, item29 + shoulderSpread, 13 * gaitHelper21(timeSeconds * 1.4, seed + item29 + 1) * box);
        addChannel(pose, item29 + elbowBend, 18 * gaitHelper21(timeSeconds * 2, seed + item29 + 2) * box);
      }
    }
    if (motion.call > .001) {
      this.calls(pose, motion, motion.call * (1 - motion.receive));
    }
    const weight2 = weights[gaitLimit37];
    const value16 = weight2 > 0 ? leftArm : rightArm;
    const minValue = Math.min(1, Math.abs(weight2));
    const value17 = weights[gaitLimit40] * (1 - this.bother.w);
    if (value17 > .001) {
      this.pair(pose, gaitResult39, weight2, value17, gaitResult47);
      addChannel(pose, value16 + wristYaw, 14 * Math.sin(timeSeconds * 13) * value17 * minValue);
      addChannel(pose, value16 + shoulderSpread, 9 * gaitHelper21(timeSeconds * 3, seed + 44) * value17 * minValue);
    }
    this.bother.apply(pose, motionSmoothstep(1.4, 2.8, motion.pace), Math.atan2(motion.ballX, motion.ballZ) * toDegrees);
    if (motion.receive > .001) {
      this.receives(pose, motion);
    }
    this.stoop.apply(pose, motion);
  }
  kept = new Float64Array(armChannels);
  calls(x, y, z) {
    const maxValue = Math.max(0, this.askT);
    const value4 = -this.x[gaitLimit39];
    const value5 = value4 > 0 ? leftArm : rightArm;
    const minValue = Math.min(1, Math.abs(value4));
    const sine = Math.sin(maxValue * 13);
    const value6 = motionSmoothstep(1.5, 3, y.pace);
    const ask = this.ask;
    if (value6 > 0) {
      const value7 = 2.6 + 1.9 * gaitHelper20(Math.floor(maxValue / 4.5), this.id + 61);
      const value8 = maxValue % value7;
      const value9 = motionSmoothstep(.02, .26, value8) * (1 - motionSmoothstep(.62, 1.02, value8)) * (.72 - .16 * y.tape);
      const value10 = value4 > 0 ? rightArm : leftArm;
      for (let index16 = 0; index16 < armChannels; index16++) {
        this.kept[index16] = x[value10 + index16];
      }
      this.pair(x, gaitResult44, value4, z * value6 * value9, gaitResult48);
      for (let index17 = 0; index17 < armChannels; index17++) {
        x[value10 + index17] = this.kept[index17];
      }
      addChannel(x, value5 + wristYaw, 14 * sine * z * value6 * value9 * minValue);
      z *= 1 - value6;
    }
    if (ask === gaitLimit31) {
      const value11 = maxValue % 1.9;
      const value12 = motionSmoothstep(1.15, 1.4, value11) * (1 - motionSmoothstep(1.6, 1.9, value11));
      const value13 = Math.sin(value11 * 11) * (1 - motionSmoothstep(1.05, 1.25, value11));
      this.pair(x, gaitTable32[ask], value4, z, gaitResult47);
      addChannel(x, hipY, (1.6 * Math.abs(value13) - 3 * value12) * z);
      addChannel(x, spineRoll, 3 * value4 * value13 * z);
      addChannel(x, value5 + shoulderSpread, 17 * value13 * z * minValue);
      addChannel(x, value5 + elbowBend, (14 * Math.max(0, -value13) + 70 * value12) * z * minValue);
      addChannel(x, value5 + shoulderPitch, -46 * value12 * z * minValue);
    } else if (ask === gaitLimit32) {
      const value14 = maxValue * 3.4 % 6;
      const value15 = (value14 < 3 ? .5 - .5 * Math.cos(value14 * Math.PI * 2) : motionSmoothstep(3, 3.4, value14) * (1 - motionSmoothstep(5.5, 6, value14))) * z;
      this.pair(x, gaitTable32[ask], value4, z, gaitResult47);
      for (const item29 of gaitTable28) {
        addChannel(x, item29 + shoulderSpread, 20 * value15);
        addChannel(x, item29 + shoulderTwist, 14 * value15);
        addChannel(x, item29 + elbowBend, -10 * value15);
      }
      addChannel(x, spinePitch, 4 * (z - value15));
      addChannel(x, headPitch, 5 * (z - value15));
      addChannel(x, hipY, -1.5 * (z - value15));
    } else if (ask === gaitLimit33) {
      const value16 = .5 - .5 * Math.cos(Math.min(maxValue % 1.6, 1) * Math.PI * 4);
      this.pair(x, gaitTable32[ask], value4, z, gaitResult47);
      addChannel(x, value5 + wristYaw, 14 * sine * z * minValue);
      addChannel(x, value5 + elbowBend, 52 * value16 * z * minValue);
      addChannel(x, hipX, 2 * value4 * (1 - value16) * z);
      addChannel(x, spineRoll, 4 * value4 * (1 - value16) * z);
    } else if (ask === gaitLimit34) {
      const value17 = motionSmoothstep(.85, 1.05, maxValue % 2.3) * (1 - motionSmoothstep(2, 2.3, maxValue % 2.3));
      this.pair(x, gaitTable32[ask], value4, z * (1 - value17), gaitResult47);
      this.pair(x, gaitResult43, value4, z * value17, gaitResult47);
      for (const item30 of gaitTable28) {
        addChannel(x, item30 + shoulderPitch, 12 * Math.sin(maxValue * 9 + item30) * z * (1 - value17));
        addChannel(x, item30 + wristYaw, 14 * sine * z * (1 - value17));
      }
      addChannel(x, hipY, 2 * Math.max(0, Math.sin(maxValue * 9)) * z * (1 - value17));
    } else {
      const maxValue2 = Math.max(0, Math.sin(maxValue * 8.5));
      this.pair(x, gaitTable32[ask], value4, z, gaitResult47);
      addChannel(x, value5 + shoulderPitch, -24 * maxValue2 * z * minValue);
      addChannel(x, value5 + elbowBend, 40 * maxValue2 * z * minValue);
      addChannel(x, hipY, -2 * maxValue2 * z);
    }
  }
  receives(first, second) {
    const value4 = this.x[gaitLimit49];
    const ratio = this.x[gaitLimit49 + 1] / this.p.def.body.height;
    const receive = second.receive;
    const value5 = motionSmoothstep(.72, 1.05, ratio);
    const value6 = motionSmoothstep(.5, .26, ratio);
    const value7 = 1 - motionSmoothstep(.25, .75, second.gait);
    if (!this.meeting.apply(first, receive, value7, ratio, value4)) {
      blendPose(first, gaitResult46, receive * value7, gaitResult47);
      blendPose(first, gaitResult46, 1 - (1 - receive) / Math.max(.001, 1 - receive * value7), gaitResult48);
      addChannel(first, hipY, (5 * value5 - 9 * value6) * receive * value7);
      addChannel(first, pelvisPitch, (-8 * value5 + 14 * value6) * receive * value7);
      addChannel(first, spinePitch, (-8 * value5 + 10 * value6) * receive);
      for (const item29 of gaitTable28) {
        addChannel(first, item29 + shoulderPitch, (64 * value5 - 8 * value6) * receive);
        addChannel(first, item29 + elbowBend, (-18 * value5 - 34 * value6) * receive);
      }
      addChannel(first, spineRoll, 9 * value4 * receive);
      addChannel(first, hipX, 5 * value4 * receive * value7);
      addChannel(first, spineYaw, 16 * value4 * receive);
    }
  }
  seek(x, y, point) {
    const value4 = this.x;
    const value5 = x ? -1 : 1;
    const height = this.p.def.body.height;
    const maxValue = Math.max(.3, y.oppDist);
    if (y.receive > .02) {
      point.x = value4[gaitLimit49] + value5 * .11;
      point.y = value4[gaitLimit49 + 1];
      point.z = value4[gaitLimit49 + 2];
      if (this.meeting.key) {
        return y.receive * motionSmoothstep(-.62, -.4, value5 * value4[gaitLimit49]) * .75 * motionSmoothstep(.2, .05, this.due);
      }
      return y.receive * motionSmoothstep(-.5, -.24, value5 * value4[gaitLimit49]) * .8;
    }
    if (value4[gaitLimit43] > .05 && value5 * value4[gaitLimit37] < 0) {
      const ratio = Math.max(.22, maxValue - .2) / maxValue;
      point.x = y.oppX * ratio + value5 * .09;
      point.y = height * .52;
      point.z = y.oppZ * ratio;
      return .9 * value4[gaitLimit43] * value4[gaitLimit36];
    }
    const value6 = value5 * value4[gaitLimit39] > 0 ? Math.max(value4[gaitLimit38], .8 * value4[gaitLimit41], value4[gaitLimit44]) * motionSmoothstep(1.3, .95, maxValue) * motionSmoothstep(.35, 0, Math.max(y.contest, y.box)) : 0;
    if (value6 > .03) {
      const ratio2 = Math.max(.2, maxValue - .19) / maxValue;
      point.x = y.oppX * ratio2;
      point.y = height * .58;
      point.z = y.oppZ * ratio2;
      return .85 * value6 * (1 - this.point);
    }
    if (value4[gaitLimit36] > .02 && value5 * value4[gaitLimit37] > 0) {
      const sees = this.sees;
      const value7 = motionClamp(this.jab * 1.4, 0, 1);
      point.x = motionLerp(sees[0], y.ballX, value7);
      point.y = motionLerp(sees[1], y.ballY, value7);
      point.z = motionLerp(sees[2], y.ballZ, value7);
      return value4[gaitLimit36] * (1 - value4[gaitLimit42]) * motionSmoothstep(.05, .4, y.ballZ) * motionClamp(this.jab * .95 + .42 * this.k[0].hands * motionSmoothstep(1.7, 1.15, y.ballDist) * (1 - this.draw), 0, 1);
    }
    return 0;
  }
}
const gaitSettings8 = {
  step: 1,
  ground: 1,
  strict: 0,
  knee: 1,
  heel: 1,
  toe: 0,
  track: 0,
  strike: 0,
  tilt: 0,
  bend: 0,
  hunch: 0,
  neck: 0,
  nod: 0,
  carry: 0,
  wide: 0,
  cross: 1,
  snap: 1,
  flop: 1,
  fist: 0,
  bent: 1,
  swing: 1,
  yaw: 1,
  chest: 1,
  roll: 1,
  shift: 1,
  bob: 1,
  skew: 0,
  heldF: 0,
  heldA: 0,
  heldT: 0,
  heldE: 0,
  low: 0,
  limp: 0,
  beat: 0,
  loose: 1
};
const gaitResult51 = Object.keys(gaitSettings8);
const gaitHelper27 = () => ({
  ...gaitSettings8
});
// Interpolate every default gait channel from walk to run into the existing output object using the caller’s blend weight.
function blendGaitStyles(output, walk, run, runWeight) {
  for (let index = 0; index < gaitResult51.length; index++) {
    const value = gaitResult51[index];
    output[value] = walk[value] + (run[value] - walk[value]) * runWeight;
  }
}
const gaitTable34 = ["102_06", "102_10", "127_07", "127_08", "128_02", "16_45", "16_46"];
const gaitSettings11 = {
  loose: 1.14,
  proud: 1.1,
  bounce: 1.04,
  cool: .98,
  heavy: .94,
  stoic: .8
};
const gaitSettings12 = {
  bounce: 1.12,
  loose: 1.02,
  proud: .97,
  cool: .93,
  stoic: .92,
  heavy: .88
};
function gaitHelper28(record) {
  const body = record.body;
  const value = hashText(record.id);
  const apply = value5 => (value >>> value5 & 255) / 255;
  const value2 = motionUnit((body.height - 1.66) / .5);
  const heavy = motionUnit(body.bulk * .65 + value2 * .3 + body.belly * .2);
  const ratio = record.stats.speed / 99;
  const options2 = {
    GUARD: ["bounce", "cool", "loose"],
    WING: ["cool", "proud", "loose"],
    BIG: ["heavy", "stoic", "proud"]
  };
  const [nose, turnover, actor] = gaitSettings10[record.id] ?? [motionLerp(5, -6, heavy), motionLerp(1.08, .92, heavy), gaitTable34[(value >>> 11) % gaitTable34.length]];
  const [value3, value4] = athleteGaitOverrides[record.id] ?? [{}, {}];
  const idle = gaitSettings9[record.id]?.idle ?? options2[record.pos][value % 3];
  return {
    idle,
    alt: hashText(record.nick) >>> 7 & 1 ? 1 : 0,
    heavy,
    bounce: motionLerp(1.15, .85, heavy) * motionLerp(.85, 1.15, ratio),
    sway: motionLerp(.95, 1.2, heavy),
    lean: motionLerp(.88, 1.12, ratio),
    crouch: motionLerp(1, -.5, value2),
    width: motionLerp(.95, 1.18, body.bulk),
    swing: motionLerp(.9, 1.1, apply(3)),
    elbow: motionLerp(.92, 1.12, body.bulk),
    chin: motionLerp(-3, 4, apply(9)),
    drop: (apply(14) < .5 ? -1 : 1) * motionLerp(1.5, 4.5, apply(17)),
    curl: motionLerp(20, 36, apply(21)),
    tempo: motionLerp(1.03, .97, heavy),
    nose,
    turnover,
    actor,
    flair: motionLerp(.75, 1.3, motionUnit((record.stats.handle - 40) / 59)),
    habit: [gaitSettings11[idle] * motionLerp(.9, 1.12, apply(7)), gaitSettings12[idle] * motionLerp(.94, 1.07, apply(13))],
    seed: apply(5),
    stops: ["stride", "jump", "slide", "chop"],
    ...gaitSettings9[record.id],
    run: {
      ...gaitSettings8,
      limp: motionLerp(-.22, .22, apply(11)),
      ...value3
    },
    walk: {
      ...gaitSettings8,
      limp: motionLerp(-.25, .25, apply(11)),
      ...value4
    }
  };
}
const gaitHelper29 = () => ({
  time: 0,
  speed: 0,
  pace: 0,
  fwd: 0,
  lat: 0,
  back: 0,
  phase: 0,
  gait: 0,
  duty: .6,
  rate: 1.6,
  sprint: 0,
  tall: 0,
  stance: 0,
  pelvis: 0,
  turn: 0,
  leanF: 0,
  leanL: 0,
  into: 0,
  lift: 0,
  sunk: 0,
  own: 0,
  brake: 0,
  way: gaitHelper27(),
  drive: new LocomotionDynamics(),
  flip: false,
  shoes: new Float64Array(8),
  load: 0,
  wide: 0,
  ball: false,
  hold: 0,
  dribble: 0,
  ballX: 0,
  ballY: 1,
  ballZ: 6,
  ballDist: 6,
  hoopX: 0,
  hoopZ: 9,
  oppX: 0,
  oppZ: 9,
  oppDist: 1 / 0,
  oppVX: 0,
  oppVZ: 0,
  oppSide: 0,
  oppNear: 0,
  oppBack: 0,
  mateX: 0,
  mateZ: 9,
  mateDist: 1 / 0,
  alert: 0,
  defend: 0,
  contest: 0,
  receive: 0,
  call: 0,
  box: 0,
  tired: 0,
  hype: 0,
  down: 0,
  menace: 0,
  dread: 0,
  fire: 0,
  busy: 0,
  ease: 0,
  prop: false,
  calm: 0,
  tape: 0
});
const gaitTable35 = ["step", "heel", "armL", "armR", "bob", "roll", "trunk", "head", "track", "loose"];
const gaitSettings13 = {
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
      const value7 = Math.exp((this.launch > .3 ? -14 : this.rest < gaitSettings13[this.kind] ? -.8 : -7) * deltaSeconds);
      this.against = this.brace *= value7;
      this.sink = this.sit *= value7;
    }
    this.lead += (this.front - this.lead) * (this.brace < .02 ? 1 : dampingFactor(16, deltaSeconds));
    const seededTime = motion.time + style.seed * 57;
    const driftScale = gaitStyle.loose * (1 + .8 * motion.tired) * (1 - .45 * motion.sprint);
    for (let index16 = 0; index16 < gaitTable35.length; index16++) {
      this.drift[gaitTable35[index16]] = driftScale * (.6 * Math.sin(seededTime * (1.37 + index16 * .193) + index16 * 2.4) + .55 * Math.sin(seededTime * (3.1 + index16 * .271) + index16 * 4.1 + style.seed * 9));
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

export { BodyContactResponse, GaitController1, GaitController2, GazeController, OffBallPoseController, SecondaryPoseMotion, gaitHelper14, gaitHelper17, gaitHelper28, gaitHelper29, gaitHelper4, gaitHelper5, gaitResult7 }
