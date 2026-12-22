// Individual style, gestures, samples and blending. See issues 065.

import { claviclePitch, clavicleRoll, dampingFactor, elbowBend, fingerCurl, headPitch, headRoll, headYaw, hipX, hipY, leftArm, leftLeg, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, pelvisRoll, pelvisYaw, rightArm, shoulderPitch, shoulderSpread, shoulderTwist, smoothMax, spinePitch, spineRoll, spineYaw, toRadians, wristPitch, wristRoll, wristYaw } from '../motion/decoder.js'

const armSprings = [[shoulderPitch, 9, .4, 44], [shoulderSpread, 8.5, .44, 36], [elbowBend, 12.5, .36, 34], [wristYaw, 17, .32, 42], [wristRoll, 17, .36, 22], [fingerCurl, 14, .5, 26], [claviclePitch, 13, .42, 9], [clavicleRoll, 12, .42, 11]];
const lagShoulderPitch = 0;
const lagShoulderSpread = 1;
const lagElbow = 2;
const lagWristYaw = 3;
const lagWristRoll = 4;
const lagFingers = 5;
const lagClaviclePitch = 6;
const lagClavicleRoll = 7;
const armSpringCount = armSprings.length;
const torsoSprings = [[spinePitch, 12, .42, 12], [spineYaw, 11, .4, 17], [spineRoll, 12, .42, 11], [headPitch, 14, .45, 12], [headRoll, 13, .45, 11]];
const lagSpinePitch = 2 * armSpringCount;
const lagSpineYaw = lagSpinePitch + 1;
const lagSpineRoll = lagSpinePitch + 2;
const lagHeadPitch = lagSpinePitch + 3;
const lagHeadRoll = lagSpinePitch + 4;
const poseSprings = [...armSprings.map(([item, ...item2]) => [leftArm + item, ...item2]), ...armSprings.map(([item, ...item2]) => [rightArm + item, ...item2]), ...torsoSprings];
const poseSpringCount = poseSprings.length;
const [springChannels, springRates, springDamping, springLimits] = [0, 1, 2, 3].map(item => Float64Array.from(poseSprings.map(item2 => item2[item])));
const breathingChannels = [[spineYaw, 5, .83], [spineRoll, 2.6, .59], [spinePitch, 2.4, .47], [hipX, .9, .53], [pelvisYaw, 3, .67], [headRoll, 3, .71], [headPitch, 2, .97], [leftArm + shoulderPitch, 7, .79], [leftArm + shoulderSpread, 4.5, .61], [leftArm + elbowBend, 9, 1.03], [leftArm + fingerCurl, 9, 1.31], [leftArm + claviclePitch, 1.4, .73], [rightArm + shoulderPitch, 7, .89], [rightArm + shoulderSpread, 4.5, .57], [rightArm + elbowBend, 9, .93], [rightArm + fingerCurl, 9, 1.13], [rightArm + claviclePitch, 1.4, .63]];
const followSprings = [[spinePitch, 27, .6, .5, 9], [spineYaw, 25, .55, .6, 12], [spineRoll, 27, .6, .5, 9], [headPitch, 24, .6, .6, 10], [headYaw, 22, .6, .5, 12], [headRoll, 22, .55, .6, 10], ...[leftArm, rightArm].flatMap(value => [[shoulderPitch, 24, .52, .8, 24], [shoulderSpread, 24, .52, .8, 20], [shoulderTwist, 27, .6, .65, 16], [elbowBend, 26, .48, .85, 28], [wristPitch, 28, .55, .75, 22], [wristYaw, 27, .42, .9, 32], [wristRoll, 27, .45, .9, 18], [fingerCurl, 23, .5, .9, 26], [claviclePitch, 26, .55, .65, 6], [clavicleRoll, 26, .55, .65, 7]].map(([item, ...item2]) => [value + item, ...item2]))];
const followSpringCount = followSprings.length;
const channelArm = channel => channel < leftArm || channel >= leftLeg ? -1 : channel < rightArm ? 0 : 1;
const torsoYawIndex = 0;
const pelvisYawIndex = 1;
const trunkPitchIndex = 2;
const trunkRollIndex = 3;
const armFlexIndex = 4;
const armSpreadIndex = 6;
const rateChannelCount = 8;
const wrapDegrees = angle => angle - 360 * Math.round(angle / 360);
// Drive damped upper-body offsets from pose rates and acceleration in substeps of at most 1/120 second, attenuating arm motion as each hand engages and reducing secondary motion during recorded playback.
class SecondaryPoseMotion {
  constructor(persona) {
    this.p = persona;
    this.slow = motionLerp(1.12, .84, persona.style.heavy);
    this.start = persona.style.seed * 900;
    this.lead = persona.quirk("lead") - .5;
  }
  x = new Float64Array(poseSpringCount);
  v = new Float64Array(poseSpringCount);
  push = new Float64Array(poseSpringCount);
  was = new Float64Array(rateChannelCount);
  now = new Float64Array(rateChannelCount);
  rate = new Float64Array(rateChannelCount);
  own = new Float64Array(followSpringCount);
  ownV = new Float64Array(followSpringCount);
  posed = new Float64Array(followSpringCount);
  speed = new Float64Array(followSpringCount);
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
    angles[torsoYawIndex] = pose[pelvisYaw] + pose[spineYaw];
    angles[pelvisYawIndex] = pose[pelvisYaw];
    angles[trunkPitchIndex] = pose[pelvisPitch] + pose[spinePitch];
    angles[trunkRollIndex] = pose[pelvisRoll] + pose[spineRoll];
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = index16 ? rightArm : leftArm;
      angles[armFlexIndex + index16] = pose[value4 + shoulderPitch] + pose[value4 + elbowBend];
      angles[armSpreadIndex + index16] = pose[value4 + shoulderSpread];
    }
    if (fresh) {
      this.reset();
      this.y = estimatedHipY;
    } else if (deltaSeconds > 1e-4) {
      const value5 = dampingFactor(30, deltaSeconds);
      for (let index17 = 0; index17 < rateChannelCount; index17++) {
        angularRates[index17] += (motionClamp((wrapDegrees(angles[index17] - previousAngles[index17]) + (index17 === torsoYawIndex ? yawDeltaDegrees : 0)) / deltaSeconds, -1500, 1500) - angularRates[index17]) * value5;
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
        for (let index18 = 0; index18 < poseSpringCount; index18++) {
          const value6 = springRates[index18] * this.slow;
          velocities[index18] += ((targets[index18] * loose - offsets[index18]) * value6 * value6 - 2 * springDamping[index18] * value6 * velocities[index18]) * minValue;
          offsets[index18] = motionClamp(offsets[index18] + velocities[index18] * minValue, -springLimits[index18], springLimits[index18]);
        }
      }
      let result2 = 0;
      for (let index19 = 0; index19 < rateChannelCount; index19++) {
        result2 += Math.abs(angularRates[index19]);
      }
      const value7 = motionSmoothstep(260, 60, result2);
      this.held += (value7 - this.held) * dampingFactor(value7 > this.held ? 2.4 : 9, deltaSeconds);
    }
    previousAngles.set(angles);
    this.real += (tapeWeight - this.real) * (fresh ? 1 : dampingFactor(9, deltaSeconds));
    const inertiaWeight = 1 - .8 * this.real;
    const springWeight = 1 - .7 * this.real;
    for (let index20 = 0; index20 < followSpringCount; index20++) {
      const value8 = followSprings[index20][0];
      const value9 = channelArm(value8);
      this.posed[index20] = pose[value8];
      pose[value8] += this.own[index20] * (value9 < 0 ? 1 : 1 - handWeights[value9]) * inertiaWeight;
    }
    for (let index21 = 0; index21 < poseSpringCount; index21++) {
      pose[springChannels[index21]] += (index21 < lagSpinePitch ? offsets[index21] * (1 - handWeights[index21 < armSpringCount ? 0 : 1]) : offsets[index21]) * springWeight;
    }
    const seededTime = timeSeconds + this.start;
    const swayScale = (.6 + .4 * this.p.loose) * (1 - .55 * this.real);
    for (let index22 = 0; index22 < breathingChannels.length; index22++) {
      const [breathingChannel, breathingChannel2, breathingChannel3] = breathingChannels[index22];
      const value10 = breathingChannel < leftArm ? 1 : 1 - handWeights[breathingChannel < rightArm ? 0 : 1];
      if (value10 > 0) {
        pose[breathingChannel] += breathingChannel2 * swayScale * value10 * (.62 * Math.sin(seededTime * breathingChannel3 + index22 * 2.4) + .38 * Math.sin(seededTime * breathingChannel3 * 2.37 + index22));
      }
    }
    const stillness = this.held;
    pose[hipY] -= .9 * stillness;
    pose[spinePitch] += 1.6 * stillness;
    pose[headPitch] += stillness;
    for (let index23 = 0; index23 < 2; index23++) {
      const value11 = index23 ? rightArm : leftArm;
      const value12 = stillness * (1 - handWeights[index23]);
      pose[value11 + shoulderPitch] *= 1 - .05 * value12;
      pose[value11 + shoulderSpread] *= 1 - .08 * value12;
      pose[value11 + claviclePitch] -= 1.4 * value12;
      pose[value11 + elbowBend] = -smoothMax(-Math.max(2, pose[value11 + elbowBend]), -148, 12);
    }
  }
  weigh(pose, deltaSeconds) {
    const {
      own: offsets,
      ownV: velocities,
      posed: previousPose,
      speed: previousRates
    } = this;
    for (let index16 = 0; index16 < followSpringCount; index16++) {
      const [followSpring, followSpring2, followSpring3, followSpring4, followSpring5] = followSprings[index16];
      const value4 = followSpring2 * this.slow;
      const value5 = motionClamp(wrapDegrees(pose[followSpring] - previousPose[index16]) / deltaSeconds, -2400, 2400);
      velocities[index16] -= (value5 - previousRates[index16]) * followSpring4;
      previousRates[index16] = value5;
      for (let index17 = deltaSeconds; index17 > 1e-5; index17 -= 1 / 120) {
        const minValue = Math.min(index17, .008333333333333333);
        velocities[index16] -= (offsets[index16] * value4 * value4 + 2 * followSpring3 * value4 * velocities[index16]) * minValue;
        offsets[index16] = motionClamp(offsets[index16] + velocities[index16] * minValue, -followSpring5, followSpring5);
      }
    }
  }
  drive(pose, forwardAcceleration, lateralAcceleration) {
    const {
      push: targets,
      rate: angularRates
    } = this;
    const torsoYawRate = angularRates[torsoYawIndex];
    const turnLoad = Math.min(26, torsoYawRate * torsoYawRate / 17e3);
    const verticalG = motionClamp(this.ay / 9.8, -1, 3.2);
    const armBias = Math.tanh((pose[leftArm + shoulderPitch] - pose[rightArm + shoulderPitch]) / 22 + this.p.style.drop * .02 + this.lead);
    for (let index16 = 0; index16 < 2; index16++) {
      const value4 = index16 * armSpringCount;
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
      targets[value4 + lagShoulderPitch] = motionClamp(value5 * torsoYawRate * .04 - forwardAcceleration * (.45 + .8 * value12) - angularRates[trunkPitchIndex] * .03 + value10 * value7 / value9, -32, 34);
      targets[value4 + lagShoulderSpread] = motionClamp(turnLoad - value5 * lateralAcceleration * .85 + maxValue * (1.05 - .95 * value12) + value5 * angularRates[trunkRollIndex] * .03 + value10 * value8 / value9 - Math.min(verticalG, 0) * 7, -18, 34);
      targets[value4 + lagElbow] = motionClamp(-turnLoad * .8 + (forwardAcceleration > 0 ? -.35 * forwardAcceleration : maxValue * (.35 + .85 * value12)) - verticalG * 4, -20, 32);
      const angularRate = angularRates[armFlexIndex + index16];
      const angularRate2 = angularRates[armSpreadIndex + index16];
      targets[value4 + lagWristYaw] = motionClamp((angularRate * sine + angularRate2 * cosine) * .034 + forwardAcceleration * .4 + verticalG * 5, -34, 34);
      targets[value4 + lagWristRoll] = motionClamp((angularRate2 * sine - angularRate * cosine) * .018, -16, 16);
      targets[value4 + lagFingers] = -Math.min(20, Math.abs(torsoYawRate) * .03 + (Math.abs(angularRate) + Math.abs(angularRate2)) * .018);
      targets[value4 + lagClaviclePitch] = motionClamp(-verticalG * 2.4 + turnLoad * .2, -7, 6);
      targets[value4 + lagClavicleRoll] = motionClamp(value5 * torsoYawRate * .012 - forwardAcceleration * .2, -9, 9);
    }
    targets[lagSpinePitch] = motionClamp(-forwardAcceleration * (forwardAcceleration < 0 ? .42 : .22), -6, 11);
    targets[lagSpineYaw] = motionClamp(-angularRates[pelvisYawIndex] * .024, -14, 14);
    targets[lagSpineRoll] = motionClamp(-lateralAcceleration * .4, -9, 9);
    targets[lagHeadPitch] = motionClamp(-forwardAcceleration * .22 + verticalG * 2.6 - angularRates[trunkPitchIndex] * .015, -7, 9);
    targets[lagHeadRoll] = motionClamp(-lateralAcceleration * .24, -7, 7);
  }
}

export { SecondaryPoseMotion }
