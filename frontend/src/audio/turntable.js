// More effect generators and job dispatch. See issues 082.

import { OnePoleFilter, PinkNoise, PulseOscillator, SawOscillator, StateVariableFilter, ageRecording, applyRoom, audioSampleRate, compressBuffer, fadeEdges, filterBuffer, filterSamples, limitPeaks, mixIntoBuffer, monoBuffer, normalizeLoudness, normalizePeak, overdrive, sampleCount, sampleSine, sampleWave, softClip, stereoBuffer, trimSilence } from './synthesis.js'
import { chantById, synthesizeBreath, synthesizeChantVoice, synthesizeShouts } from './chants.js'
import { synthesizeClap, synthesizeConga, synthesizeCowbell, synthesizeCymbal, synthesizeDrip, synthesizeFingerSnap, synthesizeHat, synthesizeHeartbeat, synthesizeImpact, synthesizeKick, synthesizeRimshot, synthesizeRiser, synthesizeShaker, synthesizeSnare, synthesizeSteel, synthesizeSwell, synthesizeTambourine, synthesizeTom, synthesizeWoodBlock } from './percussion.js'
import { synthesizeBounce, synthesizeChains, synthesizeSqueak } from './impacts.js'

const openFader = [[0, 1]];
const halfFader = [[0, .62]];
const delayedFader = [[.36, 1]];
const faderPulses = (count, width = .62) => Array.from({
  length: count
}, (first, second) => [second / count, (second + width) / count]);
const scratchStartSeconds = .03;
const scratchStopSeconds = .24;
const scratchTailSeconds = .33;
const scratchPatterns = [[[0, 1, scratchStartSeconds, scratchStopSeconds, openFader], [1, 1, scratchStopSeconds, scratchStartSeconds, openFader], [2, 2.6, scratchStartSeconds, scratchTailSeconds, openFader, true]], [[0, 1, scratchStartSeconds, scratchStopSeconds, halfFader], [1, 1, scratchStopSeconds, scratchStartSeconds, delayedFader], [2, 1, scratchStartSeconds, scratchStopSeconds, halfFader], [3, 1, scratchStopSeconds, scratchStartSeconds, delayedFader], [4, 1.5, scratchStartSeconds, scratchTailSeconds, halfFader], [5.5, .9, scratchStopSeconds, scratchStartSeconds, delayedFader], [6.4, 2, scratchStartSeconds, scratchTailSeconds, openFader, true]], [[0, 5, scratchStartSeconds, .46, faderPulses(6)], [5, 1, .3, scratchStartSeconds, delayedFader], [6, 2.4, scratchStartSeconds, scratchTailSeconds, openFader, true]], [[0, 4 / 3, scratchStartSeconds, scratchStopSeconds, halfFader], [4 / 3, 4 / 3, scratchStopSeconds, scratchStartSeconds, openFader], [8 / 3, 4 / 3, scratchStartSeconds, scratchStopSeconds, halfFader], [4, 4 / 3, scratchStopSeconds, scratchStartSeconds, openFader], [16 / 3, 8 / 3, scratchStartSeconds, .4, faderPulses(3, .7)]], [...Array.from({
  length: 8
}, (first, second) => [second / 2, .5, second & 1 ? .13 : .05, second & 1 ? .05 : .13, openFader]), [4, 3.4, scratchStartSeconds, scratchTailSeconds, openFader, true]], [[0, .95, scratchStopSeconds, scratchStartSeconds, openFader], [1, 1, scratchStartSeconds, .26, openFader]], [[0, 1, scratchStartSeconds, scratchStopSeconds, halfFader], [1, .5, scratchStopSeconds, .1, openFader], [1.5, .5, .1, scratchStopSeconds, openFader], [2, 1, scratchStopSeconds, scratchStartSeconds, delayedFader], [3, 1, scratchStartSeconds, .27, faderPulses(3)]], [[0, .5, scratchStartSeconds, .16, openFader], [.5, .5, .16, scratchStartSeconds, openFader], [1, 1, scratchStartSeconds, .28, halfFader]], [[0, 2, scratchStartSeconds, .36, faderPulses(4)], [2, 1, .3, scratchStartSeconds, delayedFader], [3, 1, scratchStartSeconds, .27, openFader]], [[0, 1, scratchStartSeconds, scratchStopSeconds, halfFader], [1, 1, scratchStopSeconds, scratchStartSeconds, delayedFader], [2, .5, scratchStartSeconds, .18, halfFader], [2.5, .5, .18, scratchStartSeconds, delayedFader], [3, 1, scratchStartSeconds, .27, faderPulses(2)]]];
const scratchShouts = {
  0: ["ahh", 205, 1.08, 1.3],
  2: ["hey", 205, 1.08, 1.3],
  3: ["tcha", 215, 1.06, 3],
  6: ["what", 150, .98, 1.5]
};
function createScratchSource(sourceId, tonic, random) {
  const value = sampleCount(1.1);
  const float32Array = new Float32Array(value);
  const scratchShout = scratchShouts[sourceId];
  if (scratchShout) {
    const [scratchShout2, scratchShout3, scratchShout4, scratchShout5] = scratchShout;
    const values = synthesizeChantVoice(chantById(scratchShout2), scratchShout3, scratchShout4, .6, scratchShout5, random);
    const value2 = sampleCount(scratchStartSeconds);
    for (let index = 0; index < values.length && index + value2 < value; index++) {
      float32Array[index + value2] = values[index];
    }
  } else if (sourceId === 5) {
    mixIntoBuffer({
      ch: [float32Array],
      sr: audioSampleRate
    }, synthesizeSnare({
      f: 210,
      dec: .3,
      body: .5,
      crack: 1.1,
      wires: 1.2,
      space: .5,
      t60: .5,
      push: 4
    }, random), 1, scratchStartSeconds);
  } else {
    const matches = sourceId === 4;
    const value3 = tonic * 4;
    const items = (matches ? [1, 1.006, 1.189, 1.194, 1.498, 2, 2.01, 3.01] : [1, 1.189, 1.498, 2]).map(item3 => [new SawOscillator(random.f()), value3 * item3]);
    const stateVariableFilter = new StateVariableFilter(3e3, .8);
    for (let index2 = 0; index2 < value; index2++) {
      const value4 = index2 / audioSampleRate - scratchStartSeconds;
      if ((index2 & 15) === 0) {
        stateVariableFilter.set(matches ? 5200 : 700 + 4200 * Math.exp(-Math.max(0, value4) / .11), .9);
      }
      let result = matches ? random.bi() * 2.2 * Math.exp(-Math.max(0, value4) / .03) : 0;
      for (const [item, item2] of items) {
        result += item.tick(item2 * (value4 < .03 ? .985 : 1) / audioSampleRate);
      }
      float32Array[index2] = stateVariableFilter.tick(softClip(result * (matches ? .32 : .6))) * (value4 < 0 ? 0 : Math.min(1, value4 / .006) * Math.exp(-value4 / .6));
    }
  }
  normalizePeak({
    ch: [float32Array],
    sr: audioSampleRate
  });
  for (let index3 = 0; index3 < value; index3++) {
    float32Array[index3] += random.bi() * (.045 + .9 * Math.exp(-Math.abs(index3 / audioSampleRate - scratchStartSeconds) / .012));
  }
  filterSamples(float32Array, "lp", 9e3);
  return normalizePeak({
    ch: [float32Array],
    sr: audioSampleRate
  }).ch[0];
}
const smoothScratch = position => {
  const minValue = Math.min(1, Math.max(0, position));
  return minValue * minValue * (3 - 2 * minValue);
};
const scratchAttack = .014;
const scratchRelease = .022;
const scratchBrake = .02;
function prepareScratchSample(samples, duration) {
  const values = Float32Array.from(samples);
  const value = sampleCount(scratchStartSeconds + duration);
  const value2 = sampleCount(.03);
  for (let index = value; index < values.length; index++) {
    values[index] *= Math.max(0, 1 - (index - value) / value2);
  }
  filterSamples(values, "lp", 11e3);
  return normalizePeak({
    ch: [values],
    sr: audioSampleRate
  }).ch[0];
}
// Scratch a filtered copy of the mono input or a seeded substitute using pattern tuples of [startStep, stepCount, startSeconds, endSeconds, gateIntervals, playForward], where gate intervals are fractions of the segment and the final flag is optional.
const renderScratchCut = ({
  k: patternIndex = 0,
  step: stepSeconds = .1667,
  what: sourceId = 0,
  tonic = 55,
  space = .12,
  drive = 2.2,
  grit = .8,
  low = 320,
  long: duration = 1
}, random, excerpt) => {
  const sourceSamples = excerpt ? prepareScratchSample(excerpt, duration) : createScratchSource(sourceId, tonic, random);
  const segments = scratchPatterns[patternIndex];
  const lastSegment = segments[segments.length - 1];
  const frameCount = sampleCount((lastSegment[0] + lastSegment[1]) * stepSeconds + .02);
  const dryBuffer = monoBuffer(frameCount);
  const drySamples = dryBuffer.ch[0];
  const outputLowPass = new OnePoleFilter(11e3);
  const gateSmoother = new OnePoleFilter(700);
  const speedGainSmoother = new OnePoleFilter(220);
  let segmentIndex = 0;
  let playheadSeconds = segments[0][2];
  for (let index = 0; index < frameCount; index++) {
    const ratio = index / audioSampleRate / stepSeconds;
    for (; segmentIndex + 1 < segments.length && ratio >= segments[segmentIndex + 1][0];) {
      playheadSeconds = segments[++segmentIndex][2];
    }
    const [segment, segment2, segment3, segment4, segment5, segment6] = segments[segmentIndex];
    const minValue = Math.min(1, Math.max(0, (ratio - segment) / segment2));
    const value = segment2 * stepSeconds;
    const value2 = minValue * value;
    const value3 = segment6 ? smoothScratch(value2 / scratchBrake) : (segment4 - segment3) / Math.max(.02, value - (scratchAttack + scratchRelease) / 2) * smoothScratch(value2 / scratchAttack) * smoothScratch((value - value2) / scratchRelease) * (1 + .25 * (.5 - minValue));
    playheadSeconds += value3 / audioSampleRate;
    const value4 = speedGainSmoother.tick(Math.min(1.25, Math.sqrt(Math.abs(value3))));
    const value5 = gateSmoother.tick(minValue < 1 && segment5.some(([item, item2]) => minValue >= item && minValue < item2) ? 1 : 0);
    const minValue2 = Math.min(sourceSamples.length - 2, Math.max(0, playheadSeconds * audioSampleRate));
    const value6 = minValue2 | 0;
    drySamples[index] = outputLowPass.tick((sourceSamples[value6] + (sourceSamples[value6 + 1] - sourceSamples[value6]) * (minValue2 - value6) + random.bi() * .09 * Math.min(1.5, Math.abs(value3))) * value4) * value5;
  }
  overdrive(normalizePeak(dryBuffer), drive, .08);
  filterBuffer(filterBuffer(dryBuffer, "hp", low), "peak", 2600, .7, 5);
  compressBuffer(normalizePeak(dryBuffer), {
    over: -14,
    ratio: 3,
    attack: .002,
    release: .05
  });
  const outputBuffer = space > 0 ? applyRoom(dryBuffer, {
    t60: .35,
    size: .6,
    wet: space,
    tail: .25,
    damp: 5e3
  }) : dryBuffer;
  return normalizePeak(trimSilence(fadeEdges(ageRecording(limitPeaks(normalizePeak(outputBuffer), 4), grit), .001, .01), -50));
};
const synthesizeSiren = ({
  f: frequency = 640,
  dur: duration = 3,
  rate = .42,
  wide: width = 1.75,
  far: value = .7
}, random) => {
  const pulseOscillator = new PulseOscillator(random.f());
  const sawOscillator = new SawOscillator(random.f());
  const stateVariableFilter = new StateVariableFilter(1500, .9);
  const value2 = sampleWave(duration, value3 => {
    const ratio = value3 / duration;
    const value4 = frequency * Math.pow(width, .5 - .5 * Math.cos(2 * Math.PI * rate * value3)) * (1.012 - .03 * ratio);
    return stateVariableFilter.band(softClip((pulseOscillator.tick(value4 / audioSampleRate, .4) + .5 * sawOscillator.tick(value4 * 1.006 / audioSampleRate)) * 1.4)) * Math.min(1, value3 / .25) * Math.min(1, (duration - value3) / .7);
  });
  filterBuffer(value2, "lp", 5200 - 3200 * value, .7);
  return normalizePeak(trimSilence(applyRoom(value2, {
    t60: 1.8,
    size: 1.7,
    wet: .25 + .55 * value,
    tail: 1.2,
    damp: 2600,
    pre: .03
  }), -48));
};
const synthesizeAirhorn = ({
  f: frequency = 466,
  n: count = 2,
  step = .1667
}, random) => {
  const value = step * 1.5;
  const value2 = stereoBuffer(sampleCount(count * value + .62 + .1));
  const apply = (first, second) => {
    for (const [item, item2] of [1, 1.008, 1.26, 1.267, .5].entries()) {
      const sawOscillator = new SawOscillator(random.f());
      const pulseOscillator = new PulseOscillator(random.f());
      const stateVariableFilter = new StateVariableFilter(1750, .8);
      const value3 = frequency * item2 * random.range(.996, 1.004);
      mixIntoBuffer(value2, sampleWave(second + .05, value4 => {
        const value5 = value3 * (1 - .05 * Math.exp(-value4 / .014)) * (value4 > second ? 1 - (value4 - second) * 3 : 1 - .018 * value4);
        const value6 = softClip((sawOscillator.tick(value5 / audioSampleRate) + .6 * pulseOscillator.tick(value5 / audioSampleRate, .3)) * 1.6);
        return (stateVariableFilter.band(value6) + .3 * value6) * Math.min(1, value4 / .004) * (value4 > second ? Math.exp(-(value4 - second) / .01) : 1);
      }), .3, first, (item - 2) * .35);
    }
  };
  for (let index = 0; index < count; index++) {
    apply(index * value, value * .62);
  }
  apply(count * value, .62);
  overdrive(normalizePeak(value2), 2, .06);
  filterBuffer(filterBuffer(value2, "hp", 330), "lp", 7800, .7);
  return normalizePeak(trimSilence(applyRoom(limitPeaks(normalizePeak(value2), 4), {
    t60: .9,
    size: 1.2,
    wet: .3,
    tail: .6,
    damp: 4200
  }), -50));
};
const synthesizeRewind = ({
  dur: duration = .6,
  tonic = 55
}, random, excerpt) => {
  const values = excerpt ?? createScratchSource(1, tonic, random);
  const value = sampleCount(duration);
  const value2 = monoBuffer(value);
  const value3 = value2.ch[0];
  const onePoleFilter = new OnePoleFilter(9500);
  let result = 0;
  for (let index = 0; index < value; index++) {
    const ratio = index / value;
    const value4 = .4 + 6.5 * Math.sin(Math.PI * Math.min(1, ratio * 1.15) ** .55);
    result += value4;
    const value5 = values.length - 2 - result % (values.length - 4);
    const value6 = value5 | 0;
    value3[index] = onePoleFilter.tick((values[value6] + (values[value6 + 1] - values[value6]) * (value5 - value6)) * Math.min(1, value4 * .4) + random.bi() * .03 * value4) * (.85 + .15 * sampleSine(ratio * 40));
  }
  overdrive(normalizePeak(value2), 1.8, .05);
  return normalizePeak(fadeEdges(filterBuffer(value2, "hp", 350), .004, .03));
};
const synthesizeVinyl = ({
  dur: duration = 4,
  hiss = 1,
  pops = 1,
  hum = 1
}, random) => {
  const value = sampleCount(duration);
  const value2 = sampleCount(.05);
  const value3 = monoBuffer(value + value2);
  const values = value3.ch[0];
  const pinkNoise = new PinkNoise(random);
  const ratio = 1 / 1.8;
  for (let index = 0; index < values.length; index++) {
    values[index] = pinkNoise.tick() * .06 * hiss * (1 + .25 * sampleSine(index / audioSampleRate * ratio)) + random.bi() * .004 * hiss;
  }
  filterSamples(values, "hp", 520);
  filterSamples(values, "lp", 7800);
  for (let index2 = 0; index2 < duration * 26 * pops; index2++) {
    const value4 = random.int(value - 60);
    const value5 = (.02 + .07 * Math.pow(random.f(), 3)) * (random.f() > .5 ? 1 : -1);
    const value6 = Math.exp(-1 / (2 + random.int(12)));
    for (let index3 = 0, index4 = value5; index3 < 60; index3++, index4 *= value6) {
      values[value4 + index3] += index4 * random.f();
    }
  }
  const ratio2 = Math.round(100 * duration) / duration;
  for (let index5 = 0; index5 < values.length; index5++) {
    values[index5] += (.003 * sampleSine(index5 / audioSampleRate * ratio2) + .0018 * sampleSine(index5 / audioSampleRate * ratio2 * 3)) * hum;
  }
  for (let index6 = 0; index6 < value2; index6++) {
    const ratio3 = index6 / value2;
    values[index6] = values[index6] * Math.sqrt(ratio3) + values[value + index6] * Math.sqrt(1 - ratio3);
  }
  value3.ch = [values.slice(0, value)];
  return normalizeLoudness(value3, -14, 60, 8);
};
// Share 29 generators between drum jobs and record kits, with ball, shoe and chain reusing the court bounce, squeak and chains recipes respectively.
const drumRecipes = {
  kick: synthesizeKick,
  snare: synthesizeSnare,
  rim: synthesizeRimshot,
  clap: synthesizeClap,
  fingerSnap: synthesizeFingerSnap,
  hat: synthesizeHat,
  cowbell: synthesizeCowbell,
  cymbal: synthesizeCymbal,
  swell: synthesizeSwell,
  shaker: synthesizeShaker,
  tamb: synthesizeTambourine,
  conga: synthesizeConga,
  block: synthesizeWoodBlock,
  steel: synthesizeSteel,
  tom: synthesizeTom,
  heart: synthesizeHeartbeat,
  riser: synthesizeRiser,
  impact: synthesizeImpact,
  drip: synthesizeDrip,
  gang: synthesizeShouts,
  breath: synthesizeBreath,
  scratch: renderScratchCut,
  rewind: synthesizeRewind,
  vinyl: synthesizeVinyl,
  siren: synthesizeSiren,
  airhorn: synthesizeAirhorn,
  ball: synthesizeBounce,
  shoe: synthesizeSqueak,
  chain: synthesizeChains
};

export { drumRecipes, renderScratchCut, synthesizeRewind }
