// Athlete animation — hands. See issues 071.

import { approachDirection, copyQuaternion, dampingFactor, decaySpring, fingerCurl, followPoint, leftArm, motionClamp, motionLerp, motionSmoothstep, motionUnit, multiplyQuaternion, rightArm, signedAngle, smoothMax, writeQuaternion } from '../motion/decoder.js'
import { blendBallPath } from './ball.js'
import { athleteActions, ballRadius, courtDimensions, matchPhases } from '../catalog/rules.js'
import { carryStiffness, handCarrying, handFree, handLead, handOnBall, handOnRim, handReaching, releaseSprings } from './parameters.js'
import { rimGrip } from './rim.js'
import { handOnHip } from './rest.js'
import { smoothPoseVector } from './inertia.js'

function poseHands(animator, athlete, context, dt, move, time, mirror, hasBall, floorY, reset) {
  const solver = animator.solver;
  const ball = animator.ball;
  const pose = animator.fin;
  const temp = animator.t;
  const ring = animator.ring;
  const offset = animator.ballOff;
  const palm = ball.palm;
  const inPalm = palm >= 0 && !ball.tip;
  animator.hop = false;
  if (!animator.fresh) {
    rotateTargets(animator, signedAngle(athlete.yaw - animator.last.yaw));
  }
  if (animator.fresh) {
    animator.aim.fill(0);
    animator.aimV.fill(0);
  }
  let ballX = ball.x;
  let ballY = ball.y;
  let ballZ = ball.z;
  let together = 0;
  const midpoint = animator.mid;
  midpoint.fill(0);
  if (hasBall) {
    if (inPalm) {
      if (ball.help) {
        const meant = solver.meant;
        const value4 = palm * 3;
        const value5 = 3 - value4;
        if (Math.abs(ball.n[value5]) + Math.abs(ball.n[value5 + 1]) + Math.abs(ball.n[value5 + 2]) < .001) {
          together = solver.together();
        }
        const value6 = together * .5 * (1 - ring.pull);
        for (let index16 = 0; index16 < 3; index16++) {
          midpoint[index16] = (meant[value5 + index16] - meant[value4 + index16]) * value6;
        }
      }
      if (ring.pull > 0) {
        solver.strike(palm, ring.bx, ring.by, ring.bz, animator.rn, animator.rf, palm * 3, ring.pull);
      }
      solver.ballInPalm(palm, temp);
      ballX = temp[0] + midpoint[0];
      ballY = temp[1] + midpoint[1];
      ballZ = temp[2] + midpoint[2];
    }
    if (inPalm) {
      rotateArmOffset(animator, palm, ball.tag);
    } else {
      animator.armTag = 0;
    }
    if (ball.roll < 0 && !ball.tip) {
      blendBallPath(animator, athlete, context, dt, ball.tag, ballX, ballY, ballZ, reset, !!move);
      if (ball.held) {
        ballY += animator.hump;
      }
      const value7 = ball.held ? 1 : 1 - motionSmoothstep(0, .6, ball.flight) * (1 - motionSmoothstep(ballRadius, ballRadius + .5, ballY));
      const value8 = motionClamp(4 / Math.max(.01, Math.abs(offset[1])), 4, 40) * dt;
      animator.floats = animator.fresh || !animator.last.ball || animator.hop ? 1 : motionClamp(value7, animator.floats - value8, animator.floats + value8);
      ballX += offset[0];
      ballY += offset[1] * animator.floats;
      ballZ += offset[2];
      const ballX2 = ballX;
      const ballY2 = ballY;
      const ballZ2 = ballZ;
      temp[0] = ballX;
      temp[1] = ballY;
      temp[2] = ballZ;
      if (!ball.held) {
        animator.jostle.ball(temp, ballRadius);
      }
      solver.clear(temp, 0, ballRadius, true);
      avoidBody(animator, athlete, ballRadius, true);
      const value9 = easeOffset(animator, 0, temp[0] - ballX2, temp[1] - ballY2, temp[2] - ballZ2, dt, !animator.last.ball);
      ballX = ballX2 + value9[0];
      ballY = Math.max(ballY2 + value9[1], floorY + ballRadius);
      ballZ = ballZ2 + value9[2];
      value9[1] = ballY - ballY2;
    }
  }
  for (let index17 = 0; index17 < 2; index17++) {
    const point = solver.hand[index17];
    const value10 = index17 * 3;
    let handFree2 = handFree;
    if (hasBall && inPalm && palm === index17) {
      const aside = animator.aside;
      point.x += offset[0] + aside[0] + midpoint[0];
      point.y += offset[1] + animator.hump + aside[1] + midpoint[1];
      point.z += offset[2] + aside[2] + midpoint[2];
      handFree2 = handCarrying;
    } else if (hasBall && inPalm && ball.help) {
      const value11 = ring.hands === 2 && ring.pull > 0;
      const ballOffV = animator.ballOffV;
      const distance = Math.hypot(ballOffV[0], ballOffV[1], ballOffV[2]);
      const distance2 = Math.hypot(offset[0], offset[1], offset[2]);
      const value12 = animator.round || distance < .05 ? 0 : Math.min(handLead.ahead, .8 * distance2 / distance);
      const value13 = ballX + ballOffV[0] * value12;
      const value14 = ballY + ballOffV[1] * value12;
      const value15 = ballZ + ballOffV[2] * value12;
      if (together > 0) {
        solver.save(index17, 0);
        if (value11) {
          solver.strike(index17, ring.bx, ring.by, ring.bz, animator.rn, animator.rf, value10, ring.pull);
        }
        solver.ballInPalm(index17, temp);
        point.x += value13 - temp[0];
        point.y += value14 - temp[1];
        point.z += value15 - temp[2];
      }
      if (together < 1) {
        if (together > 0) {
          solver.save(index17, 1);
          solver.load(index17, 0, 1);
        }
        solver.assist(palm, value13, value14, value15, ball.n, value10);
        if (value11) {
          solver.strike(index17, ballX, ballY, ballZ, animator.rn, animator.rf, value10, ring.pull);
        }
        if (together > 0) {
          solver.load(index17, 1, together);
        }
      }
      handFree2 = handOnBall;
    } else if (hasBall && !inPalm && ball.w[index17] > .001) {
      if (ball.held) {
        solver.grip(index17, ballX, ballY, ballZ, ball.n, ball.f, value10, ball.w[index17], .75);
      } else {
        const value16 = 1 - motionSmoothstep(0, .8, ball.flight);
        const value17 = ball.hx[index17] + offset[0] * value16;
        const value18 = ball.hy[index17] + offset[1] * value16;
        const value19 = ball.hz[index17] + offset[2] * value16;
        const value20 = value10 + 3;
        temp[0] = value17;
        temp[1] = value18;
        temp[2] = value19;
        solver.clear(temp, 0, ballRadius, true);
        const value21 = easeOffset(animator, index17 + 1, temp[0] - value17, temp[1] - value18, temp[2] - value19, dt, false);
        solver.grip(index17, value17 + value21[value20], value18 + value21[value20 + 1], value19 + value21[value20 + 2], ball.n, ball.f, value10, ball.w[index17], .75);
      }
      handFree2 = handOnBall;
    } else if (ring.on[index17] > .001) {
      rimGrip(animator, index17, temp);
      solver.hook(index17, temp[0], temp[1], temp[2], ring.ux, ring.uz, ring.on[index17]);
      const value22 = (index17 ? rightArm : leftArm) + fingerCurl;
      pose[value22] = motionLerp(pose[value22], 82, ring.on[index17] * motionSmoothstep(move.rim.contact - .02, move.rim.contact + .08, time));
      handFree2 = handOnRim;
    } else {
      if (reachTarget(animator, athlete, context, dt, move, time, mirror, hasBall, index17)) {
        handFree2 = handReaching;
      } else {
        if (move?.touch) {
          sampleTouch(animator, move.touch, time, mirror, index17);
        }
      }
    }
    if (handFree2 !== handReaching) {
      animator.aim[index17 * 4 + 3] = 0;
      animator.aimV.fill(0, index17 * 4, index17 * 4 + 4);
    }
    const value23 = animator.rest[index17];
    const matches = animator.def.hand === "L";
    const value24 = move || hasBall ? 0 : handOnHip(animator.m, animator.style, matches ? 1 - index17 : index17, value23);
    value23.w += (value24 - value23.w) * dampingFactor(9, dt);
    if (handFree2 === handFree && value23.w > .002) {
      solver.lay(index17, value23.spot, 0, matches, value23.w);
    }
    transitionHand(animator, index17, handFree2, dt, reset || move !== animator.last.move || animator.hop && handFree2 === handOnBall && !ball.held, releaseSprings[athlete.act]?.[3] ?? 32);
    if (handFree2 === handCarrying) {
      solver.ballInPalm(index17, temp);
      const value25 = temp[0];
      const value26 = temp[1];
      const value27 = temp[2];
      solver.clear(temp, 0, ballRadius, true);
      point.x += temp[0] - value25;
      point.y += temp[1] - value26;
      point.z += temp[2] - value27;
    }
    if (animator.loose[index17] = handFree2 === handFree || handFree2 === handReaching) {
      const value28 = point.x;
      const value29 = point.y;
      const value30 = point.z;
      if (handFree2 === handFree) {
        solver.clearHand(index17);
      }
      animator.jostle.hand(index17);
      const value31 = easeOffset(animator, index17 + 1, point.x - value28, point.y - value29, point.z - value30, dt, false);
      const value32 = value10 + 3;
      point.x = value28 + value31[value32];
      point.y = value29 + value31[value32 + 1];
      point.z = value30 + value31[value32 + 2];
    } else {
      if (handFree2 !== handOnBall || ball.held) {
        easeOffset(animator, index17 + 1, 0, 0, 0, dt, false);
      }
    }
    if (handFree2 === handFree || handFree2 === handCarrying || handFree2 === handReaching) {
      temp[0] = point.x;
      temp[1] = point.y;
      temp[2] = point.z;
      avoidBody(animator, athlete, .07, false);
      point.x = temp[0];
      point.y = temp[1];
      point.z = temp[2];
    }
    point.y = Math.max(point.y, floorY + .045);
  }
  const primary = animator.holds = palm >= 0 ? palm : hasBall && ball.held && animator.last.ball && !animator.fresh && ball.w[0] > .98 && ball.w[1] > .98 ? animator.holds : ball.w[1] >= ball.w[0] ? 1 : 0;
  for (let index18 = 0; index18 < 2; index18++) {
    const value33 = index18 ? 1 - primary : primary;
    if (index18 && hasBall && ball.held && ball.roll < 0 && !ball.tip && !move?.rim) {
      const gap = animator.gap;
      const value34 = ball.w[value33] * (1 - animator.unsettled[value33]);
      const point2 = solver.hand[value33];
      point2.x += gap[0] * value34;
      point2.y += gap[1] * value34;
      point2.z += gap[2] * value34;
    }
    followHand(animator, value33, dt, move ? move.rim ? motionLerp(carryStiffness, 420, motionSmoothstep(.08, .26, athlete.actT)) : releaseSprings[athlete.act]?.[2] ?? 140 : 100, Math.max(ring.on[value33], hasBall && ball.held ? ring.pull : 0), hasBall ? ball.held && ball.palm === value33 ? 1 : ball.w[value33] : 0, index18 > 0 && hasBall && ball.held && ball.roll < 0 && !ball.tip && ball.w[value33] > .5 && (athlete.act === athleteActions.Catch || athlete.act === athleteActions.Pickup || athlete.act === athleteActions.Block));
    animator.jostle.keepOut(value33, animator.loose[value33], dt, animator.fresh);
    if (animator.loose[value33]) {
      const point3 = solver.hand[value33];
      temp[0] = point3.x;
      temp[1] = point3.y;
      temp[2] = point3.z;
      avoidBody(animator, athlete, .07, false);
      point3.x = temp[0];
      point3.y = temp[1];
      point3.z = temp[2];
    }
    solver.armSolve(value33, pose, animator.loose[value33] ? 1 : 0, move ? 1.4 : 1);
    if (!hasBall || index18 || ball.roll >= 0 || ball.tip) {
      continue;
    }
    solver.ballInPalm(value33, temp);
    const gap2 = animator.gap;
    if (ball.held && (inPalm || ball.w[value33] > .98)) {
      const value35 = settleGrip(animator, value33, Math.hypot(temp[0] - ballX, temp[1] - ballY, temp[2] - ballZ), dt, move?.release !== undefined || athlete.act === athleteActions.Catch ? .15 : .26);
      gap2[0] = (temp[0] - ballX) * value35;
      gap2[1] = (temp[1] - ballY) * value35;
      gap2[2] = (temp[2] - ballZ) * value35;
      ballX += gap2[0];
      ballY += gap2[1];
      ballZ += gap2[2];
    } else if (!ball.held) {
      animator.seatOf = -1;
      const value36 = Math.exp(-6 * dt);
      gap2[0] *= value36;
      gap2[1] *= value36;
      gap2[2] *= value36;
      const value37 = 1 - motionSmoothstep(0, 1, ball.flight);
      ballX += gap2[0] * value37;
      ballY += gap2[1] * value37;
      ballZ += gap2[2] * value37;
    }
  }
  if (hasBall) {
    if (ball.roll >= 0 || ball.tip) {
      if (ball.tip) {
        solver.onFingertip(palm, ballRadius, temp);
      } else {
        solver.onArms(ball.roll, ballRadius, temp);
      }
      animator.aside.fill(0, 0, 3);
      animator.asideV.fill(0, 0, 3);
      animator.asideWas.fill(0, 0, 3);
      blendBallPath(animator, athlete, context, dt, ball.tag, temp[0], temp[1], temp[2], reset, !!move);
      ballX = temp[0] + offset[0];
      ballY = temp[1] + offset[1];
      ballZ = temp[2] + offset[2];
      animator.gap.fill(0);
    }
    const ballRoot = animator.ballRoot;
    const ballV = animator.ballV;
    ballY = Math.max(ballY, floorY + ballRadius);
    if (dt > 1e-4) {
      const value38 = animator.last.ball && !animator.fresh ? 1 / dt : 0;
      ballV[0] = (ballX - ballRoot[0]) * value38;
      ballV[1] = (ballY - ballRoot[1]) * value38;
      ballV[2] = (ballZ - ballRoot[2]) * value38;
    }
    ballRoot[0] = ballX;
    ballRoot[1] = ballY;
    ballRoot[2] = ballZ;
  }
  for (let index19 = 0; index19 < 2; index19++) {
    const point4 = solver.hand[index19];
    const value39 = index19 * 3;
    const handPos = animator.handPos;
    const handVel = animator.handVel;
    if (dt > 1e-4) {
      const value40 = animator.fresh ? 0 : 1 / dt;
      const value41 = 9;
      handVel[value39] = motionClamp((point4.x - handPos[value39]) * value40, -value41, value41);
      handVel[value39 + 1] = motionClamp((point4.y - handPos[value39 + 1]) * value40, -value41, value41);
      handVel[value39 + 2] = motionClamp((point4.z - handPos[value39 + 2]) * value40, -value41, value41);
    }
    handPos[value39] = point4.x;
    handPos[value39 + 1] = point4.y;
    handPos[value39 + 2] = point4.z;
    copyQuaternion(animator.handRot, index19 * 4, point4.q, 0);
  }
}
function settleGrip(animator, hand, gap, dt, duration) {
  if (animator.fresh || animator.seatOf !== hand) {
    animator.seatOf = hand;
    animator.seatAge = 0;
    animator.seated = animator.fresh ? 1 : 0;
  } else {
    animator.seatAge += dt;
  }
  animator.seated = Math.max(animator.seated, motionSmoothstep(.3, .03, gap));
  return 1 - (1 - animator.seated) * (1 - motionSmoothstep(.04, duration, animator.seatAge));
}
function followHand(animator, hand, dt, response, pull, weight, rolling = false) {
  const target = animator.solver.hand[hand];
  const arms = animator.arms;
  const base = hand * 12;
  if (animator.fresh) {
    animator.armsSeen[hand] = 0;
  }
  if (dt > 1e-4) {
    if (animator.armsSeen[hand] < 2) {
      const value4 = animator.armsSeen[hand] ? 1 / dt : 0;
      arms[base + 3] = (target.x - arms[base]) * value4;
      arms[base + 4] = (target.y - arms[base + 1]) * value4;
      arms[base + 5] = (target.z - arms[base + 2]) * value4;
      arms[base] = target.x;
      arms[base + 1] = target.y;
      arms[base + 2] = target.z;
      arms.fill(0, base + 6, base + 12);
      animator.armsSeen[hand]++;
    } else {
      const value5 = (rolling ? 1 : weight) * motionSmoothstep(rolling ? handLead.from : .12, rolling ? handLead.to : .45, Math.sqrt(arms[base + 6] * arms[base + 6] + arms[base + 7] * arms[base + 7] + arms[base + 8] * arms[base + 8]));
      smoothPoseVector(arms, base, target.x, target.y, target.z, motionLerp(response, Math.max(response, rolling ? handLead.push : 220), value5), motionLerp(response > 300 ? 34 : response > 120 ? 24 : 19, 30, value5), dt);
    }
  }
  const rimDamping = motionSmoothstep(.05, .95, pull);
  if (rimDamping > 0) {
    const value6 = Math.exp(-90 * dt * rimDamping / (1.02 - rimDamping));
    for (let index16 = base + 6; index16 < base + 12; index16++) {
      arms[index16] *= value6;
    }
  }
  target.x += arms[base + 6];
  target.y += arms[base + 7];
  target.z += arms[base + 8];
}
function rotateTargets(animator, deltaYaw) {
  if (deltaYaw === 0) {
    return;
  }
  const cosYaw = Math.cos(deltaYaw);
  const sinYaw = Math.sin(deltaYaw);
  const temp = animator.t;
  for (const [item26, item27, item28] of animator.turning) {
    for (let index16 = 0; index16 < item28; index16++) {
      const value4 = index16 * item27;
      const value5 = item26[value4];
      const value6 = item26[value4 + 2];
      item26[value4] = value5 * cosYaw - value6 * sinYaw;
      item26[value4 + 2] = value5 * sinYaw + value6 * cosYaw;
    }
  }
  writeQuaternion(temp, 0, 0, -Math.sin(deltaYaw / 2), 0, Math.cos(deltaYaw / 2));
  for (let index17 = 0; index17 < 2; index17++) {
    multiplyQuaternion(temp, 4, temp, 0, animator.handRot, index17 * 4);
    copyQuaternion(animator.handRot, index17 * 4, temp, 4);
  }
}
function avoidBody(animator, athlete, radius, active) {
  const point = animator.t;
  const side = athlete.x < 0 ? -1 : 1;
  if (athlete.x * side < courtDimensions.hoopX - 2.6) {
    return;
  }
  const sinYaw = Math.sin(athlete.yaw);
  const cosYaw = Math.cos(athlete.yaw);
  let worldX = athlete.x + point[0] * cosYaw + point[2] * sinYaw;
  let worldY = athlete.y + point[1];
  let worldZ = athlete.z - point[0] * sinYaw + point[2] * cosYaw;
  if (worldY < courtDimensions.boardY0 - .6) {
    return;
  }
  if (active) {
    const value4 = worldX - side * courtDimensions.hoopX;
    const value5 = Math.hypot(value4, worldZ) || 1e-4;
    const value6 = value5 - courtDimensions.rimR;
    const value7 = worldY - courtDimensions.rimY;
    const distance = Math.hypot(value6, value7);
    const value8 = radius + courtDimensions.rimTube + .008;
    if (distance < value8 + .04) {
      const value9 = smoothMax(distance, value8, .04) / Math.max(distance, .02) - 1;
      worldX += value4 / value5 * value6 * value9;
      worldZ += worldZ / value5 * value6 * value9;
      worldY += value7 * value9;
    }
  }
  const overlap = worldX * side + radius + .01 - courtDimensions.boardX;
  if (overlap > 0 && athlete.x * side < courtDimensions.boardX) {
    const value10 = (1 - motionSmoothstep(courtDimensions.boardHalfW, courtDimensions.boardHalfW + radius, Math.abs(worldZ))) * motionSmoothstep(courtDimensions.boardY0 - radius, courtDimensions.boardY0, worldY) * (1 - motionSmoothstep(courtDimensions.boardY1, courtDimensions.boardY1 + radius, worldY));
    worldX -= overlap * value10 * side;
  }
  const dx = worldX - athlete.x;
  const dz = worldZ - athlete.z;
  point[0] = dx * cosYaw - dz * sinYaw;
  point[1] = worldY - athlete.y;
  point[2] = dx * sinYaw + dz * cosYaw;
}
function rotateArmOffset(animator, palm, tag) {
  const {
    solver,
    armWas: previous
  } = animator;
  const shoulder = solver.shoulder(palm);
  const joints = solver.P;
  const target = solver.hand[palm];
  const dx = target.x - joints[shoulder];
  const dy = target.y - joints[shoulder + 1];
  const dz = target.z - joints[shoulder + 2];
  if (tag === animator.armTag && !animator.fresh && !animator.round) {
    const magnitude = Math.sqrt((previous[0] * previous[0] + previous[1] * previous[1] + previous[2] * previous[2]) * (dx * dx + dy * dy + dz * dz));
    const value4 = magnitude > 1e-4 ? (previous[0] * dx + previous[1] * dy + previous[2] * dz) / magnitude : 1;
    if (value4 > -.5 && value4 < .999999) {
      const ratio = (previous[1] * dz - previous[2] * dy) / magnitude;
      const ratio2 = (previous[2] * dx - previous[0] * dz) / magnitude;
      const ratio3 = (previous[0] * dy - previous[1] * dx) / magnitude;
      for (const item26 of [animator.ballOff, animator.ballOffV]) {
        const ratio4 = (ratio * item26[0] + ratio2 * item26[1] + ratio3 * item26[2]) / (1 + value4);
        const value5 = item26[0];
        const value6 = item26[1];
        const value7 = item26[2];
        item26[0] = value5 * value4 + ratio2 * value7 - ratio3 * value6 + ratio * ratio4;
        item26[1] = value6 * value4 + ratio3 * value5 - ratio * value7 + ratio2 * ratio4;
        item26[2] = value7 * value4 + ratio * value6 - ratio2 * value5 + ratio3 * ratio4;
      }
    }
  }
  previous[0] = dx;
  previous[1] = dy;
  previous[2] = dz;
  animator.armTag = tag;
}
function easeOffset(animator, index16, dx, dy, dz, dt, reset) {
  const offset = animator.aside;
  const velocity = animator.asideV;
  const previous = animator.asideWas;
  const base = index16 * 3;
  if (animator.fresh || reset) {
    offset[base] = previous[base] = dx;
    offset[base + 1] = previous[base + 1] = dy;
    offset[base + 2] = previous[base + 2] = dz;
    velocity[base] = velocity[base + 1] = velocity[base + 2] = 0;
  } else {
    if (dt > 1e-4) {
      if (dx === 0 && dy === 0 && dz === 0 && Math.abs(offset[base]) + Math.abs(offset[base + 1]) + Math.abs(offset[base + 2]) + Math.abs(velocity[base]) + Math.abs(velocity[base + 1]) + Math.abs(velocity[base + 2]) < .001) {
        offset[base] = offset[base + 1] = offset[base + 2] = velocity[base] = velocity[base + 1] = velocity[base + 2] = previous[base] = previous[base + 1] = previous[base + 2] = 0;
      } else {
        followPoint(offset, velocity, previous, base, dx, dy, dz, 38, 8, 130, dt);
      }
    }
  }
  return offset;
}
function reachTarget(animator, athlete, context, dt, move, time, mirror, hasBall, hand) {
  const aim = animator.aim;
  const base = hand * 4;
  const solver = animator.solver;
  const joints = solver.P;
  const shoulder = solver.shoulder(hand);
  let dx = 0;
  let dy = 0;
  let dz = 0;
  let weight = 0;
  if (move) {
    if (move.reach) {
      for (const item26 of move.reach) {
        if ((mirror ? 1 - item26.k : item26.k) !== hand || time < item26.from || time > item26.to || item26.at === "ball" && context.phase !== matchPhases.Live) {
          continue;
        }
        const sine = Math.sin(athlete.yaw);
        const cosine = Math.cos(athlete.yaw);
        let result2;
        let result3;
        let result4;
        let result5 = 0;
        if (item26.at === "ball") {
          result2 = context.ball.x - athlete.x;
          result3 = context.ball.y - athlete.y;
          result4 = context.ball.z - athlete.z;
        } else if (item26.at === "life") {
          const point = animator.life.meet;
          result2 = point.x - athlete.x;
          result3 = point.y - athlete.y;
          result4 = point.z - athlete.z;
        } else {
          const dx2 = context.opp.x - athlete.x;
          const dz2 = context.opp.z - athlete.z;
          const value4 = Math.hypot(dx2, dz2) || 1;
          const ratio = Math.max(.2, value4 - .17) / value4;
          result2 = dx2 * ratio;
          result3 = solver.d.shoulderY * .94;
          result4 = dz2 * ratio;
          result5 = hand ? -.13 : .13;
        }
        const value5 = result2 * sine + result4 * cosine;
        const value6 = result2 * cosine - result4 * sine + result5 - joints[shoulder];
        const value7 = result3 - joints[shoulder + 1];
        const value8 = value5 - joints[shoulder + 2];
        const value9 = Math.hypot(value6, value7, value8) || 1;
        weight = motionSmoothstep(2.1, 1.1, value9 / (solver.armLen + solver.d.palm)) * motionSmoothstep(-.1, .25, value5) * item26.w;
        const ratio2 = motionClamp(value9 - solver.d.palm - solver.d.fingers * .55, solver.armLen * .42, solver.armLen) / value9;
        dx = value6 * ratio2;
        dy = value7 * ratio2;
        dz = value8 * ratio2;
        break;
      }
    }
  } else {
    const point2 = animator.at;
    const mir = animator.last.mir;
    weight = hasBall ? 0 : animator.guard.seek(mir ? 1 - hand : hand, animator.m, point2);
    if (weight > 0) {
      const value10 = (mir ? -point2.x : point2.x) - joints[shoulder];
      const value11 = point2.y - joints[shoulder + 1];
      const value12 = point2.z - joints[shoulder + 2];
      const value13 = Math.hypot(value10, value11, value12) || 1;
      weight *= motionSmoothstep(2.1, 1.1, value13 / (solver.armLen + solver.d.palm)) * motionSmoothstep(-.1, .25, point2.z);
      const ratio3 = motionClamp(value13 - solver.d.palm - solver.d.fingers * .55, solver.armLen * .42, solver.armLen) / value13;
      dx = value10 * ratio3;
      dy = value11 * ratio3;
      dz = value12 * ratio3;
    }
  }
  if (weight > .01) {
    if (aim[base + 3] > .03) {
      swingArm(animator, base, dx, dy, dz, move ? 190 : 85, dt);
    } else {
      aim[base] = dx;
      aim[base + 1] = dy;
      aim[base + 2] = dz;
      animator.aimV[base] = animator.aimV[base + 1] = animator.aimV[base + 2] = 0;
    }
  } else if (aim[base + 3] < .004) {
    return false;
  }
  aim[base + 3] -= weight;
  decaySpring(aim, animator.aimV, base + 3, weight < .01 ? 15 : move ? 46 : 26, dt);
  aim[base + 3] = motionUnit(aim[base + 3] + weight);
  solver.reach(hand, aim[base], aim[base + 1], aim[base + 2], aim[base + 3]);
  return true;
}
function swingArm(animator, offset, x, y, z, stiffness, dt) {
  const aim = animator.aim;
  const velocity = animator.aimV;
  const temp = animator.t;
  const radius = Math.hypot(aim[offset], aim[offset + 1], aim[offset + 2]) || .001;
  const targetRadius2 = Math.hypot(x, y, z) || .001;
  const cosine = motionClamp((aim[offset] * x + aim[offset + 1] * y + aim[offset + 2] * z) / (radius * targetRadius2), -1, 1);
  const arc = Math.acos(cosine) * radius;
  const distance = arc + Math.abs(targetRadius2 - radius);
  if (dt < 1e-4) {
    return;
  }
  const step = Math.min(11, distance * 20, Math.sqrt(1.3 * stiffness * distance)) * dt;
  const fraction = distance > 1e-5 ? step / distance : 0;
  temp[0] = aim[offset];
  temp[1] = aim[offset + 1];
  temp[2] = aim[offset + 2];
  approachDirection(temp, 0, x, y, z, arc * fraction / radius, Math.abs(targetRadius2 - radius) * fraction);
  let dvX = (temp[0] - aim[offset]) / dt - velocity[offset];
  let dvY = (temp[1] - aim[offset + 1]) / dt - velocity[offset + 1];
  let dvZ = (temp[2] - aim[offset + 2]) / dt - velocity[offset + 2];
  const magnitude = Math.hypot(dvX, dvY, dvZ);
  const limit = stiffness * dt;
  const scale = magnitude > limit ? limit / magnitude : 1;
  dvX *= scale;
  dvY *= scale;
  dvZ *= scale;
  velocity[offset] += dvX;
  velocity[offset + 1] += dvY;
  velocity[offset + 2] += dvZ;
  aim[offset] += velocity[offset] * dt;
  aim[offset + 1] += velocity[offset + 1] * dt;
  aim[offset + 2] += velocity[offset + 2] * dt;
}
function sampleTouch(animator, touch, time, mirror, hand) {
  for (const item26 of touch) {
    if ((mirror ? 1 - item26.k : item26.k) !== hand) {
      continue;
    }
    const value4 = motionSmoothstep(item26.from - (item26.ease ?? .12), item26.from, time) * (1 - motionSmoothstep(item26.to, item26.to + .13, time));
    if (value4 > 0) {
      animator.solver.lay(hand, item26, motionUnit((time - item26.from) / (item26.to - item26.from)), mirror, value4);
    }
  }
}
function transitionHand(animator, hand, job, dt, changed, rate) {
  const target = animator.solver.hand[hand];
  const posBase = hand * 3;
  const rotBase = hand * 4;
  const positions2 = animator.handPos;
  const velocities = animator.handVel;
  const rotations2 = animator.handRot;
  if (animator.fresh) {
    animator.job[hand] = job;
    animator.handAge[hand] = 1;
    animator.unsettled[hand] = 0;
    return;
  }
  if (job !== animator.job[hand] || changed) {
    animator.job[hand] = job;
    const value4 = Math.abs(rotations2[rotBase] * target.q[0] + rotations2[rotBase + 1] * target.q[1] + rotations2[rotBase + 2] * target.q[2] + rotations2[rotBase + 3] * target.q[3]);
    if (Math.hypot(positions2[posBase] - target.x, positions2[posBase + 1] - target.y, positions2[posBase + 2] - target.z) > .035 || value4 < .985) {
      const value5 = job === handOnBall || job === handCarrying ? .35 : 1;
      animator.solver.keep(hand, positions2[posBase], positions2[posBase + 1], positions2[posBase + 2], rotations2, rotBase, velocities[posBase] * value5, velocities[posBase + 1] * value5, velocities[posBase + 2] * value5);
      animator.handAge[hand] = 0;
      animator.handRate[hand] = job === handOnBall && animator.ball.help ? motionLerp(Math.max(rate, handLead.rate), .8 * handLead.rate, motionSmoothstep(.25, .65, Math.hypot(positions2[posBase] - target.x, positions2[posBase + 1] - target.y, positions2[posBase + 2] - target.z))) : rate;
    }
  }
  const age = animator.handAge[hand] += dt;
  const scaledAge = age * animator.handRate[hand];
  const weight = (1 + scaledAge) * Math.exp(-scaledAge);
  if (weight > .002) {
    animator.solver.recall(hand, age, weight);
  }
  animator.unsettled[hand] = weight;
}

export { poseHands }
