// Athlete animation — blending. See issues 071.

import { armChannels, blendYaw, dampingFactor, decaySpring, elbowBend, hipX, hipY, hipZ, leftArm, leftLeg, lookWeight, mirrorChannels, mirrorPose, motionClamp, motionLerp, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, pelvisYaw, poseSize, rightArm, sampleKeyframes, shoulderPitch, shoulderSpread, shoulderTwist, spinePitch, spineRoll, toRadians, wristRoll } from '../motion/decoder.js'
import { addBreathing } from './rest.js'
import { armOffsets, channelAccelerationLimits, channelResponse, excessRotations, fullRotations, hardFallSpeed, landingDuration, parametersWrapDegrees, pelvisAngles, unwindShoulder } from './parameters.js'
import { addRecordedSway } from './idle.js'
import { athleteActions, gravityMetersPerSecondSquared } from '../catalog/rules.js'
import { approachWeight } from './locomotion.js'

function blendAction(animator, move, time, strikeTime, mirror, variation, changed, dt) {
  const buffer = animator.clipBuf;
  const sample = animator.raw;
  const goal = animator.goal;
  const ball = animator.ball;
  const palm = ball.palm < 0 ? -1 : mirror ? 1 - ball.palm : ball.palm;
  const delayScale = animator.persona.late;
  sampleKeyframes(move.clip, time, sample, delayScale * variation.open(time, move));
  if (strikeTime !== time) {
    sampleKeyframes(move.clip, strikeTime, buffer, delayScale * variation.open(strikeTime, move));
    const strike = move.strike;
    const value4 = strike?.legs ? motionSmoothstep(strike.legs[0], strike.legs[0] + .08, time) * (1 - motionSmoothstep(strike.legs[1] - .18, strike.legs[1], time)) : 0;
    for (let index16 = strike ? spinePitch : leftArm; index16 < rightArm + armChannels; index16++) {
      sample[index16] = buffer[index16];
    }
    if (value4 > 0) {
      for (let index17 = pelvisPitch; index17 < lookWeight; index17++) {
        if (index17 < spinePitch || index17 >= leftLeg) {
          sample[index17] += (buffer[index17] - sample[index17]) * value4;
        }
      }
    }
  } else if (move.passing) {
    const value5 = move.passing * variation.open(time, move);
    const value6 = .5 + .5 * variation.toss(3);
    for (let index18 = 0; index18 < 2; index18++) {
      const value7 = index18 ? rightArm : leftArm;
      sampleKeyframes(move.clip, Math.max(0, time - value5 * (index18 ? value6 : 1 - value6)), buffer, delayScale);
      for (let index19 = value7; index19 < value7 + armChannels; index19++) {
        sample[index19] = buffer[index19];
      }
    }
  }
  for (let index20 = 0; index20 < 2; index20++) {
    animator.leads[index20] += ((palm === index20 || palm >= 0 && ball.help ? 1 : 0) - animator.leads[index20]) * (changed ? 1 : dampingFactor(40, dt));
  }
  animator.landed = changed ? 0 : animator.landed + ((animator.flown && animator.feet.mode !== "air" ? 1 : 0) - animator.landed) * dampingFactor(9, dt);
  variation.shape(sample, time, move, animator.leads, (.4 + .6 * motionSmoothstep(0, .16, time)) * (1 - .7 * animator.landed));
  const idleWeight = animator.poses !== 0 && !move.take && move.passing === undefined ? move.live ?? .6 : 0;
  addBreathing(sample, animator.m, animator.style, move.live ?? .6, idleWeight > 0 ? .2 : 1);
  const mask = move.clip.mask;
  const runWeight = animator.m.gait * (move.onTheRun ?? 0);
  const clipWeight = (move.out === undefined ? 1 : 1 - motionSmoothstep(move.out, move.clip.dur, time)) * (move.into ? motionSmoothstep(0, move.into, time) : 1);
  if (move.out !== undefined && time > move.out) {
    const {
      val
    } = move.clip;
    const value8 = val.length - poseSize;
    for (const pelvisAngle of pelvisAngles) {
      sample[pelvisAngle] -= 360 * fullRotations(val[value8 + pelvisAngle]);
    }
    for (const armOffset3 of armOffsets) {
      unwindShoulder(sample, armOffset3, fullRotations(val[value8 + armOffset3 + shoulderPitch]));
    }
  }
  if (mirror) {
    mirrorPose(buffer, sample);
  } else {
    buffer.set(sample);
  }
  if (move.passing !== undefined) {
    applyActionMask(animator, move, time, mirror, mask, runWeight);
    return;
  }
  const armWeight = move.release === undefined ? clipWeight : motionLerp(1, clipWeight, .35);
  for (let index21 = 0; index21 < poseSize; index21++) {
    let result2 = mask[mirror ? mirrorChannels[index21] : index21] * (index21 >= leftArm && index21 < rightArm + armChannels ? armWeight : clipWeight);
    if (runWeight > 0 && index21 <= pelvisRoll && index21 !== pelvisYaw) {
      result2 *= 1 - runWeight;
    }
    goal[index21] += index21 === pelvisYaw && buffer[index21] > -180 && buffer[index21] < 180 ? blendYaw(buffer[index21] - goal[index21], result2) : (buffer[index21] - goal[index21]) * result2;
  }
  if (idleWeight > 0) {
    addRecordedSway(goal, animator.m, animator.style, idleWeight * clipWeight, animator.poses < 0 ? -1 : 1);
  }
}
function applyActionMask(animator, move, time, mirror, mask, weight) {
  const sample = animator.clipBuf;
  const goal = animator.goal;
  const first = animator.first;
  const values2 = move.clip.val;
  if (mirror) {
    mirrorPose(first, values2);
  } else {
    for (let index16 = 0; index16 < poseSize; index16++) {
      first[index16] = values2[index16];
    }
  }
  const fadeIn = move.into ? motionSmoothstep(0, move.into, time) : 1;
  const fadeOut = move.out === undefined ? 1 : 1 - motionSmoothstep(move.out, move.clip.dur, time);
  const value4 = fadeIn * fadeOut;
  const shoulderWeight = Math.pow(fadeIn, 1.3) * Math.pow(fadeOut, 1.9);
  const forearmWeight = Math.pow(fadeIn, .75) * Math.pow(fadeOut, .7);
  const hasFootwork = !!move.steps || !!move.take;
  for (let index17 = 0; index17 < poseSize; index17++) {
    const value5 = mask[mirror ? mirrorChannels[index17] : index17];
    if (index17 < leftArm) {
      goal[index17] += (sample[index17] - (hasFootwork ? goal[index17] : first[index17])) * value5 * value4 * (index17 <= pelvisRoll && index17 !== pelvisYaw ? 1 - weight : 1);
      if (index17 === hipX && !hasFootwork) {
        goal[index17] = 9 * Math.tanh(goal[index17] / 9);
      }
      continue;
    }
    if (index17 >= leftLeg) {
      goal[index17] += (sample[index17] - goal[index17]) * value5 * value4;
      continue;
    }
    const value6 = (index17 - leftArm) % armChannels;
    const value7 = value6 === shoulderPitch ? sample[index17] + (goal[pelvisPitch] + goal[spinePitch] - sample[pelvisPitch] - sample[spinePitch]) * (1 - motionSmoothstep(25, 75, sample[index17 + elbowBend])) : sample[index17];
    goal[index17] += (value7 - goal[index17]) * value5 * (value6 <= shoulderTwist ? shoulderWeight : value6 <= wristRoll ? forearmWeight : value4);
  }
}
function unwindTurns(animator, dt) {
  const {
    goal,
    off: offset,
    shown,
    shownV: velocity
  } = animator;
  for (let index16 = 0; index16 < lookWeight; index16++) {
    if (index16 < leftArm || index16 >= leftLeg) {
      offset[index16] = shown[index16] + velocity[index16] * dt - goal[index16];
      if (index16 === pelvisYaw) {
        offset[index16] = parametersWrapDegrees(offset[index16]);
      }
    }
  }
  animator.omega = Math.min(animator.omega, 16);
}
function limitVelocity(animator, dt, reset) {
  const {
    goal,
    over2: offset,
    over2V: velocity
  } = animator;
  const recorded = animator.tape.pose;
  const invDt = dt > 1e-4 ? 1 / dt : 0;
  const initialize = reset || !animator.tamed;
  for (const armOffset3 of armOffsets) {
    unwindShoulder(goal, armOffset3, excessRotations(goal[armOffset3 + shoulderPitch] - recorded[armOffset3 + shoulderPitch]));
  }
  for (const pelvisAngle of pelvisAngles) {
    goal[pelvisAngle] -= 360 * excessRotations(goal[pelvisAngle] - recorded[pelvisAngle]);
  }
  for (let index16 = 0; index16 < poseSize; index16++) {
    const value4 = goal[index16] - recorded[index16];
    if (initialize) {
      offset[index16] = value4;
      velocity[index16] = 0;
      continue;
    }
    if (!invDt) {
      goal[index16] = recorded[index16] + offset[index16];
      continue;
    }
    const value5 = channelAccelerationLimits[index16] * dt * .7;
    const value6 = value4 - offset[index16];
    const value7 = value6 * invDt - velocity[index16];
    if (value7 > value5 || value7 < -value5) {
      velocity[index16] += value7 > 0 ? value5 : -value5;
      velocity[index16] = motionClamp(velocity[index16], -Math.sqrt(2 * channelAccelerationLimits[index16] * Math.abs(value6)) - 1, Math.sqrt(2 * channelAccelerationLimits[index16] * Math.abs(value6)) + 1);
    } else {
      velocity[index16] = value6 * invDt;
    }
    offset[index16] += velocity[index16] * dt;
    goal[index16] = recorded[index16] + offset[index16];
  }
  animator.tamed = true;
}
function settlePose(animator, fresh, transition, free, dt) {
  const {
    goal,
    off: offset,
    offV: offsetV,
    shown,
    shownV,
    aimed: previousGoal,
    omega,
    answer: response,
    work: armWork
  } = animator;
  const leftWeight = motionSmoothstep(.35, .95, armWork[0]);
  const rightWeight = motionSmoothstep(.35, .95, armWork[1]);
  if (fresh) {
    shown.set(goal);
    previousGoal.set(goal);
    shownV.fill(0);
    offset.fill(0);
    offsetV.fill(0);
    animator.joining = false;
    return;
  }
  const invDt = dt > 1e-4 ? 1 / dt : 0;
  if (transition) {
    for (const armOffset3 of armOffsets) {
      unwindShoulder(shown, armOffset3, fullRotations(shown[armOffset3 + shoulderPitch] - goal[armOffset3 + shoulderPitch]));
    }
    for (const pelvisAngle of pelvisAngles) {
      shown[pelvisAngle] -= 360 * fullRotations(shown[pelvisAngle] - goal[pelvisAngle]);
    }
    for (let index16 = 0; index16 < poseSize; index16++) {
      offset[index16] = shown[index16] - goal[index16];
      offsetV[index16] = shownV[index16] * (index16 < leftArm || index16 >= leftLeg ? 1 : 1 - .5 * (index16 < rightArm ? leftWeight : rightWeight));
    }
    animator.joining = true;
  } else {
    for (const armOffset4 of armOffsets) {
      if (excessRotations(goal[armOffset4 + shoulderPitch] - previousGoal[armOffset4 + shoulderPitch])) {
        unwindShoulder(previousGoal, armOffset4, 1);
        unwindShoulder(shown, armOffset4, 1);
        offset[armOffset4 + shoulderPitch] = shown[armOffset4 + shoulderPitch] - previousGoal[armOffset4 + shoulderPitch];
        offset[armOffset4 + shoulderSpread] = shown[armOffset4 + shoulderSpread] - previousGoal[armOffset4 + shoulderSpread];
      }
    }
  }
  if (!transition && animator.joining && invDt) {
    for (let index17 = 0; index17 < poseSize; index17++) {
      const value4 = channelResponse[index17] * omega * response[index17] * Math.E;
      offsetV[index17] = motionClamp(offsetV[index17] - parametersWrapDegrees(goal[index17] - previousGoal[index17]) * invDt, -value4, value4);
    }
    animator.joining = false;
  }
  const yawRate = parametersWrapDegrees(goal[pelvisYaw] - previousGoal[pelvisYaw]) * invDt;
  const yawScale = offset[pelvisYaw] * yawRate < 0 ? motionLerp(1, .3, motionSmoothstep(250, 700, Math.abs(yawRate))) : 1;
  previousGoal.set(goal);
  for (let index18 = 0; index18 < poseSize; index18++) {
    if (offset[index18] !== 0 || offsetV[index18] !== 0) {
      const value5 = index18 < leftArm || index18 >= leftLeg ? 0 : index18 < rightArm ? leftWeight : rightWeight;
      decaySpring(offset, offsetV, index18, omega * motionLerp(response[index18], 1, value5) * (index18 < leftArm || index18 >= leftLeg ? animator.bulk : 1) * (index18 === pelvisYaw ? yawScale : 1), dt);
    }
    let result2 = goal[index18] + offset[index18];
    if (invDt) {
      const value6 = channelAccelerationLimits[index18] * dt;
      const value7 = (result2 - shown[index18]) * invDt - shownV[index18];
      if (free && (value7 > value6 || value7 < -value6)) {
        shownV[index18] += value7 > 0 ? value6 : -value6;
        result2 = shown[index18] + shownV[index18] * dt;
        offset[index18] = result2 - goal[index18];
      } else {
        shownV[index18] = (result2 - shown[index18]) * invDt;
      }
    }
    shown[index18] = result2;
  }
  if (invDt) {
    for (const pelvisAngle2 of pelvisAngles) {
      shownV[pelvisAngle2] = parametersWrapDegrees(shownV[pelvisAngle2] / invDt) * invDt;
    }
  }
}
function landingDepth(animator, move, time) {
  const sample = animator.sample;
  sampleKeyframes(move.clip, time, sample, 0);
  const height = sample[hipY];
  sampleKeyframes(move.clip, time + .05, sample, 0);
  return (height - sample[hipY]) / .05;
}
function applyLanding(animator, athlete, dt, fresh, move, time) {
  const last = animator.last;
  const variation = animator.vary;
  const armWork = animator.work;
  if (!fresh && dt > 1e-4) {
    if (athlete.actSeq !== last.seq || athlete.act !== last.act) {
      animator.leaps = athlete.act === athleteActions.Block || athlete.act === athleteActions.Shot || athlete.act === athleteActions.Layup || athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop ? 1 : 0;
    }
    if (animator.leaps === 1 && athlete.y > .02) {
      animator.leaps = 2;
    } else {
      if (animator.leaps === 2 && athlete.y <= 0) {
        animator.leaps = 0;
      }
    }
    if (athlete.y <= 0 && last.y > 0) {
      animator.lands = landingDuration;
      animator.stops = motionLerp(.7, 2.2, motionSmoothstep(3.4, 6, animator.fall));
    } else {
      animator.lands = Math.max(0, animator.lands - dt);
    }
    animator.impact.step(dt, animator.leaps > 0);
    const ratio = (athlete.y - last.y) / dt;
    if (athlete.y > .03) {
      animator.fall = ratio < 0 ? Math.max(animator.fall * Math.exp(-4 * dt), -ratio) : 0;
    } else if (animator.fall > 0) {
      const value4 = move?.take ? 1 - motionUnit(landingDepth(animator, move, time) * animator.rig.dims.H / 100 / animator.fall) : 1;
      animator.impact.hit(animator.fall * value4, value4 * Math.max(0, animator.fall * dt - last.y + athlete.y), variation.toss(0), variation.toss(1), variation.toss(2));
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
  animator.idle[0] = 1 - armWork[0];
  animator.idle[1] = 1 - armWork[1];
  animator.impact.apply(animator.fin, animator.idle);
}
function brakeStride(animator, athlete) {
  const halt = animator.halt;
  const {
    fin: pose,
    m: motion
  } = animator;
  if (halt.low < .001 && halt.back < .001 && Math.abs(halt.past) < .05) {
    return;
  }
  const scale = (1 - .6 * motion.stance) * (motion.ball ? .45 : 1);
  const angle = Math.atan2(halt.x, halt.z) - athlete.yaw - pose[pelvisYaw] * toRadians;
  const cosAngle = Math.cos(angle);
  const sinAngle = Math.sin(angle);
  const recoil = halt.back * scale * Math.max(0, cosAngle);
  const overshoot = halt.past * scale;
  const heavy = animator.style.heavy;
  pose[pelvisPitch] += (-3 - pose[pelvisPitch]) * .75 * recoil + overshoot * cosAngle * .5;
  pose[spinePitch] += (-3 - pose[spinePitch]) * .7 * recoil + overshoot * cosAngle * .5;
  pose[pelvisRoll] += (overshoot * .4 - 8 * halt.back * scale) * sinAngle;
  pose[spineRoll] += overshoot * .4 * sinAngle;
  pose[hipY] -= halt.low * scale * motionLerp(3.5, 7, heavy);
  pose[hipZ] -= 1.5 * recoil;
  pose[hipX] -= 1.2 * halt.back * scale * sinAngle;
}

export { applyLanding, blendAction, limitVelocity, settlePose, unwindTurns }
