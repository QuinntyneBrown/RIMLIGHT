// Takeoff, finish and release pose recipes. See issues 068.

import { releasePoses, setPoses } from './poses.js'
import { heldBallKey } from '../poses.js'
import { motionClamp } from '../../motion/decoder.js'

// Keep two hands on the ball through the set and remove the guide hand 35 ms before ideal release only when the release pose has no second grip.
const buildShotGripKeys = (shotStyle2, shotTiming) => {
  const setGuideNormal = setPoses[shotStyle2.set].m ?? shootingGrip;
  const releaseGuideNormal = releasePoses[shotStyle2.let].m;
  return [heldBallKey(0, "r2", {
    m: shootingGrip
  }), heldBallKey(shotDipAt(shotStyle2, shotTiming), "r2", {
    m: shootingGrip
  }), heldBallKey(shotSetAt(shotStyle2, shotTiming), "r2", {
    m: setGuideNormal
  }), ...(releaseGuideNormal ? [] : [heldBallKey(shotTiming.ideal - .035, "r")]), heldBallKey(shotTiming.dur - .05, releaseGuideNormal ? "r2" : "r", {
    m: releaseGuideNormal ?? shootingGrip
  })];
};
const shootingGrip = [.96, .02, .18];
const dipOffset = 2;
const shotDipAt = (style, clock) => style.dip ?? motionClamp(clock.liftoff - (style.low + dipOffset) / 95, clock.liftoff - .115, clock.liftoff - .075);
const shotSetAt = (style, clock) => clock.ideal - .2 + (style.top - .34) * .6;
const shotReleaseLead = clock => clock.ideal - .05;
const pushBlend = .8;
const releaseBlend = .88;
const neutralShotLegs = [[1, 2, 5, 11], [4, 2, 5, 15], [42, 0], [44, 0]];

export { buildShotGripKeys, neutralShotLegs, pushBlend, releaseBlend, shootingGrip, shotDipAt, shotReleaseLead, shotSetAt }
