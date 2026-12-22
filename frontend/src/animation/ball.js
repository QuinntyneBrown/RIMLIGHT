// Athlete animation — ball. See issues 071.

import { ballRadius, courtDimensions } from '../catalog/rules.js'
import { copyQuaternion, decaySpring, followPoint, motionClamp, motionSmoothstep, motionUnit, multiplyQuaternion, normalizeQuaternion, signedAngle, writeQuaternion } from '../motion/decoder.js'
import { glassContact, mirrorBallSample, sampleBallPath } from './poses.js'
import { ballOffsetScratch } from './parameters.js'

function aimAtBoard(animator, athlete, context, mirror) {
  const value4 = Math.sign(context.hoopX) * (courtDimensions.boardX - ballRadius) - athlete.x;
  const value5 = motionClamp(athlete.z * .35, -.5, .5) - athlete.z;
  const sine = Math.sin(athlete.yaw);
  const cosine = Math.cos(athlete.yaw);
  glassContact[0] = (value4 * cosine - value5 * sine) * (mirror ? -1 : 1);
  glassContact[1] = courtDimensions.rimY + .62 - athlete.y;
  glassContact[2] = value4 * sine + value5 * cosine;
}
function aimBall(animator, athlete, move, time, mirror, flip) {
  const ball = animator.ball;
  const value4 = animator.m;
  const unit = animator.solver.unit;
  if (move?.track && animator.path && !(time >= (move.handover ?? 1 / 0))) {
    sampleBallPath(animator.path, time, unit, ball);
    if (mirror) {
      mirrorBallSample(ball);
    }
    if (ball.palm < 0 && ball.roll < 0) {
      offsetBallPath(animator, animator.clipBuf);
    }
    return;
  }
  animator.dribble.goal(ball, value4, unit);
  if (flip) {
    mirrorBallSample(ball);
  }
  offsetBallPath(animator, animator.nominal);
}
function offsetBallPath(animator, pose) {
  const value4 = animator.t;
  const value5 = animator.solver.d.H;
  const point = animator.ball;
  animator.solver.sway(pose, value4);
  let result2 = motionSmoothstep(.12, .62, point.y / value5);
  point.x += value4[0] * result2;
  point.y += value4[1] * result2;
  point.z += value4[2] * result2;
  for (let index16 = 0; index16 < 2; index16++) {
    if (point.w[index16] > 0) {
      result2 = motionSmoothstep(.12, .62, point.hy[index16] / value5);
      point.hx[index16] += value4[0] * result2;
      point.hy[index16] += value4[1] * result2;
      point.hz[index16] += value4[2] * result2;
    }
  }
}
function blendBallPath(animator, athlete, context, dt, tag, x, y, z, reset, inAction) {
  const ballRoot = animator.ballRoot;
  const ballOff = animator.ballOff;
  const ballOffV = animator.ballOffV;
  const arcOff = animator.arcOff;
  if (animator.fresh) {
    ballOff.fill(0);
    ballOffV.fill(0);
    animator.round = false;
    animator.gap.fill(0);
  } else if (animator.last.ball) {
    if (reset || tag !== animator.ballTag) {
      const ballV = animator.ballV;
      const ballGoal0 = animator.ballGoal0;
      const aside = animator.aside;
      const asideV = animator.asideV;
      startBallArc(animator, ballRoot[0] - aside[0] + (ballV[0] - asideV[0]) * dt, Math.max(ballRadius - athlete.y, ballRoot[1] - aside[1] + (ballV[1] - asideV[1]) * dt), ballRoot[2] - aside[2] + (ballV[2] - asideV[2]) * dt, x, y, z);
      if (animator.ball.held) {
        animator.seatOf = animator.ball.palm;
        animator.seatAge = .04;
        animator.seated = 0;
      } else {
        animator.gap.fill(0);
      }
      animator.hop = true;
      animator.ballTag = tag;
      if (dt > 1e-4 && (ballGoal0[0] = x, ballGoal0[1] = y, ballGoal0[2] = z, animator.newTrack = true, !animator.round)) {
        animator.hump = 0;
        return;
      }
    } else if (animator.newTrack && dt > 1e-4) {
      const ballV2 = animator.ballV;
      const ballGoal02 = animator.ballGoal0;
      const asideV2 = animator.asideV;
      animator.newTrack = false;
      if (animator.round) {
        const value4 = ballRoot[0];
        const value5 = ballRoot[2];
        const maxValue = Math.max(.15, Math.hypot(value4, value5));
        const value6 = ballV2[0] - asideV2[0];
        const value7 = ballV2[2] - asideV2[2];
        animator.arcOffV[0] = motionClamp((value5 * value6 - value4 * value7) / (maxValue * maxValue) - signedAngle(Math.atan2(x, z) - Math.atan2(ballGoal02[0], ballGoal02[2])) / dt, -16, 16);
        animator.arcOffV[1] = motionClamp((value4 * value6 + value5 * value7) / maxValue - (Math.hypot(x, z) - Math.hypot(ballGoal02[0], ballGoal02[2])) / dt, -7, 7);
        ballOffV[1] = motionClamp(ballV2[1] - asideV2[1] - (y - ballGoal02[1]) / dt, -10, 10);
      } else {
        ballGoal02[0] = ballV2[0] - asideV2[0] - (x - ballGoal02[0]) / dt;
        ballGoal02[1] = ballV2[1] - asideV2[1] - (y - ballGoal02[1]) / dt;
        ballGoal02[2] = ballV2[2] - asideV2[2] - (z - ballGoal02[2]) / dt;
        limitBallSpeed(animator, ballGoal02, 1);
      }
    }
  } else {
    const sine = Math.sin(athlete.yaw);
    const cosine = Math.cos(athlete.yaw);
    const dx = context.ball.x - athlete.x;
    const dz = context.ball.z - athlete.z;
    const handPos = animator.handPos;
    const ball = animator.ball;
    const value8 = ball.palm === 1 || ball.w[0] < .5 ? 0 : ball.palm === 0 || ball.w[1] < .5 ? 1 : .5;
    const value9 = 1 - value8;
    const value10 = handPos[0] * value8 + handPos[3] * value9;
    const value11 = handPos[1] * value8 + handPos[4] * value9;
    const value12 = handPos[2] * value8 + handPos[5] * value9;
    const value13 = dx * cosine - dz * sine - value10;
    const value14 = context.ball.y - athlete.y - value11;
    const value15 = dx * sine + dz * cosine - value12;
    const minValue = Math.min(1, 3 / (Math.hypot(value13, value14, value15) || 1));
    startBallArc(animator, value10 + value13 * minValue, value11 + value14 * minValue, value12 + value15 * minValue, x, y, z);
    animator.gap.fill(0);
    animator.seatOf = -1;
    limitBallSpeed(animator, animator.flyV, 1);
    animator.newTrack = false;
  }
  animator.ballTag = tag;
  if (animator.round) {
    const value16 = inAction ? 28 : animator.ball.held ? 19 : 25;
    decaySpring(arcOff, animator.arcOffV, 0, value16, dt);
    decaySpring(arcOff, animator.arcOffV, 1, value16 + 4, dt);
    decaySpring(ballOff, ballOffV, 1, value16 + 4, dt);
    const cosine2 = Math.cos(arcOff[0]);
    const sine2 = Math.sin(arcOff[0]);
    const value17 = 1 + arcOff[1] / Math.max(.1, Math.hypot(x, z));
    ballOff[0] = (x * cosine2 + z * sine2) * value17 - x;
    ballOff[2] = (z * cosine2 - x * sine2) * value17 - z;
    if (Math.abs(arcOff[0]) < .01 && Math.abs(arcOff[1]) < .005) {
      animator.round = false;
      ballOff[0] = ballOff[2] = ballOffV[0] = ballOffV[2] = 0;
    }
    return;
  }
  if (dt > 1e-4) {
    if (Math.abs(ballOff[0]) + Math.abs(ballOff[1]) + Math.abs(ballOff[2]) + Math.abs(ballOffV[0]) + Math.abs(ballOffV[1]) + Math.abs(ballOffV[2]) < .001) {
      ballOff.fill(0);
      ballOffV.fill(0);
    } else {
      if (inAction) {
        followPoint(ballOff, ballOffV, ballOffsetScratch, 0, 0, 0, 0, 40, 12, 320, dt);
      } else {
        followPoint(ballOff, ballOffV, ballOffsetScratch, 0, 0, 0, 0, animator.ball.held ? 26 : 34, 8, animator.ball.held ? 105 : 150, dt);
      }
    }
  }
  const minValue2 = Math.min(1, Math.hypot(ballOff[0], ballOff[2]) / animator.across);
  animator.hump = animator.arch * 4 * minValue2 * (1 - minValue2);
}
function limitBallSpeed(animator, velocity, scale) {
  const value4 = scale * Math.min(1, 10 / (Math.hypot(velocity[0], velocity[1], velocity[2]) || 1));
  if (!animator.round) {
    for (let index16 = 0; index16 < 3; index16++) {
      animator.ballOffV[index16] = velocity[index16] * value4;
    }
  }
}
function startBallArc(animator, fromX, fromY, fromZ, toX, toY, toZ) {
  const ballOff = animator.ballOff;
  const arcOff = animator.arcOff;
  const distance = Math.hypot(fromX, fromZ);
  const distance2 = Math.hypot(toX, toZ);
  ballOff[0] = fromX - toX;
  ballOff[1] = fromY - toY;
  ballOff[2] = fromZ - toZ;
  animator.ballOffV.fill(0);
  animator.arcOffV.fill(0);
  animator.round = false;
  animator.across = Math.hypot(ballOff[0], ballOff[2]) || 1;
  animator.arch = motionClamp(.75 * (animator.across - .12), 0, .26) * motionSmoothstep(1.15, .8, Math.max(fromY, toY) / animator.solver.d.hipsY);
  if (Math.min(distance, distance2) < .16 || Math.max(fromY, toY) > animator.solver.d.H * .9) {
    return;
  }
  const value4 = toX - fromX;
  const value5 = toZ - fromZ;
  const value6 = value4 * value4 + value5 * value5 || 1;
  const value7 = motionUnit(-(fromX * value4 + fromZ * value5) / value6);
  if (!(Math.hypot(fromX + value4 * value7, fromZ + value5 * value7) > .24)) {
    arcOff[0] = signedAngle(Math.atan2(fromX, fromZ) - Math.atan2(toX, toZ));
    arcOff[1] = distance - distance2;
    animator.round = true;
  }
}
function publishBall(animator, athlete, dt, hasBall) {
  const ballRoot = animator.ballRoot;
  const sine = Math.sin(athlete.yaw);
  const cosine = Math.cos(athlete.yaw);
  const value4 = animator.t;
  const spin = animator.spin;
  const ball = animator.ball;
  const value5 = ball.palm >= 0 ? ball.palm : ball.w[1] >= ball.w[0] ? 1 : 0;
  writeQuaternion(value4, 0, 0, Math.sin(athlete.yaw / 2), 0, Math.cos(athlete.yaw / 2));
  multiplyQuaternion(value4, 4, value4, 0, animator.solver.hand[value5].q, 0);
  if (hasBall) {
    const value6 = athlete.x + ballRoot[0] * cosine + ballRoot[2] * sine;
    const value7 = athlete.y + ballRoot[1];
    const value8 = athlete.z - ballRoot[0] * sine + ballRoot[2] * cosine;
    if (ball.tip) {
      writeQuaternion(value4, 8, 0, Math.sin(dt * 11), 0, Math.cos(dt * 11));
      multiplyQuaternion(spin, 0, value4, 8, spin, 0);
    } else if (ball.roll >= 0) {
      const value9 = value6 - animator.ballPos.x - animator.vx * dt;
      const value10 = value8 - animator.ballPos.z - animator.vz * dt;
      const distance = Math.hypot(value9, value10);
      const ratio = Math.min(distance / ballRadius, .7) / 2;
      if (distance > 1e-5) {
        writeQuaternion(value4, 8, value10 / distance * Math.sin(ratio), 0, -value9 / distance * Math.sin(ratio), Math.cos(ratio));
        multiplyQuaternion(spin, 0, value4, 8, spin, 0);
      }
    } else if (ball.held) {
      const palmWorld = animator.palmWorld;
      writeQuaternion(value4, 8, -palmWorld[0], -palmWorld[1], -palmWorld[2], palmWorld[3]);
      multiplyQuaternion(value4, 12, value4, 4, value4, 8);
      if (!animator.fresh && animator.last.ball) {
        multiplyQuaternion(spin, 0, value4, 12, spin, 0);
      }
    } else {
      const value11 = -dt * 8.5 * .5;
      const sine2 = Math.sin(value11);
      writeQuaternion(value4, 8, cosine * sine2, 0, -sine * sine2, Math.cos(value11));
      multiplyQuaternion(spin, 0, value4, 8, spin, 0);
    }
    normalizeQuaternion(spin, 0);
    animator.ballPos.set(value6, value7, value8);
    animator.ballQuat.set(spin[0], spin[1], spin[2], spin[3]);
  }
  copyQuaternion(animator.palmWorld, 0, value4, 4);
}

export { aimAtBoard, aimBall, blendBallPath, publishBall }
