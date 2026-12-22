// Estimation, event confirmation, interpolation and prediction. See issues 118, 038.

import { lerp, lerpAngle } from '../../match/math.js'
import { copyState } from '../../match/state.js'

const athleteCutDistance = .8;
const ballCutDistance = 1.4;
const maxBlendSpeed = 30;
function mixCycle(start, end, alpha) {
  let result = end - start;
  if (result < -.5) {
    result += 1;
  } else {
    if (result > .5) {
      result -= 1;
    }
  }
  const value = start + result * alpha;
  return value - Math.floor(value);
}
function interpolateAthlete(previous, next, alpha, elapsed, threshold, out) {
  const dx = next.x - previous.x;
  const dy = next.y - previous.y;
  const dz = next.z - previous.z;
  if (dx * dx + dy * dy + dz * dz < threshold * threshold) {
    out.x = previous.x + dx * alpha;
    out.y = previous.y + dy * alpha;
    out.z = previous.z + dz * alpha;
    out.vx = lerp(previous.vx, next.vx, alpha);
    out.vy = lerp(previous.vy, next.vy, alpha);
    out.vz = lerp(previous.vz, next.vz, alpha);
  }
  out.yaw = lerpAngle(previous.yaw, next.yaw, alpha);
  out.turbo = lerp(previous.turbo, next.turbo, alpha);
  out.dribble = mixCycle(previous.dribble, next.dribble, alpha);
  out.actT = previous.actSeq === next.actSeq && previous.act === next.act ? lerp(previous.actT, next.actT, alpha) : Math.max(0, next.actT - elapsed);
}
function interpolateBall(previous, next, alpha, elapsed, threshold, out) {
  const dx = next.x - previous.x;
  const dy = next.y - previous.y;
  const dz = next.z - previous.z;
  if (dx * dx + dy * dy + dz * dz < threshold * threshold) {
    out.x = previous.x + dx * alpha;
    out.y = previous.y + dy * alpha;
    out.z = previous.z + dz * alpha;
    if (previous.mode === next.mode) {
      out.vx = lerp(previous.vx, next.vx, alpha);
      out.vy = lerp(previous.vy, next.vy, alpha);
      out.vz = lerp(previous.vz, next.vz, alpha);
    }
  }
  out.t = previous.mode === next.mode && next.t >= previous.t ? lerp(previous.t, next.t, alpha) : Math.max(0, next.t - elapsed);
}
function interpolateState(previous, next, alpha, out) {
  copyState(next, out);
  if (alpha >= 1 || previous.athletes.length !== next.athletes.length) {
    return;
  }
  const value = alpha > 0 ? alpha : 0;
  const maxValue = Math.max(0, next.time - previous.time);
  const value2 = (1 - value) * maxValue;
  out.time = next.time - value2;
  out.phaseT = previous.phase === next.phase && next.phaseT >= previous.phaseT ? lerp(previous.phaseT, next.phaseT, value) : Math.max(0, next.phaseT - value2);
  if (next.shotClock <= previous.shotClock) {
    out.shotClock = lerp(previous.shotClock, next.shotClock, value);
  }
  if (next.lightsTeam === previous.lightsTeam && next.lightsT <= previous.lightsT) {
    out.lightsT = lerp(previous.lightsT, next.lightsT, value);
  }
  if (next.powTeam === previous.powTeam && next.powT <= previous.powT) {
    out.powT = lerp(previous.powT, next.powT, value);
  }
  out.slow = lerp(previous.slow, next.slow, value);
  for (let index = 0; index < 2; index++) {
    out.volt[index] = lerp(previous.volt[index], next.volt[index], value);
    out.charge[index] = lerp(previous.charge[index], next.charge[index], value);
  }
  const value3 = maxBlendSpeed * maxValue;
  for (let index2 = 0; index2 < next.athletes.length; index2++) {
    interpolateAthlete(previous.athletes[index2], next.athletes[index2], value, value2, athleteCutDistance + value3, out.athletes[index2]);
  }
  interpolateBall(previous.ball, next.ball, value, value2, ballCutDistance + value3, out.ball);
}

export { interpolateState }
