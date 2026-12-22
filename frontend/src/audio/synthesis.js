// Synthesis primitives, filters and generated sounds. See issues 082.

import { hashText } from '../match/math.js'

const proceduralMusicChoice = "beats";
const audioSampleRate = 48e3;
const audioFullTurn = Math.PI * 2;
const decibelsToGain = decibels => Math.pow(10, decibels / 20);
const midiFrequency = midi => 440 * Math.pow(2, (midi - 69) / 12);
const detuneRatio = cents => Math.pow(2, cents / 1200);
const decayMultiplier = (seconds, rate = audioSampleRate) => Math.exp(-6.9078 / (Math.max(seconds, 1e-4) * rate));
const sampleCount = seconds => Math.max(1, Math.round(seconds * audioSampleRate));
const monoBuffer = length => ({
  ch: [new Float32Array(length)],
  sr: audioSampleRate
});
const stereoBuffer = length => ({
  ch: [new Float32Array(length), new Float32Array(length)],
  sr: audioSampleRate
});
// Hash string seeds or coerce numeric seeds to uint32, advance the 32-bit state once per uniform draw and consume exactly four draws per approximate Gaussian sample.
let SoundRandom = class {
  s;
  constructor(seed) {
    this.s = typeof seed == "string" ? hashText(seed) : seed >>> 0;
  }
  f() {
    this.s = this.s + 1831565813 | 0;
    let mixedBits = this.s;
    mixedBits = Math.imul(mixedBits ^ mixedBits >>> 15, mixedBits | 1);
    mixedBits ^= mixedBits + Math.imul(mixedBits ^ mixedBits >>> 7, mixedBits | 61);
    return ((mixedBits ^ mixedBits >>> 14) >>> 0) / 4294967296;
  }
  bi() {
    return this.f() * 2 - 1;
  }
  range(min, max) {
    return min + (max - min) * this.f();
  }
  int(exclusiveUpperBound) {
    return Math.floor(this.f() * exclusiveUpperBound);
  }
  pick(choices) {
    return choices[this.int(choices.length)];
  }
  gauss() {
    return (this.f() + this.f() + this.f() + this.f() - 2) * 1.732;
  }
};
const sineResolution = 4096;
const sineWave = new Float32Array(sineResolution + 1);
for (let index = 0; index <= sineResolution; index++) {
  sineWave[index] = Math.sin(index / sineResolution * audioFullTurn);
}
// Wrap phase in cycles with floor so negative phases work, then linearly interpolate adjacent entries in the 4096-step sine table.
function sampleSine(phaseCycles) {
  phaseCycles -= Math.floor(phaseCycles);
  const tablePosition = phaseCycles * sineResolution;
  const lowerIndex = tablePosition | 0;
  return sineWave[lowerIndex] + (sineWave[lowerIndex + 1] - sineWave[lowerIndex]) * (tablePosition - lowerIndex);
}
class SawOscillator {
  constructor(phase = 0) {
    this.p = phase;
  }
  tick(increment) {
    let result2 = this.p + increment;
    if (result2 >= 1) {
      result2 -= 1;
    }
    this.p = result2;
    let result3 = 2 * result2 - 1;
    if (result2 < increment) {
      const ratio = result2 / increment;
      result3 -= ratio + ratio - ratio * ratio - 1;
    } else if (result2 > 1 - increment) {
      const ratio2 = (result2 - 1) / increment;
      result3 -= ratio2 * ratio2 + ratio2 + ratio2 + 1;
    }
    return result3;
  }
}
class PulseOscillator {
  constructor(phase = 0) {
    this.p = phase;
  }
  tick(increment, duty = .5) {
    let result2 = this.p + increment;
    if (result2 >= 1) {
      result2 -= 1;
    }
    this.p = result2;
    let result3 = result2 < duty ? 1 : -1;
    if (result2 < increment) {
      const ratio = result2 / increment;
      result3 += ratio + ratio - ratio * ratio - 1;
    } else if (result2 > 1 - increment) {
      const ratio2 = (result2 - 1) / increment;
      result3 += ratio2 * ratio2 + ratio2 + ratio2 + 1;
    }
    let result4 = result2 - duty;
    if (result4 < 0) {
      result4 += 1;
    }
    if (result4 < increment) {
      const ratio3 = result4 / increment;
      result3 -= ratio3 + ratio3 - ratio3 * ratio3 - 1;
    } else if (result4 > 1 - increment) {
      const ratio4 = (result4 - 1) / increment;
      result3 -= ratio4 * ratio4 + ratio4 + ratio4 + 1;
    }
    return result3 - (2 * duty - 1);
  }
}
class PinkNoise {
  constructor(random) {
    this.r = random;
  }
  b0 = 0;
  b1 = 0;
  b2 = 0;
  b3 = 0;
  b4 = 0;
  b5 = 0;
  b6 = 0;
  tick() {
    const value4 = this.r.bi();
    this.b0 = .99886 * this.b0 + value4 * .0555179;
    this.b1 = .99332 * this.b1 + value4 * .0750759;
    this.b2 = .969 * this.b2 + value4 * .153852;
    this.b3 = .8665 * this.b3 + value4 * .3104856;
    this.b4 = .55 * this.b4 + value4 * .5329522;
    this.b5 = -.7616 * this.b5 - value4 * .016898;
    const value5 = this.b0 + this.b1 + this.b2 + this.b3 + this.b4 + this.b5 + this.b6 + value4 * .5362;
    this.b6 = value4 * .115926;
    return value5 * .11;
  }
}
class SmoothNoise {
  constructor(random, frequency) {
    this.r = random;
    this.hz = frequency;
    this.b = random.bi();
  }
  a = 0;
  b = 0;
  p = 1;
  tick(rate = 1) {
    for (this.p += this.hz * rate / audioSampleRate; this.p >= 1;) {
      this.p -= 1;
      this.a = this.b;
      this.b = this.r.bi();
    }
    const value4 = this.p * this.p * (3 - 2 * this.p);
    return this.a + (this.b - this.a) * value4;
  }
}
// Clamp cutoff between 5 Hz and 46% of the 48 kHz sample rate, update both integrator states per tick and return low-pass output while retaining band-pass and high-pass values.
class StateVariableFilter {
  lp = 0;
  bp = 0;
  hp = 0;
  s1 = 0;
  s2 = 0;
  k = 1;
  a1 = 1;
  a2 = 0;
  a3 = 0;
  constructor(cutoffHz = 1e3, qualityFactor = .707) {
    this.set(cutoffHz, qualityFactor);
  }
  set(cutoffHz, qualityFactor = .707) {
    const prewarpedCutoff = Math.tan(Math.PI * Math.min(Math.max(cutoffHz, 5), audioSampleRate * .46) / audioSampleRate);
    this.k = 1 / qualityFactor;
    this.a1 = 1 / (1 + prewarpedCutoff * (prewarpedCutoff + this.k));
    this.a2 = prewarpedCutoff * this.a1;
    this.a3 = prewarpedCutoff * this.a2;
  }
  tick(inputSample) {
    const inputMinusSecondState = inputSample - this.s2;
    const bandPass = this.a1 * this.s1 + this.a2 * inputMinusSecondState;
    const lowPass = this.s2 + this.a2 * this.s1 + this.a3 * inputMinusSecondState;
    this.s1 = 2 * bandPass - this.s1;
    this.s2 = 2 * lowPass - this.s2;
    this.lp = lowPass;
    this.bp = bandPass;
    this.hp = inputSample - this.k * bandPass - lowPass;
    return lowPass;
  }
  band(inputSample) {
    this.tick(inputSample);
    return this.bp * this.k;
  }
  high(inputSample) {
    this.tick(inputSample);
    return this.hp;
  }
}
class LadderFilter {
  s = [0, 0, 0, 0];
  g = 0;
  k = 0;
  constructor(cutoff = 1e3, resonance = 0) {
    this.set(cutoff, resonance);
  }
  set(cutoff, resonance) {
    const value4 = Math.tan(Math.PI * Math.min(Math.max(cutoff, 10), audioSampleRate * .45) / audioSampleRate);
    this.g = value4 / (1 + value4);
    this.k = resonance * 3.9;
  }
  tick(sample) {
    const value4 = this.g;
    const value5 = this.s;
    const value6 = (1 - value4) * (value4 * value4 * value4 * value5[0] + value4 * value4 * value5[1] + value4 * value5[2] + value5[3]);
    let ratio = (sample * (1 + this.k * .5) - this.k * value6) / (1 + this.k * value4 * value4 * value4 * value4);
    ratio = softClip(ratio);
    for (let index16 = 0; index16 < 4; index16++) {
      const value7 = (ratio - value5[index16]) * value4;
      const value8 = value7 + value5[index16];
      value5[index16] = value8 + value7;
      ratio = value8;
    }
    return ratio;
  }
}
class OnePoleFilter {
  y = 0;
  a = 1;
  constructor(cutoff) {
    this.set(cutoff);
  }
  set(cutoff) {
    this.a = 1 - Math.exp(-audioFullTurn * cutoff / audioSampleRate);
  }
  tick(sample) {
    return this.y += this.a * (sample - this.y);
  }
}
function filterSamples(samples, mode, frequency, q = .707, gainDb = 0, sampleRate = audioSampleRate) {
  const ratio = audioFullTurn * Math.min(frequency, sampleRate * .49) / sampleRate;
  const cosine = Math.cos(ratio);
  const sine = Math.sin(ratio);
  const ratio2 = sine / (2 * q);
  const value = Math.pow(10, gainDb / 40);
  let result = 1;
  let result2 = 0;
  let result3 = 0;
  let result4 = 1;
  let result5 = 0;
  let result6 = 0;
  const value2 = 2 * Math.sqrt(value) * ratio2;
  switch (mode) {
    case "lp":
      result = (1 - cosine) / 2;
      result2 = 1 - cosine;
      result3 = result;
      result4 = 1 + ratio2;
      result5 = -2 * cosine;
      result6 = 1 - ratio2;
      break;
    case "hp":
      result = (1 + cosine) / 2;
      result2 = -1 - cosine;
      result3 = result;
      result4 = 1 + ratio2;
      result5 = -2 * cosine;
      result6 = 1 - ratio2;
      break;
    case "bp":
      result = ratio2;
      result2 = 0;
      result3 = -ratio2;
      result4 = 1 + ratio2;
      result5 = -2 * cosine;
      result6 = 1 - ratio2;
      break;
    case "notch":
      result = 1;
      result2 = -2 * cosine;
      result3 = 1;
      result4 = 1 + ratio2;
      result5 = -2 * cosine;
      result6 = 1 - ratio2;
      break;
    case "peak":
      result = 1 + ratio2 * value;
      result2 = -2 * cosine;
      result3 = 1 - ratio2 * value;
      result4 = 1 + ratio2 / value;
      result5 = -2 * cosine;
      result6 = 1 - ratio2 / value;
      break;
    case "lo":
      result = value * (value + 1 - (value - 1) * cosine + value2);
      result2 = 2 * value * (value - 1 - (value + 1) * cosine);
      result3 = value * (value + 1 - (value - 1) * cosine - value2);
      result4 = value + 1 + (value - 1) * cosine + value2;
      result5 = -2 * (value - 1 + (value + 1) * cosine);
      result6 = value + 1 + (value - 1) * cosine - value2;
      break;
    case "hi":
      result = value * (value + 1 + (value - 1) * cosine + value2);
      result2 = -2 * value * (value - 1 + (value + 1) * cosine);
      result3 = value * (value + 1 + (value - 1) * cosine - value2);
      result4 = value + 1 - (value - 1) * cosine + value2;
      result5 = 2 * (value - 1 - (value + 1) * cosine);
      result6 = value + 1 - (value - 1) * cosine - value2;
      break;
  }
  result /= result4;
  result2 /= result4;
  result3 /= result4;
  result5 /= result4;
  result6 /= result4;
  let result7 = 0;
  let result8 = 0;
  for (let index = 0; index < samples.length; index++) {
    const sample = samples[index];
    const value3 = result * sample + result7;
    result7 = result2 * sample - result5 * value3 + result8;
    result8 = result3 * sample - result6 * value3;
    samples[index] = value3;
  }
}
function filterBuffer(buffer, mode, frequency, q = .707, gainDb = 0) {
  for (const item of buffer.ch) {
    filterSamples(item, mode, frequency, q, gainDb, buffer.sr);
  }
  return buffer;
}
function softClip(sample) {
  if (sample >= 3) {
    return 1;
  }
  if (sample <= -3) {
    return -1;
  }
  return sample * (27 + sample * sample) / (27 + 9 * sample * sample);
}
function overdrive(buffer, drive, bias = .08) {
  const value = softClip(bias * drive);
  const ratio = 1 / softClip(drive);
  for (const item of buffer.ch) {
    for (let index = 0; index < item.length; index++) {
      item[index] = (softClip((item[index] + bias) * drive) - value) * ratio;
    }
  }
  if (bias) {
    filterBuffer(buffer, "hp", 12, .707);
  }
  return buffer;
}
function quantizeBuffer(buffer, bits, hold) {
  const value = Math.pow(2, hold - 1);
  for (const item of buffer.ch) {
    let result = 0;
    let result2 = 0;
    for (let index = 0; index < item.length; index++) {
      if (index >= result) {
        result2 = Math.round(item[index] * value) / value;
        result += bits;
      }
      item[index] = result2;
    }
  }
  return buffer;
}
function limitPeaks(buffer, ceilingDb, knee = .72) {
  const value = decibelsToGain(ceilingDb);
  const value2 = 1 - knee;
  const apply = value5 => {
    const value6 = Math.abs(value5);
    if (value6 <= knee) {
      return value5;
    }
    return Math.sign(value5) * (knee + value2 * softClip((value6 - knee) / value2));
  };
  for (const item of buffer.ch) {
    let result = 0;
    for (let index = 0; index < item.length; index++) {
      const value3 = item[index] * value;
      const value4 = apply(.5 * (result + value3));
      result = value3;
      item[index] = .5 * apply(value3) + .5 * value4;
    }
  }
  return buffer;
}
function compressBuffer(buffer, options2 = {}) {
  const {
    over: options22 = -18,
    ratio: options23 = 4,
    attack: options24 = .006,
    release: options25 = .12
  } = options2;
  const value = Math.exp(-1 / (options24 * audioSampleRate));
  const value2 = Math.exp(-1 / (options25 * audioSampleRate));
  const value3 = decibelsToGain(options22);
  const value4 = 1 / options23 - 1;
  let result = 0;
  let result2 = 1;
  for (let index = 0; index < buffer.ch[0].length; index++) {
    let result3 = 0;
    for (const item of buffer.ch) {
      result3 = Math.max(result3, Math.abs(item[index]));
    }
    result = result3 > result ? result3 + (result - result3) * value : result3 + (result - result3) * value2;
    if ((index & 7) === 0) {
      result2 = result > value3 ? Math.pow(result / value3, value4) : 1;
    }
    for (const item2 of buffer.ch) {
      item2[index] *= result2;
    }
  }
  return buffer;
}
function transposeBuffer(buffer, semitones) {
  if (!semitones) {
    return buffer;
  }
  const value = Math.pow(2, semitones / 12);
  const rounded = Math.floor(buffer.ch[0].length / value);
  if (value > 1) {
    filterBuffer(buffer, "lp", audioSampleRate * .45 / value, .7);
  }
  buffer.ch = buffer.ch.map(values => {
    const float32Array = new Float32Array(rounded);
    const value2 = values.length - 1;
    for (let index = 0; index < rounded; index++) {
      const value3 = index * value;
      const value4 = value3 | 0;
      const value5 = value3 - value4;
      const value6 = values[value4];
      const value7 = values[value4 ? value4 - 1 : 0];
      const value8 = values[Math.min(value2, value4 + 1)];
      const value9 = values[Math.min(value2, value4 + 2)];
      const value10 = .5 * (value8 - value7);
      const value11 = value7 - 2.5 * value6 + 2 * value8 - .5 * value9;
      const value12 = .5 * (value9 - value7) + 1.5 * (value6 - value8);
      float32Array[index] = ((value12 * value5 + value11) * value5 + value10) * value5 + value6;
    }
    return float32Array;
  });
  return buffer;
}
function fadeEdges(buffer, attack, release) {
  for (const item of buffer.ch) {
    const minValue = Math.min(sampleCount(attack), item.length >> 1);
    const minValue2 = Math.min(sampleCount(release), item.length >> 1);
    if (attack > 0) {
      for (let index = 0; index < minValue; index++) {
        item[index] *= .5 - .5 * Math.cos(Math.PI * index / minValue);
      }
    }
    for (let index2 = 0; index2 < minValue2; index2++) {
      item[item.length - 1 - index2] *= .5 - .5 * Math.cos(Math.PI * index2 / minValue2);
    }
  }
  return buffer;
}
function scaleBuffer(buffer, gain) {
  for (const item of buffer.ch) {
    for (let index = 0; index < item.length; index++) {
      item[index] *= gain;
    }
  }
  return buffer;
}
// Add the overlapping frames in place at the rounded 48 kHz offset, applying sine and cosine pan gains scaled by 1.4142 only when mixing mono into stereo.
function mixIntoBuffer(destination, sourceBuffer, gain = 1, offsetSeconds = 0, pan = 0) {
  const offsetFrames = Math.round(offsetSeconds * audioSampleRate);
  const panRadians = (pan + 1) * Math.PI / 4;
  const leftGain = destination.ch.length === 1 || sourceBuffer.ch.length === 2 ? 1 : Math.cos(panRadians) * 1.4142;
  const rightGain = destination.ch.length === 1 || sourceBuffer.ch.length === 2 ? 1 : Math.sin(panRadians) * 1.4142;
  for (let index = 0; index < destination.ch.length; index++) {
    const values = destination.ch[index];
    const values2 = sourceBuffer.ch[Math.min(index, sourceBuffer.ch.length - 1)];
    const value = gain * (index === 0 ? leftGain : rightGain);
    const minValue = Math.min(values2.length, values.length - offsetFrames);
    for (let index2 = Math.max(0, -offsetFrames); index2 < minValue; index2++) {
      values[index2 + offsetFrames] += values2[index2] * value;
    }
  }
  return destination;
}
function peakAmplitude(buffer) {
  let result = 0;
  for (const item of buffer.ch) {
    for (let index = 0; index < item.length; index++) {
      const value = Math.abs(item[index]);
      if (value > result) {
        result = value;
      }
    }
  }
  return result;
}
function normalizePeak(buffer, target = 1) {
  const value = peakAmplitude(buffer);
  if (value > 1e-6) {
    return scaleBuffer(buffer, target / value);
  }
  return buffer;
}
function loudestWindowDb(buffer, windowSeconds = .3) {
  const length = buffer.ch[0].length;
  const minValue = Math.min(length, Math.max(1, Math.round(windowSeconds * buffer.sr)));
  const float32Array = new Float32Array(length);
  for (const item of buffer.ch) {
    const value = Float32Array.from(item);
    filterSamples(value, "hi", 1500, .707, 4, buffer.sr);
    filterSamples(value, "hp", 38, .5, 0, buffer.sr);
    for (let index = 0; index < length; index++) {
      float32Array[index] += value[index] * value[index] * (buffer.ch.length === 1 ? 2 : 1);
    }
  }
  let result = 0;
  let result2 = 0;
  for (let index2 = 0; index2 < length; index2++) {
    result += float32Array[index2];
    if (index2 >= minValue) {
      result -= float32Array[index2 - minValue];
    }
    if (result > result2) {
      result2 = result;
    }
  }
  return -.69 + 10 * Math.log10(result2 / minValue + 1e-12);
}
// Compute gain from the loudest filtered window in decibels and cap it by the unfiltered absolute peak before scaling every channel in place.
function normalizeLoudness(buffer, targetDb = -14, windowSeconds = .3, peakLimit = 1.6) {
  const loudnessGain = decibelsToGain(targetDb - loudestWindowDb(buffer, windowSeconds));
  return scaleBuffer(buffer, Math.min(loudnessGain, peakLimit / Math.max(peakAmplitude(buffer), 1e-6)));
}
function trimSilence(buffer, thresholdDb = -66) {
  const value = peakAmplitude(buffer) * decibelsToGain(thresholdDb);
  let result = 0;
  for (const item of buffer.ch) {
    for (let index = item.length - 1; index > result; index--) {
      if (Math.abs(item[index]) > value) {
        result = index;
        break;
      }
    }
  }
  result = Math.min(buffer.ch[0].length, result + 480);
  if (result < buffer.ch[0].length) {
    buffer.ch = buffer.ch.map(values => values.slice(0, result));
  }
  return fadeEdges(buffer, 0, .008);
}
const ensureStereo = buffer => buffer.ch.length === 2 ? buffer : {
  ch: [buffer.ch[0], Float32Array.from(buffer.ch[0])],
  sr: buffer.sr
};
function stereoChorus(buffer, rate = .6, depth = 2.2, mix = .5, delayMs = 9) {
  const values = buffer.ch[0];
  const length = values.length;
  const value = stereoBuffer(length);
  for (let index = 0; index < 2; index++) {
    const value2 = value.ch[index];
    for (let index2 = 0; index2 < length; index2++) {
      const ratio = (delayMs + depth * sampleSine(rate * index2 / audioSampleRate + (index ? .5 : 0) + .13)) * audioSampleRate / 1e3;
      const value3 = index2 - ratio;
      const rounded = Math.floor(value3);
      const value4 = value3 - rounded;
      const value5 = rounded > 0 ? values[rounded] + (values[rounded + 1] - values[rounded]) * value4 : 0;
      value2[index2] = values[index2] * (1 - mix * .5) + value5 * mix;
    }
  }
  return value;
}
function wowAndFlutter(buffer, random, amount, flutter = 0) {
  const smoothNoise = new SmoothNoise(random, .9);
  const smoothNoise2 = new SmoothNoise(random, 9);
  const length = buffer.ch[0].length;
  const float32Array = new Float32Array(length);
  let result = 0;
  for (let index = 0; index < length; index++) {
    float32Array[index] = result;
    result += 1 + (smoothNoise.tick() * amount + smoothNoise2.tick() * flutter) * 578e-6;
  }
  buffer.ch = buffer.ch.map(item => {
    const float32Array2 = new Float32Array(length);
    for (let index2 = 0; index2 < length; index2++) {
      const value = float32Array[index2] | 0;
      if (value + 1 < length) {
        float32Array2[index2] = item[value] + (item[value + 1] - item[value]) * (float32Array[index2] - value);
      }
    }
    return float32Array2;
  });
  return buffer;
}
const reverbDelays = [29.7, 37.1, 41.1, 43.7, 53.3, 61.7, 67.1, 73.9];
function applyRoom(buffer, options2) {
  const value = options2.size ?? 1;
  const value2 = options2.tail ?? options2.t60 * .8;
  const value3 = options2.wet ?? .3;
  const value4 = sampleCount(options2.pre ?? .004);
  const length = buffer.ch[0].length;
  const value5 = length + sampleCount(value2);
  const value6 = stereoBuffer(value5);
  const items = reverbDelays.map(item => Math.max(16, Math.round(item * value * audioSampleRate / 1e3)));
  const items2 = items.map(item => new Float32Array(item));
  const int32Array = new Int32Array(8);
  const items3 = items.map(item => Math.pow(10, -3 * item / (options2.t60 * audioSampleRate)));
  const items4 = items.map(() => new OnePoleFilter(options2.damp ?? 5e3));
  const items5 = items.map(() => new OnePoleFilter(options2.low ?? 160));
  const items6 = [113, 337, 241, 419].map(item => ({
    b: new Float32Array(Math.round(item * (.6 + .4 * value))),
    i: 0
  }));
  const float32Array = new Float32Array(8);
  const value7 = buffer.ch[0];
  const value8 = buffer.ch[buffer.ch.length - 1];
  const value9 = value6.ch[0];
  const value10 = value6.ch[1];
  for (let index = 0; index < value5; index++) {
    const value11 = index - value4;
    let result = value11 >= 0 && value11 < length ? value7[value11] : 0;
    let result2 = value11 >= 0 && value11 < length ? value8[value11] : 0;
    for (let index2 = 0; index2 < 4; index2++) {
      const value12 = items6[index2];
      const value13 = value12.b[value12.i];
      const value14 = index2 & 1 ? result2 : result;
      const value15 = value13 - .62 * value14;
      value12.b[value12.i] = value14 + .62 * value15;
      value12.i = value12.i + 1 === value12.b.length ? 0 : value12.i + 1;
      if (index2 & 1) {
        result2 = value15;
      } else {
        result = value15;
      }
    }
    let result3 = 0;
    for (let index3 = 0; index3 < 8; index3++) {
      float32Array[index3] = items2[index3][int32Array[index3]];
      result3 += float32Array[index3];
    }
    result3 *= .25;
    let result4 = 0;
    let result5 = 0;
    for (let index4 = 0; index4 < 8; index4++) {
      if (index4 & 1) {
        result5 += index4 & 2 ? float32Array[index4] : -float32Array[index4];
      } else {
        result4 += index4 & 2 ? float32Array[index4] : -float32Array[index4];
      }
      const value16 = items4[index4].tick(float32Array[index4] - result3);
      const value17 = (value16 - items5[index4].tick(value16)) * items3[index4] + (index4 & 1 ? result2 : result);
      items2[index4][int32Array[index4]] = value17;
      int32Array[index4] = int32Array[index4] + 1 === items[index4] ? 0 : int32Array[index4] + 1;
    }
    value9[index] = (index < length ? value7[index] : 0) + result4 * value3 * .5;
    value10[index] = (index < length ? value8[index] : 0) + result5 * value3 * .5;
  }
  return fadeEdges(value6, 0, Math.min(.12, value2 * .5));
}
function sampleWave(duration, sample) {
  const value = monoBuffer(sampleCount(duration));
  const values = value.ch[0];
  for (let index = 0; index < values.length; index++) {
    values[index] = sample(index / audioSampleRate, index);
  }
  return value;
}
function synthesizePartials(duration, partials, ratio = 1) {
  const value = monoBuffer(sampleCount(duration));
  const values = value.ch[0];
  for (const partial of partials) {
    const value2 = partial.f * ratio;
    if (value2 > audioSampleRate * .45 || partial.a === 0) {
      continue;
    }
    const ratio2 = 2 * Math.PI * value2 / audioSampleRate;
    const value3 = decayMultiplier(partial.t);
    const value4 = 2 * value3 * Math.cos(ratio2);
    const value5 = value3 * value3;
    let result = 0;
    let ratio3 = -partial.a * Math.sin(ratio2) / value3;
    const minValue = Math.min(values.length, sampleCount(partial.t * 1.15));
    for (let index = 0; index < minValue; index++) {
      const value6 = value4 * result - value5 * ratio3;
      ratio3 = result;
      result = value6;
      values[index] += value6;
    }
  }
  return value;
}
function noiseBurst(random, duration, decay, low, high, attack = 4e-4) {
  const value = monoBuffer(sampleCount(duration));
  const values = value.ch[0];
  const value2 = decayMultiplier(decay);
  const maxValue = Math.max(1, attack * audioSampleRate);
  let result = 1;
  for (let index = 0; index < values.length; index++) {
    values[index] = random.bi() * result * Math.min(1, index / maxValue);
    result *= value2;
  }
  if (low > 25) {
    filterSamples(values, "hp", low);
  }
  if (high < 2e4) {
    filterSamples(values, "lp", high);
  }
  return value;
}
function ageRecording(buffer, amount) {
  if (amount <= 0) {
    return buffer;
  }
  filterBuffer(buffer, "lp", 15500 - 3500 * amount, .6);
  quantizeBuffer(buffer, 1 + .843 * amount, 14 - 2 * amount);
  return filterBuffer(buffer, "lp", 16500 - 4500 * amount, .6);
}
const scatterPitch = (random, pitch, depth) => pitch * (1 + depth * random.bi());
function finishPercussion(buffer, settings) {
  filterBuffer(buffer, "hp", 24);
  if (settings.room) {
    buffer = applyRoom(buffer, {
      t60: settings.t60 ?? .3,
      size: settings.size ?? .5,
      damp: settings.damp ?? 5200,
      wet: settings.room,
      tail: (settings.t60 ?? .3) * .8,
      low: 240,
      pre: .002
    });
    if (settings.gate && buffer.ch[0].length > sampleCount(settings.gate + .03)) {
      buffer.ch = buffer.ch.map(values => values.slice(0, sampleCount(settings.gate + .03)));
      fadeEdges(buffer, 0, .03);
    }
  }
  return normalizePeak(trimSilence(ageRecording(limitPeaks(normalizePeak(buffer), settings.push), settings.grit), settings.floor ?? -54));
}

export { LadderFilter, OnePoleFilter, PinkNoise, PulseOscillator, SawOscillator, SmoothNoise, SoundRandom, StateVariableFilter, ageRecording, applyRoom, audioSampleRate, compressBuffer, decayMultiplier, decibelsToGain, detuneRatio, ensureStereo, fadeEdges, filterBuffer, filterSamples, finishPercussion, limitPeaks, midiFrequency, mixIntoBuffer, monoBuffer, noiseBurst, normalizeLoudness, normalizePeak, overdrive, proceduralMusicChoice, quantizeBuffer, sampleCount, sampleSine, sampleWave, scaleBuffer, scatterPitch, softClip, stereoBuffer, stereoChorus, synthesizePartials, transposeBuffer, trimSilence, wowAndFlutter }
