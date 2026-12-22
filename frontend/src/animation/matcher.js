// Individual style, gestures, samples and blending. See issues 065.

import { captureHz, contactTicksPerFrame, dampingFactor, decaySpring, elbowBend, featureCount, featureWeights, footChannels, footHeightFeatures, footLiftFeatures, footOffset, footPositionFeatures, footSideways, footVelocityFeatures, futureSeconds, headingFeatures, hipHeightFeature, hipSpeedFeature, hipY, leanFeature, leftArm, leftLeg, motionClamp, motionLerp, motionPace, motionSmoothstep, motionUnit, pelvisPitch, pelvisRoll, pelvisYaw, plantFeatures, poseSize, recordedChannels, recordedPoseChannels, rightArm, rootVelocity, sampleMotionFrame, shoulderPitch, shoulderSpread, spinePitch, spineYaw, toeFeatures, twistFeature, unitsPerMeter, velocityFeatures } from '../motion/decoder.js'
import { getMotion } from '../motion/load.js'

const createMotionQuery = () => ({
  way: new Float64Array(8),
  turn: new Float64Array(3),
  shoe: new Float64Array(12),
  down: [true, true],
  tip: new Float64Array(2),
  hip: 0,
  rise: 0,
  bow: 0,
  yaw: 0,
  going: false,
  guard: 0,
  ball: 0,
  blaze: 0,
  pose: new Float64Array(poseSize),
  fresh: true,
  time: 0
});
const matcherMirrorChannels = new Int32Array(featureCount);
const matcherMirrorSigns = new Float64Array(featureCount).fill(1);
for (let index9 = 0; index9 < featureCount; index9++) {
  matcherMirrorChannels[index9] = index9;
}
for (const [item3, item4] of [[footPositionFeatures, 2], [footHeightFeatures, 1], [footVelocityFeatures, 2], [footLiftFeatures, 1], [plantFeatures, 1], [toeFeatures, 1]]) {
  for (let index10 = 0; index10 < item4; index10++) {
    matcherMirrorChannels[item3 + index10] = item3 + item4 + index10;
    matcherMirrorChannels[item3 + item4 + index10] = item3 + index10;
    if (item4 === 2 && index10 === 0) {
      matcherMirrorSigns[item3] = matcherMirrorSigns[item3 + 2] = -1;
    }
  }
}
matcherMirrorSigns[twistFeature] = -1;
for (let index11 = 0; index11 < 4; index11++) {
  matcherMirrorSigns[velocityFeatures + index11 * 2 + 1] = -1;
}
for (let index12 = 0; index12 < 3; index12++) {
  matcherMirrorSigns[headingFeatures + index12] = -1;
}
const matchingDamping = recordedPoseChannels.map(item => item < pelvisPitch ? 15 : item < leftArm ? 13 : item < leftLeg ? 11.5 : 16);
const centeredChannels = [pelvisPitch, pelvisYaw, pelvisRoll, spineYaw];
const limbSamples = [[spineYaw, .55], [spinePitch, .4], [leftArm + shoulderPitch, .3], [leftArm + shoulderSpread, .3], [leftArm + elbowBend, .18], [rightArm + shoulderPitch, .3], [rightArm + shoulderSpread, .3], [rightArm + elbowBend, .18]].map(([item, item2]) => {
  const value = item < leftArm ? item : item < rightArm ? item + rightArm - leftArm : item - rightArm + leftArm;
  return {
    c: item,
    w: item2 * (Math.PI / 180) ** 2,
    at: recordedPoseChannels.indexOf(item),
    from: recordedPoseChannels.indexOf(value),
    sign: item === spineYaw ? -1 : 1
  };
});
const midpointSamples = [[pelvisPitch, 0, 11], [spinePitch, 0, 5], [spineYaw, .45, 0], [pelvisYaw, .35, 0], [hipY, .6, -1.8], [leftArm + shoulderPitch, .75, -2], [rightArm + shoulderPitch, .75, -2], [leftArm + elbowBend, .25, 4], [rightArm + elbowBend, .25, 4], [leftArm + shoulderSpread, .2, 5], [rightArm + shoulderSpread, .2, 5]].map(([item, more, by]) => {
  const at = recordedPoseChannels.indexOf(item);
  const value = item < leftArm ? item : item < rightArm ? item + rightArm - leftArm : item - rightArm + leftArm;
  return {
    c: item,
    at,
    from: recordedPoseChannels.indexOf(value),
    sign: item === spineYaw || item === pelvisYaw ? -1 : 1,
    more,
    by
  };
});
const wrapStyleAngle = degrees => {
  degrees -= 360 * Math.round(degrees / 360);
  const value = Math.abs(degrees);
  if (value < 32) {
    return degrees;
  }
  return Math.sign(degrees) * 32 * (180 - value) / 148;
};
const midpointIndex = {
  ST: 2,
  PY: 3,
  HY: 4,
  FLEX: 5,
  ELB: 7
};
const matchIntervalSeconds = .12;
const minimumReelSeconds = .45;
const reelEndMarginSeconds = .45;
const transitionCostScale = .25;
const transitionCostBias = .4;
const maxStrayCost = 2;
const strayThreshold = 1.2;
const minPaceScale = .8;
const maxPaceScale = 1.6;
const pacePenaltyWeight = 3;
const paceFloor = .5;
const lagRatio = 1.45;
const lagSpeedThreshold = 5;
const restPenaltyWeight = 4;
const recentReelCapacity = 10;
const lagDecayRate = 17;
const matchRandom = (seed, matchIndex) => {
  let result = Math.imul(seed ^ Math.imul(matchIndex + 1, 2654435761), 2246822507);
  result = Math.imul(result ^ result >>> 13, 3266489909);
  return ((result ^ result >>> 16) >>> 0) / 4294967296;
};
const targetSpeed = query => (Math.hypot(query.way[0], query.way[1]) + Math.hypot(query.way[2], query.way[3])) / 2;
const paceRatio = (targetPace, recordedPace) => recordedPace < .35 && targetPace < .35 ? 1 : motionClamp(targetPace / Math.max(recordedPace, .35), minPaceScale, maxPaceScale);
const pacePenalty = (targetPace, recordedPace) => {
  const ratio = Math.max(targetPace, paceFloor) / Math.max(recordedPace, paceFloor);
  return pacePenaltyWeight * (ratio - 1) * (ratio - 1) / ratio;
};
// Score both reel orientations against movement and ball hand, keeping the cached library and reel preferences across matcher resets while clearing recent matches and transition offsets.
let AthleteMotionMatcher = class {
  constructor(athleteSeed, actorPrefix = "", turnoverScale = 1) {
    this.id = athleteSeed;
    this.actor = actorPrefix;
    this.turnover = turnoverScale;
  }
  static off = false;
  on = false;
  began = false;
  jumped = false;
  ended = false;
  flows = false;
  lib = null;
  reel = null;
  at = 0;
  mirror = false;
  rate = 1;
  stride = 1;
  hurry = 0;
  now = new Float64Array(recordedChannels);
  speed = new Float64Array(recordedChannels);
  pose = new Float64Array(poseSize);
  bows = 0;
  down = [true, true];
  skips = [false, false];
  since = new Float64Array(2);
  left = new Float64Array(2);
  half = new Float64Array(2);
  drift = new Float64Array(4);
  lead = new Float64Array(2);
  phase = 0;
  lacks = new Float64Array(2);
  lacksV = new Float64Array(2);
  lag = new Float64Array(2);
  cost = 0;
  searches = 0;
  stay = 0;
  why = "";
  off = new Float64Array(footOffset);
  offV = new Float64Array(footOffset);
  tmp = new Float64Array(recordedChannels);
  tmpV = new Float64Array(recordedChannels);
  q = new Float64Array(featureCount);
  qm = new Float64Array(featureCount);
  limb = new Float64Array(limbSamples.length);
  bias = new Float64Array(0);
  played = 0;
  waits = 0;
  rests = 0;
  count = 0;
  been = new Int32Array(recentReelCapacity).fill(-1e3);
  beenAt = 0;
  like = new Map();
  found = {
    row: 0,
    mirror: false,
    cost: 0
  };
  release(value4) {
    const value5 = this.fall(value4, this.at * contactTicksPerFrame);
    if (value5 >= 0 && this.lead[value4] === 0) {
      this.lead[value4] = Math.max(.03, this.reel.falls[value5 + 2] / contactTicksPerFrame - this.at + .01);
    }
  }
  reset() {
    this.lead.fill(0);
    this.lacks.fill(0);
    this.lacksV.fill(0);
    this.acts = this.on = this.began = this.jumped = this.ended = false;
    this.hurry = 0;
    this.rests = 0;
    this.off.fill(0);
    this.offV.fill(0);
    this.been.fill(-1e3);
  }
  acts = false;
  leaps = 1 / 0;
  stops = false;
  act(reel, frame, playbackRate, mirrored, targetPace, restart, widthScale = 1) {
    this.skips[0] = this.skips[1] = this.ended = false;
    this.lacks.fill(0);
    this.began = restart && !this.on;
    this.jumped = restart && this.on;
    const previousFrame = this.at;
    const reelPace = motionPace(reel, frame);
    this.on = this.acts = true;
    this.reel = reel;
    this.at = Math.min(Math.max(frame, 0), reel.n - 1.001);
    this.mirror = mirrored;
    this.hurry = 0;
    this.rate = Math.max(.05, playbackRate);
    if (restart) {
      this.lead.fill(0);
    } else {
      this.catchUp(previousFrame);
    }
    this.stride = reelPace > .6 ? motionClamp(targetPace / (reelPace * this.rate), .4, 1.7) : 1;
    sampleMotionFrame(reel, this.at, mirrored, this.now, this.speed);
    this.ahead();
    if (widthScale !== 1) {
      for (let index16 = footOffset; index16 < footOffset + 2 * footChannels; index16 += footChannels) {
        this.now[index16 + footSideways] *= widthScale;
        this.speed[index16 + footSideways] *= widthScale;
      }
    }
    for (let index17 = 0; index17 < footOffset; index17++) {
      this.pose[recordedPoseChannels[index17]] = index17 === hipY ? Math.min(2, this.now[index17]) : this.now[index17];
    }
    this.ground();
  }
  step(deltaSeconds, query) {
    this.began = this.jumped = this.ended = this.flows = this.skips[0] = this.skips[1] = this.stops = false;
    this.leaps = 1 / 0;
    if (this.acts) {
      this.acts = false;
      if (!query.going || !this.lib) {
        this.on = false;
        this.ended = true;
        return;
      }
      this.off.fill(0);
      this.offV.fill(0);
      this.rests = 0;
      this.floats = 0;
      this.beat = this.rate;
      this.why = "act";
      this.idle = false;
      this.search(query, true);
      this.go(true, query);
    }
    if (!this.on && !query.going || !(this.lib ??= getMotion())) {
      return;
    }
    if (!this.on) {
      this.on = this.began = true;
      this.off.fill(0);
      this.offV.fill(0);
      this.rests = 0;
      this.rate = this.stride = this.beat = 1;
      this.floats = 0;
      this.reel = null;
      this.idle = false;
      this.search(query, true);
      this.go(false, query);
    } else {
      const at = this.at;
      for (let index16 = 0; index16 < footOffset; index16++) {
        if (this.off[index16] !== 0 || this.offV[index16] !== 0) {
          decaySpring(this.off, this.offV, index16, matchingDamping[index16], deltaSeconds);
        }
      }
      this.at += deltaSeconds * captureHz * this.rate * (1 + this.hurry);
      this.catchUp(at);
      if (this.reel.loop && this.at >= this.reel.loop[1]) {
        this.at -= this.reel.loop[1] - this.reel.loop[0];
      }
      this.played += deltaSeconds;
      this.waits -= deltaSeconds;
      this.rests = query.going ? 0 : this.rests + deltaSeconds;
      const reel = this.reel;
      const matches = this.at > reel.n - 1.5;
      const value4 = this.astray(query);
      const value5 = !query.going && this.rests > .04 && this.lib.rest[reel.row + Math.min(reel.n - 1, Math.round(this.at))] > .25 && this.played > .15;
      const value6 = targetSpeed(query);
      const lags = value6 > lagSpeedThreshold && value6 > lagRatio * motionPace(reel, this.at) && this.played > .12 && this.waits < matchIntervalSeconds * .5;
      if (this.exit >= 0 && this.at >= reel.on[this.exit][0] && this.link(query)) {
        this.waits = matchIntervalSeconds;
        this.why = "on";
      } else {
        if (matches || lags || this.waits <= 0 && (value5 || this.played > minimumReelSeconds) || value4 > Math.max(maxStrayCost, this.strays + strayThreshold) && this.played > .07 && this.waits < matchIntervalSeconds * .6) {
          this.waits = matchIntervalSeconds * (.85 + .3 * matchRandom(this.id, this.count));
          this.why = matches ? "end" : value5 ? "rest" : lags ? "lags" : this.played <= minimumReelSeconds ? "plan" : "better";
          this.idle = !query.going;
          this.lags = lags;
          if (this.search(query, matches)) {
            this.go(true, query);
          }
        }
      }
      this.at = Math.min(this.at, this.reel.n - 1);
      if (!this.jumped || this.flows) {
        this.pace(deltaSeconds, query);
      }
    }
    this.hurry = 0;
    const speedWeight = motionSmoothstep(4.5, 6.5, targetSpeed(query));
    for (let index17 = 0; index17 < 2; index17++) {
      if (!query.down[index17] && this.lead[index17] === 0) {
        const value7 = this.at * contactTicksPerFrame;
        const value8 = this.fall(index17, value7);
        const falls = this.reel.falls;
        if (value8 >= 0 && value7 >= falls[value8 + 1] && falls[value8 + 2] - value7 < (query.shoe[4 + index17] > .05 ? motionLerp(.11, .04, speedWeight) : motionLerp(.05, .025, speedWeight)) * captureHz * contactTicksPerFrame * this.rate) {
          this.release(index17);
          this.skips[index17] = true;
        }
      }
    }
    sampleMotionFrame(this.reel, this.at, this.mirror, this.now, this.speed);
    this.ahead();
    for (let index18 = 0; index18 < footOffset; index18++) {
      this.pose[recordedPoseChannels[index18]] = this.now[index18] + this.off[index18];
    }
    for (const centeredChannel of centeredChannels) {
      if (Math.abs(this.pose[centeredChannel]) > 250) {
        this.pose[centeredChannel] -= 360 * Math.round(this.pose[centeredChannel] / 360);
      }
    }
    this.ground();
    this.balance(deltaSeconds, query);
    this.blaze(query.blaze * motionSmoothstep(2.4, 3.6, motionPace(this.reel, this.at)), deltaSeconds);
    const trunkPitch = this.pose[pelvisPitch] + this.pose[spinePitch];
    this.bows = this.began ? trunkPitch : this.bows + (trunkPitch - this.bows) * dampingFactor(2.6, deltaSeconds);
    const nearlyStill = Math.hypot(this.now[rootVelocity], this.now[rootVelocity + 1]) < .28 * unitsPerMeter;
    if (!query.going && query.down[0] && query.down[1] && (this.rests > .1 && nearlyStill && this.down[0] && this.down[1] || this.rests > .9)) {
      this.on = false;
      this.ended = true;
    }
  }
  exit = -1;
  link(query) {
    const reel = this.reel;
    const [exitFrame, nextReelIndex, entryFrame, flipFlag] = reel.on[this.exit];
    const {
      found: match,
      lib: library
    } = this;
    const nextReel = library.reels[nextReelIndex];
    const nextMirror = this.mirror !== (flipFlag === 1);
    const nextRow = nextReel.row + entryFrame;
    const targetPace = targetSpeed(query);
    this.exit = -1;
    if (targetPace > lagSpeedThreshold && targetPace > lagRatio * library.pace[nextRow]) {
      return false;
    }
    this.query(query);
    this.weigh(query);
    const nextQuery = nextMirror ? this.qm : this.q;
    const currentQuery = this.mirror ? this.qm : this.q;
    const currentRow = reel.row + Math.min(reel.n - 1, Math.round(this.at));
    const nextScale = paceRatio(targetPace, library.pace[nextRow]);
    const currentScale = paceRatio(targetPace, library.pace[currentRow]);
    const transitionCost = this.off_(nextQuery, nextRow * featureCount, library.desc, nextScale, true, 1 / 0) + pacePenalty(targetPace, library.pace[nextRow]) + this.bias[nextReelIndex * 2 + (nextMirror ? 1 : 0)];
    const stayCost = this.off_(currentQuery, currentRow * featureCount, library.desc, currentScale, true, 1 / 0) + pacePenalty(targetPace, library.pace[currentRow]) + this.bias[library.reels.indexOf(reel) * 2 + (this.mirror ? 1 : 0)];
    if (transitionCost > Math.max(1.8, stayCost + .4)) {
      return false;
    }
    match.row = nextRow;
    match.mirror = nextMirror;
    match.cost = transitionCost;
    this.stay = stayCost;
    this.flows = true;
    this.go(true, query, Math.min(1.5, Math.max(0, this.at - exitFrame)));
    return true;
  }
  draw() {
    const {
      on
    } = this.reel;
    const value4 = matchRandom(this.id + 77, this.count + this.beenAt * 13);
    let exit = -1;
    for (let index16 = 0; index16 < on.length; index16++) {
      if (on[index16][0] > this.at + 2 && (exit < 0 || value4 > .55 + .25 * (index16 - 1))) {
        exit = index16;
      }
    }
    this.exit = exit;
  }
  mids = new Float64Array(midpointSamples.length);
  hot = 0;
  blaze(first, second) {
    const {
      pose,
      reel,
      mirror,
      mids
    } = this;
    const value4 = this.began ? 1 : dampingFactor(5, second);
    this.hot += (first - this.hot) * (this.began ? 1 : dampingFactor(9, second));
    for (let index16 = 0; index16 < midpointSamples.length; index16++) {
      const midpointSample = midpointSamples[index16];
      mids[index16] += ((mirror ? midpointSample.sign * reel.mean[midpointSample.from] : reel.mean[midpointSample.at]) - mids[index16]) * value4;
      if (this.hot > .004) {
        pose[midpointSample.c] += this.hot * (midpointSample.more * (midpointSample.c === pelvisYaw || midpointSample.c === spineYaw ? wrapStyleAngle(pose[midpointSample.c] - mids[index16]) : pose[midpointSample.c] - mids[index16]) + midpointSample.by);
      }
    }
  }
  balance(first, second) {
    const reel = this.reel;
    const minValue = Math.min(reel.n - 2, Math.floor(this.at));
    const minValue2 = Math.min(1, this.at - minValue);
    const desc = this.lib.desc;
    const value4 = (reel.row + minValue) * featureCount;
    for (let index16 = 0; index16 < 2; index16++) {
      const value5 = value4 + velocityFeatures + index16;
      const value6 = value5 + 4;
      const value7 = desc[value5] + (desc[value5 + featureCount] - desc[value5]) * minValue2;
      const value8 = ((desc[value6] + (desc[value6 + featureCount] - desc[value6]) * minValue2) / featureWeights[velocityFeatures + 4 + index16] - value7 / featureWeights[velocityFeatures + index16]) * (index16 && this.mirror ? -1 : 1);
      const ratio = (second.way[4 + index16] - second.way[index16] - value8) / futureSeconds[1];
      if (this.began) {
        this.lacks[index16] = ratio;
        this.lacksV[index16] = 0;
        continue;
      }
      this.lag[index16] = this.lacks[index16] - ratio;
      decaySpring(this.lag, this.lacksV, index16, lagDecayRate, first);
      this.lacks[index16] = ratio + this.lag[index16];
    }
  }
  ahead() {
    const {
      tmp,
      tmpV,
      now,
      speed
    } = this;
    for (let index16 = 0; index16 < 2; index16++) {
      if (this.lead[index16] > 0) {
        sampleMotionFrame(this.reel, Math.min(this.reel.n - 1, this.at + this.lead[index16]), this.mirror, tmp, tmpV);
        for (let index17 = footOffset + index16 * footChannels, index18 = index17 + footChannels; index17 < index18; index17++) {
          now[index17] = tmp[index17];
          speed[index17] = tmpV[index17];
        }
      }
    }
  }
  astray(query) {
    const reel = this.reel;
    const futureVelocityOffset = Math.min(reel.n - 1, Math.floor(this.at + futureSeconds[1] * captureHz)) * recordedChannels + rootVelocity;
    const velocityScale = paceRatio(targetSpeed(query), motionPace(reel, this.at)) / unitsPerMeter;
    return Math.hypot(reel.x[futureVelocityOffset] * velocityScale - query.way[4], reel.x[futureVelocityOffset + 1] * (this.mirror ? -velocityScale : velocityScale) - query.way[5]);
  }
  strays = 0;
  idle = false;
  lags = false;
  fall(footIndex, subframe) {
    const reel = this.reel;
    const sourceFoot = this.mirror ? 1 - footIndex : footIndex;
    const {
      falls: contacts
    } = reel;
    let contactIndex = reel.next[Math.min(reel.n - 1, Math.max(0, Math.floor(subframe / contactTicksPerFrame))) * 2 + sourceFoot];
    for (; contactIndex >= 0 && subframe >= contacts[contactIndex + 2];) {
      do {
        contactIndex += 3;
      } while (contactIndex < contacts.length && contacts[contactIndex] !== sourceFoot);
      if (contactIndex >= contacts.length) {
        contactIndex = -1;
      }
    }
    return contactIndex;
  }
  catchUp(value4) {
    const {
      lead,
      at
    } = this;
    const reel = this.reel;
    for (let index16 = 0; index16 < 2; index16++) {
      if (lead[index16] <= 0) {
        continue;
      }
      const value5 = this.fall(index16, (value4 + lead[index16]) * contactTicksPerFrame);
      const value6 = value5 < 0 ? reel.n - 1 : reel.falls[value5 + 1] / contactTicksPerFrame;
      lead[index16] = value6 <= at + .01 || value6 <= value4 ? 0 : lead[index16] * (value6 - at) / (value6 - value4);
      if (lead[index16] < .02) {
        lead[index16] = 0;
      }
    }
  }
  go(blendFromPrevious, query, frameOverrun = 0) {
    const {
      found: match,
      lib: library,
      off: poseOffsets,
      offV: velocityOffsets,
      tmp: nextSample,
      tmpV: nextVelocity,
      now: previousSample,
      speed: previousVelocity,
      been: recentMatches
    } = this;
    const reels = library.reels;
    let reelIndex = 0;
    for (; reelIndex < reels.length - 1 && match.row >= reels[reelIndex + 1].row;) {
      reelIndex++;
    }
    const nextReel = reels[reelIndex];
    const nextFrame2 = match.row - nextReel.row + frameOverrun;
    const previousRate = this.rate * (1 + this.hurry);
    if (blendFromPrevious) {
      sampleMotionFrame(this.reel, Math.min(this.at, this.reel.n - 1), this.mirror, previousSample, previousVelocity);
    }
    this.reel = nextReel;
    this.at = nextFrame2;
    this.mirror = match.mirror;
    this.played = 0;
    this.cost = match.cost;
    this.lead.fill(0);
    this.strays = this.astray(query);
    if (!this.flows) {
      this.pace(1, query);
    }
    if (blendFromPrevious) {
      sampleMotionFrame(nextReel, nextFrame2, match.mirror, nextSample, nextVelocity);
      for (let index16 = 0; index16 < footOffset; index16++) {
        poseOffsets[index16] += previousSample[index16] - nextSample[index16];
        velocityOffsets[index16] += previousVelocity[index16] * previousRate - nextVelocity[index16] * this.rate;
      }
      for (const centeredChannel of centeredChannels) {
        poseOffsets[centeredChannel] -= 360 * Math.round(poseOffsets[centeredChannel] / 360);
      }
      this.jumped = true;
    }
    recentMatches[this.beenAt++ % recentReelCapacity] = match.row * 2 + (match.mirror ? 1 : 0);
    this.draw();
  }
  pace(deltaSeconds, query) {
    const reel = this.reel;
    const velocityOffset = Math.min(reel.n - 1, Math.floor(this.at)) * recordedChannels + rootVelocity;
    const futureVelocityOffset = Math.min(reel.n - 1, Math.floor(this.at) + 4) * recordedChannels + rootVelocity;
    const reelPace = motionPace(reel, this.at);
    const targetPace = targetSpeed(query);
    const decelerating = Math.hypot(reel.x[futureVelocityOffset], reel.x[futureVelocityOffset + 1]) < Math.hypot(reel.x[velocityOffset], reel.x[velocityOffset + 1]) - .1 * unitsPerMeter;
    let targetRate = 1;
    let targetStride = 1;
    let flightAdjustment = 0;
    if (reelPace > .3 || targetPace > .3) {
      const ratio = targetPace / Math.max(reelPace, .35);
      const value4 = motionSmoothstep(1.9, 2.6, reelPace);
      const value5 = motionClamp(ratio, .84, 1.6);
      const value6 = motionLerp(1, this.turnover, motionSmoothstep(3.4, 5.4, targetPace));
      targetRate = ratio < 1 && decelerating ? 1.22 : motionLerp(motionClamp(Math.sqrt(ratio), .84, 1.34), value5, value4);
      targetRate *= (1 - .1 * query.blaze * value4) * value6;
      flightAdjustment = value4 * (1 - motionClamp(1.05 * Math.pow(ratio, .4) * (1 - .12 * query.blaze), .8, 1.3) * value6 / targetRate);
      const {
        falls,
        next
      } = reel;
      let result2 = 0;
      for (let index16 = 0; index16 < 2; index16++) {
        const value7 = next[Math.min(reel.n - 1, Math.floor(this.at)) * 2 + index16];
        if (value7 >= 0) {
          result2 = Math.max(result2, Math.min(falls[value7 + 2], falls[value7 + 1] + 60) - falls[value7 + 1]);
        }
      }
      targetRate = Math.max(targetRate, Math.min(1.6, targetPace * result2 / (captureHz * contactTicksPerFrame * 1.02)));
      targetStride = motionClamp(ratio / targetRate, .3, 1.65);
    }
    const blendWeight = deltaSeconds >= 1 ? 1 : dampingFactor(11, deltaSeconds);
    this.beat += (targetRate - this.beat) * blendWeight;
    this.stride += (targetStride - this.stride) * blendWeight;
    this.flies += (flightAdjustment - this.flies) * blendWeight;
    const airborne = this.down[0] || this.down[1] ? 0 : 1;
    this.floats += (airborne - this.floats) * (deltaSeconds >= 1 ? 1 : dampingFactor(34, deltaSeconds));
    this.rate = this.beat * (1 - this.flies * this.floats);
  }
  beat = 1;
  flies = 0;
  floats = 0;
  ground() {
    const reel = this.reel;
    const {
      falls: contacts
    } = reel;
    const subframesPerSecond = captureHz * contactTicksPerFrame * Math.max(.5, this.rate);
    for (let index16 = 0; index16 < 2; index16++) {
      const minValue = Math.min(reel.n - 1, this.at + this.lead[index16]);
      const value4 = minValue * contactTicksPerFrame;
      const value5 = this.fall(index16, value4);
      const value6 = index16 * 2;
      if (value5 < 0) {
        this.down[index16] = false;
        this.since[index16] = .1;
        this.left[index16] = Math.max(.05, ((reel.n - 1) * contactTicksPerFrame - value4) / subframesPerSecond + .08);
        this.half[index16] = .06;
        this.drift[value6] = this.drift[value6 + 1] = 0;
        continue;
      }
      const contact = contacts[value5 + 1];
      const contact2 = contacts[value5 + 2];
      const value7 = this.down[index16] = value4 >= contact;
      let result2 = 0;
      for (let index17 = value5 - 3; index17 >= 0; index17 -= 3) {
        if (contacts[index17] === contacts[value5]) {
          result2 = contacts[index17 + 2];
          break;
        }
      }
      this.since[index16] = Math.max(0, (value4 - (value7 ? contact : result2)) / subframesPerSecond);
      this.left[index16] = Math.max(0, ((value7 ? contact2 : contact) - value4) / subframesPerSecond);
      const maxValue = Math.max(contact, value4);
      const maxValue2 = Math.max(maxValue, Math.min(contact + .5 * (contact2 - contact), contact + 18));
      const ratio = maxValue / contactTicksPerFrame;
      const ratio2 = maxValue2 / contactTicksPerFrame;
      const value8 = footOffset + (this.mirror ? 1 - index16 : index16) * footChannels;
      this.half[index16] = (maxValue2 - maxValue) / subframesPerSecond;
      this.drift[value6] = (this.value(reel, ratio2, value8) - this.value(reel, ratio, value8)) * (this.mirror ? -1 : 1);
      this.drift[value6 + 1] = this.value(reel, ratio2, value8 + 1) - this.value(reel, ratio, value8 + 1);
    }
    const frame = Math.min(reel.n - 1, Math.floor(this.at));
    const nextFrame2 = Math.min(reel.n - 1, frame + 1);
    const unwrappedPhase = reel.phase[frame] + (reel.phase[nextFrame2] - reel.phase[frame]) * (this.at - frame) + (this.mirror ? .5 : 0);
    this.phase = unwrappedPhase - Math.floor(unwrappedPhase);
  }
  value(x, y, z) {
    const minValue = Math.min(x.n - 2, Math.floor(y));
    const minValue2 = Math.min(1, y - minValue);
    const value4 = x.x[minValue * recordedChannels + z];
    return value4 + (x.x[(minValue + 1) * recordedChannels + z] - value4) * minValue2;
  }
  query(motionQuery) {
    const {
      q: features,
      qm: mirroredFeatures
    } = this;
    const shoeFeatures = motionQuery.shoe;
    for (let index16 = 0; index16 < 4; index16++) {
      features[footPositionFeatures + index16] = shoeFeatures[index16];
      features[footVelocityFeatures + index16] = shoeFeatures[6 + index16];
    }
    for (let index17 = 0; index17 < 2; index17++) {
      features[footHeightFeatures + index17] = shoeFeatures[4 + index17];
      features[footLiftFeatures + index17] = shoeFeatures[10 + index17];
    }
    features[hipHeightFeature] = motionQuery.hip;
    features[hipSpeedFeature] = motionQuery.rise;
    features[leanFeature] = motionQuery.bow;
    features[twistFeature] = motionQuery.yaw;
    for (let index18 = 0; index18 < 8; index18++) {
      features[velocityFeatures + index18] = motionQuery.way[index18];
    }
    for (let index19 = 0; index19 < 3; index19++) {
      features[headingFeatures + index19] = motionQuery.turn[index19];
    }
    for (let index20 = 0; index20 < 2; index20++) {
      features[plantFeatures + index20] = motionQuery.down[index20] ? 1 : 0;
      features[toeFeatures + index20] = motionClamp(motionQuery.tip[index20], -.52, 1.31);
    }
    for (let index21 = 0; index21 < featureCount; index21++) {
      features[index21] *= featureWeights[index21];
    }
    for (let index22 = 0; index22 < featureCount; index22++) {
      mirroredFeatures[index22] = features[matcherMirrorChannels[index22]] * matcherMirrorSigns[index22];
    }
  }
  search(motionQuery, forceMatch) {
    const {
      lib: library,
      q: features,
      qm: mirroredFeatures,
      found: match,
      been: recentMatches
    } = this;
    const {
      reels,
      desc: descriptors
    } = library;
    this.count++;
    this.searches++;
    this.query(motionQuery);
    this.weigh(motionQuery);
    const {
      pace: paces
    } = library;
    const usePose = !motionQuery.fresh;
    const targetPace = targetSpeed(motionQuery);
    const {
      limb: limbPose
    } = this;
    let bestCost = 1 / 0;
    const currentReel = this.reel;
    const currentFrame = Math.round(this.at);
    for (let index16 = 0; index16 < limbSamples.length; index16++) {
      const limbSample = limbSamples[index16];
      limbPose[index16] = currentReel ? this.now[limbSample.at] + this.off[limbSample.at] : motionQuery.pose[limbSample.c];
    }
    if (currentReel && !forceMatch) {
      const pace = paces[currentReel.row + Math.min(currentFrame, currentReel.n - 1)];
      const value4 = paceRatio(targetPace, pace);
      bestCost = this.off_(this.mirror ? mirroredFeatures : features, (currentReel.row + Math.min(currentFrame, currentReel.n - 1)) * featureCount, descriptors, value4, usePose, 1 / 0) + this.bias[reels.indexOf(currentReel) * 2 + (this.mirror ? 1 : 0)] + pacePenalty(targetPace, pace) - .05;
      if (this.idle) {
        bestCost += restPenaltyWeight * Math.min(.5, library.rest[currentReel.row + Math.min(currentFrame, currentReel.n - 1)]);
      }
      this.stay = bestCost;
      bestCost = this.idle ? bestCost * .8 - .1 : this.lags ? bestCost * .75 - .15 : bestCost * transitionCostScale - transitionCostBias;
    }
    let bestRow = -1;
    let bestMirror = false;
    const endMarginFrames = Math.round(reelEndMarginSeconds * captureHz);
    for (let index17 = 0; index17 < reels.length; index17++) {
      const reel = reels[index17];
      const maxValue = Math.max(1, reel.on.length ? reel.on[0][0] - 4 : reel.n - endMarginFrames);
      for (let index18 = 0; index18 < 2; index18++) {
        const bia = this.bias[index17 * 2 + index18];
        if (bia >= bestCost) {
          continue;
        }
        const value5 = index18 ? mirroredFeatures : features;
        const value6 = reel === currentReel && this.mirror === (index18 === 1);
        for (let index19 = 0; index19 < maxValue; index19 += 2) {
          if (value6 && Math.abs(index19 - currentFrame) < 7) {
            continue;
          }
          const pace2 = paces[reel.row + index19];
          const value7 = paceRatio(targetPace, pace2);
          const value8 = bia + pacePenalty(targetPace, pace2) + (this.idle ? restPenaltyWeight * Math.min(.5, library.rest[reel.row + index19]) : 0);
          if (value8 >= bestCost) {
            continue;
          }
          const value9 = this.off_(value5, (reel.row + index19) * featureCount, descriptors, value7, usePose, bestCost - value8) + value8;
          if (value9 < bestCost) {
            const value10 = value9 + this.worn((reel.row + index19) * 2 + index18, recentMatches) + (usePose ? this.jerk(reel, index19, index18 === 1) : 0);
            if (value10 < bestCost) {
              bestCost = value10;
              bestRow = reel.row + index19;
              bestMirror = index18 === 1;
            }
          }
        }
      }
    }
    if (bestRow < 0) {
      if (!forceMatch) {
        return false;
      }
      bestRow = currentReel && currentReel.kind !== "act" ? currentReel.row + Math.max(0, currentReel.n - 1 - endMarginFrames) : 0;
      bestMirror = this.mirror;
    } else {
      const value11 = bestMirror ? mirroredFeatures : features;
      let result2 = this.off_(value11, bestRow * featureCount, descriptors, paceRatio(targetPace, paces[bestRow]), usePose, 1 / 0);
      for (const item26 of [bestRow - 1, bestRow + 1]) {
        if (item26 < 0 || item26 >= library.rows) {
          continue;
        }
        const value12 = this.off_(value11, item26 * featureCount, descriptors, paceRatio(targetPace, paces[item26]), usePose, result2);
        if (value12 < result2 && this.sameReel(item26, bestRow)) {
          result2 = value12;
          bestRow = item26;
        }
      }
    }
    match.row = bestRow;
    match.mirror = bestMirror;
    match.cost = bestCost;
    return true;
  }
  sameReel(row, otherRow) {
    for (const reel of this.lib.reels) {
      if (row >= reel.row && row < reel.row + reel.n) {
        return otherRow >= reel.row && otherRow < reel.row + reel.n;
      }
    }
    return false;
  }
  jerk(reel, frame, mirrored) {
    const {
      limb: limbPose
    } = this;
    const samples = reel.x;
    const offset = frame * recordedChannels;
    let penalty = 0;
    for (let index16 = 0; index16 < limbSamples.length; index16++) {
      const limbSample = limbSamples[index16];
      const value4 = limbPose[index16] - (mirrored ? limbSample.sign * samples[offset + limbSample.from] : samples[offset + limbSample.at]);
      penalty += limbSample.w * value4 * value4;
    }
    return penalty;
  }
  worn(orientedRow, recentMatches) {
    let penalty = 0;
    for (let index16 = 0; index16 < recentReelCapacity; index16++) {
      if (((orientedRow ^ recentMatches[index16]) & 1) === 0 && Math.abs(orientedRow - recentMatches[index16]) < 18) {
        penalty += .13;
      }
    }
    return penalty;
  }
  off_(features, rowOffset, descriptors, paceScale2, includePose, costLimit) {
    let squaredError = 0;
    for (let index16 = 0; index16 < footVelocityFeatures; index16++) {
      const value4 = features[index16] - paceScale2 * descriptors[rowOffset + index16];
      squaredError += value4 * value4;
    }
    if (!includePose || squaredError >= costLimit) {
      return squaredError;
    }
    for (let index17 = footPositionFeatures; index17 < featureCount; index17++) {
      const value5 = features[index17] - descriptors[rowOffset + index17];
      squaredError += value5 * value5;
    }
    if (squaredError >= costLimit) {
      return squaredError;
    }
    for (let index18 = footVelocityFeatures; index18 < footPositionFeatures; index18++) {
      const value6 = features[index18] - paceScale2 * descriptors[rowOffset + index18];
      squaredError += value6 * value6;
    }
    return squaredError;
  }
  weigh(query) {
    const {
      count: searchCount
    } = this;
    const reels = this.lib.reels;
    const orientationCosts = this.bias.length === reels.length * 2 ? this.bias : this.bias = new Float64Array(reels.length * 2);
    const currentSpeed = Math.hypot(query.way[0], query.way[1]);
    const forwardWeight = currentSpeed < .6 ? 1 : motionUnit(.5 + 1.4 * query.way[0] / currentSpeed);
    const futureSpeed = Math.hypot(query.way[6], query.way[7]);
    const deceleration = motionUnit((currentSpeed - futureSpeed) / (.35 * currentSpeed + .2));
    const acceleration = motionUnit((futureSpeed - currentSpeed) / 1.1);
    const turnWeight = motionUnit((Math.abs(query.turn[2]) + Math.abs(Math.atan2(query.way[7], Math.abs(query.way[6]) + .3) - Math.atan2(query.way[1], Math.abs(query.way[0]) + .3))) / .5);
    const spinWeight = motionUnit((Math.abs(query.turn[2]) - .6) / .9);
    const currentActor = this.reel ? this.reel.who : "";
    const actorChangeCost = .25 * (1 - .6 * turnWeight);
    for (let index16 = 0; index16 < reels.length; index16++) {
      const reel = reels[index16];
      let result2 = .05 * matchRandom(this.id + index16, searchCount) + this.fond(reel) + (currentActor && reel.who !== currentActor ? actorChangeCost : 0);
      if (reel.kind === "stand") {
        result2 = 1 / 0;
      } else {
        if (reel.kind === "pivot") {
          result2 += .35 * (1 - turnWeight) + (currentSpeed > 2.2 ? .5 : 0);
        } else {
          if (reel.kind === "spin") {
            result2 += .8 * (1 - spinWeight);
          } else {
            if (reel.kind === "guard") {
              result2 += .45 * (1 - query.guard) * forwardWeight;
            } else {
              result2 += .7 * query.guard;
            }
          }
        }
      }
      if (reel.kind === "stop") {
        result2 += .45 * (1 - deceleration);
      } else {
        if (reel.kind === "start") {
          result2 += .35 * (1 - acceleration);
        } else {
          if (reel.kind === "turn" || reel.kind === "cut") {
            result2 += .14 * (1 - turnWeight);
          }
        }
      }
      if (reel.kind === "walk" && currentSpeed > 1.9) {
        result2 += .4;
      }
      for (let index17 = 0; index17 < 2; index17++) {
        const value4 = reel.ball === "L" ? 1 : reel.ball === "R" ? -1 : 0;
        const value5 = reel.ball ? query.ball ? value4 * (index17 ? -1 : 1) * query.ball > 0 ? -.1 : value4 ? .55 : .1 : .5 : 0;
        orientationCosts[index16 * 2 + index17] = result2 + value5;
      }
    }
  }
  fond(reel) {
    const preferenceKey = reel.loop ? reel.id : reel.who;
    let penalty = this.like.get(preferenceKey);
    if (penalty === undefined) {
      this.like.set(preferenceKey, penalty = reel.loop ? reel.id.startsWith(this.actor) ? 0 : 1.6 : .13 * matchRandom(this.id * 7 + 3, Number(reel.who)));
    }
    return penalty;
  }
};

export { AthleteMotionMatcher, createMotionQuery, midpointIndex, wrapStyleAngle }
