// Estimation, event confirmation, interpolation and prediction. See issues 118, 038.

import { lerp, lerpAngle } from '../../match/math.js'
import { copyState } from '../../match/state.js'

const athleteCutDistance = .8;
const ballCutDistance = 1.4;
const maxBlendSpeed = 30;
// Follow the shorter path around the dribble cycle and wrap the blended phase back into the interval from zero inclusive to one exclusive.
function mixCycle(start, end, alpha) {
  let phaseDelta = end - start;
  if (phaseDelta < -.5) {
    phaseDelta += 1;
  } else {
    if (phaseDelta > .5) {
      phaseDelta -= 1;
    }
  }
  const blendedPhase = start + phaseDelta * alpha;
  return blendedPhase - Math.floor(blendedPhase);
}
// Blend position and velocity below the distance limit, always blend facing, turbo and dribble, and interpolate the action timer only for the same action and sequence, otherwise subtracting display lag with a floor of zero.
function interpolateAthlete(previous, next, alpha, elapsed, threshold, out) {
  const deltaX = next.x - previous.x;
  const deltaY = next.y - previous.y;
  const deltaZ = next.z - previous.z;
  if (deltaX * deltaX + deltaY * deltaY + deltaZ * deltaZ < threshold * threshold) {
    out.x = previous.x + deltaX * alpha;
    out.y = previous.y + deltaY * alpha;
    out.z = previous.z + deltaZ * alpha;
    out.vx = lerp(previous.vx, next.vx, alpha);
    out.vy = lerp(previous.vy, next.vy, alpha);
    out.vz = lerp(previous.vz, next.vz, alpha);
  }
  out.yaw = lerpAngle(previous.yaw, next.yaw, alpha);
  out.turbo = lerp(previous.turbo, next.turbo, alpha);
  out.dribble = mixCycle(previous.dribble, next.dribble, alpha);
  out.actT = previous.actSeq === next.actSeq && previous.act === next.act ? lerp(previous.actT, next.actT, alpha) : Math.max(0, next.actT - elapsed);
}
// Blend nearby ball positions but keep the current velocity across mode changes or large jumps, and subtract display lag with a floor of zero from a reset or new mode timer.
function interpolateBall(previous, next, alpha, elapsed, threshold, out) {
  const deltaX = next.x - previous.x;
  const deltaY = next.y - previous.y;
  const deltaZ = next.z - previous.z;
  if (deltaX * deltaX + deltaY * deltaY + deltaZ * deltaZ < threshold * threshold) {
    out.x = previous.x + deltaX * alpha;
    out.y = previous.y + deltaY * alpha;
    out.z = previous.z + deltaZ * alpha;
    if (previous.mode === next.mode) {
      out.vx = lerp(previous.vx, next.vx, alpha);
      out.vy = lerp(previous.vy, next.vy, alpha);
      out.vz = lerp(previous.vz, next.vz, alpha);
    }
  }
  out.t = previous.mode === next.mode && next.t >= previous.t ? lerp(previous.t, next.t, alpha) : Math.max(0, next.t - elapsed);
}
// Copy current state into the view first, then for matching roster sizes and fractions below one blend clocks, meters and motion with distance limits of 0.8 m for athletes and 1.4 m for the ball, each extended by 30 m per elapsed simulation second.
function interpolateState(previous, next, alpha, out) {
  copyState(next, out);
  if (alpha >= 1 || previous.athletes.length !== next.athletes.length) {
    return;
  }
  const weight = alpha > 0 ? alpha : 0;
  const elapsedSeconds = Math.max(0, next.time - previous.time);
  const lagSeconds2 = (1 - weight) * elapsedSeconds;
  out.time = next.time - lagSeconds2;
  out.phaseT = previous.phase === next.phase && next.phaseT >= previous.phaseT ? lerp(previous.phaseT, next.phaseT, weight) : Math.max(0, next.phaseT - lagSeconds2);
  if (next.shotClock <= previous.shotClock) {
    out.shotClock = lerp(previous.shotClock, next.shotClock, weight);
  }
  if (next.lightsTeam === previous.lightsTeam && next.lightsT <= previous.lightsT) {
    out.lightsT = lerp(previous.lightsT, next.lightsT, weight);
  }
  if (next.powTeam === previous.powTeam && next.powT <= previous.powT) {
    out.powT = lerp(previous.powT, next.powT, weight);
  }
  out.slow = lerp(previous.slow, next.slow, weight);
  for (let index = 0; index < 2; index++) {
    out.volt[index] = lerp(previous.volt[index], next.volt[index], weight);
    out.charge[index] = lerp(previous.charge[index], next.charge[index], weight);
  }
  const extraDistanceMeters = maxBlendSpeed * elapsedSeconds;
  for (let index2 = 0; index2 < next.athletes.length; index2++) {
    interpolateAthlete(previous.athletes[index2], next.athletes[index2], weight, lagSeconds2, athleteCutDistance + extraDistanceMeters, out.athletes[index2]);
  }
  interpolateBall(previous.ball, next.ball, weight, lagSeconds2, ballCutDistance + extraDistanceMeters, out.ball);
}

export { interpolateState }
