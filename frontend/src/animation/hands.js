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
  const point = animator.ball;
  const fin = animator.fin;
  const value4 = animator.t;
  const ring = animator.ring;
  const ballOff = animator.ballOff;
  const palm = point.palm;
  const value5 = palm >= 0 && !point.tip;
  animator.hop = false;
  if (!animator.fresh) {
    rotateTargets(animator, signedAngle(athlete.yaw - animator.last.yaw));
  }
  if (animator.fresh) {
    animator.aim.fill(0);
    animator.aimV.fill(0);
  }
  let result2 = point.x;
  let result3 = point.y;
  let result4 = point.z;
  let result5 = 0;
  const mid = animator.mid;
  mid.fill(0);
  if (hasBall) {
    if (value5) {
      if (point.help) {
        const meant = solver.meant;
        const value6 = palm * 3;
        const value7 = 3 - value6;
        if (Math.abs(point.n[value7]) + Math.abs(point.n[value7 + 1]) + Math.abs(point.n[value7 + 2]) < .001) {
          result5 = solver.together();
        }
        const value8 = result5 * .5 * (1 - ring.pull);
        for (let index16 = 0; index16 < 3; index16++) {
          mid[index16] = (meant[value7 + index16] - meant[value6 + index16]) * value8;
        }
      }
      if (ring.pull > 0) {
        solver.strike(palm, ring.bx, ring.by, ring.bz, animator.rn, animator.rf, palm * 3, ring.pull);
      }
      solver.ballInPalm(palm, value4);
      result2 = value4[0] + mid[0];
      result3 = value4[1] + mid[1];
      result4 = value4[2] + mid[2];
    }
    if (value5) {
      rotateArmOffset(animator, palm, point.tag);
    } else {
      animator.armTag = 0;
    }
    if (point.roll < 0 && !point.tip) {
      blendBallPath(animator, athlete, context, dt, point.tag, result2, result3, result4, reset, !!move);
      if (point.held) {
        result3 += animator.hump;
      }
      const value9 = point.held ? 1 : 1 - motionSmoothstep(0, .6, point.flight) * (1 - motionSmoothstep(ballRadius, ballRadius + .5, result3));
      const value10 = motionClamp(4 / Math.max(.01, Math.abs(ballOff[1])), 4, 40) * dt;
      animator.floats = animator.fresh || !animator.last.ball || animator.hop ? 1 : motionClamp(value9, animator.floats - value10, animator.floats + value10);
      result2 += ballOff[0];
      result3 += ballOff[1] * animator.floats;
      result4 += ballOff[2];
      const result22 = result2;
      const result32 = result3;
      const result42 = result4;
      value4[0] = result2;
      value4[1] = result3;
      value4[2] = result4;
      if (!point.held) {
        animator.jostle.ball(value4, ballRadius);
      }
      solver.clear(value4, 0, ballRadius, true);
      avoidBody(animator, athlete, ballRadius, true);
      const value11 = easeOffset(animator, 0, value4[0] - result22, value4[1] - result32, value4[2] - result42, dt, !animator.last.ball);
      result2 = result22 + value11[0];
      result3 = Math.max(result32 + value11[1], floorY + ballRadius);
      result4 = result42 + value11[2];
      value11[1] = result3 - result32;
    }
  }
  for (let index17 = 0; index17 < 2; index17++) {
    const point2 = solver.hand[index17];
    const value12 = index17 * 3;
    let handFree2 = handFree;
    if (hasBall && value5 && palm === index17) {
      const aside = animator.aside;
      point2.x += ballOff[0] + aside[0] + mid[0];
      point2.y += ballOff[1] + animator.hump + aside[1] + mid[1];
      point2.z += ballOff[2] + aside[2] + mid[2];
      handFree2 = handCarrying;
    } else if (hasBall && value5 && point.help) {
      const value13 = ring.hands === 2 && ring.pull > 0;
      const ballOffV = animator.ballOffV;
      const distance = Math.hypot(ballOffV[0], ballOffV[1], ballOffV[2]);
      const distance2 = Math.hypot(ballOff[0], ballOff[1], ballOff[2]);
      const value14 = animator.round || distance < .05 ? 0 : Math.min(handLead.ahead, .8 * distance2 / distance);
      const value15 = result2 + ballOffV[0] * value14;
      const value16 = result3 + ballOffV[1] * value14;
      const value17 = result4 + ballOffV[2] * value14;
      if (result5 > 0) {
        solver.save(index17, 0);
        if (value13) {
          solver.strike(index17, ring.bx, ring.by, ring.bz, animator.rn, animator.rf, value12, ring.pull);
        }
        solver.ballInPalm(index17, value4);
        point2.x += value15 - value4[0];
        point2.y += value16 - value4[1];
        point2.z += value17 - value4[2];
      }
      if (result5 < 1) {
        if (result5 > 0) {
          solver.save(index17, 1);
          solver.load(index17, 0, 1);
        }
        solver.assist(palm, value15, value16, value17, point.n, value12);
        if (value13) {
          solver.strike(index17, result2, result3, result4, animator.rn, animator.rf, value12, ring.pull);
        }
        if (result5 > 0) {
          solver.load(index17, 1, result5);
        }
      }
      handFree2 = handOnBall;
    } else if (hasBall && !value5 && point.w[index17] > .001) {
      if (point.held) {
        solver.grip(index17, result2, result3, result4, point.n, point.f, value12, point.w[index17], .75);
      } else {
        const value18 = 1 - motionSmoothstep(0, .8, point.flight);
        const value19 = point.hx[index17] + ballOff[0] * value18;
        const value20 = point.hy[index17] + ballOff[1] * value18;
        const value21 = point.hz[index17] + ballOff[2] * value18;
        const value22 = value12 + 3;
        value4[0] = value19;
        value4[1] = value20;
        value4[2] = value21;
        solver.clear(value4, 0, ballRadius, true);
        const value23 = easeOffset(animator, index17 + 1, value4[0] - value19, value4[1] - value20, value4[2] - value21, dt, false);
        solver.grip(index17, value19 + value23[value22], value20 + value23[value22 + 1], value21 + value23[value22 + 2], point.n, point.f, value12, point.w[index17], .75);
      }
      handFree2 = handOnBall;
    } else if (ring.on[index17] > .001) {
      rimGrip(animator, index17, value4);
      solver.hook(index17, value4[0], value4[1], value4[2], ring.ux, ring.uz, ring.on[index17]);
      const value24 = (index17 ? rightArm : leftArm) + fingerCurl;
      fin[value24] = motionLerp(fin[value24], 82, ring.on[index17] * motionSmoothstep(move.rim.contact - .02, move.rim.contact + .08, time));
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
    const value25 = animator.rest[index17];
    const matches = animator.def.hand === "L";
    const value26 = move || hasBall ? 0 : handOnHip(animator.m, animator.style, matches ? 1 - index17 : index17, value25);
    value25.w += (value26 - value25.w) * dampingFactor(9, dt);
    if (handFree2 === handFree && value25.w > .002) {
      solver.lay(index17, value25.spot, 0, matches, value25.w);
    }
    transitionHand(animator, index17, handFree2, dt, reset || move !== animator.last.move || animator.hop && handFree2 === handOnBall && !point.held, releaseSprings[athlete.act]?.[3] ?? 32);
    if (handFree2 === handCarrying) {
      solver.ballInPalm(index17, value4);
      const value27 = value4[0];
      const value28 = value4[1];
      const value29 = value4[2];
      solver.clear(value4, 0, ballRadius, true);
      point2.x += value4[0] - value27;
      point2.y += value4[1] - value28;
      point2.z += value4[2] - value29;
    }
    if (animator.loose[index17] = handFree2 === handFree || handFree2 === handReaching) {
      const value30 = point2.x;
      const value31 = point2.y;
      const value32 = point2.z;
      if (handFree2 === handFree) {
        solver.clearHand(index17);
      }
      animator.jostle.hand(index17);
      const value33 = easeOffset(animator, index17 + 1, point2.x - value30, point2.y - value31, point2.z - value32, dt, false);
      const value34 = value12 + 3;
      point2.x = value30 + value33[value34];
      point2.y = value31 + value33[value34 + 1];
      point2.z = value32 + value33[value34 + 2];
    } else {
      if (handFree2 !== handOnBall || point.held) {
        easeOffset(animator, index17 + 1, 0, 0, 0, dt, false);
      }
    }
    if (handFree2 === handFree || handFree2 === handCarrying || handFree2 === handReaching) {
      value4[0] = point2.x;
      value4[1] = point2.y;
      value4[2] = point2.z;
      avoidBody(animator, athlete, .07, false);
      point2.x = value4[0];
      point2.y = value4[1];
      point2.z = value4[2];
    }
    point2.y = Math.max(point2.y, floorY + .045);
  }
  const value35 = animator.holds = palm >= 0 ? palm : hasBall && point.held && animator.last.ball && !animator.fresh && point.w[0] > .98 && point.w[1] > .98 ? animator.holds : point.w[1] >= point.w[0] ? 1 : 0;
  for (let index18 = 0; index18 < 2; index18++) {
    const value36 = index18 ? 1 - value35 : value35;
    if (index18 && hasBall && point.held && point.roll < 0 && !point.tip && !move?.rim) {
      const gap = animator.gap;
      const value37 = point.w[value36] * (1 - animator.unsettled[value36]);
      const point3 = solver.hand[value36];
      point3.x += gap[0] * value37;
      point3.y += gap[1] * value37;
      point3.z += gap[2] * value37;
    }
    followHand(animator, value36, dt, move ? move.rim ? motionLerp(carryStiffness, 420, motionSmoothstep(.08, .26, athlete.actT)) : releaseSprings[athlete.act]?.[2] ?? 140 : 100, Math.max(ring.on[value36], hasBall && point.held ? ring.pull : 0), hasBall ? point.held && point.palm === value36 ? 1 : point.w[value36] : 0, index18 > 0 && hasBall && point.held && point.roll < 0 && !point.tip && point.w[value36] > .5 && (athlete.act === athleteActions.Catch || athlete.act === athleteActions.Pickup || athlete.act === athleteActions.Block));
    animator.jostle.keepOut(value36, animator.loose[value36], dt, animator.fresh);
    if (animator.loose[value36]) {
      const point4 = solver.hand[value36];
      value4[0] = point4.x;
      value4[1] = point4.y;
      value4[2] = point4.z;
      avoidBody(animator, athlete, .07, false);
      point4.x = value4[0];
      point4.y = value4[1];
      point4.z = value4[2];
    }
    solver.armSolve(value36, fin, animator.loose[value36] ? 1 : 0, move ? 1.4 : 1);
    if (!hasBall || index18 || point.roll >= 0 || point.tip) {
      continue;
    }
    solver.ballInPalm(value36, value4);
    const gap2 = animator.gap;
    if (point.held && (value5 || point.w[value36] > .98)) {
      const value38 = settleGrip(animator, value36, Math.hypot(value4[0] - result2, value4[1] - result3, value4[2] - result4), dt, move?.release !== undefined || athlete.act === athleteActions.Catch ? .15 : .26);
      gap2[0] = (value4[0] - result2) * value38;
      gap2[1] = (value4[1] - result3) * value38;
      gap2[2] = (value4[2] - result4) * value38;
      result2 += gap2[0];
      result3 += gap2[1];
      result4 += gap2[2];
    } else if (!point.held) {
      animator.seatOf = -1;
      const value39 = Math.exp(-6 * dt);
      gap2[0] *= value39;
      gap2[1] *= value39;
      gap2[2] *= value39;
      const value40 = 1 - motionSmoothstep(0, 1, point.flight);
      result2 += gap2[0] * value40;
      result3 += gap2[1] * value40;
      result4 += gap2[2] * value40;
    }
  }
  if (hasBall) {
    if (point.roll >= 0 || point.tip) {
      if (point.tip) {
        solver.onFingertip(palm, ballRadius, value4);
      } else {
        solver.onArms(point.roll, ballRadius, value4);
      }
      animator.aside.fill(0, 0, 3);
      animator.asideV.fill(0, 0, 3);
      animator.asideWas.fill(0, 0, 3);
      blendBallPath(animator, athlete, context, dt, point.tag, value4[0], value4[1], value4[2], reset, !!move);
      result2 = value4[0] + ballOff[0];
      result3 = value4[1] + ballOff[1];
      result4 = value4[2] + ballOff[2];
      animator.gap.fill(0);
    }
    const ballRoot = animator.ballRoot;
    const ballV = animator.ballV;
    result3 = Math.max(result3, floorY + ballRadius);
    if (dt > 1e-4) {
      const value41 = animator.last.ball && !animator.fresh ? 1 / dt : 0;
      ballV[0] = (result2 - ballRoot[0]) * value41;
      ballV[1] = (result3 - ballRoot[1]) * value41;
      ballV[2] = (result4 - ballRoot[2]) * value41;
    }
    ballRoot[0] = result2;
    ballRoot[1] = result3;
    ballRoot[2] = result4;
  }
  for (let index19 = 0; index19 < 2; index19++) {
    const point5 = solver.hand[index19];
    const value42 = index19 * 3;
    const handPos = animator.handPos;
    const handVel = animator.handVel;
    if (dt > 1e-4) {
      const value43 = animator.fresh ? 0 : 1 / dt;
      const value44 = 9;
      handVel[value42] = motionClamp((point5.x - handPos[value42]) * value43, -value44, value44);
      handVel[value42 + 1] = motionClamp((point5.y - handPos[value42 + 1]) * value43, -value44, value44);
      handVel[value42 + 2] = motionClamp((point5.z - handPos[value42 + 2]) * value43, -value44, value44);
    }
    handPos[value42] = point5.x;
    handPos[value42 + 1] = point5.y;
    handPos[value42 + 2] = point5.z;
    copyQuaternion(animator.handRot, index19 * 4, point5.q, 0);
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
  const point = animator.solver.hand[hand];
  const arms = animator.arms;
  const value4 = hand * 12;
  if (animator.fresh) {
    animator.armsSeen[hand] = 0;
  }
  if (dt > 1e-4) {
    if (animator.armsSeen[hand] < 2) {
      const value5 = animator.armsSeen[hand] ? 1 / dt : 0;
      arms[value4 + 3] = (point.x - arms[value4]) * value5;
      arms[value4 + 4] = (point.y - arms[value4 + 1]) * value5;
      arms[value4 + 5] = (point.z - arms[value4 + 2]) * value5;
      arms[value4] = point.x;
      arms[value4 + 1] = point.y;
      arms[value4 + 2] = point.z;
      arms.fill(0, value4 + 6, value4 + 12);
      animator.armsSeen[hand]++;
    } else {
      const value6 = (rolling ? 1 : weight) * motionSmoothstep(rolling ? handLead.from : .12, rolling ? handLead.to : .45, Math.sqrt(arms[value4 + 6] * arms[value4 + 6] + arms[value4 + 7] * arms[value4 + 7] + arms[value4 + 8] * arms[value4 + 8]));
      smoothPoseVector(arms, value4, point.x, point.y, point.z, motionLerp(response, Math.max(response, rolling ? handLead.push : 220), value6), motionLerp(response > 300 ? 34 : response > 120 ? 24 : 19, 30, value6), dt);
    }
  }
  const value7 = motionSmoothstep(.05, .95, pull);
  if (value7 > 0) {
    const value8 = Math.exp(-90 * dt * value7 / (1.02 - value7));
    for (let index16 = value4 + 6; index16 < value4 + 12; index16++) {
      arms[index16] *= value8;
    }
  }
  point.x += arms[value4 + 6];
  point.y += arms[value4 + 7];
  point.z += arms[value4 + 8];
}
function rotateTargets(animator, deltaYaw) {
  if (deltaYaw === 0) {
    return;
  }
  const cosine = Math.cos(deltaYaw);
  const sine = Math.sin(deltaYaw);
  const value4 = animator.t;
  for (const [item28, item29, item30] of animator.turning) {
    for (let index16 = 0; index16 < item30; index16++) {
      const value5 = index16 * item29;
      const value6 = item28[value5];
      const value7 = item28[value5 + 2];
      item28[value5] = value6 * cosine - value7 * sine;
      item28[value5 + 2] = value6 * sine + value7 * cosine;
    }
  }
  writeQuaternion(value4, 0, 0, -Math.sin(deltaYaw / 2), 0, Math.cos(deltaYaw / 2));
  for (let index17 = 0; index17 < 2; index17++) {
    multiplyQuaternion(value4, 4, value4, 0, animator.handRot, index17 * 4);
    copyQuaternion(animator.handRot, index17 * 4, value4, 4);
  }
}
function avoidBody(animator, athlete, radius, active) {
  const value4 = animator.t;
  const value5 = athlete.x < 0 ? -1 : 1;
  if (athlete.x * value5 < courtDimensions.hoopX - 2.6) {
    return;
  }
  const sine = Math.sin(athlete.yaw);
  const cosine = Math.cos(athlete.yaw);
  let result2 = athlete.x + value4[0] * cosine + value4[2] * sine;
  let result3 = athlete.y + value4[1];
  let result4 = athlete.z - value4[0] * sine + value4[2] * cosine;
  if (result3 < courtDimensions.boardY0 - .6) {
    return;
  }
  if (active) {
    const value6 = result2 - value5 * courtDimensions.hoopX;
    const value7 = Math.hypot(value6, result4) || 1e-4;
    const value8 = value7 - courtDimensions.rimR;
    const value9 = result3 - courtDimensions.rimY;
    const distance = Math.hypot(value8, value9);
    const value10 = radius + courtDimensions.rimTube + .008;
    if (distance < value10 + .04) {
      const value11 = smoothMax(distance, value10, .04) / Math.max(distance, .02) - 1;
      result2 += value6 / value7 * value8 * value11;
      result4 += result4 / value7 * value8 * value11;
      result3 += value9 * value11;
    }
  }
  const value12 = result2 * value5 + radius + .01 - courtDimensions.boardX;
  if (value12 > 0 && athlete.x * value5 < courtDimensions.boardX) {
    const value13 = (1 - motionSmoothstep(courtDimensions.boardHalfW, courtDimensions.boardHalfW + radius, Math.abs(result4))) * motionSmoothstep(courtDimensions.boardY0 - radius, courtDimensions.boardY0, result3) * (1 - motionSmoothstep(courtDimensions.boardY1, courtDimensions.boardY1 + radius, result3));
    result2 -= value12 * value13 * value5;
  }
  const value14 = result2 - athlete.x;
  const value15 = result4 - athlete.z;
  value4[0] = value14 * cosine - value15 * sine;
  value4[1] = result3 - athlete.y;
  value4[2] = value14 * sine + value15 * cosine;
}
function rotateArmOffset(animator, palm, tag) {
  const {
    solver,
    armWas
  } = animator;
  const value4 = solver.shoulder(palm);
  const value5 = solver.P;
  const point = solver.hand[palm];
  const value6 = point.x - value5[value4];
  const value7 = point.y - value5[value4 + 1];
  const value8 = point.z - value5[value4 + 2];
  if (tag === animator.armTag && !animator.fresh && !animator.round) {
    const magnitude = Math.sqrt((armWas[0] * armWas[0] + armWas[1] * armWas[1] + armWas[2] * armWas[2]) * (value6 * value6 + value7 * value7 + value8 * value8));
    const value9 = magnitude > 1e-4 ? (armWas[0] * value6 + armWas[1] * value7 + armWas[2] * value8) / magnitude : 1;
    if (value9 > -.5 && value9 < .999999) {
      const ratio = (armWas[1] * value8 - armWas[2] * value7) / magnitude;
      const ratio2 = (armWas[2] * value6 - armWas[0] * value8) / magnitude;
      const ratio3 = (armWas[0] * value7 - armWas[1] * value6) / magnitude;
      for (const item28 of [animator.ballOff, animator.ballOffV]) {
        const ratio4 = (ratio * item28[0] + ratio2 * item28[1] + ratio3 * item28[2]) / (1 + value9);
        const value10 = item28[0];
        const value11 = item28[1];
        const value12 = item28[2];
        item28[0] = value10 * value9 + ratio2 * value12 - ratio3 * value11 + ratio * ratio4;
        item28[1] = value11 * value9 + ratio3 * value10 - ratio * value12 + ratio2 * ratio4;
        item28[2] = value12 * value9 + ratio * value11 - ratio2 * value10 + ratio3 * ratio4;
      }
    }
  }
  armWas[0] = value6;
  armWas[1] = value7;
  armWas[2] = value8;
  animator.armTag = tag;
}
function easeOffset(animator, index16, dx, dy, dz, dt, reset) {
  const aside = animator.aside;
  const asideV = animator.asideV;
  const asideWas = animator.asideWas;
  const value4 = index16 * 3;
  if (animator.fresh || reset) {
    aside[value4] = asideWas[value4] = dx;
    aside[value4 + 1] = asideWas[value4 + 1] = dy;
    aside[value4 + 2] = asideWas[value4 + 2] = dz;
    asideV[value4] = asideV[value4 + 1] = asideV[value4 + 2] = 0;
  } else {
    if (dt > 1e-4) {
      if (dx === 0 && dy === 0 && dz === 0 && Math.abs(aside[value4]) + Math.abs(aside[value4 + 1]) + Math.abs(aside[value4 + 2]) + Math.abs(asideV[value4]) + Math.abs(asideV[value4 + 1]) + Math.abs(asideV[value4 + 2]) < .001) {
        aside[value4] = aside[value4 + 1] = aside[value4 + 2] = asideV[value4] = asideV[value4 + 1] = asideV[value4 + 2] = asideWas[value4] = asideWas[value4 + 1] = asideWas[value4 + 2] = 0;
      } else {
        followPoint(aside, asideV, asideWas, value4, dx, dy, dz, 38, 8, 130, dt);
      }
    }
  }
  return aside;
}
function reachTarget(animator, athlete, context, dt, move, time, mirror, hasBall, hand) {
  const aim = animator.aim;
  const value4 = hand * 4;
  const solver = animator.solver;
  const value5 = solver.P;
  const value6 = solver.shoulder(hand);
  let result2 = 0;
  let result3 = 0;
  let result4 = 0;
  let result5 = 0;
  if (move) {
    if (move.reach) {
      for (const item28 of move.reach) {
        if ((mirror ? 1 - item28.k : item28.k) !== hand || time < item28.from || time > item28.to || item28.at === "ball" && context.phase !== matchPhases.Live) {
          continue;
        }
        const sine = Math.sin(athlete.yaw);
        const cosine = Math.cos(athlete.yaw);
        let result6;
        let result7;
        let result8;
        let result9 = 0;
        if (item28.at === "ball") {
          result6 = context.ball.x - athlete.x;
          result7 = context.ball.y - athlete.y;
          result8 = context.ball.z - athlete.z;
        } else if (item28.at === "life") {
          const point = animator.life.meet;
          result6 = point.x - athlete.x;
          result7 = point.y - athlete.y;
          result8 = point.z - athlete.z;
        } else {
          const dx = context.opp.x - athlete.x;
          const dz = context.opp.z - athlete.z;
          const value7 = Math.hypot(dx, dz) || 1;
          const ratio = Math.max(.2, value7 - .17) / value7;
          result6 = dx * ratio;
          result7 = solver.d.shoulderY * .94;
          result8 = dz * ratio;
          result9 = hand ? -.13 : .13;
        }
        const value8 = result6 * sine + result8 * cosine;
        const value9 = result6 * cosine - result8 * sine + result9 - value5[value6];
        const value10 = result7 - value5[value6 + 1];
        const value11 = value8 - value5[value6 + 2];
        const value12 = Math.hypot(value9, value10, value11) || 1;
        result5 = motionSmoothstep(2.1, 1.1, value12 / (solver.armLen + solver.d.palm)) * motionSmoothstep(-.1, .25, value8) * item28.w;
        const ratio2 = motionClamp(value12 - solver.d.palm - solver.d.fingers * .55, solver.armLen * .42, solver.armLen) / value12;
        result2 = value9 * ratio2;
        result3 = value10 * ratio2;
        result4 = value11 * ratio2;
        break;
      }
    }
  } else {
    const point2 = animator.at;
    const mir = animator.last.mir;
    result5 = hasBall ? 0 : animator.guard.seek(mir ? 1 - hand : hand, animator.m, point2);
    if (result5 > 0) {
      const value13 = (mir ? -point2.x : point2.x) - value5[value6];
      const value14 = point2.y - value5[value6 + 1];
      const value15 = point2.z - value5[value6 + 2];
      const value16 = Math.hypot(value13, value14, value15) || 1;
      result5 *= motionSmoothstep(2.1, 1.1, value16 / (solver.armLen + solver.d.palm)) * motionSmoothstep(-.1, .25, point2.z);
      const ratio3 = motionClamp(value16 - solver.d.palm - solver.d.fingers * .55, solver.armLen * .42, solver.armLen) / value16;
      result2 = value13 * ratio3;
      result3 = value14 * ratio3;
      result4 = value15 * ratio3;
    }
  }
  if (result5 > .01) {
    if (aim[value4 + 3] > .03) {
      swingArm(animator, value4, result2, result3, result4, move ? 190 : 85, dt);
    } else {
      aim[value4] = result2;
      aim[value4 + 1] = result3;
      aim[value4 + 2] = result4;
      animator.aimV[value4] = animator.aimV[value4 + 1] = animator.aimV[value4 + 2] = 0;
    }
  } else if (aim[value4 + 3] < .004) {
    return false;
  }
  aim[value4 + 3] -= result5;
  decaySpring(aim, animator.aimV, value4 + 3, result5 < .01 ? 15 : move ? 46 : 26, dt);
  aim[value4 + 3] = motionUnit(aim[value4 + 3] + result5);
  solver.reach(hand, aim[value4], aim[value4 + 1], aim[value4 + 2], aim[value4 + 3]);
  return true;
}
function swingArm(animator, offset, x, y, z, stiffness, dt) {
  const aim = animator.aim;
  const aimV = animator.aimV;
  const value4 = animator.t;
  const value5 = Math.hypot(aim[offset], aim[offset + 1], aim[offset + 2]) || .001;
  const value6 = Math.hypot(x, y, z) || .001;
  const value7 = motionClamp((aim[offset] * x + aim[offset + 1] * y + aim[offset + 2] * z) / (value5 * value6), -1, 1);
  const value8 = Math.acos(value7) * value5;
  const value9 = value8 + Math.abs(value6 - value5);
  if (dt < 1e-4) {
    return;
  }
  const value10 = Math.min(11, value9 * 20, Math.sqrt(1.3 * stiffness * value9)) * dt;
  const value11 = value9 > 1e-5 ? value10 / value9 : 0;
  value4[0] = aim[offset];
  value4[1] = aim[offset + 1];
  value4[2] = aim[offset + 2];
  approachDirection(value4, 0, x, y, z, value8 * value11 / value5, Math.abs(value6 - value5) * value11);
  let result2 = (value4[0] - aim[offset]) / dt - aimV[offset];
  let result3 = (value4[1] - aim[offset + 1]) / dt - aimV[offset + 1];
  let result4 = (value4[2] - aim[offset + 2]) / dt - aimV[offset + 2];
  const distance = Math.hypot(result2, result3, result4);
  const value12 = stiffness * dt;
  const value13 = distance > value12 ? value12 / distance : 1;
  result2 *= value13;
  result3 *= value13;
  result4 *= value13;
  aimV[offset] += result2;
  aimV[offset + 1] += result3;
  aimV[offset + 2] += result4;
  aim[offset] += aimV[offset] * dt;
  aim[offset + 1] += aimV[offset + 1] * dt;
  aim[offset + 2] += aimV[offset + 2] * dt;
}
function sampleTouch(animator, touch, time, mirror, hand) {
  for (const item28 of touch) {
    if ((mirror ? 1 - item28.k : item28.k) !== hand) {
      continue;
    }
    const value4 = motionSmoothstep(item28.from - (item28.ease ?? .12), item28.from, time) * (1 - motionSmoothstep(item28.to, item28.to + .13, time));
    if (value4 > 0) {
      animator.solver.lay(hand, item28, motionUnit((time - item28.from) / (item28.to - item28.from)), mirror, value4);
    }
  }
}
function transitionHand(animator, hand, job, dt, changed, value4) {
  const point = animator.solver.hand[hand];
  const value5 = hand * 3;
  const value6 = hand * 4;
  const handPos = animator.handPos;
  const handVel = animator.handVel;
  const handRot = animator.handRot;
  if (animator.fresh) {
    animator.job[hand] = job;
    animator.handAge[hand] = 1;
    animator.unsettled[hand] = 0;
    return;
  }
  if (job !== animator.job[hand] || changed) {
    animator.job[hand] = job;
    const value7 = Math.abs(handRot[value6] * point.q[0] + handRot[value6 + 1] * point.q[1] + handRot[value6 + 2] * point.q[2] + handRot[value6 + 3] * point.q[3]);
    if (Math.hypot(handPos[value5] - point.x, handPos[value5 + 1] - point.y, handPos[value5 + 2] - point.z) > .035 || value7 < .985) {
      const value8 = job === handOnBall || job === handCarrying ? .35 : 1;
      animator.solver.keep(hand, handPos[value5], handPos[value5 + 1], handPos[value5 + 2], handRot, value6, handVel[value5] * value8, handVel[value5 + 1] * value8, handVel[value5 + 2] * value8);
      animator.handAge[hand] = 0;
      animator.handRate[hand] = job === handOnBall && animator.ball.help ? motionLerp(Math.max(value4, handLead.rate), .8 * handLead.rate, motionSmoothstep(.25, .65, Math.hypot(handPos[value5] - point.x, handPos[value5 + 1] - point.y, handPos[value5 + 2] - point.z))) : value4;
    }
  }
  const value9 = animator.handAge[hand] += dt;
  const value10 = value9 * animator.handRate[hand];
  const value11 = (1 + value10) * Math.exp(-value10);
  if (value11 > .002) {
    animator.solver.recall(hand, value9, value11);
  }
  animator.unsettled[hand] = value11;
}

export { poseHands }
