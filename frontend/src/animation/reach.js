// Body motion, transfer, contact and reaction tracks. See issues 067.

import { motionSmoothstep } from '../motion/decoder.js'

// Build a reach for hand 0 (left) or 1 (right) before mirroring, using nine smoothstep samples per ramp around a full-weight interval with default fades of 0.07 s in and 0.15 s out.
const buildHandReachWindow = (handIndex, startSeconds, endSeconds, target, peakWeight, fadeOutSeconds = .15, fadeInSeconds2 = .07) => {
  const buildRamp = (x, y, z, w) => Array.from({
    length: 9
  }, (first, second) => ({
    k: handIndex,
    at: target,
    from: x + (y - x) * second / 9,
    to: x + (y - x) * (second + 1) / 9,
    w: peakWeight * (z + (w - z) * motionSmoothstep(0, 1, (second + .5) / 9))
  }));
  return [...buildRamp(startSeconds, startSeconds + fadeInSeconds2, 0, 1), {
    k: handIndex,
    at: target,
    from: startSeconds + fadeInSeconds2,
    to: endSeconds - fadeOutSeconds,
    w: peakWeight
  }, ...buildRamp(endSeconds - fadeOutSeconds, endSeconds, 1, 0)];
};

export { buildHandReachWindow }
