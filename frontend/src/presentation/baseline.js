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
  let pendingAttack = rig.attack;
  if (state.phase === matchPhases.Scored) {
    if (state.phaseT > .1) {
      pendingAttack = attackDirection(rig, scene);
    }
  } else {
    if (ball.mode === ballModes.Held && ball.owner >= 0) {
      pendingAttack = attackSign(teamOf(ball.owner));
    } else {
      if (state.phase === matchPhases.Inbound) {
        pendingAttack = attackSign(state.poss);
      }
    }
  }
  if (pendingAttack !== rig.attack) {
    rig.attackT += dt;
    if (rig.attackT > .18 || snap) {
      rig.attack = pendingAttack;
      rig.attackT = 0;
      beginReversal(rig);
    }
  } else {
    rig.attackT = 0;
  }
  const {
    turn,
    bx: focusX,
    bz: focusZ,
    qx: aimX,
    qy: aimY,
    qz: aimZ,
    lens: logTanHalfFov
  } = rig;
  if (snap) {
    focusX.set(rig.hx);
    focusZ.set(rig.hz);
  } else {
    focusX.to(rig.hx, 3.6, dt);
    focusZ.to(rig.hz, 3, dt);
  }
  const targetTurn = rig.attack * lerp(.5, 1, smoothstep(2, 7.5, baselineLimit + focusX.x * rig.attack + 1.6 * Math.min(0, focusX.v * rig.attack)));
  if (snap) {
    turn.set(targetTurn);
  } else {
    turn.to(targetTurn, 2.8, dt);
  }
  const signedTurn = clamp(turn.x, -1, 1);
  const orbitAngle = (1 - signedTurn) * Math.PI * .5;
  const sinOrbit = Math.sin(orbitAngle);
  const alignment = 1 - smoothstep(.06, .45, Math.abs(signedTurn - targetTurn));
  for (let index16 = 0; index16 < 6; index16++) {
    rig.cols[index16].want *= Math.max(alignment, rig.must[index16]);
  }
  rig.cols[7].want *= alignment;
  rig.cols[8].want *= alignment;
  let localPlayerExtent = 0;
  for (const localAthlete of scene.localAthletes) {
    const point = state.athletes[localAthlete];
    localPlayerExtent = Math.max(localPlayerExtent, (focusX.x - point.x) * Math.cos(orbitAngle) + (point.z - focusZ.x) * sinOrbit);
  }
  const desiredSetback = Math.max(baselinePreset.dist * lerp(1, .84, rig.stage) * (1 + sinOrbit * .3) / focusScale[rig.distance], Math.min(localPlayerExtent, 13) + 4.6);
  const setback = snap ? (rig.back.set(desiredSetback), desiredSetback) : rig.back.to(desiredSetback, 4, dt);
  const endWeight = Math.sign(signedTurn) * smoothstep(.25, .9, Math.abs(signedTurn));
  const unconstrainedX = focusX.x - Math.cos(orbitAngle) * setback;
  const limitedX = endWeight > 0 ? smoothMinimum(unconstrainedX, baselinePreset.to, 1.5) : -smoothMinimum(-unconstrainedX, baselinePreset.to, 1.5);
  const blendedX = lerp(unconstrainedX, limitedX, Math.abs(endWeight));
  const cameraX = smoothBound(blendedX, baselineLimit, 1.2);
  let cameraZ = focusZ.x * .5 + sinOrbit * setback * .95;
  const avoidanceWeight = smoothstep(9, 10.6, Math.abs(cameraX)) * (Math.sign(cameraX) === -Math.sign(signedTurn) ? 1 : 0);
  if (Math.abs(focusZ.x) > .8) {
    rig.zSide = Math.sign(focusZ.x);
  }
  const lateralOffset = avoidanceWeight > 0 && Math.abs(cameraZ) < 3 ? (rig.zSide * 3 - cameraZ) * avoidanceWeight : 0;
  if (snap) {
    rig.aside.set(lateralOffset);
  } else {
    rig.aside.to(lateralOffset, 4, dt);
  }
  cameraZ = smoothMinimum(12, -smoothMinimum(7.6, -(cameraZ + rig.aside.x), 1), 1);
  const setbackShortfall = Math.max(0, setback - lengthXZ(focusX.x - cameraX, focusZ.x - cameraZ));
  const eyePose = rig.eye;
  eyePose.x = cameraX;
  eyePose.z = cameraZ;
  eyePose.y = smoothMinimum(7.6, baselinePreset.y + setbackShortfall * .42 + sinOrbit * 1.4, .8);
  eyePose.yaw = Math.atan2(focusX.x - cameraX, focusZ.x - cameraZ);
  eyePose.pitch = Math.atan2(1.4 - eyePose.y, lengthXZ(focusX.x - cameraX, focusZ.x - cameraZ));
  eyePose.c = focusX.x;
  const subjectScale = focusScale[rig.distance] * Math.pow(rig.aspect / 1.7778, rig.aspect < 1.7778 ? .6 : .08);
  for (let index17 = snap ? 6 : 3; index17 > 0; index17--) {
    fitSubjects(rig, eyePose, 0, baselinePreset.set * subjectScale, baselinePreset.least * subjectScale, 0);
  }
  smoothOpenness(rig, eyePose.need, dt, snap);
  const focusDistance = lengthXZ(focusX.x - cameraX, focusZ.x - cameraZ);
  const desiredAimX = cameraX + Math.sin(eyePose.yaw) * focusDistance;
  const desiredAimZ = cameraZ + Math.cos(eyePose.yaw) * focusDistance;
  const desiredAimY = eyePose.y + focusDistance * Math.tan(eyePose.pitch);
  const desiredLogTanHalfFov = Math.log(eyePose.t * lensScale[rig.distance]);
  if (snap) {
    aimX.set(desiredAimX);
    aimY.set(desiredAimY);
    aimZ.set(desiredAimZ);
    logTanHalfFov.set(desiredLogTanHalfFov);
  } else {
    const value4 = 5 + motionUrgency(rig, scene);
    aimX.to(desiredAimX, value4, dt);
    aimY.to(desiredAimY, value4, dt);
    aimZ.to(desiredAimZ, value4, dt);
    logTanHalfFov.to(desiredLogTanHalfFov, desiredLogTanHalfFov > logTanHalfFov.x ? Math.max(4, value4 - 1) : 2.6, dt);
  }
  targetPose(rig, rig.cur, cameraX, eyePose.y, cameraZ, aimX.x, aimY.x, aimZ.x, logTanHalfFov.x);
  updateStickYaw(rig, scene, Math.abs(signedTurn - targetTurn) < .22);
}
function readStrongestStick(rig, scene) {
  let strongestX = 0;
  let strongestZ = 0;
  for (const localAthlete of scene.localAthletes) {
    const slot = scene.view.athletes[localAthlete].slot;
    const command = slot >= 0 ? scene.view.slots[slot] : undefined;
    if (command && lengthXZ(command.mx, command.mz) > lengthXZ(strongestX, strongestZ)) {
      strongestX = command.mx;
      strongestZ = command.mz;
    }
  }
  rig.stX = strongestX;
  rig.stZ = strongestZ;
  return lengthXZ(strongestX, strongestZ) > .18;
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
  const magnitudeProduct = lengthXZ(rig.stX, rig.stZ) * lengthXZ(rig.heldX, rig.heldZ);
  if (magnitudeProduct === 0 || (rig.stX * rig.heldX + rig.stZ * rig.heldZ) / magnitudeProduct < .64) {
    rig.stickYaw = rig.flipStick;
  }
}

export { attackYaw, solveBaseline }
