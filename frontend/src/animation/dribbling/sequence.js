// Individual style, gestures, samples and blending. See issues 065.

import { armChannels, headPitch, headYaw, hipY, leftArm, motionLerp, motionSmoothstep, pelvisPitch, poseSize, rightArm, sampleKeyframes, spinePitch, spineRoll } from '../../motion/decoder.js'
import { backShift } from '../poses.js'
import { sampleDribbleFeet } from './patterns.js'

const dribbleRandom = (seed, draw) => {
  let result = Math.imul(seed ^ Math.imul(draw + 1, 2654435761), 2246822507);
  result = Math.imul(result ^ result >>> 13, 3266489909);
  return ((result ^ result >>> 16) >>> 0) / 4294967296;
};
const recordingProbability = .64;
const poseBlendTimes = new Float64Array(poseSize).fill(.24, leftArm, rightArm + armChannels).fill(.1, spinePitch, headPitch);
const defaultDribbleBlend = .75;
const bounceCount = pattern => pattern.cut?.n ?? pattern.rides.length;
const dribbleOffsetChannels = [hipY, pelvisPitch, spinePitch, spineRoll, headPitch, headYaw];
// Choose recorded or authored patterns by seeded draw, keep three ball paths per sequence and overwrite the pose buffer on each sample while fading from the prior pattern on the first bounce.
class DribbleSequence {
  constructor(patterns, seed, looseness, restPose2 = new Float64Array(poseSize), poseOffsets = new Float64Array(poseSize)) {
    this.all = patterns;
    this.id = seed;
    this.loose = looseness;
    this.rest = restPose2;
    this.own = poseOffsets;
    this.now = this.then = patterns[0];
  }
  a = new Float64Array(backShift);
  b = new Float64Array(backShift);
  c = new Float64Array(backShift);
  now;
  then;
  old = null;
  i = 0;
  was = 0;
  buf = new Float64Array(poseSize);
  tail = new Float64Array(poseSize);
  pick(motion, drawKey) {
    const {
      all: patterns,
      now: current,
      old: previous
    } = this;
    const weightOf = value4 => value4 === current ? 0 : Math.max(0, value4.fits(motion)) * (value4 === previous ? .3 : 1) * (value4.cut && current.cut ? value4.cut.after(current.cut) : 1);
    let recordedTotal = 0;
    let authoredTotal = 0;
    for (const pattern of patterns) {
      if (pattern.cut) {
        recordedTotal += weightOf(pattern);
      } else {
        authoredTotal += weightOf(pattern);
      }
    }
    const useRecording = recordedTotal > 0 && (authoredTotal <= 0 || dribbleRandom(this.id + 9, drawKey) < recordingProbability);
    let remainingWeight = dribbleRandom(this.id, drawKey) * (useRecording ? recordedTotal : authoredTotal);
    for (const pattern2 of patterns) {
      if (!!pattern2.cut === useRecording && pattern2 !== current && (remainingWeight -= weightOf(pattern2)) <= 0) {
        return pattern2;
      }
    }
    return current;
  }
  load(output, ballPath, drawKey) {
    output.set(ballPath);
    const looseness = this.loose;
    const lateralOffset = -Math.abs(dribbleRandom(this.id + 1, drawKey) - .4) * 3 * looseness;
    const heightOffset = (dribbleRandom(this.id + 2, drawKey) - .5) * 5 * looseness;
    const depthOffset = (dribbleRandom(this.id + 3, drawKey) - .5) * 5 * looseness;
    output[0] += lateralOffset;
    output[3] += lateralOffset * 1.3;
    output[6] += lateralOffset;
    output[1] += heightOffset * .4;
    output[4] += heightOffset;
    output[7] += heightOffset * .3;
    output[2] += depthOffset;
    output[5] += depthOffset * .6;
    output[8] += depthOffset * .4;
  }
  begin(motion, drawKey) {
    this.now = this.pick(motion, drawKey);
    this.old = null;
    this.i = 0;
    this.load(this.b, this.now.rides[0], drawKey);
    this.a.set(this.b);
    this.ahead(motion, drawKey + 1);
  }
  next(motion, drawKey) {
    this.a.set(this.b);
    this.b.set(this.c);
    if (++this.i >= bounceCount(this.now) || this.then !== this.now) {
      this.old = this.now;
      this.was = this.i;
      this.now = this.then;
      this.i = 0;
    }
    this.ahead(motion, drawKey + 1);
  }
  ahead(motion, drawKey) {
    const {
      now: current
    } = this;
    const continuePattern = this.i + 1 < bounceCount(current) && (!!current.cut || current.fits(motion) > .05);
    this.then = continuePattern ? current : this.pick(motion, drawKey);
    this.load(this.c, continuePattern ? current.rides[this.i + 1] : this.then.rides[0], drawKey);
  }
  body(phase) {
    const bouncePosition = this.i + phase;
    const poseBuffer = this.buf;
    const previous = this.old;
    this.does(this.now, bouncePosition, poseBuffer);
    if (previous && bouncePosition < 1) {
      this.does(previous, this.was + bouncePosition, this.tail);
      for (let index16 = 0; index16 < poseSize; index16++) {
        poseBuffer[index16] = motionLerp(this.tail[index16], poseBuffer[index16], motionSmoothstep(poseBlendTimes[index16], poseBlendTimes[index16] + defaultDribbleBlend, bouncePosition));
      }
    }
    return poseBuffer;
  }
  does(pattern, bouncePosition, output) {
    if (!pattern.cut) {
      sampleKeyframes(pattern.body, bouncePosition, output);
      return;
    }
    pattern.cut.pose(bouncePosition, this.rest, output);
    for (const dribbleOffsetChannel of dribbleOffsetChannels) {
      output[dribbleOffsetChannel] += this.own[dribbleOffsetChannel];
    }
  }
  feet(phase, shoes) {
    const bouncePosition = this.i + phase;
    const previous = this.old;
    const pattern = previous && bouncePosition < .12 ? previous : this.now;
    const samplePosition = pattern === this.now ? bouncePosition : this.was + bouncePosition;
    if (pattern.cut?.shoes(samplePosition, shoes)) {
      shoes[6] = -shoes[6];
      return 1;
    }
    sampleDribbleFeet(pattern.feet, samplePosition, pattern.rides.length, shoes);
    return 0;
  }
  beat(phase) {
    if (this.old && !this.i) {
      return motionLerp(this.old.beat, this.now.beat, phase);
    }
    return this.now.beat;
  }
}

export { DribbleSequence, dribbleOffsetChannels, dribbleRandom }
