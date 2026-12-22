// Match camera — baseline. See issues 089, 094.

import { attackSign, ballModes, matchPhases, teamOf } from '../catalog/rules.js'
import { attackDirection } from './tracking.js'
import { clamp, lengthXZ, lerp, smoothstep } from '../match/math.js'
import { baselineLimit, baselinePreset, focusScale, lensScale, smoothBound, smoothMinimum } from './lens.js'
import { fitSubjects, motionUrgency, smoothOpenness, targetPose } from './framing.js'

function attackYaw(rig, attack) {
  if (attack > 0) {
    return Math.PI / 2;
  }
  return -Math.PI / 2;
}
function solveBaseline(rig, dt, scene, snap) {
  const state = scene.view;
  const ball = state.ball;
  let attack = rig.attack;
  if (state.phase === matchPhases.Scored) {
    if (state.phaseT > .1) {
      attack = attackDirection(rig, scene);
    }
  } else {
    if (ball.mode === ballModes.Held && ball.owner >= 0) {
      attack = attackSign(teamOf(ball.owner));
    } else {
      if (state.phase === matchPhases.Inbound) {
        attack = attackSign(state.poss);
      }
    }
  }
  if (attack !== rig.attack) {
    rig.attackT += dt;
    if (rig.attackT > .18 || snap) {
      rig.attack = attack;
      rig.attackT = 0;
      beginReversal(rig);
    }
  } else {
    rig.attackT = 0;
  }
  const {
    turn,
    bx,
    bz,
    qx,
    qy,
    qz,
    lens
  } = rig;
  if (snap) {
    bx.set(rig.hx);
    bz.set(rig.hz);
  } else {
    bx.to(rig.hx, 3.6, dt);
    bz.to(rig.hz, 3, dt);
  }
  const value4 = rig.attack * lerp(.5, 1, smoothstep(2, 7.5, baselineLimit + bx.x * rig.attack + 1.6 * Math.min(0, bx.v * rig.attack)));
  if (snap) {
    turn.set(value4);
  } else {
    turn.to(value4, 2.8, dt);
  }
  const value5 = clamp(turn.x, -1, 1);
  const value6 = (1 - value5) * Math.PI * .5;
  const sine = Math.sin(value6);
  const value7 = 1 - smoothstep(.06, .45, Math.abs(value5 - value4));
  for (let index16 = 0; index16 < 6; index16++) {
    rig.cols[index16].want *= Math.max(value7, rig.must[index16]);
  }
  rig.cols[7].want *= value7;
  rig.cols[8].want *= value7;
  let result2 = 0;
  for (const localAthlete of scene.localAthletes) {
    const point = state.athletes[localAthlete];
    result2 = Math.max(result2, (bx.x - point.x) * Math.cos(value6) + (point.z - bz.x) * sine);
  }
  const maxValue = Math.max(baselinePreset.dist * lerp(1, .84, rig.stage) * (1 + sine * .3) / focusScale[rig.distance], Math.min(result2, 13) + 4.6);
  const value8 = snap ? (rig.back.set(maxValue), maxValue) : rig.back.to(maxValue, 4, dt);
  const value9 = Math.sign(value5) * smoothstep(.25, .9, Math.abs(value5));
  const value10 = bx.x - Math.cos(value6) * value8;
  const value11 = value9 > 0 ? smoothMinimum(value10, baselinePreset.to, 1.5) : -smoothMinimum(-value10, baselinePreset.to, 1.5);
  const value12 = lerp(value10, value11, Math.abs(value9));
  const value13 = smoothBound(value12, baselineLimit, 1.2);
  let result3 = bz.x * .5 + sine * value8 * .95;
  const value14 = smoothstep(9, 10.6, Math.abs(value13)) * (Math.sign(value13) === -Math.sign(value5) ? 1 : 0);
  if (Math.abs(bz.x) > .8) {
    rig.zSide = Math.sign(bz.x);
  }
  const value15 = value14 > 0 && Math.abs(result3) < 3 ? (rig.zSide * 3 - result3) * value14 : 0;
  if (snap) {
    rig.aside.set(value15);
  } else {
    rig.aside.to(value15, 4, dt);
  }
  result3 = smoothMinimum(12, -smoothMinimum(7.6, -(result3 + rig.aside.x), 1), 1);
  const maxValue2 = Math.max(0, value8 - lengthXZ(bx.x - value13, bz.x - result3));
  const point2 = rig.eye;
  point2.x = value13;
  point2.z = result3;
  point2.y = smoothMinimum(7.6, baselinePreset.y + maxValue2 * .42 + sine * 1.4, .8);
  point2.yaw = Math.atan2(bx.x - value13, bz.x - result3);
  point2.pitch = Math.atan2(1.4 - point2.y, lengthXZ(bx.x - value13, bz.x - result3));
  point2.c = bx.x;
  const value16 = focusScale[rig.distance] * Math.pow(rig.aspect / 1.7778, rig.aspect < 1.7778 ? .6 : .08);
  for (let index17 = snap ? 6 : 3; index17 > 0; index17--) {
    fitSubjects(rig, point2, 0, baselinePreset.set * value16, baselinePreset.least * value16, 0);
  }
  smoothOpenness(rig, point2.need, dt, snap);
  const value17 = lengthXZ(bx.x - value13, bz.x - result3);
  const value18 = value13 + Math.sin(point2.yaw) * value17;
  const value19 = result3 + Math.cos(point2.yaw) * value17;
  const value20 = point2.y + value17 * Math.tan(point2.pitch);
  const value21 = Math.log(point2.t * lensScale[rig.distance]);
  if (snap) {
    qx.set(value18);
    qy.set(value20);
    qz.set(value19);
    lens.set(value21);
  } else {
    const value22 = 5 + motionUrgency(rig, scene);
    qx.to(value18, value22, dt);
    qy.to(value20, value22, dt);
    qz.to(value19, value22, dt);
    lens.to(value21, value21 > lens.x ? Math.max(4, value22 - 1) : 2.6, dt);
  }
  targetPose(rig, rig.cur, value13, point2.y, result3, qx.x, qy.x, qz.x, lens.x);
  updateStickYaw(rig, scene, Math.abs(value5 - value4) < .22);
}
function readStrongestStick(rig, scene) {
  let stX = 0;
  let stZ = 0;
  for (const localAthlete of scene.localAthletes) {
    const slot = scene.view.athletes[localAthlete].slot;
    const command = slot >= 0 ? scene.view.slots[slot] : undefined;
    if (command && lengthXZ(command.mx, command.mz) > lengthXZ(stX, stZ)) {
      stX = command.mx;
      stZ = command.mz;
    }
  }
  rig.stX = stX;
  rig.stZ = stZ;
  return lengthXZ(stX, stZ) > .18;
}
function beginReversal(rig) {
  rig.flipStick = attackYaw(rig, rig.attack);
  rig.heldX = rig.heldZ = 0;
}
function updateStickYaw(rig, scene, settled) {
  if (rig.stickYaw === rig.flipStick) {
    return;
  }
  if (!readStrongestStick(rig, scene)) {
    rig.stickYaw = rig.flipStick;
    return;
  }
  if (!settled) {
    rig.heldX = rig.stX;
    rig.heldZ = rig.stZ;
    return;
  }
  const value4 = lengthXZ(rig.stX, rig.stZ) * lengthXZ(rig.heldX, rig.heldZ);
  if (value4 === 0 || (rig.stX * rig.heldX + rig.stZ * rig.heldZ) / value4 < .64) {
    rig.stickYaw = rig.flipStick;
  }
}

export { attackYaw, solveBaseline }
