// Takeoff, finish and release pose recipes. See issues 068.

import { lerpChannels, offsetChannels } from '../poses.js'
import { followThroughPoses, loadingPoses, releasePoses, setPoses } from './poses.js'
import { pushBlend, releaseBlend, shotDipAt, shotReleaseLead, shotSetAt } from './timing.js'
import { motionLerp, motionUnit } from '../../motion/decoder.js'
import { armClavicleAngle, exitTailSeconds } from './exits.js'

const shotTransition = {
  R: [44, 34, -6, 82],
  L: [30, 32, -8, 78]
};
const armsAtRest = {
  R: [10, 13, 0, 34],
  rw: [36, 8, 0],
  L: [8, 13, 0, 32],
  lw: [34, 8, 0]
};
const blendShotArms = (pose, weight) => ({
  ...pose,
  R: lerpChannels(pose.R, shotTransition.R, weight * .7),
  L: lerpChannels(pose.L, shotTransition.L, weight * .7)
});
const liftLowArm = arm => {
  const value = Math.max(0, 60 - arm[0]) * .7;
  return offsetChannels(arm, value, 6 + value * .2, 8, value * .35);
};
const followWithGuide = new Set(["splash", "stream", "barrier", "beat", "tip"]);
function followThroughKeys(style) {
  const follow = followThroughPoses[style.follow];
  const value = follow.length - 1;
  const [, value2] = follow[0];
  const value3 = value ? follow[value - 1][1] : value2;
  const value4 = style.help ?? 0;
  const matches = value4 > 0;
  const apply = (values, lw) => followWithGuide.has(style.follow) ? follow : follow.map(([item, item2], index) => [item, {
    ...item2,
    L: values[Math.min(index, values.length - 1)],
    lw,
    lf: [6, -22]
  }]);
  switch (style.hands) {
    case "drop":
      return [[.06, value2], [.21, {
        ...value2,
        R: [88, 32, -6, 46],
        rw: [70, 30, 0],
        L: [52, 30, -18, 64],
        lw: [14, 0, 0]
      }], [.36, {
        R: [24, 20, -4, 58],
        rw: [34, 8, 0],
        L: [14, 22, -4, 54],
        lw: [22, 4, 0]
      }]];
    case "wing":
      return apply([[104, 40, -14, 54], [70, 60, 2, 48], [38, 46, 2, 56]], [6, -10, 0]);
    case "guard":
      return apply([[126, 8, -34, 44], [130, 24, -20, 28], [108, 32, -10, 48]], [-4, -12, 0]);
    case "long":
      return [...follow.slice(0, value), [follow[value][0], {
        ...value3,
        R: offsetChannels(value3.R, -7, 1, 0, 5),
        L: followWithGuide.has(style.follow) ? lerpChannels(value3.L, follow[value][1].L, .6) : [22, 24, -10, 52]
      }]];
    case "steer":
      return [[.065, value2], [.26, {
        R: matches ? [148, -12, -16, 12] : [132, 74, 4, 10],
        rw: [66, 38, 0],
        rf: [12, -14],
        L: matches ? [118, 78, 8, 18] : [142, -18, -36, 34],
        lw: [10, -12, 0],
        lf: [4, -26]
      }], [.42, {
        R: matches ? [118, -10, -18, 28] : [94, 92, 8, 18],
        rw: [60, 16, 0],
        L: matches ? [86, 88, 8, 22] : [114, -12, -36, 46],
        lw: [10, 0, 0]
      }]];
    default:
      return follow;
  }
}
// Time both arms, wrists, fingers and shoulders from the dip through the set and ideal release, inserting a pause or hitch before the follow-through when the style calls for it.
function buildShotArmTracks(shotStyle2, shotTiming) {
  const loadPose = loadingPoses[shotStyle2.load];
  const setPose = setPoses[shotStyle2.set];
  const releasePose = releasePoses[shotStyle2.let];
  const followThroughKeys2 = followThroughKeys(shotStyle2);
  const idealReleaseAt = shotTiming.ideal;
  const setAt = shotSetAt(shotStyle2, shotTiming);
  const extensionAt = shotReleaseLead(shotTiming);
  const dipAt = shotDipAt(shotStyle2, shotTiming);
  const midLiftAt = motionLerp(dipAt, setAt, .5);
  const setEasing = shotStyle2.way === "flow" ? "flow" : "out";
  const recoveryWeight = shotStyle2.hands === "long" ? 0 : motionUnit((shotStyle2.keep - 3.2) / 3);
  const lastFollowPose = followThroughKeys2[followThroughKeys2.length - 1][1];
  const recoveryKeys = [...followThroughKeys2.map(([item, item2]) => [idealReleaseAt + item, item2]), [shotTiming.dur, blendShotArms(lastFollowPose, recoveryWeight)], [shotTiming.dur + .3, blendShotArms(lastFollowPose, recoveryWeight < .5 ? recoveryWeight + .25 : 1.4)], [shotTiming.dur + exitTailSeconds, armsAtRest]];
  const buildPauseOrHitchKeys = value => shotStyle2.way === "rest" ? [[motionLerp(setAt, extensionAt, .36), offsetChannels(value, 4, 0, 0, -3), "push"]] : shotStyle2.way === "hitch" ? [[motionLerp(setAt, extensionAt, .26), offsetChannels(value, -13, 2, 0, 8)], [motionLerp(setAt, extensionAt, .5), offsetChannels(value, 6, 0, 0, -6)]] : [];
  const buildArmKeys = value => [[0, value === "L" ? liftLowArm(loadPose.L) : offsetChannels(loadPose.R, 8)], [dipAt + .012, offsetChannels(loadPose[value], -5, 1, 0, -5), "out"], [midLiftAt + .01, lerpChannels(loadPose[value], setPose[value], .5)], [setAt, setPose[value], setEasing], ...buildPauseOrHitchKeys(setPose[value]), [extensionAt, lerpChannels(setPose[value], releasePose[value], value === "R" ? pushBlend : .72)], [idealReleaseAt, lerpChannels(setPose[value], releasePose[value], value === "R" ? releaseBlend : 1), "push"], ...recoveryKeys.map(([item, item2], index) => [item, item2[value], index ? "flow" : "out"])];
  const wristCockDeg = Math.max(-74, setPose.rw[1] - 28);
  const rightFingerPose = value => value.rf ?? [22, 2];
  return {
    R: buildArmKeys("R"),
    L: buildArmKeys("L"),
    rw: [[0, loadPose.rw], [dipAt + .03, offsetChannels(loadPose.rw, 0, -6)], [midLiftAt + .02, [motionLerp(loadPose.rw[0], setPose.rw[0], .6), Math.min(loadPose.rw[1], setPose.rw[1]) - 14, 0]], [setAt + .02, setPose.rw], [extensionAt - .02, [setPose.rw[0], wristCockDeg, 0]], [idealReleaseAt, lerpChannels([setPose.rw[0], wristCockDeg, 0], releasePose.rw, .4), "push"], ...recoveryKeys.map(([item, item2], index) => [item, item2.rw, index ? "flow" : "out"])],
    lw: [[0, loadPose.lw], [midLiftAt, lerpChannels(loadPose.lw, setPose.lw, .5)], [setAt, setPose.lw], [idealReleaseAt, releasePose.lw], ...recoveryKeys.map(([item, item2]) => [item, item2.lw ?? [8, -4, 0]])],
    rf: [[0, [16, -16]], [setAt, [10, -22]], [idealReleaseAt, [8, -16]], ...recoveryKeys.map(([item, item2]) => [item, rightFingerPose(item2)])],
    lf: [[0, [14, -16]], [setAt, [10, -20]], [idealReleaseAt - .03, [4, -26]], ...recoveryKeys.map(([item, item2]) => [item, item2.lf ?? [16, -10]])],
    rc: [[0, [0, 0]], [dipAt, [-1, 2]], [setAt, [armClavicleAngle(setPose.R) + 1, 4]], [idealReleaseAt, [armClavicleAngle(releasePose.R) + 2, 5]], ...recoveryKeys.map(([item, item2]) => [item, [armClavicleAngle(item2.R) + 1, 3]])],
    lc: [[0, [0, 2]], [dipAt, [-1, 3]], [setAt, [armClavicleAngle(setPose.L), 4]], [idealReleaseAt, [armClavicleAngle(releasePose.L), 1]], ...recoveryKeys.map(([item, item2]) => [item, [armClavicleAngle(item2.L), 0]])]
  };
}

export { buildShotArmTracks, followThroughKeys, followWithGuide, liftLowArm }
