// Framing presets, transforms and camera controller. See issues 089.

import { lerp, saturate, smoothstep } from '../match/math.js'
import { athleteActions, courtDimensions } from '../catalog/rules.js'
import { blocks, brokenAnkles, knockedDown } from '../catalog/moves.js'

// Copy position, orientation in radians and vertical field of view in degrees into a reusable pose before blending or applying effects.
const copyCameraPose = (target, source) => {
  target.x = source.x;
  target.y = source.y;
  target.z = source.z;
  target.yaw = source.yaw;
  target.pitch = source.pitch;
  target.roll = source.roll;
  target.fov = source.fov;
};
// Set position limits, framing, team weights and action emphasis for four sideline cameras, using high as the preset key for Rooftop.
const framingPresets = {
  playmaker: {
    y: 6.6,
    z: 17,
    from: -4.5,
    to: 3,
    low: 4.6,
    near: 12.8,
    set: .29,
    run: .225,
    least: .158,
    mates: 1,
    foes: .94,
    hang: 1,
    drama: 1
  },
  street: {
    y: 3.2,
    z: 13.6,
    from: -8,
    to: 6,
    low: 2.7,
    near: 11.2,
    set: .32,
    run: .29,
    least: .2,
    mates: .8,
    foes: .6,
    hang: 0,
    drama: 1
  },
  broadcast: {
    y: 7.8,
    z: 17,
    from: -1.5,
    to: 1,
    low: 6.4,
    near: 15.2,
    set: .185,
    run: .17,
    least: .125,
    mates: 1,
    foes: 1,
    hang: 1,
    drama: .6
  },
  high: {
    y: 9,
    z: 17,
    from: -1.5,
    to: 1,
    low: 8.6,
    near: 16.4,
    set: .12,
    run: .115,
    least: .09,
    mates: 1,
    foes: 1,
    hang: 1,
    drama: .35
  }
};
// Scale target athlete height on screen by distance setting and divide the Baseline setback by the same factor.
const focusScale = {
  near: 1.17,
  normal: 1,
  far: .92
};
// Widen Far framing after fitting by multiplying the tangent of half the vertical field of view by 1.08.
const lensScale = {
  near: 1,
  normal: 1,
  far: 1.08
};
const radiansPerDegree = Math.PI / 180;
const smootherStep = fraction => fraction * fraction * fraction * (fraction * (fraction * 6 - 15) + 10);
const smoothMinimum = (left, right, radius) => {
  const value = saturate(.5 + (right - left) / (2 * radius));
  return lerp(right, left, value) - radius * value * (1 - value);
};
const smoothBound = (value, limit, radius) => smoothMinimum(limit, -smoothMinimum(limit, -value, radius), radius);
const weightOverflow = (overflow, weight) => overflow > 0 ? overflow * weight : overflow / weight;
const correctOverflow = (positive, negative) => positive > 0 ? negative > 0 ? (positive - negative) / 2 : Math.min(positive, (positive - negative) / 2) : negative > 0 ? -Math.min(negative, (negative - positive) / 2) : 0;
const safeHalfWidth = .955;
const safeTop = .92;
const safeBottom = .91;
const edgeHeight = .79;
const edgeThreshold = .42;
const framingHeight = 1.9;
const nearHoopX = 12.6;
const farHoopX = 15;
const trailingHoopX = 13.5;
const baselineLimit = courtDimensions.boundX - .8;
const minimumCameraHeight = 2.2;
const minLens = .52;
const minLensWidth = 1.05;
const dunkEmphasis = [.7, 1, 1];
const framingCapacity = 9;
const lensIsFinishing = athlete => athlete.act === athleteActions.Dunk || athlete.act === athleteActions.Oop;
const isHighBlock = athlete => athlete.act === athleteActions.Block && (athlete.big ?? 0) > .5 && athlete.actT < blocks[1].apex + .1 && athlete.actK === 0;
const visibleHeight = (athlete, height) => {
  const value = athlete.act === athleteActions.Knocked ? knockedDown : athlete.act === athleteActions.Ankles ? brokenAnkles : null;
  if (value) {
    return height * (1 - .62 * smoothstep(value.downAt - .25, value.downAt, athlete.actT) * smoothstep(value.dur - .4, value.getUpAt, athlete.actT));
  }
  return height;
};
function initialFraming() {
  return {
    x: 0,
    y: 6,
    z: 17,
    yaw: Math.PI,
    pitch: -.3,
    t: .25,
    need: .25,
    c: 0
  };
}
// Use a nominal 11 m setback and 5.8 m height for Baseline before distance and turn adjustments, with framing weights of 1 for teammates and 0.8 for opponents.
const baselinePreset = {
  dist: 11,
  y: 5.8,
  to: -4.5,
  set: .235,
  least: .15,
  mates: 1,
  foes: .8
};
const replayVerticalLimit = .81;
const cinematicDepth = 8.2;
const cinematicMixSeconds = 1.8;
const replayHands = ["handL", "handR"];
const replayAngles = 29;
const replayAngleStep = .14;
const replayResponse = 11;
const cinematicDuration = {
  intro: 4,
  replay: 3.4,
  win: 6
};
const stillCamera = {
  x: 0,
  y: 0,
  roll: 0,
  fov: 0
};

export { baselineLimit, baselinePreset, cinematicDepth, cinematicDuration, cinematicMixSeconds, copyCameraPose, correctOverflow, dunkEmphasis, edgeHeight, edgeThreshold, farHoopX, focusScale, framingCapacity, framingHeight, framingPresets, initialFraming, isHighBlock, lensIsFinishing, lensScale, minLens, minLensWidth, minimumCameraHeight, nearHoopX, radiansPerDegree, replayAngleStep, replayAngles, replayHands, replayResponse, replayVerticalLimit, safeBottom, safeHalfWidth, safeTop, smoothBound, smoothMinimum, smootherStep, stillCamera, trailingHoopX, visibleHeight, weightOverflow }
