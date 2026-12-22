// Athlete animation — blending. See issues 071.

import { armChannels, blendYaw, dampingFactor, decaySpring, elbowBend, hipX, hipY, hipZ, leftArm, leftLeg, lookWeight, mirrorChannels, mirrorPose, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, pelvisYaw, poseSize, rightArm, sampleKeyframes, shoulderPitch, shoulderSpread, shoulderTwist, spinePitch, spineRoll, toRadians, wristRoll } from '../motion/decoder.js'
import { addBreathing } from './rest.js'
import { armOffsets, channelAccelerationLimits, channelResponse, excessRotations, fullRotations, hardFallSpeed, landingDuration, parametersWrapDegrees, pelvisAngles, unwindShoulder } from './parameters.js'
import { addRecordedSway } from './idle.js'
import { athleteActions, gravityMetersPerSecondSquared } from '../catalog/rules.js'
import { approachWeight } from './locomotion.js'

function blendAction(animator, move, time, strikeTime, mirror, variation, changed, dt) {
  const target = animator.clipBuf;
  const raw = animator.raw;
  const goal = animator.goal;
  const ball = animator.ball;
  const value4 = ball.palm < 0 ? -1 : mirror ? 1 - ball.palm : ball.palm;
  const late = animator.persona.late;
  sampleKeyframes(move.clip, time, raw, late * variation.open(time, move));
  if (strikeTime !== time) {
    sampleKeyframes(move.clip, strikeTime, target, late * variation.open(strikeTime, move));
    const strike = move.strike;
    const value5 = strike?.legs ? motionSmoothstep(strike.legs[0], strike.legs[0] + .08, time) * (1 - motionSmoothstep(strike.legs[1] - .18, strike.legs[1], time)) : 0;
    for (let index16 = strike ? spinePitch : leftArm; index16 < rightArm + armChannels; index16++) {
      raw[index16] = target[index16];
    }
    if (value5 > 0) {
      for (let index17 = pelvisPitch; index17 < lookWeight; index17++) {
        if (index17 < spinePitch || index17 >= leftLeg) {
          raw[index17] += (target[index17] - raw[index17]) * value5;
        }
      }
    }
  } else if (move.passing) {
    const value6 = move.passing * variation.open(time, move);
    const value7 = .5 + .5 * variation.toss(3);
    for (let index18 = 0; index18 < 2; index18++) {
      const value8 = index18 ? rightArm : leftArm;
      sampleKeyframes(move.clip, Math.max(0, time - value6 * (index18 ? value7 : 1 - value7)), target, late);
      for (let index19 = value8; index19 < value8 + armChannels; index19++) {
        raw[index19] = target[index19];
      }
    }
  }
  for (let index20 = 0; index20 < 2; index20++) {
    animator.leads[index20] += ((value4 === index20 || value4 >= 0 && ball.help ? 1 : 0) - animator.leads[index20]) * (changed ? 1 : dampingFactor(40, dt));
  }
  animator.landed = changed ? 0 : animator.landed + ((animator.flown && animator.feet.mode !== "air" ? 1 : 0) - animator.landed) * dampingFactor(9, dt);
  variation.shape(raw, time, move, animator.leads, (.4 + .6 * motionSmoothstep(0, .16, time)) * (1 - .7 * animator.landed));
  const value9 = animator.poses !== 0 && !move.take && move.passing === undefined ? move.live ?? .6 : 0;
  addBreathing(raw, animator.m, animator.style, move.live ?? .6, value9 > 0 ? .2 : 1);
  const mask = move.clip.mask;
  const value10 = animator.m.gait * (move.onTheRun ?? 0);
  const value11 = (move.out === undefined ? 1 : 1 - motionSmoothstep(move.out, move.clip.dur, time)) * (move.into ? motionSmoothstep(0, move.into, time) : 1);
  if (move.out !== undefined && time > move.out) {
    const {
      val
    } = move.clip;
    const value12 = val.length - poseSize;
    for (const pelvisAngle of pelvisAngles) {
      raw[pelvisAngle] -= 360 * fullRotations(val[value12 + pelvisAngle]);
    }
    for (const armOffset3 of armOffsets) {
      unwindShoulder(raw, armOffset3, fullRotations(val[value12 + armOffset3 + shoulderPitch]));
    }
  }
  if (mirror) {
    mirrorPose(target, raw);
  } else {
    target.set(raw);
  }
  if (move.passing !== undefined) {
    applyActionMask(animator, move, time, mirror, mask, value10);
    return;
  }
  const value13 = move.release === undefined ? value11 : motionLerp(1, value11, .35);
  for (let index21 = 0; index21 < poseSize; index21++) {
    let result2 = mask[mirror ? mirrorChannels[index21] : index21] * (index21 >= leftArm && index21 < rightArm + armChannels ? value13 : value11);
    if (value10 > 0 && index21 <= pelvisRoll && index21 !== pelvisYaw) {
      result2 *= 1 - value10;
    }
    goal[index21] += index21 === pelvisYaw && target[index21] > -180 && target[index21] < 180 ? blendYaw(target[index21] - goal[index21], result2) : (target[index21] - goal[index21]) * result2;
  }
  if (value9 > 0) {
    addRecordedSway(goal, animator.m, animator.style, value9 * value11, animator.poses < 0 ? -1 : 1);
  }
}
function applyActionMask(animator, move, time, mirror, mask, weight) {
  const clipBuf = animator.clipBuf;
  const goal = animator.goal;
  const first = animator.first;
  const val = move.clip.val;
  if (mirror) {
    mirrorPose(first, val);
  } else {
    for (let index16 = 0; index16 < poseSize; index16++) {
      first[index16] = val[index16];
    }
  }
  const value4 = move.into ? motionSmoothstep(0, move.into, time) : 1;
  const value5 = move.out === undefined ? 1 : 1 - motionSmoothstep(move.out, move.clip.dur, time);
  const value6 = value4 * value5;
  const value7 = Math.pow(value4, 1.3) * Math.pow(value5, 1.9);
  const value8 = Math.pow(value4, .75) * Math.pow(value5, .7);
  const value9 = !!move.steps || !!move.take;
  for (let index17 = 0; index17 < poseSize; index17++) {
    const value10 = mask[mirror ? mirrorChannels[index17] : index17];
    if (index17 < leftArm) {
      goal[index17] += (clipBuf[index17] - (value9 ? goal[index17] : first[index17])) * value10 * value6 * (index17 <= pelvisRoll && index17 !== pelvisYaw ? 1 - weight : 1);
      if (index17 === hipX && !value9) {
        goal[index17] = 9 * Math.tanh(goal[index17] / 9);
      }
      continue;
    }
    if (index17 >= leftLeg) {
      goal[index17] += (clipBuf[index17] - goal[index17]) * value10 * value6;
      continue;
    }
    const value11 = (index17 - leftArm) % armChannels;
    const value12 = value11 === shoulderPitch ? clipBuf[index17] + (goal[pelvisPitch] + goal[spinePitch] - clipBuf[pelvisPitch] - clipBuf[spinePitch]) * (1 - motionSmoothstep(25, 75, clipBuf[index17 + elbowBend])) : clipBuf[index17];
    goal[index17] += (value12 - goal[index17]) * value10 * (value11 <= shoulderTwist ? value7 : value11 <= wristRoll ? value8 : value6);
  }
}
function unwindTurns(animator, dt) {
  const {
    goal,
    off,
    shown,
    shownV
  } = animator;
  for (let index16 = 0; index16 < lookWeight; index16++) {
    if (index16 < leftArm || index16 >= leftLeg) {
      off[index16] = shown[index16] + shownV[index16] * dt - goal[index16];
      if (index16 === pelvisYaw) {
        off[index16] = parametersWrapDegrees(off[index16]);
      }
    }
  }
  animator.omega = Math.min(animator.omega, 16);
}
function limitVelocity(animator, dt, reset) {
  const {
    goal,
    over2,
    over2V
  } = animator;
  const pose = animator.tape.pose;
  const value4 = dt > 1e-4 ? 1 / dt : 0;
  const value5 = reset || !animator.tamed;
  for (const armOffset3 of armOffsets) {
    unwindShoulder(goal, armOffset3, excessRotations(goal[armOffset3 + shoulderPitch] - pose[armOffset3 + shoulderPitch]));
  }
  for (const pelvisAngle of pelvisAngles) {
    goal[pelvisAngle] -= 360 * excessRotations(goal[pelvisAngle] - pose[pelvisAngle]);
  }
  for (let index16 = 0; index16 < poseSize; index16++) {
    const value6 = goal[index16] - pose[index16];
    if (value5) {
      over2[index16] = value6;
      over2V[index16] = 0;
      continue;
    }
    if (!value4) {
      goal[index16] = pose[index16] + over2[index16];
      continue;
    }
    const value7 = channelAccelerationLimits[index16] * dt * .7;
    const value8 = value6 - over2[index16];
    const value9 = value8 * value4 - over2V[index16];
    if (value9 > value7 || value9 < -value7) {
      over2V[index16] += value9 > 0 ? value7 : -value7;
      over2V[index16] = motionClamp(over2V[index16], -Math.sqrt(2 * channelAccelerationLimits[index16] * Math.abs(value8)) - 1, Math.sqrt(2 * channelAccelerationLimits[index16] * Math.abs(value8)) + 1);
    } else {
      over2V[index16] = value8 * value4;
    }
    over2[index16] += over2V[index16] * dt;
    goal[index16] = pose[index16] + over2[index16];
  }
  animator.tamed = true;
}
function settlePose(animator, fresh, transition, free, dt) {
  const {
    goal,
    off,
    offV,
    shown,
    shownV,
    aimed,
    omega,
    answer,
    work
  } = animator;
  const value4 = motionSmoothstep(.35, .95, work[0]);
  const value5 = motionSmoothstep(.35, .95, work[1]);
  if (fresh) {
    shown.set(goal);
    aimed.set(goal);
    shownV.fill(0);
    off.fill(0);
    offV.fill(0);
    animator.joining = false;
    return;
  }
  const value6 = dt > 1e-4 ? 1 / dt : 0;
  if (transition) {
    for (const armOffset3 of armOffsets) {
      unwindShoulder(shown, armOffset3, fullRotations(shown[armOffset3 + shoulderPitch] - goal[armOffset3 + shoulderPitch]));
    }
    for (const pelvisAngle of pelvisAngles) {
      shown[pelvisAngle] -= 360 * fullRotations(shown[pelvisAngle] - goal[pelvisAngle]);
    }
    for (let index16 = 0; index16 < poseSize; index16++) {
      off[index16] = shown[index16] - goal[index16];
      offV[index16] = shownV[index16] * (index16 < leftArm || index16 >= leftLeg ? 1 : 1 - .5 * (index16 < rightArm ? value4 : value5));
    }
    animator.joining = true;
  } else {
    for (const armOffset4 of armOffsets) {
      if (excessRotations(goal[armOffset4 + shoulderPitch] - aimed[armOffset4 + shoulderPitch])) {
        unwindShoulder(aimed, armOffset4, 1);
        unwindShoulder(shown, armOffset4, 1);
        off[armOffset4 + shoulderPitch] = shown[armOffset4 + shoulderPitch] - aimed[armOffset4 + shoulderPitch];
        off[armOffset4 + shoulderSpread] = shown[armOffset4 + shoulderSpread] - aimed[armOffset4 + shoulderSpread];
      }
    }
  }
  if (!transition && animator.joining && value6) {
    for (let index17 = 0; index17 < poseSize; index17++) {
      const value7 = channelResponse[index17] * omega * answer[index17] * Math.E;
      offV[index17] = motionClamp(offV[index17] - parametersWrapDegrees(goal[index17] - aimed[index17]) * value6, -value7, value7);
    }
    animator.joining = false;
  }
  const value8 = parametersWrapDegrees(goal[pelvisYaw] - aimed[pelvisYaw]) * value6;
  const value9 = off[pelvisYaw] * value8 < 0 ? motionLerp(1, .3, motionSmoothstep(250, 700, Math.abs(value8))) : 1;
  aimed.set(goal);
  for (let index18 = 0; index18 < poseSize; index18++) {
    if (off[index18] !== 0 || offV[index18] !== 0) {
      const value10 = index18 < leftArm || index18 >= leftLeg ? 0 : index18 < rightArm ? value4 : value5;
      decaySpring(off, offV, index18, omega * motionLerp(answer[index18], 1, value10) * (index18 < leftArm || index18 >= leftLeg ? animator.bulk : 1) * (index18 === pelvisYaw ? value9 : 1), dt);
    }
    let result2 = goal[index18] + off[index18];
    if (value6) {
      const value11 = channelAccelerationLimits[index18] * dt;
      const value12 = (result2 - shown[index18]) * value6 - shownV[index18];
      if (free && (value12 > value11 || value12 < -value11)) {
        shownV[index18] += value12 > 0 ? value11 : -value11;
        result2 = shown[index18] + shownV[index18] * dt;
        off[index18] = result2 - goal[index18];
      } else {
        shownV[index18] = (result2 - shown[index18]) * value6;
      }
    }
    shown[index18] = result2;
  }
  if (value6) {
    for (const pelvisAngle2 of pelvisAngles) {
      shownV[pelvisAngle2] = parametersWrapDegrees(shownV[pelvisAngle2] / value6) * value6;
    }
  }
}
function landingDepth(animator, move, time) {
  const sample = animator.sample;
  sampleKeyframes(move.clip, time, sample, 0);
  const value4 = sample[hipY];
  sampleKeyframes(move.clip, time + .05, sample, 0);
  return (value4 - sample[hipY]) / .05;
}
function applyLanding(animator, athlete, dt, fresh, move, time) {
  const athlete2 = animator.last;
  const vary = animator.vary;
  const work = animator.work;
  if (!fresh && dt > 1e-4) {
    if (athlete.actSeq !== athlete2.seq || athlete.act !== athlete2.act) {
      animator.leaps = athlete.act === athleteActions.Block || athlete.act === athleteActions.Shot || athlete.act === athleteActions.Layup || athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop ? 1 : 0;
    }
    if (animator.leaps === 1 && athlete.y > .02) {
      animator.leaps = 2;
    } else {
      if (animator.leaps === 2 && athlete.y <= 0) {
        animator.leaps = 0;
      }
    }
    if (athlete.y <= 0 && athlete2.y > 0) {
      animator.lands = landingDuration;
      animator.stops = motionLerp(.7, 2.2, motionSmoothstep(3.4, 6, animator.fall));
    } else {
      animator.lands = Math.max(0, animator.lands - dt);
    }
    animator.impact.step(dt, animator.leaps > 0);
    const ratio = (athlete.y - athlete2.y) / dt;
    if (athlete.y > .03) {
      animator.fall = ratio < 0 ? Math.max(animator.fall * Math.exp(-4 * dt), -ratio) : 0;
    } else if (animator.fall > 0) {
      const value4 = move?.take ? 1 - motionUnit(landingDepth(animator, move, time) * animator.rig.dims.H / 100 / animator.fall) : 1;
      animator.impact.hit(animator.fall * value4, value4 * Math.max(0, animator.fall * dt - athlete2.y + athlete.y), vary.toss(0), vary.toss(1), vary.toss(2));
      animator.fall = 0;
    }
  }
  animator.fin.set(animator.shown);
  animator.leg = approachWeight(animator, animator.leg, animator.feet.mode === "stand" ? animator.feet.asks : 0, 13, dt);
  animator.fin[hipX] -= 2.6 * animator.leg;
  animator.fin[pelvisRoll] -= 1.4 * animator.leg;
  brakeStride(animator, athlete);
  if (athlete.y > 0) {
    const fall = animator.fall;
    const magnitude = Math.sqrt(fall * fall + 2 * gravityMetersPerSecondSquared * athlete.y);
    const value5 = fall > 0 && athlete.act !== athleteActions.Knocked ? motionSmoothstep(.3, .03, (magnitude - fall) / gravityMetersPerSecondSquared) * motionSmoothstep(2.4, 5, magnitude) * Math.max(0, hardFallSpeed - animator.fin[hipY]) : 0;
    animator.tall = Math.max(value5, animator.tall * Math.exp(-8 * dt));
  } else {
    if (animator.lands < landingDuration - .1) {
      animator.tall *= Math.exp(-7 * dt);
    }
  }
  animator.fin[hipY] += animator.tall;
  animator.idle[0] = 1 - work[0];
  animator.idle[1] = 1 - work[1];
  animator.impact.apply(animator.fin, animator.idle);
}
function brakeStride(animator, athlete) {
  const point = animator.halt;
  const {
    fin,
    m: value4
  } = animator;
  if (point.low < .001 && point.back < .001 && Math.abs(point.past) < .05) {
    return;
  }
  const value5 = (1 - .6 * value4.stance) * (value4.ball ? .45 : 1);
  const value6 = Math.atan2(point.x, point.z) - athlete.yaw - fin[pelvisYaw] * toRadians;
  const cosine = Math.cos(value6);
  const sine = Math.sin(value6);
  const value7 = point.back * value5 * Math.max(0, cosine);
  const value8 = point.past * value5;
  const heavy = animator.style.heavy;
  fin[pelvisPitch] += (-3 - fin[pelvisPitch]) * .75 * value7 + value8 * cosine * .5;
  fin[spinePitch] += (-3 - fin[spinePitch]) * .7 * value7 + value8 * cosine * .5;
  fin[pelvisRoll] += (value8 * .4 - 8 * point.back * value5) * sine;
  fin[spineRoll] += value8 * .4 * sine;
  fin[hipY] -= point.low * value5 * motionLerp(3.5, 7, heavy);
  fin[hipZ] -= 1.5 * value7;
  fin[hipX] -= 1.2 * point.back * value5 * sine;
}

export { applyLanding, blendAction, limitVelocity, settlePose, unwindTurns }
