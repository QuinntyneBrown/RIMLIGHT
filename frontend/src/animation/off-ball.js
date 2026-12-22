// Speed, gait, foot targets and movement styles. See issues 066.

import { alternateSignal, armHanging, armOut, boxOutPoses, closeGuardArms, coverPose, defenderStyles, defensiveStances, farGuardArms, guardBase, guardHipLift, guardInAir, guardMask, guardSet, highSignal, offBallArms, pairedPoses, positionStyles, reboundArms, receiveBase, sellFakePose, shieldPose, signalAlternate, signalMask, signalNone, signalPoses, signalPulse, signalRaise, signalWave, upperBodyChannels, waitingArms } from './guard-poses.js'
import { addChannel, armChannels, blendPose, decaySpring, elbowBend, fingerCurl, headPitch, headYaw, hipX, hipY, hipZ, leftArm, leftLeg, lookWeight, motionClamp, motionLerp, motionSmoothstep, pelvisPitch, pelvisRoll, pelvisYaw, rightArm, shoulderPitch, shoulderSpread, shoulderTwist, signedAngle, spinePitch, spineRoll, spineYaw, toDegrees, toRadians, wristYaw } from '../motion/decoder.js'
import { athleteActions, ballModes, matchPhases } from '../catalog/rules.js'
import { jumpShots, layups, tricks } from '../catalog/moves.js'
import { CatchAnticipation } from './receptions.js'
import { LooseBallReach } from './loose-ball.js'
import { ShotContest } from './contest.js'
import { chooseArmPosition, gesturePhase, jabEnvelope, stanceDraw, stanceNoise, stanceRandom } from './gesture-timing.js'

const guardAmount = 0;
const guardSide = 1;
const helpDefense = 2;
const opponentSideWeight = 3;
const approachWeight = 4;
const chaseWeight = 5;
const fakeWeight = 6;
const denyWeight = 7;
const screenWeight = 8;
const offenseWeight = 9;
const reboundWeight = 10;
const opponentTurn = 11;
const reachAngle = 12;
const receptionPosition = 13;
const stanceChannels = 16;
const responseRates = new Float64Array(upperBodyChannels).fill(9.5);
for (const item6 of [headPitch, headYaw, headYaw + 1]) {
  responseRates[item6] = 12;
}
for (const offBallArm of offBallArms) {
  for (let index13 = 0; index13 < armChannels; index13++) {
    responseRates[offBallArm + index13] = [14, 14, 14, 17, 18, 22, 22, 24, 24, 12, 12][index13];
  }
}
const responseWeights = new Float64Array(upperBodyChannels).fill(.9);
for (const [item7, item8] of [[hipX, .15], [hipY, .4], [hipZ, .15], [pelvisPitch, .4], [pelvisYaw, .12], [pelvisRoll, .15], [spinePitch, .5], [spineYaw, .3], [spineRoll, .3], [headPitch, .15], [headYaw, .15], [headYaw + 1, .15]]) {
  responseWeights[item7] = item8;
}
const stanceDamping = .72;
const releaseTimeLeft = athlete => (athlete.act === athleteActions.Shot ? jumpShots[athlete.actVar].ideal * (athlete.actDur / jumpShots[athlete.actVar].dur) : athlete.act === athleteActions.Layup ? layups[athlete.actVar].release : athlete.actT + .3) - athlete.actT;
// Widen the stance and spring the body toward a mirrored guard pose using opponent proximity, relative lateral speed and the lock rating, then layer off-ball reaches, contests and catch preparation.
class OffBallPoseController {
  constructor(persona) {
    this.p = persona;
    const [primaryStyle, alternateStyle] = defenderStyles[persona.def.id] ?? positionStyles[persona.def.pos];
    const lockFraction = persona.def.stats.lock / 99;
    this.k = [defensiveStances[primaryStyle], defensiveStances[alternateStyle]];
    this.waits = waitingArms[persona.style.idle];
    this.gull = motionClamp(1.45 - 1.25 * lockFraction, .25, 1);
    const hipScale = motionClamp(.82 + .3 * lockFraction - .4 * Math.max(0, persona.def.body.height - 2), .82, 1.12);
    const makeMirroredTrunk = value4 => pairedPoses({
      ...value4,
      hip: value4.hip && [value4.hip[0], value4.hip[1] * hipScale, value4.hip[2]]
    });
    this.ways = [makeMirroredTrunk(this.k[0].trunk), makeMirroredTrunk(this.k[1].trunk)];
    this.id = Math.floor(persona.quirk("guard") * 1e5);
  }
  x = new Float64Array(stanceChannels);
  v = new Float64Array(stanceChannels);
  goal = new Float64Array(upperBodyChannels);
  at = new Float64Array(upperBodyChannels);
  rate = new Float64Array(upperBodyChannels);
  q = new Float64Array(upperBodyChannels);
  mean = new Float64Array(upperBodyChannels);
  dt = 0;
  under = -1;
  sees = new Float64Array(3);
  arms = new Float64Array(6);
  meeting = new CatchAnticipation();
  stoop = new LooseBallReach();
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
  bother = new ShotContest();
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
    this.go(guardSide, this.side, 17, deltaSeconds);
    this.go(opponentSideWeight, this.man, 12, deltaSeconds);
    const opponentYawDegrees = Math.atan2(motion.oppX, motion.oppZ) * toDegrees;
    this.go(opponentTurn, motionLerp(opponentYawDegrees, Math.abs(opponentYawDegrees) * this.man, motionSmoothstep(70, 115, Math.abs(opponentYawDegrees))), 14, deltaSeconds);
    this.go(guardAmount, Math.max(athlete.stance ? guardingCarrier || opponentDistance > 4 ? 1 : .75 : 0, .82 * pressure * slowWeight), 14, deltaSeconds);
    this.go(helpDefense, motion.defend * offBallWeight * (1 - pressure) * motionSmoothstep(3.8, 2.4, motion.speed), 9, deltaSeconds);
    this.go(offenseWeight, context.teamHasBall ? offBallWeight * motionSmoothstep(2, 1, motion.speed) * (1 - motion.tired) : 0, 7, deltaSeconds);
    const shotInFlight = context.ball.mode === ballModes.Shot;
    if (shotInFlight || context.ball.mode === ballModes.Loose) {
      this.air = shotInFlight || motion.ballY > 1.4;
    }
    this.go(reboundWeight, shotInFlight ? offBallWeight * motionSmoothstep(7.5, 5, Math.hypot(motion.hoopX, motion.hoopZ)) * motionSmoothstep(2.6, 1.6, motion.speed) : context.ball.mode === ballModes.Loose ? offBallWeight * motionSmoothstep(3.4, 2.4, motion.speed) * motionSmoothstep(9, 6, motion.ballDist) : 0, 10, deltaSeconds);
    this.stoop.step(deltaSeconds, motion, offBallWeight > 0 && context.ball.mode === ballModes.Loose && context.ball.y < .6 && athlete.act === athleteActions.None);
    this.go(chaseWeight, context.teamHasBall ? 0 : offBallWeight * motionSmoothstep(2.4, 3.6, motion.speed) * motionSmoothstep(2, 1.25, opponentDistance), 11, deltaSeconds);
    this.go(approachWeight, guardingCarrier && motion.oppZ > .75 * opponentDistance ? motionSmoothstep(1.3, 2.8, motion.fwd) * motionSmoothstep(4.4, 3.2, opponentDistance) * motionSmoothstep(1.2, 2.6, motion.fwd - motion.oppVZ) * motionSmoothstep(4.6, 2.8, Math.hypot(motion.oppVX, motion.oppVZ)) : 0, 15, deltaSeconds);
    this.go(denyWeight, guardingCarrier && motion.ballDist > opponentDistance + .12 && motion.speed < 3 ? motionSmoothstep(1.25, .95, opponentDistance) : 0, 13, deltaSeconds);
    this.go(screenWeight, context.teamHasBall ? offBallWeight * motionSmoothstep(1.5, 1.1, opponentDistance) * motionSmoothstep(2.4, 1.2, motion.speed) * (.3 + .7 * motionSmoothstep(-.3, .2, stanceNoise(timeSeconds * .4, seed + 30))) : 0, 9, deltaSeconds);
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
    this.go(fakeWeight, fakeReaction * (.25 + .75 * this.gull), 22, deltaSeconds);
    const targetLean = guardingCarrier ? motionClamp((motion.oppVX - motion.lat) * 5.5 + trickSide2 * 13 * this.gull, -17, 17) * (.55 + .6 * this.gull) * weights[guardAmount] : 0;
    const leanRate = 13 - 5 * this.gull;
    for (let index16 = deltaSeconds; index16 > 1e-5;) {
      const minValue = Math.min(index16, .011111111111111112);
      index16 -= minValue;
      this.leanV += ((targetLean - this.lean) * leanRate * leanRate - this.leanV * .95 * leanRate) * minValue;
      this.lean += this.leanV * minValue;
    }
    const jabWeight = pressure * motionSmoothstep(1.85, 1.35, motion.ballDist) * (opponent.act === athleteActions.None || opponent.act === athleteActions.Trick ? 1 : .4);
    const jabPhase = gesturePhase(timeSeconds, guardStyle.every, .44, .75, seed + 1);
    this.jab = jabEnvelope(jabPhase) * jabWeight;
    this.draw = jabPhase < 0 ? 0 : motionSmoothstep(.4, .62, jabPhase) * (1 - motionSmoothstep(.62, 1, jabPhase)) * jabWeight;
    const value4 = Math.max(weights[helpDefense], .7 * weights[offenseWeight]) * slowWeight;
    const value5 = gesturePhase(timeSeconds, 2.3, .75, .72, seed + 3);
    let result2 = Math.atan2(motion.mateX, motion.mateZ) * (this.who ? -1 : 1);
    if (result2 < -2) {
      result2 += 2 * Math.PI;
    }
    if (this.point < .01) {
      this.who = motion.mateX > 0 ? 0 : 1;
      weights[reachAngle] = Math.abs(result2);
      this.v[reachAngle] = 0;
    } else {
      this.go(reachAngle, result2, 9, deltaSeconds);
    }
    this.point = motion.mateDist < 12 ? jabEnvelope(gesturePhase(timeSeconds, 5.5, 1.15, .6, seed + 2)) * weights[helpDefense] * slowWeight : 0;
    this.glance = value5 < 0 ? 0 : motionSmoothstep(0, .22, value5) * (1 - motionSmoothstep(.62, 1, value5)) * value4 * motionSmoothstep(3.6, 2.4, opponentDistance);
    const trackedBall = this.sees;
    const value6 = 1 - Math.exp(-9 * deltaSeconds);
    const value7 = 1 - Math.exp(-3.5 * deltaSeconds);
    const snapTracking = this.fresh || Math.abs(motion.ballX - trackedBall[0]) + Math.abs(motion.ballZ - trackedBall[2]) > 1.5;
    trackedBall[0] += (motion.ballX - trackedBall[0]) * (snapTracking ? 1 : value6);
    trackedBall[1] += (motion.ballY - trackedBall[1]) * (snapTracking ? 1 : value7);
    trackedBall[2] += (motion.ballZ - trackedBall[2]) * (snapTracking ? 1 : value6);
    motion.wide = Math.max(motion.wide, weights[guardAmount], weights[denyWeight], .9 * weights[screenWeight], motion.box, .8 * motion.contest * motionSmoothstep(2.4, 1.2, motion.speed), .75 * weights[reboundWeight], .6 * weights[helpDefense]);
    this.plan(deltaSeconds, motion, pressure > .02 || athlete.stance, trickSide2 !== 0 || Math.abs(this.lean) > 7 || motion.ballDist < .9);
    this.askT = motion.call > .02 ? this.askT < 0 ? 0 : this.askT + deltaSeconds : -1;
    this.boxT = motion.box > .02 ? this.boxT < 0 ? 0 : this.boxT + deltaSeconds : -1;
    const value8 = Math.round(opponent.x * 3) * 73 + Math.round(opponent.z * 3);
    const shot = motion.contest > .08;
    this.bother.step(deltaSeconds, shot && !this.shot, releaseTimeLeft(opponent), this.side, stanceRandom(value8, seed + 40), opponentDistance < .95, motion.pace > 2.2);
    this.shot = shot;
    if (this.boxT === 0) {
      this.box = motion.oppZ > .15 ? 2 : stanceRandom(value8, seed + 42) < .5 ? 0 : 1;
    }
    if (this.askT === 0) {
      const value9 = stanceRandom(Math.round(timeSeconds * 2), seed + 41);
      const value10 = Math.hypot(motion.hoopX, motion.hoopZ) < 4.5 && this.p.def.stats.dunk > 55 ? .45 : 0;
      this.ask = value9 < value10 ? signalNone : Math.floor((value9 - value10) / (1 - value10) * signalNone);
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
    this.meeting.step(deltaSeconds, incomingPass, arrivalSeconds, this.atY, this.atX, stanceRandom(Math.round(opponent.x * 7) + athlete.actSeq * 31, seed + 60));
    this.go(receptionPosition, this.atX, 26, deltaSeconds);
    this.go(receptionPosition + 2, motionClamp(ballMotion[2] + ballMotion[5] * arrivalSeconds, .3, .62), 26, deltaSeconds);
    this.go(receptionPosition + 1, motionClamp(predictedHeight < .12 ? .12 + (.12 - predictedHeight) * .55 : predictedHeight, .25 * height, 1.22 * height), 26, deltaSeconds);
    this.fresh = false;
  }
  plan(deltaSeconds, motion, guarding, underPressure) {
    const weights = this.x;
    const targetPose = this.goal;
    const styleTime = motion.time * this.p.style.tempo;
    const seed = this.id;
    const value4 = !guarding && weights[reboundWeight] > .4;
    const value5 = !guarding && weights[helpDefense] >= weights[offenseWeight];
    const guardStyle = this.k[!value4 && stanceDraw(styleTime, 5.5, seed + 31) < .33 ? 1 : 0];
    const arms = this.arms;
    const ballYawDegrees = Math.atan2(motion.ballX, motion.ballZ) * toDegrees;
    const sideSign = guarding ? this.side : value4 ? motion.ballX > 0 ? 1 : -1 : value5 ? this.man : stanceDraw(styleTime, 4, seed + 32) < .5 ? -1 : 1;
    const mirrorIndex = sideSign > 0 ? 0 : 1;
    const trunkPose = value4 ? (this.air ? guardInAir : guardSet)[mirrorIndex] : this.ways[guardStyle === this.k[0] ? 0 : 1][mirrorIndex];
    const basePose = guardBase[mirrorIndex];
    const trunkWeight = guarding || value4 ? 1 : value5 ? .55 : 0;
    const value6 = stanceDraw(styleTime, guardStyle.pause * .8, seed + 33) - .5;
    for (let index16 = 0; index16 < leftArm; index16++) {
      targetPose[index16] = motionLerp(basePose[index16], trunkPose[index16], trunkWeight);
    }
    for (let index17 = 0; index17 < 2; index17++) {
      const value7 = index17 ? -1 : 1;
      const matches = value7 * sideSign > 0;
      const value8 = guarding ? matches ? guardStyle.near : guardStyle.far : value4 ? this.air ? reboundArms : matches ? closeGuardArms : farGuardArms : value5 ? matches ? guardStyle.man : guardStyle.play : this.waits;
      const value9 = guarding && underPressure ? value8[stanceDraw(styleTime, 2.6, seed + 48) < .6 ? 0 : 1] : chooseArmPosition(value8, styleTime, guardStyle.pause * (guarding ? 1 : value4 ? .6 : 1.2), seed + 34 + index17 * 2);
      const offBallArm2 = offBallArms[index17];
      let result2 = value9 === armHanging ? value7 * weights[opponentTurn] : value9 === armOut ? value7 * ballYawDegrees : value9[0];
      let result3 = value9[1];
      if (value9 === armOut) {
        result2 = motionClamp(result2, -10, 95);
      }
      if (value9 === armHanging && motion.oppDist > 2.4) {
        result2 = 78;
        result3 = 40;
      }
      const value10 = motionSmoothstep(60, 125, result3) * (.5 + .5 * stanceNoise(styleTime * .6, seed + 50 + index17 * 3));
      arms[index17] = result2;
      arms[index17 + 2] = result3 - 38 * value10;
      arms[index17 + 4] = value9[elbowBend] + 44 * value10;
      for (let index18 = shoulderTwist; index18 < armChannels; index18++) {
        targetPose[offBallArm2 + index18] = value9[index18];
      }
    }
    const value11 = sideSign > 0 ? 1 : 0;
    const value12 = 1 - value11;
    if (Math.min(arms[2], arms[3]) > 34 && Math.abs(arms[2] - arms[3]) < 38) {
      const value13 = arms[value12 + 2] > 92 || stanceDraw(styleTime, 3.4, seed + 47) < .5;
      arms[value11 + 2] = Math.max(14, arms[value12 + 2] + (value13 ? -46 : 46));
      arms[value11 + 4] += value13 ? 26 : 10;
    }
    for (let index19 = 0; index19 < 2; index19++) {
      const value14 = index19 ? -1 : 1;
      const offBallArm3 = offBallArms[index19];
      const arm = arms[index19 + 2];
      if (guarding) {
        const value15 = motionSmoothstep(1.3, .8, motion.oppDist) * Math.max(0, Math.cos(arms[index19] * toRadians)) * (arm < 140 ? 1 : 0);
        arms[index19 + 4] += 42 * value15;
        arms[index19] += 26 * value15;
      }
      const value16 = motionClamp(arms[index19] - value14 * (targetPose[pelvisYaw] + targetPose[spineYaw]), -30, 162) * toRadians;
      const cosine = Math.cos(value16);
      targetPose[offBallArm3 + shoulderPitch] = arm * cosine + (targetPose[pelvisPitch] + targetPose[spinePitch]) * .85 * Math.max(0, cosine);
      targetPose[offBallArm3 + shoulderSpread] = arm * Math.sin(value16);
      targetPose[offBallArm3 + elbowBend] = arms[index19 + 4];
    }
    const ratio = (arms[2] + arms[3] - 130) / 200;
    targetPose[hipY] += 3 * ratio * (1 - motion.gait) + 5 * value6 * guardStyle.hips;
    targetPose[spinePitch] -= 8 * ratio;
    targetPose[pelvisPitch] -= 5 * value6 * guardStyle.hips;
    if (this.fresh) {
      this.at.set(targetPose);
      this.rate.fill(0);
    }
    const value17 = guarding ? 1 : value4 ? .8 : .55;
    for (let index20 = deltaSeconds; index20 > 1e-5;) {
      const minValue = Math.min(index20, .011111111111111112);
      index20 -= minValue;
      for (let index21 = 0; index21 < upperBodyChannels; index21++) {
        const value18 = responseRates[index21] * value17;
        this.rate[index21] += ((targetPose[index21] - this.at[index21]) * value18 * value18 - this.rate[index21] * 2 * stanceDamping * value18) * minValue;
        this.at[index21] += this.rate[index21] * minValue;
      }
    }
  }
  low(pose, motion) {
    const weights = this.x;
    const guardWeight = weights[guardAmount];
    const bodyWeight = Math.max(guardWeight, .95 * weights[helpDefense], .85 * weights[offenseWeight], .95 * weights[reboundWeight]);
    const averagePose = this.mean;
    const value4 = motion.tape ? 1 - .8 * motionSmoothstep(.9, 2.4, motion.speed) : 1;
    const armWeight = Math.max(guardWeight, .95 * weights[reboundWeight], value4 * Math.max(.95 * weights[helpDefense], .85 * weights[offenseWeight]));
    if (motion.tape !== this.under) {
      for (let index16 = 0; index16 < upperBodyChannels; index16++) {
        averagePose[index16] = pose[index16];
      }
      this.under = motion.tape;
    } else {
      const value5 = 1 - Math.exp(-this.dt / (motion.tape ? .7 : 2.6));
      for (let index17 = 0; index17 < upperBodyChannels; index17++) {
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
    const value11 = stanceNoise(value7 * 1.25, id + 4) * value10;
    const value12 = stanceNoise(value7 * 1.7 + .4, id + 5) * value10;
    const value13 = motionSmoothstep(.1, .8, stanceNoise(value7 * .7, id + 6)) * value10;
    guardPose[hipX] += 3.4 * value11;
    guardPose[pelvisRoll] += 3.5 * value11;
    guardPose[spineRoll] -= 3.2 * value11;
    guardPose[pelvisYaw] += 4 * stanceNoise(value7 * .8, id + 7) * value10;
    guardPose[hipY] += guardHipLift * motion.gait * Math.max(0, -10 - guardPose[hipY]) - 1.5 * value12 - .7 * value13 * Math.sin(value7 * 21) + 1.3 * value13 * (1 - guardWeight) * Math.max(0, Math.sin(value7 * 15));
    guardPose[spinePitch] += 2 * value12;
    guardPose[spineYaw] += 5 * stanceNoise(value7 * .95 + .7, id + 8) * value10;
    const shuffleLean = motionClamp(motion.lat / 3, -1, 1) * guardWeight;
    const reactiveLean = this.lean;
    guardPose[hipX] += .17 * reactiveLean;
    guardPose[pelvisRoll] += .62 * reactiveLean + 5 * shuffleLean;
    guardPose[spineRoll] += .5 * reactiveLean + 4 * shuffleLean;
    guardPose[hipY] -= .12 * Math.abs(reactiveLean);
    guardPose[spineYaw] += .35 * reactiveLean;
    for (let index18 = 0; index18 < 2; index18++) {
      const offBallArm2 = offBallArms[index18];
      const value14 = index18 ? -1 : 1;
      const value15 = id + 10 + index18 * 6;
      guardPose[offBallArm2 + shoulderPitch] += 10 * value9 * stanceNoise(value7 * 1.9 + index18 * .5, value15);
      guardPose[offBallArm2 + shoulderSpread] += 9 * value9 * stanceNoise(value7 * 1.6 + .3, value15 + 1) + 22 * shuffleLean * value14 + .6 * value14 * reactiveLean;
      guardPose[offBallArm2 + elbowBend] = Math.max(4, guardPose[offBallArm2 + elbowBend] + 14 * value9 * stanceNoise(value7 * 2.3 + .6, value15 + 2));
      guardPose[offBallArm2 + shoulderTwist] += 8 * value9 * stanceNoise(value7 * 1.4, value15 + 3);
      guardPose[offBallArm2 + wristYaw] += 14 * value9 * stanceNoise(value7 * 2.9, value15 + 4);
      guardPose[offBallArm2 + fingerCurl] = Math.max(0, guardPose[offBallArm2 + fingerCurl] + 13 * value9 * stanceNoise(value7 * 3.3 + .2, value15 + 5));
    }
    const weight = weights[guardSide];
    const value16 = this.jab * Math.min(1, Math.abs(weight));
    const value17 = this.draw * Math.min(1, Math.abs(weight));
    const value18 = weight > 0 ? leftArm : rightArm;
    const value19 = weight > 0 ? rightArm : leftArm;
    guardPose[spineYaw] += (7 * value17 - 15 * value16) * Math.sign(weight);
    guardPose[spinePitch] += 7 * value16;
    guardPose[pelvisPitch] += 5 * value16 - 3 * value17;
    guardPose[hipZ] += 2.2 * value16 - 1.5 * value17;
    guardPose[hipY] -= 2 * value16;
    guardPose[value18 + shoulderPitch] -= 22 * value17;
    guardPose[value18 + elbowBend] += 46 * value17;
    guardPose[value19 + shoulderPitch] -= 26 * value16;
    guardPose[value19 + shoulderSpread] += 10 * value16;
    for (let index19 = 0; index19 < upperBodyChannels; index19++) {
      pose[index19] += (guardPose[index19] - averagePose[index19]) * (index19 >= leftArm && index19 < leftLeg ? armWeight : bodyWeight) * (motion.tape ? responseWeights[index19] : 1);
    }
    for (const offBallArm3 of offBallArms) {
      pose[offBallArm3 + elbowBend] = Math.max(pose[offBallArm3 + elbowBend], 5);
    }
    const value20 = weights[denyWeight] * guardWeight;
    if (value20 > .001) {
      const value21 = stanceNoise(value7 * 2.2, id + 22);
      const value22 = gesturePhase(value7, 1.05, .62, .85, id + 49);
      const value23 = value22 < 0 ? 0 : motionSmoothstep(0, .16, value22) * (1 - motionSmoothstep(.2, 1, value22));
      addChannel(pose, pelvisPitch, (7 - 17 * value23) * value20);
      addChannel(pose, spinePitch, 9 * value23 * value20);
      addChannel(pose, hipZ, (2.5 + 2.2 * value21 - 7 * value23) * value20);
      addChannel(pose, hipY, (-1.5 * value21 + 1.6 * value23) * value20);
      addChannel(pose, hipX, 2.6 * stanceNoise(value7 * 1.1, id + 53) * value20);
      addChannel(pose, spineYaw, (-14 * weight + 8 * stanceNoise(value7 * 1.3, id + 54)) * value20);
      addChannel(pose, headYaw, 12 * weight * value20);
      addChannel(pose, headPitch, -8 * value23 * value20);
      addChannel(pose, spineRoll, (5 * weight + 5 * stanceNoise(value7 * 1.1, id + 53)) * value20);
      addChannel(pose, value19 + elbowBend, 26 * value23 * value20);
      addChannel(pose, value18 + shoulderPitch, 22 * value23 * value20);
    }
    this.pair(pose, sellFakePose, weight, weights[fakeWeight]);
    const point = this.point;
    const value24 = this.glance * (1 - point);
    if (point > .001) {
      const offBallArm4 = offBallArms[this.who];
      this.where(pose, this.who, weights[reachAngle], 98, 5, 0, point);
      pose[offBallArm4 + fingerCurl] += (34 - pose[offBallArm4 + fingerCurl]) * point;
      pose[offBallArm4 + wristYaw] *= 1 - point;
      pose[lookWeight] *= 1 - .7 * point;
      addChannel(pose, headYaw, (this.who ? -1 : 1) * motionClamp(weights[reachAngle] * toDegrees * .5, -46, 46) * point);
      addChannel(pose, spinePitch, -4 * point);
    }
    if (value24 > .001) {
      const value25 = motionClamp(signedAngle((weights[opponentTurn] - pose[pelvisYaw] - pose[spineYaw]) * toRadians) * toDegrees, -76, 76);
      pose[lookWeight] *= 1 - .9 * value24;
      pose[headYaw] += (value25 - pose[headYaw]) * value24;
      addChannel(pose, spineYaw, value25 * .14 * value24);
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
    const offBallArm2 = offBallArms[value5];
    const value11 = motionClamp(signedAngle(value6 - (value5 ? -1 : 1) * (value4[pelvisYaw] + value4[spineYaw]) * toRadians - .95) + .95, -.5, 2.4);
    const cosine = Math.cos(value11);
    value4[offBallArm2 + shoulderPitch] += (value7 * cosine + (value4[pelvisPitch] + value4[spinePitch]) * .85 * Math.max(0, cosine) - value4[offBallArm2 + shoulderPitch]) * value10;
    value4[offBallArm2 + shoulderSpread] += (value7 * Math.sin(value11) - value4[offBallArm2 + shoulderSpread]) * value10;
    value4[offBallArm2 + elbowBend] += (value8 - value4[offBallArm2 + elbowBend]) * value10;
    value4[offBallArm2 + shoulderTwist] += (value9 - value4[offBallArm2 + shoulderTwist]) * value10;
  }
  high(pose, motion) {
    if (motion.ball) {
      return;
    }
    const weights = this.x;
    const timeSeconds = motion.time;
    const seed = this.id;
    const weight = weights[opponentSideWeight];
    const value4 = (1 - motion.box) * (1 - this.bother.w);
    const value5 = weights[chaseWeight] * value4;
    if (value5 > .001) {
      const value6 = weight > 0 ? 0 : 1;
      const value7 = value5 * Math.min(1, Math.abs(weight)) * (.25 + .65 * motionSmoothstep(-.4, .3, stanceNoise(timeSeconds * .8, seed + 23)));
      this.where(pose, value6, Math.sign(weight) * weights[opponentTurn] * toRadians, 54 + 8 * stanceNoise(timeSeconds * 2, seed + 24), 26, 8, value7);
      addChannel(pose, offBallArms[value6] + wristYaw, -24 * value7);
      addChannel(pose, spineRoll, 3 * Math.sign(weight) * value7);
    }
    const value8 = weights[screenWeight] * value4 * (1 - motion.receive);
    if (value8 > .001) {
      this.pair(pose, shieldPose, weight, value8, guardMask);
      const value9 = weight > 0 ? rightArm : leftArm;
      const value10 = stanceNoise(timeSeconds * 1.6, seed + 25);
      const value11 = jabEnvelope(gesturePhase(timeSeconds, 1.3, .5, .8, seed + 26));
      const value12 = value8 * Math.min(1, Math.abs(weight));
      addChannel(pose, hipX, (2 * value10 + 3 * weight * value11) * value8);
      addChannel(pose, pelvisRoll, (3.5 * value10 + 6 * weight * value11) * value8);
      addChannel(pose, hipY, -2.5 * value11 * value8);
      addChannel(pose, value9 + shoulderPitch, 34 * stanceNoise(timeSeconds * .8, seed + 27) * value12);
      addChannel(pose, value9 + elbowBend, 18 * stanceNoise(timeSeconds * 1.6, seed + 28) * value12);
      addChannel(pose, value9 + wristYaw, 14 * Math.sin(timeSeconds * 11) * motionSmoothstep(0, .6, stanceNoise(timeSeconds * .9, seed + 29)) * value12);
    }
    if (motion.box > .001) {
      const ratio = this.boxT / .52;
      const value13 = stanceNoise(timeSeconds * 1.5, seed + 43);
      const box = motion.box;
      const value14 = jabEnvelope(ratio % 1) * (.55 + .45 * stanceRandom(Math.floor(ratio), seed + 55));
      const value15 = stanceRandom(Math.floor(ratio), seed + 56) * 2 - 1;
      this.pair(pose, boxOutPoses[this.box], weight, box, guardMask);
      addChannel(pose, hipX, (4.5 * value13 + 3.5 * value15 * value14) * box);
      addChannel(pose, pelvisRoll, (5 * value13 - 6 * value15 * value14) * box);
      addChannel(pose, hipZ, -5 * value14 * box);
      addChannel(pose, pelvisPitch, 8 * value14 * box);
      addChannel(pose, hipY, -2.6 * value14 * box);
      addChannel(pose, spinePitch, -6 * value14 * box);
      addChannel(pose, spineYaw, 9 * stanceNoise(timeSeconds * 1.1, seed + 57) * box);
      for (const offBallArm2 of offBallArms) {
        addChannel(pose, offBallArm2 + shoulderPitch, 15 * stanceNoise(timeSeconds * 1.7, seed + offBallArm2) * box);
        addChannel(pose, offBallArm2 + shoulderSpread, 13 * stanceNoise(timeSeconds * 1.4, seed + offBallArm2 + 1) * box);
        addChannel(pose, offBallArm2 + elbowBend, 18 * stanceNoise(timeSeconds * 2, seed + offBallArm2 + 2) * box);
      }
    }
    if (motion.call > .001) {
      this.calls(pose, motion, motion.call * (1 - motion.receive));
    }
    const weight2 = weights[guardSide];
    const value16 = weight2 > 0 ? leftArm : rightArm;
    const minValue = Math.min(1, Math.abs(weight2));
    const value17 = weights[approachWeight] * (1 - this.bother.w);
    if (value17 > .001) {
      this.pair(pose, coverPose, weight2, value17, guardMask);
      addChannel(pose, value16 + wristYaw, 14 * Math.sin(timeSeconds * 13) * value17 * minValue);
      addChannel(pose, value16 + shoulderSpread, 9 * stanceNoise(timeSeconds * 3, seed + 44) * value17 * minValue);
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
    const value4 = -this.x[opponentSideWeight];
    const value5 = value4 > 0 ? leftArm : rightArm;
    const minValue = Math.min(1, Math.abs(value4));
    const sine = Math.sin(maxValue * 13);
    const value6 = motionSmoothstep(1.5, 3, y.pace);
    const ask = this.ask;
    if (value6 > 0) {
      const value7 = 2.6 + 1.9 * stanceRandom(Math.floor(maxValue / 4.5), this.id + 61);
      const value8 = maxValue % value7;
      const value9 = motionSmoothstep(.02, .26, value8) * (1 - motionSmoothstep(.62, 1.02, value8)) * (.72 - .16 * y.tape);
      const value10 = value4 > 0 ? rightArm : leftArm;
      for (let index16 = 0; index16 < armChannels; index16++) {
        this.kept[index16] = x[value10 + index16];
      }
      this.pair(x, highSignal, value4, z * value6 * value9, signalMask);
      for (let index17 = 0; index17 < armChannels; index17++) {
        x[value10 + index17] = this.kept[index17];
      }
      addChannel(x, value5 + wristYaw, 14 * sine * z * value6 * value9 * minValue);
      z *= 1 - value6;
    }
    if (ask === signalRaise) {
      const value11 = maxValue % 1.9;
      const value12 = motionSmoothstep(1.15, 1.4, value11) * (1 - motionSmoothstep(1.6, 1.9, value11));
      const value13 = Math.sin(value11 * 11) * (1 - motionSmoothstep(1.05, 1.25, value11));
      this.pair(x, signalPoses[ask], value4, z, guardMask);
      addChannel(x, hipY, (1.6 * Math.abs(value13) - 3 * value12) * z);
      addChannel(x, spineRoll, 3 * value4 * value13 * z);
      addChannel(x, value5 + shoulderSpread, 17 * value13 * z * minValue);
      addChannel(x, value5 + elbowBend, (14 * Math.max(0, -value13) + 70 * value12) * z * minValue);
      addChannel(x, value5 + shoulderPitch, -46 * value12 * z * minValue);
    } else if (ask === signalWave) {
      const value14 = maxValue * 3.4 % 6;
      const value15 = (value14 < 3 ? .5 - .5 * Math.cos(value14 * Math.PI * 2) : motionSmoothstep(3, 3.4, value14) * (1 - motionSmoothstep(5.5, 6, value14))) * z;
      this.pair(x, signalPoses[ask], value4, z, guardMask);
      for (const offBallArm2 of offBallArms) {
        addChannel(x, offBallArm2 + shoulderSpread, 20 * value15);
        addChannel(x, offBallArm2 + shoulderTwist, 14 * value15);
        addChannel(x, offBallArm2 + elbowBend, -10 * value15);
      }
      addChannel(x, spinePitch, 4 * (z - value15));
      addChannel(x, headPitch, 5 * (z - value15));
      addChannel(x, hipY, -1.5 * (z - value15));
    } else if (ask === signalPulse) {
      const value16 = .5 - .5 * Math.cos(Math.min(maxValue % 1.6, 1) * Math.PI * 4);
      this.pair(x, signalPoses[ask], value4, z, guardMask);
      addChannel(x, value5 + wristYaw, 14 * sine * z * minValue);
      addChannel(x, value5 + elbowBend, 52 * value16 * z * minValue);
      addChannel(x, hipX, 2 * value4 * (1 - value16) * z);
      addChannel(x, spineRoll, 4 * value4 * (1 - value16) * z);
    } else if (ask === signalAlternate) {
      const value17 = motionSmoothstep(.85, 1.05, maxValue % 2.3) * (1 - motionSmoothstep(2, 2.3, maxValue % 2.3));
      this.pair(x, signalPoses[ask], value4, z * (1 - value17), guardMask);
      this.pair(x, alternateSignal, value4, z * value17, guardMask);
      for (const offBallArm3 of offBallArms) {
        addChannel(x, offBallArm3 + shoulderPitch, 12 * Math.sin(maxValue * 9 + offBallArm3) * z * (1 - value17));
        addChannel(x, offBallArm3 + wristYaw, 14 * sine * z * (1 - value17));
      }
      addChannel(x, hipY, 2 * Math.max(0, Math.sin(maxValue * 9)) * z * (1 - value17));
    } else {
      const maxValue2 = Math.max(0, Math.sin(maxValue * 8.5));
      this.pair(x, signalPoses[ask], value4, z, guardMask);
      addChannel(x, value5 + shoulderPitch, -24 * maxValue2 * z * minValue);
      addChannel(x, value5 + elbowBend, 40 * maxValue2 * z * minValue);
      addChannel(x, hipY, -2 * maxValue2 * z);
    }
  }
  receives(first, second) {
    const value4 = this.x[receptionPosition];
    const ratio = this.x[receptionPosition + 1] / this.p.def.body.height;
    const receive = second.receive;
    const value5 = motionSmoothstep(.72, 1.05, ratio);
    const value6 = motionSmoothstep(.5, .26, ratio);
    const value7 = 1 - motionSmoothstep(.25, .75, second.gait);
    if (!this.meeting.apply(first, receive, value7, ratio, value4)) {
      blendPose(first, receiveBase, receive * value7, guardMask);
      blendPose(first, receiveBase, 1 - (1 - receive) / Math.max(.001, 1 - receive * value7), signalMask);
      addChannel(first, hipY, (5 * value5 - 9 * value6) * receive * value7);
      addChannel(first, pelvisPitch, (-8 * value5 + 14 * value6) * receive * value7);
      addChannel(first, spinePitch, (-8 * value5 + 10 * value6) * receive);
      for (const offBallArm2 of offBallArms) {
        addChannel(first, offBallArm2 + shoulderPitch, (64 * value5 - 8 * value6) * receive);
        addChannel(first, offBallArm2 + elbowBend, (-18 * value5 - 34 * value6) * receive);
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
      point.x = value4[receptionPosition] + value5 * .11;
      point.y = value4[receptionPosition + 1];
      point.z = value4[receptionPosition + 2];
      if (this.meeting.key) {
        return y.receive * motionSmoothstep(-.62, -.4, value5 * value4[receptionPosition]) * .75 * motionSmoothstep(.2, .05, this.due);
      }
      return y.receive * motionSmoothstep(-.5, -.24, value5 * value4[receptionPosition]) * .8;
    }
    if (value4[denyWeight] > .05 && value5 * value4[guardSide] < 0) {
      const ratio = Math.max(.22, maxValue - .2) / maxValue;
      point.x = y.oppX * ratio + value5 * .09;
      point.y = height * .52;
      point.z = y.oppZ * ratio;
      return .9 * value4[denyWeight] * value4[guardAmount];
    }
    const value6 = value5 * value4[opponentSideWeight] > 0 ? Math.max(value4[helpDefense], .8 * value4[chaseWeight], value4[screenWeight]) * motionSmoothstep(1.3, .95, maxValue) * motionSmoothstep(.35, 0, Math.max(y.contest, y.box)) : 0;
    if (value6 > .03) {
      const ratio2 = Math.max(.2, maxValue - .19) / maxValue;
      point.x = y.oppX * ratio2;
      point.y = height * .58;
      point.z = y.oppZ * ratio2;
      return .85 * value6 * (1 - this.point);
    }
    if (value4[guardAmount] > .02 && value5 * value4[guardSide] > 0) {
      const sees = this.sees;
      const value7 = motionClamp(this.jab * 1.4, 0, 1);
      point.x = motionLerp(sees[0], y.ballX, value7);
      point.y = motionLerp(sees[1], y.ballY, value7);
      point.z = motionLerp(sees[2], y.ballZ, value7);
      return value4[guardAmount] * (1 - value4[fakeWeight]) * motionSmoothstep(.05, .4, y.ballZ) * motionClamp(this.jab * .95 + .42 * this.k[0].hands * motionSmoothstep(1.7, 1.15, y.ballDist) * (1 - this.draw), 0, 1);
    }
    return 0;
  }
}

export { OffBallPoseController }
