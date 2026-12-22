// Contact events, phase and footwork. See issues 066.

import { motionLerp, motionSmoothstep, motionUnit } from '../motion/decoder.js'

// Describe a swing in clip seconds with angles in degrees and distances in hundredths of rig height, leaving foot selection, lateral offset and turn direction to be mirrored at playback.
const createScriptedStep = (foot, startSeconds, endSeconds, offsetX, offsetZ, yawDegrees = 0, liftHeight = 5, heelDegrees = 34, forwardArc = 0, turnDirection = 0, endPitchDegrees = 0) => ({
  f: foot,
  t0: startSeconds,
  t1: endSeconds,
  x: offsetX,
  z: offsetZ,
  yaw: yawDegrees,
  h: liftHeight,
  heel: heelDegrees,
  out: forwardArc,
  way: turnDirection,
  up: endPitchDegrees
});
const newFootState = () => ({
  x: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  lift: 0,
  down: true,
  sx: 0,
  sz: 0,
  syaw: 0,
  spitch: 0,
  slift: 0,
  turn: 0,
  u: 1,
  dur: .2,
  h: .05,
  since: 1,
  late: false,
  from: 0,
  pace: 0,
  gx: 0,
  gz: 0,
  job: -1,
  t0: 0,
  t1: 0,
  tug: false,
  pivot: false,
  bend: .3,
  fold: 0,
  want: .3,
  tip: 0,
  was: 0,
  hang: 0,
  droop: 0,
  shown: 0,
  more: 0,
  moreV: 0,
  moreTip: 0,
  wx: 0,
  wy: 0,
  wz: 0,
  px: 0,
  py: 0,
  pz: 0,
  ex: 0,
  ey: 0,
  ez: 0
});
// Allocate per-athlete inputs for world motion, local stance targets in left/right order, cadence in cycles per second, contact fraction and leg reach limits.
const createFootPlacementInput = () => ({
  x: 0,
  z: 0,
  yaw: 0,
  vx: 0,
  vz: 0,
  speed: 0,
  ax: 0,
  az: 0,
  dt: 0,
  nx: [.12, -.12],
  nz: [0, 0],
  nyaw: [.1, -.1],
  nheel: [0, 0],
  pelvis: 0,
  facing: 0,
  spin: 0,
  cadence: 1,
  duty: .6,
  ahead: .5,
  offset: .5,
  reach: .4,
  trail: .6,
  leg: .88,
  tight: 1,
  width: .09,
  toeOut: .08,
  heel: [.05, .05],
  knee: [.03, .03],
  kickPitch: .8,
  offPitch: .7,
  strike: -.3,
  leanX: 0,
  leanZ: 0,
  plant: 0,
  outside: 0,
  propX: 0,
  propZ: 0,
  slide: 0,
  thigh: 108,
  cross: false,
  stop: "stride",
  brake: 30,
  load: 0,
  patience: .12,
  quick: 1,
  tape: null,
  scale: .0195,
  toe: .16,
  kick: 0,
  knees: 1,
  heels: 1,
  offX: 0,
  offZ: 0,
  hip: .95,
  jx: [0, 0],
  jz: [0, 0],
  jy: [.9, .9]
});
const kickPitch = 14;
const kickTip = .6;
const kickEnvelope = phase => {
  const value = Math.pow(phase, .7);
  const value2 = 4 * value * (1 - value);
  return value2 * value2;
};
// Estimate how far a plant has progressed from travel along the stride and remaining trailing reach, returning zero for stance travel of 0.3 court units or less and capping the result at one.
const estimateStanceProgress = (foot, input, directionX, directionZ, stanceTravel, plantLead) => {
  if (stanceTravel <= .3) {
    return 0;
  }
  const alongTrack = (input.x - foot.x) * directionX + (input.z - foot.z) * directionZ;
  const signedTrail = alongTrack > 0 ? Math.hypot(input.x - foot.x, input.z - foot.z) : alongTrack;
  return Math.min(1, Math.max((alongTrack + plantLead) / stanceTravel - .12, 1 + (signedTrail - input.trail) / .28));
};
const stopResponse = 12;
// Predict stopping distance in court units as speed times 1/12 second until speed exceeds deceleration / 12, then use a quadratic curve with matching slope.
const estimateStoppingDistance = (speed, deceleration) => speed > deceleration / stopResponse ? speed * speed / (2 * deceleration) + deceleration / (2 * stopResponse * stopResponse) : speed / stopResponse;
// Blend strike pitch toward a speed-dependent midstance angle in radians, then roll toward the direction-scaled toe-off pitch starting at 40% of stance.
const computeStancePitch = (input, stanceProgress, toeOffScale) => {
  const midstancePitch = .6 * Math.max(0, input.strike) * motionSmoothstep(3, 6, input.speed);
  return motionLerp(input.strike, midstancePitch, motionSmoothstep(0, input.strike > 0 ? .32 : .16, stanceProgress)) + (input.offPitch * toeOffScale - midstancePitch) * Math.pow(motionSmoothstep(.4, 1.02, stanceProgress), 1.25);
};
const facingWeight = (foot, directionX, directionZ) => motionUnit(.3 + directionX * Math.sin(foot.yaw) + directionZ * Math.cos(foot.yaw));
const heelCurve = phase => 5.26 * Math.pow(phase, 1.02) * Math.pow(1 - phase, 1.42);
const kneeCurve = phase => 14.8 * phase * phase * phase * Math.pow(1 - phase, 1.35);
const noStopStep = -2;
const extraStopStep = -1;
const replantDistance = .32;
const replantSeconds = .5;
// List each braking step as forward offset, half-width, yaw in radians, lift and minimum duration in seconds, with all three distances scaled by leg length.
const stopStepPatterns = {
  stride: [[.27, .13, .08, .05, .075], [-.12, .2, .5, .06, .13]],
  jump: [[.17, .22, .14, .13, .14], [.11, .22, .2, .13, .14]],
  slide: [[.5, .1, -.4, .05, .085], [-.27, .2, .75, .04, .14]],
  chop: [[.16, .15, .1, .045, .055], [.22, .16, .15, .045, .07], [.03, .18, .2, .055, .085], [.07, .19, .24, .055, .095]]
};

export { computeStancePitch, createFootPlacementInput, createScriptedStep, estimateStanceProgress, estimateStoppingDistance, extraStopStep, facingWeight, heelCurve, kickEnvelope, kickPitch, kickTip, kneeCurve, newFootState, noStopStep, replantDistance, replantSeconds, stopStepPatterns }
